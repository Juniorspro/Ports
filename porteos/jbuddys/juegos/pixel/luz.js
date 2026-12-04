// Luz y atmósfera de los fondos pixel (se arma una vez y va encima del escenario, debajo del HUD): el resplandor del sol
// o de la lámpara con anillos tramados, rayos de luz que bajan en abanico, la luz que rebota del piso y la bruma del
// horizonte. Todo tramado con Bayer 4×4 para que siga siendo pixel art (sin degradés lisos).
import { W, H, lienzo, PAL } from './motor.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hexRgb = (h) => { h = (PAL[h] || h).replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };

/** cfg: { sol:[x,y], radio, tono, rayos (cantidad), largo, abajo (color de la luz que rebota), bruma:[y, alto, color], fuerza } */
export function capaLuz(cfg = {}) {
  const c = lienzo(W, H), x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  const [sx, sy] = cfg.sol || [140, 50], R = cfg.radio || 120, T = hexRgb(cfg.tono || '#fff1d6'), F = cfg.fuerza ?? 1;
  const nR = cfg.rayos ?? 6, largo = cfg.largo || 330, giro = cfg.giro || 0;
  const AB = cfg.abajo ? hexRgb(cfg.abajo) : null, BR = cfg.bruma ? [cfg.bruma[0], cfg.bruma[1], hexRgb(cfg.bruma[2] || '#ffffff')] : null;
  for (let y = 0; y < H; y++) for (let px = 0; px < W; px++) {
    const dx = px - sx, dy = y - sy, dist = Math.hypot(dx, dy), b = (BAYER[(y & 3) * 4 + (px & 3)] + .5) / 16;
    // (el resplandor: fuerte cerca, se apaga en anillos)
    let a = Math.max(0, 1 - dist / R) ** 2 * .5 * F, col = T;
    // (los rayos: un abanico hacia abajo que se apaga con la distancia)
    if (nR > 0 && dy > 0) { const ang = Math.atan2(dx, dy) + giro, ray = Math.max(0, Math.sin(ang * nR * 2.2) - .55) / .45; a += ray * Math.max(0, 1 - dist / largo) * .28 * F; }
    // (la bruma del horizonte)
    if (BR) { const k = 1 - Math.abs(y - BR[0]) / BR[1]; if (k > 0) { const ab = k * k * .35; if (ab > a) { a = ab; col = BR[2]; } } }
    // (la luz que rebota desde abajo)
    if (AB) { const k = (y - H * .72) / (H * .28); if (k > 0) { const ab = k * .22; if (ab > a) { a = ab; col = AB; } } }
    // (tramado en 4 niveles: queda pixel art)
    const q = Math.floor(a * 4 + b) / 4; if (q <= 0) continue;
    const i = (y * W + px) * 4; d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = Math.round(Math.min(.55, q * .55) * 255);
  }
  x.putImageData(img, 0, 0);
  return c;
}
