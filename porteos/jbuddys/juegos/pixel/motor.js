// Motor pixel de JBuddys: lienzo de baja resolución (180×390) escalado sin suavizado, paso fijo de 1/60 s,
// entrada táctil/mouse/teclado, sprites, partículas, temblor, tipografía bitmap 5×7, pantalla de inicio,
// pausa/salir, tarjeta de fin, mejor puntaje y sonidos chiptune con WebAudio.
//
// Uso en cada juego:  export const jugar = (args) => ejecutar(args, { id, titulo, ayuda:[…], plata: p => …, crear(M){ return {actualizar(dt), dibujar(ctx), bajar, mover, soltar, deslizar, tecla} } })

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
  return {
    img, propio,
    // frame según animación: quieto(0,1), corre(2..5), salta(6), cae(7)
    f(anim, t = 0) { return anim === 'corre' ? 2 + (Math.floor(t * 12) & 3) : anim === 'salta' ? 6 : anim === 'cae' ? 7 : (Math.floor(t * 2.2) & 1); },
    // ancla: centro-abajo del cuadro de 32×32
    dibujar(ctx, f, cx, by, flip = false, esc = 1, alpha = 1) {
      ctx.save(); if (alpha < 1) ctx.globalAlpha = alpha; ctx.translate(Math.round(cx), Math.round(by));
      if (flip) ctx.scale(-1, 1);
      ctx.drawImage(img, f * 32, 0, 32, 32, -16 * esc, -32 * esc, 32 * esc, 32 * esc); ctx.restore();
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
};

// ───────────────────────── el motor ─────────────────────────
const TECLAS = { ArrowLeft: 'izq', a: 'izq', A: 'izq', ArrowRight: 'der', d: 'der', D: 'der', ArrowUp: 'arr', w: 'arr', W: 'arr', ArrowDown: 'abajo', s: 'abajo', S: 'abajo', ' ': 'accion', Enter: 'accion' };
const X_HIT = { x: W - 30, y: 0, w: 30, h: 30 };
const B_SEGUIR = { x: 45, y: 168, w: 90, h: 26 }, B_SALIR = { x: 45, y: 204, w: 90, h: 26 }, B_LISTO = { x: 55, y: 262, w: 70, h: 24 };
const dentro = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

export async function ejecutar({ contenedor, mascota = {}, sonido = true }, def) {
  const pet = await crearMascota(mascota);
  return new Promise((resolver) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    cv.style.cssText = 'display:block;width:100%;height:100%;image-rendering:pixelated;image-rendering:crisp-edges;image-rendering:pixelated;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#2a1f3d;cursor:pointer';
    contenedor.replaceChildren(cv);
    const ctx = cv.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;

    const clave = 'jbuddys_mejor_' + def.id;
    let mejor = 0; try { mejor = +localStorage.getItem(clave) || 0; } catch (e) { /* sin storage */ }

    let estado = 'inicio', reloj = 0, finT = 0, cerrado = false, raf = 0, acc = 0, ultimo = 0, juego = null, finMostrado = 0, nuevoRecord = false;
    const partic = [], flotan = [];
    let tembM = 0, tembT = 0, ox = 0, oy = 0;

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
    function sfx(n) {
      if (!sonido || !ac || ac.state === 'closed') return;
      const seq = SFX[n]; if (!seq) return; const t0 = ac.currentTime;
      try {
        for (const s of seq) {
          const g = ac.createGain(), ini = t0 + (s.t || 0); g.gain.setValueAtTime(s.v || .06, ini); g.gain.exponentialRampToValueAtTime(0.0001, ini + s.d);
          g.connect(ac.destination);
          if (s.ruido) { const b = ac.createBufferSource(); b.buffer = ruidoBuf; b.connect(g); b.start(ini, 0, s.d); }
          else { const o = ac.createOscillator(); o.type = s.tipo; o.frequency.setValueAtTime(s.f, ini); if (s.h) o.frequency.exponentialRampToValueAtTime(s.h, ini + s.d); o.connect(g); o.start(ini); o.stop(ini + s.d + .02); }
        }
      } catch (e) { /* audio no disponible */ }
    }

    // ── API para los juegos ──
    const M = {
      ctx, W, H, DT, pet, mascota, sfx, PAL, spr, crearSprite, icono, pezSprite,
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
      disco: (cx, cy, r, c) => el(ctx, cx, cy, r, r, PAL[c] || c),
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
      corazones(n, max, x, y) { for (let i = 0; i < max; i++) ctx.drawImage(spr(i < n ? 'corazonCh' : 'corazonVacio'), Math.round(x + i * 11), Math.round(y)); },
      moneda(cx, cy, t = reloj) {
        const rx = [4, 3, 1, 3][Math.floor(t * 7) & 3];
        el(ctx, cx, cy, rx + 1, 5.2, PAL.k); el(ctx, cx, cy, rx, 4.2, PAL.y);
        if (rx > 1) { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx) + Math.min(rx - 1, 1), Math.round(cy) - 2, 1, 4); ctx.fillStyle = PAL.c; ctx.fillRect(Math.round(cx) - rx + 1, Math.round(cy) - 3, 1, 1); }
        else { ctx.fillStyle = PAL.Y; ctx.fillRect(Math.round(cx), Math.round(cy) - 3, 1, 6); }
      },
      placa(x, y, w, h, a = .4) { ctx.globalAlpha = a; ctx.fillStyle = PAL.k; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx.globalAlpha = 1; },
      oscurecer(a = .5, c = PAL.k) { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; },
      chispas(x, y, color, n = 8, o = {}) {
        for (let i = 0; i < n && partic.length < 260; i++) {
          const a = o.ang !== undefined ? o.ang + (Math.random() - .5) * (o.abre || 1.2) : Math.random() * 6.283, v = (o.vel || 60) * (.4 + Math.random() * .8);
          partic.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.arriba || 0), vida: (o.vida || .5) * (.6 + Math.random() * .6), t: 0, c: Array.isArray(color) ? color[(Math.random() * color.length) | 0] : color, s: o.tam || (Math.random() < .5 ? 2 : 1), g: o.grav === undefined ? 140 : o.grav });
        }
      },
      flota(txt, x, y, color = 'y') { flotan.push({ txt, x, y, c: color, t: 0 }); },
      sacudir(mag = 3, dur = .25) { tembM = Math.max(tembM, mag); tembT = Math.max(tembT, dur); },
      terminar() {
        if (estado !== 'jugando') return;
        estado = 'fin'; finT = 0; finMostrado = 0;
        nuevoRecord = M.puntos > mejor && M.puntos > 0;
        if (nuevoRecord) { mejor = M.puntos; try { localStorage.setItem(clave, String(mejor)); } catch (e) { /* ok */ } }
      },
      // para pruebas: avanza n segundos de simulación sin esperar
      avanzar(seg) { const n = Math.round(seg * 60); for (let i = 0; i < n; i++) paso(); dibujar(); },
    };
    let tJuego = 0;

    function cerrar(puntos) {
      if (cerrado) return; cerrado = true;
      cancelAnimationFrame(raf);
      cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('contextmenu', noCtx);
      window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVis);
      if (juego && juego.destruir) { try { juego.destruir(); } catch (e) { /* ok */ } }
      if (ac) { try { ac.close(); } catch (e) { /* ok */ } ac = null; }
      cv.remove(); contenedor.replaceChildren();
      const p = Math.max(0, Math.round(puntos));
      resolver({ puntos: p, plata: Math.max(0, Math.min(60, Math.round(def.plata(p)))) });
    }

    // ── entrada ──
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    let ignorar = false, sx = 0, sy = 0;
    function empezar() { estado = 'jugando'; tJuego = 0; M.sfx('clic'); }
    function onDown(e) {
      e.preventDefault(); audioInit();
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
      const [x, y] = pos(e); const P = M.ptr; P.abajo = true; P.x = P.x0 = sx = x; P.y = P.y0 = sy = y; ignorar = false;
      if (estado === 'inicio') { ignorar = true; if (dentro(X_HIT, x, y)) return cerrar(0); if (reloj > .25) empezar(); return; }
      if (estado === 'pausa') { ignorar = true; if (dentro(B_SEGUIR, x, y)) { estado = 'jugando'; M.sfx('clic'); } else if (dentro(B_SALIR, x, y)) cerrar(M.puntos); return; }
      if (estado === 'fin') { ignorar = true; if (finMostrado >= 1 && dentro(B_LISTO, x, y)) { M.sfx('clic'); cerrar(M.puntos); } return; }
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
    function soltarTodo() { if (M.ptr.abajo && juego.soltar) juego.soltar(M.ptr.x, M.ptr.y); M.ptr.abajo = false; for (const k in M.teclas) if (M.teclas[k]) { M.teclas[k] = false; if (juego.tecla) juego.tecla(k, false); } }
    function onKey(e) {
      if (e.key === 'Escape') { if (estado === 'jugando') { estado = 'pausa'; soltarTodo(); } else if (estado === 'pausa') estado = 'jugando'; return; }
      const k = TECLAS[e.key]; if (!k) return; e.preventDefault(); audioInit();
      if (estado === 'inicio') { if (reloj > .25 && (k === 'accion')) empezar(); return; }
      if (estado === 'pausa') { if (k === 'accion') estado = 'jugando'; return; }
      if (estado === 'fin') { if (k === 'accion' && finMostrado >= 1) cerrar(M.puntos); return; }
      if (e.repeat || M.teclas[k]) return; M.teclas[k] = true; if (juego.tecla) juego.tecla(k, true);
    }
    function onKeyUp(e) { const k = TECLAS[e.key]; if (!k) return; if (M.teclas[k]) { M.teclas[k] = false; if (estado === 'jugando' && juego.tecla) juego.tecla(k, false); } }
    function onBlur() { if (estado === 'jugando') { estado = 'pausa'; soltarTodo(); } }
    function onVis() { if (document.hidden) onBlur(); }
    const noCtx = (e) => e.preventDefault();
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp); cv.addEventListener('contextmenu', noCtx);
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp); window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVis);

    // ── bucle ──
    function paso() {
      reloj += DT;
      if (estado === 'jugando') { tJuego += DT; juego.actualizar(DT); }
      else if (estado === 'fin') { finT += DT; finMostrado = Math.min(1, Math.max(0, (finT - .8) / .35)); }
      for (let i = partic.length - 1; i >= 0; i--) { const p = partic[i]; p.t += DT; if (p.t >= p.vida) { partic.splice(i, 1); continue; } p.vy += p.g * DT; p.x += p.vx * DT; p.y += p.vy * DT; }
      for (let i = flotan.length - 1; i >= 0; i--) { const f = flotan[i]; f.t += DT; f.y -= 22 * DT; if (f.t > .9) flotan.splice(i, 1); }
      if (tembT > 0) { tembT -= DT; ox = Math.round((Math.random() * 2 - 1) * tembM); oy = Math.round((Math.random() * 2 - 1) * tembM); if (tembT <= 0) { ox = oy = 0; tembM = 0; } }
    }
    function botonUI(r, txt, activo) {
      const pr = activo && M.ptr.abajo && dentro(r, M.ptr.x, M.ptr.y), o = pr ? 1 : 0;
      M.rect(r.x, r.y + 3, r.w, r.h, 'k'); M.rect(r.x, r.y + o, r.w, r.h, 'k'); M.rect(r.x + 1, r.y + 1 + o, r.w - 2, r.h - 2, 'y'); M.rect(r.x + 1, r.y + r.h - 4 + o, r.w - 2, 3, 'Y');
      M.texto(txt, r.x + r.w / 2, r.y + r.h / 2 - 3 + o, { alinear: 'centro', color: 'k', sombra: 'Y' });
    }
    function tarjeta(x, y, w, h) { M.rect(x, y + 3, w, h, 'k'); M.rect(x, y, w, h, 'k'); M.rect(x + 1, y + 1, w - 2, h - 2, 'm'); M.rect(x + 2, y + 2, w - 4, h - 4, 'p'); }
    function dibujar() {
      ctx.save(); ctx.translate(ox, oy);
      juego.dibujar(ctx);
      for (const p of partic) { ctx.globalAlpha = Math.min(1, (p.vida - p.t) * 4); ctx.fillStyle = PAL[p.c] || p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
      ctx.globalAlpha = 1;
      for (const f of flotan) { ctx.globalAlpha = Math.min(1, (0.9 - f.t) * 4); const mw = M.ancho(f.txt) / 2 + 3; M.texto(f.txt, Math.max(mw, Math.min(W - mw, f.x)), f.y, { alinear: 'centro', color: f.c }); }
      ctx.globalAlpha = 1; ctx.restore();

      if (estado !== 'inicio' && estado !== 'fin') { // botón X
        const pr = estado === 'jugando' && M.ptr.abajo && dentro(X_HIT, M.ptr.x, M.ptr.y);
        M.rect(W - 20, 6, 15, 15, 'k'); M.rect(W - 19, 7, 13, 13, pr ? 'r' : 'p');
        M.texto('X', W - 12, 10, { alinear: 'centro', color: 'w', sombra: 'k' });
      }
      if (estado === 'inicio') {
        M.oscurecer(.55);
        const h = M.parrafo(def.titulo, W / 2, 70, 164, { esc: 2, color: 'y', sombra: 'k' });
        let yy = 70 + h + 8;
        for (const ln of (def.ayuda || [])) yy += M.parrafo(ln, W / 2, yy, 160, { color: 'c' }) + 2;
        if (mejor > 0) M.texto('MEJOR: ' + mejor, W / 2, yy + 8, { alinear: 'centro', color: 'l' });
        if (Math.floor(reloj * 2.2) % 2 === 0) M.texto('TOCÁ PARA EMPEZAR', W / 2, H - 70, { alinear: 'centro', color: 'w' });
        M.rect(W - 20, 6, 15, 15, 'k'); M.rect(W - 19, 7, 13, 13, 'p'); M.texto('X', W - 12, 10, { alinear: 'centro', color: 'w', sombra: 'k' });
      } else if (estado === 'pausa') {
        M.oscurecer(.6); M.texto('PAUSA', W / 2, 128, { alinear: 'centro', esc: 3, color: 'y' });
        botonUI(B_SEGUIR, 'SEGUIR', true); botonUI(B_SALIR, 'SALIR', true);
      } else if (estado === 'fin') {
        const a = Math.min(1, finT / .5); M.oscurecer(.6 * a);
        if (finT > .5) {
          const k = Math.min(1, (finT - .5) / .3), dy = Math.round((1 - k) * -40);
          tarjeta(25, 120 + dy, 130, 180);
          M.texto('¡FIN!', W / 2, 134 + dy, { alinear: 'centro', esc: 2, color: 'y' });
          M.texto('PUNTOS', W / 2, 160 + dy, { alinear: 'centro', color: 'l' });
          const cuenta = Math.round(M.puntos * Math.min(1, Math.max(0, (finT - .6) / .9))), est = M.ancho(String(M.puntos), 3) <= 116 ? 3 : 2;
          M.texto(cuenta, W / 2, 174 + dy, { alinear: 'centro', esc: est, color: 'w' });
          if (nuevoRecord && Math.floor(reloj * 3) % 2 === 0) M.texto('¡NUEVO RECORD!', W / 2, 204 + dy, { alinear: 'centro', color: 'y' });
          else if (!nuevoRecord) M.texto('MEJOR: ' + mejor, W / 2, 204 + dy, { alinear: 'centro', color: 'e' });
          const pl = Math.max(0, Math.min(60, Math.round(def.plata(M.puntos))));
          M.moneda(W / 2 - 22, 238 + dy, reloj); M.texto('+' + pl, W / 2 - 12, 233 + dy, { esc: 2, color: 'y' });
          if (finMostrado >= 1) botonUI(B_LISTO, 'LISTO', true);
        }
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

    juego = def.crear(M);
    cv.__M = M; cv.__J = juego;
    ultimo = performance.now(); raf = requestAnimationFrame(frame);
  });
}
