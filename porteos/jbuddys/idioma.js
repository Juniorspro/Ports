// JBuddys en 20 idiomas. El juego está escrito en castellano rioplatense; cada idioma es un diccionario i18n/<código>.json
// { "texto en castellano": "traducción" } hecho con IA (Gemini), con {0}, {1}… donde va algo que cambia (un número, un nombre).
// Se traduce solo: un observador cambia los textos del DOM (y title, placeholder, aria-label) apenas aparecen, y lo que se
// dibuja en canvas o se dice en voz alta pasa por t(). El castellano original queda guardado en cada nodo para poder cambiar de
// idioma sin recargar. Lo que no está en el diccionario queda en castellano (y en pruebas se anota en window.__faltan).
export const IDIOMAS = [
  ['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['it', 'Italiano'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['ru', 'Русский'], ['uk', 'Українська'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['id', 'Bahasa Indonesia'], ['ms', 'Bahasa Melayu'],
  ['fil', 'Filipino'], ['vi', 'Tiếng Việt'], ['th', 'ไทย'], ['ja', '日本語'], ['ko', '한국어'], ['zh', '中文'],
];
// las letras de cada idioma que no entra en Lilita One (redondas y gorditas, para que se vea igual de «juego»)
const FUENTES = {
  ru: ['Rubik', 'Rubik:wght@500;700;800;900'], uk: ['Rubik', 'Rubik:wght@500;700;800;900'], vi: ['Baloo 2', 'Baloo+2:wght@500;700;800'],
  ar: ['Cairo', 'Cairo:wght@600;700;800;900'], hi: ['Baloo 2', 'Baloo+2:wght@500;700;800'], th: ['Mitr', 'Mitr:wght@400;500;600'],
  ja: ['M PLUS Rounded 1c', 'M+PLUS+Rounded+1c:wght@500;700;800'], ko: ['Jua', 'Jua'], zh: ['ZCOOL KuaiLe', 'ZCOOL+KuaiLe'],
};
// el código de cada idioma para la voz del navegador (speechSynthesis)
export const VOZ_LANG = { es: 'es', en: 'en', pt: 'pt', fr: 'fr', de: 'de', it: 'it', pl: 'pl', tr: 'tr', ru: 'ru', uk: 'uk', ar: 'ar', hi: 'hi', id: 'id', ms: 'ms', fil: 'fil', vi: 'vi', th: 'th', ja: 'ja', ko: 'ko', zh: 'zh' };
const CLAVE = 'jbuddys_idioma';
const NUM = /\d+(?:[.,]\d+)*/g;
let lang = 'es', exacto = new Map(), bajo = new Map(), plantillas = [], cache = new Map(), oyente = null;
const origen = new WeakMap(), origenAttr = new WeakMap();
const ATTRS = ['title', 'placeholder', 'aria-label'];
const anotar = typeof window !== 'undefined' && /[?&](test|faltan)=1/.test(location.search);
if (anotar) window.__faltan = new Set();

export const idiomaActual = () => lang;
function detectar() {
  let g = ''; try { g = localStorage.getItem(CLAVE) || ''; } catch { /* nada */ }
  if (IDIOMAS.some((x) => x[0] === g)) return g;
  const q = new URLSearchParams(location.search).get('lang'); if (q && IDIOMAS.some((x) => x[0] === q)) return q;
  for (const n of navigator.languages || [navigator.language || 'es']) {
    const c = String(n).toLowerCase().split('-')[0]; const c2 = c === 'tl' ? 'fil' : c === 'nb' ? 'en' : c;
    if (IDIOMAS.some((x) => x[0] === c2)) return c2;
  }
  return 'en';
}
function preparar(d) {
  exacto = new Map(); bajo = new Map(); plantillas = []; cache = new Map();
  for (const [k, v] of Object.entries(d || {})) {
    if (typeof v !== 'string' || !v) continue;
    exacto.set(k, v); bajo.set(k.toLowerCase(), v);
    if (/\{\d+\}/.test(k)) {
      try {
        const rx = new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, '(?<p$1>[\\s\\S]+?)') + '$');
        plantillas.push([rx, v]);
      } catch { /* (una plantilla rara: sólo exacta) */ }
    }
  }
  plantillas.sort((a, b) => b[0].source.length - a[0].source.length); // las más específicas primero
}
// traduce un texto suelto (con sus espacios de los costados)
export function t(s) {
  if (lang === 'es' || s == null) return s;
  const str = String(s); if (!/\p{L}/u.test(str)) return str;
  if (cache.has(str)) return cache.get(str);
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(str); const [, a, cuerpo, z] = m;
  let r = exacto.get(cuerpo) ?? bajo.get(cuerpo.toLowerCase());
  if (r == null) {
    const nums = []; const norm = cuerpo.replace(NUM, (x) => `{${nums.push(x) - 1}}`);
    const v = nums.length ? exacto.get(norm) ?? bajo.get(norm.toLowerCase()) : null;
    if (v != null) r = v.replace(/\{(\d+)\}/g, (x, k) => nums[+k] ?? x);
  }
  if (r == null) for (const [rx, v] of plantillas) { const mm = rx.exec(cuerpo); if (mm) { r = v.replace(/\{(\d+)\}/g, (x, k) => { const g = mm.groups && mm.groups['p' + k]; return g != null ? t(g) : x; }); break; } }
  if (r == null) { if (anotar && /\p{L}{2}/u.test(cuerpo)) window.__faltan.add(cuerpo); r = cuerpo; }
  const out = a + r + z; if (cache.size > 4000) cache.clear(); cache.set(str, out); return out;
}
// ---- el DOM: cada nodo de texto guarda su castellano ----
const saltar = (el) => !el || el.closest('script,style,textarea,[translate="no"],.no-t');
function nodo(n) {
  const p = n.parentElement; if (saltar(p)) return;
  const v = n.nodeValue; let o = origen.get(n);
  if (!o || (v !== o.tr && v !== o.es)) { o = { es: v, tr: null }; origen.set(n, o); }
  const tr = lang === 'es' ? o.es : t(o.es); o.tr = tr;
  if (tr !== v) n.nodeValue = tr;
}
function attrs(el) {
  if (saltar(el)) return;
  let mo = origenAttr.get(el);
  for (const a of ATTRS) {
    if (!el.hasAttribute(a)) continue;
    const v = el.getAttribute(a); if (!mo) { mo = {}; origenAttr.set(el, mo); }
    const o = mo[a]; if (!o || (v !== o.tr && v !== o.es)) mo[a] = { es: v, tr: null };
    const tr = lang === 'es' ? mo[a].es : t(mo[a].es); mo[a].tr = tr; if (tr !== v) el.setAttribute(a, tr);
  }
}
// las etiquetas cortas (botones de costado, barra de abajo, chips): si la palabra no entra, achica la letra (no corta)
const ENCAJAR = '.acc .t,.tab .t,.btn.chico,.auto,.jb3-tit,[data-encajar]';
let encT = 0;
function encajarLuego() { if (encT) return; encT = requestAnimationFrame(() => { encT = 0; encajar(); }); }
export function encajar() {
  for (const el of document.querySelectorAll(ENCAJAR)) {
    if (el.dataset.fs0 === undefined) el.dataset.fs0 = el.style.fontSize || '';
    el.style.fontSize = el.dataset.fs0;
    const caja = el.matches('.t') ? el.parentElement : el; if (!caja || !caja.clientWidth) continue;
    const ancho = () => (el.matches('.t') ? el.getBoundingClientRect().width : el.scrollWidth);
    const lim = (el.matches('.t') ? caja.clientWidth - 2 : el.clientWidth + 1);
    let f = parseFloat(getComputedStyle(el).fontSize), f0 = f;
    while (ancho() > lim && f > f0 * 0.62) { f -= 0.5; el.style.fontSize = f + 'px'; }
  }
}
function recorrer(raiz) {
  if (raiz.nodeType === 3) { nodo(raiz); return; }
  if (raiz.nodeType !== 1 || saltar(raiz)) return;
  attrs(raiz);
  const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) nodo(n); else attrs(n); }
}
function observar() {
  if (oyente) return;
  oyente = new MutationObserver((rs) => {
    for (const r of rs) {
      if (r.type === 'characterData') { const o = origen.get(r.target); if (!o || r.target.nodeValue !== o.tr) nodo(r.target); }
      else if (r.type === 'attributes') { const mo = origenAttr.get(r.target); const o = mo && mo[r.attributeName]; if (!o || r.target.getAttribute(r.attributeName) !== o.tr) attrs(r.target); }
      else for (const n of r.addedNodes) recorrer(n);
    }
    encajarLuego();
  });
  oyente.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function fuente() {
  const f = FUENTES[lang]; let st = document.getElementById('jbFuenteIdioma');
  if (!f) { if (st) st.textContent = ''; return; }
  if (!document.getElementById('jbFuenteLink' + lang)) {
    const l = document.createElement('link'); l.id = 'jbFuenteLink' + lang; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?family=${f[1]}&display=swap`; document.head.appendChild(l);
  }
  if (!st) { st = document.createElement('style'); st.id = 'jbFuenteIdioma'; document.head.appendChild(st); }
  st.textContent = `:root{--ft:'${f[0]}','Lilita One','Nunito',system-ui,sans-serif;--f:'${f[0]}','Nunito',system-ui,sans-serif}`;
}
async function bajar(c) {
  if (c === 'es') return {};
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 6000);
  try { const r = await fetch(`i18n/${c}.json`, { signal: ac.signal }); return r.ok ? await r.json() : null; } catch { return null; } finally { clearTimeout(to); }
}
// arranca con el idioma del celu (o el elegido antes) y deja traduciendo todo lo que aparezca
export async function iniciarIdioma() {
  const c = detectar(); await cambiarIdioma(c, false); observar(); return lang;
}
export async function cambiarIdioma(c, guardar = true) {
  const d = await bajar(c); if (d === null) return false;
  lang = c; preparar(d);
  document.documentElement.lang = c; document.documentElement.classList.toggle('rtl-txt', c === 'ar');
  if (guardar) try { localStorage.setItem(CLAVE, c); } catch { /* nada */ }
  fuente(); if (document.body) recorrer(document.body);
  if (!origen.has(document)) origen.set(document, { es: document.title }); document.title = t(origen.get(document).es);
  return true;
}
