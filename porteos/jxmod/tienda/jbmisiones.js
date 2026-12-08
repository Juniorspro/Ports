// JBuddys: misiones de afuera de la app (Discord con el bot JBuddyX, y Rezona). Lo llama jbuddys.js desde /jb/api/...
//
// Para la app (Authorization: Bearer <token del dueño>, el mismo de /jb/api/estado):
//   POST /jb/api/discord/codigo        → { vinculado, nombre } o { codigo, vence, seg }   (código de un solo uso, vence a los 10 min)
//   POST /jb/api/discord/desvincular   → { ok }
//   GET  /jb/api/misiones?dia=AAAA-MM-DD&tz=<minutos>[&chequear=0]
//                                      → { dia, discord:{…}, rezona:{…}, hechas:[ids], progreso:{id:n} }   (chequea Rezona con caché)
//   POST /jb/api/rezona/vincular       { entrada: "link de un juego tuyo, o tu número de perfil" } → { ok, nombre, codigoBio }
//   POST /jb/api/rezona/verificar      → { ok, verificado }   (busca el código en tu bio de Rezona)
//   POST /jb/api/rezona/desvincular    → { ok }
// Para el bot JBuddyX (Authorization: Bearer <env.JBUDDYS_API_KEY>; si la clave no está cargada, 503):
//   POST /jb/api/discord/register       { code, discordId, discordName } → { ok:true, ownerName } | { ok:false, error }
//   POST /jb/api/discord/activity       { day, players:[{ discordId, messagesToday, messagesWeek, messagesTotal }] }  (totales: se guarda el último)
//   POST /jb/api/discord/task-completed { completionId, discordId, taskId, periodKey, blueRays, premiumRays, at }     (idempotente)
//   POST /jb/api/discord/unregister     { discordId }
//
// Rezona: sólo pedidos GET de lectura a su API pública (https://api.rezona.ai/api/v3/game/created, /game/detail, /user/info), sin
// credenciales. De /user/info se guarda únicamente el id, el nombre y la bio (nunca el mail que también devuelve).
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const REZONA = 'https://api.rezona.ai/api/v3';
const UA = 'JBuddys-misiones/1.0 (lectura publica; +https://rezobox-tienda.holasoyjuniors365.workers.dev/jb/)';
const TTL_CODIGO = 10 * 60 * 1000;
const MIN_CHEQUEO = 90 * 1000;       // por dueño: no consultar a Rezona más seguido que esto (se usa lo guardado)
const MAX_CHEQUEOS_DIA = 300;        // por dueño y día
const DIA = 86400000;

// misiones que se miden afuera (los ids son los mismos de misiones.js y de misiones_discord.json)
const RZ = {
  rz_crear1: ['crear', 1], rz_crear2: ['crear', 2], rz_like1: ['likes', 1], rz_like5: ['likes', 5], rz_fav1: ['favs', 1],
  rz_jugadas10: ['plays', 10], rz_comentario1: ['comments', 1], rz_compartido1: ['shares', 1], rz_remix1: ['remix', 1],
};
const DC_IDS = () => new Set(MISIONES_DISCORD.map((m) => m.id));
const DC_MSGS = { dc_msgs10: 10, dc_msgs30: 30, dc_msgs100: 100 };   // sólo para mostrar el avance (la misión la completa el bot)

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });
const azar = (n) => crypto.getRandomValues(new Uint8Array(n));
const nuevoCodigo = (n) => [...azar(n)].map((x) => LETRAS[x % LETRAS.length]).join('');
const entero = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : a; };

let LISTO = false;
async function tablas(env) {
  if (LISTO) return;
  await env.DB.batch([
    // código de un solo uso que la app le da al dueño; en Discord pone /jxb CÓDIGO
    'CREATE TABLE IF NOT EXISTS jb_dc_codigos (codigo TEXT PRIMARY KEY, owner_id TEXT NOT NULL, creado INTEGER, vence INTEGER, usado_at INTEGER, discord_id TEXT)',
    'CREATE INDEX IF NOT EXISTS jb_dc_codigos_owner ON jb_dc_codigos (owner_id)',
    // un dueño ↔ un Discord
    'CREATE TABLE IF NOT EXISTS jb_dc_vinculos (discord_id TEXT PRIMARY KEY, owner_id TEXT NOT NULL UNIQUE, nombre TEXT, creado INTEGER)',
    // mensajes: totales del último aviso del bot
    'CREATE TABLE IF NOT EXISTS jb_dc_actividad (discord_id TEXT PRIMARY KEY, dia TEXT, hoy INTEGER, semana INTEGER, total INTEGER, at INTEGER)',
    // misiones que el bot dio por completadas (una por discord+misión+período: reenviar no suma dos veces)
    'CREATE TABLE IF NOT EXISTS jb_dc_comp (discord_id TEXT, task_id TEXT, period_key TEXT, comp_id TEXT, owner_id TEXT, azules INTEGER, premium INTEGER, at INTEGER, creado INTEGER, PRIMARY KEY (discord_id, task_id, period_key))',
    'CREATE INDEX IF NOT EXISTS jb_dc_comp_owner ON jb_dc_comp (owner_id, at)',
    // cuenta de Rezona de cada dueño. snap = estado de sus juegos en el último chequeo (para contar lo nuevo del día)
    'CREATE TABLE IF NOT EXISTS jb_rz_vinculos (owner_id TEXT PRIMARY KEY, rez_id TEXT NOT NULL, nombre TEXT, bio_codigo TEXT, verificado INTEGER DEFAULT 0, creado INTEGER, verif_at INTEGER, ult_chequeo INTEGER DEFAULT 0, ult_app INTEGER DEFAULT 0, tz INTEGER DEFAULT 0, snap TEXT, chk_dia TEXT, chk_n INTEGER DEFAULT 0, juegos INTEGER DEFAULT 0)',
    'CREATE UNIQUE INDEX IF NOT EXISTS jb_rz_verificado ON jb_rz_vinculos (rez_id) WHERE verificado = 1',
    // avance de Rezona por día del jugador (k = crear|likes|favs|plays|comments|shares|remix)
    'CREATE TABLE IF NOT EXISTS jb_progreso (owner_id TEXT, dia TEXT, k TEXT, n INTEGER DEFAULT 0, PRIMARY KEY (owner_id, dia, k))',
  ].map((s) => env.DB.prepare(s)));
  LISTO = true;
}

// ---------- día del jugador ----------
function diaValido(dia, ahora) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia || '')) return false;
  const t = Date.parse(dia + 'T00:00:00Z');
  return Number.isFinite(t) && Math.abs(t - ahora) < 3 * DIA;
}
// el día "dia" del jugador (en su hora local, tz = minutos como getTimezoneOffset) en milisegundos UTC
function ventana(dia, tz) { const i = Date.parse(dia + 'T00:00:00Z') + tz * 60000; return [i, i + DIA]; }
function diaLocal(ahora, tz) { return new Date(ahora - tz * 60000).toISOString().slice(0, 10); }

// ---------- Rezona (sólo lectura pública) ----------
async function rz(path, params) {
  const u = new URL(REZONA + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  const r = await fetch(u.toString(), { method: 'GET', headers: { Accept: 'application/json', 'User-Agent': UA }, signal: AbortSignal.timeout(6000) });
  if (!r.ok && r.status !== 404) throw new Error('rezona ' + r.status);
  let j; try { j = await r.json(); } catch (e) { throw new Error('rezona json'); }
  return j;
}
const rezUsuario = async (id) => {
  const j = await rz('/user/info', { id });
  if (!j || j.code !== 0 || !j.data) return null;
  const d = j.data;   // (el mail que viene acá NO se copia)
  return { id: String(d.id), nombre: String(d.name || '').slice(0, 40), bio: String(d.intro || '').slice(0, 500) };
};
const rezJuego = async (id) => {
  const j = await rz('/game/detail', { game_id: id });
  if (!j || j.code !== 0 || !j.data || !j.data.creator) return null;
  return { id: String(j.data.game_id), creador: String(j.data.creator.id), nombre: String(j.data.creator.name || '').slice(0, 40) };
};
async function rezJuegosDe(uid) {
  const j = await rz('/game/created', { user_id: uid, only_show_public: 'true', page: 1, size: 20 });
  if (!j || j.code !== 0 || !j.data || !Array.isArray(j.data.items)) throw new Error('rezona lista');
  return j.data.items.filter((g) => g && g.is_public !== false).slice(0, 20).map((g) => {
    const s = g.stats || {};
    return { id: String(g.game_id), creado: (g.created_at | 0) * 1000, l: s.liked_count | 0, f: s.favorite_count | 0, p: s.played_count | 0, c: s.comment_count | 0, s: s.shared_count | 0, r: g.remixed_games | 0 };
  });
}
// qué pegó el jugador → { juego: id } | { usuario: id }
export function leerEntrada(txt) {
  const t = String(txt || '').trim().slice(0, 300);
  if (!t) return null;
  if (/^\d{3,12}$/.test(t)) return { usuario: t };
  let m = t.match(/share\/game\/([A-Za-z0-9%_=-]{4,40})/);
  if (m) { try { const g = atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/')); if (/^\d{3,12}$/.test(g)) return { juego: g }; } catch (e) { /* no es base64 */ } }
  m = t.match(/(?:game_id=|\/game\/(?:detail\/)?)(\d{3,12})\b/); if (m) return { juego: m[1] };
  m = t.match(/(?:user_id=|[?&]id=|\/(?:user|users|profile|u)\/)(\d{3,12})\b/); if (m) return { usuario: m[1] };
  return null;
}

// ---------- chequeo de Rezona ----------
async function chequear(env, v, tz, ahora) {
  const dia = diaLocal(ahora, tz);
  if (v.chk_dia === dia && v.chk_n >= MAX_CHEQUEOS_DIA) return false;
  const juegos = await rezJuegosDe(v.rez_id);
  let snap = {}; try { snap = JSON.parse(v.snap || '{}') || {}; } catch (e) { snap = {}; }
  const nuevo = {}; const dif = { likes: 0, favs: 0, plays: 0, comments: 0, shares: 0, remix: 0 };
  const [d0, d1] = ventana(dia, tz); let crear = 0; const desde = v.verif_at || ahora;
  for (const g of juegos) {
    nuevo[g.id] = [g.l, g.f, g.p, g.c, g.s, g.r];
    if (g.creado >= desde && g.creado >= d0 && g.creado < d1) crear++;
    // juego que ya conocíamos: lo que subió. Juego nuevo (creado después de verificar): todo lo que tiene
    const a = snap[g.id] || (g.creado >= desde ? [0, 0, 0, 0, 0, 0] : [g.l, g.f, g.p, g.c, g.s, g.r]);
    dif.likes += Math.max(0, g.l - a[0]); dif.favs += Math.max(0, g.f - a[1]); dif.plays += Math.max(0, g.p - a[2]);
    dif.comments += Math.max(0, g.c - a[3]); dif.shares += Math.max(0, g.s - a[4]); dif.remix += Math.max(0, g.r - a[5]);
  }
  const ops = [env.DB.prepare('UPDATE jb_rz_vinculos SET snap = ?, ult_chequeo = ?, tz = ?, juegos = ?, chk_dia = ?, chk_n = ? WHERE owner_id = ?')
    .bind(JSON.stringify(nuevo), ahora, tz, juegos.length, dia, (v.chk_dia === dia ? v.chk_n : 0) + 1, v.owner_id)];
  for (const [k, n] of Object.entries(dif)) if (n > 0) ops.push(env.DB.prepare('INSERT INTO jb_progreso (owner_id, dia, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (owner_id, dia, k) DO UPDATE SET n = n + excluded.n').bind(v.owner_id, dia, k, n));
  ops.push(env.DB.prepare('INSERT INTO jb_progreso (owner_id, dia, k, n) VALUES (?, ?, ?, ?) ON CONFLICT (owner_id, dia, k) DO UPDATE SET n = MAX(n, excluded.n)').bind(v.owner_id, dia, 'crear', crear));
  await env.DB.batch(ops);
  return true;
}

// lo que ve la app de un dueño en un día
async function estado(env, ownerId, dia, tz, ahora, conChequeo) {
  let v = await env.DB.prepare('SELECT * FROM jb_rz_vinculos WHERE owner_id = ?').bind(ownerId).first();
  let aviso = '';
  if (v) {
    await env.DB.prepare('UPDATE jb_rz_vinculos SET ult_app = ?, tz = ? WHERE owner_id = ?').bind(ahora, tz, ownerId).run();
    if (v.verificado && conChequeo && ahora - (v.ult_chequeo || 0) >= MIN_CHEQUEO) {
      try { await chequear(env, v, tz, ahora); v = await env.DB.prepare('SELECT * FROM jb_rz_vinculos WHERE owner_id = ?').bind(ownerId).first(); }
      catch (e) { aviso = 'rezona-no-responde'; }
    }
  }
  const dc = await env.DB.prepare('SELECT discord_id, nombre FROM jb_dc_vinculos WHERE owner_id = ?').bind(ownerId).first();
  const progreso = {}; const hechas = [];
  const out = { dia, aviso, discord: { vinculado: !!dc, nombre: dc ? dc.nombre : '' }, rezona: { vinculado: !!v, verificado: !!(v && v.verificado), nombre: v ? v.nombre : '', rezId: v ? v.rez_id : '', codigoBio: v && !v.verificado ? v.bio_codigo : '', juegos: v ? v.juegos | 0 : 0 }, hechas, progreso };
  if (dc) {
    const [d0, d1] = ventana(dia, tz);
    const { results } = await env.DB.prepare('SELECT DISTINCT task_id FROM jb_dc_comp WHERE owner_id = ? AND at >= ? AND at < ?').bind(ownerId, d0, d1).all();
    for (const r of results || []) if (DC_IDS().has(r.task_id)) hechas.push(r.task_id);
    const a = await env.DB.prepare('SELECT hoy, at FROM jb_dc_actividad WHERE discord_id = ?').bind(dc.discord_id).first();
    if (a && a.at >= d0 && a.at < d1) for (const [id, meta] of Object.entries(DC_MSGS)) progreso[id] = Math.min(meta, a.hoy | 0);
    for (const id of hechas) if (DC_MSGS[id]) progreso[id] = DC_MSGS[id];
  }
  if (v && v.verificado) {
    const { results } = await env.DB.prepare('SELECT k, n FROM jb_progreso WHERE owner_id = ? AND dia = ?').bind(ownerId, dia).all();
    const c = Object.fromEntries((results || []).map((r) => [r.k, r.n | 0]));
    for (const [id, [k, meta]] of Object.entries(RZ)) { const n = Math.min(meta, c[k] | 0); progreso[id] = n; if (n >= meta) hechas.push(id); }
  }
  return out;
}

// ---------- cron: chequea a los que usaron la app hace poco (pocos por vez) ----------
export async function misionesCron(env) {
  if (!env.DB) return;
  await tablas(env); const ahora = Date.now();
  const { results } = await env.DB.prepare('SELECT * FROM jb_rz_vinculos WHERE verificado = 1 AND ult_app > ? AND ult_chequeo < ? ORDER BY ult_chequeo LIMIT 15').bind(ahora - 3 * DIA, ahora - 10 * 60000).all();
  for (const v of results || []) { try { await chequear(env, v, v.tz | 0, ahora); } catch (e) { /* se reintenta en la próxima */ } }
  await env.DB.prepare('DELETE FROM jb_dc_codigos WHERE vence < ?').bind(ahora - DIA).run();
  await env.DB.prepare('DELETE FROM jb_progreso WHERE dia < ?').bind(diaLocal(ahora - 10 * DIA, 0)).run();
}

// ---------- bot ----------
function claveBot(req, env) {
  const a = req.headers.get('Authorization') || ''; const t = a.startsWith('Bearer ') ? a.slice(7).trim() : '';
  const k = env.JBUDDYS_API_KEY; if (!k || !t || t.length !== k.length) return false;
  let x = 0; for (let i = 0; i < k.length; i++) x |= t.charCodeAt(i) ^ k.charCodeAt(i);
  return x === 0;
}
const txt = (v, n) => String(v == null ? '' : v).slice(0, n);

// ---------- funciones internas sobre D1 (las usan los endpoints del bot de Node y el bot integrado al Worker) ----------
// Las misiones de Discord, en un solo lugar. type: messages | checkin | image | rezona_link | reaction | reply | command (+ command).
// period: day. blueRays: rayos azules que da el bot. (Las del app, con otros textos, están en porteos/jbuddys/misiones.js.)
export const MISIONES_DISCORD = [
  { id: 'dc_checkin', type: 'checkin', period: 'day', goal: 1, blueRays: 2, title: 'Daily check-in', how: 'Use /checkin in the JBuddys channel', es: 'Hacé /checkin en el canal de JBuddys' },
  { id: 'dc_msgs10', type: 'messages', period: 'day', goal: 10, blueRays: 2, title: 'Chat a little', how: 'Send {goal} real messages in the server today', es: 'Escribí 10 mensajes en el Discord' },
  { id: 'dc_msgs30', type: 'messages', period: 'day', goal: 30, blueRays: 3, title: 'Chat a lot', how: 'Send {goal} real messages in the server today', es: 'Escribí 30 mensajes en el Discord' },
  { id: 'dc_msgs100', type: 'messages', period: 'day', goal: 100, blueRays: 5, title: 'Community star', how: 'Send {goal} real messages in the server today', es: 'Escribí 100 mensajes en el Discord' },
  { id: 'dc_imagen', type: 'image', period: 'day', goal: 1, blueRays: 3, title: 'Show your JBuddy', how: 'Post a screenshot of your JBuddy in the JBuddys channel', es: 'Subí una captura de tu JBuddy' },
  { id: 'dc_link_rezona', type: 'rezona_link', period: 'day', goal: 1, blueRays: 3, title: 'Share a Rezona creation', how: 'Post a link to something you made on Rezona in the JBuddys channel', es: 'Compartí el link de algo que hiciste en Rezona' },
  { id: 'dc_reaccion', type: 'reaction', period: 'day', goal: 3, blueRays: 2, title: 'Show some love', how: 'Add a reaction to {goal} messages from other people', es: 'Reaccioná a 3 mensajes' },
  { id: 'dc_responder', type: 'reply', period: 'day', goal: 2, blueRays: 2, title: 'Join the conversation', how: 'Reply to {goal} messages from other people', es: 'Respondele a 2 personas' },
  { id: 'dc_ask', type: 'command', command: 'ask', period: 'day', goal: 1, blueRays: 2, title: 'Ask the bot', how: 'Ask JBuddyX something with /ask', es: 'Preguntale algo al bot con /ask' },
];

export async function vinculoDiscord(env, discordId) {
  await tablas(env);
  const v = await env.DB.prepare('SELECT discord_id, owner_id, nombre FROM jb_dc_vinculos WHERE discord_id = ?').bind(txt(discordId, 32)).first();
  return v ? { discordId: v.discord_id, ownerId: v.owner_id, nombre: v.nombre } : null;
}

// {code, discordId, discordName} → {ok:true, ownerName} | {ok:false, error: 'invalid-code'|'used-code'|'expired-code'|'already-linked'}
export async function registrarDiscord(env, { code, discordId, discordName }, ahora = Date.now()) {
  await tablas(env);
  const c0 = txt(code, 64).toUpperCase().replace(/[\s-]/g, ''); const did = txt(discordId, 32);
  if (!/^[A-Z0-9]{4,64}$/.test(c0) || !/^\d{5,32}$/.test(did)) return { ok: false, error: 'invalid-code' };
  const c = await env.DB.prepare('SELECT * FROM jb_dc_codigos WHERE codigo = ?').bind(c0).first();
  if (!c) return { ok: false, error: 'invalid-code' };
  if (c.usado_at) return { ok: false, error: 'used-code' };
  if (c.vence < ahora) return { ok: false, error: 'expired-code' };
  const previo = await env.DB.prepare('SELECT discord_id FROM jb_dc_vinculos WHERE owner_id = ? OR discord_id = ?').bind(c.owner_id, did).first();
  if (previo) return { ok: false, error: 'already-linked' };
  // (se gasta el código sólo si nadie lo usó entre medio)
  const gasto = await env.DB.prepare('UPDATE jb_dc_codigos SET usado_at = ?, discord_id = ? WHERE codigo = ? AND usado_at IS NULL').bind(ahora, did, c0).run();
  if (!gasto.meta || !gasto.meta.changes) return { ok: false, error: 'used-code' };
  const o = await env.DB.prepare('SELECT datos FROM jb_duenos WHERE id = ?').bind(c.owner_id).first();
  let nombre = ''; try { const d = JSON.parse((o && o.datos) || '{}'); nombre = txt(d.mascota && d.mascota.nombre, 24); } catch (e) { /* sin nombre */ }
  try { await env.DB.prepare('INSERT INTO jb_dc_vinculos (discord_id, owner_id, nombre, creado) VALUES (?, ?, ?, ?)').bind(did, c.owner_id, txt(discordName, 40), ahora).run(); }
  catch (e) { return { ok: false, error: 'already-linked' }; }
  return { ok: true, ownerName: nombre || 'JBuddys' };
}

// {discordId} → {ok:true}
export async function desvincularDiscord(env, { discordId }) {
  await tablas(env); const did = txt(discordId, 32);
  if (did) await env.DB.batch([env.DB.prepare('DELETE FROM jb_dc_vinculos WHERE discord_id = ?').bind(did), env.DB.prepare('DELETE FROM jb_dc_actividad WHERE discord_id = ?').bind(did)]);
  return { ok: true };
}

// {day, players:[{discordId, messagesToday, messagesWeek, messagesTotal}]}: totales, queda el último. Ignora a los no vinculados → {ok, n}
export async function actividadDiscord(env, { day, players }, ahora = Date.now()) {
  await tablas(env);
  const ps = Array.isArray(players) ? players.slice(0, 500) : []; const dia = txt(day, 10);
  const ops = ps.filter((p) => p && /^\d{5,32}$/.test(txt(p.discordId, 32))).map((p) => env.DB.prepare(
    'INSERT INTO jb_dc_actividad (discord_id, dia, hoy, semana, total, at) SELECT ?, ?, ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM jb_dc_vinculos WHERE discord_id = ?) ' +
    'ON CONFLICT (discord_id) DO UPDATE SET dia = excluded.dia, hoy = excluded.hoy, semana = excluded.semana, total = excluded.total, at = excluded.at')
    .bind(txt(p.discordId, 32), dia, entero(p.messagesToday, 0, 1e7), entero(p.messagesWeek, 0, 1e7), entero(p.messagesTotal, 0, 1e9), ahora, txt(p.discordId, 32)));
  if (ops.length) await env.DB.batch(ops);
  return { ok: true, n: ops.length };
}

// {completionId, discordId, taskId, periodKey, blueRays, premiumRays, at}: idempotente por discord+misión+período.
// Nunca falla por datos raros (el bot de Node reintenta y se trabaría) → {ok:true, ignorada?, nueva?}
export async function completarDiscord(env, b, ahora = Date.now()) {
  await tablas(env);
  const did = txt(b.discordId, 32), tarea = txt(b.taskId, 40), per = txt(b.periodKey, 20);
  if (!/^\d{5,32}$/.test(did) || !/^[a-z0-9_]{1,40}$/.test(tarea) || !per) return { ok: true, ignorada: 'datos' };
  const v = await env.DB.prepare('SELECT owner_id FROM jb_dc_vinculos WHERE discord_id = ?').bind(did).first();
  if (!v) return { ok: true, ignorada: 'sin-vinculo' };
  const at = entero(b.at, 0, ahora + 3600000) || ahora;
  const r = await env.DB.prepare('INSERT OR IGNORE INTO jb_dc_comp (discord_id, task_id, period_key, comp_id, owner_id, azules, premium, at, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(did, tarea, per, txt(b.completionId, 40), v.owner_id, entero(b.blueRays, 0, 1000), entero(b.premiumRays, 0, 100), at, ahora).run();
  return { ok: true, nueva: !!(r.meta && r.meta.changes) };
}

// lo que muestran /tasks y /jbuddy: → null si no está vinculado, o
// { ownerId, nombre, mensajes:{hoy, semana, total, at}, hechasHoy:[taskId] (período = periodKey de hoy), azules, premium, total }
// periodKey: la clave del período de hoy que usa el bot (ej. '2026-12-03'); sin ella, se toman las del día UTC de `ahora`.
export async function estadoDiscord(env, discordId, ahora = Date.now(), periodKey = '') {
  const v = await vinculoDiscord(env, discordId); if (!v) return null;
  const pk = periodKey || new Date(ahora).toISOString().slice(0, 10);
  const a = await env.DB.prepare('SELECT hoy, semana, total, dia, at FROM jb_dc_actividad WHERE discord_id = ?').bind(v.discordId).first();
  const h = await env.DB.prepare('SELECT task_id FROM jb_dc_comp WHERE discord_id = ? AND period_key = ?').bind(v.discordId, pk).all();
  const t = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(azules), 0) AS az, COALESCE(SUM(premium), 0) AS pr FROM jb_dc_comp WHERE discord_id = ?').bind(v.discordId).first();
  return { ownerId: v.ownerId, nombre: v.nombre, mensajes: { hoy: a && a.dia === pk ? a.hoy : 0, semana: a ? a.semana : 0, total: a ? a.total : 0, at: a ? a.at : 0 }, hechasHoy: (h.results || []).map((r) => r.task_id), azules: t.az | 0, premium: t.pr | 0, total: t.n | 0 };
}

// los que más misiones de Discord hicieron: [{discordId, nombre, misiones, azules}]
export async function rankingDiscord(env, limite = 10) {
  await tablas(env);
  const { results } = await env.DB.prepare('SELECT c.discord_id AS id, v.nombre AS nombre, COUNT(*) AS n, SUM(c.azules) AS az FROM jb_dc_comp c JOIN jb_dc_vinculos v ON v.discord_id = c.discord_id GROUP BY c.discord_id ORDER BY n DESC, az DESC LIMIT ?').bind(entero(limite, 1, 50)).all();
  return (results || []).map((r) => ({ discordId: r.id, nombre: r.nombre, misiones: r.n | 0, azules: r.az | 0 }));
}

// ---------- endpoints del bot de Node (envoltorios finos) ----------
async function bot(req, env, r) {
  if (!env.JBUDDYS_API_KEY) return json({ ok: false, error: 'sin-clave' }, 503);
  if (!claveBot(req, env)) return json({ ok: false, error: 'clave' }, 401);
  let b; try { b = await req.json(); } catch (e) { return json({ ok: false, error: 'json' }, 400); }
  if (!b || typeof b !== 'object') return json({ ok: false, error: 'json' }, 400);
  if (r === 'discord/register') { const x = await registrarDiscord(env, b); return json(x, x.ok ? 200 : 400); }
  if (r === 'discord/unregister') return json(await desvincularDiscord(env, b));
  if (r === 'discord/activity') return json(await actividadDiscord(env, b));
  if (r === 'discord/task-completed') return json(await completarDiscord(env, b));
  return json({ ok: false, error: 'ruta' }, 404);
}

// ---------- app ----------
async function app(req, env, r, dueno) {
  const d = await dueno(req, env); if (!d) return json({ error: 'token' }, 401);
  const ahora = Date.now(); const url = new URL(req.url);
  if (r === 'misiones' && req.method === 'GET') {
    const tz = entero(url.searchParams.get('tz'), -840, 840); const dia = url.searchParams.get('dia') || diaLocal(ahora, tz);
    if (!diaValido(dia, ahora)) return json({ error: 'dia' }, 400);
    return json(await estado(env, d.id, dia, tz, ahora, url.searchParams.get('chequear') !== '0'));
  }
  if (r === 'discord/codigo' && req.method === 'POST') {
    const dc = await env.DB.prepare('SELECT nombre FROM jb_dc_vinculos WHERE owner_id = ?').bind(d.id).first();
    if (dc) return json({ vinculado: true, nombre: dc.nombre });
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM jb_dc_codigos WHERE owner_id = ? AND creado > ?').bind(d.id, ahora - 3600000).first();
    if (n && n.n >= 12) return json({ error: 'demasiados' }, 429);
    const vivo = await env.DB.prepare('SELECT codigo, vence FROM jb_dc_codigos WHERE owner_id = ? AND usado_at IS NULL AND vence > ? ORDER BY vence DESC LIMIT 1').bind(d.id, ahora + 60000).first();
    if (vivo) return json({ codigo: vivo.codigo, vence: vivo.vence, seg: Math.round((vivo.vence - ahora) / 1000) });
    await env.DB.prepare('DELETE FROM jb_dc_codigos WHERE owner_id = ? AND usado_at IS NULL').bind(d.id).run();
    for (let i = 0; i < 6; i++) {
      const codigo = nuevoCodigo(8);
      try { await env.DB.prepare('INSERT INTO jb_dc_codigos (codigo, owner_id, creado, vence) VALUES (?, ?, ?, ?)').bind(codigo, d.id, ahora, ahora + TTL_CODIGO).run(); return json({ codigo, vence: ahora + TTL_CODIGO, seg: TTL_CODIGO / 1000 }); }
      catch (e) { /* código repetido: otro */ }
    }
    return json({ error: 'sin código' }, 500);
  }
  if (r === 'discord/desvincular' && req.method === 'POST') {
    const dc = await env.DB.prepare('SELECT discord_id FROM jb_dc_vinculos WHERE owner_id = ?').bind(d.id).first();
    if (dc) await env.DB.batch([env.DB.prepare('DELETE FROM jb_dc_vinculos WHERE owner_id = ?').bind(d.id), env.DB.prepare('DELETE FROM jb_dc_actividad WHERE discord_id = ?').bind(dc.discord_id)]);
    return json({ ok: true });
  }
  if (r === 'rezona/vincular' && req.method === 'POST') {
    let b; try { b = await req.json(); } catch (e) { return json({ ok: false, error: 'json' }, 400); }
    const e = leerEntrada(b && b.entrada); if (!e) return json({ ok: false, error: 'entrada' }, 400);
    const hace = await env.DB.prepare('SELECT creado FROM jb_rz_vinculos WHERE owner_id = ?').bind(d.id).first();
    if (hace && ahora - hace.creado < 15000) return json({ ok: false, error: 'espera' }, 429);
    let uid = e.usuario, nombre = '';
    try {
      if (e.juego) { const g = await rezJuego(e.juego); if (!g) return json({ ok: false, error: 'no-existe' }, 404); uid = g.creador; nombre = g.nombre; }
      const u = await rezUsuario(uid); if (!u) return json({ ok: false, error: 'no-existe' }, 404);
      uid = u.id; nombre = u.nombre || nombre;
    } catch (err) { return json({ ok: false, error: 'rezona-caido' }, 502); }
    const ya = await env.DB.prepare('SELECT owner_id FROM jb_rz_vinculos WHERE rez_id = ? AND verificado = 1 AND owner_id != ?').bind(uid, d.id).first();
    if (ya) return json({ ok: false, error: 'ya-vinculado' }, 409);
    const codigo = 'JB-' + nuevoCodigo(6);
    await env.DB.prepare('INSERT INTO jb_rz_vinculos (owner_id, rez_id, nombre, bio_codigo, verificado, creado, snap) VALUES (?, ?, ?, ?, 0, ?, \'{}\') ' +
      'ON CONFLICT (owner_id) DO UPDATE SET rez_id = excluded.rez_id, nombre = excluded.nombre, bio_codigo = excluded.bio_codigo, verificado = 0, creado = excluded.creado, verif_at = NULL, snap = \'{}\', ult_chequeo = 0, juegos = 0')
      .bind(d.id, uid, nombre, codigo, ahora).run();
    return json({ ok: true, nombre, rezId: uid, codigoBio: codigo });
  }
  if (r === 'rezona/verificar' && req.method === 'POST') {
    const v = await env.DB.prepare('SELECT * FROM jb_rz_vinculos WHERE owner_id = ?').bind(d.id).first();
    if (!v) return json({ ok: false, error: 'sin-vinculo' }, 400);
    if (v.verificado) return json({ ok: true, verificado: true });
    if (ahora - (v.ult_chequeo || 0) < 8000) return json({ ok: false, error: 'espera' }, 429);
    await env.DB.prepare('UPDATE jb_rz_vinculos SET ult_chequeo = ? WHERE owner_id = ?').bind(ahora, d.id).run();
    let u; try { u = await rezUsuario(v.rez_id); } catch (e) { return json({ ok: false, error: 'rezona-caido' }, 502); }
    if (!u || !u.bio.toUpperCase().includes(v.bio_codigo)) return json({ ok: true, verificado: false });
    try { await env.DB.prepare('UPDATE jb_rz_vinculos SET verificado = 1, verif_at = ?, nombre = ?, ult_chequeo = 0, snap = \'{}\' WHERE owner_id = ?').bind(ahora, u.nombre || v.nombre, d.id).run(); }
    catch (e) { return json({ ok: false, error: 'ya-vinculado' }, 409); }   // (otro dueño lo verificó antes)
    // foto inicial de sus juegos: de acá en adelante cuenta lo nuevo
    try { const nv = await env.DB.prepare('SELECT * FROM jb_rz_vinculos WHERE owner_id = ?').bind(d.id).first(); await chequear(env, nv, entero(url.searchParams.get('tz'), -840, 840), ahora); } catch (e) { /* queda para el próximo chequeo */ }
    return json({ ok: true, verificado: true });
  }
  if (r === 'rezona/desvincular' && req.method === 'POST') {
    await env.DB.batch([env.DB.prepare('DELETE FROM jb_rz_vinculos WHERE owner_id = ?').bind(d.id), env.DB.prepare('DELETE FROM jb_progreso WHERE owner_id = ?').bind(d.id)]);
    return json({ ok: true });
  }
  return null;
}

// devuelve null si la ruta no es de misiones
export async function misionesApi(req, env, r, dueno) {
  const esBot = /^discord\/(register|unregister|activity|task-completed)$/.test(r);
  const esApp = r === 'misiones' || r === 'discord/codigo' || r === 'discord/desvincular' || /^rezona\/(vincular|verificar|desvincular)$/.test(r);
  if (!esBot && !esApp) return null;
  if (!env.DB) return json({ error: 'sin base' }, 503);
  if (esBot && req.method !== 'POST') return json({ error: 'método' }, 405);
  await tablas(env);
  return (esBot ? await bot(req, env, r) : await app(req, env, r, dueno)) || json({ error: 'ruta' }, 404);
}
