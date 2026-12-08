// JBuddys: la voz de las mascotas. Cuando el JBuddy dice algo (burbuja de decir() y mini mensajes) se escucha:
//  1) con speechSynthesis (Web Speech API) en español: elige la mejor voz disponible (es-AR, es-419, es-US, es-MX, es-ES...)
//     y cada JBuddy tiene su tono y su velocidad (más agudo los tiernos, más grave los otros);
//  2) si el equipo no tiene voces en español (o falla), un balbuceo propio sintetizado con WebAudio: sílabas cortas con el
//     tono del personaje (una por cada vocal del texto, con sus formantes), nada que imite a una persona real.
// 0) Si la app lo pide (init con servidor), primero la VOZ PROPIA de cada JBuddy, la misma de la charla: /jb/api/voz
//    (Gemini con la forma de hablar de cada personaje, guardada en el servidor y acá en memoria). Si no llega a tiempo
//    (la primera vez que dice una frase) habla con el balbuceo y la frase queda lista para la próxima: nunca la voz del
//    sistema (que en casi todos los celulares es una voz de mujer igual para todos).
// Baja la música (ducking) mientras habla, no habla dos cosas encimadas (la última gana) y se corta con parar().
import { Musica } from './musica.js';

// tono 0-2 y velocidad de speechSynthesis, f0 = frecuencia base del balbuceo (Hz), onda del balbuceo
const PERFILES = {
  hello_kitty: { tono: 1.85, vel: 1.1, f0: 400, onda: 'triangle' },
  cinnamoroll: { tono: 1.8, vel: 1.12, f0: 390, onda: 'triangle' },
  my_melody: { tono: 1.9, vel: 1.08, f0: 410, onda: 'triangle' },
  pusheen: { tono: 1.7, vel: 1.0, f0: 360, onda: 'triangle' },
  gato_oiia: { tono: 1.95, vel: 1.25, f0: 440, onda: 'triangle' },
  astronauta_sonriente: { tono: 1.6, vel: 1.1, f0: 340, onda: 'triangle' },
  astronauta_colorado: { tono: 1.4, vel: 1.08, f0: 300, onda: 'sawtooth' },
  morty: { tono: 1.35, vel: 1.12, f0: 270, onda: 'sawtooth' },
  steven: { tono: 1.5, vel: 1.05, f0: 310, onda: 'triangle' },
  keys: { tono: 1.3, vel: 1.0, f0: 260, onda: 'sawtooth' },
  astronauta_pelado: { tono: 1.2, vel: 1.0, f0: 240, onda: 'sawtooth' },
  marshmello: { tono: 1.15, vel: 1.05, f0: 220, onda: 'triangle' },
  messi: { tono: 1.0, vel: 1.0, f0: 190, onda: 'sawtooth' },
  mr_bean: { tono: 0.9, vel: 0.9, f0: 175, onda: 'sawtooth' },
  astronauta_lentes: { tono: 0.95, vel: 1.0, f0: 180, onda: 'sawtooth' },
  mrbeast: { tono: 0.8, vel: 1.05, f0: 150, onda: 'sawtooth' },
  rick: { tono: 0.7, vel: 1.08, f0: 135, onda: 'sawtooth' },
  vick: { tono: 0.9, vel: 0.96, f0: 140, onda: 'triangle' },
  steve_minecraft: { tono: 0.65, vel: 0.95, f0: 125, onda: 'square' },
  tung_tung_sahur: { tono: 0.55, vel: 0.9, f0: 105, onda: 'square' },
  astronauta_serio: { tono: 0.6, vel: 0.92, f0: 115, onda: 'sawtooth' },
  no_signal: { tono: 0.45, vel: 0.85, f0: 85, onda: 'square' },
};
const PERFIL_BASE = { tono: 1.2, vel: 1.0, f0: 250, onda: 'sawtooth' };
const perfil = (id) => PERFILES[id] || PERFIL_BASE;
const agudo = (p) => p.tono >= 1.3; // los agudos prefieren una voz femenina, los graves una masculina

const RX_MUJER = /(paulina|m[oó]nica|helena|sabina|luc[ií]a|elena|laura|marisol|paloma|elvira|dalia|salom[eé]|camila|valentina|ximena|catalina|sof[ií]a|female|mujer|femenin)/i;
const RX_HOMBRE = /(jorge|diego|juan|carlos|pablo|ra[uú]l|enrique|alvaro|[aá]lvaro|tom[aá]s|gonzalo|miguel|alonso|male|hombre|masculin)/i;
const LANGS = [['es-ar', 50], ['es-419', 46], ['es-us', 42], ['es-mx', 40], ['es-es', 30]];
let LANG = 'es'; // el idioma del juego (idioma.js): la voz del navegador se elige en ese idioma
const puntuar = (v) => {
  const l = (v.lang || '').toLowerCase().replace('_', '-');
  if (LANG !== 'es') { if (!(l.startsWith(LANG) || (LANG === 'fil' && l.startsWith('tl')) || (LANG === 'zh' && l.startsWith('cmn')))) return -1; }
  else if (!l.startsWith('es')) return -1;
  let s = 20; if (LANG === 'es') { for (const [k, p] of LANGS) if (l.startsWith(k)) { s = p; break; } } else s = 40;
  const n = v.name || '';
  if (/natural|neural|online/i.test(n)) s += 10;
  if (/google/i.test(n)) s += 8;
  if (/premium|enhanced|mejorada/i.test(n)) s += 6;
  if (/espeak|compact/i.test(n)) s -= 12;
  return s;
};

let activa = true, gesto = false, ctxFn = null, ctxPropio = null;
let servidor = false, tonoFn = () => 1;
const ESPERA = 2000; // ms que se espera la voz propia antes de balbucear
const bufs = new Map(), pidiendo = new Map();
// la voz propia de una frase: { b: AudioBuffer, tipo: 'propia' | 'base' } (una sola descarga por frase, las últimas 90 en memoria)
function vozDe(id, txt) {
  const k = id + '|' + txt;
  if (bufs.has(k)) return Promise.resolve(bufs.get(k));
  if (pidiendo.has(k)) return pidiendo.get(k);
  const p = (async () => {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
    try {
      const r = await fetch('api/voz?m=' + encodeURIComponent(id) + '&t=' + encodeURIComponent(txt), { signal: ac.signal });
      if (!r.ok) throw new Error('voz ' + r.status);
      const tipo = (r.headers.get('X-Voz') || 'base') === 'propia' ? 'propia' : 'base';
      const o = { b: await ctx().decodeAudioData(await r.arrayBuffer()), tipo };
      bufs.set(k, o); if (bufs.size > 90) bufs.delete(bufs.keys().next().value);
      return o;
    } finally { clearTimeout(to); }
  })();
  pidiendo.set(k, p); p.catch(() => {}).finally(() => pidiendo.delete(k));
  return p;
}
// la reproduce con el tono de cada JBuddy; devuelve los segundos que dura
function sonarBuf(o, id, g) {
  const c = ctx(); if (!c) return 0; if (c.resume) c.resume();
  const src = c.createBufferSource(), gn = c.createGain(), rate = tonoFn(id, o.tipo) || 1;
  src.buffer = o.b; src.playbackRate.value = rate; gn.gain.value = 1; src.connect(gn).connect(salida(c)); src.start();
  nodos.push(src); const d = o.b.duration / rate; empezar(g, d); return d;
}
let voces = [], vocesListas = false;
let gen = 0, hablando = false, finTimer = 0, ultimoTxt = '', ultimoT = 0, nodos = [], duckT = 0;
const syn = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
const eleccion = new Map();

function leerVoces() {
  if (!syn) return;
  try { voces = (syn.getVoices() || []).map((v) => ({ v, s: puntuar(v) })).filter((x) => x.s >= 0).sort((a, b) => b.s - a.s); } catch { voces = []; }
  vocesListas = true; eleccion.clear();
}
if (syn) { leerVoces(); try { syn.addEventListener('voiceschanged', leerVoces); } catch { /* nada */ } }
if (typeof document !== 'undefined') {
  const alGesto = () => { gesto = true; for (const e of ['pointerdown', 'touchend', 'keydown']) removeEventListener(e, alGesto, true); };
  for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, alGesto, { capture: true, passive: true });
}
function elegirVoz(p) {
  if (!voces.length) return null;
  const k = agudo(p) ? 'a' : 'g';
  if (eleccion.has(k)) return eleccion.get(k);
  const top = voces[0].s, cerca = voces.filter((x) => x.s >= top - 8);
  const rx = agudo(p) ? RX_MUJER : RX_HOMBRE;
  const v = (cerca.find((x) => rx.test(x.v.name || '')) || voces[0]).v;
  eleccion.set(k, v); return v;
}

const limpiar = (t) => String(t == null ? '' : t).replace(/<[^>]*>/g, ' ').replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 220);

// salida de la voz: compresor + ganancia (la voz queda bien por encima de la música aunque el tema sea fuerte)
const _bus = new WeakMap();
function salida(c) {
  let b = _bus.get(c); if (b) return b;
  try { const comp = c.createDynamicsCompressor(), g = c.createGain(); comp.threshold.value = -22; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18; g.gain.value = 2.0; comp.connect(g).connect(c.destination); b = comp; } catch { b = c.destination; }
  _bus.set(c, b); return b;
}
function ctx() {
  let c = null;
  try { c = ctxFn ? ctxFn() : null; } catch { c = null; }
  if (!c) { try { if (!ctxPropio) { const C = window.AudioContext || window.webkitAudioContext; if (C) ctxPropio = new C(); } c = ctxPropio; } catch { c = null; } }
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  return c;
}

// balbuceo: una sílaba por cada grupo de vocales, con los formantes de la primera vocal; la puntuación hace pausa
const FORM = { a: [800, 1250], e: [520, 1900], i: [320, 2300], o: [520, 950], u: [330, 800] };
const quitarTilde = (c) => ({ á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u' }[c] || c);
function balbucear(txt, p, mia) {
  const c = ctx(); if (!c) return 0;
  const sil = (txt.toLowerCase().match(/[aeiouáéíóúü]+|[.,;:!?¿¡…]+/g) || []).slice(0, 32);
  const master = c.createGain(); master.gain.value = 0.6; master.connect(salida(c));
  let t = c.currentTime + 0.03;
  const dur = 0.115 / p.vel, paso = 0.145 / p.vel;
  for (const s of sil) {
    if (!/[aeiouáéíóúü]/.test(s)) { t += 0.22 / p.vel; continue; }
    const f = FORM[quitarTilde(s[0])] || FORM.a;
    const f0 = p.f0 * (0.88 + Math.random() * 0.3);
    const o = c.createOscillator(), g = c.createGain();
    o.type = p.onda; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (0.92 + Math.random() * 0.2), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const fq of f) { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fq; b.Q.value = 5; o.connect(b); b.connect(g); }
    g.connect(master); o.start(t); o.stop(t + dur + 0.04); nodos.push(o);
    t += paso + (s.length > 1 ? 0.03 : 0);
  }
  nodos.push({ stop() { try { master.gain.cancelScheduledValues(c.currentTime); master.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch { /* nada */ } } });
  return Math.max(0.3, t - c.currentTime);
}

function empezar(g, durEst) {
  hablando = true; clearTimeout(duckT); Musica.duck(true);
  clearTimeout(finTimer); finTimer = setTimeout(() => terminar(g), durEst * 1000 + 800);
}
function terminar(g) {
  if (g !== gen || !hablando) return;
  hablando = false; clearTimeout(finTimer); Musica.duck(false);
}
function cortar() {
  gen++; clearTimeout(finTimer);
  if (syn) { try { syn.cancel(); } catch { /* nada */ } }
  for (const n of nodos) { try { n.stop(); } catch { /* nada */ } }
  nodos = [];
  if (hablando) { hablando = false; Musica.duck(false); }
}

export const Voz = {
  init(o = {}) { if (o.ctx) ctxFn = o.ctx; if (o.servidor) servidor = true; if (o.tono) tonoFn = o.tono; if (o.lang) { LANG = o.lang; leerVoces(); } },
  // cambiar el idioma de la voz del navegador (las voces propias del servidor ya llegan en el idioma del texto)
  idioma(c) { LANG = c || 'es'; leerVoces(); },
  vozDe, // la app la usa en la charla (así comparten lo que ya bajó)
  // reproduce una voz ya bajada (la de la charla) cortando lo anterior; devuelve los segundos
  sonar(o, id) { cortar(); return sonarBuf(o, id, gen); },
  // deja listas de antemano frases comunes (de a una, sin apuro)
  async precalentar(id, frases) { for (const f of frases) { const t = limpiar(f); if (!t || bufs.has(id + '|' + t)) continue; try { await vozDe(id, t); } catch { return; } await new Promise((r) => setTimeout(r, 700)); } },
  config(o = {}) { if (typeof o.activa === 'boolean') { activa = o.activa; if (!activa) cortar(); } },
  // dice el texto con la voz del JBuddy `id` (la última orden corta a la anterior)
  decir(texto, id) {
    if (!activa || !gesto) return false;
    const txt = limpiar(texto);
    if (!/\p{L}{2}/u.test(txt)) return false;
    const ahora = performance.now();
    if (txt === ultimoTxt && ahora - ultimoT < 2500) return false; // la misma frase repetida: no se pisa
    ultimoTxt = txt; ultimoT = ahora;
    cortar();
    const g = gen, p = perfil(id);
    const durEst = Math.max(1, txt.length * 0.075 / p.vel);
    const balbuceo = () => { if (g !== gen) return; const d = balbucear(txt, p); if (d) empezar(g, d); };
    if (servidor) { // su voz propia; si tarda, balbucea (y la frase queda lista para la próxima)
      let listo = false; const t0 = performance.now();
      const ya = bufs.get(id + '|' + txt);
      if (ya) { sonarBuf(ya, id, g); return true; }
      vozDe(id, txt).then((o) => { if (listo || g !== gen || performance.now() - t0 > ESPERA) return; listo = true; sonarBuf(o, id, g); }).catch(() => { if (!listo && g === gen) { listo = true; balbuceo(); } });
      setTimeout(() => { if (!listo && g === gen) { listo = true; balbuceo(); } }, ESPERA);
      return true;
    }
    const voz = syn && vocesListas ? elegirVoz(p) : null;
    if (!voz) { balbuceo(); return true; }
    try {
      const u = new SpeechSynthesisUtterance(txt);
      u.voice = voz; u.lang = voz.lang || (LANG === 'es' ? 'es-AR' : LANG); u.pitch = Math.max(0, Math.min(2, p.tono)); u.rate = Math.max(0.5, Math.min(2, p.vel)); u.volume = 1;
      let empezo = false;
      u.onstart = () => { empezo = true; };
      u.onend = () => terminar(g);
      u.onerror = (e) => { const er = e && e.error; if (er === 'interrupted' || er === 'canceled') return; if (g === gen && !empezo) { terminar(g); balbuceo(); } else terminar(g); };
      Voz._u = u; // referencia para que el recolector no lo borre antes de que termine (bug de Chrome)
      empezar(g, durEst);
      syn.speak(u);
      // si en 1.5 s no arrancó (el equipo no tiene motor de voz de verdad), cae al balbuceo
      setTimeout(() => { if (g === gen && !empezo && hablando && !syn.speaking) { terminar(g); balbuceo(); } }, 1500);
    } catch { balbuceo(); }
    return true;
  },
  parar() { cortar(); },
  // para voces que reproduce otro lado (la voz del servidor en la charla): sólo baja la música ese rato
  duckPor(seg) { Musica.duck(true); clearTimeout(duckT); duckT = setTimeout(() => { if (!hablando) Musica.duck(false); }, Math.max(0.5, seg) * 1000 + 300); },
  estado() { return { activa, gesto, hablando, voces: voces.map((x) => x.v.name + ' ' + x.v.lang), vocesListas }; },
};
