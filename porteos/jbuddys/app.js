// JBuddys: la mascota virtual. app.js (módulo ES). Parte 1: utilidades, estado, sincronización, audio, íconos.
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
const XP_NIVEL = (n) => 30 + 15 * n; // xp para pasar del nivel n al n+1
const NIVEL_FASE2 = 5, NIVEL_FASE3 = 12;
const faseParaNivel = (n) => (n >= NIVEL_FASE3 ? 3 : n >= NIVEL_FASE2 ? 2 : 1);
const hoyStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const ayerStr = () => { const d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin espacio o bloqueado */ } };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch { /* nada */ } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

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
  pared: (c) => S2(`<rect x="3" y="4" width="26" height="24" rx="6" fill="${c}" stroke="rgba(0,0,0,.12)" stroke-width="2"/><g stroke="#fff" stroke-width="2.4" opacity=".55"><path d="M10 6v20M16 6v20M22 6v20"/></g><circle cx="9" cy="9" r="2" fill="#fff" opacity=".7"/>`),
};
ICON.manzana = ICON.hambre;
const ic = (n, cls = '') => (ICON[n] || '').replace('<svg', cls ? `<svg class="${cls}"` : '<svg');
const HUEVO_SVG = `<svg class="hv" viewBox="0 0 90 100" aria-hidden="true"><defs><linearGradient id="gh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffd0e6"/></linearGradient></defs><path d="M45 5C22 5 7 44 7 64c0 20 16 32 38 32s38-12 38-32C83 44 68 5 45 5z" fill="url(#gh)" stroke="#e0629d" stroke-width="3"/><circle cx="30" cy="62" r="8" fill="#8ad3ff"/><circle cx="58" cy="72" r="9" fill="#c4b0ff"/><circle cx="52" cy="40" r="6" fill="#ff9ec9"/><circle cx="26" cy="40" r="4" fill="#ffe27a"/><path d="M24 30c3-8 8-14 14-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></svg>`;

/* ====================== estado y persistencia ====================== */
const estadoNuevo = () => ({
  v: 1, creado: Date.now(), mascotas: [], activa: null, monedas: 100,
  stats: { hambre: 80, alegria: 80, energia: 90, limpieza: 90, t: Date.now(), dormido: false },
  deco: { pared: 'rosa', tengo: ['pared_rosa'], off: [] },
  comidas: {},
  misiones: { dia: '', lista: [], racha: 0, ultimoDia: '' },
  ajustes: { musica: true, sonido: true },
  cuenta: { codigo: '', token: '' },
});
function normalizar(o) {
  const b = estadoNuevo();
  if (!o || o.v !== 1 || !Array.isArray(o.mascotas)) return null;
  const s = { ...b, ...o };
  s.stats = { ...b.stats, ...(o.stats || {}) };
  s.deco = { ...b.deco, ...(o.deco || {}) };
  s.misiones = { ...b.misiones, ...(o.misiones || {}) };
  s.ajustes = { ...b.ajustes, ...(o.ajustes || {}) };
  s.cuenta = { ...b.cuenta, ...(o.cuenta || {}) };
  s.comidas = o.comidas || {};
  s.mascotas = o.mascotas.filter((m) => mascota(m.id)).map((m) => ({ id: m.id, fase: clamp(m.fase | 0 || 1, 1, 3), nombre: String(m.nombre || mascota(m.id).nombre).slice(0, 16), nivel: Math.max(1, m.nivel | 0 || 1), xp: Math.max(0, m.xp | 0), nacio: m.nacio || Date.now() }));
  if (!s.mascotas.find((m) => m.id === s.activa)) s.activa = s.mascotas[0] ? s.mascotas[0].id : null;
  return s;
}
let S = null;
function cargarLocal() {
  const raw = lsGet(KEY);
  if (!raw) return null;
  try { return normalizar(JSON.parse(raw)); } catch { return null; }
}
let guardarT = 0;
function guardar() {
  if (!S) return;
  S.stats.t = S.stats.t || Date.now();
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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
scene.background = new THREE.Color('#ffd9ea');
const camera = new THREE.PerspectiveCamera(38, 9 / 16, 0.1, 60);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xfff4fa, 0xffd2b8, 1.05);
const sol = new THREE.DirectionalLight(0xffffff, 1.5);
sol.position.set(1.8, 4.2, 4.5);
const luzLampara = new THREE.PointLight(0xffc27a, 0, 5, 1.6);
scene.add(hemi, sol, luzLampara);

const GRAD = (() => { const d = new Uint8Array([70, 150, 215, 255]); const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const T = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra });
const lienzo = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

const PAREDES = {
  rosa: { n: 'Rosa chicle', a: '#ffc2dd', b: '#ffd4e8', z: '#ff9ec9', precio: 0 },
  menta: { n: 'Menta', a: '#b4efd6', b: '#c9f6e4', z: '#85dcb8', precio: 40 },
  cielo: { n: 'Cielo', a: '#bde0ff', b: '#d3ecff', z: '#8ac4f5', precio: 40 },
  limon: { n: 'Limón', a: '#fff0a6', b: '#fff7c8', z: '#ffe27a', precio: 40 },
  lavanda: { n: 'Lavanda', a: '#d9caff', b: '#e8defe', z: '#bda8f5', precio: 60 },
};
function texPared(id) {
  const p = PAREDES[id] || PAREDES.rosa;
  return lienzo(1024, 640, (g, w, h) => {
    g.fillStyle = p.a; g.fillRect(0, 0, w, h);
    g.fillStyle = p.b; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h);
    g.fillStyle = 'rgba(255,255,255,.45)';
    for (let y = 50; y < h * 0.66; y += 90) for (let x = (y / 90 % 2) * 64 + 32; x < w; x += 128) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    const yb = h * 0.7;
    g.fillStyle = p.z; g.fillRect(0, yb, w, h - yb);
    g.fillStyle = 'rgba(255,255,255,.28)'; for (let x = 0; x < w; x += 64) g.fillRect(x, yb + 14, 3, h - yb);
    g.fillStyle = '#fff'; g.fillRect(0, yb - 7, w, 14);
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, yb + 7, w, 5);
  });
}
const texPiso = lienzo(1024, 900, (g, w, h) => {
  const cols = ['#f7d3a8', '#f2c796', '#f9dcb6', '#efc08c'];
  const ph = h / 9;
  for (let r = 0; r < 9; r++) {
    let x = -((r * 173) % 260);
    while (x < w) { const L = 240 + ((r * 97 + x) % 90); g.fillStyle = cols[(r + Math.floor(x / 250) + r * 2) % 4]; g.fillRect(x, r * ph, L - 3, ph - 3); x += L; }
  }
  g.fillStyle = 'rgba(255,255,255,.12)'; for (let r = 0; r < 9; r++) g.fillRect(0, r * ph, w, 4);
});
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
const matPared = new THREE.MeshBasicMaterial({ map: texPared('rosa') });
const pared = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), matPared);
pared.position.set(0, 2.8, -1.9);
cuarto.add(pared);
const pisoM = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), new THREE.MeshToonMaterial({ map: texPiso, gradientMap: GRAD }));
pisoM.rotation.x = -Math.PI / 2; pisoM.position.set(0, 0, 2.1);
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
  const pl = new THREE.Group(); pl.position.set(1.0, 0, -1.25);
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
  const d = S.deco;
  matPared.map = texPared(d.pared);
  matPared.needsUpdate = true;
  for (const k in DECO) decoObjs[k].visible = d.tengo.includes(k) && !d.off.includes(k);
  luzLampara.position.set(-1.0, 1.4, -0.9);
}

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
  const m = gltf.scene;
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
  escalarPet(pet);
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

let topUI = 130, botUI = 200;
function encuadrar() {
  const w = cont.clientWidth, h = cont.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const dock = $('#dock'), hud = $('#hud');
  botUI = h - dock.offsetTop + 8;
  topUI = hud.offsetHeight + 4;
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
  scene.background.set(f > 0.6 ? '#ffd9ea' : '#2a2150');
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
async function sacarFoto(id, fase) {
  const e = mascota(id);
  const g = await loader.loadAsync(e.fases[fase - 1]);
  const m = g.scene; m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m, true);
  const sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  m.position.sub(c);
  fotoScene.add(m);
  const R = Math.max(sz.y, sz.x * 1.05) * 0.56;
  fotoCam.position.set(0, 0, R / Math.tan(14 * Math.PI / 180));
  fotoCam.lookAt(0, 0, 0);
  const rt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  renderer.setRenderTarget(fotoRT); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(fotoScene, fotoCam);
  const px = new Uint8Array(256 * 256 * 4);
  renderer.readRenderTargetPixels(fotoRT, 0, 0, 256, 256, px);
  renderer.setRenderTarget(rt); renderer.setClearColor(cc, ca);
  fotoScene.remove(m); liberar(m);
  const c1 = document.createElement('canvas'); c1.width = c1.height = 256;
  const id1 = new ImageData(new Uint8ClampedArray(px), 256, 256);
  const c0 = document.createElement('canvas'); c0.width = c0.height = 256; c0.getContext('2d').putImageData(id1, 0, 0);
  const g1 = c1.getContext('2d'); g1.translate(0, 256); g1.scale(1, -1); g1.drawImage(c0, 0, 0);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 176; c2.getContext('2d').drawImage(c1, 0, 0, 176, 176);
  return c2.toDataURL('image/webp', 0.85);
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

/* ====================== efectos 2D (confeti, burbujas, migas, zzz...) ====================== */
const fx = $('#fx'), fctx = fx.getContext('2d');
let fdpr = 1;
function ajustarFx() { fdpr = Math.min(window.devicePixelRatio || 1, 1.5); fx.width = Math.round(cont.clientWidth * fdpr); fx.height = Math.round(cont.clientHeight * fdpr); }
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
function volar(x, y, n = 6) {
  const r = $('#chipMon').getBoundingClientRect(), c = cont.getBoundingClientRect();
  const tx = r.left - c.left + 24, ty = r.top - c.top + 22;
  for (let i = 0; i < n; i++) push({ k: 'vuelo', x, y, x0: x, y0: y, tx, ty, t: -i * 0.07, dur: 0.85, cx: rnd(-90, 90), cy: rnd(-120, -40), life: 5, max: 5 });
}
const espuma = []; let espumaA = 1;
function dibujarCorazon(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); g.fill(); }
function dibujarEstrella(g, x, y, s, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.3 : s; const a = (i / 8) * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.restore(); }
function fxUpdate(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    if (p.k === 'vuelo') { p.t += dt; if (p.t >= p.dur) { parts.splice(i, 1); const ch = $('#chipMon'); ch.classList.remove('rebota'); void ch.offsetWidth; ch.classList.add('rebota'); sfx('moneda'); } else if (p.t > 0) { const u = p.t / p.dur, e = u * u * (3 - 2 * u); p.x = lerp(p.x0, p.tx, e) + p.cx * Math.sin(u * Math.PI); p.y = lerp(p.y0, p.ty, e) + p.cy * Math.sin(u * Math.PI); } continue; }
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
    if (p.k === 'vuelo') { if (p.t <= 0) continue; g.fillStyle = '#ffc933'; g.strokeStyle = '#e39a0b'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(p.x - 2, p.y - 2, 3, 0, 7); g.fill(); continue; }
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

/* ====================== interfaz: utilidades ====================== */
let tabActual = 'casa', bloqueo = false, cineActivo = false;
const rel = (ev) => { const r = cont.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
function toast(txt, mal = false) {
  const t = document.createElement('div'); t.className = 'toast' + (mal ? ' mal' : ''); t.textContent = txt;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3500);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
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
const ACCIONES = [['comer', 'Comer', 'comer'], ['jugar', 'Jugar', 'jugar'], ['banar', 'Bañar', 'banar'], ['dormir', 'Dormir', 'dormir'], ['hablar', 'Hablar', 'mic']];
const TABS = [['casa', 'Casa', 'casa'], ['misiones', 'Misiones', 'misiones'], ['tienda', 'Tienda', 'tienda'], ['album', 'Álbum', 'album'], ['ajustes', 'Ajustes', 'ajustes']];
function construirUI() {
  $('#icoMon').innerHTML = ic('moneda');
  $('#splashHuevo').innerHTML = HUEVO_SVG;
  $('#stats').innerHTML = STATS.map(([k, n]) => `<div class="st" data-k="${k}" title="${n}"><span class="ico">${ic(k)}</span><span class="bar"><i></i></span></div>`).join('');
  $('#dock').innerHTML = ACCIONES.map(([k, n, i]) => `<button class="acc" data-a="${k}" aria-label="${n}"><span class="bola">${ic(i)}${k === 'hablar' ? '<svg id="anillo" viewBox="0 0 70 70"><circle cx="35" cy="35" r="33"/></svg>' : ''}</span><span class="t">${n}</span></button>`).join('');
  $('#tabs').innerHTML = TABS.map(([k, n, i]) => `<button class="tab" data-t="${k}">${ic(i)}<span>${n}</span><i class="punto"></i></button>`).join('');
  $$('#tabs .tab').forEach((b) => b.addEventListener('click', () => { sfx('boton'); irTab(b.dataset.t); }));
  $('#chipPet').addEventListener('click', () => { sfx('boton'); irTab('album'); });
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
let monMostrada = 0;
function pintarHUD() {
  if (!S) return;
  const e = entrada();
  if (e) {
    $('#petNombre').textContent = e.nombre;
    $('#lvl').textContent = e.nivel;
    $('#xpFill').style.width = (clamp(e.xp / XP_NIVEL(e.nivel), 0, 1) * 100).toFixed(1) + '%';
  }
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
  bd.querySelector('.bola').innerHTML = ic(S.stats.dormido ? 'sol' : 'dormir');
  const pm = S.misiones.lista.some((m) => m.progreso >= m.meta && !m.reclamada);
  $('#tabs .tab[data-t=misiones] .punto').classList.toggle('on', pm);
}
function irTab(t, forzar = false) {
  if (bloqueo && !forzar) return;
  if (t !== 'casa') { cancelarModo(); }
  tabActual = t;
  $$('#tabs .tab').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  for (const k of ['misiones', 'tienda', 'album', 'ajustes']) {
    const p = $('#p-' + k); const on = k === t;
    if (on) { ({ misiones: pintarMisiones, tienda: pintarTienda, album: pintarAlbum, ajustes: pintarAjustes })[k](); p.scrollTop = 0; }
    p.classList.toggle('on', on); p.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  $('#hud').style.opacity = t === 'casa' ? 1 : 0;
  $('#hud').style.pointerEvents = t === 'casa' ? '' : 'none';
}

/* ====================== lógica del juego ====================== */
const entrada = () => (S ? S.mascotas.find((m) => m.id === S.activa) : null);
const tengo = (id) => S.mascotas.some((m) => m.id === id);
const COMIDAS = {
  manzana: { n: 'Manzana', ef: { hambre: 18 }, xp: 4, gratis: true },
  galleta: { n: 'Galletita', ef: { hambre: 12, alegria: 6 }, xp: 4, gratis: true },
  pizza: { n: 'Pizza', ef: { hambre: 34, alegria: 8 }, xp: 7, precio: 30, pack: 3, d: 'Llena un montón' },
  helado: { n: 'Helado', ef: { alegria: 26, hambre: 10 }, xp: 7, precio: 30, pack: 3, d: 'Pura alegría' },
  torta: { n: 'Torta', ef: { hambre: 30, alegria: 30 }, xp: 10, precio: 50, pack: 2, d: 'Fiesta en la boca' },
  batido: { n: 'Batido', ef: { energia: 30, hambre: 14 }, xp: 7, precio: 36, pack: 3, d: 'Recarga la energía' },
};
const EF_TXT = { hambre: 'Hambre', alegria: 'Alegría', energia: 'Energía', limpieza: 'Limpieza' };
const addStat = (k, v) => { S.stats[k] = clamp(S.stats[k] + v, 0, 100); };

// --- paso del tiempo (también con la app cerrada) ---
const TASA_H = { hambre: 9, alegria: 7, energia: 5, limpieza: 6 }; // puntos por hora
function tickStats() {
  if (!S) return;
  const now = Date.now(), st = S.stats;
  if (!S.mascotas.length) { st.t = now; return; }
  let dt = (now - st.t) / 1000;
  st.t = now;
  if (dt <= 0) return;
  dt = Math.min(dt, 3 * 86400);
  const fuera = dt > 120, piso = fuera ? 10 : 0, dorm = !!st.dormido, f = dorm ? 0.4 : 1;
  const dec = (k, extra = 1) => { const v = st[k]; if (v <= piso) return; st[k] = Math.max(piso, v - (TASA_H[k] / 3600) * dt * f * extra); };
  dec('hambre'); dec('limpieza'); dec('alegria', st.hambre < 15 ? 2 : 1);
  if (dorm) { st.energia = Math.min(100, st.energia + (fuera ? 0.02 : decoOn('cama') ? 0.22 : 0.15) * dt); if (st.energia >= 100) despertar(true); }
  else dec('energia');
  actualizarMisionesNivel();
}
const decoOn = (k) => S.deco.tengo.includes(k) && !S.deco.off.includes(k);
let ultimoCartel = 0;
function cartelesNecesidad() {
  if (!P || tabActual !== 'casa' || S.stats.dormido || bloqueo || modo || ocupado()) return;
  if (performance.now() - ultimoCartel < 45000 || performance.now() - burbujaUlt < 6000) return;
  const st = S.stats;
  const peor = [['hambre', 'Tengo hambre...'], ['limpieza', 'Necesito un baño'], ['energia', 'Tengo sueño...'], ['alegria', 'Estoy aburrido']].filter(([k]) => st[k] < 22).sort((a, b) => st[a[0]] - st[b[0]])[0];
  if (peor) { decir(peor[1], 3500); ultimoCartel = performance.now(); }
}

// --- xp, niveles, evolución ---
const colaEv = []; let procesando = false;
function ganarXp(n) {
  const e = entrada(); if (!e || !n) return;
  e.xp += n;
  let subio = false;
  while (e.xp >= XP_NIVEL(e.nivel)) {
    e.xp -= XP_NIVEL(e.nivel); e.nivel++; subio = true;
    const rec = 10 + 5 * e.nivel; S.monedas += rec;
    colaEv.push({ t: 'nivel', nivel: e.nivel, rec });
  }
  if (subio) { const fd = faseParaNivel(e.nivel); if (fd > e.fase) colaEv.push({ t: 'evo', fase: fd }); }
  cambio(); pintarHUD();
  if (subio) procesarCola();
}
async function procesarCola() {
  if (procesando) return;
  procesando = true;
  try {
    while (colaEv.length) {
      const ev = colaEv.shift();
      if (ev.t === 'nivel') {
        sfx('nivel'); lluviaConfeti(60);
        const e = entrada();
        await modal(`<div class="estrella-grande">${ic('estrella')}</div><h3>¡Nivel ${ev.nivel}!</h3><p>${esc(e.nombre)} está creciendo</p><div class="recompensa">${ic('moneda')} +${ev.rec}</div>`, [{ t: '¡Genial!', cls: '' }]);
      } else if (ev.t === 'evo') await evolucion(ev.fase);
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
  const ids = Object.keys(COMIDAS).filter((k) => COMIDAS[k].gratis || (S.comidas[k] | 0) > 0);
  $('#bandeja').innerHTML = `<div class="ayuda">Arrastrá la comida hasta la boca</div>` + ids.map((k) => `<div class="comida" data-id="${k}">${ic(k)}<small>${COMIDAS[k].n}</small>${COMIDAS[k].gratis ? '' : `<span class="n">${S.comidas[k]}</span>`}</div>`).join('') +
    `<div class="comida" data-id="_tienda" style="opacity:.8">${ic('tienda').replace('currentColor', '#c4a3d1')}<small>Más...</small></div>`;
  $$('#bandeja .comida').forEach((el) => el.addEventListener('pointerdown', (e) => {
    if (el.dataset.id === '_tienda') { sfx('boton'); irTab('tienda'); return; }
    iniciarArrastreComida(el.dataset.id, el, e);
  }));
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
  if (!c.gratis && (S.comidas[id] | 0) <= 0) return;
  const soloHambre = Object.keys(c.ef).every((k) => k === 'hambre');
  if (soloHambre && S.stats.hambre >= 97) { decir('¡Estoy lleno!'); sfx('no'); P.wig = 0.12; return; }
  if (!c.gratis) S.comidas[id]--;
  const antes = S.stats.hambre;
  for (const k in c.ef) addStat(k, c.ef[k]);
  sfx('chomp'); pintarBandeja();
  const [bx, by] = bocaPos();
  reproducir('hablar', { dur: 2.2 });
  for (let i = 0; i < 5; i++) setTimeout(() => { const [mx, my] = bocaPos(); migas(mx, my + 8, 4); if (i % 2 === 0) sfx('chomp'); P && (P.sqv = -2.5); }, 250 + i * 380);
  setTimeout(() => { const [mx, my] = bocaPos(); corazones(mx, my - 30, 4); chispas(mx, my - 20, 4, 50); }, 2200);
  evento('comer');
  ganarXp(antes < 90 ? c.xp : 1);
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
  evento('bailar'); ganarXp(8); cambio(); pintarHUD();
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
  evento('banar'); ganarXp(10); cambio(); pintarHUD();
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
  evento('hablar'); addStat('alegria', 10); ganarXp(6); cambio(); pintarHUD();
  await reproducir('hablar', { dur: Math.min(dur + 0.4, 6) });
  clearInterval(iv);
}

/* ====================== misiones ====================== */
const POOL = [
  { id: 'comer3', t: 'Dale de comer 3 veces', meta: 3, ev: 'comer', m: 30, xp: 20, ic: 'hambre', bg: '#ffe5d6' },
  { id: 'banar1', t: 'Bañalo una vez', meta: 1, ev: 'banar', m: 25, xp: 20, ic: 'limpieza', bg: '#dcf1ff' },
  { id: 'bailar2', t: 'Hacelo bailar 2 veces', meta: 2, ev: 'bailar', m: 30, xp: 25, ic: 'baile', bg: '#ffe0f0' },
  { id: 'hablar1', t: 'Hablale y escuchá cómo te repite', meta: 1, ev: 'hablar', m: 25, xp: 20, ic: 'micColor', bg: '#dcf8ee' },
  { id: 'alegria80', t: 'Llegá a 80 de alegría', meta: 80, nivel: 'alegria', m: 35, xp: 25, ic: 'alegria', bg: '#fff3c4' },
  { id: 'jxmod', t: 'Usá tu JBuddy en JXMod', meta: 1, manual: 'jxmod', m: 50, xp: 40, ic: 'huella', bg: '#ffe0f0' },
  { id: 'discord', t: 'Sumate al Discord', meta: 1, manual: 'discord', m: 40, xp: 30, ic: 'charla', bg: '#e6dcff' },
];
const defM = (id) => POOL.find((p) => p.id === id);
let discordAbierto = false;
function asegurarMisiones() {
  const M = S.misiones, hoy = hoyStr();
  if (M.dia === hoy && M.lista.length === 3) return false;
  const rng = mulberry(hash(hoy));
  const bar = POOL.map((p) => [rng(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const sel = []; let manuales = 0;
  for (const p of bar) { if (p.manual && manuales >= 1) continue; if (p.manual) manuales++; sel.push(p); if (sel.length === 3) break; }
  M.dia = hoy; M.lista = sel.map((p) => ({ id: p.id, progreso: 0, meta: p.meta, reclamada: false }));
  discordAbierto = false;
  cambio(); return true;
}
function evento(tipo, n = 1) {
  let hecho = false;
  S.misiones.lista.forEach((m) => { const d = defM(m.id); if (d && d.ev === tipo && !m.reclamada && m.progreso < m.meta) { m.progreso = Math.min(m.meta, m.progreso + n); if (m.progreso >= m.meta) hecho = true; } });
  if (hecho) { toast('¡Misión completa! Reclamá tu premio'); sfx('moneda'); }
  if (tabActual === 'misiones') pintarMisiones();
}
function actualizarMisionesNivel() {
  if (!S.misiones.lista.length) return;
  let cambioM = false;
  S.misiones.lista.forEach((m) => { const d = defM(m.id); if (d && d.nivel && !m.reclamada) { const v = Math.min(m.meta, Math.round(S.stats[d.nivel])); if (v > m.progreso) { const antes = m.progreso; m.progreso = v; cambioM = true; if (v >= m.meta && antes < m.meta) { toast('¡Misión completa! Reclamá tu premio'); sfx('moneda'); } } } });
  if (cambioM && tabActual === 'misiones') pintarMisiones();
}
function rachaInfo() {
  const M = S.misiones, hoy = hoyStr();
  const viva = M.ultimoDia === hoy || M.ultimoDia === ayerStr();
  const racha = viva ? M.racha : 0;
  const prox = M.ultimoDia === hoy ? M.racha : (M.ultimoDia === ayerStr() ? M.racha + 1 : 1);
  return { racha, hoyHecho: M.ultimoDia === hoy, bonus: 10 * Math.min(prox, 7) };
}
const cab = (ico, titulo, sub) => `<div class="cab"><h2>${ic(ico)}${titulo}</h2><div class="chip monedas mini"><span>${ic('moneda')}</span><b data-mon>${Math.round(monMostrada)}</b></div></div><p class="sub">${sub}</p>`;
function pintarMisiones() {
  const p = $('#p-misiones'), sc = p.scrollTop, M = S.misiones, ri = rachaInfo();
  const pos = ri.racha ? ((ri.racha - 1) % 7) + 1 : 0;
  let h = cab('misiones', 'Misiones', 'Nuevas misiones todos los días');
  h += `<div class="card rosa racha">${ic('flama', 'llama')}<div style="flex:1"><b>${ri.racha ? 'Racha de ' + ri.racha + (ri.racha === 1 ? ' día' : ' días') : 'Empezá tu racha'}</b>
    <div class="dias">${[1, 2, 3, 4, 5, 6, 7].map((i) => `<i class="${i <= pos ? 'ok' : ''}">${i <= pos ? ic('check') : i}</i>`).join('')}</div>
    <small style="display:block;margin-top:6px;color:var(--tinta2)">${ri.hoyHecho ? '¡Hoy ya sumaste! Volvé mañana' : `Reclamá una misión hoy: +${ri.bonus} monedas de bonus`}</small></div></div>`;
  h += M.lista.map((m, i) => {
    const d = defM(m.id); if (!d) return '';
    const listo = m.progreso >= m.meta;
    let boton;
    if (m.reclamada) boton = `<span class="btn chico gris">${ic('check')}</span>`;
    else if (listo) boton = `<button class="btn chico limon brilla" data-act="reclamar" data-i="${i}">Reclamar</button>`;
    else if (d.manual === 'discord') boton = discordAbierto ? `<button class="btn chico menta" data-act="manual" data-i="${i}">Listo</button>` : `<button class="btn chico lila" data-act="discord" data-i="${i}">${ic('enlace')}Unirme</button>`;
    else if (d.manual) boton = `<button class="btn chico menta" data-act="manual" data-i="${i}">Ya lo usé</button>`;
    else boton = `<span style="font:700 14px var(--f-titulo);color:var(--tinta2)">${m.progreso}/${m.meta}</span>`;
    return `<div class="card mision ${listo ? 'hecha' : ''} ${m.reclamada ? 'reclamada' : ''}" data-m="${i}"><div class="ic" style="--bg:${d.bg}">${ic(d.ic)}</div><div class="cuerpo"><div class="txt">${d.t}</div>
      <div class="prog"><i style="width:${clamp(m.progreso / m.meta, 0, 1) * 100}%"></i></div>
      <div class="rec"><span>${ic('moneda')}+${d.m}</span><span>${ic('estrella')}+${d.xp} XP</span></div></div><div class="acc2">${boton}</div></div>`;
  }).join('');
  p.innerHTML = h; p.scrollTop = sc;
  $$('[data-mon]', p).forEach((e) => (e.textContent = Math.round(monMostrada)));
}
async function reclamar(i, el) {
  const m = S.misiones.lista[i]; if (!m || m.reclamada || m.progreso < m.meta) return;
  const d = defM(m.id); m.reclamada = true;
  const card = el.closest('.mision'); const r = card.getBoundingClientRect(), c = cont.getBoundingClientRect();
  card.classList.add('pop'); volar(r.left - c.left + r.width - 50, r.top - c.top + 30, 6); sfx('nivel');
  S.monedas += d.m;
  const M = S.misiones, hoy = hoyStr();
  let extra = '';
  if (M.ultimoDia !== hoy) {
    M.racha = M.ultimoDia === ayerStr() ? M.racha + 1 : 1; M.ultimoDia = hoy;
    const b = 10 * Math.min(M.racha, 7); S.monedas += b; extra = ` Racha de ${M.racha}: +${b} bonus`;
    setTimeout(() => volar(c.width / 2, r.top - c.top, 5), 500);
  }
  if (M.lista.every((x) => x.reclamada)) { S.monedas += 25; extra += ' ¡Todas! +25'; }
  toast(`+${d.m} monedas${extra}`);
  cambio();
  await wait(350); pintarMisiones(); pintarHUD();
  ganarXp(d.xp);
}

/* ====================== tienda ====================== */
let tiendaCat = 'huevo';
const PRECIO_HUEVO = 500;
const precioChip = (n) => `<span class="precio">${ic('moneda')}${n}</span>`;
function pintarTienda() {
  const p = $('#p-tienda'), sc = p.scrollTop;
  let h = cab('tienda', 'Tienda', 'Gastá tus monedas en cosas lindas');
  h += `<div class="pills">${[['huevo', 'Huevo'], ['comida', 'Comidas'], ['deco', 'Decoración']].map(([k, n]) => `<button class="pill ${tiendaCat === k ? 'on' : ''}" data-act="cat" data-v="${k}">${n}</button>`).join('')}</div>`;
  if (tiendaCat === 'huevo') {
    const faltan = MASCOTAS.filter((m) => !tengo(m.id)).length;
    h += `<div class="card huevo">${HUEVO_SVG}<div><h3>Huevo sorpresa</h3><p>${faltan ? `Adentro hay un JBuddy nuevo que todavía no tenés. Te faltan ${faltan}.` : '¡Ya tenés a los 16! Cambialo por monedas.'}</p>
      <button class="btn ${S.monedas >= PRECIO_HUEVO || !faltan ? 'limon' : 'gris'}" data-act="huevo">${faltan ? (S.monedas >= PRECIO_HUEVO ? `Comprar ${precioChip(PRECIO_HUEVO)}` : `Faltan ${PRECIO_HUEVO - S.monedas}`) : 'Canjear +150'}</button></div></div>`;
  } else if (tiendaCat === 'comida') {
    h += '<div class="grid2">' + Object.entries(COMIDAS).map(([k, c]) => {
      if (c.gratis) return `<div class="item"><span class="tag">Gratis</span><div class="dib">${ic(k)}</div><b>${c.n}</b><small>${Object.entries(c.ef).map(([e, v]) => `+${v} ${EF_TXT[e]}`).join(' · ')}</small><button class="btn gris">Siempre disponible</button></div>`;
      const n = S.comidas[k] | 0;
      return `<div class="item">${n ? `<span class="qty">Tenés ${n}</span>` : ''}<div class="dib">${ic(k)}</div><b>${c.n}</b><small>${Object.entries(c.ef).map(([e, v]) => `+${v} ${EF_TXT[e]}`).join(' · ')}</small><button class="btn ${S.monedas >= c.precio ? 'menta' : 'gris'}" data-act="comprarComida" data-id="${k}">x${c.pack} ${precioChip(c.precio)}</button></div>`;
    }).join('') + '</div>';
  } else {
    h += '<h3 style="margin:2px 0 8px;font:800 19px var(--f-titulo)">Paredes</h3><div class="grid2">' + Object.entries(PAREDES).map(([k, w]) => {
      const id = 'pared_' + k, mia = S.deco.tengo.includes(id), puesta = S.deco.pared === k;
      const btn = mia ? (puesta ? '<button class="btn gris">Puesta</button>' : `<button class="btn cielo" data-act="ponerPared" data-id="${k}">Poner</button>`) : `<button class="btn ${S.monedas >= w.precio ? 'menta' : 'gris'}" data-act="comprarPared" data-id="${k}">${precioChip(w.precio)}</button>`;
      return `<div class="item"><div class="dib" style="--bg:#fff">${ICON.pared(w.z)}</div><b>${w.n}</b><small>Color de pared</small>${btn}</div>`;
    }).join('') + '</div><h3 style="margin:16px 0 8px;font:800 19px var(--f-titulo)">Muebles</h3><div class="grid2">' + Object.entries(DECO).map(([k, d]) => {
      const mia = S.deco.tengo.includes(k), off = S.deco.off.includes(k);
      const btn = mia ? `<button class="btn ${off ? 'cielo' : 'lila'}" data-act="alternarDeco" data-id="${k}">${off ? 'Poner' : 'Sacar'}</button>` : `<button class="btn ${S.monedas >= d.precio ? 'menta' : 'gris'}" data-act="comprarDeco" data-id="${k}">${precioChip(d.precio)}</button>`;
      return `<div class="item">${mia ? '<span class="tag">Tuyo</span>' : ''}<div class="dib" style="--bg:${d.bg}">${ic(d.ic)}</div><b>${d.n}</b><small>${d.d}</small>${btn}</div>`;
    }).join('') + '</div>';
  }
  p.innerHTML = h; p.scrollTop = sc;
}
function gastar(n) { if (S.monedas < n) { toast('Te faltan monedas', true); sfx('no'); return false; } S.monedas -= n; return true; }
async function comprarHuevo() {
  const libres = MASCOTAS.filter((m) => !tengo(m.id));
  if (!libres.length) { S.monedas += 150; sfx('moneda'); volar(cont.clientWidth / 2, 300, 8); toast('¡Ya tenés los 16! Te regalamos 150 monedas'); cambio(); pintarTienda(); return; }
  if (!gastar(PRECIO_HUEVO)) return;
  sfx('moneda'); cambio(); pintarHUD();
  await nuevoHuevo(pick(libres), true);
}
const tiendaAcc = {
  cat: (d) => { tiendaCat = d.v; sfx('boton'); pintarTienda(); },
  huevo: () => comprarHuevo(),
  comprarComida: (d) => { const c = COMIDAS[d.id]; if (!gastar(c.precio)) return; S.comidas[d.id] = (S.comidas[d.id] | 0) + c.pack; sfx('moneda'); toast(`${c.n} x${c.pack} comprada`); cambio(); pintarTienda(); pintarHUD(); },
  comprarPared: (d) => { const w = PAREDES[d.id]; if (!gastar(w.precio)) return; S.deco.tengo.push('pared_' + d.id); S.deco.pared = d.id; sfx('moneda'); aplicarDeco(); cambio(); pintarTienda(); toast('¡Pared nueva!'); },
  ponerPared: (d) => { S.deco.pared = d.id; sfx('boton'); aplicarDeco(); cambio(); pintarTienda(); },
  comprarDeco: (d) => { const x = DECO[d.id]; if (!gastar(x.precio)) return; S.deco.tengo.push(d.id); S.deco.off = S.deco.off.filter((k) => k !== d.id); sfx('moneda'); aplicarDeco(); aplicarLuz(luz); cambio(); pintarTienda(); toast(x.n + ' al cuarto'); },
  alternarDeco: (d) => { const i = S.deco.off.indexOf(d.id); if (i >= 0) S.deco.off.splice(i, 1); else S.deco.off.push(d.id); sfx('boton'); aplicarDeco(); aplicarLuz(luz); cambio(); pintarTienda(); },
};
const misionAcc = {
  reclamar: (d, el) => reclamar(+d.i, el),
  discord: () => { window.open(DISCORD_URL, '_blank', 'noopener'); discordAbierto = true; pintarMisiones(); },
  manual: (d) => { const m = S.misiones.lista[+d.i]; if (m && !m.reclamada) { m.progreso = m.meta; sfx('moneda'); cambio(); pintarMisiones(); pintarHUD(); } },
};

/* ====================== álbum ====================== */
const estrellasHtml = (f) => [1, 2, 3].map((i) => ic(i <= f ? 'estrella' : 'estrellaVacia')).join('');
function pintarAlbum() {
  const p = $('#p-album'), sc = p.scrollTop;
  const n = S.mascotas.length;
  let h = `<div class="cab"><h2>${ic('album')}Álbum</h2><div class="chip monedas mini"><b>${n}/16</b></div></div><p class="sub">Tocá un JBuddy para elegirlo. Conseguí más con huevos.</p><div class="agrid">`;
  h += MASCOTAS.map((m) => {
    const e = S.mascotas.find((x) => x.id === m.id);
    if (!e) return `<div class="slot vacio"><div class="foto">?</div><span class="nom">???</span><span class="niv">Sin descubrir</span></div>`;
    const f = fotos[e.id + '_' + e.fase]; if (!f) pedirFoto(e.id, e.fase);
    return `<div class="slot ${e.id === S.activa ? 'activo' : ''}" data-act="verPet" data-id="${e.id}">${e.id === S.activa ? '<span class="corona">Activo</span>' : ''}<div class="foto">${f ? `<img src="${f}" alt="${esc(e.nombre)}">` : `<span class="letra">${esc(e.nombre[0])}</span>`}</div><span class="nom">${esc(e.nombre)}</span><span class="niv">Nv. ${e.nivel}<span class="estrellas">${estrellasHtml(e.fase)}</span></span></div>`;
  }).join('') + '</div>';
  p.innerHTML = h; p.scrollTop = sc;
}
async function verPet(id) {
  const e = S.mascotas.find((x) => x.id === id); if (!e) return;
  const f = fotos[e.id + '_' + e.fase];
  const act = id === S.activa;
  const r = await modal(`<div class="grande" style="width:130px;height:130px">${f ? `<img src="${f}" style="width:100%;height:100%;object-fit:contain">` : ''}</div><h3>${esc(e.nombre)}</h3><p>Nivel ${e.nivel} · Fase ${e.fase} de 3<br><span style="display:inline-flex;gap:3px;margin-top:6px">${estrellasHtml(e.fase).replace(/<svg/g, '<svg style="width:26px;height:26px"')}</span></p><input id="inNombre" maxlength="14" value="${esc(e.nombre)}" aria-label="Nombre">`,
    [{ t: act ? 'Guardar nombre' : 'Elegir', cls: 'menta' }, { t: 'Cerrar', cls: 'gris' }], { cerrarFuera: true });
  if (r.i === 0) {
    const nom = (r.valor || '').trim().slice(0, 14); if (nom) e.nombre = nom;
    if (!act) await cambiarActiva(id);
    cambio(); pintarHUD(); pintarAlbum();
    if (!act) { irTab('casa'); }
  }
}
async function cambiarActiva(id, nuevo = false) {
  const e = S.mascotas.find((x) => x.id === id); if (!e) return;
  cancelarModo();
  if (S.stats.dormido) despertar(true);
  detenerClip();
  S.activa = id; cambio(); pintarHUD();
  await cargarPet(id, e.fase);
  if (P) { P.root.scale.setScalar(0.3); const pp = P; await anim(500, (k) => { const s = k < 0.7 ? lerp(0.3, 1.12, k / 0.7) : lerp(1.12, 1, (k - 0.7) / 0.3); pp.root.scale.setScalar(s); }); }
  if (P) { chispas(P.rect.cx, P.rect.cy, 10, 80); sfx('toque'); reproducir('saludar', { dur: 2.2 }); }
  pedirFoto(e.id, e.fase);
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
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#e6dcff;color:#8f76e0">${ic('repetir')}</div><div class="tx">Ver la intro de nuevo<small>La historia del huevo</small></div><button class="btn lila chico" data-act="intro">Ver</button></div></div>`;
  h += `<div class="card"><b style="font:800 20px var(--f-titulo)">Créditos</b><div class="creditos" id="creditos" style="margin-top:6px">Cargando...</div></div>`;
  h += `<div class="card"><div class="fila"><div class="ic" style="background:#ffe3e3;color:#c0334f">${ic('reiniciar')}</div><div class="tx">Empezar de cero<small>Borra todo tu progreso</small></div><button class="btn peligro chico" data-act="reset">Borrar</button></div></div><p style="text-align:center;font-size:12px;color:var(--tinta2);margin:14px 0 4px">JBuddys v1</p>`;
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
  intro: async () => { const e = entrada(); irTab('casa'); await cinematica(mascota(e.id), false); },
  reset: async () => {
    const r = await modal(`<div class="grande">${ic('reiniciar').replace('currentColor', '#e0629d')}</div><h3>¿Empezar de cero?</h3><p>Se borran tus JBuddys, monedas y misiones. No se puede deshacer.</p>`, [{ t: 'Cancelar', cls: 'gris' }, { t: 'Sí, borrar', cls: 'peligro' }], { cerrarFuera: true });
    if (r.i === 1) { lsDel(KEY); lsDel(KEY_CUENTA); lsDel(KEY_FOTOS); location.replace(location.pathname + (TEST ? location.search : '')); }
  },
};
for (const [id, tabla] of [['p-misiones', misionAcc], ['p-tienda', tiendaAcc], ['p-album', { verPet: (d) => verPet(d.id) }], ['p-ajustes', ajusteAcc]]) {
  $('#' + id).addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b || !tabla[b.dataset.act]) return; if (b.dataset.act !== 'reclamar') sfx('boton'); tabla[b.dataset.act](b.dataset, b); });
}

/* ====================== cinemática, nombre, primera vez ====================== */
async function revelarSimple(c, m) {
  c.style.background = 'linear-gradient(180deg,#ffd6ea,#fff0c2)';
  c.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:24px"><div><div style="width:150px;height:170px;margin:0 auto" id="hv">${HUEVO_SVG}</div><div id="tx" style="font:800 28px var(--f-titulo);margin-top:14px;color:#5b3a6e">Algo se mueve ahí adentro...</div></div></div>`;
  await wait(1800);
  const hv = $('#hv', c), tx = $('#tx', c);
  hv.style.transition = 'transform .5s,opacity .5s'; hv.style.transform = 'scale(1.6)'; hv.style.opacity = 0; sfx('flash'); confeti(cont.clientWidth / 2, cont.clientHeight / 2, 50, 1.3);
  await wait(500);
  hv.innerHTML = ic('estrella'); hv.style.transform = 'scale(1)'; hv.style.opacity = 1; tx.textContent = `¡Salió ${m.nombre}!`;
  await new Promise((r) => { const b = document.createElement('button'); b.className = 'btn'; b.style.marginTop = '20px'; b.textContent = 'Seguir'; b.onclick = r; tx.after(b); });
  c.style.background = '';
}
async function cinematica(m, soloHuevo) {
  if (TEST && !Q.get('cine')) return;
  cineActivo = true; pausaMusica = true; actualizarMusica();
  const c = $('#cine'); c.hidden = false; c.innerHTML = ''; c.style.background = '';
  $('#splash').classList.add('fuera');
  try {
    const mod = await import('./cine.js');
    await mod.jugarCinematica({ contenedor: c, mascota: m, soloHuevo, sonido: !!S.ajustes.sonido });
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
async function nuevoHuevo(m, soloHuevo) {
  S.mascotas.push({ id: m.id, fase: 1, nombre: m.nombre, nivel: 1, xp: 0, nacio: Date.now() });
  S.activa = m.id; cambio();
  await cinematica(m, soloHuevo);
  const nom = await pedirNombre(m);
  const e = S.mascotas.find((x) => x.id === m.id); e.nombre = nom;
  irTab('casa', true); pintarHUD();
  await cambiarActiva(m.id, true);
  cambio();
}

/* ====================== animación de la mascota y bucle principal ====================== */
let idleT = rnd(6, 10);
function animarPet(dt, t) {
  const pet = P, st = S.stats, dorm = !!st.dormido;
  pet.mixer.update(dt);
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
  const casa = tabActual === 'casa' && !cineActivo;
  if (monMostrada !== S.monedas) {
    monMostrada += (S.monedas - monMostrada) * Math.min(1, dt * 7); if (Math.abs(S.monedas - monMostrada) < 0.5) monMostrada = S.monedas;
    const v = String(Math.round(monMostrada)); $$('[data-mon], #monedas').forEach((e) => { if (e.textContent !== v) e.textContent = v; });
  }
  if (!casa || !P) { fxDraw(); return; }
  if (Math.abs(luzObj - luz) > 0.003) { luz += (luzObj - luz) * Math.min(1, dt * 2.5); aplicarLuz(luz); }
  animarPet(dt, tSeg);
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

/* ====================== arranque ====================== */
function sembrar() {
  const s = estadoNuevo();
  const id = Q.get('pet') || 'messi';
  const lista = (Q.get('owned') || id).split(',').filter((i) => mascota(i));
  if (!lista.includes(id)) lista.unshift(id);
  lista.forEach((i) => {
    const act = i === id;
    s.mascotas.push({ id: i, fase: act ? clamp(+(Q.get('fase') || 1), 1, 3) : 1, nombre: mascota(i).nombre, nivel: act ? +(Q.get('nivel') || 1) : 1, xp: act ? +(Q.get('xp') || 0) : 0, nacio: Date.now() });
  });
  s.activa = id; s.monedas = +(Q.get('monedas') || 120);
  for (const k of ['hambre', 'alegria', 'energia', 'limpieza']) if (Q.get(k) !== null) s.stats[k] = +Q.get(k);
  if (Q.get('dormido')) s.stats.dormido = true;
  if (Q.get('deco')) Q.get('deco').split(',').forEach((d) => { if (!s.deco.tengo.includes(d)) s.deco.tengo.push(d); });
  if (Q.get('pared')) { s.deco.pared = Q.get('pared'); s.deco.tengo.push('pared_' + Q.get('pared')); }
  if (Q.get('comidas')) ['pizza', 'helado', 'torta', 'batido'].forEach((k) => (s.comidas[k] = 3));
  if (Q.get('racha')) { s.misiones.racha = +Q.get('racha'); s.misiones.ultimoDia = ayerStr(); }
  return s;
}
const ocultarSplash = () => $('#splash').classList.add('fuera');
async function main() {
  construirUI(); ajustarFx(); encuadrar();
  S = TEST ? sembrar() : cargarLocal();
  if (!S) { const r = await restaurarDelServidor(); if (r) { S = r; guardar(); } }
  if (!S) S = estadoNuevo();
  S.stats.t = S.stats.t || Date.now();
  monMostrada = S.monedas; $('#monedas').textContent = S.monedas;
  aplicarDeco(); luzObj = luz = S.stats.dormido ? 0 : 1; aplicarLuz(luz);
  if (S.stats.dormido) { $('#noche').classList.add('on'); $('#despertar').classList.add('on'); }
  tickStats(); asegurarMisiones();
  irTab('casa', true); pintarHUD();
  requestAnimationFrame(bucle);
  setInterval(() => { tickStats(); pintarHUD(); cartelesNecesidad(); }, 1000);
  setInterval(() => { guardar(); if (S.misiones.dia !== hoyStr() && asegurarMisiones()) { pintarHUD(); if (tabActual === 'misiones') pintarMisiones(); } }, 15000);
  addEventListener('pagehide', guardar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); else { tickStats(); asegurarMisiones(); pintarHUD(); } });
  asegurarCuenta();
  if (!S.mascotas.length) { ocultarSplash(); await nuevoHuevo(pick(MASCOTAS), false); }
  else { try { await cargarPet(S.activa, entrada().fase); } catch (e) { console.error(e); toast('No pude cargar a tu JBuddy. Revisá la conexión.', true); } ocultarSplash(); setTimeout(() => P && S.stats.energia > 0 && !S.stats.dormido && reproducir('saludar', { dur: 2.4 }), 700); }
  if (P) pedirFoto(S.activa, entrada().fase);
}
if (TEST || Q.get('dbg')) window.__jb = {
  get S() { return S; }, get P() { return P; }, ganarXp, irTab, jugar, alimentar, iniciarBano, enjuagar, dormir, despertar, cambiarActiva, evolucion, cinematica, decir, nuevoHuevo,
  pedirFoto, repetirVoz, evento, asegurarMisiones, pintarHUD, cargarPet, confeti, reclamar, anim, cola: colaEv, sfx, aplicarDeco, aplicarLuz, tickStats,
  clips: () => Object.keys(P.clips), get cam() { return camera; }, get scene() { return scene; }, get rect() { return P && P.rect; }, esp: espuma, asegurarCuenta,
  subirYa: async () => { syncPend = true; await subir(); },
};
main().catch((e) => { console.error(e); const t = document.createElement('div'); t.className = 'toast mal'; t.textContent = 'Algo salió mal al arrancar: ' + e.message; $('#toasts').appendChild(t); ocultarSplash(); });
