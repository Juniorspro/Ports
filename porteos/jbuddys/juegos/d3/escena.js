// Escenografía procedural compartida de los minijuegos 3D: árboles, pasto y flores con viento, nubes, vallas, farolas, guirnaldas,
// banderines, agua, montañas, casitas, carteles... Todo lo repetido va en InstancedMesh (1 draw call por tipo) con geometrías y
// materiales compartidos dentro de la partida; el viento se calcula en el vértice (sin costo de CPU).
import * as THREE from 'three';
import { t as tr } from '../../idioma.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

export function crearEscena(J) {
  const { scene } = J;
  const col = new THREE.Color();
  const d = new THREE.Object3D(); d.rotation.order = 'YXZ';
  const E = { update: [] };
  J.desechables = J.desechables || [];

  // pieza con color de vértice (para fundir varias en una sola malla y dibujarlas de una vez)
  const parte = (geo, hex, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0, ry = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.scale(sx, sy, sz); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    if (Array.isArray(hex)) { // degradado vertical [abajo, arriba]
      g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y, ca = new THREE.Color(hex[0]), cb = new THREE.Color(hex[1]);
      for (let i = 0; i < n; i++) { col.copy(ca).lerp(cb, (g.attributes.position.getY(i) - y0) / Math.max(1e-4, y1 - y0)); c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    } else { col.setHex(hex); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); if (g.attributes.uv1) g.deleteAttribute('uv1');
    return g;
  };
  const fundir = (partes) => { const g = mergeGeometries(partes, false); partes.forEach((p) => p.dispose()); return g; };
  const mats = {};
  const matV = (rough = 0.8, extra = {}, clave = '') => {
    const k = rough + '|' + clave; if (mats[k] && !Object.keys(extra).length) return mats[k];
    const m = J.mat(0xffffff, rough, 0, { vertexColors: true, ...extra }); if (!Object.keys(extra).length || clave) mats[k] = m; return m;
  };
  const G = {
    cil: new THREE.CylinderGeometry(1, 1, 1, 8), cil4: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), cono: new THREE.ConeGeometry(1, 1, 9), esf: new THREE.IcosahedronGeometry(1, 1), esf0: new THREE.IcosahedronGeometry(1, 0), esf2: new THREE.IcosahedronGeometry(1, 2),
    caja: new THREE.BoxGeometry(1, 1, 1), disco: new THREE.CylinderGeometry(1, 1, 1, 20), esfera: new THREE.SphereGeometry(1, 16, 12),
  };
  Object.assign(E, { parte, fundir, matV, G });
  const cajas = {};
  // caja con bordes redondeados (geometría cacheada por medida)
  E.caja = (w, h, dd, r = 0.08, seg = 2) => { const k = [w, h, dd, r, seg].join(','); if (!cajas[k]) { cajas[k] = new RoundedBoxGeometry(w, h, dd, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, dd / 2 - 1e-3)); J.desechables.push(cajas[k]); } return cajas[k]; };
  E.cajaV = (hex, w, h, dd, r = 0.08, x = 0, y = 0, z = 0, ry = 0) => parte(E.caja(w, h, dd, r), hex, x, y, z, 1, 1, 1, 0, 0, ry);

  // lote instanciado fijo: lista de {x,y,z,ry,rx,rz,s,sx,sy,sz,color}
  E.lote = (geo, mat, lista, { cast = true, recv = true, color = false } = {}) => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, lista.length)); m.castShadow = cast; m.receiveShadow = recv;
    lista.forEach((o, i) => {
      d.position.set(o.x, o.y || 0, o.z); const s = o.s ?? 1; d.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); d.scale.set(o.sx ?? s, o.sy ?? s, o.sz ?? s); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
      if (color) m.setColorAt(i, col.setHex(o.color ?? 0xffffff));
    });
    m.count = lista.length; m.computeBoundingSphere(); scene.add(m); return m;
  };
  // cuerda que cuelga entre a y b (curva real)
  E.cuerda = (a, b, caida, color = 0x6a5a7a, grosor = 0.014) => {
    const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * caida, a[2] + (b[2] - a[2]) * t)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, grosor, 4), J.mat(color, 0.8)); scene.add(m); return m;
  };
  const curvaY = (a, b, t, caida) => a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * caida;

  // ---------------- suelo con textura pintada (manchas suaves, sin repetir a la vista)
  E.texSuelo = ({ base = '#8fd18a', manchas = ['#7cc47a', '#a3dc95', '#86cb83'], n = 140, tam = [10, 40], rep = 4, rayas = null, px = 512 } = {}) => J.canvasTex(px, px, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, r = rnd(tam[0], tam[1]); g.globalAlpha = rnd(0.25, 0.6); g.fillStyle = pick(manchas); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + ox, y + oy, r, r * rnd(0.5, 1), rnd(0, 3), 0, 7); g.fill(); } }
    g.globalAlpha = 1; if (rayas) rayas(g, w, h);
  }, { rep: [rep, rep] });
  E.suelo = ({ w = 60, d = 60, color = 0xffffff, tex = null, y = 0, rough = 0.95, seg = 1 } = {}) => {
    const m = J.malla(new THREE.PlaneGeometry(w, d, seg, seg).rotateX(-Math.PI / 2), J.mat(color, rough, 0, tex ? { map: tex } : {}), 0, y, 0, { cast: false }); return m;
  };

  // ---------------- vegetación (con viento en el vértice)
  const matArbol = () => E._mA || (E._mA = J.viento(matV(0.85, { flatShading: true }, 'arbol'), { amp: 0.022, frec: 1.3 }));
  const geoPino = (nieve, tono) => {
    const p = [parte(G.cil, 0x7a4e32, 0, 0.32, 0, 0.13, 0.64, 0.13)];
    [[0.98, 1.25, 1.0], [0.78, 1.1, 1.65], [0.56, 0.98, 2.25]].forEach(([r, h, y], i) => {
      p.push(parte(G.cono, [tono[i], tono[Math.min(2, i + 1)]], 0, y, 0, r, h, r, 0, 0, i * 0.5));
      if (nieve) p.push(parte(G.cono, 0xf4f8ff, 0, y + h * 0.2, 0, r * 0.8, h * 0.62, r * 0.8, 0, 0, i * 0.5));
    });
    return fundir(p);
  };
  E.pinos = (lista, { nieve = false, tono = [0x2f8a5f, 0x3fa070, 0x5cbf86], cast = true } = {}) => E.lote(geoPino(nieve, tono), matArbol(), lista, { cast });
  E.redondos = (lista, { hoja = [0x4fae6e, 0x7fd394], flor = 0, tronco = 0x8a5a3c, cast = true } = {}) => {
    const p = [parte(G.cil, tronco, 0, 0.55, 0, 0.13, 1.1, 0.13)];
    [[0, 1.45, 0, 0.78, G.esf], [-0.42, 1.18, 0.12, 0.52, G.esf0], [0.44, 1.22, -0.1, 0.55, G.esf], [0.06, 1.92, 0.05, 0.5, G.esf0]].forEach(([x, y, z, r, gg]) => p.push(parte(gg, hoja, x, y, z, r, r * 0.9, r)));
    if (flor) for (let i = 0; i < 8; i++) { const a = i * 2.4; p.push(parte(G.esf0, flor, Math.cos(a) * 0.68, 1.2 + (i % 3) * 0.32, Math.sin(a) * 0.68, 0.09, 0.09, 0.09)); }
    return E.lote(fundir(p), matArbol(), lista, { cast });
  };
  E.arbustos = (lista, hoja = [0x3f9c62, 0x6cc98a], flor = 0, cast = false) => {
    const p = [parte(G.esf, hoja, 0, 0.3, 0, 0.46, 0.4, 0.42), parte(G.esf0, hoja, 0.36, 0.22, 0.1, 0.32, 0.27, 0.3), parte(G.esf0, hoja, -0.34, 0.2, -0.05, 0.33, 0.26, 0.3)];
    if (flor) for (let i = 0; i < 6; i++) { const a = i * 1.9; p.push(parte(G.esf0, flor, Math.cos(a) * 0.38, 0.3 + (i % 2) * 0.15, Math.sin(a) * 0.32, 0.06, 0.06, 0.06)); }
    return E.lote(fundir(p), matArbol(), lista, { cast });
  };
  // matas de pasto (3 hojas cruzadas, degradé de la base a la punta); color por instancia
  E.pasto = (lista, { abajo = 0x3d8f4f, arriba = 0x9be07c, alto = 0.32, amp = 0.25 } = {}) => {
    const hoja = new THREE.BufferGeometry();
    hoja.setAttribute('position', new THREE.Float32BufferAttribute([-0.045, 0, 0, 0.045, 0, 0, 0.012, alto * 0.55, 0.01, -0.012, alto * 0.55, 0.01, 0.0, alto, 0.02], 3));
    hoja.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4]); hoja.computeVertexNormals();
    const ps = [0, 1, 2].map((i) => parte(hoja, [abajo, arriba], Math.cos(i * 2.1) * 0.05, 0, Math.sin(i * 2.1) * 0.05, 1, rnd(0.8, 1.2), 1, rnd(-0.25, 0.25), rnd(-0.25, 0.25), i * 1.05));
    hoja.dispose();
    const g = fundir(ps); g.computeVertexNormals();
    const m = E._mP || (E._mP = J.viento(J.mat(0xffffff, 0.9, 0, { vertexColors: true, side: THREE.DoubleSide }), { amp, frec: 2.1 }));
    return E.lote(g, m, lista.map((o) => ({ ...o, ry: o.ry ?? rnd(0, 6.28), color: o.color ?? col.setHSL(rnd(0.25, 0.32), rnd(0.45, 0.6), rnd(0.55, 0.72)).getHex() })), { cast: false, color: true });
  };
  E.flores = (lista, colores = [0xff8fb8, 0xffd36b, 0xffffff, 0xb59cff, 0xff9b6b]) => {
    const mt = E._mF || (E._mF = J.viento(J.mat(0xffffff, 0.7, 0, { vertexColors: true }), { amp: 0.3, frec: 2.0 }));
    const tallo = E.lote(fundir([parte(G.cil4, 0x4da36c, 0, 0.19, 0, 0.02, 0.38, 0.02), parte(G.esf0, 0x5cbf74, 0.06, 0.12, 0, 0.07, 0.025, 0.04)]), mt, lista, { cast: false });
    const pet = [parte(new THREE.CylinderGeometry(1, 0.45, 1, 10, 1), 0xffffff, 0, 0.39, 0, 0.12, 0.035, 0.12)];
    pet.push(parte(G.esf0, 0xffc93a, 0, 0.415, 0, 0.045, 0.03, 0.045));
    const cabeza = E.lote(fundir(pet), mt, lista.map((o) => ({ ...o, color: o.color ?? pick(colores) })), { cast: false, color: true });
    return [tallo, cabeza];
  };
  E.rocas = (lista, color = [0x8d97ab, 0xb8c1d3]) => {
    const g = new THREE.IcosahedronGeometry(0.5, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.18 * Math.sin(x * 9 + z * 5) * Math.cos(y * 8 + x * 3); p.setXYZ(i, x * k, Math.max(y * k * 0.72, -0.12), z * k); }
    const g2 = parte(g, color, 0, 0.1, 0); g.dispose(); g2.computeVertexNormals();
    return E.lote(g2, matV(0.9, { flatShading: true }, 'roca'), lista);
  };
  E.colinas = (lista, colores = [0x7cc47a, 0xa8de96]) => {
    const g = parte(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), colores);
    return E.lote(g, matV(0.95, {}, 'colina'), lista.map((o) => ({ ...o, sy: o.h, sx: o.r, sz: o.r * (o.rz2 || 1) })), { cast: false });
  };
  E.montanias = (lista, { roca = [0x7d8db5, 0xa9b5d6], nieve = 0xf6f9ff } = {}) => {
    const g = new THREE.ConeGeometry(1, 1, 9, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.49 || y < -0.49) continue; const k = 1 + rnd(-0.12, 0.12); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    const ng = g.toNonIndexed(); g.dispose(); const n = ng.attributes.position.count, c = new Float32Array(n * 3), ca = new THREE.Color(roca[0]), cb = new THREE.Color(roca[1]), cn = new THREE.Color(nieve);
    for (let i = 0; i < n; i++) { const y = ng.attributes.position.getY(i) + 0.5; col.copy(ca).lerp(cb, y); if (y > 0.62) col.copy(cn); c.set([col.r, col.g, col.b], i * 3); }
    ng.setAttribute('color', new THREE.BufferAttribute(c, 3)); ng.deleteAttribute('uv'); ng.translate(0, 0.5, 0); ng.computeVertexNormals();
    return E.lote(ng, matV(0.95, { flatShading: true }, 'monte'), lista.map((o) => ({ ...o, sx: o.r, sz: o.r, sy: o.h })), { cast: false });
  };

  // ---------------- nubes que derivan
  E.nubes = (n = 8, { y = [8, 16], rx = 30, z = [-30, -8], vel = 0.4, color = 0xffffff, sombra = 0xc9d6f0, escala = 1, opacidad = 1 } = {}) => {
    const g = fundir([parte(G.esf2, [sombra, color], 0, 0, 0, 1.25, 0.85, 1), parte(G.esf, [sombra, color], 1.25, -0.12, 0.1, 0.95, 0.68, 0.85), parte(G.esf, [sombra, color], -1.2, -0.16, 0, 0.88, 0.62, 0.82), parte(G.esf, [sombra, color], 0.3, 0.5, 0, 0.82, 0.72, 0.8)]);
    const lista = Array.from({ length: n }, () => ({ x: rnd(-rx, rx), y: rnd(y[0], y[1]), z: rnd(z[0], z[1]), s: rnd(0.8, 1.7) * escala, sy: rnd(0.75, 1.05) * escala, v: rnd(0.6, 1.4) * vel }));
    const mat = J.mat(0xffffff, 1, 0, { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.28, transparent: opacidad < 1, opacity: opacidad, flatShading: false });
    const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
    const poner = () => { lista.forEach((o, i) => { d.position.set(o.x, o.y, o.z); d.rotation.set(0, 0, 0); d.scale.set(o.s, o.sy, o.s * 0.8); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; };
    poner();
    E.update.push((dt) => { for (const o of lista) { o.x += o.v * dt; if (o.x > rx + 6) o.x = -rx - 6; } poner(); });
    return m;
  };

  // ---------------- luces y muebles
  E.glow = (x, y, z, color = 0xffe2a0, tam = 1.4, op = 0.7, padre = scene) => {
    const m = new THREE.SpriteMaterial({ map: J.puntoTex(), color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    const s = new THREE.Sprite(m); s.position.set(x, y, z); s.scale.setScalar(tam); padre.add(s); return s;
  };
  E.farola = (x, z, { alto = 2.6, color = 0x4b4f7a, luz = 0xffd98a, brillo = 1, ry = 0 } = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const perfil = [[0.2, 0], [0.2, 0.08], [0.12, 0.14], [0.07, 0.3], [0.055, alto - 0.2], [0.09, alto - 0.12], [0.09, alto - 0.06]].map(([a, b]) => new THREE.Vector2(a, b));
    J.malla(new THREE.LatheGeometry(perfil, 12), J.mat(color, 0.45, 0.4), 0, 0, 0, { padre: g });
    const farol = J.malla(new THREE.LatheGeometry([[0.001, 0], [0.13, 0.02], [0.16, 0.2], [0.12, 0.34], [0.001, 0.36]].map(([a, b]) => new THREE.Vector2(a, b)), 12), new THREE.MeshBasicMaterial({ color: luz, toneMapped: false }), 0, alto - 0.06, 0, { padre: g, cast: false, recv: false });
    J.malla(new THREE.ConeGeometry(0.24, 0.16, 12), J.mat(color, 0.45, 0.4), 0, alto + 0.36, 0, { padre: g });
    E.glow(0, alto + 0.12, 0, luz, 1.4 * brillo, 0.55, g);
    g.userData.farol = farol; return g;
  };
  E.banco = (x, z, ry = 0, color = 0xd08a55) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const m = J.mat(color, 0.6), p = J.mat(0x4b4f7a, 0.45, 0.4);
    for (let i = 0; i < 3; i++) J.malla(E.caja(1.5, 0.06, 0.14, 0.025), m, 0, 0.44, -0.16 + i * 0.16, { padre: g });
    for (let i = 0; i < 2; i++) J.malla(E.caja(1.5, 0.12, 0.05, 0.025), m, 0, 0.62 + i * 0.17, -0.27, { padre: g }).rotation.x = -0.12;
    [-0.62, 0.62].forEach((px) => { J.malla(E.caja(0.06, 0.44, 0.42, 0.02), p, px, 0.22, 0, { padre: g }); J.malla(E.caja(0.06, 0.42, 0.06, 0.02), p, px, 0.66, -0.28, { padre: g }); });
    J.sombrasFijas([{ x, z, r: 0.9, sz: 0.45, ry }], 0.35);
    return g;
  };
  // cartel con bordes redondeados y texto que siempre entra
  E.cartel = (txt0, x, y, z, ry = 0, { w = 1.8, h = 0.8, fondo = '#fff7ef', color = '#2a6ef0', borde = '#d08a55', poste = true, prof = 0.1 } = {}) => {
    const txt = tr(txt0); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    const pw = 512, ph = Math.round((512 * h) / w);
    const tx = J.canvasTex(pw, ph, (c) => {
      c.fillStyle = fondo; c.fillRect(0, 0, pw, ph);
      let fs = Math.round(ph * 0.58); c.font = `${fs}px 'Lilita One', Nunito, sans-serif`;
      while (c.measureText(txt).width > pw * 0.86 && fs > 10) { fs -= 2; c.font = `${fs}px 'Lilita One', Nunito, sans-serif`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = fs * 0.16; c.strokeStyle = 'rgba(255,255,255,.9)'; c.strokeText(txt, pw / 2, ph / 2 + fs * 0.06); c.fillStyle = color; c.fillText(txt, pw / 2, ph / 2 + fs * 0.06);
    });
    J.malla(E.caja(w + 0.12, h + 0.12, prof, 0.05), J.mat(borde, 0.6), 0, 0, -0.01, { padre: g });
    J.malla(new THREE.PlaneGeometry(w, h), J.mat(0xffffff, 0.7, 0, { map: tx }), 0, 0, prof / 2 + 0.002, { padre: g, cast: false });
    if (poste && y > h / 2) { const L = y - h / 2 + 0.05; [-w * 0.32, w * 0.32].forEach((px) => J.malla(E.caja(0.1, L, 0.1, 0.03), J.mat(0x8a5a3c, 0.8), px, -h / 2 - L / 2 + 0.03, -0.03, { padre: g })); }
    return g;
  };
  E.valla = (x0, z0, x1, z1, { h = 0.85, color = 0xfffaf0, paso = 0.32, tablas = true } = {}) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / paso) + 1), ry = Math.atan2(-(z1 - z0), x1 - x0);
    const tab = [], rieles = [];
    if (tablas) for (let i = 0; i < n; i++) { const t = i / (n - 1); tab.push({ x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, ry }); }
    [0.3, 0.66].forEach((k) => rieles.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: h * k, sx: L, ry }));
    const gT = E._gTabla || (E._gTabla = fundir([parte(E.caja(0.13, h, 0.05, 0.02), 0xffffff, 0, h / 2, 0), parte(G.cono, 0xffffff, 0, h + 0.05, 0, 0.092, 0.1, 0.035, 0, 0, Math.PI / 4)]));
    const gR = E._gRiel || (E._gRiel = new THREE.BoxGeometry(1, 0.07, 0.04));
    const m = J.mat(color, 0.7);
    if (tablas) E.lote(gT, m, tab.map((o) => ({ ...o, z: o.z + 0.035 * Math.cos(ry), x: o.x + 0.035 * Math.sin(ry) })));
    E.lote(gR, m, rieles.map((o) => ({ ...o, z: o.z - 0.01 * Math.cos(ry) })));
  };
  E.banderines = (a, b, n = 10, colores = [0xff6b9a, 0xffd23c, 0x5fd0ff, 0x3ccf5b, 0xa98bff], caida = 0.5) => {
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.4, 0], 3)); tri.computeVertexNormals();
    const lista = [], ry = Math.atan2(b[0] - a[0], b[2] - a[2]) - Math.PI / 2;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; lista.push({ x: a[0] + (b[0] - a[0]) * t, y: curvaY(a, b, t, caida), z: a[2] + (b[2] - a[2]) * t, ry, color: colores[i % colores.length] }); }
    const mt = E._mB || (E._mB = J.viento(J.mat(0xffffff, 0.7, 0, { side: THREE.DoubleSide }), { amp: 0.45, frec: 3.2, signo: -1 }));
    const m = E.lote(tri, mt, lista, { cast: false, recv: false, color: true });
    E.cuerda(a, b, caida); return m;
  };
  // guirnalda de focos que titilan (focos + halos en 2 draw calls)
  E.guirnalda = (a, b, n = 12, colores = [0xff8fb8, 0xffe27a, 0x8ad3ff, 0x8fe3c3], caida = 0.6) => {
    const g = new THREE.SphereGeometry(0.06, 8, 6), mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; scene.add(m);
    const pg = new THREE.BufferGeometry(), pp = new Float32Array(n * 3), pc = new Float32Array(n * 3);
    const pos = [], cs = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; const p = [a[0] + (b[0] - a[0]) * t, curvaY(a, b, t, caida) - 0.05, a[2] + (b[2] - a[2]) * t]; pos.push(p); pp.set(p, i * 3); cs.push(new THREE.Color(colores[i % colores.length])); d.position.set(...p); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, cs[i]); }
    pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); const ca = new THREE.BufferAttribute(pc, 3); pg.setAttribute('color', ca);
    const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.42, map: J.puntoTex(), vertexColors: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
    pts.frustumCulled = false; scene.add(pts);
    let t = rnd(0, 9); const c2 = new THREE.Color();
    E.update.push((dt) => { t += dt; for (let i = 0; i < n; i++) { const k = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.7); c2.copy(cs[i]).multiplyScalar(0.5 + k * 0.7); m.setColorAt(i, c2); pc[i * 3] = cs[i].r * k; pc[i * 3 + 1] = cs[i].g * k; pc[i * 3 + 2] = cs[i].b * k; } m.instanceColor.needsUpdate = true; ca.needsUpdate = true; });
    E.cuerda(a, b, caida, 0x3a3048, 0.01);
    return m;
  };
  E.globos = (lista, colores = [0xff6b9a, 0xffd23c, 0x5fd0ff, 0xa98bff, 0x3ccf5b]) => {
    const gb = fundir([parte(new THREE.SphereGeometry(0.5, 16, 12), 0xffffff, 0, 0, 0, 1, 1.18, 1), parte(G.cono, 0xffffff, 0, -0.62, 0, 0.08, 0.12, 0.08, Math.PI)]);
    const base = lista.map((o, i) => ({ ...o, color: o.color ?? colores[i % colores.length] }));
    const m = E.lote(gb, J.mat(0xffffff, 0.22, 0, { vertexColors: true, envMapIntensity: 1 }), base, { cast: false, color: true });
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
    const hilo = E.lote(new THREE.CylinderGeometry(0.006, 0.006, 1, 3).translate(0, -0.5, 0), J.mat(0xffffff, 0.8), base.map((o) => ({ x: o.x, y: o.y - 0.68 * (o.s ?? 1), z: o.z, sy: 1.4, s: 1 })), { cast: false });
    let t = rnd(0, 9);
    E.update.push((dt) => { t += dt; base.forEach((o, i) => { const s = o.s ?? 1; d.position.set(o.x + Math.sin(t * 0.5 + i) * 0.05, o.y + Math.sin(t * 0.8 + i) * 0.1, o.z); d.rotation.set(0, 0, Math.sin(t * 0.6 + i * 2) * 0.07); d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.instanceMatrix.needsUpdate = true; });
    return [m, hilo];
  };
  // casita low-poly con ventanas encendidas
  E.casitas = (lista) => {
    const p = [];
    const pared = E.caja(1.6, 1.2, 1.3, 0.06), techo = new THREE.CylinderGeometry(0.01, 1.15, 0.8, 4, 1);
    p.push(parte(pared, 0xffffff, 0, 0.6, 0));
    p.push(parte(techo, 0xffffff, 0, 1.6, 0, 1.08, 1, 0.94, 0, 0, Math.PI / 4));
    p.push(parte(E.caja(0.32, 0.6, 0.06, 0.03), 0x7a4e32, 0, 0.32, 0.66));
    p.push(parte(E.caja(0.2, 0.45, 0.2, 0.03), 0xb9746a, 0.45, 1.85, -0.2));
    const geo = fundir(p);
    const ventanas = fundir([parte(E.caja(0.34, 0.3, 0.04, 0.03, 1), 0xffffff, -0.48, 0.72, 0.66), parte(E.caja(0.34, 0.3, 0.04, 0.03, 1), 0xffffff, 0.48, 0.72, 0.66)]);
    E.lote(geo, matV(0.8, {}, 'casa'), lista.map((o) => ({ ...o })), { color: true, cast: false });
    E.lote(ventanas, new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }), lista.map((o) => ({ ...o, color: undefined })), { cast: false, recv: false });
  };

  // ---------------- agua con olas, fresnel y destellos (shader propio, con niebla)
  E.agua = ({ w = 40, d: dd = 40, y = 0, hondo = 0x2f8fd0, claro = 0x7fd6f0, cielo = 0xdff4ff, sol = [0.4, 0.5, -0.7], amp = 0.05, seg = 48 } = {}) => {
    const u = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { cH: { value: new THREE.Color(hondo) }, cC: { value: new THREE.Color(claro) }, cS: { value: new THREE.Color(cielo) }, sol: { value: new THREE.Vector3(...sol).normalize() }, amp: { value: amp } }]);
    u.uT = J.uTiempo;
    const mat = new THREE.ShaderMaterial({
      uniforms: u, fog: true, transparent: false,
      vertexShader: `uniform float uT, amp; varying vec3 vW; varying vec3 vN; varying float vF;
        #include <fog_pars_vertex>
        void main(){ vec3 p = position; vec4 wp0 = modelMatrix * vec4(p,1.0);
          float a1 = wp0.x*1.1 + uT*1.3, a2 = wp0.z*1.5 - uT*1.05, a3 = (wp0.x+wp0.z)*2.3 + uT*2.1;
          float h = (sin(a1) + sin(a2)*0.8 + sin(a3)*0.35) * amp;
          float dx = (cos(a1)*1.1 + cos(a3)*0.35*2.3) * amp, dz = (cos(a2)*0.8*1.5 + cos(a3)*0.35*2.3) * amp;
          p.z += h; vec4 wp = modelMatrix * vec4(p,1.0); vW = wp.xyz; vN = normalize(vec3(-dx, 1.0, -dz)); vF = h / max(amp, 1e-4);
          vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `uniform vec3 cH, cC, cS, sol; uniform float uT; varying vec3 vW; varying vec3 vN; varying float vF;
        #include <fog_pars_fragment>
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        void main(){ vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN);
          float fr = pow(1.0 - max(dot(v, n), 0.0), 4.0);
          vec3 c = mix(cH, cC, 0.35 + 0.25 * vF); c = mix(c, cS, clamp(fr * 0.8, 0.0, 0.66));
          vec3 r = reflect(-v, n); float sp = pow(max(dot(r, normalize(sol)), 0.0), 140.0);
          vec2 cel = floor(vW.xz * 11.0); float tw = step(0.975, h21(cel + floor(uT * 3.0)));
          c += vec3(1.0, 0.95, 0.85) * (sp * 0.9 + tw * sp * 2.2);
          c += vec3(0.08) * smoothstep(0.75, 1.0, vF);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, dd, seg, seg).rotateX(-Math.PI / 2).rotateX(Math.PI / 2), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m;
  };

  // ---------------- mariposas (2 alas por instancia, aleteo en CPU con pocas instancias)
  E.mariposas = (n = 6, { centro = [0, 1, 0], radio = 4, colores = [0xff8fb8, 0xffd23c, 0x8ad3ff, 0xb59cff] } = {}) => {
    const ala = new THREE.CircleGeometry(0.12, 10); ala.scale(1, 0.75, 1); ala.translate(0.12, 0, 0); ala.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(ala, J.mat(0xffffff, 0.6, 0, { side: THREE.DoubleSide }), n * 2); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m);
    const bs = Array.from({ length: n }, (_, i) => ({ a: rnd(0, 6.28), r: rnd(radio * 0.4, radio), v: rnd(0.25, 0.55) * (Math.random() < 0.5 ? -1 : 1), h: rnd(0.4, 1.6), f: rnd(10, 14), c: colores[i % colores.length] }));
    bs.forEach((b, i) => { m.setColorAt(i * 2, col.setHex(b.c)); m.setColorAt(i * 2 + 1, col.setHex(b.c)); });
    let t = 0;
    E.update.push((dt) => {
      t += dt;
      bs.forEach((b, i) => {
        b.a += b.v * dt; const x = centro[0] + Math.cos(b.a) * b.r, z = centro[2] + Math.sin(b.a) * b.r * 0.7, y = centro[1] + b.h + Math.sin(t * 2 + i) * 0.25;
        const fl = Math.sin(t * b.f + i) * 1.1, yaw = Math.atan2(-Math.sin(b.a) * b.v, Math.cos(b.a) * b.v * 0.7);
        for (let s = 0; s < 2; s++) { d.position.set(x, y, z); d.rotation.set(0, yaw + (s ? Math.PI : 0), 0); d.rotateZ(fl); d.updateMatrix(); m.setMatrixAt(i * 2 + s, d.matrix); }
      });
      m.instanceMatrix.needsUpdate = true;
    });
    return m;
  };

  // todo lo animado de la escena se actualiza con un solo gancho
  J.cadaCuadro((dt) => { for (let i = 0; i < E.update.length; i++) E.update[i](dt); });
  J.desechables.push(...Object.values(G));
  E.desechar = (x) => J.desechables.push(x);
  return E;
}
