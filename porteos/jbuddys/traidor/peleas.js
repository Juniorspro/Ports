// «Peleas de JBuddys»: el tráiler 9:16 ya montado (las peleas de verdad del juego en Rust, cortadas al ritmo de la canción
// de El Traidor) y la canción que elegís vos en el grabador. cuadro(t) busca ese cuadro del video y lo dibuja.
window.INFO = { titulo: 'Peleas de JBuddys', dur: 46.2, cancionDesde: 0, cancionHasta: 1e9, sfx: 'sin_efectos.mp3', aviso: 'Canción: elegí el video o audio de «My Ordinary Life x Hoodtrap» (la de El Traidor)' };
const W = 1080, H = 1920, FPS = 30, N = Math.round(46.2 * FPS);
const lienzo = document.createElement('canvas'); lienzo.width = W; lienzo.height = H; document.body.appendChild(lienzo);
const g = lienzo.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
// (el video entero en memoria: así buscar cada cuadro es seguro y rápido)
const r = await fetch('peleas.mp4'); if (!r.ok) throw new Error('no se pudo bajar peleas.mp4');
v.src = URL.createObjectURL(await r.blob());
await new Promise((ok, mal) => { v.onloadeddata = ok; v.onerror = () => mal(new Error('el celu no pudo abrir el video')); });
let ultimo = -1, ocupado = false;
function buscar(s) {
  return new Promise((ok) => {
    const listo = () => { if ('requestVideoFrameCallback' in v) { let hecho = false; const f = () => { if (!hecho) { hecho = true; ok(); } }; v.requestVideoFrameCallback(f); setTimeout(f, 120); } else ok(); };
    v.addEventListener('seeked', listo, { once: true }); v.currentTime = s;
  });
}
window.cuadro = async (t, crudo) => {
  const n = Math.max(0, Math.min(N - 1, Math.round(t * FPS)));
  // (en vivo no se espera: si todavía está buscando el anterior, queda ese)
  if (n !== ultimo && !ocupado) { ocupado = true; try { await buscar((n + 0.5) / FPS); ultimo = n; g.drawImage(v, 0, 0, W, H); } finally { ocupado = false; } }
  return crudo ? lienzo : lienzo.toDataURL('image/jpeg', 0.9);
};
await window.cuadro(0, true);
window.listo = true;
