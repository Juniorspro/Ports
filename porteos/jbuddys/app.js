// JBuddys: la mascota virtual. app.js (módulo ES). Un JBuddy por usuario, 3 fases, 6 habilidades, 4 monedas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MASCOTAS, mascota } from './mascotas.js';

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
const nivelDeSuma = (n) => Math.floor(n / 6) + 1;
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
  try { encuadrar(); ajustarFx(); ajustarNieve(); } catch (e) { /* todavía no cargó la escena */ }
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
  const png = (f) => `<svg viewBox="0 0 32 32" data-png="${f}"><image href="ui/iconos/${f}.png" width="32" height="32"/></svg>`;
  for (const f of ['ajustes', 'album', 'armario', 'banio', 'casa', 'charla', 'cine', 'comida', 'dormir', 'jugar', 'microfono', 'mimos', 'oro', 'plata', 'rayo', 'regalo', 'salud', 'tareas', 'tienda']) ICON[f] = png(f);
  ICON.rayoPremium = png('rayo_premium'); ICON.rayo_premium = ICON.rayoPremium;
  const alias = { misiones: 'tareas', juegos: 'jugar', comer: 'comida', banar: 'banio', mic: 'microfono', hablar: 'charla' };
  for (const [a, f] of Object.entries(alias)) ICON[a] = png(f);
})();
/* ====================== estado y persistencia ====================== */
// Un solo JBuddy por usuario. 6 habilidades (0-100), 4 monedas, adornos, casa, tareas.
const estadoNuevo = () => ({
  v: 2, creado: Date.now(),
  mascota: null, // { id, nombre, fase }
  habilidades: HAB0(),
  plata: 100, oro: 0, rayos: 0, rayos_premium: 0,
  adornos: { tiene: [], puestos: [] },
  casa: { pared: 'navidad', piso: 'madera', tengo: ['pared_navidad', 'piso_madera'], off: [] },
  tareas_hechas: 0, tareas_verificadas: [],
  // el servidor (resumen para JXMod) lee estos dos
  activa: null, mascotas: [],
  stats: { hambre: 80, alegria: 80, energia: 90, limpieza: 90, t: Date.now(), dormido: false },
  tareas: { dia: '', lista: [], vcob: {} },
  regalos: { diario: '', semanal: '' },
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
  resumirMascotas(s);
  return s;
}
const nivelActual = (s = S) => nivelDeSuma(sumaHab(s.habilidades));
function resumirMascotas(s) { // lo que lee el resumen del servidor
  if (!s.mascota) { s.activa = null; s.mascotas = []; return; }
  s.activa = s.mascota.id;
  s.mascotas = [{ id: s.mascota.id, fase: s.mascota.fase, nombre: s.mascota.nombre, nivel: nivelDeSuma(sumaHab(s.habilidades)) }];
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
let musica = null, hayGesto = false, pausaMusica = false;
function actualizarMusica() {
  if (!S) return;
  if (!musica) { musica = new Audio('musica/casa.mp3'); musica.loop = true; musica.volume = 0.2; musica.preload = 'auto'; }
  const quiere = S.ajustes.musica && hayGesto && !document.hidden && !pausaMusica;
  if (quiere) { const p = musica.play(); if (p && p.catch) p.catch(() => {}); } else musica.pause();
}
addEventListener('pointerdown', () => { if (!hayGesto) { hayGesto = true; AC(); actualizarMusica(); } }, { capture: true });
document.addEventListener('visibilitychange', actualizarMusica);

/* ====================== 3D: escena, cuarto, mascota ====================== */
const cont = $('#juego'), canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * ESC.k, 2.5));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#1d4a8c');
const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.1, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xdff0ff, 0xffd9b0, 1.0);
const sol = new THREE.DirectionalLight(0xffffff, 1.5);
sol.position.set(1.8, 4.2, 4.5);
sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -0.0008; sol.shadow.radius = 4;
Object.assign(sol.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 14 }); sol.shadow.camera.updateProjectionMatrix();
const rim = new THREE.DirectionalLight(0x9fd0ff, 0.55); rim.position.set(-2.5, 3, -2.5); scene.add(rim);
const luzLampara = new THREE.PointLight(0xffc27a, 0, 5, 1.6);
scene.add(hemi, sol, luzLampara);

const GRAD = (() => { const d = new Uint8Array([70, 150, 215, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

const PAREDES = {
  navidad: { n: 'Navidad', a: '#2f78c4', b: '#3b8ad8', z: '#c8323f', zb: '#ffffff', precio: 0 },
  pino: { n: 'Pino', a: '#2f8f5a', b: '#3aa468', z: '#c8323f', zb: '#ffe27a', precio: 40 },
  nieve: { n: 'Nieve', a: '#bfe0ff', b: '#d6ecff', z: '#4a8fe0', zb: '#ffffff', precio: 40 },
  rosa: { n: 'Caramelo', a: '#ffc2dd', b: '#ffd4e8', z: '#ff6f9e', zb: '#ffffff', precio: 40 },
  dorado: { n: 'Dorado', a: '#e9b84a', b: '#f4cd6a', z: '#8a2a35', zb: '#ffe27a', precio: 60 },
};
function texPared(id) {
  const p = PAREDES[id] || PAREDES.navidad;
  return lienzo(1024, 640, (g, w, h) => {
    g.fillStyle = p.a; g.fillRect(0, 0, w, h);
    g.fillStyle = p.b; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 4; g.lineCap = 'round';
    for (let y = 50; y < h * 0.64; y += 96) for (let x = ((y / 96) % 2) * 64 + 32; x < w; x += 128) { // copos
      g.save(); g.translate(x, y); for (let k = 0; k < 3; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); } g.restore();
    }
    const yb = h * 0.84;
    g.fillStyle = p.z; g.fillRect(0, yb, w, h - yb);
    g.fillStyle = p.zb; for (let x = -40; x < w; x += 64) { g.beginPath(); g.moveTo(x, yb); g.lineTo(x + 34, yb); g.lineTo(x + 6, h); g.lineTo(x - 28, h); g.fill(); } // rayas de bastón dulce
    g.fillStyle = '#fff'; g.fillRect(0, yb - 9, w, 18);
    g.fillStyle = 'rgba(0,0,40,.12)'; g.fillRect(0, yb + 9, w, 6);
  });
}
const PISOS = {
  madera: { n: 'Madera', precio: 0, bg: '#f2c796' },
  baldosa: { n: 'Baldosas', precio: 50, bg: '#bfe3ff' },
  pasto: { n: 'Pasto', precio: 60, bg: '#9be8a8' },
  lunares: { n: 'Lunares', precio: 60, bg: '#ffc2dd' },
};
function texPisoDe(id) {
  return lienzo(1024, 900, (g, w, h) => {
    if (id === 'baldosa') {
      const n = 8, cw = w / n, ch = h / n;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { g.fillStyle = (r + c) % 2 ? '#bfe3ff' : '#f4fbff'; g.fillRect(c * cw, r * ch, cw, ch); }
      g.strokeStyle = 'rgba(80,140,200,.25)'; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * cw, 0); g.lineTo(i * cw, h); g.moveTo(0, i * ch); g.lineTo(w, i * ch); g.stroke(); }
    } else if (id === 'pasto') {
      g.fillStyle = '#8fdc8f'; g.fillRect(0, 0, w, h);
      const rng = mulberry(7);
      for (let i = 0; i < 900; i++) { const x = rng() * w, y = rng() * h; g.strokeStyle = rng() > 0.5 ? '#6cc577' : '#a9eea0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 10, y - 14 - rng() * 12); g.stroke(); }
      for (let i = 0; i < 26; i++) { const x = rng() * w, y = rng() * h; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
    } else if (id === 'lunares') {
      g.fillStyle = '#ffd9ea'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h + 60; y += 90) for (let x = ((y / 90) % 2) * 60; x < w + 60; x += 120) { g.fillStyle = '#ff9ec9'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - 8, y - 8, 8, 0, 7); g.fill(); }
    } else {
      const cols = ['#f7d3a8', '#f2c796', '#f9dcb6', '#efc08c'];
      const ph = h / 9; g.fillStyle = '#e2b583'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 9; r++) {
        let x = -((r * 173) % 260);
        while (x < w) { const L = 240 + ((r * 97 + x) % 90); g.fillStyle = cols[(r + Math.floor(x / 250) + r * 2) % 4]; g.fillRect(x, r * ph, L - 3, ph - 3); x += L; }
      }
      g.fillStyle = 'rgba(255,255,255,.12)'; for (let r = 0; r < 9; r++) g.fillRect(0, r * ph, w, 4);
    }
  });
}
const matPiso = new THREE.MeshToonMaterial({ map: texPisoDe('madera'), gradientMap: GRAD });
const texVentana = (noche) => lienzo(256, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  if (noche) { gr.addColorStop(0, '#1a1b4b'); gr.addColorStop(1, '#4a3f8c'); } else { gr.addColorStop(0, '#79c9ff'); gr.addColorStop(1, '#d6f0ff'); }
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (noche) {
    g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.globalAlpha = rnd(0.4, 1); g.beginPath(); g.arc(rnd(8, 248), rnd(8, 200), rnd(1, 2.6), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(170, 80, 34, 0, 7); g.fill();
    g.fillStyle = '#4a3f8c'; g.beginPath(); g.arc(184, 72, 30, 0, 7); g.fill();
  } else {
    g.fillStyle = '#fff'; [[60, 80, 1], [180, 130, 1.3], [110, 190, .8]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x, y, 22 * s, 0, 7); g.arc(x + 24 * s, y + 4, 17 * s, 0, 7); g.arc(x - 22 * s, y + 6, 15 * s, 0, 7); g.fill(); });
    g.fillStyle = '#7fe29a'; g.beginPath(); g.moveTo(0, 220); g.quadraticCurveTo(70, 160, 140, 215); g.quadraticCurveTo(200, 180, 256, 205); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
  }
});
const ventanaTex = { dia: texVentana(false), noche: texVentana(true) };

const cuarto = new THREE.Group();
scene.add(cuarto);
const matPared = new THREE.MeshBasicMaterial({ map: texPared('navidad') });
const pared = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), matPared);
pared.position.set(0, 2.8, -1.9);
cuarto.add(pared);
const pisoM = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), matPiso);
pisoM.receiveShadow = true; pisoM.rotation.x = -Math.PI / 2; pisoM.position.set(0, 0, 2.1);
cuarto.add(pisoM);
const zocalo = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 0.07), T('#ffffff'));
zocalo.position.set(0, 0.1, -1.87);
cuarto.add(zocalo);
// ventana
const ventana = new THREE.Group(); ventana.position.set(0.05, 2.62, -1.87);
{
  const marco = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.09), T('#ffffff')); ventana.add(marco);
  const vidrio = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: ventanaTex.dia })); vidrio.position.z = 0.05; vidrio.name = 'vidrio'; ventana.add(vidrio);
  const cruz1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.05), T('#ffffff')); cruz1.position.z = 0.07; ventana.add(cruz1);
  const cruz2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.1, 0.05), T('#ffffff')); cruz2.position.z = 0.07; ventana.add(cruz2);
  const alfeizar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.2), T('#ffd6ea')); alfeizar.position.set(0, -0.68, 0.1); ventana.add(alfeizar);
  for (const sx of [-1, 1]) {
    const cort = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.45, 0.1), T('#ff9ec9')); cort.position.set(sx * 0.78, -0.02, 0.1); ventana.add(cort);
    const lazo = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.13), T('#ffe27a')); lazo.position.set(sx * 0.78, -0.12, 0.1); ventana.add(lazo);
  }
  const pel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), T('#ffffff')); pel.visible = false;
}
cuarto.add(ventana);
const vidrioMesh = ventana.getObjectByName('vidrio');
// estante fijo con adornos
const estante = new THREE.Group(); estante.position.set(-0.85, 1.55, -1.82);
{
  const tabla = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.26), T('#ffffff')); estante.add(tabla);
  const libros = [['#ff9ec9', 0.07, 0.26], ['#8ad3ff', 0.06, 0.22], ['#ffe27a', 0.08, 0.3], ['#9be8c8', 0.06, 0.2]];
  let x = -0.4;
  libros.forEach(([c, w, h]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.18), T(c)); b.position.set(x + w / 2, 0.03 + h / 2, 0); estante.add(b); x += w + 0.01; });
  const osito = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), T('#ffb98a')); osito.position.set(0.12, 0.13, 0); estante.add(osito);
  for (const sx of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), T('#ffb98a')); o.position.set(0.12 + sx * 0.07, 0.22, 0); estante.add(o); }
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.1, 12), T('#c4b0ff')); maceta.position.set(0.34, 0.08, 0); estante.add(maceta);
  const cactus = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), T('#5ed17a')); cactus.position.set(0.34, 0.19, 0); estante.add(cactus);
}
cuarto.add(estante);

// decoración comprable
const DECO = {
  alfombra: { n: 'Alfombra', precio: 60, ic: 'alfombra', bg: '#ffe0f0', d: 'Suave y redondita' },
  planta: { n: 'Planta', precio: 50, ic: 'planta', bg: '#dcf8e5', d: 'Le da vida al cuarto' },
  lampara: { n: 'Lámpara', precio: 80, ic: 'lampara', bg: '#fff3c4', d: 'Luz calentita' },
  posters: { n: 'Pósters', precio: 70, ic: 'poster', bg: '#e6dcff', d: 'Dos cuadros lindos' },
  cama: { n: 'Cama', precio: 120, ic: 'cama', bg: '#e6dcff', d: 'Duerme más rápido' },
};
const decoObjs = {};
{
  const alf = new THREE.Group(); alf.position.set(0, 0.012, 0.35);
  [[1.25, '#ff9ec9', 0], [0.95, '#ffe27a', 0.012], [0.62, '#8ad3ff', 0.024], [0.3, '#ffffff', 0.036]].forEach(([r, c, y]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 40), T(c)); m.position.y = y; m.scale.z = 0.72; alf.add(m); });
  decoObjs.alfombra = alf;
  const pl = new THREE.Group(); pl.position.set(0.95, 0, -0.55);
  const maceta = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 18), T('#ff9a62')); maceta.position.y = 0.18; pl.add(maceta);
  const borde = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.07, 18), T('#ffb98a')); borde.position.y = 0.37; pl.add(borde);
  const hojas = new THREE.Group(); hojas.position.y = 0.4; hojas.name = 'hojas'; pl.add(hojas);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const g2 = new THREE.Group(); g2.rotation.y = a; g2.rotation.z = 0; const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), T(i % 2 ? '#5ed17a' : '#7fe29a')); h2.scale.set(0.5, 2.3 + (i % 3) * 0.35, 0.18); h2.position.set(0.12, 0.28 + (i % 3) * 0.06, 0); h2.rotation.z = -0.5; g2.add(h2); hojas.add(g2); }
  decoObjs.planta = pl;
  const la = new THREE.Group(); la.position.set(-1.0, 0, -1.2);
  const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.05, 18), T('#8b6a9c')); bs.position.y = 0.025; la.add(bs);
  const pol = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.45, 8), T('#a58bb5')); pol.position.y = 0.75; la.add(pol);
  const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.34, 20, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd96a', side: THREE.DoubleSide })); pant.position.y = 1.5; pant.name = 'pantalla'; la.add(pant);
  const tapa = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), T('#ffb347')); tapa.position.y = 1.67; la.add(tapa);
  const bulbo = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), new THREE.MeshBasicMaterial({ color: '#fffbe0' })); bulbo.position.y = 1.45; bulbo.name = 'bulbo'; la.add(bulbo);
  decoObjs.lampara = la;
  const po = new THREE.Group();
  const mkPoster = (x, y, w, h, tipo) => {
    const g3 = new THREE.Group(); g3.position.set(x, y, -1.86);
    g3.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.05), T('#ffffff')));
    const tx = lienzo(256, 256 * h / w, (g, W, H) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      if (tipo === 0) { gr.addColorStop(0, '#ffb38a'); gr.addColorStop(1, '#ff7fb7'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff2a8'; g.beginPath(); g.arc(W * 0.5, H * 0.56, W * 0.22, 0, 7); g.fill(); g.fillStyle = '#7a4bb0'; g.beginPath(); g.moveTo(0, H); g.lineTo(W * 0.3, H * 0.62); g.lineTo(W * 0.55, H); g.fill(); g.fillStyle = '#5a3a8a'; g.beginPath(); g.moveTo(W * 0.4, H); g.lineTo(W * 0.75, H * 0.5); g.lineTo(W, H); g.fill(); }
      else { gr.addColorStop(0, '#2d2a7a'); gr.addColorStop(1, '#7a6cf0'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(rnd(10, W - 10), rnd(10, H - 10), rnd(1, 3), 0, 7); g.fill(); } g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(W * 0.5, H * 0.45, W * 0.2, 0, 7); g.fill(); g.fillStyle = '#5a50c0'; g.beginPath(); g.arc(W * 0.58, H * 0.4, W * 0.18, 0, 7); g.fill(); g.fillStyle = '#ff9ec9'; g.beginPath(); g.moveTo(W * 0.5, H * 0.86); g.bezierCurveTo(W * 0.2, H * 0.7, W * 0.3, H * 0.6, W * 0.5, H * 0.74); g.bezierCurveTo(W * 0.7, H * 0.6, W * 0.8, H * 0.7, W * 0.5, H * 0.86); g.fill(); }
    });
    const pl2 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx })); pl2.position.z = 0.03; g3.add(pl2);
    return g3;
  };
  po.add(mkPoster(-0.66, 2.5, 0.5, 0.65, 0)); po.add(mkPoster(0.82, 2.45, 0.46, 0.6, 1));
  decoObjs.posters = po;
  const ca = new THREE.Group(); ca.position.set(-1.05, 0, -0.95); ca.rotation.y = 0.2;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.22, 1.9), T('#b58bf0')); base.position.y = 0.2; ca.add(base);
  const col = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.78), T('#fff5fa')); col.position.y = 0.4; ca.add(col);
  const manta = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.1), T('#ff9ec9')); manta.position.set(0, 0.46, 0.34); ca.add(manta);
  const alm = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.4), T('#ffffff')); alm.position.set(0, 0.53, -0.62); ca.add(alm);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.8, 0.08), T('#8f76e0')); cab.position.set(0, 0.55, -0.96); ca.add(cab);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 8), T('#8f76e0')); pa.position.set(sx * 0.58, 0.05, sz * 0.85); ca.add(pa); }
  decoObjs.cama = ca;
  for (const k in decoObjs) cuarto.add(decoObjs[k]);
}
const glowLampara = (() => { const t = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,230,150,.9)'); r.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(1.3); s.position.set(0, 1.46, 0.05); return s; })();
decoObjs.lampara.add(glowLampara);

function aplicarDeco() {
  if (!S) return;
  const d = S.casa;
  matPared.map = texPared(d.pared);
  matPared.needsUpdate = true;
  matPiso.map = texPisoDe(d.piso || 'madera');
  matPiso.needsUpdate = true;
  for (const k in DECO) decoObjs[k].visible = d.tengo.includes(k) && !d.off.includes(k);
  luzLampara.position.set(-1.0, 1.4, -0.9);
}

/* ---- cuarto navideño fijo: árbol con luces, guirnalda, regalos, nieve en la ventana ---- */
const glowTex = lienzo(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const glow = (color, s) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); sp.scale.setScalar(s); return sp; };
const navidad = new THREE.Group(); cuarto.add(navidad);
const lucesNav = [];
const LCOL = ['#ff4d5e', '#ffd23f', '#4fc3ff', '#7dff9b', '#ff8fe0'];
function luzNav(parent, x, y, z, i, r = 0.034) {
  const c = LCOL[i % LCOL.length];
  const e = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color: c })); e.position.set(x, y, z);
  const sp = glow(c, r * 8); sp.position.copy(e.position); parent.add(e, sp); lucesNav.push({ e, sp, ph: i * 1.3 });
}
const arbol = new THREE.Group(); arbol.position.set(0.74, 0, -1.55); navidad.add(arbol);
{
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.4, 10), T('#8a5a35')); tr.position.y = 0.2; arbol.add(tr);
  [[0.66, 0.78, 0.36, '#2f9e55'], [0.52, 0.7, 0.86, '#28904c'], [0.38, 0.62, 1.3, '#228141']].forEach(([r, h, y, c]) => {
    const co = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), T(c)); co.position.y = y + h / 2; arbol.add(co);
    const nv = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.4, 18), T('#f4fbff')); nv.position.y = y + h * 0.82; arbol.add(nv); // nieve arriba de cada piso
  });
  const est = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: '#ffe27a' })); est.position.y = 2.0; est.scale.y = 1.35; arbol.add(est);
  const ge = glow('#ffe27a', 0.55); ge.position.y = 2.0; arbol.add(ge); lucesNav.push({ e: est, sp: ge, ph: 0, estrella: true });
  const rng = mulberry(11), cols = ['#e63a4d', '#ffcf33', '#4ea8ff'];
  [[0.6, 0.36, 0.78], [0.47, 0.86, 0.7], [0.34, 1.3, 0.62]].forEach(([r, y, h], k) => {
    for (let i = 0; i < 5; i++) { const a = rng() * 6.28, t = 0.15 + rng() * 0.55, rr = r * (1 - t) * 0.92; const b = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), T(cols[(i + k) % 3])); b.position.set(Math.cos(a) * rr, y + h * t, Math.sin(a) * rr + 0.02); arbol.add(b); }
  });
  for (let k = 0; k < 18; k++) { const t = k / 18, rr = 0.62 * (1 - t) + 0.1, a = t * Math.PI * 8, y = 0.5 + t * 1.45; luzNav(arbol, Math.cos(a) * rr, y, Math.sin(a) * rr + 0.04, k); }
}
function regaloCaja(x, z, w, h, c1, c2, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), T(c1)); b.position.y = h / 2; g.add(b);
  const c = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, w * 0.18), T(c2)); c.position.y = h / 2; g.add(c);
  const c3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.18, h * 1.02, w * 1.02), T(c2)); c3.position.y = h / 2; g.add(c3);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(w * 0.14, 8, 6), T(c2)); l.position.set(s * w * 0.14, h + w * 0.05, 0); l.scale.set(1, 0.7, 0.5); g.add(l); }
  navidad.add(g);
}
regaloCaja(0.38, -1.15, 0.3, 0.26, '#e63a4d', '#ffe27a', 0.3);
regaloCaja(0.62, -0.95, 0.22, 0.2, '#4ea8ff', '#ffffff', -0.4);
regaloCaja(-0.78, -0.95, 0.34, 0.3, '#2fb26a', '#ff7fb7', 0.2);
regaloCaja(-0.55, -0.8, 0.2, 0.17, '#ffcf33', '#e63a4d', -0.2);
// guirnalda con luces sobre la pared
{
  const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.9, 3.3, -1.83), new THREE.Vector3(0, 2.7, -1.83), new THREE.Vector3(1.9, 3.3, -1.83));
  const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.045, 8, false), T('#1f7a3c')); navidad.add(tubo);
  const rng = mulberry(5);
  for (let i = 0; i <= 38; i++) { const p = curva.getPoint(i / 38); const h = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 6), T(i % 2 ? '#2a9a4c' : '#1f7a3c')); h.position.copy(p).add(new THREE.Vector3(rng() * 0.05 - 0.025, rng() * 0.05 - 0.02, 0.02)); h.scale.y = 0.8; navidad.add(h); }
  for (let i = 1; i < 14; i++) { const p = curva.getPoint(i / 14); luzNav(navidad, p.x, p.y - 0.07, p.z + 0.06, i + 2, 0.038); }
  const mono = new THREE.Group(); mono.position.set(0, 2.72, -1.8);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 4), T('#d62f43')); l.rotation.z = -s * Math.PI / 2; l.position.x = s * 0.11; l.scale.z = 0.4; mono.add(l); }
  mono.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), T('#b01c30'))); navidad.add(mono);
}
// nieve cayendo detrás del vidrio
const nieveV = (() => {
  const n = 70, pos = new Float32Array(n * 3), vel = [];
  for (let i = 0; i < n; i++) { pos[i * 3] = rnd(-0.52, 0.52); pos[i * 3 + 1] = rnd(-0.52, 0.52); pos[i * 3 + 2] = 0.062; vel.push(rnd(0.08, 0.22)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.028, sizeAttenuation: true, depthWrite: false }));
  ventana.add(p); return { p, pos, vel, n };
})();
function animarNavidad(dt, t) {
  animarBurbujas3d(dt, t);
  const noche = 1 - luz;
  for (const l of lucesNav) {
    const k = l.estrella ? 0.8 + Math.sin(t * 2) * 0.2 : 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2 + l.ph));
    l.sp.material.opacity = k * (0.65 + noche * 0.6); l.e.scale.setScalar(l.estrella ? 1 : 0.8 + k * 0.4); if (l.estrella) l.e.scale.y = 1.35;
  }
  const { pos, vel, n, p } = nieveV;
  for (let i = 0; i < n; i++) { pos[i * 3 + 1] -= vel[i] * dt; pos[i * 3] += Math.sin(t * 1.3 + i) * 0.01 * dt * 10; if (pos[i * 3 + 1] < -0.52) { pos[i * 3 + 1] = 0.52; pos[i * 3] = rnd(-0.52, 0.52); } }
  p.geometry.attributes.position.needsUpdate = true;
}

// burbujas de jabón de fondo: flotan detrás de la mascota (se ocultan tras ella y tras los paneles)
const burbTex = new THREE.TextureLoader().load('ui/burbuja_px.png'); burbTex.colorSpace = THREE.SRGBColorSpace;
const burbs3 = Array.from({ length: 5 }, () => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: burbTex, transparent: true, opacity: 0.38, depthWrite: false, fog: false }));
  const sc = rnd(0.2, 0.42); sp.scale.set(sc, sc, 1); sp.position.set(rnd(-1.5, 1.5), rnd(0.3, 3.2), rnd(-1.7, -1.1)); sp.renderOrder = -1;
  sp.userData = { v: rnd(0.05, 0.12), ph: rnd(0, 6), x0: sp.position.x }; scene.add(sp); return sp;
});
function animarBurbujas3d(dt, t) { for (const b of burbs3) { b.position.y += b.userData.v * dt; if (b.position.y > 3.5) b.position.y = 0.1; b.position.x = b.userData.x0 + Math.sin(t * 0.6 + b.userData.ph) * 0.12; } }
// mascota
const sombraTex = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(90,40,100,.5)'); r.addColorStop(0.6, 'rgba(90,40,100,.22)'); r.addColorStop(1, 'rgba(90,40,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const sombraPet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }));
sombraPet.rotation.x = -Math.PI / 2; sombraPet.position.set(0, 0.06, 0.35); sombraPet.renderOrder = 1;
scene.add(sombraPet);
const brillo = (() => { const t = lienzo(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,230,255,.7)'); r.addColorStop(1, 'rgba(255,200,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); s.scale.setScalar(3); s.visible = false; return s; })();
scene.add(brillo);

const loader = new GLTFLoader();
function liberar(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    ms.forEach((m) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); } m.dispose(); });
    if (o.skeleton) o.skeleton.dispose();
  });
}
const PET_H = 1.5;
let maxAncho = 1.3; // lo recalcula encuadrar()
const POS_PET = new THREE.Vector3(0, 0, 0.35);
let P = null; // mascota en pantalla
let cargaId = 0;

function armarPet(gltf, entrada) {
  const m = estilizar(gltf.scene);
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
  mats.forEach((mt) => { if (mt.envMapIntensity !== undefined) mt.envMapIntensity = 0.75; if (mt.emissive) { mt._emi0 = mt.emissive.clone(); mt._emiI0 = mt.emissiveIntensity; } });
  const clips = {};
  gltf.animations.forEach((a) => { clips[a.name] = a; });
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
  const s = Math.min(PET_H / size.y, maxAncho / size.x);
  pet.escala = s;
  pet.model.scale.setScalar(s);
  pet.model.position.set(-ctr.x * s, -minY * s, -ctr.z * s);
  pet.alto = size.y * s; pet.ancho = Math.max(size.x, size.z) * s;
  if (pet === P) { sombraPet.scale.set(pet.ancho * 1.25, pet.ancho * 1.05, 1); }
  if (pet.anclas) refrescarAdornos(pet);
}
/* ---- estilo caricatura: sombreado toon + contorno (casco invertido) ---- */
function crearContorno(skin, g) {
  const uni = { value: g };
  const m = new THREE.MeshBasicMaterial({ color: '#150f33', side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grosor = uni;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float grosor;')
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\n' + (skin ? 'transformed += normalize(objectNormal) * grosor;' : 'transformed += normalize(normal) * grosor;'));
  };
  m.customProgramCacheKey = () => (skin ? 'contorno_s' : 'contorno_p');
  return m;
}
function estilizar(model) {
  model.updateMatrixWorld(true);
  const alto = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3()).y || 1;
  const g = alto * 0.011, mS = crearContorno(true, g), mP = crearContorno(false, g);
  const lista = [];
  model.traverse((o) => { if ((o.isMesh || o.isSkinnedMesh) && !o.name.startsWith('cara_')) lista.push(o); });
  for (const o of lista) {
    const conv = (mt) => {
      if (!mt || mt.isMeshBasicMaterial || mt.isMeshToonMaterial) return mt;
      const t = new THREE.MeshToonMaterial({ color: mt.color ? mt.color.clone() : 0xffffff, map: mt.map || null, gradientMap: GRAD, transparent: mt.transparent, opacity: mt.opacity, alphaTest: mt.alphaTest, side: mt.side, vertexColors: mt.vertexColors, alphaMap: mt.alphaMap || null, emissive: mt.emissive ? mt.emissive.clone() : new THREE.Color(0), emissiveMap: mt.emissiveMap || null, emissiveIntensity: mt.emissiveIntensity === undefined ? 1 : mt.emissiveIntensity });
      t.name = mt.name; return t;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
    o.castShadow = true;
    const mt = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mt.transparent && mt.opacity < 0.99) continue;
    const om = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mS) : new THREE.Mesh(o.geometry, mP);
    om.name = ''; om.frustumCulled = false;
    om.position.copy(o.position); om.quaternion.copy(o.quaternion); om.scale.copy(o.scale);
    o.parent.add(om);
    if (o.isSkinnedMesh) om.bind(o.skeleton, o.bindMatrix);
  }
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
// deja el modelo en pose relajada (brazos abajo) y devuelve los datos para animar el reposo; null si no es un esqueleto humanoide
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
  for (const [br, fo, mano] of lados) {
    const pb = br.getWorldPosition(new THREE.Vector3());
    const lado = Math.sign(pb.x - pc.x) || 1;
    const dB = new THREE.Vector3(lado * 0.2, -1, 0).addScaledVector(fw, 0.04).normalize();
    apuntarHueso(m, br, fo, dB);
    if (mano) { const dF = dB.clone().addScaledVector(fw, 0.42).addScaledVector(new THREE.Vector3(lado, 0, 0), -0.05).normalize(); apuntarHueso(m, fo, mano, dF); }
  }
  m.updateMatrixWorld(true);
  const lista = {}; // por hueso: rotación en reposo y rotación mundial del padre en reposo
  for (const k of ['hips', 'spine', 'spine01', 'spine02', 'neck', 'head', 'leftarm', 'rightarm', 'leftforearm', 'rightforearm', 'lefthand', 'righthand', 'leftshoulder', 'rightshoulder']) {
    const h = B[k]; if (!h || !h.parent) continue;
    lista[k] = { h, rest: h.quaternion.clone(), pq: h.parent.getWorldQuaternion(new THREE.Quaternion()), pqi: null };
    lista[k].pqi = lista[k].pq.clone().invert();
  }
  const right = new THREE.Vector3().crossVectors(up, fw).normalize(); // eje "derecha" del modelo
  return { L: lista, up, fw, right, t0: Math.random() * 20, w: 1, look: { yaw: 0, pit: 0, ty: 0, tp: 0, next: 2.5 }, nod: { t: 0, next: 5 }, side: { dir: 1, v: 0 } };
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
  if (pet.act) { I.w = 0; return; } // un clip manda: el mixer pone la pose (parte de la pose de reposo)
  I.w = Math.min(1, I.w + dt / 0.25); // vuelve del clip al reposo en ~0.25 s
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
async function cargarPet(id, fase) {
  const e = mascota(id); if (!e) return null;
  const mi = ++cargaId;
  const g = await loader.loadAsync(e.fases[clamp(fase, 1, 3) - 1]);
  if (mi !== cargaId) { liberar(g.scene); return null; }
  const nuevo = armarPet(g, e);
  if (P) { scene.remove(P.root); liberar(P.root); P.mixer.stopAllAction(); }
  P = nuevo;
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
function proyectar(x, y, z) { _v.set(x, y, z).project(camera); return [(_v.x * 0.5 + 0.5) * cont.clientWidth, (-_v.y * 0.5 + 0.5) * cont.clientHeight]; }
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
  renderer.setPixelRatio(Math.min((window.devicePixelRatio || 1) * ESC.k, 2.5)); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dock = $('#dock'), hud = $('#hud');
  if (enMitad) { topUI = 46; botUI = h * 0.64 + 2; } else { botUI = 150; topUI = hud.offsetHeight + 4; }
  const libre = h - topUI - botUI;
  const petPx = Math.min(libre * 0.8, h * 0.5);
  const visH = (PET_H * h) / petPx;
  const fov = 38;
  camera.fov = fov;
  const d = visH / 2 / Math.tan((fov * Math.PI) / 360);
  const pitch = 0.17;
  const cy = (topUI + libre / 2 + 6) / h;
  const pc = new THREE.Vector3(0, PET_H * 0.5, POS_PET.z);
  const up = new THREE.Vector3(0, Math.cos(pitch), -Math.sin(pitch));
  const tgt = pc.clone().addScaledVector(up, (cy - 0.5) * visH);
  camera.position.copy(tgt).add(new THREE.Vector3(0, Math.sin(pitch), Math.cos(pitch)).multiplyScalar(d));
  camera.lookAt(tgt);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  maxAncho = visH * camera.aspect * 0.8;
  if (P) escalarPet(P);
}
new ResizeObserver(() => encuadrar()).observe(cont);

// luz / noche
let luz = 1, luzObj = 1;
function aplicarLuz(f) {
  hemi.intensity = lerp(0.25, 1.05, f);
  sol.intensity = lerp(0.18, 1.5, f);
  const lamp = decoObjs.lampara.visible;
  luzLampara.intensity = lamp ? lerp(0, 7, f > 0.6 ? 1 : 0) : 0;
  glowLampara.visible = lamp && f > 0.6;
  const bulb = decoObjs.lampara.getObjectByName('bulbo'), pant = decoObjs.lampara.getObjectByName('pantalla');
  bulb.material.color.set(f > 0.6 ? '#fffbe0' : '#9a8aa8'); pant.material.color.set(f > 0.6 ? '#ffd96a' : '#8d7aa0');
  const mapa = f > 0.6 ? ventanaTex.dia : ventanaTex.noche;
  if (vidrioMesh.material.map !== mapa) { vidrioMesh.material.map = mapa; vidrioMesh.material.needsUpdate = true; }
  matPared.color.setScalar(lerp(0.35, 1, f));
  scene.background.set(f > 0.6 ? '#1d4a8c' : '#0b1233');
}

// miniaturas del álbum
const fotoRT = new THREE.WebGLRenderTarget(256, 256, { samples: 4 });
fotoRT.texture.colorSpace = THREE.SRGBColorSpace;
const fotoScene = new THREE.Scene();
fotoScene.environment = scene.environment;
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
  const rt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(fotoRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(fotoScene, fotoCam);
  const px = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(fotoRT, 0, 0, 256, 256, px);
  renderer.setRenderTarget(rt); renderer.setClearColor(cc, ca);
  fotoScene.remove(wrap); liberar(wrap);
  const c0 = document.createElement('canvas'); c0.width = c0.height = 256; c0.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), 256, 256), 0, 0);
  const c2 = document.createElement('canvas'); c2.width = c2.height = out;
  const g2 = c2.getContext('2d'); g2.translate(0, out); g2.scale(1, -1); g2.drawImage(c0, 0, 0, out, out);
  return c2.toDataURL('image/webp', 0.85);
}
async function sacarFoto(id, fase) {
  const e = mascota(id);
  const g = await loader.loadAsync(e.fases[fase - 1]);
  const mm = estilizar(g.scene); if (e.tipo === 'humanoide') prepararIdle(mm);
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
    const c = gorroCasquete(p.w * 0.56, '#4ba8e6', 1.1); c.position.y = -p.h * 0.5; g.add(c);
    const v = mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.36, p.h * 0.035, 20, 1, false, -Math.PI / 2, Math.PI), '#2a78b0', 0, p.h * 0.0, p.w * 0.42); v.rotation.x = 0.1; g.add(v);
    g.add(mesh(new THREE.SphereGeometry(p.w * 0.05, 8, 6), '#ffffff', 0, p.h * 0.07, 0));
  } },
  gorro_lana: { n: 'Gorro de lana', slot: 'cab', precio: { plata: 90 }, build(p, g) {
    const c = gorroCasquete(p.w * 0.57, '#ff7a59', 1.15); c.position.y = -p.h * 0.5; g.add(c);
    const bd = mesh(new THREE.TorusGeometry(p.w * 0.46, p.h * 0.07, 8, 24), '#ffd0c2', 0, -p.h * 0.17, 0); bd.rotation.x = Math.PI / 2; g.add(bd);
    g.add(mesh(new THREE.SphereGeometry(p.w * 0.13, 12, 10), '#ffffff', 0, p.h * 0.11, 0));
  } },
  lazo_rosa: { n: 'Moñito', slot: 'cab', precio: { plata: 60 }, build(p, g) {
    const m = new THREE.Group(); m.position.set(p.w * 0.27, p.h * 0.02, p.w * 0.1); m.rotation.z = -0.25;
    for (const sx of [-1, 1]) { const a = mesh(new THREE.ConeGeometry(p.w * 0.17, p.w * 0.3, 4), '#ff6fae', sx * p.w * 0.15, 0, 0); a.rotation.z = -sx * Math.PI / 2; a.scale.z = 0.5; m.add(a); }
    m.add(mesh(new THREE.SphereGeometry(p.w * 0.07, 10, 8), '#ff3d8f')); g.add(m);
  } },
  orejas_gato: { n: 'Orejitas de gato', slot: 'cab', precio: { plata: 100 }, build(p, g) {
    const band = mesh(new THREE.TorusGeometry(p.w * 0.5, p.h * 0.03, 6, 24, Math.PI), '#3b3350', 0, -p.h * 0.5, 0); g.add(band);
    for (const sx of [-1, 1]) {
      const o = mesh(new THREE.ConeGeometry(p.w * 0.17, p.h * 0.36, 4), '#3b3350', sx * p.w * 0.3, p.h * 0.1, 0); o.rotation.z = -sx * 0.25; o.scale.z = 0.45; g.add(o);
      const i = mesh(new THREE.ConeGeometry(p.w * 0.1, p.h * 0.26, 4), '#ff9ec9', sx * p.w * 0.3, p.h * 0.08, p.w * 0.03); i.rotation.z = -sx * 0.25; i.scale.z = 0.3; g.add(i);
    }
  } },
  lentes_sol: { n: 'Lentes de sol', slot: 'cara', precio: { plata: 110 }, build(p, g) {
    const y = -p.h * 0.5, z = p.zf;
    for (const sx of [-1, 1]) {
      const l = mesh(new THREE.CylinderGeometry(p.w * 0.19, p.w * 0.19, p.w * 0.04, 20), '#1d1a26', sx * p.w * 0.21, y, z); l.rotation.x = Math.PI / 2; g.add(l);
      const f = mesh(new THREE.TorusGeometry(p.w * 0.19, p.w * 0.022, 6, 20), '#ff6fae', sx * p.w * 0.21, y, z + p.w * 0.02); g.add(f);
      const br = mesh(new THREE.BoxGeometry(p.w * 0.025, p.w * 0.025, z), '#ff6fae', sx * p.w * 0.46, y, z * 0.5); g.add(br);
    }
    g.add(mesh(new THREE.BoxGeometry(p.w * 0.14, p.w * 0.03, p.w * 0.03), '#ff6fae', 0, y + p.w * 0.04, z + p.w * 0.02));
  } },
  anteojos: { n: 'Anteojos', slot: 'cara', precio: { plata: 90 }, build(p, g) {
    const y = -p.h * 0.5, z = p.zf;
    for (const sx of [-1, 1]) {
      g.add(mesh(new THREE.TorusGeometry(p.w * 0.17, p.w * 0.022, 6, 22), '#7a4a2a', sx * p.w * 0.21, y, z));
      const lente = mesh(new THREE.CircleGeometry(p.w * 0.16, 20), '#cfeeff', sx * p.w * 0.21, y, z, new THREE.MeshBasicMaterial({ color: '#cfeeff', transparent: true, opacity: 0.35, side: THREE.DoubleSide })); g.add(lente);
      g.add(mesh(new THREE.BoxGeometry(p.w * 0.022, p.w * 0.022, z), '#7a4a2a', sx * p.w * 0.4, y, z * 0.5));
    }
    g.add(mesh(new THREE.BoxGeometry(p.w * 0.1, p.w * 0.025, p.w * 0.025), '#7a4a2a', 0, y + p.w * 0.03, z));
  } },
  bufanda: { n: 'Bufanda', slot: 'cuello', precio: { plata: 120 }, build(p, g) {
    const y = -p.h * 0.98, r = p.w * 0.36;
    const t = mesh(new THREE.TorusGeometry(r, p.h * 0.1, 10, 28), '#e0447a', 0, y, 0); t.rotation.x = Math.PI / 2; g.add(t);
    const t2 = mesh(new THREE.TorusGeometry(r * 1.0, p.h * 0.03, 8, 28), '#ffffff', 0, y + p.h * 0.02, 0); t2.rotation.x = Math.PI / 2; g.add(t2);
    const cola = mesh(new THREE.BoxGeometry(p.w * 0.2, p.h * 0.55, p.h * 0.07), '#e0447a', p.w * 0.16, y - p.h * 0.3, r + p.h * 0.05); cola.rotation.z = 0.08; g.add(cola);
    g.add(mesh(new THREE.BoxGeometry(p.w * 0.2, p.h * 0.05, p.h * 0.075), '#ffffff', p.w * 0.16 + p.w * 0.005, y - p.h * 0.42, r + p.h * 0.05));
  } },
  corona: { n: 'Corona', slot: 'cab', precio: { oro: 20 }, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.18, 24, 1, true), '#ffc933', 0, p.h * 0.03, 0, new THREE.MeshToonMaterial({ color: '#ffc933', gradientMap: GRAD, side: THREE.DoubleSide })));
    picos(g, 5, p.w * 0.34, p.h * 0.1, p.h * 0.25, p.w * 0.09, '#ffc933');
  } },
  halo: { n: 'Aureola', slot: 'cab', precio: { oro: 15 }, build(p, g) {
    const t = mesh(new THREE.TorusGeometry(p.w * 0.34, p.w * 0.04, 8, 28), '#fff3a0', 0, p.h * 0.34, 0, brilloMat('#fff0a0')); t.rotation.x = Math.PI / 2 - 0.12; g.add(t);
  } },
  corona_cristal: { n: 'Corona de cristal', slot: 'cab', precio: { rayos: 30 }, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.14, 24, 1, true), '#8ad3ff', 0, p.h * 0.02, 0, new THREE.MeshToonMaterial({ color: '#8ad3ff', gradientMap: GRAD, side: THREE.DoubleSide })));
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const c = mesh(new THREE.OctahedronGeometry(p.w * 0.1), '#b8ecff', Math.cos(a) * p.w * 0.34, p.h * (0.18 + (i % 2) * 0.1), Math.sin(a) * p.w * 0.34, new THREE.MeshToonMaterial({ color: '#b8ecff', gradientMap: GRAD, emissive: '#4ea8ff', emissiveIntensity: 0.5 })); c.scale.y = 1.7; g.add(c); }
  } },
  alas_angel: { n: 'Alas de ángel', slot: 'esp', precio: { rayos: 40 }, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.62, '#ffffff', '#e8f6ff', an); } },
  alas_mariposa: { n: 'Alas de mariposa', slot: 'esp', precio: { rayos: 40 }, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.62, '#ff9ec9', '#8ad3ff', an); } },
  corona_arcoiris: { n: 'Corona arcoíris', slot: 'cab', exclusivo: true, build(p, g) {
    g.add(mesh(new THREE.CylinderGeometry(p.w * 0.36, p.w * 0.32, p.h * 0.14, 24, 1, true), '#ffffff', 0, p.h * 0.02, 0, new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: GRAD, side: THREE.DoubleSide })));
    picos(g, 7, p.w * 0.34, p.h * 0.08, p.h * 0.28, p.w * 0.085, ['#ff5a5a', '#ff9a3d', '#ffd23f', '#5ed17a', '#4ea8ff', '#8f76e0', '#ff7fb7']);
  } },
  alas_doradas: { n: 'Alas doradas', slot: 'esp', exclusivo: true, build(p, g, an) { for (const l of [-1, 1]) ala(g, l, p.H * 0.7, '#ffd23f', '#fff0a0', an); } },
};
const SLOTS = { cab: 'Cabeza', cara: 'Cara', cuello: 'Cuello', esp: 'Espalda' };
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
// calcula, con el modelo en su pose de reposo, dónde engancharse (cabeza / espalda)
function calcularAnclas(pet) {
  const root = pet.root, s = pet.escala, H = pet.alto;
  const rs = root.scale.x; root.scale.setScalar(1); root.rotation.y = 0; root.updateMatrixWorld(true);
  let head = null, tip = null;
  pet.model.traverse((o) => { if (!head && (o.name === 'Head' || o.name === 'cabeza')) head = o; if (!tip && o.name === 'head_end') tip = o; });
  const A = { H, ancho: pet.ancho, zb: pet.raw.size.z * s * 0.4 };
  let parent = pet.bob, top = new THREE.Vector3(0, H, 0), hh = H * 0.5, w = pet.ancho * 0.75, zf = pet.raw.size.z * s * 0.42;
  if (head && tip) {
    parent = head; tip.getWorldPosition(top); head.getWorldPosition(_p); hh = Math.max(0.08, top.y - _p.y); w = hh * 1.0; zf = hh * 0.42;
  } else if (head) {
    parent = head; const bx = new THREE.Box3().setFromObject(head); top.set((bx.min.x + bx.max.x) / 2, bx.max.y, (bx.min.z + bx.max.z) / 2); hh = bx.max.y - bx.min.y; w = bx.max.x - bx.min.x; zf = (bx.max.z - bx.min.z) * 0.5;
  }
  parent.getWorldQuaternion(_q);
  A.cab = { parent, local: parent.worldToLocal(top.clone()), qInv: _q.clone().invert(), hU: hh / s, wU: w / s, zU: zf / s };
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
  const rs = root.scale.x, ry = root.rotation.y; root.scale.setScalar(1); root.rotation.y = 0; root.updateMatrixWorld(true);
  for (const id of S.adornos.puestos) {
    const d = ADORNOS[id]; if (!d) continue;
    const an = d.slot === 'esp' ? A.esp : A.cab;
    const p = { h: A.cab.hU * s, w: A.cab.wU * s, zf: A.cab.zU * s, H: A.H, zb: A.zb };
    const g = new THREE.Group(); g.name = 'adorno_' + id;
    d.build(p, g, pet.adAnim);
    an.parent.getWorldScale(_s);
    g.position.copy(an.local); g.quaternion.copy(an.qInv); g.scale.setScalar(1 / (_s.x || 1));
    an.parent.add(g); pet.adGrupos.push(g);
  }
  root.scale.setScalar(rs); root.rotation.y = ry; root.updateMatrixWorld(true);
}
function animarAdornos(pet, t) { for (const a of pet.adAnim || []) a.obj.rotation.y = a.base + a.lado * Math.sin(t * 3.2) * 0.14; }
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
      d.build({ h: 1, w: 1, zf: 0.42, H: 2.2, zb: 0.3 }, g, an);
      thumbAd[id] = fotoDe(g, { out: 112, flat: d.slot === 'esp' ? 1.9 : 1, rotY: d.slot === 'esp' ? 0 : 0.5, rotX: 0.2 });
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
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    if (p.g) p.vy += p.g * dt;
    if (p.vx !== undefined) p.x += p.vx * dt;
    if (p.vy !== undefined) p.y += p.vy * dt;
    if (p.vr) p.rot += p.vr * dt;
    if (p.ph !== undefined) p.ph += dt * 4;
  }
}
function fxDraw() {
  const g = fctx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, fx.width, fx.height);
  if (!parts.length && !espuma.length) return;
  g.setTransform(fdpr, 0, 0, fdpr, 0, 0);
  if (espuma.length && P) {
    const r = P.rect; g.globalAlpha = clamp(espumaA, 0, 1);
    for (const e of espuma) {
      const x = r.x0 + e.u * r.w, y = r.y0 + e.v * r.h + Math.sin(e.ph) * 1.2;
      g.fillStyle = 'rgba(255,255,255,.96)'; g.strokeStyle = 'rgba(140,200,255,.9)'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y, e.r, 0, 7); g.fill(); g.stroke();
      g.fillStyle = 'rgba(160,215,255,.5)'; g.beginPath(); g.arc(x + e.r * 0.25, y + e.r * 0.3, e.r * 0.5, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x - e.r * 0.35, y - e.r * 0.35, e.r * 0.28, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  for (const p of parts) {
    if (p.k === 'vuelo') { if (p.t <= 0) continue; g.fillStyle = p.c1; g.strokeStyle = p.c2; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(p.x - 2, p.y - 2, 3, 0, 7); g.fill(); continue; }
    const a = clamp(p.life / Math.min(p.max, 0.6), 0, 1);
    g.globalAlpha = a;
    if (p.k === 'rect') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.rot * 1.7)); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
    else if (p.k === 'circ') { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    else if (p.k === 'bub') { const r = p.r; g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(120,190,255,.95)'; g.lineWidth = 1.6; g.beginPath(); g.arc(p.x + Math.sin(p.ph) * 4, p.y, r, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x + Math.sin(p.ph) * 4 - r * 0.35, p.y - r * 0.35, r * 0.28, 0, 7); g.fill(); }
    else if (p.k === 'cor') { g.fillStyle = '#ff6b9a'; dibujarCorazon(g, p.x + Math.sin(p.ph) * 5, p.y, p.s * 0.55); }
    else if (p.k === 'est') { g.fillStyle = p.c; dibujarEstrella(g, p.x, p.y, p.s, p.rot); }
    else if (p.k === 'z') { g.fillStyle = '#fff'; g.strokeStyle = '#8f76e0'; g.lineWidth = 4; g.lineJoin = 'round'; g.font = `800 ${p.s * (1 + (2.6 - p.life) * 0.25)}px "Baloo 2",sans-serif`; g.save(); g.translate(p.x + Math.sin(p.ph) * 6, p.y); g.rotate(-0.2); g.strokeText('Z', 0, 0); g.fillText('Z', 0, 0); g.restore(); }
    else if (p.k === 'gota') { g.strokeStyle = 'rgba(120,200,255,.9)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 1, p.y + p.len); g.stroke(); }
    g.globalAlpha = 1;
  }
}


/* ---- nieve y burbujas flotando sobre toda la app + amigos pixel que caminan por la barra ---- */
const cvN = $('#nieve'), gN = cvN.getContext('2d');
const bubImg = new Image(); bubImg.src = 'ui/burbuja_px.png';
const copos = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(22, 62), s: Math.random() < 0.3 ? 4 : 3, ph: rnd(0, 6), a: rnd(0.6, 1) }));
const burbs = Array.from({ length: 7 }, () => ({ x: Math.random(), y: Math.random(), v: rnd(8, 20), s: rnd(26, 64), ph: rnd(0, 6) }));
function ajustarNieve() { cvN.width = cont.clientWidth; cvN.height = cont.clientHeight; }
new ResizeObserver(ajustarNieve).observe(cont);
let nPrev = performance.now();
function bucleNieve(now) {
  requestAnimationFrame(bucleNieve);
  const dt = Math.min(0.05, (now - nPrev) / 1000); nPrev = now;
  if (document.hidden || !cvN.width) return;
  const W = cvN.width, H = cvN.height; gN.clearRect(0, 0, W, H);
  for (const c of copos) {
    c.y += (c.v * dt) / H; c.ph += dt; if (c.y > 1.02) { c.y = -0.02; c.x = Math.random(); }
    gN.globalAlpha = c.a; gN.fillStyle = '#fff'; const x = Math.round(c.x * W + Math.sin(c.ph) * 10), y = Math.round(c.y * H);
    gN.fillRect(x, y, c.s, c.s); gN.globalAlpha = c.a * 0.5; gN.fillRect(x - 1, y + 1, c.s + 2, c.s - 2); gN.fillRect(x + 1, y - 1, c.s - 2, c.s + 2);
  }
  gN.globalAlpha = 1;
}
requestAnimationFrame(bucleNieve);

// amigos de pixeles: hoja de 36x36 por cuadro, 32 columnas; acción a, personaje c (elfo, muñeco, arbolito, robot), cuadro f
const AM_ACC = { caminar: 1, dormir: 5, martillar: 6, bolas: 8, regalo: 19, plantar: 20, trompeta: 21, tambor: 22, barrer: 27, regar: 28, pintar: 29, burbujas: 34 };
const AM_EXTRA = ['dormir', 'martillar', 'bolas', 'regalo', 'plantar', 'trompeta', 'tambor', 'barrer', 'regar', 'pintar', 'burbujas'];
const amigosEl = $('#amigos');
const AMIGOS = [0, 1, 3, 2].map((ch, i) => {
  const el = document.createElement('div'); el.className = 'amigo'; amigosEl.appendChild(el);
  return { el, ch, x: 30 + i * 85, dir: i % 2 ? -1 : 1, est: 'caminar', act: AM_ACC.caminar, f: i, t: rnd(2, 6), v: rnd(16, 26) };
});
function pintarAmigo(a) {
  const idx = (a.act * 4 + a.ch) * 6 + (a.f % 6), col = idx % 32, fila = Math.floor(idx / 32);
  a.el.style.backgroundPosition = `${-col * 72}px ${-fila * 72}px`;
  a.el.style.transform = `translateX(${a.x}px) scaleX(${a.dir})`;
}
let amT = 0;
setInterval(() => {
  if (document.hidden) return;
  const W = amigosEl.clientWidth || 390; amT += 0.12;
  for (const a of AMIGOS) {
    a.f++; a.t -= 0.12;
    if (a.est === 'caminar') { a.x += a.dir * a.v * 0.12 * 1.2; if (a.x > W - 56) a.dir = -1; if (a.x < -16) a.dir = 1; }
    if (a.t <= 0) {
      if (a.est === 'caminar' && Math.random() < 0.6) { a.est = 'accion'; a.act = AM_ACC[pick(AM_EXTRA)]; a.t = rnd(2.4, 4.2); a.f = 0; }
      else { a.est = 'caminar'; a.act = AM_ACC.caminar; a.t = rnd(4, 9); if (Math.random() < 0.4) a.dir *= -1; }
    }
    pintarAmigo(a);
  }
}, 120);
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
function decir(txt, ms = 2800) {
  const b = $('#burbuja'); b.textContent = txt; b.classList.add('on');
  clearTimeout(burbujaT); burbujaT = setTimeout(() => b.classList.remove('on'), ms);
  burbujaUlt = performance.now();
}
function posBurbuja() {
  if (!P) return; const b = $('#burbuja'); if (!b.classList.contains('on')) return;
  const w = cont.clientWidth, bw = b.offsetWidth;
  const x = clamp(P.rect.cx, bw / 2 + 8, w - bw / 2 - 8);
  b.style.left = x + 'px'; b.style.top = Math.max(topUI + 40, P.rect.y0 + 8) + 'px';
}

/* ====================== HUD, dock, tabs ====================== */
const STATS = [['hambre', 'Hambre'], ['alegria', 'Alegría'], ['energia', 'Energía'], ['limpieza', 'Limpieza']];
const ACCIONES = [['comer', 'Comer', 'comida'], ['jugar', 'Mimos', 'mimos'], ['banar', 'Bañar', 'banio'], ['dormir', 'Dormir', 'dormir'], ['hablar', 'Repetir', 'microfono']];
const DER = [['charla', 'Charla', 'charla'], ['juegos', 'Juegos', 'jugar'], ['tienda', 'Tienda', 'tienda'], ['tareas', 'Tareas', 'tareas']];
const STAT_ACC = { comer: 'hambre', jugar: 'alegria', banar: 'limpieza', dormir: 'energia' };
const TABS = [['casa', 'Casa', 'casa'], ['tareas', 'Tareas', 'misiones'], ['juegos', 'Juegos', 'juegos'], ['tienda', 'Tienda', 'tienda'], ['album', 'Álbum', 'album'], ['ajustes', 'Ajustes', 'ajustes']];
const MON = [['plata', 'Plata', 'plata', 'Se gana en los minijuegos'], ['oro', 'Oro', 'oro', 'Se gana peleando en JXMod'], ['rayos', 'Rayos', 'rayo', 'Se ganan completando tareas'], ['rayos_premium', 'Rayos premium', 'rayoPremium', 'Sirven para subir habilidades']];
const PANELES = ['tareas', 'juegos', 'tienda', 'album', 'ajustes', 'habs', 'regalos', 'charla'];
const MITAD = ['tienda', 'habs', 'charla']; // paneles que dejan ver a la mascota arriba
const monMostrada = { plata: 0, oro: 0, rayos: 0, rayos_premium: 0 };
const chipMon = ([k, n, i], idAttr = '') => `<button class="chip mon" ${idAttr} data-k="${k}" aria-label="${n}">${ic(i)}<b data-mon="${k}">${monMostrada[k] | 0}</b></button>`;
const chipsMon = () => `<div class="mons mini">${MON.map((m) => chipMon(m)).join('')}</div>`;
function construirUI() {
  $('#splashHuevo').innerHTML = HUEVO_SVG;
  $('#mons').innerHTML = MON.map((m) => chipMon(m, `id="chip-${m[0]}"`)).join('');
  $('#stats').innerHTML = STATS.map(([k, n]) => `<div class="st" data-k="${k}" title="${n}"><span class="ico">${ic(k)}</span><span class="bar"><i></i></span></div>`).join('');
  $('#dock').innerHTML = ACCIONES.map(([k, n, i]) => `<button class="acc" data-a="${k}" aria-label="${n}"><span class="bola">${ic(i)}${k === 'hablar' ? '<svg id="anillo" viewBox="0 0 70 70"><circle cx="35" cy="35" r="33"/></svg>' : ''}${STAT_ACC[k] ? '<i class="bd"></i>' : ''}</span><span class="t">${n}</span></button>`).join('');
  $('#derecha').innerHTML = DER.map(([k, n, i]) => `<button class="acc der" data-ir="${k}" aria-label="${n}"><span class="bola">${ic(i)}<i class="bd"></i></span><span class="t">${n}</span></button>`).join('');
  $$('#derecha .acc').forEach((b) => b.addEventListener('click', () => { sfx('boton'); irTab(b.dataset.ir); }));
  $('#tabs').innerHTML = TABS.map(([k, n, i]) => `<button class="tab" data-t="${k}"><i class="bub">${ic(i)}</i><span>${n}</span><i class="punto"></i></button>`).join('');
  $('#laterales').innerHTML = `<button class="lat" data-ir="regalos" aria-label="Regalos">${ic('regalo')}<i class="punto" id="puntoReg"></i></button><button class="lat" data-ir="habs" aria-label="Habilidades">${ic('salud')}<i class="num" id="numHab"></i></button><button class="lat" data-ir="tienda" data-sub="adornos" aria-label="Adornos">${ic('armario')}</button>`;
  $$('#laterales .lat').forEach((b) => b.addEventListener('click', () => { sfx('boton'); irTab(b.dataset.ir); if (b.dataset.sub) { const t = $(`#p-tienda [data-v=${b.dataset.sub}]`); if (t) t.click(); } }));
  $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => { sfx('boton'); irTab(b.dataset.t); }));
  $('#chipPet').addEventListener('click', () => { sfx('boton'); irTab('habs'); });
  document.addEventListener('click', (e) => { // tocar una moneda: qué es / ir a habilidades
    const c = e.target.closest('.mon'); if (!c) return;
    const m = MON.find((x) => x[0] === c.dataset.k); sfx('boton');
    if (m[0] === 'rayos_premium') irTab('habs'); else toast(`${m[1]}: ${m[3]}`);
  });
  $$('#dock .acc').forEach((b) => {
    const a = b.dataset.a;
    if (a === 'hablar') return;
    b.addEventListener('click', () => { sfx('boton'); ({ comer: alternarBandeja, jugar, banar: iniciarBano, dormir })[a](); });
  });
  const mic = $('#dock .acc[data-a=hablar]');
  mic.addEventListener('pointerdown', (e) => { e.preventDefault(); sfx('boton'); empezarGrabar(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) mic.addEventListener(ev, () => soltarMic());
  mic.addEventListener('contextmenu', (e) => e.preventDefault());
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
    const suma = sumaHab(S.habilidades), nv = nivelDeSuma(suma);
    $('#petNombre').textContent = e.nombre;
    $('#lvl').textContent = nv;
    $('#petFase').textContent = 'Fase ' + e.fase;
    $('#xpFill').style.width = (((suma % 6) / 6) * 100).toFixed(1) + '%';
  }
  animarMonedas(0, true);
  for (const [k] of STATS) {
    const el = $(`.st[data-k=${k}]`), v = clamp(S.stats[k], 0, 100);
    $('i', el).style.width = Math.max(3, v) + '%';
    el.classList.toggle('bajo', v < 25);
    if (el._v !== undefined && v - el._v >= 4) { el.classList.remove('sube'); void el.offsetWidth; el.classList.add('sube'); }
    el._v = v; el.title = STATS.find((s) => s[0] === k)[1] + ': ' + Math.round(v);
  }
  $('#dock').classList.toggle('dormido', !!S.stats.dormido);
  $$('#dock .acc').forEach((b) => b.classList.toggle('bloq', !!S.stats.dormido && b.dataset.a !== 'dormir'));
  const bd = $('#dock .acc[data-a=dormir]');
  bd.querySelector('.t').textContent = S.stats.dormido ? 'Despertar' : 'Dormir';
  bd.classList.toggle('sol', !!S.stats.dormido);
  for (const [a, k] of Object.entries(STAT_ACC)) { const e = $(`#dock .acc[data-a=${a}] .bd`), v = Math.round(clamp(S.stats[k], 0, 100)); if (e) { e.textContent = v; e.className = 'bd ' + (v < 25 ? 'mal' : v < 55 ? 'med' : 'bien'); } }
  const bt = $('#derecha .acc[data-ir=tareas] .bd'); if (bt) { bt.textContent = '!'; bt.classList.toggle('on', hayTareaLista()); }
  $('#tabs .tab[data-t=tareas] .punto').classList.toggle('on', hayTareaLista());
  const nh = $('#numHab'); nh.textContent = S.rayos_premium; nh.classList.toggle('on', S.rayos_premium > 0);
  $('#puntoReg').classList.toggle('on', regaloListo('diario') || regaloListo('semanal'));
}
const PINTORES = () => ({ charla: pintarCharla, tareas: pintarTareas, juegos: pintarJuegos, tienda: pintarTienda, album: pintarAlbum, ajustes: pintarAjustes, habs: pintarHabs, regalos: pintarRegalos });
function repintar() { const f = PINTORES()[tabActual]; if (f) f(); }
function irTab(t, forzar = false) {
  if (bloqueo && !forzar) return;
  if (t !== 'casa') { cancelarModo(); }
  tabActual = t;
  $$('#tabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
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
  enMitad = MITAD.includes(t);
  encuadrar();
  if (t === 'tienda') pedirThumbsAdornos();
}

/* ====================== charla con tu JBuddy (texto + voz propia) ====================== */
// tono por JBuddy: [con voz propia, con voz base]. Propia 1.0-1.15, base 1.15-1.45 (más agudos arriba, más graves abajo)
const TONO_VOZ = {
  morty: [1.06, 1.24], rick: [1.0, 1.15], steven: [1.08, 1.28], hello_kitty: [1.13, 1.42], cinnamoroll: [1.12, 1.4], marshmello: [1.03, 1.2], my_melody: [1.14, 1.43], messi: [1.05, 1.22],
  mrbeast: [1.02, 1.18], mr_bean: [1.07, 1.26], tung_tung_sahur: [1.0, 1.16], keys: [1.04, 1.3], pusheen: [1.14, 1.44], gato_oiia: [1.15, 1.45], steve_minecraft: [1.0, 1.15], no_signal: [1.02, 1.21],
};
const chatH = []; // { r: 'u' | 'b', t, err? }
let charlando = false, hablaGen = 0;
function pintarCharla() {
  const p = $('#p-charla'), e = entrada(); if (!p || !e) return;
  if (!p.querySelector('.chatLog')) {
    p.innerHTML = `<div class="cab"><h2>${ic('charla')}<span id="chatTit"></span></h2></div><div class="chatLog" id="chatLog"></div><div class="chatSug" id="chatSug"></div><form class="chatIn" id="chatForm" autocomplete="off"><input id="chatIn" type="text" maxlength="160" placeholder="Escribile a tu JBuddy" enterkeyhint="send"><button class="btn limon chico" type="submit" id="chatBtn">Enviar</button></form>`;
    $('#chatForm').addEventListener('submit', (ev) => { ev.preventDefault(); const i = $('#chatIn'); const t = i.value; i.value = ''; enviarCharla(t); });
    $('#chatSug').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { sfx('boton'); enviarCharla(b.textContent); } });
  }
  $('#chatTit').textContent = 'Charla con ' + e.nombre;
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
    const r = await fetch('api/charla', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ m: e.id, fase: e.fase, nombre: e.nombre, t: texto, h }), signal: c.signal });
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
  const ms0 = Math.max(3200, txt.length * 70); decir(txt, ms0);
  let buf = null, tipo = 'base';
  if (S.ajustes.sonido) {
    try {
      const c = new AbortController(), to = setTimeout(() => c.abort(), 15000);
      const r = await fetch('api/voz?m=' + encodeURIComponent(e.id) + '&t=' + encodeURIComponent(txt.slice(0, 240)), { signal: c.signal });
      clearTimeout(to);
      if (r.ok) { tipo = (r.headers.get('X-Voz') || 'base') === 'propia' ? 'propia' : 'base'; buf = await AC().decodeAudioData(await r.arrayBuffer()); }
    } catch (err) { console.warn('[jbuddys] voz', err && err.message); }
  }
  if (gen !== hablaGen) return;
  const tono = (TONO_VOZ[e.id] || [1.08, 1.3])[tipo === 'propia' ? 0 : 1];
  let dur = Math.min(8, Math.max(1.6, txt.length * 0.06));
  if (buf) {
    const a = AC(); if (a.resume) a.resume();
    const src = a.createBufferSource(); src.buffer = buf; src.playbackRate.value = tono;
    const g = a.createGain(); g.gain.value = 1; src.connect(g).connect(a.destination); src.start();
    dur = buf.duration / tono;
  } else if (S.ajustes.sonido) sfx('toque');
  decir(txt, Math.max(ms0, dur * 1000 + 900));
  const pet = P;
  if (pet.clips && (pet.clips.hablar || pet.clips.saludar)) reproducir(pet.clips.hablar ? 'hablar' : 'saludar', { dur: Math.min(dur + 0.3, 8) });
  let k = 0; const iv = setInterval(() => { if (!P || gen !== hablaGen) return; k++; P.abrir = k % 2 === 0; if (k % 3 === 0) P.sqv = -1.6; }, 170);
  await wait(dur * 1000 + 250); clearInterval(iv); if (P) P.abrir = false;
}
/* ====================== lógica del juego ====================== */
const entrada = () => (S ? S.mascota : null);
const COMIDAS = { // todas gratis: alimentar es cuidar, no comprar
  manzana: { n: 'Manzana', ef: { hambre: 18 } },
  galleta: { n: 'Galletita', ef: { hambre: 12, alegria: 6 } },
  pizza: { n: 'Pizza', ef: { hambre: 34, alegria: 8 } },
  helado: { n: 'Helado', ef: { alegria: 26, hambre: 10 } },
  torta: { n: 'Torta', ef: { hambre: 30, alegria: 30 } },
  batido: { n: 'Batido', ef: { energia: 30, hambre: 14 } },
};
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
  if (dorm) { st.energia = Math.min(100, st.energia + (fuera ? 0.02 : decoOn('cama') ? 0.22 : 0.15) * dt); if (st.energia >= 100) despertar(true); }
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
  const nvAntes = nivelActual();
  S.rayos_premium--; S.habilidades[k]++;
  const fase = faseDeSuma(sumaHab(S.habilidades));
  sfx('toque'); cambio(); pintarHUD();
  if (nivelActual() > nvAntes) { toast('¡Nivel ' + nivelActual() + '!'); sfx('nivel'); }
  if (fase > S.mascota.fase) { colaEv.push({ t: 'evo', fase }); procesarCola(); }
  return true;
}
async function procesarCola() {
  if (procesando) return;
  procesando = true;
  try {
    while (colaEv.length) {
      const ev = colaEv.shift();
      if (ev.t === 'evo') await evolucion(ev.fase);
    }
  } finally { procesando = false; }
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
  $('#dock').classList.add('oculto'); $('#hud').style.opacity = 0.25; cerrarBandeja();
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
  $('#dock').classList.remove('oculto'); $('#hud').style.opacity = 1;
  bloqueo = false; pintarHUD(); pedirFoto(e.id, fase);
}

// --- acciones ---
let modo = null; // 'comer' | 'banar' | null
let ultimoBaile = '';
function cerrarBandeja() { $('#bandeja').classList.remove('on'); $('#dock .acc[data-a=comer]').classList.remove('on'); if (modo === 'comer') modo = null; }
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
  $('#bandeja').classList.add('on'); $('#dock .acc[data-a=comer]').classList.add('on');
}
function pintarBandeja() {
  $('#bandeja').innerHTML = `<div class="ayuda">Arrastrá la comida hasta la boca</div>` + Object.keys(COMIDAS).map((k) => `<div class="comida" data-id="${k}">${ic(k)}<small>${COMIDAS[k].n}</small></div>`).join('');
  $$('#bandeja .comida').forEach((el) => el.addEventListener('pointerdown', (e) => iniciarArrastreComida(el.dataset.id, el, e)));
}
function iniciarArrastreComida(id, el, e) {
  if (bloqueo || S.stats.dormido || ocupado() && P.act.nombre !== 'saludar') { return; }
  e.preventDefault();
  const g = document.createElement('div'); g.className = 'fantasma'; g.innerHTML = ic(id); cont.appendChild(g);
  const [x0, y0] = rel(e); let mov = 0, last = [x0, y0];
  const poner = (x, y) => { g.style.left = x + 'px'; g.style.top = y + 'px'; };
  poner(x0, y0 - 20); el.style.opacity = 0.5; sfx('pop');
  const mv = (ev) => { const [x, y] = rel(ev); mov += Math.hypot(x - last[0], y - last[1]); last = [x, y]; poner(x, y - 40); if (P) P.abrir = sobrePet(x, y - 40, 10); };
  const up = async (ev) => {
    window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    el.style.opacity = 1; const [x, y] = rel(ev);
    const dentro = ev.type === 'pointerup' && (sobrePet(x, y - 40, 14) || mov < 10);
    if (dentro) {
      if (mov < 10) { const [bx, by] = bocaPos(); await anim(260, (k) => poner(lerp(x0, bx, k), lerp(y0 - 20, by, k) - Math.sin(k * Math.PI) * 60)); }
      g.remove(); if (P) P.abrir = false; alimentar(id);
    } else { if (P) P.abrir = false; g.style.transition = 'transform .25s,opacity .25s'; g.style.transform = 'scale(.2)'; g.style.opacity = 0; setTimeout(() => g.remove(), 260); }
  };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
}
async function alimentar(id) {
  const c = COMIDAS[id]; if (!c || !P) return;
  const soloHambre = Object.keys(c.ef).every((k) => k === 'hambre');
  if (soloHambre && S.stats.hambre >= 97) { decir('¡Estoy lleno!'); sfx('no'); P.wig = 0.12; return; }
  const antes = S.stats.hambre;
  for (const k in c.ef) addStat(k, c.ef[k]);
  sfx('chomp'); pintarBandeja();
  const [bx, by] = bocaPos();
  reproducir('hablar', { dur: 2.2 });
  for (let i = 0; i < 5; i++) setTimeout(() => { const [mx, my] = bocaPos(); migas(mx, my + 8, 4); if (i % 2 === 0) sfx('chomp'); P && (P.sqv = -2.5); }, 250 + i * 380);
  setTimeout(() => { const [mx, my] = bocaPos(); corazones(mx, my - 30, 4); chispas(mx, my - 20, 4, 50); }, 2200);
  evento('comer');
    cambio(); pintarHUD();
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
  if (!ocupado()) { reproducir('saludar', { dur: 2.4 }); addStat('alegria', 1.5); pintarHUD(); }
}

// bañar
let banoEtapa = null, bano = null, ducharIv = 0;
function iniciarBano() {
  if (bloqueo || S.stats.dormido || !P) return;
  if (modo === 'banar') return finBano(true);
  cerrarBandeja(); if (ocupado() && P.act.nombre !== 'saludar') return;
  modo = 'banar'; banoEtapa = 'frotar'; bano = { scrub: 0, ult: null, espuma: 0 };
  espuma.length = 0; espumaA = 1;
  const es = $('#esponja'); es.innerHTML = ic('esponja'); es.style.left = cont.clientWidth * 0.8 + 'px'; es.style.top = (botUI > 0 ? cont.clientHeight - botUI - 70 : 700) + 'px'; es.classList.add('on');
  mostrarHint('Frotalo con la esponja<br><button class="cancelar" id="cancelBano">Cancelar</button>');
  $('#cancelBano').onclick = () => finBano(true);
  $('#dock .acc[data-a=banar]').classList.add('on');
}
function mostrarHint(h) { const e = $('#hint'); if (h) { e.innerHTML = h; e.classList.add('on'); } else e.classList.remove('on'); }
(() => {
  const es = $('#esponja'); let arr = false;
  es.addEventListener('pointerdown', (e) => { if (banoEtapa !== 'frotar') return; arr = true; es.setPointerCapture(e.pointerId); bano.ult = rel(e); e.preventDefault(); });
  es.addEventListener('pointermove', (e) => {
    if (!arr || banoEtapa !== 'frotar') return;
    const [x, y] = rel(e); es.style.left = x + 'px'; es.style.top = y + 'px';
    const d = Math.hypot(x - bano.ult[0], y - bano.ult[1]); bano.ult = [x, y];
    if (sobrePet(x, y, 0)) {
      bano.scrub += d; bano.espuma += d;
      P.wig = Math.max(P.wig, 0.03);
      if (bano.espuma > 22) {
        bano.espuma = 0; burbujas(x, y, 2, 9);
        if (espuma.length < 70) { const r = P.rect; espuma.push({ u: clamp((x - r.x0) / r.w + rnd(-0.07, 0.07), 0.02, 0.98), v: clamp((y - r.y0) / r.h + rnd(-0.07, 0.07), 0.02, 0.98), r: rnd(9, 17), ph: rnd(0, 6) }); }
        if (Math.random() < 0.5) sfx('burbuja');
      }
      const pr = clamp(bano.scrub / 700, 0, 1);
      if (bano.scrub >= 700) enjuagar();
      else $('#hint').firstChild && ($('#hint').firstChild.textContent = pr < 0.5 ? 'Frotalo con la esponja' : '¡Ya casi! Seguí frotando');
    }
  });
  const fin = () => { arr = false; };
  es.addEventListener('pointerup', fin); es.addEventListener('pointercancel', fin);
})();
async function enjuagar() {
  banoEtapa = 'enjuagar';
  const es = $('#esponja'); es.classList.remove('on');
  mostrarHint('¡A enjuagar!');
  const du = $('#ducha'); du.innerHTML = ic('ducha'); du.classList.add('on'); sfx('agua');
  await wait(600);
  const r0 = P.rect; let t = 0;
  ducharIv = setInterval(() => { t += 0.05; if (!P) return; gotas(P.rect.x0 + P.rect.w * 0.15, P.rect.x1 - P.rect.w * 0.15, 70, 5); P.wig = 0.05; if (Math.random() < 0.3) sfx('agua'); }, 50);
  await anim(2300, (k) => { espumaA = 1 - k; espuma.forEach((e) => { e.v += 0.0015; }); });
  clearInterval(ducharIv); ducharIv = 0;
  du.classList.remove('on'); mostrarHint('');
  espuma.length = 0; espumaA = 1;
  addStat('limpieza', 55); addStat('alegria', 6);
  sfx('nivel'); chispas(P.rect.cx, P.rect.cy, 14, 90); corazones(P.rect.cx, P.rect.y0 + 30, 4);
  P.wig = 0.15; reproducir('saludar', { dur: 2 });
  decir('¡Qué limpio!');
  banoEtapa = null; modo = null; bano = null;
  $('#dock .acc[data-a=banar]').classList.remove('on');
  evento('banar'); cambio(); pintarHUD();
}
function finBano(cancel) {
  clearInterval(ducharIv); ducharIv = 0;
  $('#esponja').classList.remove('on'); $('#ducha').classList.remove('on'); mostrarHint('');
  espuma.length = 0; espumaA = 1; banoEtapa = null; bano = null; if (modo === 'banar') modo = null;
  $('#dock .acc[data-a=banar]').classList.remove('on');
}

// dormir
let zzzT = 0;
function dormir() {
  if (bloqueo || !P) return;
  if (S.stats.dormido) return despertar();
  cancelarModo(); detenerClip();
  S.stats.dormido = true; luzObj = 0; sfx('zzz');
  $('#noche').classList.add('on'); $('#despertar').classList.add('on');
  decir('Buenas noches...', 1800);
  cambio(); pintarHUD();
}
function despertar(silencio = false) {
  if (!S.stats.dormido) return;
  S.stats.dormido = false; luzObj = 1;
  $('#noche').classList.remove('on'); $('#despertar').classList.remove('on');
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
    $('#dock .acc[data-a=hablar]').classList.remove('grab');
    if (dur < 0.5) { toast('Mantené apretado el botón mientras hablás'); return; }
    try { const buf = await AC().decodeAudioData(await new Blob(trozos, { type: mr.mimeType }).arrayBuffer()); await repetirVoz(buf); }
    catch (err) { console.warn('voz', err); toast('No pude escuchar bien, probá de nuevo', true); }
  };
  mr.start();
  sfx('rec');
  const b = $('#dock .acc[data-a=hablar]'); b.classList.add('grab');
  const c = $('#anillo circle'); c.style.transition = 'none'; c.style.strokeDashoffset = 207; void c.getBoundingClientRect(); c.style.transition = 'stroke-dashoffset 5s linear'; c.style.strokeDashoffset = 0;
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
const POOL = [
  { id: 'comer2', t: 'Dale de comer 2 veces', meta: 2, ev: 'comer', r: 1, ic: 'hambre', bg: '#ffe5d6', g: 'app' },
  { id: 'minijuego1', t: 'Jugá un minijuego', meta: 1, ev: 'minijuego', r: 1, ic: 'juegos', bg: '#e6dcff', g: 'app' },
  { id: 'banar1', t: 'Bañalo una vez', meta: 1, ev: 'banar', r: 1, ic: 'limpieza', bg: '#dcf1ff', g: 'app' },
  { id: 'hablar1', t: 'Hablale y escuchá cómo te repite', meta: 1, ev: 'hablar', r: 1, ic: 'micColor', bg: '#dcf8ee', g: 'app' },
  { id: 'bailar1', t: 'Hacelo bailar', meta: 1, ev: 'bailar', r: 1, ic: 'baile', bg: '#ffe0f0', g: 'app' },
  { id: 'rz_juego', t: 'Jugá un juego en Rezona', meta: 1, auto: true, r: 2, ic: 'jugar', bg: '#ffe9c4', g: 'rezona' },
  { id: 'rz_jxmod', t: 'Usá tu JBuddy en JXMod', meta: 1, auto: true, r: 2, ic: 'huella', bg: '#ffe0f0', g: 'rezona' },
  { id: 'dc_msgs20', t: 'Escribí 20 mensajes hoy', meta: 1, auto: true, r: 2, ic: 'charla', bg: '#e6dcff', g: 'discord' },
  { id: 'dc_saludo', t: 'Saludá en #general', meta: 1, auto: true, r: 2, ic: 'corazon', bg: '#ffe0ec', g: 'discord' },
];
const defT = (id) => POOL.find((p) => p.id === id);
function asegurarTareas() {
  const T0 = S.tareas, hoy = hoyStr();
  if (T0.dia === hoy && T0.lista.length === POOL.length) return false;
  T0.dia = hoy;
  T0.lista = POOL.map((p) => ({ id: p.id, progreso: 0, meta: p.meta, reclamada: false }));
  T0.vcob = {};
  cambio(); return true;
}
const verificada = (id) => S.tareas_verificadas.includes(id);
function progresoTarea(t) { const d = defT(t.id); return d && d.auto ? (verificada(t.id) ? t.meta : 0) : t.progreso; }
const tareaLista = (t) => !t.reclamada && progresoTarea(t) >= t.meta;
const hayTareaLista = () => !!S && S.tareas.lista.some(tareaLista);
function evento(tipo, n = 1) {
  let hecho = false;
  S.tareas.lista.forEach((t) => { const d = defT(t.id); if (d && d.ev === tipo && !t.reclamada && t.progreso < t.meta) { t.progreso = Math.min(t.meta, t.progreso + n); if (t.progreso >= t.meta) hecho = true; } });
  if (hecho) { toast('¡Tarea lista! Reclamá tus rayos'); sfx('moneda'); }
  cambio(); pintarHUD();
  if (tabActual === 'tareas') pintarTareas();
}
const botonesTarea = (t, i, d) => {
  if (t.reclamada) return `<span class="btn chico gris">${ic('check')}</span>`;
  if (tareaLista(t)) return `<button class="btn chico limon brilla" data-act="reclamar" data-i="${i}">Reclamar</button>`;
  if (d.auto) return `<span class="auto">${ic('candado')}Se verifica solo</span>`;
  return `<span style="font:700 14px var(--f-titulo);color:var(--tinta2)">${t.progreso}/${t.meta}</span>`;
};
function pintarTareas() {
  const p = $('#p-tareas'), sc = p.scrollTop, T0 = S.tareas;
  const hechas = S.tareas_hechas, resto = hechas % 30;
  let h = `<div class="cab"><h2>${ic('misiones')}Tareas</h2>${chipsMon()}</div><p class="sub">Completalas y ganá Rayos</p>`;
  h += `<div class="card rosa premiobar">${ic('rayoPremium', 'gr')}<div style="flex:1"><b>${resto}/30 para 3 rayos premium</b><div class="prog"><i style="width:${(resto / 30) * 100}%"></i></div><small>Tareas hechas en total: ${hechas}</small></div></div>`;
  const grupos = [['app', 'Hoy en la app', ''], ['rezona', 'En Rezona', 'Las tareas de Rezona se marcan solas cuando jugás ahí.'], ['discord', 'En el Discord de Rezona', 'Las tareas del Discord también se marcan solas.']];
  for (const [g, tit, nota] of grupos) {
    h += `<h3 class="sec">${tit}${g === 'discord' ? `<button class="btn chico lila" data-act="discord">${ic('enlace')}Abrir</button>` : ''}</h3>${nota ? `<p class="nota">${nota}</p>` : ''}`;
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
  S.rayos += d.r; S.tareas_hechas++;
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
  discord: () => { window.open(DISCORD_URL, '_blank', 'noopener'); },
};
/* ====================== tienda ====================== */
// Casa: paredes, pisos y muebles (Plata). Adornos: se ven puestos sobre la mascota (Plata, Oro o Rayos).
let tiendaCat = 'casa';
const MON_ICO = { plata: 'plata', oro: 'oro', rayos: 'rayo' };
const MON_NOM = { plata: 'Plata', oro: 'Oro', rayos: 'Rayos' };
const precioChip = (n, mon = 'plata') => `<span class="precio">${ic(MON_ICO[mon])}${n}</span>`;
const precioDe = (d) => { const k = Object.keys(d.precio)[0]; return [k, d.precio[k]]; };
function pintarTienda(suave = false) {
  const p = $('#p-tienda'), sc = p.scrollTop;
  let h = chipsMon() + `<div class="pills">${[['casa', 'Casa'], ['adornos', 'Adornos']].map(([k, n]) => `<button class="pill ${tiendaCat === k ? 'on' : ''}" data-act="cat" data-v="${k}">${n}</button>`).join('')}</div>`;
  if (tiendaCat === 'casa') {
    h += '<h3 class="sec">Paredes</h3><div class="grid2">' + Object.entries(PAREDES).map(([k, w]) => {
      const id = 'pared_' + k, mia = S.casa.tengo.includes(id), puesta = S.casa.pared === k;
      const btn = mia ? (puesta ? '<button class="btn gris">Puesta</button>' : `<button class="btn cielo" data-act="ponerPared" data-id="${k}">Poner</button>`) : `<button class="btn ${S.plata >= w.precio ? 'menta' : 'gris'}" data-act="comprarPared" data-id="${k}">${precioChip(w.precio)}</button>`;
      return `<div class="item"><div class="dib" style="--bg:#fff">${ICON.pared(w.z)}</div><b>${w.n}</b><small>Papel de pared</small>${btn}</div>`;
    }).join('') + '</div><h3 class="sec">Pisos</h3><div class="grid2">' + Object.entries(PISOS).map(([k, w]) => {
      const id = 'piso_' + k, mia = S.casa.tengo.includes(id) || w.precio === 0, puesto = S.casa.piso === k;
      const btn = mia ? (puesto ? '<button class="btn gris">Puesto</button>' : `<button class="btn cielo" data-act="ponerPiso" data-id="${k}">Poner</button>`) : `<button class="btn ${S.plata >= w.precio ? 'menta' : 'gris'}" data-act="comprarPiso" data-id="${k}">${precioChip(w.precio)}</button>`;
      return `<div class="item"><div class="dib" style="--bg:${w.bg}"><span class="muestra" style="background:${w.bg}"></span></div><b>${w.n}</b><small>Piso</small>${btn}</div>`;
    }).join('') + '</div><h3 class="sec">Muebles</h3><div class="grid2">' + Object.entries(DECO).map(([k, d]) => {
      const mia = S.casa.tengo.includes(k), off = S.casa.off.includes(k);
      const btn = mia ? `<button class="btn ${off ? 'cielo' : 'lila'}" data-act="alternarDeco" data-id="${k}">${off ? 'Poner' : 'Sacar'}</button>` : `<button class="btn ${S.plata >= d.precio ? 'menta' : 'gris'}" data-act="comprarDeco" data-id="${k}">${precioChip(d.precio)}</button>`;
      return `<div class="item">${mia ? '<span class="tag">Tuyo</span>' : ''}<div class="dib" style="--bg:${d.bg}">${ic(d.ic)}</div><b>${d.n}</b><small>${d.d}</small>${btn}</div>`;
    }).join('') + '</div>';
  } else {
    const ids = Object.keys(ADORNOS).filter((id) => !ADORNOS[id].exclusivo || S.adornos.tiene.includes(id));
    h += '<div class="grid3">' + ids.map((id) => {
      const d = ADORNOS[id], tengo = S.adornos.tiene.includes(id), puesto = S.adornos.puestos.includes(id);
      let btn;
      if (tengo) btn = `<button class="btn chico ${puesto ? 'lila' : 'cielo'}" data-act="${puesto ? 'sacarAd' : 'ponerAd'}" data-id="${id}">${puesto ? 'Sacar' : 'Poner'}</button>`;
      else { const [mon, n] = precioDe(d); btn = `<button class="btn chico ${S[mon] >= n ? 'menta' : 'gris'}" data-act="comprarAd" data-id="${id}">${precioChip(n, mon)}</button>`; }
      const img = thumbAd[id];
      return `<div class="item ad ${puesto ? 'puesto' : ''}">${puesto ? '<span class="tag">Puesto</span>' : d.exclusivo ? '<span class="tag raro">Exclusivo</span>' : ''}<div class="dib">${img ? `<img src="${img}" alt="">` : ic('corona')}</div><b>${d.n}</b><small>${SLOTS[d.slot]}</small>${btn}</div>`;
    }).join('') + '</div>';
  }
  p.innerHTML = h; p.scrollTop = sc;
}
function pagar(precio, mon = 'plata') {
  if (S[mon] < precio) { toast(`Te faltan ${MON_NOM[mon]}`, true); sfx('no'); return false; }
  S[mon] -= precio; return true;
}
const tiendaAcc = {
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
  const suma = sumaHab(S.habilidades), fase = faseDeSuma(suma), nv = nivelDeSuma(suma);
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

/* ====================== regalos ====================== */
const regaloListo = (t) => !!S && (t === 'diario' ? S.regalos.diario !== hoyStr() : S.regalos.semanal !== semanaStr());
const exclusivosLibres = () => Object.keys(ADORNOS).filter((id) => ADORNOS[id].exclusivo && !S.adornos.tiene.includes(id));
function pintarRegalos() {
  const p = $('#p-regalos'), sc = p.scrollTop;
  let h = `<div class="cab"><h2>${ic('regalo')}Regalos</h2>${chipsMon()}</div><p class="sub">Uno por día y uno por semana</p>`;
  const card = (t, tit, sub, ico) => {
    const ok = regaloListo(t);
    return `<div class="card regalo ${ok ? '' : 'listo'}"><div class="rg">${ic(ico)}</div><div style="flex:1"><b>${tit}</b><small>${sub}</small></div>${ok ? `<button class="btn limon brilla" data-act="regalo" data-t="${t}">Abrir</button>` : `<span class="btn chico gris">${ic('check')}</span>`}</div>`;
  };
  h += card('diario', 'Regalo del día', regaloListo('diario') ? 'Plata o unos Rayos' : '¡Ya lo abriste! Volvé mañana', 'regalo');
  h += card('semanal', 'Regalo de la semana', regaloListo('semanal') ? 'Rayos, y a veces un adorno exclusivo' : '¡Ya lo abriste! Volvé el lunes', 'corona');
  p.innerHTML = h; p.scrollTop = sc;
}
async function abrirRegalo(t) {
  if (!regaloListo(t)) return;
  const rng = mulberry(hash((t === 'diario' ? hoyStr() : semanaStr()) + (S.cuenta.codigo || 'x')));
  let html = '', extra = '';
  if (t === 'diario') {
    S.regalos.diario = hoyStr();
    if (rng() < 0.6) { const n = 40 + 10 * Math.floor(rng() * 9); S.plata += n; html = `<div class="recompensa">${ic('plata')} +${n}</div>`; sfx('moneda'); }
    else { const n = 1 + Math.floor(rng() * 3); S.rayos += n; html = `<div class="recompensa">${ic('rayo')} +${n}</div>`; sfx('moneda'); }
  } else {
    S.regalos.semanal = semanaStr();
    S.rayos += 5; html = `<div class="recompensa">${ic('rayo')} +5</div>`;
    const libres = exclusivosLibres();
    if (libres.length && rng() < 0.5) {
      const id = libres[Math.floor(rng() * libres.length)];
      S.adornos.tiene.push(id); extra = `<p>¡Y un adorno exclusivo: <b>${ADORNOS[id].n}</b>!</p>`; equipar(id);
    }
    sfx('nivel');
  }
  cambio(); pintarHUD(); pintarRegalos(); lluviaConfeti(40);
  await modal(`<div class="estrella-grande">${ic('regalo')}</div><h3>¡Regalo!</h3>${html}${extra}`, [{ t: '¡Gracias!', cls: '' }]);
}
const regaloAcc = { regalo: (d) => abrirRegalo(d.t) };
/* ---- fondo navideño de los minijuegos: cielo, colinas nevadas, pinos con luces, nieve; parallax suave ---- */
const fondoMj = (() => {
  const cv = document.createElement('canvas'); cv.id = 'mjfondo'; $('#mj').insertBefore(cv, $('#mjc'));
  const g = cv.getContext('2d'); let W = 0, H = 0, capas = [], raf = 0, t0 = 0, copos2 = [], estr = [];
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const LUCES = ['#ff5a5a', '#ffd24a', '#6fe0ff', '#7dff9a', '#ff8ee0'];
  function pino(x, y, s, g2, luces) { // y = base del tronco
    g2.fillStyle = '#6b4226'; g2.fillRect(x - 4 * s, y - 10 * s, 8 * s, 12 * s);
    const tiers = [[34, 38, 14], [27, 34, 38], [19, 30, 60]];
    tiers.forEach(([hw, hh, yy], i) => {
      const by = y - yy * s;
      g2.fillStyle = '#1f7a4a'; g2.strokeStyle = '#10285a'; g2.lineWidth = Math.max(1.5, 2 * s);
      g2.beginPath(); g2.moveTo(x - hw * s, by); g2.lineTo(x, by - hh * s); g2.lineTo(x + hw * s, by); g2.closePath(); g2.fill(); g2.stroke();
      g2.fillStyle = '#fff'; g2.beginPath(); g2.moveTo(x - hw * 0.45 * s, by - hh * 0.55 * s); g2.lineTo(x, by - hh * s); g2.lineTo(x + hw * 0.45 * s, by - hh * 0.55 * s); g2.lineTo(x + hw * 0.2 * s, by - hh * 0.42 * s); g2.lineTo(x, by - hh * 0.58 * s); g2.lineTo(x - hw * 0.2 * s, by - hh * 0.42 * s); g2.closePath(); g2.fill();
      if (luces) for (let k = 0; k < 3; k++) { g2.fillStyle = LUCES[(i * 3 + k) % 5]; g2.beginPath(); g2.arc(x + (k - 1) * hw * 0.5 * s, by - (0.18 + (k % 2) * 0.1) * hh * s, 2.6 * s, 0, 7); g2.fill(); }
    });
    g2.fillStyle = '#ffd24a'; g2.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 3 * s : 7 * s; g2.lineTo(x + Math.cos(a) * r, y - 98 * s + Math.sin(a) * r); } g2.closePath(); g2.fill();
  }
  function colinas(g2, w, h, base, amp, per, fase, col, borde) {
    g2.fillStyle = col; g2.beginPath(); g2.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) g2.lineTo(x, base + Math.sin(x / w * Math.PI * 2 * per + fase) * amp + Math.sin(x / w * Math.PI * 2 * per * 2 + fase * 2) * amp * 0.3);
    g2.lineTo(w, h); g2.closePath(); g2.fill(); g2.strokeStyle = borde; g2.lineWidth = 3; g2.stroke();
  }
  function construir() {
    W = cv.width = cont.clientWidth; H = cv.height = cont.clientHeight; const TW = Math.round(W * 1.6);
    capas = [
      { v: 5, c: mk(TW, H, (g2, w, h) => colinas(g2, w, h, h * 0.6, 20, 2, 0.5, '#dff1ff', '#9cc6ee')) },
      { v: 10, c: mk(TW, H, (g2, w, h) => { colinas(g2, w, h, h * 0.69, 24, 3, 2, '#f4fbff', '#a9cff0'); for (let i = 0; i < 7; i++) pino((i + 0.5) * w / 7, h * 0.69 + Math.sin((i + 0.5) / 7 * 18.85 + 2) * 24, 0.55, g2, false); }) },
      { v: 18, c: mk(TW, H, (g2, w, h) => { colinas(g2, w, h, h * 0.8, 16, 2, 4, '#ffffff', '#b7d7f5'); for (let i = 0; i < 5; i++) pino((i + 0.3 + (i % 2) * 0.3) * w / 5, h * 0.8 + 4, 0.95 + (i % 3) * 0.12, g2, true); }) },
    ];
    estr = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: Math.random() * H * 0.45, p: Math.random() * 6, s: Math.random() < 0.3 ? 3 : 2 }));
    copos2 = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 24 + Math.random() * 40, s: Math.random() < 0.3 ? 4 : 3, ph: Math.random() * 6 }));
  }
  function dibujar(now) {
    raf = requestAnimationFrame(dibujar);
    if (!capas.length || W !== cont.clientWidth || H !== cont.clientHeight) construir();
    const t = (now - t0) / 1000;
    const cielo = g.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#12327a'); cielo.addColorStop(0.45, '#2a79d0'); cielo.addColorStop(0.8, '#8fd4ff'); cielo.addColorStop(1, '#d8f1ff');
    g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    for (const s of estr) { g.globalAlpha = 0.4 + 0.5 * Math.max(0, Math.sin(t * 1.6 + s.p)); g.fillStyle = '#fff'; g.fillRect(s.x, s.y, s.s, s.s); }
    g.globalAlpha = 1;
    for (const l of capas) { const o = (t * l.v) % l.c.width; g.drawImage(l.c, -o, 0); g.drawImage(l.c, l.c.width - o, 0); }
    g.fillStyle = '#eaf6ff'; g.fillRect(0, H * 0.9, W, H * 0.1);
    g.fillStyle = '#fff'; for (const c of copos2) { c.y += c.v / 60; if (c.y > H) { c.y = -4; c.x = Math.random() * W; } g.fillRect(Math.round(c.x + Math.sin(t + c.ph) * 8), Math.round(c.y), c.s, c.s); }
  }
  return { on() { if (raf) return; t0 = performance.now(); capas = []; raf = requestAnimationFrame(dibujar); }, off() { cancelAnimationFrame(raf); raf = 0; } };
})();

/* ====================== minijuegos ====================== */
// Pagan Plata según el puntaje, con tope diario (TOPE_PLATA_DIA).
let minijugando = false;
const imgsSvg = {};
function svgImg(n) {
  if (imgsSvg[n]) return imgsSvg[n];
  const im = new Image();
  im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(ICON[n].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" '));
  return (imgsSvg[n] = im);
}
const COMIDAS_IDS = ['manzana', 'galleta', 'pizza', 'helado', 'torta', 'batido'];
function plataHoy() { const m = S.minij; if (m.dia !== hoyStr()) { m.dia = hoyStr(); m.plata = 0; } return m.plata; }
function pagarMini(n) { // devuelve cuánta Plata se dio (con tope diario)
  const ya = plataHoy(), dar = Math.max(0, Math.min(n, TOPE_PLATA_DIA - ya));
  S.plata += dar; S.minij.plata += dar; return dar;
}
const MINIJ = {
  atrapa: { n: 'Atrapá la comida', d: 'Mové a tu JBuddy y atrapá la comida que cae. ¡Esquivá los pinchos!', ic: 'manzana', bg: '#ffe5d6' },
  rapido: { n: 'Tocá rápido', d: 'Tocá los círculos antes de que desaparezcan. ¡Hacé combos!', ic: 'estrella', bg: '#fff3c4' },
  memoria: { n: 'Memoria', d: 'Encontrá las parejas de comida con los menos errores posibles.', ic: 'helado', bg: '#e6dcff' },
};
function pintarJuegos() {
  const p = $('#p-juegos'), sc = p.scrollTop, hoy = plataHoy();
  let h = `<div class="cab"><h2>${ic('juegos')}Juegos</h2>${chipsMon()}</div><p class="sub">Jugá y ganá Plata</p>`;
  h += `<div class="card rosa premiobar">${ic('plata', 'gr')}<div style="flex:1"><b>Hoy ganaste ${hoy}/${TOPE_PLATA_DIA} de Plata</b><div class="prog"><i style="width:${(hoy / TOPE_PLATA_DIA) * 100}%"></i></div><small>${hoy >= TOPE_PLATA_DIA ? 'Llegaste al tope de hoy. ¡Volvé mañana!' : 'El tope se renueva todos los días'}</small></div></div>`;
  h += Object.entries(MINIJ).map(([k, g]) => `<div class="card mini-j"><div class="ic" style="--bg:${g.bg}">${ic(g.ic)}</div><div class="cuerpo"><div class="txt">${g.n}</div><small>${g.d}</small>${S.minij.mejor[k] ? `<div class="rec"><span>${ic('estrella')}Récord ${S.minij.mejor[k]}</span></div>` : ''}</div><button class="btn menta" data-act="jugarMini" data-id="${k}">Jugar</button></div>`).join('');
  p.innerHTML = h; p.scrollTop = sc;
}
const juegosAcc = { jugarMini: (d) => jugarMini(d.id) };

async function jugarMini(id) {
  if (bloqueo || minijugando || !S.mascota) return;
  if (S.stats.dormido) { toast('Tu JBuddy está durmiendo', true); sfx('no'); return; }
  minijugando = true; cancelarModo(); cont.classList.add('enjuego');
  const mj = $('#mj'); mj.hidden = false; $('#mjdom').innerHTML = ''; fondoMj.on();
  $('#mjtit').textContent = MINIJ[id].n;
  const foto = await obtenerFoto(S.mascota.id, S.mascota.fase);
  const img = new Image(); if (foto) { img.src = foto; try { await img.decode(); } catch { /* sin foto */ } }
  let seguir = true;
  while (seguir) {
    $('#mjdom').innerHTML = ''; mjHud('', '', '');
    const res = await ({ atrapa: juegoAtrapa, rapido: juegoRapido, memoria: juegoMemoria })[id]({ img, W: cont.clientWidth, H: cont.clientHeight });
    const mejor = S.minij.mejor[id] || 0; const nuevo = res.score > mejor; if (nuevo) S.minij.mejor[id] = res.score;
    const dio = pagarMini(res.plata);
    if (res.score > 0) evento('minijuego');
    cambio(); pintarHUD();
    if (dio) { sfx('nivel'); volar(cont.clientWidth / 2, cont.clientHeight * 0.45, 7, 'plata'); }
    const tope = plataHoy() >= TOPE_PLATA_DIA;
    const r = await modal(`<div class="estrella-grande">${ic(dio ? 'plata' : 'estrella')}</div><h3>${res.titulo || '¡Muy bien!'}</h3><p>${res.detalle}${nuevo && res.score > 0 ? '<br><b>¡Nuevo récord!</b>' : ''}</p>${dio ? `<div class="recompensa">${ic('plata')} +${dio}</div>` : ''}<p class="chica">Hoy: ${plataHoy()}/${TOPE_PLATA_DIA} de Plata${tope ? '<br>Llegaste al tope diario' : ''}</p>`, [{ t: 'Jugar otra vez', cls: 'menta' }, { t: 'Salir', cls: 'gris' }]);
    seguir = r.i === 0;
  }
  mj.hidden = true; fondoMj.off(); $('#mjdom').innerHTML = ''; minijugando = false; cont.classList.remove('enjuego');
  if (tabActual === 'juegos') pintarJuegos();
}
function mjHud(pts, tim, vid) { $('#mjpts').innerHTML = pts; $('#mjtim').innerHTML = tim; $('#mjvid').innerHTML = vid; }
const vidasHtml = (n, m = 3) => Array.from({ length: m }, (_, i) => ic(i < n ? 'corazon' : 'estrellaVacia')).join('');
function bucleJuego(paso) { // rAF con dt acotado; paso(dt) devuelve true para terminar
  return new Promise((res) => {
    let t0 = performance.now(), vivo = true;
    const f = (n) => { if (!vivo) return; const dt = Math.min(0.05, (n - t0) / 1000); t0 = n; if (paso(dt)) { vivo = false; res(); } else requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
}
const mjFin = () => new Promise((res) => { $('#mjx').onclick = () => res(); });

/* --- Atrapá la comida --- */
async function juegoAtrapa({ img, W, H }) {
  const c = $('#mjc'), dpr = Math.min((window.devicePixelRatio || 1) * ESC.k, 2.5); c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  let tiempo = 40, vidas = 3, score = 0, px = W / 2, tx = W / 2, items = [], spawn = 0.4, t = 0, shake = 0, sq = 0, textos = [], cortar = false, ultPts = -1, ultT = -1, ultV = -1;
  const PW = 124, PY = H - 36; // pie del JBuddy
  const mover = (e) => { const r = c.getBoundingClientRect(); tx = clamp((e.clientX - r.left) * (W / r.width), PW / 2, W - PW / 2); };
  c.onpointerdown = (e) => { c.setPointerCapture(e.pointerId); mover(e); }; c.onpointermove = (e) => { if (e.buttons || e.pointerType === 'touch') mover(e); };
  const tecla = (e) => { if (e.key === 'ArrowLeft') tx = clamp(tx - 50, PW / 2, W - PW / 2); if (e.key === 'ArrowRight') tx = clamp(tx + 50, PW / 2, W - PW / 2); };
  addEventListener('keydown', tecla);
  $('#mjx').onclick = () => { cortar = true; };
  window.__mj = { items, get px() { return px; }, set tx(v) { tx = v; }, get score() { return score; } };
  await bucleJuego((dt) => {
    t += dt; tiempo -= dt; px += (tx - px) * Math.min(1, dt * 14); sq *= 1 - Math.min(1, dt * 8); shake *= 1 - Math.min(1, dt * 6);
    spawn -= dt;
    if (spawn <= 0) {
      spawn = Math.max(0.36, 0.78 - t * 0.011);
      const r = Math.random(), tipo = r < 0.08 ? 'estrella' : r < 0.08 + Math.min(0.28, 0.12 + t * 0.004) ? 'pincho' : 'comida';
      items.push({ tipo, n: tipo === 'comida' ? pick(COMIDAS_IDS) : tipo, x: rnd(30, W - 30), y: -40, v: rnd(170, 230) + Math.min(t * 5.5, 190), rot: rnd(-1, 1), vr: rnd(-3, 3) });
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.y += it.v * dt; it.rot += it.vr * dt;
      if (it.y > PY - 128 && it.y < PY - 40 && Math.abs(it.x - px) < PW * 0.46) {
        items.splice(i, 1);
        if (it.tipo === 'pincho') { vidas--; shake = 14; sfx('no'); textos.push({ x: it.x, y: it.y, s: '¡Auch!', c: '#e0334f', t: 0.9 }); try { navigator.vibrate && navigator.vibrate(60); } catch { /* nada */ } }
        else { const pts = it.tipo === 'estrella' ? 15 : 5; score += pts; sq = 1; sfx(it.tipo === 'estrella' ? 'nivel' : 'chomp'); textos.push({ x: it.x, y: it.y, s: '+' + pts, c: '#fff', t: 0.8 }); }
      } else if (it.y > H + 50) items.splice(i, 1);
    }
    for (let i = textos.length - 1; i >= 0; i--) { textos[i].t -= dt; textos[i].y -= 60 * dt; if (textos[i].t <= 0) textos.splice(i, 1); }
    // dibujo
    g.save(); g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    g.clearRect(-20, -20, W + 40, H + 40);
    g.fillStyle = '#ffffff'; g.fillRect(-20, PY - 6, W + 40, H - PY + 30); g.fillStyle = '#b7d7f5'; g.fillRect(-20, PY - 6, W + 40, 4);
    for (const it of items) {
      g.save(); g.translate(it.x, it.y); g.rotate(it.rot * 0.3);
      if (it.tipo === 'pincho') { g.fillStyle = '#4a3560'; g.strokeStyle = '#2a1c3a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + it.rot, r = i % 2 ? 17 : 31; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(-6, -3, 4, 0, 7); g.arc(6, -3, 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(-7, 6, 14, 3); }
      else g.drawImage(svgImg(it.n === 'estrella' ? 'estrella' : it.n), -29, -29, 58, 58);
      g.restore();
    }
    // el JBuddy
    const k = 1 + sq * 0.12;
    g.save(); g.translate(px, PY); g.scale(1 / k, k); g.fillStyle = 'rgba(90,40,100,.25)'; g.beginPath(); g.ellipse(0, -2, PW * 0.38, 9, 0, 0, 7); g.fill();
    if (img && img.complete && img.naturalWidth) g.drawImage(img, -PW / 2, -PW - 2, PW, PW);
    else { g.fillStyle = '#ff9ec9'; g.beginPath(); g.arc(0, -PW / 2, PW * 0.4, 0, 7); g.fill(); }
    g.restore();
    for (const x of textos) { g.globalAlpha = clamp(x.t * 2, 0, 1); g.font = '800 26px "Baloo 2",sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#5b3a6e'; g.strokeText(x.s, x.x, x.y); g.fillStyle = x.c; g.fillText(x.s, x.x, x.y); g.globalAlpha = 1; }
    g.restore();
    const ts = Math.max(0, Math.ceil(tiempo));
    if (score !== ultPts || ts !== ultT || vidas !== ultV) { ultPts = score; ultT = ts; ultV = vidas; mjHud(score, ts + ' s', vidasHtml(vidas)); }
    return cortar || tiempo <= 0 || vidas <= 0;
  });
  removeEventListener('keydown', tecla); c.onpointerdown = c.onpointermove = null;
  return { score, plata: score, detalle: `Atrapaste <b>${score}</b> puntos`, titulo: vidas <= 0 ? '¡Cuidado con los pinchos!' : '¡Se acabó el tiempo!' };
}

/* --- Tocá rápido --- */
async function juegoRapido({ W, H }) {
  const c = $('#mjc'); c.width = c.height = 1; $('#mjx').onclick = null;
  const dom = $('#mjdom');
  let tiempo = 30, score = 0, combo = 0, mejorCombo = 0, spawn = 0.3, t = 0, cortar = false, vivos = [], ultT = -1, ultP = -1;
  $('#mjx').onclick = () => { cortar = true; };
  const mostrar = () => mjHud(score, Math.max(0, Math.ceil(tiempo)) + ' s', combo >= 3 ? `<span class="combo">Combo x${combo}</span>` : '');
  window.__mj = { vivos, get score() { return score; } };
  await bucleJuego((dt) => {
    t += dt; tiempo -= dt; spawn -= dt;
    if (spawn <= 0 && vivos.length < 3) {
      spawn = Math.max(0.42, 0.85 - t * 0.014);
      const el = document.createElement('button'); el.className = 'dn';
      const ico = pick(['estrella', 'galleta', 'pizza', 'helado', 'torta', 'manzana', 'batido']);
      el.innerHTML = ic(ico) + '<i></i>';
      const s = rnd(64, 84); el.style.width = el.style.height = s + 'px';
      el.style.left = rnd(10, W - s - 10) + 'px'; el.style.top = rnd(110, H - s - 40) + 'px';
      const vida = Math.max(0.8, 1.55 - t * 0.022);
      el.querySelector('i').style.animationDuration = vida + 's';
      const o = { el, vida, ok: false };
      el.onpointerdown = (e) => {
        e.preventDefault(); if (o.ok) return; o.ok = true;
        const pts = 3 + Math.min(Math.floor(combo / 3), 4); score += pts; combo++; mejorCombo = Math.max(mejorCombo, combo);
        sfx('toque'); el.classList.add('hit'); el.insertAdjacentHTML('beforeend', `<b class="mas">+${pts}</b>`);
        setTimeout(() => el.remove(), 320);
      };
      dom.appendChild(el); vivos.push(o);
    }
    for (let i = vivos.length - 1; i >= 0; i--) {
      const o = vivos[i];
      if (o.ok) { vivos.splice(i, 1); continue; }
      o.vida -= dt;
      if (o.vida <= 0) { o.el.classList.add('fallo'); setTimeout(() => o.el.remove(), 260); vivos.splice(i, 1); combo = 0; }
    }
    const ts = Math.ceil(tiempo);
    if (ts !== ultT || score !== ultP) { ultT = ts; ultP = score; mostrar(); }
    return cortar || tiempo <= 0;
  });
  dom.innerHTML = '';
  return { score, plata: score, detalle: `Hiciste <b>${score}</b> puntos<br>Mejor combo: ${mejorCombo}`, titulo: '¡Tiempo!' };
}

/* --- Memoria --- */
async function juegoMemoria({ W, H }) {
  const c = $('#mjc'); c.width = c.height = 1;
  const dom = $('#mjdom');
  const ids = [...COMIDAS_IDS].sort(() => Math.random() - 0.5).slice(0, 6);
  const cartas = [...ids, ...ids].sort(() => Math.random() - 0.5);
  dom.innerHTML = `<div class="mem">${cartas.map((id, i) => `<button class="carta" data-i="${i}"><span class="dorso">${ic('huella')}</span><span class="cara">${ic(id)}</span></button>`).join('')}</div>`;
  const els = $$('.carta', dom);
  let abiertas = [], aciertos = 0, fallos = 0, bloq = false, t0 = performance.now(), fin = false, cortar = false;
  window.__mj = { cartas, els, get aciertos() { return aciertos; } };
  const iv = setInterval(() => mjHud(`${aciertos}/6`, Math.floor((performance.now() - t0) / 1000) + ' s', `Errores: ${fallos}`), 300);
  mjHud('0/6', '0 s', 'Errores: 0');
  $('#mjx').onclick = () => { cortar = true; };
  await new Promise((res) => {
    els.forEach((el) => { el.onclick = async () => {
      if (bloq || el.classList.contains('abierta') || el.classList.contains('hecha')) return;
      el.classList.add('abierta'); sfx('toque'); abiertas.push(el);
      if (abiertas.length === 2) {
        bloq = true;
        const [a, b] = abiertas;
        if (cartas[+a.dataset.i] === cartas[+b.dataset.i]) { await wait(250); a.classList.add('hecha'); b.classList.add('hecha'); aciertos++; sfx('moneda'); confeti(cont.clientWidth / 2, cont.clientHeight / 2, 8, 0.6); if (aciertos === 6) { fin = true; res(); } }
        else { fallos++; await wait(750); a.classList.remove('abierta'); b.classList.remove('abierta'); sfx('boton'); }
        abiertas = []; bloq = false;
      }
    }; });
    const chk = setInterval(() => { if (cortar) { clearInterval(chk); res(); } }, 200);
  });
  clearInterval(iv);
  const seg = Math.round((performance.now() - t0) / 1000);
  const plata = fin ? Math.max(15, 60 + Math.max(0, 40 - seg) - fallos * 3) : aciertos * 5;
  const score = fin ? Math.max(1, 200 - seg * 2 - fallos * 6) : aciertos * 10;
  dom.innerHTML = '';
  return { score, plata, detalle: fin ? `Las encontraste todas en <b>${seg} s</b> con ${fallos} ${fallos === 1 ? 'error' : 'errores'}` : `Encontraste ${aciertos} de 6 parejas`, titulo: fin ? '¡Memoria de elefante!' : '¡Casi!' };
}
/* ====================== álbum ====================== */
// Catálogo de los 16: el tuyo resaltado, los demás en silueta "???". Cada usuario tiene un solo JBuddy.
const estrellasHtml = (f) => [1, 2, 3].map((i) => ic(i <= f ? 'estrella' : 'estrellaVacia')).join('');
function pintarAlbum() {
  const p = $('#p-album'), sc = p.scrollTop, e = entrada();
  let h = `<div class="cab"><h2>${ic('album')}Álbum</h2><div class="chip mini"><b>1/16</b></div></div><p class="sub">Los 16 JBuddys. A vos te tocó uno.</p><div class="agrid">`;
  h += MASCOTAS.map((m) => {
    if (!e || e.id !== m.id) return `<div class="slot vacio"><div class="foto">${ic('silueta')}</div><span class="nom">???</span><span class="niv">Sin descubrir</span></div>`;
    const f = fotos[e.id + '_' + e.fase]; if (!f) pedirFoto(e.id, e.fase);
    return `<div class="slot activo" data-act="verPet" data-id="${e.id}"><span class="corona">Tu JBuddy</span><div class="foto">${f ? `<img src="${f}" alt="${esc(e.nombre)}">` : `<span class="letra">${esc(e.nombre[0])}</span>`}</div><span class="nom">${esc(e.nombre)}</span><span class="niv">Nv ${nivelActual()} <span class="estrellas">${estrellasHtml(e.fase)}</span></span></div>`;
  }).join('') + '</div>';
  p.innerHTML = h; p.scrollTop = sc;
}
async function verPet() {
  const e = entrada(); if (!e) return;
  const f = fotos[e.id + '_' + e.fase];
  const suma = sumaHab(S.habilidades);
  const r = await modal(`<div class="grande" style="width:130px;height:130px">${f ? `<img src="${f}" style="width:100%;height:100%;object-fit:contain">` : ''}</div><h3>${esc(mascota(e.id).nombre)}</h3><p>Nv ${nivelDeSuma(suma)} · Fase ${e.fase} de 3<br><span style="display:inline-flex;gap:3px;margin-top:6px">${estrellasHtml(e.fase).replace(/<svg/g, '<svg style="width:26px;height:26px"')}</span></p><input id="inNombre" maxlength="14" value="${esc(e.nombre)}" aria-label="Nombre">`,
    [{ t: 'Guardar nombre', cls: 'menta' }, { t: 'Cerrar', cls: 'gris' }], { cerrarFuera: true });
  if (r.i === 0) { const nom = (r.valor || '').trim().slice(0, 14); if (nom) e.nombre = nom; cambio(); pintarHUD(); pintarAlbum(); }
}
/* ====================== ajustes ====================== */
let creditos = null;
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
  h += `<div class="card">${fila('musica', '#ffe0f0', '#e0629d', 'Música', 'La de la casa de tu JBuddy', 'tMusica', S.ajustes.musica)}${fila('altavoz', '#dcf1ff', '#4ba8e6', 'Sonidos', 'Efectos y voces divertidas', 'tSonido', S.ajustes.sonido)}</div>`;
  h += `<div class="card"><b style="font:800 20px var(--f-titulo)">Vincular con JXMod</b><div class="codigo" id="codigoJX"></div><div style="text-align:center"><button class="btn cielo chico" data-act="copiar">${ic('copiar')}Copiar código</button></div>
    <p class="pasos"><b>Abrí JXMod</b>, entrá a <b>JBuddys</b> y poné este código. Así tu JBuddy te sigue a todos lados.<br><span id="codigoNota" style="color:var(--rosa-d)"></span></p></div>`;
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#e6dcff;color:#8f76e0">${ic('repetir')}</div><div class="tx">Ver la intro otra vez<small>Manga y cinemática, sin cambiar tu JBuddy</small></div><button class="btn lila chico" data-act="intro">Ver</button></div><div class="fila"><div class="ic" style="background:#dcf1ff;color:#4ba8e6">${ic('album')}</div><div class="tx">Ver todos los JBuddys<small>Los 16 en sus 3 fases, probá sus animaciones</small></div><button class="btn cielo chico" data-act="visor">Abrir</button></div></div>`;
  h += `<div class="card"><b style="font:800 20px var(--f-titulo)">Créditos</b><div class="creditos" id="creditos" style="margin-top:6px">Cargando...</div></div>`;
  h += `<p style="text-align:center;font-size:12px;color:var(--tinta2);margin:14px 0 4px">JBuddys v2</p>`;
  p.innerHTML = h; p.scrollTop = sc;
  pintarCodigo(); pintarCreditos();
}
async function pintarCreditos() {
  const el = $('#creditos'); if (!el) return;
  if (creditos === null) { try { const r = await fetch('CREDITOS.md'); creditos = r.ok ? await r.text() : ''; } catch { creditos = ''; } if (!creditos) creditos = '- Música: Kevin MacLeod (incompetech.com), licencia Creative Commons Attribution 4.0 (http://creativecommons.org/licenses/by/4.0/).'; }
  const limpio = creditos.replace(/^#.*$/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*|`/g, '').replace(/\n\s{2,}/g, ' ');
  const items = limpio.split(/\n\s*-\s+/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
  el.innerHTML = items.map((s) => `<p>${esc(s)}</p>`).join('');
}
const ajusteAcc = {
  tMusica: () => { S.ajustes.musica = !S.ajustes.musica; actualizarMusica(); cambio(); pintarAjustes(); },
  tSonido: () => { S.ajustes.sonido = !S.ajustes.sonido; cambio(); pintarAjustes(); sfx('toque'); },
  copiar: async (d, b) => {
    const c = S.cuenta.codigo; if (!c) { toast('Todavía no hay código, falta conexión', true); asegurarCuenta(); return; }
    let ok = false;
    try { await navigator.clipboard.writeText(c); ok = true; } catch { try { const t = document.createElement('textarea'); t.value = c; t.style.position = 'fixed'; t.style.opacity = 0; document.body.appendChild(t); t.select(); ok = document.execCommand('copy'); t.remove(); } catch { /* nada */ } }
    toast(ok ? 'Código copiado' : 'No pude copiar, anotalo a mano', !ok); if (ok) sfx('moneda');
  },
  intro: async () => { const e = entrada(); if (!e) return; const m = mascota(e.id); irTab('casa'); await cinematica({ ...m, nombre: e.nombre, fases: [m.fases[e.fase - 1], ...m.fases] }, false); encuadrar(); },
  visor: () => abrirVisor(),
};
for (const [id, tabla] of [['p-tareas', tareaAcc], ['p-tienda', tiendaAcc], ['p-juegos', juegosAcc], ['p-habs', habAcc], ['p-regalos', regaloAcc], ['p-album', { verPet: () => verPet() }], ['p-ajustes', ajusteAcc]]) {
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
  tx.textContent = `¡Salió ${m.nombre}!`; sfx('nivel'); lluviaConfeti(40);
  await new Promise((r) => { const b = document.createElement('button'); b.className = 'btn'; b.style.marginTop = '20px'; b.textContent = 'Seguir'; b.onclick = r; $('.toques', c).replaceWith(b); });
  c.style.background = '';
}
async function cinematica(m, soloHuevo) {
  if (TEST && !Q.get('cine')) return;
  cineActivo = true; pausaMusica = true; actualizarMusica();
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
async function nuevoHuevo(m) { // tu único JBuddy: sale al azar del huevo (fase 1)
  S.mascota = { id: m.id, nombre: m.nombre, fase: 1 }; S.habilidades = HAB0(); cambio();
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
function animarPet(dt, t) {
  const pet = P, st = S.stats, dorm = !!st.dormido;
  pet.mixer.update(dt); animarIdle(pet, dt, t, dorm);
  pet.sqv += (-pet.sq * 230 - pet.sqv * 10) * dt; pet.sq += pet.sqv * dt;
  if (pet.jy > 0 || pet.jv > 0) { pet.jv -= 22 * dt; pet.jy += pet.jv * dt; if (pet.jy <= 0) { pet.jy = 0; pet.jv = 0; } }
  pet.root.position.y = pet.jy;
  pet.wig *= 1 - Math.min(1, dt * 3.5);
  const bajo = st.energia < 20 || st.hambre < 15;
  const ritmo = dorm ? 1.1 : bajo ? 1.3 : 2.1, amp = dorm ? 0.024 : bajo ? 0.007 : 0.014;
  const s = Math.sin(t * ritmo) * amp, acto = !!pet.act;
  pet.bob.scale.set(1 - s * 0.5 + pet.sq * 0.1, 1 + s - pet.sq * 0.14, 1 - s * 0.5 + pet.sq * 0.1);
  pet.lean = (pet.lean || 0) + ((dorm ? 0.2 : bajo ? 0.06 : 0) - (pet.lean || 0)) * Math.min(1, dt * 2);
  pet.bob.rotation.z = pet.lean + (acto ? 0 : Math.sin(t * 0.9) * 0.012);
  pet.bob.rotation.y = Math.sin(t * 34) * pet.wig;
  if (pet.spin) pet.root.rotation.y += pet.spin * dt;
  else if (!bloqueo) { const ob = enMitad ? Math.sin(t * 0.8) * 0.55 : 0; pet.root.rotation.y += (ob - pet.root.rotation.y) * Math.min(1, dt * 3); }
  animarAdornos(pet, t);
  if (!acto) {
    if (pet.blinkOn > 0) pet.blinkOn -= dt; else { pet.blink -= dt; if (pet.blink <= 0) { pet.blink = rnd(2.2, 4.5); pet.blinkOn = 0.14; } }
    if (pet.ojos) pet.ojos.scale.setScalar(dorm || pet.blinkOn > 0 ? 1 : 0);
    if (pet.boca) pet.boca.scale.setScalar(pet.abrir ? 1 : 0);
  }
  sombraPet.position.set(pet.root.position.x, 0.06, pet.root.position.z);
  const k = 1 - clamp(pet.jy / 1.2, 0, 0.6);
  sombraPet.scale.set(pet.ancho * 1.25 * k * pet.root.scale.x, pet.ancho * 1.05 * k * pet.root.scale.x, 1);
}
let tPrev = performance.now(), tSeg = 0;
function bucle(now) {
  requestAnimationFrame(bucle);
  const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
  if (document.hidden || !S) return;
  tSeg += dt;
  fxUpdate(dt);
  const casa = (tabActual === 'casa' || enMitad) && !cineActivo && !minijugando;
  animarMonedas(dt);
  if (!casa || !P) { fxDraw(); return; }
  if (Math.abs(luzObj - luz) > 0.003) { luz += (luzObj - luz) * Math.min(1, dt * 2.5); aplicarLuz(luz); }
  animarPet(dt, tSeg); animarNavidad(dt, tSeg);
  actualizarRect(P);
  posBurbuja();
  const hojas = decoObjs.planta.getObjectByName('hojas'); if (hojas.parent.visible) hojas.rotation.z = Math.sin(tSeg * 1.3) * 0.03;
  if (brillo.visible) brillo.position.x = P.root.position.x;
  const dorm = S.stats.dormido;
  if (dorm) { zzzT -= dt; if (zzzT <= 0) { zzzT = 1.3; zzz(P.rect.cx + P.rect.w * 0.15, P.rect.y0 + P.rect.h * 0.22); } }
  else if (!ocupado() && !modo && !bloqueo && !cineActivo) {
    idleT -= dt;
    if (idleT <= 0) { idleT = rnd(9, 17); const q = Math.random(); if (q < 0.4) reproducir('saludar', { dur: 2.2 }); else if (q < 0.75) { P.jv = 4.2; P.jy = 0.001; P.sqv = 3; } else P.wig = 0.08; }
  }
  renderer.render(scene, camera);
  fxDraw();
}

// toques sobre la mascota
canvas.addEventListener('pointerdown', (ev) => {
  if (bloqueo || !S || !P) return;
  const [x, y] = rel(ev);
  if (S.stats.dormido) { despertar(); return; }
  if (modo || !sobrePet(x, y, 0)) return;
  if (Math.random() < 0.3) { P.jv = 3.6; P.jy = 0.001; }
  tocarPet(x, y);
});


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
  const a = $('#vCont'); if (a) a.textContent = m.tipo === 'humanoide' ? 'Humanoide' : m.tipo === 'cubos' ? 'De cubos' : 'Objeto';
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
const ocultarSplash = () => $('#splash').classList.add('fuera');
async function main() {
  construirUI(); ajustarFx(); encuadrar();
  S = TEST ? sembrar() : cargarLocal();
  if (!S) { const r = await restaurarDelServidor(); if (r) { S = r; guardar(); } }
  if (!S) S = estadoNuevo();
  S.stats.t = S.stats.t || Date.now();
  animarMonedas(0, true);
  aplicarDeco(); luzObj = luz = S.stats.dormido ? 0 : 1; aplicarLuz(luz);
  if (S.stats.dormido) { $('#noche').classList.add('on'); $('#despertar').classList.add('on'); }
  tickStats(); asegurarTareas();
  irTab('casa', true); pintarHUD();
  requestAnimationFrame(bucle);
  setInterval(() => { tickStats(); pintarHUD(); cartelesNecesidad(); }, 1000);
  setInterval(() => { guardar(); if (S.tareas.dia !== hoyStr() && asegurarTareas()) { pintarHUD(); if (tabActual === 'tareas') pintarTareas(); } }, 15000);
  setInterval(bajarServidor, 60000);
  addEventListener('pagehide', guardar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); else { tickStats(); asegurarTareas(); pintarHUD(); bajarServidor(); } });
  asegurarCuenta().then(() => bajarServidor());
  if (!S.mascota) { ocultarSplash(); await nuevoHuevo(pick(MASCOTAS)); }
  else { try { await cargarPet(S.mascota.id, S.mascota.fase); } catch (e) { console.error(e); toast('No pude cargar a tu JBuddy. Revisá la conexión.', true); } ocultarSplash(); setTimeout(() => P && S.stats.energia > 0 && !S.stats.dormido && reproducir('saludar', { dur: 2.4 }), 700); }
  if (P) pedirFoto(S.mascota.id, S.mascota.fase);
}
if (TEST || Q.get('dbg')) window.__jb = {
  get S() { return S; }, get P() { return P; }, subirHab, irTab, jugar, alimentar, iniciarBano, enjuagar, dormir, despertar, evolucion, cinematica, decir, nuevoHuevo, comprarAd: (id) => tiendaAcc.comprarAd({ id }), equipar, desequipar, jugarMini,
  pedirFoto, repetirVoz, evento, asegurarTareas, pintarHUD, cargarPet, confeti, reclamar, anim, cola: colaEv, sfx, aplicarDeco, aplicarLuz, tickStats, abrirRegalo, bajarServidor, ADORNOS, refrescarAdornos,
  clips: () => Object.keys(P.clips), get cam() { return camera; }, get scene() { return scene; }, get rect() { return P && P.rect; }, esp: espuma, asegurarCuenta, get mj() { return window.__mj; },
  subirYa: async () => { syncPend = true; await subir(); },
};
main().catch((e) => { console.error(e); const t = document.createElement('div'); t.className = 'toast mal'; t.textContent = 'Algo salió mal al arrancar: ' + e.message; $('#toasts').appendChild(t); ocultarSplash(); });
