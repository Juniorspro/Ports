// JBuddys: el living hecho de papel (diorama de papercraft). Todo se dibuja en canvas: piezas de papel con sombrita,
// borde blanco troquelado y fibra. Materiales Lambert sin mapas de sombras ni modelos 3D: corre liviano en celulares flojos.
import * as THREE from 'three';

const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ra = (r, a, b) => a + r() * (b - a);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

/* ---------- catálogo de paredes y pisos (la tienda lo lee) ---------- */
export const PAREDES = {
  crema: { n: 'Crema', a: '#f3e7cf', b: '#ead9b8', z: '#a7c4b2', c1: '#f4b3a3', c2: '#9fcfa8', m: 'flores', precio: 0 },
  salvia: { n: 'Salvia', a: '#d5e3cf', b: '#c3d6bd', z: '#f3ecdf', c1: '#86bb84', c2: '#f7f0dc', m: 'hojas', precio: 40 },
  azul: { n: 'Cielo', a: '#d7e7f3', b: '#c4d9ea', z: '#f3ecdf', c1: '#ffffff', c2: '#a9c9e6', m: 'nubes', precio: 40 },
  terracota: { n: 'Terracota', a: '#e9c6aa', b: '#ddb595', z: '#f3ecdf', c1: '#f6dcc7', c2: '#cf9a78', m: 'rayas', precio: 50 },
  rosa: { n: 'Rosa palo', a: '#f0d6d1', b: '#e6c4bd', z: '#f3ecdf', c1: '#f29fb0', c2: '#fff3f0', m: 'corazones', precio: 40 },
  menta: { n: 'Menta', a: '#d2efe3', b: '#bfe6d5', z: '#fff3df', c1: '#ffffff', c2: '#8fd4b8', m: 'lunares', precio: 50 },
  limon: { n: 'Limón', a: '#fff3c4', b: '#f6e39a', z: '#a9c8ea', c1: '#f5d46b', c2: '#ffffff', m: 'cuadros', precio: 50 },
  lila: { n: 'Lila', a: '#e6ddf6', b: '#d6c9f0', z: '#fff1f6', c1: '#f7a8b8', c2: '#a8d8f0', m: 'arcoiris', precio: 60 },
  ladrillo: { n: 'Ladrillo', a: '#d98d70', b: '#c97a5e', z: '#f0e4d0', c1: '#e8a084', c2: '#efe2cf', m: 'ladrillo', precio: 60 },
  noche: { n: 'Noche', a: '#34407a', b: '#2b3668', z: '#e9dcc0', c1: '#ffd96b', c2: '#c9d4ff', m: 'estrellas', precio: 70 },
};
export const PISOS = {
  madera: { n: 'Roble', precio: 0, bg: '#c99a68', pal: ['#c99a68', '#bf8e5c', '#d3a676', '#c4945f', '#cc9d6b'] },
  clara: { n: 'Abedul', precio: 50, bg: '#e3c9a0', pal: ['#e6cfa8', '#dcc199', '#eed8b5', '#e0c7a0'] },
  oscura: { n: 'Nogal', precio: 50, bg: '#7b5a42', pal: ['#80604a', '#735440', '#8a6a52', '#785943'] },
  baldosa: { n: 'Baldosas', precio: 50, bg: '#d7d2c6' },
  ajedrez: { n: 'Ajedrez', precio: 60, bg: '#e9e1cf' },
  carton: { n: 'Cartón', precio: 40, bg: '#c9a46e' },
  pasto: { n: 'Pasto', precio: 50, bg: '#8fcf6f' },
};
export const CASA_GLB = []; // la casa de papel ya no usa modelos 3D

/* ---------- papel: lienzos, fibra, pincel ---------- */
let PPM = 280, ANISO = 4; // píxeles por metro de los recortes
const BORDE = 0.022; // borde blanco troquelado (m)
function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(2, w); c.height = Math.max(2, h); return [c, c.getContext('2d')]; }
function tex(c, rep = null) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const shade = (hex, k) => { const c = new THREE.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
let FIBRA = null;
function fibra() { // fibras y motitas del papel (se repite)
  if (FIBRA) return FIBRA;
  const [c, g] = canvas(256, 256), r = mulberry(5);
  for (let i = 0; i < 1500; i++) {
    const x = r() * 256, y = r() * 256, a = r() * TAU, l = 2 + r() * 9;
    g.strokeStyle = r() < 0.55 ? `rgba(255,255,255,${ra(r, 0.1, 0.26)})` : `rgba(110,80,50,${ra(r, 0.04, 0.1)})`;
    g.lineWidth = ra(r, 0.5, 1.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 1000; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(90,60,30,.07)'; g.fillRect(r() * 256, r() * 256, 1.3, 1.3); }
  FIBRA = c; return c;
}
function papelear(g, W, H, a = 0.75) { g.save(); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = g.createPattern(fibra(), 'repeat'); g.fillRect(0, 0, W, H); g.restore(); }
function rr(p, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.arcTo(x + w, y, x + w, y + r, r); p.lineTo(x + w, y + h - r); p.arcTo(x + w, y + h, x + w - r, y + h, r); p.lineTo(x + r, y + h); p.arcTo(x, y + h, x, y + h - r, r); p.lineTo(x, y + r); p.arcTo(x, y, x + r, y, r); p.closePath(); }

// pincel en metros (y hacia arriba). capa(): pieza de papel pegada, con sombrita abajo y el filo del corte iluminado
function pincel(g, k) {
  const P = {
    g, k,
    path: (fn) => { const p = new Path2D(); fn(p); return p; },
    rect: (x, y, w, h, r = 0) => P.path((p) => (r > 0 ? rr(p, x, y, w, h, r) : p.rect(x, y, w, h))),
    elip: (cx, cy, rx, ry = rx, rot = 0) => P.path((p) => p.ellipse(cx, cy, rx, ry, rot, 0, TAU)),
    poli: (pts, jit = 0, seed = 1) => { const r = mulberry(seed); return P.path((p) => { pts.forEach(([x, y], i) => { const X = x + (r() - 0.5) * jit, Y = y + (r() - 0.5) * jit; if (i) p.lineTo(X, Y); else p.moveTo(X, Y); }); p.closePath(); }); },
    estrella: (cx, cy, R, r, n = 5, rot = 0) => P.path((p) => { for (let i = 0; i < n * 2; i++) { const a = rot + Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r : R; if (i) p.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); else p.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } p.closePath(); }),
    corazon: (cx, cy, s) => P.path((p) => { p.moveTo(cx, cy - s); p.bezierCurveTo(cx - s * 1.7, cy + s * 0.15, cx - s * 0.6, cy + s * 1.25, cx, cy + s * 0.45); p.bezierCurveTo(cx + s * 0.6, cy + s * 1.25, cx + s * 1.7, cy + s * 0.15, cx, cy - s); }),
    nube: (cx, cy, w, h) => P.path((p) => { const bs = [[-0.32, 0, 0.3], [0, 0.18, 0.38], [0.3, 0.05, 0.3], [0.12, -0.08, 0.3], [-0.14, -0.08, 0.28]]; for (const [x, y, r] of bs) { p.moveTo(cx + x * w + r * h, cy + y * h); p.ellipse(cx + x * w, cy + y * h, r * h * 1.2, r * h, 0, 0, TAU); } }),
    rot: (path, cx, cy, deg) => { const q = new Path2D(); q.addPath(path, new DOMMatrix().translateSelf(cx, cy).rotateSelf(deg).translateSelf(-cx, -cy)); return q; },
    capa: (path, color, o = {}) => {
      g.save(); g.shadowColor = o.sc || 'rgba(70,45,25,.32)'; g.shadowBlur = (o.sb ?? 5) * k; g.shadowOffsetY = (o.so ?? 2.2) * k; g.shadowOffsetX = (o.sx ?? 0) * k;
      g.fillStyle = color; g.fill(path); g.restore();
      if (o.filo !== false) { g.save(); g.clip(path); g.strokeStyle = o.filo || 'rgba(255,255,255,.4)'; g.lineWidth = o.fw || 0.012; g.stroke(path); g.restore(); }
    },
    plano: (path, color) => { g.fillStyle = color; g.fill(path); },
    trazo: (path, color, w = 0.01, dash = null) => { g.save(); g.strokeStyle = color; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.stroke(path); g.restore(); },
    linea: (pts, color, w = 0.01, dash = null) => P.trazo(P.path((p) => pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)))), color, w, dash),
    brillo: (cx, cy, r, color, a = 1) => { const gd = g.createRadialGradient(cx, cy, 0, cx, cy, r); gd.addColorStop(0, color); gd.addColorStop(1, 'rgba(255,255,255,0)'); g.save(); g.globalAlpha = a; g.fillStyle = gd; g.fillRect(cx - r, cy - r, r * 2, r * 2); g.restore(); },
    agujero: (path) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(path); g.restore(); },
  };
  return P;
}

/* recorte: dibuja en la caja [x0,x1]x[y0,y1] (metros, y arriba) y devuelve el lienzo con fibra, borde blanco
   troquelado y canto de cartón; sombraPared: además una sombra suave cayendo sobre la pared */
function recorte(x0, x1, y0, y1, dib, o = {}) {
  const ppm = (o.ppm || 1) * PPM, k = ppm / 280, bpx = Math.round((o.borde ?? BORDE) * ppm), extra = o.sombraPared ? Math.ceil(18 * k) : 0, m = bpx + Math.ceil(6 * k) + extra;
  const W = Math.ceil((x1 - x0) * ppm) + 2 * m, H = Math.ceil((y1 - y0) * ppm) + 2 * m;
  const [c, g] = canvas(W, H);
  g.setTransform(ppm, 0, 0, -ppm, m - x0 * ppm, m + y1 * ppm);
  if (o.clip) { g.beginPath(); g.rect(x0 - 1, y0, x1 - x0 + 2, y1 - y0 + 2); g.clip(); }
  dib(pincel(g, k));
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (o.fibra !== false) papelear(g, W, H);
  let out = c;
  if (bpx > 0) {
    const [cs, gs] = canvas(W, H), N = 18;
    for (const rr2 of [bpx, bpx * 0.55]) for (let i = 0; i < N; i++) { const a = (i / N) * TAU; gs.drawImage(c, Math.cos(a) * rr2, Math.sin(a) * rr2); }
    gs.globalCompositeOperation = 'source-in'; gs.fillStyle = o.colorBorde || '#fffdf6'; gs.fillRect(0, 0, W, H);
    const [co, go] = canvas(W, H);
    go.save(); go.shadowColor = 'rgba(60,40,25,.42)'; go.shadowBlur = 3 * k; go.shadowOffsetY = 2.6 * k; go.drawImage(cs, 0, 0); go.restore(); // canto del cartón
    go.drawImage(c, 0, 0); out = co;
  }
  if (o.sombraPared) { const [cw, gw] = canvas(W, H); gw.shadowColor = 'rgba(50,30,15,.36)'; gw.shadowBlur = 10 * k; gw.shadowOffsetX = 4 * k; gw.shadowOffsetY = 8 * k; gw.drawImage(out, 0, 0); out = cw; }
  return { c: out, W, H, ppm, m, x0, y1 };
}
const MATS = [];
function carta(rc, o = {}) { // malla plana con el recorte: la base del dibujo (y = 0) queda en y = 0 de la malla
  const w = rc.W / rc.ppm, h = rc.H / rc.ppm, geo = new THREE.PlaneGeometry(w, h);
  geo.translate(rc.x0 - rc.m / rc.ppm + w / 2, rc.y1 + rc.m / rc.ppm - h / 2, 0);
  if (o.acostado) geo.rotateX(-Math.PI / 2);
  const t = tex(rc.c), tr = !!o.trans;
  const mat = o.basica
    ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, blending: o.suma ? THREE.AdditiveBlending : THREE.NormalBlending })
    : new THREE.MeshLambertMaterial({ map: t, transparent: tr, depthWrite: !tr, alphaTest: tr ? 0.01 : 0.5, alphaToCoverage: !tr });
  if (o.brilla) { mat.emissive = new THREE.Color(o.brilla); mat.emissiveMap = t; mat.emissiveIntensity = 0; }
  const me = new THREE.Mesh(geo, mat); if (tr || o.basica) me.renderOrder = o.orden ?? 1;
  MATS.push(mat); return me;
}

/* ---------- dibujos (cada uno: caja en metros + función; la tienda usa los mismos para las miniaturas) ---------- */
const D = {};
const MADERA = (P, x, y, w, h, c) => { P.capa(P.rect(x, y, w, h, 0.012), c); const r = mulberry(Math.round(x * 100 + y * 37)); for (let i = 0; i < 3; i++) { const yy = y + h * (0.25 + i * 0.25) + ra(r, -0.01, 0.01); P.linea([[x + 0.02, yy], [x + w * 0.45, yy + ra(r, -0.006, 0.006)], [x + w - 0.02, yy]], 'rgba(90,50,20,.16)', 0.005); } };

D.sofa = { b: [-1.04, 1.04, 0, 1.0], f: (P) => {
  const c = '#f2a37a', c2 = '#e08b63', c3 = '#f8be99', c4 = '#c26b49';
  for (const x of [-0.8, 0.8]) P.capa(P.poli([[x - 0.05, 0.13], [x + 0.05, 0.13], [x + 0.03, 0], [x - 0.03, 0]]), '#7a4e33');
  P.capa(P.rect(-0.88, 0.32, 1.76, 0.66, 0.24), c2);
  P.capa(P.rect(-0.8, 0.42, 0.79, 0.5, 0.17), c3); P.capa(P.rect(0.01, 0.42, 0.79, 0.5, 0.17), c3);
  for (const cx of [-0.4, 0.4]) for (const [dx, y] of [[-0.19, 0.8], [0.19, 0.8], [0, 0.62]]) P.capa(P.elip(cx + dx, y, 0.02), c4, { so: 1, sb: 2, filo: false });
  P.capa(P.rect(-0.93, 0.1, 1.86, 0.3, 0.09), c2);
  P.linea([[-0.86, 0.19], [0.86, 0.19]], 'rgba(130,60,30,.38)', 0.006, [0.022, 0.016]);
  P.capa(P.rect(-0.82, 0.3, 0.8, 0.17, 0.07), c3); P.capa(P.rect(0.02, 0.3, 0.8, 0.17, 0.07), c3);
  const al = P.rot(P.rect(-0.72, 0.44, 0.3, 0.29, 0.07), -0.57, 0.585, -12); P.capa(al, '#8fcfb0'); P.trazo(P.rot(P.rect(-0.69, 0.47, 0.24, 0.23, 0.05), -0.57, 0.585, -12), 'rgba(255,255,255,.7)', 0.006, [0.016, 0.012]);
  const a2 = P.rot(P.rect(0.4, 0.45, 0.28, 0.27, 0.07), 0.54, 0.585, 9); P.capa(a2, '#ffd36b'); P.capa(P.estrella(0.54, 0.585, 0.07, 0.032), '#f29a5c', { so: 1 });
  for (const s of [-1, 1]) { P.capa(P.rect(s > 0 ? 0.75 : -0.99, 0.08, 0.24, 0.64, 0.11), c); P.capa(P.elip(s * 0.87, 0.67, 0.13, 0.065), c3, { so: 1.5 }); P.linea([[s * 0.87, 0.14], [s * 0.87, 0.58]], 'rgba(130,60,30,.28)', 0.006, [0.02, 0.014]); }
} };

D.estante = { b: [-0.52, 0.52, 0, 1.64], f: (P) => {
  const m = '#c99466', m2 = '#9e6c45', m3 = '#ddb083';
  P.capa(P.rect(-0.48, 0, 0.96, 1.6, 0.02), m2);
  for (let i = 0; i < 9; i++) P.linea([[-0.46 + i * 0.115, 0.05], [-0.46 + i * 0.115, 1.55]], 'rgba(60,30,10,.12)', 0.004);
  const cols = ['#e86f6f', '#6fa8e8', '#f2c14e', '#7bc47f', '#b58be0', '#f08fb5', '#5fc2c0', '#f29a5c'], r = mulberry(4);
  const libros = (x, x1, y) => { while (x < x1) { const w = ra(r, 0.045, 0.075), h = ra(r, 0.27, 0.37), col = cols[Math.floor(r() * cols.length)]; P.capa(P.rect(x, y, w, h, 0.008), col, { so: 1.1, sx: 1.2, sb: 3 }); P.plano(P.rect(x + 0.008, y + h * 0.74, w - 0.016, 0.022), 'rgba(255,255,255,.6)'); P.plano(P.rect(x + 0.008, y + h * 0.2, w - 0.016, 0.01), 'rgba(0,0,0,.12)'); x += w + 0.005; } return x; };
  // fila de arriba: libros, uno caído, maceta con suculenta
  let x = libros(-0.4, 0.0, 1.05);
  P.capa(P.rot(P.rect(x + 0.01, 1.05, 0.06, 0.33, 0.008), x + 0.01, 1.05, -20), '#f2c14e', { so: 1.2, sx: 1.5 });
  P.capa(P.poli([[0.17, 1.05], [0.35, 1.05], [0.38, 1.2], [0.14, 1.2]]), '#e07a5f'); P.capa(P.rect(0.12, 1.19, 0.28, 0.04, 0.01), '#ea9479');
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; P.capa(P.elip(0.26 + Math.cos(a + Math.PI / 2) * 0.06, 1.27 + Math.sin(a + Math.PI / 2) * 0.05, 0.035, 0.07, a), i % 2 ? '#7bc47f' : '#5aa96a', { so: 1 }); }
  // fila del medio: marco con foto, taza con lápices, cohete
  P.capa(P.rect(-0.38, 0.56, 0.24, 0.3, 0.01), '#f6d58e'); P.capa(P.rect(-0.35, 0.59, 0.18, 0.24), '#bfe3f5', { so: 1 }); P.capa(P.poli([[-0.35, 0.59], [-0.17, 0.59], [-0.17, 0.66], [-0.26, 0.72], [-0.35, 0.65]]), '#8fcf8a', { so: 1 }); P.capa(P.elip(-0.21, 0.78, 0.025), '#ffd36b', { so: 0.6 });
  P.capa(P.rect(-0.07, 0.56, 0.12, 0.14, 0.02), '#6fa8e8'); for (const [dx, h, cc] of [[-0.03, 0.22, '#f2c14e'], [0.0, 0.25, '#e86f6f'], [0.03, 0.2, '#7bc47f']]) { P.capa(P.rect(dx - 0.008, 0.62, 0.016, h - 0.06), cc, { so: 1 }); }
  P.capa(P.rect(-0.07, 0.56, 0.12, 0.1, 0.02), '#6fa8e8'); P.plano(P.rect(-0.05, 0.6, 0.08, 0.02), 'rgba(255,255,255,.5)');
  P.capa(P.poli([[0.18, 0.62], [0.26, 0.62], [0.26, 0.82], [0.22, 0.9], [0.18, 0.82]]), '#f5f0e6'); P.capa(P.poli([[0.18, 0.62], [0.13, 0.57], [0.18, 0.69]]), '#e86f6f', { so: 1 }); P.capa(P.poli([[0.26, 0.62], [0.31, 0.57], [0.26, 0.69]]), '#e86f6f', { so: 1 }); P.capa(P.elip(0.22, 0.76, 0.022), '#6fa8e8', { so: 0.8 }); P.capa(P.poli([[0.19, 0.57], [0.25, 0.57], [0.22, 0.62]]), '#ffb347', { so: 0.6 });
  // fila de abajo: canasta con ovillos y caja
  P.capa(P.poli([[-0.4, 0.09], [-0.08, 0.09], [-0.05, 0.32], [-0.43, 0.32]]), '#d6a86a'); for (let i = 0; i < 6; i++) P.linea([[-0.42 + i * 0.07, 0.31], [-0.39 + i * 0.06, 0.1]], 'rgba(120,70,20,.3)', 0.006); P.linea([[-0.43, 0.21], [-0.05, 0.21]], 'rgba(120,70,20,.3)', 0.006);
  P.capa(P.elip(-0.32, 0.36, 0.065), '#f08fb5', { so: 1 }); P.capa(P.elip(-0.18, 0.37, 0.06), '#7bc4e8', { so: 1 }); P.trazo(P.elip(-0.32, 0.36, 0.04, 0.05, 0.5), 'rgba(255,255,255,.5)', 0.006);
  P.capa(P.rect(0.04, 0.09, 0.32, 0.26, 0.02), '#9bd0c9'); P.capa(P.rect(0.04, 0.3, 0.32, 0.06, 0.02), '#7ebdb5'); P.capa(P.corazon(0.2, 0.19, 0.045), '#ffffff', { so: 0.6 });
  for (const y of [0.04, 0.52, 1.0]) MADERA(P, -0.5, y, 1.0, 0.055, m3);
  P.capa(P.rect(-0.51, 0, 0.06, 1.6, 0.012), m); P.capa(P.rect(0.45, 0, 0.06, 1.6, 0.012), m);
  MADERA(P, -0.52, 1.52, 1.04, 0.08, m);
} };

D.cuadros = { b: [0.26, 1.48, 1.36, 2.24], o: { sombraPared: true }, f: (P) => { // en coordenadas de la pared
  const marco = (cx, cy, w, h, col, arte) => { P.capa(P.rect(cx - w / 2, cy - h / 2, w, h, 0.012), col); P.capa(P.rect(cx - w / 2 + 0.035, cy - h / 2 + 0.035, w - 0.07, h - 0.07), '#fdf6e8', { so: 1.2 }); P.g.save(); P.g.clip(P.rect(cx - w / 2 + 0.05, cy - h / 2 + 0.05, w - 0.1, h - 0.1)); arte(cx, cy, w - 0.1, h - 0.1); P.g.restore(); P.trazo(P.rect(cx - w / 2 + 0.05, cy - h / 2 + 0.05, w - 0.1, h - 0.1), 'rgba(0,0,0,.12)', 0.004); };
  P.linea([[0.55, 2.04], [0.55, 2.2]], 'rgba(80,50,30,.5)', 0.006);
  marco(0.55, 1.78, 0.4, 0.5, '#e0a86b', (cx, cy, w, h) => { P.plano(P.rect(cx - w / 2, cy - h / 2, w, h), '#ffe3b8'); P.capa(P.elip(cx + 0.06, cy + 0.08, 0.06), '#ff9f5a', { so: 1 }); P.capa(P.poli([[cx - 0.2, cy - 0.25], [cx - 0.08, cy - 0.02], [cx + 0.02, cy - 0.12], [cx + 0.12, cy + 0.0], [cx + 0.2, cy - 0.25]]), '#7fb98a', { so: 1.2 }); P.capa(P.poli([[cx - 0.2, cy - 0.25], [cx - 0.12, cy - 0.12], [cx + 0.04, cy - 0.17], [cx + 0.2, cy - 0.1], [cx + 0.2, cy - 0.25]]), '#5e9e72', { so: 1.2 }); });
  marco(1.0, 1.96, 0.3, 0.4, '#c39a62', (cx, cy, w, h) => { P.plano(P.rect(cx - w / 2, cy - h / 2, w, h), '#cfe8f7'); for (let i = 0; i < 3; i++) P.capa(P.path((p) => { const y = cy - 0.1 - i * 0.03; p.moveTo(cx - 0.12, y); for (let x = -0.12; x <= 0.12; x += 0.04) p.quadraticCurveTo(cx + x + 0.02, y + 0.02, cx + x + 0.04, y); p.lineTo(cx + 0.12, cy - 0.2); p.lineTo(cx - 0.12, cy - 0.2); p.closePath(); }), i ? '#5aa6d6' : '#7cc0e8', { so: 1 }); P.capa(P.poli([[cx - 0.06, cy - 0.06], [cx + 0.07, cy - 0.06], [cx + 0.05, cy - 0.1], [cx - 0.04, cy - 0.1]]), '#e86f6f', { so: 1 }); P.capa(P.poli([[cx, cy - 0.05], [cx, cy + 0.1], [cx + 0.07, cy - 0.04]]), '#ffffff', { so: 1 }); });
  marco(1.32, 1.7, 0.22, 0.3, '#d9a441', (cx, cy) => { P.plano(P.rect(cx - 0.1, cy - 0.15, 0.2, 0.3), '#f9d9e0'); P.capa(P.corazon(cx, cy, 0.055), '#f2788f', { so: 1 }); for (let i = 0; i < 5; i++) P.capa(P.elip(cx - 0.06 + i * 0.03, cy - 0.09, 0.008), '#ffffff', { so: 0.5, filo: false }); });
} };

D.baul = { b: [-0.48, 0.48, 0, 0.62], f: (P) => {
  P.capa(P.rect(-0.45, 0, 0.9, 0.44, 0.03), '#86b8dc');
  for (let i = 0; i < 6; i++) P.plano(P.rect(-0.43 + i * 0.15, 0.02, 0.06, 0.4), 'rgba(255,255,255,.18)');
  P.capa(P.path((p) => { p.moveTo(-0.47, 0.4); p.lineTo(0.47, 0.4); p.lineTo(0.47, 0.5); p.quadraticCurveTo(0, 0.66, -0.47, 0.5); p.closePath(); }), '#6aa2cc');
  for (const x of [-0.33, 0.33]) P.capa(P.rect(x - 0.035, 0.0, 0.07, 0.56, 0.01), '#d7a35e', { so: 1.4 });
  P.capa(P.rect(-0.07, 0.33, 0.14, 0.14, 0.03), '#f2c14e'); P.capa(P.elip(0, 0.39, 0.022), '#9e6c1f', { so: 0.6 });
  P.capa(P.estrella(-0.17, 0.2, 0.07, 0.03), '#ffe27a', { so: 1 }); P.capa(P.estrella(0.18, 0.16, 0.05, 0.022, 5, 0.3), '#ffffff', { so: 1 }); P.capa(P.elip(0.13, 0.3, 0.025), '#f08fb5', { so: 0.8 });
} };

D.lampara_pie = { b: [-0.24, 0.24, 0, 1.3], f: (P) => {
  P.capa(P.elip(0, 0.04, 0.2, 0.05), '#6b4a35'); P.capa(P.rect(-0.18, 0.0, 0.36, 0.05, 0.02), '#7d5841');
  P.capa(P.rect(-0.018, 0.04, 0.036, 1.22, 0.01), '#a37b55'); P.capa(P.elip(0, 0.65, 0.035, 0.025), '#7d5841', { so: 1 });
  P.linea([[0.012, 0.3], [0.09, 0.22], [0.08, 0.06]], '#5a3d2b', 0.007);
} };
D.lampara_pantalla = { b: [-0.31, 0.31, 1.2, 1.68], f: (P) => {
  P.capa(P.poli([[-0.29, 1.24], [0.29, 1.24], [0.19, 1.64], [-0.19, 1.64]]), '#ffe0a3');
  for (let i = -3; i <= 3; i++) P.linea([[i * 0.08, 1.26], [i * 0.053, 1.62]], 'rgba(220,150,60,.25)', 0.008);
  P.capa(P.path((p) => { p.moveTo(-0.3, 1.27); for (let i = 0; i <= 12; i++) { const x = -0.3 + i * 0.05; p.quadraticCurveTo(x + 0.025, 1.19, x + 0.05, 1.27); } p.lineTo(0.3, 1.3); p.lineTo(-0.3, 1.3); p.closePath(); }), '#f29a8f', { so: 1.2 });
  P.capa(P.rect(-0.2, 1.62, 0.4, 0.035, 0.015), '#f29a8f', { so: 1 });
} };
D.lampara = { b: [-0.31, 0.31, 0, 1.68], f: (P) => { D.lampara_pie.f(P); D.lampara_pantalla.f(P); }, mini: true };

D.planta = { b: [-0.48, 0.48, 0, 1.42], f: (P) => {
  const hoja = (x0, y0, x1, y1, w, col) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2; const pth = P.elip(mx, my, l / 2, w, a); P.capa(pth, col, { so: 1.8 }); P.linea([[x0, y0], [x1, y1]], 'rgba(255,255,255,.45)', 0.008); };
  const tallo = (x1, y1) => P.linea([[0, 0.4], [x1 * 0.6, (0.4 + y1) / 2 + 0.05], [x1, y1]], '#4f8a4f', 0.016);
  const H = [[-0.36, 0.92, 0.16, '#4f9b5f'], [0.34, 1.0, 0.15, '#5aaa68'], [-0.12, 1.3, 0.14, '#6cbb72'], [0.16, 1.22, 0.15, '#4f9b5f'], [-0.3, 0.62, 0.13, '#6cbb72'], [0.33, 0.66, 0.13, '#5aaa68'], [0.02, 1.05, 0.15, '#7fca7e']];
  for (const [x, y] of H) tallo(x * 0.6, y - 0.18);
  for (const [x, y, w, c] of H) hoja(x * 0.35, (y + 0.4) / 2, x, y, w, c);
  P.capa(P.poli([[-0.23, 0], [0.23, 0], [0.27, 0.36], [-0.27, 0.36]]), '#e08a5f'); P.capa(P.rect(-0.3, 0.33, 0.6, 0.08, 0.02), '#ea9e76');
  P.capa(P.path((p) => { p.moveTo(-0.2, 0.18); for (let i = 0; i <= 8; i++) p.lineTo(-0.2 + i * 0.05, 0.18 + (i % 2 ? 0.04 : 0)); p.lineTo(0.2, 0.12); p.lineTo(-0.2, 0.12); p.closePath(); }), '#f7c59f', { so: 0.8 });
} };

D.cama_atras = { b: [-0.72, 0.72, 0, 0.5], o: { clip: true }, f: (P) => {
  P.capa(P.elip(0, 0.04, 0.7, 0.44), '#b39ce6'); P.capa(P.elip(0, 0.0, 0.55, 0.3), '#d9cdf7', { so: 1.5 });
  P.trazo(P.elip(0, 0.04, 0.63, 0.37), 'rgba(255,255,255,.65)', 0.007, [0.022, 0.016]);
  P.capa(P.corazon(-0.42, 0.28, 0.035), '#f7a8c4', { so: 0.8 }); P.capa(P.estrella(0.44, 0.27, 0.045, 0.02), '#ffe27a', { so: 0.8 });
} };
D.cama_colchon = { b: [-0.6, 0.6, -0.42, 0.42], f: (P) => {
  P.capa(P.elip(0, 0, 0.58, 0.4), '#efe7ff'); P.trazo(P.elip(0, 0, 0.5, 0.33), 'rgba(170,140,220,.5)', 0.007, [0.02, 0.016]);
  const pata = (x, y, s) => { P.capa(P.elip(x, y, 0.05 * s, 0.042 * s), '#cbbaf2', { so: 0.6 }); for (const [dx, dy] of [[-0.05, 0.05], [-0.018, 0.07], [0.018, 0.07], [0.05, 0.05]]) P.capa(P.elip(x + dx * s, y + dy * s, 0.016 * s), '#cbbaf2', { so: 0.5, filo: false }); };
  pata(-0.18, 0.05, 1); pata(0.2, -0.1, 0.8);
} };
D.cama_frente = { b: [-0.72, 0.72, 0, 0.27], f: (P) => {
  P.capa(P.rect(-0.7, 0, 1.4, 0.25, 0.12), '#a48be0'); P.plano(P.rect(-0.62, 0.15, 1.24, 0.05, 0.025), 'rgba(255,255,255,.28)');
  P.linea([[-0.6, 0.06], [0.6, 0.06]], 'rgba(255,255,255,.55)', 0.007, [0.022, 0.016]);
  P.capa(P.path((p) => { p.moveTo(-0.08, 0.12); p.lineTo(0.08, 0.12); p.arc(0.09, 0.15, 0.03, -1.2, 1.2); p.lineTo(-0.08, 0.18); p.arc(-0.09, 0.15, 0.03, 1.9, 4.4); p.closePath(); }), '#fff6e5', { so: 0.8 });
} };
D.cama = { b: [-0.72, 0.72, 0, 0.5], mini: true, f: (P) => { D.cama_atras.f(P); P.capa(P.elip(0, 0.12, 0.56, 0.1), '#efe7ff', { so: 1 }); D.cama_frente.f(P); } };

D.puf = { b: [-0.4, 0.4, 0, 0.54], f: (P) => {
  P.capa(P.path((p) => { p.moveTo(-0.36, 0.04); p.bezierCurveTo(-0.42, 0.3, -0.25, 0.52, 0, 0.5); p.bezierCurveTo(0.25, 0.52, 0.42, 0.3, 0.36, 0.04); p.quadraticCurveTo(0, -0.02, -0.36, 0.04); }), '#ffcf5a');
  P.capa(P.elip(0, 0.42, 0.22, 0.06), '#ffe08f', { so: 1 }); P.linea([[-0.2, 0.42], [-0.28, 0.08]], 'rgba(180,120,20,.35)', 0.007); P.linea([[0.2, 0.42], [0.28, 0.08]], 'rgba(180,120,20,.35)', 0.007);
  P.plano(P.elip(-0.17, 0.3, 0.05, 0.1, 0.3), 'rgba(255,255,255,.35)');
} };
D.pelota = { b: [-0.19, 0.19, 0, 0.37], f: (P) => {
  const cx = 0, cy = 0.18, R = 0.175, cols = ['#ff6b6b', '#ffffff', '#4ea8ff', '#ffffff', '#ffd93b', '#ffffff'];
  P.capa(P.elip(cx, cy, R), '#ffffff');
  cols.forEach((c, i) => { const a0 = (i / 6) * TAU, a1 = ((i + 1) / 6) * TAU; P.plano(P.path((p) => { p.moveTo(cx, cy); p.arc(cx, cy, R, a0, a1); p.closePath(); }), c); });
  P.capa(P.elip(cx, cy, 0.035), '#ffffff', { so: 0.8 }); P.plano(P.elip(cx - 0.07, cy + 0.07, 0.04, 0.025, 0.7), 'rgba(255,255,255,.55)');
} };
D.cactus = { b: [-0.15, 0.15, 0, 0.46], f: (P) => {
  P.capa(P.rect(-0.05, 0.12, 0.1, 0.28, 0.05), '#5fb36a'); P.capa(P.rect(-0.13, 0.2, 0.07, 0.14, 0.035), '#6cbf73'); P.capa(P.rect(0.07, 0.24, 0.07, 0.12, 0.035), '#6cbf73');
  P.capa(P.rect(-0.13, 0.18, 0.09, 0.04, 0.02), '#6cbf73', { filo: false }); P.capa(P.rect(0.04, 0.22, 0.09, 0.04, 0.02), '#6cbf73', { filo: false });
  for (const [x, y] of [[-0.02, 0.3], [0.02, 0.22], [-0.02, 0.16], [0.02, 0.36], [-0.1, 0.27], [0.1, 0.3]]) P.linea([[x - 0.008, y], [x + 0.008, y + 0.01]], 'rgba(255,255,255,.8)', 0.004);
  P.capa(P.estrella(0, 0.41, 0.035, 0.018, 5), '#f7a8c4', { so: 0.6 });
  P.capa(P.poli([[-0.1, 0], [0.1, 0], [0.12, 0.13], [-0.12, 0.13]]), '#f7a8c4'); P.capa(P.rect(-0.13, 0.12, 0.26, 0.04, 0.012), '#f9bcd3', { so: 1 }); P.capa(P.elip(0, 0.065, 0.02), '#ffffff', { so: 0.5 });
} };
D.telescopio = { b: [-0.36, 0.42, 0, 1.12], f: (P) => {
  for (const [x1] of [[-0.3], [0.3], [0.04]]) P.capa(P.poli([[-0.01, 0.62], [0.01, 0.62], [x1 + 0.015, 0], [x1 - 0.015, 0]]), '#9e6c45', { so: 1.2 });
  P.capa(P.elip(0, 0.63, 0.05), '#7d5841', { so: 1 });
  const t = P.rot(P.rect(-0.3, 0.6, 0.66, 0.13, 0.03), 0.0, 0.665, 28); P.capa(t, '#4e6bb5');
  P.capa(P.rot(P.rect(0.3, 0.585, 0.08, 0.16, 0.02), 0.0, 0.665, 28), '#f2c14e'); P.capa(P.rot(P.rect(-0.34, 0.625, 0.06, 0.08, 0.015), 0.0, 0.665, 28), '#2f4580');
  P.capa(P.rot(P.rect(-0.08, 0.6, 0.04, 0.13), 0.0, 0.665, 28), '#f2c14e', { so: 0.8 });
  P.capa(P.rot(P.estrella(0.12, 0.665, 0.03, 0.013), 0.0, 0.665, 28), '#ffffff', { so: 0.5 });
} };
D.alfombra = { b: [-1.25, 1.25, -0.88, 0.88], f: (P) => {
  P.capa(P.path((p) => { const n = 64; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, r = i % 2 ? 1 : 0.955; const x = Math.cos(a) * 1.2 * r, y = Math.sin(a) * 0.84 * r; if (i) p.lineTo(x, y); else p.moveTo(x, y); } p.closePath(); }), '#f7a6bf', { so: 1.6 });
  P.capa(P.elip(0, 0, 1.02, 0.7), '#ffe08a', { so: 1.2 }); P.capa(P.elip(0, 0, 0.8, 0.54), '#9fd3f2', { so: 1.2 }); P.capa(P.elip(0, 0, 0.56, 0.37), '#fff3df', { so: 1.2 });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; P.capa(P.elip(Math.cos(a) * 0.91, Math.sin(a) * 0.62, 0.035), i % 2 ? '#ffffff' : '#f29ab4', { so: 0.6, filo: false }); }
  P.trazo(P.elip(0, 0, 0.7, 0.47), 'rgba(80,140,190,.5)', 0.008, [0.03, 0.02]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; P.capa(P.elip(Math.cos(a) * 0.18, Math.sin(a) * 0.12, 0.09, 0.045, a), '#f7a6bf', { so: 0.8 }); } P.capa(P.elip(0, 0, 0.07), '#ffd36b', { so: 0.8 });
} };

/* decoración nueva (toda de papel) */
D.reloj = { b: [-0.25, 0.25, -0.25, 0.3], o: { sombraPared: true }, f: (P) => {
  P.capa(P.poli([[-0.2, 0.12], [-0.13, 0.28], [-0.06, 0.15]]), '#d98b52'); P.capa(P.poli([[0.2, 0.12], [0.13, 0.28], [0.06, 0.15]]), '#d98b52');
  P.capa(P.path((p) => { const n = 16; for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * TAU, r = 0.215 + Math.cos(a * n) * 0.008; if (i) p.lineTo(Math.cos(a) * r, Math.sin(a) * r); else p.moveTo(r, 0); } p.closePath(); }), '#e89a5f');
  P.capa(P.elip(0, 0, 0.17), '#fff6e3', { so: 1.4 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, l = i % 3 ? 0.018 : 0.035; P.linea([[Math.cos(a) * 0.15, Math.sin(a) * 0.15], [Math.cos(a) * (0.15 - l), Math.sin(a) * (0.15 - l)]], i % 3 ? '#c9a27e' : '#7a5236', i % 3 ? 0.007 : 0.012); }
  P.capa(P.elip(-0.09, -0.06, 0.018), '#f7a8c4', { so: 0.4, filo: false }); P.capa(P.elip(0.09, -0.06, 0.018), '#f7a8c4', { so: 0.4, filo: false });
} };
D.reloj_aguja = { b: [-0.016, 0.016, -0.025, 0.125], o: { borde: 0.006 }, f: (P) => { P.capa(P.rect(-0.012, -0.02, 0.024, 0.14, 0.012), '#5a3d2b', { so: 0.6 }); } };
D.reloj_minutos = { b: [-0.012, 0.012, -0.025, 0.15], o: { borde: 0.006 }, f: (P) => { P.capa(P.rect(-0.008, -0.02, 0.016, 0.165, 0.008), '#7a5236', { so: 0.6 }); P.capa(P.elip(0, 0, 0.018), '#e86f6f', { so: 0.5 }); } };

D.luna = { b: [-0.24, 0.24, -0.3, 0.42], o: { sombraPared: true }, f: (P) => {
  P.linea([[0.03, 0.4], [0.03, 0.2]], 'rgba(90,60,40,.6)', 0.006);
  P.g.save(); const lun = P.path((p) => { p.ellipse(0, 0, 0.2, 0.2, 0, 0, TAU); }); const hue = P.elip(0.1, 0.07, 0.17); P.capa(lun, '#ffe08a'); P.agujero(hue); P.g.restore();
  P.linea([[-0.12, 0.03], [-0.09, 0.0], [-0.06, 0.03]], '#9e6c1f', 0.01); P.capa(P.elip(-0.12, -0.05, 0.024, 0.016), '#f7a8a0', { so: 0.4, filo: false });
  P.linea([[-0.04, -0.16], [-0.04, -0.24]], 'rgba(90,60,40,.6)', 0.005); P.capa(P.estrella(-0.04, -0.27, 0.035, 0.016), '#fff3b0', { so: 0.8 });
} };
D.guirnalda = { b: [-1.18, 1.18, -0.42, 0.08], o: { sombraPared: true }, f: (P) => {
  const L = 1.12, sag = 0.16, yy = (x) => -sag * (1 - (x / L) ** 2);
  P.linea(Array.from({ length: 25 }, (_, i) => { const x = -L + (i / 24) * 2 * L; return [x, yy(x)]; }), '#8a6040', 0.009);
  const cols = ['#ff7f9e', '#ffd36b', '#7fd0c4', '#a98bef', '#ff9f5a', '#8fcf8a'];
  for (let i = 0; i < 11; i++) { const x = -L + 0.1 + i * ((2 * L - 0.2) / 10), y = yy(x) - 0.005, c = cols[i % cols.length], f = P.poli([[x - 0.075, y], [x + 0.075, y], [x, y - 0.2]]); P.capa(f, c, { so: 1.5 }); if (i % 3 === 0) { for (const [dx, dy] of [[-0.025, -0.04], [0.025, -0.04], [0, -0.09]]) P.capa(P.elip(x + dx, y + dy, 0.012), '#ffffff', { so: 0.4, filo: false }); } else if (i % 3 === 1) P.capa(P.estrella(x, y - 0.06, 0.03, 0.013), '#ffffff', { so: 0.4 }); else P.linea([[x - 0.045, y - 0.04], [x + 0.045, y - 0.04]], '#ffffff', 0.012); }
} };
const ESTRELLA_COL = ['#ffd96b', '#f7a8c4', '#9fd3f2'];
for (let i = 0; i < 3; i++) {
  const L = [0.62, 0.9, 0.48][i];
  D['estrella' + i] = { b: [-0.11, 0.11, -L - 0.12, 0.02], f: (P) => { P.linea([[0, 0], [0, -L + 0.08]], 'rgba(90,60,40,.7)', 0.005); P.capa(P.estrella(0, -L, 0.1, 0.045, 5, 0.1 * i), ESTRELLA_COL[i]); P.capa(P.estrella(0, -L, 0.05, 0.022, 5, 0.1 * i), '#ffffff', { so: 0.6 }); } };
}
D.estrellas = { b: [-0.3, 0.3, -0.6, 0.0], mini: true, f: (P) => { for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.2, L = [0.32, 0.46, 0.25][i]; P.linea([[x, 0], [x, -L + 0.06]], 'rgba(90,60,40,.7)', 0.005); P.capa(P.estrella(x, -L, 0.08, 0.036), ESTRELLA_COL[i]); } } };

const TIER = (P, yb, yt, w, col, col2, seed) => {
  const r = mulberry(seed), pts = []; const n = 7;
  P.capa(P.path((p) => { p.moveTo(0, yt); p.lineTo(w, yb + 0.04); for (let i = n; i >= 0; i--) { const x = -w + (i / n) * 2 * w; p.quadraticCurveTo(x + w / n, yb - 0.05, x, yb + 0.04); pts.push([x, yb - 0.02]); } p.closePath(); }), col);
  P.capa(P.path((p) => { p.moveTo(0, yt - 0.02); p.lineTo(w * 0.55, yb + 0.08); p.lineTo(-w * 0.1, yb + 0.12); p.closePath(); }), col2, { so: 0.6, filo: false });
  for (let i = 0; i < 3; i++) { const x = ra(r, -w * 0.7, w * 0.7); P.capa(P.elip(x, yb + 0.03, 0.05, 0.02), '#ffffff', { so: 0.5 }); }
  return pts;
};
const LUCES = [];
D.arbolito = { b: [-0.54, 0.54, 0, 1.66], f: (P) => {
  P.capa(P.rect(-0.05, 0.22, 0.1, 0.16), '#8a5a3c');
  LUCES.length = 0;
  const t = [[0.3, 0.72, 0.5], [0.62, 0.98, 0.42], [0.9, 1.24, 0.33], [1.16, 1.5, 0.23]];
  t.forEach(([yb, yt, w], i) => { const pts = TIER(P, yb, yt, w, i % 2 ? '#3f9a5b' : '#358c50', '#5bb874', 11 + i); pts.forEach((q, j) => { if (j % 2 === 0 && j > 0 && j < pts.length - 1) LUCES.push(q); }); });
  P.linea([[-0.4, 0.48], [0.38, 0.62]], '#f2c14e', 0.012, [0.004, 0.02]); P.linea([[-0.3, 0.8], [0.3, 0.9]], '#f2c14e', 0.012, [0.004, 0.02]); P.linea([[-0.22, 1.07], [0.2, 1.15]], '#f2c14e', 0.012, [0.004, 0.02]);
  const orn = [[-0.18, 0.52, '#e86f6f'], [0.2, 0.46, '#4ea8ff'], [0.05, 0.78, '#f2c14e'], [-0.2, 0.86, '#f08fb5'], [0.16, 1.06, '#e86f6f'], [-0.08, 1.2, '#4ea8ff'], [0.33, 0.7, '#a98bef'], [-0.34, 0.62, '#f2c14e']];
  for (const [x, y, c] of orn) { P.capa(P.elip(x, y, 0.042), c, { so: 1 }); P.plano(P.elip(x - 0.012, y + 0.014, 0.012), 'rgba(255,255,255,.7)'); }
  P.capa(P.estrella(0, 1.52, 0.1, 0.045), '#ffd23b', { so: 1.4 }); P.capa(P.estrella(0, 1.52, 0.05, 0.022), '#fff3b0', { so: 0.5 });
  P.capa(P.poli([[-0.2, 0], [0.2, 0], [0.24, 0.26], [-0.24, 0.26]]), '#d9544d'); P.capa(P.rect(-0.25, 0.24, 0.5, 0.06, 0.02), '#e86f6f'); P.plano(P.rect(-0.21, 0.09, 0.42, 0.04), 'rgba(255,255,255,.75)');
  P.capa(P.rect(0.26, 0, 0.18, 0.14, 0.01), '#7fb4e8'); P.capa(P.rect(0.33, 0, 0.04, 0.14), '#ffffff', { so: 0.5, filo: false }); P.capa(P.rect(-0.44, 0, 0.16, 0.12, 0.01), '#f08fb5'); P.capa(P.rect(-0.44, 0.05, 0.16, 0.03), '#ffe27a', { so: 0.5, filo: false });
} };
const lucesDib = (par) => (P) => { const cols = ['#ffe27a', '#ff8fa8', '#8fe0ff', '#b6ff8f']; LUCES.forEach(([x, y], i) => { if (i % 2 !== par) return; const c = cols[i % cols.length]; P.brillo(x, y, 0.07, c, 0.8); P.plano(P.elip(x, y, 0.018), c); P.plano(P.elip(x - 0.005, y + 0.006, 0.007), '#ffffff'); }); };

D.pecera = { b: [-0.19, 0.19, 0, 0.36], f: (P) => {
  const bol = P.path((p) => { p.moveTo(-0.1, 0.33); p.bezierCurveTo(-0.25, 0.27, -0.22, 0.0, 0, 0.0); p.bezierCurveTo(0.22, 0.0, 0.25, 0.27, 0.1, 0.33); p.closePath(); });
  P.capa(bol, '#d8f0fa'); P.g.save(); P.g.clip(bol); P.plano(P.rect(-0.3, 0, 0.6, 0.26), '#8fd0ee'); P.plano(P.rect(-0.3, 0.24, 0.6, 0.02), 'rgba(255,255,255,.6)');
  for (let i = 0; i < 14; i++) P.plano(P.elip(-0.13 + i * 0.02, 0.035 + (i % 3) * 0.006, 0.014), ['#f7c59f', '#f2a37a', '#ffe08a'][i % 3]);
  P.capa(P.rect(0.03, 0.03, 0.08, 0.1), '#c7a2e8', { so: 0.6 }); for (let i = 0; i < 3; i++) P.capa(P.rect(0.03 + i * 0.03, 0.12, 0.02, 0.025), '#c7a2e8', { so: 0.4, filo: false }); P.plano(P.rect(0.06, 0.03, 0.025, 0.04, 0.01), '#7d5aa8');
  P.linea([[-0.1, 0.04], [-0.12, 0.1], [-0.09, 0.16], [-0.11, 0.21]], '#5aaa68', 0.012); P.linea([[-0.06, 0.04], [-0.05, 0.12], [-0.07, 0.17]], '#7fca7e', 0.01);
  P.g.restore(); P.capa(P.elip(0, 0.33, 0.1, 0.018), '#bfe6f5', { so: 0.5 });
} };
D.pez = { b: [-0.05, 0.05, -0.03, 0.03], o: { borde: 0.006 }, f: (P) => { P.capa(P.poli([[0.02, 0], [0.05, 0.025], [0.05, -0.025]]), '#ff9f5a', { so: 0.5 }); P.capa(P.elip(-0.01, 0, 0.035, 0.022), '#ff8a3d', { so: 0.5 }); P.plano(P.elip(-0.028, 0.006, 0.005), '#3a2a20'); } };
D.pez2 = { b: [-0.05, 0.05, -0.03, 0.03], o: { borde: 0.006 }, f: (P) => { P.capa(P.poli([[0.02, 0], [0.05, 0.025], [0.05, -0.025]]), '#ffd36b', { so: 0.5 }); P.capa(P.elip(-0.01, 0, 0.033, 0.02), '#ffc23b', { so: 0.5 }); P.plano(P.rect(-0.005, -0.02, 0.008, 0.04), 'rgba(255,255,255,.6)'); P.plano(P.elip(-0.028, 0.006, 0.005), '#3a2a20'); } };
D.pecera_vidrio = { b: [-0.19, 0.19, 0, 0.36], o: { borde: 0, fibra: false }, f: (P) => { P.trazo(P.path((p) => { p.moveTo(-0.15, 0.27); p.quadraticCurveTo(-0.19, 0.12, -0.08, 0.04); }), 'rgba(255,255,255,.75)', 0.014); P.plano(P.elip(0.11, 0.22, 0.015, 0.03, -0.4), 'rgba(255,255,255,.6)'); } };

D.tocadiscos = { b: [-0.31, 0.31, 0, 0.36], f: (P) => {
  P.capa(P.rect(-0.3, 0, 0.6, 0.2, 0.025), '#e46a6a'); P.capa(P.rect(-0.3, 0.17, 0.6, 0.035, 0.012), '#f5efe2', { so: 1 });
  P.capa(P.rect(-0.25, 0.03, 0.22, 0.12, 0.02), '#7a3a3a', { so: 1 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) P.plano(P.elip(-0.23 + j * 0.03, 0.05 + i * 0.027, 0.007), '#a85454');
  P.capa(P.elip(0.06, 0.09, 0.03), '#f2c14e', { so: 0.6 }); P.capa(P.elip(0.15, 0.09, 0.03), '#f2c14e', { so: 0.6 }); P.capa(P.rect(0.21, 0.07, 0.06, 0.04, 0.01), '#f5efe2', { so: 0.6 });
  P.linea([[0.24, 0.2], [0.24, 0.29], [0.1, 0.25]], '#c9c9c9', 0.012); P.capa(P.elip(0.24, 0.29, 0.02), '#9a9a9a', { so: 0.5 }); P.capa(P.rect(0.08, 0.235, 0.035, 0.025, 0.006), '#6b6b6b', { so: 0.5 });
} };
D.disco = { b: [-0.2, 0.2, -0.2, 0.2], o: { borde: 0.008 }, f: (P) => {
  P.capa(P.elip(0, 0, 0.185), '#2b2b33'); for (let r = 0.07; r < 0.18; r += 0.018) P.trazo(P.elip(0, 0, r), 'rgba(255,255,255,.12)', 0.003);
  P.capa(P.elip(0, 0, 0.06), '#ff7f9e', { so: 0.5 }); P.plano(P.rect(-0.05, -0.005, 0.1, 0.012), 'rgba(255,255,255,.7)'); P.plano(P.elip(0, 0, 0.008), '#2b2b33');
  P.plano(P.path((p) => { p.moveTo(0, 0); p.arc(0, 0, 0.18, 0.4, 0.9); p.closePath(); }), 'rgba(255,255,255,.1)');
} };
D.tocadiscos_tapa = { b: [-0.31, 0.31, -0.21, 0.21], o: { borde: 0.008 }, f: (P) => { P.capa(P.rect(-0.3, -0.2, 0.6, 0.4, 0.025), '#d95c5c'); P.plano(P.rect(-0.28, -0.18, 0.56, 0.36, 0.02), '#c94f4f'); } };
D.nota = { b: [-0.05, 0.05, -0.02, 0.12], o: { borde: 0.01 }, f: (P) => { P.capa(P.elip(-0.02, 0.0, 0.026, 0.02, 0.4), '#7a5ad8', { so: 0.5 }); P.capa(P.rect(0.0, 0.0, 0.012, 0.1), '#7a5ad8', { so: 0.5 }); P.capa(P.poli([[0.0, 0.1], [0.045, 0.07], [0.045, 0.05], [0.012, 0.075]]), '#7a5ad8', { so: 0.5 }); } };

D.osito = { b: [-0.27, 0.27, 0, 0.52], f: (P) => {
  const c = '#c58d5d', c2 = '#e7c49d', c3 = '#a8714a';
  P.capa(P.elip(-0.12, 0.06, 0.08, 0.06), c3); P.capa(P.elip(0.12, 0.06, 0.08, 0.06), c3);
  P.capa(P.elip(0, 0.17, 0.17, 0.15), c); P.capa(P.elip(0, 0.15, 0.1, 0.09), c2, { so: 1 });
  P.capa(P.elip(-0.17, 0.2, 0.05, 0.08, -0.5), c3); P.capa(P.elip(0.17, 0.2, 0.05, 0.08, 0.5), c3);
  P.capa(P.elip(-0.1, 0.06, 0.045, 0.035), c2, { so: 0.6 }); P.capa(P.elip(0.1, 0.06, 0.045, 0.035), c2, { so: 0.6 });
  P.capa(P.elip(-0.11, 0.45, 0.055), c); P.capa(P.elip(0.11, 0.45, 0.055), c); P.capa(P.elip(-0.11, 0.45, 0.03), c2, { so: 0.5 }); P.capa(P.elip(0.11, 0.45, 0.03), c2, { so: 0.5 });
  P.capa(P.elip(0, 0.36, 0.13, 0.115), c); P.capa(P.elip(0, 0.33, 0.06, 0.045), c2, { so: 0.8 });
  P.plano(P.elip(-0.05, 0.38, 0.015), '#2b1d14'); P.plano(P.elip(0.05, 0.38, 0.015), '#2b1d14'); P.plano(P.elip(-0.054, 0.385, 0.005), '#ffffff'); P.plano(P.elip(0.046, 0.385, 0.005), '#ffffff');
  P.capa(P.elip(0, 0.345, 0.022, 0.016), '#4a2f20', { so: 0.4 }); P.linea([[-0.02, 0.315], [0, 0.305], [0.02, 0.315]], '#4a2f20', 0.005);
  P.capa(P.rect(0.05, 0.1, 0.06, 0.06, 0.01), '#9fd3f2', { so: 0.6 }); P.trazo(P.rect(0.055, 0.105, 0.05, 0.05), '#ffffff', 0.004, [0.008, 0.006]);
  P.capa(P.poli([[0, 0.255], [-0.07, 0.29], [-0.07, 0.22]]), '#ff7f9e', { so: 0.6 }); P.capa(P.poli([[0, 0.255], [0.07, 0.29], [0.07, 0.22]]), '#ff7f9e', { so: 0.6 }); P.capa(P.elip(0, 0.255, 0.018), '#ff5f86', { so: 0.4 });
} };
D.robot = { b: [-0.19, 0.19, 0, 0.56], f: (P) => {
  P.capa(P.rect(-0.08, 0, 0.06, 0.1, 0.01), '#8d9aa8'); P.capa(P.rect(0.02, 0, 0.06, 0.1, 0.01), '#8d9aa8'); P.capa(P.rect(-0.1, 0, 0.09, 0.03, 0.01), '#e86f6f'); P.capa(P.rect(0.01, 0, 0.09, 0.03, 0.01), '#e86f6f');
  P.capa(P.rect(-0.17, 0.13, 0.045, 0.14, 0.02), '#a9b6c4'); P.capa(P.rect(0.125, 0.13, 0.045, 0.14, 0.02), '#a9b6c4'); P.capa(P.elip(-0.148, 0.12, 0.03), '#f2c14e', { so: 0.5 }); P.capa(P.elip(0.148, 0.12, 0.03), '#f2c14e', { so: 0.5 });
  P.capa(P.rect(-0.12, 0.09, 0.24, 0.21, 0.03), '#b9c6d3'); P.capa(P.rect(-0.08, 0.13, 0.16, 0.12, 0.02), '#7fd0e0', { so: 1 });
  P.capa(P.elip(-0.04, 0.19, 0.02), '#e86f6f', { so: 0.5 }); P.capa(P.elip(0.02, 0.19, 0.016), '#f2c14e', { so: 0.5 }); P.linea([[0.04, 0.16], [0.06, 0.22]], '#ffffff', 0.006);
  P.capa(P.rect(-0.11, 0.3, 0.22, 0.17, 0.04), '#c9d4df'); P.capa(P.elip(-0.045, 0.39, 0.03), '#ffffff', { so: 0.6 }); P.capa(P.elip(0.045, 0.39, 0.03), '#ffffff', { so: 0.6 }); P.plano(P.elip(-0.045, 0.39, 0.015), '#2f7fb0'); P.plano(P.elip(0.045, 0.39, 0.015), '#2f7fb0');
  P.capa(P.rect(-0.05, 0.32, 0.1, 0.03, 0.01), '#8d9aa8', { so: 0.4 }); for (let i = 0; i < 4; i++) P.plano(P.rect(-0.04 + i * 0.024, 0.325, 0.01, 0.02), '#c9d4df');
  P.linea([[0, 0.47], [0, 0.52]], '#8d9aa8', 0.008);
} };
D.robot_luz = { b: [-0.05, 0.05, 0.48, 0.58], o: { borde: 0, fibra: false }, f: (P) => { P.brillo(0, 0.53, 0.045, '#ff6b6b', 0.9); P.plano(P.elip(0, 0.53, 0.016), '#ff6b6b'); P.plano(P.elip(-0.005, 0.535, 0.006), '#ffffff'); } };
D.dino = { b: [-0.38, 0.34, 0, 0.4], f: (P) => {
  const c = '#7cc96f', c2 = '#a8e09a', c3 = '#5aa94f';
  P.capa(P.path((p) => { p.moveTo(-0.08, 0.14); p.quadraticCurveTo(-0.25, 0.12, -0.37, 0.2); p.quadraticCurveTo(-0.24, 0.07, -0.06, 0.08); p.closePath(); }), c3);
  for (let i = 0; i < 5; i++) { const x = -0.14 + i * 0.07, y = 0.25 + Math.sin(i * 0.8) * 0.01; P.capa(P.poli([[x - 0.03, y - 0.02], [x + 0.03, y - 0.02], [x, y + 0.05]]), '#ff9f5a', { so: 0.8 }); }
  P.capa(P.elip(-0.03, 0.15, 0.16, 0.1), c); P.capa(P.elip(-0.03, 0.12, 0.1, 0.05), c2, { so: 0.8 });
  P.capa(P.rect(-0.13, 0, 0.07, 0.1, 0.02), c3); P.capa(P.rect(0.03, 0, 0.07, 0.1, 0.02), c3);
  P.capa(P.path((p) => { p.moveTo(0.08, 0.17); p.quadraticCurveTo(0.14, 0.27, 0.16, 0.3); p.lineTo(0.22, 0.26); p.quadraticCurveTo(0.17, 0.2, 0.12, 0.12); p.closePath(); }), c);
  P.capa(P.elip(0.23, 0.31, 0.1, 0.065, 0.15), c); P.plano(P.elip(0.25, 0.33, 0.016), '#ffffff'); P.plano(P.elip(0.255, 0.333, 0.009), '#2b1d14'); P.linea([[0.24, 0.28], [0.28, 0.275], [0.31, 0.29]], '#2f5a2a', 0.006); P.capa(P.elip(0.2, 0.29, 0.016, 0.01), '#f7a8a0', { so: 0.3, filo: false });
  for (const [x, y] of [[-0.1, 0.18], [0.0, 0.2], [-0.05, 0.22]]) P.capa(P.elip(x, y, 0.016), c2, { so: 0.4, filo: false });
} };

/* ---------- pared, zócalo, piso y cielo (texturas que se repiten) ---------- */
function azulejo(Wm, Hm, dib, ppm = PPM) { // lienzo que se repite, en metros con y arriba
  const W = Math.round(Wm * ppm), H = Math.round(Hm * ppm), [c, g] = canvas(W, H);
  g.setTransform(W / Wm, 0, 0, -H / Hm, 0, H); dib(pincel(g, ppm / 280)); g.setTransform(1, 0, 0, 1, 0, 0); papelear(g, W, H, 0.85); return c;
}
function dibPared(P, p, S) {
  P.plano(P.rect(0, 0, S, S), p.a);
  const r = mulberry(p.m.length * 13 + 7), g = P.g;
  for (let i = 0; i < 26; i++) P.plano(P.elip(ra(r, 0, S), ra(r, 0, S), ra(r, 0.08, 0.3), ra(r, 0.05, 0.2), r() * 3), `rgba(${r() < 0.5 ? '255,255,255' : '120,90,60'},.035)`);
  const pos = [[0.375, 0.375], [1.125, 1.125], [1.125, 0.375], [0.375, 1.125]];
  switch (p.m) {
    case 'flores': pos.forEach(([x, y], i) => { const col = i < 2 ? p.c1 : p.c2; if (i >= 2) { P.capa(P.elip(x, y, 0.035), col, { so: 1 }); return; } for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; P.capa(P.elip(x + Math.cos(a) * 0.06, y + Math.sin(a) * 0.06, 0.05, 0.033, a), col, { so: 1.2 }); } P.capa(P.elip(x, y, 0.03), '#ffe08a', { so: 0.8 }); P.capa(P.elip(x + 0.12, y - 0.1, 0.045, 0.02, -0.6), p.c2, { so: 0.8 }); }); break;
    case 'hojas': pos.forEach(([x, y], i) => { P.linea([[x - 0.12, y - 0.14], [x + 0.1, y + 0.14]], shade(p.c1, -0.1), 0.008); for (let k = 0; k < 4; k++) { const t = k / 4 - 0.4, cx = x + t * 0.2, cy = y + t * 0.26; for (const s of [-1, 1]) P.capa(P.elip(cx + s * 0.045, cy + 0.015, 0.045, 0.02, s * 0.7 + 0.9), i % 2 ? p.c1 : shade(p.c1, 0.07), { so: 0.8 }); } }); break;
    case 'nubes': [[0.4, 0.42, 0.42], [1.1, 1.08, 0.36]].forEach(([x, y, w]) => P.capa(P.nube(x, y, w, 0.16), p.c1, { so: 1.6, sc: 'rgba(80,110,150,.3)' })); P.capa(P.estrella(1.15, 0.35, 0.04, 0.018), p.c2, { so: 0.8 }); P.capa(P.estrella(0.35, 1.15, 0.035, 0.016), p.c2, { so: 0.8 }); break;
    case 'rayas': for (let i = 0; i < 6; i++) if (i % 2) P.capa(P.rect(i * 0.25, -0.1, 0.25, S + 0.2), p.c1, { so: 0, sx: 1.5, sb: 3, filo: false }); for (let i = 0; i < 6; i++) P.linea([[i * 0.25 + 0.125, 0], [i * 0.25 + 0.125, S]], shade(p.c2, 0.05), 0.006, [0.03, 0.03]); break;
    case 'corazones': pos.forEach(([x, y], i) => P.capa(P.corazon(x, y, i < 2 ? 0.06 : 0.035), i < 2 ? p.c1 : p.c2, { so: 1.2 })); break;
    case 'lunares': for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = 0.25 + i * 0.5 + (j % 2) * 0.0, y = 0.25 + j * 0.5; P.capa(P.elip(x, y, 0.07), (i + j) % 2 ? p.c1 : p.c2, { so: 1 }); } break;
    case 'cuadros': for (let i = 0; i < 6; i++) { if (i % 2) { g.globalAlpha = 0.45; P.plano(P.rect(i * 0.25, 0, 0.25, S), p.c1); P.plano(P.rect(0, i * 0.25, S, 0.25), p.c1); g.globalAlpha = 1; } } for (let i = 0; i < 6; i++) P.linea([[0, i * 0.25 + 0.125], [S, i * 0.25 + 0.125]], p.c2, 0.006, [0.02, 0.02]); break;
    case 'arcoiris': [[0.4, 0.3], [1.1, 1.0]].forEach(([x, y]) => { ['#f7a8b8', '#ffd98a', '#a8e0b0', '#a8d8f0'].forEach((c, k) => P.capa(P.path((pp) => { const R = 0.16 - k * 0.03; pp.arc(x, y, R, 0, Math.PI); pp.arc(x, y, R - 0.03, Math.PI, 0, true); pp.closePath(); }), c, { so: 1 })); P.capa(P.nube(x - 0.15, y, 0.16, 0.05), '#ffffff', { so: 0.8 }); P.capa(P.nube(x + 0.15, y, 0.16, 0.05), '#ffffff', { so: 0.8 }); }); break;
    case 'ladrillo': { const h = 0.1875; for (let j = 0; j < 9; j++) { const off = j % 2 ? 0.1875 : 0; for (let i = -1; i < 5; i++) { const x = i * 0.375 + off; P.capa(P.rect(x + 0.012, j * h + 0.012, 0.35, h - 0.024, 0.01), (i + j) % 3 ? p.c1 : shade(p.c1, -0.04), { so: 1, sb: 2 }); } } break; }
    case 'estrellas': { const r2 = mulberry(3); for (let i = 0; i < 14; i++) { const x = ra(r2, 0.08, S - 0.08), y = ra(r2, 0.08, S - 0.08); if (i < 5) P.capa(P.estrella(x, y, 0.05, 0.022, 5, r2()), p.c1, { so: 1, sc: 'rgba(0,0,20,.4)' }); else P.plano(P.elip(x, y, 0.008), p.c2); } P.capa(P.path((pp) => { pp.arc(1.05, 0.5, 0.08, 0, TAU); }), '#fff3c0', { so: 1, sc: 'rgba(0,0,20,.4)' }); P.plano(P.elip(1.09, 0.53, 0.07), p.a); break; }
  }
  // unión de las hojas de papel
  const gd = g.createLinearGradient(0, 0, 0.03, 0); gd.addColorStop(0, 'rgba(60,40,20,.16)'); gd.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gd; g.fillRect(0, 0, 0.03, S); P.plano(P.rect(0, 0, 0.004, S), 'rgba(255,255,255,.5)');
}
function texPared(id) { const p = PAREDES[id] || PAREDES.crema; return tex(azulejo(1.5, 1.5, (P) => dibPared(P, p, 1.5)), [6, 3.03]); }
function texZocalo(id) {
  const p = PAREDES[id] || PAREDES.crema;
  return tex(azulejo(3, 1, (P) => {
    P.plano(P.rect(0, 0, 3, 1), p.z);
    for (let i = 0; i < 2; i++) { const x = i * 1.5 + 0.12; P.capa(P.rect(x, 0.2, 1.26, 0.66, 0.03), shade(p.z, -0.045), { so: 1.4 }); P.capa(P.rect(x + 0.07, 0.27, 1.12, 0.52, 0.02), shade(p.z, 0.03), { so: 1.2 }); }
    P.capa(P.path((pp) => { pp.moveTo(0, 1); pp.lineTo(0, 0.94); for (let i = 0; i < 30; i++) pp.quadraticCurveTo(i * 0.1 + 0.05, 0.9, i * 0.1 + 0.1, 0.94); pp.lineTo(3, 1); pp.closePath(); }), shade(p.z, 0.06), { so: 1.6 });
  }), [3, 1]);
}
function dibPiso(P, id, S) {
  const Pi = PISOS[id] || PISOS.madera, r = mulberry(id.length * 97 + 5);
  if (Pi.pal) {
    const h = S / 6; P.plano(P.rect(0, 0, S, S), shade(Pi.pal[0], -0.25));
    const fila = (j, y) => { let x = -ra(r, 0, 0.6); while (x < S) { const L = ra(r, 0.5, 1.0), col = shade(Pi.pal[Math.floor(r() * Pi.pal.length)], ra(r, -0.025, 0.025)); for (const dx of [0, -S]) { if (x + dx + L < 0) continue; P.capa(P.rect(x + dx + 0.006, y + 0.006, L - 0.012, h - 0.012, 0.012), col, { so: 2, sb: 3 }); for (let q = 0; q < 3; q++) { const yy = y + h * (0.25 + q * 0.25); P.linea([[x + dx + 0.04, yy], [x + dx + L * 0.5, yy + 0.008], [x + dx + L - 0.04, yy - 0.004]], 'rgba(80,45,15,.14)', 0.005); } P.plano(P.elip(x + dx + 0.03, y + h / 2, 0.006), 'rgba(70,40,15,.35)'); P.plano(P.elip(x + dx + L - 0.03, y + h / 2, 0.006), 'rgba(70,40,15,.35)'); } x += L; } };
    for (let j = 0; j < 6; j++) fila(j, j * h);
    // la fila de arriba del azulejo siguiente también deja su sombrita sobre la última
    P.g.save(); P.g.shadowColor = 'rgba(70,45,25,.32)'; P.g.shadowBlur = 3 * P.k; P.g.shadowOffsetY = 2 * P.k; P.g.fillStyle = '#000'; P.g.fill(P.rect(-1, S, S + 2, 0.3)); P.g.restore();
  } else if (id === 'baldosa') {
    P.plano(P.rect(0, 0, S, S), '#b9b2a3');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { P.capa(P.rect(i * 0.5 + 0.012, j * 0.5 + 0.012, 0.476, 0.476, 0.02), (i + j) % 2 ? '#e6e0d2' : '#d6dcd3', { so: 1.6, sb: 3 }); P.capa(P.estrella(i * 0.5 + 0.25, j * 0.5 + 0.25, 0.06, 0.03, 4, Math.PI / 4), (i + j) % 2 ? '#c9d9e6' : '#efc9b8', { so: 0.8 }); }
  } else if (id === 'ajedrez') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) P.capa(P.rect(i * 0.375 + 0.004, j * 0.375 + 0.004, 0.367, 0.367, 0.01), (i + j) % 2 ? '#4a4f6b' : '#f1ead9', { so: 1.2, sb: 2 });
  } else if (id === 'carton') {
    P.plano(P.rect(0, 0, S, S), '#c9a46e'); for (let i = 0; i < 60; i++) P.linea([[i * 0.025, 0], [i * 0.025, S]], 'rgba(120,80,30,.08)', 0.006);
    P.capa(P.rect(0.1, 0.62, 1.3, 0.12), 'rgba(235,215,170,.92)', { so: 1 }); P.capa(P.rect(0.62, 0.1, 0.12, 0.5), 'rgba(235,215,170,.92)', { so: 1 });
    P.linea([[0.2, 1.2], [0.2, 1.35]], '#8a5a2b', 0.012); P.linea([[0.15, 1.3], [0.2, 1.36], [0.25, 1.3]], '#8a5a2b', 0.012); P.trazo(P.rect(1.05, 1.05, 0.25, 0.25, 0.02), '#8a5a2b', 0.01);
  } else if (id === 'pasto') {
    P.plano(P.rect(0, 0, S, S), '#86c766');
    for (let i = 0; i < 260; i++) { const x = ra(r, 0, S), y = ra(r, 0, S), h = ra(r, 0.04, 0.08), c = ['#6fb552', '#9bd77c', '#5fa646'][i % 3]; P.capa(P.poli([[x - 0.012, y], [x + 0.012, y], [x + ra(r, -0.02, 0.02), y + h]]), c, { so: 0.6, sb: 1.5, filo: false }); }
    for (let i = 0; i < 6; i++) { const x = ra(r, 0.1, S - 0.1), y = ra(r, 0.1, S - 0.1); for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; P.capa(P.elip(x + Math.cos(a) * 0.02, y + Math.sin(a) * 0.02, 0.018), i % 2 ? '#ffffff' : '#ffe27a', { so: 0.5, filo: false }); } P.plano(P.elip(x, y, 0.012), '#f2a33b'); }
  }
}
function texPiso(id) { return tex(azulejo(1.5, 1.5, (P) => dibPiso(P, id, 1.5)), [6, 5.33]); }

function dibCielo(P, noche, w, h) {
  const x0 = -w / 2, y0 = -h / 2;
  const bandas = noche ? ['#1f2a57', '#26336a', '#2e3d7c'] : ['#a9daf3', '#bfe4f7', '#d6eefa'];
  bandas.forEach((c, i) => P.plano(P.rect(x0, y0 + (i / 3) * h * 0.9 + h * 0.1 * (i ? 1 : 0), w, h), c));
  if (noche) { const r = mulberry(8); for (let i = 0; i < 22; i++) { const x = ra(r, x0, -x0), y = ra(r, 0, -y0); if (i < 6) P.capa(P.estrella(x, y, 0.03, 0.013), '#fff3b0', { so: 0.5, sc: 'rgba(0,0,0,.4)' }); else P.plano(P.elip(x, y, 0.006), '#e9efff'); } P.capa(P.elip(0.32, 0.45, 0.13), '#fff2c2', { so: 1, sc: 'rgba(0,0,0,.4)' }); P.plano(P.elip(0.27, 0.48, 0.025), 'rgba(220,200,140,.5)'); P.plano(P.elip(0.36, 0.41, 0.018), 'rgba(220,200,140,.5)'); }
  else { P.capa(P.elip(-0.33, 0.45, 0.12), '#ffd85e', { so: 1 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; P.capa(P.poli([[-0.33 + Math.cos(a) * 0.15, 0.45 + Math.sin(a) * 0.15], [-0.33 + Math.cos(a + 0.12) * 0.2, 0.45 + Math.sin(a + 0.12) * 0.2], [-0.33 + Math.cos(a + 0.25) * 0.15, 0.45 + Math.sin(a + 0.25) * 0.15]]), '#ffe58a', { so: 0.5, filo: false }); } P.capa(P.nube(0.25, 0.42, 0.45, 0.14), '#ffffff', { so: 1.4, sc: 'rgba(80,120,160,.3)' }); P.capa(P.nube(-0.05, 0.18, 0.3, 0.09), '#ffffff', { so: 1.2, sc: 'rgba(80,120,160,.3)' }); }
  const lomas = noche ? ['#5a6ba3', '#7887ba', '#a7b4dc'] : ['#cfe6dc', '#e9f3f3', '#ffffff'];
  lomas.forEach((c, i) => { const yb = y0 + 0.25 + (2 - i) * 0.17; P.capa(P.path((p) => { p.moveTo(x0, y0); p.lineTo(x0, yb); for (let k = 0; k <= 6; k++) { const x = x0 + (k / 6) * w; p.quadraticCurveTo(x - w / 12, yb + 0.12 * Math.sin(k * 1.7 + i * 2) + 0.06, x, yb); } p.lineTo(-x0, y0); p.closePath(); }), c, { so: 1.6, sc: noche ? 'rgba(0,0,30,.35)' : 'rgba(80,120,140,.25)' }); });
  const pinos = [[-0.5, -0.32, 0.22], [-0.38, -0.36, 0.16], [0.42, -0.28, 0.24], [0.55, -0.34, 0.17], [0.1, -0.44, 0.12]];
  for (const [x, y, s] of pinos) { P.capa(P.poli([[x - s * 0.4, y], [x + s * 0.4, y], [x, y + s]]), noche ? '#2f5a5a' : '#3f8f6a', { so: 1 }); P.capa(P.poli([[x - s * 0.18, y + s * 0.55], [x + s * 0.18, y + s * 0.55], [x, y + s]]), '#ffffff', { so: 0.5, filo: false }); }
  P.capa(P.rect(-0.2, -0.5, 0.2, 0.15, 0.01), noche ? '#a86b5a' : '#e58f74', { so: 1 }); P.capa(P.poli([[-0.23, -0.35], [0.03, -0.35], [-0.1, -0.26]]), '#ffffff', { so: 1 }); P.capa(P.rect(-0.14, -0.46, 0.05, 0.05), noche ? '#ffd36b' : '#bfe4f7', { so: 0.5 });
}

/* ---------- auxiliares de escena ---------- */
let TEX_BLOB = null;
function blob() { if (TEX_BLOB) return TEX_BLOB; const [c, g] = canvas(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(60,38,20,.55)'); r.addColorStop(0.5, 'rgba(60,38,20,.3)'); r.addColorStop(1, 'rgba(60,38,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); TEX_BLOB = new THREE.CanvasTexture(c); return TEX_BLOB; }
function sombra(w, d, op = 0.8) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 2; return m; }
function texDegrade(a0, a1, vertical = true) { const [c, g] = canvas(4, 128), gd = g.createLinearGradient(0, 0, 0, 128); gd.addColorStop(0, `rgba(60,40,20,${a0})`); gd.addColorStop(1, `rgba(60,40,20,${a1})`); g.fillStyle = gd; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c); if (!vertical) t.rotation = Math.PI / 2; return t; }
function texGlow() { const [c, g] = canvas(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,220,160,1)'); r.addColorStop(0.4, 'rgba(255,200,130,.4)'); r.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); }
const hecho = (k, o = {}) => recorte(...D[k].b, D[k].f, { ...(D[k].o || {}), ...o });
function pieza(k, o = {}) { return carta(hecho(k, o), o); }

/* ---------- miniaturas para la tienda (los mismos dibujos, chiquitos) ---------- */
const _mini = new Map();
const MINI_DE = { posters: 'cuadros' };
export function miniatura(k) {
  const id = MINI_DE[k] || k; if (!D[id]) return '';
  if (!_mini.has(id)) { try { const rc = recorte(...D[id].b, D[id].f, { ...(D[id].o || {}), sombraPared: false, ppm: 120 / PPM / Math.max(D[id].b[1] - D[id].b[0], D[id].b[3] - D[id].b[2]) }); _mini.set(id, rc.c.toDataURL('image/png')); } catch (e) { _mini.set(id, ''); } }
  return _mini.get(id);
}
export function muestra(tipo, id) {
  const k = tipo + ':' + id;
  if (!_mini.has(k)) { try { const c = tipo === 'pared' ? azulejo(0.75, 0.75, (P) => dibPared(P, PAREDES[id] || PAREDES.crema, 1.5), 128) : azulejo(0.75, 0.75, (P) => dibPiso(P, id, 1.5), 128); _mini.set(k, c.toDataURL('image/png')); } catch (e) { _mini.set(k, ''); } }
  return _mini.get(k);
}

/* ---------- la casa ---------- */
export function crearCasa({ scene, renderer, mobile = false }) {
  performance.mark && performance.mark('casa-ini');
  ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy()); PPM = mobile ? 210 : 280;
  const raiz = new THREE.Group(); scene.add(raiz);
  const E = { raiz, pared: 'crema', piso: 'madera', ext: {}, glb: {}, f: 1 };

  /* luces: las mismas de antes (la mascota sigue en 3D), pero sin sombras en tiempo real */
  const hemi = new THREE.HemisphereLight(0xfff4e6, 0xd8b892, 0.8);
  const key = new THREE.DirectionalLight(0xffe2bd, 2.3); key.position.set(-2.6, 4.0, 4.4); key.target.position.set(0, 0.6, 0);
  const fill = new THREE.DirectionalLight(0xfff0e4, 1.0); fill.position.set(2.6, 1.5, 5.0); fill.target.position.set(0, 0.8, 0.3);
  const rim = new THREE.DirectionalLight(0xcfe4ff, 1.2); rim.position.set(2.4, 2.6, -3.0); rim.target.position.set(0, 0.9, 0.35);
  const rim2 = new THREE.DirectionalLight(0xffd8c2, 0.9); rim2.position.set(-2.6, 2.2, -3.0); rim2.target.position.set(0, 0.9, 0.35);
  const lampL = new THREE.PointLight(0xffc98a, 0, 6, 2);
  raiz.add(hemi, key, key.target, fill, fill.target, rim, rim.target, rim2, rim2.target, lampL);
  renderer.shadowMap.autoUpdate = false;

  /* paredes, zócalo, molduras y piso de papel */
  const matPared = new THREE.MeshLambertMaterial({ color: '#ffffff' }), matZoc = new THREE.MeshLambertMaterial({ color: '#ffffff' }), matPiso = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const pared = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.55), matPared); pared.position.set(0, 1.05 + 4.55 / 2, -1.9); raiz.add(pared);
  const zoc = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.05), matZoc); zoc.position.set(0, 0.525, -1.899); raiz.add(zoc);
  const tira = (w, h, col, y, z) => { const rc = recorte(-w / 2, w / 2, 0, h, (P) => { P.capa(P.rect(-w / 2, 0, w, h, 0.01), col, { so: 1 }); }, { borde: 0.008, ppm: 0.5 }); const m = carta(rc); m.position.set(0, y, z); raiz.add(m); return m; };
  tira(9, 0.07, '#fbf4e6', 1.0, -1.885); tira(9, 0.13, '#f6ecdb', 0, -1.88);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), matPiso); piso.rotation.x = -Math.PI / 2; piso.position.set(0, 0, 2.1); raiz.add(piso);
  const matAO = (map, op) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.7), matAO(texDegrade(0.5, 0), 1)); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.006, -1.9 + 0.35); p.renderOrder = 2; raiz.add(p);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.6), matAO(texDegrade(0.42, 0), 1)); t.position.set(0, 3.75 + 0.8, -1.893); t.renderOrder = 2; raiz.add(t); E.aoRincon = [p, t]; }

  /* ventana: marco recortado, cielo de papel (día/noche), cortinas que se mecen y nieve */
  const ventana = new THREE.Group(); ventana.position.set(0, 2.85, -1.86); raiz.add(ventana); E.ventana = ventana;
  const VW = 1.3, VH = 1.55;
  const skyRc = (noche) => azulejo(VW, VH, (P) => { P.g.translate(VW / 2, VH / 2); dibCielo(P, noche, VW, VH); }, PPM * 0.75);
  const sky = { dia: tex(skyRc(false)), noche: tex(skyRc(true)) };
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(VW, VH), new THREE.MeshBasicMaterial({ map: sky.dia, toneMapped: false })); vidrio.position.z = -0.03; ventana.add(vidrio);
  const marcoRc = recorte(-VW / 2 - 0.09, VW / 2 + 0.09, -VH / 2 - 0.09, VH / 2 + 0.09, (P) => {
    P.capa(P.rect(-VW / 2 - 0.08, -VH / 2 - 0.08, VW + 0.16, VH + 0.16, 0.03), '#fbf3e4'); P.agujero(P.rect(-VW / 2, -VH / 2, VW, VH));
    P.capa(P.rect(-0.022, -VH / 2, 0.044, VH), '#f4e8d2', { so: 1.5 }); P.capa(P.rect(-VW / 2, -0.02, VW, 0.04), '#f4e8d2', { so: 1.5 });
    P.trazo(P.rect(-VW / 2 - 0.05, -VH / 2 - 0.05, VW + 0.1, VH + 0.1, 0.02), 'rgba(160,120,80,.25)', 0.005, [0.02, 0.014]);
  }, { sombraPared: true });
  const marco = carta(marcoRc, { trans: true }); ventana.add(marco);
  const alf2 = carta(recorte(-VW / 2 - 0.2, VW / 2 + 0.2, 0, 0.07, (P) => { P.capa(P.rect(-VW / 2 - 0.18, 0, VW + 0.36, 0.06, 0.015), '#f6ead6', { so: 1.6 }); })); alf2.position.set(0, -VH / 2 - 0.13, 0.07); ventana.add(alf2);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(VW * 1.8, VH * 1.6), new THREE.MeshBasicMaterial({ map: texGlow(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); gl.position.z = 0.05; gl.renderOrder = 3; ventana.add(gl);
  const nN = 40, nPos = new Float32Array(nN * 3), nVel = [], rngN = mulberry(9);
  for (let i = 0; i < nN; i++) { nPos[i * 3] = ra(rngN, -VW / 2, VW / 2); nPos[i * 3 + 1] = ra(rngN, -VH / 2, VH / 2); nPos[i * 3 + 2] = -0.02; nVel.push(ra(rngN, 0.05, 0.13)); }
  const nGeo = new THREE.BufferGeometry(); nGeo.setAttribute('position', new THREE.BufferAttribute(nPos, 3));
  const nieve = new THREE.Points(nGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 0.03, sizeAttenuation: true, depthWrite: false, transparent: true, opacity: 0.9 })); ventana.add(nieve);
  const barral = carta(recorte(-1.3, 1.3, -0.03, 0.03, (P) => { P.capa(P.rect(-1.25, -0.018, 2.5, 0.036, 0.018), '#a0714c'); P.capa(P.elip(-1.26, 0, 0.04), '#d9a441'); P.capa(P.elip(1.26, 0, 0.04), '#d9a441'); })); barral.position.set(0, VH / 2 + 0.28, 0.12); ventana.add(barral);
  const cortinaRc = recorte(-0.32, 0.32, -1.68, 0.02, (P) => {
    const w = 0.6, L = 1.62; P.capa(P.path((p) => { p.moveTo(-w / 2, 0); p.lineTo(w / 2, 0); p.bezierCurveTo(w / 2, -0.55, 0.05, -0.68, 0.08, -0.85); p.bezierCurveTo(0.1, -1.1, w / 2 + 0.02, -1.3, w / 2, -L); for (let i = 0; i <= 6; i++) { const x = w / 2 - (i / 6) * w; p.quadraticCurveTo(x + w / 24, -L - 0.04, x, -L); } p.closePath(); }), '#f7b9a6');
    for (let i = 1; i < 5; i++) { const x = -w / 2 + (i / 5) * w; P.linea([[x, -0.02], [x * 0.35 + 0.05, -0.85], [x, -L + 0.02]], 'rgba(200,100,80,.22)', 0.02); P.linea([[x + 0.02, -0.02], [x * 0.35 + 0.07, -0.85], [x + 0.02, -L + 0.02]], 'rgba(255,255,255,.3)', 0.008); }
    P.capa(P.rect(-0.08, -0.89, 0.3, 0.07, 0.03), '#ffd36b', { so: 1 }); P.capa(P.elip(0.07, -0.85, 0.04, 0.05), '#ffd36b', { so: 0.8 });
    for (let i = 0; i < 8; i++) P.capa(P.elip(-0.24 + i * 0.07, -0.04, 0.02), '#d9a441', { so: 0.5 });
    P.linea([[-w / 2, -L + 0.06], [w / 2, -L + 0.06]], '#ffffff', 0.012, [0.025, 0.02]);
  });
  const cortI = carta(cortinaRc), cortD = carta(cortinaRc); cortI.position.set(-0.92, VH / 2 + 0.28, 0.1); cortD.position.set(0.92, VH / 2 + 0.28, 0.1); cortD.scale.x = -1; ventana.add(cortI, cortD);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshBasicMaterial({ map: texGlow(), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  patch.rotation.x = -Math.PI / 2; patch.rotation.z = 0.12; patch.position.set(0.5, 0.014, -0.55); patch.renderOrder = 3; raiz.add(patch);

  /* muebles fijos */
  const conSombra = (g, w, d, op = 0.75, dx = 0, dz = 0) => { const s = sombra(w, d, op); s.position.x = dx; s.position.z = dz; g.add(s); return g; };
  const grupo = (...hijos) => { const g = new THREE.Group(); g.add(...hijos); return g; };
  const sofa = conSombra(grupo(pieza('sofa')), 2.4, 0.9, 0.85, 0, 0.05); sofa.position.set(0.82, 0, -1.42); raiz.add(sofa); E.sofa = sofa;
  const estante = conSombra(grupo(pieza('estante')), 1.4, 0.6, 0.8, 0, 0.05); estante.position.set(-1.12, 0, -1.7); raiz.add(estante); E.estante = estante;
  const cuadros = pieza('cuadros', { trans: true }); cuadros.position.z = -1.86; raiz.add(cuadros); E.cuadros = cuadros;
  const baul = conSombra(grupo(pieza('baul')), 1.2, 0.7, 0.8); baul.position.set(0.88, 0, 0.62); raiz.add(baul); E.baul = baul;

  /* decoración activable (tienda) */
  const alfG = grupo(pieza('alfombra', { acostado: true })); alfG.children[0].position.y = 0.007; alfG.position.set(0, 0, 0.45); raiz.add(alfG);
  const plantaP = pieza('planta'), plantaG = conSombra(grupo(plantaP), 0.9, 0.6); plantaG.position.set(-1.6, 0, -1.25); raiz.add(plantaG);
  const pantalla = pieza('lampara_pantalla', { brilla: '#ffd9a0' }); pantalla.name = 'pantalla';
  const lamp = conSombra(grupo(pieza('lampara_pie'), pantalla), 0.6, 0.5); lamp.position.set(1.72, 0, -1.5); raiz.add(lamp);
  const camaAtras = pieza('cama_atras'), colchon = pieza('cama_colchon', { acostado: true }), camaFrente = pieza('cama_frente');
  camaAtras.position.z = -0.36; colchon.position.y = 0.1; camaFrente.position.z = 0.34;
  const cama = conSombra(grupo(camaAtras, colchon, camaFrente), 1.8, 1.3, 0.8); cama.position.set(-0.5, 0, -0.15); raiz.add(cama);
  const puf = conSombra(grupo(pieza('puf')), 0.9, 0.6, 0.75); puf.position.set(-0.84, 0, 0.55); raiz.add(puf);
  const pelota = conSombra(grupo(pieza('pelota')), 0.5, 0.4, 0.75); pelota.scale.setScalar(0.85); pelota.position.set(0.26, 0, 1.55); raiz.add(pelota);
  const cactusG = grupo(pieza('cactus')); cactusG.scale.setScalar(0.78); cactusG.position.set(-0.5, 2.0, -1.76); raiz.add(cactusG); // en el alféizar de la ventana
  const tele = conSombra(grupo(pieza('telescopio')), 0.9, 0.6, 0.55); tele.position.set(-0.62, 0, -1.15); raiz.add(tele);

  const reloj = grupo(pieza('reloj', { trans: true })); const ah = pieza('reloj_aguja'), am = pieza('reloj_minutos'); ah.position.z = 0.012; am.position.z = 0.016; reloj.add(ah, am); reloj.scale.setScalar(0.85); reloj.position.set(-0.6, 1.84, -1.86); raiz.add(reloj);
  const lunaP = pieza('luna', { trans: true, brilla: '#ffe7a8' }); const luna = grupo(lunaP); luna.position.set(0.76, 2.24, -1.55); raiz.add(luna);
  const guirnalda = grupo(pieza('guirnalda', { trans: true, orden: 2 })); guirnalda.position.set(0, 2.6, -1.72); raiz.add(guirnalda);
  const estrellas = new THREE.Group(); const colg = [];
  [[-0.72, 2.82, -1.45], [-0.15, 3.02, -1.5], [0.26, 2.73, -1.48]].forEach(([x, y, z], i) => { const m = pieza('estrella' + i); m.position.set(x, y, z); estrellas.add(m); colg.push(m); }); raiz.add(estrellas);
  const arbolP = pieza('arbolito'), lucesA = carta(recorte(...D.arbolito.b, lucesDib(0), { borde: 0, fibra: false }), { basica: true, suma: true, orden: 3 }), lucesB = carta(recorte(...D.arbolito.b, lucesDib(1), { borde: 0, fibra: false }), { basica: true, suma: true, orden: 3 });
  lucesA.position.z = lucesB.position.z = 0.01;
  const arbolito = conSombra(grupo(arbolP, lucesA, lucesB), 1.2, 0.8, 0.8); arbolito.scale.setScalar(0.86); arbolito.position.set(0.9, 0, -0.95); raiz.add(arbolito);
  const pecera = grupo(pieza('pecera')); const peces = [pieza('pez'), pieza('pez2')]; peces.forEach((p, i) => { p.position.set(0, 0.1 + i * 0.07, 0.01); pecera.add(p); }); const vid2 = pieza('pecera_vidrio', { basica: true, orden: 2 }); vid2.position.z = 0.02; pecera.add(vid2);
  pecera.position.set(0.5, 2.0, -1.76); raiz.add(pecera);
  const disco = pieza('disco', { acostado: true }), tapa = pieza('tocadiscos_tapa', { acostado: true }); tapa.position.set(0, 0.2, 0); disco.position.set(-0.04, 0.207, 0);
  const notas = [pieza('nota', { trans: true }), pieza('nota', { trans: true })];
  const cuerpoTD = pieza('tocadiscos'); cuerpoTD.position.z = 0.2;
  const tocadiscos = conSombra(grupo(tapa, disco, cuerpoTD, ...notas), 0.9, 0.7, 0.7); tocadiscos.scale.setScalar(0.8); tocadiscos.position.set(-0.14, 0, 1.72); raiz.add(tocadiscos);
  const osito = conSombra(grupo(pieza('osito')), 0.65, 0.45, 0.7); osito.scale.setScalar(0.82); osito.position.set(-0.6, 0, 1.45); raiz.add(osito);
  const robotLuz = carta(recorte(...D.robot_luz.b, D.robot_luz.f, D.robot_luz.o), { basica: true, suma: true, orden: 3 }); robotLuz.position.z = 0.01;
  const robot = grupo(pieza('robot'), robotLuz); robot.position.set(0.72, 0.6, 0.7); raiz.add(robot);
  const dino = conSombra(grupo(pieza('dino')), 0.8, 0.45, 0.7); dino.scale.setScalar(0.75); dino.position.set(0.55, 0, 1.78); raiz.add(dino);

  E.deco = { alfombra: alfG, planta: plantaG, lampara: lamp, posters: cuadros, cama, puf, pelota, cactus: cactusG, telescopio: tele,
    reloj, luna, guirnalda, estrellas, arbolito, pecera, tocadiscos, osito, robot, dino };
  E.cama = { x: cama.position.x, z: cama.position.z };
  Object.defineProperty(E, 'hayCama', { get: () => cama.visible });
  const glowL = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: texGlow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 }));
  glowL.position.set(0, 1.45, 0.1); glowL.renderOrder = 3; lamp.add(glowL);
  const glowLuna = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glowL.material.clone()); glowLuna.position.set(-0.03, 0, 0.03); glowLuna.renderOrder = 3; luna.add(glowLuna);
  lampL.position.set(1.72, 1.45, -1.25);

  /* pared / piso */
  function ponerPared(id) {
    E.pared = PAREDES[id] ? id : 'crema';
    for (const m of [matPared, matZoc]) if (m.map) m.map.dispose();
    matPared.map = texPared(E.pared); matZoc.map = texZocalo(E.pared); matPared.needsUpdate = matZoc.needsUpdate = true;
  }
  function ponerPiso(id) { E.piso = PISOS[id] ? id : 'madera'; if (matPiso.map) matPiso.map.dispose(); matPiso.map = texPiso(E.piso); matPiso.needsUpdate = true; }
  ponerPared('crema'); ponerPiso('madera');
  E.cargarExternos = async () => { E.aplicar(E.estado); return { piso: false, pared: false, glb: [] }; }; // la casa de papel no baja nada

  /* qué hay puesto (S.casa) */
  E.estado = null;
  E.aplicar = (c) => {
    if (!c) return; E.estado = c;
    if (c.pared !== E.pared) ponerPared(c.pared); if ((c.piso || 'madera') !== E.piso) ponerPiso(c.piso || 'madera');
    for (const k in E.deco) E.deco[k].visible = c.tengo.includes(k) && !c.off.includes(k);
    E.luz(E.f);
  };
  E.sombraSucia = () => {}; E.sombra = () => {}; E.calidadSombra = () => {}; // sin mapas de sombras: las sombras están pintadas

  /* día / noche (f: 1 = día, 0 = noche) */
  E.luz = (f) => {
    E.f = f; const on = (k) => !E.estado || (E.estado.tengo.includes(k) && !E.estado.off.includes(k));
    const lampOn = on('lampara'), k = f, dia = f > 0.6;
    hemi.intensity = lerp(0.24, 0.8, k); hemi.color.set(dia ? 0xfff4e6 : 0x8e9bd0);
    key.intensity = lerp(0.12, 2.3, k); key.color.set(dia ? 0xffe2bd : 0x7f90d8);
    fill.intensity = lerp(0.28, 1.0, k); rim2.intensity = lerp(0.2, 0.9, k);
    rim.intensity = lerp(1.15, 1.2, k); rim.color.set(dia ? 0xcfe4ff : 0x9fb4f0);
    lampL.intensity = lampOn ? lerp(9, 0, k * k) : 0;
    glowL.material.opacity = lampOn ? lerp(0.85, 0.0, Math.min(1, k * 1.6)) : 0;
    pantalla.material.emissiveIntensity = lerp(0.95, 0.05, k);
    lunaP.material.emissiveIntensity = lerp(0.85, 0.0, k); glowLuna.material.opacity = lerp(0.55, 0, Math.min(1, k * 1.6));
    const mapa = f > 0.5 ? sky.dia : sky.noche; if (vidrio.material.map !== mapa) { vidrio.material.map = mapa; vidrio.material.needsUpdate = true; }
    gl.material.opacity = lerp(0.04, 0.4, k); patch.material.opacity = lerp(0, 0.18, k * k);
    renderer.toneMappingExposure = lerp(0.92, 1.05, k);
  };
  E.luz(1);

  /* animaciones chiquitas (sólo lo que está a la vista) */
  E.animar = (dt, t) => {
    for (let i = 0; i < nN; i++) { nPos[i * 3 + 1] -= nVel[i] * dt; nPos[i * 3] += Math.sin(t * 1.1 + i) * 0.004; if (nPos[i * 3 + 1] < -VH / 2) { nPos[i * 3 + 1] = VH / 2; nPos[i * 3] = (Math.random() - 0.5) * VW; } }
    nGeo.attributes.position.needsUpdate = true;
    cortI.rotation.z = Math.sin(t * 0.7) * 0.012; cortD.rotation.z = -Math.sin(t * 0.7 + 1) * 0.012;
    if (plantaG.visible) plantaP.rotation.z = Math.sin(t * 1.1) * 0.012;
    if (reloj.visible) { const d = new Date(), mm = d.getMinutes() + d.getSeconds() / 60, hh = (d.getHours() % 12) + mm / 60; am.rotation.z = -(mm / 60) * TAU; ah.rotation.z = -(hh / 12) * TAU; }
    if (estrellas.visible) colg.forEach((m, i) => { m.rotation.z = Math.sin(t * (0.8 + i * 0.17) + i * 2) * 0.07; });
    if (arbolito.visible) { const a = (Math.sin(t * 2.4) + 1) / 2, n = E.f < 0.6 ? 1 : 0.65; lucesA.material.opacity = (0.25 + a * 0.75) * n; lucesB.material.opacity = (1 - a * 0.75) * n; }
    if (pecera.visible) peces.forEach((p, i) => { const s = t * (0.5 + i * 0.23) + i * 2, x = Math.sin(s) * 0.07; p.position.x = x; p.position.y = 0.1 + i * 0.07 + Math.sin(s * 2.3) * 0.01; p.scale.x = Math.cos(s) > 0 ? -1 : 1; });
    if (tocadiscos.visible) { disco.rotation.y -= dt * 3.5; notas.forEach((n, i) => { const q = (t * 0.45 + i * 0.5) % 1; n.position.set(-0.05 + Math.sin(q * 6 + i) * 0.08, 0.3 + q * 0.5, 0.05); n.material.opacity = Math.sin(q * Math.PI); n.rotation.z = Math.sin(q * 5 + i) * 0.3; }); }
    if (robot.visible) robotLuz.material.opacity = Math.sin(t * 3) > 0 ? 1 : 0.25;
    if (luna.visible) luna.rotation.z = Math.sin(t * 0.6) * 0.03;
  };
  // compila los shaders en paralelo y sube las texturas de a 2 por cuadro, antes del primer dibujo
  const subidas = new Set();
  E.precalentar = (cam) => {
    try { if (renderer.compileAsync) renderer.compileAsync(scene, cam).catch(() => {}); } catch (e) { /* se compila en el primer dibujo */ }
    const cola = [];
    raiz.traverse((o) => { if (o.visible !== false && o.material) for (const m of [].concat(o.material)) for (const k in m) { const v = m[k]; if (v && v.isTexture && !subidas.has(v)) { subidas.add(v); cola.push(v); } } });
    const paso = () => { for (let i = 0; i < 2 && cola.length; i++) { try { renderer.initTexture(cola.shift()); } catch (e) { cola.length = 0; } } if (cola.length) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
    return cola.length;
  };
  performance.mark && performance.mark('casa-lista');
  E.contar = () => { let n = 0, tri = 0; raiz.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible !== false) { let v = true, p = o; while (p) { if (p.visible === false) v = false; p = p.parent; } if (v) { n++; const g = o.geometry; const idx = g.index ? g.index.count : g.attributes.position.count; tri += (idx / 3) * (o.isInstancedMesh ? o.count : 1); } } }); return { mallas: n, triangulos: Math.round(tri) }; };
  return E;
}
