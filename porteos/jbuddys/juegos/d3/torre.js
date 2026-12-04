// Torre de bloques: tu JBuddy viaja en un globo aerostático que se hamaca sobre la torre. Tocá para soltar el bloque que cuelga
// del gancho: si cae apoyado suma un piso; al centro justo es "¡Perfecto!" y encadena combos. Si se cae, perdés un corazón.
// Cuanto más alta la torre, más se hamaca el globo, sopla viento y el cielo pasa del día al atardecer y a la noche estrellada.
import { crearBase, THREE, V3, clamp, rnd, damp, lerp, pick } from './base.js';
import { crearEscena } from './escena.js';

const BASE_Y = 0.9, BASE_W = 1.44, HUECO = 1.55, CUERDA = 0.62, PERFECTO = 0.07, MAXI = 70;
const TIPOS = { cubo: { w: 0.72, h: 0.5 }, cil: { w: 0.72, h: 0.5 }, arco: { w: 0.9, h: 0.46 }, largo: { w: 1.06, h: 0.34 } };
const COLORES = [0xff6b9a, 0xffd23c, 0x5fd0ff, 0x3ccf5b, 0xa98bff, 0xff9b4a];
const CIELOS = [
  { a: 0x4f9cff, m: 0xbfe3ff, b: 0xeef8ff, niebla: 0xcfe8ff, sol: 0xfff2dc, si: 2.6, hemi: 1.0 },
  { a: 0x5559c4, m: 0xff9f8a, b: 0xffd2a3, niebla: 0xf2b29e, sol: 0xffc48f, si: 2.3, hemi: 0.9 },
  { a: 0x0b1438, m: 0x283078, b: 0x4b3c88, niebla: 0x2a2d66, sol: 0xa9bcff, si: 1.2, hemi: 0.62 },
];

export async function jugar({ contenedor, mascota, sonido }) {
  const J = await crearBase({
    contenedor, mascota, sonido, id: 'torre', titulo: 'Torre de bloques', gesto: 'tocar', chips: ['3 vidas'],
    ayuda: 'Tu JBuddy va en globo. Tocá la pantalla para soltar el bloque: si cae justo en el centro es ¡Perfecto! y suma combo.',
    fov: 55, plataFn: (p) => Math.round(p * 0.8), metas: [12, 25, 40], exposicion: 1.05,
  });
  const { scene } = J;
  const E = crearEscena(J);
  J.bannerY = '17%'; J.dirFinal = V3(0, 0, 1);

  // ---------------- cielo que cambia con la altura
  const cielo = J.cielo({ arriba: CIELOS[0].a, medio: CIELOS[0].m, abajo: CIELOS[0].b, sol: [0.55, 0.42, -0.72], halo: 0xffe2b0 });
  J.niebla(CIELOS[0].niebla, 28, 120);
  J.hemi.color.set(0xfff6e8); J.hemi.groundColor.set(0x86b07a); J.hemi.intensity = 1.0;
  J.sol.color.set(CIELOS[0].sol); J.sol.intensity = CIELOS[0].si;
  const cNiebla = new THREE.Color(), cSol = new THREE.Color(), cTmp = new THREE.Color();

  // ---------------- la pradera de abajo
  E.suelo({ w: 160, d: 160, tex: E.texSuelo({ base: '#8fd18a', manchas: ['#7cc47a', '#a3dc95', '#86cb83'], rep: 22 }) });
  E.colinas([{ x: -9, z: -16, r: 9, h: 3.2 }, { x: 10, z: -19, r: 11, h: 4 }, { x: -26, z: -34, r: 16, h: 6 }, { x: 22, z: -38, r: 18, h: 7 }, { x: 0, z: -46, r: 22, h: 6 }]);
  E.montanias([{ x: -40, z: -80, r: 18, h: 26 }, { x: -14, z: -92, r: 22, h: 34 }, { x: 18, z: -86, r: 20, h: 28 }, { x: 46, z: -78, r: 16, h: 22 }]);
  const arboles = [];
  for (let i = 0; i < 16; i++) { const a = rnd(-2.6, -0.5) + (i % 2 ? Math.PI : 0) * 0, x = (i % 2 ? 1 : -1) * rnd(4, 11), z = rnd(-12, 1.5); arboles.push({ x, z, s: rnd(0.9, 1.5), ry: rnd(0, 6) }); void a; }
  E.redondos(arboles.filter((_, i) => i % 4), { hoja: [0x3f9c62, 0x86d39a], cast: false });
  E.redondos(arboles.filter((_, i) => !(i % 4)), { hoja: [0xd9668f, 0xffb3cc], flor: 0xfff0f6, cast: false });
  E.pinos([{ x: -7, z: -9, s: 1.4 }, { x: -5.6, z: -11, s: 1.1 }, { x: 8.5, z: -10, s: 1.5 }, { x: 6.4, z: -12.5, s: 1.2 }], { cast: false });
  J.sombrasFijas(arboles.map((o) => ({ x: o.x, z: o.z, r: 0.9 * o.s })), 0.33);
  E.casitas([{ x: 6.5, z: -6.5, ry: -0.5, s: 1.3, color: 0xffd3b5 }, { x: -9, z: -14, ry: 0.4, s: 1.6, color: 0xc8d8ff }]);
  E.valla(-4.2, -2.4, -1.4, -3.4, { h: 0.7 }); E.valla(1.4, -3.4, 4.4, -2.2, { h: 0.7 });
  E.arbustos(Array.from({ length: 10 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * rnd(1.8, 3.6), z: rnd(-3, 0.4), s: rnd(0.6, 1.0), ry: rnd(0, 6) })), [0x3f9c62, 0x75cf8f], 0xffe27a);
  const pasto = []; for (let i = 0; i < 300; i++) { const a = rnd(0, Math.PI * 2), r = rnd(0.9, 5); pasto.push({ x: Math.cos(a) * r, z: Math.sin(a) * r * 0.8 - 0.6, s: rnd(0.7, 1.3) }); }
  E.pasto(pasto);
  E.flores(Array.from({ length: 46 }, () => { const a = rnd(0, Math.PI * 2), r = rnd(1.1, 4.5); return { x: Math.cos(a) * r, z: Math.sin(a) * r * 0.8 - 0.4, s: rnd(0.8, 1.2), ry: rnd(0, 6) }; }));
  E.mariposas(5, { centro: [0, 0.2, 0.5], radio: 2.6 });
  // molino de viento con aspas que giran
  const molino = new THREE.Group(); molino.position.set(-5.2, 0, -7.5); molino.rotation.y = 0.45; scene.add(molino);
  J.malla(new THREE.CylinderGeometry(0.42, 0.75, 3.2, 10), J.mat(0xfff3e3, 0.8), 0, 1.6, 0, { padre: molino, cast: false });
  J.malla(new THREE.ConeGeometry(0.62, 0.8, 10), J.mat(0xe0567f, 0.7), 0, 3.55, 0, { padre: molino, cast: false });
  J.malla(E.caja(0.4, 0.62, 0.08, 0.04), J.mat(0x8a5a3c, 0.8), 0, 0.31, 0.7, { padre: molino, cast: false });
  const aspas = new THREE.Group(); aspas.position.set(0, 3.0, 0.62); molino.add(aspas);
  for (let i = 0; i < 4; i++) { const a = J.malla(E.caja(0.3, 1.5, 0.04, 0.02), J.mat(0xfff8ee, 0.7), 0, 0.85, 0, { cast: false }); const g = new THREE.Group(); g.rotation.z = (i * Math.PI) / 2; g.add(a); aspas.add(g); }
  J.malla(new THREE.SphereGeometry(0.12, 10, 8), J.mat(0xe0567f, 0.6), 0, 0, 0.04, { padre: aspas, cast: false });
  // nubes lejanas y nubes a la altura de la torre (se cruzan mientras subís)
  E.nubes(6, { y: [14, 24], z: [-70, -45], rx: 50, escala: 2.2, vel: 0.3 });
  const nubesCerca = E.nubes(16, { y: [4.5, 34], z: [-14, -6], rx: 13, escala: 0.85, vel: 0.45 });
  // luna para la noche
  const texLuna = J.canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.42, 'rgba(255,246,210,1)'); gr.addColorStop(0.47, 'rgba(255,240,200,.35)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(220,210,180,.45)'; [[52, 50, 8], [74, 70, 6], [60, 78, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); });
  const luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: texLuna, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false })); luna.scale.setScalar(9); scene.add(luna);
  const brillos = J.ambiente({ n: 26, centro: [0, 0, 0], caja: [7, 7, 5], color: 0xfff6c0, tam: 0.07, caida: -0.05, deriva: 0.3, brillo: true, seguirCamara: true, opacidad: 0.0 });

  // ---------------- tronco base
  const texCorteza = J.canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#8a5a3c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(60,35,20,.35)' : 'rgba(170,120,80,.25)'; g.fillRect(rnd(0, w), 0, rnd(3, 9), h); } }, { rep: [3, 1] });
  const texAnillos = J.canvasTex(256, 256, (g, w) => { g.fillStyle = '#e8c08a'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(150,95,50,.55)'; g.lineWidth = 3; for (let r = 12; r < 124; r += 14) { g.beginPath(); g.ellipse(w / 2 + rnd(-3, 3), w / 2 + rnd(-3, 3), r, r * 0.96, 0, 0, 7); g.stroke(); } g.strokeStyle = '#8a5a3c'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, w / 2, 122, 0, 7); g.stroke(); });
  J.malla(new THREE.CylinderGeometry(BASE_W / 2, BASE_W / 2 + 0.14, BASE_Y, 22, 1, true), J.mat(0xffffff, 0.9, 0, { map: texCorteza }), 0, BASE_Y / 2, 0);
  J.malla(new THREE.CircleGeometry(BASE_W / 2, 26).rotateX(-Math.PI / 2), J.mat(0xffffff, 0.8, 0, { map: texAnillos }), 0, BASE_Y, 0, { cast: false });
  const gRaiz = new THREE.SphereGeometry(1, 10, 8); const mRaiz = J.mat(0x7a4e32, 0.9);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; const r = J.malla(gRaiz, mRaiz, Math.cos(a) * 0.86, 0.06, Math.sin(a) * 0.86); r.scale.set(0.34, 0.12, 0.14); r.rotation.y = -a; }
  J.sombrasFijas([{ x: 0, z: 0, r: 1.25 }], 0.5);

  // ---------------- bloques: 1 malla instanciada por forma (torre, colgado y los que caen)
  const texEmb = (rep) => J.canvasTex(128, 128, (g, w) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, w); g.fillStyle = '#e4e4ea'; g.beginPath(); g.roundRect(16, 16, w - 32, w - 32, 20); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, rr = k % 2 ? 15 : 34; g.lineTo(w / 2 + Math.cos(a) * rr, w / 2 + 3 + Math.sin(a) * rr); } g.fill();
  }, rep ? { rep } : {});
  const arcoForma = new THREE.Shape(); { const w = TIPOS.arco.w / 2 - 0.03, h = TIPOS.arco.h / 2 - 0.03, r = 0.19; arcoForma.moveTo(-w, -h); arcoForma.lineTo(-r, -h); arcoForma.absarc(0, -h, r, Math.PI, 0, true); arcoForma.lineTo(w, -h); arcoForma.lineTo(w, h); arcoForma.lineTo(-w, h); arcoForma.closePath(); }
  const GEOS = {
    cubo: E.caja(TIPOS.cubo.w, TIPOS.cubo.h, 0.72, 0.07),
    cil: new THREE.CylinderGeometry(TIPOS.cil.w / 2, TIPOS.cil.w / 2, TIPOS.cil.h, 24),
    arco: new THREE.ExtrudeGeometry(arcoForma, { depth: 0.5, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.25),
    largo: E.caja(TIPOS.largo.w, TIPOS.largo.h, 0.5, 0.06),
  };
  const extraB = { emissive: 0x2a2a2a, envMapIntensity: 0.7 };
  const MATS = { cubo: J.mat(0xffffff, 0.5, 0, { map: texEmb(), ...extraB }), cil: J.mat(0xffffff, 0.5, 0, { map: texEmb([3, 1]), ...extraB }), arco: J.mat(0xffffff, 0.5, 0, extraB), largo: J.mat(0xffffff, 0.5, 0, { map: texEmb(), ...extraB }) };
  const IM = {}, libres = {}, usados = {};
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3(), cero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const t of Object.keys(TIPOS)) {
    const m = new THREE.InstancedMesh(GEOS[t], MATS[t], MAXI); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < MAXI; i++) m.setMatrixAt(i, cero); m.setColorAt(0, cTmp.setHex(0xffffff)); m.count = 0; scene.add(m); IM[t] = m; usados[t] = 0; libres[t] = Array.from({ length: MAXI }, (_, i) => MAXI - 1 - i);
  }
  const tomarSlot = (t) => { const s = libres[t].pop(); usados[t] = Math.max(usados[t], s + 1); IM[t].count = usados[t]; return s; };
  const nuevoBloque = (tipo, color) => ({ tipo, w: TIPOS[tipo].w, h: TIPOS[tipo].h, color, slot: tomarSlot(tipo), x: 0, y: 0, rz: 0, ry: rnd(-0.12, 0.12), esc: 1, vx: 0, vy: 0, w0: 0, vida: 0 });
  const soltarSlot = (b) => { IM[b.tipo].setMatrixAt(b.slot, cero); IM[b.tipo].instanceMatrix.needsUpdate = true; libres[b.tipo].push(b.slot); b.slot = -1; };
  const dibujar = (b, ox = 0, rz = 0) => {
    if (b.slot < 0) return;
    ee.set(0, b.ry, b.rz + rz); qq.setFromEuler(ee); pv.set(b.x + ox, b.y + b.h / 2, 0); sv.setScalar(b.esc);
    // el centro de giro queda en la base para que la torre se hamaque desde abajo
    mm.compose(pv, qq, sv); IM[b.tipo].setMatrixAt(b.slot, mm); IM[b.tipo].setColorAt(b.slot, cTmp.setHex(b.color));
  };

  // ---------------- globo aerostático con canasta, quemador y gancho
  const globo = new THREE.Group(); scene.add(globo);
  const texLona = J.canvasTex(512, 256, (g, w, h) => { const cs = ['#ff6b9a', '#fff4e6', '#ffd23c', '#fff4e6', '#5fd0ff', '#fff4e6']; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % cs.length]; g.fillRect((i * w) / 12, 0, w / 12 + 1, h); } g.fillStyle = 'rgba(224,86,127,.9)'; g.fillRect(0, h * 0.62, w, h * 0.07); g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc((i + 0.5) * (w / 24), h * 0.655, 3.5, 0, 7); g.fill(); } });
  const perfilLona = [[0.2, 0], [0.42, 0.22], [0.78, 0.62], [1.0, 1.02], [1.06, 1.38], [1.0, 1.78], [0.78, 2.12], [0.42, 2.34], [0.001, 2.42]].map(([a, b]) => new THREE.Vector2(a, b));
  const lona = J.malla(new THREE.LatheGeometry(perfilLona, 26), J.mat(0xffffff, 0.55, 0, { map: texLona, side: THREE.DoubleSide }), 0, 1.0, 0, { padre: globo });
  const texMimbre = J.canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#b77a45'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16 + y / 8) % 2 ? '#d49a5e' : '#a86c3a'; g.beginPath(); g.ellipse(x + 8, y + 4, 7, 3.4, 0, 0, 7); g.fill(); } }, { rep: [4, 1] });
  J.malla(new THREE.CylinderGeometry(0.46, 0.36, 0.44, 18, 1, true), J.mat(0xffffff, 0.85, 0, { map: texMimbre, side: THREE.DoubleSide }), 0, 0.22, 0, { padre: globo });
  J.malla(new THREE.CircleGeometry(0.36, 18).rotateX(-Math.PI / 2), J.mat(0x8a5a3c, 0.9), 0, 0.02, 0, { padre: globo });
  J.malla(new THREE.TorusGeometry(0.46, 0.045, 8, 24).rotateX(Math.PI / 2), J.mat(0x7a4e32, 0.7), 0, 0.44, 0, { padre: globo });
  const gSoga = new THREE.CylinderGeometry(0.008, 0.008, 1, 4).translate(0, 0.5, 0), mSoga = J.mat(0x6a5040, 0.9);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4, x0 = Math.cos(a) * 0.44, z0 = Math.sin(a) * 0.44, x1 = Math.cos(a) * 0.2, z1 = Math.sin(a) * 0.2; const s = J.malla(gSoga, mSoga, x0, 0.44, z0, { padre: globo, cast: false }); const d = V3(x1 - x0, 0.56, z1 - z0); s.scale.y = d.length(); s.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); }
  J.malla(new THREE.CylinderGeometry(0.06, 0.08, 0.1, 10), J.mat(0x8b93a8, 0.3, 0.7), 0, 0.92, 0, { padre: globo, cast: false });
  const llama = E.glow(0, 1.02, 0, 0xffa040, 0.5, 0.9, globo);
  const colgante = new THREE.Group(); globo.add(colgante);
  J.malla(new THREE.CylinderGeometry(0.01, 0.01, CUERDA, 4).translate(0, -CUERDA / 2, 0), mSoga, 0, 0, 0, { padre: colgante, cast: false });
  J.malla(new THREE.TorusGeometry(0.05, 0.014, 6, 14, Math.PI * 1.4).rotateZ(Math.PI * 0.8), J.mat(0x9aa3b8, 0.3, 0.8), 0, -CUERDA - 0.02, 0, { padre: colgante, cast: false });
  const sombraGuia = J.sombraBlob(0.5, 0.42);

  // ---------------- pájaros que cruzan
  const ala = new THREE.BufferGeometry(); ala.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.06, 0, 0, 0.06, 0.26, 0, 0.02], 3)); ala.computeVertexNormals();
  const imPajaros = new THREE.InstancedMesh(ala, J.mat(0x3a3f5c, 0.8, 0, { side: THREE.DoubleSide }), 12); imPajaros.frustumCulled = false; imPajaros.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(imPajaros);
  const pajaros = Array.from({ length: 6 }, (_, i) => ({ x: 99, y: 0, z: -3 - (i % 3), v: 0, f: rnd(9, 12), dir: 1 }));
  const dO = new THREE.Object3D();

  // ---------------- tu JBuddy en la canasta
  const pet = await J.cargarMascota({ alto: 0.86 });
  globo.add(pet.grupo); pet.grupo.position.set(0, 0.2, 0); pet.yaw = 0; pet.grupo.rotation.y = 0;

  // ---------------- estado
  const torre = []; const cayendo = [];
  let topY = BASE_Y, topX = 0, topW = BASE_W, n = 0, vidas = 3, combo = 0, perfectos = 0, mejorCombo = 0;
  let colgado = null, estado = 'espera', esperaT = 0, fase = rnd(0, 6), theta = 0, omegaT = 0, gx = 0, gxv = 0, globoY = 0, sway = 0, swayV = 0, viento = 0, ultimoTipo = 'cubo';
  const tmp = V3(), tmp2 = V3();
  const elegirTipo = () => { if (n < 4) return 'cubo'; const ops = n < 9 ? ['cubo', 'cubo', 'cil', 'arco'] : ['cubo', 'cil', 'arco', 'largo', 'cil']; let t = pick(ops); if (t === ultimoTipo && Math.random() < 0.5) t = pick(ops); ultimoTipo = t; return t; };
  const prepararBloque = () => { colgado = nuevoBloque(elegirTipo(), COLORES[(n + Math.floor(rnd(0, 2))) % COLORES.length]); colgado.esc = 0.01; colgado.aparece = 0; estado = 'colgado'; J.sfx.pop(2); };
  const dif = () => ({ A: Math.min(1.25, 0.5 + n * 0.034), w: Math.min(2.5, 1.1 + n * 0.05) });
  // base del bloque colgado en el mundo (con el péndulo)
  const posColgado = (out) => { const L = CUERDA + 0.06 + colgado.h; return out.set(globo.position.x + Math.sin(theta) * L, globo.position.y - Math.cos(theta) * L, 0); };
  J.dbg = {
    estado: () => ({ n, vidas, combo, perfectos, puntos: J.puntos, estado }),
    // dónde caería el bloque si se suelta ahora (desvío respecto del centro de la torre)
    aterrizaje: () => { if (estado !== 'colgado' || !colgado || colgado.esc < 0.9) return null; posColgado(tmp2); const vx = velX() * 0.12, tc = Math.sqrt(Math.max(0, 2 * (tmp2.y - topY)) / 14); return tmp2.x + vx * tc - topX; },
  };
  let vxGlobo = 0;
  const velX = () => vxGlobo + omegaT * (CUERDA + 0.3);

  // ---------------- soltar
  J.input({
    down() {
      if (estado !== 'colgado' || !colgado || colgado.esc < 0.85) return;
      posColgado(tmp); const b = colgado; colgado = null; estado = 'cae';
      b.x = tmp.x; b.y = tmp.y; b.rz = theta; b.vx = velX() * 0.12; b.vy = 0; b.w0 = 0; b.modo = 'suelto'; cayendo.push(b);
      J.sfx.whoosh(); pet.mirarA(tmp); pet.saltar(0.12, 0.3);
    },
  });

  const apoyar = (b) => {
    const dx = b.x - topX;
    if (Math.abs(dx) <= topW / 2 + 1e-3) {
      // apoyado: ¿perfecto, bien o al borde?
      const perfecto = Math.abs(dx) < PERFECTO; if (perfecto) b.x = topX;
      b.y = topY; b.rz = 0; b.modo = 'torre'; torre.push(b); n++;
      topY += b.h; topX = b.x; topW = b.tipo === 'arco' ? b.w * 0.92 : b.w;
      swayV += clamp(dx, -0.4, 0.4) * 3 + (perfecto ? 0 : Math.sign(dx) * 0.2);
      tmp.set(b.x, b.y + 0.02, 0); J.polvo(tmp, 6); J.sacudir(0.035, 0.2); J.sfx.madera(1); J.sfx.golpe(0.35);
      let pts = 1;
      if (perfecto) { combo++; perfectos++; mejorCombo = Math.max(mejorCombo, combo); pts += 1 + Math.max(0, combo - 1); J.sfx.tono(523 * Math.pow(2, Math.min(combo, 12) / 12), 0.22, { tipo: 'triangle', vol: 0.13 }); J.sfx.estrella(); J.estrellitas(tmp.set(b.x, b.y + b.h, 0), 14); J.onda(tmp.set(b.x, b.y + b.h + 0.01, 0), { color: 0xfff3a8, r: 1.2, suelo: true }); J.flota(tmp.set(b.x, b.y + b.h + 0.5, 0), combo >= 2 ? `¡Perfecto x${combo}!` : '¡Perfecto!', { color: '#ffd23c', size: 30 }); pet.emote('estrella', 0.9); if (combo >= 3) pet.festejar(0.9); }
      else { combo = 0; if (Math.abs(dx) > topW * 0.36) { J.flota(tmp.set(b.x, b.y + b.h + 0.45, 0), '¡Justito!', { size: 24, color: '#cfe0ff' }); pet.sorpresa(); } else J.flota(tmp.set(b.x, b.y + b.h + 0.4, 0), '+1', { size: 26 }); }
      J.sumar(pts); J.hud.combo(combo, 'Perfectos'); J.hud.ronda(`${n} ${n === 1 ? 'piso' : 'pisos'}`);
      if (n % 10 === 0) { J.banner(`¡${n} pisos!`, { sub: n >= 30 ? '¡Tocando las estrellas!' : n >= 20 ? '¡Más alto que las nubes!' : '¡Qué torre!', color: '#ffd23c' }); J.confeti(tmp.set(b.x, b.y + 1.2, 0.5), 60, { vel: 4 }); J.sfx.aplausos(1.2); J.sfx.fanfarria(); pet.festejar(1.4, 'corazon'); }
      esperaT = 0.45; estado = 'subiendo';
      return true;
    }
    return false;
  };
  const perder = (b, borde) => {
    b.modo = 'perdido'; b.vida = 0;
    if (borde) { const s = Math.sign(b.x - topX) || 1; b.vx = s * 1.5; b.w0 = -s * 5.5; b.vy = Math.max(b.vy * 0.25, 0.8); J.sfx.madera(0.8); }
    vidas--; combo = 0; J.hud.vidas(vidas, 3); J.hud.combo(0);
    J.sfx.caida(); J.sacudir(0.12, 0.35); J.flash('#ff6b6b');
    J.banner(vidas > 0 ? '¡Se cayó!' : '¡Se terminó!', { sub: vidas > 0 ? `Te ${vidas === 1 ? 'queda 1 vida' : `quedan ${vidas} vidas`}` : `${n} pisos`, color: '#ffb0b0' });
    pet.lamentar(1.3);
    if (vidas <= 0) { estado = 'fin'; J.timeout(terminar, 1500); } else { esperaT = 0.7; estado = 'subiendo'; }
  };
  const terminar = () => {
    const p = J.puntos;
    J.terminar(p, { titulo: n >= 30 ? '¡Torre hasta las estrellas!' : n >= 18 ? '¡Torre gigante!' : n >= 8 ? '¡Linda torre!' : '¡A seguir apilando!', sub: `${n} pisos · ${perfectos} perfectos` });
  };

  // ---------------- bucle
  const cam = J.cam; globoY = topY + HUECO + 0.6 + CUERDA;
  globo.position.set(0, globoY, 0); cam.p.set(0, topY + 2.75, 6.9); cam.m.set(0, topY + 1.2, 0);
  const update = (dt) => {
    const { A, w } = dif();
    // vaivén del globo (y ráfagas de viento a partir del piso 10)
    fase += w * dt;
    const vNuevo = n >= 10 ? Math.sin(J.t * 0.37) * Math.sin(J.t * 1.3 + 1) * 0.32 * Math.min(1, (n - 9) / 6) : 0;
    if (Math.abs(vNuevo) > 0.2 && Math.abs(viento) <= 0.2) J.sfx.whoosh();
    viento = vNuevo;
    const xObj = topX * 0.85 + A * Math.sin(fase) + viento;
    const xAnt = gx; gx = xObj; vxGlobo = (gx - xAnt) / Math.max(dt, 1e-3);
    const ax = -A * w * w * Math.sin(fase);
    // péndulo del bloque colgado
    const L = 0.55; omegaT += (-(9.8 / L) * Math.sin(theta) - (ax * 0.22) / L * Math.cos(theta) - 3.2 * omegaT) * dt; theta = clamp(theta + omegaT * dt, -0.6, 0.6);
    const bob = n >= 18 ? Math.sin(J.t * 1.7) * 0.18 : 0;
    globoY = damp(globoY, topY + HUECO + (colgado ? colgado.h : 0.5) + 0.06 + CUERDA + bob, 3, dt);
    globo.position.set(gx, globoY, 0); globo.rotation.z = -clamp(vxGlobo * 0.05, -0.12, 0.12); colgante.rotation.z = theta - globo.rotation.z;

    if (estado === 'espera') { if (J.jugando) prepararBloque(); }
    else if (estado === 'subiendo') { esperaT -= dt; if (esperaT <= 0) prepararBloque(); }
    if (colgado) {
      colgado.aparece += dt; colgado.esc = colgado.aparece < 0.25 ? (colgado.aparece / 0.25) * 1.15 : Math.max(1, 1.15 - (colgado.aparece - 0.25) * 0.6);
      posColgado(tmp); colgado.x = tmp.x; colgado.y = tmp.y; colgado.rz = theta; pet.mirarA(tmp);
      // sombra que marca dónde va a caer
      const dx = tmp.x - topX, sobre = Math.abs(dx) < topW / 2 + colgado.w / 2;
      sombraGuia.visible = sobre; sombraGuia.position.set(tmp.x, topY + 0.012, 0); sombraGuia.scale.set(colgado.w * 1.3, 1, 0.9);
      sombraGuia.material.opacity = Math.abs(dx) < PERFECTO ? 0.6 : 0.36;
    } else sombraGuia.visible = false;

    // bloques en el aire
    for (let i = cayendo.length - 1; i >= 0; i--) {
      const b = cayendo[i];
      b.vy -= 14 * dt; b.y += b.vy * dt; b.x += b.vx * dt; b.rz += b.w0 * dt;
      if (b.modo === 'suelto') {
        b.rz = damp(b.rz, 0, 8, dt);
        if (b.y <= topY) {
          const dx = b.x - topX;
          if (apoyar(b)) { cayendo.splice(i, 1); continue; }
          if (Math.abs(dx) < topW / 2 + b.w / 2) { b.y = topY + 0.01; perder(b, true); } else perder(b, false);
        }
      } else if (b.modo === 'perdido') {
        b.vida += dt;
        if (b.y <= 0 && b.vy < 0) { b.y = 0; b.vy = -b.vy * 0.3; b.vx *= 0.5; b.w0 *= 0.4; if (Math.abs(b.vy) > 0.5) { J.sfx.madera(0.5); J.polvo(tmp.set(b.x, 0.05, 0), 5); } }
        if (b.vida > 2.2) b.esc -= dt * 2.5;
        if (b.esc <= 0.02 || b.y < globo.position.y - 14) { soltarSlot(b); cayendo.splice(i, 1); }
      }
    }
  };
  J.post = (dt) => {
    // la torre se hamaca desde abajo después de cada golpe
    swayV += (-34 * sway - 4.2 * swayV) * dt; sway += swayV * dt * 0.06;
    const alto = Math.max(0.5, topY - BASE_Y);
    for (const b of torre) { const k = Math.pow((b.y - BASE_Y) / alto, 1.4); dibujar(b, sway * k, -sway * k * 0.12); }
    if (colgado) dibujar(colgado); for (const b of cayendo) dibujar(b);
    for (const t in IM) { IM[t].instanceMatrix.needsUpdate = true; if (IM[t].instanceColor) IM[t].instanceColor.needsUpdate = true; }
    // cielo según la altura
    const k1 = clamp((topY - 4.5) / 5, 0, 1), k2 = clamp((topY - 10) / 5, 0, 1);
    const A0 = k2 > 0 ? CIELOS[1] : CIELOS[0], B0 = k2 > 0 ? CIELOS[2] : CIELOS[1], kk = k2 > 0 ? k2 : k1;
    cielo.colores(A0.a, A0.m, A0.b, kk, B0.a, B0.m, B0.b); cielo.noche(k2);
    scene.fog.color.copy(cNiebla.setHex(A0.niebla).lerp(cTmp.setHex(B0.niebla), kk));
    J.sol.color.copy(cSol.setHex(A0.sol).lerp(cTmp.setHex(B0.sol), kk)); J.sol.intensity = lerp(A0.si, B0.si, kk); J.hemi.intensity = lerp(A0.hemi, B0.hemi, kk);
    nubesCerca.material.emissiveIntensity = lerp(0.28, 0.04, k2); nubesCerca.material.color.setScalar(lerp(1, 0.55, k2));
    luna.material.opacity = k2; luna.position.set(cam.p.x + 9, cam.p.y + 7, -45);
    brillos.userData.op = k2 * 0.85;
    llama.scale.setScalar(0.45 + Math.sin(J.t * 23) * 0.05 + Math.sin(J.t * 7) * 0.04); llama.material.opacity = 0.75 + Math.sin(J.t * 17) * 0.15;
    aspas.rotation.z -= dt * (1.2 + viento * 4);
    J.sombra(topX, topY - 1.2, 0, 3.4, 30, [3, 8, 5]);
    // pájaros: cada tanto cruza una bandada a la altura de la torre
    for (let i = 0; i < pajaros.length; i++) {
      const p = pajaros[i];
      if (Math.abs(p.x) > 14) { if (Math.random() < dt * 0.08) { p.dir = Math.random() < 0.5 ? 1 : -1; p.x = -13 * p.dir - i * 0.5 * p.dir; p.y = cam.p.y + rnd(-1, 3.2); p.v = rnd(1.4, 2.2); } else { imPajaros.setMatrixAt(i * 2, cero); imPajaros.setMatrixAt(i * 2 + 1, cero); continue; } }
      p.x += p.v * p.dir * dt; const fl = Math.sin(J.t * p.f + i) * 0.7;
      for (let s = 0; s < 2; s++) { dO.position.set(p.x, p.y + Math.sin(J.t * 2 + i) * 0.1, p.z); dO.rotation.set(0, p.dir > 0 ? 0 : Math.PI, 0); dO.rotateY(s ? Math.PI / 2 : -Math.PI / 2); dO.rotateZ(s ? fl : fl); dO.scale.setScalar(1); dO.updateMatrix(); imPajaros.setMatrixAt(i * 2 + s, dO.matrix); }
    }
    imPajaros.instanceMatrix.needsUpdate = true;
    // cámara: sube con la torre y acompaña un poco el vaivén
    cam.p.x = damp(cam.p.x, topX * 0.7 + gx * 0.18, 2, dt); cam.p.y = damp(cam.p.y, topY + 2.75, 2.2, dt); cam.p.z = 6.9;
    cam.m.x = damp(cam.m.x, topX * 0.7 + gx * 0.12, 2, dt); cam.m.y = damp(cam.m.y, topY + 1.2, 2.2, dt); cam.m.z = 0;
  };
  J.hud.vidas(3, 3); J.hud.ronda('0 pisos');
  return J.arrancar(update, { alEmpezar: () => J.hud.ayuda('Tocá para soltar el bloque', 2400) });
}
