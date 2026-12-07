// JBuddys: la mascota virtual. app.js (módulo ES). Un JBuddy por usuario, 3 fases, 6 habilidades, 4 monedas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MASCOTAS, mascota } from './mascotas.js';
import { esSprite8, cargarSprite8 } from './sprite8.js';
import { crearCasa, PAREDES, PISOS, miniatura, muestra } from './casa.js';
import { crearPost } from './post.js';
import { POOL, defT, crearExt } from './misiones.js';
import { crearAdornos, texturizarAdorno, ASIENTO, calzar } from './adornos.js';
import { mejorarAdornos } from './adornos_pro.js';
import { GESTOS, gestoSolo, GESTOS_TOQUE } from './gestos.js';
import { COMIDAS, IDS_COMIDA, sondear as sondearComida, iconoHtml, modelo3D } from './comida.js';
import { t as tr, IDIOMAS, VOZ_LANG, idiomaActual, iniciarIdioma, cambiarIdioma } from './idioma.js';

/* ====================== utilidades ====================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lerp = (a, b, t) => a + (b - a) * t;
const Q = new URLSearchParams(location.search);
const TEST = Q.get('test') === '1';
const DISCORD_URL = 'https://discord.gg/jxmod'; // enlace del Discord (cambiar acá si es otro)
const KEY = 'jbuddys_v1', KEY_CUENTA = 'jbuddys_cuenta', KEY_FOTOS = 'jbuddys_fotos';
// reglas: 3 fases. Fase 2 con 3 mejoras en total, fase 3 con 33. Cada mejora = 1 rayo premium = +1 a una habilidad.
const MEJORAS_FASE2 = 3, MEJORAS_FASE3 = 33, TOPE_HAB = 100, TOPE_PLATA_DIA = 300, RAYOS_POR_30 = 3;
const HABS = [['fuerza', 'Fuerza'], ['velocidad', 'Velocidad'], ['defensa', 'Defensa'], ['energia', 'Energía'], ['carisma', 'Carisma'], ['suerte', 'Suerte']];
const HAB0 = () => ({ fuerza: 0, velocidad: 0, defensa: 0, energia: 0, carisma: 0, suerte: 0 });
const sumaHab = (h) => HABS.reduce((a, [k]) => a + clamp(h[k] | 0, 0, TOPE_HAB), 0);
const faseDeSuma = (n) => (n >= MEJORAS_FASE3 ? 3 : n >= MEJORAS_FASE2 ? 2 : 1);
let BETA = TEST; // sólo en las pruebas (y con el link del dueño): todos los juegos abiertos; en el público se destraban con el nivel
// el link del dueño (?dueno=CLAVE): todo desbloqueado y fuera de Rezona; la clave no está en ningún lado, sólo su hash
let DUENO = false; const DUENO_HASH = '1953dc5d1b7f4a205fb999ef9114a5e9ad6132f1c223d135dcdb1ca570944772';
// (o el código secreto del dueño —Ajustes → Código secreto—: letras y números, sin guiones; queda guardado en este aparato)
const DUENO_HASH2 = 'f557c6751a3bf89d02d38944c18750e1201a4d511510001b04ba67170462916b';
async function claveDueno(k) { if (!k || !(window.crypto && crypto.subtle)) return false; try { if (await sha256hex(k) === DUENO_HASH) return true; return await sha256hex(String(k).toUpperCase().replace(/[^A-Z0-9]/g, '')) === DUENO_HASH2; } catch { return false; } }
// (DUENO_URL: el link del dueño —partida aparte, sin Google—; el código secreto, en cambio, se queda en tu cuenta y tu partida)
let DUENO_URL = false;
async function esDueno() { let g = null; try { g = localStorage.getItem('jb_dueno'); } catch { /* sin almacenamiento */ } DUENO_URL = await claveDueno(Q.get('dueno')); return DUENO_URL || (await claveDueno(g)); }
const nivelDeSuma = (n) => Math.floor(n / 6) + 1; // (viejo: el nivel salía de las habilidades; sólo para pasar la XP de los estados guardados)
// Nivel del JBuddy por experiencia (XP): se gana cuidándolo, jugando, con tareas y regalos. Aparte de la fase (que sube con habilidades).
const NIVEL_MAX = 30;
const xpDeNivel = (n) => 40 + 20 * n; // XP para pasar del nivel n al n+1
const xpTotal = (n) => { let t = 0; for (let k = 1; k < n; k++) t += xpDeNivel(k); return t; }; // XP acumulada para llegar al nivel n
const nivelDeXp = (xp) => { let n = 1; while (n < NIVEL_MAX && xp >= xpTotal(n + 1)) n++; return n; };
const XP_EV = { hablar: 2, comer: 6, bailar: 3, banar: 6, dormir: 8, comprar: 4, regalo: 15, minijuego: 12, tarea: 20 };
const TOPE_XP_EV = { hablar: 40, bailar: 30 }; // por día: tocarlo sin parar no es la forma de subir
// Rarezas: el huevo sale según estas chances (la rareza es de colección, no da ventaja)
const RAREZAS = { comun: { n: 'Común', c: '#7f93a8', p: 55 }, raro: { n: 'Raro', c: '#2f8cff', p: 28 }, epico: { n: 'Épico', c: '#a24dff', p: 13 }, legendario: { n: 'Legendario', c: '#f5a300', p: 3 }, mitico: { n: 'Mítico', c: '#ff3fb4', p: 1 } };
const RAREZA_DE = { vick: 'mitico', messi: 'legendario', mrbeast: 'legendario', rick: 'legendario', hello_kitty: 'epico', steve_minecraft: 'epico', marshmello: 'epico', tung_tung_sahur: 'epico', morty: 'raro', cinnamoroll: 'raro', my_melody: 'raro', gato_oiia: 'raro', mr_bean: 'raro', steven: 'raro' };
const rarezaDe = (id) => RAREZA_DE[id] || 'comun';
const pildoraRz = (id) => { const k = rarezaDe(id), r = RAREZAS[k]; return `<span class="rz ${k}" style="--rc:${r.c}">${tr(r.n)}</span>`; };
const dStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const hoyStr = () => dStr(new Date());
const semanaStr = () => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dStr(d); }; // lunes de esta semana
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin espacio o bloqueado */ } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch { /* nada */ } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };


/* ---- escenario lógico: la UI se diseña en 390 px de ancho y se escala parejo al ancho real (como un juego móvil) ---- */
const ESC = { k: 1, W: 390, H: 844 };
function ajustarEscala() {
  const el = document.getElementById('juego'); if (!el) return;
  const W = window.innerWidth || 390, H = window.innerHeight || 844;
  const Wf = Math.min(W, H * 0.5625); // marco de celular: si la ventana es ancha queda centrado
  const k = Math.max(0.8, Math.min(3.2, Wf / 390));
  ESC.k = k; ESC.W = 390; ESC.H = H / k;
  const s = el.style;
  s.position = 'absolute'; s.margin = '0'; s.width = '390px'; s.height = (H / k) + 'px'; s.top = '0'; s.left = ((W - Wf) / 2) + 'px';
  s.transformOrigin = '0 0'; s.transform = `scale(${Wf / 390})`; s.maxWidth = 'none';
  el.classList.toggle('corto', ESC.H < 790);
  document.documentElement.classList.toggle('ancho', Wf < W - 8);
  try { encuadrar(); ajustarFx(); } catch (e) { /* todavía no cargó la escena */ }
}
ajustarEscala();
window.addEventListener('resize', ajustarEscala); window.addEventListener('orientationchange', () => setTimeout(ajustarEscala, 120));
/* ====================== íconos propios (SVG) ====================== */
const S2 = (b, vb = '0 0 32 32') => `<svg viewBox="${vb}" aria-hidden="true">${b}</svg>`;
const ICON = {
  casa: S2('<path d="M16 4.5 3.8 15.2a1.6 1.6 0 0 0 1.1 2.8H7v8a2.5 2.5 0 0 0 2.5 2.5h13A2.5 2.5 0 0 0 25 26v-8h2.1a1.6 1.6 0 0 0 1.1-2.8z" fill="currentColor"/><rect x="13" y="18" width="6" height="10.5" rx="2" fill="#fff" opacity=".85"/>'),
  misiones: S2('<rect x="6" y="5" width="20" height="24" rx="5" fill="currentColor"/><rect x="11" y="2.5" width="10" height="6" rx="3" fill="currentColor" stroke="#fff" stroke-width="2"/><path d="M11 18l4 4 7-8.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  tienda: S2('<path d="M5.5 11h21l-1.7 15a3 3 0 0 1-3 2.7H10.2a3 3 0 0 1-3-2.7z" fill="currentColor"/><path d="M11.5 12V9a4.5 4.5 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M12 18.5c1.2 3 6.8 3 8 0" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'),
  album: S2('<rect x="4.5" y="4.5" width="10.5" height="10.5" rx="3.4" fill="currentColor"/><rect x="17" y="4.5" width="10.5" height="10.5" rx="3.4" fill="currentColor" opacity=".55"/><rect x="4.5" y="17" width="10.5" height="10.5" rx="3.4" fill="currentColor" opacity=".55"/><rect x="17" y="17" width="10.5" height="10.5" rx="3.4" fill="currentColor"/><path d="M9.75 7.8l1 2 2.2.3-1.6 1.5.4 2.2-2-1.1-2 1.1.4-2.2-1.6-1.5 2.2-.3z" fill="#fff"/>'),
  ajustes: S2('<g fill="currentColor"><rect x="13.5" y="2.2" width="5" height="27.6" rx="2.5"/><rect x="13.5" y="2.2" width="5" height="27.6" rx="2.5" transform="rotate(60 16 16)"/><rect x="13.5" y="2.2" width="5" height="27.6" rx="2.5" transform="rotate(120 16 16)"/><circle cx="16" cy="16" r="9.6"/></g><circle cx="16" cy="16" r="4" fill="#fff"/>'),
  moneda: S2('<circle cx="16" cy="16" r="14" fill="#ffc933" stroke="#e39a0b" stroke-width="2.4"/><circle cx="16" cy="16" r="9.6" fill="#ffe27a" stroke="#f0ae1c" stroke-width="1.5"/><path d="M16 9.6l2 4.2 4.6.6-3.4 3.2.9 4.5-4.1-2.4-4.1 2.4.9-4.5-3.4-3.2 4.6-.6z" fill="#f5a623"/><ellipse cx="10.4" cy="8.8" rx="3.2" ry="1.5" fill="#fff" opacity=".75" transform="rotate(-35 10.4 8.8)"/>'),
  estrella: S2('<path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 22.9 8.1 27.4l1.7-8.9L3.2 12.3l9-1.1z" fill="#ffd23f" stroke="#f0a30a" stroke-width="2" stroke-linejoin="round"/><path d="M12.6 12.2l3.4-6.2" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>'),
  estrellaVacia: S2('<path d="M16 3l3.8 8.2 9 1.1-6.6 6.2 1.7 8.9L16 22.9 8.1 27.4l1.7-8.9L3.2 12.3l9-1.1z" fill="#eadff0" stroke="#cdb7d6" stroke-width="2" stroke-linejoin="round"/>'),
  hambre: S2('<path d="M16 10.5c-3.5-2.6-10.5-1.5-10.5 6 0 7 4.6 12.5 8 12.5 1.2 0 1.7-.6 2.5-.6s1.3.6 2.5.6c3.4 0 8-5.5 8-12.5 0-7.5-7-8.6-10.5-6z" fill="#ff6b81" stroke="#d6405a" stroke-width="2" stroke-linejoin="round"/><path d="M16 10.5c-.2-3.4 1.4-6 4.8-7 .2 3.4-1.4 6-4.8 7z" fill="#5ed17a" stroke="#33a853" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="10.4" cy="17" rx="1.8" ry="3.4" fill="#fff" opacity=".6" transform="rotate(15 10.4 17)"/>'),
  alegria: S2('<circle cx="16" cy="16" r="13.5" fill="#ffd93b" stroke="#eaa90c" stroke-width="2"/><ellipse cx="11.3" cy="13" rx="1.7" ry="2.4" fill="#5b3a6e"/><ellipse cx="20.7" cy="13" rx="1.7" ry="2.4" fill="#5b3a6e"/><path d="M9.6 18.5c1.6 4.6 11.2 4.6 12.8 0z" fill="#c2425f" stroke="#5b3a6e" stroke-width="1.8" stroke-linejoin="round"/><circle cx="7.4" cy="18" r="2.2" fill="#ff8fa8" opacity=".6"/><circle cx="24.6" cy="18" r="2.2" fill="#ff8fa8" opacity=".6"/>'),
  energia: S2('<path d="M18.6 2.5 6.8 18.2h7.3l-2 11.3L25 13.2h-7.4z" fill="#ffd23f" stroke="#f0900a" stroke-width="2" stroke-linejoin="round"/><path d="M17 6.5l-5 7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>'),
  limpieza: S2('<path d="M16 3.5C12 10 6.8 14.4 6.8 20.2a9.2 9.2 0 0 0 18.4 0C25.2 14.4 20 10 16 3.5z" fill="#5fc9ff" stroke="#2e9bd6" stroke-width="2" stroke-linejoin="round"/><path d="M11.4 19.6a4.9 4.9 0 0 0 3.4 4.7" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
  // glifos blancos para los botones
  comer: S2('<path d="M8 4v7.5a3.5 3.5 0 0 0 7 0V4M11.5 4v24" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="22.5" cy="10.5" rx="4" ry="6.2" fill="#fff"/><path d="M22.5 16v12" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>'),
  jugar: S2('<circle cx="16" cy="17" r="12" fill="#fff"/><path d="M16 10l1.9 4 4.4.6-3.2 3 .8 4.4-3.9-2.2-3.9 2.2.8-4.4-3.2-3 4.4-.6z" fill="#ff7fb7"/><path d="M26.5 3v5M24 5.5h5" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'),
  banar: S2('<circle cx="12.5" cy="19" r="8.5" fill="#fff"/><circle cx="23.5" cy="9.5" r="5" fill="#fff" opacity=".92"/><circle cx="23" cy="23.5" r="3.3" fill="#fff" opacity=".85"/><path d="M7.6 17.5a5.2 5.2 0 0 1 3.4-3.7" fill="none" stroke="#5bbdf5" stroke-width="2.2" stroke-linecap="round"/>'),
  dormir: S2('<path d="M19.5 3.5a12.6 12.6 0 1 0 9 21.8A10.6 10.6 0 0 1 19.5 3.5z" fill="#fff"/><path d="M24.5 4l1 2.2 2.3.3-1.7 1.6.5 2.3-2.1-1.2-2.1 1.2.5-2.3-1.7-1.6 2.3-.3z" fill="#fff"/>'),
  sol: S2('<circle cx="16" cy="16" r="6.5" fill="#fff"/><g stroke="#fff" stroke-width="2.8" stroke-linecap="round"><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8"/></g>'),
  mic: S2('<rect x="11.5" y="3" width="9" height="15.5" rx="4.5" fill="#fff"/><path d="M7.5 14.5a8.5 8.5 0 0 0 17 0M16 23v5M11.5 28h9" stroke="#fff" stroke-width="2.8" fill="none" stroke-linecap="round"/>'),
  micColor: S2('<rect x="11.5" y="3" width="9" height="15.5" rx="4.5" fill="#52d1a0" stroke="#2b9d73" stroke-width="1.6"/><path d="M7.5 14.5a8.5 8.5 0 0 0 17 0M16 23v5M11.5 28h9" stroke="#2b9d73" stroke-width="2.6" fill="none" stroke-linecap="round"/>'),
  check: S2('<path d="M7 17l6 6 12-13.5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'),
  cruz: S2('<path d="M8 8l16 16M24 8L8 24" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>'),
  copiar: S2('<rect x="10" y="10" width="16" height="17" rx="4" fill="currentColor"/><path d="M21 6.5H9.5a3 3 0 0 0-3 3V21" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>'),
  enlace: S2('<path d="M14 18a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-1.5 1.5M18 14a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l1.5-1.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'),
  musica: S2('<path d="M12 24V7l14-3v17" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="9" cy="24" rx="4.4" ry="3.6" fill="currentColor"/><ellipse cx="23" cy="21" rx="4.4" ry="3.6" fill="currentColor"/>'),
  altavoz: S2('<path d="M4 12h5l7-6v20l-7-6H4z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M20.5 11a7 7 0 0 1 0 10M24 7.5a12 12 0 0 1 0 17" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>'),
  repetir: S2('<path d="M6 16a10 10 0 0 1 17.5-6.6M26 16a10 10 0 0 1-17.5 6.6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M24.5 3.5V10H18M7.5 28.5V22H14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>'),
  reiniciar: S2('<path d="M8 9.5h16l-1.4 16a3 3 0 0 1-3 2.7h-7.2a3 3 0 0 1-3-2.7z" fill="currentColor"/><path d="M5.5 9.5h21M12.5 9.5V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M13 14.5v8M19 14.5v8" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'),
  candado: S2('<rect x="6.5" y="13.5" width="19" height="14" rx="4" fill="currentColor"/><path d="M10.5 14V10.5a5.5 5.5 0 0 1 11 0V14" fill="none" stroke="currentColor" stroke-width="3"/>'),
  flama: S2('<path d="M16 2.5c1.2 6.4 9 8.7 9 17a9 9 0 0 1-18 0c0-4.3 2.2-6.6 3.8-8.6.5 2.2 1.5 3.4 2.6 3.6-.2-4.8-.8-8 2.6-12z" fill="#ff8a3d" stroke="#e5601a" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 15.5c.8 3 4 3.9 4 8a4 4 0 0 1-8 0c0-2.2 1.2-3.2 2-4.2.3 1 .8 1.5 1.4 1.7-.1-2.3-.4-3.5.6-5.5z" fill="#ffd93b"/>'),
  huella: S2('<ellipse cx="16" cy="21" rx="7.6" ry="6.2" fill="#ff8fc2"/><ellipse cx="6.5" cy="14" rx="2.9" ry="3.8" fill="#ff8fc2" transform="rotate(-20 6.5 14)"/><ellipse cx="12.3" cy="8.6" rx="2.9" ry="3.9" fill="#ff8fc2" transform="rotate(-6 12.3 8.6)"/><ellipse cx="19.7" cy="8.6" rx="2.9" ry="3.9" fill="#ff8fc2" transform="rotate(6 19.7 8.6)"/><ellipse cx="25.5" cy="14" rx="2.9" ry="3.8" fill="#ff8fc2" transform="rotate(20 25.5 14)"/>'),
  charla: S2('<path d="M6 5.5h20a3.5 3.5 0 0 1 3.5 3.5v11a3.5 3.5 0 0 1-3.5 3.5H15l-6.5 5.2V23.5H6A3.5 3.5 0 0 1 2.5 20V9A3.5 3.5 0 0 1 6 5.5z" fill="#8f76e0" stroke="#6b52c0" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10.5" cy="14.5" r="2" fill="#fff"/><circle cx="16" cy="14.5" r="2" fill="#fff"/><circle cx="21.5" cy="14.5" r="2" fill="#fff"/>'),
  baile: S2('<path d="M12 24V7l14-3v17" fill="none" stroke="#e0629d" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="9" cy="24" rx="4.4" ry="3.6" fill="#ff8fc2" stroke="#e0629d" stroke-width="1.5"/><ellipse cx="23" cy="21" rx="4.4" ry="3.6" fill="#ff8fc2" stroke="#e0629d" stroke-width="1.5"/>'),
  corazon: S2('<path d="M16 28C5 20 3 14 3 10.5A6.5 6.5 0 0 1 16 8a6.5 6.5 0 0 1 13 2.5C29 14 27 20 16 28z" fill="#ff6b9a" stroke="#d6406e" stroke-width="2" stroke-linejoin="round"/><ellipse cx="9.5" cy="11" rx="2.2" ry="1.4" fill="#fff" opacity=".7" transform="rotate(-30 9.5 11)"/>'),
  esponja: S2('<rect x="4" y="9" width="24" height="16" rx="6" fill="#ffd93b" stroke="#eaa90c" stroke-width="2"/><rect x="4" y="9" width="24" height="6" rx="3" fill="#7ee0a6" opacity=".9"/><circle cx="10" cy="20" r="1.8" fill="#eaa90c" opacity=".7"/><circle cx="17" cy="21" r="2.2" fill="#eaa90c" opacity=".7"/><circle cx="23" cy="19" r="1.6" fill="#eaa90c" opacity=".7"/><ellipse cx="9" cy="12" rx="3" ry="1" fill="#fff" opacity=".6"/>'),
  ducha: S2('<path d="M4 12a12 9 0 0 1 24 0z" fill="#9aa8c9" stroke="#6e7fa6" stroke-width="2"/><path d="M16 3v2" stroke="#6e7fa6" stroke-width="3" stroke-linecap="round"/><g stroke="#5fc9ff" stroke-width="2.4" stroke-linecap="round"><path d="M8 17v4M13 17v7M18 17v5M23 17v7M10.5 25v3M20.5 24v4"/></g>'),
  // comidas
  manzana: null, // = hambre
  galleta: S2('<circle cx="16" cy="16" r="13" fill="#eab76b" stroke="#b97a33" stroke-width="2"/><circle cx="11" cy="11.5" r="2.2" fill="#6b3f1d"/><circle cx="20.5" cy="10.5" r="1.9" fill="#6b3f1d"/><circle cx="21" cy="19.5" r="2.4" fill="#6b3f1d"/><circle cx="12" cy="21" r="1.9" fill="#6b3f1d"/><circle cx="16.5" cy="16" r="1.4" fill="#6b3f1d"/><path d="M6.5 12a10 10 0 0 1 5-6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
  pizza: S2('<path d="M3.5 9Q16 2.5 28.5 9L16 29.5z" fill="#ffd36b" stroke="#e0a526" stroke-width="2" stroke-linejoin="round"/><path d="M3.5 9Q16 2.5 28.5 9" fill="none" stroke="#e8933a" stroke-width="4.5" stroke-linecap="round"/><circle cx="12" cy="13.5" r="2.6" fill="#e84a5f"/><circle cx="19.5" cy="13" r="2.4" fill="#e84a5f"/><circle cx="16" cy="20" r="2.3" fill="#e84a5f"/><path d="M13.6 12.4a1.4 1.4 0 0 1 1.3-.8" stroke="#fff" stroke-width="1" opacity=".6" fill="none"/>'),
  helado: S2('<path d="M10 15.5l6 15.5 6-15.5z" fill="#f2b866" stroke="#c98a35" stroke-width="2" stroke-linejoin="round"/><path d="M12.5 19.5l5 8M16.5 17.5l3 7M19 20l-4 7" stroke="#c98a35" stroke-width="1.2" opacity=".7"/><circle cx="16" cy="11.5" r="8" fill="#ff9ec9" stroke="#e0629d" stroke-width="2"/><circle cx="16" cy="3.8" r="2.4" fill="#e84a5f" stroke="#b92f45" stroke-width="1.2"/><path d="M11 9.5a5.5 5.5 0 0 1 3-3" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>'),
  torta: S2('<path d="M4 17h24v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#ffd9a8" stroke="#d99a55" stroke-width="2" stroke-linejoin="round"/><path d="M4 17c0-4.2 3.2-6 6-5 2-3.6 9-3.6 12 0 3-1 6 .8 6 5v1.5c-1.4 2-3.4 2-4.6.4-1.4 2.2-3.6 2.2-5 0-1.4 2.2-3.6 2.2-5 0-1.2 1.6-3.2 1.6-4.4-.4C6.6 20 4.8 19.4 4 18.5z" fill="#ff9ec9" stroke="#e0629d" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="7.2" r="2.7" fill="#e84a5f" stroke="#b92f45" stroke-width="1.2"/><path d="M16 4.6c.2-1.4 1-2 2-2.4" stroke="#3aa05f" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
  batido: S2('<path d="M19.5 2.5L17 11" stroke="#ff6b81" stroke-width="3" stroke-linecap="round"/><path d="M7.5 10h17l-2 18.5a2 2 0 0 1-2 1.8h-9a2 2 0 0 1-2-1.8z" fill="#d7f1ff" stroke="#6bbbe6" stroke-width="2" stroke-linejoin="round"/><path d="M8.8 18h14.4l-1.2 10.3a2 2 0 0 1-2 1.7h-8a2 2 0 0 1-2-1.7z" fill="#ff9ec9"/><rect x="6" y="8" width="20" height="3.8" rx="1.9" fill="#fff" stroke="#6bbbe6" stroke-width="1.6"/><path d="M11.5 20.5v6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
  // decoración
  alfombra: S2('<ellipse cx="16" cy="19" rx="14" ry="8" fill="#ff9ec9" stroke="#e0629d" stroke-width="2"/><ellipse cx="16" cy="19" rx="9.5" ry="5" fill="#ffe27a" stroke="#e8b92d" stroke-width="1.6"/><ellipse cx="16" cy="19" rx="4.5" ry="2.2" fill="#8ad3ff"/>'),
  planta: S2('<path d="M16 17C9 17 5 11 6 4c7 0 11 5 10 13z" fill="#5ed17a" stroke="#33a853" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 17c0-8 5-12 11-11 1 6-3 11-11 11z" fill="#7fe29a" stroke="#33a853" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 17h16l-2 11a2 2 0 0 1-2 1.6h-8a2 2 0 0 1-2-1.6z" fill="#ff9a62" stroke="#d9692b" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="15.5" width="18" height="4" rx="2" fill="#ffb98a" stroke="#d9692b" stroke-width="1.6"/>'),
  lampara: S2('<path d="M9 4h14l4 13H5z" fill="#ffd93b" stroke="#e8b92d" stroke-width="2" stroke-linejoin="round"/><path d="M16 17v10" stroke="#8b6a9c" stroke-width="3" stroke-linecap="round"/><ellipse cx="16" cy="28" rx="6.5" ry="2.2" fill="#8b6a9c"/><path d="M11 7l-1.4 7" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
  poster: S2('<rect x="4" y="3" width="24" height="26" rx="3.5" fill="#fff" stroke="#c4b0ff" stroke-width="2.4"/><rect x="7.5" y="6.5" width="17" height="19" rx="1.5" fill="#bfe9ff"/><circle cx="20" cy="12" r="3" fill="#ffd93b"/><path d="M7.5 25.5l5.5-9 4 5 3-3.5 4.5 7.5z" fill="#7fe29a"/>'),
  cama: S2('<rect x="3" y="12" width="26" height="12" rx="3" fill="#c4b0ff" stroke="#8f76e0" stroke-width="2"/><rect x="3" y="8" width="5" height="19" rx="2.5" fill="#8f76e0"/><rect x="24" y="14" width="5" height="13" rx="2.5" fill="#8f76e0"/><rect x="9" y="9.5" width="9" height="6" rx="3" fill="#fff" stroke="#e0d6ff" stroke-width="1.4"/><path d="M13 18h10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>'),
  huevoMini: S2('<path d="M16 3C9.6 3 5 13.5 5 19.5 5 26 10 29.5 16 29.5S27 26 27 19.5C27 13.5 22.4 3 16 3z" fill="#fff3b0" stroke="#e8b92d" stroke-width="2"/><circle cx="12" cy="17" r="2.4" fill="#ff9ec9"/><circle cx="20" cy="21" r="2.8" fill="#8ad3ff"/><circle cx="17" cy="11" r="1.8" fill="#c4b0ff"/>'),
  // monedas del juego
  plata: S2('<circle cx="16" cy="16" r="14" fill="#cfd6e4" stroke="#7f8aa3" stroke-width="2.4"/><circle cx="16" cy="16" r="9.8" fill="#eef2fa" stroke="#a3adc2" stroke-width="1.5"/><path d="M16 9.6l2 4.2 4.6.6-3.4 3.2.9 4.5-4.1-2.4-4.1 2.4.9-4.5-3.4-3.2 4.6-.6z" fill="#8f9bb4"/><ellipse cx="10.4" cy="8.8" rx="3.2" ry="1.5" fill="#fff" opacity=".85" transform="rotate(-35 10.4 8.8)"/>'),
  oro: S2('<circle cx="16" cy="16" r="14" fill="#ffc933" stroke="#d98a05" stroke-width="2.4"/><circle cx="16" cy="16" r="9.8" fill="#ffe27a" stroke="#f0ae1c" stroke-width="1.5"/><path d="M16 8.6l5 5.2-5 9-5-9z" fill="#f5a623" stroke="#d98a05" stroke-width="1" stroke-linejoin="round"/><path d="M11 13.8h10" stroke="#fff3a0" stroke-width="1.4"/><ellipse cx="10.4" cy="8.8" rx="3.2" ry="1.5" fill="#fff" opacity=".8" transform="rotate(-35 10.4 8.8)"/>'),
  rayo: S2('<circle cx="16" cy="16" r="14" fill="#4ea8ff" stroke="#2273d4" stroke-width="2.4"/><path d="M18.6 5.2 9.2 17.8h6l-1.8 9 9.4-12.8h-6z" fill="#fff" stroke="#d3ebff" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="9.6" cy="8.8" rx="3" ry="1.4" fill="#fff" opacity=".5" transform="rotate(-35 9.6 8.8)"/>'),
  rayoPremium: S2('<path d="M16 1.8l11.6 6.4v15.6L16 30.2 4.4 23.8V8.2z" fill="#a46bff" stroke="#6a2fd0" stroke-width="2.4" stroke-linejoin="round"/><path d="M18.4 6.4 9.8 17.6h5.6l-1.6 8 8.6-11.4h-5.6z" fill="#fff" stroke="#e6d6ff" stroke-width="1.2" stroke-linejoin="round"/><path d="M25.4 2.6l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="#ffe27a"/>'),
  regalo: S2('<rect x="4" y="13" width="24" height="15" rx="3" fill="#ff7fb7" stroke="#cf4a89" stroke-width="2"/><rect x="2.5" y="9" width="27" height="6.5" rx="2.5" fill="#ffb3d9" stroke="#cf4a89" stroke-width="2"/><rect x="13.5" y="9" width="5" height="19" fill="#ffe27a"/><path d="M16 9C13 3 7 3.5 8.4 7.4 9.4 9.8 13.5 9.2 16 9zM16 9c3-6 9-5.5 7.6-1.6C22.6 9.8 18.5 9.2 16 9z" fill="#ffe27a" stroke="#e8b92d" stroke-width="1.6" stroke-linejoin="round"/>'),
  juegos: S2('<path d="M9 9h14a7 7 0 0 1 6.8 8.6l-1.3 6a3.6 3.6 0 0 1-6.3 1.6L20 22h-8l-2.2 3.2a3.6 3.6 0 0 1-6.3-1.6l-1.3-6A7 7 0 0 1 9 9z" fill="currentColor"/><path d="M10 13v6M7 16h6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="21.5" cy="14.5" r="1.9" fill="#fff"/><circle cx="25" cy="18" r="1.9" fill="#fff"/>'),
  // habilidades
  fuerza: S2('<rect x="3" y="11" width="4.5" height="10" rx="1.6" fill="#ff7a59" stroke="#c9472a" stroke-width="1.6"/><rect x="7.5" y="8" width="4.5" height="16" rx="1.6" fill="#ff7a59" stroke="#c9472a" stroke-width="1.6"/><rect x="12" y="14" width="8" height="4" fill="#b9a6cf" stroke="#7f6a99" stroke-width="1.4"/><rect x="20" y="8" width="4.5" height="16" rx="1.6" fill="#ff7a59" stroke="#c9472a" stroke-width="1.6"/><rect x="24.5" y="11" width="4.5" height="10" rx="1.6" fill="#ff7a59" stroke="#c9472a" stroke-width="1.6"/>'),
  velocidad: S2('<path d="M4 8l9 8-9 8zM13 8l9 8-9 8z" fill="#3fc99a" stroke="#1e9a72" stroke-width="2" stroke-linejoin="round"/><path d="M23 11h6M24 16h5M23 21h6" stroke="#3fc99a" stroke-width="2.6" stroke-linecap="round"/>'),
  defensa: S2('<path d="M16 3l11 4v8.4c0 6.4-4.6 11.2-11 13.6C9.6 26.600 5 21.800 5 15.400V7z" fill="#5bbdf5" stroke="#2a78b0" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 3v25.4C9.6 26.600 5 21.800 5 15.400V7z" fill="#8ad3ff" opacity=".65"/><path d="M11.500 15.500l3.200 3.200 6-6.800" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
  habEnergia: S2('<rect x="3.5" y="9" width="22" height="14" rx="3.500" fill="#7de3b6" stroke="#2b9d73" stroke-width="2.200"/><rect x="25.500" y="13" width="3.500" height="6" rx="1.500" fill="#2b9d73"/><path d="M15.500 11l-4.500 6h4l-1 4.500 5.500-7h-4z" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>'),
  carisma: S2('<path d="M14 27C5 20.600 3 15.600 3 12.400A5.800 5.800 0 0 1 14 10a5.800 5.800 0 0 1 11 2.400C25 15.600 23 20.600 14 27z" fill="#ff6b9a" stroke="#d6406e" stroke-width="2" stroke-linejoin="round"/><path d="M25.500 3l1.400 3.600 3.600 1.400-3.600 1.400L25.500 13l-1.400-3.600L20.500 8l3.600-1.400z" fill="#ffd23f" stroke="#f0a30a" stroke-width="1"/><ellipse cx="9" cy="11.500" rx="2" ry="1.300" fill="#fff" opacity=".7" transform="rotate(-30 9 11.500)"/>'),
  suerte: S2('<g fill="#5ed17a" stroke="#2e9a4d" stroke-width="1.800"><circle cx="11.500" cy="11" r="5.200"/><circle cx="20.500" cy="11" r="5.200"/><circle cx="11.500" cy="19.500" r="5.200"/><circle cx="20.500" cy="19.500" r="5.200"/></g><circle cx="16" cy="15" r="2.800" fill="#3fb560"/><path d="M16 16c.5 5 2.500 8.500 6 11.500" fill="none" stroke="#2e9a4d" stroke-width="2.400" stroke-linecap="round"/>'),
  corona: S2('<path d="M4 24L2.500 9l8 6.500L16 5l5.500 10.500L29.500 9 28 24z" fill="#ffc933" stroke="#d98a05" stroke-width="2" stroke-linejoin="round"/><rect x="4" y="22" width="24" height="5" rx="1.500" fill="#f5a623" stroke="#d98a05" stroke-width="1.600"/><circle cx="16" cy="19" r="2" fill="#e84a5f"/>'),
  silueta: S2('<ellipse cx="16" cy="27" rx="9" ry="2.200" fill="currentColor" opacity=".35"/><path d="M16 3.500c-6 0-9.500 4.800-9.500 10.500 0 2.800 1 4.800 2.200 6.200C7.500 21.800 6.500 24 8 25.800c1.800 2 5 1.700 8 1.700s6.200.3 8-1.700c1.500-1.800.5-4-.7-5.600 1.200-1.400 2.200-3.400 2.200-6.200C25.500 8.300 22 3.500 16 3.500z" fill="currentColor"/>'),
  pared: (c) => S2(`<rect x="3" y="4" width="26" height="24" rx="6" fill="${c}" stroke="rgba(0,0,0,.12)" stroke-width="2"/><g stroke="#fff" stroke-width="2.4" opacity=".55"><path d="M10 6v20M16 6v20M22 6v20"/></g><circle cx="9" cy="9" r="2" fill="#fff" opacity=".7"/>`),
};
ICON.manzana = ICON.hambre;
const ic = (n, cls = '') => (ICON[n] || '').replace('<svg', cls ? `<svg class="${cls}"` : '<svg');
const HUEVO_SVG = `<svg class="hv" viewBox="0 0 90 100" aria-hidden="true"><defs><linearGradient id="gh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffd0e6"/></linearGradient></defs><path d="M45 5C22 5 7 44 7 64c0 20 16 32 38 32s38-12 38-32C83 44 68 5 45 5z" fill="url(#gh)" stroke="#e0629d" stroke-width="3"/><circle cx="30" cy="62" r="8" fill="#8ad3ff"/><circle cx="58" cy="72" r="9" fill="#c4b0ff"/><circle cx="52" cy="40" r="6" fill="#ff9ec9"/><circle cx="26" cy="40" r="4" fill="#ffe27a"/><path d="M24 30c3-8 8-14 14-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></svg>`;


/* ---- íconos propios en PNG (ui/iconos/*.png, generados con Rezona Lab): se usan dentro de un <svg> para conservar los tamaños de CSS ---- */
(() => {
  const png = (f, d = 'iconos3') => `<svg viewBox="0 0 32 32" data-png="${f}"><image href="ui/${d}/${f}.png" width="32" height="32"/></svg>`;
  for (const f of ['armario', 'cine', 'salud']) ICON[f] = png(f, 'iconos'); // los que no tienen versión nueva
  for (const f of ['ajustes', 'album', 'bailar', 'banio', 'calendario', 'casa', 'charla', 'corona', 'correr', 'dormir', 'juegos', 'mimos', 'minijuegos', 'mochila', 'oro', 'plata', 'rayo', 'regalo', 'repetir', 'robot', 'tareas', 'tienda']) ICON[f] = png(f);
  ICON.comer = png('comer'); ICON.comida = ICON.comer;
  ICON.rayoPremium = png('rayo_premium'); ICON.rayo_premium = ICON.rayoPremium;
  const alias = { misiones: 'tareas', jugar: 'juegos', banar: 'banio', mic: 'repetir', hablar: 'charla', baile: 'bailar' };
  for (const [al, f] of Object.entries(alias)) ICON[al] = png(f);
})();
/* ====================== estado y persistencia ====================== */
// Un solo JBuddy por usuario. 6 habilidades (0-100), 4 monedas, adornos, casa, tareas.
const estadoNuevo = () => ({
  v: 2, creado: Date.now(),
  mascota: null, // { id, nombre, fase }
  habilidades: HAB0(),
  xp: 0, xpDia: { d: '' }, coleccion: [], capT: 0,
  plata: 100, oro: 0, rayos: 0, rayos_premium: 0,
  adornos: { tiene: [], puestos: [] },
  casa: { pared: 'crema', piso: 'madera', tengo: ['pared_crema', 'piso_madera', 'alfombra', 'planta', 'lampara', 'posters', 'cama'], off: [] },
  tareas_hechas: 0, tareas_verificadas: [],
  // el servidor (resumen para JXMod) lee estos dos
  activa: null, mascotas: [],
  stats: { hambre: 80, alegria: 80, energia: 90, limpieza: 90, t: Date.now(), dormido: false },
  tareas: { dia: '', lista: [], vcob: {} },
  regalos: { diario: '', semanal: '', dia: 0, vueltas: 0, adCal: '' },
  minij: { dia: '', plata: 0, mejor: {} },
  ajustes: { musica: true, sonido: true },
  cuenta: { codigo: '', token: '' },
});
const entero = (v, a, b, d = 0) => { const n = Number(v); return Number.isFinite(n) ? clamp(Math.floor(n), a, b) : d; };
function normalizar(o) {
  if (!o || typeof o !== 'object') return null;
  const b = estadoNuevo();
  const s = { ...b };
  if (o.v === 2 && 'mascota' in o) {
    s.mascota = o.mascota && mascota(o.mascota.id) ? { id: o.mascota.id, nombre: String(o.mascota.nombre || mascota(o.mascota.id).nombre).slice(0, 16), fase: 1 } : null;
    for (const [k] of HABS) s.habilidades[k] = entero(o.habilidades && o.habilidades[k], 0, TOPE_HAB);
    s.xp = o.xp == null ? xpTotal(nivelDeSuma(sumaHab(s.habilidades))) : entero(o.xp, 0, 1e9);
    s.xpDia = o.xpDia && typeof o.xpDia === 'object' ? { ...o.xpDia } : { d: '' };
    s.capT = entero(o.capT, 0, 1e15);
    s.coleccion = Array.isArray(o.coleccion) ? o.coleccion.filter((c) => c && mascota(c.id)).slice(0, 64).map((c) => ({ id: c.id, nombre: String(c.nombre || mascota(c.id).nombre).slice(0, 16), hab: Object.fromEntries(HABS.map(([k]) => [k, entero(c.hab && c.hab[k], 0, TOPE_HAB)])) })) : [];
    s.plata = entero(o.plata, 0, 1e9, b.plata); s.oro = entero(o.oro, 0, 1e9); s.rayos = entero(o.rayos, 0, 1e9); s.rayos_premium = entero(o.rayos_premium, 0, 1e9);
    const ad = o.adornos || {};
    s.adornos = { tiene: Array.isArray(ad.tiene) ? ad.tiene.filter((x) => typeof x === 'string') : [], puestos: Array.isArray(ad.puestos) ? ad.puestos.filter((x) => typeof x === 'string') : [] };
    s.casa = { ...b.casa, ...(o.casa || {}) };
    s.tareas_hechas = entero(o.tareas_hechas, 0, 1e9);
    s.tareas_verificadas = Array.isArray(o.tareas_verificadas) ? o.tareas_verificadas.filter((x) => typeof x === 'string') : [];
    s.stats = { ...b.stats, ...(o.stats || {}) };
    s.tareas = { ...b.tareas, ...(o.tareas || {}) }; if (!s.tareas.vcob || typeof s.tareas.vcob !== 'object') s.tareas.vcob = {};
    s.regalos = { ...b.regalos, ...(o.regalos || {}) };
    s.minij = { ...b.minij, ...(o.minij || {}) };
    s.ajustes = { ...b.ajustes, ...(o.ajustes || {}) };
    s.cuenta = { ...b.cuenta, ...(o.cuenta || {}) };
    s.creado = o.creado || b.creado;
  } else if (o.v === 1 && Array.isArray(o.mascotas)) { // estado viejo: monedas → plata, una sola mascota
    const act = o.mascotas.find((m) => m.id === o.activa && mascota(m.id)) || o.mascotas.find((m) => mascota(m.id));
    if (act) {
      s.mascota = { id: act.id, nombre: String(act.nombre || mascota(act.id).nombre).slice(0, 16), fase: 1 };
      const n = act.fase >= 3 ? MEJORAS_FASE3 : act.fase >= 2 ? MEJORAS_FASE2 : 0; // que conserve su fase
      for (let i = 0; i < n; i++) s.habilidades[HABS[i % 6][0]]++;
    }
    s.plata = entero(o.monedas, 0, 1e9, b.plata);
    const dc = o.deco || {};
    s.casa = { ...b.casa, ...dc, tengo: [...new Set([...(dc.tengo || []), 'piso_madera'])], off: dc.off || [] };
    s.stats = { ...b.stats, ...(o.stats || {}) };
    s.ajustes = { ...b.ajustes, ...(o.ajustes || {}) };
    s.cuenta = { ...b.cuenta, ...(o.cuenta || {}) };
    s.creado = o.creado || b.creado;
  } else return null;
  if (s.mascota) s.mascota.fase = faseDeSuma(sumaHab(s.habilidades));
  s.casa.tengo = Array.isArray(s.casa.tengo) ? s.casa.tengo : []; s.casa.off = Array.isArray(s.casa.off) ? s.casa.off : [];
  for (const k of ['alfombra', 'planta', 'lampara', 'posters', 'cama']) if (!s.casa.tengo.includes(k)) s.casa.tengo.push(k); // lo básico del living ya viene puesto
  if (!PAREDES[s.casa.pared]) s.casa.pared = 'crema'; if (!PISOS[s.casa.piso]) s.casa.piso = 'madera';
  resumirMascotas(s);
  return s;
}
const nivelActual = (s = S) => nivelDeXp(s.xp | 0);
const alMaximo = (s = S) => !!(s && s.mascota) && nivelActual(s) >= NIVEL_MAX && faseDeSuma(sumaHab(s.habilidades)) >= 3;
function resumirMascotas(s) { // lo que lee el resumen del servidor
  if (!s.mascota) { s.activa = null; s.mascotas = []; return; }
  s.activa = s.mascota.id;
  s.mascotas = [{ id: s.mascota.id, fase: s.mascota.fase, nombre: s.mascota.nombre, nivel: nivelDeXp(s.xp | 0), rareza: rarezaDe(s.mascota.id) },
    ...(s.coleccion || []).map((c) => ({ id: c.id, fase: 3, nombre: c.nombre, nivel: NIVEL_MAX, rareza: rarezaDe(c.id) }))];
}
let S = null;
function cargarLocal() {
  const raw = lsGet(KEY);
  if (!raw) return null;
  try { return normalizar(JSON.parse(raw)); } catch { return null; }
}
function guardar() {
  if (!S) return;
  S.stats.t = S.stats.t || Date.now();
  resumirMascotas(S);
  lsSet(KEY, JSON.stringify(S));
}
function cambio() { // cambio importante: guarda ya y programa la subida al servidor
  guardar();
  programarSync();
}

/* ====================== sincronización con el servidor (mejor esfuerzo) ====================== */
async function api(ruta, opts = {}, ms = 8000) {
  const c = new AbortController();
  const to = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch('api/' + ruta, { ...opts, signal: c.signal });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}
let syncT = 0, syncPend = false, syncRetry = 0;
async function asegurarCuenta() {
  if (!S || S.cuenta.token) return;
  try {
    const j = await api('crear', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    if (j && j.token) {
      S.cuenta = { codigo: String(j.codigo || ''), token: String(j.token) };
      lsSet(KEY_CUENTA, JSON.stringify({ ...S.cuenta, id: j.id || '' }));
      guardar(); pintarCodigo(); programarSync();
    }
  } catch { /* sin conexión: se reintenta más tarde */ }
}
function programarSync() {
  syncPend = true;
  clearTimeout(syncT);
  syncT = setTimeout(subir, 3000);
}
async function subir() {
  if (!S || !syncPend) return;
  if (!S.cuenta.token) { await asegurarCuenta(); return; }
  try {
    syncPend = false;
    await api('estado', { method: 'PUT', headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + S.cuenta.token }, body: JSON.stringify({ datos: S }) });
    syncRetry = 0;
  } catch {
    syncPend = true;
    syncRetry = Math.min(syncRetry + 1, 5);
    clearTimeout(syncT);
    syncT = setTimeout(subir, 15000 * syncRetry);
  }
}
addEventListener('online', () => { if (S) { asegurarCuenta(); if (syncPend) programarSync(); } });
// trae del servidor lo que escriben otros (el bot de Rezona: tareas_verificadas; JXMod: oro)
async function bajarServidor() {
  if (!S || !S.cuenta.token) return;
  try {
    const j = await api('estado', { headers: { Authorization: 'Bearer ' + S.cuenta.token } }, 5000);
    const d = j && j.datos; if (!d || typeof d !== 'object') return;
    let ch = false;
    if (Array.isArray(d.tareas_verificadas)) {
      const nv = d.tareas_verificadas.filter((x) => typeof x === 'string');
      if (nv.join('|') !== S.tareas_verificadas.join('|')) { S.tareas_verificadas = nv; ch = true; }
    }
    if (typeof d.oro === 'number' && !syncPend) { const o = entero(d.oro, 0, 1e9); if (o !== S.oro) { S.oro = o; ch = true; } }
    if (ch) { guardar(); pintarHUD(); if (['tareas', 'tienda'].includes(tabActual)) repintar(); }
  } catch { /* offline */ }
}
async function restaurarDelServidor() {
  const c = lsGet(KEY_CUENTA);
  if (!c) return null;
  try {
    const cu = JSON.parse(c);
    if (!cu.token) return null;
    const j = await api('estado', { headers: { Authorization: 'Bearer ' + cu.token } }, 4500);
    const s = normalizar(j && j.datos);
    if (s) { s.cuenta = { codigo: cu.codigo || s.cuenta.codigo, token: cu.token }; return s; }
  } catch { /* offline */ }
  return null;
}

/* ====================== audio ====================== */
let actx = null;
function AC() {
  if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tono(f, dur, { tipo = 'sine', vol = 0.16, t0 = 0, slide = 0 } = {}) {
  const a = AC(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  const t = a.currentTime + t0;
  o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  pop: () => tono(520, 0.12, { tipo: 'sine', slide: 2.2, vol: 0.2 }),
  toque: () => { tono(660, 0.1, { slide: 1.6 }); tono(990, 0.12, { t0: 0.07, vol: 0.1 }); },
  boton: () => tono(440, 0.08, { tipo: 'triangle', slide: 1.5, vol: 0.12 }),
  chomp: () => { tono(180, 0.09, { tipo: 'square', slide: 0.5, vol: 0.09 }); tono(130, 0.08, { tipo: 'square', t0: 0.1, slide: 0.5, vol: 0.08 }); },
  burbuja: () => tono(rnd(700, 1200), 0.1, { slide: 1.8, vol: 0.07 }),
  agua: () => { for (let i = 0; i < 6; i++) tono(rnd(500, 1400), 0.07, { t0: i * 0.07, tipo: 'sine', slide: 1.4, vol: 0.05 }); },
  moneda: () => { tono(988, 0.1, { tipo: 'square', vol: 0.07 }); tono(1319, 0.28, { tipo: 'square', t0: 0.08, vol: 0.07 }); },
  nivel: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tono(f, 0.28, { tipo: 'triangle', t0: i * 0.1, vol: 0.14 })),
  evo: () => { tono(220, 2.6, { tipo: 'sawtooth', slide: 6, vol: 0.06 }); tono(330, 2.6, { tipo: 'triangle', slide: 5, vol: 0.08 }); },
  flash: () => [880, 1175, 1568, 2093].forEach((f, i) => tono(f, 0.5, { t0: i * 0.06, vol: 0.1, tipo: 'triangle' })),
  baile: () => [392, 523, 659, 523, 784].forEach((f, i) => tono(f, 0.14, { tipo: 'square', t0: i * 0.12, vol: 0.06 })),
  patada: () => tono(300, 0.2, { tipo: 'sawtooth', slide: 0.3, vol: 0.12 }),
  no: () => { tono(220, 0.14, { tipo: 'square', vol: 0.08 }); tono(180, 0.18, { tipo: 'square', t0: 0.14, vol: 0.08 }); },
  zzz: () => tono(300, 0.7, { slide: 0.7, vol: 0.05 }),
  rec: () => tono(880, 0.09, { tipo: 'triangle', vol: 0.12 }),
};
const sfx = (n) => { if (S && !S.ajustes.sonido) return; try { SFX[n](); } catch { /* sin audio */ } };
// música (musica.js) y voz (voz.js): módulos aparte que se cargan sin frenar el arranque; cada mp3 se pide recién cuando suena su tema
let Mus = null, MusMod = null, Voz = null, hayGesto = false, pausaMusica = false, temaJuego = null, enCarga = true;
function temaMusica() {
  if (pausaMusica) return null; // cinemática: suena la música propia de cine.js
  if (temaJuego) return temaJuego; // minijuego: el tema se llama como el id de juegos/indice.js
  if (enCarga) return 'carga';
  if (S.stats.dormido) return 'casa_noche';
  return tabActual === 'tienda' ? 'tienda' : tabActual === 'album' ? 'album' : 'casa';
}
function actualizarMusica() {
  if (!Mus) return;
  Mus.config({ activa: !!(S && S.ajustes.musica), volumen: S && typeof S.ajustes.volMusica === 'number' ? S.ajustes.volMusica : 0.5 });
  Mus.tema(S ? temaMusica() : null);
}
function actualizarVoz() { if (Voz) Voz.config({ activa: !!(S && S.ajustes.voz !== false && S.ajustes.sonido) }); }
import('./musica.js').then((m) => { MusMod = m; Mus = m.Musica; actualizarMusica(); if (tabActual === 'ajustes') pintarAjustes(); }).catch((e) => console.warn('[jbuddys] sin musica.js', e && e.message));
import('./voz.js').then((m) => { Voz = m.Voz; Voz.init({ ctx: AC, servidor: true, lang: VOZ_LANG[idiomaActual()] || 'es', tono: (id, tipo) => (TONO_VOZ[id] || [1.04, 1.3])[tipo === 'propia' ? 0 : 1] }); actualizarVoz(); }).catch((e) => console.warn('[jbuddys] sin voz.js', e && e.message));
addEventListener('pointerdown', () => { if (!hayGesto) { hayGesto = true; AC(); actualizarMusica(); } }, { capture: true });

/* ====================== 3D: escena, casa, mascota ====================== */
const cont = $('#juego'), canvas = $('#gl'), MOVIL0 = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// (si el celular suelta el 3D —le falta memoria, sobre todo después de un minijuego 3D—, la casa quedaba vacía, sólo el fondo celeste:
// se guarda todo y se recarga sola; con el lienzo fuera de la página, se vuelve a poner)
let casaPerdida = false;
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); casaPerdida = true; if (!minijugando) setTimeout(revisarCasa, 300); });
canvas.addEventListener('webglcontextrestored', () => { casaPerdida = true; revisarCasa(); });
function revisarCasa() {
  if (!canvas.isConnected) { const j = $('#juego'); if (j) j.insertBefore(canvas, j.firstChild); canvas.style.cssText = ''; try { renderer.setRenderTarget(null); } catch (e) { /* nada */ } }
  let perdido = casaPerdida; try { perdido = perdido || renderer.getContext().isContextLost(); } catch (e) { perdido = true; }
  if (!perdido) return false;
  try { cambio(); } catch (e) { /* nada */ }
  try { toast('Volviendo a la casa…', false); } catch (e) { /* nada */ }
  setTimeout(() => location.reload(), 900); return true;
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !minijugando) revisarCasa(); });
globalThis.__jbRenderer = renderer; // los juegos 3D usan este mismo (un solo contexto WebGL) // el suavizado de bordes (MSAA) lo hace post.js en su propio render target; el del canvas no serviría
renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * ESC.k, MOVIL0 ? 1.75 : 2)); // tope; post.js lo baja o sube solo según los cuadros por segundo
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cdb99a');
const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.1, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
const ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose(); // reflejos suaves (RoomEnvironment); el generador ya no hace falta (libera sus shaders)
// la iluminación por imagen (IBL) es lo más caro por píxel de los materiales PBR: la usan SÓLO la mascota, los adornos y la comida (material.envMap = ENV); el cuarto se arma con luces (hemisférica + sol) y oclusión
const conEnv = (o) => { o.traverse((n) => { if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach((mt) => { if (mt && mt.envMapIntensity !== undefined) { mt.envMap = ENV; mt.needsUpdate = true; } }); }); return o; };
const MOVIL = matchMedia('(pointer:coarse)').matches;
const casa = crearCasa({ scene, renderer, mobile: MOVIL }); // luces (hemisférica + sol cálido con sombras suaves), cuarto y muebles
const post = crearPost({ renderer, scene, camera, movil: MOVIL }); // bloom suave + color + OutputPass; se apaga en Ajustes o solo si el celular no da los cuadros
post.sombraCalidad = (n) => casa.calidadSombra(n); // la calidad adaptativa (post.js) también baja las sombras
if ((TEST && !Q.get('adapt')) || Q.get('post')) post.auto = false; // ?adapt=1 deja la calidad adaptativa también en modo prueba
if (Q.get('post') === '0') post.setActivo(false);
/* ---- prueba del celular al arrancar: placa de video, núcleos, memoria y un render medido de la casa → calidad inicial (se recuerda) ---- */
const KEY_PERFIL = 'jbuddys_perfil', PERFIL_V = 1, NIVELES_EQ = ['Básico', 'Medio', 'Alto'];
let perfil = null;
function gpuNombre() { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 80); } catch { return ''; } }
function claseGPU(g) { // 0 floja · 1 media · 2 buena (por el nombre de la placa)
  const s = g.toLowerCase(); let m;
  if ((m = s.match(/adreno[^0-9]*(\d{3})/))) { const n = +m[1]; return n < 520 ? 0 : n < 640 ? 1 : 2; }
  if ((m = s.match(/mali-?\s*([gt])?(\d+)/))) { const t = m[1], n = +m[2]; if (!t || t === 't') return 0; return n <= 52 ? 0 : n <= 78 ? 1 : 2; }
  if (/powervr|sgx|ge8|vivante|videocore|swiftshader|llvmpipe|software/.test(s)) return 0;
  if (/apple|nvidia|geforce|radeon|amd|xclipse|immortalis/.test(s)) return 2;
  return 1;
}
function medirGPU() { // mediana de ms por cuadro de la casa (con sincronización real: leer 1 píxel espera a que la placa termine)
  const gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
  for (let i = 0; i < 11; i++) { const t0 = performance.now(); post.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i >= 3) ms.push(performance.now() - t0); }
  ms.sort((a, b) => a - b); return ms[ms.length >> 1];
}
function aplicarPerfil(pf) {
  perfil = pf;
  globalThis.__jbPerfil = { nivel: pf.nivel, prMax: [1, 1.5, 2][pf.nivel], sombra: [512, 1024, 2048][pf.nivel] }; // los juegos 3D lo leen
  post.irAPaso(pf.paso != null ? pf.paso : [4, 2, 0][pf.nivel]);
}
function probarCelular(forzar) {
  const gpu = gpuNombre();
  try { const g = JSON.parse(lsGet(KEY_PERFIL) || 'null'); if (!forzar && g && g.v === PERFIL_V && g.gpu === gpu) { aplicarPerfil(g); return g; } } catch {}
  const nuc = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  let ms = 99; try { post.irAPaso(0); ms = medirGPU(); } catch {}
  let nv = claseGPU(gpu);
  if (ms > 30) nv = 0; else if (ms > 15) nv = Math.min(nv, 1); else if (ms < 7 && nv === 1 && nuc >= 8 && mem >= 6) nv = 2;
  if (nuc <= 4 || mem <= 2) nv = 0; else if (mem <= 3) nv = Math.min(nv, 1);
  const pf = { v: PERFIL_V, gpu, nuc, mem, ms: Math.round(ms * 10) / 10, nivel: nv, paso: ms > 50 ? 5 : [4, 2, 0][nv] };
  lsSet(KEY_PERFIL, JSON.stringify(pf)); aplicarPerfil(pf);
  if (TEST) console.log('[jb] perfil ' + JSON.stringify(pf));
  return pf;
}
const guardarPaso = () => { if (perfil && post.paso !== perfil.paso) { perfil.paso = post.paso; lsSet(KEY_PERFIL, JSON.stringify(perfil)); } }; // lo que la calidad adaptativa aprendió queda para la próxima vez

const T = (color, extra = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...extra }); m.envMapIntensity = 0.5; m.envMap = ENV; return m; };
const TP = (color, extra = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, ...extra }); m.envMapIntensity = 0.55; m.envMap = ENV; return m; }; // físico: terciopelo (sheen), barniz (clearcoat), iridiscencia
const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

// decoración de la tienda (lo base ya viene puesto en la casa; los extras se compran)
const BASE_DECO = ['alfombra', 'planta', 'lampara', 'posters', 'cama'];
const DECO = {
  alfombra: { n: 'Alfombra', precio: 0, ic: 'alfombra', bg: '#efe3c8', d: 'Tejida a mano' },
  planta: { n: 'Planta', precio: 0, ic: 'planta', bg: '#dfe9d6', d: 'Le da vida al living' },
  lampara: { n: 'Lámpara', precio: 0, ic: 'lampara', bg: '#f5e8c4', d: 'Luz calentita de noche' },
  posters: { n: 'Cuadros', precio: 0, ic: 'poster', bg: '#e3e6df', d: 'Para la pared del sofá' },
  cama: { n: 'Cama redonda', precio: 0, ic: 'cama', bg: '#efd9cd', d: 'Duerme ahí y descansa más' },
  puf: { n: 'Puf', precio: 60, ic: 'puf', bg: '#f5e8c4', d: 'Mullido y amarillo' },
  pelota: { n: 'Pelota', precio: 30, ic: 'pelota', bg: '#e3ece6', d: 'Para jugar en el piso' },
  cactus: { n: 'Cactus', precio: 40, ic: 'cactus', bg: '#dfe9d6', d: 'Chiquito y simpático' },
  telescopio: { n: 'Telescopio', precio: 90, ic: 'telescopio', bg: '#e8e1d2', d: 'Para mirar las estrellas' },
  guirnalda: { n: 'Banderines', precio: 35, bg: '#fde3ea', d: 'De fiesta todo el año' },
  estrellas: { n: 'Estrellas colgantes', precio: 40, bg: '#fff4cf', d: 'Se mecen solitas' },
  reloj: { n: 'Reloj', precio: 50, bg: '#f5e8c4', d: 'Marca la hora de verdad' },
  osito: { n: 'Osito', precio: 60, bg: '#f3e3d3', d: 'Remendado con cariño' },
  dino: { n: 'Dino', precio: 65, bg: '#e2f3dc', d: 'Un dinosaurio de juguete' },
  luna: { n: 'Luna de noche', precio: 70, bg: '#e3e6f5', d: 'Brilla cuando oscurece' },
  robot: { n: 'Robot', precio: 75, bg: '#e2ebf3', d: 'Arriba del baúl' },
  pecera: { n: 'Pecera', precio: 80, bg: '#dff1fa', d: 'Dos pececitos nadando' },
  tocadiscos: { n: 'Tocadiscos', precio: 90, bg: '#fde2e2', d: 'El disco gira de verdad' },
  arbolito: { n: 'Arbolito', precio: 120, bg: '#dff0e0', d: 'Con lucecitas que titilan' },
};
function aplicarDeco() { if (S) casa.aplicar(S.casa); }

// mascota
const sombraTex = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(45,28,15,.62)'); r.addColorStop(0.35, 'rgba(45,28,15,.4)'); r.addColorStop(0.7, 'rgba(45,28,15,.12)'); r.addColorStop(1, 'rgba(45,28,15,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const sombraPet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, toneMapped: false }));
sombraPet.rotation.x = -Math.PI / 2; sombraPet.position.set(0, 0.02, 0.35); sombraPet.renderOrder = 1; // sombra de contacto suave bajo la mascota
scene.add(sombraPet);
const brillo = (() => { const t = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,245,220,.7)'); r.addColorStop(1, 'rgba(255,235,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.scale.setScalar(3); s.visible = false; return s; })();
scene.add(brillo);

const loader = new GLTFLoader();
// (los JBuddys en 2.5D —Vick—: un atlas de fotos en vez de un GLB; sprite8.js le da la forma de un glTF)
{ const cargar = loader.loadAsync.bind(loader); loader.loadAsync = (url, ...r) => (esSprite8(url) ? cargarSprite8(url) : cargar(url, ...r)); }
function liberar(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    if (o.skeleton) o.skeleton.dispose();
  });
}
const PET_H = 1.5;
const ANISO_PET = Math.min(8, renderer.capabilities.getMaxAnisotropy());
let maxAncho = 1.3; // lo recalcula encuadrar()
const POS_PET = new THREE.Vector3(0, 0, 0.35);
let P = null; // mascota en pantalla
let cargaId = 0;

function armarPet(gltf, entrada) {
  const m = prepararModelo(gltf.scene);
  const idle = entrada.tipo === 'humanoide' ? prepararIdle(m) : null;
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m, true);
  const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const root = new THREE.Group(), bob = new THREE.Group();
  root.add(bob); bob.add(m);
  const mats = new Set(); let ojos = null, boca = null;
  m.traverse((o) => {
    if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => { if (mt) mats.add(mt); }); }
    if (o.name === 'cara_ojos') ojos = o;
    if (o.name === 'cara_boca') boca = o;
  });
  mats.forEach((mt) => { if (mt.envMapIntensity !== undefined) mt.envMapIntensity = 0.8; if (mt.emissive) { mt._emi0 = mt.emissive.clone(); mt._emiI0 = mt.emissiveIntensity; } });
  const clips = {};
  gltf.animations.forEach((a) => { clips[a.name] = a; });
  if (entrada.tipo === 'humanoide') m.userData.chibi = suavizarClips(gltf.animations, m);
  const bailes = Object.keys(clips).filter((n) => n.startsWith('baile') || n.startsWith('oiia'));
  const mixer = new THREE.AnimationMixer(m);
  const pet = { entrada, root, bob, model: m, mixer, clips, bailes, ojos, boca, mats, raw: { size, ctr, minY: box.min.y }, tipo: entrada.tipo,
    act: null, gen: 0, sq: 0, sqv: 0, jy: 0, jv: 0, wig: 0, spin: 0, abrir: false, blink: rnd(1.5, 3), blinkT: 0, rect: { x0: 0, y0: 0, x1: 1, y1: 1, cx: 0, cy: 0, w: 1, h: 1 }, escala: 1, ancho: 1, alto: 1 };
  pet.idle = idle;
  escalarPet(pet);
  calcularAnclas(pet); refrescarAdornos(pet);
  root.position.copy(POS_PET);
  return pet;
}
function escalarPet(pet) {
  const { size, ctr, minY } = pet.raw;
  // (Vick y los demás 2.5D son una persona flaca de proporciones reales al lado de chibis cabezones: van más altos para pesar igual)
  const s = Math.min((pet.entrada && pet.entrada.sprite8 ? PET_H * 1.35 : PET_H) / size.y, maxAncho / size.x);
  pet.escala = s;
  pet.model.scale.setScalar(s);
  pet.model.position.set(-ctr.x * s, -minY * s, -ctr.z * s);
  pet.alto = size.y * s; pet.ancho = Math.max(size.x, size.z) * s;
  if (pet === P) { sombraPet.scale.set(pet.ancho * 1.25, pet.ancho * 1.05, 1); }
  if (pet.anclas) refrescarAdornos(pet);
}
/* ---- los GLB se muestran con sus materiales originales (PBR), con sombras suaves y sin contornos ---- */
/* normales suaves por posición con ángulo de quiebre: borra las facetas y las líneas de luz en las costuras de UV (las "rayas" del cuerpo) */
function suavizarNormales(geo, grados = 75) {
  const pos = geo.attributes.position; if (!pos || geo.userData.suave) return; geo.userData.suave = true;
  const nOrig = geo.attributes.normal, n = pos.count, idx = geo.index, nt = idx ? idx.count / 3 : n / 3, cosT = Math.cos(grados * Math.PI / 180);
  const grupo = new Int32Array(n), mapa = new Map(); // vértices en la misma posición (duplicados por costuras de UV) = mismo grupo
  for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) * 2e4) + ',' + Math.round(pos.getY(i) * 2e4) + ',' + Math.round(pos.getZ(i) * 2e4); let g = mapa.get(k); if (g === undefined) { g = mapa.size; mapa.set(k, g); } grupo[i] = g; }
  const ng = mapa.size, cuenta = new Int32Array(ng + 1), fn = new Float32Array(nt * 3), vi = (t, j) => (idx ? idx.getX(t * 3 + j) : t * 3 + j);
  for (let t = 0; t < nt; t++) {
    const a = vi(t, 0), b = vi(t, 1), c = vi(t, 2);
    const ux = pos.getX(b) - pos.getX(a), uy = pos.getY(b) - pos.getY(a), uz = pos.getZ(b) - pos.getZ(a), wx = pos.getX(c) - pos.getX(a), wy = pos.getY(c) - pos.getY(a), wz = pos.getZ(c) - pos.getZ(a);
    fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx; // sin normalizar: pesa por área
    cuenta[grupo[a] + 1]++; cuenta[grupo[b] + 1]++; cuenta[grupo[c] + 1]++;
  }
  for (let g = 0; g < ng; g++) cuenta[g + 1] += cuenta[g];
  const caras = new Int32Array(cuenta[ng]), lleno = cuenta.slice(0, ng);
  for (let t = 0; t < nt; t++) for (let j = 0; j < 3; j++) caras[lleno[grupo[vi(t, j)]]++] = t;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let rx, ry, rz; // referencia: la normal original del vértice (si no hay, la de la primera cara)
    if (nOrig) { rx = nOrig.getX(i); ry = nOrig.getY(i); rz = nOrig.getZ(i); } else { const t = caras[cuenta[grupo[i]]]; rx = fn[t * 3]; ry = fn[t * 3 + 1]; rz = fn[t * 3 + 2]; }
    const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
    let sx = 0, sy = 0, sz = 0;
    for (let k = cuenta[grupo[i]], e = cuenta[grupo[i] + 1]; k < e; k++) {
      const t = caras[k], fx = fn[t * 3], fy = fn[t * 3 + 1], fz = fn[t * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1;
      if ((fx * rx + fy * ry + fz * rz) / fl >= cosT) { sx += fx; sy += fy; sz += fz; }
    }
    const sl = Math.hypot(sx, sy, sz); if (sl > 1e-12) { out[i * 3] = sx / sl; out[i * 3 + 1] = sy / sl; out[i * 3 + 2] = sz / sl; } else { out[i * 3] = rx; out[i * 3 + 1] = ry; out[i * 3 + 2] = rz; }
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}
function prepararModelo(model) {
  model.traverse((o) => {
    if (!(o.isMesh || o.isSkinnedMesh)) return;
    const cara = o.name.startsWith('cara_');
    if (!cara) try { suavizarNormales(o.geometry); } catch (e) { console.warn('normales', e); }
    o.castShadow = !cara; o.receiveShadow = false; // sin autosombras: en la cara quedaban manchas oscuras que parecían deformaciones
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((mt) => {
      if (!mt) return;
      if (mt.envMapIntensity !== undefined) { mt.envMapIntensity = 0.8; mt.envMap = ENV; }
      // texturas nítidas de lado (con la anisotropía por defecto las costuras y rayas se empastan al verlas en ángulo)
      for (const k of ['map', 'emissiveMap', 'roughnessMap']) if (mt[k] && mt[k].anisotropy < ANISO_PET) { mt[k].anisotropy = ANISO_PET; mt[k].needsUpdate = true; }
      // ojos y boca son parches pegados a la cara: se pintan encima sin competir en profundidad (sin parpadeos ni rayas) y sin tapar la sombra
      if (cara) { mt.depthWrite = false; mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; o.renderOrder = 2; }
    });
  });
  return model;
}
/* ====================== reposo procedural para los humanoides (los GLB vienen en pose T y sin clip de reposo) ====================== */
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
function huesosDe(m) { // nombres tipo Mixamo (con o sin prefijo "mixamorig:") o los del GLB (LeftArm, Spine02...)
  const B = {};
  m.traverse((o) => { if (o.isBone) B[o.name.replace(/^mixamorig[:_]?/i, '').replace(/[\s_.:-]/g, '').toLowerCase()] = o; });
  return B;
}
function apuntarHueso(m, hueso, hijo, dir) { // gira el hueso para que hueso->hijo apunte a dir (en el mundo)
  m.updateMatrixWorld(true);
  hueso.getWorldPosition(_va); hijo.getWorldPosition(_vb);
  const cur = _vb.sub(_va).normalize();
  const d = _q1.setFromUnitVectors(cur, dir);
  const wq = hueso.getWorldQuaternion(_q2), pq = hueso.parent.getWorldQuaternion(_q3).invert();
  hueso.quaternion.copy(pq.multiply(d.multiply(wq)));
  hueso.updateMatrixWorld(true);
}
/* ---- clips hechos para astronautas: en los chibi (cabeza enorme) doblan columna y cuello de más y la cabeza "se cae" ---- */
const _qr = new THREE.Quaternion(), _qk = new THREE.Quaternion();
function suavizarClips(anims, m) {
  const B = huesosDe(m); if (!B.head || !B.neck || !B.hips) return null;
  m.updateMatrixWorld(true);
  const top = (B.headend || B.head).getWorldPosition(new THREE.Vector3()).y, ny = B.neck.getWorldPosition(new THREE.Vector3()).y;
  const ratio = (top - ny) / Math.max(top, 1e-3); // cuánto de la altura es cabeza (0,2 en un adulto, 0,35+ en los chibi)
  const ch = clamp((ratio - 0.2) / 0.15, 0, 1); if (ch <= 0) return { ratio, ch };
  const K = { hips: 0.7, spine: 0.55, spine01: 0.55, spine02: 0.55, neck: 0.55, head: 0.65 };
  for (const a of anims) for (const tr of a.tracks) {
    const p = tr.name.split('.'); if (p[1] !== 'quaternion') continue;
    const k = K[p[0].replace(/^mixamorig[:_]?/i, '').replace(/[\s_.:-]/g, '').toLowerCase()]; if (!k) continue;
    const hueso = B[p[0].replace(/^mixamorig[:_]?/i, '').replace(/[\s_.:-]/g, '').toLowerCase()]; if (!hueso) continue;
    _qr.copy(hueso.quaternion); const f = 1 - ch * (1 - k), v = tr.values;
    for (let i = 0; i < v.length; i += 4) { _qk.fromArray(v, i); _qk.copy(_qr).slerp(_qk, f); _qk.toArray(v, i); }
  }
  return { ratio, ch };
}
/* ---- pesos: en algunos GLB (Cinnamoroll) las orejas/pelo largo quedaron pesados a mano/brazo/hombro y se mueven con el brazo ---- */
const nomHueso = (n) => n.replace(/^mixamorig[:_]?/i, '').replace(/[\s_.:-]/g, '').toLowerCase();
function limpiarPesosBrazos(m, B) { // quita los pesos de la cadena hombro-brazo-mano en vértices lejos de esa cadena (en pose de bind) y los reparte en los otros huesos
  let tot = 0;
  m.traverse((sm) => {
    if (!sm.isSkinnedMesh || sm.geometry.userData.pesosBrazo) return; sm.geometry.userData.pesosBrazo = true;
    const g = sm.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, pos = g.attributes.position, bones = sm.skeleton.bones; if (!si || !sw) return;
    const bp = (b) => { const i = bones.indexOf(b); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sm.skeleton.boneInverses[i].clone().invert()); };
    const side = bones.map((b) => { const n = nomHueso(b.name); return /^left(shoulder|arm|forearm|hand)$/.test(n) ? 1 : /^right(shoulder|arm|forearm|hand)$/.test(n) ? 2 : 0; });
    const pl = [null, null, null], R = [0, 0, 0], RM = [0, 0, 0], esCab = bones.map((b) => nomHueso(b.name) === 'head');
    for (const [s, p] of [[1, 'left'], [2, 'right']]) {
      const pts = [B[p + 'shoulder'] || B[p + 'arm'], B[p + 'arm'], B[p + 'forearm'], B[p + 'hand']].map((b) => b && bp(b)).filter(Boolean); if (pts.length < 3) continue;
      const a = pts[pts.length - 1], b = pts[pts.length - 2], L = pts[0].distanceTo(a);
      pts.push(a.clone().add(a.clone().sub(b).setLength(L * 0.25))); pl[s] = pts; R[s] = L * 0.3; RM[s] = L * 0.6;
    }
    m.userData.pesosInfo = { pl: pl.map((l) => l && l.map((p) => p.toArray())), R, RM };
    const v = new THREE.Vector3(), q = new THREE.Vector3(), dd = [0, 0, 0];
    const dist = (p, pts) => { let d = 1e9; for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], ab = q.copy(pts[k + 1]).sub(a), t = clamp(_vs.copy(p).sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-12), 0, 1); d = Math.min(d, _vs.copy(p).sub(a).addScaledVector(ab, -t).length()); } return d; };
    const cmp = ['getX', 'getY', 'getZ', 'getW'], set = ['setX', 'setY', 'setZ', 'setW'];
    for (let i = 0; i < si.count; i++) {
      let cambio = false, hd = 0; dd[1] = dd[2] = -1;
      for (let k = 0; k < 4; k++) if (esCab[si[cmp[k]](i)]) hd += sw[cmp[k]](i);
      for (let k = 0; k < 4; k++) {
        const w = sw[cmp[k]](i); if (w <= 0) continue; const s = side[si[cmp[k]](i)]; if (!s || !pl[s]) continue;
        if (dd[s] < 0) { v.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix); dd[s] = dist(v, pl[s]); }
        if (dd[s] > (hd >= 0.35 ? R[s] : RM[s])) { sw[set[k]](i, 0); cambio = true; } // lo que es de la cabeza (orejas, pelo) y está lejos del brazo, o cualquier cosa a más de un brazo de distancia
      }
      if (!cambio) continue; tot++;
      let sum = 0; for (let k = 0; k < 4; k++) sum += sw[cmp[k]](i);
      if (sum < 1e-4) { sw.setX(i, 1); si.setX(i, bones.indexOf(B.head || B.neck || B.hips)); sw.setY(i, 0); sw.setZ(i, 0); sw.setW(i, 0); continue; }
      for (let k = 0; k < 4; k++) sw[set[k]](i, sw[cmp[k]](i) / sum);
    }
    sw.needsUpdate = true; si.needsUpdate = true;
  });
  m.userData.pesosLimpiados = tot;
}
/* ---- brazos vs torso: se mide con la malla skineada real (no a ojo) para que las manos no atraviesen el cuerpo ---- */
const _vs = new THREE.Vector3();
function sondaBrazos(m, B) {
  let sm = null; m.traverse((o) => { if (o.isSkinnedMesh && (!sm || o.geometry.attributes.position.count > sm.geometry.attributes.position.count)) sm = o; });
  if (!sm || !B.leftarm || !B.rightarm) return null;
  const g = sm.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, bones = sm.skeleton.bones, nv = pos.count;
  const cat = bones.map((b) => { for (let p = b; p && p !== m; p = p.parent) { const n = nomHueso(p.name); if (n === 'leftarm') return 1; if (n === 'rightarm') return 2; } return /^(mixamorig[:_]?)?(hips|spine|(left|right)(up)?leg|(left|right)(foot|toe))/i.test(b.name.replace(/[\s_.:-]/g, '')) ? 3 : 0; });
  const esCab = bones.map((b) => nomHueso(b.name) === 'head');
  const bindY = (h) => { const i = h && bones.indexOf(h); return i >= 0 ? new THREE.Vector3().setFromMatrixPosition(sm.skeleton.boneInverses[i].clone().invert()) : null; };
  const pNeck = bindY(B.neck || B.head), pSp = bindY(B.spine01 || B.spine02 || B.spine), pHand = bindY(B.lefthand);
  m.updateMatrixWorld(true); sm.skeleton.update();
  const wp = new THREE.Vector3(); B.leftarm.getWorldPosition(wp); m.worldToLocal(wp);
  const tcat = new Int8Array(nv), tv = new THREE.Vector3(), wa = [0, 0, 0, 0], ix = ['getX', 'getY', 'getZ', 'getW'];
  let nCabBajo = 0;
  for (let i = 0; i < nv; i++) { // 1ª pasada: categoría de cada vértice (1/2 brazo izq/der, 0 torso/cadera/piernas, 3 cabeza-cuerpo sin esqueleto propio, -1 nada)
    let a = 0, b = 0, c3 = 0, hd = 0; for (let k = 0; k < 4; k++) { const j = si[ix[k]](i), w = sw[ix[k]](i), c = cat[j]; if (c === 1) a += w; else if (c === 2) b += w; else if (c === 3) c3 += w; else if (esCab[j]) hd += w; }
    tcat[i] = a > 0.6 ? 1 : b > 0.6 ? 2 : (a + b < 0.05 && c3 > 0.7 ? 0 : (a + b < 0.05 && hd > 0.5 ? 3 : -1));
    if (tcat[i] === 3 && pNeck) { tv.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix); if (tv.y < pNeck.y * 0.97) nCabBajo++; }
  }
  // modelos "globo" (Cinnamoroll): el cuerpo entero está pesado al hueso de la cabeza; el torso es lo que está debajo del cuello y dentro del alcance de los brazos
  const globo = nCabBajo > nv * 0.04 && pNeck && pHand;
  const cuenta = [0, 0, 0];
  for (let i = 0; i < nv; i++) {
    let t = tcat[i];
    if (t === 3) { t = -1; if (globo) { tv.fromBufferAttribute(pos, i).applyMatrix4(sm.bindMatrix); if (tv.y < pNeck.y - 1e-4 && Math.abs(tv.x) < Math.abs(pHand.x) * 0.8) t = 0; } }
    tcat[i] = t; if (t >= 0) cuenta[t]++;
  }
  const S = { sm, idx: [[], [], []], tol: 0, H: 1, yCut: 0, theta: 0, corr: [0, 0], largo: 0.3, lado: [1, -1], globo: !!globo };
  S.info = { nCabBajo, cuenta, pSp: pSp && pSp.toArray(), pNeck: pNeck && pNeck.toArray(), pHand: pHand && pHand.toArray() };
  const paso = [Math.max(1, Math.ceil(cuenta[0] / 3200)), Math.max(1, Math.ceil(cuenta[1] / 800)), Math.max(1, Math.ceil(cuenta[2] / 800))], c2 = [0, 0, 0];
  for (let i = 0; i < nv; i++) { const t = tcat[i]; if (t < 0) continue; if (c2[t]++ % paso[t] === 0) S.idx[t].push(i); }
  // del brazo sólo cuenta la parte lejos del hombro (hombro y axila son una sola malla con el torso: siempre "están adentro")
  if (B.leftforearm) {
    const ja = [null, new THREE.Vector3(), new THREE.Vector3()]; B.leftarm.getWorldPosition(ja[1]); m.worldToLocal(ja[1]); B.rightarm.getWorldPosition(ja[2]); m.worldToLocal(ja[2]);
    const fa = B.leftforearm.getWorldPosition(new THREE.Vector3()); m.worldToLocal(fa); const ua = fa.distanceTo(ja[1]);
    for (const t of [1, 2]) S.idx[t] = S.idx[t].filter((i) => posSkin(S, m, i, _vs).distanceTo(ja[t]) > ua * 0.6);
  }
  // la parte alta de la manga/mangas del buzo suele estar pesada al torso: se la saca del torso (no es "cuerpo": es el propio brazo)
  if (B.leftforearm && B.lefthand && B.rightforearm && B.righthand) {
    const poly = [[B.leftarm, B.leftforearm, B.lefthand], [B.rightarm, B.rightforearm, B.righthand]].map((hs) => hs.map((h) => m.worldToLocal(h.getWorldPosition(new THREE.Vector3()))));
    const rad = poly.map((p) => p[0].distanceTo(p[1]) * 0.3), a = new THREE.Vector3(), ab = new THREE.Vector3();
    S.idx[0] = S.idx[0].filter((i) => { posSkin(S, m, i, _vs); for (let s2 = 0; s2 < 2; s2++) for (let k = 0; k < 2; k++) { a.copy(poly[s2][k]); ab.copy(poly[s2][k + 1]).sub(a); const t = clamp(tv.copy(_vs).sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-12), 0, k === 1 ? 1.25 : 1); if (tv.copy(_vs).sub(a).addScaledVector(ab, -t).length() < rad[s2]) return false; } return true; });
  }
  let ymin = 1e9, ymax = -1e9, zmin = 1e9, zmax = -1e9;
  for (const t of [0, 1, 2]) for (const i of S.idx[t]) { posSkin(S, m, i, _vs); ymin = Math.min(ymin, _vs.y); ymax = Math.max(ymax, _vs.y); if (t === 0) { zmin = Math.min(zmin, _vs.z); zmax = Math.max(zmax, _vs.z); } }
  S.H = ymax - ymin; S.yCut = wp.y - S.H * 0.05; S.tol = S.H * 0.006; S.gap = S.H * 0.003; S.tol2 = S.H * 0.012; S.largo = Math.max(S.H * 0.15, wp.y - (ymin + S.H * 0.35));
  S.cs = S.H * 0.02; S.y0 = ymin - S.H * 0.02; S.ny = Math.ceil(S.H * 1.1 / S.cs) + 2; S.z0 = zmin - S.cs * 4; S.nz = Math.ceil((zmax - zmin) / S.cs) + 10;
  S.rp = new Float32Array(2 * S.ny * NANG); S.rx = new Float32Array(2 * S.ny); S.rx2 = new Float32Array(2 * S.ny); S.rz = new Float32Array(2 * S.ny); S.rz2 = new Float32Array(2 * S.ny); S.tpos = new Float32Array(S.idx[0].length * 4);
  S.n0 = [S.idx[1].length, S.idx[2].length]; medirBrazos(S, m, true); S.n1 = [S.idx[1].length, S.idx[2].length];
  return S;
}
const _mInv = new THREE.Matrix4();
function posSkin(S, m, i, out, inv) { // posición del vértice i skineado, en coordenadas del modelo (inv: inversa de m.matrixWorld ya calculada, si se mide en tanda)
  out.fromBufferAttribute(S.sm.geometry.attributes.position, i); S.sm.applyBoneTransform(i, out); out.applyMatrix4(S.sm.matrixWorld); return inv ? out.applyMatrix4(inv) : m.worldToLocal(out);
}
// holgura (unidades del modelo) con que cada brazo está metido en el torso: [izq, der]; > 0 = atraviesa esa profundidad, < 0 = separación mínima
// por cada franja de alto se arma el contorno del torso (radio máximo por ángulo alrededor del centro de la franja) y se compara con cada vértice del
// brazo (antebrazo, mano y brazo salvo el hombro): lo que está más cerca del centro que el contorno está adentro
const NANG = 24;
function medirBrazos(S, m, limpiar) { // limpiar: (sólo al armar, con el modelo en su pose original) descarta los vértices del brazo que ya están pegados/adentro del torso (raíz de la manga, axila): siempre "tocan"
  m.updateMatrixWorld(true); S.sm.skeleton.update();
  const { cs, y0, ny } = S, rp = S.rp.fill(0), x0 = S.rx.fill(1e9), x1 = S.rx2.fill(-1e9), z0 = S.rz.fill(1e9), z1 = S.rz2.fill(-1e9), n = S.tpos; // cada lado (x>0 / x<0) tiene su propio contorno (las piernas son dos columnas)
  let c = 0; const inv = _mInv.copy(m.matrixWorld).invert(); // una sola inversa por medición (posSkin invertía la matriz por cada vértice)
  for (const i of S.idx[0]) { posSkin(S, m, i, _vs, inv); const sd = _vs.x > 0 ? 0 : 1, b = Math.floor((_vs.y - y0) / cs); n[c++] = Math.abs(_vs.x); n[c++] = _vs.y; n[c++] = _vs.z; n[c++] = sd; if (b < 0 || b >= ny) continue; const o = sd * ny + b, ax = Math.abs(_vs.x); x0[o] = Math.min(x0[o], ax); x1[o] = Math.max(x1[o], ax); z0[o] = Math.min(z0[o], _vs.z); z1[o] = Math.max(z1[o], _vs.z); }
  for (let k = 0; k < c; k += 4) { const b = Math.floor((n[k + 1] - y0) / cs); if (b < 0 || b >= ny) continue; const o = n[k + 3] * ny + b, dx = n[k] - (x0[o] + x1[o]) / 2, dz = n[k + 2] - (z0[o] + z1[o]) / 2, a = Math.floor((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI) * NANG) % NANG, q = o * NANG + a; rp[q] = Math.max(rp[q], Math.hypot(dx, dz)); }
  const res = [-S.H, -S.H];
  for (const [t, k] of [[1, 0], [2, 1]]) {
    const keep = [];
    for (const i of S.idx[t]) {
      posSkin(S, m, i, _vs, inv); if (_vs.y > S.yCut) continue;
      const b = Math.floor((_vs.y - y0) / cs), sd = _vs.x > 0 ? 0 : 1, o = sd * ny + b; if (b < 0 || b >= ny || x0[o] > x1[o]) { if (limpiar) keep.push(i); continue; }
      const dx = Math.abs(_vs.x) - (x0[o] + x1[o]) / 2, dz = _vs.z - (z0[o] + z1[o]) / 2, a = Math.floor((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI) * NANG) % NANG;
      let r = rp[o * NANG + a]; if (r <= 0) r = Math.max(rp[o * NANG + (a + 1) % NANG], rp[o * NANG + (a + NANG - 1) % NANG]);
      if (r <= 0) { if (limpiar) keep.push(i); continue; }
      const d = r - Math.hypot(dx, dz);
      if (limpiar) { if (!(d > -S.H * 0.015)) keep.push(i); continue; }
      if (d > res[k]) res[k] = d;
    }
    if (limpiar) S.idx[t] = keep;
  }
  return res;
}
const _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion();
function corregirBrazos(pet, dt, forzar) { // cada cuadro: si el brazo cuelga y se mete en el torso (clips, vaivén del reposo), lo abre lo justo (igual en los dos lados: se ven simétricos)
  const I = pet.idle, S = I && I.sonda; if (!S || S.nocorr) return;
  // medir cuesta (skinning en CPU de ~4800 vértices): se mide a ~30 Hz (cada 2 cuadros a 60 fps) y el suavizado de abajo hace el resto; con forzar se mide siempre (pruebas)
  S.acum = (S.acum || 0) + dt;
  if (forzar || !S.ult || S.acum >= 0.028) { S.ult = medirBrazos(S, pet.model); S.acum = 0; }
  const pens = S.ult, names = ['leftarm', 'rightarm'];
  let want = 0;
  for (let k = 0; k < 2; k++) {
    const e = I.L[names[k]]; if (!e) continue;
    e.h.getWorldPosition(_va); const f = I.L[k ? 'rightforearm' : 'leftforearm']; let cuelga = false;
    if (f) { f.h.getWorldPosition(_vb); _vb.sub(_va).normalize(); cuelga = _vb.y < -0.6; }
    const base = Math.max(-S.gap, S.res0 ? S.res0[k] : -S.gap); // lo que ya tiene la pose de reposo (si no cabe del todo, no se abre más por eso)
    if (cuelga && pens[k] > base) want = Math.max(want, Math.min(0.5, ((pens[k] - base) + S.gap * 0.5) / S.largo * 1.5)); // abre lo mínimo para volver al margen del reposo
  }
  const c = S.corr[0] += (want - S.corr[0]) * Math.min(1, dt * 14); S.corr[1] = c;
  if (c < 0.003) return;
  for (let k = 0; k < 2; k++) {
    const e = I.L[names[k]]; if (!e) continue;
    const wq = e.h.parent.getWorldQuaternion(_qc), pqi = _qd.copy(wq).invert();
    _q1.setFromAxisAngle(I.fw, c * S.lado[k]);
    e.h.quaternion.premultiply(_q2.copy(pqi).multiply(_q1).multiply(wq));
  }
}
// deja el modelo en pose relajada (brazos caídos al costado) y devuelve los datos para animar el reposo; null si no es un esqueleto humanoide
function prepararIdle(m) {
  const B = huesosDe(m);
  const brI = B.leftarm, brD = B.rightarm, fI = B.leftforearm, fD = B.rightforearm, cab = B.head;
  if (!brI || !brD || !fI || !fD || !cab) return null;
  m.updateMatrixWorld(true);
  const pc = cab.getWorldPosition(new THREE.Vector3());
  let fw = new THREE.Vector3(0, 0, 1);
  if (B.headfront) { const pf = B.headfront.getWorldPosition(new THREE.Vector3()).sub(pc); pf.y = 0; if (pf.length() > 1e-4) fw = pf.normalize(); }
  const up = new THREE.Vector3(0, 1, 0);
  const lados = [[brI, fI, B.lefthand], [brD, fD, B.righthand]];
  limpiarPesosBrazos(m, B); // orejas/pelo pesados a la mano no tienen que moverse con el brazo
  const sonda = sondaBrazos(m, B); // mide la malla real (torso y brazos) para cerrar los brazos lo más posible sin atravesar
  // P[i] = { th: brazo hacia afuera y be: brazo hacia adelante (rad, respecto de la vertical), fl: antebrazo hacia afuera y ff: antebrazo hacia adelante (rad, respecto de la vertical: codo flexionado) }
  const poner = (P) => {
    lados.forEach(([br, fo, mano], i) => {
      const p = P[i], pb = br.getWorldPosition(new THREE.Vector3());
      const lado = Math.sign(pb.x - pc.x) || 1;
      // la malla del brazo está pesada a medias con la clavícula: si no se baja, queda en "A" aunque el hueso esté abajo
      const cla = br.parent && /shoulder|clavicle/i.test(br.parent.name) ? br.parent : null;
      const cd = p.cd === undefined ? 0.67 : p.cd; // cuánto se baja la clavícula (seno del ángulo): poco = hombros naturales
      if (cla) apuntarHueso(m, cla, br, new THREE.Vector3(lado * Math.sqrt(1 - cd * cd), -cd, 0).addScaledVector(fw, 0.05).normalize());
      const dB = new THREE.Vector3(lado * Math.tan(p.th), -1, 0).addScaledVector(fw, p.be).normalize();
      apuntarHueso(m, br, fo, dB);
      if (mano) { const dF = new THREE.Vector3(lado * Math.tan(p.fl), -1, 0).addScaledVector(fw, Math.tan(p.ff)).normalize(); apuntarHueso(m, fo, mano, dF); }
    });
    m.updateMatrixWorld(true);
  };
  if (sonda) sonda.poner = poner;
  let P = [{ th: 0.1, be: 0.06, fl: 0.05, ff: 0.3 }, { th: 0.1, be: 0.06, fl: 0.05, ff: 0.3 }]; // por defecto (~6°); con sonda se busca la pose más cerrada que deja brazos y manos afuera del cuerpo
  if (sonda) {
    // un único objetivo espejado para los dos brazos (cada uno se apunta en el mundo, con su signo de lado): casi vertical, codo apenas flexionado.
    // puntaje = apertura + penalización por penetración medida (la medida es conservadora: cuenta el contorno de ropa/piernas): gana la pose más cerrada que no atraviesa
    let mejorP = 1e9, t0 = performance.now(); sonda.evals = 0;
    poner([{ th: 0.14, be: 0.05, fl: 0.2, ff: 0.45 }, { th: 0.14, be: 0.05, fl: 0.2, ff: 0.45 }]); sonda.penAntes = Math.max(...medirBrazos(sonda, m)); // pose vieja para comparar
    let pose = null;
    for (let th = 0; th <= 0.4 + 1e-6; th += 0.05) for (const be of [0.05, 0.2]) for (const fl of [0, 0.12]) for (const ff of [0.1, 0.3]) for (const cd of [0.05, 0.35]) {
      const c = { th, be, fl, ff, cd }; poner([c, c]); sonda.evals++;
      const pen = Math.max(0, Math.max(...medirBrazos(sonda, m)) + sonda.gap) / sonda.H, sc = th + 0.6 * be + 0.5 * fl + 0.25 * ff + 0.35 * cd + 5 * pen;
      if (sc < mejorP) { mejorP = sc; pose = c; }
    }
    sonda.ms = performance.now() - t0; sonda.comun = true; P = [pose, pose];
    // el rig de IA no es espejo (hombros a distinta distancia del eje): se iguala la distancia de las dos manos al eje del cuerpo abriendo un poco el brazo más pegado
    const eje = B.spine || B.hips, Lb = fI.getWorldPosition(new THREE.Vector3()).distanceTo(brI.getWorldPosition(new THREE.Vector3())) * 2;
    P = [{ ...pose }, { ...pose }];
    for (let it = 0; it < 4; it++) {
      poner(P); const ex = eje.getWorldPosition(new THREE.Vector3()).x, d = lados.map(([, , mano]) => Math.abs(mano.getWorldPosition(new THREE.Vector3()).x - ex)), mx = Math.max(d[0], d[1]);
      for (let k = 0; k < 2; k++) P[k].th = clamp(P[k].th + Math.max(0, mx - d[k] - 0.006) / Math.max(Lb, 1e-3), 0, 0.6); // deja <~0,6 cm de diferencia (así el ángulo no se desparejan más de ~4°)
      if (Math.abs(d[0] - d[1]) < 0.007) break;
    }
    sonda.P = P; sonda.theta = P.map((p) => p.th); sonda.fi = P.map((p) => p.fl);
    poner(P); sonda.res0 = medirBrazos(sonda, m); sonda.pen = Math.max(...sonda.res0);
    sonda.lado = lados.map(([br]) => Math.sign(br.getWorldPosition(new THREE.Vector3()).x - pc.x) || 1);
  }
  poner(P);
  m.updateMatrixWorld(true);
  const lista = {}; // por hueso: rotación en reposo y rotación mundial del padre en reposo
  for (const k of ['hips', 'spine', 'spine01', 'spine02', 'neck', 'head', 'leftarm', 'rightarm', 'leftforearm', 'rightforearm', 'lefthand', 'righthand', 'leftshoulder', 'rightshoulder']) {
    const h = B[k]; if (!h || !h.parent) continue;
    lista[k] = { h, rest: h.quaternion.clone(), pq: h.parent.getWorldQuaternion(new THREE.Quaternion()), pqi: null };
    lista[k].pqi = lista[k].pq.clone().invert();
  }
  const right = new THREE.Vector3().crossVectors(up, fw).normalize(); // eje "derecha" del modelo
  return { L: lista, up, fw, right, sonda, t0: Math.random() * 20, w: 1, look: { yaw: 0, pit: 0, ty: 0, tp: 0, next: 2.5 }, nod: { t: 0, next: 5 }, side: { dir: 1, v: 0 } };
}
const _eo = new THREE.Quaternion();
function girarMundo(I, k, ax, ay, az) { // rotación de (ax,ay,az) rad sobre los ejes del modelo (derecha, arriba, frente), aplicada sobre el reposo
  const e = I.L[k]; if (!e) return;
  _eo.identity();
  if (ax) _eo.multiply(_q1.setFromAxisAngle(I.right, ax));
  if (ay) _eo.multiply(_q1.setFromAxisAngle(I.up, ay));
  if (az) _eo.multiply(_q1.setFromAxisAngle(I.fw, az));
  _q2.copy(e.pqi).multiply(_eo).multiply(e.pq).multiply(e.rest);
  if (I.w >= 0.999) e.h.quaternion.copy(_q2); else e.h.quaternion.slerp(_q2, I.w);
}
function animarIdle(pet, dt, t, dorm) {
  const I = pet.idle; if (!I) return;
  // mientras un clip entra o sale, el mixer mezcla con la pose original del GLB (en "A"): el reposo cubre esa parte
  if (pet.act) { I.w = 1 - clamp(pet.act.action.getEffectiveWeight(), 0, 1); if (I.w < 0.01) return; } else I.w = 1;
  const tt = t + I.t0;
  const resp = Math.sin(tt * (dorm ? 1.2 : 1.9)), amp = dorm ? 1.5 : 1;
  const peso = Math.sin(tt * 0.5) * 0.03 + Math.sin(tt * 0.23 + 1) * 0.015; // cambio de apoyo
  const L = I.look;
  L.next -= dt;
  if (L.next <= 0) { if (dorm) { L.ty = 0; L.tp = 0; L.next = 4; } else { const m = Math.random(); L.ty = m < 0.25 ? 0 : (Math.random() < 0.5 ? -1 : 1) * rnd(0.25, 0.55); L.tp = rnd(-0.08, 0.1); L.next = rnd(2.2, 5.5); } }
  const k = Math.min(1, dt * 3.2); L.yaw += (L.ty - L.yaw) * k; L.pit += (L.tp - L.pit) * k;
  const N = I.nod; N.next -= dt; let nod = 0;
  if (N.next <= 0 && N.t <= 0) { N.t = 0.7; N.next = rnd(6, 12); }
  if (N.t > 0) { N.t -= dt; nod = Math.sin((1 - Math.max(0, N.t) / 0.7) * Math.PI) * 0.16; }
  const dc = dorm ? 0.38 : 0;
  girarMundo(I, 'hips', 0, peso * 0.5, peso * 0.5);
  girarMundo(I, 'spine', resp * 0.006 * amp, 0, -peso * 0.35);
  girarMundo(I, 'spine01', resp * 0.008 * amp, L.yaw * 0.12, -peso * 0.3);
  girarMundo(I, 'spine02', resp * 0.012 * amp, L.yaw * 0.15, -peso * 0.25);
  girarMundo(I, 'neck', nod * 0.4 + dc * 0.4, L.yaw * 0.3, 0);
  girarMundo(I, 'head', L.pit + nod * 0.6 + dc * 0.6 - resp * 0.004, L.yaw * 0.6, -peso * 0.3);
  const sw = Math.sin(tt * 0.9) * 0.03;
  girarMundo(I, 'leftshoulder', 0, 0, resp * 0.015);
  girarMundo(I, 'rightshoulder', 0, 0, -resp * 0.015);
  girarMundo(I, 'leftarm', sw + resp * 0.012, 0, resp * 0.02 + peso * 0.4);
  girarMundo(I, 'rightarm', -sw + resp * 0.012, 0, -resp * 0.02 + peso * 0.4);
  girarMundo(I, 'leftforearm', sw * 0.8, 0, 0);
  girarMundo(I, 'rightforearm', -sw * 0.8, 0, 0);
}
// las frases que más dice solo, con su voz propia, se dejan listas de antemano (una vez por día y por JBuddy, de a una)
const FRASES_VOZ = ['¡Qué rico!', '¡Mmm, gracias!', '¡Delicioso!', '¡Qué limpio!', '¡Buen día!', 'Buenas noches...', '¡Ay, basta!', 'Estoy muy cansado...', 'Te escucho...', '¡Estoy lleno!', 'No me alcanza la Plata', 'Mmm, me encantan los mimos', '¡Seguí, seguí!', '¡Hola!', 'Uy, no te escuché bien...'];
function precalentarVoz(id) {
  if (TEST) return;
  const k = 'jbuddys_vozlista', hoyD = new Date().toISOString().slice(0, 10);
  let m = {}; try { m = JSON.parse(lsGet(k) || '{}'); } catch { m = {}; }
  if (m[id] === hoyD) return;
  setTimeout(() => { if (!Voz || !S || !S.ajustes.sonido || S.ajustes.voz === false || !P || P.entrada.id !== id) return;
    m[id] = hoyD; lsSet(k, JSON.stringify(m)); Voz.precalentar(id, id === 'vick' ? FRASES_VOZ.map((x) => PT_VICK[x] || x) : FRASES_VOZ); }, 7000);
}
async function cargarPet(id, fase) {
  const e = mascota(id); if (!e) return null;
  const mi = ++cargaId;
  const g = await loader.loadAsync(e.fases[clamp(fase, 1, 3) - 1]);
  if (mi !== cargaId) { liberar(g.scene); return null; }
  const nuevo = armarPet(g, e);
  if (P) { scene.remove(P.root); liberar(P.root); P.mixer.stopAllAction(); }
  P = nuevo;
  precalentarVoz(id);
  scene.add(P.root);
  escalarPet(P);
  if (S && S.stats.dormido) P.sq = 0;
  lsSet('jbuddys_clips_' + id, Object.keys(P.clips).join(','));
  if (TEST) console.log('[jb] clips ' + id + ': ' + Object.keys(P.clips).join(','));
  return P;
}
function nombresBaile() { return P ? P.bailes : []; }

// animaciones
function reproducir(nombre, { dur = 0, veces = 1, fade = 0.25 } = {}) {
  return new Promise((res) => {
    if (!P || !P.clips[nombre]) return res(false);
    const pet = P, clip = pet.clips[nombre];
    const gen = ++pet.gen;
    const a = pet.mixer.clipAction(clip);
    clearTimeout(a._st);
    if (pet.act && pet.act.action !== a) { const o = pet.act.action; o.fadeOut(fade); o._st = setTimeout(() => o.stop(), fade * 1000 + 80); }
    a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.setEffectiveWeight(1); a.fadeIn(fade).play();
    pet.act = { action: a, nombre };
    const total = (dur || clip.duration * veces) * 1000;
    setTimeout(() => {
      if (pet.gen !== gen) return res(false);
      a.fadeOut(0.3);
      a._st = setTimeout(() => { a.stop(); if (pet.gen === gen) pet.act = null; }, 360);
      res(true);
    }, total);
  });
}
function detenerClip() { if (P && P.act) { P.gen++; const a = P.act.action; a.fadeOut(0.2); a._st = setTimeout(() => a.stop(), 260); P.act = null; } }
const ocupado = () => !!(P && P.act);

const _v = new THREE.Vector3();
let CW = 390, CH = 844; // tamaño del escenario en caché (lo fija encuadrar): leer clientWidth/clientHeight 16 veces por cuadro obligaba al navegador a recalcular el layout
function proyectar(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x * 0.5 + 0.5) * CW, (-_v.y * 0.5 + 0.5) * CH]; }
function actualizarRect(pet) {
  const r = pet.rect, hw = pet.ancho * 0.5, H = pet.alto, p = pet.root.position;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) {
    const [px, py] = proyectar(p.x + sx * hw * 0.9, p.y + sy * H, p.z + sz * hw * 0.5);
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  r.x0 = x0; r.y0 = y0; r.x1 = x1; r.y1 = y1; r.cx = (x0 + x1) / 2; r.cy = (y0 + y1) / 2; r.w = x1 - x0; r.h = y1 - y0;
}
const bocaPos = () => { const r = P.rect; return [r.cx, r.y0 + r.h * (P.tipo === 'objeto' ? 0.4 : 0.3)]; };
const sobrePet = (x, y, margen = 0) => P && x > P.rect.x0 - margen && x < P.rect.x1 + margen && y > P.rect.y0 - margen && y < P.rect.y1 + margen;

let topUI = 130, botUI = 200, enMitad = false;
function encuadrar() {
  const w = cont.clientWidth, h = cont.clientHeight;
  if (!w || !h) return;
  CW = w; CH = h;
  post.encuadrar(w, h, ESC.k); // fija el DPR (con el tope adaptativo) y el tamaño del canvas y de los render targets
  camera.aspect = w / h;
  const hud = $('#hud');
  if (enMitad) { topUI = 46; botUI = h * (tabActual === 'charla' ? 0.54 : 0.62) + 2; } else { botUI = 128; topUI = (hud ? hud.offsetHeight : 128) + 4; }
  const libre = h - topUI - botUI;
  const petPx = Math.min(libre * 0.62, h * 0.32);
  const visH = (PET_H * h) / petPx;
  const fov = 36;
  camera.fov = fov;
  const d = visH / 2 / Math.tan((fov * Math.PI) / 360);
  const pitch = 0.13;
  const cy = (topUI + libre / 2 + 8) / h;
  const pc = new THREE.Vector3(0, PET_H * 0.5, POS_PET.z);
  const up = new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch));
  const tgt = pc.clone().addScaledVector(up, (cy - 0.5) * visH);
  camera.position.copy(tgt).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(d));
  camera.lookAt(tgt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  maxAncho = visH * camera.aspect * 0.7;
  if (P) escalarPet(P);
}
new ResizeObserver(() => encuadrar()).observe(cont);

// luz / noche (1 = día, 0 = noche): la casa regula luces, ventana, lámpara y exposición
let luz = 1, luzObj = 1;
function aplicarLuz(f) { casa.luz(f); }

// miniaturas del álbum
const fotoRT = new THREE.WebGLRenderTarget(256, 256, { samples: 4 });
fotoRT.texture.colorSpace = THREE.SRGBColorSpace;
const fotoScene = new THREE.Scene();
fotoScene.environment = ENV;
fotoScene.add(new THREE.HemisphereLight(0xffffff, 0xffd6c0, 1.2));
{ const fd = new THREE.DirectionalLight(0xffffff, 1.7); fd.position.set(2, 3, 4); fotoScene.add(fd); }
const fotoCam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
let fotos = {};
try { fotos = JSON.parse(lsGet(KEY_FOTOS) || '{}'); } catch { fotos = {}; }
const fotoCola = []; let fotoCorriendo = false;
function fotoDe(m, { out = 176, rotY = 0, rotX = 0, cubo = false } = {}) {
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m, true);
  const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  m.position.sub(c);
  const wrap = new THREE.Group(); wrap.add(m); wrap.rotation.set(rotX, rotY, 0);
  fotoScene.add(wrap);
  const R = (cubo ? Math.max(sz.x, sz.y, sz.z) * 0.62 : Math.max(sz.y, sz.x * 1.05) * 0.56);
  fotoCam.position.set(0, 0, R / Math.tan(14 * Math.PI / 180));
  fotoCam.lookAt(0, 0, 0);
  const url = capturaFoto(out);
  fotoScene.remove(wrap); liberar(wrap);
  return url;
}
// dibuja la escena de fotos con fotoCam y la devuelve como imagen (transparente) de out×out
function capturaFoto(out) {
  const rt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(fotoRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(fotoScene, fotoCam);
  const px = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(fotoRT, 0, 0, 256, 256, px);
  renderer.setRenderTarget(rt); renderer.setClearColor(cc, ca);
  const c0 = document.createElement('canvas'); c0.width = c0.height = 256; c0.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), 256, 256), 0, 0);
  const c2 = document.createElement('canvas'); c2.width = c2.height = out;
  const g2 = c2.getContext('2d'); g2.translate(0, out); g2.scale(1, -1); g2.drawImage(c0, 0, 0, out, out);
  return c2.toDataURL('image/webp', 0.85);
}
// la cara de tu JBuddy con gorrito de Navidad, para arriba de la charla: se saca una vez por JBuddy y fase (con su
// pose de ese momento, sin los adornos de la cabeza que tenga puestos) y se guarda
const KEY_CARAS = 'jbuddys_caras3';
let caras = {};
try { caras = JSON.parse(lsGet(KEY_CARAS) || '{}'); } catch { caras = {}; }
function caraNavidad(out = 128, gorro = true) {
  const e = entrada(), pet = P, d = ADORNOS.gorro_navidad;
  if (!e || !pet || !pet.anclas || !d || pet.entrada.id !== e.id) return '';
  const k = e.id + '_' + e.fase, guardar = out === 128 && gorro; if (guardar && caras[k]) return caras[k];
  const A = pet.anclas, an = A.cab, root = pet.root, s = pet.escala, padre = root.parent;
  const pos = root.position.clone(), ry = root.rotation.y, rs = root.scale.x;
  const ocultos = (pet.adGrupos || []).filter((g) => g.visible); for (const g of ocultos) g.visible = false;
  const g = new THREE.Group(); let url = '';
  try {
    // la foto se saca desde donde lo mirás en la casa (cada JBuddy queda girado a su manera)
    const dir = new THREE.Vector3().subVectors(camera.position, pos); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1); dir.normalize();
    root.position.set(0, 0, 0); root.scale.setScalar(1); fotoScene.add(root); root.updateMatrixWorld(true);
    if (gorro) d.build({ h: an.hU * s, w: an.wU * s, wc: an.wcU * s, zf: an.zU * s, H: A.H, zb: A.zb, R: pet.ancho * 0.5 }, g, []);
    an.parent.getWorldScale(_s); g.position.copy(an.local); g.quaternion.copy(an.qInv); g.scale.setScalar(1 / (_s.x || 1));
    an.parent.add(g); root.updateMatrixWorld(true);
    // encuadre: de la punta del gorro al mentón
    const top = an.parent.localToWorld(an.local.clone()), h = an.hU * s, w = Math.max(an.wU * s, h * 0.85);
    const gb = new THREE.Box3().setFromObject(g, true), yTop = Math.max(gb.max.y, top.y + (gorro ? 0 : h * 0.1)), yBot = top.y - h * 1.02;
    const R = Math.max(yTop - yBot, w * 1.1) * 0.5, c = new THREE.Vector3(top.x, (yTop + yBot) / 2, top.z);
    fotoCam.position.copy(c).addScaledVector(dir, R / Math.tan(14 * Math.PI / 180)); fotoCam.position.y += R * 0.06; fotoCam.lookAt(c);
    url = capturaFoto(out);
  } catch (err) { console.warn('cara', err); }
  an.parent.remove(g); liberar(g);
  if (padre) padre.add(root); else fotoScene.remove(root);
  root.position.copy(pos); root.rotation.y = ry; root.scale.setScalar(rs); root.updateMatrixWorld(true);
  for (const o of ocultos) o.visible = true;
  if (url && guardar) { caras[k] = url; lsSet(KEY_CARAS, JSON.stringify(caras)); }
  return url;
}
async function sacarFoto(id, fase) {
  const e = mascota(id);
  if (String(e.fases[0]).includes('sprites/')) { // (Vick, de láminas: su cuadro de frente, quieto)
    const u = String(e.fases[0]).split('?')[0]; const d = await (await fetch(u)).json(); const b = d.paginas.base; const [cw, ch] = d.celda; const [c, f] = b.sprites.p0_d0 || [0, 0];
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u.replace(/[^/]+$/, b.archivo); });
    const cv = document.createElement('canvas'); cv.width = 176; cv.height = 176; const k = 176 / ch;
    cv.getContext('2d').drawImage(im, c * cw, f * ch, cw, ch, (176 - cw * k) / 2, 0, cw * k, 176); return cv.toDataURL('image/webp', 0.9);
  }
  const g = await loader.loadAsync(e.fases[fase - 1]);
  const mm = prepararModelo(g.scene); if (e.tipo === 'humanoide') prepararIdle(mm);
  return fotoDe(mm, { out: 176 });
}
// foto lista ya (si no está, la saca ahora)
async function obtenerFoto(id, fase) {
  const k = id + '_' + fase;
  if (!fotos[k]) { try { fotos[k] = await sacarFoto(id, fase); lsSet(KEY_FOTOS, JSON.stringify(fotos)); } catch (e) { console.warn('foto', k, e); return ''; } }
  return fotos[k];
}
function pedirFoto(id, fase) {
  const k = id + '_' + fase;
  if (fotos[k] || fotoCola.includes(k)) return;
  fotoCola.push(k);
  if (!fotoCorriendo) correrFotos();
}
async function correrFotos() {
  fotoCorriendo = true;
  while (fotoCola.length) {
    const k = fotoCola.shift(); const [id, f] = [k.slice(0, k.lastIndexOf('_')), +k.slice(k.lastIndexOf('_') + 1)];
    try { fotos[k] = await sacarFoto(id, f); lsSet(KEY_FOTOS, JSON.stringify(fotos)); if (tabActual === 'album') pintarAlbum(); } catch (e) { console.warn('foto', k, e); }
    await wait(60);
  }
  fotoCorriendo = false;
}


/* ====================== adornos: accesorios 3D simples sobre la mascota ====================== */
// Cada builder arma un grupo con medidas en metros (mundo). Origen = tope de la cabeza (slot cab/cara/cuello) o
// el centro de la espalda (slot esp). p = { h: alto de cabeza, w: ancho de cabeza, zf: frente de la cara, H: alto total, zb: fondo de la espalda }
const mesh = (geo, color, x = 0, y = 0, z = 0, mat) => { const m = new THREE.Mesh(geo, mat || T(color)); m.position.set(x, y, z); return m; };
const brilloMat = (c) => new THREE.MeshBasicMaterial({ color: c });
const gorroCasquete = (r, color, ang = 1.05) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, ang), T(color));
const elipCab = (p) => p.e || { rx: p.w * 0.55, ry: p.h * 0.5, rz: p.w * 0.55, cy: -p.h * 0.5, cz: 0 }; // cabeza con pelo (ver medirCabeza)
const gorroE = (p, color, ang = 1.1, inf = 1.04) => { const e = elipCab(p), m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, ang), typeof color === 'string' ? T(color) : color); m.position.set(0, e.cy, e.cz); m.scale.set(e.rx * inf, e.ry * inf, e.rz * inf); return m; };
function picos(g, n, r, y, alto, ancho, colores) { // corona: picos en círculo
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Array.isArray(colores) ? colores[i % colores.length] : colores;
    const p = mesh(new THREE.ConeGeometry(ancho, alto, 5), c, Math.cos(a) * r, y + alto / 2, Math.sin(a) * r);
    g.add(p);
    g.add(mesh(new THREE.SphereGeometry(ancho * 0.55, 8, 6), '#ff5a7a', Math.cos(a) * r, y + alto, Math.sin(a) * r));
  }
}
function ala(g, lado, s, c1, c2, anim) { // ala hecha con elipsoides
  const w = new THREE.Group();
  [[0.55, 0.0, 0.0, 1, 0.5, 0.1, c1], [0.9, 0.22, -0.18, 0.8, 0.42, 0.1, c1], [1.2, 0.38, -0.34, 0.6, 0.34, 0.1, c2]].forEach(([x, y, z, sx, sy, sz, c], i) => {
    const e = mesh(new THREE.SphereGeometry(0.5, 14, 10), c, x * s * 0.5, y * s * 0.6, z * s * 0.05);
    e.scale.set(sx * s * 0.8, sy * s * 0.7, sz * s * 0.4); e.rotation.z = 0.2 + i * 0.22; w.add(e);
  });
  w.position.x = lado * s * 0.12; w.scale.x = lado; w.rotation.y = lado * 0.35;
  g.add(w); anim.push({ obj: w, base: w.rotation.y, lado });
}
const ADORNOS = {
  sombrero_copa: { n: 'Sombrero de copa', slot: 'cab', precio: { plata: 150 }, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.62, p.w * 0.62, p.h * 0.05, 28), '#2b2438', 0, p.h * 0.01, 0));
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.38, p.w * 0.4, p.h * 0.62, 24), '#2b2438', 0, p.h * 0.34, 0));
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.405, p.w * 0.405, p.h * 0.12, 24), '#e0447a', 0, p.h * 0.1, 0));
  } },
  gorro_fiesta: { n: 'Gorro de cumple', slot: 'cab', precio: { plata: 80 }, build(p, g) {
    const c = mesh(new THREE.ConeGeometry(p.w * 0.3, p.h * 0.85, 20), '#ff7fb7', 0, p.h * 0.4, 0); c.rotation.z = 0.12; g.add(c);
    [0.18, 0.4, 0.62].forEach((t, i) => { const r = mesh(new THREE.TorusGeometry(p.w * (0.27 - t * 0.28), p.h * 0.02, 6, 20), i % 2 ? '#ffe27a' : '#8ad3ff', 0, p.h * (0.05 + t * 0.7), 0); r.rotation.x = Math.PI / 2; c.add(r); r.position.set(0, -p.h * 0.4 + p.h * 0.85 * t, 0); });
    g.add(mesh(new THREE.SphereGeometry(p.w * 0.1, 12, 10), '#ffe27a', -p.h * 0.1, p.h * 0.84, 0));
  } },
  gorra: { n: 'Gorra', slot: 'cab', precio: { plata: 100 }, build(p, g) {
    const e = elipCab(p), ang = 1.12, inf = 1.05; g.add(gorroE(p, '#4ba8e6', ang, inf));
    const yb = e.cy + Math.cos(ang) * e.ry * inf, zb = e.cz + Math.sin(ang) * e.rz * inf; // borde de adelante del casquete: ahí nace la visera
    const v = mesh(new THREE.CylinderGeometry(e.rx * 0.62, e.rx * 0.62, p.h * 0.035, 28, 1, false, -Math.PI / 2, Math.PI), '#2a78b0', 0, yb - p.h * 0.01, zb - e.rz * 0.12); v.scale.set(0.95, 1, 0.9); v.rotation.x = 0.16; g.add(v);
    const gs = new THREE.Group(); gs.position.set(0, e.cy, e.cz); gs.scale.set(e.rx * inf * 1.006, e.ry * inf * 1.006, e.rz * inf * 1.006); g.add(gs);
    for (let i = 0; i < 6; i++) { const cost = mesh(new THREE.TorusGeometry(1, 0.012, 4, 28, ang * 0.97), '#2f86c4'); cost.rotation.set(0, (i / 6) * Math.PI * 2, Math.PI / 2); gs.add(cost); } // costuras de los gajos
    g.add(mesh(new THREE.SphereGeometry(p.w * 0.06, 10, 8), '#2a78b0', 0, e.cy + e.ry * inf, e.cz));
  } },
  gorro_lana: { n: 'Gorro de lana', slot: 'cab', precio: { plata: 90 }, build(p, g) {
    const e = elipCab(p), ang = 1.2, inf = 1.06; g.add(gorroE(p, '#ff7a59', ang, inf));
    const yb = e.cy + Math.cos(ang) * e.ry * inf, rb = Math.sin(ang) * inf;
    const bd = mesh(new THREE.TorusGeometry(e.rx * rb, p.h * 0.075, 10, 32), '#ffd0c2', 0, yb + p.h * 0.05, e.cz); bd.rotation.x = Math.PI / 2; bd.scale.y = e.rz / e.rx; g.add(bd); // doblez
    g.add(mesh(new THREE.SphereGeometry(p.w * 0.15, 14, 12), '#ffffff', 0, e.cy + e.ry * inf + p.w * 0.08, e.cz));
  } },
  lazo_rosa: { n: 'Moñito', slot: 'cab', precio: { plata: 60 }, build(p, g) {
    const m = new THREE.Group(); m.position.set(p.w * 0.27, p.h * 0.02, p.w * 0.1); m.rotation.z = -0.25;
    for (const sx of [-1, 1]) { const a = mesh(new THREE.ConeGeometry(p.w * 0.17, p.w * 0.3, 4), '#ff6fae', sx * p.w * 0.15, 0, 0); a.rotation.z = -sx * Math.PI / 2; a.scale.z = 0.5; m.add(a); }
    m.add(mesh(new THREE.SphereGeometry(p.w * 0.07, 10, 8), '#ff3d8f')); g.add(m);
  } },
  orejas_gato: { n: 'Orejitas de gato', slot: 'cab', precio: { plata: 100 }, build(p, g) {
    const e = elipCab(p), band = mesh(new THREE.TorusGeometry(e.rx * 1.05, p.h * 0.03, 8, 28, Math.PI), '#3b3350', 0, e.cy, e.cz - e.rz * 0.08); band.scale.y = e.ry / e.rx; band.rotation.x = -0.12; g.add(band);
    for (const sx of [-1, 1]) {
      const o = mesh(new THREE.ConeGeometry(p.w * 0.17, p.h * 0.36, 4), '#3b3350', sx * p.w * 0.3, p.h * 0.1, 0); o.rotation.z = -sx * 0.25; o.scale.z = 0.45; g.add(o);
      const i = mesh(new THREE.ConeGeometry(p.w * 0.1, p.h * 0.26, 4), '#ff9ec9', sx * p.w * 0.3, p.h * 0.08, p.w * 0.03); i.rotation.z = -sx * 0.25; i.scale.z = 0.3; g.add(i);
    }
  } },
  lentes_sol: { n: 'Lentes de sol', slot: 'cara', precio: { plata: 110 }, build(p, g) {
    const y = -p.h * 0.5, z = p.zf;
    for (const sx of [-1, 1]) {
      const l = mesh(new THREE.CylinderGeometry(p.wc * 0.19, p.wc * 0.19, p.wc * 0.04, 20), '#1d1a26', sx * p.wc * 0.21, y, z); l.rotation.x = Math.PI / 2; g.add(l);
      const f = mesh(new THREE.TorusGeometry(p.wc * 0.19, p.wc * 0.022, 6, 20), '#ff6fae', sx * p.wc * 0.21, y, z + p.wc * 0.02); g.add(f);
      const br = mesh(new THREE.BoxGeometry(p.wc * 0.025, p.wc * 0.025, z), '#ff6fae', sx * p.wc * 0.46, y, z * 0.5); g.add(br);
    }
    g.add(mesh(new THREE.BoxGeometry(p.wc * 0.14, p.wc * 0.03, p.wc * 0.03), '#ff6fae', 0, y + p.wc * 0.04, z + p.wc * 0.02));
  } },
  anteojos: { n: 'Anteojos', slot: 'cara', precio: { plata: 90 }, build(p, g) {
    const y = -p.h * 0.5, z = p.zf;
    for (const sx of [-1, 1]) {
      g.add(mesh(new THREE.TorusGeometry(p.wc * 0.17, p.wc * 0.022, 6, 22), '#7a4a2a', sx * p.wc * 0.21, y, z));
      const lente = mesh(new THREE.CircleGeometry(p.wc * 0.16, 20), '#cfeeff', sx * p.wc * 0.21, y, z, new THREE.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.35, side: THREE.DoubleSide })); g.add(lente);
      g.add(mesh(new THREE.BoxGeometry(p.wc * 0.022, p.wc * 0.022, z), '#7a4a2a', sx * p.wc * 0.4, y, z * 0.5));
    }
    g.add(mesh(new THREE.BoxGeometry(p.wc * 0.1, p.wc * 0.025, p.wc * 0.025), '#7a4a2a', 0, y + p.wc * 0.03, z));
  } },
  bufanda: { n: 'Bufanda', slot: 'cuello', precio: { plata: 120 }, build(p, g) {
    const y = -p.h * 0.98, r = p.w * 0.36;
    const t = mesh(new THREE.TorusGeometry(r, p.h * 0.1, 10, 28), '#e0447a', 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t);
    const t2 = mesh(new THREE.TorusGeometry(r * 1.0, p.h * 0.03, 8, 28), '#ffffff', 0, y + p.h * 0.02, 0); t2.rotation.x = Math.PI / 2; g.add(t2);
    const cola = mesh(new THREE.BoxGeometry(p.w * 0.2, p.h * 0.55, p.h * 0.07), '#e0447a', p.w * 0.16, y - p.h * 0.3, r + p.h * 0.05); cola.rotation.z = 0.08; g.add(cola);
    g.add(mesh(new THREE.BoxGeometry(p.w * 0.2, p.h * 0.05, p.h * 0.075), '#ffffff', p.w * 0.16 + p.w * 0.005, y - p.h * 0.42, r + p.h * 0.05));
  } },
  corona: { n: 'Corona', slot: 'cab', precio: { oro: 20 }, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.18, 24, 1, true), '#ffc933', 0, p.h * 0.03, 0, T('#ffc933', { side: THREE.DoubleSide })));
    picos(g, 5, p.w * 0.34, p.h * 0.1, p.h * 0.25, p.w * 0.09, '#ffc933');
  } },
  halo: { n: 'Aureola', slot: 'cab', precio: { oro: 15 }, build(p, g) {
    const t = mesh(new THREE.TorusGeometry(p.w * 0.36, p.w * 0.055, 12, 40), '#ffd54a', 0, p.h * 0.3, 0, T('#ffd54a', { emissive: '#ffb21a', emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.25 })); t.rotation.x = Math.PI / 2 - 0.15; g.add(t);
    const gl = mesh(new THREE.TorusGeometry(p.w * 0.36, p.w * 0.12, 8, 40), '#fff3a0', 0, p.h * 0.3, 0, brilloMat('#fff0a0')); gl.rotation.x = t.rotation.x; Object.assign(gl.material, { transparent: true, opacity: 0.35, depthWrite: false }); g.add(gl);
  } },
  corona_cristal: { n: 'Corona de cristal', slot: 'cab', precio: { rayos: 30 }, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.14, 24, 1, true), '#8ad3ff', 0, p.h * 0.02, 0, T('#8ad3ff', { side: THREE.DoubleSide })));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const c = mesh(new THREE.OctahedronGeometry(p.w * 0.1), '#b8ecff', Math.cos(a) * p.w * 0.34, p.h * (0.18 + (i % 2) * 0.1), Math.sin(a) * p.w * 0.34, T('#b8ecff', { emissive: '#4ea8ff', emissiveIntensity: 0.5 })); c.scale.y = 1.7; g.add(c); }
  } },
  alas_angel: { n: 'Alas de ángel', slot: 'esp', precio: { rayos: 40 }, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.62, '#ffffff', '#e8f6ff', an); } },
  alas_mariposa: { n: 'Alas de mariposa', slot: 'esp', precio: { rayos: 40 }, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.62, '#ff9ec9', '#8ad3ff', an); } },
  corona_arcoiris: { n: 'Corona arcoíris', slot: 'cab', exclusivo: true, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.14, 24, 1, true), '#ffffff', 0, p.h * 0.02, 0, T('#ffffff', { side: THREE.DoubleSide })));
    picos(g, 7, p.w * 0.34, p.h * 0.08, p.h * 0.28, p.w * 0.085, ['#ff5a5a', '#ff9a3d', '#ffd23f', '#5ed17a', '#4ea8ff', '#8f76e0', '#ff7fb7']);
  } },
  alas_doradas: { n: 'Alas doradas', slot: 'esp', exclusivo: true, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.7, '#ffd23f', '#fff0a0', an); } },
};
Object.assign(ADORNOS, crearAdornos({ THREE, T, lienzo })); // los ~100 de adornos.js
mejorarAdornos({ THREE, T, TP, lienzo }, ADORNOS); // los más vistos rehechos con formas torneadas, estampados y materiales finos
const SLOTS = { cab: 'Cabeza', cara: 'Cara', cuello: 'Cuello', esp: 'Espalda', aura: 'Flotante' };
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
// calcula, con el modelo en su pose de reposo, dónde engancharse (cabeza / espalda)
// puntos de la malla en el mundo (con la piel aplicada), submuestreados. filtro(o, i) decide qué vértices entran
function puntosMalla(raiz, filtro, max = 9000) {
  const pts = [], v = new THREE.Vector3();
  raiz.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const pos = o.geometry.attributes.position, paso = Math.max(1, Math.floor(pos.count / max));
    const ok = filtro ? filtro(o) : null; if (filtro && !ok) return;
    for (let i = 0; i < pos.count; i += paso) {
      if (ok && ok !== true && !ok(i)) continue;
      v.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z);
    }
  });
  return pts;
}
// la cabeza de verdad: los vértices pesados (≥ 50 %) al hueso de la cabeza o a sus hijos, más las mallas colgadas de él (pelo, orejas...)
function puntosCabeza(model, head) {
  const hijos = new Set(); head.traverse((o) => hijos.add(o));
  return puntosMalla(model, (o) => {
    if (hijos.has(o)) return true;
    if (!o.isSkinnedMesh) return null;
    const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight; if (!si || !sw) return null;
    const ok = o.skeleton.bones.map((b) => hijos.has(b));
    const g4 = (at, i) => [at.getX(i), at.getY(i), at.getZ(i), at.getW(i)];
    return (i) => { const ix = g4(si, i), wt = g4(sw, i); let w = 0; for (let k = 0; k < 4; k++) if (ok[ix[k]]) w += wt[k]; return w >= 0.5; };
  });
}
const pct = (a, q) => a[Math.min(a.length - 1, Math.max(0, Math.round(q * (a.length - 1))))];
// mide la cabeza: ancho y fondo sin pelos sueltos (percentiles), tope del cráneo en el centro (no la punta de las orejas) y la frente a la altura de los ojos
function medirCabeza(pts, f) {
  if (f) { // objetos: la cabeza es una parte de la caja del modelo (fracciones x0,x1,y0,y1,z0,z1)
    let b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < pts.length; i += 3) for (let k = 0; k < 3; k++) { b[k * 2] = Math.min(b[k * 2], pts[i + k]); b[k * 2 + 1] = Math.max(b[k * 2 + 1], pts[i + k]); }
    const lim = [0, 1, 2].map((k) => [b[k * 2] + (b[k * 2 + 1] - b[k * 2]) * f[k * 2], b[k * 2] + (b[k * 2 + 1] - b[k * 2]) * f[k * 2 + 1]]);
    const q = []; for (let i = 0; i < pts.length; i += 3) if ([0, 1, 2].every((k) => pts[i + k] >= lim[k][0] - 1e-6 && pts[i + k] <= lim[k][1] + 1e-6)) q.push(pts[i], pts[i + 1], pts[i + 2]);
    pts = q;
  }
  if (pts.length < 30) return null;
  if (pts.length < 900) { // pocos vértices (cabezas de cubos): alcanza con la caja
    const b = new THREE.Box3(); for (let i = 0; i < pts.length; i += 3) b.expandByPoint(_p.set(pts[i], pts[i + 1], pts[i + 2]));
    const c = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3());
    return { top: new THREE.Vector3(c.x, b.max.y, c.z), h: z.y, w: z.x, wc: z.x, zf: z.z / 2, e: { rx: z.x * 0.53, ry: z.y * 0.53, rz: z.z * 0.53, cy: -z.y * 0.5, cz: 0 } };
  }
  const xs = [], ys = [], zs = []; for (let i = 0; i < pts.length; i += 3) { xs.push(pts[i]); ys.push(pts[i + 1]); zs.push(pts[i + 2]); }
  [xs, ys, zs].forEach((a) => a.sort((m, n) => m - n));
  const x0 = pct(xs, 0.02), x1 = pct(xs, 0.98), z0 = pct(zs, 0.02), z1 = pct(zs, 0.98), y0 = pct(ys, 0.01);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.max(0.05, x1 - x0), dz = Math.max(0.05, z1 - z0);
  let top = -1e9; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i] - cx) < w * 0.2 && Math.abs(pts[i + 2] - cz) < dz * 0.3) top = Math.max(top, pts[i + 1]);
  if (top < -1e8) top = pct(ys, 0.99);
  const h = Math.max(0.05, top - y0), ye = top - h * 0.5;
  let zf = -1e9; for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i] - cx) < w * 0.3 && Math.abs(pts[i + 1] - ye) < h * 0.2) zf = Math.max(zf, pts[i + 2]);
  if (zf < -1e8) zf = z1;
  // ancho de la cara (a la altura de los ojos, sólo lo de adelante: sin orejas colgando) y del cráneo arriba (para gorros)
  const fr = [], tp = [];
  for (let i = 0; i < pts.length; i += 3) { if (Math.abs(pts[i + 1] - ye) < h * 0.16 && pts[i + 2] > cz + dz * 0.1) fr.push(pts[i]); if (pts[i + 1] > top - h * 0.22 && Math.abs(pts[i + 2] - cz) < dz * 0.35) tp.push(pts[i]); }
  const rango = (a) => { if (a.length < 12) return 0; a.sort((m, n) => m - n); return pct(a, 0.97) - pct(a, 0.03); };
  const wc = Math.min(w, rango(fr) || w), wt = Math.min(w, Math.max(w * 0.5, (rango(tp) || w) / 0.85));
  // elipsoide que envuelve la parte de arriba de la cabeza CON pelo (gorros, cascos, vinchas): el 92 % de los vértices de arriba queda adentro
  const cyE = ye - h * 0.04, ux = [], uz = [], ui = [];
  for (let i = 0; i < pts.length; i += 3) if (pts[i + 1] > cyE) { ux.push(pts[i]); uz.push(pts[i + 2]); ui.push(i); }
  let e = null;
  if (ui.length > 30) {
    ux.sort((m, n) => m - n); uz.sort((m, n) => m - n);
    let rx = Math.max(w * 0.3, (pct(ux, 0.97) - pct(ux, 0.03)) / 2), rz = Math.max(dz * 0.3, (pct(uz, 0.97) - pct(uz, 0.03)) / 2), ry = Math.max(h * 0.3, top - cyE);
    const czE = (pct(uz, 0.97) + pct(uz, 0.03)) / 2, q = ui.map((i) => Math.hypot((pts[i] - cx) / rx, (pts[i + 1] - cyE) / ry, (pts[i + 2] - czE) / rz)).sort((m, n) => m - n), k = Math.max(0.85, Math.min(1.35, pct(q, 0.92))) * 1.02;
    e = { rx: rx * k, ry: ry * k, rz: rz * k, cy: cyE - top, cz: czE - cz };
  }
  return { top: new THREE.Vector3(cx, top, cz), h, w: wt, wc, zf: Math.max(0.02, zf - cz), e };
}
// objetos sin esqueleto: dónde está la cabeza dentro de su caja (fracciones x0,x1,y0,y1,z0,z1); el resto usa el tercio de arriba
const CAB_OBJ = { pusheen: [0, 1, 0.35, 1, 0.45, 1], gato_oiia: [0.25, 0.75, 0.5, 1, 0.45, 1], keys: [0.1, 0.9, 0.62, 1, 0, 1] };
// calcula, con el modelo en su pose de reposo, dónde engancharse (cabeza / espalda)
function calcularAnclas(pet) {
  const root = pet.root, s = pet.escala, H = pet.alto;
  const rs = root.scale.x; root.scale.setScalar(1); root.rotation.y = 0; root.updateMatrixWorld(true);
  let head = null;
  pet.model.traverse((o) => { if (!head && (o.name === 'Head' || o.name === 'cabeza')) head = o; });
  const A = { H, ancho: pet.ancho, zb: pet.raw.size.z * s * 0.4 };
  let parent = pet.bob, M = null;
  try {
    if (head && head.isBone) { M = medirCabeza(puntosCabeza(pet.model, head)); if (M) parent = head; }
    if (!M && head) { M = medirCabeza(puntosMalla(head)); if (M) parent = head; } // armados con cubos: el grupo "cabeza"
    if (!M) M = medirCabeza(puntosMalla(pet.model), CAB_OBJ[pet.entrada.id] || [0.1, 0.9, 0.62, 1, 0, 1]);
  } catch (e) { console.warn('anclas', e); }
  if (!M) M = { top: new THREE.Vector3(0, H, 0), h: H * 0.4, w: pet.ancho * 0.6, wc: pet.ancho * 0.6, zf: pet.raw.size.z * s * 0.4 };
  parent.getWorldQuaternion(_q);
  const E0 = M.e || { rx: M.w * 0.55, ry: M.h * 0.5, rz: M.w * 0.55, cy: -M.h * 0.5, cz: 0 };
  A.cab = { parent, local: parent.worldToLocal(M.top.clone()), qInv: _q.clone().invert(), hU: M.h / s, wU: M.w / s, wcU: M.wc / s, zU: M.zf / s, eU: { rx: E0.rx / s, ry: E0.ry / s, rz: E0.rz / s, cy: E0.cy / s, cz: E0.cz / s } };
  // espalda: se engancha al "bob" (en metros), a media altura del cuerpo
  A.esp = { parent: pet.bob, local: new THREE.Vector3(), qInv: new THREE.Quaternion() };
  root.scale.setScalar(rs); root.updateMatrixWorld(true);
  pet.anclas = A;
}
let sinAdornos3d = false;
function refrescarAdornos(pet) {
  if (!pet || !pet.anclas) return;
  if (sinAdornos3d) { for (const g of pet.adGrupos || []) { g.parent && g.parent.remove(g); liberar(g); } pet.adGrupos = []; pet.adAnim = []; return; }
  const A = pet.anclas, root = pet.root, s = pet.escala;
  for (const g of pet.adGrupos || []) { g.parent && g.parent.remove(g); liberar(g); }
  pet.adGrupos = []; pet.adAnim = [];
  if (!S) return;
  A.H = pet.alto; A.zb = pet.raw.size.z * s * 0.4; A.esp.local.set(0, A.H * 0.58, -pet.raw.size.z * s * 0.3);
  if (!A.aura) A.aura = { parent: pet.bob, local: new THREE.Vector3(), qInv: new THREE.Quaternion() };
  A.aura.local.set(0, A.H * 0.5, 0);
  const rs = root.scale.x, ry = root.rotation.y; root.scale.setScalar(1); root.rotation.y = 0; root.updateMatrixWorld(true);
  for (const id of S.adornos.puestos) {
    const d = ADORNOS[id]; if (!d) continue;
    const an = d.slot === 'esp' ? A.esp : d.slot === 'aura' ? A.aura : A.cab;
    const eU = A.cab.eU, p = { h: A.cab.hU * s, w: A.cab.wU * s, wc: A.cab.wcU * s, zf: A.cab.zU * s, H: A.H, zb: A.zb, R: pet.ancho * 0.5, e: eU && { rx: eU.rx * s, ry: eU.ry * s, rz: eU.rz * s, cy: eU.cy * s, cz: eU.cz * s } };
    const g = new THREE.Group(); g.name = 'adorno_' + id;
    d.build(p, g, pet.adAnim);
    if (ASIENTO[id]) calzar(THREE, p, g, ASIENTO[id], T); // el sombrero se calza en la cabeza con pelo (talle y altura)
    texturizarAdorno(THREE, id, g);
    an.parent.getWorldScale(_s);
    g.position.copy(an.local); g.quaternion.copy(an.qInv); g.scale.setScalar(1 / (_s.x || 1));
    an.parent.add(g); pet.adGrupos.push(g);
  }
  root.scale.setScalar(rs); root.rotation.y = ry; root.updateMatrixWorld(true);
}
function animarAdornos(pet, t) { for (const a of pet.adAnim || []) { if (a.f) a.f(t, a.obj); else a.obj.rotation.y = a.base + a.lado * Math.sin(t * 3.2) * 0.14; } }
// al comprar / poner / sacar
function equipar(id) {
  const d = ADORNOS[id]; if (!d || !S.adornos.tiene.includes(id)) return;
  S.adornos.puestos = S.adornos.puestos.filter((x) => ADORNOS[x] && ADORNOS[x].slot !== d.slot);
  S.adornos.puestos.push(id); refrescarAdornos(P); cambio();
}
function desequipar(id) { S.adornos.puestos = S.adornos.puestos.filter((x) => x !== id); refrescarAdornos(P); cambio(); }
// miniatura 3D de cada adorno (se arma sola con la misma escena de fotos)
const thumbAd = {};
let thumbBusy = false;
async function pedirThumbsAdornos() {
  if (thumbBusy) return; thumbBusy = true;
  try {
    for (const id of Object.keys(ADORNOS)) {
      if (thumbAd[id]) continue;
      const d = ADORNOS[id], g = new THREE.Group(), an = [];
      d.build({ h: 1, w: 1, wc: 1, zf: 0.42, H: 2.2, zb: 0.3, R: 0.55 }, g, an); texturizarAdorno(THREE, id, g); for (const a of an) if (a.f) try { a.f(0.6, a.obj); } catch {}
      thumbAd[id] = fotoDe(g, { out: 112, rotY: d.slot === 'esp' ? Math.PI : 0.5, rotX: 0.2 });
      if (tabActual === 'tienda') pintarTienda(true);
      await wait(30);
    }
  } finally { thumbBusy = false; }
}
/* ====================== efectos 2D (confeti, burbujas, migas, zzz...) ====================== */
const fx = $('#fx'), fctx = fx.getContext('2d');
let fdpr = 1;
function ajustarFx() { fdpr = Math.min((window.devicePixelRatio || 1) * ESC.k, 2.2); fx.width = Math.round(cont.clientWidth * fdpr); fx.height = Math.round(cont.clientHeight * fdpr); }
new ResizeObserver(ajustarFx).observe(cont);
const parts = [];
const push = (o) => { if (parts.length < 450) parts.push(o); };
const COL = ['#ff7fb7', '#ffd23f', '#5bbdf5', '#7fe29a', '#c4b0ff', '#ff9a62'];
function confeti(x, y, n = 30, fuerza = 1) {
  for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(180, 520) * fuerza; push({ k: 'rect', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, rot: rnd(0, 6), vr: rnd(-12, 12), c: pick(COL), w: rnd(6, 11), h: rnd(4, 7), life: rnd(1.4, 2.4), max: 2.4 }); }
}
function lluviaConfeti(n = 40) { const w = cont.clientWidth; for (let i = 0; i < n; i++) push({ k: 'rect', x: rnd(0, w), y: rnd(-80, -10), vx: rnd(-40, 40), vy: rnd(80, 220), g: 120, rot: rnd(0, 6), vr: rnd(-8, 8), c: pick(COL), w: rnd(6, 11), h: rnd(4, 7), life: rnd(2.5, 4), max: 4 }); }
function migas(x, y, n = 5) { for (let i = 0; i < n; i++) push({ k: 'circ', x: x + rnd(-14, 14), y, vx: rnd(-110, 110), vy: rnd(-200, -40), g: 800, r: rnd(2.5, 5), c: pick(['#e8b36a', '#f2c98a', '#d99a55', '#ffd9a8']), life: rnd(0.5, 0.9), max: 0.9 }); }
function burbujas(x, y, n = 3, r0 = 8) { for (let i = 0; i < n; i++) push({ k: 'bub', x: x + rnd(-16, 16), y: y + rnd(-12, 12), vx: rnd(-20, 20), vy: rnd(-60, -20), r: rnd(r0 * 0.6, r0 * 1.6), ph: rnd(0, 6), life: rnd(0.9, 1.7), max: 1.7 }); }
function reventar(x, y, r) { // la burbuja no desaparece: revienta en un aro y unas gotitas
  push({ k: 'aro', x, y, r: r * 0.8, vr: r * 9, c: 'rgba(255,255,255,', life: 0.18, max: 0.18 });
  for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28); push({ k: 'circ', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * rnd(40, 90), vy: Math.sin(a) * rnd(40, 90) - 20, g: 500, r: rnd(1, 2), c: '#ffffff', life: 0.3, max: 0.3 }); }
}
function textoFx(x, y, t, c = '#fff', s = 24) { push({ k: 'txt', x, y, vx: rnd(-10, 10), vy: -46, t: tr(t), c, s, life: 1.25, max: 1.25, ph: rnd(0, 6) }); }
function nubecitas(x, y, n = 6, dir = 1) { for (let i = 0; i < n; i++) push({ k: 'nube', x, y, vx: dir * rnd(40, 140), vy: rnd(-50, 20), r: rnd(5, 10), life: rnd(0.5, 0.8), max: 0.8 }); }
function orbitar(x, y, n = 3, r = 34) { for (let i = 0; i < n; i++) push({ k: 'orbita', x, y, cx: x, cy: y, ang: (i / n) * 6.28, va: 5.5, rad: r, s: rnd(7, 10), c: pick(['#ffd23f', '#fff3a0', '#ffffff']), life: 1.8, max: 1.8 }); }
function corazones(x, y, n = 3) { for (let i = 0; i < n; i++) push({ k: 'cor', x: x + rnd(-22, 22), y, vx: rnd(-25, 25), vy: rnd(-110, -60), s: rnd(10, 17), ph: rnd(0, 6), life: rnd(1, 1.5), max: 1.5 }); }
function chispas(x, y, n = 6, spread = 60) { for (let i = 0; i < n; i++) push({ k: 'est', x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-20, 20), vy: rnd(-90, -20), s: rnd(6, 13), rot: rnd(0, 3), vr: rnd(-3, 3), c: pick(['#fff3a0', '#ffffff', '#ffd23f', '#ffc0ec']), life: rnd(0.7, 1.3), max: 1.3 }); }
function zzz(x, y) { push({ k: 'z', x, y, vx: rnd(10, 26), vy: -rnd(26, 40), s: rnd(18, 28), life: 2.6, max: 2.6, ph: rnd(0, 6) }); }
function gotas(x0, x1, y, n = 4) { for (let i = 0; i < n; i++) push({ k: 'gota', x: rnd(x0, x1), y, vy: rnd(500, 750), len: rnd(14, 26), life: 0.9, max: 0.9, yMax: 0 }); }
const COL_VUELO = { plata: ['#d9dee8', '#7f8aa3'], oro: ['#ffc933', '#e39a0b'], rayos: ['#4ea8ff', '#2273d4'], rayos_premium: ['#a46bff', '#6a2fd0'] };
function volar(x, y, n = 6, k = 'plata') {
  const el = $(`.panel.on .mon[data-k="${k}"]`) || $(`#chip-${k}`); if (!el) return;
  const r = el.getBoundingClientRect(), c = cont.getBoundingClientRect(), [c1, c2] = COL_VUELO[k] || COL_VUELO.plata;
  const tx = (r.left - c.left) / ESC.k + 24, ty = (r.top - c.top) / ESC.k + 22;
  for (let i = 0; i < n; i++) push({ k: 'vuelo', x, y, x0: x, y0: y, tx, ty, t: -i * 0.07, dur: 0.85, cx: rnd(-90, 90), cy: rnd(-120, -40), life: 5, max: 5, el, c1, c2 });
}
const espuma = []; let espumaA = 1;
function dibujarCorazon(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.fill(); }
function dibujarEstrella(g, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.3 : s; const a = (i / 8) * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
function fxUpdate(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (p.k === 'vuelo') { p.t += dt; if (p.t >= p.dur) { parts.splice(i, 1); const ch = p.el; if (ch) { ch.classList.remove('rebota'); void ch.offsetWidth; ch.classList.add('rebota'); } sfx('moneda'); } else if (p.t > 0) { const u = p.t / p.dur, e = u * u * (3 - 2 * u); p.x = lerp(p.x0, p.tx, e) + p.cx * Math.sin(u * Math.PI); p.y = lerp(p.y0, p.ty, e) + p.cy * Math.sin(u * Math.PI); } continue; }
    p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); if (p.k === 'bub') reventar(p.x + Math.sin(p.ph) * 4, p.y, p.r); continue; }
    if (p.k === 'orbita') { p.ang += p.va * dt; p.x = p.cx + Math.cos(p.ang) * p.rad; p.y = p.cy + Math.sin(p.ang) * p.rad * 0.32; continue; }
    if (p.k === 'brillo') { p.t += dt; continue; }
    if (p.k === 'aro') { p.r += p.vr * dt; continue; }
    if (p.g) p.vy += p.g * dt;
    if (p.vx !== undefined) p.x += p.vx * dt;
    if (p.vy !== undefined) p.y += p.vy * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.ph !== undefined) p.ph += dt * 4;
    if (p.k === 'agua' && pegaAgua(p)) { salpicar(p.x, p.y, P && p.y >= P.rect.y1); parts.splice(i, 1); }
  }
}
let fxSucio = true;
function fxDraw() {
  const g = fctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const hay = parts.length || espuma.length;
  if (!hay && !fxSucio) return; // nada que dibujar ni que borrar: no se toca el canvas (borrarlo entero cada cuadro cuesta)
  g.clearRect(0, 0, fx.width, fx.height); fxSucio = !!hay;
  if (!hay) return;
  g.setTransform(fdpr, 0, 0, fdpr, 0, 0);
  if (espuma.length && P) {
    const r = P.rect;
    for (const e of espuma) {
      const x = r.x0 + e.u * r.w, y = r.y0 + e.v * r.h + Math.sin(e.ph) * 0.8, k = e.k < 1 ? 1 + 2.7 * (e.k - 1) ** 3 + 1.7 * (e.k - 1) ** 2 : 1, al = clamp(espumaA * e.a, 0, 1);
      if (al <= 0.01 || k <= 0.01) continue;
      g.globalAlpha = al;
      g.fillStyle = '#bcdcff'; g.beginPath(); for (const [dx, dy, rr] of e.sub) { g.moveTo(x + dx * k + rr * k + 1.6, y + dy * k); g.arc(x + dx * k, y + dy * k, rr * k + 1.6, 0, 7); } g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); for (const [dx, dy, rr] of e.sub) { g.moveTo(x + dx * k + rr * k, y + dy * k); g.arc(x + dx * k, y + dy * k, rr * k, 0, 7); } g.fill();
      g.fillStyle = 'rgba(196,226,255,.75)'; g.beginPath(); for (const [dx, dy, rr] of e.sub) { g.moveTo(x + (dx + rr * 0.3) * k + rr * 0.45 * k, y + (dy + rr * 0.3) * k); g.arc(x + (dx + rr * 0.3) * k, y + (dy + rr * 0.3) * k, rr * 0.45 * k, 0, 7); } g.fill();
      g.fillStyle = '#ffffff'; const [hx, hy, hr] = e.sub[0]; g.beginPath(); g.arc(x + (hx - hr * 0.35) * k, y + (hy - hr * 0.4) * k, hr * 0.26 * k, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,160,220,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(x + e.sub[1][0] * k, y + e.sub[1][1] * k, 2.6 * k, 0, 7); g.stroke();
    }
    g.globalAlpha = 1;
  }
  for (const p of parts) {
    if (p.k === 'vuelo') { if (p.t <= 0) continue; g.fillStyle = p.c1; g.strokeStyle = p.c2; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(p.x - 2, p.y - 2, 3, 0, 7); g.fill(); continue; }
    const a = clamp(p.life / Math.min(p.max, 0.6), 0, 1);
    g.globalAlpha = a;
    if (p.k === 'rect') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    else if (p.k === 'circ') { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    else if (p.k === 'bub') { const r = p.r * (p.life > p.max - 0.15 ? 0.4 + 0.6 * (1 - (p.life - p.max + 0.15) / 0.15) : 1), bx = p.x + Math.sin(p.ph) * 4, w = 1 + Math.sin(p.ph * 1.3) * 0.07;
      g.globalAlpha = Math.max(a, 0.85); g.save(); g.translate(bx, p.y); g.scale(w, 2 - w);
      g.fillStyle = 'rgba(220,240,255,.16)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      g.lineWidth = 1.7; g.strokeStyle = 'rgba(255,150,220,.85)'; g.beginPath(); g.arc(0, 0, r, 2.4, 5.6); g.stroke();
      g.strokeStyle = 'rgba(110,215,255,.95)'; g.beginPath(); g.arc(0, 0, r, 5.6, 8.7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-r * 0.38, -r * 0.4, r * 0.3, r * 0.17, -0.7, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(r * 0.42, r * 0.38, r * 0.1, 0, 7); g.fill(); g.restore(); }
    else if (p.k === 'cor') { g.fillStyle = '#ff6b9a'; dibujarCorazon(g, p.x + Math.sin(p.ph) * 5, p.y, p.s * 0.55); }
    else if (p.k === 'est') { g.fillStyle = p.c; dibujarEstrella(g, p.x, p.y, p.s, p.rot); }
    else if (p.k === 'z') { g.fillStyle = '#fff'; g.strokeStyle = '#8f76e0'; g.lineWidth = 4; g.lineJoin = 'round'; g.font = `800 ${p.s * (1 + (2.6 - p.life) * 0.25)}px "Baloo 2",sans-serif`; g.save(); g.translate(p.x + Math.sin(p.ph) * 6, p.y); g.rotate(-0.2); g.strokeText('Z', 0, 0); g.fillText('Z', 0, 0); g.restore(); }
    else if (p.k === 'agua') { const vx = p.vx * 0.024, vy = p.vy * 0.024; g.lineCap = 'round'; g.strokeStyle = 'rgba(150,212,255,.9)'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - vx, p.y - vy); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - vx * 0.6, p.y - vy * 0.6); g.stroke(); }
    else if (p.k === 'vapor') { const k = 1 - p.life / p.max, rr = p.r * (1 + k * 0.8), gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 0.45 * Math.sin(k * Math.PI); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, rr, 0, 7); g.fill(); }
    else if (p.k === 'nube') { const k = 1 - p.life / p.max; g.globalAlpha = 0.85 * (1 - k); g.fillStyle = '#f4f8ff'; g.beginPath(); g.arc(p.x, p.y, p.r * (1 + k * 1.6), 0, 7); g.fill(); }
    else if (p.k === 'aro') { const k = 1 - p.life / p.max; g.globalAlpha = 1 - k; g.strokeStyle = p.c + '0.9)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * (p.plano || 1), 0, 0, 7); g.stroke(); }
    else if (p.k === 'orbita') { g.globalAlpha = Math.min(1, p.life / 0.4); g.fillStyle = p.c; dibujarEstrella(g, p.x, p.y, p.s * (Math.sin(p.ang) > 0 ? 1 : 0.7), p.ang); }
    else if (p.k === 'brillo') { if (p.t <= 0) continue; const k = clamp(p.t / 0.9, 0, 1), sc = Math.sin(k * Math.PI); g.globalAlpha = sc; g.fillStyle = '#ffffff'; g.save(); g.translate(p.x, p.y); g.rotate(k * 0.8); g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? p.s * 0.18 * sc : p.s * sc; const an = (j / 8) * Math.PI * 2; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } g.closePath(); g.fill(); g.restore(); }
    else if (p.k === 'txt') { const k = 1 - p.life / p.max, sc = k < 0.15 ? 1 + 2.7 * (k / 0.15 - 1) ** 3 + 1.7 * (k / 0.15 - 1) ** 2 : 1; g.globalAlpha = clamp(p.life / 0.35, 0, 1); g.save(); g.translate(p.x + Math.sin(p.ph) * 3, p.y); g.rotate(Math.sin(p.ph * 0.7) * 0.08); g.scale(sc, sc); g.font = `400 ${p.s}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0d2a73'; g.strokeText(p.t, 0, 0); g.fillStyle = p.c; g.fillText(p.t, 0, 0); g.restore(); }
    else if (p.k === 'gota') { g.strokeStyle = 'rgba(120,200,255,.9)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 1, p.y + p.len); g.stroke(); }
    g.globalAlpha = 1;
  }
}


/* ====================== interfaz: utilidades ====================== */
let tabActual = 'casa', bloqueo = false, cineActivo = false;
const rel = (ev) => { const r = cont.getBoundingClientRect(); return [(ev.clientX - r.left) / ESC.k, (ev.clientY - r.top) / ESC.k]; };
const colaToast = []; let toastVivo = false;
function toast(txt, mal = false) {
  if (colaToast.length && colaToast[colaToast.length - 1][0] === txt) return;
  colaToast.push([txt, mal]); if (colaToast.length > 4) colaToast.shift();
  if (!toastVivo) sigToast();
}
function sigToast() {
  const it = colaToast.shift(); if (!it) { toastVivo = false; return; }
  toastVivo = true;
  const box = $('#toasts'), t = document.createElement('div'); t.className = 'toast' + (it[1] ? ' mal' : ''); t.textContent = it[0];
  const enCasa = tabActual === 'casa' && !minijugando; box.classList.toggle('abajo', !enCasa);
  box.style.top = enCasa ? ($('#hud').offsetHeight + 8) + 'px' : ''; box.innerHTML = ''; box.appendChild(t);
  setTimeout(() => { t.remove(); setTimeout(sigToast, 160); }, 2300);
}
let modalP = Promise.resolve();
function modal(html, botones, { cerrarFuera = false } = {}) {
  const real = () => new Promise((res) => {
    const t = $('#tarjeta'), m = $('#modal');
    t.innerHTML = html + `<div class="botones">${botones.map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${b.t}</button>`).join('')}</div>`;
    m.classList.add('on');
    const fin = (i) => { const inp = $('input', t); const v = inp ? inp.value : null; m.classList.remove('on'); m.onclick = null; setTimeout(() => res({ i, valor: v }), 250); };
    $$('button[data-i]', t).forEach((b) => { b.onclick = () => { sfx('boton'); fin(+b.dataset.i); }; });
    m.onclick = cerrarFuera ? (e) => { if (e.target === m) fin(-1); } : null;
    const inp = $('input', t); if (inp) setTimeout(() => { try { inp.focus(); inp.select(); } catch { /* nada */ } }, 350);
  });
  const p = modalP.then(real);
  modalP = p.catch(() => {});
  return p;
}
let burbujaT = 0, burbujaUlt = 0;
// (Vick habla en portugués de Brasil: sus frases de siempre ya traducidas)
const PT_VICK = { '¡Qué rico!': 'Que delícia...', '¡Mmm, gracias!': 'Hmm, valeu...', '¡Delicioso!': 'Delicioso...', '¡Qué limpio!': 'Que limpinho...', '¡Buen día!': 'Bom dia...',
  'Buenas noches...': 'Boa noite...', '¡Ay, basta!': 'Ai, para...', 'Estoy muy cansado...': 'Tô muito cansado...', 'Te escucho...': 'Tô te ouvindo...', '¡Estoy lleno!': 'Tô cheio...',
  'No me alcanza la Plata': 'Não tenho Prata suficiente...', 'Mmm, me encantan los mimos': 'Hmm, adoro carinho...', '¡Seguí, seguí!': 'Continua, continua...', '¡Hola!': 'E aí... Vick vaciló.', 'Uy, no te escuché bien...': 'Ih, não te ouvi direito...' };
function decir(txt, ms = 2800, sinVoz = false) {
  txt = S && S.mascota && S.mascota.id === 'vick' && PT_VICK[txt] ? PT_VICK[txt] : tr(txt);
  const b = $('#burbuja'); b.textContent = txt; b.classList.add('on');
  if (!sinVoz && Voz && txt && S && S.mascota && !minijugando && !cineActivo) Voz.decir(txt, S.mascota.id); // voz.js: se escucha lo que dice
  clearTimeout(burbujaT); burbujaT = setTimeout(() => b.classList.remove('on'), ms);
  burbujaUlt = performance.now();
}
function posBurbuja() {
  if (!P) return; const b = $('#burbuja'); if (!b.classList.contains('on')) return;
  const w = cont.clientWidth, bw = b.offsetWidth;
  const x = clamp(P.rect.cx, bw / 2 + 8, w - bw / 2 - 8);
  b.style.left = x + 'px'; b.style.top = Math.max(topUI + 40, P.rect.y0 + 8) + 'px';
}

/* ====================== HUD, barra de abajo, paneles ====================== */
const STATS = [['hambre', 'Hambre'], ['alegria', 'Alegría'], ['energia', 'Energía'], ['limpieza', 'Limpieza']];
const TAREAS_ON = true; // pestaña Tareas: 30 misiones por día (misiones.js), algunas en Discord y en Rezona
const TABS = [['casa', 'Casa', 'casa'], ...(TAREAS_ON ? [['tareas', 'Tareas', 'tareas']] : []), ['juegos', 'Juegos', 'juegos'], ['tienda', 'Tienda', 'tienda'], ['album', 'Álbum', 'album'], ['ajustes', 'Ajustes', 'ajustes']];
const ACC = [['comer', 'Comer', 'comer', 'hambre'], ['minijuegos', 'Minijuegos', 'minijuegos', 'alegria'], ['mundo', 'Mundo', 'puerta', null], ['bailar', 'Bailar', 'bailar', null], ['dormir', 'Dormir', 'dormir', 'energia'], ['repetir', 'Repetir', 'repetir', null]];
const SUP = [['regalo', 'Regalo', 'regalo'], ['calendario', 'Calendario', 'calendario'], ['ajustes', 'Ajustes', 'ajustes']];
const DER = [['charla', 'Charla', 'charla'], ['mimos', 'Mimos', 'mimos'], ['banar', 'Bañar', 'banio']];
const MON = [['plata', 'Plata', 'plata', 'Se gana en los juegos'], ['oro', 'Oro', 'oro', 'Se gana peleando en JXMod'], ['rayos', 'Rayos', 'rayo', 'Se ganan completando tareas'], ['rayos_premium', 'Rayos premium', 'rayoPremium', 'Sirven para subir habilidades']];
const PANELES = ['tareas', 'juegos', 'tienda', 'album', 'ajustes', 'habs', 'regalos', 'charla'];
const MITAD = ['tienda', 'habs', 'charla']; // paneles que dejan ver a la mascota arriba
const monMostrada = { plata: 0, oro: 0, rayos: 0, rayos_premium: 0 };
const chipMon = ([k, n, i], idAttr = '', mas = false) => `<button class="chip mon" ${idAttr} data-k="${k}" aria-label="${n}"><span class="mi">${ic(i)}</span><b data-mon="${k}">${monMostrada[k] | 0}</b>${mas ? '<span class="mas" data-mas="1" role="button" aria-label="Conseguir ' + n + '">+</span>' : ''}</button>`;
const chipsMon = () => `<div class="mons mini">${MON.map((m) => chipMon(m)).join('')}</div>`;
const AROS = '<svg class="anillo-f" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/></svg><svg class="anillo" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/></svg>';
function construirUI() {
  $('#splashHuevo').innerHTML = HUEVO_SVG;
  $('#mons').innerHTML = MON.slice(0, 2).map((m) => chipMon(m, `id="chip-${m[0]}"`, true)).join('');
  $('#mons2').innerHTML = MON.slice(2).map((m) => chipMon(m, `id="chip-${m[0]}"`)).join('');
  $('#sup').innerHTML = SUP.map(([k, n, i]) => `<button class="sq bz" data-ir="${k}" aria-label="${n}"><img class="pic" src="ui/iconos3/${i}.png" alt=""><i class="punto">!</i></button>`).join('');
  $('#izq').innerHTML = ACC.map(([k, n, i, st]) => `<button class="acc bz" data-a="${k}" ${k === 'repetir' ? 'id="chatMic" title="Mantené apretado y hablá"' : ''} aria-label="${n}"><img src="ui/iconos3/${i}.png" alt=""><span class="t">${n}</span>${st ? '<i class="ins"></i>' : ''}${k === 'repetir' ? '<svg class="anillo" viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/></svg>' : ''}</button>`).join('');
  $('#derecha').innerHTML = DER.map(([k, n, i]) => `<button class="rd bz" data-d="${k}" aria-label="${n}">${k === 'banar' ? AROS : ''}<img class="pic" src="ui/iconos3/${i}.png" alt=""><i class="punto">!</i></button>`).join('');
  $('#barra').innerHTML = TABS.map(([k, n, i]) => `<button class="tab" data-t="${k}" aria-label="${n}"><img src="ui/iconos3/${i}.png" alt=""><span class="t">${n}</span><i class="punto">!</i></button>`).join('');
  $('#cerrar').innerHTML = ic('cruz');
  $$('#sup .sq').forEach((b) => b.addEventListener('click', () => { sfx('boton'); const k = b.dataset.ir; if (k === 'regalo') regaloRapido(); else if (k === 'calendario') irTab('regalos'); else irTab(k); }));
  $$('#derecha .rd').forEach((b) => b.addEventListener('click', () => { sfx('boton'); const d = b.dataset.d; if (d === 'banar') iniciarBano(); else if (d === 'mimos') mimosBoton(); else irTab(d); }));
  $$('#izq .acc').forEach((b) => { if (b.dataset.a !== 'repetir') b.addEventListener('click', () => { sfx('boton'); ({ comer: alternarBandeja, minijuegos: abrirJuegos, mundo: abrirMundoAbierto, bailar: jugar, dormir })[b.dataset.a](); }); });
  $$('#barra .tab').forEach((b) => b.addEventListener('click', () => { sfx('boton'); const k = b.dataset.t; if (k === 'juegos') abrirJuegos(); else irTab(k); }));
  { // Repetir: mantener apretado y tu JBuddy repite tu voz
    const mic = $('#chatMic');
    mic.addEventListener('pointerdown', (e) => { e.preventDefault(); sfx('boton'); empezarGrabar(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) mic.addEventListener(ev, () => soltarMic());
    mic.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  $('#chipPet').addEventListener('click', () => { sfx('boton'); irTab('habs'); });
  $('#cerrar').addEventListener('click', () => { sfx('boton'); irTab(volverA); });
  document.addEventListener('click', (e) => { // tocar una moneda: qué es / ir a habilidades
    const c = e.target.closest('.mon'); if (!c) return;
    const m = MON.find((x) => x[0] === c.dataset.k); sfx('boton');
    if (e.target.closest('.mas')) { irTab('tienda'); return; }
    if (m[0] === 'rayos_premium') irTab('habs'); else toast(`${m[1]}: ${m[3]}`);
  });
}
function animarMonedas(dt, ya = false) {
  for (const [k] of MON) {
    const v = S[k] | 0;
    if (monMostrada[k] === v) continue;
    if (ya) monMostrada[k] = v; else { monMostrada[k] += (v - monMostrada[k]) * Math.min(1, dt * 7); if (Math.abs(v - monMostrada[k]) < 0.5) monMostrada[k] = v; }
    const t = String(Math.round(monMostrada[k]));
    $$(`[data-mon="${k}"]`).forEach((e) => { if (e.textContent !== t) e.textContent = t; });
  }
}
function pintarHUD() {
  if (!S) return;
  const e = entrada();
  if (e) {
    const nv = nivelActual(), xp = S.xp | 0, rz = RAREZAS[rarezaDe(e.id)];
    $('#petNombre').textContent = e.nombre;
    $('#lvl').textContent = nv;
    $('#petFase').innerHTML = `Fase ${e.fase} · <b style="color:${rz.c}">${rz.n}</b>`;
    $('#xpFill').style.width = (nv >= NIVEL_MAX ? 100 : clamp((xp - xpTotal(nv)) / xpDeNivel(nv), 0, 1) * 100).toFixed(1) + '%';
  }
  animarMonedas(0, true);
  const dorm = !!S.stats.dormido;
  for (const [k, , , st] of ACC) {
    const b = $(`#izq .acc[data-a=${k}]`); if (!b) continue;
    if (st) {
      const v = clamp(S.stats[st], 0, 100);
      const ins = $('.ins', b); ins.textContent = Math.round(v); ins.classList.toggle('bajo', v < 25);
      b.classList.toggle('bajo', v < 25); b.title = STATS.find((x) => x[0] === st)[1] + ': ' + Math.round(v);
    }
    b.classList.toggle('bloq', dorm && k !== 'dormir');
  }
  const bd = $('#izq .acc[data-a=dormir]');
  bd.querySelector('.t').textContent = dorm ? 'Despertar' : 'Dormir'; bd.classList.toggle('sol', dorm);
  const bb = $('#derecha .rd[data-d=banar]'), lv = clamp(S.stats.limpieza, 0, 100);
  bb.style.setProperty('--v', lv.toFixed(0)); bb.classList.toggle('bajo', lv < 25); bb.title = 'Limpieza: ' + Math.round(lv);
  const rl = regaloListo('diario') || regaloListo('semanal');
  const ptT = $('#barra .tab[data-t=tareas] .punto'); if (ptT) ptT.classList.toggle('on', hayTareaLista());
  $('#sup [data-ir=regalo] .punto').classList.toggle('on', rl);
  $('#sup [data-ir=calendario] .punto').classList.toggle('on', rl);
  cont.classList.toggle('dormido', dorm);
}
const PINTORES = () => ({ charla: pintarCharla, tareas: pintarTareas, juegos: pintarJuegos, tienda: pintarTienda, album: pintarAlbum, ajustes: pintarAjustes, habs: pintarHabs, regalos: pintarRegalos });
function repintar() { const f = PINTORES()[tabActual]; if (f) f(); }
let volverA = 'casa';
function irTab(t, forzar = false) {
  if (bloqueo && !forzar) return;
  if (t !== 'casa') { cancelarModo(); }
  volverA = (t === 'album' || t === 'habs') && tabActual === 'ajustes' ? 'ajustes' : 'casa';
  if (t !== tabActual && Voz) Voz.parar(); // cambia de pantalla: se corta la voz
  tabActual = t;
  if (t === 'tareas' && S) EXT.refrescar(20000);
  const f = PINTORES();
  for (const k of PANELES) {
    const p = $('#p-' + k); const on = k === t;
    if (on) { f[k](); p.scrollTop = 0; }
    p.classList.toggle('on', on); p.classList.toggle('mitad', MITAD.includes(k)); p.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  const vistaCasa = t === 'casa';
  cont.classList.toggle('enPanel', !vistaCasa);
  $('#hud').style.opacity = vistaCasa ? 1 : 0;
  $('#hud').style.pointerEvents = vistaCasa ? '' : 'none';
  const ce = $('#cerrar'); ce.classList.toggle('on', !vistaCasa); ce.style.top = MITAD.includes(t) ? `calc(${t === 'charla' ? '46%' : '38%'} - 22px)` : '12px';
  const tabOn = TABS.some((x) => x[0] === t) ? t : 'casa';
  $$('#barra .tab').forEach((b) => b.classList.toggle('on', b.dataset.t === tabOn));
  enMitad = MITAD.includes(t);
  encuadrar();
  if (t === 'tienda') pedirThumbsAdornos();
  actualizarMusica(); // tema de la pantalla (casa, tienda, álbum)
}

/* ====================== charla con tu JBuddy (texto + voz propia) ====================== */
// tono por JBuddy: [con voz propia, con voz base]. Propia 1.0-1.15, base 1.15-1.45 (más agudos arriba, más graves abajo)
const TONO_VOZ = { // la voz propia ya suena como el personaje: sólo un toque más aguda en los tiernos
  morty: [1.04, 1.24], rick: [1.0, 1.15], steven: [1.06, 1.28], hello_kitty: [1.1, 1.42], cinnamoroll: [1.1, 1.4], marshmello: [1.0, 1.2], my_melody: [1.1, 1.43], messi: [1.0, 1.22],
  vick: [1.0, 1.0], mrbeast: [1.0, 1.18], mr_bean: [1.0, 1.26], tung_tung_sahur: [0.96, 1.16], keys: [1.06, 1.3], pusheen: [1.1, 1.44], gato_oiia: [1.14, 1.45], steve_minecraft: [1.0, 1.15], no_signal: [1.0, 1.21],
  astronauta_pelado: [1.0, 1.16], astronauta_serio: [1.0, 1.14], astronauta_colorado: [1.02, 1.2], astronauta_lentes: [1.02, 1.2], astronauta_sonriente: [1.04, 1.24],
};
const chatH = []; // { r: 'u' | 'b', t, err? }
let charlando = false, hablaGen = 0;
function pintarCharla() {
  const p = $('#p-charla'), e = entrada(); if (!p || !e) return;
  if (!p.querySelector('.chatLog')) {
    p.innerHTML = `<div class="caraFondo"></div><img class="robot cara" id="chatCara" src="ui/iconos3/robot.png" alt=""><div class="cab"><h2><span id="chatTit"></span></h2></div><div class="chatLog" id="chatLog"></div><div class="chatSug" id="chatSug"></div><form class="chatIn" id="chatForm" autocomplete="off"><label class="caja"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16.5 4.500a2 2 0 0 1 2.800 0l1.200 1.200a2 2 0 0 1 0 2.800L9 20z" fill="currentColor" opacity=".9"/><path d="M4 20l4-1-3-3z" fill="currentColor"/></svg><input id="chatIn" type="text" maxlength="160" placeholder="Escribile a tu JBuddy" enterkeyhint="send"></label><button class="env bz" type="submit" id="chatBtn" aria-label="Enviar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h15M12 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
    $('#chatForm').addEventListener('submit', (ev) => { ev.preventDefault(); const i = $('#chatIn'); const t = i.value; i.value = ''; enviarCharla(t); });
    $('#chatSug').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { sfx('boton'); enviarCharla(b.textContent); } });
  }
  $('#chatTit').textContent = 'Charla con ' + e.nombre;
  // su ícono navideño hecho con IA (ui/caras/<id>.webp); si no carga, la foto 3D con gorrito
  const ci = $('#chatCara'); ci.onerror = () => { ci.onerror = null; const c3 = caraNavidad(); ci.src = c3 || 'ui/iconos3/robot.png'; };
  ci.src = 'ui/caras/' + e.id + '.webp';
  $('#chatIn').placeholder = 'Escribile a ' + e.nombre;
  $('#chatSug').innerHTML = ['Hola', '¿Cómo estás?', 'Contame un chiste', '¿Qué te gusta?'].map((t) => `<button class="btn chico cielo" type="button">${t}</button>`).join('');
  pintarChatLog();
}
function pintarChatLog(pensando = false) {
  const el = $('#chatLog'); if (!el) return;
  const e = entrada();
  let h = chatH.length ? '' : `<div class="msg b suave">Hola, soy ${esc(e ? e.nombre : 'tu JBuddy')}. Escribime lo que quieras.</div>`;
  h += chatH.map((m) => `<div class="msg ${m.r}${m.err ? ' err' : ''}">${esc(m.t)}</div>`).join('');
  if (pensando) h += '<div class="msg b pensando"><i></i><i></i><i></i></div>';
  el.innerHTML = h; el.scrollTop = el.scrollHeight;
}
async function enviarCharla(texto) {
  texto = String(texto || '').trim().slice(0, 160);
  const e = entrada(); if (!texto || charlando || !e) return;
  if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; }
  charlando = true; $('#chatBtn').disabled = true;
  const h = chatH.filter((m) => !m.err).slice(-8).map((m) => ({ r: m.r, t: m.t }));
  chatH.push({ r: 'u', t: texto }); pintarChatLog(true); sfx('toque');
  if (P) { P.sqv = 2.2; }
  decir('...', 20000);
  let resp = null;
  try {
    const c = new AbortController(), to = setTimeout(() => c.abort(), 25000);
    const r = await fetch('api/charla', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ m: e.id, fase: e.fase, nombre: e.nombre, t: texto, l: idiomaActual(), h, e: { hambre: S.stats.hambre | 0, alegria: S.stats.alegria | 0, energia: S.stats.energia | 0, limpieza: S.stats.limpieza | 0 } }), signal: c.signal });
    clearTimeout(to); resp = await r.json();
  } catch (err) { resp = { error: String(err && err.message || err) }; }
  charlando = false; const bt = $('#chatBtn'); if (bt) bt.disabled = false;
  if (!resp || resp.error || !resp.texto) {
    chatH.push({ r: 'b', t: 'Uy, ahora no te puedo contestar. Probá de nuevo en un ratito.', err: true }); pintarChatLog();
    decir('Uy, no te escuché bien...', 2600); sfx('no'); return;
  }
  const txt = String(resp.texto).trim().slice(0, 400);
  chatH.push({ r: 'b', t: txt }); pintarChatLog();
  evento('hablar'); addStat('alegria', 5); cambio(); pintarHUD();
  await hablarPet(txt);
}
// dice el texto: burbuja sobre la mascota + voz (propia o base) con el tono de cada JBuddy + boca/clip mientras habla
async function hablarPet(txt) {
  const e = entrada(), gen = ++hablaGen; if (!e || !P) return;
  const ms0 = Math.max(3200, txt.length * 70); decir(txt, ms0, true);
  let o = null;
  if (S.ajustes.sonido && S.ajustes.voz !== false && Voz) { try { o = await Voz.vozDe(e.id, txt.slice(0, 220)); } catch (err) { console.warn('[jbuddys] voz', err && err.message); } }
  if (gen !== hablaGen) return;
  let dur = Math.min(8, Math.max(1.6, txt.length * 0.06));
  if (o) dur = Voz.sonar(o, e.id) || dur;
  else if (Voz && Voz.decir(txt, e.id)) { /* sin voz del servidor: habla voz.js */ } else if (S.ajustes.sonido) sfx('toque');
  decir(txt, Math.max(ms0, dur * 1000 + 900), true);
  const pet = P;
  if (pet.clips && (pet.clips.hablar || pet.clips.saludar)) reproducir(pet.clips.hablar ? 'hablar' : 'saludar', { dur: Math.min(dur + 0.3, 8) });
  let k = 0; const iv = setInterval(() => { if (!P || gen !== hablaGen) return; k++; P.abrir = k % 2 === 0; if (k % 3 === 0) P.sqv = -1.6; }, 170);
  await wait(dur * 1000 + 250); clearInterval(iv); if (P) P.abrir = false;
}
/* ====================== lógica del juego ====================== */
const entrada = () => (S ? S.mascota : null);
const EF_TXT = { hambre: 'Hambre', alegria: 'Alegría', energia: 'Energía', limpieza: 'Limpieza' };
const addStat = (k, v) => { S.stats[k] = clamp(S.stats[k] + v, 0, 100); };

// --- paso del tiempo (también con la app cerrada) ---
const TASA_H = { hambre: 4.2, alegria: 7, energia: 5, limpieza: 6 }; // puntos por hora
function tickStats() {
  if (!S) return;
  const now = Date.now(), st = S.stats;
  if (!S.mascota) { st.t = now; return; }
  let dt = (now - st.t) / 1000;
  st.t = now;
  if (dt <= 0) return;
  dt = Math.min(dt, 3 * 86400);
  const fuera = dt > 120, piso = fuera ? 10 : 0, dorm = !!st.dormido, f = dorm ? 0.4 : 1;
  const dec = (k, extra = 1) => { const v = st[k]; if (v <= piso) return; st[k] = Math.max(piso, v - (TASA_H[k] / 3600) * dt * f * extra); };
  dec('hambre'); dec('limpieza'); dec('alegria', st.hambre < 15 ? 2 : 1);
  if (dorm) { st.energia = Math.min(100, st.energia + (fuera ? 0.02 : decoOn('cama') ? 0.5 : 0.28) * dt); if (st.energia >= 100) despertar(true); }
  else dec('energia');
}
const decoOn = (k) => S.casa.tengo.includes(k) && !S.casa.off.includes(k);
let ultimoCartel = 0;
function cartelesNecesidad() {
  if (!P || tabActual !== 'casa' || S.stats.dormido || bloqueo || modo || ocupado()) return;
  if (performance.now() - ultimoCartel < 45000 || performance.now() - burbujaUlt < 6000) return;
  const st = S.stats;
  const peor = [['hambre', 'Tengo hambre...'], ['limpieza', 'Necesito un baño'], ['energia', 'Tengo sueño...'], ['alegria', 'Estoy aburrido']].filter(([k]) => st[k] < 22).sort((a, b) => st[a[0]] - st[b[0]])[0];
  if (peor) { decir(peor[1], 3500); ultimoCartel = performance.now(); }
}

// --- habilidades, nivel y evolución ---
const colaEv = []; let procesando = false;
function subirHab(k) { // 1 rayo premium = +1 punto a la habilidad elegida
  if (!S || !S.mascota || bloqueo || !(k in S.habilidades)) return false;
  if (S.habilidades[k] >= TOPE_HAB) return false;
  if (S.rayos_premium < 1) { toast('Necesitás un rayo premium', true); sfx('no'); return false; }
  const maxAntes = alMaximo();
  S.rayos_premium--; S.habilidades[k]++;
  const fase = faseDeSuma(sumaHab(S.habilidades));
  sfx('toque'); cambio(); pintarHUD();
  if (fase > S.mascota.fase) { colaEv.push({ t: 'evo', fase }); procesarCola(); }
  if (!maxAntes && alMaximo()) { colaEv.push({ t: 'maximo' }); procesarCola(); }
  return true;
}
async function procesarCola() {
  if (procesando) return;
  procesando = true;
  try {
    while (colaEv.length) {
      const ev = colaEv.shift();
      if (ev.t === 'evo') await evolucion(ev.fase);
      else if (ev.t === 'nivel') await subioNivel(ev.desde, ev.nv);
      else if (ev.t === 'maximo') await llegoMaximo();
    }
  } finally { procesando = false; }
  subirCap(true);
}
const anim = (ms, fn) => new Promise((res) => { const t0 = performance.now(); const f = (n) => { const k = clamp((n - t0) / ms, 0, 1); fn(k); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
function setEmisivo(pet, k) { pet.mats.forEach((mt) => { if (mt.emissive) { if (k > 0.001) { mt.emissive.setRGB(1, 1, 1); mt.emissiveIntensity = k; } else { mt.emissive.copy(mt._emi0); mt.emissiveIntensity = mt._emiI0; } } }); }
function mostrarBanner(t1, t2) { const b = $('#banner'); $('b', b).textContent = t1; $('span', b).textContent = t2 || ''; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
async function evolucion(fase) {
  const e = entrada(); if (!e) return;
  if (tabActual !== 'casa') { irTab('casa', true); await wait(500); }
  if (S.stats.dormido) despertar(true);
  cancelarModo();
  bloqueo = true; detenerClip();
  $('#barra').style.transform = 'translateY(130%)'; $('#derecha').style.transform = 'translateX(130%)'; $('#izq').style.transform = 'translateX(-130%)'; $('#hud').style.opacity = 0.25; cerrarBandeja();
  let gl;
  try { gl = await loader.loadAsync(mascota(e.id).fases[fase - 1]); } catch (err) { console.warn('evolución: no cargó', err); gl = null; }
  mostrarBanner('¡Algo está pasando!', e.nombre);
  $('#evo').classList.add('on'); sfx('evo');
  brillo.visible = true; brillo.position.set(0, P.alto * 0.5, 0.0);
  const pet0 = P; let ult = 0;
  await anim(3000, (k) => {
    pet0.spin = 1.5 + k * k * 26;
    const s = 1 + 0.07 * Math.sin(k * 55) * k;
    pet0.root.scale.set(s, s, s);
    setEmisivo(pet0, k * 1.4);
    brillo.material.opacity = k; brillo.scale.setScalar(2.5 + k * 3.5);
    if (performance.now() - ult > 70) { ult = performance.now(); chispas(pet0.rect.cx, pet0.rect.cy, 2, 90 * (1 - k * 0.4)); }
  });
  const fl = $('#flash');
  await anim(260, (k) => { fl.style.opacity = k; });
  sfx('flash');
  // intercambio de modelo en el pico del destello
  e.fase = fase; cambio();
  pet0.spin = 0;
  if (gl) {
    const nuevo = armarPet(gl, pet0.entrada);
    scene.remove(pet0.root); liberar(pet0.root); pet0.mixer.stopAllAction();
    P = nuevo; scene.add(P.root); escalarPet(P);
  } else { pet0.root.rotation.y = 0; pet0.root.scale.setScalar(1); }
  P.root.rotation.y = 0; setEmisivo(P, 1.4);
  brillo.position.set(0, P.alto * 0.5, 0);
  mostrarBanner('¡Evolucionó!', `${e.nombre} llegó a la fase ${fase}`);
  confeti(P.rect.cx, P.rect.cy, 60, 1.3); lluviaConfeti(50);
  await anim(900, (k) => {
    fl.style.opacity = 1 - Math.min(1, k * 2.2);
    const s = k < 0.6 ? lerp(0.35, 1.15, k / 0.6) : lerp(1.15, 1, (k - 0.6) / 0.4);
    P.root.scale.set(s, s, s);
    setEmisivo(P, 1.4 * (1 - k)); brillo.material.opacity = 1 - k;
  });
  setEmisivo(P, 0); brillo.visible = false; P.root.scale.setScalar(1);
  $('#evo').classList.remove('on');
  reproducir('saludar', { dur: 2.6 }); sfx('nivel');
  await wait(2200);
  $('#barra').style.transform = ''; $('#derecha').style.transform = ''; $('#izq').style.transform = ''; $('#hud').style.opacity = 1;
  bloqueo = false; pintarHUD(); pedirFoto(e.id, fase);
}

// --- acciones ---
let modo = null; // 'comer' | 'banar' | null
let ultimoBaile = '';
function cerrarBandeja() { $('#bandeja').classList.remove('on'); const b = $('#izq .acc[data-a=comer]'); if (b) b.classList.remove('on'); if (modo === 'comer') modo = null; }
function cancelarModo() {
  cerrarBandeja();
  if (modo === 'banar' || banoEtapa) finBano(true);
  modo = null;
}
function alternarBandeja() {
  if (bloqueo || S.stats.dormido) return;
  if (modo === 'banar') finBano(true);
  if ($('#bandeja').classList.contains('on')) return cerrarBandeja();
  modo = 'comer'; pintarBandeja();
  $('#bandeja').classList.add('on'); $('#izq .acc[data-a=comer]').classList.add('on');
}
function pintarBandeja() {
  const b = $('#bandeja'), sc = b.scrollLeft;
  b.innerHTML = `<div class="ayuda">Arrastrá la comida hasta su boca</div>` + IDS_COMIDA.map((k) => { const c = COMIDAS[k]; return `<div class="comida ${S.plata >= c.precio ? '' : 'no'}" data-id="${k}" title="${c.n}">${iconoHtml(k)}<small>${c.n}</small><span class="pr">${ic('plata')}${c.precio}</span></div>`; }).join('');
  b.scrollLeft = sc;
  $$('#bandeja .comida').forEach((el) => el.addEventListener('pointerdown', (e) => iniciarArrastreComida(el.dataset.id, el, e)));
}
$('#bandeja').addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $('#bandeja').scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
// la comida se ve en 3D (escena) mientras la arrastrás; cerca de la boca se acerca sola y la boca se abre
const _rc = new THREE.Raycaster(), _nd = new THREE.Vector2(), _plz = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), _hit = new THREE.Vector3();
const zComida = () => P.root.position.z + P.ancho * 0.4;
function mundoDe(x, y) { _nd.set((x / cont.clientWidth) * 2 - 1, -(y / cont.clientHeight) * 2 + 1); _rc.setFromCamera(_nd, camera); _plz.constant = -zComida(); return _rc.ray.intersectPlane(_plz, _hit) ? _hit.clone() : null; }
const comida3d = { obj: null, id: '', activa: false };
function quitarComida3d() { const o = comida3d.obj; if (o) { scene.remove(o); liberar(o); } comida3d.obj = null; comida3d.activa = false; }
function iniciarArrastreComida(id, el, e) {
  if (bloqueo || S.stats.dormido || !P || comida3d.activa) return;
  const c = COMIDAS[id];
  if (S.plata < c.precio) { toast(`Te falta Plata para ${c.n.toLowerCase()}`, true); sfx('no'); return; }
  const [x0, y0] = rel(e), mouse = e.pointerType === 'mouse';
  let modoG = null, last = [x0, y0], g = null, sc0 = $('#bandeja').scrollLeft, pt = [x0, y0 - 46];
  try { el.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
  const poner = (x, y) => { pt = [x, y]; if (g) { g.style.left = x + 'px'; g.style.top = y + 'px'; } };
  const empezar = async () => {
    modoG = 'comida'; comida3d.activa = true; comida3d.id = id; el.classList.add('arrastrando'); sfx('pop');
    g = document.createElement('div'); g.className = 'fantasma'; g.innerHTML = iconoHtml(id); cont.appendChild(g); poner(last[0], last[1] - 46);
    const o = await modelo3D(id, 0.34);
    if (!comida3d.activa || comida3d.id !== id) return;
    comida3d.obj = conEnv(o); scene.add(o); if (g) g.style.opacity = 0; colocar(false);
  };
  const colocar = (suave) => {
    const o = comida3d.obj; if (!o || !P) return;
    const [bx, by] = bocaPos(), d = Math.hypot(pt[0] - bx, pt[1] - by), cerca = d < 80;
    let w = mundoDe(pt[0], pt[1]); if (!w) return;
    if (cerca) { const wb = mundoDe(bx, by); if (wb) w.lerp(wb, 1 - d / 110); }
    o.position.copy(w);
    if (P) P.abrir = cerca;
  };
  const mv = (ev) => {
    const [x, y] = rel(ev), dx = x - x0, dy = y - y0; last = [x, y];
    if (!modoG) {
      if (Math.hypot(dx, dy) < 7) return;
      if (!mouse && Math.abs(dx) > Math.abs(dy) * 1.1 && dy > -10) modoG = 'scroll'; else empezar();
    }
    if (modoG === 'scroll') { $('#bandeja').scrollLeft = sc0 - dx; return; }
    if (modoG === 'comida') { poner(x, y - 46); colocar(); }
  };
  const fin = async (ev) => {
    el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', fin); el.removeEventListener('pointercancel', fin);
    el.classList.remove('arrastrando');
    if (modoG === 'scroll') return;
    if (modoG === null) { // un toque: la comida vuela sola hasta la boca
      if (ev.type !== 'pointerup') return;
      comida3d.activa = true; comida3d.id = id; const o = await modelo3D(id, 0.34); comida3d.obj = conEnv(o); scene.add(o);
      const [bx, by] = bocaPos(), m1 = mundoDe(bx, by), m0 = mundoDe(x0, y0 - 40);
      if (m0) o.position.copy(m0); sfx('pop');
      await anim(300, (k) => { if (m0 && m1) { o.position.lerpVectors(m0, m1, k); o.position.y += Math.sin(k * Math.PI) * 0.35; } });
      return comerAnim(id);
    }
    const [x, y] = rel(ev), [bx, by] = bocaPos();
    const dentro = ev.type === 'pointerup' && (Math.hypot(x - bx, y - 46 - by) < Math.max(80, P.rect.w * 0.32) || sobrePet(x, y - 46, 6));
    if (g) { g.remove(); g = null; }
    if (dentro) return comerAnim(id);
    if (P) P.abrir = false;
    const o = comida3d.obj; if (o) { const s0 = o.scale.x; await anim(220, (k) => o.scale.setScalar(s0 * (1 - k))); } quitarComida3d();
  };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
}
// la mascota come: la comida entra a la boca, 3 mordiscos (rebote, migas, sonido) y el hambre sube de a poco
async function comerAnim(id) {
  const c = COMIDAS[id], o = comida3d.obj; if (!c || !P || !o) { quitarComida3d(); return; }
  const soloHambre = Object.keys(c.ef).every((k) => k === 'hambre');
  if ((soloHambre && S.stats.hambre >= 97) || S.plata < c.precio) {
    P.abrir = false; decir(S.plata < c.precio ? 'No me alcanza la Plata' : '¡Estoy lleno!'); sfx('no'); P.wig = 0.12;
    const s0 = o.scale.x; await anim(220, (k) => o.scale.setScalar(s0 * (1 - k))); quitarComida3d(); return;
  }
  S.plata -= c.precio; pintarHUD(); pintarBandeja();
  const [bx, by] = bocaPos(), wb = mundoDe(bx, by + 4);
  if (wb) { const w0 = o.position.clone(); await anim(240, (k) => { o.position.lerpVectors(w0, wb, k); }); }
  P.abrir = true; reproducir('hablar', { dur: 2.4 });
  const partes = 3;
  for (let i = 0; i < partes; i++) {
    await wait(380);
    if (!P) break;
    const s1 = o.scale.x * (i === partes - 1 ? 0.05 : 0.6), s0 = o.scale.x;
    P.sqv = -3.2; P.abrir = i % 2 === 0; sfx('chomp');
    const [mx, my] = bocaPos(); migas(mx, my + 10, 6);
    for (const k in c.ef) addStat(k, c.ef[k] / partes);
    pintarHUD();
    await anim(120, (k) => o.scale.setScalar(lerp(s0, s1, k)));
  }
  quitarComida3d(); if (P) { P.abrir = false; P.sqv = 2.4; }
  const [mx, my] = bocaPos(); corazones(mx, my - 30, 4); chispas(mx, my - 20, 4, 50); decir(pick(['¡Qué rico!', '¡Mmm, gracias!', '¡Delicioso!']), 1800);
  evento('comer'); cambio(); pintarHUD();
  setTimeout(() => { if (P && !P.gesto && !S.stats.dormido) gesto(Math.random() < 0.5 ? 'gelatina' : 'orgullo'); }, 500);
}
async function jugar() {
  if (bloqueo || S.stats.dormido || !P) return;
  cerrarBandeja(); if (modo === 'banar') finBano(true);
  if (ocupado() && P.act.nombre !== 'saludar') return;
  if (S.stats.energia < 8) { decir('Estoy muy cansado...'); sfx('no'); return; }
  const lista = P.bailes; if (!lista.length) return;
  let n; do { n = pick(lista); } while (n === ultimoBaile && lista.length > 1);
  ultimoBaile = n;
  const cd = P.clips[n].duration;
  const total = cd >= 4.5 ? Math.min(cd, 8) : Math.ceil(4.5 / cd) * cd;
  addStat('alegria', 22); addStat('energia', -6); addStat('hambre', -4);
  sfx('baile'); pintarHUD();
  const iv = setInterval(() => { if (!P) return; confeti(P.rect.cx + rnd(-60, 60), P.rect.y0 + P.rect.h * 0.3, 10); corazones(P.rect.cx, P.rect.cy, 1); }, 380);
  confeti(P.rect.cx, P.rect.cy, 40, 1.2); sfx('nivel');
  await reproducir(n, { dur: total, fade: 0.3 });
  clearInterval(iv);
  evento('bailar'); cambio(); pintarHUD();
}
const pokes = [];
function tocarPet(x, y) {
  const n = performance.now();
  pokes.push(n); while (pokes.length && n - pokes[0] > 2500) pokes.shift();
  P.sqv = -4.5; sfx('toque');
  if (pokes.length >= 6) {
    pokes.length = 0; sfx('patada'); decir('¡Ay, basta!'); addStat('alegria', -5); P.wig = 0.1;
    reproducir('patear', { dur: Math.min(P.clips.patear ? P.clips.patear.duration : 1.6, 1.8) });
    chispas(x, y, 6, 40); pintarHUD(); return;
  }
  corazones(x, y - 10, 2);
  if (!ocupado() && !P.gesto) { if (Math.random() < 0.55) gesto(pick(GESTOS_TOQUE.filter((n) => n !== ultGesto))); else reproducir('saludar', { dur: 2.4 }); addStat('alegria', 1.5); pintarHUD(); }
}

// bañar: 1) frotarlo con el jabón (la espuma se pega donde frotás y el jabón se gasta), 2) la ducha baja y la movés con el
// dedo (o sola, si no la tocás) y el agua se lleva la espuma, 3) se sacude el agua y queda brillando.
let banoEtapa = null, bano = null, ducharIv = 0;
const JABON_SVG = `<svg viewBox="0 0 100 84" aria-hidden="true"><defs><linearGradient id="jbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0f0"/><stop offset=".5" stop-color="#ff9fce"/><stop offset="1" stop-color="#f06aa8"/></linearGradient></defs>
<rect x="8" y="34" width="84" height="44" rx="20" fill="#c2427f"/><rect x="8" y="26" width="84" height="44" rx="20" fill="url(#jbg)" stroke="#c2427f" stroke-width="3"/>
<path d="M22 37q16-7 38-5" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8" fill="none"/><circle cx="76" cy="36" r="3" fill="#fff" opacity=".8"/>
<text x="50" y="60" font-family="Lilita One,sans-serif" font-size="19" text-anchor="middle" fill="#d9579a" opacity=".85">JB</text>
<g class="espJ"><g fill="#cfe7ff"><circle cx="30" cy="27" r="12.5"/><circle cx="47" cy="20" r="14.5"/><circle cx="65" cy="25" r="12.5"/><circle cx="79" cy="31" r="9.5"/></g>
<g fill="#fff"><circle cx="30" cy="27" r="11"/><circle cx="47" cy="20" r="13"/><circle cx="65" cy="25" r="11"/><circle cx="79" cy="31" r="8"/></g>
<g fill="#e3f1ff"><circle cx="34" cy="31" r="5"/><circle cx="52" cy="25" r="6"/><circle cx="68" cy="29" r="5"/></g><g fill="#fff"><circle cx="43" cy="14" r="3"/><circle cx="26" cy="22" r="2.2"/><circle cx="62" cy="19" r="2.4"/></g></g></svg>`;
const DUCHA_SVG = `<div class="tubo"></div><svg class="cabeza" viewBox="0 0 140 92" aria-hidden="true"><defs><linearGradient id="dch" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#cfdcf2"/><stop offset="1" stop-color="#7f93bd"/></linearGradient><linearGradient id="dch2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8ea2c9"/><stop offset=".5" stop-color="#f4f8ff"/><stop offset="1" stop-color="#8ea2c9"/></linearGradient></defs>
<rect x="60" y="0" width="20" height="26" rx="5" fill="url(#dch2)" stroke="#5d72a0" stroke-width="2.5"/><path d="M16 58C16 30 40 20 70 20s54 10 54 38z" fill="url(#dch)" stroke="#5d72a0" stroke-width="3"/>
<path d="M28 44c10-12 26-16 42-16" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".9"/><ellipse cx="70" cy="60" rx="56" ry="11" fill="#5d72a0"/><ellipse cx="70" cy="58" rx="52" ry="8.5" fill="#9fb2d8"/>
<g fill="#3a4f7f">${[-40, -28, -16, -4, 8, 20, 32, 44].map((d) => `<circle cx="${70 + d}" cy="58" r="2.4"/>`).join('')}${[-34, -22, -10, 2, 14, 26, 38].map((d) => `<circle cx="${70 + d}" cy="62.5" r="2"/>`).join('')}</g></svg>`;
function iniciarBano() {
  if (bloqueo || S.stats.dormido || !P) return;
  if (modo === 'banar') return finBano(true);
  cerrarBandeja(); if (ocupado() && P.act.nombre !== 'saludar') return;
  modo = 'banar'; banoEtapa = 'frotar'; bano = { scrub: 0, ult: null, espuma: 0, vx: 0, vy: 0, giro: 0, gasto: 0, risa: 0, amb: 0, ini: 0 };
  espuma.length = 0; espumaA = 1;
  const es = $('#esponja'); es.innerHTML = JABON_SVG; es.style.left = cont.clientWidth * 0.8 + 'px'; es.style.top = (botUI > 0 ? cont.clientHeight - botUI - 70 : 700) + 'px'; es.style.transform = ''; es.style.setProperty('--esp', 0);
  es.classList.remove('on'); void es.offsetWidth; es.classList.add('on');
  mostrarHint('<span class="hb">Frotalo con el jabón</span><span class="medidor"><i style="width:0%"></i></span><br><button class="cancelar" id="cancelBano">Cancelar</button>');
  $('#cancelBano').onclick = () => finBano(true);
  $('#derecha .rd[data-d=banar]').classList.add('on');
}
function mostrarHint(h) { const e = $('#hint'); if (h) { e.innerHTML = h; e.classList.add('on'); } else e.classList.remove('on'); }
const medirBano = (k, txt) => { const m = $('#hint .medidor i'); if (m) m.style.width = (clamp(k, 0, 1) * 100).toFixed(0) + '%'; const t = $('#hint .hb'); if (t && txt) t.textContent = txt; };
// un copo de espuma: 4-6 burbujitas pegadas que se arman en el lugar (crecen con rebote)
function copoEspuma(x, y) {
  const r = P.rect, n = 4 + Math.floor(Math.random() * 3), R = rnd(7, 12), sub = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + rnd(-0.4, 0.4), d = i ? rnd(R * 0.5, R * 0.95) : 0; sub.push([Math.cos(a) * d, Math.sin(a) * d * 0.8, R * rnd(0.55, 0.95)]); }
  espuma.push({ u: clamp((x - r.x0) / r.w + rnd(-0.05, 0.05), 0.03, 0.97), v: clamp((y - r.y0) / r.h + rnd(-0.05, 0.05), 0.03, 0.97), sub, k: 0, ph: rnd(0, 6), lav: 0, vv: 0, a: 1 });
}
(() => {
  const es = $('#esponja'); let arr = false;
  es.addEventListener('pointerdown', (e) => { if (banoEtapa !== 'frotar') return; arr = true; es.setPointerCapture(e.pointerId); bano.ult = rel(e); bano.t = performance.now(); es.classList.add('agarrado'); e.preventDefault(); });
  es.addEventListener('pointermove', (e) => {
    if (!arr || banoEtapa !== 'frotar') return;
    const [x, y] = rel(e), n = performance.now(), dtm = Math.max(8, n - bano.t); bano.t = n;
    es.style.left = x + 'px'; es.style.top = y + 'px';
    const dx = x - bano.ult[0], dy = y - bano.ult[1], d = Math.hypot(dx, dy); bano.ult = [x, y];
    bano.vx += (dx / dtm * 1000 - bano.vx) * 0.35; bano.vy += (dy / dtm * 1000 - bano.vy) * 0.35;
    if (sobrePet(x, y, 0)) {
      bano.scrub += d; bano.espuma += d; bano.gasto = clamp(bano.scrub / 700, 0, 1);
      P.wig = Math.max(P.wig, 0.035); P.sqv += rnd(-0.6, 0.6);
      if (bano.espuma > 20) {
        bano.espuma = 0; burbujas(x, y - 6, 2, 7);
        if (espuma.length < 80) copoEspuma(x, y);
        if (Math.random() < 0.45) sfx('burbuja');
      }
      if (n - bano.risa > 3800 && Math.random() < 0.05) { bano.risa = n; textoFx(P.rect.cx + rnd(-40, 40), P.rect.y0 + 6, pick(['¡Jiji!', '¡Cosquillas!', 'jaja']), '#ffffff', 22); if (!P.gesto && Math.random() < 0.6) gesto('risa'); }
      es.style.setProperty('--esp', bano.gasto.toFixed(2));
      medirBano(bano.gasto, bano.gasto < 0.5 ? 'Frotalo con el jabón' : bano.gasto < 0.85 ? '¡Mucha espuma! Seguí' : '¡Ya casi!');
      if (bano.scrub >= 700) { arr = false; es.classList.remove('agarrado'); enjuagar(); }
    } else if (d > 6 && Math.random() < 0.15) burbujas(x, y, 1, 6);
  });
  const fin = () => { arr = false; es.classList.remove('agarrado'); };
  es.addEventListener('pointerup', fin); es.addEventListener('pointercancel', fin);
  // la ducha se mueve con el dedo (tocando en cualquier lado de la casa)
  let dArr = null;
  const tomar = (e) => { if (banoEtapa !== 'enjuagar' || !bano) return false; dArr = e.pointerId; bano.dx = rel(e)[0]; bano.toque = performance.now(); return true; };
  $('#ducha').addEventListener('pointerdown', (e) => { if (tomar(e)) { try { $('#ducha').setPointerCapture(e.pointerId); } catch {} e.preventDefault(); } });
  canvas.addEventListener('pointerdown', (e) => { if (tomar(e)) { try { canvas.setPointerCapture(e.pointerId); } catch {} } }, true);
  const mover = (e) => { if (dArr !== e.pointerId || !bano) return; bano.dx = rel(e)[0]; bano.toque = performance.now(); };
  $('#ducha').addEventListener('pointermove', mover); canvas.addEventListener('pointermove', mover);
  const soltar = (e) => { if (dArr === e.pointerId) dArr = null; };
  for (const el of [$('#ducha'), canvas]) { el.addEventListener('pointerup', soltar); el.addEventListener('pointercancel', soltar); }
})();
// cada cuadro del baño: el jabón se inclina y se aplasta según cómo lo movés (y vuelve con resorte), la ducha se balancea,
// el agua cae en chorritos, salpica donde pega y se lleva la espuma
function animarBano(dt, t) {
  if (!bano || !P) return;
  const es = $('#esponja');
  if (banoEtapa === 'frotar') {
    bano.vx *= 1 - Math.min(1, dt * 7); bano.vy *= 1 - Math.min(1, dt * 7);
    const sp = Math.hypot(bano.vx, bano.vy), st = clamp(sp / 2600, 0, 0.2), ang = clamp(bano.vx / 2200, -0.45, 0.45);
    bano.giro += (ang - bano.giro) * Math.min(1, dt * 12);
    const tam = 1 - bano.gasto * 0.2, mov = Math.atan2(bano.vy, bano.vx);
    es.style.transform = `rotate(${(bano.giro).toFixed(3)}rad) rotate(${mov.toFixed(3)}rad) scale(${(tam * (1 + st)).toFixed(3)},${(tam * (1 - st * 0.8)).toFixed(3)}) rotate(${(-mov).toFixed(3)}rad)`;
    bano.amb -= dt; if (bano.amb <= 0 && espuma.length > 6) { bano.amb = rnd(0.25, 0.5); const r = P.rect; burbujas(r.cx + rnd(-r.w * 0.4, r.w * 0.4), r.y0 + r.h * rnd(0.2, 0.7), 1, rnd(6, 12)); }
  }
  for (const e of espuma) { e.k = Math.min(1, e.k + dt * 3.2); e.ph += dt * 2.2; }
  if (banoEtapa !== 'enjuagar' || !bano.duchaOn) return;
  // —— la ducha ——
  const r = P.rect, du = $('#ducha');
  if (performance.now() - (bano.toque || 0) > 1400) bano.dx = r.cx + Math.sin(t * 1.7) * r.w * 0.42; // sola, de lado a lado
  const x0 = bano.hx; bano.hx += (clamp(bano.dx, r.x0 - 20, r.x1 + 20) - bano.hx) * Math.min(1, dt * 9);
  const v = (bano.hx - x0) / Math.max(dt, 0.001); bano.av += (-(bano.ang) * 60 - v * 0.0035 * 60 - bano.av * 7) * dt; bano.ang += bano.av * dt; bano.ang = clamp(bano.ang, -0.5, 0.5);
  du.style.left = bano.hx + 'px'; du.style.setProperty('--ang', bano.ang.toFixed(3) + 'rad');
  const hy = bano.hy + 50, ancho = 44;
  bano.gota -= dt;
  while (bano.gota <= 0) {
    bano.gota += 0.012;
    const off = rnd(-ancho, ancho), sx = bano.hx + off * Math.cos(bano.ang) - 6 * Math.sin(bano.ang), sy = hy + off * Math.sin(bano.ang);
    push({ k: 'agua', x: sx, y: sy, vx: -Math.sin(bano.ang) * 520 + rnd(-25, 25), vy: Math.cos(bano.ang) * 520 + rnd(0, 120), g: 900, life: 1.4, max: 1.4, len: rnd(10, 18) });
  }
  bano.vap -= dt; if (bano.vap <= 0) { bano.vap = 0.18; push({ k: 'vapor', x: rnd(r.x0, r.x1), y: r.y1 - rnd(0, r.h * 0.6), vx: rnd(-12, 12), vy: rnd(-30, -14), r: rnd(16, 30), life: 2.2, max: 2.2 }); }
  // la espuma bajo el chorro se derrite y resbala
  let quedan = 0;
  for (let i = espuma.length - 1; i >= 0; i--) {
    const e = espuma[i], ex = r.x0 + e.u * r.w, ey = r.y0 + e.v * r.h, cx = bano.hx - Math.tan(bano.ang) * (ey - hy);
    if (Math.abs(ex - cx) < ancho + 14) e.lav = Math.min(1.6, e.lav + dt * 2.2);
    if (e.lav > 0) {
      e.vv += dt * 0.5 * e.lav; e.v += e.vv * dt; e.a -= dt * 0.55 * e.lav;
      if (Math.random() < dt * 6 * e.lav) push({ k: 'circ', x: ex + rnd(-8, 8), y: ey + 6, vx: rnd(-20, 20), vy: rnd(20, 80), g: 700, r: rnd(2, 4), c: '#ffffff', life: 0.6, max: 0.6 });
      if (e.a <= 0 || e.v > 1.05) { espuma.splice(i, 1); burbujas(ex, ey, 1, 5); continue; }
    }
    quedan++;
  }
  const hecho = 1 - quedan / Math.max(1, bano.ini);
  medirBano(hecho, hecho < 0.6 ? 'Mové la ducha con el dedo' : '¡Ya casi está limpito!');
  if ((quedan === 0 || performance.now() - bano.tDucha > 11000) && !bano.fin) { bano.fin = true; terminarDucha(); }
}
// dónde pega el agua: arriba del JBuddy (una cúpula) o en el piso
function pegaAgua(p) {
  if (!P) return false;
  const r = P.rect, dx = (p.x - r.cx) / (r.w * 0.46);
  const techo = Math.abs(dx) < 1 ? r.y0 + r.h * 0.05 + dx * dx * r.h * 0.22 : Infinity;
  if (p.y >= techo && p.y < techo + 40 && Math.random() < 0.55) return true;
  return p.y >= r.y1 + 4;
}
function salpicar(x, y, piso) {
  for (let i = 0; i < (piso ? 3 : 2); i++) push({ k: 'circ', x, y, vx: rnd(-130, 130), vy: rnd(-200, -60), g: 900, r: rnd(1.6, 3.2), c: pick(['#bfe6ff', '#e8f6ff', '#9fd6ff']), life: 0.45, max: 0.45 });
  if (piso && Math.random() < 0.3) push({ k: 'aro', x, y, r: 3, vr: 60, plano: 0.3, c: 'rgba(170,220,255,', life: 0.4, max: 0.4 });
}
async function enjuagar() {
  if (banoEtapa !== 'frotar' || !bano) return;
  banoEtapa = 'enjuagar';
  const es = $('#esponja'); es.classList.add('vuela'); setTimeout(() => es.classList.remove('on', 'vuela'), 380);
  if (!espuma.length) for (let i = 0; i < 24; i++) copoEspuma(rnd(P.rect.x0 + 20, P.rect.x1 - 20), rnd(P.rect.y0 + 20, P.rect.y1 - 20));
  bano.ini = espuma.length;
  mostrarHint('<span class="hb">¡A enjuagar!</span><span class="medidor agua"><i style="width:0%"></i></span><br><button class="cancelar" id="cancelBano">Cancelar</button>');
  $('#cancelBano').onclick = () => finBano(true);
  const du = $('#ducha'), r = P.rect;
  bano.hx = bano.dx = r.cx; bano.hy = Math.max(topUI + 10, r.y0 - 170); bano.ang = 0; bano.av = 0; bano.gota = 0; bano.vap = 0; bano.toque = 0;
  du.innerHTML = DUCHA_SVG; du.style.left = bano.hx + 'px'; du.style.top = bano.hy + 'px'; du.style.setProperty('--ang', '0rad');
  du.classList.remove('on'); void du.offsetWidth; du.classList.add('on'); sfx('agua');
  await wait(650); if (banoEtapa !== 'enjuagar') return;
  bano.duchaOn = true; bano.tDucha = performance.now(); du.classList.add('moja');
  ducharIv = setInterval(() => { if (Math.random() < 0.5) sfx('agua'); if (P && Math.random() < 0.3) P.wig = Math.max(P.wig, 0.04); }, 260);
}
async function terminarDucha() {
  clearInterval(ducharIv); ducharIv = 0; bano.duchaOn = false;
  const du = $('#ducha'); du.classList.remove('moja'); await wait(250); du.classList.remove('on');
  espuma.length = 0; espumaA = 1; mostrarHint('');
  // se sacude como un perrito y después queda brillando
  if (P) { gesto('sacudirse'); textoFx(P.rect.cx, P.rect.y0 - 4, '¡Brrr!', '#bfe6ff', 26); }
  await wait(1250); if (!P || banoEtapa !== 'enjuagar') return;
  addStat('limpieza', 55); addStat('alegria', 6);
  sfx('nivel'); chispas(P.rect.cx, P.rect.cy, 18, 95); corazones(P.rect.cx, P.rect.y0 + 30, 4);
  for (let i = 0; i < 6; i++) push({ k: 'brillo', x: rnd(P.rect.x0 + 10, P.rect.x1 - 10), y: rnd(P.rect.y0 + 10, P.rect.y1 - 20), s: rnd(8, 15), t: -i * 0.12, life: 1.3 + i * 0.12, max: 1.3 + i * 0.12 });
  P.wig = 0.12; reproducir('saludar', { dur: 2 });
  decir('¡Qué limpio!');
  banoEtapa = null; modo = null; bano = null;
  $('#derecha .rd[data-d=banar]').classList.remove('on');
  evento('banar'); cambio(); pintarHUD();
}
function finBano(cancel) {
  clearInterval(ducharIv); ducharIv = 0;
  $('#esponja').classList.remove('on', 'agarrado', 'vuela'); $('#ducha').classList.remove('on', 'moja'); mostrarHint('');
  espuma.length = 0; espumaA = 1; banoEtapa = null; bano = null; if (modo === 'banar') modo = null;
  $('#derecha .rd[data-d=banar]').classList.remove('on');
}

// dormir: se apagan las luces, la mascota se acuesta (en su cama si la tenés), salen las Z y la energía sube sola
let zzzT = 0;
function dormir() {
  if (bloqueo || !P) return;
  if (S.stats.dormido) return despertar();
  cancelarModo(); detenerClip();
  S.stats.dormido = true; luzObj = 0; sfx('zzz'); evento('dormir'); actualizarMusica();
  $('#noche').classList.add('on'); $('#despertar').classList.add('on'); cont.classList.add('dormido');
  decir('Buenas noches...', 1800);
  cambio(); pintarHUD();
}
function despertar(silencio = false) {
  if (!S.stats.dormido) return;
  S.stats.dormido = false; luzObj = 1; actualizarMusica();
  $('#noche').classList.remove('on'); $('#despertar').classList.remove('on'); cont.classList.remove('dormido');
  if (!silencio && P) { reproducir('saludar', { dur: 2 }); decir('¡Buen día!', 2000); sfx('toque'); }
  cambio(); pintarHUD();
}

// hablar (micrófono)
let rec = null, micHeld = false, micPidiendo = false;
async function empezarGrabar() {
  if (bloqueo || S.stats.dormido || rec || micPidiendo || !P) return;
  cancelarModo();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { toast('Tu navegador no deja grabar la voz', true); return; }
  micHeld = true; micPidiendo = true;
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
  catch (err) { micPidiendo = false; micHeld = false; toast('No pude usar el micrófono. Revisá el permiso del navegador y probá de nuevo.', true); decir('No te escucho...', 2500); return; }
  micPidiendo = false;
  if (!micHeld) { stream.getTracks().forEach((t) => t.stop()); toast('Mantené apretado el botón mientras hablás'); return; }
  const trozos = [];
  const mr = new MediaRecorder(stream);
  rec = { mr, stream, t0: performance.now(), trozos };
  mr.ondataavailable = (e) => { if (e.data && e.data.size) trozos.push(e.data); };
  mr.onstop = async () => {
    stream.getTracks().forEach((t) => t.stop());
    const dur = (performance.now() - rec.t0) / 1000; rec = null;
    $('#chatMic').classList.remove('grab');
    if (dur < 0.5) { toast('Mantené apretado el botón mientras hablás'); return; }
    try { const buf = await AC().decodeAudioData(await new Blob(trozos, { type: mr.mimeType }).arrayBuffer()); await repetirVoz(buf); }
    catch (err) { console.warn('voz', err); toast('No pude escuchar bien, probá de nuevo', true); }
  };
  mr.start();
  sfx('rec');
  const b = $('#chatMic'); b.classList.add('grab');
  const c = $('#chatMic .anillo circle'); c.style.transition = 'none'; c.style.strokeDashoffset = 150; void c.getBoundingClientRect(); c.style.transition = 'stroke-dashoffset 5s linear'; c.style.strokeDashoffset = 0;
  decir('Te escucho...', 5200);
  rec.timer = setTimeout(() => soltarMic(true), 5000);
}
function soltarMic(forzar) {
  micHeld = false;
  if (rec && rec.mr.state === 'recording') { clearTimeout(rec.timer); try { rec.mr.stop(); } catch { /* nada */ } }
}
async function repetirVoz(buf) {
  const d = buf.getChannelData(0); let mx = 0; for (let i = 0; i < d.length; i += 50) mx = Math.max(mx, Math.abs(d[i]));
  if (mx < 0.012) { decir('No te escuché, ¡hablá más fuerte!'); sfx('no'); return; }
  const a = AC(), src = a.createBufferSource(); src.buffer = buf; src.playbackRate.value = 1.6;
  const g = a.createGain(); g.gain.value = Math.min(3, 0.6 / mx); // normaliza el volumen
  src.connect(g).connect(a.destination);
  const dur = buf.duration / 1.6;
  decir('', 10); $('#burbuja').classList.remove('on');
  await wait(350);
  src.start();
  const iv = setInterval(() => { if (P) { const [x, y] = bocaPos(); chispas(x, y - 40, 1, 40); P.sqv = -1.8; } }, 450);
  evento('hablar'); addStat('alegria', 10); cambio(); pintarHUD();
  await reproducir('hablar', { dur: Math.min(dur + 0.4, 6) });
  clearInterval(iv);
}

/* ====================== misiones ====================== */
// app: se cuentan solas dentro de la app. rezona / discord: "se verifica solo", las marca el bot (S.tareas_verificadas).
// (la lista de las 30 misiones está en misiones.js; el estado de Discord y Rezona lo trae el servidor)
const EXT = crearExt({
  token: () => (S && S.cuenta.token) || '', asegurarCuenta: () => asegurarCuenta(), hoyStr: () => hoyStr(), ic: (n, c) => ic(n, c),
  toast: (t, mal) => toast(t, mal), copiar: copiarTexto, repintar: () => { if (tabActual === 'tareas' && S && !(document.activeElement && document.activeElement.id === 'rz-entrada')) pintarTareas(); else if (S && tabActual !== 'tareas') pintarHUD(); },
});
async function copiarTexto(c) {
  try { await navigator.clipboard.writeText(c); return true; } catch { try { const t = document.createElement('textarea'); t.value = c; t.style.position = 'fixed'; t.style.opacity = 0; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; } }
}
function asegurarTareas() {
  const T0 = S.tareas, hoy = hoyStr();
  if (T0.dia === hoy && T0.lista.length === POOL.length) return false;
  T0.dia = hoy;
  T0.lista = POOL.map((p) => ({ id: p.id, progreso: 0, meta: p.meta, reclamada: false }));
  T0.vcob = {};
  cambio(); return true;
}
const verificada = (id) => EXT.hecha(id) || S.tareas_verificadas.includes(id);
function progresoTarea(t) { const d = defT(t.id); return d && d.auto ? (verificada(t.id) ? t.meta : EXT.progreso(t.id, t.meta)) : t.progreso; }
const tareaLista = (t) => !t.reclamada && progresoTarea(t) >= t.meta;
const hayTareaLista = () => !!S && S.tareas.lista.some(tareaLista);
function darXP(n, tipo) {
  if (!S || !S.mascota || !(n > 0)) return;
  if (tipo && TOPE_XP_EV[tipo]) {
    if (S.xpDia.d !== hoyStr()) S.xpDia = { d: hoyStr() };
    n = Math.min(n, TOPE_XP_EV[tipo] - (S.xpDia[tipo] | 0)); if (n <= 0) return;
    S.xpDia[tipo] = (S.xpDia[tipo] | 0) + n;
  }
  const antes = nivelActual(), maxAntes = alMaximo();
  S.xp = Math.min(xpTotal(NIVEL_MAX), (S.xp | 0) + n);
  const nv = nivelActual();
  if (nv > antes) { colaEv.push({ t: 'nivel', desde: antes, nv }); procesarCola(); }
  if (!maxAntes && alMaximo()) { colaEv.push({ t: 'maximo' }); procesarCola(); }
}
async function subioNivel(desde, nv) {
  const e = entrada(); if (!e) return;
  let plata = 0, prem = 0;
  for (let k = desde + 1; k <= nv; k++) { plata += 10 * k; if (k % 5 === 0) prem++; }
  S.plata += plata; S.rayos_premium += prem; cambio(); pintarHUD();
  mostrarBanner('¡Subió de nivel!', `${e.nombre} ahora es nivel ${nv}`);
  sfx('nivel'); lluviaConfeti(30);
  if (P) { confeti(P.rect.cx, P.rect.cy, 36, 1.1); if (!S.stats.dormido && !bloqueo) reproducir('saludar', { dur: 2.2 }); }
  toast(`+${plata} Plata${prem ? ` y +${prem} rayo premium` : ''}`);
  await wait(1600);
}
async function llegoMaximo() {
  const e = entrada(); if (!e) return;
  sfx('flash'); lluviaConfeti(70);
  const r = await modal(`<div class="estrella-grande">${ic('corona')}</div><h3>¡${esc(e.nombre)} llegó al máximo!</h3><p>Nivel ${NIVEL_MAX} y fase 3. Se destrabó la <b>Galería</b>: ahí podés guardarlo y abrir un huevo nuevo.</p>`, [{ t: 'Ir a la Galería', cls: 'limon' }, { t: 'Después', cls: 'gris2' }]);
  if (r.i === 0) irTab('album');
}
function evento(tipo, n = 1) {
  if (XP_EV[tipo]) darXP(XP_EV[tipo] * n, tipo);
  let hecho = false;
  S.tareas.lista.forEach((t) => { const d = defT(t.id); if (d && d.ev === tipo && !t.reclamada && t.progreso < t.meta) { t.progreso = Math.min(t.meta, t.progreso + n); if (t.progreso >= t.meta) hecho = true; } });
  if (hecho && TAREAS_ON) { toast('¡Tarea lista! Reclamá tus rayos'); sfx('moneda'); }
  cambio(); pintarHUD();
  if (tabActual === 'tareas') pintarTareas();
}
const botonesTarea = (t, i, d) => {
  if (t.reclamada) return `<span class="btn chico gris">${ic('check')}</span>`;
  if (tareaLista(t)) return `<button class="btn chico limon brilla" data-act="reclamar" data-i="${i}">Reclamar</button>`;
  if (d.auto) return d.meta > 1 && progresoTarea(t) > 0 ? `<span style="font:700 14px var(--f-titulo);color:var(--tinta2)">${progresoTarea(t)}/${t.meta}</span>` : `<span class="auto">${ic('candado')}Se verifica solo</span>`;
  return `<span style="font:700 14px var(--f-titulo);color:var(--tinta2)">${t.progreso}/${t.meta}</span>`;
};
function pintarTareas() {
  const p = $('#p-tareas'), sc = p.scrollTop, T0 = S.tareas;
  const hechas = S.tareas_hechas, resto = hechas % 30;
  let h = `<div class="cab"><h2>${ic('misiones')}Tareas</h2>${chipsMon()}</div><p class="sub">Completalas y ganá Rayos</p>`;
  h += `<div class="card rosa premiobar">${ic('rayoPremium', 'gr')}<div style="flex:1"><b>${resto}/30 para 3 rayos premium</b><div class="prog"><i style="width:${(resto / 30) * 100}%"></i></div><small>Tareas hechas en total: ${hechas}</small></div></div>`;
  const grupos = [['app', 'En JBuddys', ''], ['discord', 'En Discord', 'Las marca el bot JBuddyX cuando vinculás tu cuenta.'], ['rezona', 'En Rezona', 'Se miran los datos públicos de tu perfil. Crear juegos da más rayos.']];
  for (const [g, tit, nota] of grupos) {
    h += `<h3 class="sec">${tit}${g === 'discord' ? `<button class="btn chico lila" data-act="discord">${ic('enlace')}Abrir</button>` : ''}</h3>${nota ? `<p class="nota">${nota}</p>` : ''}`;
    if (g === 'discord') h += EXT.htmlDiscord(); else if (g === 'rezona') h += EXT.htmlRezona();
    if (g !== 'app' && EXT.E.error && !EXT.E.cargado) h += `<p class="nota">No pude traer el estado. Revisá la conexión.</p>`;
    h += T0.lista.map((t, i) => {
      const d = defT(t.id); if (!d || d.g !== g) return '';
      const pr = progresoTarea(t), listo = pr >= t.meta;
      return `<div class="card mision ${listo ? 'hecha' : ''} ${t.reclamada ? 'reclamada' : ''}" data-m="${i}"><div class="ic" style="--bg:${d.bg}">${ic(d.ic)}</div><div class="cuerpo"><div class="txt">${d.t}</div>
        <div class="prog"><i style="width:${clamp(pr / t.meta, 0, 1) * 100}%"></i></div>
        <div class="rec"><span>${ic('rayo')}+${d.r} ${d.r === 1 ? 'Rayo' : 'Rayos'}</span></div></div><div class="acc2">${botonesTarea(t, i, d)}</div></div>`;
    }).join('');
  }
  p.innerHTML = h; p.scrollTop = sc;
}
async function reclamar(i, el) {
  const t = S.tareas.lista[i]; if (!t || t.reclamada || !tareaLista(t)) return;
  const d = defT(t.id); t.reclamada = true; if (d.auto) S.tareas.vcob[t.id] = hoyStr();
  const card = el.closest('.mision'); const r = card.getBoundingClientRect(), c = cont.getBoundingClientRect();
  card.classList.add('pop'); volar((r.left - c.left + r.width) / ESC.k - 50, (r.top - c.top) / ESC.k + 30, 5, 'rayos'); sfx('nivel');
  S.rayos += d.r; S.tareas_hechas++; darXP(XP_EV.tarea);
  let extra = '';
  if (S.tareas_hechas % 30 === 0) { S.rayos_premium += RAYOS_POR_30; extra = true; }
  toast(`+${d.r} ${d.r === 1 ? 'Rayo' : 'Rayos'}`);
  cambio();
  await wait(350); pintarTareas(); pintarHUD();
  if (extra) {
    sfx('flash'); lluviaConfeti(60); volar(c.width / 2, c.height * 0.4, 6, 'rayos_premium');
    await modal(`<div class="estrella-grande">${ic('rayoPremium')}</div><h3>¡30 tareas!</h3><p>Ganaste 3 rayos premium para subir habilidades</p><div class="recompensa">${ic('rayoPremium')} +${RAYOS_POR_30}</div>`, [{ t: '¡Genial!', cls: '' }]);
  }
}
const tareaAcc = {
  reclamar: (d, el) => reclamar(+d.i, el),
  ...EXT.acc,
  discord: () => { window.open(DISCORD_URL, '_blank', 'noopener'); },
};
/* ====================== tienda ====================== */
// Casa: paredes, pisos y muebles (Plata). Adornos: se ven puestos sobre la mascota (Plata, Oro o Rayos).
let tiendaCat = 'casa';
const MON_ICO = { plata: 'plata', oro: 'oro', rayos: 'rayo' };
const MON_NOM = { plata: 'Plata', oro: 'Oro', rayos: 'Rayos' };
const precioChip = (n, mon = 'plata') => `<span class="precio">${ic(MON_ICO[mon])}${n}</span>`;
const precioDe = (d) => { const k = Object.keys(d.precio || { rayos: 0 })[0]; return [k, (d.precio || { rayos: 0 })[k]]; };
let adFiltro = 'todo';
const valorAd = (d) => { if (d.exclusivo) return 1e6; const [m, n] = precioDe(d); return n * ({ plata: 1, oro: 25, rayos: 40 }[m] || 1); };
const rarezaAd = (d) => { if (d.exclusivo) return 'legendario'; const [m, n] = precioDe(d); return m === 'rayos' ? 'legendario' : m === 'oro' ? 'epico' : n >= 100 ? 'raro' : 'comun'; };
function pintarTienda(suave = false) {
  const p = $('#p-tienda'), sc = p.scrollTop;
  let h = chipsMon() + `<div class="pills">${[['casa', 'Casa'], ['adornos', 'Adornos']].map(([k, n]) => `<button class="pill ${tiendaCat === k ? 'on' : ''}" data-act="cat" data-v="${k}">${n}</button>`).join('')}</div>`;
  if (tiendaCat === 'casa') {
    h += '<h3 class="sec">Paredes</h3><div class="grid2">' + Object.entries(PAREDES).map(([k, w]) => {
      const id = 'pared_' + k, mia = S.casa.tengo.includes(id), puesta = S.casa.pared === k;
      const btn = mia ? (puesta ? '<button class="btn gris">Puesta</button>' : `<button class="btn cielo" data-act="ponerPared" data-id="${k}">Poner</button>`) : `<button class="btn ${S.plata >= w.precio ? 'menta' : 'gris'}" data-act="comprarPared" data-id="${k}">${precioChip(w.precio)}</button>`;
      return `<div class="item"><div class="dib" style="--bg:#fff"><span class="muestra" style="background:url(${muestra('pared', k)}) center/cover"></span></div><b>${w.n}</b><small>Papel de pared</small>${btn}</div>`;
    }).join('') + '</div><h3 class="sec">Pisos</h3><div class="grid2">' + Object.entries(PISOS).map(([k, w]) => {
      const id = 'piso_' + k, mia = S.casa.tengo.includes(id) || w.precio === 0, puesto = S.casa.piso === k;
      const btn = mia ? (puesto ? '<button class="btn gris">Puesto</button>' : `<button class="btn cielo" data-act="ponerPiso" data-id="${k}">Poner</button>`) : `<button class="btn ${S.plata >= w.precio ? 'menta' : 'gris'}" data-act="comprarPiso" data-id="${k}">${precioChip(w.precio)}</button>`;
      return `<div class="item"><div class="dib" style="--bg:#fff"><span class="muestra" style="background:${w.bg} url(${muestra('piso', k)}) center/cover"></span></div><b>${w.n}</b><small>Piso</small>${btn}</div>`;
    }).join('') + '</div><h3 class="sec">Muebles</h3><div class="grid2">' + Object.entries(DECO).map(([k, d]) => {
      const mia = S.casa.tengo.includes(k), off = S.casa.off.includes(k);
      const btn = mia ? `<button class="btn ${off ? 'cielo' : 'lila'}" data-act="alternarDeco" data-id="${k}">${off ? 'Poner' : 'Sacar'}</button>` : `<button class="btn ${S.plata >= d.precio ? 'menta' : 'gris'}" data-act="comprarDeco" data-id="${k}">${precioChip(d.precio)}</button>`;
      return `<div class="item">${mia ? '<span class="tag">Tuyo</span>' : ''}<div class="dib" style="--bg:${d.bg}">${miniatura(k) ? `<img class="mini" src="${miniatura(k)}" alt="">` : ic(d.ic)}</div><b>${d.n}</b><small>${d.d}</small>${btn}</div>`;
    }).join('') + '</div>';
  } else {
    const FIL = [['todo', 'Todo'], ['meme', 'Memes'], ['cab', 'Cabeza'], ['cara', 'Cara'], ['cuello', 'Cuello'], ['esp', 'Espalda'], ['aura', 'Flotante'], ['mios', 'Míos']];
    h += `<div class="pills adf">${FIL.map(([k, n]) => `<button class="pill ${adFiltro === k ? 'on' : ''}" data-act="adf" data-v="${k}">${n}</button>`).join('')}</div>`;
    const ids = Object.keys(ADORNOS).filter((id) => {
      const d = ADORNOS[id], mio = S.adornos.tiene.includes(id);
      if (d.exclusivo && !mio) return false;
      return adFiltro === 'todo' || (adFiltro === 'meme' ? d.meme : adFiltro === 'mios' ? mio : d.slot === adFiltro);
    }).sort((a, b) => valorAd(ADORNOS[a]) - valorAd(ADORNOS[b]));
    h += `<p class="sub">${ids.length} ${ids.length === 1 ? 'adorno' : 'adornos'} · uno por lugar (cabeza, cara, cuello, espalda y flotante)</p>`;
    h += '<div class="grid3">' + ids.map((id) => {
      const d = ADORNOS[id], tengo = S.adornos.tiene.includes(id), puesto = S.adornos.puestos.includes(id);
      let btn;
      if (tengo) btn = `<button class="btn chico ${puesto ? 'lila' : 'cielo'}" data-act="${puesto ? 'sacarAd' : 'ponerAd'}" data-id="${id}">${puesto ? 'Sacar' : 'Poner'}</button>`;
      else { const [mon, n] = precioDe(d); btn = `<button class="btn chico ${S[mon] >= n ? 'menta' : 'gris'}" data-act="comprarAd" data-id="${id}">${precioChip(n, mon)}</button>`; }
      const img = thumbAd[id];
      return `<div class="item ad ${puesto ? 'puesto' : ''}">${puesto ? '<span class="tag">Puesto</span>' : d.exclusivo ? '<span class="tag raro">Exclusivo</span>' : d.meme ? '<span class="tag meme">Meme</span>' : ''}<div class="dib">${img ? `<img src="${img}" alt="">` : ic('corona')}</div><b>${d.n}</b><small>${SLOTS[d.slot]} · <i style="color:${RAREZAS[rarezaAd(d)].c}">${RAREZAS[rarezaAd(d)].n}</i></small>${btn}</div>`;
    }).join('') + '</div>';
  }
  p.innerHTML = h; p.scrollTop = sc;
}
function pagar(precio, mon = 'plata') {
  if (S[mon] < precio) { toast(`Te faltan ${MON_NOM[mon]}`, true); sfx('no'); return false; }
  S[mon] -= precio; evento('comprar'); return true;
}
const tiendaAcc = {
  adf: (d) => { adFiltro = d.v; sfx('boton'); pintarTienda(); },
  cat: (d) => { tiendaCat = d.v; sfx('boton'); pintarTienda(); $('#p-tienda').scrollTop = 0; if (d.v === 'adornos') pedirThumbsAdornos(); },
  comprarPared: (d) => { const w = PAREDES[d.id]; if (!pagar(w.precio)) return; S.casa.tengo.push('pared_' + d.id); S.casa.pared = d.id; sfx('moneda'); aplicarDeco(); cambio(); pintarTienda(); toast('¡Pared nueva!'); },
  ponerPared: (d) => { S.casa.pared = d.id; sfx('boton'); aplicarDeco(); cambio(); pintarTienda(); },
  comprarPiso: (d) => { const w = PISOS[d.id]; if (!pagar(w.precio)) return; S.casa.tengo.push('piso_' + d.id); S.casa.piso = d.id; sfx('moneda'); aplicarDeco(); cambio(); pintarTienda(); toast('¡Piso nuevo!'); },
  ponerPiso: (d) => { S.casa.piso = d.id; sfx('boton'); aplicarDeco(); cambio(); pintarTienda(); },
  comprarDeco: (d) => { const x = DECO[d.id]; if (!pagar(x.precio)) return; S.casa.tengo.push(d.id); S.casa.off = S.casa.off.filter((k) => k !== d.id); sfx('moneda'); aplicarDeco(); aplicarLuz(luz); cambio(); pintarTienda(); toast(x.n + ' al cuarto'); },
  alternarDeco: (d) => { const i = S.casa.off.indexOf(d.id); if (i >= 0) S.casa.off.splice(i, 1); else S.casa.off.push(d.id); sfx('boton'); aplicarDeco(); aplicarLuz(luz); cambio(); pintarTienda(); },
  comprarAd: (d) => {
    const a = ADORNOS[d.id]; if (!a || S.adornos.tiene.includes(d.id)) return;
    const [mon, n] = precioDe(a); if (!pagar(n, mon)) return;
    S.adornos.tiene.push(d.id); sfx('moneda'); equipar(d.id); pintarHUD(); pintarTienda(); toast(a.n + ' puesto');
    if (P) { chispas(P.rect.cx, P.rect.y0 + P.rect.h * 0.15, 8, 40); P.sqv = -3; }
    if (mon === 'oro') subirYaSiHay();
  },
  ponerAd: (d) => { equipar(d.id); sfx('toque'); pintarTienda(); if (P) P.sqv = -3; },
  sacarAd: (d) => { desequipar(d.id); sfx('boton'); pintarTienda(); },
};
const subirYaSiHay = () => { syncPend = true; subir(); }; // el oro lo lee JXMod: que llegue pronto

/* ====================== habilidades ====================== */
const HAB_ICO = { fuerza: 'fuerza', velocidad: 'velocidad', defensa: 'defensa', energia: 'habEnergia', carisma: 'carisma', suerte: 'suerte' };
const HAB_COL = { fuerza: '#ff7a59', velocidad: '#3fc99a', defensa: '#4ba8e6', energia: '#8bd34a', carisma: '#ff6b9a', suerte: '#5ed17a' };
function pintarHabs() {
  const p = $('#p-habs'), sc = p.scrollTop, e = entrada(); if (!e) return;
  const suma = sumaHab(S.habilidades), fase = faseDeSuma(suma), nv = nivelActual();
  const sig = fase === 1 ? MEJORAS_FASE2 : fase === 2 ? MEJORAS_FASE3 : 0;
  const base = fase === 1 ? 0 : fase === 2 ? MEJORAS_FASE2 : MEJORAS_FASE3;
  let h = `<div class="cab"><h2>${ic('fuerza')}Habilidades</h2>${chipsMon()}</div>`;
  h += `<div class="card rosa resumen"><div class="lvl grande">${nv}</div><div style="flex:1;min-width:0"><b>${esc(e.nombre)} · Nv ${nv}</b><small>Fase ${fase} de 3${sig ? ` · próxima fase: ${suma}/${sig} mejoras` : ' · ¡fase final!'}</small>${sig ? `<div class="prog fase"><i style="width:${clamp((suma - base) / (sig - base), 0, 1) * 100}%"></i></div>` : ''}</div>
    <button class="rp" data-act="irTareas" aria-label="Conseguir rayos premium">${ic('rayoPremium')}<b>${S.rayos_premium}</b></button></div>`;
  h += `<p class="nota">Cada rayo premium sube 1 punto la habilidad que elijas.</p>`;
  h += HABS.map(([k, n]) => {
    const v = S.habilidades[k], puede = S.rayos_premium > 0 && v < TOPE_HAB;
    return `<div class="hab" style="--c:${HAB_COL[k]}"><span class="hi">${ic(HAB_ICO[k])}</span><div class="hb"><div class="hn"><b>${n}</b><span>${v}<small>/100</small></span></div><div class="bar"><i style="width:${Math.max(v > 0 ? 3 : 0, v)}%"></i></div></div><button class="mas ${puede ? '' : 'off'}" data-act="subir" data-k="${k}" aria-label="Subir ${n}">+</button></div>`;
  }).join('');
  p.innerHTML = h; p.scrollTop = sc;
}
const habAcc = {
  subir: (d) => { if (subirHab(d.k)) { pintarHabs(); const f = $(`#p-habs [data-k="${d.k}"]`); if (f) f.closest('.hab').classList.add('pop'); } },
  irTareas: () => irTab('tareas'),
};

/* ====================== regalos: calendario de 7 días + el de la semana ====================== */
// Un regalo por día. Los días 1 a 6 dan Plata o Rayos y el día 7 un adorno que todavía no tengas (el mismo que se ve en el
// calendario desde el día 1). Si faltás un día no se pierde nada: seguís desde donde quedaste. Después del 7 empieza otra
// vuelta con otro adorno. S.regalos: diario (fecha del último), dia (abiertos en esta vuelta, 0–7), vueltas, adCal.
const CAL = [['plata', 50], ['plata', 80], ['rayos', 2], ['plata', 120], ['rayos', 3], ['plata', 200], ['adorno', 1]];
const regaloListo = (t) => !!S && (t === 'diario' ? S.regalos.diario !== hoyStr() : S.regalos.semanal !== semanaStr());
const exclusivosLibres = () => Object.keys(ADORNOS).filter((id) => ADORNOS[id].exclusivo && !S.adornos.tiene.includes(id));
const calHechos = () => { const d = S.regalos.dia || 0; return d >= 7 && regaloListo('diario') ? 0 : d; };
function adornoCal() { // el adorno del día 7 de esta vuelta: fijo hasta que lo abras (los exclusivos y los más valiosos primero)
  const r = S.regalos;
  if (r.adCal && ADORNOS[r.adCal] && !S.adornos.tiene.includes(r.adCal)) return r.adCal;
  const libres = Object.keys(ADORNOS).filter((id) => !S.adornos.tiene.includes(id));
  if (!libres.length) return (r.adCal = '');
  libres.sort((a, b) => valorAd(ADORNOS[b]) - valorAd(ADORNOS[a]));
  const top = libres.slice(0, 14), rng = mulberry(hash('cal' + (r.vueltas || 0) + (S.cuenta.codigo || 'x')));
  return (r.adCal = top[Math.floor(rng() * top.length)]);
}
function thumbUno(id) { // miniatura 3D de un solo adorno (sin esperar a que se armen las ~100 de la tienda)
  if (thumbAd[id]) return thumbAd[id];
  try {
    const d = ADORNOS[id], g = new THREE.Group(), an = [];
    d.build({ h: 1, w: 1, wc: 1, zf: 0.42, H: 2.2, zb: 0.3, R: 0.55 }, g, an); texturizarAdorno(THREE, id, g); for (const a of an) if (a.f) try { a.f(0.6, a.obj); } catch {}
    return (thumbAd[id] = fotoDe(g, { out: 112, rotY: d.slot === 'esp' ? Math.PI : 0.5, rotX: 0.2 }));
  } catch { return ''; }
}
const RAREZA_TXT = { legendario: 'Legendario', epico: 'Épico', raro: 'Raro', comun: 'Común' };
let calRecien = -1, calAbriendo = false, calBarraDe = -1;
function pintarRegalos() {
  const p = $('#p-regalos'), sc = p.scrollTop, listo = regaloListo('diario'), hechos = calHechos(), ad = hechos >= 7 ? (S.regalos.adHecho || '') : adornoCal();
  const luces = Array.from({ length: 13 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
  const copos = Array.from({ length: 16 }, (_, i) => `<b style="--x:${(i * 37 + 11) % 100}%;--d:${5 + (i % 5) * 1.4}s;--r:${-i * 0.9}s;--s:${0.5 + (i % 4) * 0.22}"></b>`).join('');
  const dia = (i) => {
    const [m, n] = CAL[i], est = i < hechos ? 'hecho' : i === hechos ? (listo ? 'hoy' : 'manana') : 'luego';
    const cls = `dia ${est}${i === calRecien ? ' recien' : ''}${i === 6 ? ' d7' : ''}`, act = est === 'hoy' ? 'data-act="calAbrir"' : '';
    const etq = est === 'hoy' ? '<span class="etq">¡Hoy!</span>' : est === 'manana' ? '<span class="etq">Mañana</span>' : '';
    const sello = est === 'hecho' ? `<span class="sello">${ic('check')}</span>` : '';
    if (i < 6) return `<button class="${cls}" ${act} style="--i:${i}"><span class="moño"></span><span class="dn">Día ${i + 1}</span><span class="dic">${ic(m === 'plata' ? 'plata' : 'rayo')}</span><span class="dv">+${n}</span>${etq}${sello}</button>`;
    const d = ad ? ADORNOS[ad] : null, img = ad ? thumbUno(ad) : '';
    const brillos = [0, 1, 2, 3, 4].map((k) => `<em style="--k:${k}">${ic('estrella')}</em>`).join('');
    return `<button class="${cls}" ${act} style="--i:${i}"><span class="sol"></span><span class="moño"></span><span class="dn">Día 7</span>
      <span class="ad7">${img ? `<img src="${img}" alt="">` : ic(ad ? 'regalo' : 'rayo')}${brillos}</span>
      <span class="t7"><b>${d ? d.n : '+10 Rayos'}</b><small>${d ? '¡Un adorno nuevo para tu JBuddy!' : 'Ya tenés todos los adornos'}</small>${d ? `<span class="rz ${rarezaAd(d)}">${RAREZA_TXT[rarezaAd(d)] || ''}</span>` : ''}</span>${etq}${sello}</button>`;
  };
  const pct = (hechos / 7) * 100, de = calBarraDe >= 0 ? calBarraDe : pct;
  const sub = hechos >= 7 && !listo ? '¡Completaste la semana! Mañana arranca otra con un adorno nuevo' : listo ? `Hoy toca el día ${hechos + 1} · si faltás un día no perdés nada` : `¡Ya abriste el de hoy! Volvé mañana por el día ${hechos + 1}`;
  let h = `<div class="cab"><h2>${ic('regalo')}Regalos</h2>${chipsMon()}</div>
  <div class="cal"><div class="cal-nieve">${copos}</div><div class="cal-luces">${luces}</div>
    <div class="cal-tit"><span class="cinta">Calendario de regalos</span><small>${sub}</small></div>
    <div class="cal-barra"><i style="width:${de}%"></i>${CAL.map((_, i) => `<s class="${i < hechos ? 'si' : ''}" style="left:${((i + 1) / 7) * 100}%"></s>`).join('')}</div>
    <div class="cal-grid">${CAL.map((_, i) => dia(i)).join('')}</div></div>`;
  const ok = regaloListo('semanal');
  h += `<div class="card regalo ${ok ? '' : 'listo'}"><div class="rg">${ic('corona')}</div><div style="flex:1"><b>Regalo de la semana</b><small>${ok ? 'Rayos, y a veces un adorno exclusivo' : '¡Ya lo abriste! Volvé el lunes'}</small></div>${ok ? `<button class="btn limon brilla" data-act="regalo" data-t="semanal">Abrir</button>` : `<span class="btn chico gris">${ic('check')}</span>`}</div>`;
  p.innerHTML = h; p.scrollTop = sc;
  if (de !== pct) requestAnimationFrame(() => requestAnimationFrame(() => { const b = $('#p-regalos .cal-barra i'); if (b) b.style.width = pct + '%'; }));
  calRecien = -1; calBarraDe = -1;
}
const enCont = (el) => { const r = el.getBoundingClientRect(), c = cont.getBoundingClientRect(); return [(r.left + r.width / 2 - c.left) / ESC.k, (r.top + r.height / 2 - c.top) / ESC.k]; };
async function abrirCalendario(el) {
  if (calAbriendo || !S || !regaloListo('diario')) return;
  el = el || $('#p-regalos .dia.hoy'); calAbriendo = true;
  try {
    const r = S.regalos; if ((r.dia || 0) >= 7) r.dia = 0;
    const i = r.dia || 0, [m, n] = CAL[i], ad = m === 'adorno' ? adornoCal() : '';
    // 1) expectativa: el paquete tiembla y brilla
    if (el) { el.classList.add('abre'); sfx('pop'); await wait(260); sfx('pop'); await wait(320); }
    // 2) estallido: se abre, confeti y lo que ganaste vuela a tus monedas
    evento('regalo'); r.diario = hoyStr(); r.dia = i + 1; calBarraDe = (i / 7) * 100; calRecien = i;
    let html = '', extra = '', ico = 'regalo', btn = [{ t: '¡Gracias!', cls: '' }];
    if (m === 'plata') { S.plata += n; ico = 'plata'; html = `<div class="recompensa">${ic('plata')} +${n}</div>`; }
    else if (m === 'rayos') { S.rayos += n; ico = 'rayo'; html = `<div class="recompensa">${ic('rayo')} +${n}</div>`; }
    else if (ad) {
      S.adornos.tiene.push(ad); r.vueltas = (r.vueltas || 0) + 1; r.adCal = ''; r.adHecho = ad;
      const img = thumbUno(ad); html = `<p><b>${ADORNOS[ad].n}</b> ya es tuyo</p>`; ico = img ? `<img src="${img}" alt="">` : ic('regalo');
      btn = [{ t: '¡Ponérselo!', cls: 'limon' }, { t: 'Después', cls: 'gris2' }];
    } else { S.rayos += 10; ico = 'rayo'; r.vueltas = (r.vueltas || 0) + 1; r.adHecho = ''; html = `<div class="recompensa">${ic('rayo')} +10</div>`; extra = '<p>¡Ya tenés todos los adornos!</p>'; }
    if (el) {
      el.classList.remove('abre'); el.classList.add('pum');
      const [x, y] = enCont(el); confeti(x, y, 46, 1.1); chispas(x, y, 14, 46);
      if (m === 'plata' || m === 'rayos') volar(x, y, Math.min(10, 4 + i), m === 'plata' ? 'plata' : 'rayos');
    }
    sfx(i === 6 ? 'evo' : 'nivel'); lluviaConfeti(i === 6 ? 90 : 36);
    cambio(); pintarHUD();
    await wait(380);
    // 3) el premio grande y, al cerrar, el sello de "hecho" cae sobre el día
    const tit = i === 6 ? '¡Semana completa!' : `¡Día ${i + 1}!`;
    const res = await modal(`<div class="premio-cal ${ad ? 'ad' : ''}"><span class="giro"></span><span class="pi">${ad ? ico : ic(ico)}</span></div><h3>${tit}</h3>${html}${extra}${i < 6 ? `<p class="falta">Faltan ${6 - i} para el adorno del día 7</p>` : ''}`, btn);
    if (ad && res.i === 0) equipar(ad);
    pintarRegalos();
  } finally { calAbriendo = false; }
}
async function abrirRegalo(t) {
  if (t === 'diario') return abrirCalendario();
  if (!regaloListo(t)) return;
  evento('regalo');
  const rng = mulberry(hash(semanaStr() + (S.cuenta.codigo || 'x')));
  let extra = '';
  S.regalos.semanal = semanaStr();
  S.rayos += 5; const html = `<div class="recompensa">${ic('rayo')} +5</div>`;
  const libres = exclusivosLibres();
  if (libres.length && rng() < 0.5) {
    const id = libres[Math.floor(rng() * libres.length)];
    S.adornos.tiene.push(id); extra = `<p>¡Y un adorno exclusivo: <b>${ADORNOS[id].n}</b>!</p>`; equipar(id);
  }
  sfx('nivel');
  cambio(); pintarHUD(); pintarRegalos(); lluviaConfeti(40);
  await modal(`<div class="estrella-grande">${ic('regalo')}</div><h3>¡Regalo!</h3>${html}${extra}`, [{ t: '¡Gracias!', cls: '' }]);
}
const regaloAcc = { regalo: (d) => abrirRegalo(d.t), calAbrir: (d, el) => abrirCalendario(el) };
/* ====================== juegos (15: 7 en pixel art y 8 en 3D, el catálogo está en juegos/indice.js) ====================== */
// Pagan Plata según el puntaje, con tope diario (TOPE_PLATA_DIA). Los juegos nuevos se destraban con el nivel del JBuddy.
let minijugando = false;
const imgsSvg = {};
function svgImg(n) {
  if (imgsSvg[n]) return imgsSvg[n];
  const im = new Image();
  im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[n].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" '));
  return (imgsSvg[n] = im);
}
function plataHoy() { const m = S.minij; if (m.dia !== hoyStr()) { m.dia = hoyStr(); m.plata = 0; } return m.plata; }
function pagarMini(n) { // devuelve cuánta Plata se dio (con tope diario)
  const ya = plataHoy(), dar = Math.max(0, Math.min(n, TOPE_PLATA_DIA - ya));
  S.plata += dar; S.minij.plata += dar; return dar;
}
let catJuegos = null, catCarga = null;
const prontoJ = new Set(); // juegos cuyo archivo todavía no existe
function cargarCatalogo() {
  if (catJuegos) return Promise.resolve(catJuegos);
  if (!catCarga) catCarga = import('./juegos/indice.js').then((m) => { catJuegos = m; if (tabActual === 'juegos') pintarJuegos(); return m; }).catch((e) => { console.warn('[jbuddys] sin juegos/indice.js', e && e.message); catCarga = null; return null; });
  return catCarga;
}
const BG_J = ['#efe3c8', '#dfe9d6', '#e3ece6', '#f0dccd', '#e8e1d2', '#e4e6ee'];
const CUBO = '<svg viewBox="0 0 24 24"><path d="M12 2.500 21 7.500v9L12 21.500 3 16.500v-9z" fill="#fff" opacity=".25"/><path d="M12 2.500 21 7.500 12 12.500 3 7.500z" fill="#fff"/><path d="M3 7.500 12 12.500v9L3 16.500z" fill="#fff" opacity=".7"/><path d="M21 7.500 12 12.500v9l9-5z" fill="#fff" opacity=".45"/></svg>';
function pintarJuegos() {
  const p = $('#p-juegos'), sc = p.scrollTop, hoy = plataHoy(), e = entrada(), nv = nivelActual();
  let h = `<div class="cab"><h2>${ic('juegos')}Jugar</h2></div><p class="sub">Jugá y ganá Plata. Tu JBuddy es el protagonista.</p>`;
  h += `<div class="card rosa premiobar">${ic('plata', 'gr')}<div style="flex:1"><b>Hoy ganaste ${hoy}/${TOPE_PLATA_DIA} de Plata</b><div class="prog"><i style="width:${(hoy / TOPE_PLATA_DIA) * 100}%"></i></div><small>${hoy >= TOPE_PLATA_DIA ? 'Llegaste al tope de hoy. ¡Volvé mañana!' : 'El tope se renueva todos los días'}</small></div></div>`;
  const lista = catJuegos ? catJuegos.JUEGOS : null;
  if (!lista) { p.innerHTML = h + '<p class="nota">Cargando juegos...</p>'; p.scrollTop = sc; cargarCatalogo(); return; }
  h += '<div class="jgrid">' + lista.map((j, i) => {
    const bloq = !BETA && j.nivel > nv, px = j.tipo === 'pixel';
    const foto = e && fotos[e.id + '_' + e.fase];
    const fb = foto ? `${foto}` : '';
    const art = px ? (e ? `<span class="spw"><img class="sp" src="pixel/${e.id}.png?v=64" alt="" onerror="${fb ? `this.parentNode.className='ftw';this.className='ft';this.removeAttribute('onerror');this.src='${fb}'` : 'this.parentNode.remove()'}"></span>` : '') : (foto ? `<img class="ft" src="${foto}" alt="">` : '');
    return `<button class="jcard ${bloq ? 'lock' : ''} ${prontoJ.has(j.id) ? 'pronto' : ''}" data-act="jugarJ" data-id="${j.id}" aria-label="${esc(j.nombre)}"><div class="mini" style="--bg:${BG_J[i % BG_J.length]}">${art}<span class="ins ${px ? 'px' : 'd3'}">${px ? 'PIXEL' : CUBO + '3D'}</span>${bloq ? `<div class="cand">${ic('candado')}<span>Nivel ${j.nivel}</span></div>` : ''}</div><b>${esc(j.nombre)}</b><small>${bloq ? 'Nivel ' + j.nivel : S.minij.mejor[j.id] ? 'Récord ' + S.minij.mejor[j.id] : 'Nivel ' + j.nivel}</small></button>`;
  }).join('') + '</div>';
  h += `<h3 class="sec">Más</h3><div class="card"><div class="fila"><div class="ic" style="background:#efe3c8">${ic('baile')}</div><div class="tx">Hacelo bailar<small>Suma alegría</small></div><button class="btn cielo chico" data-act="bailar">Bailar</button></div></div>`;
  p.innerHTML = h; p.scrollTop = sc;
}
const juegosAcc = {
  jugarJ: (d) => lanzarJuego(d.id),
  bailar: async () => { irTab('casa'); await wait(450); jugar(); },
};
function abrirJuegos() { if (bloqueo || !S.mascota) return; if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; } cancelarModo(); irTab('juegos'); }
// el juego 3D toma prestado el render de la casa: se guarda su estado y su lugar en la página, y se devuelve igual
function guardarRender() {
  const v = new THREE.Vector2(); renderer.getSize(v); const cc = new THREE.Color(); renderer.getClearColor(cc);
  return { pr: renderer.getPixelRatio(), w: v.x, h: v.y, tm: renderer.toneMapping, tme: renderer.toneMappingExposure, cs: renderer.outputColorSpace,
    se: renderer.shadowMap.enabled, st: renderer.shadowMap.type, sa: renderer.shadowMap.autoUpdate, cc, ca: renderer.getClearAlpha(), ac: renderer.autoClear,
    padre: canvas.parentNode, sig: canvas.nextSibling, css: canvas.style.cssText };
}
function restaurarRender(e) {
  try {
    renderer.setRenderTarget(null); renderer.setPixelRatio(e.pr); renderer.setSize(e.w, e.h, false);
    renderer.toneMapping = e.tm; renderer.toneMappingExposure = e.tme; renderer.outputColorSpace = e.cs; renderer.autoClear = e.ac;
    renderer.shadowMap.enabled = e.se; renderer.shadowMap.type = e.st; renderer.shadowMap.autoUpdate = e.sa; renderer.shadowMap.needsUpdate = true;
    renderer.setClearColor(e.cc, e.ca);
  } catch (err) { console.warn('restaurar render', err); }
  canvas.style.cssText = e.css;
  if (canvas.parentNode !== e.padre && e.padre) e.padre.insertBefore(canvas, e.sig && e.sig.parentNode === e.padre ? e.sig : null);
  if ('sombraSucia' in casa) casa.sombraSucia = true;
}
// la puerta: el Mundo JBuddys (mundo/mundo.js): un mundo abierto con personajes de JXMod, tu JBuddy al lado y los demás online
async function abrirMundoAbierto() {
  if (bloqueo || minijugando || !S.mascota) return;
  if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; }
  let mod = null;
  try { mod = await import('./mundo/mundo.js'); } catch (err) { console.warn('[jbuddys] mundo no disponible', err && err.message); toast('Pronto', false); return; }
  minijugando = true; cancelarModo(); cont.classList.add('enjuego'); if (Voz) Voz.parar();
  const e = entrada(), m = mascota(e.id), estR = guardarRender(); post.liberar();
  const salvajes = MASCOTAS.filter((x) => x.id !== e.id && x.fases && /\.glb$/.test(x.fases[0])).sort(() => Math.random() - 0.5).slice(0, 8).map((x) => { const f = (Math.random() * 3) | 0; return { id: x.id, nombre: x.nombre, glb: x.fases[f] || x.fases[0], f }; });
  const ganar = (bot) => { darXP(bot ? 6 : 10); const p = pagarMini(bot ? 6 : 12); cambio(); pintarHUD(); return p > 0 ? `+${p} de Plata por ganar` : '¡Ganaste la pelea!'; };
  try { const w = await mod.abrirMundo({ mascota: { id: e.id, nombre: e.nombre, glb: m.fases[e.fase - 1], fase: e.fase, nv: nivelActual(), fu: S.habilidades.fuerza | 0, df: S.habilidades.defensa | 0 }, salvajes, ganar, sfx: (n) => sfx(n) }); await w.fin; }
  catch (err) { console.warn('[jbuddys] falló el mundo', err); toast('El mundo tuvo un problema', true); const d = document.getElementById('mundo'); if (d) d.remove(); }
  restaurarRender(estR); cont.classList.remove('enjuego'); minijugando = false;
  irTab('casa', true); encuadrar(); revisarCasa();
  addStat('alegria', 10); addStat('energia', -4);
}
async function lanzarJuego(id) {
  if (bloqueo || minijugando || !S.mascota) return;
  const cat = await cargarCatalogo(); const j = cat && cat.JUEGOS.find((x) => x.id === id); if (!j) return;
  if (!BETA && j.nivel > nivelActual()) { toast(`Se destraba en el nivel ${j.nivel}`, true); sfx('no'); return; }
  if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; }
  let mod = null;
  try { mod = await cat.cargarJuego(j); if (!mod || typeof mod.jugar !== 'function') throw new Error('sin jugar()'); }
  catch (err) { console.warn('[jbuddys] juego no disponible', id, err && err.message); prontoJ.add(id); toast('Pronto', false); pintarJuegos(); return; }
  minijugando = true; cancelarModo(); cont.classList.add('enjuego'); temaJuego = id; if (Voz) Voz.parar(); actualizarMusica(); // suena el tema del minijuego
  const caja = $('#jbox'); caja.hidden = false; caja.innerHTML = '';
  const e = entrada(), m = mascota(e.id);
  const estR = guardarRender(); post.liberar(); // la casa no dibuja durante el juego: su post (bloom) suelta la memoria de video
  let r = null;
  try { r = await mod.jugar({ contenedor: caja, mascota: { id: e.id, nombre: e.nombre, fase: e.fase, glb: m.fases[e.fase - 1], pixel: 'pixel/' + e.id + '.png?v=64' }, sonido: !!S.ajustes.sonido }); }
  catch (err) { console.warn('[jbuddys] falló el juego', id, err); toast('El juego tuvo un problema', true); }
  restaurarRender(estR);
  caja.innerHTML = ''; caja.hidden = true; cont.classList.remove('enjuego'); temaJuego = null; actualizarMusica(); // vuelve el tema de la casa
  minijugando = false;
  irTab('casa', true); encuadrar();
  if (!r) { revisarCasa(); return; }
  const puntos = Math.max(0, Math.floor(+r.puntos || 0)), dio = pagarMini(Math.max(0, Math.floor(+r.plata || 0)));
  const mejor = S.minij.mejor[id] || 0, nuevo = puntos > mejor; if (nuevo) S.minij.mejor[id] = puntos;
  addStat('alegria', 14); addStat('energia', -6); addStat('hambre', -4);
  if (puntos > 0 || dio > 0) { evento('minijuego'); if (nuevo) darXP(8); }
  cambio(); pintarHUD();
  if (dio) { sfx('nivel'); volar(cont.clientWidth / 2, cont.clientHeight * 0.45, 7, 'plata'); }
  if (revisarCasa()) return;
  const tope = plataHoy() >= TOPE_PLATA_DIA;
  const rs = await modal(`<div class="estrella-grande">${ic(dio ? 'plata' : 'estrella')}</div><h3>${puntos > 0 ? '¡Muy bien!' : '¡Buen intento!'}</h3><p>Hiciste <b>${puntos}</b> ${puntos === 1 ? 'punto' : 'puntos'}${nuevo && puntos > 0 ? '<br><b>¡Nuevo récord!</b>' : ''}</p>${dio ? `<div class="recompensa">${ic('plata')} +${dio}</div>` : ''}<p class="chica">Hoy: ${plataHoy()}/${TOPE_PLATA_DIA} de Plata${tope ? '<br>Llegaste al tope diario' : ''}</p>`, [{ t: 'Jugar otra vez', cls: 'cielo' }, { t: 'A la casa', cls: '' }]);
  if (rs.i === 0) { irTab('juegos'); lanzarJuego(id); }
}
/* ====================== álbum ====================== */
// Catálogo completo: el tuyo resaltado, los demás en silueta "???". Cada usuario tiene un solo JBuddy.
const estrellasHtml = (f) => [1, 2, 3].map((i) => ic(i <= f ? 'estrella' : 'estrellaVacia')).join('');
function pintarAlbum() { // la Galería: se destraba cuando llevás un JBuddy al máximo (nivel 30 y fase 3)
  const p = $('#p-album'), sc = p.scrollTop, e = entrada(), col = S.coleccion || [];
  const tengo = (e ? 1 : 0) + col.length, maxed = alMaximo(), abierta = DUENO || maxed || col.length > 0;
  let h = `<div class="cab"><h2>${ic('album')}Galería</h2><div class="chip mini"><b>${tengo}/${MASCOTAS.length}</b></div></div>`;
  if (DUENO) h += `<div class="card galbloq"><div class="gl-ico">${ic('corona')}</div><div class="gl-tx"><b>Modo dueño</b><small>Tocá cualquier JBuddy para que sea el tuyo (también en JXMod).</small></div></div>`;
  else if (!maxed) {
    const nv = nivelActual(), fase = e ? e.fase : 1, xp = S.xp | 0;
    const kNv = nv >= NIVEL_MAX ? 1 : (nv - 1 + clamp((xp - xpTotal(nv)) / xpDeNivel(nv), 0, 1)) / (NIVEL_MAX - 1);
    h += `<div class="card galbloq"><div class="gl-ico">${ic('candado')}</div><div class="gl-tx"><b>${abierta ? 'Huevo nuevo bloqueado' : 'Galería bloqueada'}</b>
      <small>Llevá a ${esc(e ? e.nombre : 'tu JBuddy')} al <b>nivel ${NIVEL_MAX}</b> y a la <b>fase 3</b> para ${abierta ? 'abrir otro huevo' : 'destrabarla'}. Hasta entonces es tu único JBuddy.</small>
      <div class="gl-row"><span>Nivel ${nv}/${NIVEL_MAX}</span><div class="prog"><i style="width:${(kNv * 100).toFixed(1)}%"></i></div></div>
      <div class="gl-row"><span>Fase ${fase}/3</span><div class="prog fase"><i style="width:${((fase - 1) / 2) * 100}%"></i></div></div>
      <small class="gl-pista">Subís de nivel cuidándolo, jugando, con tareas y regalos. La fase sube con los rayos premium en Habilidades.</small></div></div>`;
  } else h += `<button class="btn limon brilla gl-incubar" data-act="incubar">Abrir un huevo nuevo</button>`;
  h += `<div class="rarezas">${Object.entries(RAREZAS).map(([k, r]) => `<span class="rz ${k}" style="--rc:${r.c}">${tr(r.n)} <small>${r.p}%</small></span>`).join('')}</div>`;
  h += `<div class="agrid ${abierta ? '' : 'cerrada'}">`;
  const slotMio = (m) => {
    const f = fotos[e.id + '_' + e.fase]; if (!f) pedirFoto(e.id, e.fase);
    return `<div class="slot activo" data-act="verPet" data-id="${e.id}" style="--rc:${RAREZAS[rarezaDe(m.id)].c}"><span class="corona">Tu JBuddy</span><div class="foto">${f ? `<img src="${f}" alt="${esc(e.nombre)}">` : `<span class="letra">${esc(e.nombre[0])}</span>`}</div><span class="nom">${esc(e.nombre)}</span><span class="niv">Nv ${nivelActual()} <span class="estrellas">${estrellasHtml(e.fase)}</span></span>${pildoraRz(m.id)}</div>`;
  };
  const slotCol = (m, i) => {
    const c = col[i], f = fotos[c.id + '_3']; if (!f) pedirFoto(c.id, 3);
    return `<div class="slot maxeado" data-act="verCol" data-i="${i}" style="--rc:${RAREZAS[rarezaDe(m.id)].c}"><span class="corona">Al máximo</span><div class="foto">${f ? `<img src="${f}" alt="${esc(c.nombre)}">` : `<span class="letra">${esc(c.nombre[0])}</span>`}</div><span class="nom">${esc(c.nombre)}</span><span class="niv">Nv ${NIVEL_MAX} <span class="estrellas">${estrellasHtml(3)}</span></span>${pildoraRz(m.id)}</div>`;
  };
  const orden = e ? [MASCOTAS.find((m) => m.id === e.id), ...MASCOTAS.filter((m) => m.id !== e.id)] : MASCOTAS;
  h += orden.map((m) => {
    if (e && e.id === m.id) return slotMio(m);
    if (DUENO) { const f = fotos[m.id + '_3']; if (!f) pedirFoto(m.id, 3);
      return `<div class="slot" data-act="elegirPet" data-id="${m.id}" style="--rc:${RAREZAS[rarezaDe(m.id)].c}"><div class="foto">${f ? `<img src="${f}" alt="${esc(m.nombre)}">` : `<span class="letra">${esc(m.nombre[0])}</span>`}</div><span class="nom">${esc(m.nombre)}</span><span class="niv">Elegir</span>${pildoraRz(m.id)}</div>`; }
    const i = col.findIndex((c) => c.id === m.id); if (i >= 0) return slotCol(m, i);
    return `<div class="slot vacio ${abierta ? '' : 'bloq'}" style="--rc:${abierta ? RAREZAS[rarezaDe(m.id)].c : 'transparent'}"><div class="foto">${ic(abierta ? 'silueta' : 'candado')}</div><span class="nom">???</span><span class="niv">${abierta ? RAREZAS[rarezaDe(m.id)].n : 'Bloqueado'}</span></div>`;
  }).join('') + '</div>';
  p.innerHTML = h; p.scrollTop = sc;
}
async function verPet() {
  const e = entrada(); if (!e) return;
  const f = fotos[e.id + '_' + e.fase], nv = nivelActual(), xp = S.xp | 0;
  const falta = nv >= NIVEL_MAX ? '¡Nivel máximo!' : `${xp - xpTotal(nv)}/${xpDeNivel(nv)} XP para el nivel ${nv + 1}`;
  const r = await modal(`<div class="grande" style="width:130px;height:130px">${f ? `<img src="${f}" style="width:100%;height:100%;object-fit:contain">` : ''}</div><h3>${esc(mascota(e.id).nombre)}</h3><p>${pildoraRz(e.id)}<br>Nv ${nv} · Fase ${e.fase} de 3<br><small>${falta}</small><br><span style="display:inline-flex;gap:3px;margin-top:6px">${estrellasHtml(e.fase).replace(/<svg/g, '<svg style="width:26px;height:26px"')}</span></p><input id="inNombre" maxlength="14" value="${esc(e.nombre)}" aria-label="Nombre">`,
    [{ t: 'Guardar nombre', cls: 'menta' }, { t: 'Mandar foto a Discord', cls: '' }, { t: 'Cerrar', cls: 'gris' }], { cerrarFuera: true });
  if (r.i === 0) { const nom = (r.valor || '').trim().slice(0, 14); if (nom) e.nombre = nom; cambio(); pintarHUD(); pintarAlbum(); }
  if (r.i === 1) {
    if (!S.cuenta.token) { toast('Sin conexión por ahora', true); return; }
    toast('Sacando la foto...');
    const ok = await subirCap(false);
    if (ok) await modal(`<div class="estrella-grande">${ic('check')}</div><h3>¡Foto lista!</h3><p>En Discord escribí <b>/cap</b> y el bot JBuddyX la muestra en el canal.<br><small>Antes tenés que vincularte con <b>/jxb</b> y tu código.</small></p>`, [{ t: '¡Listo!', cls: '' }]);
    else toast('No pude mandarla. Probá de nuevo en un ratito.', true);
  }
}
// (dueño) que ese JBuddy sea el tuyo: con tu nivel y tus habilidades de ahora; la cuenta lo guarda y JXMod lo toma solo
async function elegirPet(id) {
  const m = mascota(id); if (!m || !DUENO) return;
  const f = fotos[id + '_3'] || await obtenerFoto(id, 3);
  const r = await modal(`<div class="grande" style="width:130px;height:130px">${f ? `<img src="${f}" style="width:100%;height:100%;object-fit:contain">` : ''}</div><h3>${esc(m.nombre)}</h3><p>${pildoraRz(id)}</p>`,
    [{ t: 'Hacer mi JBuddy', cls: 'limon' }, { t: 'Cerrar', cls: 'gris' }], { cerrarFuera: true });
  if (!r || r.i !== 0) return;
  S.mascota = { id, nombre: m.nombre, fase: faseDeSuma(sumaHab(S.habilidades)) }; cambio(); pintarHUD(); pintarAlbum();
  irTab('casa', true); await aparecerPet(); toast(m.nombre + ' es tu JBuddy');
}
async function verCol(i) {
  const c = (S.coleccion || [])[i]; if (!c) return;
  const f = fotos[c.id + '_3'];
  await modal(`<div class="grande" style="width:130px;height:130px">${f ? `<img src="${f}" style="width:100%;height:100%;object-fit:contain">` : ''}</div><h3>${esc(c.nombre)}</h3><p>${pildoraRz(c.id)}<br>Nv ${NIVEL_MAX} · Fase 3 de 3 · al máximo</p>`, [{ t: 'Cerrar', cls: 'gris' }], { cerrarFuera: true });
}
async function incubarOtro() {
  if (!alMaximo() || bloqueo) return;
  const quedan = MASCOTAS.filter((m) => m.id !== S.mascota.id && !(S.coleccion || []).some((c) => c.id === m.id)).length;
  if (!quedan) { toast('¡Ya tenés los ' + MASCOTAS.length + ' JBuddys!'); return; }
  const r = await modal(`<div class="estrella-grande">${ic('corona')}</div><h3>¿Abrir un huevo nuevo?</h3><p>${esc(S.mascota.nombre)} queda guardado en tu Galería, al máximo. Empezás de cero con un JBuddy nuevo que sale al azar según la rareza (no se repiten).</p>`, [{ t: 'Abrir huevo', cls: 'limon' }, { t: 'Ahora no', cls: 'gris' }]);
  if (r.i !== 0) return;
  S.coleccion.push({ id: S.mascota.id, nombre: S.mascota.nombre, hab: { ...S.habilidades } });
  cambio(); pintarAlbum();
  await nuevoHuevo(elegirHuevo());
}
/* ====================== el menú del dueño (sólo con el link o el código secreto) ====================== */
async function menuDueno() {
  const OP = ['Elegir JBuddy', 'Fase 1', 'Fase 2', 'Fase 3', 'Elegir nivel', 'Nivel y habilidades al máximo', '+10.000 de cada moneda', 'Todos los adornos', 'Toda la casa (paredes, pisos y muebles)', 'Galería completa (los ' + MASCOTAS.length + ')', 'Llenar comida, alegría, energía y limpieza', 'Cerrar'];
  const ponerFase = async (f) => { const v = f === 1 ? 0 : f === 2 ? 1 : 6; for (const [k] of HABS) S.habilidades[k] = Math.max(f === 3 ? S.habilidades[k] : 0, v); if (f < 3) for (const [k] of HABS) S.habilidades[k] = v;
    if (S.mascota) S.mascota.fase = faseDeSuma(sumaHab(S.habilidades)); cambio(); pintarHUD(); await aparecerPet(); };
  for (;;) {
    const e = entrada(); const nv = nivelActual();
    const r = await modal(`<div class="estrella-grande">${ic('corona')}</div><h3>Menú de dueño</h3><p>${e ? esc(e.nombre) + ' · ' : ''}Nv ${nv} · Fase ${e ? e.fase : 1}</p>`, OP.map((t, i) => ({ t, cls: i === OP.length - 1 ? '' : i === 0 ? 'limon' : 'lila' })), { cerrarFuera: true });
    const i = r && typeof r.i === 'number' ? r.i : -1; if (i < 0 || i === OP.length - 1) return;
    if (i === 0) { irTab('album'); toast('Tocá el JBuddy que quieras'); return; }
    if (i <= 3) { await ponerFase(i); toast('Fase ' + i); }
    else if (i === 4) { const n = parseInt(prompt('Nivel (1 a ' + NIVEL_MAX + ')', String(nv)), 10); if (n >= 1) { S.xp = xpTotal(clamp(n, 1, NIVEL_MAX)); cambio(); pintarHUD(); toast('Nivel ' + nivelActual()); } }
    else if (i === 5) { S.xp = xpTotal(NIVEL_MAX); for (const [k] of HABS) S.habilidades[k] = TOPE_HAB; if (S.mascota) S.mascota.fase = 3; cambio(); pintarHUD(); await aparecerPet(); toast('Al máximo'); }
    else if (i === 6) { for (const k of ['plata', 'oro', 'rayos', 'rayos_premium']) S[k] = (S[k] | 0) + 10000; cambio(); pintarHUD(); sfx('moneda'); toast('+10.000 de cada moneda'); }
    else if (i === 7) { S.adornos.tiene = [...new Set([...S.adornos.tiene, ...Object.keys(ADORNOS)])]; cambio(); toast('Todos los adornos'); }
    else if (i === 8) { S.casa.tengo = [...new Set([...S.casa.tengo, ...Object.keys(PAREDES).map((k) => 'pared_' + k), ...Object.keys(PISOS).map((k) => 'piso_' + k), ...Object.keys(DECO)])]; S.casa.off = []; aplicarDeco(); cambio(); toast('Toda la casa'); }
    else if (i === 9) { const ya = new Set([S.mascota && S.mascota.id, ...(S.coleccion || []).map((c) => c.id)]); for (const m of MASCOTAS) if (!ya.has(m.id)) S.coleccion.push({ id: m.id, nombre: m.nombre, hab: Object.fromEntries(HABS.map(([k]) => [k, TOPE_HAB])) }); cambio(); toast('Galería completa'); }
    else if (i === 10) { Object.assign(S.stats, { hambre: 100, alegria: 100, energia: 100, limpieza: 100 }); cambio(); pintarHUD(); toast('¡Feliz y llenito!'); }
  }
}
/* ====================== foto del JBuddy para Discord (/cap del bot JBuddyX) ====================== */
let capPend = null;
const capturarGL = () => new Promise((res) => { capPend = res; setTimeout(() => { if (capPend === res) { capPend = null; res(null); } }, 1500); });
const cargarImg = (src) => new Promise((res) => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
function rrect(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
async function armarCap(enCasa) {
  const e = entrada(); if (!e) return null;
  const rz = RAREZAS[rarezaDe(e.id)], nv = nivelActual();
  let src = null, recorte = null;
  if (enCasa && P && tabActual === 'casa' && !document.hidden) {
    src = await capturarGL();
    if (src) { const k = canvas.width / cont.clientWidth, lado = Math.max(P.rect.h * 1.45, 300); recorte = { k, cx: P.rect.cx, cy: P.rect.y0 + P.rect.h * 0.52, lado }; }
  }
  if (!src) src = await obtenerFoto(e.id, e.fase);
  const img = await cargarImg(src);
  const W = 720, H = 960, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const ff = getComputedStyle($('#petNombre')).fontFamily || 'sans-serif';
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a5bff'); g.addColorStop(1, '#0a1c63'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = rz.c; rrect(x, 16, 16, W - 32, H - 32, 40); x.fill();
  x.fillStyle = '#fff'; rrect(x, 30, 30, W - 60, H - 60, 30); x.fill();
  // foto
  x.save(); rrect(x, 46, 46, W - 92, 600, 24); x.clip();
  g = x.createLinearGradient(0, 46, 0, 646); g.addColorStop(0, '#dfeaff'); g.addColorStop(1, '#b8ccff'); x.fillStyle = g; x.fillRect(46, 46, W - 92, 600);
  if (img) {
    if (recorte) {
      const { k, cx, cy, lado } = recorte, sw = lado * k * (628 / 600), sh = lado * k;
      let sx = cx * k - sw / 2, sy = cy * k - sh / 2; sx = clamp(sx, 0, Math.max(0, img.width - sw)); sy = clamp(sy, 0, Math.max(0, img.height - sh));
      x.drawImage(img, sx, sy, Math.min(sw, img.width), Math.min(sh, img.height), 46, 46, W - 92, 600);
    } else { const s = Math.min(560 / img.width, 560 / img.height); x.drawImage(img, W / 2 - (img.width * s) / 2, 66, img.width * s, img.height * s); }
  }
  x.restore();
  // nombre, rareza, nivel
  x.fillStyle = '#0b2468'; x.textAlign = 'left'; x.font = `700 52px ${ff}`; x.fillText(e.nombre.slice(0, 16), 60, 712);
  x.font = `800 26px ${ff}`; const t = tr(rz.n).toUpperCase(), tw = x.measureText(t).width + 34;
  x.fillStyle = rz.c; rrect(x, W - 60 - tw, 678, tw, 44, 22); x.fill(); x.fillStyle = '#fff'; x.fillText(t, W - 60 - tw + 17, 709);
  x.fillStyle = '#3150a8'; x.font = `700 30px ${ff}`; x.fillText(tr(`Nivel ${nv}  ·  Fase ${e.fase} de 3`), 60, 756);
  // habilidades
  HABS.forEach(([k, n], i) => {
    const col = i % 3, fil = (i / 3) | 0, X = 60 + col * 205, Y = 790 + fil * 62, v = S.habilidades[k] | 0;
    x.fillStyle = '#56679a'; x.font = `700 20px ${ff}`; x.fillText(`${tr(n)} ${v}`, X, Y + 16);
    x.fillStyle = '#e3eaff'; rrect(x, X, Y + 26, 185, 14, 7); x.fill();
    x.fillStyle = HAB_COL[k] || rz.c; rrect(x, X, Y + 26, Math.max(14, 185 * v / 100), 14, 7); x.fill();
  });
  x.fillStyle = '#9aa9d6'; x.font = `700 18px ${ff}`; x.textAlign = 'right'; x.fillText('JBuddys', W - 48, H - 44);
  return c;
}
async function subirCap(auto) {
  if (!S || !S.mascota || !S.cuenta.token) return false;
  const ahora = Date.now(); if (auto && (ahora - (S.capT || 0) < 10 * 60e3 || bloqueo || minijugando)) return false;
  let volver = null;
  if (!auto && tabActual !== 'casa') { volver = tabActual; irTab('casa', true); await wait(900); }
  if (!auto && P && !S.stats.dormido) { reproducir('saludar', { dur: 2.2 }); await wait(650); }
  const c = await armarCap(!S.stats.dormido);
  if (volver) irTab(volver);
  if (!c) return false;
  if (!auto) sfx('flash');
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86)); if (!blob) return false;
  try {
    const r = await fetch('api/cap', { method: 'PUT', headers: { Authorization: 'Bearer ' + S.cuenta.token, 'content-type': 'image/jpeg' }, body: blob });
    if (!r.ok) throw new Error('http ' + r.status);
    S.capT = ahora; guardar(); return true;
  } catch (err) { console.warn('cap', err); return false; }
}
/* ====================== ajustes ====================== */
function pintarCodigo() {
  const el = $('#codigoJX'); if (!el) return;
  const c = S.cuenta.codigo;
  const txt = c || '------';
  el.className = 'codigo' + (c ? '' : ' vacio');
  el.innerHTML = [...txt].map((ch) => `<i>${esc(ch)}</i>`).join('');
  const nota = $('#codigoNota'); if (nota) nota.textContent = c ? '' : 'Sin conexión por ahora. El código aparece cuando haya internet.';
}
function pintarAjustes() {
  const p = $('#p-ajustes'), sc = p.scrollTop;
  const fila = (ico, bg, col, t, sub, acc, on) => `<div class="fila"><div class="ic" style="background:${bg};color:${col}">${ic(ico)}</div><div class="tx">${t}${sub ? `<small>${sub}</small>` : ''}</div>${on === undefined ? acc : `<button class="sw2 ${on ? 'on' : ''}" data-act="${acc}" aria-label="${t}"></button>`}</div>`;
  let h = `<div class="cab"><h2>${ic('ajustes')}Ajustes</h2></div><p class="sub">&nbsp;</p>`;
  h += `<div class="card">${fila('musica', '#ffe0f0', '#e0629d', 'Música', 'Casa, tienda y minijuegos', 'tMusica', S.ajustes.musica)}<div class="fila"><div class="ic" style="background:#ffe0f0;color:#e0629d">${ic('altavoz')}</div><div class="tx">Volumen</div><input id="volMus" type="range" min="0" max="100" step="5" value="${Math.round((typeof S.ajustes.volMusica === 'number' ? S.ajustes.volMusica : 0.5) * 100)}" style="width:110px;accent-color:#e0629d" aria-label="Volumen de la música"></div>${fila('altavoz', '#dcf1ff', '#4ba8e6', 'Sonidos', 'Efectos y voces divertidas', 'tSonido', S.ajustes.sonido)}${fila('charla', '#e6dcff', '#8f76e0', 'Voz del JBuddy', 'Se escucha cuando te habla', 'tVoz', S.ajustes.voz !== false)}${fila('estrella', '#fff1c9', '#e0a21d', 'Brillo y color', 'Más vistoso; apagalo si va lento', 'tPost', S.ajustes.post !== false)}${fila('ajustes', '#dcf1ff', '#4ba8e6', 'Tu celular: ' + (perfil ? NIVELES_EQ[perfil.nivel] : '—'), perfil ? `Calidad elegida sola según la prueba (${perfil.ms} ms por cuadro)` : 'Se prueba al abrir', '<button class="btn cielo chico" data-act="reprobar">Probar</button>')}</div>`;
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#dff7e6;color:#2fa35a">${ic('charla')}</div><div class="tx">Idioma<small>Todo el juego y la charla con tu JBuddy</small></div><select id="selIdioma" class="sel-idioma" translate="no">${IDIOMAS.map(([c, n]) => `<option value="${c}"${c === idiomaActual() ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>`;
  { const cg = cuentaGuardada(); if (cg) h += `<div class="card"><div class="fila"><div class="ic" style="background:#dff1ff;color:#2f86de">${ic('corona')}</div><div class="tx">${esc(cg.nombre || 'Tu cuenta')}<small>Cuenta de Google · tu JBuddy queda guardado ahí</small></div><button class="btn gris2 chico" data-act="salirCuenta">Salir</button></div></div>`; }
  h += `<div class="card"><b style="font:800 20px var(--f-titulo)">Vincular con JXMod</b><div class="codigo" id="codigoJX"></div><div style="text-align:center"><button class="btn cielo chico" data-act="copiar">${ic('copiar')}Copiar código</button></div>
    <p class="pasos"><b>Abrí JXMod</b>, entrá a <b>JBuddys</b> y poné este código. Así tu JBuddy te sigue a todos lados.<br><span id="codigoNota" style="color:var(--rosa-d)"></span></p></div>`;
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#e6dcff;color:#8f76e0">${ic('repetir')}</div><div class="tx">Ver la intro otra vez<small>Manga y cinemática, sin cambiar tu JBuddy</small></div><button class="btn lila chico" data-act="intro">Ver</button></div>${TEST || DUENO ? `<div class="fila"><div class="ic" style="background:#dcf1ff;color:#4ba8e6">${ic('album')}</div><div class="tx">Ver todos los JBuddys<small>Los ${MASCOTAS.length} en sus 3 fases, probá sus animaciones</small></div><button class="btn cielo chico" data-act="visor">Abrir</button></div><div class="fila"><div class="ic" style="background:#ffe0e0;color:#e5484d">${ic('repetir')}</div><div class="tx">Reiniciar juego<small>Empezá de cero: intro, cinemática y un huevo nuevo</small></div><button class="btn rojo chico" data-act="reiniciar">Reiniciar</button></div>` : ''}</div>`;
  h += DUENO ? `<div class="card"><div class="fila"><div class="ic" style="background:#ffe7a8;color:#c98a00">${ic('corona')}</div><div class="tx">Menú de dueño<small>Todos los JBuddys, nivel, fase, monedas, adornos y la casa entera</small></div><button class="btn limon chico" data-act="modMenu">Abrir</button></div><div class="fila"><div class="ic" style="background:#eee;color:#888">${ic('repetir')}</div><div class="tx">Salir del modo dueño<small>Se apaga el menú (lo que cambiaste queda)</small></div><button class="btn chico" data-act="salirDueno">Salir</button></div></div>`
    : `<div class="card"><div class="fila"><div class="ic" style="background:#eee;color:#777">${ic('candado')}</div><div class="tx">Código secreto</div></div><div style="display:flex;gap:8px;margin-top:8px"><input id="codSecreto" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="XXXX-XXXX-XXXX" style="flex:1;min-width:0;font:700 16px var(--f-cuerpo);padding:10px 12px;border-radius:14px;border:2px solid #e4dcf0;text-transform:uppercase"><button class="btn lila chico" data-act="codSecreto">Usar</button></div></div>`;
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#fff1c9;color:#e0a100">${ic('estrella')}</div><div class="tx">Créditos<small>Personajes, música, modelos y licencias</small></div><button class="btn limon chico" data-act="creditos">Ver</button></div></div>`;
  h += `<p style="text-align:center;font-size:12px;color:var(--tinta2);margin:14px 0 4px">JBuddys v2</p>`;
  p.innerHTML = h; p.scrollTop = sc;
  const si = $('#selIdioma'); if (si) si.onchange = async () => { sfx('boton'); if (await cambiarIdioma(si.value)) { if (Voz && Voz.idioma) Voz.idioma(VOZ_LANG[si.value] || 'es'); repintar(); pintarHUD(); toast(tr('Idioma cambiado')); } else { toast(tr('Sin conexión: probá de nuevo'), true); si.value = idiomaActual(); } };
  const vm = $('#volMus'); if (vm) { vm.oninput = () => { S.ajustes.volMusica = +vm.value / 100; actualizarMusica(); }; vm.onchange = () => cambio(); }
  pintarCodigo();
}
// todos los créditos en una sola ventana, por grupos que se abren (ver también CREDITOS.md)
const CRED = [
  ['Sobre JBuddys', ['Juego gratis y sin fines de lucro hecho por un usuario (JXApps). No es de Rezona: Rezona no lo distribuye, no lo publica como propio ni se hace cargo de él.', 'No está afiliado ni aprobado por los dueños de los personajes. Nada se vende con plata real.']],
  ['Personajes', ['Rick y Morty (Adult Swim), Steven Universe (Cartoon Network), Hello Kitty, Cinnamoroll y My Melody (Sanrio), Pusheen (Pusheen Co.), Steve (Minecraft, Mojang Studios), Marshmello, Lionel Messi, MrBeast, Mr. Bean, KreekCraft e IShowSpeed: son de sus dueños.', 'Tung Tung Tung Sahur, el gato OIIA, No Signal, Keys y la tripulación del «Jupiter Incident 2011» (Mateo, El Traidor, Joe Bartolozzi y compañía): memes de internet.', 'Los JBuddys son muñequitos hechos para este juego, inspirados en ellos. La charla nunca dice ser la persona real.']],
  ['Modelos, íconos y dibujos', ['Modelos 3D de los JBuddys, comida, muebles e íconos: generados con Rezona Lab para este juego.', 'Astronautas: modelos del dueño del juego, achicados con una herramienta propia.', 'Caritas con gorro de la charla y dibujos de la intro: generados con IA (Higgsfield) a partir de las fotos 3D de cada JBuddy.', 'Adornos, casa, minijuegos, partículas y animaciones: hechos con código propio (three.js y canvas).']],
  ['Voces', ['Voces de la charla: voces prearmadas de Gemini (Google) dirigidas con la forma de hablar de cada personaje. No se clona la voz de nadie.', 'Sin conexión: la voz del navegador o un balbuceo sintetizado propio.']],
  ['Código y letras', ['three.js (licencia MIT).', 'Letras Lilita One y Nunito (Google Fonts, SIL Open Font License 1.1).']],
];
function verCreditos() {
  const mus = MusMod ? MusMod.CREDITOS : [];
  const grupo = (t, items, abierto) => `<details class="cred"${abierto ? ' open' : ''}><summary>${t}</summary>${items.map((x) => `<p>${esc(x)}</p>`).join('')}</details>`;
  let h = CRED.map(([t, it], i) => grupo(t, it, i === 0)).join('');
  if (mus.length) h += `<details class="cred"><summary>Música (${mus.length} temas)</summary><p>Todos los temas: Kevin MacLeod (incompetech.com), licencia Creative Commons: By Attribution 4.0 (http://creativecommons.org/licenses/by/4.0/).</p><p class="temas">${mus.map((c) => `<b>${esc(c.titulo)}</b> · ${esc(c.donde)}`).join('<br>')}</p></details>`;
  modal(`<h3>Créditos</h3><div class="cred-lista">${h}</div>`, [{ t: 'Cerrar', cls: 'cielo' }], { cerrarFuera: true });
}
const ajusteAcc = {
  codSecreto: async () => { const el = $('#codSecreto'); const k = el ? el.value.trim() : ''; if (!k) return;
    try { el.blur(); window.scrollTo(0, 0); document.documentElement.scrollTop = 0; document.body.scrollTop = 0; } catch { /* nada */ }
    // (sin recargar la página: adentro de Rezona recargar perdía el modo y mostraba «se juega en Rezona»)
    if (await claveDueno(k)) { try { localStorage.setItem('jb_dueno', k); } catch { /* nada */ } S.ajustes.dueno = k; DUENO = true; BETA = true; cambio(); sfx('moneda'); toast('Modo dueño activado'); pintarAjustes(); setTimeout(() => menuDueno(), 500); }
    else { sfx('no'); toast('Ese código no existe', true); } },
  salirDueno: () => { try { localStorage.removeItem('jb_dueno'); } catch { /* nada */ } delete S.ajustes.dueno; cambio();
    if (DUENO_URL) { const u = new URL(location.href); u.searchParams.delete('dueno'); location.href = u.href; return; }
    DUENO = false; BETA = TEST; toast('Saliste del modo dueño'); pintarAjustes(); },
  modMenu: () => { if (DUENO) menuDueno(); },
  salirCuenta: () => salirCuenta(),
  creditos: () => verCreditos(),
  tMusica: () => { S.ajustes.musica = !S.ajustes.musica; actualizarMusica(); cambio(); pintarAjustes(); },
  tSonido: () => { S.ajustes.sonido = !S.ajustes.sonido; actualizarVoz(); cambio(); pintarAjustes(); sfx('toque'); },
  tVoz: () => { S.ajustes.voz = S.ajustes.voz === false; actualizarVoz(); cambio(); pintarAjustes(); sfx('toque'); if (S.ajustes.voz !== false && Voz && S.mascota) setTimeout(() => decir(pick(['¡Hola!', 'Acá me escuchás', '¿Me oís bien?']), 1800), 250); },
  reprobar: () => { const pf = probarCelular(true); post.auto = !TEST || !!Q.get('adapt'); encuadrar(); pintarAjustes(); toast('Tu celular: ' + NIVELES_EQ[pf.nivel]); sfx('toque'); },
  tPost: () => { S.ajustes.post = S.ajustes.post === false; post.setActivo(S.ajustes.post); cambio(); pintarAjustes(); sfx('toque'); },
  copiar: async (d, b) => {
    const c = S.cuenta.codigo; if (!c) { toast('Todavía no hay código, falta conexión', true); asegurarCuenta(); return; }
    let ok = false;
    try { await navigator.clipboard.writeText(c); ok = true; } catch { try { const t = document.createElement('textarea'); t.value = c; t.style.position = 'fixed'; t.style.opacity = 0; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch { /* nada */ } }
    toast(ok ? 'Código copiado' : 'No pude copiar, anotalo a mano', !ok); if (ok) sfx('moneda');
  },
  intro: async () => { const e = entrada(); if (!e) return; const m = mascota(e.id); irTab('casa'); await cinematica({ ...m, nombre: e.nombre, fases: [m.fases[e.fase - 1], ...m.fases] }, false); encuadrar(); },
  visor: () => { if (TEST || DUENO) abrirVisor(); },
  reiniciar: async () => { if (!TEST && !DUENO) return; // borra todo y vuelve a la intro; la cuenta queda y se pisa en el servidor con el estado nuevo
    if (!confirm('¿Reiniciar el juego desde cero? Se borran tu JBuddy, tus monedas y tu casa, y vuelve la intro.')) return;
    const cuenta = S.cuenta; S = estadoNuevo(); S.cuenta = cuenta; guardar(); lsDel(KEY_FOTOS);
    try { syncPend = true; await Promise.race([subir(), new Promise((r) => setTimeout(r, 4000))]); } catch { /* sin conexión: igual se reinicia en este equipo */ }
    location.reload();
  },
};
for (const [id, tabla] of [['p-tareas', tareaAcc], ['p-tienda', tiendaAcc], ['p-juegos', juegosAcc], ['p-habs', habAcc], ['p-regalos', regaloAcc], ['p-album', { verPet: () => verPet(), verCol: (d) => verCol(+d.i), elegirPet: (d) => elegirPet(d.id), incubar: () => incubarOtro() }], ['p-ajustes', ajusteAcc]]) {
  $('#' + id).addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || !tabla[b.dataset.act]) return; if (b.dataset.act !== 'reclamar') sfx('boton'); tabla[b.dataset.act](b.dataset, b); });
}

/* ====================== cinemática, nombre, primera vez ====================== */
// versión simple (si cine.js no está o falla): solo el huevo (sin manga) que se abre con 3 toques
async function revelarSimple(c, m) {
  c.style.background = '#000';
  const alTocar = (el) => new Promise((r) => el.addEventListener('pointerup', r, { once: true }));
  c.style.background = 'linear-gradient(180deg,#ffd6ea,#fff0c2)';
  c.innerHTML = `<div class="huevo-cine"><div class="hv-wrap" id="hv">${HUEVO_SVG}</div><div id="tx" class="tx">¡Un huevo! Tocalo 3 veces</div><div class="toques" id="toques"><i></i><i></i><i></i></div></div>`;
  const hv = $('#hv', c), tx = $('#tx', c), pts = $$('#toques i', c);
  for (let n = 1; n <= 3; n++) {
    await alTocar(hv);
    pts[n - 1].classList.add('on'); hv.classList.remove('sacude'); void hv.offsetWidth; hv.classList.add('sacude'); sfx('toque');
    hv.style.setProperty('--g', n * 7 + 'deg');
    if (n < 3) tx.textContent = n === 1 ? '¡Se movió!' : '¡Uno más!';
  }
  tx.textContent = '¡Se está abriendo...!'; sfx('flash');
  hv.style.transition = 'transform .5s,opacity .5s'; hv.style.transform = 'scale(1.7)'; hv.style.opacity = 0;
  confeti(cont.clientWidth / 2, cont.clientHeight / 2, 50, 1.3);
  const foto = await obtenerFoto(m.id, 1);
  await wait(500);
  hv.style.transform = 'scale(1)'; hv.style.opacity = 1; hv.className = 'hv-wrap salio';
  hv.innerHTML = foto ? `<img src="${foto}" alt="${esc(m.nombre)}">` : ic('estrella');
  tx.innerHTML = `¡Salió ${esc(m.nombre)}!<br>${pildoraRz(m.id)}`; sfx('nivel'); lluviaConfeti(rarezaDe(m.id) === 'mitico' ? 140 : rarezaDe(m.id) === 'legendario' ? 90 : rarezaDe(m.id) === 'epico' ? 60 : 40);
  await new Promise((r) => { const b = document.createElement('button'); b.className = 'btn'; b.style.marginTop = '20px'; b.textContent = 'Seguir'; b.onclick = r; $('.toques', c).replaceWith(b); });
  c.style.background = '';
}
async function cinematica(m, soloHuevo) {
  if (TEST && !Q.get('cine')) return;
  cineActivo = true; pausaMusica = true; if (Voz) Voz.parar(); actualizarMusica();
  const c = $('#cine'); c.hidden = false; c.innerHTML = ''; c.style.background = '';
  $('#splash').classList.add('fuera');
  try {
    const mod = await import('./cine.js');
    await mod.jugarCinematica({ contenedor: c, mascota: m, soloHuevo, sinManga: true, sonido: !!S.ajustes.sonido });
  } catch (err) {
    console.warn('[jbuddys] cine.js no disponible o falló, uso una versión simple:', err && err.message);
    c.innerHTML = ''; await revelarSimple(c, m);
  }
  c.innerHTML = ''; c.hidden = true; c.style.background = '';
  cineActivo = false; pausaMusica = false; actualizarMusica(); encuadrar();
}
async function pedirNombre(m) {
  const r = await modal(`<div class="estrella-grande">${ic('huella').replace(/<svg/, '<svg style="width:90px;height:90px"')}</div><h3>¿Cómo lo vas a llamar?</h3><p>Elegí un nombre para tu nuevo JBuddy</p><input id="inNombre" maxlength="14" value="${esc(m.nombre)}" aria-label="Nombre">`, [{ t: 'Listo', cls: 'menta' }]);
  return (r.valor || '').trim().slice(0, 14) || m.nombre;
}
function elegirHuevo() { // al azar según la rareza, sin repetir los que ya tenés
  const tengo = new Set([...(S.coleccion || []).map((c) => c.id), S.mascota && S.mascota.id]);
  const libres = MASCOTAS.filter((m) => !tengo.has(m.id)), pool = libres.length ? libres : MASCOTAS;
  const peso = (m) => { const rz = rarezaDe(m.id); return RAREZAS[rz].p / pool.filter((x) => rarezaDe(x.id) === rz).length; };
  let t = Math.random() * pool.reduce((a, m) => a + peso(m), 0);
  for (const m of pool) { t -= peso(m); if (t <= 0) return m; }
  return pool[pool.length - 1];
}
async function nuevoHuevo(m) { // tu único JBuddy: sale al azar del huevo (fase 1)
  S.mascota = { id: m.id, nombre: m.nombre, fase: 1 }; S.habilidades = HAB0(); S.xp = 0; cambio();
  await cinematica(m, false);
  S.mascota.nombre = await pedirNombre(m);
  irTab('casa', true); pintarHUD(); cambio();
  await aparecerPet();
}
async function aparecerPet() {
  const e = entrada(); if (!e) return;
  cancelarModo(); if (S.stats.dormido) despertar(true); detenerClip();
  await cargarPet(e.id, e.fase);
  if (P) { P.root.scale.setScalar(0.3); const pp = P; await anim(500, (k) => { const s = k < 0.7 ? lerp(0.3, 1.12, k / 0.7) : lerp(1.12, 1, (k - 0.7) / 0.3); pp.root.scale.setScalar(s); }); }
  if (P) { chispas(P.rect.cx, P.rect.cy, 10, 80); sfx('toque'); reproducir('saludar', { dur: 2.2 }); }
  pedirFoto(e.id, e.fase);
}
/* ====================== animación de la mascota y bucle principal ====================== */
let idleT = rnd(6, 10);
// gestos (gestos.js): animaciones procedurales encima del cuerpo, con sus efectos (partículas, textos y sonidos)
let ultGesto = '';
function gesto(n) {
  if (!P || !GESTOS[n] || (P.lie || 0) > 0.1 || S.stats.dormido) return false;
  if (P.gesto && P.gesto.g.boca) P.abrir = false;
  P.gesto = { g: GESTOS[n], n, t: 0, ev: 0 }; ultGesto = n; return true;
}
const EFECTO_GESTO = {
  chispas: (r) => chispas(r.cx, r.y0 + r.h * 0.3, 8, 50),
  confeti: (r) => { confeti(r.cx, r.y0 + r.h * 0.2, 34); sfx('pop'); },
  jaja: (r) => { textoFx(r.cx - 28, r.y0, 'ja', '#ffe27a', 22); setTimeout(() => P && textoFx(P.rect.cx + 26, P.rect.y0 - 10, 'ja', '#ffe27a', 24), 220); },
  sorpresa: (r) => { textoFx(r.cx + r.w * 0.3, r.y0 - 6, '!', '#ffd23f', 34); sfx('pop'); },
  estira: (r) => textoFx(r.cx, r.y0 - 4, 'Mmmm', '#ffffff', 20),
  bostezo: () => { const [x, y] = bocaPos(); textoFx(x + 30, y - 10, 'Aaah...', '#e8e0ff', 20); },
  corazon: (r) => corazones(r.cx + r.w * 0.25, r.y0 + 20, 2),
  achis: () => { const [x, y] = bocaPos(); nubecitas(x, y + 6, 8, Math.random() < 0.5 ? -1 : 1); textoFx(x, y - 22, '¡Achís!', '#ffffff', 26); sfx('patada'); },
  brr: (r) => textoFx(r.cx, r.y0 - 4, 'Brrr', '#bfe6ff', 22),
  mareo: (r) => orbitar(r.cx, r.y0 + 4, 3, Math.min(46, r.w * 0.45)),
  gotas: (r) => { for (let i = 0; i < 12; i++) { const l = i % 2 ? 1 : -1; push({ k: 'circ', x: r.cx + l * r.w * rnd(0.25, 0.45), y: r.y0 + r.h * rnd(0.15, 0.7), vx: l * rnd(150, 340), vy: rnd(-230, -60), g: 950, r: rnd(2, 4), c: pick(['#bfe6ff', '#e8f6ff', '#9fd6ff']), life: 0.7, max: 0.7 }); } sfx('agua'); },
};
function aplicarGesto(pet, dt) {
  const G = pet.gesto; pet.bob.rotation.x = 0; pet.gy = 0;
  if (!G) return;
  if (!G.pausa) G.t += dt; const u = Math.min(1, G.t / G.g.dur);
  const o = { rx: 0, ry: 0, rz: 0, px: 0, py: 0, sx: 1, sy: 1 };
  G.g.f(u, o);
  const evs = G.g.ev || [];
  while (G.ev < evs.length && u >= evs[G.ev][0]) { const f = EFECTO_GESTO[evs[G.ev][1]]; if (f && pet.rect) try { f(pet.rect); } catch { /* nada */ } G.ev++; }
  if (G.g.boca && pet.boca) pet.abrir = u >= G.g.boca[0] && u < G.g.boca[1];
  const a = pet.alto || 1;
  pet.bob.rotation.x = o.rx; pet.bob.rotation.y += o.ry; pet.bob.rotation.z += o.rz;
  pet.bob.position.x += o.px * a; pet.bob.position.y += o.py * a; pet.gy = o.py * a;
  if (G.g.centro) { const c = a * 0.5; pet.bob.position.y += c * (1 - Math.cos(o.rx)); pet.bob.position.z -= c * Math.sin(o.rx); }
  pet.bob.scale.x *= o.sx; pet.bob.scale.z *= o.sx; pet.bob.scale.y *= o.sy;
  if (u >= 1) { pet.gesto = null; if (G.g.boca) pet.abrir = false; }
}
function animarPet(dt, t) {
  const pet = P, st = S.stats, dorm = !!st.dormido;
  pet.mixer.update(dt); animarIdle(pet, dt, t, dorm); corregirBrazos(pet, dt);
  pet.sqv += (-pet.sq * 230 - pet.sqv * 10) * dt; pet.sq += pet.sqv * dt;
  if (pet.jy > 0 || pet.jv > 0) { pet.jv -= 22 * dt; pet.jy += pet.jv * dt; if (pet.jy <= 0) { pet.jy = 0; pet.jv = 0; } }
  pet.root.position.y = pet.jy + (dorm && casa.hayCama ? 0.13 * (pet.lie || 0) : 0);
  pet.wig *= 1 - Math.min(1, dt * 3.5);
  const bajo = st.energia < 20 || st.hambre < 15;
  const ritmo = dorm ? 1.1 : bajo ? 1.3 : 2.1, amp = dorm ? 0.024 : bajo ? 0.007 : 0.014;
  const s = Math.sin(t * ritmo) * amp, acto = !!pet.act;
  pet.bob.scale.set(1 - s * 0.5 + pet.sq * 0.1, 1 + s - pet.sq * 0.14, 1 - s * 0.5 + pet.sq * 0.1);
  pet.lean = (pet.lean || 0) + ((dorm ? 0.2 : bajo ? 0.06 : 0) - (pet.lean || 0)) * Math.min(1, dt * 2);
  // al dormir: va a su cama (si la tiene) y se acuesta de costado
  pet.lie = (pet.lie || 0) + ((dorm ? 1 : 0) - (pet.lie || 0)) * Math.min(1, dt * 2.2);
  const hum = pet.tipo === 'humanoide'; // los humanoides se acuestan de costado; los demás se hacen bollito en la cama
  const th = pet.lean * (1 - pet.lie) + (acto ? 0 : Math.sin(t * 0.9) * 0.012) - pet.lie * (hum ? 1.52 : 0.18);
  pet.bob.rotation.z = th;
  const ks = 1 - (hum ? 0.27 : 0.3) * pet.lie; pet.bob.scale.multiplyScalar(ks); if (!hum) pet.bob.scale.y *= 1 - 0.12 * pet.lie; // dormido se achica para entrar en la cama y en pantalla
  const grosor = hum ? pet.raw.size.x * pet.escala * 0.8 : pet.ancho; // acostado de costado apoya el ancho de hombros, no el máximo
  pet.bob.position.set(Math.sin(th) * pet.alto * 0.5 * ks, (1 - Math.cos(th)) * grosor * 0.5 * ks, 0);
  const dest = dorm && casa.hayCama ? casa.cama : { x: POS_PET.x, z: POS_PET.z };
  pet.root.position.x += (dest.x - pet.root.position.x) * Math.min(1, dt * 2.6); pet.root.position.z += (dest.z - pet.root.position.z) * Math.min(1, dt * 2.6);
  pet.bob.rotation.y = Math.sin(t * 34) * pet.wig;
  aplicarGesto(pet, dt);
  if (pet.spin) pet.root.rotation.y += pet.spin * dt;
  else if (!bloqueo) { const ob = enMitad ? Math.sin(t * 0.8) * 0.55 : 0; pet.root.rotation.y += (ob - pet.root.rotation.y) * Math.min(1, dt * 3); }
  animarAdornos(pet, t);
  if (!acto) {
    if (pet.blinkOn > 0) pet.blinkOn -= dt; else { pet.blink -= dt; if (pet.blink <= 0) { pet.blink = rnd(2.2, 4.5); pet.blinkOn = 0.14; } }
    if (pet.ojos) pet.ojos.scale.setScalar(dorm || pet.blinkOn > 0 ? 1 : 0);
    if (pet.boca) pet.boca.scale.setScalar(pet.abrir ? 1 : 0);
  }
  sombraPet.position.set(pet.root.position.x + pet.lie * pet.alto * 0.12, 0.02 + (dorm && casa.hayCama ? 0.1 * pet.lie : 0), pet.root.position.z);
  const k = 1 - clamp((pet.jy + (pet.gy || 0)) / 1.2, 0, 0.6), ex = 1 + pet.lie * (pet.alto / pet.ancho - 1) * 0.7;
  sombraPet.scale.set(pet.ancho * 1.3 * k * ex * pet.root.scale.x, pet.ancho * 1.0 * k * pet.root.scale.x * (1 + pet.lie * 0.3), 1);
}
let tPrev = performance.now(), tSeg = 0;
function bucle(now) {
  requestAnimationFrame(bucle);
  const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
  if (document.hidden || !S || minijugando) return; // en un minijuego la casa queda quieta del todo: sólo dibuja el juego
  tSeg += dt;
  fxUpdate(dt);
  if (bano) animarBano(dt, tSeg);
  const enCasa = (tabActual === 'casa' || enMitad) && !cineActivo && !minijugando;
  animarMonedas(dt);
  if (!enCasa || !P) { fxDraw(); post.ocioso(dt); return; }
  if (Math.abs(luzObj - luz) > 0.003) { luz += (luzObj - luz) * Math.min(1, dt * 2.5); aplicarLuz(luz); }
  animarPet(dt, tSeg); casa.animar(dt, tSeg);
  actualizarRect(P);
  posBurbuja();
  if (brillo.visible) brillo.position.x = P.root.position.x;
  const dorm = S.stats.dormido;
  if (dorm) { zzzT -= dt; if (zzzT <= 0) { zzzT = 1.3; zzz(P.rect.cx + P.rect.w * 0.15, P.rect.y0 + P.rect.h * 0.22); } }
  else if (!ocupado() && !modo && !bloqueo && !cineActivo) {
    idleT -= dt;
    if (idleT <= 0 && !P.gesto) { idleT = rnd(7, 13); const q = Math.random(); if (q < 0.18) reproducir('saludar', { dur: 2.2 }); else if (q < 0.26) { P.jv = 4.2; P.jy = 0.001; P.sqv = 3; } else gesto(gestoSolo(S.stats, ultGesto)); }
  }
  casa.sombra(dt, !!(P.act || P.gesto || P.jy > 0 || P.spin || P.wig > 0.01 || Math.abs(P.sq) > 0.02 || Math.abs(P.root.scale.x - 1) > 0.002 || (P.lie > 0.01 && P.lie < 0.99))); // las sombras no se recalculan cada cuadro
  post.render(); if (!TEST || Q.get('adapt')) post.vigilar();
  if (capPend) { const r = capPend; capPend = null; try { r(canvas.toDataURL('image/jpeg', 0.92)); } catch { r(null); } }
  fxDraw();
}

// toques sobre la mascota
// un toque = saludo; frotarla = mimos; dos toques = baile; mantenerla apretada = charla
let roce = null, ultToque = [0, 0, 0], ultMimos = 0;
function mimos(x, y) {
  const n = performance.now(); if (n - ultMimos < 2200 || !P) return; ultMimos = n;
  corazones(x, y - 24, 5); chispas(x, y - 30, 3, 40); sfx('toque'); P.sqv = -2.2; addStat('alegria', 6);
  if (!ocupado()) reproducir('saludar', { dur: 1.6 });
  decir(pick(['¡Qué rico!', 'Mmm, me encantan los mimos', '¡Seguí, seguí!']), 1500); pintarHUD();
}
function mimosBoton() {
  if (bloqueo || !S || !P) return;
  if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; }
  mimos(P.rect.cx, P.rect.cy);
}
function regaloRapido() { // botón Regalo: abre el del día (o el de la semana); si ya están los dos, muestra el calendario
  if (bloqueo) return;
  if (regaloListo('diario')) { irTab('regalos'); setTimeout(() => abrirCalendario(), 450); } else if (regaloListo('semanal')) abrirRegalo('semanal'); else irTab('regalos');
}
canvas.addEventListener('pointerdown', (ev) => {
  if (bloqueo || !S || !P) return;
  const [x, y] = rel(ev);
  if (S.stats.dormido) { despertar(); return; }
  if (modo || !sobrePet(x, y, 0)) return;
  roce = { id: ev.pointerId, x0: x, y0: y, ult: [x, y], dist: 0, giros: 0, dirX: 0, largo: false };
  try { canvas.setPointerCapture(ev.pointerId); } catch { /* nada */ }
  roce.timer = setTimeout(() => { if (roce && !roce.largo && roce.dist < 16) { roce.largo = true; sfx('boton'); irTab('charla'); } }, 650);
});
canvas.addEventListener('pointermove', (ev) => {
  if (!roce || roce.id !== ev.pointerId) return;
  const [x, y] = rel(ev), dx = x - roce.ult[0], d = Math.hypot(dx, y - roce.ult[1]); roce.ult = [x, y]; roce.dist += d;
  if (Math.abs(dx) > 1.5) { const s = Math.sign(dx); if (roce.dirX && s !== roce.dirX) roce.giros++; roce.dirX = s; }
  if (roce.dist > 200 && roce.giros >= 3) { mimos(x, y); roce.dist = 0; roce.giros = 0; }
});
const finRoce = (ev) => {
  if (!roce || roce.id !== ev.pointerId) return;
  const r = roce; roce = null; clearTimeout(r.timer);
  if (r.largo || r.dist >= 16 || ev.type === 'pointercancel') return;
  const [x, y] = rel(ev), n = performance.now();
  if (n - ultToque[2] < 380 && Math.hypot(x - ultToque[0], y - ultToque[1]) < 50 && !ocupado()) { ultToque[2] = 0; jugar(); return; }
  ultToque = [x, y, n];
  if (Math.random() < 0.3) { P.jv = 3.6; P.jy = 0.001; }
  tocarPet(x, y);
};
canvas.addEventListener('pointerup', finRoce); canvas.addEventListener('pointercancel', finRoce);


/* ====================== visor de todos los JBuddys (16 x 3 fases) en la sala 3D ====================== */
const visor = { on: false, i: 0, fase: 1, cargando: false, pend: false };
(() => {
  const d = document.createElement('div'); d.id = 'visor'; d.hidden = true;
  d.innerHTML = `<div class="vtop"><b id="vNom"></b><small id="vSub"></small></div><div class="vbot"><div class="vfila"><button class="btn chico cielo" data-v="prev" aria-label="Anterior">&#9664;</button><div class="vcont" id="vCont"></div><button class="btn chico cielo" data-v="next" aria-label="Siguiente">&#9654;</button></div><div class="vfila vfases"><button class="btn chico" data-f="1">Fase 1</button><button class="btn chico" data-f="2">Fase 2</button><button class="btn chico" data-f="3">Fase 3</button></div><div class="vclips" id="vClips"></div><div class="vfila"><button class="btn chico lila" data-v="salir">Salir del visor</button></div></div>`;
  $('#juego').appendChild(d);
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; sfx('boton');
    if (b.dataset.v === 'prev') visorIr(-1); else if (b.dataset.v === 'next') visorIr(1); else if (b.dataset.v === 'salir') cerrarVisor();
    else if (b.dataset.f) visorFase(+b.dataset.f); else if (b.dataset.clip) { if (P) reproducir(b.dataset.clip, { veces: 1 }); }
  });
  window.addEventListener('keydown', (e) => { if (!visor.on) return; if (e.key === 'ArrowLeft') visorIr(-1); else if (e.key === 'ArrowRight') visorIr(1); else if (e.key === 'Escape') cerrarVisor(); });
})();
async function visorCargar() {
  if (visor.cargando) { visor.pend = true; return; }
  visor.cargando = true;
  const m = MASCOTAS[visor.i];
  $('#vNom').textContent = m.nombre; $('#vSub').textContent = `${visor.i + 1} / ${MASCOTAS.length} · Fase ${visor.fase}`;
  $$('#visor [data-f]').forEach((b) => b.classList.toggle('limon', +b.dataset.f === visor.fase));
  try { detenerClip(); await cargarPet(m.id, visor.fase); } catch (e) { console.warn('visor', e); }
  visor.cargando = false;
  if (visor.pend) { visor.pend = false; return visorCargar(); }
  if (P) { const cl = Object.keys(P.clips); $('#vClips').innerHTML = cl.length ? cl.map((n) => `<button class="btn chico" data-clip="${n}">${esc(n.replace(/_/g, ' '))}</button>`).join('') : '<small>Sin animaciones: se mueve solo</small>'; }
  const a = $('#vCont'); if (a) a.textContent = m.sprite8 ? '2.5D (8 direcciones)' : m.tipo === 'humanoide' ? 'Humanoide' : m.tipo === 'cubos' ? 'De cubos' : 'Objeto';
}
function visorIr(d) { visor.i = (visor.i + d + MASCOTAS.length) % MASCOTAS.length; visorCargar(); }
function visorFase(f) { visor.fase = f; visorCargar(); }
function abrirVisor() {
  if (visor.on) return; visor.on = true; sinAdornos3d = true;
  const e = entrada(); visor.i = Math.max(0, MASCOTAS.findIndex((m) => e && m.id === e.id)); visor.fase = e ? e.fase : 1;
  irTab('casa'); cont.classList.add('visor'); $('#visor').hidden = false; visorCargar();
}
async function cerrarVisor() {
  if (!visor.on) return; visor.on = false; sinAdornos3d = false;
  cont.classList.remove('visor'); $('#visor').hidden = true; detenerClip();
  const e = entrada(); if (e) await cargarPet(e.id, e.fase);
  encuadrar(); irTab('ajustes');
}
/* ====================== arranque ====================== */
// ?test=1 siembra un estado de prueba: pet, fase (o hab=fuerza:3,...), plata, oro, rayos, rp, adornos, puestos, verificadas, hecho, hambre...
function sembrar() {
  const s = estadoNuevo();
  const id = mascota(Q.get('pet')) ? Q.get('pet') : 'messi';
  s.mascota = { id, nombre: mascota(id).nombre, fase: 1 };
  if (Q.get('hab')) Q.get('hab').split(',').forEach((kv) => { const [k, v] = kv.split(':'); if (k in s.habilidades) s.habilidades[k] = clamp(+v | 0, 0, TOPE_HAB); });
  else { const f = clamp(+(Q.get('fase') || 1), 1, 3); const n = f === 3 ? MEJORAS_FASE3 : f === 2 ? MEJORAS_FASE2 : 0; for (let i = 0; i < n; i++) s.habilidades[HABS[i % 6][0]]++; }
  s.mascota.fase = faseDeSuma(sumaHab(s.habilidades));
  s.plata = +(Q.get('plata') || 120); s.oro = +(Q.get('oro') || 0); s.rayos = +(Q.get('rayos') || 0); s.rayos_premium = +(Q.get('rp') || 0);
  for (const k of ['hambre', 'alegria', 'energia', 'limpieza']) if (Q.get(k) !== null) s.stats[k] = +Q.get(k);
  if (Q.get('dormido')) s.stats.dormido = true;
  if (Q.get('deco')) Q.get('deco').split(',').forEach((d) => { if (!s.casa.tengo.includes(d)) s.casa.tengo.push(d); });
  if (Q.get('pared')) { s.casa.pared = Q.get('pared'); s.casa.tengo.push('pared_' + Q.get('pared')); }
  if (Q.get('adornos')) s.adornos.tiene = Q.get('adornos').split(',').filter((a) => ADORNOS[a]);
  if (Q.get('puestos')) s.adornos.puestos = Q.get('puestos').split(',').filter((a) => ADORNOS[a]);
  if (Q.get('verificadas')) s.tareas_verificadas = Q.get('verificadas').split(',');
  if (Q.get('hecho')) s.tareas_hechas = +Q.get('hecho');
  return s;
}
const ocultarSplash = () => (window.JBCarga ? window.JBCarga.salir().catch(() => $('#splash').classList.add('fuera')) : Promise.resolve($('#splash').classList.add('fuera'))).finally(() => { enCarga = false; actualizarMusica(); }); // carga.js: barra a 100 %, salto del huevo, fade y libera la escena 3D
/* ====================== entrar: sólo adentro de Rezona y con Google ====================== */
// El juego se publica en Rezona (sus juegos se sirven desde prod.cdn-rezona.com) como un HTML que abre esta página en un iframe.
// Afuera de Rezona no arranca. Adentro pide entrar con Google sí o sí: la mascota queda atada a esa cuenta y vuelve cada vez que se
// abre el juego, en cualquier aparato (el servidor: /jb/api/google; la página de Google es la misma de JXMod, /api/cuenta/entrar).
const REZONA_OK = /(^|\.)cdn-rezona\.com$|(^|\.)rezona\.ai$/;
const hostDe = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
function enRezona() {
  if (TEST || DUENO || ['localhost', '127.0.0.1'].includes(location.hostname)) return true;
  if (window.top === window) return false;
  const ao = location.ancestorOrigins;
  if (ao && ao.length) return [...ao].some((o) => REZONA_OK.test(hostDe(o)));
  return REZONA_OK.test(hostDe(document.referrer));
}
function bloqueoFuera() {
  const d = document.createElement('div'); d.id = 'login'; d.className = 'on';
  d.innerHTML = `<div class="lg-caja"><div class="lg-logo">JBuddys</div><p>JBuddys se juega adentro de <b>Rezona</b>. Buscalo ahí para encontrar a tu mascota.</p><a class="btn limon" href="https://rezona.ai" target="_top" rel="noopener">Ir a Rezona</a></div>`;
  document.body.appendChild(d);
}
const azar64 = (n) => { const b = crypto.getRandomValues(new Uint8Array(n)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const sha256hex = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
// la cuenta guardada en este aparato (si ya entró con Google, no pregunta más)
function cuentaGuardada() { try { const c = JSON.parse(lsGet(KEY_CUENTA) || 'null'); return c && c.google && c.token ? c : null; } catch { return null; } }
// la pantalla de entrar: botón de Google (abre la página de Google en otra pestaña) y espera a que vuelva la sesión
function entrarGoogle() {
  return new Promise((listo) => {
    const viejo = (() => { try { const c = JSON.parse(lsGet(KEY_CUENTA) || 'null'); return (c && c.token) || ''; } catch { return ''; } })();
    const d = document.createElement('div'); d.id = 'login';
    d.innerHTML = `<div class="lg-caja"><div class="lg-logo">JBuddys</div><h2>Entrá para jugar</h2>
      <p>Tu JBuddy queda guardado en tu cuenta de Google: está ahí cada vez que vuelvas a abrir el juego, en cualquier celular.</p>
      <button class="btn cielo lg-g" id="lgIr"><span class="lg-gi">G</span>Entrar con Google</button>
      <p class="lg-est" id="lgEst"></p><div class="lg-link" id="lgLink"></div></div>`;
    document.body.appendChild(d); requestAnimationFrame(() => d.classList.add('on'));
    let v = '', pide = 0, vivo = true;
    const est = (t, mal) => { const e = $('#lgEst'); e.textContent = t; e.classList.toggle('mal', !!mal); };
    const preguntar = async () => {
      if (!vivo || !v) return;
      try {
        const r = await fetch('/api/cuenta/listo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ v }) });
        const j = await r.json().catch(() => ({}));
        if (j.vencido) { est('Se venció: tocá «Entrar con Google» otra vez.', true); v = ''; return; }
        if (j.token) {
          est('Buscando tu JBuddy…');
          const h = { Authorization: 'Bearer ' + j.token }; if (viejo) h['X-JB-Token'] = viejo;
          const g = await (await fetch('api/google', { method: 'POST', headers: h })).json();
          if (!g || !g.token) throw new Error('google');
          const c = { codigo: String(g.codigo || ''), token: String(g.token), id: g.id || '', google: true, nombre: String(g.nombre || '') };
          lsSet(KEY_CUENTA, JSON.stringify(c)); vivo = false;
          d.classList.remove('on'); setTimeout(() => d.remove(), 400);
          sfx('moneda'); listo({ ...c, datos: g.datos, mismo: !!g.mismo }); return;
        }
      } catch { est('Sin conexión: reintentando…', true); }
      if (vivo && v) pide = setTimeout(preguntar, 1500);
    };
    $('#lgIr').onclick = async () => {
      sfx('boton'); clearTimeout(pide);
      v = azar64(36); const e = await sha256hex(v);
      const url = location.origin + '/api/cuenta/entrar?e=' + e + '&l=es&p=jb';
      let w = null; try { w = window.open(url, '_blank'); if (w) try { w.opener = null; } catch { /* nada */ } } catch { w = null; }
      est('Esperando que entres con Google…');
      $('#lgLink').innerHTML = `<small>¿No se abrió? Copiá este link y abrilo en Chrome:</small><input readonly value="${url}"><button class="btn gris2 chico" id="lgCopia">Copiar link</button>`;
      $('#lgCopia').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Link copiado'); } catch { $('#lgLink input').select(); } };
      if (w === null) est('Abrí el link de abajo en tu navegador para entrar.');
      pide = setTimeout(preguntar, 2000);
    };
  });
}
// qué partida se usa después de entrar: la de la cuenta; la de este aparato sólo si es de la misma cuenta y tiene mascota
function partidaDe(g) {
  const local = cargarLocal(), nube = normalizar(g.datos);
  let s = g.mismo && local && local.mascota ? local : (nube && nube.mascota ? nube : null);
  if (!s && g.mismo && local) s = local;
  if (s) s.cuenta = { codigo: g.codigo, token: g.token };
  return s;
}
async function salirCuenta() {
  const r = await modal('<h3>Salir de la cuenta</h3><p>Tu JBuddy queda guardado en tu cuenta de Google. Para volver a verlo, entrá otra vez con la misma cuenta.</p>', [{ t: 'Salir', cls: 'rojo' }, { t: 'Cancelar', cls: 'gris2' }], { cerrarFuera: true });
  if (r.i !== 0) return;
  try { await subir(); } catch { /* nada */ }
  lsDel(KEY_CUENTA); lsDel(KEY); lsDel(KEY_FOTOS); location.reload();
}

async function main() {
  DUENO = await esDueno(); if (DUENO) BETA = true;
  await Promise.race([iniciarIdioma(), new Promise((r) => setTimeout(r, 3500))]).catch(() => {});
  construirUI(); ajustarFx(); encuadrar();
  casa.precalentar(camera); // shaders en paralelo y texturas a la GPU de a poco
  sondearComida(); casa.cargarExternos().then(() => { try { aplicarDeco(); casa.precalentar(camera); } catch (e) { console.error(e); } }).catch(() => {});
  cargarCatalogo();
  try { if (window.parent !== window) window.parent.postMessage({ jb: 'listo' }, '*'); } catch { /* nada */ }
  if (TEST) S = sembrar();
  else {
    if (!enRezona()) { bloqueoFuera(); ocultarSplash(); return; }
    const c = cuentaGuardada();
    if (c) { S = cargarLocal(); if (!S || !S.mascota) { const r = await restaurarDelServidor(); if (r) S = r; } if (S) S.cuenta = { codigo: c.codigo, token: c.token }; }
    else if (Q.get('sl') === '1' || DUENO_URL) { S = cargarLocal(); if (!S) { const r = await restaurarDelServidor(); if (r) S = r; } }   // (sin login: la cuenta anónima de este aparato)
    else { const g = await entrarGoogle(); S = partidaDe(g); if (!S) { S = estadoNuevo(); S.cuenta = { codigo: g.codigo, token: g.token }; } guardar(); programarSync(); }
  }
  if (!S) S = estadoNuevo();
  // (el código secreto guardado en la partida: vale en cualquier aparato y aunque el navegador no guarde nada adentro de Rezona)
  if (!DUENO && S.ajustes && S.ajustes.dueno && await claveDueno(S.ajustes.dueno)) { DUENO = true; BETA = true; }
  S.stats.t = S.stats.t || Date.now();
  actualizarMusica(); actualizarVoz();
  // precarga real (carga.js): GLB de las 3 fases de tu mascota (o la fase 1 + cine.js si es la primera vez); quedan en THREE.Cache y cargarPet no los vuelve a bajar
  const nueva = S.mascota ? null : elegirHuevo();
  if (window.JBCarga) {
    const m0 = S.mascota ? mascota(S.mascota.id) : nueva, f0 = S.mascota ? clamp(S.mascota.fase, 1, 3) : 1;
    if (m0) { const us = S.mascota ? [m0.fases[f0 - 1], ...m0.fases.filter((_, i) => i !== f0 - 1)] : [m0.fases[0]]; window.JBCarga.precargar(us); }
    if (nueva) window.JBCarga.modulo(() => import('./cine.js'), 150);
  }
  if (Q.get('post') !== '0') post.setActivo(S.ajustes.post !== false); // brillo y color (bloom + corrección de color)
  animarMonedas(0, true);
  aplicarDeco(); luzObj = luz = S.stats.dormido ? 0 : 1; aplicarLuz(luz);
  if (S.stats.dormido) { $('#noche').classList.add('on'); $('#despertar').classList.add('on'); }
  tickStats(); asegurarTareas();
  irTab('casa', true); pintarHUD();
  requestAnimationFrame(bucle);
  setInterval(() => { tickStats(); pintarHUD(); cartelesNecesidad(); }, 1000);
  setInterval(() => { guardar(); if (S.tareas.dia !== hoyStr() && asegurarTareas()) { pintarHUD(); if (tabActual === 'tareas') pintarTareas(); } }, 15000);
  setInterval(bajarServidor, 60000);
  addEventListener('pagehide', () => { guardar(); guardarPaso(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { guardar(); guardarPaso(); } else { tickStats(); asegurarTareas(); pintarHUD(); bajarServidor(); EXT.refrescar(60000); } });
  asegurarCuenta().then(() => { bajarServidor(); EXT.refrescar().then(() => { if (tabActual !== 'tareas') pintarHUD(); }); });
  setInterval(() => { if (!document.hidden && S) EXT.refrescar(120000); }, 180000); // misiones de Discord y Rezona: cada pocos minutos
  if (!TEST || Q.get('perfil')) try { probarCelular(); } catch (e) { console.warn('perfil', e); }
  if (!S.mascota) { await ocultarSplash(); await nuevoHuevo(nueva); }
  else { try { await cargarPet(S.mascota.id, S.mascota.fase); } catch (e) { console.error(e); toast('No pude cargar a tu JBuddy. Revisá la conexión.', true); } ocultarSplash(); setTimeout(() => P && S.stats.energia > 0 && !S.stats.dormido && reproducir('saludar', { dur: 2.4 }), 700); }
  if (P) pedirFoto(S.mascota.id, S.mascota.fase);
  setTimeout(() => { if (S && S.mascota && Date.now() - (S.capT || 0) > 6 * 3600e3) subirCap(true); }, 8000);
}
if (TEST || Q.get('dbg')) window.__jb = {
  get S() { return S; }, get P() { return P; }, subirHab, irTab, jugar, iniciarBano, enjuagar, dormir, despertar, evolucion, cinematica, decir, nuevoHuevo, comprarAd: (id) => tiendaAcc.comprarAd({ id }), equipar, desequipar, lanzarJuego, abrirJuegos, comerAnim, casa, renderer, post,
  pedirFoto, repetirVoz, gesto, pose: (n, u) => { if (gesto(n)) { P.gesto.t = u * GESTOS[n].dur; P.gesto.pausa = true; P.gesto.ev = 99; } }, gestos: () => Object.keys(GESTOS), cara: (n, gorro) => caraNavidad(n, gorro), evento, asegurarTareas, darXP, armarCap, alMaximo, pintarAlbum, pintarHUD, cargarPet, confeti, reclamar, anim, cola: colaEv, sfx, aplicarDeco, aplicarLuz, tickStats, abrirRegalo, bajarServidor, ADORNOS, refrescarAdornos,
  clips: () => Object.keys(P.clips), get ADORNOS() { return ADORNOS; }, get cam() { return camera; }, get scene() { return scene; }, get rect() { return P && P.rect; }, esp: espuma, asegurarCuenta, 
  subirYa: async () => { syncPend = true; await subir(); },
  corregirBrazos: (dt) => corregirBrazos(P, dt, true), reproducir, detenerClip,
  medirBrazos: () => (P && P.idle && P.idle.sonda ? medirBrazos(P.idle.sonda, P.model) : null), // prueba: penetración (unid. del modelo) de [brazo izq, brazo der] en el torso
};
main().catch((e) => { console.error(e); const t = document.createElement('div'); t.className = 'toast mal'; t.textContent = 'Algo salió mal al arrancar: ' + e.message; $('#toasts').appendChild(t); ocultarSplash(); });

/* ====================== las tarjetas se inclinan hacia el dedo (skill «disenador-ui»: inventos) ====================== */
(() => {
  let ult = null;
  const poner = (c, rx, ry) => { c.style.setProperty('--rx', rx + 'deg'); c.style.setProperty('--ry', ry + 'deg'); };
  document.addEventListener('pointermove', (e) => {
    const c = e.target && e.target.closest ? e.target.closest('.panel .card') : null;
    if (ult && ult !== c) { poner(ult, 0, 0); ult = null; }
    if (!c || e.pointerType === 'mouse' && !e.buttons && false) return;
    const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    poner(c, (-y * 7).toFixed(2), (x * 9).toFixed(2)); ult = c;
  }, { passive: true });
  const soltar = () => { if (ult) { poner(ult, 0, 0); ult = null; } };
  document.addEventListener('pointerup', soltar, { passive: true }); document.addEventListener('pointercancel', soltar, { passive: true });
})();
