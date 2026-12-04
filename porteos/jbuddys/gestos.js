// Gestos de los JBuddys: animaciones procedurales que van encima del cuerpo (además de los clips de cada modelo).
// Cada gesto es una curva f(u, o) con u de 0 a 1 que llena "o" con desplazamientos del cuerpo:
//   rx (inclinarse adelante +, atrás -), ry (girar), rz (de costado), px/py (corrimiento y salto en altos del JBuddy),
//   sx/sy (escala; vol() conserva el volumen: si se estira, afina).
// Hechos con los principios de animación: anticipación, acción en arco, aplastar y estirar, remate con rebote y descanso.
// centro: true → gira alrededor de la panza (volteretas) en vez de los pies.
// ev: [[u, nombre]] → efectos que dispara app.js cuando el gesto pasa por ese momento (partículas y sonidos).
// boca: [u0, u1] → abre la boca en ese tramo (bostezo, estornudo).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PI = Math.PI;
const eO = (k) => 1 - (1 - k) ** 3, eIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const tramo = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const campana = (u, a, b) => Math.sin(tramo(u, a, b) * PI);
const arco = (u, a, b, h) => { const k = tramo(u, a, b); return k > 0 && k < 1 ? 4 * h * k * (1 - k) : 0; };
const vol = (o, v) => { o.sy = 1 + v; o.sx = 1 / Math.sqrt(Math.max(0.3, 1 + v)); };
// salto completo: agacharse, estirarse al despegar, aplastarse al caer y rebotar (a..b = tramo en el aire)
const salto = (o, u, a, b, h, fuerza = 1) => {
  o.py += arco(u, a, b, h);
  return (campana(u, a - 0.16, a) * -0.15 + campana(u, a - 0.02, a + (b - a) * 0.45) * 0.14 + campana(u, b - 0.02, b + 0.14) * -0.17 + campana(u, b + 0.12, b + 0.24) * 0.05) * fuerza;
};

export const GESTOS = {
  // —— contentos ——
  saltito: { dur: 1.05, f(u, o) { vol(o, salto(o, u, 0.2, 0.6, 0.42)); } },
  doble_salto: { dur: 1.8, f(u, o) { vol(o, salto(o, u, 0.14, 0.38, 0.32) + salto(o, u, 0.52, 0.76, 0.42)); o.rz = campana(u, 0.52, 0.76) * 0.12; } },
  voltereta: { dur: 1.55, centro: true, ev: [[0.62, 'chispas']], f(u, o) {
    vol(o, salto(o, u, 0.22, 0.7, 0.72, 1.2)); o.rx = -eIO(tramo(u, 0.24, 0.66)) * PI * 2;
  } },
  pirueta: { dur: 1.6, f(u, o) {
    o.ry = eIO(tramo(u, 0.14, 0.8)) * PI * 2; o.rz = campana(u, 0.12, 0.84) * 0.09;
    vol(o, campana(u, 0, 0.14) * -0.09 + campana(u, 0.16, 0.76) * 0.06 + campana(u, 0.8, 0.96) * -0.07); o.py = arco(u, 0.22, 0.72, 0.07);
  } },
  helicoptero: { dur: 2.3, ev: [[0.5, 'chispas']], f(u, o) {
    o.ry = eIO(tramo(u, 0.08, 0.9)) * PI * 6; o.py = arco(u, 0.12, 0.86, 0.3); o.rz = Math.sin(u * 46) * 0.03 * campana(u, 0.1, 0.9);
    vol(o, campana(u, 0, 0.12) * -0.11 + campana(u, 0.2, 0.7) * 0.05 + campana(u, 0.86, 1) * -0.13);
  } },
  festejo: { dur: 1.7, ev: [[0.42, 'confeti']], f(u, o) {
    vol(o, salto(o, u, 0.18, 0.7, 0.48, 1.15)); o.ry = eIO(tramo(u, 0.2, 0.68)) * PI * 2; o.rx = -campana(u, 0.2, 0.7) * 0.12;
  } },
  balanceo: { dur: 3.2, f(u, o) {
    const w = Math.sqrt(campana(u, 0, 1)), p = u * PI * 8;
    o.rz = Math.sin(p) * 0.15 * w; o.px = Math.sin(p) * 0.035 * w; o.py = Math.abs(Math.sin(p)) * 0.05 * w; vol(o, -Math.abs(Math.cos(p)) * 0.05 * w);
  } },
  risa: { dur: 1.7, boca: [0.05, 0.9], ev: [[0.1, 'jaja']], f(u, o) {
    o.py = arco(u, 0.06, 0.3, 0.06) + arco(u, 0.34, 0.58, 0.06) + arco(u, 0.62, 0.86, 0.045);
    o.rx = -campana(u, 0, 1) * 0.09; vol(o, Math.sin(u * PI * 12) * 0.05 * campana(u, 0, 1));
  } },
  orgullo: { dur: 2.1, ev: [[0.3, 'chispas']], f(u, o) {
    const k = campana(u, 0.05, 0.92); o.rx = -k * 0.14; vol(o, k * 0.07 - campana(u, 0, 0.08) * 0.06); o.py = arco(u, 0.1, 0.32, 0.05);
  } },
  deslizar: { dur: 3, f(u, o) { // un pasito de costado que va y vuelve, rebotando en cada paso
    const p = u * PI * 8, w = campana(u, 0, 1);
    o.px = Math.sin(u * PI * 2) * 0.22; o.py = Math.abs(Math.sin(p)) * 0.025 * w; o.rz = -Math.cos(u * PI * 2) * 0.06 * w + Math.sin(p) * 0.03 * w; o.ry = Math.sin(u * PI * 2) * 0.35;
  } },
  gelatina: { dur: 1.3, f(u, o) { const d = (1 - u) ** 2; vol(o, Math.sin(u * PI * 9) * 0.13 * d - campana(u, 0, 0.08) * 0.08); o.rz = Math.sin(u * PI * 7) * 0.04 * d; } },
  sorpresa: { dur: 1.5, boca: [0.14, 0.62], ev: [[0.16, 'sorpresa']], f(u, o) {
    o.py = arco(u, 0.12, 0.36, 0.14); vol(o, campana(u, 0, 0.12) * -0.1 + campana(u, 0.12, 0.62) * 0.18 + Math.sin(tramo(u, 0.62, 1) * PI * 4) * 0.06 * (1 - tramo(u, 0.62, 1)));
    o.rx = -campana(u, 0.12, 0.6) * 0.1;
  } },
  // —— tranquilos ——
  mirar: { dur: 3.3, f(u, o) {
    const l = eO(tramo(u, 0.04, 0.2)) - eIO(tramo(u, 0.36, 0.56)) * 2 + eIO(tramo(u, 0.76, 0.94));
    o.ry = l * 0.55; o.rz = -l * 0.035; o.rx = -campana(u, 0, 1) * 0.04;
  } },
  estirarse: { dur: 2.7, ev: [[0.5, 'estira']], f(u, o) {
    const k = campana(u, 0.06, 0.84); vol(o, k * 0.15 - campana(u, 0, 0.08) * 0.05 - campana(u, 0.84, 0.97) * 0.07);
    o.rx = -k * 0.1; o.rz = Math.sin(u * 44) * 0.012 * campana(u, 0.42, 0.66);
  } },
  bostezo: { dur: 2.5, boca: [0.18, 0.72], ev: [[0.3, 'bostezo']], f(u, o) {
    const k = campana(u, 0.06, 0.76); o.rx = -k * 0.2; vol(o, k * 0.07); o.rz = Math.sin(u * PI * 2) * 0.04 * k;
  } },
  asentir: { dur: 1.2, f(u, o) { o.rx = Math.sin(tramo(u, 0.04, 0.9) * PI * 4) * 0.12 * (1 - tramo(u, 0.55, 0.95) * 0.7); vol(o, -Math.abs(o.rx) * 0.2); } },
  negar: { dur: 1.3, f(u, o) { o.ry = Math.sin(tramo(u, 0.04, 0.9) * PI * 5) * 0.32 * (1 - tramo(u, 0.6, 0.95) * 0.7); o.rz = o.ry * 0.08; } },
  reverencia: { dur: 2.1, f(u, o) {
    o.rx = (eO(tramo(u, 0.12, 0.36)) - eIO(tramo(u, 0.64, 0.9))) * 0.42 - campana(u, 0, 0.12) * 0.06; vol(o, -campana(u, 0.12, 0.9) * 0.04);
  } },
  timido: { dur: 2.4, ev: [[0.3, 'corazon']], f(u, o) {
    const k = campana(u, 0.05, 0.92); vol(o, -k * 0.12); o.rz = k * 0.08; o.ry = -k * 0.32 + Math.sin(u * PI * 6) * 0.04 * k; o.rx = k * 0.1;
  } },
  estornudo: { dur: 1.9, boca: [0.12, 0.62], ev: [[0.56, 'achis']], f(u, o) {
    const inh = eO(tramo(u, 0, 0.26)) * 0.1 + campana(u, 0.26, 0.5) * 0.06, sale = eO(tramo(u, 0.54, 0.6)), vuelve = eIO(tramo(u, 0.62, 0.96));
    o.rx = (1 - sale) * -inh + sale * (1 - vuelve) * 0.32; vol(o, (1 - sale) * inh * 0.9 - sale * (1 - vuelve) * 0.14);
    o.py = arco(u, 0.55, 0.66, 0.04);
  } },
  // —— cuando algo no va bien ——
  temblar: { dur: 1.5, ev: [[0.1, 'brr']], f(u, o) { const w = campana(u, 0, 1); o.px = Math.sin(u * 95) * 0.012 * w; o.rz = Math.sin(u * 83) * 0.045 * w; vol(o, -0.05 * w); } },
  mareo: { dur: 2.5, ev: [[0.05, 'mareo']], f(u, o) { const w = campana(u, 0, 1), p = u * PI * 6; o.rz = Math.sin(p) * 0.13 * w; o.rx = Math.cos(p) * 0.1 * w; vol(o, -0.04 * w); } },
  triste: { dur: 3.2, f(u, o) { const k = campana(u, 0.06, 0.94); o.rx = k * 0.17; vol(o, -k * 0.07); o.rz = Math.sin(u * PI * 2) * 0.03 * k; } },
  sacudirse: { dur: 1.35, ev: [[0.12, 'gotas'], [0.35, 'gotas'], [0.6, 'gotas']], f(u, o) {
    const d = (1 - tramo(u, 0.08, 1)) ** 1.4, w = tramo(u, 0, 0.08);
    o.ry = Math.sin(u * 58) * 0.5 * d * w; o.rz = Math.sin(u * 58 + 1.2) * 0.12 * d * w; vol(o, -campana(u, 0, 0.1) * 0.08 + Math.sin(u * 116) * 0.035 * d);
  } },
};

// qué gesto hace sin que le pidas nada, según cómo está (alegria/energia/limpieza de 0 a 100)
export function gestoSolo(st, ult) {
  const feliz = st.alegria > 60, cansado = st.energia < 35, sucio = st.limpieza < 25, triste = st.alegria < 30;
  let l;
  if (triste) l = ['triste', 'triste', 'mirar', 'negar', 'timido'];
  else if (cansado) l = ['bostezo', 'bostezo', 'estirarse', 'mirar', 'triste'];
  else if (sucio) l = ['temblar', 'estornudo', 'mirar', 'negar', 'estirarse'];
  else if (feliz) l = ['saltito', 'pirueta', 'balanceo', 'risa', 'orgullo', 'festejo', 'helicoptero', 'voltereta', 'doble_salto', 'deslizar', 'gelatina', 'mirar', 'estirarse', 'estornudo'];
  else l = ['mirar', 'estirarse', 'asentir', 'saltito', 'balanceo', 'gelatina', 'timido', 'reverencia', 'bostezo', 'pirueta', 'estornudo'];
  l = l.filter((n) => n !== ult); return l[Math.floor(Math.random() * l.length)];
}
// cuando lo tocás
export const GESTOS_TOQUE = ['saltito', 'risa', 'gelatina', 'sorpresa', 'asentir', 'pirueta', 'timido', 'orgullo'];
