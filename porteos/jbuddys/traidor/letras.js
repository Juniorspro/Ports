// la letra (estilo del TikTok de referencia: condensada, cursiva, en blanco; algunas palabras detrás de los personajes y otras adelante)
// [texto, aparece, se va, x, y, tamaño, capa, estilo, giro, partes]   partes: [[t, 'MI'], ...] (las sílabas que se completan)
export const LETRAS = [
  ['TOUCH', 3.875, 5.62, 520, 640, 230, 'atras', 'lleno', -0.04], ['ME', 4.5, 5.62, 790, 860, 210, 'atras', 'lleno', 0.03],
  ['MIDAS', 5.625, 7.0, 540, 600, 300, 'adelante', 'blanca', -0.05, [[5.625, 'MI'], [6.375, 'MIDAS']]],
  ['MAKE', 7.0, 8.25, 300, 470, 170, 'atras', 'lleno', -0.03], ['ME', 7.5, 8.25, 290, 640, 170, 'atras', 'lleno', -0.03], ['PART', 7.75, 8.25, 340, 820, 210, 'atras', 'borde', -0.03],
  ['OF', 8.25, 10.9, 760, 470, 150, 'atras', 'lleno', 0.02], ['YOUR', 8.625, 10.9, 720, 640, 190, 'atras', 'lleno', 0.02],
  ['DESIGN', 9.0, 10.9, 540, 880, 260, 'atras', 'lleno', -0.02, [[9.0, 'DE'], [9.25, 'DESIGN']]],
  ['NONE', 11.0, 12.85, 330, 420, 230, 'adelante', 'borde', -0.05], ['TO', 11.75, 12.85, 790, 1120, 210, 'atras', 'lleno', 0.04],
  ['GUIDE', 12.875, 14.0, 540, 470, 250, 'atras', 'lleno', -0.03], ['US', 13.625, 14.0, 540, 1240, 230, 'adelante', 'lleno', 0.02],
  ['I', 14.0, 15.0, 300, 560, 210, 'adelante', 'lleno', -0.03], ['FEEL', 14.5, 15.0, 600, 560, 230, 'adelante', 'borde', -0.03],
  ['FEAR', 15.0, 15.875, 540, 430, 270, 'atras', 'lleno', -0.04], ['FOR', 15.375, 15.875, 320, 660, 150, 'adelante', 'lleno', 0], ['THE', 15.5, 15.875, 760, 660, 150, 'adelante', 'lleno', 0],
  ['VERY', 15.875, 16.5, 680, 430, 240, 'atras', 'lleno', 0.03],
  ['LAST', 16.5, 17.45, 420, 420, 290, 'adelante', 'roja', -0.05],
  ['LAY', 18.375, 20.0, 300, 500, 210, 'atras', 'lleno', -0.04], ['STILL', 18.875, 20.0, 620, 690, 270, 'atras', 'lleno', 0.02],
  ['RESTLESS', 20.0, 21.6, 540, 420, 220, 'adelante', 'borde', -0.03, [[20.0, 'REST'], [20.625, 'RESTLESS']]],
  ['LOSING', 21.625, 22.5, 380, 560, 210, 'atras', 'lleno', -0.04, [[21.625, 'LO'], [21.875, 'LOSING']]], ['SLEEP', 22.0, 22.5, 690, 760, 240, 'atras', 'lleno', 0.03],
  ['WHILE', 22.5, 23.75, 300, 410, 180, 'adelante', 'lleno', -0.03], ['I', 22.75, 23.75, 610, 410, 180, 'adelante', 'lleno', -0.03],
  ['LOSE', 23.0, 23.75, 380, 600, 230, 'atras', 'lleno', -0.03], ['MY', 23.375, 23.75, 730, 600, 230, 'atras', 'lleno', -0.03],
  ['MIND', 23.75, 24.3, 540, 960, 400, 'adelante', 'roja', -0.06],
  ['ALL', 25.5, 26.125, 540, 430, 250, 'atras', 'lleno', -0.03],
  ['THRILL', 26.125, 27.25, 540, 520, 300, 'atras', 'lleno', -0.02],
  ['NO', 27.25, 28.6, 320, 440, 210, 'adelante', 'lleno', -0.04], ['STRESS', 27.75, 28.6, 610, 640, 260, 'atras', 'borde', 0.02],
  ['ALL', 28.625, 29.375, 310, 400, 200, 'atras', 'lleno', -0.03], ['MY', 29.125, 29.375, 700, 400, 200, 'atras', 'lleno', 0.03],
  ['MUSES', 29.375, 30.25, 540, 450, 280, 'atras', 'lleno', -0.03, [[29.375, 'MU'], [29.75, 'MUSES']]],
  ['LEFT', 30.25, 31.9, 300, 470, 230, 'adelante', 'lleno', -0.04], ['BEHIND', 30.625, 31.9, 570, 690, 290, 'atras', 'lleno', 0.02, [[30.625, 'BE'], [30.875, 'BEHIND']]],
];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hsh = (x) => { const s = Math.sin(x * 91.3458) * 47453.5453; return s - Math.floor(s); };
// dibuja las de una capa; devuelve si dibujó alguna
export function dibujarLetras(g, gFondo, t, capa, lista = LETRAS) {
  let hay = false;
  for (let i = 0; i < lista.length; i++) { const [s0, t0, t1, x, y, tam, c, est, giro, partes] = lista[i];
    if (c !== capa || t < t0 || t >= t1) continue; hay = true;
    let s = s0; if (partes) for (const [tp, sp] of partes) if (t >= tp) s = sp;
    const lt = t - t0, f = Math.floor(t * 30);
    const pop = 1 + 0.28 * Math.max(0, 1 - lt / 0.1), sal = cl((t1 - t) / 0.05);
    const tiemb = (hsh(f + i * 13) - 0.5) * 6 * Math.max(0, 1 - lt / 0.2);
    g.save(); g.translate(x + tiemb, y + (hsh(f * 3 + i) - 0.5) * 4 * Math.max(0, 1 - lt / 0.2)); g.rotate(giro); g.scale(pop, pop); g.transform(1, 0, -0.16, 1, 0, 0);
    g.globalAlpha = sal; g.font = `${tam}px Anton`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const w = g.measureText(s).width;
    if (est === 'blanca' || est === 'roja') { g.fillStyle = est === 'blanca' ? '#f4f4f4' : '#e01b1b'; g.fillRect(-w / 2 - tam * 0.12, -tam * 0.52, w + tam * 0.24, tam * 1.02);
      g.fillStyle = est === 'blanca' ? '#0a0a0a' : '#ffffff'; g.fillText(s, 0, tam * 0.03); }
    else if (est === 'borde') { g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(5, tam * 0.035); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 18; g.strokeText(s, 0, tam * 0.03); }
    else { g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 22; g.fillStyle = '#ffffff'; g.fillText(s, 0, tam * 0.03); g.shadowBlur = 0; }
    g.restore();
  }
  return hay;
}
