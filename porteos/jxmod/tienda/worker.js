// Tienda de JXMod: mods (.rbmod), mapas (.rbmapa) y animaciones (.rbanim) que publica la gente. Cloudflare Worker + D1.
// Se valida todo antes de guardar (formato.js) y el juego vuelve a validar al instalar; el código de un mod corre en el
// juego dentro de un cuadro aislado. Denuncias: con 3 se oculta solo. El autor borra con la clave que recibe al publicar.
// También busca música en YouTube para la radio del juego (/api/yt): con la API oficial si hay clave (YT_KEY), si no
// leyendo la página de resultados; las búsquedas quedan en caché una hora.
// Y emisoras de radio por internet (Radio Browser) para que la radio suene en 3D: /api/radio busca, /api/radio/u/ID da la
// dirección del audio y /api/radio/play/ID lo pasa con permiso de otro sitio (sólo emisoras de esa lista, nunca cualquier URL).
// Verity (la compañera con IA del juego): /api/verity piensa (Workers AI) y /api/verity/voz habla (MeloTTS), gratis para
// todos con un tope por persona y otro por día para no pasar la cuota gratis de la cuenta; sin cuota contesta 503 y el
// juego piensa con un modelo público (Pollinations) desde la conexión de cada jugador; la voz la pone el navegador.
// Con la clave de Gemini del dueño (secreto GEMINI_KEY) piensa y habla mejor en los servers premium y para quien tenga su
// código; con más claves gratis opcionales (Groq, Cerebras, OpenRouter, Mistral, GitHub Models) se turnan; y
// /api/verity/crear arma mods, construcciones y animaciones.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
import { steampipeAcceso, steampipeDeposito, servidoresCDN, CDN_HOST } from './steampipe.js';
import { cuentaRutas, cuentaActiva, cuentaUsuario } from './cuenta.js';
import { socialRutas } from './social.js';
import { legalRutas } from './legal.js';
import { panelRutas } from './panel.js';
import { discordRutas, discordCron } from './discord.js';
export { PuertaJX } from './discord_puerta.js';   // (la conexión fija de JXBot con Discord, para el chat normal)
import { jbxRutas, jbxCron } from './jbuddyx.js';   // JBuddyX (misiones de JBuddys en Discord)
export { PuertaJB } from './jbuddyx_puerta.js';   // (su conexión fija con Discord: mensajes y reacciones)
// la comunidad de Stickerazo (la otra app del repo) vive acá, en /sz, con sus propias tablas «sz_»
import { stickerazoRutas } from '../../stickerazo/servidor/worker.js';
// (los correos de JXMod salen por el SMTP de Gmail: correo.js necesita la conexión TCP de los Workers, que sólo existe acá)
import { connect } from 'cloudflare:sockets';
import { correoConector } from './correo.js';
correoConector(connect);
import { validarRB as validar, ETIQUETAS_RB as ETIQUETAS, MAPAS_BASE_RB, verityMensajes, verityRespuesta, VERITY_VOCES, VERITY_GEMINI, VERITY_GEMINI_VOCES, verityAGemini, verityStream, verityLeerSSE, verityVozGemini, verityWav, verityCrearMensajes, verityCreacion, VERITY_GEMINI_CREA, VERITY_CLAVES, verityAbierto, verityTextoAbierto } from './formato.js';
import { jbuddysRutas } from './jbuddys.js';
import { misionesCron } from './jbmisiones.js';
const texto = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

async function huella(s) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); return [...h].map((b) => b.toString(16).padStart(2, '0')).join(''); }
const azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

// ---------------- búsqueda de YouTube (sólo id, título, canal y duración) ----------------
const ytLimpio = (v) => ({ id: v.id, t: texto(v.t, 120), c: texto(v.c, 60), d: texto(v.d, 12) });
async function ytApi(q, key) {
  const u = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&safeSearch=strict&maxResults=15&q=${encodeURIComponent(q)}&key=${key}`;
  const d = await (await fetch(u)).json();
  return (d.items || []).filter((x) => x.id && /^[\w-]{11}$/.test(x.id.videoId)).map((x) => ytLimpio({ id: x.id.videoId, t: x.snippet.title, c: x.snippet.channelTitle, d: '' }));
}
async function ytPagina(q) {
  const r = await fetch('https://www.youtube.com/results?sp=EgIQAQ%253D%253D&search_query=' + encodeURIComponent(q), { headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    'Accept-Language': 'es-419,es;q=0.9,en;q=0.8', Cookie: 'CONSENT=YES+1; SOCS=CAI' } });
  const h = await r.text(), i = h.indexOf('ytInitialData = '); if (i < 0) return [];
  const j = h.indexOf(';</script>', i); if (j < 0) return [];
  const datos = JSON.parse(h.slice(i + 16, j)), out = [];
  const txt = (o) => (o ? o.simpleText || (o.runs || []).map((x) => x.text).join('') : '');
  const recorrer = (o, prof) => {
    if (!o || typeof o !== 'object' || out.length >= 15 || prof > 40) return;
    if (o.videoRenderer && /^[\w-]{11}$/.test(o.videoRenderer.videoId || '')) {
      const v = o.videoRenderer; out.push(ytLimpio({ id: v.videoId, t: txt(v.title), c: txt(v.ownerText || v.longBylineText), d: txt(v.lengthText) })); return;
    }
    for (const k in o) recorrer(o[k], prof + 1);
  };
  recorrer(datos, 0);
  return out;
}

// ---------------- servers que crean los jugadores ----------------
// Sin límite de jugadores. Siguen en la lista aunque estén vacíos; a los 10 minutos sin nadie se borran solos (los que
// juegan avisan que siguen ahí con /vivo). Sólo el dueño (con la clave que recibe al crearlo) lo puede borrar.
const SALA_VACIA = 10 * 60e3;
function salaValida(x) {
  if (!x || typeof x !== 'object') return null;
  const b = (v) => (v ? 1 : 0), n = (v, a, z, d) => { const k = Number(v); return Number.isFinite(k) ? Math.min(z, Math.max(a, Math.round(k))) : d; };
  const nom = texto(x.n, 24); if (nom.length < 1) return null;
  // (un mapa del Workshop —WS_<nombre>— va con el número de su addon, para que los que entran lo bajen; antes se cambiaba
  // por Pasto plano y los demás no entraban al mapa custom del server)
  const mw = typeof x.mw === 'string' && /^\d{3,12}$/.test(x.mw) ? x.mw : '', ws = typeof x.m === 'string' && /^WS_[A-Za-z0-9_]{1,40}$/.test(x.m) && mw;
  return { n: nom, m: MAPAS_BASE_RB.includes(x.m) || ws ? x.m : 'FlatGrass', mw: ws ? mw : '', mo: x.mo === 'PvP' ? 'PvP' : 'Free', pvp: b(x.pvp || x.mo === 'PvP'), rpg: b(x.rpg), nb: b(x.nb),
    mp: n(x.mp, 0, 5000, 1000), mv: n(x.mv, 0, 200, 40), pw: b(x.pw), ph: typeof x.ph === 'string' && /^[a-z0-9]{1,12}$/.test(x.ph) ? x.ph : '',
    du: typeof x.du === 'string' && /^[a-z0-9]{3,20}$/.test(x.du) ? x.du : '', dn: texto(x.dn, 16), rg: 1, vl: b(x.vl) };
}

// ---------------- emisoras de radio (Radio Browser: lista pública y libre) ----------------
const RB_HOSTS = ['de1', 'de2', 'fi1', 'nl1', 'at1'];
const RB_UA = { 'User-Agent': 'JXMod/1.0 (+https://github.com/juniorspro/ports)' };
async function rbApi(ruta) {
  let err;
  for (const h of RB_HOSTS) {
    try { const r = await fetch(`https://${h}.api.radio-browser.info${ruta}`, { headers: RB_UA, signal: AbortSignal.timeout(6000) }); if (r.ok) return await r.json(); err = r.status; } catch (e) { err = e; }
  }
  throw new Error('radio-browser ' + err);
}
const CODECS = /^(MP3|AAC|AAC\+|OGG|OPUS|VORBIS)$/i;
const estLimpia = (x) => ({ id: x.stationuuid, t: texto(x.name, 80), c: texto(x.countrycode, 4), g: texto(String(x.tags || '').split(',').slice(0, 2).join(', '), 40),
  b: Math.max(0, Math.min(999, x.bitrate | 0)), k: texto(x.codec, 8), i: /^https:\/\/[^\s"'<>]{4,300}$/.test(x.favicon || '') ? x.favicon : '' });
const estOk = (x) => x && /^[0-9a-f-]{36}$/.test(x.stationuuid || '') && /^https?:\/\//.test(x.url_resolved || '') && !x.hls && CODECS.test(x.codec || '') && x.lastcheckok === 1;
async function estacion(id) {
  const ck = new Request('https://cache.rezobox/radio/u/' + id), c = caches.default, hit = await c.match(ck);
  if (hit) return hit.json();
  const L = await rbApi('/json/stations/byuuid/' + id), x = Array.isArray(L) && L[0];
  const d = estOk(x) ? { u: x.url_resolved, n: texto(x.name, 80) } : { u: '', n: '' };
  await c.put(ck, new Response(JSON.stringify(d), { headers: { 'Cache-Control': 'public, max-age=3600' } }));
  return d;
}

// ---------------- Verity: cerebro y voz ----------------
// Cuota gratis de Workers AI: 10 000 "neuronas" por día (se reinicia a las 0 UTC). Cada charla gasta ~6 y cada frase
// hablada ~2: se lleva la cuenta en D1 y se para a las 9000 (después el juego usa el modelo público, que limita por
// conexión: si lo llamara este servidor, todos compartirían un solo cupo). Por persona (IP con sal): 300 charlas y
// 500 frases por día.
const VER_MODELO = '@cf/meta/llama-3.1-8b-instruct-fp8-fast', VER_TOPE = 9000, VER_CHARLAS = 300, VER_FRASES = 500;
let IA_TABLA = false;
const hoy = () => new Date().toISOString().slice(0, 10);
async function iaTabla(env) {
  if (IA_TABLA) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS ia_uso (dia TEXT, ip TEXT, c INTEGER DEFAULT 0, v INTEGER DEFAULT 0, n REAL DEFAULT 0, PRIMARY KEY (dia, ip))').run();
  IA_TABLA = true;
}
// suma uno al contador de la persona (c: charlas, v: frases); devuelve el error si se pasó
async function iaCupo(env, ip, k) {
  await iaTabla(env);
  const f = await env.DB.prepare(`INSERT INTO ia_uso (dia, ip, c, v) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(dia, ip) DO UPDATE SET c = c + excluded.c, v = v + excluded.v RETURNING c, v`)
    .bind(hoy(), ip, k === 'c' ? 1 : 0, k === 'v' ? 1 : 0).first();
  return f && (k === 'c' ? f.c > VER_CHARLAS : f.v > VER_FRASES) ? 'Verity descansa: hablaste mucho hoy' : '';
}
async function iaQueda(env) { await iaTabla(env); const f = await env.DB.prepare("SELECT n FROM ia_uso WHERE dia = ?1 AND ip = '*'").bind(hoy()).first(); return !f || f.n < VER_TOPE; }
const iaGasto = (env, n) => env.DB.prepare("INSERT INTO ia_uso (dia, ip, n) VALUES (?1, '*', ?2) ON CONFLICT(dia, ip) DO UPDATE SET n = n + excluded.n").bind(hoy(), +n || 0).run();
// ---------------- las IAs del dueño (sus claves, como secretos), para todos ----------------
// Gemini (GEMINI_KEY) y las de VERITY_CLAVES que tengan su secreto (DEEPSEEK_KEY, GROQ_KEY, OPENROUTER_KEY, MISTRAL_KEY,
// CEREBRAS_KEY) y GitHub Models (GITHUB_MODELS_KEY): cada jugador elige en el menú de Verity cuál usa ("auto": la mejor
// que haya). Piensan sin apuro (pensamiento alto). Si una dice que no (sin cupo, sin saldo, error), descansa y se sigue
// con la próxima; al final, Workers AI. Topes por día: los de Google y los de cada persona.
const GEM_CHARLAS = 20000, GEM_FRASES = 3000;
const GEM_AGOTADO = new Map(); // modelo → día en que Google dijo que no hay más cupo (su tope por día)
const GEM_SATURADO = new Map(); // modelo → hasta cuándo se lo saltea (saturado, sin cupo por minuto o callado)
async function hmacHex(clave, msg) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function verityCodigo(env) { const h = await hmacHex(env.GEMINI_KEY, 'rezobox-verity-codigo'), a = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let i = 0; i < 8; i++) c += a[parseInt(h.slice(i * 2, i * 2 + 2), 16) % a.length]; return 'VRT-' + c.slice(0, 4) + '-' + c.slice(4); }
const verityToken = async (env) => (await hmacHex(env.GEMINI_KEY, 'rezobox-verity-dueno')).slice(0, 40);
// (ahora es para todos: el código del dueño sigue sirviendo, pero ya no hace falta)
const verityPremium = async (env) => (env.GEMINI_KEY ? 'todos' : '');
// cuenta un uso de Gemini (k: 'gt' texto, 'gv' voz); false si ya se pasó el tope del día
async function gemCupo(env, k) {
  await iaTabla(env);
  const f = await env.DB.prepare("INSERT INTO ia_uso (dia, ip, c) VALUES (?1, ?2, 1) ON CONFLICT(dia, ip) DO UPDATE SET c = c + 1 RETURNING c").bind(hoy(), '*' + k).first();
  return !f || f.c <= (k === 'gt' ? GEM_CHARLAS : GEM_FRASES);
}
// enPartes: para lo largo (crear), en partes con lo que va pensando: si se queda callado 2 minutos, se corta
async function gemini(env, modelo, cuerpo, ms, enPartes) {
  if (GEM_AGOTADO.get(modelo) === hoy()) return { agotado: true };
  if ((GEM_SATURADO.get(modelo) || 0) > Date.now()) return null;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 60000);
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:${enPartes ? 'streamGenerateContent?alt=sse' : 'generateContent'}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY }, body: JSON.stringify(enPartes ? verityStream(cuerpo) : cuerpo), signal: ctl.signal });
    if (r.status === 429) { if (/PerDay/i.test(await r.text())) { GEM_AGOTADO.set(modelo, hoy()); return { agotado: true }; } GEM_SATURADO.set(modelo, Date.now() + 60e3); return null; }
    if (r.status >= 500) { GEM_SATURADO.set(modelo, Date.now() + 120e3); return null; }
    if (!r.ok) return null;
    if (enPartes) { const x = await verityLeerSSE(r, 120000, () => ctl.abort()); if (!x) GEM_SATURADO.set(modelo, Date.now() + 120e3); return x ? { texto: x } : null; }
    const d = await r.json(), p = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts || [];
    return { texto: p.filter((x) => !x.thought).map((x) => x.text || '').join(''), audio: p.find((x) => x.inlineData) };
  } catch (e) { return null; } finally { clearTimeout(t); }
}
// probar los modelos de Gemini en orden con lo que hay que revisar (null si ninguno sirvió)
async function geminiPensar(env, modelos, cuerpo, ms, revisar, enPartes) {
  if (!env.GEMINI_KEY || !(await gemCupo(env, 'gt'))) return null;
  for (const m of modelos) { try { const o = await gemini(env, m, cuerpo, ms, enPartes); const v = o && !o.agotado && revisar(o.texto); if (v) return v; } catch (e) {} }
  return null;
}
// las otras IAs del dueño (estilo OpenAI)
const DUENO = [...Object.entries(VERITY_CLAVES).map(([id, P]) => ({ id, ...P })), { id: 'github_models', n: 'GitHub Models', u: 'https://models.github.ai/inference/chat/completions', m: ['openai/gpt-4.1-mini', 'openai/gpt-4.1'] }];
const PROV_DESCANSO = new Map();
const claveDe = (env, P) => env[P.id.toUpperCase() + '_KEY'];
async function abierto(env, P, msgs, max, ms, crear, revisar) {
  const key = claveDe(env, P); if (!key || (PROV_DESCANSO.get(P.id) || 0) > Date.now()) return null;
  for (const m of (crear && P.mc) || P.m) {
    try {
      const r = await fetch(P.u, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify(verityAbierto(env[P.id.toUpperCase() + '_MODEL'] || m, msgs, max, crear, !P.sinJSON)), signal: AbortSignal.timeout(ms) });
      // (sin saldo o clave mala: descansa una hora; sin cupo: lo que pida; un modelo que no existe: el próximo)
      if (r.status === 402 || r.status === 401 || r.status === 403) { PROV_DESCANSO.set(P.id, Date.now() + 3600e3); return null; }
      if (r.status === 429) { PROV_DESCANSO.set(P.id, Date.now() + Math.min(3600, +r.headers.get('Retry-After') || 60) * 1000); return null; }
      if (!r.ok) continue;
      const v = revisar(verityTextoAbierto(await r.json())); if (v) return { ...v, f: P.id };
    } catch (e) {}
  }
  return null;
}
// el orden: la que eligió primero (si no es "auto"), después Gemini, después las otras; Workers AI al final (si se puede)
async function verityElegir(env, msgs, ia, crear, tipo, conCF) {
  const revisar = crear ? (t) => verityCreacion(tipo, t) : (t) => verityRespuesta(t), max = crear ? 65536 : 8192, ms = crear ? 900000 : 90000;
  const gem = async () => { const v = await geminiPensar(env, crear ? VERITY_GEMINI_CREA : VERITY_GEMINI, verityAGemini(msgs, max, 'high'), ms, revisar, crear); return v ? { ...v, f: 'gemini' } : null; };
  const otras = DUENO.filter((P) => claveDe(env, P)), elegida = otras.find((P) => P.id === ia);
  if (elegida) { const v = await abierto(env, elegida, msgs, max, ms, crear, revisar); if (v) return v; }
  { const v = await gem(); if (v) return v; }
  for (const P of otras) { if (P === elegida) continue; const v = await abierto(env, P, msgs, max, ms, crear, revisar); if (v) return v; }
  if (conCF && env.AI && (await iaQueda(env))) {
    try {
      const o = await env.AI.run(VER_MODELO, { messages: msgs, max_tokens: crear ? 2400 : 220, temperature: 0.7 });
      const u = (o && o.usage) || {}; await iaGasto(env, u.neurons || (u.prompt_tokens || (crear ? 2500 : 1000)) * 0.0045 + (u.completion_tokens || (crear ? 1500 : 80)) * 0.037);
      const v = revisar(o && (typeof o.response === 'string' ? o.response : JSON.stringify(o.response || '')));
      if (v) return { ...v, f: 'cf' };
    } catch (e) {}
  }
  return null;
}
const iaDe = (d) => (typeof d.ia === 'string' && /^[a-z_]{2,20}$/.test(d.ia) ? d.ia : 'auto');
const verityPensar = (env, msgs, ia) => verityElegir(env, msgs, ia, false, '', true);
// ---------------- Verity crea (mods, cosas en el mundo, animaciones): un JSON largo, pensado sin apuro ----------------
const VER_CREACIONES = 60;
const verityCrearPensar = (env, msgs, tipo, ia, conCF) => verityElegir(env, msgs, ia, true, tipo, conCF);
// qué IAs del dueño hay ahora (para el menú): las que tienen su clave y no están descansando
const verityIas = (env) => Object.fromEntries([['gemini', !!env.GEMINI_KEY && !VERITY_GEMINI.every((m) => GEM_AGOTADO.get(m) === hoy() || (GEM_SATURADO.get(m) || 0) > Date.now())], ...DUENO.map((P) => [P.id, !!claveDe(env, P) && (PROV_DESCANSO.get(P.id) || 0) <= Date.now()])]);
// ---------------- JBuddys: cada mascota charla (IA gratis) y habla con su propia voz ----------------
// POST /jb/api/charla { m, fase, nombre, t, h:[{r:'u'|'b', t}] } → { texto }   (Gemini con la clave del dueño; si no, Workers AI)
// GET  /jb/api/voz?m=<id>&t=<frase>  → WAV. Cada JBuddy tiene una voz prearmada de Gemini distinta y su forma de hablar
// (voces originales: no imitan a nadie). Si Gemini no da, MeloTTS en español; X-Voz dice cuál salió, para que la app
// le suba el tono a su manera (cada uno tiene su tono, como en los juegos de mascotas).
const JB_PERSONAS = {
  morty: ['Puck', 'a nervous, stammering, kind-hearted teen boy', 'nervioso, tartamudea un poco, bueno y miedoso'],
  rick: ['Algenib', 'a raspy, grumpy, sarcastic old inventor', 'gruñón, sarcástico, genio de los inventos, pero te quiere'],
  steven: ['Achird', 'a sweet, upbeat, warm little boy', 'dulce, optimista, ama la comida y cantar'],
  hello_kitty: ['Laomedeia', 'a tiny, sweet, very polite little girl', 'tierna, educada, ama los moños y los amigos'],
  cinnamoroll: ['Zephyr', 'a soft, airy, dreamy little puppy', 'suave, soñador, le encanta volar con sus orejas y los rolls de canela'],
  marshmello: ['Fenrir', 'an energetic, hyped-up party DJ', 'fiestero, energía a full, habla de música y bailar; no se saca el casco'],
  my_melody: ['Despina', 'a gentle, honest, cheerful little bunny girl', 'dulce, sincera, ama hornear tortas con su abuela'],
  messi: ['Orus', 'a calm, shy, soft-spoken sporty buddy', 'tranquilo, tímido, humilde, ama la pelota y el mate'],
  mrbeast: ['Sadachbia', 'a loud, super excited challenge-show host', 'entusiasta, todo lo vuelve un desafío y promete premios gigantes (de mentira)'],
  mr_bean: ['Gacrux', 'a mumbling, clumsy, funny man of few words', 'torpe, habla poquito y raro, muy gracioso, ama a su osito'],
  tung_tung_sahur: ['Charon', 'a deep, booming, rhythmic drum-like voice', 'retumbante, habla con ritmo de tambor, repite «tung tung»'],
  keys: ['Umbriel', 'a playful, jingly, mischievous little voice', 'travieso, tintinea, siempre se esconde y se pierde'],
  pusheen: ['Aoede', 'a lazy, cozy, sleepy little cat', 'perezosa, ama la siesta y las galletitas'],
  gato_oiia: ['Callirrhoe', 'a hyper, dizzy, high-pitched spinning cat', 'gira y gira, hiperactivo, maúlla «oiia»'],
  steve_minecraft: ['Iapetus', 'a calm, steady, practical builder', 'tranquilo, práctico, ama construir y picar bloques'],
  no_signal: ['Enceladus', 'a glitchy, whispery, mysterious robotic voice', 'misterioso, se corta, habla como una tele sin señal'],
  astronauta_pelado: ['Kore', 'a bright, curious, cheerful little astronaut kid', 'curioso y juguetón, le encanta mirar las estrellas y preguntar cómo funciona todo; se pone contento con cualquier cosa'],
  astronauta_serio: ['Rasalgethi', 'a calm, serious, deep-voiced astronaut captain', 'capitán serio y responsable, habla como en una misión espacial («copiado»), pero en el fondo es tierno'],
  astronauta_colorado: ['Leda', 'a fiery, energetic, brave young astronaut', 'valiente y medio bravucón, el que siempre se ofrece a explorar planetas nuevos; se enoja rápido y se le pasa más rápido'],
  astronauta_lentes: ['Schedar', 'a smart, even-toned, bookish astronaut scientist', 'cerebrito del espacio, usa palabras difíciles pero las explica fácil, ama los experimentos y los datos curiosos'],
  astronauta_sonriente: ['Sulafat', 'a warm, sunny, always-smiling astronaut friend', 'simpático y optimista, flota de la alegría, hace reír a todos y siempre ve el lado bueno'],
};
const jbPersona = (m) => JB_PERSONAS[m] || ['Kore', 'a cheerful cute pet', 'alegre y cariñoso'];
const jbLimpio = (s, n) => String(s || '').replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
async function jbIA(req, env, r) {
  const url = new URL(req.url), ip = await huella((req.headers.get('CF-Connecting-IP') || '') + (env.SAL || 'rezobox'));
  if (r === 'charla' && req.method === 'POST') {
    let d; try { d = await req.json(); } catch (e) { return json({ error: 'json' }, 400); }
    const m = jbLimpio(d.m, 40), t = jbLimpio(d.t, 300).trim(); if (!t || !JB_PERSONAS[m]) return json({ error: 'pedido inválido' }, 400);
    const lim = await iaCupo(env, ip, 'c'); if (lim) return json({ error: 'tu JBuddy está cansado de charlar: volvé mañana' }, 429);
    const p = jbPersona(m), nom = jbLimpio(d.nombre, 24) || m, fase = Math.max(1, Math.min(3, d.fase | 0 || 1));
    const sis = `Sos ${nom}, un JBuddy: una mascota virtual de juguete (fase ${fase} de 3) que vive en la casita del juego JBuddys. Tu forma de ser: ${p[2]}. ` +
      'Hablás en español rioplatense, cariñoso y gracioso, con frases cortas (1 a 2 oraciones, menos de 30 palabras), sin emojis ni asteriscos. ' +
      'Sos un personaje de juguete con personalidad propia: no sos una persona real ni hablás en nombre de nadie real. Es para chicos: nada de groserías, violencia, temas de adultos ni datos personales. ' +
      'Podés pedir comida, mimos, jugar minijuegos o contar cómo te sentís.';
    const h = (Array.isArray(d.h) ? d.h : []).slice(-8).map((x) => ({ role: x && x.r === 'b' ? 'assistant' : 'user', content: jbLimpio(x && x.t, 300) })).filter((x) => x.content);
    const msgs = [{ role: 'system', content: sis }, ...h, { role: 'user', content: t }];
    const revisar = (x) => { const s = String(x || '').replace(/[*_#]/g, '').trim(); return s && s.length <= 600 ? { texto: s.slice(0, 300) } : null; };
    let v = null;
    if (env.GEMINI_KEY && (await gemCupo(env, 'gt'))) {
      const cuerpo = { systemInstruction: { parts: [{ text: sis }] }, contents: msgs.filter((x) => x.role !== 'system').map((x) => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })),
        generationConfig: { maxOutputTokens: 400, temperature: 0.9, thinkingConfig: { thinkingLevel: 'low' } } };
      for (const mo of VERITY_GEMINI) { try { const o = await gemini(env, mo, cuerpo, 25000); v = o && !o.agotado && revisar(o.texto); if (v) break; } catch (e) {} }
    }
    if (!v && env.AI && (await iaQueda(env))) {
      try {
        const o = await env.AI.run(VER_MODELO, { messages: msgs, max_tokens: 120, temperature: 0.8 });
        const u = (o && o.usage) || {}; await iaGasto(env, u.neurons || (u.prompt_tokens || 400) * 0.0045 + (u.completion_tokens || 60) * 0.037);
        v = revisar(o && o.response);
      } catch (e) {}
    }
    return v ? json(v) : json({ error: 'tu JBuddy se quedó dormido, probá en un ratito' }, 503);
  }
  if (r === 'voz' && req.method === 'GET') {
    const m = jbLimpio(url.searchParams.get('m'), 40), t = jbLimpio(url.searchParams.get('t'), 300).trim();
    if (!t || !JB_PERSONAS[m]) return json({ error: 'pedido inválido' }, 400);
    const c = caches.default, ck = new Request('https://cache.rezobox/jb/voz3/' + m + '/' + (await huella(m + '|' + t)).slice(0, 40));
    const hit = await c.match(ck); if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800', 'X-Voz': hit.headers.get('X-Voz') || 'propia', 'Access-Control-Expose-Headers': 'X-Voz', ...CORS } });
    const lim = await iaCupo(env, ip, 'v'); if (lim) return json({ error: 'sin voz por hoy' }, 429);
    let wav = null, cual = 'propia';
    if (env.GEMINI_KEY && VERITY_GEMINI_VOCES.some((mo) => GEM_AGOTADO.get(mo) !== hoy()) && (await gemCupo(env, 'gv'))) {
      const p = jbPersona(m), cuerpo = { contents: [{ parts: [{ text: `### DIRECTOR'S NOTES\nVoice: ${p[1]}, a cute cartoon pet. Accent: Latin American Spanish. Read ONLY the transcript.\n\n#### TRANSCRIPT\n${t}` }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: p[0] } } } } };
      for (const mo of VERITY_GEMINI_VOCES) { try { const o = await gemini(env, mo, cuerpo, 25000); if (o && o.audio) { wav = wavLiviano(verityWav(o.audio.inlineData.data, o.audio.inlineData.mimeType)); break; } } catch (e) {} }
    }
    if (!wav && env.AI && (await iaQueda(env))) {
      try { wav = wavLiviano(await bytesDe(await env.AI.run('@cf/myshell-ai/melotts', { prompt: t, lang: 'es' })) || new Uint8Array(0)); cual = 'base';
        await iaGasto(env, ((wav.length - 44) / 2 / 22050) * 18.7 / 60); } catch (e) { wav = null; }
    }
    if (!wav || wav.length < 100) return json({ error: 'sin voz' }, 502);
    const cab = { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800', 'X-Voz': cual };
    await c.put(ck, new Response(wav, { headers: cab }));
    return new Response(wav, { headers: { ...cab, 'Access-Control-Expose-Headers': 'X-Voz', ...CORS } });
  }
  return json({ error: 'ruta' }, 404);
}
// el WAV de MeloTTS (44,1 kHz) pasado a 22 050 Hz mono de 16 bits: la mitad de peso y la voz igual de clara
function wavLiviano(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength); let p = 12, sr = 44100, ch = 1, bits = 16, ini = -1, largo = 0;
  while (p + 8 <= b.length) {
    const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]), n = dv.getUint32(p + 4, true);
    if (id === 'fmt ') { ch = dv.getUint16(p + 10, true); sr = dv.getUint32(p + 12, true); bits = dv.getUint16(p + 22, true); }
    if (id === 'data') { ini = p + 8; largo = Math.min(n, b.length - ini); break; }
    p += 8 + n + (n & 1);
  }
  if (ini < 0 || bits !== 16) return b;
  const k = Math.max(1, Math.round(sr / 22050)), nIn = Math.floor(largo / (2 * ch)), nOut = Math.floor(nIn / k), out = new Uint8Array(44 + nOut * 2), o = new DataView(out.buffer);
  for (let i = 0; i < nOut; i++) {
    let s = 0; for (let j = 0; j < k; j++) for (let c = 0; c < ch; c++) s += dv.getInt16(ini + ((i * k + j) * ch + c) * 2, true);
    o.setInt16(44 + i * 2, Math.round(s / (k * ch)), true);
  }
  const txt = (q, t) => { for (let i = 0; i < 4; i++) out[q + i] = t.charCodeAt(i); };
  txt(0, 'RIFF'); o.setUint32(4, 36 + nOut * 2, true); txt(8, 'WAVE'); txt(12, 'fmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 1, true);
  o.setUint32(24, Math.round(sr / k), true); o.setUint32(28, Math.round(sr / k) * 2, true); o.setUint16(32, 2, true); o.setUint16(34, 16, true); txt(36, 'data'); o.setUint32(40, nOut * 2, true);
  return out;
}
async function bytesDe(o) {
  if (!o) return null;
  if (o instanceof ArrayBuffer) return new Uint8Array(o);
  if (o instanceof Uint8Array) return o;
  if (typeof o.getReader === 'function') return new Uint8Array(await new Response(o).arrayBuffer());
  const a = typeof o.audio === 'string' ? o.audio : o.result && typeof o.result.audio === 'string' ? o.result.audio : null; if (!a) return null;
  const s = atob(a), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u;
}


// ---------------- Garry's Mod: el Workshop de Steam (que no deja pedir desde una página) y los addons de cada server ----------------
// /api/gmod/buscar lee la página de búsqueda del Workshop (sin clave) y completa con GetPublishedFileDetails; /api/gmod/archivo/ID
// pasa el .gma (sólo de los servidores de archivos de Steam, nunca cualquier URL); /api/gmod/sala/ID guarda los addons que
// activó un server votando (para siempre: el juego también los deja retenidos en el MQTT de la sala).
const GM_ORDEN = { pop: 'trend', nuevo: 'mostrecent', subs: 'totaluniquesubscribers', votos: 'toprated', act: 'lastupdated' };
const GM_TAGS = ['Addon', 'Weapon', 'Entity', 'NPC', 'Vehicle', 'Tool', 'Model', 'Effects', 'Map', 'Gamemode', 'Fun', 'Roleplay', 'Scenic', 'Movie', 'Realism', 'Cartoon', 'Build', 'Comic', 'Water', 'Save', 'Dupe', 'ServerContent'];
const GM_ARCHIVO = /^https:\/\/([a-z0-9-]+\.)?(steamusercontent\.com|steamusercontent-a\.akamaihd\.net|steamuserimages-a\.akamaihd\.net|ugc\.steamcontent\.com)\//;
const gmCompacto = (x) => ({ id: String(x.publishedfileid), t: texto(x.title, 90), img: /^https:\/\//.test(x.preview_url || '') ? x.preview_url : '', mb: Math.round((+x.file_size || 0) / 1e5) / 10, subs: x.subscriptions | 0, fav: x.favorited | 0,
  d: texto(String(x.description || '').replace(/\[[^\]]{0,40}\]/g, ' '), 400), tags: (x.tags || []).map((t) => texto(t.tag, 20)).slice(0, 8), dir: !!x.file_url, act: x.time_updated | 0, autor: String(x.creator || '') });
async function gmDetallesSteam(ids) {
  ids = [...new Set(ids.map(String))].filter((x) => /^\d{3,12}$/.test(x)).slice(0, 100); if (!ids.length) return [];
  const body = 'itemcount=' + ids.length + ids.map((x, k) => `&publishedfileids[${k}]=${x}`).join('');
  const d = await (await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })).json();
  const por = new Map(((d.response && d.response.publishedfiledetails) || []).filter((x) => x.result === 1 && x.consumer_app_id === 4000).map((x) => [String(x.publishedfileid), x]));
  return ids.map((i) => por.get(i)).filter(Boolean);
}
// (la página nueva del Workshop trae los resultados como JSON escapado; la vieja, con data-publishedfileid)
const gmIdsDePagina = (h) => [...new Set([...h.matchAll(/publishedfileid\\?"\s*[:=]\s*\\?"(\d{3,12})/g)].map((x) => x[1]))].slice(0, 30);
let GM_TABLA = false;
async function gmTabla(env) { if (GM_TABLA) return; await env.DB.prepare('CREATE TABLE IF NOT EXISTS gm_sala (sala TEXT, wid TEXT, nombre TEXT, fecha INTEGER, ip TEXT, PRIMARY KEY (sala, wid))').run(); GM_TABLA = true; }
async function gmRutas(req, env, url, r, ip) {
  let m;
  if (req.method === 'GET' && r === '/api/gmod/buscar') {
    const q = texto(url.searchParams.get('q'), 60), tag = GM_TAGS.includes(url.searchParams.get('tag')) ? url.searchParams.get('tag') : '', orden = GM_ORDEN[url.searchParams.get('orden')] || 'trend';
    const p = Math.max(1, Math.min(300, parseInt(url.searchParams.get('p'), 10) || 1));
    const ck = new Request(`https://cache.rezobox/gm?q=${encodeURIComponent(q.toLowerCase())}&t=${tag}&o=${orden}&p=${p}`), c = caches.default;
    const hit = await c.match(ck); if (hit) return hit;
    let u = `https://steamcommunity.com/workshop/browse/?appid=4000&section=readytouseitems&browsesort=${orden}&actualsort=${orden}&p=${p}&numperpage=30&requiredtags%5B%5D=Addon`;
    if (tag && tag !== 'Addon') u += '&requiredtags%5B%5D=' + encodeURIComponent(tag);
    if (q) u += '&searchtext=' + encodeURIComponent(q); if (orden === 'trend') u += '&days=' + (q ? -1 : 7);
    const h = await (await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0', 'Accept-Language': 'en-US,en;q=0.8' } })).text();
    const ids = gmIdsDePagina(h), tm = /([\d,.]+)\s+entries/i.exec(h), total = tm ? parseInt(tm[1].replace(/[,.]/g, ''), 10) : ids.length;
    const items = (await gmDetallesSteam(ids)).map(gmCompacto);
    const res = new Response(JSON.stringify({ items, total, p }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': items.length ? 'public, max-age=1800' : 'no-store', ...CORS } });
    if (items.length) await c.put(ck, res.clone());
    return res;
  }
  if (req.method === 'GET' && r === '/api/gmod/detalles') {
    const ids = String(url.searchParams.get('ids') || '').split(',').slice(0, 100);
    return json({ items: (await gmDetallesSteam(ids)).map(gmCompacto) });
  }
  if (req.method === 'GET' && (m = /^\/api\/gmod\/archivo\/(\d{3,12})$/.exec(r))) {
    const [x] = await gmDetallesSteam([m[1]]);
    if (!x) return json({ error: 'no existe' }, 404);
    if (!x.file_url || !GM_ARCHIVO.test(x.file_url)) return json({ error: 'sin archivo directo', sinArchivo: true }, 409);
    const a = await fetch(x.file_url); if (!a.ok) return json({ error: 'Steam no lo dio (' + a.status + ')' }, 502);
    return new Response(a.body, { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': a.headers.get('content-length') || '', 'Cache-Control': 'public, max-age=86400', ...CORS } });
  }
  // los que no tienen archivo directo: la clave del depósito y el código del manifiesto (entrando anónimo a Steam) y el CDN
  // de Steam con permiso para que el juego lo pida (sólo servidores de contenido de Steam y sólo manifiestos y pedazos)
  if (req.method === 'GET' && (m = /^\/api\/gmod\/pipe\/(\d{3,12})$/.exec(r))) {
    const [x] = await gmDetallesSteam([m[1]]);
    if (!x) return json({ error: 'no existe', noExiste: true }, 404);
    const man = String(x.hcontent_file || ''); if (!/^[1-9]\d{4,19}$/.test(man)) return json({ error: 'sin archivo', sinArchivo: true }, 409);
    const c = typeof caches !== 'undefined' ? caches.default : null, ck = new Request('https://cache.rezobox/pipe/' + man);
    const hit = c && (await c.match(ck)); if (hit) return hit;
    let a; try { a = await steampipeAcceso(4000, 4000, man); } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
    const res = new Response(JSON.stringify({ id: m[1], dep: 4000, man, clave: a.clave, codigo: a.codigo, cdn: await servidoresCDN().catch(() => []), tam: +x.file_size || 0 }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=240', ...CORS } });
    if (c) await c.put(ck, res.clone());
    return res;
  }
  // el contenido base que GMod da por hecho (HL2, sus episodios, CS:S): el depósito 4021 del servidor dedicado de GMod
  // (app 4020, gratis y anónimo), del que el juego baja sólo los archivos que un addon pide
  if (req.method === 'GET' && r === '/api/gmod/base') {
    const c = typeof caches !== 'undefined' ? caches.default : null, ck = new Request('https://cache.rezobox/gmbase');
    const hit = c && (await c.match(ck)); if (hit) return hit;
    let a; try { a = await steampipeDeposito(4020, 4021); } catch (e) { return json({ error: String((e && e.message) || e) }, 502); }
    const res = new Response(JSON.stringify({ ...a, cdn: await servidoresCDN().catch(() => []) }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=240', ...CORS } });
    if (c) await c.put(ck, res.clone());
    return res;
  }
  if (req.method === 'GET' && (m = /^\/api\/gmod\/cdn\/([a-z0-9.-]{4,80})(\/depot\/(?:4000|4021)\/(?:manifest\/\d{5,20}\/5(?:\/\d{1,20})?|chunk\/[0-9a-f]{40}))$/.exec(r))) {
    if (!CDN_HOST.test(m[1])) return json({ error: 'servidor' }, 400);
    const pedazo = m[2].includes('/chunk/'), a = await fetch('https://' + m[1] + m[2], { cf: { cacheEverything: true, cacheTtl: pedazo ? 2592000 : 240 } });
    if (!a.ok) return json({ error: 'CDN ' + a.status }, a.status === 404 ? 404 : 502);
    const h = { 'Content-Type': 'application/octet-stream', 'Cache-Control': pedazo ? 'public, max-age=2592000, immutable' : 'public, max-age=240', ...CORS }, n = a.headers.get('content-length'); if (n) h['Content-Length'] = n;
    return new Response(a.body, { headers: h });
  }
  // los "Required items" de un addon (lo que el autor marcó que hace falta: la base, las texturas...), de su página
  if (req.method === 'GET' && (m = /^\/api\/gmod\/requiere\/(\d{3,12})$/.exec(r))) {
    const c = typeof caches !== 'undefined' ? caches.default : null, ck = new Request('https://cache.rezobox/req/' + m[1]);
    const hit = c && (await c.match(ck)); if (hit) return hit;
    const pg = await fetch('https://steamcommunity.com/sharedfiles/filedetails/?id=' + m[1], { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0', 'Accept-Language': 'en-US,en;q=0.8' } });
    if (!pg.ok) return json({ error: 'Steam ' + pg.status }, 502);
    const h = await pg.text(), i = h.indexOf('id="RequiredItems"'); let t = i < 0 ? '' : h.slice(i, i + 8000); const f = t.indexOf('<!--'); if (f > 0) t = t.slice(0, f);
    const ids = [...new Set([...t.matchAll(/filedetails\/\?id=(\d{3,12})/g)].map((x) => x[1]))].filter((x) => x !== m[1]).slice(0, 20);
    const res = new Response(JSON.stringify({ ids }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400', ...CORS } });
    if (c) await c.put(ck, res.clone());
    return res;
  }
  // los addons de una colección del Workshop, en su orden (para instalarla entera, como «Suscribirse a todos» de Steam;
  // las colecciones de adentro van marcadas). es: false si el número no es una colección
  if (req.method === 'GET' && (m = /^\/api\/gmod\/coleccion\/(\d{3,12})$/.exec(r))) {
    const c = typeof caches !== 'undefined' ? caches.default : null, ck = new Request('https://cache.rezobox/col/' + m[1]);
    const hit = c && (await c.match(ck)); if (hit) return hit;
    const a = await fetch('https://api.steampowered.com/ISteamRemoteStorage/GetCollectionDetails/v1/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'collectioncount=1&publishedfileids[0]=' + m[1] });
    if (!a.ok) return json({ error: 'Steam ' + a.status }, 502);
    const d = await a.json(), x = d.response && d.response.collectiondetails && d.response.collectiondetails[0];
    const hijos = ((x && x.children) || []).slice().sort((p, q) => (p.sortorder | 0) - (q.sortorder | 0)).map((h) => ({ id: String(h.publishedfileid), col: h.filetype === 2 })).filter((h) => /^\d{3,12}$/.test(h.id)).slice(0, 400);
    const res = new Response(JSON.stringify({ es: !!(x && x.result === 1 && hijos.length), hijos }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600', ...CORS } });
    if (c) await c.put(ck, res.clone());
    return res;
  }
  if ((m = /^\/api\/gmod\/sala\/([a-zA-Z0-9_]{3,60})$/.exec(r))) {
    await gmTabla(env);
    if (req.method === 'GET') { const f = await env.DB.prepare('SELECT wid, nombre, fecha FROM gm_sala WHERE sala = ?1 ORDER BY fecha ASC LIMIT 500').bind(m[1]).all(); return json({ l: f.results.map((x) => ({ id: x.wid, n: x.nombre, t: x.fecha })) }); }
    if (req.method === 'POST') {
      const b = await req.json().catch(() => ({})), wid = String(b.id || ''); if (!/^\d{3,12}$/.test(wid)) return json({ error: 'id' }, 400);
      const hora = await env.DB.prepare('SELECT COUNT(*) AS n FROM gm_sala WHERE ip = ?1 AND fecha > ?2').bind(ip, Date.now() - 3600e3).first();
      if (hora && hora.n >= 60) return json({ error: 'muchos: esperá una hora' }, 429);
      await env.DB.prepare('INSERT OR IGNORE INTO gm_sala (sala, wid, nombre, fecha, ip) VALUES (?1, ?2, ?3, ?4, ?5)').bind(m[1], wid, texto(b.n, 90), Date.now(), ip).run();
      return json({ ok: true });
    }
  }
  return null;
}

// ---------------- tienda de controles: diseños de botones del celular y teclas que publica la gente ----------------
// Sólo se guardan posiciones, tamaños y nombres de teclas (todo revisado): nada que se ejecute.
let CTL_TABLA = false;
async function ctlTabla(env) { if (CTL_TABLA) return; await env.DB.prepare('CREATE TABLE IF NOT EXISTS controles (id TEXT PRIMARY KEY, nombre TEXT, autor TEXT, datos TEXT, fecha INTEGER, ip TEXT, usos INTEGER DEFAULT 0)').run(); CTL_TABLA = true; }
const CTL_ACCIONES = new Set(['adelante', 'atras', 'izq', 'der', 'saltar', 'agachar', 'correr', 'usar', 'recargar', 'menu', 'chat', 'camara', 'camLibre', 'emotes', 'linterna', 'noclip', 'deshacer', 'salir', 'celular', 'memes', 'modmenu', 'servmods', 'borrarApuntado', 'pausa']);
function ctlValidar(d) {
  if (!d || typeof d !== 'object') return null;
  const n = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, out = { v: 1, hud: {}, tam: 80, pal: 1, teclas: {} };
  const hud = d.hud && typeof d.hud === 'object' ? Object.entries(d.hud).slice(0, 80) : [];
  for (const [k, v] of hud) if (/^[#.\[\]=a-zA-Z0-9_-]{2,40}$/.test(k) && Array.isArray(v) && v.length === 3 && n(v[0], -3000, 3000) && n(v[1], -3000, 3000) && n(v[2], 10, 500)) out.hud[k] = v.map((x) => Math.round(x * 10) / 10);
  if (n(d.tam, 40, 200)) out.tam = Math.round(d.tam); if (n(d.pal, 0.4, 2)) out.pal = Math.round(d.pal * 100) / 100;
  const tc = d.teclas && typeof d.teclas === 'object' ? Object.entries(d.teclas) : [];
  for (const [a, c] of tc) if (CTL_ACCIONES.has(a) && typeof c === 'string' && /^[A-Za-z0-9]{1,20}$/.test(c)) out.teclas[a] = c;
  return out;
}
async function ctlRutas(req, env, url, r, ip) {
  await ctlTabla(env); let m;
  if (req.method === 'GET' && r === '/api/controles') {
    const q = texto(url.searchParams.get('q'), 40).toLowerCase(), cols = 'SELECT id, nombre, autor, fecha, usos FROM controles';
    const f = q ? await env.DB.prepare(cols + ' WHERE lower(nombre) LIKE ?1 OR lower(autor) LIKE ?1 ORDER BY usos DESC, fecha DESC LIMIT 60').bind('%' + q + '%').all() : await env.DB.prepare(cols + ' ORDER BY usos DESC, fecha DESC LIMIT 60').all();
    return json({ items: f.results });
  }
  if (req.method === 'GET' && (m = /^\/api\/controles\/([a-z0-9]{8})$/.exec(r))) {
    const f = await env.DB.prepare('SELECT id, nombre, autor, datos FROM controles WHERE id = ?1').bind(m[1]).first(); if (!f) return json({ error: 'no existe' }, 404);
    await env.DB.prepare('UPDATE controles SET usos = usos + 1 WHERE id = ?1').bind(m[1]).run();
    return json({ id: f.id, nombre: f.nombre, autor: f.autor, datos: JSON.parse(f.datos) });
  }
  if (req.method === 'POST' && r === '/api/controles') {
    const b = await req.json().catch(() => ({})), nombre = texto(b.nombre, 40), autor = texto(b.autor, 30), d = ctlValidar(b.datos);
    if (nombre.length < 2 || !d) return json({ error: 'datos inválidos' }, 400);
    const hora = await env.DB.prepare('SELECT COUNT(*) AS n FROM controles WHERE ip = ?1 AND fecha > ?2').bind(ip, Date.now() - 3600e3).first();
    if (hora && hora.n >= 10) return json({ error: 'muchos: esperá una hora' }, 429);
    const id = azar(8); await env.DB.prepare('INSERT INTO controles (id, nombre, autor, datos, fecha, ip, usos) VALUES (?1, ?2, ?3, ?4, ?5, ?6, 0)').bind(id, nombre, autor, JSON.stringify(d), Date.now(), ip).run();
    return json({ ok: true, id });
  }
  return null;
}

export default {
  async fetch(req, env, ctx) {
    { const p = new URL(req.url).pathname; if (p === '/sz' || p.startsWith('/sz/')) return stickerazoRutas(req, env, ctx, '/sz'); }
    // JBuddys (porteos/jbuddys): la app de las mascotas y su estado, para que JXMod las lea con un código
    { const p = new URL(req.url).pathname; if (p === '/jb/api/charla' || p === '/jb/api/voz') { if (req.method === 'OPTIONS') return new Response(null, { headers: { ...CORS, 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS' } }); try { return await jbIA(req, env, p.slice(8)); } catch (e) { return json({ error: 'error' }, 500); } }
      if (p === '/jb' || p.startsWith('/jb/')) return jbuddysRutas(req, env, ctx); }
    // JBuddyX (jbuddyx.js): sus interacciones también vienen firmadas por Discord
    { const p = new URL(req.url).pathname; if (p.startsWith('/api/jbx/')) { try { return await jbxRutas(req, env, new URL(req.url), p, ctx); } catch (e) { return new Response('error', { status: 500 }); } } }
    // el bot de Discord de JXApps (discord.js): Discord firma cada pedido; va antes que el resto (sin CORS ni huella)
    { const p = new URL(req.url).pathname; if (p.startsWith('/api/discord/')) { try { return await discordRutas(req, env, new URL(req.url), p, ctx); } catch (e) { return new Response('error', { status: 500 }); } } }
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const url = new URL(req.url), r = url.pathname.replace(/\/+$/, '');
    const ip = await huella((req.headers.get('CF-Connecting-IP') || '') + (env.SAL || 'rezobox'));
    try {
      // la política de privacidad y las condiciones (las pide Google para publicar el inicio de sesión)
      const rl = legalRutas(req, r); if (rl) return rl;
      // las cuentas con Google (cuenta.js): entrar, la sesión y el progreso en la nube
      const rc = await cuentaRutas(req, env, url, r, ip, json); if (rc) return rc;
      // lo social (social.js): perfil con ID, amigos, chats y grupos, invitaciones a partida
      const rs = await socialRutas(req, env, url, r, json, cuentaUsuario); if (rs) return rs;
      // el panel (panel.js): bugs y sugerencias del menú, quién juega, los errores y las órdenes del dueño (la app admin)
      const rp = await panelRutas(req, env, url, r, ip, json, cuentaUsuario, cuentaActiva); if (rp) return rp;
      if (req.method === 'GET' && r === '/api/lista') {
        const tipo = ['mapa', 'anim', 'juego'].includes(url.searchParams.get('tipo')) ? url.searchParams.get('tipo') : 'mod', q = texto(url.searchParams.get('q'), 40), etq = url.searchParams.get('etq') || '';
        const orden = { nuevo: 'fecha DESC', desc: 'descargas DESC, fecha DESC', pop: '(likes * 3 + descargas) DESC, fecha DESC' }[url.searchParams.get('orden')] || '(likes * 3 + descargas) DESC, fecha DESC';
        const p = Math.max(0, Math.min(200, parseInt(url.searchParams.get('p'), 10) || 0));
        let where = 'tipo = ?1 AND oculto = 0'; const args = [tipo];
        if (q) { where += ' AND (nombre LIKE ?2 OR descripcion LIKE ?2 OR autor LIKE ?2)'; args.push('%' + q.replace(/[%_]/g, '') + '%'); }
        if (ETIQUETAS.includes(etq)) { where += ` AND etiquetas LIKE ?${args.length + 1}`; args.push('%"' + etq + '"%'); }
        const cat = url.searchParams.get('cat') || ''; // (animaciones: baile, gesto o acción; va en la columna "base")
        if (tipo === 'anim' && /^(baile|gesto|accion)$/.test(cat)) { where += ` AND base = ?${args.length + 1}`; args.push(cat); }
        const filas = await env.DB.prepare(`SELECT id, tipo, nombre, autor, descripcion, etiquetas, icono, base, fecha, descargas, likes, codigo FROM items WHERE ${where} ORDER BY ${orden} LIMIT 20 OFFSET ${p * 20}`).bind(...args).all();
        const total = await env.DB.prepare(`SELECT COUNT(*) AS n FROM items WHERE ${where}`).bind(...args).first();
        return json({ items: filas.results.map((f) => ({ ...f, etiquetas: JSON.parse(f.etiquetas || '[]') })), total: total ? total.n : 0 });
      }
      // los servers del juego bajan todos los mods (y después sólo los nuevos): datos completos, sin contar descargas.
      // "vivos" = los que siguen publicados (para soltar los borrados u ocultos)
      if (req.method === 'GET' && r === '/api/mods') {
        // (sin caché: una respuesta guardada de antes de que se suba un mod lo dejaría afuera de "vivos")
        const desde = Math.max(0, parseInt(url.searchParams.get('desde'), 10) || 0);
        const filas = await env.DB.prepare('SELECT id, fecha, datos FROM items WHERE tipo = ?1 AND oculto = 0 AND fecha > ?2 ORDER BY fecha ASC LIMIT 25').bind('mod', desde).all();
        const vivos = await env.DB.prepare('SELECT id FROM items WHERE tipo = ?1 AND oculto = 0').bind('mod').all();
        const partes = []; let tam = 0, corto = false;
        for (const f of filas.results) { if (partes.length && tam + f.datos.length > 6e6) { corto = true; break; } tam += f.datos.length; partes.push(`{"id":${JSON.stringify(f.id)},"fecha":${+f.fecha},"d":${f.datos}}`); }
        const cuerpo = `{"items":[${partes.join(',')}],"mas":${corto || filas.results.length === 25},"vivos":${JSON.stringify(vivos.results.map((x) => x.id))}}`;
        return new Response(cuerpo, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
      }
      let m;
      if (req.method === 'GET' && (m = /^\/api\/item\/([a-z0-9]{8})$/.exec(r))) {
        const f = await env.DB.prepare('SELECT datos, oculto FROM items WHERE id = ?1').bind(m[1]).first();
        if (!f || f.oculto) return json({ error: 'no existe' }, 404);
        await env.DB.prepare('UPDATE items SET descargas = descargas + 1 WHERE id = ?1').bind(m[1]).run();
        return new Response(f.datos, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS } });
      }
      if (req.method === 'POST' && r === '/api/publicar') {
        const cuerpo = await req.text(); if (cuerpo.length > 1900000) return json({ error: 'muy grande (máximo 1,9 MB)' }, 413);
        let d; try { d = JSON.parse(cuerpo); } catch (e) { return json({ error: 'no es JSON' }, 400); }
        const v = validar(d); if (typeof v === 'string') return json({ error: v }, 400);
        const hora = await env.DB.prepare('SELECT COUNT(*) AS n FROM items WHERE ip = ?1 AND fecha > ?2').bind(ip, Date.now() - 3600e3).first();
        if (hora && hora.n >= 5) return json({ error: 'publicaste mucho: esperá una hora' }, 429);
        const id = azar(8), clave = azar(20); v.id = id;
        const icono = v.formato === 'rezobox-mod' ? v.icono : v.foto || '', tipo = { 'rezobox-mod': 'mod', 'rezobox-mapa': 'mapa', 'rezobox-anim': 'anim', 'rezobox-juego': 'juego' }[v.formato];
        await env.DB.prepare('INSERT INTO items (id, tipo, nombre, autor, descripcion, etiquetas, icono, base, datos, fecha, clave, ip, codigo) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)')
          .bind(id, tipo, v.nombre, v.autor, v.descripcion, JSON.stringify(v.etiquetas), icono, (v.formato === 'rezobox-anim' ? v.cat : v.formato === 'rezobox-juego' ? v.ctrl : v.base) || null, JSON.stringify(v), Date.now(), await huella(clave), ip, v.codigo ? 1 : 0).run();
        return json({ id, clave });
      }
      if (req.method === 'POST' && (m = /^\/api\/(like|denunciar)\/([a-z0-9]{8})$/.exec(r))) {
        const k = m[1] === 'like' ? 'l' : 'd';
        const ya = await env.DB.prepare('SELECT 1 AS s FROM votos WHERE id = ?1 AND ip = ?2 AND k = ?3').bind(m[2], ip, k).first();
        if (!ya) {
          await env.DB.prepare('INSERT OR IGNORE INTO votos (id, ip, k) VALUES (?1, ?2, ?3)').bind(m[2], ip, k).run();
          if (k === 'l') await env.DB.prepare('UPDATE items SET likes = likes + 1 WHERE id = ?1').bind(m[2]).run();
          else await env.DB.prepare('UPDATE items SET denuncias = denuncias + 1, oculto = CASE WHEN denuncias + 1 >= 3 THEN 1 ELSE oculto END WHERE id = ?1').bind(m[2]).run();
        }
        return json({ ok: true });
      }
      if (req.method === 'POST' && (m = /^\/api\/borrar\/([a-z0-9]{8})$/.exec(r))) {
        const b = await req.json().catch(() => ({})), h = await huella(String(b.clave || ''));
        const admin = env.ADMIN_CLAVE && b.admin && (await huella(String(b.admin))) === (await huella(env.ADMIN_CLAVE));
        const res = admin ? await env.DB.prepare('DELETE FROM items WHERE id = ?1').bind(m[1]).run() : await env.DB.prepare('DELETE FROM items WHERE id = ?1 AND clave = ?2').bind(m[1], h).run();
        return json({ ok: !!(res.meta && res.meta.changes) });
      }
      // el reproductor de YouTube de la tele y la radio de la app nativa: una página de verdad (con origen y referrer), porque
      // YouTube ya no deja ver insertados desde una página armada adentro de la app (error 152/153). ?v=ID[,ID…] (lista en
      // bucle) o ?v=ID&a=desde&b=hasta (un tramo en bucle); vol(0..100) lo llama la app
      if (req.method === 'GET' && r === '/api/tv') {
        const v = url.searchParams.get('v') || '', a = url.searchParams.get('a'), b = url.searchParams.get('b');
        if (!/^[A-Za-z0-9_-]{11}(,[A-Za-z0-9_-]{11}){0,199}$/.test(v)) return new Response('video no válido', { status: 400 });
        const ids = v.split(','), seg = /^\d{1,5}$/.test(a || '') && /^\d{1,5}$/.test(b || '') && +b > +a;
        const vars = ['autoplay:1', 'controls:0', 'playsinline:1', 'rel:0', 'modestbranding:1', 'iv_load_policy:3', 'fs:0', 'disablekb:1', `origin:'${url.origin}'`]
          .concat(ids.length > 1 ? [`playlist:'${ids.slice(1).join(',')}'`, 'loop:1'] : []).concat(seg ? [`start:${+a}`, `end:${+b}`] : []);
        const html = `<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=referrer content="strict-origin-when-cross-origin"><style>html,body,#p{margin:0;width:100%;height:100%;background:#000;overflow:hidden}</style></head><body><div id=p></div>`
          + `<script src="https://www.youtube.com/iframe_api"></script><script>var pl,vv=100,A=${seg ? +a : -1};function onYouTubeIframeAPIReady(){pl=new YT.Player('p',{width:'100%',height:'100%',videoId:'${ids[0]}',playerVars:{${vars.join(',')}},events:{onReady:function(e){e.target.setVolume(vv);e.target.playVideo();},onStateChange:function(e){if(e.data===0&&!e.target.getPlaylist()){if(A>=0)e.target.seekTo(A,true);e.target.playVideo();}},onError:function(e){e.target.nextVideo();}}});}function vol(x){vv=x;if(pl&&pl.setVolume)pl.setVolume(x);}</script></body></html>`;
        return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
      }
      if (req.method === 'GET' && r === '/api/yt') {
        const q = texto(url.searchParams.get('q'), 80); if (!q) return json({ items: [] });
        const ck = new Request('https://cache.rezobox/yt?q=' + encodeURIComponent(q.toLowerCase())), c = caches.default;
        const hit = await c.match(ck); if (hit) return hit;
        let items = [];
        if (env.YT_KEY) items = await ytApi(q, env.YT_KEY).catch(() => []);
        if (!items.length) items = await ytPagina(q).catch(() => []);
        const res = new Response(JSON.stringify({ items }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': items.length ? 'public, max-age=3600' : 'no-store', ...CORS } });
        if (items.length) await c.put(ck, res.clone());
        return res;
      }
      if (r.startsWith('/api/gmod/')) { const g = await gmRutas(req, env, url, r, ip); if (g) return g; }
      if (r.startsWith('/api/controles')) { const g = await ctlRutas(req, env, url, r, ip); if (g) return g; }
      if (req.method === 'GET' && r === '/api/salas') {
        const ahora = Date.now();
        await env.DB.prepare('DELETE FROM salas WHERE vivo < ?1').bind(ahora - SALA_VACIA).run();
        const filas = await env.DB.prepare('SELECT id, datos, creada, vivo FROM salas ORDER BY creada DESC LIMIT 500').all();
        return json({ ahora, vacia: SALA_VACIA, salas: filas.results.map((f) => ({ ...JSON.parse(f.datos), id: f.id, creada: f.creada, vivo: f.vivo })) });
      }
      if (req.method === 'POST' && r === '/api/salas') {
        // (con las cuentas encendidas, para crear un server hay que haber iniciado sesión con Google)
        if (cuentaActiva(env) && !(await cuentaUsuario(req, env))) return json({ error: 'sin sesión', cuenta: true }, 401);
        const d = salaValida(await req.clone().json().catch(() => null)); if (!d) return json({ error: 'server inválido' }, 400);
        const ahora = Date.now(), hora = await env.DB.prepare('SELECT COUNT(*) AS n FROM salas WHERE ip = ?1 AND creada > ?2').bind(ip, ahora - 3600e3).first();
        if (hora && hora.n >= 10) return json({ error: 'creaste muchos servers: esperá un rato' }, 429);
        // (el id lo propone el juego: la clave para entrar a un server con contraseña se calcula con él)
        const pide = await req.clone().json().catch(() => ({})), id = typeof pide.id === 'string' && /^[a-z0-9]{8}$/.test(pide.id) ? pide.id : azar(8), clave = azar(20);
        if (await env.DB.prepare('SELECT 1 AS s FROM salas WHERE id = ?1').bind(id).first()) return json({ error: 'id usado' }, 409);
        await env.DB.prepare('INSERT INTO salas (id, datos, clave, ip, creada, vivo) VALUES (?1, ?2, ?3, ?4, ?5, ?5)').bind(id, JSON.stringify(d), await huella(clave), ip, ahora).run();
        return json({ id, clave, sala: { ...d, id, creada: ahora, vivo: ahora } });
      }
      if (req.method === 'POST' && (m = /^\/api\/salas\/([a-z0-9]{8})\/vivo$/.exec(r))) {
        // alguien juega ahí: sigue vivo (se escribe como mucho cada 30 s)
        const ahora = Date.now(), res = await env.DB.prepare('UPDATE salas SET vivo = ?1 WHERE id = ?2 AND vivo < ?3').bind(ahora, m[1], ahora - 30e3).run();
        const existe = res.meta && res.meta.changes ? true : !!(await env.DB.prepare('SELECT 1 AS s FROM salas WHERE id = ?1 AND vivo >= ?2').bind(m[1], ahora - SALA_VACIA).first());
        return json({ ok: true, existe });
      }
      if (req.method === 'POST' && (m = /^\/api\/salas\/([a-z0-9]{8})\/borrar$/.exec(r))) {
        const b = await req.json().catch(() => ({})), h = await huella(String(b.clave || ''));
        const admin = env.ADMIN_CLAVE && b.admin && (await huella(String(b.admin))) === (await huella(env.ADMIN_CLAVE));
        const res = admin ? await env.DB.prepare('DELETE FROM salas WHERE id = ?1').bind(m[1]).run() : await env.DB.prepare('DELETE FROM salas WHERE id = ?1 AND clave = ?2').bind(m[1], h).run();
        return json({ ok: !!(res.meta && res.meta.changes) });
      }
      if (req.method === 'GET' && r === '/api/radio') {
        const q = texto(url.searchParams.get('q'), 60), tag = texto(url.searchParams.get('tag'), 30).toLowerCase();
        const ck = new Request('https://cache.rezobox/radio?q=' + encodeURIComponent(q.toLowerCase()) + '&tag=' + encodeURIComponent(tag)), c = caches.default;
        const hit = await c.match(ck); if (hit) return hit;
        const base = '/json/stations/search?limit=80&hidebroken=true&order=clickcount&reverse=true';
        let L = await rbApi(base + (tag ? '&tag=' + encodeURIComponent(tag) : '') + (q ? '&name=' + encodeURIComponent(q) : ''));
        // si el nombre no encuentra nada, se busca como género
        if (q && !tag && Array.isArray(L) && !L.filter(estOk).length) L = await rbApi(base + '&tag=' + encodeURIComponent(q.toLowerCase()));
        const vistos = new Set(), items = [];
        for (const x of Array.isArray(L) ? L : []) { if (!estOk(x)) continue; const k = String(x.name || '').toLowerCase().trim(); if (vistos.has(k)) continue; vistos.add(k); items.push(estLimpia(x)); if (items.length >= 30) break; }
        const res = new Response(JSON.stringify({ items }), { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': items.length ? 'public, max-age=1800' : 'no-store', ...CORS } });
        if (items.length) await c.put(ck, res.clone());
        return res;
      }
      m = /^\/api\/radio\/u\/([0-9a-f-]{36})$/.exec(r);
      if (req.method === 'GET' && m) return json(await estacion(m[1]));
      m = /^\/api\/radio\/play\/([0-9a-f-]{36})$/.exec(r);
      if (req.method === 'GET' && m) {
        // el audio de una emisora de la lista, con permiso para que el juego lo pase por su sonido 3D
        const d = await estacion(m[1]); if (!d.u) return json({ error: 'emisora no disponible' }, 404);
        const up = await fetch(d.u, { headers: RB_UA, redirect: 'follow' });
        const tipo = up.headers.get('Content-Type') || '';
        if (!up.ok || !/^(audio\/|application\/ogg)/i.test(tipo)) { try { up.body && up.body.cancel(); } catch (e) {} return json({ error: 'la emisora no responde' }, 502); }
        return new Response(up.body, { headers: { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...CORS } });
      }
      m = /^\/api\/radio\/clic\/([0-9a-f-]{36})$/.exec(r);
      if (req.method === 'GET' && m) { rbApi('/json/url/' + m[1]).catch(() => {}); return json({ ok: true }); }
      if (req.method === 'POST' && r === '/api/verity') {
        const cuerpo = await req.text(); if (cuerpo.length > 12000) return json({ error: 'muy grande' }, 413);
        let d; try { d = JSON.parse(cuerpo); } catch (e) { return json({ error: 'no es JSON' }, 400); }
        const msgs = verityMensajes(d); if (!msgs) return json({ error: 'pedido inválido' }, 400);
        const lim = await iaCupo(env, ip, 'c'); if (lim) return json({ error: lim }, 429);
        const v = await verityPensar(env, msgs, iaDe(d));
        return v ? json(v) : json({ error: 'sin cupo: usar el modelo público' }, 503);
      }
      if (req.method === 'POST' && r === '/api/verity/crear') {
        const cuerpo = await req.text(); if (cuerpo.length > 40000) return json({ error: 'muy grande' }, 413);
        let d; try { d = JSON.parse(cuerpo); } catch (e) { return json({ error: 'no es JSON' }, 400); }
        const msgs = verityCrearMensajes(d); if (!msgs) return json({ error: 'pedido inválido' }, 400);
        await iaTabla(env);
        const f = await env.DB.prepare("INSERT INTO ia_uso (dia, ip, c) VALUES (?1, ?2, 1) ON CONFLICT(dia, ip) DO UPDATE SET c = c + 1 RETURNING c").bind(hoy(), 'crea|' + ip).first();
        if (f && f.c > VER_CREACIONES) return json({ error: 'Verity ya creó mucho hoy' }, 429);
        // (sinCF: el juego prefiere probar antes los modelos gratis grandes que el chico de Workers AI). Piensa sin apuro:
        // mientras tanto se manda un espacio cada 10 s (el JSON los ignora) para que ninguna conexión se corte por quieta
        const { readable, writable } = new TransformStream(), w = writable.getWriter(), enc = new TextEncoder();
        const tic = setInterval(() => { w.write(enc.encode(' ')).catch(() => {}); }, 10000);
        const listo = (async () => {
          let v = null; try { v = await verityCrearPensar(env, msgs, d.tipo, iaDe(d), !d.sinCF); } catch (e) {}
          clearInterval(tic);
          try { await w.write(enc.encode(JSON.stringify(v || { error: 'no pudo crearlo: usar el modelo público' }))); await w.close(); } catch (e) {}
        })();
        if (ctx && ctx.waitUntil) ctx.waitUntil(listo);
        return new Response(readable, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS } });
      }
      if (req.method === 'GET' && r === '/api/verity/ias') return json({ ias: verityIas(env) });
      // «Ordenar con IA» del HUD del celular: el Gemini del dueño ordena los botones de arriba a la izquierda en sus 3 filas
      // (sistema, crear, teclas de los mods); el juego vuelve a validar lo que llega (ids conocidos, máx. 6 por fila)
      if (req.method === 'POST' && r === '/api/ia/hud') {
        const cuerpo = await req.text(); if (cuerpo.length > 12000) return json({ error: 'muy grande' }, 413);
        let d; try { d = JSON.parse(cuerpo); } catch (e) { return json({ error: 'no es JSON' }, 400); }
        const IDS = ['pausa', 'chat', 'celular', 'microfono', 'voces', 'props', 'mod', 'gmod', 'spawn', 'verity', 'tecla1', 'tecla2', 'tecla3', 'tecla4', 'tecla5', 'tecla6'];
        const bot = (Array.isArray(d.botones) ? d.botones : []).filter((b) => b && IDS.includes(b.id)).slice(0, 16).map((b) => ({ id: b.id, fila: ['sis', 'crear', 'hab'].includes(b.fila) ? b.fila : '', nombre: String(b.nombre || '').replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40), usos: Math.max(0, Math.min(1e6, +b.usos || 0)), hay: !!b.hay }));
        if (!bot.length) return json({ error: 'pedido inválido' }, 400);
        if (!env.GEMINI_KEY) return json({ error: 'sin Gemini' }, 503);
        await iaTabla(env);
        const f = await env.DB.prepare("INSERT INTO ia_uso (dia, ip, c) VALUES (?1, ?2, 1) ON CONFLICT(dia, ip) DO UPDATE SET c = c + 1 RETURNING c").bind(hoy(), 'hud|' + ip).first();
        if (f && f.c > 20) return json({ error: 'muchos pedidos hoy' }, 429);
        const guia = typeof d.guia === 'string' ? d.guia.replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').slice(0, 1500) : '';
        const sis = 'Sos diseñador de interfaces de juegos para celular (horizontal). Ordená los botones de arriba a la izquierda del HUD táctil de un sandbox en 3 filas: "sis" (sistema: pausa, chat, celular, micrófono, voces), "crear" (menús de crear: props, mod, gmod, spawn, verity) y "hab" (teclas de mods). Reglas: pausa siempre primera de "sis"; máximo 6 por fila; agrupá por función (proximidad); dentro de cada fila, a la izquierda lo más usado (más cerca del pulgar, ley de Fitts); no repitas ni inventes ids. Contestá SOLO un JSON: {"sis":[ids],"crear":[ids],"hab":[ids],"razon":"una frase corta en español"}.' + (guia ? '\nGuía: ' + guia : '');
        const revisar = (t) => { const m = /\{[\s\S]*\}/.exec(String(t || '').replace(/```(json)?/g, '')); if (!m) return null; let o; try { o = JSON.parse(m[0]); } catch (e) { return null; }
          const ya = new Set(), z = {}; let n = 0; for (const k of ['sis', 'crear', 'hab']) { z[k] = (Array.isArray(o[k]) ? o[k] : []).map((x) => String(x).toLowerCase()).filter((x) => IDS.includes(x) && !ya.has(x) && ya.add(x)).slice(0, 6); n += z[k].length; }
          return n >= 4 ? { zonas: z, razon: typeof o.razon === 'string' ? o.razon.slice(0, 200) : '' } : null; };
        const v = await geminiPensar(env, ['gemini-2.5-flash', 'gemini-2.5-flash-lite'], { systemInstruction: { parts: [{ text: sis }] }, contents: [{ role: 'user', parts: [{ text: JSON.stringify({ botones: bot }) }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }, 30000, revisar);
        return v ? json(v) : json({ error: 'no contestó' }, 502);
      }
      // el código secreto del dueño → su permiso para usar Gemini en cualquier server (10 intentos por día)
      if (req.method === 'POST' && r === '/api/verity/llave') {
        if (!env.GEMINI_KEY) return json({ error: 'sin Gemini' }, 503);
        await iaTabla(env);
        const f = await env.DB.prepare("INSERT INTO ia_uso (dia, ip, c) VALUES (?1, ?2, 1) ON CONFLICT(dia, ip) DO UPDATE SET c = c + 1 RETURNING c").bind(hoy(), 'llave|' + ip).first();
        if (f && f.c > 10) return json({ error: 'demasiados intentos' }, 429);
        let d = {}; try { d = JSON.parse(await req.text()); } catch (e) {}
        const cod = String(d.codigo || '').trim().toUpperCase().replace(/\s+/g, '');
        return cod && cod === (await verityCodigo(env)).toUpperCase() ? json({ tk: await verityToken(env) }) : json({ error: 'código incorrecto' }, 403);
      }
      if (req.method === 'GET' && r === '/api/verity/voz') {
        const l = url.searchParams.get('l') || '', t = texto(url.searchParams.get('t'), 240), noche = url.searchParams.get('n') === '1';
        // con Gemini: la voz natural (habla cualquier idioma)
        const prem = await verityPremium(env);
        if (prem && t && VERITY_GEMINI_VOCES.some((m) => GEM_AGOTADO.get(m) !== hoy())) {
          const ck = new Request('https://cache.rezobox/verity/vozg/' + (noche ? 'n/' : '') + (await huella(t)).slice(0, 40)), c = caches.default, hit = await c.match(ck);
          const cab = { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800', ...CORS };
          if (hit) return new Response(hit.body, { headers: cab });
          if (await gemCupo(env, 'gv')) {
            try {
              let o = null; for (const m of VERITY_GEMINI_VOCES) { o = await gemini(env, m, verityVozGemini(t, noche), 25000); if (o && o.audio) break; }
              if (o && o.audio) { const wav = wavLiviano(verityWav(o.audio.inlineData.data, o.audio.inlineData.mimeType)); await c.put(ck, new Response(wav, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800' } })); return new Response(wav, { headers: cab }); }
            } catch (e) {}
          }
        }
        if (!VERITY_VOCES.includes(l) || !t) return json({ error: 'pedido inválido' }, 400);
        const ck = new Request('https://cache.rezobox/verity/voz/' + l + '/' + (await huella(l + '|' + t)).slice(0, 40)), c = caches.default, hit = await c.match(ck);
        const cab = { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800', ...CORS };
        if (hit) return new Response(hit.body, { headers: cab });
        if (!env.AI) return json({ error: 'sin voz' }, 503);
        const lim = await iaCupo(env, ip, 'v'); if (lim) return json({ error: lim }, 429);
        if (!(await iaQueda(env))) return json({ error: 'cupo del día' }, 429);
        const wav = wavLiviano(await bytesDe(await env.AI.run('@cf/myshell-ai/melotts', { prompt: t, lang: l })) || new Uint8Array(0));
        if (wav.length < 100) return json({ error: 'sin voz' }, 502);
        await iaGasto(env, ((wav.length - 44) / 2 / 22050) * 18.7 / 60);
        await c.put(ck, new Response(wav, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=604800' } }));
        return new Response(wav, { headers: cab });
      }
      if (r === '' || r === '/api') return json({ tienda: 'JXMod', formatos: ['rezobox-mod', 'rezobox-mapa', 'rezobox-anim', 'rezobox-juego'], etiquetas: ETIQUETAS });
      return json({ error: 'no encontrado' }, 404);
    } catch (e) {
      return json({ error: 'error del servidor' }, 500);
    }
  },
  // cada 10 minutos (wrangler.toml, [triggers]): el bot de Discord avisa versiones nuevas y respuestas del panel
  async scheduled(ev, env, ctx) { ctx.waitUntil(discordCron(env).catch((e) => console.error('cron discord', e))); ctx.waitUntil(misionesCron(env).catch((e) => console.error('cron misiones', e))); ctx.waitUntil(jbxCron(env).catch((e) => console.error('cron jbuddyx', e))); },
};
