// «El Traidor» en tu celu: tu GPU dibuja cada cuadro (el mismo guion que el render de la compu) y WebCodecs arma el MP4.
// La canción la elegís vos (el video o el audio que tengas): se mete en el MP4 tal cual, desde el segundo 0.
import { Muxer, ArrayBufferTarget } from 'https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.5/+esm';

const W = 1080, H = 1920, FPS = 30;
const q = new URLSearchParams(location.search), G = q.get('g') || 'guion';
// los videos que se pueden renderizar (cada uno es un guion con su canción y sus efectos)
const VIDEOS = [['mundojb', 'Mundo JBuddys'], ['vickatrapado', 'Vick atrapado'], ['guion', 'El Traidor'], ['okay', 'Okay'], ['noches', 'Las noches del Traidor'], ['peleas', 'Peleas de JBuddys'], ['vick', 'Vick Vaciló']];
// datos de cada guion (window.INFO); «El Traidor» es el primero y no los trae
let INFO = { titulo: 'El Traidor', dur: 46.2, cancionDesde: 0, cancionHasta: 1e9, sfx: 'sfx.mp3', aviso: 'Canción: elegí el video o audio de «My Ordinary Life x Hoodtrap»' };
let T0 = 0, T1 = 46.2;

const css = document.createElement('style');
css.textContent = `
body{overflow:auto!important;font:600 15px/1.35 Inter,system-ui,sans-serif;color:#eef3ff;background:radial-gradient(120% 80% at 50% 0,#14204a,#05070f 70%)!important;min-height:100vh}
body>canvas{position:fixed;left:50%;top:12px;transform:translateX(-50%);height:min(58vh,calc((100vw - 24px) * 16 / 9));width:auto;aspect-ratio:9/16;border-radius:18px;box-shadow:0 10px 40px #000a,0 0 0 2px #ffffff22;background:#000}
#pan{position:fixed;left:0;right:0;bottom:0;padding:14px 16px calc(16px + env(safe-area-inset-bottom));background:linear-gradient(#0b1124ee,#060a16);border-top:1px solid #ffffff1a;display:grid;gap:10px}
#pan h1{margin:0;font:400 26px/1 Anton,Impact,sans-serif;letter-spacing:.5px;transform:skewX(-8deg)}
#pan h1 b{color:#ff4b3a;font-weight:400}
.vids{display:flex;gap:6px;overflow-x:auto}.vids a{flex:none;padding:8px 12px;border-radius:999px;background:#ffffff12;color:#cfd8f5;text-decoration:none;font-size:13px;border:1px solid #ffffff1f}.vids a.si{background:#ff4b3a;color:#fff;border-color:#ff4b3a}
#est{font-size:13px;color:#a9b6dc;min-height:18px}
#barra{height:8px;border-radius:9px;background:#ffffff14;overflow:hidden}#barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#4aa3ff,#9b6bff);transition:width .2s}
.fila{display:flex;gap:8px;flex-wrap:wrap}
button,.bt{flex:1;min-width:120px;border:0;border-radius:14px;padding:13px 12px;font:700 15px Inter,system-ui,sans-serif;color:#fff;background:#24304f;box-shadow:inset 0 -3px 0 #0005;text-align:center;text-decoration:none}
button.pri{background:linear-gradient(#ff5a45,#d8302a)}button.ok{background:linear-gradient(#36c47a,#1f9a58)}button:disabled{opacity:.45}
label.aud{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#ffffff0d;border:1px dashed #ffffff33;font-size:14px}
label.aud input{display:none}label.aud span{flex:1;color:#cfd8f5}label.aud em{font-style:normal;background:#ffffff1f;border-radius:10px;padding:6px 10px}`;
document.head.appendChild(css);
const pan = document.createElement('div'); pan.id = 'pan';
pan.innerHTML = `<h1>JBUDDYS <b>RENDER</b></h1>
<div class="vids">${VIDEOS.map(([id, n]) => `<a href="?g=${id}" class="${id === G ? 'si' : ''}">${n}</a>`).join('')}</div>
<label class="aud"><input type="file" id="aud" accept="audio/*,video/*"><span id="audn">Canción: elegí el video o audio de «My Ordinary Life x Hoodtrap»</span><em>Elegir</em></label>
<div id="barra"><i></i></div><div id="est">Cargando escenarios y personajes…</div>
<div class="fila"><button id="ver" disabled>Ver en vivo</button><button id="ren" class="pri" disabled>Renderizar MP4</button></div>
<div class="fila" id="fin" hidden><button id="comp" class="ok">Compartir / guardar</button><a id="bajar" class="bt" download="el_traidor.mp4">Descargar</a></div>`;
document.body.appendChild(pan);
const $ = (id) => document.getElementById(id), est = (s) => { $('est').textContent = s; }, barra = (k) => { $('barra').firstElementChild.style.width = (k * 100).toFixed(1) + '%'; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let archivo = null, ocupado = false, parar = false, blob = null;
// los efectos de cada video (hechos aparte, sin voces): se mezclan solos con la canción
let sfxDatos = Promise.resolve(null);
$('aud').onchange = (e) => { archivo = e.target.files[0] || null; $('audn').textContent = archivo ? 'Canción: ' + archivo.name : 'Canción: ninguna'; };

// esperar al guion (window.listo lo pone guion.js cuando cargó todo)
(async () => { const t = performance.now();
  while (!window.listo) { if (window.fallo) { est('Falló la carga: ' + window.fallo.split('\n')[0]); return; } barra(Math.min(0.9, (performance.now() - t) / 25000)); await espera(150); }
  if (window.INFO) INFO = { ...INFO, ...window.INFO }; document.title = INFO.titulo + ' · render'; $('audn').textContent = INFO.aviso;
  T0 = Math.max(0, parseFloat(q.get('desde') || '0')); T1 = Math.min(INFO.dur, parseFloat(q.get('hasta') || String(INFO.dur))); $('bajar').download = INFO.titulo.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.mp4';
  sfxDatos = fetch(INFO.sfx).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  barra(0); window.cuadro(T0, true); est('Listo. «Ver en vivo» para mirarlo, o «Renderizar MP4» para el video final (dejá la pantalla prendida).');
  $('ver').disabled = $('ren').disabled = false;
})();

// ---------- ver en vivo (con la canción si la elegiste) ----------
$('ver').onclick = async () => {
  if (ocupado) { parar = true; return; } ocupado = true; parar = false; $('ver').textContent = 'Parar'; $('ren').disabled = true;
  let a = null, fx = new Audio(INFO.sfx); fx.volume = 0.9; fx.currentTime = T0; const D = INFO.cancionDesde || 0, HS = INFO.cancionHasta || 1e9;
  if (archivo) { a = new Audio(URL.createObjectURL(archivo)); a.volume = 0.85; }
  try { await fx.play(); } catch (e) { fx = null; }
  const ini = performance.now(); let n = 0, tf = ini;
  await new Promise((fin) => { const paso = () => {
    const t = fx && !fx.paused ? fx.currentTime : T0 + (performance.now() - ini) / 1000;
    if (a) { const sc = t - D; if (sc >= 0 && sc < HS) { if (a.paused) { a.currentTime = sc; a.play().catch(() => {}); } else if (Math.abs(a.currentTime - sc) > 0.25) a.currentTime = sc; } else if (!a.paused) a.pause(); }
    if (parar || t >= T1) return fin(); window.cuadro(t, true); n++;
    const ah = performance.now(); if (ah - tf > 1000) { est('En vivo · ' + t.toFixed(1) + ' s · ' + Math.round(n * 1000 / (ah - tf)) + ' fps'); n = 0; tf = ah; }
    barra((t - T0) / (T1 - T0)); requestAnimationFrame(paso); }; requestAnimationFrame(paso); });
  if (fx) fx.pause(); if (a) { a.pause(); URL.revokeObjectURL(a.src); }
  ocupado = false; $('ver').textContent = 'Ver en vivo'; $('ren').disabled = false; est('Listo.');
};

// ---------- el MP4 ----------
async function codecVideo(w, h) {
  const lista = [['avc', 'avc1.640028'], ['avc', 'avc1.4d0028'], ['avc', 'avc1.420028'], ['vp9', 'vp09.00.40.08'], ['avc', 'avc1.42001f']];
  for (const [m, c] of lista) { const cfg = { codec: c, width: w, height: h, bitrate: w >= 1080 ? 16e6 : 9e6, framerate: FPS, latencyMode: 'quality' }; if (m === 'avc') cfg.avc = { format: 'avc' };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return { m, cfg }; } catch (e) { /* sigue */ } }
  return null;
}
async function codecAudio() {
  for (const [m, c] of [['aac', 'mp4a.40.2'], ['opus', 'opus']]) { const cfg = { codec: c, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
    try { if ((await AudioEncoder.isConfigSupported(cfg)).supported) return { m, cfg }; } catch (e) { /* sigue */ } }
  return null;
}
async function mezcla() {   // canción (si la elegiste) + efectos, con un limitador para que no sature
  const ac = new (window.AudioContext || window.webkitAudioContext)(), pistas = [];
  if (archivo) { try { pistas.push([await ac.decodeAudioData(await archivo.arrayBuffer()), 0.85, true]); } catch (e) { est('No pude leer esa canción; sigo con los efectos.'); await espera(1500); } }
  const fx = await sfxDatos; if (fx) { try { pistas.push([await ac.decodeAudioData(fx.slice(0)), 0.9, false]); } catch (e) { /* sin efectos */ } }
  ac.close(); if (!pistas.length) return null;
  const n = Math.ceil((T1 - T0) * 48000), off = new OfflineAudioContext(2, n, 48000), lim = off.createDynamicsCompressor();
  lim.threshold.value = -3; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(off.destination);
  const D = INFO.cancionDesde || 0, HS = Math.min(INFO.cancionHasta || 1e9, 1e5);
  for (const [b, g, esCancion] of pistas) { const src = off.createBufferSource(), v = off.createGain(); src.buffer = b; v.gain.value = g; src.connect(v).connect(lim);
    if (!esCancion) { src.start(0, T0); continue; }
    // la canción arranca en el segundo D del video y se apaga suave en su segundo HS
    const ini = Math.max(0, D - T0), desde = Math.max(0, T0 - D), fin = D + HS - T0; if (fin <= 0) continue;
    src.start(ini, desde); if (fin < T1 - T0) { v.gain.setValueAtTime(g, Math.max(ini, fin - 0.35)); v.gain.linearRampToValueAtTime(0, fin); src.stop(fin + 0.05); } }
  return off.startRendering();
}

$('ren').onclick = async () => {
  if (ocupado) { parar = true; return; }
  if (typeof VideoEncoder === 'undefined') { est('Este navegador no puede armar video. Abrilo en Chrome.'); return; }
  ocupado = true; parar = false; $('ren').textContent = 'Cancelar'; $('ver').disabled = true; $('fin').hidden = true; blob = null;
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (e) { /* sin bloqueo */ }
  try {
    let vw = W, vh = H, v = await codecVideo(W, H); if (!v) { vw = 720; vh = 1280; v = await codecVideo(vw, vh); }
    if (!v) throw new Error('el celu no tiene codificador de video para esto');
    let pcm = null, au = null;
    est('Preparando el audio…'); au = await codecAudio(); if (au) { try { pcm = await mezcla(); } catch (e) { pcm = null; } }
    const target = new ArrayBufferTarget(); let error = null;
    const muxer = new Muxer({ target, fastStart: 'in-memory', firstTimestampBehavior: 'offset',
      video: { codec: v.m, width: vw, height: vh, frameRate: FPS }, audio: pcm ? { codec: au.m, numberOfChannels: 2, sampleRate: 48000 } : undefined });
    if (pcm) { const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => { error = e; } }); ae.configure(au.cfg);
      const L = pcm.getChannelData(0), R = pcm.getChannelData(1);
      for (let i = 0; i < pcm.length; i += 1024) { const k = Math.min(1024, pcm.length - i), d = new Float32Array(k * 2); d.set(L.subarray(i, i + k), 0); d.set(R.subarray(i, i + k), k);
        const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / 48 * 1000), data: d }); ae.encode(x); x.close(); }
      await ae.flush(); ae.close(); }
    const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => { error = e; } }); ve.configure(v.cfg);
    const chico = vw !== W ? Object.assign(document.createElement('canvas'), { width: vw, height: vh }) : null, gc = chico && chico.getContext('2d');
    const N = Math.round((T1 - T0) * FPS), ini = performance.now();
    for (let i = 0; i < N; i++) {
      if (parar) throw new Error('cancelado'); if (error) throw error;
      // (algunos guiones —el de las peleas, que lee un video— dibujan el cuadro de a poco: se espera)
      const lienzo = await window.cuadro(T0 + i / FPS, true); let fuente = lienzo;
      if (gc) { gc.drawImage(lienzo, 0, 0, vw, vh); fuente = chico; }
      const f = new VideoFrame(fuente, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); ve.encode(f, { keyFrame: i % 60 === 0 }); f.close();
      while (ve.encodeQueueSize > 3) await espera(2);
      if (i % 2 === 0 || i === N - 1) { const pasa = (performance.now() - ini) / 1000, falta = pasa / (i + 1) * (N - i - 1);
        barra((i + 1) / N); est(`Renderizando ${i + 1}/${N} · ${((i + 1) / pasa).toFixed(1)} cuadros/s · faltan ${Math.ceil(falta)} s`); await espera(0); }
    }
    await ve.flush(); ve.close(); if (error) throw error; muxer.finalize();
    blob = new Blob([target.buffer], { type: 'video/mp4' });
    $('bajar').href = URL.createObjectURL(blob); $('fin').hidden = false;
    est(`Listo: ${(blob.size / 1048576).toFixed(1)} MB, ${vw}×${vh}, ${pcm ? (archivo ? 'con canción y efectos' : 'con efectos, sin canción') : 'sin audio'}, en ${Math.round((performance.now() - ini) / 1000)} s. Guardalo abajo.`);
  } catch (e) { est(String(e && e.message || e) === 'cancelado' ? 'Cancelado.' : 'Error: ' + (e && e.message || e)); }
  try { lock && lock.release(); } catch (e) { /* nada */ }
  ocupado = false; $('ren').textContent = 'Renderizar MP4'; $('ver').disabled = false;
};
$('comp').onclick = async () => {
  if (!blob) return; const f = new File([blob], 'el_traidor.mp4', { type: 'video/mp4' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'El Traidor' }); } catch (e) { /* cerró */ } } else $('bajar').click();
};
