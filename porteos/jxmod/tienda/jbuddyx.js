// ---------------- JBuddyX: el bot de Discord de JBuddys, adentro del Worker ----------------
// Hace lo mismo que el bot de Node (rama claude/new-session-05q7ub, jbuddyx-bot/) pero sin servidor aparte, igual que JXBot:
//  · los comandos llegan por HTTP firmados con Ed25519 (POST /api/jbx/interacciones, clave pública JBUDDYX_PUBLIC_KEY);
//  · los mensajes y las reacciones los lee la puerta (jbuddyx_puerta.js, el Durable Object PuertaJB, con JBUDDYX_TOKEN).
// Comandos: /jxb código (vincular), /tasks, /jbuddy, /checkin, /leaderboard, /unlink, /ask pregunta, y para admins
// /jbx-config (canal de JBuddys, meta diaria de mensajes, pausa, zona horaria, mensaje fijo de bienvenida) y /jbx-lore
// (enseñarle cosas nuevas a /ask). Las misiones, los vínculos y los rayos viven en jbmisiones.js (tablas jb_*): acá sólo se
// llaman sus funciones (registrarDiscord, actividadDiscord, completarDiscord, desvincularDiscord, estadoDiscord…).
// Lo propio del bot (tablas jbx_*): la configuración de cada servidor, el contador de mensajes, el avance de cada misión,
// qué mensajes y reacciones ya se contaron, los intentos de código, los límites de /ask y lo que se le enseñó.
// Privacidad: sólo se cuenta a quien se vinculó con /jxb; el TEXTO de los mensajes nunca se guarda (sólo una huella corta
// del último, en memoria, para detectar repetidos); /unlink borra todo; /ask no guarda preguntas ni respuestas.
// Variables: JBUDDYX_PUBLIC_KEY (pública), JBUDDYX_TOKEN (secreto). Usa el binding de IA (AI) y la base (DB).
import { MISIONES_DISCORD, registrarDiscord, desvincularDiscord, actividadDiscord, completarDiscord, estadoDiscord, rankingDiscord, vinculoDiscord } from './jbmisiones.js';
import { API, traer, json, msg, efimero, diferido, EFIMERO, corto, usuarioDe, opciones, ROSA, AMARILLO, VIOLETA, VERDE, GRIS, ROJO } from './discord_base.js';
import { sistemaAsk } from './jbuddyx_lore.js';
import { emojiDe, FASES } from './jbuddyx_datos.js';

export const AZUL = 0x4ea8ff, PREMIUM = 0xa46bff;
export const JB_WEB = 'https://rezobox-tienda.holasoyjuniors365.workers.dev/jb/';
const ICONO = (n) => `${JB_WEB}ui/iconos/${n}.png`;
// (dónde se juega: JBuddys en Rezona y la APK de JXMod; en los mensajes van como «¡Jugá ya!» / «¡JUEGA JXMOD!», sin el link largo)
export const JUGAR_JB = 'https://web.rezona.ai/share/game/MTExMTQyODc';
export const APK_JXMOD = 'https://raw.githubusercontent.com/Juniorspro/Ports/claude/ports-continuation-dm754a/jxmod/JXModNativo.apk';
const IMG_BIENV = `${JB_WEB}rezona/bienvenida.jpg`;
const SITE = 'https://rezobox-tienda.holasoyjuniors365.workers.dev';
export const MIN = 60e3, DIA = 86400e3;
export const TOPE_DIA = 200, CADA_PREMIUM = 30, RAYOS_PREMIUM = 3, MIN_LETRAS = 8, MIN_DISTINTAS = 4;
export const INTENTOS = { max: 5, minutos: 15 };
export const LIM_ASK = { usuario: 5, minutos: 10, dia: 300 };
const MEM_MAX = 60, MEM_LARGO = 1000, MEM_TOTAL = 15000;
const MODELO_IA = '@cf/meta/llama-3.1-8b-instruct-fp8-fast';

// el servidor de pruebas arranca ya configurado (meta 3 y pausa 5 s); el de Rezona se configura con /jbx-config
export const SEMILLAS = { '1573901258845065298': { canal: '1578177486104166432', meta: 3, pausa: 5, reinicio: -180 },
  '1407656026022477845': { canal: '1578326171547074650', reinicio: -180 } };   // (Rezona: sólo en ☃️jbuddys)
const POR_DEFECTO = { canal: null, meta: 10, pausa: 30, reinicio: 0, bienv: null };

// ---------------- la API de Discord con el token de JBuddyX ----------------
export async function dcb(env, metodo, ruta, cuerpo) {
  const h = { Authorization: 'Bot ' + env.JBUDDYX_TOKEN, 'User-Agent': 'DiscordBot (https://rezona.ai, 1.0)' };
  if (cuerpo !== undefined) h['Content-Type'] = 'application/json';
  const r = await traer(env, API + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const t = await r.text(); let d = null; try { d = t ? JSON.parse(t) : null; } catch (e) { d = { texto: t }; }
  if (!r.ok) throw Object.assign(new Error(`Discord ${metodo} ${ruta}: ${r.status} ${corto(t, 200)}`), { status: r.status, d });
  return d;
}

// ---------------- la firma de Discord: Ed25519 sobre timestamp + cuerpo ----------------
const enc = new TextEncoder();
const deHex = (h) => new Uint8Array((h.match(/../g) || []).map((x) => parseInt(x, 16)));
let llave = null, llaveDe = '';
export async function firmaBien(env, req, cuerpo) {
  const sig = req.headers.get('X-Signature-Ed25519'), ts = req.headers.get('X-Signature-Timestamp');
  if (!sig || !ts || !/^[0-9a-f]{128}$/i.test(sig) || !/^\d{1,13}$/.test(ts)) return false;
  if (!llave || llaveDe !== env.JBUDDYX_PUBLIC_KEY) {
    const raw = deHex(env.JBUDDYX_PUBLIC_KEY);
    try { llave = await crypto.subtle.importKey('raw', raw, { name: 'Ed25519' }, false, ['verify']); }
    catch (e) { llave = await crypto.subtle.importKey('raw', raw, { name: 'NODE-ED25519', namedCurve: 'NODE-ED25519' }, false, ['verify']); }
    llaveDe = env.JBUDDYX_PUBLIC_KEY;
  }
  const alg = llave.algorithm && llave.algorithm.name === 'NODE-ED25519' ? 'NODE-ED25519' : 'Ed25519';
  return crypto.subtle.verify(alg, llave, deHex(sig), enc.encode(ts + cuerpo));
}

// ---------------- períodos (como periods.js del bot de Node) ----------------
export const claveDia = (ahora, off = 0) => new Date(ahora + off * 60000).toISOString().slice(0, 10);
export function claveSemana(ahora, off = 0) {
  const d = new Date(ahora + off * 60000), hoy = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const lunes = hoy - ((new Date(hoy).getUTCDay() + 6) % 7) * DIA, anio = new Date(lunes + 3 * DIA).getUTCFullYear();
  const j4 = Date.UTC(anio, 0, 4), l1 = j4 - ((new Date(j4).getUTCDay() + 6) % 7) * DIA;
  return `${anio}-W${String(Math.round((lunes - l1) / (7 * DIA)) + 1).padStart(2, '0')}`;
}

// ---------------- el filtro de mensajes que cuentan (sin guardar el texto) ----------------
export function normalizar(t) {
  return String(t || '').toLowerCase().replace(/https?:\/\/\S+/g, ' ').replace(/<a?:\w+:\d+>/g, ' ').replace(/<[@#&!]+\d+>/g, ' ').replace(/\s+/g, ' ').trim();
}
const huellaDe = (s) => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return 4294967296 * (2097151 & h2) + (h1 >>> 0); };
export const letrasDe = (t) => (normalizar(t).match(/[\p{L}\p{N}]/gu) || []);
// ¿es un mensaje de verdad? (largo y variedad; sin mirar repetidos ni pausa)
export const esReal = (t) => { const L = letrasDe(t); return L.length >= MIN_LETRAS && new Set(L).size >= MIN_DISTINTAS; };
// estado: Map usuario → { h, at } del último que contó (en memoria; el texto no se guarda)
export function evaluar(estado, usuario, texto, ahora, pausaMs) {
  if (!esReal(texto)) return { ok: false, motivo: letrasDe(texto).length < MIN_LETRAS ? 'corto' : 'poca-variedad' };
  const h = huellaDe(letrasDe(texto).join('')), prev = estado.get(usuario);
  if (prev && prev.h === h) return { ok: false, motivo: 'repetido' };
  if (prev && ahora - prev.at < pausaMs) return { ok: false, motivo: 'pausa' };
  estado.set(usuario, { h, at: ahora });
  return { ok: true };
}
const LINK_REZONA = /https?:\/\/([\w-]+\.)*rezona\.ai(\/|\b)/i;
export const esImagen = (a) => /^image\//i.test(a.content_type || '') || /\.(png|jpe?g|gif|webp|avif)$/i.test(a.filename || '');

// ---------------- las tablas ----------------
const listas = new WeakSet();
export async function tablasJB(env) {
  if (listas.has(env.DB)) return;
  await env.DB.batch([
    'CREATE TABLE IF NOT EXISTS jbx_conf (guild TEXT PRIMARY KEY, canal TEXT, meta INTEGER, pausa INTEGER, reinicio INTEGER, bienv TEXT, cambiado INTEGER)',
    'CREATE TABLE IF NOT EXISTS jbx_msgs (did TEXT PRIMARY KEY, dia TEXT, hoy INTEGER, sem TEXT, semana INTEGER, total INTEGER)',
    'CREATE TABLE IF NOT EXISTS jbx_prog (did TEXT, tarea TEXT, periodo TEXT, n INTEGER, hecha_at INTEGER, PRIMARY KEY (did, tarea, periodo))',
    'CREATE TABLE IF NOT EXISTS jbx_visto (did TEXT, tipo TEXT, ref TEXT, dia TEXT, PRIMARY KEY (did, tipo, ref))',
    'CREATE TABLE IF NOT EXISTS jbx_codigos (did TEXT PRIMARY KEY, fallos INTEGER, hasta INTEGER)',
    'CREATE TABLE IF NOT EXISTS jbx_ask (u TEXT, t INTEGER)',
    'CREATE INDEX IF NOT EXISTS jbx_ask_u ON jbx_ask (u, t)',
    'CREATE TABLE IF NOT EXISTS jbx_lore (id INTEGER PRIMARY KEY AUTOINCREMENT, texto TEXT, autor TEXT, t INTEGER)',
    'CREATE TABLE IF NOT EXISTS jbx_idioma (did TEXT PRIMARY KEY, lang TEXT)',
    'CREATE TABLE IF NOT EXISTS jbx_admins (did TEXT PRIMARY KEY, t INTEGER)',
  ].map((s) => env.DB.prepare(s)));
  listas.add(env.DB);
}

// ---------------- la configuración de cada servidor ----------------
const cacheConf = new Map();
export const olvidarConf = (g) => { if (g) cacheConf.delete(g); else cacheConf.clear(); };
export async function confDe(env, guild) {
  const c = cacheConf.get(guild); if (c && Date.now() - c.t < 20e3) return c.v;
  await tablasJB(env);
  const f = await env.DB.prepare('SELECT * FROM jbx_conf WHERE guild = ?1').bind(String(guild || '')).first();
  const v = { ...POR_DEFECTO, ...(SEMILLAS[guild] || {}), ...(f ? { canal: f.canal || (SEMILLAS[guild] || {}).canal || null, meta: f.meta, pausa: f.pausa, reinicio: f.reinicio, bienv: f.bienv || null } : {}), guild };
  cacheConf.set(guild, { t: Date.now(), v }); return v;
}
async function guardarConf(env, guild, cambios) {
  const n = { ...(await confDe(env, guild)), ...cambios };
  await env.DB.prepare('INSERT INTO jbx_conf (guild, canal, meta, pausa, reinicio, bienv, cambiado) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(guild) DO UPDATE SET canal = ?2, meta = ?3, pausa = ?4, reinicio = ?5, bienv = ?6, cambiado = ?7')
    .bind(guild, n.canal, n.meta, n.pausa, n.reinicio, n.bienv, Date.now()).run();
  olvidarConf(guild); return confDe(env, guild);
}

// ---------------- las misiones de Discord (la lista es la de jbmisiones.js) con textos lindos ----------------
const DECO = {
  dc_checkin: ['✅', 'Check-in diario', 'Hacé /checkin en el canal de JBuddys', VERDE],
  dc_msgs10: ['💬', 'Charlita', 'Escribí {n} mensajes de verdad en el servidor', AZUL],
  dc_msgs30: ['🗣️', 'Charla grande', 'Escribí {n} mensajes de verdad en el servidor', VIOLETA],
  dc_msgs100: ['🌟', 'Estrella de la comunidad', 'Escribí {n} mensajes de verdad en el servidor', AMARILLO],
  dc_imagen: ['📸', 'Mostrá tu JBuddy', 'Subí una captura de tu JBuddy en el canal de JBuddys', ROSA],
  dc_link_rezona: ['🔗', 'Creación de Rezona', 'Compartí en el canal de JBuddys el link de algo que hiciste en Rezona', AMARILLO],
  dc_reaccion: ['💖', 'Repartí amor', 'Reaccioná a {n} mensajes de otras personas', ROSA],
  dc_responder: ['↩️', 'Entrá en la charla', 'Respondele a {n} mensajes de otras personas', AZUL],
  dc_ask: ['🔮', 'Preguntale al bot', 'Hacé una pregunta con /ask', VIOLETA],
};
// la lista del día para un servidor: la meta diaria de mensajes (conf.meta) es la de la primera misión de mensajes; las otras escalan (x3 y x10)
export function misionesDe(conf) {
  const base = Math.min(...MISIONES_DISCORD.filter((m) => m.type === 'messages').map((m) => m.goal));
  return MISIONES_DISCORD.map((m) => {
    const d = DECO[m.id] || ['🎯', m.title, m.es || m.how, VIOLETA];
    const goal = m.type === 'messages' ? Math.max(1, Math.round(conf.meta * m.goal / base)) : m.goal;
    return { ...m, goal, emoji: d[0], nombre: d[1], texto: d[2].replace('{n}', String(goal)), color: d[3] };
  });
}
export const barra = (n, meta, largo = 10) => { const f = meta > 0 ? Math.max(0, Math.min(largo, Math.round((n / meta) * largo))) : 0; return '▰'.repeat(f) + '▱'.repeat(largo - f); };

// ---------------- avance y cumplimiento de misiones ----------------
async function avanzar(env, did, mision, cant, ahora, conf) {
  const key = claveDia(ahora, conf.reinicio);
  await env.DB.prepare('INSERT OR IGNORE INTO jbx_prog (did, tarea, periodo, n, hecha_at) VALUES (?1, ?2, ?3, 0, NULL)').bind(did, mision.id, key).run();
  await env.DB.prepare('UPDATE jbx_prog SET n = MIN(?4, n + ?5) WHERE did = ?1 AND tarea = ?2 AND periodo = ?3 AND hecha_at IS NULL').bind(did, mision.id, key, mision.goal, cant).run();
  const fin = await env.DB.prepare('UPDATE jbx_prog SET hecha_at = ?4 WHERE did = ?1 AND tarea = ?2 AND periodo = ?3 AND hecha_at IS NULL AND n >= ?5').bind(did, mision.id, key, ahora, mision.goal).run();
  if (!fin.meta || !fin.meta.changes) return null;
  // cumplida: se suma con las funciones de misiones (cada 30 misiones, 3 rayos premium)
  const est = await estadoDiscord(env, did, ahora, key); if (!est) return null;
  const n = est.total + 1, premium = n % CADA_PREMIUM === 0 ? RAYOS_PREMIUM : 0;
  const r = await completarDiscord(env, { completionId: `jbx-${did}-${mision.id}-${key}`, discordId: did, taskId: mision.id, periodKey: key, blueRays: mision.blueRays, premiumRays: premium, at: ahora }, ahora);
  if (!r || !r.ok || r.ignorada || !r.nueva) return null;
  return { taskId: mision.id, nombre: mision.nombre, emoji: mision.emoji, blueRays: mision.blueRays, premiumRays: premium, total: n, jugador: est.nombre };
}
async function avanzarTipo(env, did, tipo, ahora, conf, extra = {}, cant = 1) {
  const hechas = [];
  for (const m of misionesDe(conf).filter((x) => x.type === tipo && (!x.command || x.command === extra.command))) { const c = await avanzar(env, did, m, cant, ahora, conf); if (c) hechas.push(c); }
  return hechas;
}
const hechaHoy = async (env, did, id, key) => !!(await env.DB.prepare('SELECT 1 AS s FROM jbx_prog WHERE did = ?1 AND tarea = ?2 AND periodo = ?3 AND hecha_at IS NOT NULL').bind(did, id, key).first());

// el festejo (sin mencionar a nadie: <@id> se ve como nombre pero allowed_mentions está vacío)
export function embedFestejo(did, comps) {
  const rayos = comps.reduce((a, c) => a + c.blueRays, 0), prem = comps.reduce((a, c) => a + c.premiumRays, 0);
  const lineas = comps.map((c) => `${c.emoji} **${c.nombre}** · +${c.blueRays} ⚡`);
  return { title: comps.length > 1 ? '🎉✨ ¡Varias misiones de una! ✨🎉' : '🎉✨ ¡Misión cumplida! ✨🎉', color: prem ? PREMIUM : AZUL,
    description: `¡Bien ahí, <@${did}>! 🙌\n${lineas.join('\n')}\n\n⚡ **+${rayos}** rayos azules${prem ? `\n💎 **+${prem}** rayos premium (¡${CADA_PREMIUM} misiones!) 🎊` : ''}`,
    thumbnail: { url: ICONO(prem ? 'rayo_premium' : 'rayo') }, footer: { text: 'JBuddyX · los rayos se ven en la app JBuddys 🐾' } };
}
async function festejar(env, did, comps, canal, responderA) {
  if (!comps.length || !canal) return;
  const cuerpo = { embeds: [embedFestejo(did, comps)], allowed_mentions: { parse: [] } };
  if (responderA) cuerpo.message_reference = { message_id: responderA, fail_if_not_exists: false };
  await dcb(env, 'POST', `/channels/${canal}/messages`, cuerpo).catch((e) => console.error('jbx festejo', e.message));
}

// ---------------- la memoria del gateway (la puerta tiene una; las pruebas, otra) ----------------
export const crearMem = () => ({ vinc: new Map(), cont: new Map(), spam: new Map(), avisados: new Map() });
export function olvidarJugador(mem, id) { mem.vinc.delete(id); mem.cont.delete(id); mem.spam.delete(id); }
async function vinculado(env, mem, did, ahora) {
  const c = mem.vinc.get(did);
  if (c && ahora - c.t < (c.v ? 5 * MIN : 20e3)) return c.v;
  const v = await vinculoDiscord(env, did).catch(() => null);
  if (mem.vinc.size > 5000) mem.vinc.clear();
  mem.vinc.set(did, { v, t: ahora }); return v;
}
async function leerCont(env, did) { return env.DB.prepare('SELECT * FROM jbx_msgs WHERE did = ?1').bind(did).first(); }
function alDia(f, ahora, off) {
  const dia = claveDia(ahora, off), sem = claveSemana(ahora, off);
  return { dia, sem, hoy: f && f.dia === dia ? f.hoy : 0, semana: f && f.sem === sem ? f.semana : 0, total: f ? f.total : 0 };
}
// cuenta un mensaje (tope diario) y lo avisa a las funciones de misiones
async function contar(env, mem, did, ahora, conf) {
  let c = mem.cont.get(did);
  if (!c) c = alDia(await leerCont(env, did), ahora, conf.reinicio);
  else c = { ...alDia({ dia: c.dia, hoy: c.hoy, sem: c.sem, semana: c.semana, total: c.total }, ahora, conf.reinicio) };
  if (c.hoy >= TOPE_DIA) { mem.cont.set(did, c); return null; }
  c.hoy++; c.semana++; c.total++; mem.cont.set(did, c);
  await env.DB.prepare('INSERT INTO jbx_msgs (did, dia, hoy, sem, semana, total) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(did) DO UPDATE SET dia = ?2, hoy = ?3, sem = ?4, semana = ?5, total = ?6').bind(did, c.dia, c.hoy, c.sem, c.semana, c.total).run();
  await actividadDiscord(env, { day: c.dia, players: [{ discordId: did, messagesToday: c.hoy, messagesWeek: c.semana, messagesTotal: c.total }] }, ahora);
  return c;
}

// ---------------- un mensaje nuevo en un servidor ----------------
// → null si no se mira (bot, privado, sin vincular), o { contado, completadas }
export async function procesarMensaje(env, m, mem, ahora = Date.now()) {
  if (!m || !m.author || m.author.bot || m.webhook_id || !m.guild_id) return null;
  await tablasJB(env);
  const did = m.author.id; if (!(await vinculado(env, mem, did, ahora))) return null;
  const conf = await confDe(env, m.guild_id), texto = String(m.content || '');
  const enCanal = !conf.canal || conf.canal === m.channel_id, out = { contado: false, completadas: [] };
  if (evaluar(mem.spam, did, texto, ahora, conf.pausa * 1000).ok && await contar(env, mem, did, ahora, conf)) {
    out.contado = true; out.completadas.push(...await avanzarTipo(env, did, 'messages', ahora, conf));
  }
  if (enCanal) {
    if ((m.attachments || []).some(esImagen)) out.completadas.push(...await avanzarTipo(env, did, 'image', ahora, conf));
    if (LINK_REZONA.test(texto)) out.completadas.push(...await avanzarTipo(env, did, 'rezona_link', ahora, conf));
  }
  // responderle a otra persona (un mensaje distinto cada vez, que no sea un bot ni uno mismo, y que sea un mensaje de verdad)
  const ref = m.referenced_message;
  if (ref && ref.id && ref.author && !ref.author.bot && ref.author.id !== did && esReal(texto) && await primeraVez(env, did, 'p', ref.id, ahora, conf)) {
    out.completadas.push(...await avanzarTipo(env, did, 'reply', ahora, conf));
  }
  await festejar(env, did, out.completadas, conf.canal || m.channel_id, (conf.canal || m.channel_id) === m.channel_id ? m.id : null);
  return out;
}
async function primeraVez(env, did, tipo, ref, ahora, conf) {
  const r = await env.DB.prepare('INSERT OR IGNORE INTO jbx_visto (did, tipo, ref, dia) VALUES (?1, ?2, ?3, ?4)').bind(did, tipo, String(ref), claveDia(ahora, conf.reinicio)).run();
  return !!(r.meta && r.meta.changes);
}
// una reacción (GUILD_MESSAGE_REACTIONS): cuenta si es a un mensaje de otra persona (que no sea un bot) y es la primera vez en ese mensaje
export async function procesarReaccion(env, r, mem, yo, ahora = Date.now()) {
  if (!r || !r.guild_id || !r.user_id || !r.message_id || r.user_id === yo) return null;
  const autor = r.message_author_id; if (!autor || autor === r.user_id || autor === yo) return null;
  if (r.member && r.member.user && r.member.user.bot) return null;
  await tablasJB(env);
  if (!(await vinculado(env, mem, r.user_id, ahora))) return null;
  const conf = await confDe(env, r.guild_id);
  if (!(await primeraVez(env, r.user_id, 'r', r.message_id, ahora, conf))) return { completadas: [] };
  const completadas = await avanzarTipo(env, r.user_id, 'reaction', ahora, conf);
  await festejar(env, r.user_id, completadas, conf.canal || r.channel_id, null);
  return { completadas };
}

// ---------------- /ask: límites, lore enseñado, IA ----------------
export async function cupoAsk(env, u, ahora = Date.now()) {
  await tablasJB(env);
  const rec = (await env.DB.prepare('SELECT t FROM jbx_ask WHERE u = ?1 AND t > ?2 ORDER BY t').bind(u, ahora - LIM_ASK.minutos * MIN).all()).results || [];
  if (rec.length >= LIM_ASK.usuario) return { ok: false, motivo: 'usuario', minutos: Math.max(1, Math.ceil((rec[0].t + LIM_ASK.minutos * MIN - ahora) / MIN)) };
  const d = await env.DB.prepare('SELECT COUNT(*) AS n FROM jbx_ask WHERE t > ?1').bind(ahora - DIA).first();
  if (d && d.n >= LIM_ASK.dia) return { ok: false, motivo: 'dia' };
  await env.DB.batch([env.DB.prepare('INSERT INTO jbx_ask (u, t) VALUES (?1, ?2)').bind(u, ahora), env.DB.prepare('DELETE FROM jbx_ask WHERE t < ?1').bind(ahora - 2 * DIA)]);
  return { ok: true };
}
export const textoCupo = (c) => c.motivo === 'dia' ? '😴 Hoy contesté un montón de preguntas y me quedé sin pila. ¡Preguntame de nuevo mañana!' : `⏳ Preguntaste mucho en poco rato. Probá de nuevo en **${c.minutos} min**.`;
let memCache = null, memT = 0;
export async function lores(env) {
  if (memCache && Date.now() - memT < 60e3) return memCache;
  await tablasJB(env); memCache = (await env.DB.prepare('SELECT id, texto, autor, t FROM jbx_lore ORDER BY id').all()).results || []; memT = Date.now(); return memCache;
}
export async function loreAgregar(env, autor, texto) {
  texto = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!texto) return { ok: false, texto: 'Decime qué querés que aprenda.' };
  if (texto.length > MEM_LARGO) return { ok: false, texto: `Es muy largo (${texto.length} letras): partilo en datos de hasta ${MEM_LARGO}.` };
  memCache = null; const L = await lores(env);
  if (L.length >= MEM_MAX) return { ok: false, texto: `Ya sé ${MEM_MAX} cosas extra, que es el tope: borrá alguna con /jbx-lore borrar.` };
  if (L.reduce((a, m) => a + m.texto.length, 0) + texto.length > MEM_TOTAL) return { ok: false, texto: 'El lore extra está lleno (por largo): borrá o acortá algún dato.' };
  const r = await env.DB.prepare('INSERT INTO jbx_lore (texto, autor, t) VALUES (?1, ?2, ?3)').bind(texto, String(autor || ''), Date.now()).run(); memCache = null;
  const id = r && r.meta && r.meta.last_row_id; return { ok: true, id, texto: `📚 ¡Anotado${id ? ` (dato ${id})` : ''}! Ya lo uso para contestar.` };
}
export async function loreBorrar(env, id) {
  await tablasJB(env); const r = await env.DB.prepare('DELETE FROM jbx_lore WHERE id = ?1').bind(Number(id) || 0).run(); memCache = null;
  return r && r.meta && r.meta.changes ? { ok: true, texto: `🗑️ Listo, me olvidé del dato ${id}.` } : { ok: false, texto: `No tengo ningún dato ${id}. Los números están en /jbx-lore ver.` };
}
export async function loreLista(env) {
  memCache = null; const L = await lores(env);
  if (!L.length) return '📚 Todavía no me enseñaron nada aparte del lore de fábrica. Sumá datos con **/jbx-lore agregar**.';
  let t = `📚 Lo que me enseñaron (${L.length} de ${MEM_MAX}):`;
  for (const m of L) { const l = `\n**${m.id}.** ${corto(m.texto, 160)}`; if (t.length + l.length > 1800) { t += '\n…'; break; } t += l; }
  return t + '\nPara borrar uno: **/jbx-lore borrar** y el número.';
}
const limpiarIA = (t) => String(t || '').replace(/@(everyone|here)/g, '@​$1').replace(/<@/g, '<@​').trim();
export function recortar(t, n = 1500) {
  t = String(t || '').trim(); if (t.length <= n) return t;
  const c = t.slice(0, n), fin = Math.max(c.lastIndexOf('\n'), c.lastIndexOf('. ')); return (fin > n * 0.6 ? c.slice(0, fin + 1) : c).trimEnd() + ' …';
}
// la IA buena (Gemini con la clave del dueño) la pone worker.js al arrancar; si no hay o no contesta, Workers AI
let iaBuena = null;
export const ponerIAJbx = (f) => { iaBuena = f; };
// (el idioma que eligió cada uno con /jesp o /jen; sin elegir, el del mensaje)
export async function idiomaDe(env, did) { if (!did || !env.DB) return null; try { await tablasJB(env); const r = await env.DB.prepare('SELECT lang FROM jbx_idioma WHERE did = ?1').bind(String(did)).first(); return r ? r.lang : null; } catch (e) { return null; } }
async function ponerIdioma(env, did, lang) { await tablasJB(env); await env.DB.prepare('INSERT INTO jbx_idioma (did, lang) VALUES (?1, ?2) ON CONFLICT(did) DO UPDATE SET lang = ?2').bind(String(did), lang).run(); }
// (la charla de cada uno: los últimos intercambios, para que se acuerde de qué venían hablando)
const charlas = new Map();
function conCharla(did, texto) { const h = charlas.get(did) || []; if (!h.length) return texto; return 'Lo que veníamos charlando:\n' + h.map((x) => `${x.q ? 'Persona' : 'Vos (JBuddyX)'}: ${x.t}`).join('\n') + '\n\nLo nuevo que te escribe: ' + texto; }
function anotarCharla(did, q, r) { if (!did) return; const h = (charlas.get(did) || []).concat([{ q: true, t: corto(q, 300) }, { q: false, t: corto(r, 300) }]).slice(-8); charlas.set(did, h); if (charlas.size > 3000) charlas.delete(charlas.keys().next().value); }
export async function generarRespuesta(env, texto, nombre, did) {
  if (!env.AI && !iaBuena) return { ok: false, texto: '🔌 Todavía no tengo la IA prendida. Probá más tarde.' };
  try {
    const sis = sistemaAsk(await lores(env), nombre, await idiomaDe(env, did)); const orig = texto; texto = conCharla(did, String(texto).slice(0, 500));
    if (iaBuena) { try { const g = recortar(limpiarIA(await iaBuena(env, sis, String(texto).slice(0, 2600)))); if (g) { anotarCharla(did, orig, g); return { ok: true, texto: g }; } } catch (e) { console.error('jbx gemini', e && e.message); } }
    if (!env.AI) return { ok: false, texto: '😵 Mi cerebro está desconectado un ratito. Probá en un minuto.' };
    const o = await env.AI.run(MODELO_IA, { messages: [{ role: 'system', content: sis }, { role: 'user', content: String(texto).slice(0, 2600) }], max_tokens: 380, temperature: 0.6 });
    const t = recortar(limpiarIA(o && (o.response || o.result))); if (t) anotarCharla(did, orig, t);
    return t ? { ok: true, texto: t } : { ok: false, texto: '🤔 No se me ocurrió nada. Probá preguntarlo de otra forma.' };
  } catch (e) { console.error('jbx ia', e && e.message); return { ok: false, texto: '😵 Mi cerebro está desconectado un ratito. Probá en un minuto.' }; }
}
const embedRespuesta = (texto, pregunta, extra) => ({ title: '🔮 JBuddyX responde', description: texto, color: VIOLETA, thumbnail: { url: ICONO('charla') },
  fields: [{ name: '❓ Tu pregunta', value: corto(pregunta, 200) }, ...(extra ? [{ name: '🎉 ¡Misión!', value: extra }] : [])], footer: { text: 'JBuddyX · charlá conmigo: mencioname o respondé a mis mensajes 🐾' } });
const lineaFestejo = (comps) => comps.map((c) => `${c.emoji} **${c.nombre}** · +${c.blueRays} ⚡${c.premiumRays ? ` · 💎 +${c.premiumRays}` : ''}`).join('\n');
// /ask: lo hace la puerta (el pedido ya contestó «pensando…»)
export async function contestarAsk(env, j, ahora = Date.now()) {
  const r = await generarRespuesta(env, j.texto, j.nombre, j.usuario);
  let extra = '';
  if (r.ok && j.guild) { try { const conf = await confDe(env, j.guild); if (await vinculado(env, crearMem(), j.usuario, ahora)) extra = lineaFestejo(await avanzarTipo(env, j.usuario, 'command', ahora, conf, { command: 'ask' })); } catch (e) { console.error('jbx ask misión', e.message); } }
  await dcb(env, 'PATCH', `/webhooks/${j.app}/${j.token}/messages/@original`, { embeds: [r.ok ? embedRespuesta(r.texto, j.texto, extra) : { description: r.texto, color: ROJO }], allowed_mentions: { parse: [] } });
}
// que lo mencionen en el canal de JBuddys
export async function manejarMencion(env, m, yo, mem, ahora = Date.now()) {
  if (!m || !m.author || m.author.bot || m.webhook_id || !m.guild_id || !yo) return null;
  const respondeAlBot = !!(m.referenced_message && m.referenced_message.author && m.referenced_message.author.id === yo);
  if (!respondeAlBot && !(m.mentions || []).some((u) => u.id === yo) && !new RegExp(`<@!?${yo}>`).test(m.content || '')) return null;
  const conf = await confDe(env, m.guild_id); if (conf.canal && conf.canal !== m.channel_id) return null;
  const q = String(m.content || '').replace(new RegExp(`<@!?${yo}>`, 'g'), ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  const resp = (cuerpo) => dcb(env, 'POST', `/channels/${m.channel_id}/messages`, { allowed_mentions: { parse: [] }, message_reference: { message_id: m.id, fail_if_not_exists: false }, ...cuerpo });
  if (q.length < 2) { await resp({ content: '¡Acá estoy! 👋 Preguntame algo de JBuddys, por ejemplo: «qué son los rayos azules».' }); return { tipo: 'vacio' }; }
  const c = await cupoAsk(env, m.author.id, ahora);
  if (!c.ok) {
    const k = c.motivo + (c.minutos || ''); if (mem.avisados.get(m.author.id) === k) return { tipo: 'espera-callado' };
    if (mem.avisados.size > 2000) mem.avisados.clear(); mem.avisados.set(m.author.id, k);
    await resp({ content: textoCupo(c) }); return { tipo: 'espera' };
  }
  dcb(env, 'POST', `/channels/${m.channel_id}/typing`).catch(() => {});
  const nombre = (m.member && m.member.nick) || m.author.global_name || m.author.username;
  const r = await generarRespuesta(env, q, nombre, m.author.id);
  let extra = '';
  if (r.ok && await vinculado(env, mem, m.author.id, ahora)) extra = lineaFestejo(await avanzarTipo(env, m.author.id, 'command', ahora, conf, { command: 'ask' }));
  await resp({ embeds: [r.ok ? embedRespuesta(r.texto, q, extra) : { description: r.texto, color: ROJO }] });
  return { tipo: 'ia', ok: r.ok };
}

// ---------------- los datos del JBuddy del jugador ----------------
export async function jbuddyDe(env, ownerId) {
  try {
    const o = await env.DB.prepare('SELECT datos FROM jb_duenos WHERE id = ?').bind(ownerId).first();
    const d = JSON.parse((o && o.datos) || '{}') || {}, m = d.mascota || {}, l = (Array.isArray(d.mascotas) && d.mascotas[0]) || {};
    let foto = null;
    try { const c = await env.DB.prepare('SELECT clave, t FROM jb_caps WHERE id = ?').bind(ownerId).first(); if (c && c.clave) foto = `${JB_WEB}api/cap/${c.clave}.jpg?t=${c.t}`; } catch (e) { foto = null; }
    return { id: String(m.id || l.id || ''), nombre: String(m.nombre || l.nombre || '').slice(0, 24), fase: Math.max(1, Math.min(3, (m.fase | 0) || (l.fase | 0) || 1)), nivel: Math.max(1, l.nivel | 0 || 1), rareza: String(l.rareza || ''), foto };
  } catch (e) { return { id: '', nombre: '', fase: 1, nivel: 1, rareza: '', foto: null }; }
}
// rarezas (las mismas de la app)
export const RZ = { comun: { n: 'Común', e: '⚪', color: 0x8fa3b8 }, raro: { n: 'Raro', e: '🔵', color: 0x2f8cff }, epico: { n: 'Épico', e: '🟣', color: 0xa24dff }, legendario: { n: 'Legendario', e: '🌟', color: 0xf5a300 } };
// la foto del JBuddy: la saca la app (Galería → tu JBuddy → «Mandar foto a Discord», y sola cada tanto) y queda en /jb/api/cap
export const fotoJBuddy = (env, j) => (j && j.foto) || null;

// ---------------- adornos de los mensajes ----------------
const PIE = { text: 'JBuddyX · JBuddys 🐾' };
const ahoraISO = () => new Date().toISOString();
const emb = (o) => ({ color: VIOLETA, footer: PIE, timestamp: ahoraISO(), ...o });
const btn = (label, emoji, id) => ({ type: 2, style: 1, label, emoji: { name: emoji }, custom_id: id });
const enlace = (label, emoji, url) => ({ type: 2, style: 5, label, emoji: { name: emoji }, url });
const fila = (...c) => [{ type: 1, components: c }];
const BOTONES = fila(btn('Mis misiones', '📋', 'jbx:tareas'), btn('Mi JBuddy', '🐾', 'jbx:jbuddy'), btn('Ranking', '🏆', 'jbx:rank'), enlace('¡Jugá JBuddys ya!', '🐾', JUGAR_JB));
const privado = (embeds, components) => msg({ flags: EFIMERO, embeds, components, allowed_mentions: { parse: [] } });
const publico = (embeds, components) => msg({ embeds, components, allowed_mentions: { parse: [] } });
const COMO_VINCULAR = 'Abrí **JBuddys**, tocá **Misión de Discord** para sacar tu código y escribí acá `/jxb` y el código. 🔑';
const NO_VINCULADO = () => privado([emb({ title: '🔒 Todavía no estás vinculado', color: GRIS, description: COMO_VINCULAR, thumbnail: { url: ICONO('tareas') } })], fila(enlace('¡Jugá JBuddys ya!', '🐾', JUGAR_JB)));
export function embedBienvenida(conf) {
  const c = conf.canal ? `<#${conf.canal}>` : 'el canal de JBuddys';
  return emb({ title: '🐾✨ ¡Bienvenid@ a JBuddys! ✨🐾', color: ROSA, thumbnail: { url: ICONO('regalo') },
    description: `Acá completás misiones de Discord y ganás **rayos** para tu JBuddy. ⚡💎\n\n**1️⃣ Sacá tu código** 🔑\nEn la app JBuddys tocá **Misión de Discord**.\n**2️⃣ Vinculate** 🔗\nEscribí \`/jxb\` y tu código (nadie lo ve).\n**3️⃣ ¡A jugar!** 🎮\nUsá \`/tasks\` para ver tus misiones y \`/checkin\` en ${c} todos los días.\n\n**Cómo se cuentan los mensajes** 💬\n• 8 letras o más, nada repetido\n• una pausa de ${conf.pausa} s entre uno y otro\n• hasta ${TOPE_DIA} por día\n• ¡el texto nunca se guarda! 🙈\n\n**Más misiones** 🎯\n📸 subí una captura de tu JBuddy · 🔗 compartí algo de Rezona · 💖 reaccioná · ↩️ respondé a otros\n\n**Y además** 🔮\nPreguntame lo que quieras con \`/ask\` (o mencionándome acá).\n\n🚪 \`/unlink\` te desvincula y borra tus datos del bot.` });
}

// ---------------- /jbuddinfo y la bienvenida a cada uno que entra ----------------
const LINKS = () => fila(enlace('¡Jugá JBuddys ya!', '🐾', JUGAR_JB), enlace('¡JUEGA JXMOD!', '🎮', APK_JXMOD));
export function embedsInfo(conf, lang) {
  if (lang === 'en') return embedsInfoEn(conf);
  const canal = conf && conf.canal ? `<#${conf.canal}>` : 'el canal de JBuddys';
  return [
    emb({ title: '🐾 JBuddys · tu mascota 3D', color: ROSA, image: { url: IMG_BIENV },
      description: `**[¡Jugá JBuddys ya!](${JUGAR_JB})** 🐣 Abrí tu huevo en Rezona, cuidalo y hacelo crecer.\n**[¡JUEGA JXMOD!](${APK_JXMOD})** 🎮 El sandbox para Android donde tu JBuddy te acompaña, pelea y gana oro.` }),
    emb({ title: '🔗 Conectá tu JBuddy a JXMod', color: AZUL,
      description: '**1.** En JBuddys andá a **Ajustes → Vincular con JXMod** y copiá tu **código de 6 letras**. 🔑\n' +
        '**2.** Bajá e instalá JXMod con el botón **¡JUEGA JXMOD!** 📲\n' +
        '**3.** En JXMod tocá la casilla **JBuddy** (la 5 de la barra de abajo) y pegá el código. ✍️\n' +
        '**4.** ¡Listo! Te sigue por el lobby, te habla, te deja regalos, pelea con los JBuddys de otros y gana **oro** para la app (hasta 20 por día). 🏆\n' +
        '*Su nivel y sus habilidades se actualizan solos cada minuto.* Para cambiarlo, poné otro código; para soltarlo, borralo.' }),
    emb({ title: '📈 Cómo mejorar tu JBuddy', color: VERDE,
      description: '🍔 **Cuidalo:** darle de comer, mimarlo, bañarlo y que duerma le suma **XP** y sube de nivel (hasta el **30**).\n' +
        '🎮 **Minijuegos y tareas** de la app: monedas y **rayos** ⚡.\n' +
        '💎 **Rayos premium → Habilidades:** fuerza, velocidad, defensa, energía, carisma y suerte. Con más habilidades sube de **fase** (1 → 3) y cambia su look.\n' +
        '⚔️ **En JXMod** el nivel, la fuerza y la defensa pesan en las peleas: un JBuddy cuidado pega más fuerte.\n' +
        '🥚 **Nivel 30 y fase 3** destraban la Galería y otro huevo.' }),
    emb({ title: '🎯 Tus misiones de Discord', color: PREMIUM,
      description: `**1.** En JBuddys tocá **Misión de Discord** y copiá tu código.\n**2.** Escribí \`/jxb\` y pegalo (sólo vos lo ves). 🔒\n**3.** Cumplí misiones charlando en ${canal}, reaccionando, haciendo \`/checkin\`, mostrando tu JBuddy con \`/cap\`…\n\n` +
        `⚡ Cada misión te da **rayos azules**; cada **${CADA_PREMIUM}** misiones, **${RAYOS_PREMIUM} rayos premium** 💎.\n` +
        '📋 `/tasks` tus misiones · 🐾 `/jbuddy` tu progreso · 📸 `/cap` foto · 🏆 `/leaderboard` ranking · 🔮 `/ask` preguntale a JBuddyX · ℹ️ `/jbuddinfo` esto mismo' }),
  ];
}
export function embedsInfoEn(conf) {
  const canal = conf && conf.canal ? `<#${conf.canal}>` : 'the JBuddys channel';
  return [
    emb({ title: '🐾 JBuddys · your 3D pet', color: ROSA, image: { url: IMG_BIENV },
      description: `**[Play JBuddys now!](${JUGAR_JB})** 🐣 Hatch your egg on Rezona, take care of it and watch it grow.\n**[PLAY JXMOD!](${APK_JXMOD})** 🎮 The Android sandbox where your JBuddy follows you, battles and earns gold.` }),
    emb({ title: '🔗 Link your JBuddy to JXMod', color: AZUL,
      description: '**1.** In JBuddys go to **Settings → Link with JXMod** and copy your **6-letter code**. 🔑\n' +
        '**2.** Download and install JXMod with the **PLAY JXMOD!** button. 📲\n' +
        '**3.** In JXMod tap the **JBuddy** slot (number 5 on the bottom bar) and paste the code. ✍️\n' +
        '**4.** Done! It follows you around the lobby, talks, drops gifts, battles other JBuddies and earns **gold** for the app (up to 20 a day). 🏆\n' +
        '*Its level and skills update by themselves every minute.* To change it, enter another code; to release it, clear it.' }),
    emb({ title: '📈 How to level up your JBuddy', color: VERDE,
      description: '🍔 **Take care of it:** feeding, cuddling, bathing and sleeping give **XP** and level it up (up to **30**).\n' +
        '🎮 **Minigames and tasks** in the app: coins and **lightning** ⚡.\n' +
        '💎 **Premium lightning → Skills:** strength, speed, defense, energy, charisma and luck. More skills raise its **phase** (1 → 3) and change its look.\n' +
        '⚔️ **In JXMod** level, strength and defense matter in battles: a well-cared JBuddy hits harder.\n' +
        '🥚 **Level 30 and phase 3** unlock the Gallery and a new egg.' }),
    emb({ title: '🎯 Your Discord missions', color: PREMIUM,
      description: `**1.** In JBuddys tap **Discord Mission** and copy your code.\n**2.** Type \`/jxb\` and paste it (only you can see it). 🔒\n**3.** Complete missions by chatting in ${canal}, reacting, doing \`/checkin\`, showing your JBuddy with \`/cap\`…\n\n` +
        `⚡ Each mission gives **blue lightning**; every **${CADA_PREMIUM}** missions, **${RAYOS_PREMIUM} premium lightning** 💎.\n` +
        '📋 `/tasks` missions · 🐾 `/jbuddy` progress · 📸 `/cap` photo · 🏆 `/leaderboard` ranking · 🔮 `/ask` or mention me to chat · 🌐 `/jesp` `/jen` language' }),
  ];
}
const LINKS_EN = () => fila(enlace('Play JBuddys now!', '🐾', JUGAR_JB), enlace('PLAY JXMOD!', '🎮', APK_JXMOD));
async function cmdInfo(env, it) { const u = usuarioDe(it); const conf = it.guild_id ? await confDe(env, it.guild_id) : {}; const lang = await idiomaDe(env, u.id);
  return msg({ embeds: embedsInfo(conf, lang), components: lang === 'en' ? LINKS_EN() : LINKS(), allowed_mentions: { parse: [] } }); }
async function cmdIdioma(env, it, lang) {
  const u = usuarioDe(it); await ponerIdioma(env, u.id, lang);
  return privado([emb(lang === 'en' ? { title: '🌐 English it is!', color: AZUL, description: 'From now on I\'ll talk to you in **English**: `/jbuddinfo`, the chat and my answers. Use `/jesp` to switch back to Spanish.' }
    : { title: '🌐 ¡Listo, en castellano!', color: AZUL, description: 'Desde ahora te hablo en **castellano**: `/jbuddinfo`, la charla y mis respuestas. Usá `/jen` para pasar a inglés.' })]);
}
// (GUILD_MEMBER_ADD: un mensaje en el canal de JBuddys —o el del sistema— que lo nombra, le explica todo y le muestra a los JBuddys)
export async function bienvenidaMiembro(env, d, sistema) {
  const u = d.user || {}; if (!u.id || u.bot || !d.guild_id) return;
  const conf = await confDe(env, d.guild_id); const canal = conf.canal || sistema; if (!canal) return;
  const nombre = u.global_name || u.username || 'nuevo JBuddy';
  const info = embedsInfo(conf);
  info[0] = emb({ title: `🐾✨ ¡Bienvenid@, ${corto(nombre, 40)}! ✨🐾`, color: ROSA, image: { url: IMG_BIENV },
    description: `Acá vivimos los **JBuddys**: mascotas 3D que nacen de un huevo, crecen con vos y te acompañan en **JXMod**. 🥚➡️🐾\n🇬🇧 *Welcome! JBuddys are 3D pets that hatch from an egg, grow with you and join you in JXMod. Type* \`/jen\` *to get everything in English.*\n\n**[¡Jugá JBuddys ya!](${JUGAR_JB})** · **[¡JUEGA JXMOD!](${APK_JXMOD})**\n💬 Mencioname o respondé a mis mensajes para charlar · *Mention me or reply to chat*` });
  await dcb(env, 'POST', `/channels/${canal}/messages`, { content: `¡Hola <@${u.id}>! 👋`, allowed_mentions: { users: [u.id] }, embeds: info, components: LINKS() });
}
// (al entrar a un servidor nuevo, sus comandos: así /jbuddinfo y los demás aparecen sin registrarlos a mano)
export async function registrarComandosEn(env, app, guild) { if (app && guild) await dcb(env, 'PUT', `/applications/${app}/guilds/${guild}/commands`, COMANDOS); }

// ---------------- los comandos ----------------
async function cmdJxb(env, it, ctx, avisar) {
  const u = usuarioDe(it), { op } = opciones(it), ahora = Date.now();
  const v = await vinculoDiscord(env, u.id);
  if (v) return privado([emb({ title: '✅ Ya estás vinculado', color: VERDE, description: `Sos **${v.nombre || 'JBuddys'}**. Para usar otro código, primero hacé \`/unlink\`.` })]);
  const f = await env.DB.prepare('SELECT * FROM jbx_codigos WHERE did = ?1').bind(u.id).first();
  if (f && f.hasta > ahora) return privado([emb({ title: '⏳ Esperá un poquito', color: ROJO, description: `Probaste muchos códigos malos. Volvé a intentar en **${Math.ceil((f.hasta - ahora) / MIN)} min**.` })]);
  const malo = async () => {
    const n = (f && !(f.hasta && f.hasta <= ahora) ? f.fallos : 0) + 1;
    await env.DB.prepare('INSERT INTO jbx_codigos (did, fallos, hasta) VALUES (?1, ?2, ?3) ON CONFLICT(did) DO UPDATE SET fallos = ?2, hasta = ?3').bind(u.id, n >= INTENTOS.max ? 0 : n, n >= INTENTOS.max ? ahora + INTENTOS.minutos * MIN : 0).run();
    return n;
  };
  const codigo = String(op.codigo || '').trim();
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(codigo)) { await malo(); return privado([emb({ title: '🤔 Eso no parece un código', color: ROJO, description: COMO_VINCULAR })]); }
  const r = await registrarDiscord(env, { code: codigo, discordId: u.id, discordName: u.global_name || u.username }, ahora);
  if (!r.ok) {
    const T = { 'invalid-code': 'Ese código no existe. Revisalo y probá de nuevo. 🔍', 'used-code': 'Ese código ya se usó. Pedí uno nuevo en JBuddys. ♻️', 'expired-code': 'Ese código venció (dura 10 minutos). Pedí uno nuevo en JBuddys. ⌛', 'already-linked': 'Esa cuenta de JBuddys ya está vinculada a otro Discord. 🔗' };
    if (r.error !== 'already-linked') await malo();
    return privado([emb({ title: '❌ No pude vincularte', color: ROJO, description: T[r.error] || T['invalid-code'] })]);
  }
  await env.DB.prepare('DELETE FROM jbx_codigos WHERE did = ?1').bind(u.id).run();
  avisar(u.id);
  const j = await jbuddyDe(env, (await vinculoDiscord(env, u.id) || {}).ownerId), conf = await confDe(env, it.guild_id);
  return privado([emb({ title: '🎉🔗 ¡Vinculado! 🔗🎉', color: VERDE, thumbnail: { url: fotoJBuddy(env, j) || ICONO('rayo') },
    description: `Ya sos parte, **${r.ownerName}** ${emojiDe(j.id)}\nDesde ahora cuento tus mensajes y tus misiones de Discord. 💬\n\n• \`/tasks\` para ver tus misiones 📋\n• \`/checkin\` en ${conf.canal ? `<#${conf.canal}>` : 'el canal de JBuddys'} cada día ✅\n• \`/unlink\` si querés dejar de contar 🚪` })], BOTONES);
}
async function cmdUnlink(env, it, avisar) {
  const u = usuarioDe(it);
  if (!(await vinculoDiscord(env, u.id))) return NO_VINCULADO();
  await desvincularDiscord(env, { discordId: u.id });
  await env.DB.batch(['jbx_msgs', 'jbx_prog', 'jbx_visto', 'jbx_codigos'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE did = ?1`).bind(u.id)));
  avisar(u.id);
  return privado([emb({ title: '👋 Te desvinculé', color: GRIS, description: 'Dejé de contar tu actividad y borré tus datos del bot. ¡Cuando quieras volvés con `/jxb`! 💜' })]);
}
async function cmdCheckin(env, it) {
  const u = usuarioDe(it), ahora = Date.now(), conf = await confDe(env, it.guild_id);
  if (!(await vinculoDiscord(env, u.id))) return NO_VINCULADO();
  if (conf.canal && it.channel_id !== conf.canal) return privado([emb({ title: '📍 Ese check-in va en otro canal', color: AMARILLO, description: `Hacelo en <#${conf.canal}>. 😉` })]);
  const m = misionesDe(conf).find((x) => x.type === 'checkin');
  if (!m) return privado([emb({ title: 'Sin check-in', description: 'Hoy no hay check-in.', color: GRIS })]);
  if (await hechaHoy(env, u.id, m.id, claveDia(ahora, conf.reinicio))) return privado([emb({ title: '✅ ¡Ya hiciste el check-in de hoy!', color: VERDE, description: 'Volvé mañana por más rayos. ⚡🌅' })]);
  const c = await avanzar(env, u.id, m, 1, ahora, conf);
  return publico([c ? embedFestejo(u.id, [c]) : emb({ title: '✅ Check-in listo', color: VERDE, description: `¡Gracias por pasar, <@${u.id}>! 🙌` })], fila(btn('Mis misiones', '📋', 'jbx:tareas')));
}
async function cmdTasks(env, it) {
  const u = usuarioDe(it), ahora = Date.now(), conf = await confDe(env, it.guild_id), key = claveDia(ahora, conf.reinicio);
  const est = await estadoDiscord(env, u.id, ahora, key); if (!est) return NO_VINCULADO();
  const filas = (await env.DB.prepare('SELECT tarea, n, hecha_at FROM jbx_prog WHERE did = ?1 AND periodo = ?2').bind(u.id, key).all()).results || [];
  const por = Object.fromEntries(filas.map((f) => [f.tarea, f]));
  const L = misionesDe(conf); let hechas = 0, rayos = 0;
  const campos = L.map((m) => {
    const f = por[m.id], hecha = !!(f && f.hecha_at) || est.hechasHoy.includes(m.id), n = hecha ? m.goal : Math.min(f ? f.n : 0, m.goal);
    if (hecha) { hechas++; rayos += m.blueRays; }
    return { name: `${hecha ? '✅' : m.emoji} ${m.nombre}`, value: `${m.texto}\n${barra(n, m.goal)} **${n}/${m.goal}** · +${m.blueRays} ⚡${hecha ? ' · ¡hecha!' : ''}`, inline: false };
  });
  const resto = est.total % CADA_PREMIUM;
  return privado([emb({ title: `📋✨ Tus misiones de hoy · ${hechas}/${L.length}`, color: hechas === L.length ? VERDE : AZUL, thumbnail: { url: ICONO('tareas') },
    description: `${barra(hechas, L.length, 12)} **${hechas}/${L.length}** hechas · ⚡ **${rayos}** rayos hoy\n💎 Premium: ${barra(resto, CADA_PREMIUM)} **${resto}/${CADA_PREMIUM}** (cada ${CADA_PREMIUM} misiones, +${RAYOS_PREMIUM} 💎)`, fields: campos })], BOTONES);
}
async function cmdJbuddy(env, it) {
  const u = usuarioDe(it), ahora = Date.now(), conf = await confDe(env, it.guild_id), key = claveDia(ahora, conf.reinicio);
  const est = await estadoDiscord(env, u.id, ahora, key); if (!est) return NO_VINCULADO();
  const j = await jbuddyDe(env, est.ownerId), c = alDia(await leerCont(env, u.id), ahora, conf.reinicio), resto = est.total % CADA_PREMIUM;
  const meta = misionesDe(conf).find((m) => m.type === 'messages');
  return privado([emb({ title: `${emojiDe(j.id)} ${est.nombre || j.nombre || u.username} ${FASES[j.fase - 1] || ''}`, color: PREMIUM, thumbnail: { url: fotoJBuddy(env, j) || ICONO('rayo_premium') },
    description: `Nivel **${j.nivel}** · fase **${j.fase}** de 3${RZ[j.rareza] ? ` · ${RZ[j.rareza].e} **${RZ[j.rareza].n}**` : ''}${j.id ? '' : '\n_Abrí la app para elegir tu JBuddy._'}`,
    fields: [
      { name: '💬 Mensajes', value: `Hoy **${c.hoy}** · Semana **${c.semana}** · Total **${c.total}**${meta ? `\n${barra(c.hoy, meta.goal)} ${Math.min(c.hoy, meta.goal)}/${meta.goal} de la meta diaria` : ''}` },
      { name: '⚡ Rayos azules', value: `**${est.azules}**`, inline: true }, { name: '💎 Rayos premium', value: `**${est.premium}**`, inline: true }, { name: '🎯 Misiones hechas', value: `**${est.total}**`, inline: true },
      { name: '🎁 Próximo premium', value: `${barra(resto, CADA_PREMIUM)} faltan **${CADA_PREMIUM - resto}** misiones` }] })], BOTONES);
}
async function cmdCap(env, it) {
  const u = usuarioDe(it), ahora = Date.now(), conf = await confDe(env, it.guild_id), key = claveDia(ahora, conf.reinicio);
  const est = await estadoDiscord(env, u.id, ahora, key); if (!est) return NO_VINCULADO();
  const j = await jbuddyDe(env, est.ownerId);
  if (!j.foto) return privado([emb({ title: '📸 Todavía no hay foto de tu JBuddy', color: GRIS, description: 'Abrí **JBuddys** → **Álbum** → tocá tu JBuddy → **Mandar foto a Discord**. Después volvé a escribir `/cap`. ✨' })], fila(enlace('¡Jugá JBuddys ya!', '🐾', JUGAR_JB)));
  const rz = RZ[j.rareza];
  return publico([emb({ title: `📸 ${emojiDe(j.id)} ${j.nombre || 'Mi JBuddy'} ${FASES[j.fase - 1] || ''}`, color: rz ? rz.color : PREMIUM,
    description: `<@${u.id}> te presenta a su JBuddy 🐾\n⭐ Nivel **${j.nivel}** · fase **${j.fase}** de 3${rz ? ` · ${rz.e} **${rz.n}**` : ''}`, image: { url: j.foto } })], fila(enlace('Jugar JBuddys', '🚀', JB_WEB)));
}
// el ranking de la sala de los JBuddys del lobby de JXMod (tabla jb_jx de jbuddys.js): los JBuddys con más victorias
async function rankingJx(env, n) {
  try {
    const { results } = await env.DB.prepare('SELECT j.vict, j.part, j.oro, d.datos FROM jb_jx j JOIN jb_duenos d ON d.codigo = j.codigo WHERE j.part > 0 ORDER BY j.vict DESC, j.oro DESC, j.part ASC LIMIT ?').bind(n).all();
    return (results || []).map((x) => { let d = {}; try { d = JSON.parse(x.datos || '{}') || {}; } catch (e) { d = {}; }
      const ms = Array.isArray(d.mascotas) ? d.mascotas : [], m = ms.find((q) => q && q.id === d.activa) || ms[0] || {};
      return { id: String(m.id || ''), nombre: corto(String(m.nombre || 'JBuddy'), 24), nivel: Math.max(1, m.nivel | 0 || 1), vict: x.vict | 0, part: x.part | 0, oro: x.oro | 0 }; });
  } catch (e) { return []; }
}
async function cmdRanking(env) {
  const [L, J] = await Promise.all([rankingDiscord(env, 10), rankingJx(env, 5)]);
  const M = ['🥇', '🥈', '🥉'];
  const misiones = L.length ? emb({ title: '🏆✨ Los que más misiones hicieron ✨🏆', color: AMARILLO, thumbnail: { url: ICONO('oro') },
    description: L.map((r, i) => `${M[i] || `**${i + 1}.**`} <@${r.discordId}> · **${r.misiones}** misiones · ${r.azules} ⚡`).join('\n') })
    : emb({ title: '🏆 Ranking de JBuddys', color: AMARILLO, description: 'Todavía nadie completó misiones. ¡Sé el primero! 🚀' });
  const jx = emb({ title: '🏝️🌈 Isla JBuddys en JXMod 🌈🏝️', color: VIOLETA,
    description: J.length ? J.map((r, i) => `${M[i] || `**${i + 1}.**`} ${emojiDe(r.id)} **${r.nombre}** (Nv ${r.nivel}) · **${r.vict}** victorias · ${r.oro} 🪙 de oro`).join('\n')
      : 'Nadie ganó todavía en la Isla JBuddys. Entrá al Server 3 del lobby de JXMod con tu JBuddy vinculado y estrená el ranking 🏁',
    footer: { text: 'Lluvia de estrellas · Carrera arcoíris · Rey de la isla · Pintá la isla' } });
  return publico([misiones, jx], fila(btn('Mis misiones', '📋', 'jbx:tareas'), enlace('¡Jugá JBuddys ya!', '🐾', JUGAR_JB)));
}
async function cmdAsk(env, it, ctx, puertaAsk) {
  const u = usuarioDe(it), { op } = opciones(it), ahora = Date.now(), conf = await confDe(env, it.guild_id);
  const texto = String(op.pregunta || '').trim().slice(0, 500);
  if (texto.length < 2) return privado([emb({ title: '🤔 ¿Qué querés saber?', color: GRIS, description: 'Probá: `/ask pregunta: ¿qué son los rayos azules?`' })]);
  const c = await cupoAsk(env, u.id, ahora); if (!c.ok) return efimero(textoCupo(c));
  const abierto = !conf.canal || it.channel_id === conf.canal;
  const trabajo = { app: it.application_id, token: it.token, usuario: u.id, nombre: u.global_name || u.username, texto, guild: it.guild_id || null, canal: it.channel_id };
  ctx.waitUntil(puertaAsk(trabajo).catch((e) => console.error('jbx ask', e)));
  return diferido(!abierto);
}

// ---- admin ----
// (el modo admin de JBuddyX es sólo del dueño: no alcanza con ser admin del servidor; se entra con /admin y su código, del que acá
// sólo está el SHA-256 —letras y números en mayúsculas—; en las pruebas, JBX_ADMIN_HASH)
const HASH_ADMIN = 'f6e3be2bef60fb59b23fa2294e2e6aadcf038767780b0ba0c231f46f2f7221dc';
async function sha256hex(t) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join(''); }
export async function esAdminBot(env, did) { if (!did) return false; await tablasJB(env); return !!(await env.DB.prepare('SELECT did FROM jbx_admins WHERE did = ?1').bind(String(did)).first()); }
async function cmdAdmin(env, it) {
  const u = usuarioDe(it), { op } = opciones(it), ahora = Date.now(); await tablasJB(env);
  const clave = 'adm:' + u.id; const f = await env.DB.prepare('SELECT fallos, hasta FROM jbx_codigos WHERE did = ?1').bind(clave).first();
  if (f && f.hasta > ahora) return efimero(`⏳ Demasiados intentos. Probá en ${Math.ceil((f.hasta - ahora) / 60000)} min.`);
  const c = String(op.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.length >= 6 && await sha256hex(c) === (env.JBX_ADMIN_HASH || HASH_ADMIN)) {
    await env.DB.prepare('INSERT INTO jbx_admins (did, t) VALUES (?1, ?2) ON CONFLICT(did) DO UPDATE SET t = ?2').bind(u.id, ahora).run();
    await env.DB.prepare('DELETE FROM jbx_codigos WHERE did = ?1').bind(clave).run();
    return privado([emb({ title: '👑 Sos admin de JBuddyX', color: ROSA, description: 'Ya podés usar `/jbx-config` y `/jbx-lore` en cualquier servidor donde esté el bot. Nadie más puede, aunque sea admin del servidor.' })]);
  }
  const n = ((f && f.fallos) || 0) + 1; const hasta = n >= INTENTOS.max ? ahora + INTENTOS.minutos * 60000 : 0;
  await env.DB.prepare('INSERT INTO jbx_codigos (did, fallos, hasta) VALUES (?1, ?2, ?3) ON CONFLICT(did) DO UPDATE SET fallos = ?2, hasta = ?3').bind(clave, hasta ? 0 : n, hasta).run();
  return efimero('🔒 Ese código no es.');
}
async function cmdConfig(env, it, ctx) {
  const g = it.guild_id, { sub, op } = opciones(it);
  if (sub === 'ver') {
    const c = await confDe(env, g);
    return privado([emb({ title: '⚙️ Configuración de JBuddyX', color: VIOLETA, fields: [
      { name: '📍 Canal de JBuddys', value: c.canal ? `<#${c.canal}>` : 'Cualquiera (sin configurar)', inline: true },
      { name: '🎯 Meta diaria', value: `${c.meta} mensajes (las misiones de mensajes son ${c.meta}, ${c.meta * 3} y ${c.meta * 10})`, inline: true },
      { name: '⏱️ Pausa', value: `${c.pausa} s entre mensajes`, inline: true },
      { name: '🌍 Zona horaria', value: `UTC${c.reinicio >= 0 ? '+' : '-'}${Math.abs(c.reinicio / 60)} (el día cambia a medianoche de ahí)`, inline: true },
      { name: '📌 Bienvenida', value: c.bienv ? 'Publicada' : 'Sin publicar (usá /jbx-config bienvenida)', inline: true }] })]);
  }
  if (sub === 'canal') { const c = await guardarConf(env, g, { canal: String(op.canal) }); return privado([emb({ title: '📍 Listo', color: VERDE, description: `El canal de JBuddys ahora es <#${c.canal}>.` })]); }
  if (sub === 'meta') { const meta = Math.max(1, Math.min(20, Number(op.mensajes) | 0)); await guardarConf(env, g, { meta }); return privado([emb({ title: '🎯 Listo', color: VERDE, description: `La meta diaria es **${meta}** mensajes (misiones de ${meta}, ${meta * 3} y ${meta * 10}).` })]); }
  if (sub === 'pausa') { const pausa = Math.max(0, Math.min(300, Number(op.segundos) | 0)); await guardarConf(env, g, { pausa }); return privado([emb({ title: '⏱️ Listo', color: VERDE, description: `La pausa entre mensajes que cuentan es de **${pausa} s**.` })]); }
  if (sub === 'zona') { const h = Math.max(-12, Math.min(14, Number(op.horas) | 0)); await guardarConf(env, g, { reinicio: h * 60 }); return privado([emb({ title: '🌍 Listo', color: VERDE, description: `El día de las misiones cambia a medianoche de UTC${h >= 0 ? '+' : ''}${h}.` })]); }
  if (sub === 'bienvenida') {
    const c0 = await confDe(env, g), canal = op.canal || c0.canal;
    if (!canal) return privado([emb({ title: '📍 Falta el canal', color: ROJO, description: 'Elegí uno con `/jbx-config canal` o pasalo en este comando.' })]);
    ctx.waitUntil((async () => {
      let res = '';
      try {
        const cuerpo = { embeds: [embedBienvenida(c0)], components: BOTONES, allowed_mentions: { parse: [] } };
        let id = null;
        if (c0.bienv && c0.bienv.startsWith(canal + ':')) { try { id = (await dcb(env, 'PATCH', `/channels/${canal}/messages/${c0.bienv.split(':')[1]}`, cuerpo)).id; } catch (e) { id = null; } }
        if (!id) { id = (await dcb(env, 'POST', `/channels/${canal}/messages`, cuerpo)).id; try { await dcb(env, 'PUT', `/channels/${canal}/pins/${id}`); res = ' y la dejé fijada 📌'; } catch (e) { res = ' (no pude fijarla: falta el permiso de fijar mensajes)'; } }
        await guardarConf(env, g, { canal: c0.canal || canal, bienv: `${canal}:${id}` });
        res = `✅ Publiqué la bienvenida en <#${canal}>${res}.`;
      } catch (e) { res = '❌ No pude publicar la bienvenida: ' + corto(e.message, 200); }
      await dcb(env, 'PATCH', `/webhooks/${it.application_id}/${it.token}/messages/@original`, { content: res, allowed_mentions: { parse: [] } }).catch(() => {});
    })());
    return diferido(true);
  }
  return efimero('No conozco ese subcomando.');
}
async function cmdLore(env, it) {
  const { sub, op } = opciones(it);
  if (sub === 'agregar') return efimero((await loreAgregar(env, usuarioDe(it).id, op.texto)).texto);
  if (sub === 'borrar') return efimero((await loreBorrar(env, op.numero)).texto);
  return efimero(await loreLista(env));
}

// ---------------- Durable Object (puerta) desde el Worker ----------------
export async function puertaJB(env, ruta, init) {
  const v = (env.CF_VERSION_METADATA && env.CF_VERSION_METADATA.id) || '';
  for (let i = 0; ; i++) {
    try { return await env.JB_PUERTA.get(env.JB_PUERTA.idFromName('principal')).fetch(`https://puerta${ruta}${ruta.includes('?') ? '&' : '?'}v=${encodeURIComponent(v)}`, init); }
    catch (e) { if (i >= 1) throw e; }
  }
}
async function comando(env, it, ctx) {
  const n = it.data.name, hayPuerta = !!env.JB_PUERTA;
  const avisar = (id) => { if (hayPuerta) ctx.waitUntil(puertaJB(env, '/olvidar', { method: 'POST', body: id }).catch(() => {})); };
  if (n === 'admin') return cmdAdmin(env, it);
  if ((n === 'jbx-config' || n === 'jbx-lore')) {
    if (!it.guild_id) return efimero('Usalo adentro de un servidor.');
    if (!(await esAdminBot(env, usuarioDe(it).id))) return efimero('🔒 Eso es sólo para el dueño de JBuddyX (admins del bot).');
    return n === 'jbx-config' ? cmdConfig(env, it, ctx) : cmdLore(env, it);
  }
  // (JBuddyX trabaja sólo en el canal de JBuddys del servidor: en otro canal, un aviso que sólo ve quien lo usó)
  if (it.guild_id) { const conf = await confDe(env, it.guild_id);
    if (conf.canal && it.channel_id !== conf.canal) return privado([emb({ title: '📍 JBuddyX vive en otro canal', color: AMARILLO, description: `Usame en <#${conf.canal}> 🐾\n*I only work in <#${conf.canal}>.*` })]); }
  if (n === 'jxb') return cmdJxb(env, it, ctx, avisar);
  if (n === 'unlink') return cmdUnlink(env, it, avisar);
  if (n === 'checkin') return cmdCheckin(env, it);
  if (n === 'tasks') return cmdTasks(env, it);
  if (n === 'jbuddy') return cmdJbuddy(env, it);
  if (n === 'cap') return cmdCap(env, it);
  if (n === 'leaderboard') return cmdRanking(env);
  if (n === 'jbuddinfo') return cmdInfo(env, it);
  if (n === 'jesp' || n === 'jen') return cmdIdioma(env, it, n === 'jen' ? 'en' : 'es');
  if (n === 'ask') return cmdAsk(env, it, ctx, (t) => (hayPuerta ? puertaJB(env, '/ask', { method: 'POST', body: JSON.stringify(t) }) : contestarAsk(env, t)));
  return efimero('No conozco ese comando.');
}
async function boton(env, it) {
  const id = it.data.custom_id || '';
  if (id === 'jbx:tareas') return cmdTasks(env, it);
  if (id === 'jbx:jbuddy') return cmdJbuddy(env, it);
  if (id === 'jbx:rank') return cmdRanking(env).then(async (r) => { const o = await r.json(); o.data.flags = EFIMERO; return json(o); });
  return efimero('Ese botón ya no anda.');
}

export async function jbxRutas(req, env, url, r, ctx) {
  if (!r.startsWith('/api/jbx/')) return null;
  if (!env.JBUDDYX_PUBLIC_KEY) return new Response('el bot no está configurado', { status: 503 });
  if (r === '/api/jbx/puerta' && req.method === 'GET' && env.JB_PUERTA) {
    const e = await (await puertaJB(env, url.searchParams.has('diag') ? '/diag' : '/asegurar')).json();
    return new Response(JSON.stringify(e), { headers: { 'Content-Type': 'application/json' } });
  }
  if (r !== '/api/jbx/interacciones' || req.method !== 'POST') return new Response('no existe', { status: 404 });
  const cuerpo = await req.text();
  if (!(await firmaBien(env, req, cuerpo).catch(() => false))) return new Response('firma inválida', { status: 401 });
  const it = JSON.parse(cuerpo);
  if (it.type === 1) return new Response(JSON.stringify({ type: 1 }), { headers: { 'Content-Type': 'application/json' } });
  try {
    await tablasJB(env);
    if (it.type === 2) return await comando(env, it, ctx);
    if (it.type === 3) return await boton(env, it);
  } catch (e) { console.error('jbx', e); return efimero('😵 Algo salió mal: ' + corto(e.message, 200)); }
  return new Response('tipo desconocido', { status: 400 });
}

// ---- el cron (cada 10 min): mantiene abierta la puerta y limpia lo viejo ----
export async function jbxCron(env, ahora = Date.now()) {
  if (!env.JBUDDYX_TOKEN) return;
  if (env.JB_PUERTA) await puertaJB(env, '/asegurar').catch((e) => console.error('puerta jbx', e));
  await tablasJB(env);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM jbx_prog WHERE periodo < ?1').bind(claveDia(ahora - 3 * DIA)),
    env.DB.prepare('DELETE FROM jbx_visto WHERE dia < ?1').bind(claveDia(ahora - 3 * DIA)),
    env.DB.prepare('DELETE FROM jbx_ask WHERE t < ?1').bind(ahora - 2 * DIA),
  ]);
}

// ---------------- los comandos que se registran en Discord (herramientas/jbx_registrar.mjs) ----------------
export const COMANDOS = [
  { name: 'jxb', description: '🔗 Vinculá tu JBuddy con el código que te da la app JBuddys', dm_permission: false, options: [
    { type: 3, name: 'codigo', description: 'En la app JBuddys tocá «Misión de Discord» para sacarlo', required: true, max_length: 64 }] },
  { name: 'tasks', description: '📋 Tus misiones de Discord de hoy, con el avance', dm_permission: false },
  { name: 'jbuddy', description: '🐾 Tu JBuddy: mensajes, rayos y misiones', dm_permission: false },
  { name: 'cap', description: '📸 Mostrá en el canal la foto de tu JBuddy (la saca la app)', dm_permission: false },
  { name: 'checkin', description: '✅ El check-in diario (en el canal de JBuddys)', dm_permission: false },
  { name: 'leaderboard', description: '🏆 Los que más misiones hicieron y los campeones de la sala de JXMod', dm_permission: false },
  { name: 'jbuddinfo', description: 'ℹ️ Links de JBuddys y JXMod, cómo vincular y mejorar tu JBuddy y tus misiones', description_localizations: { 'en-US': 'ℹ️ JBuddys and JXMod links, how to link and level up your JBuddy, and your missions', 'en-GB': 'ℹ️ JBuddys and JXMod links, how to link and level up your JBuddy, and your missions' }, dm_permission: false },
  { name: 'jesp', description: '🇪🇸 Que JBuddyX te hable en castellano', description_localizations: { 'en-US': '🇪🇸 Make JBuddyX talk to you in Spanish', 'en-GB': '🇪🇸 Make JBuddyX talk to you in Spanish' }, dm_permission: false },
  { name: 'jen', description: '🇬🇧 Que JBuddyX te hable en inglés', description_localizations: { 'en-US': '🇬🇧 Make JBuddyX talk to you in English', 'en-GB': '🇬🇧 Make JBuddyX talk to you in English' }, dm_permission: false },
  { name: 'unlink', description: '🚪 Dejar de contar tu actividad y borrar tus datos del bot', dm_permission: false },
  { name: 'ask', description: '🔮 Preguntale lo que quieras a JBuddyX sobre JBuddys', dm_permission: false, options: [
    { type: 3, name: 'pregunta', description: 'Tu pregunta sobre JBuddys', required: true, max_length: 500 }] },
  { name: 'admin', description: '👑 Sólo el dueño: entrar al modo admin de JBuddyX con su código', dm_permission: false, options: [
    { type: 3, name: 'codigo', description: 'El código del dueño', required: true, max_length: 64 }] },
  { name: 'jbx-config', description: '⚙️ Admins: canal de JBuddys, meta diaria, pausa y bienvenida', dm_permission: false, options: [
    { type: 1, name: 'ver', description: 'Mostrar la configuración de este servidor' },
    { type: 1, name: 'canal', description: 'Elegir el canal de JBuddys', options: [{ type: 7, name: 'canal', description: 'El canal', required: true, channel_types: [0, 5] }] },
    { type: 1, name: 'meta', description: 'Meta diaria de mensajes (las misiones son x1, x3 y x10)', options: [{ type: 4, name: 'mensajes', description: 'Cuántos mensajes (1 a 20)', required: true, min_value: 1, max_value: 20 }] },
    { type: 1, name: 'pausa', description: 'Segundos entre un mensaje que cuenta y el siguiente', options: [{ type: 4, name: 'segundos', description: '0 a 300', required: true, min_value: 0, max_value: 300 }] },
    { type: 1, name: 'zona', description: 'A qué hora cambia el día (diferencia con UTC)', options: [{ type: 4, name: 'horas', description: 'Ej.: -3 Argentina, 8 Hong Kong', required: true, min_value: -12, max_value: 14 }] },
    { type: 1, name: 'bienvenida', description: 'Publicar (o actualizar) y fijar el mensaje de bienvenida', options: [{ type: 7, name: 'canal', description: 'Otro canal (si no, el de JBuddys)', channel_types: [0, 5] }] }] },
  { name: 'jbx-lore', description: '📚 Admins: enseñarle cosas nuevas a /ask', dm_permission: false, options: [
    { type: 1, name: 'agregar', description: 'Un dato nuevo', options: [{ type: 3, name: 'texto', description: 'El dato', required: true, max_length: 1000 }] },
    { type: 1, name: 'ver', description: 'Todo lo que le enseñaron, con su número' },
    { type: 1, name: 'borrar', description: 'Olvidar un dato', options: [{ type: 4, name: 'numero', description: 'El número (de /jbx-lore ver)', required: true, min_value: 1 }] }] },
];
