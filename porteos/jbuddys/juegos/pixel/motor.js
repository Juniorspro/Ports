// Motor pixel de JBuddys: lienzo de baja resolución (180×390) escalado entero sin suavizado, paso fijo de 1/60 s,
// entrada táctil/mouse/teclado, sprites, partículas y polvo en pools fijos, temblor, tipografía bitmap 5×7 con borde,
// HUD pixel (paneles, íconos propios), pantallas de inicio / cuenta / pausa / resultado y sonidos chiptune con WebAudio.
//
// La skin del JBuddy es una tira de 8 cuadros cuadrados (lado = alto de la imagen: 32 o 64 px):
//   quieto0, quieto1 (parpadeo), corre0..3, salta (estirado), cae (aplastado).
// El motor mide cada cuadro (caja real del personaje, pies, centro), detecta cuadros vacíos y usa respaldos,
// y arma "actores" que animan al JBuddy: parpadeo, respiración, squash & stretch con resorte, saltitos,
// reacciones (festejo, mareo, susto, triste, asco, comer, amor), emotes sobre la cabeza, sombra y polvo.
//
// Uso en cada juego:  export const jugar = (args) => ejecutar(args, { id, titulo, ayuda:[…], plata: p => …, metas:[…],
//   crear(M){ return {actualizar(dt), dibujar(ctx), bajar, mover, soltar, deslizar, tecla, empezo, destruir} } })
// Para el JBuddy:  const A = M.actor(64)  // 64 = tamaño de celda buscado en pixeles del juego (escala entera según la skin)
//   A.modo = 'quieto'|'corre'|'aire'|'agachado';  A.reaccion('festejo'); A.sombra(ctx, x, suelo, alto); A.dibujar(ctx, x, pies)
import { t as tr, idiomaActual } from '../../idioma.js';

import { crearAdorno } from './adorno.js';
import { capaLuz } from './luz.js';

export const W = 180, H = 390, DT = 1 / 60;

// ───────────────────────── paleta única (todas las obras usan estas letras) ─────────────────────────
export const PAL = {
  k: '#2a1f3d', p: '#4b3566', m: '#7a5a99', b: '#4a7fc1', B: '#355c99', s: '#7ec4e8', l: '#bfe8f2',
  c: '#fff1d6', y: '#ffd166', Y: '#d9a93a', o: '#f4964a', O: '#c9702f', r: '#e5566b', R: '#b8384f',
  i: '#f7a8b8', g: '#2f7d5b', G: '#1f5a43', f: '#5fbf6e', n: '#b5e36b', d: '#8a5a3c', D: '#5e3b28',
  t: '#d9a066', T: '#b57e4c', w: '#ffffff', a: '#8c8fa8', e: '#c9cbdc',
};

const _mez = new Map();
export function mezcla(a, b, t) {
  const key = a + '|' + b + '|' + t; const v = _mez.get(key); if (v) return v;
  const f = (h) => { h = (PAL[h] || h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };
  const A = f(a), B = f(b), r = '#' + A.map((q, i) => Math.round(q + (B[i] - q) * t).toString(16).padStart(2, '0')).join('');
  _mez.set(key, r); return r;
}
export const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };

// (traducido, en mayúsculas y sin acentos que la fuente no tenga: ç → C, ß → SS, ł → L…)
const SUELTAS = { 'ß': 'SS', 'Ł': 'L', 'ł': 'L', 'Đ': 'D', 'đ': 'D', 'ı': 'I', 'Æ': 'AE', 'æ': 'AE', 'Ø': 'O', 'ø': 'O', 'Œ': 'OE', 'œ': 'OE' };
let sinTr = 0; // >0: el texto ya viene traducido (párrafos partidos en renglones)
function pxTexto(s) {
  let u = (sinTr ? String(s) : tr(String(s))).toUpperCase(); if (idiomaActual() === 'vi') return u; // vietnamita: sin sacarle los tildes (cambian el sentido), va con la letra del sistema
  u = u.replace(/[ßŁłĐđıÆæØøŒœ]/g, (c) => SUELTAS[c].toUpperCase());
  if (/[^\u0000-\u007f¡¿ÁÉÍÓÚÜÑ♥]/.test(u)) u = u.replace(/[^\u0000-\u007f¡¿ÁÉÍÓÚÜÑ♥]/g, (c) => { const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); return /^[A-Z]$/.test(b) ? b : c; });
  return u;
}
const pxRaro = (u) => /[^\u0000-\u007f¡¿ÁÉÍÓÚÜÑ♥]/.test(u);
const pxFuente = (esc) => `700 ${Math.round(8 * esc)}px system-ui, "Noto Sans", sans-serif`;
// ───────────────────────── fuente bitmap 5×7 (con acentos, borde y degradé opcionales) ─────────────────────────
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
  '<': '00010 00100 01000 10000 01000 00100 00010', '>': '01000 00100 00010 00001 00010 00100 01000',
  '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000',
  '=': '00000 00000 11111 00000 11111 00000 00000', '"': '01010 01010 00000 00000 00000 00000 00000',
};
const ACENTOS = { 'Á': ['A', [[3, 1], [2, 2]]], 'É': ['E', [[3, 1], [2, 2]]], 'Í': ['I', [[3, 1], [2, 2]]], 'Ó': ['O', [[3, 1], [2, 2]]], 'Ú': ['U', [[3, 1], [2, 2]]], 'Ü': ['U', [[1, 1], [3, 1]]], 'Ñ': ['N', [[1, 2], [2, 1], [3, 2]]] };
const CLAVES = [...Object.keys(GL), ...Object.keys(ACENTOS)];
const INDICE = Object.fromEntries(CLAVES.map((k, i) => [k, i]));
const FCW = 8, FCH = 13; // celda del atlas: 1 px de borde + 3 filas de acento + 7 del glifo + borde
const _atlas = new Map();
function atlasDe(color, borde, grad) {
  const key = color + '|' + (borde || '') + '|' + (grad || ''); let a = _atlas.get(key); if (a) return a;
  const c = lienzo(CLAVES.length * FCW, FCH), x = c.getContext('2d');
  const pix = (n, i, j, k) => { x.fillStyle = k; x.fillRect(n * FCW + 1 + i, 1 + j, 1, 1); };
  const each = (fn) => CLAVES.forEach((k, n) => {
    const base = ACENTOS[k] ? ACENTOS[k][0] : k;
    GL[base].split(' ').forEach((fila, j) => { for (let i = 0; i < 5; i++) if (fila[i] === '1') fn(n, i, 3 + j, j); });
    if (ACENTOS[k]) ACENTOS[k][1].forEach(([i, j]) => fn(n, i, j, -1));
  });
  if (borde) each((n, i, j) => { for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) pix(n, i + di, j + dj, borde); });
  each((n, i, j, fila) => pix(n, i, j, grad && fila >= 4 ? grad : color));
  _atlas.set(key, c); return c;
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
      tx.lineJoin = 'round'; tx.fillStyle = tx.strokeStyle = PAL[tinta] || tinta; tx.lineWidth = 2; tx.beginPath(); trazar(tx); tx.fill(); tx.stroke(); umbral(t); x.drawImage(t, 0, 0);
      const u = lienzo(w, h), ux = u.getContext('2d', { willReadFrequently: true });
      ux.fillStyle = PAL[k] || k; ux.beginPath(); trazar(ux); ux.fill(); umbral(u); x.drawImage(u, 0, 0);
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
export function espejo(c) { const o = lienzo(c.width, c.height), x = o.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return o; }
export function pezSprite(w, h, c1, c2, c3) {
  return icono(w, h, (g) => {
    const bw = Math.round(w * 0.74), cy = h / 2;
    g.forma((c) => { c.moveTo(bw - 2, cy); c.lineTo(w - 1.2, 1.4); c.lineTo(w - 1.2, h - 1.4); c.closePath(); }, c3);
    g.forma((c) => { c.ellipse(bw / 2 + 0.5, cy, bw / 2 - 0.6, h / 2 - 1.1, 0, 0, 6.3); }, c1);
    for (let j = Math.ceil(cy + h * 0.12); j < h - 1; j++) for (let i = 2; i < bw - 1; i++) {
      const dx = (i - bw / 2 - 0.5) / (bw / 2 - 1.6), dy = (j - cy) / (h / 2 - 1.8);
      if (dx * dx + dy * dy <= 1) g.p(i, j, c2);
    }
    // aleta de arriba, brillo y ojo
    g.p(Math.round(bw * .5), 1, c3); g.p(Math.round(bw * .5) + 1, 1, c3);
    g.p(Math.round(bw * .32), Math.round(cy - h * .22), 'w');
    g.p(Math.max(2, Math.round(bw * 0.2)), Math.round(cy - h * 0.12), 'k');
  });
}

// ───────────────────────── iconos compartidos ─────────────────────────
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
  corazonVacio: () => crearSprite(['.kk...kk.', 'k..k.k..k', 'k...k...k', 'k.......k', '.k.....k.', '..k...k..', '...k.k...', '....k....'], { ...PAL, k: '#5a4a6e' }),
  // ── HUD ──
  reloj: () => crearSprite(['...kkkkk...', '..kwwwwwk..', '.kwwwkwwwk.', 'kwwwwkwwwwk', 'kwwwwkwwwwk', 'kwwwwkkkwwk', 'kwwwwwwwwwk', 'kewwwwwwwek', '.kewwwwwek.', '..keeeeek..', '...kkkkk...']),
  trofeo: () => crearSprite(['.kkkkkkkkk.', 'kkcyyyyyYkk', 'kykyyyyyYky', 'kykcyyyyYky', '.kkyyyyyYk.', '..kkyyyYkk.', '...kkyYkk..', '....kyYk...', '...kkyYkk..', '..kcyyyyYk.', '..kkkkkkkk.']),
  pausa: () => crearSprite(['kkk.kkk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kwk.kwk', 'kkk.kkk']),
  cruz: () => crearSprite(['kk...kk', 'kwk.kwk', '.kwkwk.', '..kwk..', '.kwkwk.', 'kwk.kwk', 'kk...kk']),
  dedo: () => crearSprite(['...kk....', '..kwwk...', '..kwwk...', '..kwwkkk.', '..kwwkwwk', 'kkkwwwwwk', 'kwkwwwwwk', 'kwwwwwwek', '.kwwwwek.', '..keeek..', '...kkk...']),
  flecha: () => crearSprite(['..k..', '.kyk.', 'kyyyk', 'kkykk', '.kyk.', '.kkk.']),
  // ── emotes (sobre la cabeza) ──
  nota: () => crearSprite(['...kkkk', '...kyyk', '...kykk', '...kyk.', '...kyk.', '.kkkyk.', 'kyyyyk.', 'kyyyyk.', '.kkkk..']),
  exclama: () => crearSprite(['.kkk.', 'kyyyk', 'kyyyk', 'kyyyk', '.kyk.', '.kyk.', '.kkk.', '.kkk.', '.kyk.', '.kkk.']),
  pregunta: () => crearSprite(['.kkkkk.', 'kcyyyyk', 'kykkkyk', 'kkk.kyk', '...kyyk', '..kyyk.', '..kyk..', '..kkk..', '..kkk..', '..kyk..', '..kkk..']),
  gota: () => crearSprite(['..k..', '.klk.', '.klk.', 'klwlk', 'kllsk', 'kslsk', '.kkk.']),
  chispa: () => crearSprite(['..k..', '.kwk.', 'kwywk', '.kwk.', '..k..']),
  estrellita: () => crearSprite(['..k..', '.kyk.', 'kycyk', '.kyk.', '..k..']),
  burbujaAsco: () => crearSprite(['.kk.', 'knfk', 'kffk', '.kk.']),
  enojo: () => crearSprite(['.k.k.', 'krkrk', '.krk.', 'krkrk', '.k.k.']),
  zeta: () => crearSprite(['kkkkk', 'klllk', 'kkklk', '.klk.', 'klkkk', 'klllk', 'kkkkk']),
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
// criatura de respaldo (si la skin no carga): tira de 8 cuadros de 32×32 con el mismo orden que las skins
function criatura(id) {
  const h = hash(id), hue = h % 360, orejas = (h >>> 9) % 3;
  const base = `hsl(${hue} 62% 64%)`, osc = `hsl(${hue} 48% 30%)`, luz = `hsl(${(hue + 20) % 360} 80% 84%)`, medio = `hsl(${hue} 55% 52%)`;
  const strip = lienzo(256, 32), x = strip.getContext('2d');
  const INK = PAL.k, ROSA = PAL.i;
  const F = [
    { dy: 0, rx: 11, ry: 10, pI: [-6, 0], pD: [6, 0], br: 0 },
    { dy: 1, rx: 11, ry: 10, pI: [-6, 0], pD: [6, 0], br: 0, cerrados: 1 },
    { dy: 0, rx: 11, ry: 10, lean: 1, pI: [-3, 0], pD: [6, -3], br: 1 },
    { dy: -1, rx: 11, ry: 10, lean: 1, pI: [-1, -1], pD: [2, -1], br: 0 },
    { dy: 0, rx: 11, ry: 10, lean: 1, pI: [-6, -3], pD: [3, 0], br: 1 },
    { dy: -1, rx: 11, ry: 10, lean: 1, pI: [-1, -1], pD: [2, -1], br: 0 },
    { dy: -2, rx: 10, ry: 11, pI: [-4, -3], pD: [4, -3], br: 2, boca: 'o' },
    { dy: 1, rx: 12, ry: 9, pI: [-8, 0], pD: [8, 0], br: 3, boca: 'o' },
  ];
  F.forEach((f, n) => {
    x.save(); x.translate(n * 32, 0);
    const cx = 16, cy = 17 + f.dy, lean = f.lean || 0;
    [f.pI, f.pD].forEach(([dx, dy]) => { el(x, cx + dx + lean, 29.5 + dy, 5, 2.5, osc); el(x, cx + dx + lean, 29 + dy, 4, 1.8, medio); });
    if (orejas === 0) [-1, 1].forEach((s) => { el(x, cx + s * 8 + lean, cy - f.ry + 1, 4, 4, osc); el(x, cx + s * 8 + lean, cy - f.ry + 1.4, 2.8, 2.8, ROSA); });
    else if (orejas === 1) [-1, 1].forEach((s) => { for (let k = 0; k < 6; k++) { x.fillStyle = osc; x.fillRect(cx + s * 7 - 3 + lean, cy - f.ry - 4 + k, 6, 1); } x.fillStyle = base; x.fillRect(cx + s * 7 - 2 + lean, cy - f.ry - 2, 4, 3); });
    else { x.fillStyle = osc; x.fillRect(cx + lean - 1, cy - f.ry - 5, 2, 6); el(x, cx + lean, cy - f.ry - 5, 3, 3, osc); el(x, cx + lean, cy - f.ry - 5, 2, 2, PAL.y); }
    x.fillStyle = osc;
    if (f.br === 1) { x.fillRect(cx - f.rx - 1, cy + 2, 3, 3); x.fillRect(cx + f.rx - 1 + lean, cy, 3, 3); }
    if (f.br === 2) { x.fillRect(cx - f.rx - 2, cy - 5, 3, 4); x.fillRect(cx + f.rx, cy - 5, 3, 4); }
    if (f.br === 3) { x.fillRect(cx - f.rx - 2, cy + 4, 3, 4); x.fillRect(cx + f.rx, cy + 4, 3, 4); }
    el(x, cx + lean, cy, f.rx + 1, f.ry + 1, osc); el(x, cx + lean, cy, f.rx, f.ry, base);
    el(x, cx + lean, cy + 3, f.rx - 4, f.ry - 5, luz); el(x, cx + lean - 5, cy - 5, 2.2, 1.6, luz);
    const ex = cx + lean + (lean ? 1 : 0);
    x.fillStyle = INK;
    if (f.cerrados) { x.fillRect(ex - 6, cy - 2, 3, 1); x.fillRect(ex + 3, cy - 2, 3, 1); }
    else { x.fillRect(ex - 6, cy - 4, 3, f.boca ? 5 : 4); x.fillRect(ex + 3, cy - 4, 3, f.boca ? 5 : 4); x.fillStyle = PAL.w; x.fillRect(ex - 6, cy - 4, 1, 1); x.fillRect(ex + 3, cy - 4, 1, 1); }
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
    // el lado del cuadro es el alto de la imagen (32 o 64): hace falta al menos un cuadro cuadrado
    im.onload = () => fin(im.naturalHeight >= 8 && im.naturalWidth >= im.naturalHeight ? im : null); im.onerror = () => fin(null);
    setTimeout(() => fin(null), 4000);
    try { im.src = src; } catch (e) { fin(null); }
  });
}
// alfa binaria (pixel art nítido) + caja del personaje; devuelve null si no se puede leer
function analizar(c) {
  const w = c.width, h = c.height;
  try {
    const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, w, h), a = d.data;
    let n = 0, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4 + 3; if (a[k] < 128) { a[k] = 0; continue; }
      a[k] = 255; n++; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j;
    }
    x.putImageData(d, 0, 0);
    return { n, x0, y0, x1: x1 + 1, y1: y1 + 1 };
  } catch (e) { return null; }
}
// reduce un cuadro a la mitad conservando el contorno (para skins de 64 en juegos donde el JBuddy va chico)
function reducir(c) {
  const w = c.width, h = c.height, o = lienzo(w >> 1, h >> 1);
  try {
    const a = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, ox = o.getContext('2d'), od = ox.createImageData(w >> 1, h >> 1), b = od.data;
    const lum = (k) => a[k] * .3 + a[k + 1] * .59 + a[k + 2] * .11;
    for (let j = 0; j < h >> 1; j++) for (let i = 0; i < w >> 1; i++) {
      let cnt = 0, osc = -1, ol = 999, mejor = -1, mc = 0; const ks = [];
      for (let q = 0; q < 4; q++) { const k = ((j * 2 + (q >> 1)) * w + i * 2 + (q & 1)) * 4; if (a[k + 3] > 127) { cnt++; ks.push(k); const L = lum(k); if (L < ol) { ol = L; osc = k; } } }
      if (!cnt || (cnt === 1 && ol > 90)) continue;
      if (cnt < 4) mejor = osc; // borde de la silueta: se queda con el pixel más oscuro (el contorno)
      else { for (const k of ks) { let m = 0; for (const k2 of ks) if (a[k] === a[k2] && a[k + 1] === a[k2 + 1] && a[k + 2] === a[k2 + 2]) m++; if (m > mc || (m === mc && lum(k) < lum(mejor))) { mc = m; mejor = k; } } if (mc === 1) mejor = osc; }
      const z = (j * (w >> 1) + i) * 4; b[z] = a[mejor]; b[z + 1] = a[mejor + 1]; b[z + 2] = a[mejor + 2]; b[z + 3] = 255;
    }
    ox.putImageData(od, 0, 0);
  } catch (e) { o.getContext('2d').drawImage(c, 0, 0, w >> 1, h >> 1); }
  return o;
}
// respaldo de cada cuadro si viene vacío (en orden de preferencia)
const RESPALDO = [[1, 2, 3, 4, 5, 6, 7], [0, 2, 3, 4, 5, 6, 7], [4, 3, 5, 0, 1, 6, 7], [5, 2, 4, 0, 1, 6, 7], [2, 5, 3, 0, 1, 6, 7], [3, 4, 2, 0, 1, 6, 7], [0, 1, 3, 5, 2, 4, 7], [0, 1, 2, 3, 4, 5, 6]];
async function crearMascota(m) {
  let img = null;
  if (m && m.pixel) { try { img = await cargarImagen(new URL('../../' + m.pixel, import.meta.url).href); } catch (e) { img = null; } }
  const armar = (src, fs, n) => {
    const fr = [], info = [];
    for (let k = 0; k < 8; k++) {
      const c = lienzo(fs, fs); let a = null;
      if (k < n) { c.getContext('2d', { willReadFrequently: true }).drawImage(src, k * fs, 0, fs, fs, 0, 0, fs, fs); a = analizar(c); }
      fr.push(c); info.push(k < n ? (a || { n: fs * fs, x0: fs * .2, y0: fs * .15, x1: fs * .8, y1: fs }) : { n: 0 });
    }
    return { fr, info };
  };
  let fs = 32, propio = false, set = null;
  if (img) { fs = img.naturalHeight; const n = Math.min(8, Math.floor(img.naturalWidth / fs)); set = armar(img, fs, n); propio = true; }
  const valido = (i) => i.n >= Math.max(6, fs * fs * .012);
  if (!set || !set.info.some(valido)) { fs = 32; propio = false; set = armar(criatura((m && m.id) || 'x'), 32, 8); }
  const usar = []; // cuadro real que se usa para cada uno de los 8
  for (let k = 0; k < 8; k++) { if (valido(set.info[k])) usar.push(k); else { const r = RESPALDO[k].find((q) => valido(set.info[q])); usar.push(r === undefined ? set.info.findIndex(valido) : r); } }
  const vacios = usar.reduce((s, u, k) => s + (u !== k ? 1 : 0), 0);
  // medidas de la skin (en pixeles de la fuente): pies = el más bajo de los cuadros de piso, centro y cabeza del cuadro quieto
  const i0 = set.info[usar[0]]; let base = 0;
  for (const k of [0, 1, 2, 3, 4, 5]) base = Math.max(base, set.info[usar[k]].y1 || 0);
  const met = { fs, base: base || fs, cx: (i0.x0 + i0.x1) / 2, top: i0.y0, w: i0.x1 - i0.x0, h: (base || fs) - i0.y0 };
  const nat = usar.map((u) => set.fr[u]), natF = nat.map(espejo);
  let mitad = null, mitadF = null;
  if (fs >= 48) { mitad = nat.map(reducir); mitadF = mitad.map(espejo); }
  const cacheMed = new Map();
  const pet = {
    fs, propio, vacios, met, img: set.fr[0],
    // escala entera para un tamaño de celda buscado (en pixeles del juego): 32×2 o 64×1 para 64; 32×3 o 64×1 para 96
    medidas(talla) {
      let r = cacheMed.get(talla); if (r) return r;
      let k = 1, esc = Math.max(1, Math.floor(talla / fs + .3));
      if (fs * esc > talla * 1.5 && mitad) { k = .5; esc = Math.max(1, Math.floor(talla / (fs / 2) + .3)); }
      const e = esc * k;
      r = { esc, mitad: k < 1, fz: fs * k, celda: fs * e, cx: met.cx * k, base: met.base * k, top: met.top * k, w: Math.round(met.w * e), h: Math.round(met.h * e) };
      cacheMed.set(talla, r); return r;
    },
    // ancla: centro de los pies; sx/sy deformación (1 = normal); resp = pixeles que baja la parte de arriba (respiración)
    dibujar(ctx, f, x, by, flip, med, sx = 1, sy = 1, alpha = 1, resp = 0) {
      const set_ = med.mitad ? (flip ? mitadF : mitad) : (flip ? natF : nat), fr = set_[f] || set_[0], fz = med.fz, e = med.esc;
      const w = Math.max(1, Math.round(fz * e * sx)), h = Math.max(1, Math.round(fz * e * sy));
      const acx = flip ? fz - med.cx : med.cx, X = Math.round(x) - Math.round(acx * e * sx), Y = Math.round(by) - Math.round(med.base * e * sy);
      if (alpha < 1) ctx.globalAlpha = alpha;
      if (resp && sx === 1 && sy === 1) {
        const cut = Math.round(med.top + (med.base - med.top) * .56);
        ctx.drawImage(fr, 0, cut, fz, fz - cut, X, Y + cut * e, w, (fz - cut) * e);
        ctx.drawImage(fr, 0, 0, fz, cut, X, Y + resp, w, cut * e);
      } else ctx.drawImage(fr, 0, 0, fz, fz, X, Y, w, h);
      if (alpha < 1) ctx.globalAlpha = 1;
    },
  };
  return pet;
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
  festejo: [784, 988, 1175, 1568].map((f, i) => ({ f, t: i * .06, d: .09, tipo: 'triangle', v: .07 })),
  mareo: [{ f: 700, h: 300, d: .18, tipo: 'sine', v: .07 }, { f: 600, h: 250, t: .16, d: .2, tipo: 'sine', v: .06 }, { f: 500, h: 200, t: .32, d: .24, tipo: 'sine', v: .05 }],
  susto: [{ f: 900, h: 1500, d: .07, tipo: 'square', v: .05 }, { f: 1500, t: .07, d: .08, tipo: 'square', v: .04 }],
  triste: [{ f: 392, d: .18, tipo: 'triangle', v: .07 }, { f: 330, t: .18, d: .18, tipo: 'triangle', v: .07 }, { f: 262, t: .36, d: .34, tipo: 'triangle', v: .07 }],
  aterriza: [{ f: 140, h: 60, d: .08, tipo: 'sine', v: .1 }, { ruido: 1, d: .05, v: .025 }],
  carta: [{ f: 330, h: 520, d: .06, tipo: 'triangle', v: .08 }, { ruido: 1, d: .04, v: .02 }],
  asco: [{ f: 160, h: 120, d: .25, tipo: 'sawtooth', v: .05 }],
};

// ───────────────────────── el motor ─────────────────────────
const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'abajo', s: 'abajo', S: 'abajo', ' ': 'accion', Enter: 'accion' };
const X_HIT = { x: W - 30, y: 0, w: 30, h: 30 };
const B_SEGUIR = { x: 40, y: 196, w: 100, h: 26 }, B_SALIR = { x: 40, y: 232, w: 100, h: 26 }, B_LISTO = { x: 46, y: 306, w: 88, h: 26 };
const dentro = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
const CELDA = 12, CC = Math.ceil(W / CELDA), CF = Math.ceil(H / CELDA);
const ORDEN = (() => { const a = new Float32Array(CC * CF); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let j = 0; j < CF; j++) for (let i = 0; i < CC; i++) a[j * CC + i] = ((i / CC + j / CF) / 2) * .62 + r() * .3; return a; })();
const _discos = {}, _elipses = {};
const MAXP = 360, MAXF = 24, MAXR = 14, MAXPOLVO = 64, T_CUENTA = .62;
const CALIF = [['¡A PRACTICAR!', 'm', 'p'], ['¡BIEN!', 's', 'b'], ['¡MUY BIEN!', 'n', 'f'], ['¡GENIAL!', 'y', 'o']];

export async function ejecutar({ contenedor, mascota = {}, sonido = true }, def) {
  let luzC = null;
  const pet = await crearMascota(mascota);
  return new Promise((resolver) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.style.cssText = 'display:block;flex:none;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#2a1f3d;';
    const cssPrevio = contenedor.style.cssText;
    contenedor.style.cssText = cssPrevio + ';display:flex;align-items:center;justify-content:center;background:#1a1230;overflow:hidden;';
    contenedor.replaceChildren(cv);
    // la escala: entera (cada pixel del juego, un número entero de pixeles de pantalla) si así casi llena la pantalla; si
    // no, la que la llena justo —con pixelated se ve igual de nítido—, para que en celus de densidad rara no quede el juego
    // al 70 % con bandas alrededor. Se vuelve a medir si cambia el tamaño del contenedor (al abrirse puede medir 0)
    function acomodar() {
      const dpr = window.devicePixelRatio || 1, cw = contenedor.clientWidth || innerWidth || 390, ch = contenedor.clientHeight || innerHeight || 844;
      const f = Math.min(cw * dpr / W, ch * dpr / H), e = Math.floor(f + 1e-6);
      const s = (e >= 1 && e / f >= 0.94 ? e : f) / dpr;
      cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
    }
    acomodar(); window.addEventListener('resize', acomodar);
    const obsTam = typeof ResizeObserver === 'function' ? new ResizeObserver(() => acomodar()) : null; if (obsTam) obsTam.observe(contenedor);
    const ctx = cv.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;

    const clave = 'jbuddys_mejor_' + def.id;
    let mejor = 0; try { mejor = +localStorage.getItem(clave) || 0; } catch (e) { /* sin storage */ }

    let estado = 'inicio', reloj = 0, finT = 0, cerrado = false, raf = 0, acc = 0, ultimo = 0, juego = null, finMostrado = 0, nuevoRecord = false;
    let cuentaT = 0, salT = 0, puntosSalida = 0, estrellasN = 0, finEv = 0, plataFin = 0, monedaTic = 0, frenarT = 0, flashA = 0, flashC = '#ffffff', bump = 0, ptsPrev = 0, inicioN = -1, pausaT = 0;
    const banner = { on: false, txt: '', c: 'y', t: 0, y: 84 };
    // pools fijos: nada se crea durante el juego
    const partic = Array.from({ length: MAXP }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, vida: 1, t: 0, c: '#fff', s: 1, g: 0, f: 0 }));
    const flotan = Array.from({ length: MAXF }, () => ({ on: false, txt: '', x: 0, y: 0, c: 'y', t: 0, e: 1 }));
    const anillos = Array.from({ length: MAXR }, () => ({ on: false, x: 0, y: 0, r: 10, t: 0, d: .35, c: '#fff' }));
    const polvos = Array.from({ length: MAXPOLVO }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, vida: .4, r0: 1, r1: 3, c: '#fff', c2: '#ccc' }));
    let curP = 0, curF = 0, curR = 0, curPo = 0;
    let tembM = 0, tembT = 0, ox = 0, oy = 0;
    const ambs = [], actores = [];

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
    const col = (c) => PAL[c] || c;
    function elipseSpr(rx, ry) {
      const k = rx + '_' + ry; let s = _elipses[k];
      if (!s) { s = _elipses[k] = lienzo(2 * rx + 3, 2 * ry + 3); el(s.getContext('2d'), rx + 1.5, ry + 1.5, rx, ry, PAL.k); }
      return s;
    }
    const M = {
      ctx, W, H, DT, pet, mascota, sfx, PAL, spr, crearSprite, icono, pezSprite, mezcla, lienzo, espejo,
      ambiente: adorno.ambiente, nubeSprite: adorno.nubeSprite, vineta: adorno.vineta, aspas: adorno.aspas, estrellaSprite: adorno.estrellaSprite,
      // dibuja las aspas de un molino (cuadros de M.aspas) girando a 'vel' rad/s
      dibAspas(fr, cx, cy, t, vel = 1.2) { const F = fr.length, k = ((t * vel) % (Math.PI / 2)) / (Math.PI / 2); ctx.drawImage(fr[Math.floor(k * F) % F], Math.round(cx) - fr.len - 1, Math.round(cy) - fr.len - 1); },
      puntos: 0, teclas: { izq: false, der: false, arr: false, abajo: false, accion: false },
      ptr: { abajo: false, x: W / 2, y: H / 2, x0: 0, y0: 0 },
      get reloj() { return reloj; }, get t() { return tJuego; }, get estado() { return estado; }, get mejor() { return mejor; },
      // el juego dibuja a su JBuddy sólo mientras se juega (en el inicio y el resultado lo muestra el motor en grande)
      get petEnJuego() { return estado === 'jugando' || estado === 'cuenta' || estado === 'pausa' || (estado === 'fin' && finT < .5); },
      get conHud() { return estado === 'jugando' || estado === 'cuenta' || estado === 'pausa' || (estado === 'fin' && finT < .5); },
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
        r = Math.round(r); const cc = PAL[c] || c; if (r < 1) { ctx.fillStyle = cc; ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1); return; }
        const k = r + cc; let s = _discos[k];
        if (!s) { s = _discos[k] = lienzo(2 * r + 3, 2 * r + 3); el(s.getContext('2d'), r + 1, r + 1, r, r, cc); }
        ctx.drawImage(s, Math.round(cx) - r - 1, Math.round(cy) - r - 1);
      },
      // sombra elíptica suave sobre el piso (centro x, línea del piso y)
      sombraE(cx, y, rx, a = .3) { rx = Math.max(2, Math.round(rx)); const ry = Math.max(1, Math.round(rx * .3)), s = elipseSpr(rx, ry); ctx.globalAlpha = a; ctx.drawImage(s, Math.round(cx) - rx - 1, Math.round(y) - ry - 1); ctx.globalAlpha = 1; },
      linea(x0, y0, x1, y1, c) {
        ctx.fillStyle = PAL[c] || c; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
        for (let n = 0; n < 600; n++) { ctx.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
      },
      // imagen con esquina sup-izq (x,y); centrada con dibC
      dib(img, x, y, esc = 1, flip = false, alpha = 1) {
        if (alpha < 1) ctx.globalAlpha = alpha;
        if (flip) { ctx.save(); ctx.translate(Math.round(x) + img.width * esc, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, img.width * esc, img.height * esc); ctx.restore(); }
        else ctx.drawImage(img, Math.round(x), Math.round(y), img.width * esc, img.height * esc);
        if (alpha < 1) ctx.globalAlpha = 1;
      },
      dibC(img, cx, cy, esc = 1, flip = false, alpha = 1) { M.dib(img, Math.round(cx - img.width * esc / 2), Math.round(cy - img.height * esc / 2), esc, flip, alpha); },
      // imagen deformada (squash & stretch) con ancla centro-abajo
      dibSS(img, cx, by, sx = 1, sy = 1, alpha = 1) {
        const w = Math.max(1, Math.round(img.width * sx)), h = Math.max(1, Math.round(img.height * sy));
        if (alpha < 1) ctx.globalAlpha = alpha; ctx.drawImage(img, Math.round(cx) - (w >> 1), Math.round(by) - h, w, h); if (alpha < 1) ctx.globalAlpha = 1;
      },
      // capa que se repite en horizontal (parallax): img ancha, desplazamiento off en pixeles
      capaH(img, off, y = 0) { const tw = img.width, x = -(((Math.floor(off) % tw) + tw) % tw); for (let k = x; k < W; k += tw) ctx.drawImage(img, k, y); },
      // (los textos pasan por el traductor; si el idioma tiene letras que la fuente 5×7 no tiene —ruso, árabe, japonés…— se
      // escriben con la letra del sistema en el mismo tamaño, sin suavizar)
      ancho: (s, esc = 1) => { const u = pxTexto(s); if (pxRaro(u)) { ctx.font = pxFuente(esc); return Math.ceil(ctx.measureText(u).width); } return u.length * 6 * esc - esc; },
      // texto: o = { esc, color, alinear:'centro'|'der', sombra:false|color, borde:color, grad:color }
      texto(s, x, y, o = {}) {
        const esc = o.esc || 1, cc = col(o.color || 'w'); s = pxTexto(s);
        if (pxRaro(s)) { // la letra del sistema, con el mismo borde y sombra
          ctx.font = pxFuente(esc); ctx.textBaseline = 'middle'; const w2 = ctx.measureText(s).width;
          if (o.alinear === 'centro') x -= w2 / 2; else if (o.alinear === 'der') x -= w2;
          x = Math.round(x); const yy = Math.round(y) + Math.round(3.5 * esc) - 4 * esc + Math.round(3.5 * esc);
          if (o.borde || o.sombra !== false) { ctx.fillStyle = col(o.sombra || o.borde || 'k'); ctx.fillText(s, x + esc, yy + esc); }
          if (o.borde) { ctx.strokeStyle = col(o.borde); ctx.lineWidth = Math.max(1, esc); ctx.lineJoin = 'round'; ctx.strokeText(s, x, yy); }
          ctx.fillStyle = cc; ctx.fillText(s, x, yy); ctx.textBaseline = 'alphabetic'; return;
        }
        const w = s.length * 6 * esc - esc; if (o.alinear === 'centro') x -= w / 2; else if (o.alinear === 'der') x -= w;
        x = Math.round(x); y = Math.round(y);
        const pasar = (a, dx, dy) => { for (let i = 0; i < s.length; i++) { const k = INDICE[s[i]]; if (k !== undefined) ctx.drawImage(a, k * FCW, 0, FCW, FCH, x + dx + i * 6 * esc - esc, y + dy - 4 * esc, FCW * esc, FCH * esc); } };
        if (o.borde) { if (o.sombra) pasar(atlasDe(col(o.sombra), col(o.sombra)), esc, esc); pasar(atlasDe(cc, col(o.borde), o.grad ? col(o.grad) : ''), 0, 0); return; }
        if (o.sombra !== false) pasar(atlasDe(col(o.sombra || 'k')), esc, esc);
        pasar(atlasDe(cc, '', o.grad ? col(o.grad) : ''), 0, 0);
      },
      parrafo(s, cx, y, maxW = 160, o = {}) {
        const esc = o.esc || 1, txt = tr(String(s)), cjk = !/\s/.test(txt.trim()) && M.ancho(txt, esc) > maxW, pal = cjk ? [...txt] : txt.split(' '), lineas = []; let l = '';
        sinTr++;
        try {
          for (const p of pal) { const t = l ? l + (cjk ? '' : ' ') + p : p; if (M.ancho(t, esc) > maxW && l) { lineas.push(l); l = p; } else l = t; }
          if (l) lineas.push(l);
          const al = o.alinear || 'centro';
          lineas.forEach((ln, i) => M.texto(ln, cx, y + i * (8 * esc + 3), { ...o, alinear: al }));
        } finally { sinTr--; }
        return lineas.length * (8 * esc + 3);
      },
      lineasDe(s, maxW = 160, esc = 1) { const txt = tr(String(s)), cjk = !/\s/.test(txt.trim()), pal = cjk ? [...txt] : txt.split(' '); let l = '', n = 0; sinTr++; try { for (const p of pal) { const t = l ? l + (cjk ? '' : ' ') + p : p; if (M.ancho(t, esc) > maxW && l) { n++; l = p; } else l = t; } } finally { sinTr--; } return n + (l ? 1 : 0); },
      corazones(n, max, x, y) {
        for (let i = 0; i < max; i++) { const lleno = i < n, k = lleno && n <= 1 ? Math.round(Math.abs(Math.sin(reloj * 7))) : 0; ctx.drawImage(spr(lleno ? 'corazonCh' : 'corazonVacio'), Math.round(x + i * 11), Math.round(y - k)); }
      },
      moneda(cx, cy, t = reloj) {
        const rx = [4, 3, 1, 3][Math.floor(t * 7) & 3];
        el(ctx, cx, cy, rx + 1, 5.2, PAL.k); el(ctx, cx, cy, rx, 4.2, PAL.y);
        if (rx > 1) { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx) + Math.min(rx - 1, 1), Math.round(cy) - 2, 1, 4); ctx.fillStyle = PAL.c; ctx.fillRect(Math.round(cx) - rx + 1, Math.round(cy) - 3, 1, 1); }
        else { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx), Math.round(cy) - 3, 1, 6); }
      },
      placa(x, y, w, h, a = .4) { ctx.globalAlpha = a; ctx.fillStyle = PAL.k; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1; },
      // panel de HUD: contorno oscuro con esquinas cortadas, cuerpo con luz arriba y sombra abajo
      panel(x, y, w, h, a = .86, tono = 'p') {
        x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
        ctx.fillStyle = PAL.k; ctx.fillRect(x + 1, y, w - 2, h + 1); ctx.fillRect(x, y + 1, w, h - 1);
        ctx.globalAlpha = a; ctx.fillStyle = PAL[tono] || tono; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = tono === 'p' ? PAL.m : mezcla(tono, 'w', .35); ctx.fillRect(x + 2, y + 1, w - 4, 1);
        ctx.fillStyle = tono === 'p' ? '#3a2952' : mezcla(tono, 'k', .35); ctx.fillRect(x + 2, y + h - 2, w - 4, 1); ctx.globalAlpha = 1;
      },
      oscurecer(a = .5, c = PAL.k) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; },
      sombra(cx, y, w = 14, a = .3) { M.sombraE(cx, y + 1, w / 2, a); },
      estrellaPx(cx, cy, r = 6, c = 'y', borde = 'k', esc = 1) { const im = adorno.estrellaSprite(r, c, borde); M.dib(im, cx - im.width * esc / 2, cy - im.height * esc / 2, esc); },
      // puntaje con rebote cuando cambia
      puntaje(x, y, esc = 2, color = 'w') {
        if (M.puntos !== ptsPrev) { if (M.puntos > ptsPrev) bump = .22; ptsPrev = M.puntos; }
        M.texto(M.puntos, x, y - (bump > 0 ? Math.round(Math.sin(bump / .22 * Math.PI) * 3) : 0), { esc, color: bump > .1 ? 'y' : color, borde: 'k' });
      },
      // ── HUD estándar ──
      // puntos: panel arriba a la izquierda con estrella
      hudPuntos(x = 3, y = 3, w = 76) { M.panel(x, y, w, 21); M.estrellaPx(x + 10, y + 10, 5, 'y', 'k'); M.puntaje(x + 20, y + 4, 2); },
      // tiempo: panel arriba a la derecha (al lado del botón de pausa) con reloj, número y barrita
      hudTiempo(seg, dur, alerta = 10) {
        const x = W - 64, y = 3, bajo = seg < alerta, par = bajo && Math.floor(reloj * 4) % 2, sac = bajo ? Math.round(Math.sin(reloj * 40) * (seg < 4 ? 1 : 0)) : 0;
        M.panel(x + sac, y, 42, 21, .86, bajo && par ? 'R' : 'p');
        M.dib(spr('reloj'), x + 3 + sac, y + 3);
        M.texto(Math.ceil(Math.max(0, seg)), x + 39 + sac, y + 3, { esc: 2, alinear: 'der', color: bajo ? (par ? 'w' : 'r') : seg < alerta * 2 ? 'o' : 'y', borde: 'k' });
        const fr = Math.max(0, Math.min(1, seg / dur)), bw = 36; M.rect(x + 3 + sac, y + 17, bw, 2, 'k'); M.rect(x + 3 + sac, y + 17, Math.round(bw * fr), 2, bajo ? 'r' : seg < alerta * 2 ? 'o' : 'f');
      },
      // chip chico: ícono + texto
      hudChip(x, y, ic, txt, color = 'y', alinear = 'izq') {
        const tw = M.ancho(txt), iw = ic ? (ic === 'moneda' ? 9 : ic.width + 2) : 0, w = tw + iw + 8; if (alinear === 'der') x -= w;
        M.panel(x, y, w, 13);
        if (ic === 'moneda') M.moneda(x + 7, y + 6); else if (ic) M.dib(ic, x + 3, y + Math.round((13 - ic.height) / 2));
        M.texto(txt, x + 4 + iw, y + 3, { color }); return w;
      },
      barra(x, y, w, h, fr, c = 'f') { M.rect(x, y, w, h, 'k'); M.rect(x + 1, y + 1, w - 2, h - 2, '#3a2952'); const q = Math.round((w - 2) * Math.max(0, Math.min(1, fr))); if (q > 0) { M.rect(x + 1, y + 1, q, h - 2, c); M.rect(x + 1, y + 1, q, 1, mezcla(c, 'w', .45)); } },
      chispas(x, y, color, n = 8, o = {}) {
        for (let i = 0; i < n; i++) {
          const p = partic[curP]; curP = (curP + 1) % MAXP;
          const a = o.ang !== undefined ? o.ang + (Math.random() - .5) * (o.abre || 1.2) : Math.random() * 6.283, v = (o.vel || 60) * (.4 + Math.random() * .8);
          const cc = Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color;
          p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - (o.arriba || 0); p.vida = (o.vida || .5) * (.6 + Math.random() * .6); p.t = 0;
          p.c = PAL[cc] || cc; p.s = o.tam || (Math.random() < .5 ? 2 : 1); p.g = o.grav === undefined ? 140 : o.grav; p.f = o.forma === 'cruz' ? 1 : 0;
        }
      },
      // nubecitas de polvo (al correr, saltar o caer): crecen, suben un poco y se desvanecen
      polvo(x, y, n = 3, o = {}) {
        const c1 = col(o.col || 'w'), c2 = col(o.col2 || mezcla(o.col || 'w', 'k', .25)), dir = o.dir || 0;
        for (let i = 0; i < n; i++) {
          const p = polvos[curPo]; curPo = (curPo + 1) % MAXPOLVO;
          const ab = o.abre === undefined ? 1 : o.abre, v = (o.vel || 26) * (.5 + Math.random() * .7);
          const a = dir ? (dir > 0 ? 0 : Math.PI) + (Math.random() - .5) * ab - .35 * Math.sign(dir) * 0 : (i % 2 ? 0 : Math.PI) + (Math.random() - .5) * ab;
          p.on = true; p.x = x + (Math.random() - .5) * 4; p.y = y; p.vx = Math.cos(a) * v; p.vy = -Math.abs(Math.sin(a)) * v * .4 - 4 - Math.random() * 6; p.t = 0; p.vida = (o.vida || .42) * (.75 + Math.random() * .5);
          p.r0 = o.r0 || 1; p.r1 = (o.r1 || 3) + Math.round(Math.random()); p.c = c1; p.c2 = c2;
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
      actor: (talla = 64) => crearActor(talla, false),
      terminar() {
        if (estado !== 'jugando') return;
        estado = 'fin'; finT = 0; finMostrado = 0; finEv = 0; monedaTic = 0;
        nuevoRecord = M.puntos > mejor && M.puntos > 0;
        if (nuevoRecord) { mejor = M.puntos; try { localStorage.setItem(clave, String(mejor)); } catch (e) { /* ok */ } }
        plataFin = Math.max(0, Math.min(60, Math.round(def.plata(M.puntos))));
        const m = def.metas; // puntos para 1, 2 y 3 estrellas (si el juego no los define, se deducen de la plata)
        estrellasN = M.puntos <= 0 ? 0 : m ? (M.puntos >= m[2] ? 3 : M.puntos >= m[1] ? 2 : M.puntos >= m[0] ? 1 : 0) : (plataFin >= 28 ? 3 : plataFin >= 14 ? 2 : plataFin >= 4 ? 1 : 0);
        aFin.flip = false; aFin.modo = 'quieto'; aFin.hop = 0; aFin.hopV = 0;
      },
      // para pruebas: avanza n segundos de simulación sin esperar
      avanzar(seg) { const n = Math.round(seg * 60); for (let i = 0; i < n; i++) paso(); dibujar(); },
    };
    let tJuego = 0;
    const vig = M.vineta();

    // ───────── actor: el JBuddy animado ─────────
    // modo: 'quieto' | 'corre' | 'aire' | 'agachado'; reacciones: festejo, mareo, susto, triste, asco, comer, amor, aterriza
    function crearActor(talla, delMotor) {
      const med = pet.medidas(talla), grande = med.h >= 58;
      const A = {
        talla, med, delMotor, modo: 'quieto', flip: false, vy: 0, ritmo: 1, t: Math.random() * 3, ciclo: 0,
        parpT: .8 + Math.random() * 2, parp: 0, parp2: 0, sq: { sx: 1, sy: 1, vx: 0, vy: 0 },
        reac: '', reacT: 0, reacD: 0, emo: '', emoT: 0, emoD: 0, techo: -999, hop: 0, hopV: 0, hopN: 0, ux: 0, uy: 0, polvoCol: 'w', polvoCol2: '', grav: 900,
        // estado calculado en cuadro()
        f: 0, ox: 0, oy: 0, ssx: 1, ssy: 1, resp: 0,
        golpe(sx, sy) { A.sq.sx = sx; A.sq.sy = sy; A.sq.vx = A.sq.vy = 0; },
        saltito(alto = .35) { A.hopV = -Math.sqrt(2 * A.grav * Math.min(med.h * alto, 22)); if (A.hop <= 0) A.hop = .01; A.golpe(.84, 1.2); },
        reaccion(tipo, dur) {
          const D = { festejo: .95, mareo: 1.1, susto: .6, triste: 1.3, asco: .8, comer: .28, amor: 1, aterriza: .14 };
          A.reac = tipo; A.reacT = 0; A.reacD = dur || D[tipo] || .8; A.hopN = 0;
          if (tipo === 'festejo') { A.saltito(.32); A.emote(Math.random() < .5 ? 'nota' : 'corazon', A.reacD); }
          else if (tipo === 'susto') { A.saltito(.22); A.golpe(.78, 1.28); A.emote('exclama', A.reacD + .1); }
          else if (tipo === 'mareo') { A.golpe(1.3, .72); A.emo = ''; }
          else if (tipo === 'triste') { A.golpe(1.12, .86); A.emote('gota', A.reacD); }
          else if (tipo === 'asco') { A.golpe(1.18, .84); A.emote('burbujaAsco', A.reacD); }
          else if (tipo === 'comer') A.golpe(1.22, .8);
          else if (tipo === 'amor') { A.golpe(1.1, .92); A.emote('corazon', A.reacD); }
          else if (tipo === 'aterriza') A.golpe(1.3, .7);
        },
        emote(tipo, dur = .9) { A.emo = tipo; A.emoT = 0; A.emoD = dur; },
        paso(dt) {
          A.t += dt; const s = A.sq;
          s.vx += ((1 - s.sx) * 520 - s.vx * 15) * dt; s.vy += ((1 - s.sy) * 520 - s.vy * 15) * dt; s.sx += s.vx * dt; s.sy += s.vy * dt;
          if (Math.abs(s.sx - 1) < .004 && Math.abs(s.vx) < .05) { s.sx = 1; s.vx = 0; } if (Math.abs(s.sy - 1) < .004 && Math.abs(s.vy) < .05) { s.sy = 1; s.vy = 0; }
          if (A.modo === 'corre') A.ciclo += dt * 11 * A.ritmo; else A.ciclo = 0;
          // parpadeo (a veces doble)
          if (A.parp > 0) A.parp -= dt;
          else if (A.parp2 > 0) { A.parp2 -= dt; if (A.parp2 <= 0) A.parp = .09; }
          else { A.parpT -= dt; if (A.parpT <= 0) { A.parp = .1; A.parpT = 2 + Math.random() * 2.6; if (Math.random() < .25) A.parp2 = .2; } }
          // saltito propio (festejo, susto)
          if (A.hop > 0 || A.hopV < 0) {
            A.hopV += A.grav * dt; A.hop -= A.hopV * dt;
            if (A.hop <= 0) {
              A.hop = 0; A.hopV = 0; A.golpe(1.26, .76);
              if (A.reac === 'festejo' && A.reacT < A.reacD - .3) A.saltito(.26);
              if (A.ux) M.polvo(A.ux, A.uy, 2, { col: A.polvoCol, col2: A.polvoCol2 || undefined, vel: 18, r1: grande ? 4 : 3 });
            }
          }
          if (A.reac) { A.reacT += dt; if (A.reacT >= A.reacD) { A.reac = ''; } }
          if (A.emo) { A.emoT += dt; if (A.emoT >= A.emoD) A.emo = ''; }
        },
        // decide cuadro y deformación para este instante
        cuadro() {
          let f = 0, ox = 0, oy = 0, sx = 1, sy = 1, resp = 0; const r = A.reac, t = A.t, e = med.esc * (med.mitad ? .5 : 1);
          if (A.modo === 'corre') f = 2 + (Math.floor(A.ciclo) & 3);
          else if (A.modo === 'aire') f = 6;
          else if (A.modo === 'agachado') f = 7;
          else { f = A.parp > 0 ? 1 : 0; resp = Math.sin(t * 2.4) > .35 && !A.parp ? Math.max(1, Math.round(e)) : 0; }
          if (r === 'mareo') { f = 1; ox = Math.round(Math.sin(t * 9) * Math.max(1, e)); sx = 1 + Math.sin(t * 13) * .05; sy = 2 - sx; resp = 0; }
          else if (r === 'susto') { if (A.hop > 0) f = 6; ox = (Math.floor(t * 30) & 1) ? 1 : -1; resp = 0; }
          else if (r === 'triste') { f = 1; sy = .94; sx = 1.04; resp = 0; }
          else if (r === 'asco') { f = 1; ox = (Math.floor(t * 24) & 1) ? 1 : 0; resp = 0; }
          else if (r === 'comer') { if (A.reacT < .16) f = 1; resp = 0; }
          else if (r === 'aterriza') { f = 7; resp = 0; }
          else if (r === 'festejo' || r === 'amor') { if (A.hop > 0) f = 6; else if (A.modo === 'quieto') f = 1; resp = 0; }
          else if (A.hop > 0 && A.modo === 'quieto') f = 6;
          let ssx = sx * A.sq.sx, ssy = sy * A.sq.sy; if (Math.abs(ssx - 1) < .02) ssx = 1; if (Math.abs(ssy - 1) < .02) ssy = 1;
          A.f = f; A.ox = ox; A.oy = oy - Math.round(A.hop); A.ssx = ssx; A.ssy = ssy; A.resp = ssx === 1 && ssy === 1 ? resp : 0;
        },
        // sombra en el piso: se achica cuando el JBuddy está en el aire
        sombra(c, x, suelo, alto = 0, a = .32) {
          const k = Math.max(.35, 1 - (alto + A.hop) / (med.h * 2.6)); M.sombraE(x, suelo, med.w * .46 * k * (A.ssx > 1 ? A.ssx : 1), a * k);
        },
        // x = centro, by = línea de los pies; o = { alpha, sx, sy, efectos:false }
        dibujar(c, x, by, o) {
          A.cuadro(); A.ux = x; A.uy = by;
          const sx = o && o.sx ? o.sx : 1, sy = o && o.sy ? o.sy : 1, alpha = o && o.alpha !== undefined ? o.alpha : 1, flip = o && o.flip !== undefined ? o.flip : A.flip;
          const SX = A.ssx * sx, SY = A.ssy * sy;
          pet.dibujar(c, A.f, x + A.ox, by + A.oy, flip, med, Math.abs(SX - 1) < .02 ? 1 : SX, Math.abs(SY - 1) < .02 ? 1 : SY, alpha, (SX === 1 || Math.abs(SX - 1) < .02) && (SY === 1 || Math.abs(SY - 1) < .02) ? A.resp : 0);
          if (o && o.efectos === false) return;
          A.efectos(c, x, by + A.oy - Math.round(med.h * SY), flip);
        },
        // emotes y estrellitas sobre la cabeza (yc = punta de la cabeza)
        efectos(c, x, yc, flip) {
          const es = grande ? 2 : 1, t = A.t;
          if (A.reac === 'mareo') {
            const im = spr('estrellita'), rx = Math.max(8, med.w * .42), q = Math.min(1, A.reacT / .12);
            for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.094, px = x + Math.cos(a) * rx * q, py = yc + 2 + Math.sin(a) * rx * .22; M.dib(im, Math.round(px - im.width * es / 2), Math.round(py - im.height * es / 2), es); }
          }
          if (A.emo) {
            const im = spr(A.emo), k = A.emoT, pop = k < .1 ? 1 - k / .1 : 0, sal = Math.round(pop * 4 * es), fl = Math.round(Math.sin(t * 6) * es);
            const dx = Math.round(med.w * .32) * (flip ? -1 : 1), a = k > A.emoD - .15 ? (A.emoD - k) / .15 : 1;
            if (A.emo === 'burbujaAsco') { for (let i = 0; i < 3; i++) { const q = (k * 1.6 + i * .33) % 1; M.dib(im, Math.round(x + dx - 4 + i * 4 * es), Math.round(yc - 4 - q * 12 * es), es, false, a * (1 - q)); } return; }
            if (A.emo === 'gota') { M.dib(im, Math.round(x - dx - im.width * es / 2), Math.round(yc + 2 + Math.min(6, k * 10) * es), es, false, a); return; }
            let ex = x + dx - im.width * es / 2, ey = yc - im.height * es - 2 - sal + fl;
            if (ey < A.techo) { ex = x + (flip ? -1 : 1) * (med.w * .5 + 2) - (flip ? im.width * es : 0); ey = Math.max(A.techo, yc + 2 - sal + fl); } // sin lugar arriba: al costado de la cabeza
            M.dib(im, Math.round(ex), Math.round(ey), es, false, a);
          }
        },
      };
      actores.push(A);
      return A;
    }
    const aMotor = crearActor(96, true), aFin = aMotor, aPausa = crearActor(64, true);

    function cerrar(puntos) {
      if (cerrado) return; cerrado = true;
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('contextmenu', noCtx);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', acomodar); if (obsTam) obsTam.disconnect();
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
    function pausar() { estado = 'pausa'; pausaT = 0; soltarTodo(); }
    function onDown(e) {
      e.preventDefault(); audioInit();
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
      const [x, y] = pos(e); const P = M.ptr; P.abajo = true; P.x = P.x0 = sx = x; P.y = P.y0 = sy = y; ignorar = false;
      if (estado === 'sale' || estado === 'cuenta') { ignorar = true; return; }
      if (estado === 'inicio') { ignorar = true; if (dentro(X_HIT, x, y)) return salir(0); if (reloj > .45) empezar(); return; }
      if (estado === 'pausa') { ignorar = true; if (dentro(B_SEGUIR, x, y)) { estado = 'jugando'; M.sfx('clic'); } else if (dentro(B_SALIR, x, y)) salir(M.puntos); return; }
      if (estado === 'fin') { ignorar = true; if (finMostrado >= 1 && dentro(B_LISTO, x, y)) { M.sfx('clic'); salir(M.puntos); } return; }
      if (dentro(X_HIT, x, y)) { ignorar = true; M.sfx('clic'); pausar(); return; }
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
      if (e.key === 'Escape') { if (estado === 'jugando') pausar(); else if (estado === 'pausa') estado = 'jugando'; return; }
      const k = TECLAS[e.key]; if (!k) return; e.preventDefault(); audioInit();
      if (estado === 'inicio') { if (reloj > .45 && (k === 'accion')) empezar(); return; }
      if (estado === 'cuenta') return;
      if (estado === 'pausa') { if (k === 'accion') estado = 'jugando'; return; }
      if (estado === 'fin') { if (k === 'accion' && finMostrado >= 1) salir(M.puntos); return; }
      if (e.repeat || M.teclas[k]) return; M.teclas[k] = true; if (juego.tecla) juego.tecla(k, true);
    }
    function onKeyUp(e) { const k = TECLAS[e.key]; if (!k) return; if (M.teclas[k]) { M.teclas[k] = false; if (estado === 'jugando' && juego.tecla) juego.tecla(k, false); } }
    function onBlur() { if (estado === 'jugando') pausar(); }
    function onVis() { if (document.hidden) onBlur(); }
    const noCtx = (e) => e.preventDefault();
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp); cv.addEventListener('contextmenu', noCtx);
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);

    // ── bucle ──
    let finReac = 0;
    function paso() {
      reloj += DT;
      if (estado !== 'pausa') for (let i = 0; i < ambs.length; i++) ambs[i].actualizar(DT);
      for (let i = 0; i < actores.length; i++) { const a = actores[i]; if (estado !== 'pausa' || a.delMotor) a.paso(DT); }
      if (bump > 0) bump -= DT;
      if (estado === 'jugando') {
        if (frenarT > 0) frenarT -= DT; else { tJuego += DT; juego.actualizar(DT); }
      } else if (estado === 'inicio') {
        // el JBuddy espera: a veces da un saltito de ganas y mira para los costados
        if (reloj > 1 && Math.floor(reloj / 2.6) !== inicioN) { inicioN = Math.floor(reloj / 2.6); const q = inicioN % 3; if (q === 0) aMotor.reaccion('festejo', .5); else if (q === 1) aMotor.flip = !aMotor.flip; else aMotor.saltito(.2); }
      } else if (estado === 'cuenta') {
        cuentaT += DT; const n = Math.floor(cuentaT / T_CUENTA);
        if (n !== inicioN && n <= 3) { inicioN = n; M.sfx(n < 3 ? 'cuenta' : 'ya', n < 3 ? 1 + n * .12 : 1); if (n === 3) M.flash('#ffffff', .35); }
        if (cuentaT >= T_CUENTA * 3 + .5) { estado = 'jugando'; tJuego = 0; if (juego.empezo) juego.empezo(); }
      } else if (estado === 'pausa') {
        pausaT += DT; if (!aPausa.emo) aPausa.emote('zeta', 1.4);
      } else if (estado === 'fin') {
        finT += DT; finMostrado = Math.min(1, Math.max(0, (finT - 1.2) / .3));
        // secuencia: entra el JBuddy, la tarjeta, las estrellas una a una, la plata contando, festejo
        if (finT > .55 && finT < .55 + DT * 1.5) { aFin.hop = 40; aFin.hopV = 0; }
        if (finT > 1.0 + finEv * .42 && finEv < estrellasN) { finEv++; sfx('estrella', .85 + finEv * .18); const ex = W / 2 + (finEv - 2) * 32; M.chispas(ex, 210, ['y', 'c', 'w'], 10, { vel: 70, forma: 'cruz' }); M.anillo(ex, 210, 'y', 16, .3); if (finEv === 3) { M.flash('#fff1d6', .4); sfx('ganar'); } }
        if (finT > .85 && finT < .85 + DT * 1.5 && (nuevoRecord || estrellasN === 3)) M.confeti(46);
        if ((nuevoRecord || estrellasN === 3) && finT > 1.2 && Math.random() < .12) M.confeti(2);
        if (finT > 1.1 && finT < 2.1) { const q = Math.round(plataFin * Math.min(1, (finT - 1.1) / .9)); if (q !== monedaTic) { monedaTic = q; if (q % 2 === 0) sfx('tic', 1.4); } }
        // reacción del JBuddy según cómo le fue
        if (finT > 1.3 && finT >= finReac) {
          if (estrellasN >= 2) { aFin.reaccion('festejo', estrellasN === 3 ? .9 : .7); if (finT < 1.4) sfx('festejo'); finReac = finT + (estrellasN === 3 ? 1.0 : 1.6); }
          else if (estrellasN === 1) { aFin.reaccion('amor', .9); finReac = finT + 2.4; }
          else { aFin.reaccion('triste', 1.6); if (finT < 1.4) sfx('triste'); finReac = finT + 2.2; }
        }
      } else if (estado === 'sale') {
        salT += DT; if (salT >= .5) cerrar(puntosSalida);
      }
      for (let i = 0; i < MAXP; i++) { const p = partic[i]; if (!p.on) continue; p.t += DT; if (p.t >= p.vida) { p.on = false; continue; } p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; }
      for (let i = 0; i < MAXPOLVO; i++) { const p = polvos[i]; if (!p.on) continue; p.t += DT; if (p.t >= p.vida) { p.on = false; continue; } p.vx *= .9; p.vy *= .94; p.x += p.vx * DT; p.y += p.vy * DT; }
      for (let i = 0; i < MAXF; i++) { const f = flotan[i]; if (!f.on) continue; f.t += DT; f.y -= (30 - f.t * 26) * DT; if (f.t > .95) f.on = false; }
      for (let i = 0; i < MAXR; i++) { const a = anillos[i]; if (a.on) { a.t += DT; if (a.t >= a.d) a.on = false; } }
      if (banner.on) { banner.t += DT; if (banner.t > 1.1) banner.on = false; }
      if (flashA > 0) flashA = Math.max(0, flashA - DT * 2.2);
      if (tembT > 0) { tembT -= DT; ox = Math.round((Math.random() * 2 - 1) * tembM); oy = Math.round((Math.random() * 2 - 1) * tembM); if (tembT <= 0) { ox = oy = 0; tembM = 0; } }
    }
    function botonUI(r, txt, activo, tono = 'y') {
      const pr = activo && M.ptr.abajo && dentro(r, M.ptr.x, M.ptr.y), o = pr ? 2 : 0, luz = tono === 'y' ? 'c' : mezcla(tono, 'w', .5), sombra = tono === 'y' ? 'Y' : mezcla(tono, 'k', .3);
      M.rect(r.x + 1, r.y + 3, r.w - 2, r.h, 'k'); M.rect(r.x + 1, r.y + o, r.w - 2, r.h, 'k'); M.rect(r.x, r.y + 1 + o, r.w, r.h - 2, 'k');
      M.rect(r.x + 1, r.y + 1 + o, r.w - 2, r.h - 2, tono); M.rect(r.x + 1, r.y + r.h - 5 + o, r.w - 2, 4, sombra);
      M.rect(r.x + 3, r.y + 2 + o, r.w - 6, 1, luz); M.rect(r.x + 2, r.y + 3 + o, 1, 2, luz);
      M.texto(txt, r.x + r.w / 2, r.y + r.h / 2 - 4 + o, { alinear: 'centro', color: 'k', sombra: sombra === 'Y' ? 'Y' : sombra });
    }
    function tarjeta(x, y, w, h) {
      M.rect(x + 1, y + 4, w - 2, h, 'k'); M.rect(x + 1, y, w - 2, h, 'k'); M.rect(x, y + 1, w, h - 2, 'k');
      M.rect(x + 1, y + 1, w - 2, h - 2, 'm'); M.rect(x + 2, y + 2, w - 4, h - 4, 'p'); M.rect(x + 3, y + 3, w - 6, 1, '#6a4f88'); M.rect(x + 3, y + h - 4, w - 6, 1, '#3a2952');
    }
    // cinta con puntas plegadas para títulos
    function cinta(cx, y, w, c1, c2) {
      const x = Math.round(cx - w / 2); y = Math.round(y);
      for (const s of [-1, 1]) { const px = s < 0 ? x - 10 : x + w - 2; M.rect(px, y + 5, 12, 18, 'k'); M.rect(px + 1, y + 6, 10, 16, c2); for (let j = 0; j < 4; j++) M.rect(s < 0 ? px + j : px + 11 - j - 0, y + 10 + j, 1, 8 - j * 2, 'k'); }
      M.rect(x, y, w, 22, 'k'); M.rect(x + 1, y + 1, w - 2, 20, c1); M.rect(x + 1, y + 1, w - 2, 2, mezcla(c1, 'w', .45)); M.rect(x + 1, y + 18, w - 2, 3, mezcla(c1, 'k', .25));
    }
    // título con letras que ondulan
    function tituloOnda(txt, cx, y, esc, color, grad) {
      const cs = [...pxTexto(txt)], ws = cs.map((c) => (c === ' ' ? 5 * esc : M.ancho(c, esc)) + esc); // ya traducido: letra por letra con su ancho real
      let x = Math.round(cx - (ws.reduce((u, v) => u + v, 0) - esc) / 2);
      for (let i = 0; i < cs.length; i++) { const dy = Math.round(Math.sin(reloj * 4 - i * .5) * 2); if (cs[i] !== ' ') M.texto(cs[i], x, y + dy, { esc, color, grad, borde: 'k', sombra: 'k' }); x += ws[i]; }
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
    // rayos de luz detrás del JBuddy (pre-renderizados) y podio
    const rayos = [0, 1].map((f) => { const s = 140, c = lienzo(s, s), x = c.getContext('2d'); x.fillStyle = '#ffffff'; for (let k = 0; k < 12; k++) { const a0 = (k + f * .5) / 12 * 6.2832; x.beginPath(); x.moveTo(70, 70); x.arc(70, 70, 70, a0, a0 + .17); x.closePath(); x.fill(); } umbral(c); return c; });
    const podio = (() => { const c = lienzo(76, 18), x = c.getContext('2d'); el(x, 38, 9, 37, 8.5, PAL.k); el(x, 38, 8, 36, 7, '#6a4f88'); el(x, 38, 6.5, 35, 5.6, PAL.m); el(x, 38, 5, 33, 4, '#9a7ab8'); el(x, 36, 4, 20, 2, '#b496cf'); return c; })();
    function escenario(cx, pie, a = 1) {
      ctx.globalAlpha = .14 * a; ctx.drawImage(rayos[Math.floor(reloj * 2) & 1], cx - 70, pie - 40 - 70); ctx.globalAlpha = a;
      ctx.drawImage(podio, cx - 38, pie - 6); ctx.globalAlpha = 1;
    }
    function dibPolvo() {
      for (let i = 0; i < MAXPOLVO; i++) {
        const p = polvos[i]; if (!p.on) continue; const k = p.t / p.vida, r = Math.round(p.r0 + (p.r1 - p.r0) * Math.min(1, k * 1.6));
        ctx.globalAlpha = k < .6 ? .9 : .9 * (1 - (k - .6) / .4); M.disco(p.x, p.y + 1, r, p.c2); M.disco(p.x, p.y, r, p.c);
      }
      ctx.globalAlpha = 1;
    }
    function dibujar() {
      ctx.save(); ctx.translate(ox, oy);
      juego.dibujar(ctx);
      dibPolvo();
      // (la luz del escenario: resplandor, rayos y bruma; el juego puede apagarla —noche, lluvia— con luzAlfa)
      if (luzC) { const la = juego.luzAlfa == null ? 1 : juego.luzAlfa; if (la > .01) { ctx.globalAlpha = la; ctx.drawImage(luzC, 0, 0); ctx.globalAlpha = 1; } }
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
        const f = flotan[i]; if (!f.on) continue; ctx.globalAlpha = Math.min(1, (.95 - f.t) * 4); const esc = f.e, mw = M.ancho(f.txt, esc) / 2 + 3, pop = f.t < .08 ? -2 : 0;
        M.texto(f.txt, Math.max(mw, Math.min(W - mw, f.x)), f.y + pop, { alinear: 'centro', color: f.c, esc, borde: 'k' });
      }
      ctx.globalAlpha = 1; ctx.restore();
      if (flashA > 0) { ctx.globalAlpha = Math.min(1, flashA); ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      if (banner.on) {
        const k = banner.t / 1.1, e = k < .15 ? 1 - Math.pow(1 - k / .15, 3) : k > .8 ? 1 - (k - .8) / .2 : 1, esc = 2;
        const x = k < .15 ? W / 2 - 140 + 140 * e : k > .8 ? W / 2 + (1 - e) * 110 : W / 2, hb = Math.round(20 * (k < .1 ? k / .1 : k > .88 ? 1 - (k - .88) / .12 : 1));
        if (hb > 0) { M.rect(0, banner.y + 10 - hb / 2 - 1, W, hb + 2, 'k'); ctx.globalAlpha = .8; M.rect(0, banner.y + 10 - hb / 2, W, hb, 'p'); ctx.globalAlpha = 1; M.rect(0, banner.y + 10 - hb / 2, W, 1, 'm'); }
        M.texto(banner.txt, x, banner.y + 4, { alinear: 'centro', esc, color: banner.c, borde: 'k' });
      }

      if (estado !== 'inicio' && estado !== 'fin' && estado !== 'sale') { // botón de pausa
        const pr = estado === 'jugando' && M.ptr.abajo && dentro(X_HIT, M.ptr.x, M.ptr.y);
        M.panel(W - 20, 3, 17, 21, 1, pr ? 'r' : 'p'); M.dib(spr('pausa'), W - 15, 10 + (pr ? 1 : 0));
      }
      if (estado === 'inicio') pantallaInicio();
      else if (estado === 'cuenta') {
        M.oscurecer(.16);
        const n = Math.floor(cuentaT / T_CUENTA), k = (cuentaT - n * T_CUENTA) / T_CUENTA;
        if (n < 3) {
          const esc = k < .1 ? 10 : k < .2 ? 9 : 8, num = String(3 - n);
          ctx.globalAlpha = k > .86 ? 1 - (k - .86) / .14 : 1; M.texto(num, W / 2, 150 - esc * 3, { alinear: 'centro', esc, color: n === 2 ? 'y' : 'w', grad: n === 2 ? 'o' : 'e', borde: 'k', sombra: 'k' }); ctx.globalAlpha = 1;
        } else {
          const kk = Math.min(1, (cuentaT - T_CUENTA * 3) / .5), esc = kk < .15 ? 6 : 5; ctx.globalAlpha = kk > .75 ? 1 - (kk - .75) / .25 : 1;
          M.texto('¡YA!', W / 2, 138 - Math.round(kk * 10), { alinear: 'centro', esc, color: 'n', grad: 'f', borde: 'k', sombra: 'k' }); ctx.globalAlpha = 1;
        }
      } else if (estado === 'pausa') {
        M.oscurecer(.66);
        tarjeta(24, 128, 132, 142);
        M.texto('PAUSA', W / 2, 146, { alinear: 'centro', esc: 3, color: 'y', grad: 'o', borde: 'k' });
        M.texto('TU JBUDDY TE ESPERA', W / 2, 176, { alinear: 'centro', color: 'l' });
        M.sombraE(W / 2, 126, aPausa.med.w * .45, .4); aPausa.dibujar(ctx, W / 2, 126);
        botonUI(B_SEGUIR, 'SEGUIR', true); botonUI(B_SALIR, 'SALIR', true, 'e');
      } else if (estado === 'fin') pantallaFin();
      if (estado === 'sale') cubrir(salT / .5);
      else if (reloj < .6) cubrir(1 - reloj / .5);
    }
    // ── pantalla de inicio: título, cómo se juega, tu JBuddy en grande, mejor puntaje ──
    function pantallaInicio() {
      M.oscurecer(.7);
      const tt = pxTexto(def.titulo), lt = M.ancho(tt, 2) <= 166 ? 1 : 2;
      if (lt === 1) tituloOnda(tt, W / 2, 30, 2, 'y', 'o');
      else {
        let a, b; const p = tt.split(' ');
        if (p.length < 2) { const c = [...tt], m = Math.ceil(c.length / 2); a = c.slice(0, m).join(''); b = c.slice(m).join(''); } // sin espacios (chino, japonés, tailandés): a la mitad
        else { const mitad = Math.ceil(p.length / 2); a = p.slice(0, mitad).join(' '); b = p.slice(mitad).join(' '); if (M.ancho(a, 2) > 166 && mitad > 1) { a = p.slice(0, mitad - 1).join(' '); b = p.slice(mitad - 1).join(' '); } }
        tituloOnda(a, W / 2, 20, 2, 'y', 'o'); tituloOnda(b, W / 2, 40, 2, 'y', 'o');
      }
      const lineas = def.ayuda || []; let hh = 10; for (const ln of lineas) hh += M.lineasDe(ln, 136) * 11 + 4;
      const py = 66; M.panel(10, py, W - 20, hh, .9);
      let ly = py + 7; for (const ln of lineas) { M.dib(spr('flecha'), 16, ly + 1); const d = M.parrafo(ln, 26, ly, 136, { color: 'c', alinear: 'izq' }); ly += d + 4; }
      // JBuddy
      const pie = 268; escenario(W / 2, pie);
      aMotor.techo = -999; aMotor.sombra(ctx, W / 2, pie, 0, .35); aMotor.dibujar(ctx, W / 2, pie);
      const nom = (mascota && mascota.nombre ? String(mascota.nombre) : 'tu JBuddy').toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÜÑ !¡?.,'-]/g, '').slice(0, 16);
      if (nom) M.texto(tr('¡Vamos, {0}!').replace('{0}', nom), W / 2, pie + 12, { alinear: 'centro', color: 'w', borde: 'k' });
      if (mejor > 0) { const tx = 'MEJOR ' + mejor, w = M.ancho(tx) + 16; M.dib(spr('trofeo'), Math.round(W / 2 - w / 2), pie + 25); M.texto(tx, W / 2 + 8, pie + 27, { alinear: 'centro', color: 'y', borde: 'k' }); }
      // botón grande para empezar
      const pul = Math.sin(reloj * 5), r = { x: 30, y: 318, w: 120, h: 26 };
      botonUI({ x: r.x - (pul > .6 ? 1 : 0), y: r.y, w: r.w + (pul > .6 ? 2 : 0), h: r.h }, 'TOCÁ PARA JUGAR', true);
      M.dib(spr('dedo'), r.x + r.w - 10, r.y + 16 + Math.round(Math.abs(Math.sin(reloj * 5)) * -3));
      M.panel(W - 20, 3, 17, 18, 1); M.dib(spr('cruz'), W - 15, 9);
    }
    // ── resultado: calificación, el JBuddy en su podio (festeja o se pone triste), estrellas, puntos, plata ──
    function pantallaFin() {
      const a = Math.min(1, finT / .5); M.oscurecer(.66 * a);
      if (finT < .45) return;
      const cal = CALIF[estrellasN], kc = Math.min(1, (finT - .45) / .25), cw = Math.round((M.ancho(cal[0], 2) + 20) * (kc < 1 ? kc * (2 - kc) : 1));
      if (cw > 12) {
        cinta(W / 2, 34, cw, cal[1], cal[2]);
        if (kc >= 1) M.texto(cal[0], W / 2, 41, { alinear: 'centro', esc: 2, color: 'w', borde: 'k' });
        else { ctx.save(); ctx.beginPath(); ctx.rect(Math.round(W / 2 - cw / 2) + 2, 34, cw - 4, 22); ctx.clip(); M.texto(cal[0], W / 2, 41, { alinear: 'centro', esc: 2, color: 'w', borde: 'k' }); ctx.restore(); }
      }
      const pie = 176; aFin.techo = 60;
      escenario(W / 2, pie, Math.min(1, (finT - .45) / .3));
      if (finT > .55) { aFin.sombra(ctx, W / 2, pie, 0, .35); aFin.dibujar(ctx, W / 2, pie); }
      if (finT > .6) {
        const k = Math.min(1, (finT - .6) / .35), dy = Math.round((1 - (1 - (1 - k) * (1 - k))) * 220), y0 = 188 + dy;
        tarjeta(16, y0, 148, 150);
        for (let i = 0; i < 3; i++) {
          const cx = W / 2 + (i - 1) * 32, cy = y0 + 22, got = i < finEv, q = finT - (1.0 + i * .42);
          if (!got) { const im = adorno.estrellaSprite(10, '#3a2952', 'k'); M.dib(im, cx - (im.width >> 1), cy - (im.height >> 1)); continue; }
          const esc = q < .08 ? 1.5 : q < .18 ? 1.25 : 1, im = adorno.estrellaSprite(10, 'y', 'k'), w = Math.round(im.width * esc), hh = Math.round(im.height * esc);
          ctx.drawImage(im, Math.round(cx - w / 2), Math.round(cy - hh / 2 - Math.max(0, Math.sin(Math.min(1, q / .3) * Math.PI) * 4)), w, hh);
          if (q > .1 && q < .5 && Math.floor(q * 20) % 2) M.dib(spr('chispa'), cx + 6, cy - 12);
        }
        M.texto('PUNTOS', W / 2, y0 + 42, { alinear: 'centro', color: 'l' });
        const cuenta = Math.round(M.puntos * Math.min(1, Math.max(0, (finT - .8) / .9))), est = M.ancho(String(M.puntos), 3) <= 130 ? 3 : 2;
        M.texto(cuenta, W / 2, y0 + 54, { alinear: 'centro', esc: est, color: cuenta >= M.puntos ? 'y' : 'w', grad: cuenta >= M.puntos ? 'o' : 'e', borde: 'k' });
        if (nuevoRecord) { M.dib(spr('trofeo'), W / 2 - 50, y0 + 79); M.texto('¡NUEVO RÉCORD!', W / 2 + 7, y0 + 81, { alinear: 'centro', color: Math.floor(reloj * 4) % 2 ? 'y' : 'w', borde: 'k' }); }
        else M.texto('MEJOR: ' + mejor, W / 2, y0 + 81, { alinear: 'centro', color: 'e' });
        const pl = Math.round(plataFin * Math.min(1, Math.max(0, (finT - 1.1) / .9))), tw = M.ancho('+' + pl, 2) + 14, px = Math.round(W / 2 - tw / 2);
        M.moneda(px + 4, y0 + 104, reloj); M.texto('+' + pl, px + 14, y0 + 98, { esc: 2, color: 'y', grad: 'o', borde: 'k' });
        if (finMostrado > 0) { ctx.globalAlpha = finMostrado; botonUI({ x: B_LISTO.x, y: B_LISTO.y + dy, w: B_LISTO.w, h: B_LISTO.h }, 'LISTO', finMostrado >= 1); ctx.globalAlpha = 1; }
      }
    }
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let d = (now - ultimo) / 1000; ultimo = now; if (d > .25) d = .25; if (d < 0) d = 0;
      acc += d; let n = 0;
      while (acc >= DT - 1e-4 && n < 6) { paso(); acc -= DT; n++; }
      if (n === 6) acc = 0;
      dibujar();
    }

    juego = def.crear(M); luzC = def.luz ? capaLuz(def.luz) : null;
    cv.__M = M; cv.__J = juego;
    ultimo = performance.now(); raf = requestAnimationFrame(frame);
  });
}
