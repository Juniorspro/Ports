// Misiones diarias de JBuddys: 30 por día. 12 se hacen dentro de la app, 9 en el Discord de Rezona (las cuenta el bot JBuddyX)
// y 9 en Rezona (el servidor mira tu perfil público: juegos nuevos, likes, favoritos...). Los ids de Discord y de Rezona tienen que
// ser los mismos de misiones_discord.json (bot) y de jxmod/tienda/jbmisiones.js (servidor).
// ev: evento de la app que la hace avanzar. auto: la marca el servidor. r: rayos azules.
export const POOL = [
  // ---- en JBuddys (12) ----
  { id: 'comer2', t: 'Dale de comer 2 veces', meta: 2, ev: 'comer', r: 1, ic: 'hambre', bg: '#ffe5d6', g: 'app' },
  { id: 'comer4', t: 'Dale de comer 4 veces', meta: 4, ev: 'comer', r: 1, ic: 'comer', bg: '#ffeccc', g: 'app' },
  { id: 'minijuego1', t: 'Jugá un minijuego', meta: 1, ev: 'minijuego', r: 1, ic: 'juegos', bg: '#e6dcff', g: 'app' },
  { id: 'minijuego3', t: 'Jugá 3 minijuegos', meta: 3, ev: 'minijuego', r: 1, ic: 'jugar', bg: '#dcdcff', g: 'app' },
  { id: 'banar1', t: 'Bañalo una vez', meta: 1, ev: 'banar', r: 1, ic: 'limpieza', bg: '#dcf1ff', g: 'app' },
  { id: 'hablar1', t: 'Hablale y escuchá cómo te repite', meta: 1, ev: 'hablar', r: 1, ic: 'micColor', bg: '#dcf8ee', g: 'app' },
  { id: 'hablar3', t: 'Charlá 3 veces con tu JBuddy', meta: 3, ev: 'hablar', r: 1, ic: 'charla', bg: '#d6f5e6', g: 'app' },
  { id: 'bailar1', t: 'Hacelo bailar', meta: 1, ev: 'bailar', r: 1, ic: 'baile', bg: '#ffe0f0', g: 'app' },
  { id: 'bailar3', t: 'Hacelo bailar 3 veces', meta: 3, ev: 'bailar', r: 1, ic: 'corazon', bg: '#ffd6e6', g: 'app' },
  { id: 'dormir1', t: 'Mandalo a dormir', meta: 1, ev: 'dormir', r: 1, ic: 'dormir', bg: '#d9dcff', g: 'app' },
  { id: 'regalo1', t: 'Abrí un regalo', meta: 1, ev: 'regalo', r: 1, ic: 'regalo', bg: '#ffe9c4', g: 'app' },
  { id: 'comprar1', t: 'Comprá algo en la tienda', meta: 1, ev: 'comprar', r: 1, ic: 'tienda', bg: '#dcf8d8', g: 'app' },
  // ---- en el Discord de Rezona (9): las marca el bot ----
  { id: 'dc_checkin', t: 'Hacé /checkin en el canal de JBuddys', meta: 1, auto: true, r: 2, ic: 'check', bg: '#dcf8ee', g: 'discord' },
  { id: 'dc_msgs10', t: 'Escribí 10 mensajes en el Discord', meta: 10, auto: true, r: 2, ic: 'charla', bg: '#e6dcff', g: 'discord' },
  { id: 'dc_msgs30', t: 'Escribí 30 mensajes en el Discord', meta: 30, auto: true, r: 3, ic: 'charla', bg: '#dcdcff', g: 'discord' },
  { id: 'dc_msgs100', t: 'Escribí 100 mensajes en el Discord', meta: 100, auto: true, r: 5, ic: 'charla', bg: '#d6d2ff', g: 'discord' },
  { id: 'dc_imagen', t: 'Subí una captura de tu JBuddy', meta: 1, auto: true, r: 3, ic: 'album', bg: '#ffe0f0', g: 'discord' },
  { id: 'dc_link_rezona', t: 'Compartí el link de algo que hiciste en Rezona', meta: 1, auto: true, r: 3, ic: 'enlace', bg: '#ffe9c4', g: 'discord' },
  { id: 'dc_reaccion', t: 'Reaccioná a 3 mensajes', meta: 3, auto: true, r: 2, ic: 'corazon', bg: '#ffe0ec', g: 'discord' },
  { id: 'dc_responder', t: 'Respondele a 2 personas', meta: 2, auto: true, r: 2, ic: 'charla', bg: '#d6f5e6', g: 'discord' },
  { id: 'dc_ask', t: 'Preguntale algo al bot con /ask', meta: 1, auto: true, r: 2, ic: 'huella', bg: '#dcf1ff', g: 'discord' },
  // ---- en Rezona (9): las marca el servidor mirando tu perfil público ----
  { id: 'rz_crear1', t: 'Creá un juego nuevo en Rezona', meta: 1, auto: true, r: 5, ic: 'corona', bg: '#ffe9c4', g: 'rezona' },
  { id: 'rz_crear2', t: 'Creá 2 juegos nuevos en un día', meta: 2, auto: true, r: 8, ic: 'estrella', bg: '#fff0b8', g: 'rezona' },
  { id: 'rz_like1', t: 'Que tu juego reciba un like', meta: 1, auto: true, r: 2, ic: 'corazon', bg: '#ffe0ec', g: 'rezona' },
  { id: 'rz_like5', t: 'Que tus juegos reciban 5 likes', meta: 5, auto: true, r: 4, ic: 'corazon', bg: '#ffd1e3', g: 'rezona' },
  { id: 'rz_fav1', t: 'Que alguien guarde tu juego en favoritos', meta: 1, auto: true, r: 3, ic: 'estrella', bg: '#fff0b8', g: 'rezona' },
  { id: 'rz_jugadas10', t: 'Que jueguen tus juegos 10 veces', meta: 10, auto: true, r: 2, ic: 'jugar', bg: '#e6dcff', g: 'rezona' },
  { id: 'rz_comentario1', t: 'Que comenten uno de tus juegos', meta: 1, auto: true, r: 2, ic: 'charla', bg: '#dcf8ee', g: 'rezona' },
  { id: 'rz_compartido1', t: 'Que compartan uno de tus juegos', meta: 1, auto: true, r: 2, ic: 'enlace', bg: '#dcf1ff', g: 'rezona' },
  { id: 'rz_remix1', t: 'Que alguien haga un remix de tu juego', meta: 1, auto: true, r: 3, ic: 'flama', bg: '#ffd9c2', g: 'rezona' },
];
export const defT = (id) => POOL.find((p) => p.id === id);

const CODIGO_BOT = '/jxb';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ERRORES = {
  entrada: 'No entendí eso. Pegá el link de uno de tus juegos o tu número de perfil.',
  'no-existe': 'No encontré ese perfil o juego en Rezona.',
  'ya-vinculado': 'Ese perfil ya está vinculado a otra cuenta.',
  'rezona-caido': 'Rezona no contesta ahora. Probá en un ratito.',
  espera: 'Esperá unos segundos y probá de nuevo.',
  demasiados: 'Pediste muchos códigos. Probá más tarde.',
};

// ctx: { token(): string, asegurarCuenta(): Promise, hoyStr(): string, ic(nombre, clase), toast(txt, mal), repintar(), copiar(txt): Promise<bool> }
export function crearExt(ctx) {
  const E = { dia: '', hechas: [], progreso: {}, discord: { vinculado: false, nombre: '' }, rezona: { vinculado: false, verificado: false }, cargado: false, error: false, ocupado: '', codigo: null, entrada: '', msg: '' };
  let ult = 0, enVuelo = null;

  async function pedir(ruta, metodo = 'GET', body) {
    if (!ctx.token()) await ctx.asegurarCuenta();
    const t = ctx.token(); if (!t) return { s: 0, j: {} };
    const c = new AbortController(); const to = setTimeout(() => c.abort(), 12000);
    try {
      const r = await fetch('api/' + ruta, { method: metodo, headers: { Authorization: 'Bearer ' + t, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: c.signal });
      let j = {}; try { j = await r.json(); } catch { /* sin cuerpo */ }
      return { s: r.status, j };
    } catch { return { s: 0, j: {} }; } finally { clearTimeout(to); }
  }
  const tz = () => new Date().getTimezoneOffset();

  // trae el estado del día; con minMs no repite si lo pidió hace poco
  async function refrescar(minMs = 0) {
    if (enVuelo) return enVuelo;
    if (minMs && Date.now() - ult < minMs) return;
    enVuelo = (async () => {
      const r = await pedir(`misiones?dia=${ctx.hoyStr()}&tz=${tz()}`);
      if (r.s === 200 && r.j && Array.isArray(r.j.hechas)) {
        ult = Date.now(); E.error = false; E.cargado = true;
        E.dia = r.j.dia; E.hechas = r.j.hechas.filter((x) => typeof x === 'string'); E.progreso = r.j.progreso || {};
        E.discord = r.j.discord || E.discord; E.rezona = r.j.rezona || E.rezona;
        if (E.discord.vinculado) E.codigo = null;
      } else if (!E.cargado) E.error = true;
      enVuelo = null; ctx.repintar();
    })();
    return enVuelo;
  }
  const hecha = (id) => E.dia === ctx.hoyStr() && E.hechas.includes(id);
  const progreso = (id, meta) => hecha(id) ? meta : E.dia === ctx.hoyStr() ? Math.min(meta, E.progreso[id] | 0) : 0;

  // ---------- tarjetas ----------
  const copiaBtn = (act, ic) => `<button class="btn chico lila" data-act="${act}">${ic('copiar')}Copiar</button>`;
  function htmlDiscord() {
    const ic = ctx.ic;
    if (E.discord.vinculado) return `<div class="card ext ok">${ic('check', 'gr')}<div><b>Discord vinculado</b><small>Lo que hagas en el servidor se marca solo acá. Para dejar de contar, usá /unlink en Discord.</small></div></div>`;
    if (E.codigo) {
      const seg = Math.max(0, Math.round((E.codigo.vence - Date.now()) / 1000));
      const vivo = seg > 0;
      return `<div class="card ext codigo"><b>${vivo ? 'Tu código de Discord' : 'El código venció'}</b>
        ${vivo ? `<div class="cod" id="dc-cod">${esc(E.codigo.codigo)}</div><p class="paso">En el Discord de Rezona escribí:<br><code>${CODIGO_BOT} ${esc(E.codigo.codigo)}</code></p>
        <small>Sirve una sola vez y vence en <span id="dc-seg">${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</span>.</small>
        <div class="fila">${copiaBtn('dcCopiar', ic)}<button class="btn chico cielo" data-act="discord">${ic('enlace')}Abrir Discord</button></div>`
        : `<div class="fila"><button class="btn chico limon" data-act="dcCodigo">Pedir otro código</button></div>`}</div>`;
    }
    return `<div class="card ext"><div style="flex:1"><b>Misiones de Discord</b><small>Vinculá tu cuenta con el bot JBuddyX para que se marquen solas.</small></div>
      <button class="btn limon brilla" data-act="dcCodigo" ${E.ocupado === 'dc' ? 'disabled' : ''}>${ic('rayo')}Misión de Discord</button></div>`;
  }
  function htmlRezona() {
    const ic = ctx.ic, R = E.rezona;
    const msg = E.msg ? `<p class="aviso">${esc(E.msg)}</p>` : '';
    if (R.vinculado && R.verificado) return `<div class="card ext ok">${ic('check', 'gr')}<div style="flex:1"><b>Rezona vinculado: ${esc(R.nombre)}</b><small>${R.juegos ? R.juegos + ' juego' + (R.juegos === 1 ? '' : 's') + ' público' + (R.juegos === 1 ? '' : 's') + '. ' : ''}Crear juegos es lo que más rayos da.</small>${msg}</div><button class="btn chico gris2" data-act="rzSoltar">Desvincular</button></div>`;
    if (R.vinculado) return `<div class="card ext codigo"><b>¿Sos ${esc(R.nombre)}?</b><p class="paso">Para confirmar, pegá este código en tu bio de Rezona (en tu perfil, donde dice quién sos):</p>
      <div class="cod chico" id="rz-cod">${esc(R.codigoBio)}</div>${msg}
      <div class="fila">${copiaBtn('rzCopiar', ic)}<button class="btn chico limon" data-act="rzVerificar" ${E.ocupado === 'rz' ? 'disabled' : ''}>Ya lo puse</button><button class="btn chico gris2" data-act="rzSoltar">Cambiar</button></div>
      <small>Después podés borrarlo de la bio.</small></div>`;
    return `<div class="card ext codigo"><b>Vinculá tu Rezona</b><p class="paso">Pegá el link de uno de tus juegos o tu número de perfil. Se miran sólo datos públicos.</p>
      <input class="rz-in" id="rz-entrada" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://web.rezona.ai/share/game/..." maxlength="300" value="${esc(E.entrada)}">${msg}
      <div class="fila"><button class="btn chico limon" data-act="rzVincular" ${E.ocupado === 'rz' ? 'disabled' : ''}>${ic('enlace')}Vincular</button></div></div>`;
  }
  // el reloj del código
  setInterval(() => {
    const el = document.getElementById('dc-seg'); if (!el || !E.codigo) return;
    const seg = Math.max(0, Math.round((E.codigo.vence - Date.now()) / 1000));
    if (seg <= 0) ctx.repintar(); else el.textContent = Math.floor(seg / 60) + ':' + String(seg % 60).padStart(2, '0');
  }, 1000);
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'rz-entrada') E.entrada = e.target.value; });

  // ---------- acciones ----------
  const acc = {
    dcCodigo: async () => {
      if (E.ocupado) return; E.ocupado = 'dc'; ctx.repintar();
      const r = await pedir('discord/codigo', 'POST', {}); E.ocupado = '';
      if (r.j && r.j.vinculado) { E.discord = { vinculado: true, nombre: r.j.nombre || '' }; }
      else if (r.j && r.j.codigo) E.codigo = { codigo: r.j.codigo, vence: Date.now() + (r.j.seg | 0) * 1000 };
      else ctx.toast(ERRORES[r.j && r.j.error] || 'No pude pedir el código. Revisá la conexión.', true);
      ctx.repintar();
    },
    dcCopiar: async () => { if (E.codigo) ctx.toast((await ctx.copiar(E.codigo.codigo)) ? 'Código copiado' : 'Copialo a mano', false); },
    rzCopiar: async () => { ctx.toast((await ctx.copiar(E.rezona.codigoBio)) ? 'Código copiado' : 'Copialo a mano', false); },
    rzVincular: async () => {
      const el = document.getElementById('rz-entrada'); if (el) E.entrada = el.value;
      if (E.ocupado || !E.entrada.trim()) { if (!E.entrada.trim()) { E.msg = ERRORES.entrada; ctx.repintar(); } return; }
      E.ocupado = 'rz'; E.msg = ''; ctx.repintar();
      const r = await pedir('rezona/vincular', 'POST', { entrada: E.entrada.trim() }); E.ocupado = '';
      if (r.j && r.j.ok) { E.rezona = { vinculado: true, verificado: false, nombre: r.j.nombre, rezId: r.j.rezId, codigoBio: r.j.codigoBio, juegos: 0 }; E.entrada = ''; }
      else E.msg = ERRORES[r.j && r.j.error] || 'No pude vincular. Revisá la conexión.';
      ctx.repintar();
    },
    rzVerificar: async () => {
      if (E.ocupado) return; E.ocupado = 'rz'; E.msg = ''; ctx.repintar();
      const r = await pedir(`rezona/verificar?tz=${tz()}`, 'POST', {}); E.ocupado = '';
      if (r.j && r.j.verificado) { ctx.toast('¡Rezona vinculado!'); await refrescar(); return; }
      E.msg = r.j && r.j.ok ? 'Todavía no veo el código en tu bio. Guardá los cambios en Rezona y probá de nuevo.' : (ERRORES[r.j && r.j.error] || 'No pude verificar. Revisá la conexión.');
      ctx.repintar();
    },
    rzSoltar: async () => {
      if (E.ocupado) return; E.ocupado = 'rz'; ctx.repintar();
      await pedir('rezona/desvincular', 'POST', {}); E.ocupado = ''; E.msg = ''; E.rezona = { vinculado: false, verificado: false }; E.progreso = {}; E.hechas = E.hechas.filter((x) => !x.startsWith('rz_'));
      ctx.repintar(); refrescar();
    },
  };
  return { E, refrescar, hecha, progreso, htmlDiscord, htmlRezona, acc };
}
