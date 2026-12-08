// casas.js — las casas de la aldea del Mundo JBuddys, hechas con código y con las texturas del lobby de JXMod: la cabaña
// de entramado (vigas oscuras sobre el revoque, techo a dos aguas con alero, molduras, cumbrera, chimenea con humo, alero
// sobre la puerta con escalones), la casa de dos pisos con balcón y techo a cuatro aguas, y la torre redonda con techo
// cónico y banderín. Ventanas con marco, cruz, alféizar, postigos abiertos y jardineras con flores; cercas de madera y
// jardincitos. Cada casa se arma por materiales y se une en pocas mallas (pocas llamadas de dibujo en el celu).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3;
class Obra {
  constructor() { this.p = new Map(); }
  add(mat, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, ru = 1) {
    g = g.index ? g.toNonIndexed() : g; if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (ru !== 1) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * ru, u.getY(i) * ru); }
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1)));
    if (!this.p.has(mat)) this.p.set(mat, []); this.p.get(mat).push(g); return this;
  }
  caja(mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0, ru = 1) { return this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz, ru); }
  armar() {
    const gr = new THREE.Group();
    for (const [mat, gs] of this.p) { for (const g of gs) { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); }
      const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = true; m.receiveShadow = true; gr.add(m); }
    return gr;
  }
}

export function aldea(grupo, texs, colisor, altura) {
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const rep = (t, n) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(n, n); return c; };
  const mat = {
    viga: M({ map: texs.madera, color: '#5a3a26' }), puerta: M({ map: texs.madera, color: '#8a4f2e' }), marco: M({ color: '#f6f1e7', roughness: 0.6 }),
    piedra: M({ map: rep(texs.piedra, 2), color: '#c4bdb0' }), vidrio: M({ map: texs.ventana, emissive: '#ffcf8a', emissiveMap: texs.ventana, emissiveIntensity: 0.35, roughness: 0.25 }),
    oro: M({ color: '#e9b949', metalness: 0.8, roughness: 0.3 }), hoja: M({ color: '#4f9a3f' }), tierra: M({ color: '#6b4a32', roughness: 1 }),
    techos: ['#c8644f', '#5f7290', '#4f7a5a', '#b9704a'].map((c) => M({ map: rep(texs.techo, 2), color: c, roughness: 0.75 })),
    paredes: ['#fff3e2', '#e8f2ff', '#fff0f3', '#f0fbe9', '#fff8dc', '#f3ecff'].map((c) => M({ map: rep(texs.yeso, 2), color: c })),
    postigos: ['#3f7fbf', '#4f9a5a', '#c0504d', '#d9a441'].map((c) => M({ map: texs.madera, color: c })),
    flores: ['#ff5c8a', '#ffd23a', '#ffffff', '#b46bff', '#ff8a3a'].map((c) => M({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.08 })),
  };
  const humos = []; let actual = [];
  // ---------- piezas ----------
  function ventana(o, x, y, z, ry, s = 1, k = 0) {
    const fx = (dx, dy, dz) => { const c = Math.cos(ry), sn = Math.sin(ry); return [x + dx * c + dz * sn, y + dy, z - dx * sn + dz * c]; };
    const at = (m, w, h, d, dx, dy, dz, rr = 0) => { const [a, b, c] = fx(dx, dy, dz); o.caja(m, w, h, d, a, b, c, ry + rr); };
    at(mat.marco, 1.15 * s, 1.15 * s, 0.1, 0, 0, 0.04); at(mat.vidrio, 0.92 * s, 0.92 * s, 0.1, 0, 0, 0.07);
    at(mat.marco, 0.07, 0.92 * s, 0.12, 0, 0, 0.1); at(mat.marco, 0.92 * s, 0.07, 0.12, 0, 0, 0.1);
    at(mat.marco, 1.32 * s, 0.09, 0.26, 0, -0.62 * s, 0.12);
    const pm = mat.postigos[k % 4]; for (const sg of [-1, 1]) at(pm, 0.44 * s, 1.02 * s, 0.05, sg * 0.86 * s, 0, 0.16, sg * 0.45);
    // (la jardinera con flores)
    at(mat.puerta, 0.98 * s, 0.22, 0.24, 0, -0.78 * s, 0.2); at(mat.tierra, 0.9 * s, 0.05, 0.18, 0, -0.66 * s, 0.2);
    for (let j = 0; j < 6; j++) { const [a, b, c] = fx((j / 5 - 0.5) * 0.8 * s, -0.56 * s + (j % 2) * 0.05, 0.2 + (j % 3 - 1) * 0.04); o.add(mat.flores[(j + k) % 5], new THREE.IcosahedronGeometry(0.075, 0), a, b, c); o.add(mat.hoja, new THREE.IcosahedronGeometry(0.06, 0), a, b - 0.06, c); }
  }
  function puerta(o, x, y, z, ry, alto = 2.2) {
    const c = Math.cos(ry), sn = Math.sin(ry), fx = (dx, dy, dz) => [x + dx * c + dz * sn, y + dy, z - dx * sn + dz * c], at = (m, w, h, d, dx, dy, dz, rx = 0) => { const [a, b, cc] = fx(dx, dy, dz); o.caja(m, w, h, d, a, b, cc, ry, rx); };
    at(mat.marco, 1.35, alto + 0.15, 0.12, 0, alto / 2, 0.04); at(mat.puerta, 1.08, alto, 0.12, 0, alto / 2, 0.08);
    for (const dy of [0.5, 1.3]) at(mat.viga, 0.9, 0.06, 0.04, 0, dy * alto / 2.2, 0.15);
    { const [a, b, cc] = fx(0.38, alto * 0.48, 0.17); o.add(mat.oro, new THREE.SphereGeometry(0.06, 10, 8), a, b, cc); }
    at(mat.piedra, 1.7, 0.18, 0.5, 0, -0.09, 0.35); at(mat.piedra, 1.9, 0.18, 0.5, 0, -0.27, 0.75);
    // (el alero chiquito sobre la puerta, con sus dos ménsulas)
    at(mat.techos[0], 1.9, 0.08, 0.95, 0, alto + 0.42, 0.42, 0.32);
    for (const sg of [-1, 1]) at(mat.viga, 0.08, 0.55, 0.08, sg * 0.82, alto + 0.12, 0.28, -0.6);
  }
  function techoDosAguas(o, w, d, y0, mt, pared, ov = 0.5, a = 0.62) {
    const L = (w / 2 + ov) / Math.cos(a), rid = y0 + Math.tan(a) * w / 2, eav = y0 - Math.tan(a) * ov;
    for (const sg of [-1, 1]) {
      const cx = sg * (w / 2 + ov) / 2, cy = (rid + eav) / 2 + 0.09 / Math.cos(a);
      o.caja(mt, L, 0.18, d + 2 * ov, cx, cy, 0, 0, 0, -sg * a, 2);
      for (const sz of [-1, 1]) o.caja(mat.marco, L, 0.24, 0.1, cx, cy - 0.02, sz * (d / 2 + ov), 0, 0, -sg * a);
    }
    o.add(mat.viga, new THREE.CylinderGeometry(0.13, 0.13, d + 2 * ov + 0.1, 8), 0, rid + 0.2, 0, 0, Math.PI / 2);
    const tri = new THREE.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, rid - y0); tri.closePath();
    for (const sz of [-1, 1]) o.add(pared, new THREE.ShapeGeometry(tri), 0, y0, sz * d / 2, sz < 0 ? Math.PI : 0);
    return rid;
  }
  function chimenea(o, x, y, z, h = 2.2) { o.caja(mat.piedra, 0.75, h, 0.75, x, y + h / 2, z); o.caja(mat.piedra, 0.95, 0.16, 0.95, x, y + h + 0.08, z); actual.push(new V3(x, y + h + 0.3, z)); }
  function cerca(o, x0, z0, x1, z1) {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(l / 0.42)), a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; o.caja(mat.marco, 0.1, 0.85, 0.06, x, 0.42, z, a + Math.PI / 2); o.add(mat.marco, new THREE.ConeGeometry(0.07, 0.14, 4), x, 0.92, z, a); }
    for (const y of [0.3, 0.65]) o.caja(mat.marco, 0.05, 0.08, l, (x0 + x1) / 2, y, (z0 + z1) / 2, a);
  }
  // ---------- los tres tipos ----------
  function cabana(o, w, d, h, k) {
    const pared = mat.paredes[k % 6], y0 = 0.5;
    o.caja(mat.piedra, w + 0.4, 0.7, d + 0.4, 0, 0.15, 0); o.caja(pared, w, h, d, 0, y0 + h / 2, 0, 0, 0, 0, 1.5);
    // entramado
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.caja(mat.viga, 0.24, h, 0.24, sx * w / 2, y0 + h / 2, sz * d / 2);
    for (const sz of [-1, 1]) { o.caja(mat.viga, w, 0.2, 0.06, 0, y0 + h - 0.1, sz * (d / 2 + 0.02)); o.caja(mat.viga, w, 0.16, 0.06, 0, y0 + h * 0.52, sz * (d / 2 + 0.02)); }
    for (const sx of [-1, 1]) { o.caja(mat.viga, 0.06, 0.2, d, sx * (w / 2 + 0.02), y0 + h - 0.1, 0); o.caja(mat.viga, 0.06, 0.16, d, sx * (w / 2 + 0.02), y0 + h * 0.52, 0); }
    for (const sx of [-1, 1]) { const dl = Math.hypot(1.1, h * 0.5 - 0.1); o.caja(mat.viga, 0.12, dl, 0.06, sx * (w / 2 - 0.62), y0 + h * 0.26, d / 2 + 0.02, 0, 0, sx * Math.atan2(1.1, h * 0.5)); }
    const rid = techoDosAguas(o, w, d, y0 + h, mat.techos[k % 4], pared);
    chimenea(o, w * 0.25, y0 + h + 0.4, -d * 0.22, rid - (y0 + h) + 0.9);
    puerta(o, 0, y0, d / 2, 0);
    for (const sx of [-1, 1]) ventana(o, sx * (w / 2 - 1.15), y0 + h * 0.58, d / 2, 0, 1, k + (sx > 0 ? 1 : 0));
    for (const sx of [-1, 1]) ventana(o, sx * (w / 2), y0 + h * 0.58, 0, sx * Math.PI / 2, 0.9, k + 2);
    ventana(o, 0, y0 + h * 0.58, -d / 2, Math.PI, 1, k + 3);
    // (el jardín de adelante con su cerca)
    cerca(o, -w / 2 - 0.6, d / 2 + 2.6, -1.1, d / 2 + 2.6); cerca(o, 1.1, d / 2 + 2.6, w / 2 + 0.6, d / 2 + 2.6);
    cerca(o, -w / 2 - 0.6, d / 2 + 0.4, -w / 2 - 0.6, d / 2 + 2.6); cerca(o, w / 2 + 0.6, d / 2 + 0.4, w / 2 + 0.6, d / 2 + 2.6);
    for (let j = 0; j < 14; j++) { const sx = j % 2 ? 1 : -1, x = sx * (1.6 + (j % 5) * 0.45 * (w / 6)), z = d / 2 + 1.2 + (j % 3) * 0.45; o.add(mat.flores[j % 5], new THREE.IcosahedronGeometry(0.11, 0), x, 0.25, z); o.add(mat.hoja, new THREE.IcosahedronGeometry(0.16, 0), x, 0.1, z); }
  }
  function dosPisos(o, w, d, k) {
    const pared = mat.paredes[k % 6], y0 = 0.5, h = 5.8;
    o.caja(mat.piedra, w + 0.4, 0.7, d + 0.4, 0, 0.15, 0); o.caja(pared, w, h, d, 0, y0 + h / 2, 0, 0, 0, 0, 2);
    o.caja(mat.marco, w + 0.12, 0.2, d + 0.12, 0, y0 + 2.9, 0); o.caja(mat.marco, w + 0.2, 0.22, d + 0.2, 0, y0 + h, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) o.caja(mat.marco, 0.2, h, 0.2, sx * w / 2, y0 + h / 2, sz * d / 2);
    // techo a cuatro aguas
    const ov = 0.6, r = Math.hypot(w / 2 + ov, d / 2 + ov), cono = new THREE.ConeGeometry(r, 2.6, 4, 1); cono.rotateY(Math.PI / 4); cono.scale((w / 2 + ov) / (r * Math.SQRT1_2), 1, (d / 2 + ov) / (r * Math.SQRT1_2));
    o.add(mat.techos[(k + 1) % 4], cono, 0, y0 + h + 1.3 + 0.08);
    chimenea(o, -w * 0.28, y0 + h, d * 0.1, 2.6);
    puerta(o, -w * 0.22, y0, d / 2, 0);
    ventana(o, w * 0.26, y0 + 1.6, d / 2, 0, 1, k); ventana(o, -w * 0.3, y0 + 4.3, d / 2, 0, 1, k + 1); ventana(o, w * 0.3, y0 + 4.3, d / 2, 0, 1, k + 1);
    for (const sx of [-1, 1]) for (const yy of [1.6, 4.3]) ventana(o, sx * w / 2, y0 + yy, 0, sx * Math.PI / 2, 0.9, k + 2);
    for (const sx of [-0.25, 0.25]) for (const yy of [1.6, 4.3]) ventana(o, sx * w, y0 + yy, -d / 2, Math.PI, 0.9, k + 3);
    // balcón
    const bw = w * 0.5, by = y0 + 3.0; o.caja(mat.marco, bw, 0.16, 1.1, w * 0.06, by, d / 2 + 0.55);
    for (let i = 0; i <= 8; i++) o.caja(mat.marco, 0.06, 0.8, 0.06, w * 0.06 - bw / 2 + 0.1 + i * (bw - 0.2) / 8, by + 0.48, d / 2 + 1.05);
    o.caja(mat.marco, bw, 0.08, 0.1, w * 0.06, by + 0.9, d / 2 + 1.05);
    for (const sx of [-1, 1]) o.caja(mat.viga, 0.1, 0.7, 0.1, w * 0.06 + sx * (bw / 2 - 0.2), by - 0.4, d / 2 + 0.6, 0, -0.75);
  }
  function torre(o, k) {
    const r = 2.5, h = 6.6, y0 = 0.4;
    o.add(mat.piedra, new THREE.CylinderGeometry(r + 0.25, r + 0.35, 0.8, 20), 0, 0.15, 0); o.add(mat.paredes[k % 6], new THREE.CylinderGeometry(r, r, h, 24), 0, y0 + h / 2, 0, 0, 0, 0, 1.6);
    o.add(mat.marco, new THREE.TorusGeometry(r + 0.02, 0.1, 6, 32), 0, y0 + h, 0, 0, Math.PI / 2); o.add(mat.marco, new THREE.TorusGeometry(r + 0.02, 0.07, 6, 32), 0, y0 + 3.2, 0, 0, Math.PI / 2);
    o.add(mat.techos[(k + 2) % 4], new THREE.ConeGeometry(r + 0.7, 3.8, 24), 0, y0 + h + 1.9);
    o.add(mat.viga, new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), 0, y0 + h + 4.3, 0); o.add(mat.postigos[k % 4], new THREE.BoxGeometry(0.6, 0.34, 0.03), 0.3, y0 + h + 4.75, 0);
    puerta(o, 0, y0, r - 0.05, 0);
    for (const [a, yy] of [[0.9, 1.7], [-0.9, 1.7], [0.4, 4.5], [-0.5, 4.5], [Math.PI, 3.2], [2.2, 4.4], [-2.2, 1.8]]) ventana(o, Math.sin(a) * (r - 0.02), y0 + yy, Math.cos(a) * (r - 0.02), a, 0.75, k + 1);
  }
  // ---------- dónde va cada una (mirando a la plaza) ----------
  const LUG = [[0.4, 34, 'c'], [1.25, 37, 'd'], [2.0, 33, 't'], [2.85, 35, 'c'], [3.65, 37, 'd'], [4.55, 34, 'c'], [5.45, 33, 't']];
  LUG.forEach(([a, r, tipo], k) => {
    const x = Math.sin(a) * r, z = Math.cos(a) * r, giro = a + Math.PI, o = new Obra(); actual = [];
    let w = 6.4 + (k % 2), d = 5.2 + (k % 3) * 0.3;
    if (tipo === 'c') cabana(o, w, d, 3.5 + (k % 2) * 0.4, k); else if (tipo === 'd') { w = 7; d = 5.6; dosPisos(o, w, d, k); } else torre(o, k);
    const g = o.armar(), hs = actual;
    const y = Math.min(altura(x - 3, z), altura(x + 3, z), altura(x, z - 3), altura(x, z + 3), altura(x, z));
    g.position.set(x, y, z); g.rotation.y = giro; grupo.add(g);
    if (tipo === 't') colisor({ x, z, r: 2.75 }); else colisor({ x, z, hx: w / 2 + 0.25, hz: d / 2 + 0.25, a: giro });
    for (const p of hs) { p.applyAxisAngle(new V3(0, 1, 0), giro); humos.push(p.add(new V3(x, y, z))); }
  });
  return { humos };
}
