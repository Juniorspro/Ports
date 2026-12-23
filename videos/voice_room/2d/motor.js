// Motor de montaje de los videos de Voice Room: por escena, capas  3D (cuadros) → sala real (canvas) → textos.  Determinista: window.seek(t).
// VIDEO = { ppm, elenco:{clave:[[nombre,cara]…]}, juegos:{clave:[archivo, elenco]}, escenas:[{ id, a, b (pulsos), viejo, tres, sala, arma, dibuja, flash }] }
(() => {
  const Q = new URLSearchParams(location.search), base = Q.get('base') || '/tmp/claude-0/s/229433349297/scratchpad/pool', V = window.VIDEO, FPS = 30, B = 60 / V.ppm, q = p => Math.round(p * B * FPS);
  const u = r => 'file://' + base + '/' + r, n4 = n => String(n).padStart(4, '0'), E = document.getElementById('e');
  const rutas = { fuentes: u('fuentes'), amigos: u('2d/amigos.png'), stickers: u('2d/stickers.png'), avatar2d: u('2d/avatar2d.png'), avatar3d: u('2d/avatar3d.png'), ...V.rutas };
  window.B = B; const G = V.escenas; G.forEach(g => { g.f0 = q(g.a); g.f1 = q(g.b); g.dur = (g.f1 - g.f0) / FPS; }); const FIN = G.at(-1).f1; window.DUR = FIN / FPS; window.FPS = FPS;
  const capa = (t, css) => { const d = document.createElement(t); d.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;' + (css || ''); E.appendChild(d); return d; };
  const img = capa('img', 'transform-origin:50% 50%'), vin = capa('div', 'background:radial-gradient(120% 90% at 50% 48%,transparent 58%,rgba(6,3,16,.45))'), cv = capa('canvas', 'transform-origin:50% 50%'); cv.width = 1080; cv.height = 1920; const cx = cv.getContext('2d'); const df = capa('canvas', 'visibility:hidden'); df.width = 1080; df.height = 1920; const dx = df.getContext('2d', { willReadFrequently: true });
  const pone = async (im, src) => { if (im.dataset.s !== src) { im.dataset.s = src; im.src = src; await im.decode(); } };
  const S = window.SALAS = {};
  async function sala(k) {
    if (!S[k]) S[k] = (async () => { const [arch, el] = V.juegos[k], f = document.createElement('iframe'); f.style.cssText = 'position:absolute;left:0;top:3000px;width:540px;height:960px;border:0'; document.body.appendChild(f); f.src = u('sala/html/' + arch + '.html'); await new Promise(o => f.onload = o); const w = f.contentWindow; await w.sala.elenco(V.elenco[el].map(([n, c]) => [n, u('sala/' + c + '.jpg')])); return w.sala; })(); return S[k];
  }
  window.miniSala = async (canvas, k, e) => { const s = await sala(k); s.pinta(e); canvas.getContext('2d').drawImage(s.lienzo, 0, 0, canvas.width, canvas.height); };   // para los teléfonos
  const listo = (async () => {
    await UTIL.cargaFuentes(rutas);
    for (const g of G) { g.div = capa('div', 'visibility:hidden;overflow:hidden'); if (g.viejo) { g.pl = window.PLANOS[g.viejo]; await g.pl.monta(g.div, rutas); } if (g.arma) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px'; g.div.appendChild(d); await g.arma(d, rutas); } }
    const im = capa('img', 'visibility:hidden'), fl = capa('div', 'background:#fff;opacity:0'); await Promise.all(Object.keys(V.juegos).map(sala)); await document.fonts.ready; return { im, fl };
  })();
  let act = null;
  window.seek = async t => {
    const { im, fl } = await listo, f = Math.min(Math.round(t * FPS), FIN - 1), g = G.find(g => f >= g.f0 && f < g.f1), i0 = f - g.f0, x0 = i0 / FPS, x = g.mapa ? g.mapa(x0) : x0, i = g.mapa ? Math.round(x * FPS) : i0, p = x / B;
    if (act !== g) { if (act) act.div.style.visibility = 'hidden'; act = g; g.div.style.visibility = 'visible'; }
    const e = g.sala ? g.sala(x, p, i) : null, d3 = g.tres ? (typeof g.tres === 'string' ? { dir: g.tres } : g.tres(x, p, i)) : null, hu = e && e.hueco != null ? e.hueco : 1;
    img.style.visibility = vin.style.visibility = d3 && !d3.sobre ? 'visible' : 'hidden'; cv.style.visibility = e ? 'visible' : 'hidden'; im.style.visibility = 'hidden';
    if (d3) {
      const src = u(`r3d/${d3.dir}/${n4(d3.n ?? i)}.${d3.sobre ? 'png' : 'jpg'}`);
      if (d3.sobre) { im.style.visibility = 'visible'; im.style.transform = d3.css || ''; await pone(im, src); }
      else { await pone(img, src); const k = d3.quieto ? 0 : Math.exp(-x0 * 20), s = i % 2 ? 1 : -1, h = UTIL.lerp(500 / 540, 1, hu); img.style.transform = `translateY(${42 * (1 - hu)}px) scale(${(1.004 + .055 * k) * h * (d3.z || 1)}) translate(${s * 7 * k}px,${-s * 5 * k}px)`; img.style.filter = d3.filtro || 'contrast(1.05) saturate(1.04) brightness(1.05)'; }
    }
    if (e) { const s = await sala(e.juego); s.pinta(e); cx.clearRect(0, 0, 1080, 1920); cx.drawImage(s.lienzo, 0, 0); cv.style.transform = e.css || ''; cv.style.filter = e.filtro || ''; cv.style.opacity = e.op ?? 1; }
    const L = g.deforma ? g.deforma(x, p, i).filter(d => d && d.k) : [], fil = g.filtro ? g.filtro(x, p, i) : '';          // deformar o quemar la imagen entera (3D + sala)
    if (L.length) { dx.globalCompositeOperation = 'source-over'; dx.fillStyle = '#0B0B12'; dx.fillRect(0, 0, 1080, 1920); if (img.style.visibility === 'visible') { dx.filter = img.style.filter || 'none'; dx.drawImage(img, 0, 0, 1080, 1920); dx.filter = 'none'; } if (e) dx.drawImage(cv, 0, 0); CAOS.deforma(dx, L); df.style.visibility = 'visible'; df.style.filter = fil; img.style.visibility = cv.style.visibility = 'hidden'; }
    else { df.style.visibility = 'hidden'; if (fil) { cv.style.filter = fil; img.style.filter = fil; } }
    if (g.pl) g.pl.dibuja(g.tiempo ? g.tiempo(x) : x); if (g.dibuja) await g.dibuja(x, p, i);
    fl.style.opacity = g.flash && i0 < g.flash.length ? g.flash[i0] : 0;
  };
})();
