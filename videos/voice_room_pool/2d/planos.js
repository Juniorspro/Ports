// Planos 2D de «Tirazo papi» para Voice Room de Rezona. 1080×1920, 30 cps.
// Script clásico (anda en file:// con <script src>): deja todo en window.PLANOS = { S1, S2, S13…S18, C3, C5…C12 }.
// Las capas C tienen fondo transparente y van encima del video 3D.
// Cada plano: { id, dur, monta(raiz, rutas) → Promise, dibuja(t) }. dibuja es determinista: sólo depende de t.
// rutas = { fuentes: carpeta con los Poppins, amigos: grilla 3×2, stickers: grilla 3×2 con transparencia,
//           avatar2d, avatar3d: PNG 1080×1920 transparentes (y, opcionales, avatar2dRespaldo y avatar3dRespaldo) }
(() => {
'use strict';

const PULSO = 60 / 172.27;
const CUADRO = 1 / 30;
const NAR = '#F97316', AMA = '#FBBF24', TINTA = '#0B0B12', CREMA = '#FFF4E6', MARRON = '#7C2D12', VERDE = '#22C55E';

/* ───────── curvas ───────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const tramo = (t, a, d) => clamp((t - a) / d);
const outQuint = x => 1 - Math.pow(1 - x, 5);
const outCubic = x => 1 - Math.pow(1 - x, 3);
const inCubic = x => x * x * x;
const inOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const outBack = (x, s = 1.9) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
// rebote amortiguado después de un golpe (0 antes, 0 al final)
const resorte = (t, hz = 6, amort = 11) => t <= 0 ? 0 : Math.exp(-amort * t) * Math.sin(2 * Math.PI * hz * t);
const temblor = (t, amp, semilla = 0) => [
  amp * (Math.sin(t * 71 + semilla) * .6 + Math.sin(t * 113 + semilla * 3) * .4),
  amp * (Math.sin(t * 83 + semilla * 5) * .6 + Math.sin(t * 127 + semilla * 7) * .4)];
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}

/* ───────── recursos ───────── */
let promesaFuentes = null;
function cargaFuentes(rutas) {
  if (!promesaFuentes) {
    promesaFuentes = Promise.all([500, 600, 700, 800, 900].map(p => {
      const f = new FontFace('PopVR', `url("${rutas.fuentes}/Poppins-${p}.ttf")`, { weight: String(p) });
      document.fonts.add(f);
      return f.load().catch(() => null);
    }));
  }
  return promesaFuentes;
}
const imagenes = new Map();
function cargaImagen(url) {
  if (!url) return Promise.resolve(null);
  if (!imagenes.has(url)) {
    imagenes.set(url, new Promise(ok => {
      const im = new Image();
      im.onload = () => im.decode().catch(() => null).then(() => ok(im));
      im.onerror = () => ok(null);
      im.src = url;
    }));
  }
  return imagenes.get(url);
}
const RESPALDO_AMIGOS = [['#FBBF24', 'G'], ['#14B8A6', 'P'], ['#F472B6', 'C'], ['#3B82F6', 'Z'], ['#8B5CF6', 'P'], ['#EF4444', 'R']];
const RESPALDO_STICKERS = [['#F97316', '?'], ['#FB923C', 'J'], ['#22C55E', 'R'], ['#EA580C', 'L'], ['#A8A29E', 'P'], ['#64748B', 'G']];

// recortes medidos sobre las imágenes de 2048×2048
const CARAS = [[343, 510, 650], [1023, 480, 660], [1706, 520, 670], [345, 1470, 650], [1025, 1470, 660], [1706, 1480, 650]];   // centro x, y, lado
const RECORTES = [[12, 48, 604, 1024], [644, 192, 1332, 1032], [1320, 232, 2044, 1008], [28, 1108, 584, 1996], [664, 1144, 1304, 1916], [1364, 1152, 2012, 1940]];
function circuloRespaldo(i, lado, respaldo) {
  const [c, l] = respaldo[i];
  return `<svg width="${lado}" height="${lado}" viewBox="0 0 100 100" style="display:block"><circle cx="50" cy="50" r="48" fill="${c}"/>
    <text x="50" y="68" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="52" fill="#fff">${l}</text></svg>`;
}
// ventana [x0,y0,x1,y1] de una grilla, a escala k
function ventana(img, [x0, y0, x1, y1], k, corte = 'none') {
  const f = img.naturalWidth / 2048;
  return `<div style="width:${(x1 - x0) * k}px;height:${(y1 - y0) * k}px;clip-path:${corte};background:url('${img.src}') ${-x0 * k}px ${-y0 * k}px/${2048 * k}px ${img.naturalHeight / f * k}px no-repeat"></div>`;
}
// cara de un amigo: cuadrado centrado en la cara
function cara(img, i, lado) {
  if (!img) return circuloRespaldo(i, lado, RESPALDO_AMIGOS);
  const [cx, cy, l] = CARAS[i];
  return ventana(img, [cx - l / 2, cy - l / 2, cx + l / 2, cy + l / 2], lado / l);
}
// los recortes 1 y 2 se pisan unos píxeles: se saca la punta del vecino
const CORTES = { 1: 'polygon(0 0,97.6% 0,97.6% 60%,100% 60%,100% 100%,0 100%)', 2: 'polygon(0 0,100% 0,100% 100%,2% 100%,2% 60%,0 60%)' };
// sticker entero dentro de un cuadrado de «lado»
function pegatina(img, i, lado) {
  const R = RECORTES[i];
  const k = lado / Math.max(R[2] - R[0], R[3] - R[1]);
  return `<div style="width:${lado}px;height:${lado}px;display:flex;align-items:center;justify-content:center">${img ? ventana(img, R, k, CORTES[i]) : circuloRespaldo(i, lado, RESPALDO_STICKERS)}</div>`;
}

/* ───────── DOM ───────── */
function crea(padre, css = '', html = '') {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;box-sizing:border-box;' + css;
  d.innerHTML = html;
  padre.appendChild(d);
  return d;
}
// caja de tamaño cero centrada en (x,y): todo lo que cuelga queda centrado y se transforma desde ahí
function ancla(padre, x, y, html = '') {
  const a = crea(padre, `left:${x}px;top:${y}px;width:0;height:0`);
  const d = crea(a, 'left:0;top:0;width:max-content;transform:translate(-50%,-50%)', html);
  a.hijo = d;
  return a;
}
function pon(el, { x = 0, y = 0, s = 1, sx = 1, sy = 1, r = 0, o = 1 } = {}) {
  el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s * sx},${s * sy})`;
  el.style.opacity = o;
  el.style.visibility = o <= 0 || s <= 0 ? 'hidden' : '';   // '' hereda: si el plano se oculta, se oculta todo
}
const etiqueta = (texto, { tam = 90, fondo = '#fff', color = TINTA, sombra = NAR, peso = 900, pad = '.02em .34em', interl = 1.2 } = {}) =>
  `<div style="font:${peso} ${tam}px/${interl} PopVR;background:${fondo};color:${color};padding:${pad};white-space:nowrap;
   box-shadow:${Math.round(tam * .11)}px ${Math.round(tam * .13)}px 0 ${sombra};letter-spacing:-.015em;text-align:center">${texto}</div>`;
function prepara(raiz, fondo = TINTA) {
  raiz.innerHTML = '';
  raiz.style.overflow = 'hidden';
  raiz.style.background = fondo;
  raiz.style.width = '1080px';
  raiz.style.height = '1920px';
  return crea(raiz, 'left:0;top:0;width:1080px;height:1920px');
}
// franjas diagonales de marca; se corren con «dx»
function franjas(padre, lista) {
  const c = crea(padre, 'left:-500px;top:-200px;width:2080px;height:2320px');
  c.innerHTML = lista.map(([x, ancho, color]) =>
    `<div style="position:absolute;left:${x + 500}px;top:0;width:${ancho}px;height:2320px;background:${color};transform:skewX(-18deg)"></div>`).join('');
  return c;
}

/* ═════════ interfaz del 8-Ball Pool en canvas (coordenadas = captura ×2: 780×1696) ═════════ */
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function circ(c, x, y, r, relleno) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = relleno; c.fill(); }
function lin(c, x0, y0, x1, y1, ...paradas) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  paradas.forEach((p, i) => g.addColorStop(i / (paradas.length - 1), p));
  return g;
}
function rad(c, x, y, r0, r1, ...paradas) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  paradas.forEach((p, i) => g.addColorStop(i / (paradas.length - 1), p));
  return g;
}
function txt(c, s, x, y, tam, color, peso = 600, alin = 'center') {
  c.font = `${peso} ${tam}px PopVR`; c.fillStyle = color; c.textAlign = alin; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function avatarJXS(c, x, y, r) {
  circ(c, x, y, r, '#141414');
  c.save(); c.strokeStyle = '#d9d9d9'; c.lineWidth = r * .09; c.lineCap = 'round';
  txt(c, 'JXS', x, y - r * .08, r * .78, '#e8e8e8', 600);
  txt(c, 'JXStudios', x, y + r * .42, r * .27, '#cfcfcf', 600);
  c.restore();
}
function avatarGato(c, x, y, r, img) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  if (img) {
    const f = img.naturalWidth / 2048, [cx, cy, l] = CARAS[0];
    c.drawImage(img, (cx - l / 2) * f, (cy - l / 2) * f, l * f, l * f, x - r, y - r, 2 * r, 2 * r);
  } else {
    circ(c, x, y, r, '#b98d7d');
    c.fillStyle = '#efe0d2';
    c.beginPath(); c.moveTo(x - r * .55, y - r * .1); c.lineTo(x - r * .5, y - r * .7); c.lineTo(x - r * .1, y - r * .35);
    c.lineTo(x + r * .2, y - r * .35); c.lineTo(x + r * .6, y - r * .7); c.lineTo(x + r * .65, y - r * .1); c.fill();
    circ(c, x + r * .05, y + r * .1, r * .55, '#efe0d2');
    circ(c, x - r * .17, y + r * .02, r * .09, TINTA); circ(c, x + r * .27, y + r * .02, r * .09, TINTA);
  }
  c.restore();
}
const BANDEJA = ['#d9791c', '#c3202b', '#5b2a86', '#cfd8e6', '#e3c21a', '#1f9d4a', '#e3c21a', '#7d1b1b', '#e9e2e2', '#1f9d4a', '#d9791c', '#5b2a86', '#c3202b', '#1d5fb8'];

function interfaz(c, gato) {
  // fondo del teléfono
  c.fillStyle = '#020204'; c.fillRect(-600, -600, 2000, 3000);
  c.fillStyle = lin(c, 0, 0, 0, 1000, '#1b151d', '#17101c', '#15124a', '#0c0f33', '#020204');
  c.fillRect(-600, -600, 2000, 1900);
  c.fillStyle = rad(c, 800, 200, 0, 520, 'rgba(170,40,120,.85)', 'rgba(120,30,130,.35)', 'rgba(0,0,0,0)');
  c.fillRect(-600, -200, 2000, 1000);
  c.fillStyle = rad(c, 220, 260, 0, 480, 'rgba(45,25,160,.65)', 'rgba(0,0,0,0)');
  c.fillRect(-600, -200, 2000, 1000);
  // barra de estado
  txt(c, '00:47', 160, 50, 29, '#fff', 600);
  circ(c, 218, 51, 8, '#fff'); circ(c, 229, 51, 8, '#fff');
  for (let i = 0; i < 3; i++) circ(c, 246 + i * 9, 50, 2.6, '#fff');
  for (let i = 0; i < 4; i++) { c.fillStyle = '#fff'; c.fillRect(530 + i * 10, 56 - i * 5, 6, 6 + i * 5); }
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round';
  for (const r of [8, 17]) { c.beginPath(); c.arc(603, 60, r, -2.35, -.8); c.stroke(); }
  circ(c, 603, 59, 3.5, '#fff');
  rr(c, 637, 37, 44, 25, 8); c.fillStyle = '#d8d8d8'; c.fill(); rr(c, 682, 45, 4, 9, 2); c.fill();
  txt(c, '58', 658, 51, 20, '#111', 800);
  // cabecera
  circ(c, 49, 147, 35, 'rgba(255,255,255,.14)');
  c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(37, 142); c.lineTo(49, 154); c.lineTo(61, 142); c.stroke();
  txt(c, '8-Ball Pool', 106, 128, 30, '#fff', 700, 'left');
  txt(c, 'ID 100363', 106, 167, 22, '#f0f0f0', 500, 'left');
  c.lineWidth = 3; rr(c, 224, 158, 13, 16, 3); c.stroke(); rr(c, 219, 162, 13, 16, 3); c.fillStyle = '#fff'; c.fill();
  for (let i = 0; i < 3; i++) circ(c, 713 + i * 12, 147, 3.2, '#cfcfcf');
  // jugadores
  for (const x of [30, 214]) { rr(c, x, 200, 169, 115, 18); c.fillStyle = 'rgba(14,14,18,.82)'; c.fill(); }
  avatarGato(c, 114, 242, 35, gato);
  avatarJXS(c, 299, 242, 35);
  txt(c, 'playwithme', 114, 296, 22, '#fff', 500);
  txt(c, 'Tú', 299, 296, 22, '#fff', 500);
  // placa marrón con rombos
  c.save(); rr(c, 22, 324, 737, 1197, 32); c.fillStyle = '#211716'; c.fill(); c.clip();
  const paso = 230;
  for (let i = -1; i < 5; i++) for (let j = 0; j < 7; j++) {
    const x = 40 + i * paso + (j % 2) * paso / 2 + 60, y = 340 + j * paso * .9;
    c.beginPath(); c.moveTo(x, y - 115); c.lineTo(x + 115, y); c.lineTo(x, y + 115); c.lineTo(x - 115, y); c.closePath();
    c.fillStyle = (i + j) % 2 ? 'rgba(255,220,200,.035)' : 'rgba(0,0,0,.16)'; c.fill();
  }
  c.fillStyle = rad(c, 390, 900, 300, 800, 'rgba(0,0,0,0)', 'rgba(0,0,0,.4)'); c.fillRect(0, 300, 780, 1250);
  c.restore();
  // marco de la mesa
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
  rr(c, 137, 449, 506, 913, 36); c.fillStyle = '#17171a'; c.fill(); c.restore();
  rr(c, 137, 449, 506, 913, 36); c.strokeStyle = '#4a4a50'; c.lineWidth = 4; c.stroke();
  // bandas negras con brillo
  c.fillStyle = lin(c, 0, 452, 0, 480, '#4b4b50', '#222226'); c.fillRect(225, 452, 330, 27);
  c.fillStyle = lin(c, 0, 1332, 0, 1360, '#222226', '#45454a'); c.fillRect(225, 1332, 330, 28);
  c.fillStyle = lin(c, 140, 0, 168, 0, '#3e3e44', '#17171a'); c.fillRect(140, 537, 28, 330); c.fillRect(140, 943, 28, 330);
  c.fillStyle = lin(c, 612, 0, 640, 0, '#17171a', '#3e3e44'); c.fillRect(612, 537, 28, 330); c.fillRect(612, 943, 28, 330);
  // esquinas cromadas
  const cromo = (x, y, w, h, radios) => {
    c.beginPath(); c.roundRect(x, y, w, h, radios);
    c.fillStyle = lin(c, x, y, x + w, y + h, '#f4f4f6', '#8d8d94', '#e8e8ec', '#6a6a72'); c.fill();
  };
  cromo(140, 452, 85, 85, [33, 0, 0, 0]); cromo(555, 452, 85, 85, [0, 33, 0, 0]);
  cromo(140, 1273, 85, 87, [0, 0, 0, 33]); cromo(555, 1273, 85, 87, [0, 0, 33, 0]);
  cromo(140, 867, 28, 76, 3); cromo(612, 867, 28, 76, 3);
  // marcas (diamantes)
  for (const x of [288, 390, 492]) { circ(c, x, 465, 3.6, '#e6e6e6'); circ(c, x, 1346, 3.6, '#e6e6e6'); }
  for (const y of [599, 701, 803, 1008, 1109, 1211]) { circ(c, 153, y, 3.6, '#e6e6e6'); circ(c, 627, y, 3.6, '#e6e6e6'); }
  // goma y paño
  c.fillStyle = '#2283a8'; c.fillRect(168, 480, 444, 852);
  c.fillStyle = rad(c, 390, 900, 40, 560, '#2b9ec6', '#2796bf', '#1d7ea4'); c.fillRect(186, 498, 408, 815);
  c.strokeStyle = 'rgba(8,50,70,.55)'; c.lineWidth = 3; c.strokeRect(186, 498, 408, 815);
  c.strokeStyle = '#2283a8'; c.lineWidth = 3;
  for (const [a, b, d, e] of [[168, 517, 186, 535], [168, 1294, 186, 1276], [612, 517, 594, 535], [612, 1294, 594, 1276], [206, 480, 224, 498], [574, 480, 556, 498], [206, 1332, 224, 1314], [574, 1332, 556, 1314]]) {
    c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.strokeStyle = 'rgba(140,215,240,.55)'; c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(186, 1139, 408, 2.5);
  // troneras
  for (const [x, y, r] of [[177, 490, 26], [603, 490, 26], [164, 905, 21], [616, 905, 21], [177, 1320, 26], [603, 1320, 26]]) {
    circ(c, x, y, r + 4, '#5d5f66');
    circ(c, x, y, r + 1, rad(c, x, y - 4, r * .2, r + 3, '#000', '#060607', '#26262b'));
  }
  // avatares laterales y huecos de bolas
  avatarGato(c, 91, 583, 27, gato);
  c.beginPath(); c.arc(91, 583, 28.5, 0, 7); c.strokeStyle = '#e8e8e8'; c.lineWidth = 3; c.stroke();
  avatarJXS(c, 688, 583, 28);
  c.beginPath(); c.arc(688, 583, 33, -1.2, 4.6); c.strokeStyle = '#2fb344'; c.lineWidth = 7; c.stroke();
  txt(c, 'playwith...', 91, 634, 19, '#77706f', 500);
  txt(c, 'JXStudios', 688, 634, 19, '#77706f', 500);
  for (const x of [91, 688]) for (let i = 0; i < 7; i++) {
    circ(c, x, 675 + i * 36.3, 15.5, '#120c0c'); c.beginPath(); c.arc(x, 675 + i * 36.3, 15.5, .2, 2.9); c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 2; c.stroke();
  }
  // barra de potencia con el taco
  rr(c, 73, 936, 40, 333, 7); c.fillStyle = '#2a2629'; c.fill(); c.strokeStyle = '#4c464a'; c.lineWidth = 3; c.stroke();
  c.fillStyle = lin(c, 0, 944, 0, 1262, '#57511c', '#1d1810', '#2a0d0d'); c.fillRect(81, 944, 24, 318);
  c.beginPath(); c.moveTo(90, 964); c.lineTo(96, 964); c.lineTo(99, 1262); c.lineTo(87, 1262); c.closePath();
  c.fillStyle = lin(c, 87, 0, 99, 0, '#8a6a32', '#e8cd86', '#8a6a32'); c.fill();
  c.fillStyle = '#e9eef2'; c.fillRect(90, 953, 6, 12); c.fillStyle = '#3d7fc0'; c.fillRect(90, 949, 6, 5);
  // botón de menú y efecto
  circ(c, 688, 949, 21, '#39353a'); c.fillStyle = '#9d999c'; for (let i = 0; i < 3; i++) c.fillRect(678, 942 + i * 6, 20, 2.6);
  circ(c, 688, 1015, 26, '#201a14'); circ(c, 688, 1015, 22, rad(c, 682, 1008, 2, 28, '#ddd3b4', '#8d8363', '#5a523c')); circ(c, 688, 1015, 3, '#c0392b');
  // rueda fina
  rr(c, 666, 1068, 42, 206, 7); c.fillStyle = '#2a2629'; c.fill(); c.strokeStyle = '#4c464a'; c.stroke();
  c.fillStyle = lin(c, 674, 0, 700, 0, '#111', '#777', '#111'); c.fillRect(674, 1076, 26, 190);
  for (let y = 1082; y < 1262; y += 11) { c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(676, y, 22, 2.5); }
  txt(c, '358ms', 688, 1377, 19, '#8f1d1d', 600);
  txt(c, 'v2.15.0', 688, 1402, 19, '#6f6766', 500);
  // bandeja de bolas
  c.lineCap = 'round'; c.strokeStyle = '#8d8d92'; c.lineWidth = 38;
  const via = () => { c.beginPath(); c.moveTo(207, 1371); c.quadraticCurveTo(207, 1401, 242, 1401); c.lineTo(578, 1401); };
  via(); c.stroke(); c.strokeStyle = '#2a282b'; c.lineWidth = 31; via(); c.stroke();
  BANDEJA.forEach((col, i) => {
    const x = 255 + i * 24.7, y = 1401;
    circ(c, x, y, 12, col); circ(c, x + (i % 3 - 1) * 3, y - 2, 4.6, '#eee');
    circ(c, x, y, 12, rad(c, x - 4, y - 5, 1, 17, 'rgba(255,255,255,.45)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.55)'));
  });
  // botones de abajo
  circ(c, 592, 1600, 44, NAR); circ(c, 704, 1600, 44, '#fff');
  c.strokeStyle = '#fff'; c.lineWidth = 4.5; c.lineJoin = 'round';
  rr(c, 576, 1590, 32, 10, 2); c.stroke(); c.strokeRect(579, 1600, 26, 18);
  c.beginPath(); c.moveTo(592, 1590); c.lineTo(592, 1618); c.moveTo(592, 1589); c.bezierCurveTo(572, 1582, 584, 1570, 592, 1589); c.bezierCurveTo(600, 1570, 612, 1582, 592, 1589); c.stroke();
  c.strokeStyle = '#111';
  rr(c, 696, 1578, 16, 28, 8); c.stroke(); c.beginPath(); c.arc(704, 1598, 16, .1, 3.04); c.moveTo(704, 1615); c.lineTo(704, 1623); c.moveTo(685, 1578); c.lineTo(724, 1620); c.stroke();
  rr(c, 265, 1668, 250, 10, 5); c.fillStyle = '#8d8d8d'; c.fill();
}

/* jugada medida (t_jugada, x, y en metros) */
const BLANCA = [[.720, .489, -.574], [.820, .489, -.698], [.916, .489, -.846], [1.015, .488, -.974], [1.110, .490, -1.086], [1.160, .522, -1.090], [1.210, .560, -1.120], [1.260, .590, -1.150]];
const aPx = (x, y) => [390 + x * 360.5, 905 - y * 360.5];
// cámara lenta: tiempo del plano → tiempo de la jugada (rueda, se arrastra al borde, cae exacto a 6 pulsos)
const T_CAE = 6 * PULSO;
const RELOJ = [[0, .720], [.35, .820], [.72, .920], [1.10, 1.015], [1.45, 1.100], [1.70, 1.150], [1.86, 1.178], [1.97, 1.200], [T_CAE, 1.260]];
function interp(tabla, x) {
  if (x <= tabla[0][0]) return tabla[0].slice(1);
  for (let i = 1; i < tabla.length; i++) if (x <= tabla[i][0]) {
    const a = tabla[i - 1], b = tabla[i], k = (x - a[0]) / (b[0] - a[0]);
    return a.slice(1).map((v, j) => lerp(v, b[j + 1], k));
  }
  return tabla[tabla.length - 1].slice(1);
}
const posBlanca = tau => aPx(...interp(BLANCA, interp(RELOJ, tau)[0]));

function bolaBlanca(c, x, y, r, giro, hundida) {
  c.save();
  circ(c, x + 5 * (1 - hundida), y + 7 * (1 - hundida), r, `rgba(0,20,30,${.45 * (1 - hundida)})`);
  circ(c, x, y, r, rad(c, x - r * .35, y - r * .4, r * .05, r * 1.35, '#ffffff', '#e9e6dc', '#8f8a7c'));
  c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  // el punto rojo gira con la distancia recorrida
  const a = giro % (2 * Math.PI), z = Math.cos(a);
  if (z > 0) { c.beginPath(); c.ellipse(x + r * .12, y + Math.sin(a) * r * .8, r * .2, r * .2 * z, 0, 0, 7); c.fillStyle = '#c8322b'; c.fill(); }
  circ(c, x, y, r, `rgba(0,0,0,${.7 * hundida})`);
  c.restore();
}

function creaCanvas(padre) {
  const cv = document.createElement('canvas');
  cv.width = 1080; cv.height = 1920;
  cv.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px';
  padre.appendChild(cv);
  return cv;
}

/* ═════════ S13 · la blanca cae ═════════ */
const S13 = {
  id: 'S13', dur: 8 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, '#020204');
    const [, amigos] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.amigos)]);
    this.gato = amigos;
    this.cv = creaCanvas(esc);
    this.vin = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:radial-gradient(ellipse 75% 60% at 55% 56%,transparent 45%,rgba(0,0,0,.92) 100%)');
    this.eh = ancla(esc, 330, 420, etiqueta('¿eh?', { tam: 150 }));
    this.para = ancla(esc, 510, 450, etiqueta('pará…', { tam: 180, fondo: TINTA, color: '#fff' }));
    this.no = ancla(esc, 505, 500, `<div style="font:900 440px/1 PopVR;color:#fff;-webkit-text-stroke:36px ${TINTA};paint-order:stroke fill;text-shadow:22px 28px 0 ${NAR};letter-spacing:-.04em">NO</div>`);
    this.fl = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:#fff;opacity:0');
  },
  dibuja(t) {
    const congela = 3 * CUADRO;
    const tau = Math.min(t, T_CAE);
    const despues = Math.max(0, t - T_CAE - congela);       // tiempo después del congelado
    const c = this.cv.getContext('2d');
    const p = tau / T_CAE;
    // cámara: se acerca a la tronera de abajo a la derecha
    const e = Math.pow(p, 1.35);
    let z = 1.2 * Math.pow(3.3 / 1.2, e);
    const punch = despues > 0 ? outBack(tramo(despues, 0, .16), 2.6) : 0;
    z *= 1 + .26 * punch + .05 * despues;
    const [tx, ty] = temblor(tau, 11 * p * p * p);
    const [px, py] = temblor(despues, despues > 0 ? 26 * Math.exp(-despues * 11) : 0, 4);
    const sx = lerp(794, 660, inOut(p)) + tx + px, sy = lerp(1548, 1110, inOut(p)) + ty + py;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1080, 1920);
    c.setTransform(z, 0, 0, z, sx - 603 * z, sy - 1320 * z);
    interfaz(c, this.gato);
    // la blanca
    const [bx, by] = posBlanca(tau);
    let dist = 0, ant = posBlanca(0);
    for (let i = 1; i <= 40; i++) { const q = posBlanca(tau * i / 40); dist += Math.hypot(q[0] - ant[0], q[1] - ant[1]); ant = q; }
    const cae = tramo(tau, T_CAE - .1, .1);
    const traga = tramo(despues, 0, .14);
    if (traga < 1) {
      // estela corta para que se lea el movimiento en cámara lenta
      for (let i = 5; i >= 1 && cae === 0; i--) {
        const [ex, ey] = posBlanca(Math.max(0, tau - i * .045));
        if (Math.hypot(ex - bx, ey - by) > 3) circ(c, ex, ey, 12 - i * 1.3, `rgba(255,255,255,${.15 - i * .024})`);
      }
      bolaBlanca(c, bx, by, 12.5 * (1 - .12 * cae - .7 * inCubic(traga)), dist / 12.5, clamp(.35 * cae + .65 * traga));
    }
    const des = despues > 0 ? tramo(despues, 0, .1) : 0;
    this.cv.style.filter = des ? `saturate(${1 - .93 * des}) contrast(${1 + .18 * des}) brightness(${1 - .12 * des})` : 'none';
    this.vin.style.opacity = .25 + .6 * p * p + .15 * des;
    this.fl.style.opacity = t >= T_CAE + congela && t < T_CAE + congela + CUADRO * 1.5 ? .55 : 0;
    // textos, uno por pulso, cada vez más grandes
    const entra = (el, ini, fin, rot) => {
      const k = tramo(t, ini, .17);
      const [vx, vy] = temblor(t, t > ini ? 3 + 9 * p : 0, ini);
      pon(el, t < ini || t >= fin ? { o: 0 } : { s: lerp(.3, 1, outBack(k, 2.4)), r: rot + 8 * (1 - outCubic(k)), x: vx, y: vy });
    };
    entra(this.eh, 2 * PULSO, 4 * PULSO, -5);
    entra(this.para, 4 * PULSO, 5 * PULSO, 4);
    const kn = tramo(t, 5 * PULSO, .17), golpe = resorte(despues, 5, 9);
    const [nx, ny] = temblor(t, t < T_CAE ? 14 : 24 * Math.exp(-despues * 9), 2);
    pon(this.no, t < 5 * PULSO ? { o: 0 } : {
      s: lerp(2.2, 1, outQuint(kn)) * (1 + .1 * golpe) * (1 + .04 * (t - 5 * PULSO)),
      r: -6, x: t < T_CAE && t > T_CAE - .001 ? 0 : nx, y: ny, o: Math.min(1, .3 + kn * 3),
    });
  },
};

/* ═════════ S14 · panel de resultado ═════════ */
const S14 = {
  id: 'S14', dur: 6 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, '#020204');
    const [, amigos, stick] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.amigos), cargaImagen(rutas.stickers)]);
    this.todo = crea(esc, 'left:0;top:0;width:1080px;height:1920px');
    const cv = creaCanvas(this.todo);
    const c = cv.getContext('2d');
    c.setTransform(1.3846, 0, 0, 1.3846, 0, -30);
    interfaz(c, amigos);
    this.velo = crea(this.todo, 'left:-40px;top:-40px;width:1160px;height:2000px;background:#000');
    this.panel = crea(this.todo, 'left:0;top:230px;width:1080px;height:1800px;background:#161616;border-radius:44px 44px 0 0;box-shadow:0 -20px 60px rgba(0,0,0,.6)');
    const P = this.panel;
    const trozo = x => `<div style="width:92px;height:92px;border-radius:50%;background:url(${x}) center/cover"></div>`;
    const solo = dx => { const k = document.createElement('canvas'); k.width = k.height = 88; const q = k.getContext('2d'); if (dx) avatarJXS(q, 44, 44, 44); else avatarGato(q, 44, 44, 44, null); return k.toDataURL(); };   // lienzo sin imágenes: no se «mancha»
    const fotoGato = amigos
      ? `<div style="width:92px;height:92px;border-radius:50%;overflow:hidden">${cara(amigos, 0, 92)}</div>` : trozo(solo(0));
    crea(P, 'left:494px;top:30px;width:92px;height:9px;border-radius:5px;background:#777');
    crea(P, 'left:60px;top:100px;width:960px;text-align:center;font:800 57px/1.38 PopVR;color:#fff', 'QUEDASTE EN SEGUNDO PUESTO<br>LUGAR');
    const fila = (y, n, foto, nombre, mia) => crea(P,
      `left:60px;top:${y}px;width:920px;height:162px;border-radius:34px;display:flex;align-items:center;gap:30px;padding:0 36px;font:700 52px PopVR;color:#fff;` +
      (mia ? `background:#2f1d11;border:4px solid ${NAR}` : ''),
      `<span style="width:30px">${n}</span>${foto}<span style="flex:1">${nombre}</span><span style="font-weight:600;color:#cfcfcf;font-size:46px">0 pts</span>`);
    this.f1 = fila(330, 1, fotoGato, 'playwithme', false);
    this.f2 = fila(510, 2, trozo(solo(1)), 'Tú', true);
    const boton = (y, texto, bg, borde) => crea(P,
      `left:60px;top:${y}px;width:920px;height:136px;border-radius:68px;background:${bg};border:3px solid ${borde};text-align:center;font:700 54px/128px PopVR;color:#fff`, texto);
    this.b1 = boton(730, 'Jugar de nuevo', NAR, '#ffa766');
    this.b2 = boton(892, 'Salir de la sala', '#262626', '#555');
    this.rayos = ancla(this.todo, 510, 1075, `<svg width="1300" height="900" viewBox="-650 -450 1300 900">${Array.from({ length: 16 }, (_, i) => {
      const a2 = i / 16 * Math.PI * 2 + .2, x = Math.cos(a2), y = Math.sin(a2);
      return `<line x1="${x * 470}" y1="${y * 300}" x2="${x * 590}" y2="${y * 385}" stroke="${i % 2 ? AMA : '#fff'}" stroke-width="18" stroke-linecap="round"/>`;
    }).join('')}</svg>`);
    this.sello = ancla(this.todo, 510, 1075, `<div style="background:${NAR};padding:18px;box-shadow:20px 26px 0 rgba(0,0,0,.65)">
      <div style="border:10px solid ${CREMA};padding:14px 46px 20px;text-align:center;font:900 156px/1.02 PopVR;color:${TINTA};letter-spacing:-.02em;white-space:nowrap">SEGUNDO<br><span style="color:#fff">DE DOS</span></div></div>`);
    this.risa = ancla(this.todo, 530, 1640, pegatina(stick, 1, 720));
    this.risa.hijo.style.filter = 'drop-shadow(0 -6px 30px rgba(0,0,0,.6)) drop-shadow(16px 20px 0 rgba(0,0,0,.55))';
  },
  dibuja(t) {
    const sube = tramo(t, 0, .26);
    this.velo.style.opacity = .74 * outCubic(sube);
    pon(this.panel, { y: lerp(1500, 0, outBack(sube, .9)) });
    [this.f1, this.f2, this.b1, this.b2].forEach((el, i) => {
      const k = tramo(t, .1 + i * .05, .2);
      pon(el, { x: lerp(i % 2 ? 160 : -160, 0, outBack(k, 1.5)), o: tramo(t, .1 + i * .05, .07) });
    });
    const H = 3 * PULSO;                                  // el sello pega en el pulso 3
    const cae = tramo(t, H - 4 * CUADRO, 4 * CUADRO);
    const tras = Math.max(0, t - H);
    pon(this.sello, t < H - 4 * CUADRO ? { o: 0 } : {
      s: t < H ? lerp(3, .94, inCubic(cae)) : 1 - .06 * Math.exp(-tras * 20) + .07 * resorte(tras, 5, 10),
      r: t < H ? lerp(-22, -8, cae) : -8 + 1.5 * resorte(tras, 4, 8),
      o: tramo(t, H - 4 * CUADRO, 2 * CUADRO),
    });
    pon(this.rayos, t < H || tras > .25 ? { o: 0 } : { s: lerp(.8, 1.2, outQuint(tramo(tras, 0, .25))), r: -8, o: 1 - tramo(tras, .08, .17) });
    const [vx, vy] = temblor(t, t >= H ? 24 * Math.exp(-tras * 13) : 0, 1);
    pon(this.todo, { x: vx, y: vy, s: 1 + (t >= H ? .02 : 0) });
    const asoma = tramo(t, 4 * PULSO, .24);
    const carcajada = t > 4 * PULSO + .2 ? Math.abs(Math.sin((t - 4 * PULSO) * Math.PI / PULSO * 2)) : 0;
    pon(this.risa, t < 4 * PULSO ? { o: 0 } : { y: lerp(620, 0, outBack(asoma, 1.6)) - 26 * carcajada, r: -5 - 12 * (1 - asoma) + 3 * Math.sin(t * 18), s: 1 });
  },
};

/* ═════════ S15 · la sala ═════════ */
const NOMBRES = ['Michi', 'Toby', 'Lola', 'Rulo', 'Pandi', 'Sapo'];
const onda = (color, n = 5) => `<div style="display:flex;gap:7px;align-items:center;height:54px">${Array.from({ length: n }, () => `<i style="display:block;width:11px;height:20px;border-radius:6px;background:${color}"></i>`).join('')}</div>`;
function mueveOnda(el, t, semilla, alto = 50) {
  el.querySelectorAll('i').forEach((b, i) => {
    b.style.height = 12 + alto * Math.pow(Math.abs(Math.sin(t * 13 + i * 1.9 + semilla * 2.3) * Math.sin(t * 5.3 + i + semilla)), .6) + 'px';
  });
}
const S15 = {
  id: 'S15', dur: 6 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, '#14101c');
    const [, amigos] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.amigos)]);
    this.fr = franjas(esc, [[-40, 190, MARRON], [170, 60, NAR], [800, 90, NAR], [910, 300, MARRON]]);
    this.fr.style.opacity = .55;
    this.titulo = ancla(esc, 510, 272, etiqueta('Hasta 6 en la sala', { tam: 82 }));
    this.halo = ancla(esc, 510, 606, `<div style="width:500px;height:500px;border-radius:50%;background:${NAR};box-shadow:18px 22px 0 rgba(0,0,0,.5)"></div>`);
    this.num = ancla(esc, 510, 606, `<div style="font:900 440px/1 PopVR;color:#fff;text-shadow:14px 18px 0 ${TINTA};width:600px;text-align:center">1</div>`);
    this.asientos = NOMBRES.map((n, i) => {
      const x = 210 + (i % 3) * 300, y = 1018 + Math.floor(i / 3) * 325;
      const vacio = ancla(esc, x, y, `<svg width="286" height="286" viewBox="0 0 250 250"><circle cx="125" cy="125" r="112" fill="rgba(11,11,18,.85)" stroke="#8a8399" stroke-width="8" stroke-dasharray="26 22"/>
        <path d="M125 90V160M90 125H160" stroke="#8a8399" stroke-width="14" stroke-linecap="round"/></svg>`);
      const aro = ancla(esc, x, y, `<div style="width:298px;height:298px;border-radius:50%;border:12px solid ${VERDE}"></div>`);
      const foto = ancla(esc, x, y, `<div style="width:284px;height:284px;border-radius:50%;overflow:hidden;background:${RESPALDO_AMIGOS[i][0]};border:9px solid ${VERDE};box-shadow:12px 15px 0 rgba(0,0,0,.55)">
        <div style="margin:-9px">${cara(amigos, i, 284)}</div></div>`);
      const nombre = ancla(esc, x, y + 150, etiqueta(n, { tam: 46, peso: 800, pad: '0 .5em' }));
      const globo = ancla(esc, x + 96, y - 100, `<div style="background:#fff;border-radius:30px;padding:8px 22px;box-shadow:7px 9px 0 rgba(0,0,0,.45);position:relative">${onda('#16A34A')}
        <div style="position:absolute;left:24px;bottom:-13px;width:28px;height:28px;background:#fff;transform:rotate(45deg)"></div></div>`);
      return { vacio, aro, foto, nombre, globo };
    });
    // franja de voces que llena el pie de la pantalla
    this.pie = ancla(esc, 540, 1730, `<div style="display:flex;gap:17px;align-items:center;height:300px">${Array.from({ length: 30 }, (_, i) => `<i style="display:block;width:20px;height:30px;border-radius:10px;background:${[VERDE, VERDE, NAR, AMA][i % 4]}"></i>`).join('')}</div>`);
    const r = azar(65);
    this.papel = Array.from({ length: 40 }, () => {
      const el = ancla(esc, 510, 606, `<div style="width:${18 + r() * 18}px;height:${34 + r() * 20}px;background:${[AMA, '#fff', VERDE, NAR, '#38BDF8'][Math.floor(r() * 5)]}"></div>`);
      return { el, a: r() * Math.PI * 2, v: 500 + r() * 800, g: r() * 900 - 450 };
    });
    esc.appendChild(this.titulo);
  },
  dibuja(t) {
    const i6 = Math.min(5, Math.floor(t / PULSO));
    const fase = t - i6 * PULSO;
    this.fr.style.transform = `translateX(${t * 40 + 12 * i6}px)`;
    pon(this.titulo, { s: lerp(.6, 1, outBack(tramo(t, 0, .2), 2)), r: -3 });
    const cifra = this.num.hijo.firstElementChild, disco = this.halo.hijo.firstElementChild;
    cifra.textContent = i6 + 1;
    const k = tramo(fase, 0, .16);
    const lleno = i6 === 5;
    disco.style.background = lleno ? AMA : NAR;
    cifra.style.color = lleno ? TINTA : '#fff';
    cifra.style.textShadow = lleno ? '14px 18px 0 #fff' : `14px 18px 0 ${TINTA}`;
    pon(this.num, { s: lerp(1.5, 1, outBack(k, 2.2)), y: lerp(-70, 0, outBack(k, 2.2)), r: (i6 % 2 ? 4 : -4) * (1 - k) - 3 });
    pon(this.halo, { s: 1 + .13 * Math.exp(-fase * 14) + (lleno ? .05 : 0) });
    this.asientos.forEach((a, i) => {
      const t0 = i * PULSO, u = t - t0;
      pon(a.vacio, u < .07 ? {} : { o: 0 });
      if (u < 0) { [a.aro, a.foto, a.nombre, a.globo].forEach(e => pon(e, { o: 0 })); return; }
      const q = tramo(u, 0, .2), aplasta = resorte(u - .1, 5, 10) * .2;
      pon(a.foto, { s: lerp(.15, 1, outBack(q, 2.3)), sx: 1 + aplasta, sy: 1 - aplasta, y: lerp(90, 0, outCubic(q)) });
      const an = (u % (PULSO * 2)) / (PULSO * 2);
      pon(a.aro, u < .15 ? { o: 0 } : { s: 1 + .2 * outCubic(an), o: .8 * (1 - an) });
      pon(a.nombre, { s: outBack(tramo(u, .07, .17)), r: -3 });
      const g = tramo(u, .08, .18);
      pon(a.globo, u < .08 ? { o: 0 } : { s: outBack(g, 2.6), r: 6 - 20 * (1 - g) });
      mueveOnda(a.globo, t, i, 40);
    });
    const nivel = (i6 + 1) / 6;
    this.pie.querySelectorAll('i').forEach((b, i) => {
      b.style.height = 24 + 240 * nivel * Math.pow(Math.abs(Math.sin(t * 11 + i * .8) * Math.sin(t * 4.3 + i * .37)), .7) * (.45 + .55 * Math.sin(Math.PI * (i + .5) / 30)) + 'px';
    });
    const u = t - 5 * PULSO;
    this.papel.forEach(p => {
      if (u < 0) return pon(p.el, { o: 0 });
      const d = p.v * (1 - Math.exp(-u * 5)) / 2.2;
      pon(p.el, { x: Math.cos(p.a) * d * 1.3, y: Math.sin(p.a) * d + 500 * u * u, r: p.g * u * 2, o: 1 });
    });
  },
};

/* ═════════ S16 · seis minijuegos ═════════ */
const svg = (cuerpo) => `<svg width="900" height="800" viewBox="-450 -400 900 800" style="overflow:visible">${cuerpo}</svg>`;
const bola = (x, y, r, col, num, id = '') => `<g ${id} transform="translate(${x} ${y})"><ellipse cx="14" cy="${r * .92}" rx="${r * .95}" ry="${r * .24}" fill="#000" opacity=".3"/>
  <circle r="${r}" fill="${col}" stroke="${TINTA}" stroke-width="${r * .07}"/>
  <g class="gira"><circle r="${r * .48}" fill="#fff"/><text y="${r * .21}" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="${r * .6}" fill="${TINTA}">${num}</text></g>
  <path d="M ${-r * .72} ${-r * .2} A ${r * .76} ${r * .76} 0 0 1 ${-r * .15} ${-r * .74}" stroke="#fff" stroke-width="${r * .12}" stroke-linecap="round" fill="none" opacity=".75"/></g>`;

const rombo = 'M0 -88L58 0L0 88L-58 0Z';
const carta = (col, n) => `<g><rect x="-112" y="-165" width="224" height="330" rx="28" fill="#fff" stroke="${TINTA}" stroke-width="9"/>
  <rect x="-90" y="-143" width="180" height="286" rx="16" fill="${col}"/><path d="${rombo}" fill="#fff"/>
  <text y="38" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="108" fill="${col}">${n}</text>
  <text x="-62" y="-92" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="46" fill="#fff">${n}</text></g>`;

const PUNTOS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const ficha = (a, b) => `<rect x="-52" y="-262" width="104" height="262" rx="18" fill="#C9B79C" stroke="${TINTA}" stroke-width="8"/>
  <rect x="-74" y="-262" width="108" height="262" rx="18" fill="${CREMA}" stroke="${TINTA}" stroke-width="8"/><path d="M-62 -131H22" stroke="${TINTA}" stroke-width="7"/>
  ${[[a, -196], [b, -66]].map(([n, cy]) => PUNTOS[n].map(([x, y]) => `<circle cx="${-20 + x * 28}" cy="${cy + y * 34}" r="11.5" fill="${TINTA}"/>`).join('')).join('')}`;

// recorrido del tablero en cruz (casillas)
const CRUZ = [[-1, -5], [0, -5], [1, -5], [1, -4], [1, -3], [1, -2], [1, -1], [2, -1], [3, -1], [4, -1], [5, -1], [5, 0], [5, 1], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [0, 5], [-1, 5], [-1, 4], [-1, 3], [-1, 2], [-1, 1], [-2, 1], [-3, 1], [-4, 1], [-5, 1], [-5, 0], [-5, -1], [-4, -1], [-3, -1], [-2, -1], [-1, -1], [-1, -2], [-1, -3], [-1, -4]];
const canica = (col) => `<g><ellipse cx="7" cy="20" rx="25" ry="10" fill="#000" opacity=".35"/><circle r="28" fill="${col}" stroke="${TINTA}" stroke-width="6"/><circle cx="-9" cy="-10" r="8" fill="#fff" opacity=".85"/></g>`;

const DIBUJO = 'M -150 -10 C -150 -90 -110 -110 -112 -200 L -40 -128 C -12 -138 22 -138 48 -128 L 120 -200 C 118 -110 158 -90 158 -10 C 158 90 80 140 4 140 C -74 140 -150 90 -150 -10 M -76 -26 L -46 -26 M 54 -26 L 84 -26 M -16 30 L 4 48 L 24 30 M 4 48 C -6 84 -40 84 -54 66 M 4 48 C 14 84 48 84 62 66 M -96 40 L -205 22 M -96 64 L -200 82 M 104 40 L 213 22 M 104 64 L 208 82';

const JUEGOS = [
  { nombre: ['8-Ball', 'Pool'], escala: 1.14, fondo: '#1D8FBB', oscuro: '#146C90', etq: '#fff', tinta: TINTA, sombra: TINTA,
    arte: () => svg(`<circle r="330" fill="#146C90"/><g id="chicas">${bola(-260, -200, 74, '#FBBF24', 1)}${bola(270, -175, 66, '#DC2626', 3)}</g>
      ${bola(40, -30, 215, '#15151B', 8, 'id="ocho"')}
      <g id="taco" ><path d="M-560 430 L-188 150 L-168 176 L-520 484 Z" fill="#E3B45F" stroke="${TINTA}" stroke-width="9"/><path d="M-200 159 L-176 141 L-156 167 L-180 185 Z" fill="#fff" stroke="${TINTA}" stroke-width="7"/></g>`),
    anima(el, u) {
      const k = u < .09 ? -inCubic(u / .09) * 0 - outCubic(u / .09) * 1 : u < .15 ? lerp(-1, 1, inCubic((u - .09) / .06)) : 1;
      el.querySelector('#taco').setAttribute('transform', `translate(${k * 46} ${-k * 36})`);
      const h = Math.max(0, u - .15), o = el.querySelector('#ocho');
      o.setAttribute('transform', `translate(${40 + 90 * outCubic(clamp(h / .2))} ${-30 - 70 * outCubic(clamp(h / .2))})`);
      o.querySelector('.gira').setAttribute('transform', `rotate(${h * 700})`);
      el.querySelector('#chicas').setAttribute('transform', `translate(0 ${-u * 60})`);
    } },
  { nombre: ['Knife', 'Challenge'], escala: 1.08, fondo: '#D9362F', oscuro: '#A8231F', etq: TINTA, tinta: '#fff', sombra: AMA,
    arte: () => {
      const hoja = `<path d="M-20 100 L-20 -5 Q-18 -60 18 -90 L22 100 Z" fill="#E8EDF2" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/>
        <rect x="-36" y="96" width="72" height="24" rx="8" fill="${AMA}" stroke="${TINTA}" stroke-width="8"/><rect x="-25" y="118" width="50" height="115" rx="20" fill="#3B2A20" stroke="${TINTA}" stroke-width="8"/><circle cy="152" r="7" fill="${AMA}"/><circle cy="194" r="7" fill="${AMA}"/>`;
      return svg(`<circle r="330" fill="#A8231F"/><g id="blanco"><g id="rueda">
        ${[35, 150, 265].map(a => `<g transform="rotate(${a}) translate(0 210)">${hoja}</g>`).join('')}
        <circle r="235" fill="#8A4B22" stroke="${TINTA}" stroke-width="12"/><circle r="200" fill="#E7B877"/>
        ${[160, 118, 76].map(r => `<circle r="${r}" fill="none" stroke="#B9824A" stroke-width="13"/>`).join('')}<circle r="34" fill="#8A4B22"/>
        <path d="M20 30 L90 150 M-40 -20 L-150 -90" stroke="#B9824A" stroke-width="10" stroke-linecap="round"/></g></g>
        <g id="vuela">${hoja}</g>
        <g id="chispa" stroke="#fff" stroke-width="16" stroke-linecap="round"><path d="M-80 240L-150 270M80 240L150 270M-60 280L-100 340M60 280L100 340"/></g>`);
    },
    anima(el, u) {
      const G = .14, k = tramo(u, 0, G), h = Math.max(0, u - G);
      const giro = 25 + u * 210;
      el.querySelector('#rueda').setAttribute('transform', `rotate(${giro})`);
      el.querySelector('#blanco').setAttribute('transform', `translate(0 ${-90 - (u >= G ? 46 * Math.exp(-h * 18) : 0)})`);
      const v = el.querySelector('#vuela');
      if (u < G) v.setAttribute('transform', `translate(0 ${lerp(520, 120, inCubic(k))}) scale(1 ${1 + .18 * k})`);
      else v.setAttribute('transform', `translate(0 ${-90 - 46 * Math.exp(-h * 18)}) rotate(${giro - (25 + G * 210)}) translate(0 ${210 + 14 * resorte(h, 9, 14)})`);
      el.querySelector('#chispa').setAttribute('opacity', u >= G && u < G + .1 ? 1 : 0);
    } },
  { nombre: ['One', 'Card'], escala: 1.14, fondo: '#15945A', oscuro: '#0E6E42', etq: '#fff', tinta: TINTA, sombra: AMA,
    arte: () => svg(`<circle r="330" fill="#0E6E42"/>${[['#DC2626', '7'], ['#2563EB', '3'], ['#F59E0B', '9'], ['#15151B', '5']].map(([c, n], i) => `<g class="c" data-i="${i}">${carta(c, n)}</g>`).join('')}
      <g id="una">${carta(NAR, '1')}</g>`),
    anima(el, u) {
      const k = outBack(tramo(u, 0, .2), 1.6);
      el.querySelectorAll('.c').forEach(g => {
        const i = +g.dataset.i, a = [-54, -30, 30, 54][i] * k;
        g.setAttribute('transform', `translate(0 290) rotate(${a}) translate(0 -300)`);
      });
      const q = tramo(u, .08, .17);
      el.querySelector('#una').setAttribute('transform', `translate(0 ${lerp(60, -110, outBack(q, 2.6))}) rotate(${lerp(-14, 4, outCubic(q))}) scale(${lerp(.8, 1.18, outBack(q, 2))})`);
    } },
  { nombre: ['Draw &', 'Guess'], escala: 1.1, fondo: AMA, oscuro: '#E59E0B', etq: TINTA, tinta: '#fff', sombra: '#fff',
    arte: () => svg(`<circle r="345" fill="#E59E0B"/><g transform="rotate(-3)"><rect x="-290" y="-285" width="610" height="560" rx="30" fill="#000" opacity=".28"/>
      <rect x="-305" y="-305" width="610" height="560" rx="30" fill="#fff" stroke="${TINTA}" stroke-width="11"/>
      ${[-230, -138, -46, 46, 138, 230].map(x => `<rect x="${x - 13}" y="-340" width="26" height="70" rx="13" fill="#6B7280" stroke="${TINTA}" stroke-width="6"/>`).join('')}
      <path id="trazo" d="${DIBUJO}" fill="none" stroke="${TINTA}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 10) scale(1.05)"/></g>
      <g id="lapiz"><path d="M0 0 L22 -56 L56 -22 Z" fill="#F2D2A2" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/><path d="M0 0 L8 -20 L20 -8 Z" fill="${TINTA}"/>
        <path d="M22 -56 L190 -224 L224 -190 L56 -22 Z" fill="${NAR}" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/><path d="M190 -224 L214 -248 Q232 -260 248 -240 Q262 -228 248 -214 L224 -190 Z" fill="#F472B6" stroke="${TINTA}" stroke-width="8" stroke-linejoin="round"/></g>
      <g id="adivina"><path d="M150 205 H430 Q460 205 460 235 V300 Q460 330 430 330 H250 L190 375 L205 330 H150 Q120 330 120 300 V235 Q120 205 150 205Z" fill="${VERDE}" stroke="${TINTA}" stroke-width="10"/>
        <text x="290" y="293" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="72" fill="#fff">¡gato!</text></g>`),
    anima(el, u) {
      const p = el.querySelector('#trazo'), L = p.getTotalLength(), k = clamp(u / .24);
      p.style.strokeDasharray = `${k * L} ${L + 40}`;
      p.style.opacity = k > 0 ? 1 : 0;
      const q = p.getPointAtLength(k * L), a = -3 * Math.PI / 180;
      let x = q.x * 1.05, y = q.y * 1.05 + 10;
      [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      const s = outCubic(tramo(u, .23, .08));
      el.querySelector('#lapiz').setAttribute('transform', `translate(${lerp(x, 250, s)} ${lerp(y, -190, s)})`);
      const g = tramo(u, .22, .1);
      el.querySelector('#adivina').setAttribute('transform', `translate(290 ${g > 0 ? 250 : 290}) scale(${g > 0 ? outBack(g, 2.6) : 0}) translate(-290 -290)`);
    } },
  { nombre: ['Dominoes'], escala: 1.1, fondo: MARRON, oscuro: '#5E1F0C', etq: CREMA, tinta: TINTA, sombra: NAR,
    arte: () => svg(`<circle r="345" fill="#5E1F0C"/><rect x="-430" y="170" width="860" height="34" rx="17" fill="${NAR}"/>
      ${[[6, 4], [3, 5], [2, 6], [5, 1], [4, 4]].map(([a, b]) => `<g class="f">${ficha(a, b)}</g>`).join('')}
      <g id="dedo">${bola(0, 0, 56, AMA, 9)}</g>`),
    anima(el, u) {
      const fs = [...el.querySelectorAll('.f')];
      fs.forEach((f, i) => {
        const k = clamp((u - .05 - i * .045) / .11);
        const fin = i < 4 ? 50 - i * 3 : 84;
        const a = fin * inCubic(k) - (k >= 1 ? 6 * Math.abs(resorte(u - .16 - i * .045, 6, 16)) : 0);
        f.setAttribute('transform', `translate(${-262 + i * 150} 170) rotate(${a} 34 0)`);
      });
      const d = tramo(u, 0, .05);
      el.querySelector('#dedo').setAttribute('transform', `translate(${lerp(-470, -362, inCubic(d)) - 20 * tramo(u, .06, .12)} 114)`);
      el.querySelector('#dedo .gira').setAttribute('transform', `rotate(${lerp(-200, 0, d) - 80 * tramo(u, .06, .12)})`);
    } },
  { nombre: ['Jackaroo'], escala: 1.04, fondo: '#0F766E', oscuro: '#0A5750', etq: AMA, tinta: TINTA, sombra: TINTA,
    arte: () => {
      const P = 62;
      return svg(`<g transform="rotate(-4)">
        <path id="tabla" d="M-124 -372 H124 V-124 H372 V124 H124 V372 H-124 V124 H-372 V-124 H-124 Z" fill="#F3D9AE" stroke="${TINTA}" stroke-width="14" stroke-linejoin="round"/>
        ${CRUZ.map(([x, y]) => `<circle cx="${x * P}" cy="${y * P}" r="21" fill="#A8753F"/>`).join('')}
        ${[[0, -1, '#DC2626'], [1, 0, '#2563EB'], [0, 1, '#16A34A'], [-1, 0, '#FBBF24']].map(([dx, dy, c]) => [1, 2, 3, 4].map(n => `<circle cx="${dx * n * P}" cy="${dy * n * P}" r="21" fill="${c}" stroke="${TINTA}" stroke-width="4"/>`).join('')).join('')}
        <circle r="34" fill="${NAR}" stroke="${TINTA}" stroke-width="7"/>
        ${[[3, -1, '#2563EB'], [-1, 4, '#16A34A'], [-5, 0, '#FBBF24']].map(([x, y, c]) => `<g transform="translate(${x * P} ${y * P})">${canica(c)}</g>`).join('')}
        <g id="salta">${canica('#DC2626')}</g></g>
        <g id="c1">${carta('#DC2626', '4').replace('<g>', '<g transform="scale(.66)">')}</g><g id="c2">${carta('#15151B', 'K').replace('<g>', '<g transform="scale(.66)">')}</g>`);
    },
    anima(el, u) {
      const paso = .075, n = Math.min(4, Math.floor(u / paso)), k = clamp((u - n * paso) / paso);
      const a = CRUZ[n + 7], b = CRUZ[n + 8], q = n >= 4 ? 0 : k;
      const salto = Math.sin(Math.PI * q) * 90;
      el.querySelector('#salta').setAttribute('transform', `translate(${lerp(a[0], b[0], q) * 62} ${lerp(a[1], b[1], q) * 62 - salto}) scale(${1.35 + salto / 300})`);
      const e = outBack(tramo(u, .02, .2), 1.7);
      el.querySelector('#c1').setAttribute('transform', `translate(${lerp(-640, -300, e)} 280) rotate(${lerp(-60, -16, e)})`);
      el.querySelector('#c2').setAttribute('transform', `translate(${lerp(640, 300, e)} -270) rotate(${lerp(60, 14, e)})`);
    } },
];

const S16 = {
  id: 'S16', dur: 6 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, TINTA);
    await cargaFuentes(rutas);
    this.hojas = JUEGOS.map((j, i) => {
      const h = crea(esc, `left:0;top:0;width:1080px;height:1920px;overflow:hidden;background:${j.fondo}`);
      const fr = franjas(h, [[-10, 150, j.oscuro], [800, 260, j.oscuro]]);
      const arte = ancla(h, 510, 715, j.arte());
      const lineas = j.nombre.length;
      const nombres = j.nombre.map((n, k) => {
        const el = ancla(h, 510, lineas === 2 ? 1206 + k * 212 : 1270, etiqueta(n, { tam: 176, fondo: j.etq, color: j.tinta, sombra: j.sombra, pad: '.0em .24em', interl: 1.14 }));
        return el;
      });
      // tamaño justo: el renglón más ancho entra en 820 px
      const anchos = nombres.map(e => e.hijo.firstElementChild.scrollWidth || 600);
      nombres.forEach(e => {
        const tam = Math.min(lineas === 1 ? 190 : 176, 176 * (lineas === 1 ? 830 : 820) / Math.max(...anchos));
        e.hijo.firstElementChild.style.fontSize = tam + 'px';
      });
      const num = ancla(h, 510, 228, etiqueta(`${i + 1}/6`, { tam: 68, fondo: TINTA, color: '#fff', sombra: 'rgba(0,0,0,.3)', pad: '.02em .5em' }));
      const puntos = ancla(h, 510, 312, `<div style="display:flex;gap:16px">${Array.from({ length: 6 }, (_, k) => `<i style="display:block;width:${k === i ? 62 : 24}px;height:18px;border-radius:9px;background:${k <= i ? '#fff' : 'rgba(0,0,0,.35)'}"></i>`).join('')}</div>`);
      return { h, fr, arte, nombres, num, puntos };
    });
    this.barrido = crea(esc, 'left:0;top:0;width:1080px;height:1920px;pointer-events:none');
  },
  dibuja(t) {
    const i = clamp(Math.floor(t / PULSO + 1e-6), 0, 5), u = t - i * PULSO;
    this.hojas.forEach((h, k) => { h.h.style.display = k === i ? 'block' : 'none'; });
    const { fr, arte, nombres, num } = this.hojas[i];
    fr.style.transform = `translateX(${u * 220}px)`;
    const k = tramo(u, 0, .17);
    pon(arte, { s: lerp(.72, 1, outBack(k, 2)) * (1 + .1 * u) * JUEGOS[i].escala, r: (i % 2 ? 7 : -7) * (1 - outCubic(k)) });
    nombres.forEach((n, j) => {
      const q = tramo(u, j * .03, .14);
      pon(n, { x: lerp((i + j) % 2 ? 420 : -420, 0, outBack(q, 1.3)), r: -3 });
    });
    pon(num, { s: lerp(1.4, 1, outBack(tramo(u, 0, .15), 2)), r: -3 });
    JUEGOS[i].anima(arte, u);
    // franja de corte: 3 cuadros
    const f = Math.floor(u / CUADRO + .01);
    if (i > 0 && f < 2) {
      const x = f === 0 ? -200 : 760;
      this.barrido.innerHTML = [[x, 420, NAR], [x + 430, 190, AMA], [x + 630, 110, MARRON]].map(([a, w, c]) =>
        `<div style="position:absolute;left:${a}px;top:-100px;width:${w}px;height:2120px;background:${c === MARRON && JUEGOS[i].fondo === MARRON ? CREMA : c};transform:skewX(-18deg)"></div>`).join('');
    } else if (i < 5 && u > PULSO - CUADRO) {
      this.barrido.innerHTML = `<div style="position:absolute;left:-460px;top:-100px;width:520px;height:2120px;background:${NAR};transform:skewX(-18deg)"></div>`;
    } else this.barrido.innerHTML = '';
  },
};

/* ═════════ S17 · stickers con audio ═════════ */
// [celda, grito, x, y, giro, pulso de golpe, color de la etiqueta]
const PEGADAS = [
  [0, '¿EH?', 290, 630, -6, 0, AMA], [4, 'BRUH', 765, 650, 7, .34, '#fff'],
  [2, '¡QUÉ!', 300, 1015, 6, 1, AMA], [5, 'NOOO', 765, 1035, -7, 1.34, NAR],
  [1, 'JAJA', 300, 1400, -5, 2, '#fff'], [3, 'FAHH', 770, 1425, 8, 2.34, NAR],
];
const S17 = {
  id: 'S17', dur: 4 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, NAR);
    const [, stick] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.stickers)]);
    this.fr = franjas(esc, [[-60, 200, AMA], [200, 70, MARRON], [760, 70, MARRON], [890, 260, AMA]]);
    this.todo = crea(esc, 'left:0;top:0;width:1080px;height:1920px');
    const capaS = crea(this.todo, 'left:0;top:0'), capaE = crea(this.todo, 'left:0;top:0');   // las etiquetas siempre arriba
    this.items = PEGADAS.map(([c, grito, x, y, giro, p, col]) => {
      const der = x > 500;
      const estrella = ancla(capaS, x, y, `<svg width="640" height="640" viewBox="-320 -320 640 640">${Array.from({ length: 12 }, (_, i) => {
        const a = i / 12 * Math.PI * 2;
        return `<line x1="${Math.cos(a) * 235}" y1="${Math.sin(a) * 235}" x2="${Math.cos(a) * 300}" y2="${Math.sin(a) * 300}" stroke="#fff" stroke-width="22" stroke-linecap="round"/>`;
      }).join('')}</svg>`);
      const s = ancla(capaS, x, y, pegatina(stick, c, 450));
      s.hijo.style.filter = 'drop-shadow(14px 18px 0 rgba(60,15,0,.45))';
      // ondas de sonido hacia afuera
      const arcos = ancla(capaE, der ? 920 : 100, y - 70, `<svg width="110" height="170" viewBox="-55 -85 110 170">${[0, 1, 2].map(i =>
        `<path class="a" d="M ${-30 + i * 24} ${-24 - i * 19} Q ${-4 + i * 30} 0 ${-30 + i * 24} ${24 + i * 19}" fill="none" stroke="${TINTA}" stroke-width="13" stroke-linecap="round" transform="scale(${der ? 1 : -1} 1)"/>`).join('')}</svg>`);
      const et = ancla(capaE, x + (der ? 70 : -80), Math.min(y + 172, 1466),
        `<div style="display:flex;align-items:center;gap:14px;background:${TINTA};padding:0 24px;box-shadow:10px 12px 0 ${col}">
          <span style="font:900 56px/1.26 PopVR;color:#fff;white-space:nowrap">${grito}</span>${onda(col, 4)}</div>`);
      return { estrella, s, arcos, et, golpe: p * PULSO, giro };
    });
    this.titulo = ancla(esc, 510, 250, etiqueta('Stickers con audio', { tam: 80 }));
    this.sub = ancla(esc, 510, 372, etiqueta('de memes', { tam: 80, fondo: TINTA, color: '#fff', sombra: AMA }));
  },
  dibuja(t) {
    this.fr.style.transform = `translateX(${t * 60}px)`;
    pon(this.titulo, { s: lerp(.85, 1, outBack(tramo(t, 0, .18), 2.2)), r: -3 });
    pon(this.sub, { s: lerp(.85, 1, outBack(tramo(t, 0, .18), 2.2)), r: 2 });
    let sac = 0, semilla = 0;
    this.items.forEach((it, i) => {
      const u = t - it.golpe, baja = .14;
      if (u < -baja) return [it.estrella, it.s, it.arcos, it.et].forEach(e => pon(e, { o: 0 }));
      const k = tramo(t, it.golpe - baja, baja);
      if (u >= 0) { const a = 18 * Math.exp(-u * 18); if (a > sac) { sac = a; semilla = i; } }
      const sq = u < 0 ? -.12 * k : .24 * Math.exp(-u * 15) * Math.cos(u * 34);
      const latido = t > 3 * PULSO ? .08 * Math.exp(-(t - 3 * PULSO) * 12) : 0;
      pon(it.s, {
        y: u < 0 ? lerp(-900, 0, k * k) : 0, sx: 1 + sq, sy: 1 - sq, s: 1 + latido,
        r: it.giro + (u < 0 ? (1 - k) * it.giro * 3 : 2 * Math.sin(u * 9) * Math.exp(-u * 3)),
      });
      pon(it.estrella, u < 0 || u > .16 ? { o: 0 } : { s: lerp(.8, 1.12, outQuint(u / .16)), o: 1 - tramo(u, .07, .09) });
      pon(it.et, u < 0 ? { o: 0 } : { s: lerp(.8, 1, outBack(tramo(u, 0, .16), 2.8)), r: -it.giro * .5 });
      mueveOnda(it.et, t, i, 36);
      pon(it.arcos, u < .03 ? { o: 0 } : { s: outBack(tramo(u, .03, .15), 2) });
      it.arcos.querySelectorAll('.a').forEach((a, j) => { a.style.opacity = ((t * 9 + i) % 3) >= j ? 1 : .18; });
    });
    const [vx, vy] = temblor(t, sac, semilla);
    pon(this.todo, { x: vx, y: vy });
  },
};

/* ═════════ S18 · cierre ═════════ */
const S18 = {
  id: 'S18', dur: 8 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, TINTA);
    await cargaFuentes(rutas);
    this.fr = franjas(esc, [[-120, 190, MARRON], [90, 75, NAR], [185, 28, AMA], [850, 28, AMA], [895, 75, NAR], [990, 260, MARRON]]);
    crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:radial-gradient(ellipse 62% 34% at 47% 34%,rgba(11,11,18,.9) 40%,rgba(11,11,18,0) 100%)');
    // piso para el render 3D del tercio de abajo
    crea(esc, `left:-160px;top:1600px;width:1400px;height:640px;border-radius:50%;background:${MARRON};box-shadow:0 -14px 0 ${NAR}`);
    this.marca = ancla(esc, 510, 245, etiqueta('Rezona', { tam: 90, fondo: NAR, color: '#fff', sombra: '#fff', pad: '0 .45em' }));
    const grande = (s, col, sombra) => `<div style="font:900 262px/1 PopVR;color:${col};letter-spacing:-.035em;text-shadow:6px 7px 0 ${sombra},12px 14px 0 ${sombra},18px 21px 0 ${sombra};white-space:nowrap">${s}</div>`;
    this.voice = ancla(esc, 505, 478, grande('Voice', '#fff', NAR));
    this.room = ancla(esc, 505, 712, grande('Room', AMA, MARRON));
    this.sub = ancla(esc, 510, 920, etiqueta('6 minijuegos · hasta 6 jugadores', { tam: 46, peso: 800, pad: '.14em .45em' }));
    this.aro = ancla(esc, 510, 1090, `<div style="width:862px;height:146px;border-radius:80px;border:10px solid ${NAR}"></div>`);
    this.boton = ancla(esc, 510, 1090, `<div style="position:relative;overflow:hidden;width:848px;height:136px;border-radius:70px;background:${NAR};border:6px solid #fff;box-shadow:0 16px 0 ${MARRON};text-align:center;font:900 57px/122px PopVR;color:#fff;white-space:nowrap">
      <i style="position:absolute;top:-20px;left:0;width:90px;height:180px;background:rgba(255,255,255,.4);transform:skewX(-22deg)"></i><span style="position:relative">Abrí Rezona y sumate</span></div>`);
    this.brillo = this.boton.querySelector('i');
    const r = azar(75);
    this.papel = Array.from({ length: 34 }, () => {
      const el = ancla(esc, 510, 600, `<div style="width:${16 + r() * 16}px;height:${30 + r() * 20}px;background:${[AMA, '#fff', NAR, AMA][Math.floor(r() * 4)]}"></div>`);
      return { el, a: r() * Math.PI * 2, v: 700 + r() * 700, g: r() * 700 - 350 };
    });
    [this.marca, this.voice, this.room, this.sub, this.aro, this.boton].forEach(e => esc.appendChild(e));
  },
  dibuja(t) {
    const quieto = this.dur - .8;
    const tm = t < quieto ? t : quieto + (1 - Math.exp(-(t - quieto) * 3)) / 3;   // las franjas frenan
    this.fr.style.transform = `translateX(${-30 + tm * 26}px)`;
    const e = (el, ini, d, o) => { const k = tramo(t, ini, d); pon(el, t < ini ? { o: 0 } : o(k)); };
    e(this.marca, .03, .2, k => ({ y: lerp(-260, 0, outBack(k, 1.6)), r: -3 }));
    const sac = resorte(t - PULSO * .75, 5, 10);
    e(this.voice, .08, .2, k => ({ s: lerp(2.3, 1, outQuint(k)) + .05 * sac, r: -3, o: tramo(t, .08, .06) }));
    e(this.room, PULSO * .75 - .1, .2, k => ({ s: lerp(2.3, 1, outQuint(k)) + .05 * resorte(t - PULSO * 1.2, 5, 10), r: -3, o: Math.min(1, k * 3) }));
    e(this.sub, 2 * PULSO, .2, k => ({ x: lerp(-1100, 0, outBack(k, 1.2)), r: -3 }));
    const n = Math.floor(t / PULSO), fase = t - n * PULSO;
    const fuerza = t < quieto ? .075 : .028;
    const late = t < 3 * PULSO + .2 ? 0 : fuerza * Math.exp(-fase * 11);
    e(this.boton, 3 * PULSO, .22, k => ({ s: lerp(.2, 1, outBack(k, 2.2)) + late, r: -1.5 }));
    const q = clamp(fase / (PULSO * .85));
    pon(this.aro, t < 4 * PULSO ? { o: 0 } : { sx: 1 + .07 * outCubic(q), sy: 1 + .34 * outCubic(q), r: -1.5, o: (1 - q) * (t < quieto ? .9 : .45) });
    const paso = ((t - 4 * PULSO) % (2 * PULSO)) / .4;
    this.brillo.style.transform = `translateX(${t < 4 * PULSO ? -200 : -160 + clamp(paso) * 1100}px) skewX(-22deg)`;
    const u = t - PULSO * .75;
    this.papel.forEach(p => {
      if (u < 0 || u > 1.1) return pon(p.el, { o: 0 });
      const d = p.v * (1 - Math.exp(-u * 4.5)) / 1.7;
      pon(p.el, { x: Math.cos(p.a) * d * 1.2, y: Math.sin(p.a) * d * .8 + 620 * u * u, r: p.g * u * 2, o: 1 - tramo(u, .7, .4) });
    });
  },
};

/* ═════════ piezas compartidas de S1, S2 y las capas ═════════ */
async function cargaConRespaldo(a, b) { return (await cargaImagen(a)) || (await cargaImagen(b)); }
// recorte pegado a pantalla completa
function laminaAvatar(padre, img, filtro = '') {
  const d = crea(padre, 'left:0;top:0;width:1080px;height:1920px');
  if (img) {
    const e = document.createElement('img');
    e.src = img.src;
    e.style.cssText = `position:absolute;left:0;top:0;width:1080px;height:1920px;object-fit:contain;filter:${filtro}`;
    d.appendChild(e);
  }
  return d;
}
const PEGADO = 'drop-shadow(6px 0 0 #fff) drop-shadow(-6px 0 0 #fff) drop-shadow(0 6px 0 #fff) drop-shadow(0 -6px 0 #fff) drop-shadow(22px 26px 0 rgba(90,30,0,.5))';
const AMIGOS_S1 = [[190, 615], [890, 615], [180, 1035], [900, 1035], [220, 1370], [860, 1370]];
function burbujaAmigo(padre, img, i, x, y, lado = 236) {
  const g = ancla(padre, x, y, `<div style="width:${lado}px;height:${lado}px;border-radius:50%;overflow:hidden;background:${RESPALDO_AMIGOS[i][0]};border:10px solid ${VERDE};box-shadow:12px 15px 0 rgba(60,15,0,.5)">
    <div style="margin:-10px">${cara(img, i, lado)}</div></div>`);
  const globo = ancla(padre, x + (x < 540 ? 62 : -62), y - lado * .52, `<div style="background:#fff;border-radius:30px;padding:6px 20px;box-shadow:7px 9px 0 rgba(60,15,0,.45);position:relative">${onda('#16A34A')}
    <div style="position:absolute;${x < 540 ? 'left' : 'right'}:24px;bottom:-12px;width:26px;height:26px;background:#fff;transform:rotate(45deg)"></div></div>`);
  return { g, globo, x, y };
}
// texto de subtítulo o de grito: relleno + borde grueso redondeado + sombra dura (en SVG, para que las puntas no salgan en pico)
const medidor = document.createElement('canvas').getContext('2d');
function grito(s, { tam = 120, color = '#fff', borde = TINTA, grosor = .16, sombra = 'rgba(0,0,0,.55)' } = {}) {
  medidor.font = `900 ${tam}px PopVR`;
  medidor.letterSpacing = `${-tam * .02}px`;
  const g = tam * grosor, w = medidor.measureText(s).width + g + tam * .1, h = tam * 1.34;
  const t = (dx, dy, relleno, trazo) => `<text x="${w / 2 + dx}" y="${tam * 1.02 + dy}" text-anchor="middle" font-family="PopVR" font-weight="900" font-size="${tam}" letter-spacing="${-tam * .02}"
    fill="${relleno}" stroke="${trazo}" stroke-width="${g}" stroke-linejoin="round" paint-order="stroke">${s}</text>`;
  return `<div style="width:${w}px;height:${h}px;color:${color}"><svg width="${w}" height="${h}" style="display:block;overflow:visible">${t(tam * .06, tam * .08, sombra, sombra)}${t(0, 0, 'currentColor', borde)}</svg></div>`;
}
// achica un renglón si no entra en el ancho dado
function ajusta(el, ancho) {
  const d = el.hijo.firstElementChild, w = d.scrollWidth;
  if (w > ancho) d.style.zoom = ancho / w;
}
// golpe de entrada: de grande a 1 en pocos cuadros, con un rebote corto
const golpea = (u, desde = 2.2) => lerp(desde, 1, outQuint(clamp(u / .13))) * (1 + .09 * resorte(u - .07, 5, 12));
function rayos(padre, x, y, r0, r1, n, color, ancho, semilla) {
  const r = azar(semilla);
  return ancla(padre, x, y, `<svg width="2400" height="2400" viewBox="-1200 -1200 2400 2400">${Array.from({ length: n }, (_, i) => {
    const a = (i + r() * .6) / n * Math.PI * 2, d = r0 * (1 + r() * .25), w = ancho * (.5 + r()) / r1;
    return `<path d="M${Math.cos(a) * d} ${Math.sin(a) * d}L${Math.cos(a - w) * r1} ${Math.sin(a - w) * r1}L${Math.cos(a + w) * r1} ${Math.sin(a + w) * r1}Z" fill="${color}"/>`;
  }).join('')}</svg>`);
}

/* ═════════ S1 · el gancho ═════════ */
// [inicio del grupo, [palabra, momento, destacada]]
const SUBS_S1 = [
  [0, [['En', 0], ['este', 0]]],
  [.36, [['Voice', .36, 1], ['Room', .60, 1]]],
  [.99, [['todos', .99], ['saben', 1.17]]],
  [1.40, [['jugar', 1.40], ['al', 1.57]]],
  [1.70, [['pool…', 1.70, 1]]],
];
const S1 = {
  id: 'S1', dur: 6 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, NAR);
    const [, amigos, av] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.amigos), cargaConRespaldo(rutas.avatar2d, rutas.avatar2dRespaldo)]);
    this.fr = franjas(esc, [[-80, 210, MARRON], [170, 90, AMA], [800, 90, AMA], [930, 260, MARRON]]);
    this.estallido = rayos(esc, 540, 930, 420, 1150, 22, 'rgba(255,244,230,.28)', 55, 11);
    this.av = laminaAvatar(esc, av, PEGADO);
    this.av.style.transformOrigin = '540px 1000px';
    this.amigos = AMIGOS_S1.map(([x, y], i) => burbujaAmigo(esc, amigos, i, x, y));
    this.grupos = SUBS_S1.map(([ini, palabras]) => {
      const voz = palabras[0][2] && palabras.length > 1;
      const g = ancla(esc, 510, 290, `<div style="display:flex;gap:${voz ? 30 : 48}px;align-items:center;white-space:nowrap">${palabras.map(([p, , d]) =>
        `<span style="display:inline-block">${voz ? etiqueta(p, { tam: 164, fondo: TINTA, color: p === 'Room' ? AMA : '#fff', sombra: '#fff', pad: '0 .14em' })
          : grito(p, { tam: d ? 205 : 156, color: d ? AMA : '#fff' })}</span>`).join('')}</div>`);
      ajusta(g, 880);
      return { g, ini, palabras, spans: [...g.hijo.firstElementChild.children] };
    });
  },
  dibuja(t) {
    const n = Math.floor(t / PULSO + 1e-6), fase = t - n * PULSO;
    this.fr.style.transform = `translateX(${t * 45}px)`;
    const golpecito = n === 0 ? 0 : .055 * Math.exp(-fase * 13);
    const inicio = .2 * (1 - outQuint(tramo(t, 0, .2)));
    const sq = .05 * resorte(t - .02, 5, 9);
    this.av.style.transform = `rotate(${n % 2 ? .8 : -.8}deg) scale(${(1 + inicio + golpecito + .025 * t) * (1 + sq)},${(1 + inicio + golpecito + .025 * t) * (1 - sq)})`;
    const [sx, sy] = temblor(t, 22 * Math.exp(-t * 14), 3);
    this.av.style.left = sx + 'px'; this.av.style.top = sy + 'px';
    pon(this.estallido, { r: t * 14 + n * 8, s: 1 + .25 * Math.exp(-fase * 9) });
    this.amigos.forEach((a, i) => {
      const t0 = 2 * PULSO + i * PULSO / 2, u = t - t0;
      if (u < 0) { pon(a.g, { o: 0 }); pon(a.globo, { o: 0 }); return; }
      const k = tramo(u, 0, .17), q = outCubic(k);
      const desdeX = a.x < 540 ? -300 : 300, sqa = .2 * resorte(u - .15, 5, 11);
      const bote = k < 1 ? 0 : -14 * Math.abs(Math.sin((u - .17) * Math.PI / PULSO));
      pon(a.g, { x: lerp(desdeX, 0, q), y: lerp(230, 0, q) - 190 * Math.sin(Math.PI * k) + bote, r: (a.x < 540 ? -1 : 1) * 40 * (1 - q), sx: 1 + sqa, sy: 1 - sqa });
      pon(a.globo, u < .15 ? { o: 0 } : { s: lerp(.3, 1, outBack(tramo(u, .15, .16), 2.6)), y: bote });
      mueveOnda(a.globo, t, i, 40);
    });
    this.grupos.forEach((g, i) => {
      const fin = i + 1 < this.grupos.length ? this.grupos[i + 1].ini : 99;
      if (t < g.ini || t >= fin) return pon(g.g, { o: 0 });
      pon(g.g, { r: i % 2 ? 2.5 : -3 });
      g.spans.forEach((sp, j) => {
        const u = t - g.palabras[j][1];
        sp.style.visibility = u < 0 ? 'hidden' : '';
        sp.style.transform = `scale(${u < 0 ? 1 : lerp(g.ini === 0 ? 1.16 : 1.4, 1, outQuint(clamp(u / .12))) * (1 + .08 * resorte(u - .06, 5, 13))})`;
      });
    });
  },
};

/* ═════════ S2 · excepto él ═════════ */
const S2 = {
  id: 'S2', dur: 3 * PULSO,
  async monta(raiz, rutas) {
    const esc = prepara(raiz, TINTA);
    const [, amigos, a2, a3] = await Promise.all([cargaFuentes(rutas), cargaImagen(rutas.amigos),
      cargaConRespaldo(rutas.avatar2d, rutas.avatar2dRespaldo), cargaConRespaldo(rutas.avatar3d, rutas.avatar3dRespaldo)]);
    const idf = 'latigazo-' + Math.round(PULSO * 1e6);
    crea(esc, '', `<svg width="0" height="0"><filter id="${idf}" x="-40%" y="0" width="180%" height="100%"><feGaussianBlur stdDeviation="0 0"/></filter></svg>`);
    this.desenfoque = esc.querySelector('feGaussianBlur');
    this.idf = idf;
    this.todo = crea(esc, 'left:0;top:0;width:1080px;height:1920px');
    this.fr = franjas(this.todo, [[-60, 90, NAR], [60, 26, MARRON], [960, 26, MARRON], [1020, 190, NAR]]);
    // detrás del personaje, pero legible: «EXCEPTO» sobre la cabeza y «É · L» a los dos lados de ella
    this.excepto = ancla(this.todo, 510, 255, grito('EXCEPTO', { tam: 188, color: '#fff', borde: NAR, grosor: .1, sombra: MARRON }));
    this.el = [['É', 255], ['L', 790]].map(([l, x]) => ancla(this.todo, x, 545, grito(l, { tam: 310, color: AMA, borde: NAR, grosor: .07, sombra: MARRON })));
    ajusta(this.excepto, 880);
    this.cuerpo = crea(this.todo, 'left:0;top:0;width:1080px;height:1920px');
    this.cuerpo.style.transformOrigin = '540px 760px';
    this.plano = laminaAvatar(this.cuerpo, a2, 'drop-shadow(5px 0 0 #fff) drop-shadow(-5px 0 0 #fff) drop-shadow(0 5px 0 #fff) drop-shadow(0 -5px 0 #fff)');
    this.real = laminaAvatar(this.cuerpo, a3, 'drop-shadow(0 0 26px rgba(249,115,22,.75)) drop-shadow(20px 24px 0 rgba(0,0,0,.6))');
    this.luz = crea(this.cuerpo, 'left:-260px;top:0;width:1600px;height:0', `
      <div style="position:absolute;left:0;top:-110px;width:1600px;height:220px;background:linear-gradient(180deg,rgba(249,115,22,0),rgba(249,115,22,.35) 35%,rgba(251,191,36,.95) 47%,#fff 50%,rgba(251,191,36,.95) 53%,rgba(249,115,22,.35) 65%,rgba(249,115,22,0))"></div>`);
    this.amigos = AMIGOS_S1.map(([x, y], i) => burbujaAmigo(this.todo, amigos, i, x, y));
    this.destello = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:#fff');
  },
  dibuja(t) {
    this.destello.style.opacity = t < CUADRO ? .7 : 0;
    this.fr.style.transform = `translateX(${-t * 90}px)`;
    const z = 1 + .2 * outQuint(tramo(t, 0, .28)) + .05 * t;
    this.cuerpo.style.transform = `scale(${z})`;
    // barrido diagonal de arriba abajo: sobre la línea se ve el 3D, debajo sigue el dibujo
    const k = inOut(tramo(t, .16, .56)), yc = lerp(150, 1650, k), inc = 190;
    const yi = yc + inc / 2, yd = yc - inc / 2;
    this.real.style.clipPath = k >= 1 ? 'none' : `polygon(-200px -200px, 1280px -200px, 1280px ${yd - 25}px, -200px ${yi + 25}px)`;
    this.plano.style.clipPath = `polygon(-200px ${yi + 25}px, 1280px ${yd - 25}px, 1280px 2200px, -200px 2200px)`;
    this.plano.style.visibility = k >= 1 ? 'hidden' : '';
    this.luz.style.transform = `translateY(${yc}px) rotate(${-Math.atan(inc / 1080) * 180 / Math.PI}deg)`;
    this.luz.style.opacity = tramo(t, .13, .05) * (1 - tramo(t, .70, .08));
    this.amigos.forEach((a, i) => {
      const u = tramo(t, i * .012, .22);
      const dx = a.x - 540, dy = a.y - 960, m = Math.hypot(dx, dy);
      const d = 1300 * inCubic(u);
      pon(a.g, u >= 1 ? { o: 0 } : { x: dx / m * d, y: dy / m * d, r: (dx < 0 ? -1 : 1) * 300 * u, s: 1 + .2 * u });
      pon(a.globo, u >= 1 ? { o: 0 } : { x: dx / m * d * 1.25, y: dy / m * d * 1.25, r: (dx < 0 ? 1 : -1) * 200 * u });
      mueveOnda(a.globo, t, i, 40);
    });
    const palabra = (el, t0, giro) => pon(el, t < t0 ? { o: 0 } : { s: golpea(t - t0, 2), r: giro });
    palabra(this.excepto, .06, -4);
    this.el.forEach(l => palabra(l, .30, -4));
    // latigazo en los últimos 3 cuadros
    const w = tramo(t, this.dur - 4 * CUADRO, 3 * CUADRO), q = inCubic(w) * .6 + w * .4;
    this.desenfoque.setAttribute('stdDeviation', `${90 * q} 0`);
    this.todo.style.filter = w > 0 ? `url(#${this.idf})` : 'none';
    this.todo.style.transform = `translateX(${-640 * q}px) scaleX(${1 + .25 * q})`;
  },
};

/* ═════════ capas sobre el 3D (fondo transparente) ═════════ */
function preparaCapa(raiz) {
  const esc = prepara(raiz, 'transparent');
  return esc;
}
const capa = (id, pulsos, arma, dibuja) => ({
  id, dur: pulsos * PULSO,
  async monta(raiz, rutas) {
    const esc = preparaCapa(raiz);
    await cargaFuentes(rutas);
    arma.call(this, esc);
  },
  dibuja,
});

const C3 = capa('C3', 2, function (esc) {
  this.rayos = rayos(esc, 510, 345, 430, 620, 14, '#fff', 14, 3);
  this.et = ancla(esc, 510, 345, etiqueta('8-Ball Pool', { tam: 128, pad: '.02em .3em' }));
  ajusta(this.et, 850);
}, function (t) {
  const u = t - .03;
  pon(this.et, u < 0 ? { o: 0 } : { s: golpea(u, 1.45), r: -4 + 3 * resorte(u - .1, 4, 9) });
  pon(this.rayos, u < .1 || u > .28 ? { o: 0 } : { s: lerp(.75, 1.05, outQuint(tramo(u, .1, .18))), sy: .42, o: 1 - tramo(u, .18, .1) });
});

const C5 = capa('C5', 2, function (esc) {
  this.cruz = ancla(esc, 800, 420, `<svg width="520" height="520" viewBox="-260 -260 520 520">
    <circle r="62" fill="#fff" opacity=".45"/><path d="M0-250Q10-10 250 0Q10 10 0 250Q-10 10-250 0Q-10-10 0-250Z" fill="#fff"/>
    <path d="M0-90Q6-6 90 0Q6 6 0 90Q-6 6-90 0Q-6-6 0-90Z" transform="rotate(45)" fill="${AMA}"/></svg>`);
  this.et = ancla(esc, 510, 1370, etiqueta('concentrado', { tam: 98, fondo: TINTA, color: '#fff' }));
}, function (t) {
  const f = Math.floor((t - .12) / CUADRO + 1e-6);
  pon(this.cruz, f < 0 || f > 2 ? { o: 0 } : { s: [.6, 1.15, .75][f], r: f * 12 });
  const u = t - .18;
  pon(this.et, u < 0 ? { o: 0 } : { s: golpea(u, 1.5), r: -3 });
  this.et.hijo.style.clipPath = `inset(-30px ${100 - 115 * outCubic(clamp(u / .18))}% -30px -30px)`;
});

// subtítulos palabra por palabra: [inicio, fin, [[palabra, momento]…]]
function subtitulos(esc, grupos, y, tam) {
  return grupos.map(([ini, fin, palabras]) => {
    const g = ancla(esc, 510, y, `<div style="display:flex;gap:${tam * .22}px;white-space:nowrap">${palabras.map(([p]) => `<span style="display:inline-block">${grito(p, { tam })}</span>`).join('')}</div>`);
    ajusta(g, 890);
    return { g, ini, fin, palabras, spans: [...g.hijo.firstElementChild.children] };
  });
}
function mueveSubtitulos(lista, t) {
  lista.forEach((g, i) => {
    if (t < g.ini || t >= g.fin) return pon(g.g, { o: 0 });
    pon(g.g, { r: i % 2 ? 2 : -2.5 });
    let actual = 0;
    g.palabras.forEach((p, j) => { if (t >= p[1]) actual = j; });
    g.spans.forEach((sp, j) => {
      const u = t - g.palabras[j][1];
      sp.style.visibility = u < 0 ? 'hidden' : '';
      sp.style.transform = `translateY(${u < 0 ? 0 : 40 * (1 - outBack(clamp(u / .15), 2.4))}px) scale(${u < 0 ? 1 : lerp(1.35, 1, outQuint(clamp(u / .12)))})`;
      sp.firstElementChild.style.color = j === actual ? AMA : '#fff';
    });
  });
}
const C6 = capa('C6', 7, function (esc) {
  this.subs = subtitulos(esc, [
    [.05, 1.05, [['ahí…', .05], ['perfecto', .45]]],
    [1.12, 1.52, [['creo', 1.12], ['que', 1.3]]],
    [1.52, 1.9, [['ahí', 1.52], ['es', 1.72]]],
    [1.9, 2.35, [['el', 1.9], ['tiro', 2.05]]],
  ], 1370, 180);
}, function (t) { mueveSubtitulos(this.subs, t); });

const C7 = capa('C7', 2, function (esc) {
  this.lineas = [0, 1, 2].map(i => rayos(esc, 540, 960, 600, 1190, 46, i === 1 ? AMA : '#fff', 17, 20 + i));
  this.tac = ancla(esc, 510, 400, grito('¡TAC!', { tam: 290, color: AMA, grosor: .14 }));
  ajusta(this.tac, 720);
  this.blanco = crea(esc, 'left:0;top:0;width:1080px;height:1920px;background:#fff');
}, function (t) {
  const u = t - .10, f = Math.floor(u / CUADRO + 1e-6);
  this.blanco.style.opacity = f === 0 ? .92 : 0;
  this.lineas.forEach((l, i) => pon(l, f < 0 || f > 9 || f % 3 !== i ? { o: 0 } : { sx: .9, sy: 1.25, s: 1 + f * .012, o: 1 - clamp((f - 5) / 5) }));
  const [x, y] = temblor(t, f >= 1 ? 14 : 0, 6);
  pon(this.tac, f < 1 || f > 5 ? { o: 0 } : { s: [1.22, 1.02, 1, 1.02, 1.05][f - 1], r: -8, x, y });
});

const C8 = capa('C8', 7, function (esc) {
  this.veces = [[.05, 128, -3, '#fff'], [.75, 156, 6, '#fff'], [1.53, 188, -9, AMA]].map(([t0, tam, giro, color], i) => {
    const el = ancla(esc, 510, 1365, grito('a ver si va' + (i === 2 ? '…' : ''), { tam, color }));
    ajusta(el, [700, 790, 850][i]);
    return { el, t0, giro };
  });
}, function (t) {
  this.veces.forEach((v, i) => {
    const u = t - v.t0, fin = i < 2 ? this.veces[i + 1].t0 : 99;
    const [x, y] = temblor(t, i * 2.5 + (i === 2 ? 5 * tramo(u, 0, .8) : 0), i);
    pon(v.el, u < 0 || t >= fin ? { o: 0 } : { s: golpea(u, 1.7) * (1 + (i === 2 ? .06 * u : 0)), r: v.giro, x, y });
  });
});

const C9 = capa('C9', 3, function (esc) {
  this.estallido = rayos(esc, 540, 900, 620, 1200, 30, AMA, 34, 9);
  const r = azar(91);
  this.papel = Array.from({ length: 70 }, () => {
    const el = ancla(esc, 540, 900, `<div style="width:${20 + r() * 22}px;height:${38 + r() * 26}px;background:${[NAR, AMA, '#fff', VERDE, '#38BDF8', '#E11D48'][Math.floor(r() * 6)]}"></div>`);
    return { el, a: r() * Math.PI * 2, v: 850 + r() * 800, g: r() * 900 - 450 };
  });
  this.palabras = [['¡QUÉ', .03, 510, 300, 236, '#fff', -7], ['TIRAZO', .28, 510, 515, 250, AMA, 4], ['PAPI!', .75, 510, 1355, 300, '#fff', -5]].map(([s, t0, x, y, tam, color, giro]) => {
    const el = ancla(esc, x, y, grito(s, { tam, color, grosor: .15, sombra: NAR }));
    ajusta(el, 850);
    return { el, t0, giro };
  });
}, function (t) {
  let sac = 0, ult = -1;
  this.palabras.forEach((p, i) => {
    const u = t - p.t0;
    if (u >= 0) { ult = p.t0; sac = Math.max(sac, 26 * Math.exp(-u * 11)); }
  });
  const [x, y] = temblor(t, sac, 4);
  this.palabras.forEach(p => {
    const u = t - p.t0;
    pon(p.el, u < 0 ? { o: 0 } : { s: golpea(u, 2.5), r: p.giro, x, y });
  });
  const u = ult < 0 ? 9 : t - ult;
  pon(this.estallido, u > .24 ? { o: 0 } : { s: lerp(.85, 1.1, outQuint(u / .24)), sy: 1.3, r: ult * 90, o: 1 - tramo(u, .12, .12) });
  const v = t - .28;
  this.papel.forEach(p => {
    if (v < 0) return pon(p.el, { o: 0 });
    const d = p.v * (1 - Math.exp(-v * 5)) / 1.5;
    pon(p.el, { x: Math.cos(p.a) * d * .9, y: Math.sin(p.a) * d * 1.3 + 420 * v * v, r: p.g * v * 2, sy: Math.cos(v * 12 + p.a * 3), o: 1 });
  });
});

// [momento, x, y, giro]
function hussar(lista, tam, ancho) {
  return function (esc) {
    this.huss = lista.map(([t0, x, y, giro]) => {
      const el = ancla(esc, x, y, grito('¡HUSS!', { tam, color: '#E3202B', borde: '#fff', grosor: .2 }));
      ajusta(el, ancho);
      return { el, t0, giro };
    });
  };
}
function mueveHuss(t) {
  this.huss.forEach((h, i) => {
    const f = Math.floor((t - h.t0) / CUADRO + 1e-6);
    const [x, y] = temblor(t, 9, i * 2);
    pon(h.el, f < 0 || f > 5 ? { o: 0 } : { s: [1.2, .95, 1, 1.02, 1.04, 1.06][f], r: h.giro + (f % 2 ? 2 : -2), x, y });
  });
}
const C10 = capa('C10', 5, hussar([[.04, 415, 350, -12], [.24, 605, 1330, 10], [.42, 610, 480, 9], [1.00, 415, 1390, -9], [1.20, 420, 500, 13], [1.40, 600, 1300, -14]], 190, 650), mueveHuss);
const C12 = capa('C12', 2, hussar([[.04, 510, 370, -9], [.24, 510, 1345, 8], [.42, 510, 400, -4]], 270, 820), mueveHuss);

const C11 = capa('C11', 4, function (esc) {
  this.q = [[220, 500, 270, -18, '#fff'], [510, 330, 340, 4, AMA], [800, 500, 290, 20, '#fff']].map(([x, y, tam, giro, color]) => ({
    el: ancla(esc, x, y, grito('?', { tam, color, grosor: .15 })), giro,
  }));
  this.et = ancla(esc, 510, 1370, etiqueta('Rezo: ¿qué hace?', { tam: 100 }));
  ajusta(this.et, 870);
}, function (t) {
  this.q.forEach((q, i) => {
    const u = t - .35 - i * .09;
    const bote = u < 0 ? 0 : -46 * Math.abs(Math.sin(u * Math.PI / PULSO)) * (u > .15 ? 1 : 0);
    pon(q.el, u < 0 ? { o: 0 } : { s: lerp(.2, 1, outBack(tramo(u, 0, .17), 3)), y: bote, r: q.giro + 7 * Math.sin(u * 11) });
  });
  const u = t - .75;
  pon(this.et, u < 0 ? { o: 0 } : { s: golpea(u, 1.7), r: -3 });
});

window.PLANOS = { S1, S2, S13, S14, S15, S16, S17, S18, C3, C5, C6, C7, C8, C9, C10, C11, C12 };
})();
