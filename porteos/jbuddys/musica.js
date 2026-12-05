// JBuddys: reproductor de música. Un tema por lugar (casa de día y de noche, tienda, álbum, cada minijuego), con crossfade,
// volumen general y ducking (baja mientras habla el JBuddy). Los mp3 se piden recién cuando va a sonar ese tema (carga perezosa).
// Respeta el ajuste Música de app.js (config), no arranca hasta el primer toque (política de autoplay) y se pausa con la pestaña oculta.
// Toda la música es de Kevin MacLeod (incompetech.com), licencia Creative Commons Attribution 4.0.

const BASE = new URL('./musica/', import.meta.url).href;
const KM = 'Kevin MacLeod (incompetech.com)';
export const LICENCIA = 'Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/';
export const atribucion = (titulo) => `"${titulo}" ${KM} ${LICENCIA}`;

// id de tema -> archivo, título original, dónde suena y volumen relativo (0-1)
export const TEMAS = {
  carga: { archivo: 'carga.mp3', titulo: 'Happy Bee', donde: 'Pantalla de carga', vol: 0.8 },
  casa: { archivo: 'casa.mp3', titulo: 'Easy Lemon', donde: 'Casa de día', vol: 0.8 },
  casa_noche: { archivo: 'casa_noche.mp3', titulo: 'Dreamy Flashback', donde: 'Casa de noche (mientras duerme)', vol: 0.8 },
  tienda: { archivo: 'tienda.mp3', titulo: 'Local Forecast - Elevator', donde: 'Tienda', vol: 0.75 },
  album: { archivo: 'album.mp3', titulo: 'Enchanted Valley', donde: 'Álbum', vol: 0.8 },
  atrapa: { archivo: 'atrapa.mp3', titulo: 'Pixel Peeker Polka - faster', donde: 'Minijuego: Atrapá la comida', vol: 0.75 },
  carrera: { archivo: 'carrera.mp3', titulo: 'Bit Shift', donde: 'Minijuego: Carrera de vereda', vol: 0.75 },
  saltos: { archivo: 'saltos.mp3', titulo: 'Newer Wave', donde: 'Minijuego: Salto a las nubes', vol: 0.75 },
  memoria: { archivo: 'memoria.mp3', titulo: 'Video Dungeon Crawl', donde: 'Minijuego: Memoria pixel', vol: 0.7 },
  pesca: { archivo: 'pesca.mp3', titulo: 'Bossa Antigua', donde: 'Minijuego: Pesca en el lago', vol: 0.8 },
  galletitas: { archivo: 'galletitas.mp3', titulo: 'Spazzmatica Polka', donde: 'Minijuego: Tren de galletitas', vol: 0.7 },
  topos: { archivo: 'topos.mp3', titulo: 'Monkeys Spinning Monkeys', donde: 'Minijuego: Tocá los bichitos', vol: 0.75 },
  bolos: { archivo: 'bolos.mp3', titulo: 'Fun in a Bottle', donde: 'Minijuego: Bolos de juguete', vol: 0.75 },
  aro: { archivo: 'aro.mp3', titulo: 'Merry Go', donde: 'Minijuego: Embocá la pelota', vol: 0.75 },
  torre: { archivo: 'torre.mp3', titulo: 'Life of Riley', donde: 'Minijuego: Torre de bloques', vol: 0.75 },
  trineo: { archivo: 'trineo.mp3', titulo: 'Frost Waltz', donde: 'Minijuego: Bajada en trineo', vol: 0.8 },
  golf: { archivo: 'golf.mp3', titulo: 'Sneaky Snitch', donde: 'Minijuego: Mini golf en casa', vol: 0.75 },
  burbujas: { archivo: 'burbujas.mp3', titulo: 'Fluffing a Duck', donde: 'Minijuego: Reventá burbujas', vol: 0.8 },
  esquiva: { archivo: 'esquiva.mp3', titulo: 'Run Amok', donde: 'Minijuego: Esquivá la lluvia', vol: 0.75 },
  equilibrio: { archivo: 'equilibrio.mp3', titulo: 'Pamgaea', donde: 'Minijuego: Equilibrio', vol: 0.75 },
};
// temas que suenan en la intro y la cinemática (los reproduce cine.js solo, no pasan por este reproductor)
export const TEMAS_CINE = [
  { archivo: 'aparece.mp3', titulo: 'Hyperfun', donde: 'Cinemática: cuando aparece el huevo' },
  { archivo: 'caminata.mp3', titulo: 'Carefree', donde: 'Cinemática: la caminata' },
  { archivo: 'misterio.mp3', titulo: 'Mining by Moonlight', donde: 'Cinemática: la caja y el misterio' },
];
// lista para la sección "Créditos de música" de Ajustes (un tema una sola vez)
export const CREDITOS = [...Object.values(TEMAS), ...TEMAS_CINE].map((t) => ({ titulo: t.titulo, donde: t.donde, texto: atribucion(t.titulo) }));

const FADE = 1.6;     // segundos de crossfade entre temas
const MAXV = 0.6;     // el volumen general 100 % equivale a esto (los temas vienen fuertes)
const DUCK = 0.12;    // nivel de la música mientras habla el JBuddy (la voz siempre por encima)
const MAX_PISTAS = 5; // audios cargados a la vez; los que no suenan se sueltan
const pistas = new Map(); // id -> { id, a: Audio, v: 0..1 (mezcla actual), obj: 0|1, orden }
let activa = true, volumen = 0.5, gesto = false, visible = typeof document === 'undefined' || !document.hidden, pausada = false;
let quiero = null, duckObj = 1, duckV = 1, timer = 0, contador = 0, rapido = false;

function pista(id) {
  let p = pistas.get(id);
  if (!p) {
    const t = TEMAS[id]; if (!t) return null;
    const a = new Audio(); a.loop = true; a.preload = 'auto'; a.volume = 0; a.src = BASE + t.archivo;
    p = { id, a, v: 0, obj: 0, orden: 0 }; pistas.set(id, p);
  }
  p.orden = ++contador;
  return p;
}
function arrancar(p) {
  const r = p.a.play();
  if (r && r.catch) r.catch(() => { /* autoplay bloqueado: se reintenta en el próximo toque o cambio de tema */ });
}
function soltar() { // libera memoria de los temas viejos que no suenan
  if (pistas.size <= MAX_PISTAS) return;
  const viejas = [...pistas.values()].filter((p) => p.obj === 0 && p.v <= 0.001 && p.id !== quiero).sort((a, b) => a.orden - b.orden);
  while (pistas.size > MAX_PISTAS && viejas.length) { const p = viejas.shift(); try { p.a.pause(); p.a.removeAttribute('src'); p.a.load(); } catch { /* nada */ } pistas.delete(p.id); }
}
function paso() {
  const dt = 0.05; let mueve = false;
  duckV += Math.sign(duckObj - duckV) * Math.min(Math.abs(duckObj - duckV), dt / 0.35);
  if (duckV !== duckObj) mueve = true;
  for (const p of pistas.values()) {
    const sube = p.obj > p.v, rate = sube ? 1 / FADE : (rapido ? 1 / 0.25 : 1 / FADE);
    if (p.v !== p.obj) { p.v += Math.sign(p.obj - p.v) * Math.min(Math.abs(p.obj - p.v), dt * rate); mueve = true; }
    const t = TEMAS[p.id];
    try { p.a.volume = Math.max(0, Math.min(1, p.v * (t ? t.vol : 1) * volumen * MAXV * duckV)); } catch { /* nada */ }
    if (p.obj === 0 && p.v <= 0.001 && !p.a.paused) p.a.pause();
  }
  if (!mueve) { clearInterval(timer); timer = 0; rapido = false; soltar(); }
}
function aplicar() {
  const sonar = activa && gesto && visible && !pausada && !!quiero;
  for (const p of pistas.values()) p.obj = sonar && p.id === quiero ? 1 : 0;
  if (sonar) { const p = pista(quiero); if (p) { p.obj = 1; if (p.a.paused) arrancar(p); } }
  if (!visible) for (const p of pistas.values()) { p.v = 0; try { p.a.pause(); } catch { /* nada */ } } // pestaña oculta: corte directo
  if (!timer) timer = setInterval(paso, 50);
}

if (typeof document !== 'undefined') {
  const alGesto = () => { if (gesto) return; gesto = true; for (const e of ['pointerdown', 'touchend', 'keydown']) removeEventListener(e, alGesto, true); aplicar(); };
  for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, alGesto, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; aplicar(); });
}

export const Musica = {
  // { activa: bool, volumen: 0..1 }: lo llama app.js con el ajuste Música
  config(o = {}) {
    if (typeof o.activa === 'boolean') { activa = o.activa; rapido = !activa; } // apagarla corta rápido
    if (typeof o.volumen === 'number' && isFinite(o.volumen)) volumen = Math.max(0, Math.min(1, o.volumen));
    aplicar();
  },
  // pedir un tema (null = silencio de música). Si ya es el que suena no hace nada
  tema(id) {
    const nuevo = id && TEMAS[id] ? id : null;
    if (nuevo === quiero) { aplicar(); return; }
    quiero = nuevo; aplicar();
  },
  pausar(b) { pausada = !!b; aplicar(); },
  // ducking: baja la música mientras habla el JBuddy
  duck(b) { duckObj = b ? DUCK : 1; if (!timer) timer = setInterval(paso, 50); },
  get tema_actual() { return quiero; },
  estado() {
    return { tema: quiero, activa, volumen, gesto, visible, duck: duckObj,
      sonando: [...pistas.values()].filter((p) => !p.a.paused).map((p) => p.id), mezcla: Object.fromEntries([...pistas.values()].map((p) => [p.id, +p.v.toFixed(2)])) };
  },
};
