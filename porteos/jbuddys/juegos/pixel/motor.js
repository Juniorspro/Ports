// Motor pixel de JBuddys: lienzo de baja resolución (180×390) escalado sin suavizado, paso fijo de 1/60 s,
// entrada táctil/mouse/teclado, sprites, partículas, temblor, tipografía bitmap 5×7, pantalla de inicio,
// pausa/salir, tarjeta de fin, mejor puntaje y sonidos chiptune con WebAudio.
//
// Uso en cada juego:  export const jugar = (args) => ejecutar(args, { id, titulo, ayuda:[…], plata: p => …, crear(M){ return {actualizar(dt), dibujar(ctx), bajar, mover, soltar, deslizar, tecla} } })

import { crearAdorno } from './adorno.js';

export const W = 180, H = 390, DT = 1 / 60;

// ───────────────────────── paleta única (todas las obras usan estas letras) ─────────────────────────
export const PAL = {
  k: '#2a1f3d', p: '#4b3566', m: '#7a5a99', b: '#4a7fc1', B: '#355c99', s: '#7ec4e8', l: '#bfe8f2',
  c: '#fff1d6', y: '#ffd166', Y: '#d9a93a', o: '#f4964a', O: '#c9702f', r: '#e5566b', R: '#b8384f',
  i: '#f7a8b8', g: '#2f7d5b', G: '#1f5a43', f: '#5fbf6e', n: '#b5e36b', d: '#8a5a3c', D: '#5e3b28',
  t: '#d9a066', T: '#b57e4c', w: '#ffffff', a: '#8c8fa8', e: '#c9cbdc',
};

export function mezcla(a, b, t) {
  const f = (h) => { h = (PAL[h] || h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };
  const A = f(a), B = f(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ───────────────────────── fuente bitmap 5×7 ─────────────────────────
const GL = {
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
  I: '01110 00100 00100 00100 00100 00100 01110', J: '00111 00010 00010 00010 00010 10010 01100',
  K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
  O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
  Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
  W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00010 00100 01000 11111', 3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00010 00100 00000 00100',
  '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 00110 00100 01000',
  ':': '00000 01100 01100 00000 01100 01100 00000', '-': '00000 00000 00000 11111 00000 00000 00000',
  '+': '00000 00100 00100 11111 00100 00100 00000', '/': '00001 00010 00010 00100 01000 01000 10000',
  '%': '11001 11010 00010 00100 01000 01011 10011', '¡': '00100 00000 00100 00100 00100 00100 00100',
  '¿': '00100 00000 00100 01000 10000 10001 01110', '*': '00000 10101 01110 11111 01110 10101 00000',
  '♥': '01010 11111 11111 11111 01110 00100 00000', "'": '00100 00100 01000 00000 00000 00000 00000',
};
const ACENTOS = { 'Á': ['A', [[3, 1], [2, 2]]], 'É': ['E', [[3, 1], [2, 2]]], 'Í': ['I', [[3, 1], [2, 2]]], 'Ó': ['O', [[3, 1], [2, 2]]], 'Ú': ['U', [[3, 1], [2, 2]]], 'Ü': ['U', [[1, 1], [3, 1]]], 'Ñ': ['N', [[1, 2], [2, 1], [3, 2]]] };
const CLAVES = [...Object.keys(GL), ...Object.keys(ACENTOS)];
const INDICE = Object.fromEntries(CLAVES.map((k, i) => [k, i]));
const atlas = {};
function atlasDe(color) {
  if (atlas[color]) return atlas[color];
  const c = lienzo(CLAVES.length * 6, 11), x = c.getContext('2d'); x.fillStyle = color;
  CLAVES.forEach((k, n) => {
    const base = ACENTOS[k] ? ACENTOS[k][0] : k;
    GL[base].split(' ').forEach((fila, j) => { for (let i = 0; i < 5; i++) if (fila[i] === '1') x.fillRect(n * 6 + i, 3 + j, 1, 1); });
    if (ACENTOS[k]) ACENTOS[k][1].forEach(([i, j]) => x.fillRect(n * 6 + i, j, 1, 1));
  });
  return (atlas[color] = c);
}

// ───────────────────────── constructor de sprites ─────────────────────────
export function crearSprite(filas, pal = PAL) {
  const h = filas.length, w = filas[0].length, c = lienzo(w, h), x = c.getContext('2d');
  filas.forEach((f, j) => { for (let i = 0; i < w; i++) { const ch = f[i]; if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } } });
  return c;
}
function umbral(c) {
  const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
  x.putImageData(d, 0, 0);
}
// icono(w,h,fn): dibuja con primitivas de pixel y formas vectoriales "pixeladas" (sin bordes suaves)
export function icono(w, h, fn) {
  const c = lienzo(w, h), x = c.getContext('2d');
  const col = (k) => { x.fillStyle = PAL[k] || k; };
  const g = {
    p: (px, py, k) => { col(k); x.fillRect(px, py, 1, 1); },
    r: (px, py, ww, hh, k) => { col(k); x.fillRect(px, py, ww, hh); },
    d: (cx, cy, r, k) => { col(k); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6) x.fillRect(cx + i, cy + j, 1, 1); },
    e: (cx, cy, rx, ry, k) => { col(k); for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) if ((i / rx) ** 2 + (j / ry) ** 2 <= 1.05) x.fillRect(Math.round(cx + i), Math.round(cy + j), 1, 1); },
    forma: (trazar, k, tinta = 'k') => {
      const t = lienzo(w, h), tx = t.getContext('2d', { willReadFrequently: true });
      tx.lineJoin = 'round'; tx.fillStyle = tx.strokeStyle = PAL[tinta]; tx.lineWidth = 2; tx.beginPath(); trazar(tx); tx.fill(); tx.stroke(); umbral(t); x.drawImage(t, 0, 0);
      const u = lienzo(w, h), ux = u.getContext('2d', { willReadFrequently: true });
      ux.fillStyle = PAL[k]; ux.beginPath(); trazar(ux); ux.fill(); umbral(u); x.drawImage(u, 0, 0);
    },
    bola: (cx, cy, r, base, sombra, luz) => {
      g.d(cx, cy, r + 1, 'k'); g.d(cx, cy, r, base);
      col(sombra); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * 0.6 && i * 0.6 + j * 0.8 > r * 0.5) x.fillRect(cx + i, cy + j, 1, 1);
      const o = Math.round(r * 0.5); g.p(cx - o, cy - o, luz); g.p(cx - o + 1, cy - o, luz); g.p(cx - o, cy - o + 1, luz);
    },
  };
  fn(g, x);
  return c;
}
export function contorno(c, col) {
  const w = c.width, h = c.height, o = lienzo(w + 2, h + 2), x = o.getContext('2d', { willReadFrequently: true });
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, op = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 0;
  x.fillStyle = PAL[col] || col;
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (!op(i, j) && (op(i - 1, j) || op(i + 1, j) || op(i, j - 1) || op(i, j + 1))) x.fillRect(i + 1, j + 1, 1, 1);
  x.drawImage(c, 1, 1); return o;
}
export function pezSprite(w, h, c1, c2, c3) {
  return icono(w, h, (g) => {
    const bw = Math.round(w * 0.74), cy = h / 2;
    g.forma((c) => { c.ellipse(bw / 2 + 0.5, cy, bw / 2 - 0.6, h / 2 - 1.1, 0, 0, 6.3); }, c1);
    g.forma((c) => { c.moveTo(bw - 2, cy); c.lineTo(w - 1.2, 1.4); c.lineTo(w - 1.2, h - 1.4); c.closePath(); }, c3);
    g.forma((c) => { c.ellipse(bw / 2 + 0.5, cy, bw / 2 - 0.6, h / 2 - 1.1, 0, 0, 6.3); }, c1);
    for (let j = Math.ceil(cy + h * 0.12); j < h - 1; j++) for (let i = 2; i < bw - 1; i++) {
      const dx = (i - bw / 2 - 0.5) / (bw / 2 - 1.6), dy = (j - cy) / (h / 2 - 1.8);
      if (dx * dx + dy * dy <= 1) g.p(i, j, c2);
    }
    g.p(Math.max(2, Math.round(bw * 0.2)), Math.round(cy - h * 0.15), 'k');
  });
}

// ───────────────────────── iconos compartidos (16×16) ─────────────────────────
const DEF = {
  manzana: () => icono(16, 16, (g) => { g.bola(8, 9, 6, 'r', 'R', 'i'); g.r(8, 0, 1, 3, 'd'); g.r(9, 1, 3, 2, 'f'); g.p(11, 0, 'f'); }),
  banana: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(3, 2); c.quadraticCurveTo(1, 14, 14, 13.5); c.quadraticCurveTo(8, 9, 6.5, 2); c.closePath(); }, 'y');
    g.p(4, 4, 'c'); g.p(4, 5, 'c'); g.p(5, 9, 'Y'); g.p(7, 11, 'Y'); g.p(10, 12, 'Y'); g.r(3, 0, 3, 2, 'd'); g.p(14, 13, 'D');
  }),
  galleta: () => icono(16, 16, (g) => { g.bola(8, 8, 6, 't', 'T', 'c'); g.r(6, 5, 2, 2, 'D'); g.r(10, 7, 2, 2, 'D'); g.r(5, 9, 2, 2, 'D'); g.r(9, 11, 2, 2, 'D'); g.p(9, 4, 'D'); }),
  queso: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(1.5, 9.5); c.lineTo(14, 4.5); c.lineTo(14, 13); c.lineTo(1.5, 13); c.closePath(); }, 'y');
    g.r(3, 8, 10, 1, 'c'); g.r(2, 12, 12, 1, 'Y'); g.d(5, 11, 1, 'O'); g.d(10, 10, 1, 'O'); g.p(12, 7, 'O'); g.p(8, 12, 'O');
  }),
  torta: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(3, 8); c.lineTo(13, 8); c.lineTo(11.5, 15); c.lineTo(4.5, 15); c.closePath(); }, 'o');
    g.r(6, 9, 1, 5, 'O'); g.r(9, 9, 1, 5, 'O');
    g.forma((c) => { c.arc(8, 8.5, 5.4, Math.PI, 0); c.closePath(); }, 'i');
    g.p(5, 6, 'w'); g.p(6, 5, 'w'); g.d(8, 1, 1, 'r');
  }),
  zanahoria: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(4.5, 4.5); c.lineTo(11.5, 4.5); c.lineTo(8, 15); c.closePath(); }, 'o');
    g.r(5, 7, 3, 1, 'O'); g.r(8, 10, 2, 1, 'O'); g.r(7, 12, 1, 1, 'O'); g.r(7, 0, 2, 4, 'f'); g.p(6, 1, 'f'); g.p(9, 0, 'n'); g.p(6, 2, 'n');
  }),
  pez: () => pezSprite(16, 11, 'o', 'c', 'O'),
  pelota: () => icono(16, 16, (g) => { g.bola(8, 8, 6, 'b', 'B', 'l'); g.r(3, 7, 10, 2, 'w'); g.p(4, 6, 'w'); g.p(11, 9, 'w'); }),
  estrella: () => icono(16, 16, (g) => {
    g.forma((c) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 3.2 : 7, a = -Math.PI / 2 + i * Math.PI / 5; c[i ? 'lineTo' : 'moveTo'](8 + Math.cos(a) * r, 8.6 + Math.sin(a) * r); } c.closePath(); }, 'y');
    g.p(7, 5, 'c'); g.p(8, 5, 'c'); g.p(7, 6, 'c'); g.p(10, 10, 'Y'); g.p(6, 10, 'Y');
  }),
  corazon: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(8, 14); c.bezierCurveTo(-1.5, 7, 3, 0.8, 8, 5); c.bezierCurveTo(13, 0.8, 17.5, 7, 8, 14); c.closePath(); }, 'r');
    g.p(4, 4, 'i'); g.p(5, 3, 'i'); g.p(4, 5, 'i');
  }),
  hueso: () => icono(16, 16, (g) => {
    g.forma((c) => { c.rect(4, 6, 8, 4); [[4, 6], [4, 10], [12, 6], [12, 10]].forEach(([x, y]) => { c.moveTo(x + 2.2, y); c.arc(x, y, 2.2, 0, 6.3); }); }, 'c');
    g.r(5, 7, 6, 1, 'w');
  }),
  patito: () => icono(16, 16, (g) => {
    g.forma((c) => { c.ellipse(7, 10.5, 6, 4, 0, 0, 6.3); c.moveTo(12.5, 5); c.arc(9.5, 5, 3.3, 0, 6.3); }, 'y');
    g.r(12, 5, 3, 2, 'o'); g.p(15, 5, 'k'); g.e(6, 10.5, 3, 1.8, 'Y'); g.p(10, 4, 'k'); g.p(4, 8, 'c');
  }),
  leche: () => icono(16, 16, (g) => {
    g.forma((c) => { c.rect(4, 6, 8, 9); }, 'w');
    g.forma((c) => { c.moveTo(4, 6); c.lineTo(6, 2); c.lineTo(10, 2); c.lineTo(12, 6); c.closePath(); }, 's');
    g.r(5, 9, 6, 4, 'b'); g.r(7, 10, 2, 2, 'w'); g.p(5, 7, 'l'); g.p(5, 8, 'l');
  }),
  piedra: () => icono(16, 16, (g) => {
    g.forma((c) => { c.moveTo(2, 11); c.lineTo(3, 6); c.lineTo(7, 3); c.lineTo(12, 4); c.lineTo(14, 9); c.lineTo(13, 13); c.lineTo(5, 14); c.closePath(); }, 'a');
    g.r(5, 6, 2, 1, 'e'); g.p(6, 5, 'e'); g.r(11, 10, 2, 2, 'm'); g.r(9, 12, 3, 1, 'm'); g.p(8, 8, 'k'); g.p(9, 9, 'k'); g.p(9, 10, 'k'); g.p(10, 10, 'k');
  }),
  podrida: () => icono(16, 16, (g) => {
    g.bola(8, 9, 6, 'g', 'G', 'f'); g.r(8, 0, 1, 3, 'D'); g.r(9, 1, 2, 1, 'g'); g.r(10, 8, 2, 2, 'D'); g.r(4, 11, 2, 2, 'D');
    g.r(5, 6, 2, 2, 'k'); g.r(9, 6, 2, 2, 'k'); g.p(5, 12, 'n'); g.r(6, 11, 4, 1, 'k'); g.p(7, 10, 'k'); g.p(9, 10, 'k');
    g.p(14, 3, 'k'); g.p(1, 4, 'k');
  }),
  corazonCh: () => crearSprite(['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....']),
  corazonVacio: () => crearSprite(['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', '.krrrrrk.', '..krrrk..', '...krk...', '....k....'], { ...PAL, r: '#5a4a6e', w: '#5a4a6e' }),
};
const _spr = {};
export function spr(n) { return _spr[n] || (_spr[n] = DEF[n]()); }
export const NOMBRES_ICONOS = ['manzana', 'banana', 'galleta', 'queso', 'torta', 'zanahoria', 'pez', 'pelota', 'estrella', 'corazon', 'hueso', 'patito', 'leche'];

// ───────────────────────── skin de la mascota ─────────────────────────
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const el = (x, cx, cy, rx, ry, col) => {
  x.fillStyle = col;
  for (let y = Math.ceil(cy - ry); y <= Math.floor(cy + ry); y++) {
    const t = 1 - ((y + 0.5 - cy) / ry) ** 2; if (t <= 0) continue;
    const dx = rx * Math.sqrt(t); x.fillRect(Math.round(cx - dx), y, Math.max(1, Math.round(2 * dx)), 1);
  }
};
function criatura(id) {
  const h = hash(id), hue = h % 360, orejas = (h >>> 9) % 3, ojosTipo = (h >>> 12) % 2;
  const base = `hsl(${hue} 62% 64%)`, osc = `hsl(${hue} 48% 30%)`, luz = `hsl(${(hue + 20) % 360} 80% 84%)`, medio = `hsl(${hue} 55% 52%)`;
  const strip = lienzo(256, 32), x = strip.getContext('2d');
  const INK = PAL.k, ROSA = PAL.i;
  // [dy, rx, ry, lean, pieI[dx,dy], pieD[dx,dy], brazos, boca, ojosAbiertos]
  const F = [
    { dy: 0, rx: 11, ry: 10, pI: [-6, 0], pD: [6, 0], br: 0 },
    { dy: 1, rx: 12, ry: 9, pI: [-6, 0], pD: [6, 0], br: 0 },
    { dy: 0, rx: 11, ry: 10, lean: 1, pI: [-3, 0], pD: [6, -3], br: 1 },
    { dy: -1, rx: 11, ry: 10, lean: 1, pI: [-1, -1], pD: [2, -1], br: 0 },
    { dy: 0, rx: 11, ry: 10, lean: 1, pI: [-6, -3], pD: [3, 0], br: 1 },
    { dy: -1, rx: 11, ry: 10, lean: 1, pI: [-1, -1], pD: [2, -1], br: 0 },
    { dy: -2, rx: 10, ry: 11, pI: [-4, -3], pD: [4, -3], br: 2, boca: 'o' },
    { dy: 0, rx: 12, ry: 9, pI: [-8, 1], pD: [8, 1], br: 3, boca: 'o' },
  ];
  F.forEach((f, n) => {
    x.save(); x.translate(n * 32, 0);
    const cx = 16, cy = 17 + f.dy, lean = f.lean || 0;
    // pies
    [f.pI, f.pD].forEach(([dx, dy]) => { el(x, cx + dx + lean, 29 + dy, 5, 2.6, osc); el(x, cx + dx + lean, 28.6 + dy, 4, 1.8, medio); });
    // orejas / antena
    if (orejas === 0) [-1, 1].forEach((s) => { el(x, cx + s * 8 + lean, cy - f.ry + 1, 4, 4, osc); el(x, cx + s * 8 + lean, cy - f.ry + 1.4, 2.8, 2.8, ROSA); });
    else if (orejas === 1) [-1, 1].forEach((s) => { for (let k = 0; k < 6; k++) { x.fillStyle = osc; x.fillRect(cx + s * (7 - k * 0.2) - 3 + lean, cy - f.ry - 4 + k, 6 - Math.floor(k * 0.3) * 0, 1); } x.fillStyle = base; x.fillRect(cx + s * 7 - 2 + lean, cy - f.ry - 2, 4, 3); });
    else { x.fillStyle = osc; x.fillRect(cx + lean - 1, cy - f.ry - 5, 2, 6); el(x, cx + lean, cy - f.ry - 5, 3, 3, osc); el(x, cx + lean, cy - f.ry - 5, 2, 2, PAL.y); }
    // brazos
    x.fillStyle = osc;
    if (f.br === 1) { x.fillRect(cx - f.rx - 1, cy + 2, 3, 3); x.fillRect(cx + f.rx - 1 + lean, cy, 3, 3); }
    if (f.br === 2) { x.fillRect(cx - f.rx - 2, cy - 5, 3, 4); x.fillRect(cx + f.rx, cy - 5, 3, 4); }
    if (f.br === 3) { x.fillRect(cx - f.rx - 2, cy + 4, 3, 4); x.fillRect(cx + f.rx, cy + 4, 3, 4); }
    // cuerpo
    el(x, cx + lean, cy, f.rx + 1, f.ry + 1, osc); el(x, cx + lean, cy, f.rx, f.ry, base);
    el(x, cx + lean, cy + 3, f.rx - 4, f.ry - 5, luz);
    el(x, cx + lean - 5, cy - 5, 2.2, 1.6, luz);
    // cara
    const ex = cx + lean + (lean ? 1 : 0);
    x.fillStyle = INK;
    if (f.boca === 'o' || ojosTipo === 0) { x.fillRect(ex - 6, cy - 4, 3, f.boca ? 5 : 4); x.fillRect(ex + 3, cy - 4, 3, f.boca ? 5 : 4); x.fillStyle = PAL.w; x.fillRect(ex - 6, cy - 4, 1, 1); x.fillRect(ex + 3, cy - 4, 1, 1); }
    else { el(x, ex - 4.5, cy - 2, 2.2, 2.2, INK); el(x, ex + 4.5, cy - 2, 2.2, 2.2, INK); x.fillStyle = PAL.w; x.fillRect(ex - 5, cy - 3, 1, 1); x.fillRect(ex + 4, cy - 3, 1, 1); }
    x.fillStyle = ROSA; x.fillRect(ex - 10, cy + 2, 3, 2); x.fillRect(ex + 7, cy + 2, 3, 2);
    x.fillStyle = INK;
    if (f.boca === 'o') { x.fillRect(ex - 1, cy + 3, 3, 3); x.fillStyle = PAL.r; x.fillRect(ex, cy + 4, 1, 1); }
    else { x.fillRect(ex - 2, cy + 3, 1, 1); x.fillRect(ex - 1, cy + 4, 2, 1); x.fillRect(ex + 1, cy + 3, 1, 1); }
    x.restore();
  });
  return strip;
}
function cargarImagen(src) {
  return new Promise((res) => {
    const im = new Image(); let listo = false;
    const fin = (v) => { if (!listo) { listo = true; res(v); } };
    im.onload = () => fin(im.naturalWidth >= 256 && im.naturalHeight >= 32 ? im : null); im.onerror = () => fin(null);
    setTimeout(() => fin(null), 4000);
    try { im.src = src; } catch (e) { fin(null); }
  });
}
async function crearMascota(m) {
  let img = null;
  if (m && m.pixel) { try { img = await cargarImagen(new URL('../../' + m.pixel, import.meta.url).href); } catch (e) { img = null; } }
  const propio = !!img;
  if (!img) img = criatura((m && m.id) || 'x');
  // resorte de squash & stretch: golpe(sx, sy) lo deforma y vuelve solo a 1 con un par de rebotes
  const sq = { sx: 1, sy: 1, vx: 0, vy: 0 };
  return {
    img, propio, sq,
    // frame según animación: quieto(0,1), corre(2..5), salta(6), cae(7)
    f(anim, t = 0) { return anim === 'corre' ? 2 + (Math.floor(t * 12) & 3) : anim === 'salta' ? 6 : anim === 'cae' ? 7 : (Math.floor(t * 2.2) & 1); },
    golpe(sx, sy) { sq.sx = sx; sq.sy = sy; sq.vx = sq.vy = 0; },
    paso(dt) {
      sq.vx += ((1 - sq.sx) * 430 - sq.vx * 13) * dt; sq.vy += ((1 - sq.sy) * 430 - sq.vy * 13) * dt;
      sq.sx += sq.vx * dt; sq.sy += sq.vy * dt;
      if (Math.abs(sq.sx - 1) < .004 && Math.abs(sq.vx) < .05) { sq.sx = 1; sq.vx = 0; } if (Math.abs(sq.sy - 1) < .004 && Math.abs(sq.vy) < .05) { sq.sy = 1; sq.vy = 0; }
    },
    // ancla: centro-abajo del cuadro de 32×32; sx/sy = deformación extra del juego (se suma al resorte)
    dibujar(ctx, f, cx, by, flip = false, esc = 1, alpha = 1, sx = 1, sy = 1) {
      const w = Math.max(2, Math.round(32 * esc * sx * sq.sx)), h = Math.max(2, Math.round(32 * esc * sy * sq.sy));
      ctx.save(); if (alpha < 1) ctx.globalAlpha = alpha; ctx.translate(Math.round(cx), Math.round(by));
      if (flip) ctx.scale(-1, 1);
      const fs = img.naturalHeight || img.height || 32; ctx.drawImage(img, f * fs, 0, fs, fs, -(w >> 1), -h, w, h); ctx.restore();
    },
  };
}

// ───────────────────────── sonido ─────────────────────────
const SFX = {
  salto: [{ f: 260, h: 620, d: .14, tipo: 'square', v: .06 }],
  moneda: [{ f: 988, d: .06, tipo: 'square', v: .05 }, { f: 1319, t: .06, d: .16, tipo: 'square', v: .05 }],
  golpe: [{ f: 200, h: 50, d: .3, tipo: 'sawtooth', v: .09 }, { ruido: 1, d: .18, v: .07 }],
  ganar: [523, 659, 784, 1047].map((f, i) => ({ f, t: i * .1, d: .14, tipo: 'square', v: .05 })).concat([{ f: 1047, t: .42, d: .45, tipo: 'triangle', v: .08 }]),
  pop: [{ f: 420, h: 900, d: .09, tipo: 'sine', v: .1 }],
  flip: [{ f: 500, h: 760, d: .05, tipo: 'triangle', v: .08 }],
  error: [{ f: 190, d: .12, tipo: 'square', v: .05 }, { f: 130, t: .1, d: .2, tipo: 'square', v: .05 }],
  splash: [{ ruido: 1, d: .28, v: .06 }],
  clic: [{ f: 700, d: .04, tipo: 'square', v: .04 }],
  resorte: [{ f: 200, h: 950, d: .26, tipo: 'triangle', v: .09 }],
  comer: [{ f: 330, h: 660, d: .08, tipo: 'triangle', v: .09 }, { f: 660, t: .07, d: .08, tipo: 'triangle', v: .07 }],
  tic: [{ f: 880, d: .03, tipo: 'square', v: .03 }],
  cuenta: [{ f: 440, d: .13, tipo: 'square', v: .07 }, { f: 660, t: .02, d: .1, tipo: 'triangle', v: .05 }],
  ya: [{ f: 660, d: .1, tipo: 'square', v: .07 }, { f: 880, t: .08, d: .1, tipo: 'square', v: .07 }, { f: 1319, t: .16, d: .3, tipo: 'square', v: .08 }, { f: 1760, t: .16, d: .3, tipo: 'triangle', v: .05 }],
  estrella: [{ f: 784, d: .1, tipo: 'square', v: .06 }, { f: 1175, t: .07, d: .2, tipo: 'triangle', v: .09 }, { f: 2349, t: .07, d: .12, tipo: 'sine', v: .04 }],
  combo: [523, 659, 784].map((f, i) => ({ f, t: i * .055, d: .1, tipo: 'square', v: .05 })).concat([{ f: 1047, t: .17, d: .22, tipo: 'triangle', v: .08 }]),
  whoosh: [{ ruido: 1, d: .22, v: .035 }, { f: 300, h: 900, d: .2, tipo: 'sine', v: .03 }],
  rebote: [{ f: 150, h: 320, d: .12, tipo: 'sine', v: .12 }],
  agua: [{ f: 600, h: 200, d: .12, tipo: 'sine', v: .08 }, { ruido: 1, t: .02, d: .12, v: .03 }],
  campana: [{ f: 1568, d: .5, tipo: 'sine', v: .05 }, { f: 2349, d: .3, tipo: 'sine', v: .03 }],
  alerta: [{ f: 330, d: .08, tipo: 'square', v: .05 }, { f: 330, t: .12, d: .08, tipo: 'square', v: .05 }],
  boing: [{ f: 180, h: 700, d: .3, tipo: 'sine', v: .1 }, { f: 700, h: 300, t: .12, d: .2, tipo: 'sine', v: .05 }],
};

// ───────────────────────── el motor ─────────────────────────
const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'abajo', s: 'abajo', S: 'abajo', ' ': 'accion', Enter: 'accion' };
const X_HIT = { x: W - 30, y: 0, w: 30, h: 30 };
const B_SEGUIR = { x: 45, y: 168, w: 90, h: 26 }, B_SALIR = { x: 45, y: 204, w: 90, h: 26 }, B_LISTO = { x: 55, y: 276, w: 70, h: 24 };
const dentro = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const CELDA = 12, CC = Math.ceil(W / CELDA), CF = Math.ceil(H / CELDA);
const ORDEN = (() => { const a = new Float32Array(CC * CF); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let j = 0; j < CF; j++) for (let i = 0; i < CC; i++) a[j * CC + i] = ((i / CC + j / CF) / 2) * .62 + r() * .3; return a; })();
const _discos = {};
const MAXP = 360, MAXF = 24, MAXR = 14, T_CUENTA = .62;

export async function ejecutar({ contenedor, mascota = {}, sonido = true }, def) {
  const pet = await crearMascota(mascota);
  return new Promise((resolver) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.style.cssText = 'display:block;flex:none;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#2a1f3d;';
    const cssPrevio = contenedor.style.cssText;
    contenedor.style.cssText = cssPrevio + ';display:flex;align-items:center;justify-content:center;background:#1a1230;overflow:hidden;';
    contenedor.replaceChildren(cv);
    // escala entera: cada pixel del juego mide un número entero de pixeles de pantalla (sin bordes desparejos)
    function acomodar() {
      const dpr = window.devicePixelRatio || 1, cw = contenedor.clientWidth || 390, ch = contenedor.clientHeight || 844;
      const s = Math.max(1, Math.floor(Math.min(cw * dpr / W, ch * dpr / H) + 1e-6)) / dpr;
      cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    }
    acomodar(); window.addEventListener('resize', acomodar);
    const ctx = cv.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;

    const clave = 'jbuddys_mejor_' + def.id;
    let mejor = 0; try { mejor = +localStorage.getItem(clave) || 0; } catch (e) { /* sin storage */ }

    let estado = 'inicio', reloj = 0, finT = 0, cerrado = false, raf = 0, acc = 0, ultimo = 0, juego = null, finMostrado = 0, nuevoRecord = false;
    let cuentaT = 0, salT = 0, puntosSalida = 0, estrellasN = 0, finEv = 0, plataFin = 0, monedaTic = 0, frenarT = 0, flashA = 0, flashC = '#ffffff', bump = 0, ptsPrev = 0, inicioN = -1;
    const banner = { on: false, txt: '', c: 'y', t: 0, y: 84 };
    // pools fijos: nada se crea durante el juego
    const partic = Array.from({ length: MAXP }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, vida: 1, t: 0, c: '#fff', s: 1, g: 0, f: 0 }));
    const flotan = Array.from({ length: MAXF }, () => ({ on: false, txt: '', x: 0, y: 0, c: 'y', t: 0, e: 1 }));
    const anillos = Array.from({ length: MAXR }, () => ({ on: false, x: 0, y: 0, r: 10, t: 0, d: .35, c: '#fff' }));
    let curP = 0, curF = 0, curR = 0;
    let tembM = 0, tembT = 0, ox = 0, oy = 0;
    const ambs = [];

    // ── audio ──
    let ac = null, ruidoBuf = null;
    function audioInit() {
      if (!sonido || ac) { if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); return; }
      try {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ac = new AC(); ruidoBuf = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate);
        const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { ac = null; }
    }
    function sfx(n, ton = 1) {
      if (!sonido || !ac || ac.state === 'closed') return;
      const seq = SFX[n]; if (!seq) return; const t0 = ac.currentTime;
      try {
        for (const s of seq) {
          const g = ac.createGain(), ini = t0 + (s.t || 0); g.gain.setValueAtTime(s.v || .06, ini); g.gain.exponentialRampToValueAtTime(0.0001, ini + s.d);
          g.connect(ac.destination);
          if (s.ruido) { const b = ac.createBufferSource(); b.buffer = ruidoBuf; b.connect(g); b.start(ini, 0, s.d); }
          else { const o = ac.createOscillator(); o.type = s.tipo; o.frequency.setValueAtTime(s.f * ton, ini); if (s.h) o.frequency.exponentialRampToValueAtTime(s.h * ton, ini + s.d); o.connect(g); o.start(ini); o.stop(ini + s.d + .02); }
        }
      } catch (e) { /* audio no disponible */ }
    }

    // ── API para los juegos ──
    const adorno = crearAdorno({ get ctx() { return ctx; }, __ambs: ambs }, { PAL, mezcla, lienzo, W, H });
    const M = {
      ctx, W, H, DT, pet, mascota, sfx, PAL, spr, crearSprite, icono, pezSprite, mezcla, lienzo,
      ambiente: adorno.ambiente, nubeSprite: adorno.nubeSprite, vineta: adorno.vineta, aspas: adorno.aspas,
      // dibuja las aspas de un molino (cuadros de M.aspas) girando a 'vel' rad/s
      dibAspas(fr, cx, cy, t, vel = 1.2) { const F = fr.length, k = ((t * vel) % (Math.PI / 2)) / (Math.PI / 2); ctx.drawImage(fr[Math.floor(k * F) % F], Math.round(cx) - fr.len - 1, Math.round(cy) - fr.len - 1); },
      puntos: 0, teclas: { izq: false, der: false, arr: false, abajo: false, accion: false },
      ptr: { abajo: false, x: W / 2, y: H / 2, x0: 0, y0: 0 },
      get reloj() { return reloj; }, get t() { return tJuego; }, get estado() { return estado; }, get mejor() { return mejor; },
      azar: (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)),
      entero: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
      elegir: (arr) => arr[Math.floor(Math.random() * arr.length)],
      choca: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
      lerp: (a, b, t) => a + (b - a) * t,
      clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      rect: (x, y, w, h, c) => { ctx.fillStyle = PAL[c] || c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); },
      elipse: (cx, cy, rx, ry, c) => el(ctx, cx, cy, rx, ry, PAL[c] || c),
      // disco relleno: sprite en caché (una sola drawImage en vez de una fila de fillRect por línea)
      disco(cx, cy, r, c) {
        r = Math.round(r); const col = PAL[c] || c; if (r < 1) { ctx.fillStyle = col; ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1); return; }
        const k = r + col; let s = _discos[k];
        if (!s) { s = _discos[k] = lienzo(2 * r + 3, 2 * r + 3); el(s.getContext('2d'), r + 1, r + 1, r, r, col); }
        ctx.drawImage(s, Math.round(cx) - r - 1, Math.round(cy) - r - 1);
      },
      linea(x0, y0, x1, y1, c) {
        ctx.fillStyle = PAL[c] || c; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
        for (let n = 0; n < 600; n++) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
      },
      // imagen con esquina sup-izq (x,y); centrada con dibC
      dib(img, x, y, esc = 1, flip = false, alpha = 1) {
        ctx.save(); if (alpha < 1) ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y));
        if (flip) { ctx.translate(img.width * esc, 0); ctx.scale(-1, 1); }
        ctx.drawImage(img, 0, 0, img.width * esc, img.height * esc); ctx.restore();
      },
      dibC(img, cx, cy, esc = 1, flip = false, alpha = 1) { M.dib(img, cx - img.width * esc / 2, cy - img.height * esc / 2, esc, flip, alpha); },
      // imagen deformada (squash & stretch) con ancla centro-abajo
      dibSS(img, cx, by, sx = 1, sy = 1, alpha = 1) {
        const w = Math.max(1, Math.round(img.width * sx)), h = Math.max(1, Math.round(img.height * sy));
        if (alpha < 1) ctx.globalAlpha = alpha; ctx.drawImage(img, Math.round(cx - w / 2), Math.round(by - h), w, h); if (alpha < 1) ctx.globalAlpha = 1;
      },
      // capa que se repite en horizontal (parallax): img ancha, desplazamiento off en pixeles
      capaH(img, off, y = 0) { const tw = img.width, x = -(((Math.floor(off) % tw) + tw) % tw); for (let k = x; k < W; k += tw) ctx.drawImage(img, k, y); },
      ancho: (s, esc = 1) => String(s).length * 6 * esc - esc,
      texto(s, x, y, o = {}) {
        const esc = o.esc || 1, col = PAL[o.color] || o.color || PAL.w; s = String(s).toUpperCase();
        const w = s.length * 6 * esc - esc; if (o.alinear === 'centro') x -= w / 2; else if (o.alinear === 'der') x -= w;
        x = Math.round(x); y = Math.round(y);
        const pasar = (cc, dx, dy) => { const a = atlasDe(cc); for (let i = 0; i < s.length; i++) { const k = INDICE[s[i]]; if (k !== undefined) ctx.drawImage(a, k * 6, 0, 6, 11, x + dx + i * 6 * esc, y + dy - 3 * esc, 6 * esc, 11 * esc); } };
        if (o.sombra !== false) pasar(PAL[o.sombra] || o.sombra || PAL.k, esc, esc);
        pasar(col, 0, 0);
      },
      parrafo(s, cx, y, maxW = 160, o = {}) {
        const esc = o.esc || 1, pal = String(s).split(' '), lineas = []; let l = '';
        for (const p of pal) { const t = l ? l + ' ' + p : p; if (M.ancho(t, esc) > maxW && l) { lineas.push(l); l = p; } else l = t; }
        if (l) lineas.push(l);
        lineas.forEach((ln, i) => M.texto(ln, cx, y + i * (8 * esc + 3), { ...o, alinear: 'centro' }));
        return lineas.length * (8 * esc + 3);
      },
      corazones(n, max, x, y, latido = 0) {
        for (let i = 0; i < max; i++) { const lleno = i < n, k = lleno && n <= 1 ? Math.round(Math.abs(Math.sin(reloj * 7))) : 0; ctx.drawImage(spr(lleno ? 'corazonCh' : 'corazonVacio'), Math.round(x + i * 11), Math.round(y - k - (latido && i === n ? 0 : 0))); }
      },
      moneda(cx, cy, t = reloj) {
        const rx = [4, 3, 1, 3][Math.floor(t * 7) & 3];
        el(ctx, cx, cy, rx + 1, 5.2, PAL.k); el(ctx, cx, cy, rx, 4.2, PAL.y);
        if (rx > 1) { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx) + Math.min(rx - 1, 1), Math.round(cy) - 2, 1, 4); ctx.fillStyle = PAL.c; ctx.fillRect(Math.round(cx) - rx + 1, Math.round(cy) - 3, 1, 1); }
        else { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx), Math.round(cy) - 3, 1, 6); }
      },
      placa(x, y, w, h, a = .4) { ctx.globalAlpha = a; ctx.fillStyle = PAL.k; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1; },
      // panel con borde pixelado y esquinas cortadas (para HUD)
      panel(x, y, w, h, a = .62) {
        x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
        ctx.fillStyle = PAL.k; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
        ctx.globalAlpha = 1 - a * .55; ctx.fillStyle = PAL.p; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); ctx.globalAlpha = 1;
        ctx.fillStyle = PAL.m; ctx.fillRect(x + 2, y + 1, w - 4, 1);
      },
      oscurecer(a = .5, c = PAL.k) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; },
      sombra(cx, y, w = 14, a = .3) { ctx.globalAlpha = a; ctx.fillStyle = PAL.k; w = Math.round(w); ctx.fillRect(Math.round(cx - w / 2) + 1, Math.round(y), w - 2, 1); ctx.fillRect(Math.round(cx - w / 2), Math.round(y) + 1, w, 1); ctx.fillRect(Math.round(cx - w / 2) + 2, Math.round(y) + 2, w - 4, 1); ctx.globalAlpha = 1; },
      estrellaPx(cx, cy, r = 6, c = 'y', borde = 'k', esc = 1) { const im = adorno.estrellaSprite(r, c, borde); M.dib(im, cx - im.width * esc / 2, cy - im.height * esc / 2, esc); },
      // puntaje con rebote cuando cambia
      puntaje(x, y, esc = 2, color = 'w') {
        if (M.puntos !== ptsPrev) { if (M.puntos > ptsPrev) bump = .22; ptsPrev = M.puntos; }
        M.texto(M.puntos, x, y - (bump > 0 ? Math.round(Math.sin(bump / .22 * Math.PI) * 3) : 0), { esc, color: bump > .1 ? 'y' : color });
      },
      chispas(x, y, color, n = 8, o = {}) {
        for (let i = 0; i < n; i++) {
          const p = partic[curP]; curP = (curP + 1) % MAXP;
          const a = o.ang !== undefined ? o.ang + (Math.random() - .5) * (o.abre || 1.2) : Math.random() * 6.283, v = (o.vel || 60) * (.4 + Math.random() * .8);
          const cc = Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color;
          p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - (o.arriba || 0); p.vida = (o.vida || .5) * (.6 + Math.random() * .6); p.t = 0;
          p.c = PAL[cc] || cc; p.s = o.tam || (Math.random() < .5 ? 2 : 1); p.g = o.grav === undefined ? 140 : o.grav; p.f = o.forma === 'cruz' ? 1 : 0;
        }
      },
      anillo(x, y, color = 'w', r = 20, dur = .35) { const a = anillos[curR]; curR = (curR + 1) % MAXR; a.on = true; a.x = x; a.y = y; a.r = r; a.t = 0; a.d = dur; a.c = PAL[color] || color; },
      // estallido: anillo + chispas + cruces
      estallido(x, y, colores, n = 12, vel = 80, r = 18) { M.anillo(x, y, Array.isArray(colores) ? colores[0] : colores, r, .32); M.chispas(x, y, colores, n, { vel }); M.chispas(x, y, colores, Math.max(2, n >> 2), { vel: vel * .6, forma: 'cruz', tam: 3, vida: .45, grav: 20 }); },
      confeti(n = 30) { for (let i = 0; i < n; i++) M.chispas(M.azar(4, W - 4), M.azar(-30, 10), ['y', 'r', 'b', 'n', 'i', 'o', 's'], 1, { ang: 1.57, abre: .8, vel: 50, grav: 70, vida: 2.2, tam: Math.random() < .5 ? 2 : 3 }); },
      flota(txt, x, y, color = 'y', esc = 1) { const f = flotan[curF]; curF = (curF + 1) % MAXF; f.on = true; f.txt = txt; f.x = x; f.y = y; f.c = color; f.t = 0; f.e = esc; },
      flash(color = '#ffffff', a = .45) { flashC = PAL[color] || color; flashA = Math.max(flashA, a); },
      frenar(dur = .05) { frenarT = Math.max(frenarT, dur); },
      anunciar(txt, color = 'y', y = 84) { banner.on = true; banner.txt = txt; banner.c = color; banner.t = 0; banner.y = y; },
      sacudir(mag = 3, dur = .25) { tembM = Math.max(tembM, mag); tembT = Math.max(tembT, dur); },
      terminar() {
        if (estado !== 'jugando') return;
        estado = 'fin'; finT = 0; finMostrado = 0; finEv = 0; monedaTic = 0;
        nuevoRecord = M.puntos > mejor && M.puntos > 0;
        if (nuevoRecord) { mejor = M.puntos; try { localStorage.setItem(clave, String(mejor)); } catch (e) { /* ok */ } }
        plataFin = Math.max(0, Math.min(60, Math.round(def.plata(M.puntos))));
        const m = def.metas; // puntos para 1, 2 y 3 estrellas (si el juego no los define, se deducen de la plata)
        estrellasN = M.puntos <= 0 ? 0 : m ? (M.puntos >= m[2] ? 3 : M.puntos >= m[1] ? 2 : M.puntos >= m[0] ? 1 : 0) : (plataFin >= 28 ? 3 : plataFin >= 14 ? 2 : plataFin >= 4 ? 1 : 0);
      },
      // para pruebas: avanza n segundos de simulación sin esperar
      avanzar(seg) { const n = Math.round(seg * 60); for (let i = 0; i < n; i++) paso(); dibujar(); },
    };
    let tJuego = 0;
    const vig = M.vineta();

    function cerrar(puntos) {
      if (cerrado) return; cerrado = true;
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('contextmenu', noCtx);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', acomodar);
      document.removeEventListener('visibilitychange', onVis);
      if (juego && juego.destruir) { try { juego.destruir(); } catch (e) { /* ok */ } }
      if (ac) { try { ac.close(); } catch (e) { /* ok */ } ac = null; }
      cv.remove(); contenedor.replaceChildren(); contenedor.style.cssText = cssPrevio;
      const p = Math.max(0, Math.round(puntos));
      resolver({ puntos: p, plata: Math.max(0, Math.min(60, Math.round(def.plata(p)))) });
    }
    // salida con transición de bloques; después resuelve
    function salir(puntos) { if (estado === 'sale' || cerrado) return; puntosSalida = puntos; estado = 'sale'; salT = 0; soltarTodo(); sfx('whoosh'); }

    // ── entrada ──
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    let ignorar = false, sx = 0, sy = 0;
    function empezar() { estado = 'cuenta'; cuentaT = 0; inicioN = -1; M.sfx('clic'); soltarTodo(); }
    function onDown(e) {
      e.preventDefault(); audioInit();
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
      const [x, y] = pos(e); const P = M.ptr; P.abajo = true; P.x = P.x0 = sx = x; P.y = P.y0 = sy = y; ignorar = false;
      if (estado === 'sale' || estado === 'cuenta') { ignorar = true; return; }
      if (estado === 'inicio') { ignorar = true; if (dentro(X_HIT, x, y)) return salir(0); if (reloj > .45) empezar(); return; }
      if (estado === 'pausa') { ignorar = true; if (dentro(B_SEGUIR, x, y)) { estado = 'jugando'; M.sfx('clic'); } else if (dentro(B_SALIR, x, y)) salir(M.puntos); return; }
      if (estado === 'fin') { ignorar = true; if (finMostrado >= 1 && dentro(B_LISTO, x, y)) { M.sfx('clic'); salir(M.puntos); } return; }
      if (dentro(X_HIT, x, y)) { ignorar = true; estado = 'pausa'; M.sfx('clic'); soltarTodo(); return; }
      if (juego.bajar) juego.bajar(x, y);
    }
    function onMove(e) {
      const [x, y] = pos(e), P = M.ptr; P.x = x; P.y = y;
      if (!P.abajo || ignorar || estado !== 'jugando') return;
      if (juego.mover) juego.mover(x, y, x - P.x0, y - P.y0);
      if (juego.deslizar) {
        const dx = x - sx, dy = y - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 10) { juego.deslizar(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'der' : 'izq') : (dy > 0 ? 'abajo' : 'arr')); sx = x; sy = y; }
      }
    }
    function onUp(e) {
      const [x, y] = pos(e), P = M.ptr; if (!P.abajo) return; P.abajo = false; P.x = x; P.y = y;
      if (!ignorar && estado === 'jugando' && juego.soltar) juego.soltar(x, y);
    }
    function soltarTodo() { if (M.ptr.abajo && juego && juego.soltar && estado === 'jugando') juego.soltar(M.ptr.x, M.ptr.y); M.ptr.abajo = false; for (const k in M.teclas) if (M.teclas[k]) { M.teclas[k] = false; if (juego && juego.tecla) juego.tecla(k, false); } }
    function onKey(e) {
      if (estado === 'sale') return;
      if (e.key === 'Escape') { if (estado === 'jugando') { soltarTodo(); estado = 'pausa'; } else if (estado === 'pausa') estado = 'jugando'; return; }
      const k = TECLAS[e.key]; if (!k) return; e.preventDefault(); audioInit();
      if (estado === 'inicio') { if (reloj > .45 && (k === 'accion')) empezar(); return; }
      if (estado === 'cuenta') return;
      if (estado === 'pausa') { if (k === 'accion') estado = 'jugando'; return; }
      if (estado === 'fin') { if (k === 'accion' && finMostrado >= 1) salir(M.puntos); return; }
      if (e.repeat || M.teclas[k]) return; M.teclas[k] = true; if (juego.tecla) juego.tecla(k, true);
    }
    function onKeyUp(e) { const k = TECLAS[e.key]; if (!k) return; if (M.teclas[k]) { M.teclas[k] = false; if (estado === 'jugando' && juego.tecla) juego.tecla(k, false); } }
    function onBlur() { if (estado === 'jugando') { soltarTodo(); estado = 'pausa'; } }
    function onVis() { if (document.hidden) onBlur(); }
    const noCtx = (e) => e.preventDefault();
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp); cv.addEventListener('contextmenu', noCtx);
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);

    // ── bucle ──
    function paso() {
      reloj += DT;
      if (estado !== 'pausa') for (let i = 0; i < ambs.length; i++) ambs[i].actualizar(DT);
      pet.paso(DT);
      if (bump > 0) bump -= DT;
      if (estado === 'jugando') {
        if (frenarT > 0) frenarT -= DT; else { tJuego += DT; juego.actualizar(DT); }
      } else if (estado === 'cuenta') {
        cuentaT += DT; const n = Math.floor(cuentaT / T_CUENTA);
        if (n !== inicioN && n <= 3) { inicioN = n; M.sfx(n < 3 ? 'cuenta' : 'ya', n < 3 ? 1 + n * .12 : 1); if (n === 3) M.flash('#ffffff', .35); }
        if (cuentaT >= T_CUENTA * 3 + .5) { estado = 'jugando'; tJuego = 0; if (juego.empezo) juego.empezo(); }
      } else if (estado === 'fin') {
        finT += DT; finMostrado = Math.min(1, Math.max(0, (finT - .8) / .35));
        // secuencia: estrellas una a una, plata contando, festejo
        if (finT > 1.0 + finEv * .45 && finEv < estrellasN) { finEv++; sfx('estrella', .85 + finEv * .18); M.chispas(W / 2 + (finEv - 2) * 30, 170, ['y', 'c', 'w'], 10, { vel: 70, forma: 'cruz' }); M.anillo(W / 2 + (finEv - 2) * 30, 170, 'y', 16, .3); if (finEv === 3) { M.flash('#fff1d6', .4); sfx('ganar'); } }
        if (finT > .85 && finT < .9 + DT && (nuevoRecord || estrellasN === 3)) M.confeti(46);
        if ((nuevoRecord || estrellasN === 3) && finT > 1.2 && Math.random() < .12) M.confeti(2);
        if (finT > 1.1 && finT < 2.1) { const q = Math.round(plataFin * Math.min(1, (finT - 1.1) / .9)); if (q !== monedaTic) { monedaTic = q; if (q % 2 === 0) sfx('tic', 1.4); } }
      } else if (estado === 'sale') {
        salT += DT; if (salT >= .5) cerrar(puntosSalida);
      }
      for (let i = 0; i < MAXP; i++) { const p = partic[i]; if (!p.on) continue; p.t += DT; if (p.t >= p.vida) { p.on = false; continue; } p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; }
      for (let i = 0; i < MAXF; i++) { const f = flotan[i]; if (!f.on) continue; f.t += DT; f.y -= (30 - f.t * 26) * DT; if (f.t > .95) f.on = false; }
      for (let i = 0; i < MAXR; i++) { const a = anillos[i]; if (a.on) { a.t += DT; if (a.t >= a.d) a.on = false; } }
      if (banner.on) { banner.t += DT; if (banner.t > 1.1) banner.on = false; }
      if (flashA > 0) flashA = Math.max(0, flashA - DT * 2.2);
      if (tembT > 0) { tembT -= DT; ox = Math.round((Math.random() * 2 - 1) * tembM); oy = Math.round((Math.random() * 2 - 1) * tembM); if (tembT <= 0) { ox = oy = 0; tembM = 0; } }
    }
    function botonUI(r, txt, activo) {
      const pr = activo && M.ptr.abajo && dentro(r, M.ptr.x, M.ptr.y), o = pr ? 1 : 0;
      M.rect(r.x, r.y + 3, r.w, r.h, 'k'); M.rect(r.x, r.y + o, r.w, r.h, 'k'); M.rect(r.x + 1, r.y + 1 + o, r.w - 2, r.h - 2, 'y'); M.rect(r.x + 1, r.y + r.h - 4 + o, r.w - 2, 3, 'Y');
      M.rect(r.x + 3, r.y + 2 + o, r.w - 6, 1, 'c');
      M.texto(txt, r.x + r.w / 2, r.y + r.h / 2 - 3 + o, { alinear: 'centro', color: 'k', sombra: 'Y' });
    }
    function tarjeta(x, y, w, h) { M.rect(x, y + 3, w, h, 'k'); M.rect(x, y, w, h, 'k'); M.rect(x + 1, y + 1, w - 2, h - 2, 'm'); M.rect(x + 2, y + 2, w - 4, h - 4, 'p'); M.rect(x + 3, y + 3, w - 6, 1, mezcla('p', 'm', .5)); }
    // título con letras que ondulan
    function tituloOnda(txt, cx, y, esc, color) {
      const t = String(txt).toUpperCase(), ww = t.length * 6 * esc - esc; let x = Math.round(cx - ww / 2);
      for (let i = 0; i < t.length; i++) { const dy = Math.round(Math.sin(reloj * 4 - i * .5) * 2); M.texto(t[i], x + i * 6 * esc, y + dy, { esc, color, sombra: 'k' }); }
    }
    function cubrir(cover) {
      if (cover <= 0) return;
      ctx.fillStyle = '#1a1230';
      if (cover >= 1.01) { ctx.fillRect(0, 0, W, H); return; }
      for (let j = 0; j < CF; j++) for (let i = 0; i < CC; i++) {
        const k = Math.max(0, Math.min(1, (cover * 1.25 - ORDEN[j * CC + i]) * 3.2)); if (k <= 0) continue;
        const s = Math.ceil(CELDA * k), o = (CELDA - s) >> 1; ctx.fillRect(i * CELDA + o, j * CELDA + o, s, s);
      }
    }
    function dibujar() {
      ctx.save(); ctx.translate(ox, oy);
      juego.dibujar(ctx);
      ctx.restore();
      ctx.globalAlpha = .38; ctx.drawImage(vig, 0, 0); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(ox, oy);
      for (let i = 0; i < MAXR; i++) {
        const a = anillos[i]; if (!a.on) continue; const k = a.t / a.d, r = a.r * (1 - (1 - k) * (1 - k)), n = Math.max(10, Math.round(r * 4));
        ctx.globalAlpha = 1 - k; ctx.fillStyle = a.c; for (let q = 0; q < n; q++) { const an = q / n * 6.2832; ctx.fillRect(Math.round(a.x + Math.cos(an) * r), Math.round(a.y + Math.sin(an) * r), 1, 1); }
      }
      for (let i = 0; i < MAXP; i++) {
        const p = partic[i]; if (!p.on) continue; ctx.globalAlpha = Math.min(1, (p.vida - p.t) * 4); ctx.fillStyle = p.c; const x = Math.round(p.x), y = Math.round(p.y);
        if (p.f) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } else ctx.fillRect(x, y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < MAXF; i++) {
        const f = flotan[i]; if (!f.on) continue; ctx.globalAlpha = Math.min(1, (.95 - f.t) * 4); const esc = f.e + (f.t < .1 ? 1 : 0), mw = M.ancho(f.txt, esc) / 2 + 3; M.texto(f.txt, Math.max(mw, Math.min(W - mw, f.x)), f.y, { alinear: 'centro', color: f.c, esc });
      }
      ctx.globalAlpha = 1; ctx.restore();
      if (flashA > 0) { ctx.globalAlpha = Math.min(1, flashA); ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (banner.on) {
        const k = banner.t / 1.1, e = k < .15 ? 1 - Math.pow(1 - k / .15, 3) : k > .8 ? 1 - (k - .8) / .2 : 1, esc = 2, ww = M.ancho(banner.txt, esc);
        const x = k < .15 ? W / 2 - 120 + 120 * e : k > .8 ? W / 2 + (1 - e) * 90 : W / 2;
        M.rect(0, banner.y, W, 18, 'k'); ctx.globalAlpha = .55; M.rect(0, banner.y, W, 18, 'p'); ctx.globalAlpha = 1;
        M.texto(banner.txt, x, banner.y + 3, { alinear: 'centro', esc, color: banner.c, sombra: 'k' }); void ww;
      }

      if (estado !== 'inicio' && estado !== 'fin' && estado !== 'sale') { // botón X
        const pr = estado === 'jugando' && M.ptr.abajo && dentro(X_HIT, M.ptr.x, M.ptr.y);
        M.rect(W - 20, 6, 15, 15, 'k'); M.rect(W - 19, 7, 13, 13, pr ? 'r' : 'p');
        M.texto('X', W - 12, 10, { alinear: 'centro', color: 'w', sombra: 'k' });
      }
      if (estado === 'inicio') {
        M.oscurecer(.58);
        const h = (() => { const n = Math.ceil(M.ancho(def.titulo, 2) / 164); return n; })();
        if (M.ancho(def.titulo, 2) <= 164) { tituloOnda(def.titulo, W / 2, 46, 2, 'y'); } else { M.parrafo(def.titulo, W / 2, 40, 164, { esc: 2, color: 'y', sombra: 'k' }); }
        const lineas = (def.ayuda || []); let yy = 58 + (h > 1 ? 18 : 0) + 10;
        // cartel de instrucciones
        let total = 0; const tmp = []; for (const ln of lineas) { tmp.push(ln); }
        let hh = 8; for (const ln of tmp) hh += Math.ceil(M.ancho(ln) / 150) * 11 + 3; const py = yy - 2;
        M.panel(10, py, W - 20, hh + 4, .7);
        let ly = py + 8; for (const ln of tmp) { const d = M.parrafo(ln, W / 2, ly, 150, { color: 'c' }); ly += d + 3; total += d; }
        if (mejor > 0) M.texto('MEJOR: ' + mejor, W / 2, py + hh + 14, { alinear: 'centro', color: 'l' });
        // el JBuddy saltando de ansiedad
        const fase = (reloj * 2.2) % 1, alto = Math.round(4 * fase * (1 - fase) * 26), nsalto = Math.floor(reloj * 2.2);
        if (nsalto !== inicioN && alto < 2) { inicioN = nsalto; pet.golpe(1.3, .72); }
        M.sombra(W / 2, 306, 22 - alto / 3, .35);
        pet.dibujar(ctx, alto > 3 ? (fase < .5 ? 6 : 7) : pet.f('quieto', reloj), W / 2, 302 - alto, false, 2);
        if (Math.floor(reloj * 2.2) % 2 === 0) M.texto('TOCÁ PARA EMPEZAR', W / 2, H - 50, { alinear: 'centro', color: 'w' });
        M.rect(W - 20, 6, 15, 15, 'k'); M.rect(W - 19, 7, 13, 13, 'p'); M.texto('X', W - 12, 10, { alinear: 'centro', color: 'w', sombra: 'k' });
      } else if (estado === 'cuenta') {
        M.oscurecer(.18);
        const n = Math.floor(cuentaT / T_CUENTA), k = (cuentaT - n * T_CUENTA) / T_CUENTA;
        if (n < 3) {
          const esc = k < .14 ? 11 : k < .3 ? 9 : 8, num = String(3 - n);
          ctx.globalAlpha = k > .86 ? 1 - (k - .86) / .14 : 1; M.texto(num, W / 2, 140, { alinear: 'centro', esc, color: n === 2 ? 'y' : 'w', sombra: 'k' }); ctx.globalAlpha = 1;
        } else {
          const kk = Math.min(1, (cuentaT - T_CUENTA * 3) / .5), esc = kk < .2 ? 6 : 5; ctx.globalAlpha = kk > .75 ? 1 - (kk - .75) / .25 : 1;
          M.texto('¡YA!', W / 2, 142 - Math.round(kk * 10), { alinear: 'centro', esc, color: 'n', sombra: 'k' }); ctx.globalAlpha = 1;
        }
      } else if (estado === 'pausa') {
        M.oscurecer(.6); M.texto('PAUSA', W / 2, 128, { alinear: 'centro', esc: 3, color: 'y' });
        botonUI(B_SEGUIR, 'SEGUIR', true); botonUI(B_SALIR, 'SALIR', true);
      } else if (estado === 'fin') {
        const a = Math.min(1, finT / .5); M.oscurecer(.62 * a);
        if (finT > .5) {
          const k = Math.min(1, (finT - .5) / .3), dy = Math.round((1 - k * (2 - k)) * -60) + (finT < .85 ? 0 : 0);
          tarjeta(25, 118 + dy, 130, 196);
          M.texto('¡FIN!', W / 2, 130 + dy, { alinear: 'centro', esc: 2, color: 'y' });
          // estrellas
          for (let i = 0; i < 3; i++) {
            const cx = W / 2 + (i - 1) * 30, cy = 160 + dy, got = i < finEv, t0 = 1.0 + i * .45, q = finT - t0;
            if (!got) { const im = adorno.estrellaSprite(10, 'p', 'k'); ctx.globalAlpha = .9; M.dib(im, cx - im.width / 2, cy - im.height / 2); ctx.globalAlpha = 1; continue; }
            const esc = q < .08 ? 1.5 : q < .18 ? 1.25 : 1, im = adorno.estrellaSprite(10, 'y', 'k'), w = Math.round(im.width * esc), hh = Math.round(im.height * esc);
            ctx.drawImage(im, Math.round(cx - w / 2), Math.round(cy - hh / 2 - Math.max(0, Math.sin(Math.min(1, q / .3) * Math.PI) * 4)), w, hh);
            if (q > .1 && q < .5 && Math.floor(q * 20) % 2) M.rect(cx + 8, cy - 9, 1, 1, 'w');
          }
          M.texto('PUNTOS', W / 2, 182 + dy, { alinear: 'centro', color: 'l' });
          const cuenta = Math.round(M.puntos * Math.min(1, Math.max(0, (finT - .6) / .9))), est = M.ancho(String(M.puntos), 3) <= 116 ? 3 : 2;
          M.texto(cuenta, W / 2, 193 + dy, { alinear: 'centro', esc: est, color: cuenta >= M.puntos ? 'y' : 'w' });
          if (nuevoRecord && Math.floor(reloj * 3) % 2 === 0) M.texto('¡NUEVO RECORD!', W / 2, 222 + dy, { alinear: 'centro', color: 'y' });
          else if (!nuevoRecord) M.texto('MEJOR: ' + mejor, W / 2, 222 + dy, { alinear: 'centro', color: 'e' });
          const pl = Math.round(plataFin * Math.min(1, Math.max(0, (finT - 1.1) / .9)));
          M.moneda(W / 2 - 22, 252 + dy, reloj); M.texto('+' + pl, W / 2 - 12, 247 + dy, { esc: 2, color: 'y' });
          // el JBuddy festeja (o consuela) arriba de la tarjeta
          const cel = estrellasN >= 2, ph = (reloj * (cel ? 2.6 : 1.4)) % 1, sal = cel ? Math.round(4 * ph * (1 - ph) * 12) : 0;
          pet.dibujar(ctx, cel ? (sal > 2 ? 6 : pet.f('quieto', reloj)) : (estrellasN === 0 ? 7 : pet.f('quieto', reloj)), W / 2 + 46, 121 + dy - sal, false, 1);
          if (finMostrado >= 1) botonUI(B_LISTO, 'LISTO', true);
        }
      }
      if (estado === 'sale') cubrir(salT / .5);
      else if (reloj < .6) cubrir(1 - reloj / .5);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let d = (now - ultimo) / 1000; ultimo = now; if (d > .25) d = .25; if (d < 0) d = 0;
      acc += d; let n = 0;
      while (acc >= DT - 1e-4 && n < 6) { paso(); acc -= DT; n++; }
      if (n === 6) acc = 0;
      dibujar();
    }

    juego = def.crear(M);
    cv.__M = M; cv.__J = juego;
    ultimo = performance.now(); raf = requestAnimationFrame(frame);
  });
}
