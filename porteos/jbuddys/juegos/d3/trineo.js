// Bajada en trineo: tu JBuddy baja por una ladera nevada. Arrastrá el dedo de costado para doblar: esquivá pinos, rocas,
// muñecos de nieve y troncos; juntá estrellas y regalos, pasá entre las banderas del slalom y usá las rampas para saltar
// (en el aire hace un giro que suma). Tres golpes y se termina; si llegás a la meta, ¡bonus!
import { crearBase, THREE, V3, clamp, rnd, damp, lerp, pick, geoEstrella } from './base.js';
import { crearEscena } from './escena.js';
import { t as tr } from '../../idioma.js';

const PEND = 0.2, DUR = 60, CARRIL = 3.4, TILE = 40, NT = 4;

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'trineo', titulo: 'Bajada en trineo', gesto: 'lados', chips: ['1 minuto', '3 vidas'],
    ayuda: 'Arrastrá el dedo de costado para doblar. Juntá estrellas y regalos, pasá entre las banderas y saltá en las rampas.',
    fov: 62, plataFn: (p) => Math.round(p * 0.38), metas: [45, 90, 140], exposicion: 1.0,
  });
  const { scene } = J;
  const E = crearEscena(J);
  J.bannerY = '24%';

  // ---------------- cielo de invierno, niebla, montañas y nubes lejanas que acompañan
  J.cielo({ arriba: 0x2f6fe0, medio: 0x9cc8ff, abajo: 0xe2eeff, sol: [0.45, 0.32, -0.8], halo: 0xfff0c8 });
  J.niebla(0xcfe2ff, 30, 100);
  J.hemi.color.set(0xeef4ff); J.hemi.groundColor.set(0x7f9fd8); J.hemi.intensity = 0.95;
  J.sol.color.set(0xfff0dc); J.sol.intensity = 1.9;
  const lejos = new THREE.Group(); scene.add(lejos);
  const montes = E.montanias([{ x: -60, z: -110, r: 28, h: 46 }, { x: -22, z: -128, r: 34, h: 58 }, { x: 18, z: -120, r: 30, h: 50 }, { x: 58, z: -108, r: 26, h: 40 }, { x: -95, z: -90, r: 24, h: 34 }, { x: 95, z: -92, r: 24, h: 36 }]);
  const nubesL = E.nubes(7, { y: [12, 22], z: [-90, -60], rx: 70, escala: 2.4, vel: 0.6 });
  lejos.add(montes, nubesL); montes.frustumCulled = false;

  // ---------------- la ladera: 4 tramos que se reciclan, con bancos de nieve a los costados
  const texNieve = J.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#eef4ff'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${Math.random() < 0.6 ? '170,195,240' : '255,255,255'},${rnd(0.12, 0.4)})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, rnd(3, 12), rnd(2, 6), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(150,180,235,.22)'; g.fillRect(0, i * (h / 16) + 4, w, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, i * (h / 16) + 7, w, 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = '#ffffff'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  }, { rep: [6, 7] });
  const banco = (x, z) => { const a = Math.abs(x); const k = clamp((a - 4.0) / 4.5, 0, 1); return k * k * (3 - 2 * k) * (2.5 + 0.6 * Math.sin(z * 0.19 + x * 0.45) + 0.3 * Math.sin(z * 0.53 - x)); };
  const H = (x, z) => z * PEND + banco(x, z);
  const tramos = [];
  const mNieve = J.mat(0xffffff, 0.75, 0, { map: texNieve, vertexColors: true });
  const armarTramo = (t, zc) => {
    t.zc = zc; const p = t.geo.attributes.position, c = t.geo.attributes.color;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = zc + p.getZ(i), y = H(x, z); p.setY(i, y); const b = banco(x, z) / 3; c.setXYZ(i, 1 - b * 0.12, 1 - b * 0.06, 1); }
    p.needsUpdate = true; c.needsUpdate = true; t.geo.computeVertexNormals(); t.m.position.z = zc;
  };
  for (let k = 0; k < NT; k++) {
    const geo = new THREE.PlaneGeometry(34, TILE, 26, 14).rotateX(-Math.PI / 2); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3));
    const t = { geo, m: J.malla(geo, mNieve, 0, 0, 0, { cast: false }), zc: 0 }; t.m.frustumCulled = false;
    for (let i = 0; i < geo.attributes.position.count; i++) geo.attributes.position.setZ(i, geo.attributes.position.getZ(i));
    armarTramo(t, 10 - k * TILE); tramos.push(t);
  }

  // ---------------- piezas instanciadas (todo se recicla)
  const { parte, fundir, matV, G } = E;
  const dO = new THREE.Object3D(), cero = new THREE.Matrix4().makeScale(0, 0, 0);
  const crearPool = (mesh, n) => {
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) mesh.setMatrixAt(i, cero); mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    const libres = Array.from({ length: n }, (_, i) => n - 1 - i);
    return { mesh, tomar: () => (libres.length ? libres.pop() : -1), soltar: (i) => { mesh.setMatrixAt(i, cero); libres.push(i); mesh.instanceMatrix.needsUpdate = true; } };
  };
  const INCL = -Math.atan(PEND);
  const ponerM = (pool, i, x, y, z, ry = 0, s = 1, sx = s, rz = 0, rx = 0) => { dO.position.set(x, y, z); dO.rotation.set(rx, ry, rz); dO.scale.set(sx, s, s); dO.updateMatrix(); pool.mesh.setMatrixAt(i, dO.matrix); pool.mesh.instanceMatrix.needsUpdate = true; };
  const dummy = (n) => Array.from({ length: n }, () => ({ x: 0, z: 0 }));
  const P = {
    pinoL: crearPool(E.pinos(dummy(70), { nieve: true, tono: [0x2c7a5a, 0x3d9470, 0x58b386], cast: false }), 70),
    pino: crearPool(E.pinos(dummy(16), { nieve: true, tono: [0x2c7a5a, 0x3d9470, 0x58b386], cast: true }), 16),
    roca: crearPool(E.rocas(dummy(14), [0x7d8aa8, 0xc2cde2]), 14),
    muneco: crearPool(E.lote(fundir([
      parte(G.esf2, 0xffffff, 0, 0.42, 0, 0.46, 0.44, 0.46), parte(G.esf2, 0xffffff, 0, 0.98, 0, 0.33, 0.32, 0.33), parte(G.esf2, 0xffffff, 0, 1.42, 0, 0.24, 0.24, 0.24),
      parte(G.cono, 0xff8a2a, 0, 1.42, 0.3, 0.05, 0.22, 0.05, Math.PI / 2), parte(G.esf0, 0x2a2a3a, -0.08, 1.5, 0.2, 0.035, 0.035, 0.035), parte(G.esf0, 0x2a2a3a, 0.08, 1.5, 0.2, 0.035, 0.035, 0.035),
      parte(G.cil, 0x2a2a3a, 0, 1.7, 0, 0.17, 0.2, 0.17), parte(G.cil, 0x2a2a3a, 0, 1.6, 0, 0.26, 0.03, 0.26), parte(G.cil, 0xe0475a, 0, 1.2, 0, 0.27, 0.08, 0.27),
      parte(G.caja, 0xe0475a, 0.14, 1.06, 0.2, 0.09, 0.26, 0.04, 0, 0.2), parte(G.esf0, 0x2a2a3a, 0, 1.0, 0.31, 0.04, 0.04, 0.04), parte(G.esf0, 0x2a2a3a, 0, 0.88, 0.32, 0.04, 0.04, 0.04),
      parte(G.cil, 0x7a4e32, -0.4, 1.05, 0, 0.025, 0.55, 0.025, 0, 0.9), parte(G.cil, 0x7a4e32, 0.4, 1.05, 0, 0.025, 0.55, 0.025, 0, -0.9),
    ]), matV(0.7, {}, 'muneco'), dummy(8)), 8),
    tronco: crearPool(E.lote(fundir([parte(G.cil, 0x8a5a3c, 0, 0.24, 0, 0.24, 1, 0.24, 0, Math.PI / 2), parte(G.cil, 0xf4f8ff, 0, 0.45, 0, 0.07, 0.98, 0.17, 0, Math.PI / 2), parte(G.disco, 0xe8c08a, 0.5, 0.24, 0, 0.2, 0.02, 0.2, 0, Math.PI / 2), parte(G.disco, 0xe8c08a, -0.5, 0.24, 0, 0.2, 0.02, 0.2, 0, Math.PI / 2)]), matV(0.85, {}, 'tronco'), dummy(6)), 6),
  };
  // rampa: cuña de nieve con borde rojo
  const formaR = new THREE.Shape(); formaR.moveTo(1.0, 0); formaR.lineTo(-0.9, 0); formaR.quadraticCurveTo(-0.95, 0.5, -1.0, 0.62); formaR.lineTo(-1.0, 0); formaR.closePath();
  const gR = new THREE.ExtrudeGeometry(formaR, { depth: 1.9, bevelEnabled: false, curveSegments: 6 }).rotateY(-Math.PI / 2).translate(0.95, 0, 0);
  P.rampa = crearPool(E.lote(fundir([parte(gR, [0xd6e4ff, 0xffffff]), parte(G.caja, 0xe0475a, 0, 0.62, -1.0, 1.95, 0.06, 0.08), parte(G.cil, 0xe0475a, -0.98, 0.5, -1.0, 0.04, 1.0, 0.04), parte(G.cil, 0xe0475a, 0.98, 0.5, -1.0, 0.04, 1.0, 0.04)]), matV(0.6, {}, 'rampa'), dummy(4)), 4);
  gR.dispose();
  P.estrella = crearPool(new THREE.InstancedMesh(geoEstrella(0.27, 0.12, 0.08), J.mat(0xffd23c, 0.3, 0.2, { emissive: 0xffa800, emissiveIntensity: 0.55 }), 44), 44); scene.add(P.estrella.mesh);
  P.regalo = crearPool(E.lote(E.caja(0.5, 0.42, 0.5, 0.05), J.mat(0xffffff, 0.45), dummy(8), { color: true }), 8);
  P.mono = crearPool(E.lote(fundir([parte(G.caja, 0xffe27a, 0, 0.21, 0, 0.52, 0.44, 0.1), parte(G.caja, 0xffe27a, 0, 0.21, 0, 0.1, 0.44, 0.52), parte(G.esf, 0xffe27a, -0.08, 0.48, 0, 0.1, 0.07, 0.06), parte(G.esf, 0xffe27a, 0.08, 0.48, 0, 0.1, 0.07, 0.06)]), matV(0.4, {}, 'mono'), dummy(8)), 8);
  P.puerta = crearPool(E.lote(fundir([parte(G.cil, 0xffffff, -1.15, 0.8, 0, 0.04, 1.6, 0.04), parte(G.cil, 0xffffff, 1.15, 0.8, 0, 0.04, 1.6, 0.04), parte(G.caja, 0xffffff, -0.87, 1.36, 0, 0.52, 0.4, 0.02), parte(G.caja, 0xffffff, 0.87, 1.36, 0, 0.52, 0.4, 0.02)]), J.mat(0xffffff, 0.5, 0, { vertexColors: true, side: THREE.DoubleSide }), dummy(6), { color: true }), 6);
  P.baliza = crearPool(E.lote(fundir([parte(G.cil, 0xffffff, 0, 0.6, 0, 0.035, 1.2, 0.035), parte(G.esf0, 0xffffff, 0, 1.24, 0, 0.07, 0.07, 0.07), parte(G.caja, 0xffffff, 0.14, 1.06, 0, 0.26, 0.16, 0.012)]), J.viento(J.mat(0xffffff, 0.5, 0, { vertexColors: true }), { amp: 0.06, frec: 4 }), dummy(26), { color: true, cast: false }), 26);
  for (const k in P) P[k].mesh.castShadow = k !== 'pinoL' && k !== 'estrella' && k !== 'baliza';

  // ---------------- meta
  const meta = new THREE.Group(); meta.visible = false; scene.add(meta);
  const texMeta = J.canvasTex(512, 128, (g, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#2a2a3a' : '#ffffff'; g.fillRect(i * (w / 16), j * 14, w / 16, 14); g.fillRect(i * (w / 16), h - 28 + j * 14, w / 16, 14); } g.fillStyle = '#e0475a'; g.fillRect(0, 28, w, h - 56); g.font = "64px 'Lilita One', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(tr('¡LLEGADA!'), w / 2, h / 2 + 3); });
  [-4.2, 4.2].forEach((x) => J.malla(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 10), J.mat(0x3a6ee8, 0.4), x, 1.8, 0, { padre: meta }));
  J.malla(E.caja(8.8, 1.1, 0.16, 0.06), J.mat(0xffffff, 0.6, 0, { map: texMeta }), 0, 3.5, 0, { padre: meta });
  [[-4.2, 0xff6b9a], [4.2, 0xffd23c]].forEach(([x, c]) => { J.malla(new THREE.SphereGeometry(0.42, 16, 12), J.mat(c, 0.25), x, 4.2, 0, { padre: meta }).scale.y = 1.15; J.malla(new THREE.SphereGeometry(0.3, 14, 10), J.mat(c === 0xff6b9a ? 0x5fd0ff : 0xa98bff, 0.25), x * 0.86, 4.6, -0.2, { padre: meta }).scale.y = 1.15; });

  // ---------------- el trineo con tu JBuddy
  const trineo = new THREE.Group(); scene.add(trineo);
  const tabla = new THREE.Group(); trineo.add(tabla);
  const mPat = J.mat(0xffc94a, 0.3, 0.6), mMadera = J.mat(0xe0475a, 0.5);
  [-0.27, 0.27].forEach((x) => {
    const cur = new THREE.CatmullRomCurve3([V3(x, 0.03, 0.62), V3(x, 0.03, -0.42), V3(x, 0.09, -0.66), V3(x, 0.24, -0.7), V3(x, 0.3, -0.58)]);
    J.malla(new THREE.TubeGeometry(cur, 20, 0.028, 6), mPat, 0, 0, 0, { padre: tabla });
    [0.4, -0.2].forEach((z) => J.malla(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 6), mPat, x, 0.1, z, { padre: tabla }));
  });
  for (let i = 0; i < 4; i++) J.malla(E.caja(0.72, 0.045, 0.2, 0.02), mMadera, 0, 0.17, 0.48 - i * 0.26, { padre: tabla });
  J.malla(E.caja(0.06, 0.05, 1.0, 0.02), J.mat(0xa8323f, 0.5), -0.34, 0.2, 0.08, { padre: tabla }); J.malla(E.caja(0.06, 0.05, 1.0, 0.02), J.mat(0xa8323f, 0.5), 0.34, 0.2, 0.08, { padre: tabla });
  const sombraT = J.sombraBlob(0.62, 0.45);
  const pet = await J.cargarMascota({ alto: 1.05 });
  tabla.add(pet.grupo); pet.grupo.position.set(0, 0.19, 0.12); pet.yaw = Math.PI; pet.grupo.rotation.y = Math.PI;
  const cinta = J.cinta({ n: 26, ancho: 0.13, color: 0xbcd2f5, opacidad: 0.55 });
  J.ambiente({ n: 110, centro: [0, 2, -4], caja: [16, 9, 18], color: 0xffffff, tam: 0.08, caida: 1.3, deriva: 0.5, seguirCamara: true, opacidad: 0.9 });
  const viento = J.sfx.bucle({ filtro: 'bandpass', freq: 600, q: 0.6 });

  // ---------------- estado
  const vivos = [];
  let px = 0, pz = 0, pzAnt = 0, objX = 0, vel = 8, tJ = 0, vidas = 3, invul = 0, choque = 0, alt = 0, va = 0, giro = 0, enAire = false, zGen = -22, metaZ = null, llego = false;
  let estrellas = 0, regalos = 0, saltos = 0, slaloms = 0, racha = 0, rachaT = 0, rachaPuerta = 0, sprayT = 0;
  const tmp = V3();
  const nuevo = (tipo, x, z, extra = {}) => {
    const pool = P[tipo], i = pool.tomar(); if (i < 0) return null;
    const it = { tipo, i, x, z, y: 0, ry: rnd(0, 6), s: 1, vivo: true, ...extra }; it.y = H(x, z) + (it.dy || 0);
    if (tipo === 'pinoL' || tipo === 'pino') { it.s = it.s || rnd(0.72, 0.95); ponerM(pool, i, x, it.y - 0.05, z, it.ry, it.s); }
    else if (tipo === 'roca') { it.s = rnd(0.8, 1.2); ponerM(pool, i, x, it.y, z, it.ry, it.s * 1.1); }
    else if (tipo === 'muneco') { it.ry = rnd(-0.5, 0.5); ponerM(pool, i, x, it.y, z, it.ry, 1); }
    else if (tipo === 'tronco') { it.ry = 0; ponerM(pool, i, x, it.y, z, 0, 1, it.largo, 0, INCL); }
    else if (tipo === 'rampa') { ponerM(pool, i, x, it.y - 0.04, z, 0, 1, 1, 0, INCL); }
    else if (tipo === 'baliza') { ponerM(pool, i, x, it.y, z, 0, 1); P.baliza.mesh.setColorAt(i, tmpC.setHex(it.color)); P.baliza.mesh.instanceColor.needsUpdate = true; }
    else if (tipo === 'puerta') { ponerM(pool, i, x, it.y, z, 0, 1); P.puerta.mesh.setColorAt(i, tmpC.setHex(it.color)); P.puerta.mesh.instanceColor.needsUpdate = true; }
    else if (tipo === 'regalo') { const j = P.mono.tomar(); it.mono = j; P.regalo.mesh.setColorAt(i, tmpC.setHex(pick([0xff6b9a, 0x5fd0ff, 0x3ccf5b, 0xa98bff]))); P.regalo.mesh.instanceColor.needsUpdate = true; }
    vivos.push(it); return it;
  };
  const tmpC = new THREE.Color();
  const quitar = (it) => { it.vivo = false; P[it.tipo].soltar(it.i); if (it.mono != null && it.mono >= 0) P.mono.soltar(it.mono); };
  // patrones del recorrido
  const lineaEstrellas = (x0, x1, z0, n, alto = 0.6) => { for (let k = 0; k < n; k++) nuevo('estrella', lerp(x0, x1, k / Math.max(1, n - 1)), z0 - k * 1.3, { dy: alto }); };
  const generar = () => {
    const d = clamp(tJ / DUR, 0, 1), z = zGen;
    const ops = ['pinos', 'estrellas', 'roca', 'puerta', 'rampa', 'muneco', 'tronco', 'regalo'];
    const pesos = [2, 2.2 - d, 1.4, 1.3, 1.1, 1 + d, 0.6 + d, 0.9];
    let r = Math.random() * pesos.reduce((a, b) => a + b, 0), tipo = ops[0];
    for (let k = 0; k < ops.length; k++) { r -= pesos[k]; if (r <= 0) { tipo = ops[k]; break; } }
    if (tJ < 3) tipo = pick(['estrellas', 'puerta', 'regalo', 'estrellas']);
    else if (tJ < 8 && (tipo === 'tronco' || tipo === 'muneco')) tipo = 'estrellas';
    if (tipo === 'pinos') { const hueco = rnd(-2.4, 2.4); [-3.2, -1.6, 0, 1.6, 3.2].forEach((x) => { if (Math.abs(x - hueco) > 1.3 && Math.random() < 0.8 + d * 0.2) nuevo('pino', x + rnd(-0.25, 0.25), z + rnd(-0.6, 0.6)); }); lineaEstrellas(hueco, hueco, z + 2.6, 3); }
    else if (tipo === 'estrellas') { const a = rnd(-2.8, 2.8), b = clamp(a + rnd(-3, 3), -3, 3); lineaEstrellas(a, b, z + 3, 6); if (d > 0.3) nuevo('roca', clamp(-a, -3, 3), z - 2); }
    else if (tipo === 'roca') { const n = 1 + (Math.random() < 0.4 + d * 0.5 ? 1 : 0); for (let k = 0; k < n; k++) nuevo('roca', rnd(-3, 3), z + rnd(-1.5, 1.5)); nuevo('estrella', rnd(-3, 3), z - 2.5, { dy: 0.6 }); }
    else if (tipo === 'baliza') { ponerM(pool, i, x, it.y, z, 0, 1); P.baliza.mesh.setColorAt(i, tmpC.setHex(it.color)); P.baliza.mesh.instanceColor.needsUpdate = true; }
    else if (tipo === 'puerta') { const x = rnd(-2, 2); nuevo('puerta', x, z, { color: rachaPuerta % 2 ? 0x3a6ee8 : 0xe0475a }); rachaPuerta++; nuevo('estrella', x, z + 1.5, { dy: 0.6 }); if (d > 0.4) nuevo('roca', x + (Math.random() < 0.5 ? -2.6 : 2.6), z - 1); }
    else if (tipo === 'rampa') { const x = rnd(-2.2, 2.2); nuevo('rampa', x, z); for (let k = 0; k < 4; k++) nuevo('estrella', x, z - 3.2 - k * 1.5, { dy: 1.3 + Math.sin((k / 3) * Math.PI) * 0.9 }); if (d > 0.25) nuevo('tronco', x, z - 9, { largo: 2.6 }); }
    else if (tipo === 'muneco') { const x = rnd(-2.6, 2.6); nuevo('muneco', x, z); nuevo('regalo', clamp(x + (x > 0 ? -1.9 : 1.9), -3, 3), z, { dy: 0.21 }); }
    else if (tipo === 'tronco') { const lado = Math.random() < 0.5 ? -1 : 1, largo = rnd(2.6, 3.6); nuevo('tronco', lado * (CARRIL - largo / 2 + 0.2), z, { largo }); lineaEstrellas(-lado * 2.6, -lado * 2.6, z + 2.6, 3); }
    else if (tipo === 'regalo') { const x = rnd(-2.2, 2.2); nuevo('regalo', x, z, { dy: 0.21 }); nuevo('roca', x - 1.3, z + 0.3); nuevo('roca', x + 1.3, z + 0.3); }
    // balizas de colores a los costados de la pista
    for (let k = 0; k < 2; k++) [-1, 1].forEach((l) => nuevo('baliza', l * rnd(4.0, 4.3), z + k * 6.5 - 3, { color: pick([0xff7a3d, 0xe0475a, 0x3a6ee8, 0xffc94a]) }));
    // pinos del costado
    for (let k = 0; k < 4; k++) { const lado = k % 2 ? 1 : -1; nuevo('pinoL', lado * rnd(5.2, 15), z + rnd(-6, 6), { s: rnd(1.0, 1.8) }); }
    zGen -= rnd(12, 15) - d * 2.5;
  };

  // ---------------- entrada: arrastre lateral relativo
  let arr = null;
  J.input({
    down(ev) { arr = { x0: objX }; },
    move(ev) { if (arr) objX = clamp(arr.x0 + ev.dx * 0.026, -CARRIL - 0.2, CARRIL + 0.2); },
    up() { arr = null; },
  });
  J.dbg = {
    estado: () => ({ t: +tJ.toFixed(1), vidas, estrellas, regalos, saltos, slaloms, puntos: J.puntos, pz: +pz.toFixed(1) }),
    obj: () => objX,
    // mejor carril para el bot: evita obstáculos cercanos y busca estrellas, regalos, rampas y banderas
    sugerido: (errar) => {
      let mejor = objX, ms = -1e9;
      for (let x = -3.2; x <= 3.21; x += 0.4) {
        let s = -Math.abs(x - px) * 0.3;
        for (const it of vivos) {
          const dz = pz - it.z; if (dz < 0.3 || dz > 15) continue; const w = 1 - dz / 18, dx = Math.abs(it.x - x);
          if (it.tipo === 'pino' || it.tipo === 'roca' || it.tipo === 'muneco') { if (dx < 1.05) s -= 60 * w; }
          else if (it.tipo === 'tronco') { if (dx < it.largo / 2 + 0.6 && !(enAire && alt > 0.5)) s -= 60 * w; }
          else if (it.tipo === 'estrella' && dx < 0.6) s += 4 * w; else if (it.tipo === 'regalo' && dx < 0.6) s += 9 * w;
          else if (it.tipo === 'rampa' && dx < 0.7) s += 6 * w; else if (it.tipo === 'puerta' && dx < 0.8) s += 6 * w;
        }
        if (errar) s += rnd(-40, 40);
        if (s > ms) { ms = s; mejor = x; }
      }
      return mejor;
    },
  };

  // ---------------- choques y premios
  const chocar = (it, txt) => {
    if (invul > 0 || llego) return;
    vidas--; J.hud.vidas(vidas, 3); invul = 2.0; choque = 0.7; vel *= 0.35; racha = 0; J.hud.combo(0);
    J.sacudir(0.25, 0.45); J.flash('#ffffff'); J.sfx.golpe(1); J.sfx.nieve(1.5);
    tmp.set(px, H(px, pz) + 0.6, pz); J.polvo(tmp, 18, { colores: [0xffffff, 0xe6f0ff], vel: 2.6, tam: 0.24 });
    if (it.tipo === 'muneco') { quitar(it); J.polvo(tmp.set(it.x, it.y + 1, it.z), 26, { colores: [0xffffff], vel: 3, tam: 0.3 }); J.flota(tmp, '¡Pum!', { size: 26 }); }
    if (it.tipo === 'roca') J.chispas(tmp.set(it.x, it.y + 0.4, it.z), 12);
    if (it.tipo === 'tronco') J.sfx.madera(1);
    J.banner(vidas > 0 ? txt : '¡Uy, se terminó!', { sub: vidas > 0 ? `Te ${vidas === 1 ? 'queda 1 vida' : `quedan ${vidas} vidas`}` : '', color: '#ffb0b0', ms: 1000 });
    pet.golpeado();
    if (vidas <= 0) { J.timeout(() => terminar(false), 1400); llego = true; }
  };
  const premio = (it) => {
    if (it.tipo === 'estrella') {
      quitar(it); estrellas++; racha++; rachaT = 1.6; J.sumar(1 + (racha === 10 ? 5 : racha === 20 ? 10 : racha === 30 ? 15 : 0)); J.sfx.moneda();
      J.estrellitas(tmp.set(it.x, it.y, it.z), 6); if (racha >= 5) J.hud.combo(racha, 'Racha'); if (racha === 10 || racha === 20 || racha === 30) { J.flota(tmp, `¡Racha x${racha}! +${racha / 2}`, { color: '#ffd23c', size: 26 }); J.sfx.estrella(); pet.emote('estrella', 0.8); }
    } else if (it.tipo === 'regalo') {
      quitar(it); regalos++; J.sumar(5); J.sfx.estrella(); J.confeti(tmp.set(it.x, it.y + 0.3, it.z), 26, { vel: 3 }); J.flota(tmp.set(it.x, it.y + 0.9, it.z), '+5', { color: '#ff9bd0', size: 30 }); pet.emote('corazon', 1);
    }
  };
  const terminar = (bien) => {
    viento.set(0);
    const p = J.puntos;
    J.terminar(p, { titulo: bien ? (vidas === 3 ? '¡Bajada perfecta!' : '¡Llegaste a la meta!') : p >= 90 ? '¡Gran bajada!' : '¡Qué porrazo!', sub: `${estrellas} estrellas · ${regalos} regalos · ${slaloms} banderas` });
  };

  // ---------------- bucle
  for (let k = 0; k < 6; k++) generar();
  const cam = J.cam; cam.p.set(0, 2.6, 5); cam.m.set(0, 0, -5);
  const update = (dt) => {
    tJ += dt;
    if (!llego) J.hud.barra(clamp(tJ / DUR, 0, 1));
    // velocidad: sube de a poco; frena con los choques y al llegar
    const vObj = llego ? 0 : (9 + Math.min(7, tJ * 0.12));
    vel = damp(vel, vObj, choque > 0 ? 0.6 : llego ? 1.6 : 0.9, dt);
    pzAnt = pz; pz -= vel * dt;
    choque = Math.max(0, choque - dt); invul = Math.max(0, invul - dt);
    // dirección (el trineo pesa: no dobla al instante)
    const pxAnt = px; px = damp(px, objX, choque > 0 ? 2 : 7, dt); const vx = (px - pxAnt) / Math.max(dt, 1e-3);
    // salto
    if (enAire) { va -= 20 * dt; alt += va * dt; giro += dt * (Math.PI * 2) / 0.62; if (alt <= 0) { alt = 0; enAire = false; J.sfx.nieve(1.4); J.polvo(tmp.set(px, H(px, pz) + 0.1, pz), 12, { colores: [0xffffff, 0xe6f0ff], vel: 2 }); J.sacudir(0.08, 0.2); if (giro >= Math.PI * 1.7) { saltos++; J.sumar(5); J.flota(tmp.set(px, H(px, pz) + 1.6, pz), '¡Giro! +5', { color: '#7fe0ff', size: 28 }); J.sfx.bien(); pet.festejar(0.8, 'estrella'); } giro = 0; } }
    // colisiones con barrido (el trineo puede avanzar más de medio metro por cuadro)
    for (const it of vivos) {
      if (!it.vivo) continue;
      if (it.z > pz + 2.6) { quitar(it); continue; }
      const rz = it.tipo === 'tronco' ? 0.3 : it.tipo === 'puerta' ? 0 : 0.45;
      if (it.z < pz - rz || it.z > pzAnt + rz) continue;
      const dx = Math.abs(it.x - px);
      if (it.tipo === 'pino') { if (dx < 0.55 && alt < 1.9) chocar(it, '¡Un pino!'); }
      else if (it.tipo === 'roca') { if (dx < 0.55 * it.s + 0.15 && alt < 0.45) chocar(it, '¡Una roca!'); }
      else if (it.tipo === 'muneco') { if (dx < 0.55 && alt < 1.3) chocar(it, '¡Un muñeco de nieve!'); }
      else if (it.tipo === 'tronco') { if (dx < it.largo / 2 + 0.2 && alt < 0.5) chocar(it, '¡Un tronco!'); }
      else if (it.tipo === 'rampa') { if (dx < 1.0 && !enAire && choque <= 0) { enAire = true; va = 6.2 + vel * 0.12; alt = 0.6; giro = 0; J.sfx.salto(); J.sfx.whoosh(); pet.sorpresa(); } }
      else if (it.tipo === 'estrella') { const ey = it.dy - 0.5; if (dx < 0.62 && Math.abs(alt - ey) < 0.85) premio(it); }
      else if (it.tipo === 'regalo') { if (dx < 0.65 && alt < 1.0) premio(it); }
      else if (it.tipo === 'puerta' && !it.paso) { it.paso = true; if (dx < 1.05) { slaloms++; J.sumar(3); J.sfx.tono(880, 0.12, { tipo: 'triangle', vol: 0.12 }); J.sfx.tono(1320, 0.18, { tipo: 'triangle', vol: 0.1, delay: 0.08 }); J.flota(tmp.set(it.x, it.y + 2, it.z), '¡Slalom! +3', { color: '#ffffff', size: 24 }); J.onda(tmp.set(it.x, it.y + 0.05, it.z), { color: 0xffffff, r: 1.6, suelo: true }); } }
    }
    for (let k = vivos.length - 1; k >= 0; k--) if (!vivos[k].vivo) vivos.splice(k, 1);
    rachaT -= dt; if (rachaT <= 0 && racha) { racha = 0; J.hud.combo(0); }
    // generación por delante y meta
    if (metaZ == null) { while (zGen > pz - 75 && tJ < DUR - 5) generar(); if (tJ >= DUR - 5) { metaZ = Math.min(zGen, pz - vel * 5); meta.visible = true; meta.position.set(0, H(0, metaZ), metaZ); } }
    else if (!llego && pz < metaZ) { llego = true; J.sumar(10); J.lento(0.35, 0.9); J.banner('¡Llegaste!', { sub: vidas === 3 ? '¡Sin un golpe! +10' : '+10', color: '#ffd23c' }); J.sfx.fanfarria(); J.sfx.aplausos(1.6); J.confeti(tmp.set(px, H(px, pz) + 2.5, pz - 2), 90, { vel: 5 }); J.timeout(() => pet.festejar(2, 'estrella'), 400); J.timeout(() => terminar(true), 2200); }
    // tramos de ladera
    for (const t of tramos) if (t.zc - TILE / 2 > pz + 12) armarTramo(t, t.zc - TILE * NT);
    // sonido del viento y nieve que salpica al doblar
    viento.set(Math.min(0.12, vel * 0.008) * (enAire ? 0.6 : 1), 400 + vel * 40);
    sprayT -= dt; if (!enAire && Math.abs(vx) > 2.2 && sprayT <= 0) { sprayT = 0.05; J.polvo(tmp.set(px - Math.sign(vx) * 0.3, H(px, pz) + 0.1, pz + 0.4), 2, { colores: [0xffffff, 0xeaf2ff], vel: 1.6, tam: 0.14 }); if (Math.random() < 0.3) J.sfx.nieve(0.5); }
    // trineo y JBuddy
    const y = H(px, pz) + alt;
    trineo.position.set(px, y, pz); trineo.rotation.set(-Math.atan(PEND) * (enAire ? 0.5 : 1), 0, 0);
    tabla.rotation.set(0, enAire ? giro : choque > 0 ? choque * 14 : -vx * 0.03, enAire ? 0 : clamp(-vx * 0.035, -0.3, 0.3));
    pet.inclZ = clamp(-vx * 0.05, -0.35, 0.35);
    pet.grupo.visible = invul > 0 && choque <= 0 ? Math.floor(J.t * 12) % 2 === 0 : true;
    sombraT.position.set(px, H(px, pz) + 0.03, pz); sombraT.scale.setScalar(1.2 / (1 + alt * 0.5));
    cinta.paso(tmp.set(px, H(px, pz) + 0.02, pz + 0.55), !enAire && vel > 3);
    J.fovExtra = Math.max(0, (vel - 9) * 0.9);
  };
  J.post = (dt) => {
    // estrellas y regalos que giran
    for (const it of vivos) {
      if (!it.vivo) continue;
      if (it.tipo === 'estrella') { dO.position.set(it.x, it.y + Math.sin(J.t * 3 + it.z) * 0.08, it.z); dO.rotation.set(0, J.t * 3 + it.z, 0); dO.scale.setScalar(1); dO.updateMatrix(); P.estrella.mesh.setMatrixAt(it.i, dO.matrix); }
      else if (it.tipo === 'regalo') { const yy = it.y - 0.21 + Math.abs(Math.sin(J.t * 4 + it.z)) * 0.12; ponerM(P.regalo, it.i, it.x, yy + 0.21, it.z, J.t * 1.5, 1); if (it.mono >= 0) ponerM(P.mono, it.mono, it.x, yy, it.z, J.t * 1.5, 1); }
    }
    P.estrella.mesh.instanceMatrix.needsUpdate = true;
    // cámara de persecución, más baja y abierta con la velocidad
    const y = H(px, pz) + alt * 0.5;
    cam.p.x = damp(cam.p.x, px * 0.5, 4, dt); cam.p.y = damp(cam.p.y, y + 2.55, 5, dt); cam.p.z = damp(cam.p.z, pz + 3.7, 8, dt);
    cam.m.x = damp(cam.m.x, px * 0.7, 5, dt); cam.m.y = damp(cam.m.y, H(0, pz - 6) + 0.1, 5, dt); cam.m.z = pz - 6;
    lejos.position.set(0, J.camera.position.y - 30, J.camera.position.z);
    J.sombra(px, H(px, pz), pz - 3, 7, 40, [3, 9, 4]);
  };
  J.hud.vidas(3, 3); J.hud.barra(0);
  return J.arrancar(update, { alEmpezar: () => J.hud.ayuda('Arrastrá de costado para doblar', 2400) });
}
