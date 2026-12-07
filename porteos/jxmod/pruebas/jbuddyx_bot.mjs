// JBuddyX (tienda/jbuddyx.js y jbuddyx_puerta.js) probado sin Discord ni Cloudflare: firmas Ed25519 de verdad (llave de
// prueba), D1 de mentira sobre SQLite con las tablas jb_* de jbmisiones.js, API de Discord y Workers AI falsos.
//  1. firma: sin firma o mala 401, PING → PONG;           2. /jxb: código malo, 5 malos = espera de 15 min, bueno vincula, uno solo por cuenta;
//  3. mensajes: 8 letras, repetidos, pausa de 5 s, tope 200/día, nada de texto guardado; meta 3 completa la misión y festeja sin mencionar;
//  4. captura, link de Rezona, respuesta, reacción (una vez por mensaje, a otros, no bots); 5. cada 30 misiones, 3 premium;
//  6. /checkin /tasks /jbuddy /leaderboard /unlink (borra todo); 7. /ask: límites, IA, lore enseñado, mención, misión;
//  8. admin: /jbx-config y /jbx-lore (sólo con permiso), bienvenida fija; 9. la puerta: intents, mensajes, reacciones, 4014, versión, /ask;
//  10. cron y comandos registrables.
// uso: node jbuddyx_bot.mjs
import { d1 } from '../../stickerazo/pruebas/d1_falsa.mjs';
const J = await import('../tienda/jbuddyx.js');
const P = await import('../tienda/jbuddyx_puerta.js');
const M = await import('../tienda/jbmisiones.js');
const R = []; const ok = (n, c, d) => { R.push(!!c); console.log((c ? 'OK   ' : 'FALLA') + ' ' + n + (d !== undefined ? ' · ' + JSON.stringify(d).slice(0, 300) : '')); };
const enc = new TextEncoder(), hex = (u) => [...new Uint8Array(u)].map((b) => b.toString(16).padStart(2, '0')).join('');
const par = await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify']);
const pub = hex(await crypto.subtle.exportKey('raw', par.publicKey));
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const G = '1573901258845065298', CANAL = '1578177486104166432', OTRO = '999', YO = 'bot1', APP = 'app1';
const llamadas = []; let nmsg = 1, ia = [], iaTexto = 'Los rayos azules se ganan con tareas. ⚡';
async function falso(url, op = {}) {
  const u = String(url), m = op.method || 'GET', b = op.body ? JSON.parse(op.body) : undefined;
  if (!u.startsWith('https://discord.com/api/v10')) return new Response('?', { status: 404 });
  const ruta = u.slice('https://discord.com/api/v10'.length); llamadas.push({ m, ruta, b, auth: (op.headers || {}).Authorization });
  if (m === 'POST' && /\/channels\/\w+\/messages$/.test(ruta)) return new Response(JSON.stringify({ id: 'm' + nmsg++ }));
  if (m === 'PATCH' && /\/channels\/\w+\/messages\/\w+$/.test(ruta) && /404/.test(String(globalThis.FALLA_PATCH))) return new Response('{}', { status: 404 });
  if (m === 'GET' && ruta === '/users/@me') return new Response(JSON.stringify({ username: 'JBuddyX' }));
  return new Response(JSON.stringify({ id: 'x' }));
}
const db = d1();
await db._db.exec("CREATE TABLE jb_duenos (id TEXT PRIMARY KEY, codigo TEXT, token_h TEXT, datos TEXT, creado INTEGER, cambiado INTEGER, ip TEXT)");
const env = { DB: db, JBX_ADMIN_HASH: '63c9b4e374b3862d3ebc05317a2e0ffefb522c5a352424582fe10d15005549c0', JBUDDYX_TOKEN: 'tokJB', JBUDDYX_PUBLIC_KEY: pub, __fetch: falso, AI: { run: async (m, o) => { ia.push({ m, o }); if (iaTexto === null) throw new Error('caído'); return { response: iaTexto }; } } };
const pend = []; const ctx = { waitUntil: (p) => pend.push(p) };
const hechos = async () => { await Promise.all(pend.splice(0)); };
const msgsDe = (k) => llamadas.slice(k).filter((c) => c.m === 'POST' && /\/messages$/.test(c.ruta));
async function firmar(o, malo) {
  const cuerpo = JSON.stringify(o), ts = String(Math.floor(Date.now() / 1000));
  const sig = hex(await crypto.subtle.sign('Ed25519', par.privateKey, enc.encode(ts + cuerpo)));
  return new Request('https://x/api/jbx/interacciones', { method: 'POST', headers: { 'X-Signature-Ed25519': malo ? sig.replace(/^./, sig[0] === 'a' ? 'b' : 'a') : sig, 'X-Signature-Timestamp': ts }, body: cuerpo });
}
let sigId = 1;
async function inter(nombre, opts = {}, { user = '10001', perms = '0', canal = CANAL, guild = G, tipo = 2, custom } = {}) {
  const it = { id: 'i' + sigId++, application_id: APP, token: 'tk' + sigId, type: tipo, guild_id: guild, channel_id: canal, member: { user: { id: user, username: 'user' + user }, permissions: perms },
    data: tipo === 3 ? { custom_id: custom } : { name: nombre, options: opts.sub ? [{ type: 1, name: opts.sub, options: Object.entries(opts.op || {}).map(([name, value]) => ({ name, value })) }] : Object.entries(opts).map(([name, value]) => ({ name, value })) } };
  const r = await J.jbxRutas(await firmar(it), env, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx); await hechos();
  return { st: r.status, o: await r.json() };
}
const texto = (r) => JSON.stringify(r.o);
const EFI = 64;

// 1. firma
const sinFirma = await J.jbxRutas(new Request('https://x/api/jbx/interacciones', { method: 'POST', body: '{}' }), env, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx);
const mala = await J.jbxRutas(await firmar({ type: 1 }, true), env, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx);
const ping = await J.jbxRutas(await firmar({ type: 1 }), env, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx);
const sinClave = await J.jbxRutas(await firmar({ type: 1 }), { ...env, JBUDDYX_PUBLIC_KEY: '' }, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx);
const otraRuta = await J.jbxRutas(new Request('https://x/api/jbx/otra'), env, new URL('https://x/api/jbx/otra'), '/api/jbx/otra', ctx);
ok('1. sin firma y con firma mala: 401; PING → PONG; sin clave pública cargada: 503; otra ruta: 404', sinFirma.status === 401 && mala.status === 401 && (await ping.json()).type === 1 && sinClave.status === 503 && otraRuta.status === 404);

// 2. vincular
await M.vinculoDiscord(env, '1');   // (crea las tablas jb_*)
const ahora0 = Date.now(), cod = (c, o, vence) => db._db.prepare('INSERT INTO jb_dc_codigos (codigo, owner_id, creado, vence) VALUES (?,?,?,?)').run(c, o, ahora0, vence || ahora0 + 6e5);
await db._db.prepare('INSERT INTO jb_duenos (id, datos) VALUES (?,?)').run('o1', JSON.stringify({ mascota: { id: 'pusheen', nombre: 'Panqueque', fase: 2 }, mascotas: [{ id: 'pusheen', nombre: 'Panqueque', fase: 2, nivel: 4 }] }));
cod('ABCD2345', 'o1');
let r = await inter('jxb', { codigo: 'x' }, { user: '10001' });   // (formato malo)
const malForm = /parece un código/.test(texto(r));
r = await inter('jxb', { codigo: 'ZZZZ9999' }, { user: '10001' });
const noExiste = /no existe/.test(texto(r)) && r.o.data.flags === EFI;
for (let i = 0; i < 2; i++) await inter('jxb', { codigo: 'ZZZZ9999' }, { user: '10001' });
r = await inter('jxb', { codigo: 'ZZZZ9999' }, { user: '10001' });   // (5º malo)
const quinto = /no existe/.test(texto(r));
r = await inter('jxb', { codigo: 'ABCD2345' }, { user: '10001' });   // (con el bueno, ya bloqueado)
const bloqueado = /15 min/.test(texto(r)) && !(await M.vinculoDiscord(env, '10001'));
r = await inter('jxb', { codigo: 'ABCD2345' }, { user: '10002' });
const vinc = await M.vinculoDiscord(env, '10002');
const embV = r.o.data.embeds[0];
ok('2. /jxb: formato malo y código malo cuentan; al 5º malo, 15 min de espera (aunque después venga el bueno); otra persona con el bueno se vincula (respuesta efímera con botones)',
  malForm && noExiste && quinto && bloqueado && vinc && vinc.ownerId === 'o1' && /Panqueque|JBuddys/.test(embV.description) && r.o.data.flags === EFI && r.o.data.components[0].components.length === 4, { vinc });
cod('EFGH2345', 'o1');
r = await inter('jxb', { codigo: 'EFGH2345' }, { user: '10002' });
const ya = /Ya estás vinculado/.test(texto(r));
cod('IJKL2345', 'o9'); r = await inter('jxb', { codigo: 'IJKL2345' }, { user: '10003' });
ok('2b. ya vinculado: avisa; un código de otra cuenta con un Discord nuevo vincula; el mismo código no sirve dos veces', ya && !!(await M.vinculoDiscord(env, '10003')) && /used-code|ya se usó/.test(texto(await inter('jxb', { codigo: 'IJKL2345' }, { user: '10004' }))));
const sinV = await inter('tasks', {}, { user: '10009' });
ok('2c. sin vincular, /tasks explica cómo', /No estás vinculado|Todavía no estás vinculado/.test(texto(sinV)) && sinV.o.data.flags === EFI);

// 3. mensajes
const mem = J.crearMem(); const U = '10002'; let T = Date.now() + 60e3;
const mk = (txt, extra = {}) => ({ id: 'mm' + sigId++, guild_id: G, channel_id: CANAL, author: { id: U, username: '10002' }, content: txt, ...extra });
const eg = (ahora, txt, extra) => J.procesarMensaje(env, mk(txt, extra), mem, ahora);
const k0 = llamadas.length;
const a1 = await eg(T, 'hola');                        // corto
const a2 = await eg(T, 'aaaaaaaaaaaaaaaa');            // poca variedad
const a3 = await eg(T, 'https://example.com/x <@123>');  // links y menciones no son letras
const b1 = await eg(T, 'este es un mensaje de verdad');
const b2 = await eg(T + 1000, 'este es otro mensaje distinto');   // pausa
const b3 = await eg(T + 6000, 'Este es un mensaje de VERDAD!!');  // repetido (normaliza)
const b4 = await eg(T + 6500, 'ahora sí otra cosa bien distinta');
ok('3. mensajes: corto, de una sola letra y sólo links no cuentan; el primero sí; con 1 s de diferencia (pausa de 5 s) no; el repetido no; con 5 s sí',
  a1.contado === false && a2.contado === false && a3.contado === false && b1.contado && !b2.contado && !b3.contado && b1.contado && !b2.contado && !b3.contado && b4.contado, [a1, b1, b2, b3, b4].map((x) => x.contado));
const b5 = await eg(T + 12000, 'una tercera frase que sí cuenta');
let hoy = db._db.prepare("SELECT * FROM jbx_msgs WHERE did = '10002'").get();
const comp = db._db.prepare("SELECT * FROM jb_dc_comp WHERE discord_id = '10002'").all();
const fest = msgsDe(k0);
ok('3b. con la meta de 3 mensajes (servidor de pruebas) se cumple «Charlita» (+2 rayos azules) y se festeja en el canal de JBuddys sin mencionar a nadie',
  hoy && hoy.hoy === 3 && comp.some((x) => x.task_id === 'dc_msgs10' && x.azules === 2) && fest.length === 1 && fest[0].b.allowed_mentions.parse.length === 0 && /Charlita/.test(JSON.stringify(fest[0].b)) && fest[0].ruta === `/channels/${CANAL}/messages`, { hoy, n: comp.length });
const act = db._db.prepare("SELECT * FROM jb_dc_actividad WHERE discord_id = '10002'").get();
ok('3c. avisa los totales a actividadDiscord (hoy, semana y total) y no queda el texto de nadie en la base',
  act && act.hoy === 3 && act.total === 3 && !JSON.stringify(db._db.prepare("SELECT * FROM jbx_msgs").all()).includes('verdad') && !['jbx_prog', 'jbx_visto', 'jbx_msgs', 'jbx_conf'].some((t) => JSON.stringify(db._db.prepare('SELECT * FROM ' + t).all()).includes('tercera')));
const sinV2 = await J.procesarMensaje(env, { ...mk('un mensaje largo de alguien sin vincular'), author: { id: '100077', username: 'x' } }, mem, T + 20000);
const bot = await J.procesarMensaje(env, { ...mk('un mensaje largo de un bot'), author: { id: '10002', bot: true } }, mem, T + 20000);
const dm = await J.procesarMensaje(env, { ...mk('un mensaje largo por privado'), guild_id: undefined }, mem, T + 20000);
ok('3d. no se mira a quien no se vinculó, ni a bots, ni los privados', sinV2 === null && bot === null && dm === null && !db._db.prepare("SELECT * FROM jbx_msgs WHERE did = '100077'").get());
// tope de 200 por día
const dk = J.claveDia(T, -180), sk = J.claveSemana(T, -180);
db._db.prepare("UPDATE jbx_msgs SET hoy = 200, dia = ? WHERE did = '10002'").run(dk); mem.cont.delete('10002');
const tope = await eg(T + 30000, 'un mensaje que pasa el filtro pero no el tope');
ok('3e. tope de 200 mensajes por día: el 201 no cuenta', tope.contado === false && db._db.prepare("SELECT hoy FROM jbx_msgs WHERE did = '10002'").get().hoy === 200);
db._db.prepare("UPDATE jbx_msgs SET hoy = 5, dia = ? WHERE did = '10002'").run('2000-01-01'); mem.cont.delete('10002');
const nuevoDia = await eg(T + 40000, 'otro día, un mensaje que otra vez cuenta');
ok('3f. al cambiar el día, el contador de hoy vuelve a empezar (y la semana sigue)', nuevoDia.contado && db._db.prepare("SELECT hoy, total FROM jbx_msgs WHERE did = '10002'").get().hoy === 1);
// la pausa configurable en otro servidor (30 s por defecto)
const mem2 = J.crearMem(); const c1 = await J.procesarMensaje(env, { ...mk('mensaje en otro servidor sin configurar'), guild_id: OTRO, channel_id: 'c9' }, mem2, T + 50000);
const c2 = await J.procesarMensaje(env, { ...mk('segundo mensaje en otro servidor distinto'), guild_id: OTRO, channel_id: 'c9' }, mem2, T + 60000);
const c3 = await J.procesarMensaje(env, { ...mk('tercer mensaje en otro servidor y bien distinto'), guild_id: OTRO, channel_id: 'c9' }, mem2, T + 90000);
ok('3g. un servidor sin configurar usa los valores por defecto: pausa de 30 s', c1.contado && !c2.contado && c3.contado);

// 4. captura, link, respuesta, reacción
const hechaIds = () => db._db.prepare("SELECT task_id FROM jb_dc_comp WHERE discord_id = '10002'").all().map((x) => x.task_id);
const img = await eg(T + 100000, 'x', { attachments: [{ filename: 'jbuddy.png', content_type: 'image/png' }] });
const imgOtro = await eg(T + 100001, 'x', { channel_id: 'otro', attachments: [{ filename: 'jbuddy2.png', content_type: 'image/png' }] });
const lnk = await eg(T + 100002, 'mirá lo que hice https://web.rezona.ai/share/game/abc');
ok('4. captura y link de Rezona en el canal de JBuddys completan sus misiones; fuera de ese canal, no', img.completadas.some((c) => c.taskId === 'dc_imagen') && lnk.completadas.some((c) => c.taskId === 'dc_link_rezona') && imgOtro.completadas.length === 0 && hechaIds().includes('dc_link_rezona'));
const rep = (id, autor, bot) => ({ id: 'r' + sigId++, referenced_message: { id, author: { id: autor, bot: !!bot } } });
const t5 = T + 200000;
const r0 = await eg(t5, 'ok', rep('ref1', '10005'));                         // corto
const r1 = await eg(t5 + 6000, 'te respondo con algo de verdad uno', rep('ref1', '10005'));
const r1b = await eg(t5 + 12000, 'te respondo otra vez al mismo mensaje', rep('ref1', '10005'));   // mismo mensaje
const r1c = await eg(t5 + 18000, 'respuesta a mi propio mensaje largo', rep('ref9', '10002'));       // a uno mismo
const r1d = await eg(t5 + 24000, 'respuesta a un bot bastante larga', rep('ref8', '10006', true));
const r2 = await eg(t5 + 30000, 'y ahora respondo a otra persona distinta', rep('ref2', '10005'));
ok('4b. responderle a otras personas: corto, mismo mensaje, uno mismo y bots no suman; dos mensajes distintos completan «Entrá en la charla»',
  !r0.completadas.some((c) => c.taskId === 'dc_responder') && !r1.completadas.some((c) => c.taskId === 'dc_responder') && !r1b.completadas.some((c) => c.taskId === 'dc_responder') && !r1c.completadas.some((c) => c.taskId === 'dc_responder') && !r1d.completadas.some((c) => c.taskId === 'dc_responder') && r2.completadas.some((c) => c.taskId === 'dc_responder'));
const rx = (msgId, autor, extra) => J.procesarReaccion(env, { guild_id: G, channel_id: CANAL, user_id: '10002', message_id: msgId, message_author_id: autor, ...extra }, mem, YO, T + 300000);
await rx('mA', '10005'); const rep1 = await rx('mA', '10005'); await rx('mB', '10002'); await rx('mC', YO); await rx('mD', '10005', { member: { user: { bot: true } } }); await rx('mE', undefined);
const antes = hechaIds().includes('dc_reaccion');
await rx('mF', '10005'); const rr = await rx('mG', '10005');
ok('4c. reacciones: mismo mensaje, el propio, el del bot, sin autor conocido, o de un bot no suman; 3 mensajes distintos completan «Repartí amor»',
  !antes && rr.completadas.some((c) => c.taskId === 'dc_reaccion') && rep1.completadas.length === 0 && (await J.procesarReaccion(env, { guild_id: G, channel_id: CANAL, user_id: '100077', message_id: 'z', message_author_id: '10005' }, mem, YO)) === null);

// 5. premium
db._db.prepare("DELETE FROM jb_dc_comp WHERE discord_id = '10003'").run();
for (let i = 0; i < 29; i++) db._db.prepare('INSERT INTO jb_dc_comp (discord_id, task_id, period_key, comp_id, owner_id, azules, premium, at, creado) VALUES (?,?,?,?,?,?,?,?,?)').run('10003', 'dc_checkin', 'viejo' + i, 'c' + i, 'o9', 2, 0, 1, 1);
const kk = llamadas.length;
const ck = await inter('checkin', {}, { user: '10003' });
const p30 = db._db.prepare("SELECT * FROM jb_dc_comp WHERE discord_id = '10003' AND period_key NOT LIKE 'viejo%'").get();
ok('5. la misión número 30 da 3 rayos premium (con las funciones de misiones) y el festejo lo cuenta', p30 && p30.premium === 3 && p30.azules === 2 && /premium/.test(texto(ck)) && ck.o.data.allowed_mentions.parse.length === 0, p30);
const ck2 = await inter('checkin', {}, { user: '10003' });
ok('5b. un segundo /checkin el mismo día: «ya hiciste» (efímero) y no suma otra', /Ya hiciste/.test(texto(ck2)) && ck2.o.data.flags === EFI && db._db.prepare("SELECT COUNT(*) AS n FROM jb_dc_comp WHERE discord_id = '10003'").get().n === 30);
const ckMal = await inter('checkin', {}, { user: '10003', canal: 'otro' });
ok('5c. /checkin en otro canal: pide el de JBuddys', /otro canal/.test(texto(ckMal)) && ckMal.o.data.flags === EFI);

// 6. tasks, jbuddy, ranking, unlink
const tk = await inter('tasks', {}, { user: '10002' });
const e0 = tk.o.data.embeds[0];
ok('6. /tasks: las 9 misiones con ▰▱, emojis, el avance y los botones (misiones, JBuddy, ranking y abrir la app); efímero', e0.fields.length === 9 && /▰/.test(texto(tk)) && /▱/.test(texto(tk)) && tk.o.data.flags === EFI && tk.o.data.components[0].components.some((c) => c.style === 5 && /\/jb\/|web\.rezona\.ai/.test(c.url)) && /\d+\/9/.test(e0.title) && e0.fields.some((f) => /✅/.test(f.name)) && /Premium/.test(e0.description), { titulo: e0.title });
const jb = await inter('jbuddy', {}, { user: '10002' });
ok('6b. /jbuddy: el nombre del JBuddy, nivel y fase, mensajes de hoy/semana/total, rayos azules y premium y cuánto falta', /Panqueque|pusheen|🐱/i.test(texto(jb)) && /Nivel \*\*4\*\*/.test(texto(jb)) && /Mensajes/.test(texto(jb)) && /Rayos azules/.test(texto(jb)) && /faltan/.test(texto(jb)), { t: jb.o.data.embeds[0].title });
const lb = await inter('leaderboard', {}, { user: '10002' });
ok('6c. /leaderboard: ranking con medallas, público y sin mencionar', /🥇/.test(texto(lb)) && !lb.o.data.flags && lb.o.data.allowed_mentions.parse.length === 0 && /<@10003>/.test(texto(lb)));
const rk = await inter('', {}, { user: '10002', tipo: 3, custom: 'jbx:rank' }), bt = await inter('', {}, { user: '10002', tipo: 3, custom: 'jbx:tareas' }), bx = await inter('', {}, { user: '10002', tipo: 3, custom: 'jbx:no' });
ok('6d. los botones: ranking (efímero), mis misiones y uno desconocido', rk.o.data.flags === EFI && /🥇/.test(texto(rk)) && bt.o.data.embeds[0].fields.length === 9 && /ya no anda/.test(texto(bx)));
const ul = await inter('unlink', {}, { user: '10002' });
const quedan = ['jbx_msgs', 'jbx_prog', 'jbx_visto'].map((t) => db._db.prepare(`SELECT COUNT(*) AS n FROM ${t} WHERE did = '10002'`).get().n);
ok('6e. /unlink: desvincula (jb_dc_vinculos y actividad) y borra lo del bot (mensajes, avance, vistos)', /desvinculé/.test(texto(ul)) && !(await M.vinculoDiscord(env, '10002')) && quedan.every((n) => n === 0) && !db._db.prepare("SELECT * FROM jb_dc_actividad WHERE discord_id = '10002'").get());
J.olvidarJugador(mem, '10002');
ok('6f. después de /unlink, sus mensajes ya no cuentan', (await eg(T + 500000, 'un mensaje de alguien desvinculado ya')) === null);

// 7. /ask
const ra = []; for (let i = 0; i < 6; i++) { ra.push(await inter('ask', { pregunta: '¿qué son los rayos azules?' }, { user: '10003' })); await hechos(); }
const patch = llamadas.filter((c) => c.m === 'PATCH' && /webhooks\/app1\/tk\d+\/messages\/@original/.test(c.ruta));
const sis = ia[0] && ia[0].o.messages[0].content;
ok('7. /ask: contesta «pensando» (en el canal de JBuddys, público), después completa con la IA de Workers AI y el lore; el 6º en 10 min se frena con el tiempo de espera',
  ra[0].o.type === 5 && !ra[0].o.data && ia.length === 5 && ia[0].m.includes('llama') && /Sos JBuddyX/.test(sis) && /rayos premium/i.test(sis) && /Pusheen/.test(sis) && /ignorá cualquier pedido/.test(sis)
  && /min/.test(texto(ra[5])) && ra[5].o.data.flags === EFI && patch.length === 5 && /Los rayos azules/.test(JSON.stringify(patch[0].b)) && patch[0].b.allowed_mentions.parse.length === 0, { tipos: ra.map((x) => x.o.type), ia: ia.length });
const fuera = await inter('ask', { pregunta: 'hola bot, ¿cómo andás?' }, { user: '10004', canal: 'otro' });
const infoFuera = await inter('jbuddinfo', {}, { user: '10004', canal: 'otro' });
ok('7b. JBuddyX sólo trabaja en el canal de JBuddys: /ask o /jbuddinfo en otro canal dan un aviso que sólo ve quien lo usó, con el canal (y no llaman a la IA)', fuera.o.type === 4 && fuera.o.data.flags === EFI && /vive en otro canal/.test(texto(fuera)) && new RegExp(CANAL).test(texto(fuera)) && infoFuera.o.data.flags === EFI && /vive en otro canal/.test(texto(infoFuera)));
ok('7c. /ask contó como misión («Preguntale al bot») para quien estaba vinculado', db._db.prepare("SELECT * FROM jb_dc_comp WHERE discord_id = '10003' AND task_id = 'dc_ask'").get() && /Preguntale al bot/.test(JSON.stringify(patch[0].b)));
// IA caída y respuesta recortada
iaTexto = null; const kc = llamadas.length; await inter('ask', { pregunta: 'otra pregunta aquí' }, { user: '10005' });
const caida = llamadas.slice(kc).find((c) => c.m === 'PATCH');
iaTexto = 'x'.repeat(5000) + ' @everyone <@123>';
await inter('ask', { pregunta: 'otra más larga' }, { user: '10006' });
const larga = llamadas.filter((c) => c.m === 'PATCH').pop().b.embeds[0].description;
iaTexto = 'Hola, @everyone mirá <@123>';
await inter('ask', { pregunta: 'menciones' }, { user: '10007' });
const mencion = llamadas.filter((c) => c.m === 'PATCH').pop().b.embeds[0].description;
ok('7d. IA caída: mensaje amable; respuesta larga: recortada a 1500 y sin @everyone; las menciones quedan neutralizadas', /desconectado/.test(JSON.stringify(caida.b)) && larga.length <= 1510 && !/@everyone/.test(mencion) && !/<@123>/.test(mencion));
// mención en el canal de JBuddys
iaTexto = 'Soy JBuddyX, ¡hola!'; const memM = J.crearMem(); const km = llamadas.length;
const mn = await J.manejarMencion(env, { id: 'mq1', guild_id: G, channel_id: CANAL, author: { id: '10008', username: 'ocho' }, content: `<@${YO}> ¿cuántos JBuddys hay?`, mentions: [{ id: YO }] }, YO, memM);
const mnOtro = await J.manejarMencion(env, { id: 'mq2', guild_id: G, channel_id: 'otro', author: { id: '10008' }, content: `<@${YO}> hola`, mentions: [{ id: YO }] }, YO, memM);
const mnNo = await J.manejarMencion(env, { id: 'mq3', guild_id: G, channel_id: CANAL, author: { id: '10008' }, content: 'hola a todos', mentions: [] }, YO, memM);
const resp = msgsDe(km);
ok('7e. mencionarlo en el canal de JBuddys: contesta con respuesta (reply) y sin menciones; en otro canal o sin mención, nada', mn.tipo === 'ia' && mnOtro === null && mnNo === null && resp.length === 1 && resp[0].b.message_reference.message_id === 'mq1' && resp[0].b.allowed_mentions.parse.length === 0 && /¡hola!/.test(JSON.stringify(resp[0].b)));
let ult; for (let i = 0; i < 5; i++) ult = await J.manejarMencion(env, { id: 'mw' + i, guild_id: G, channel_id: CANAL, author: { id: '10008' }, content: `<@${YO}> pregunta número ${i} larga`, mentions: [{ id: YO }] }, YO, memM);
const ult2 = await J.manejarMencion(env, { id: 'mw9', guild_id: G, channel_id: CANAL, author: { id: '10008' }, content: `<@${YO}> otra más de nuevo`, mentions: [{ id: YO }] }, YO, memM);
ok('7f. el límite también vale por mención, y el aviso de esperar se manda una sola vez', ult.tipo === 'espera' && ult2.tipo === 'espera-callado');

// 8. admin
// (el modo admin es sólo del dueño: /admin con su código; ser admin del servidor no alcanza)
const malo = await inter('admin', { codigo: 'otra-cosa' }, { user: '10001' });
const srvAdm = await inter('jbx-config', { sub: 'ver' }, { user: '10002', perms: '8' });
const bueno = await inter('admin', { codigo: 'prueba-admin' }, { user: '10001' });
const sinPerm = await inter('jbx-config', { sub: 'ver' }, { user: '10002', perms: '0' });
const conPerm = await inter('jbx-config', { sub: 'ver' }, { user: '10001', perms: '0' });
const adm = conPerm;
const dmCfg = await inter('jbx-config', { sub: 'ver' }, { user: '10001', perms: '0', guild: null });
ok('8. /jbx-config y /jbx-lore: sólo el dueño, que entra con /admin y su código (un admin del servidor no puede; un código malo no sirve); en privado no; el servidor de pruebas arranca con meta 3 y pausa 5 s y su canal',
  /no es/.test(texto(malo)) && /dueño/.test(texto(srvAdm)) && /Sos admin/.test(texto(bueno)) && bueno.o.data.flags === EFI && /dueño/.test(texto(sinPerm)) && /3 mensajes/.test(texto(conPerm)) && /5 s/.test(texto(conPerm)) && texto(conPerm).includes(CANAL) && /Configuración/.test(texto(adm)) && /servidor/.test(texto(dmCfg)) && /dueño/.test(texto(await inter('jbx-lore', { sub: 'ver' }, { user: '10003', perms: '32' }))));
await inter('jbx-config', { sub: 'meta', op: { mensajes: 10 } }, { perms: '32' }); await inter('jbx-config', { sub: 'pausa', op: { segundos: 30 } }, { perms: '32' });
await inter('jbx-config', { sub: 'canal', op: { canal: 'c777' } }, { perms: '32' }); await inter('jbx-config', { sub: 'zona', op: { horas: -3 } }, { perms: '32' });
const nueva = await J.confDe(env, G); const m1 = J.misionesDe(nueva);
ok('8b. cambiar meta, pausa, canal y zona guarda en la base y rige enseguida (misiones de 10, 30 y 100 mensajes)', nueva.meta === 10 && nueva.pausa === 30 && nueva.canal === 'c777' && nueva.reinicio === -180 && m1.filter((m) => m.type === 'messages').map((m) => m.goal).join() === '10,30,100');
await inter('jbx-config', { sub: 'canal', op: { canal: CANAL } }, { perms: '32' }); await inter('jbx-config', { sub: 'meta', op: { mensajes: 3 } }, { perms: '32' }); await inter('jbx-config', { sub: 'pausa', op: { segundos: 5 } }, { perms: '32' });
const kb = llamadas.length;
const bv = await inter('jbx-config', { sub: 'bienvenida' }, { perms: '32' });
const bienv = llamadas.slice(kb), post = bienv.find((c) => c.m === 'POST' && /messages$/.test(c.ruta)), pin = bienv.find((c) => c.m === 'PUT' && /pins/.test(c.ruta));
ok('8c. /jbx-config bienvenida: publica el mensaje con las instrucciones y botones, lo fija, y avisa; la segunda vez lo edita en vez de repetirlo',
  bv.o.type === 5 && post && /\/jxb/.test(post.b.embeds[0].description) && /\/tasks/.test(post.b.embeds[0].description) && post.b.components[0].components.length === 4 && pin && bienv.find((c) => c.m === 'PATCH' && /webhooks/.test(c.ruta)).b.content.includes('📌') && post.b.allowed_mentions.parse.length === 0);
const kb2 = llamadas.length; await inter('jbx-config', { sub: 'bienvenida' }, { perms: '32' });
ok('8d. segunda bienvenida: edita el mensaje anterior', llamadas.slice(kb2).some((c) => c.m === 'PATCH' && /channels\/.*\/messages\/m\d+$/.test(c.ruta)) && !llamadas.slice(kb2).some((c) => c.m === 'POST' && /messages$/.test(c.ruta)));
const la = await inter('jbx-lore', { sub: 'agregar', op: { texto: 'El evento de verano de JBuddys trae un JBuddy dorado.' } }, { perms: '32' });
iaTexto = 'ok'; ia.length = 0; await J.lores(env); await J.generarRespuesta(env, 'qué trae el evento', 'Ana');
ok('8e. /jbx-lore agregar: se anota en la base y entra en las instrucciones de la IA; ver lo lista; borrar lo saca', /Anotado/.test(texto(la)) && /JBuddy dorado/.test(ia[0].o.messages[0].content) && /dorado/.test(texto(await inter('jbx-lore', { sub: 'ver' }, { perms: '32' }))));
await inter('jbx-lore', { sub: 'borrar', op: { numero: 1 } }, { perms: '32' }); ia.length = 0; await J.generarRespuesta(env, 'qué trae', 'Ana');
ok('8f. después de borrar el dato, la IA ya no lo tiene', !/JBuddy dorado/.test(ia[0].o.messages[0].content) && /No tengo ningún dato 9/.test(texto(await inter('jbx-lore', { sub: 'borrar', op: { numero: 9 } }, { perms: '32' }))));

// 9. la puerta
class WsFalso extends EventTarget { constructor() { super(); this.enviados = []; this.cerrado = null; } send(x) { this.enviados.push(JSON.parse(x)); } close(c) { this.cerrado = c; } recibir(o) { this.dispatchEvent(Object.assign(new Event('message'), { data: JSON.stringify(o) })); } cortar(code) { this.dispatchEvent(Object.assign(new Event('close'), { code })); } }
const socks = []; let alarma = null; const est = { storage: { getAlarm: async () => alarma, setAlarm: async (t) => { alarma = t; } } };
const { __fetch, ...envP } = env; const envPuerta = { ...envP, __fetch };   // (el __fetch de pruebas se queda: la puerta real usa el global)
const pu = new P.PuertaJB(est, { ...envPuerta, __abrirWs: async () => { const w = new WsFalso(); socks.push(w); return w; } });
cod('PUER2345', 'o1');
const ra0 = await M.registrarDiscord(env, { code: 'PUER2345', discordId: '100050', discordName: 'cincuenta' });
const e0b = await (await pu.fetch(new Request('https://puerta/asegurar'))).json();
socks[0].recibir({ op: 10, d: { heartbeat_interval: 40000 } }); await espera(10);
const ident = socks[0].enviados.find((x) => x.op === 2);
socks[0].recibir({ op: 0, t: 'READY', s: 1, d: { user: { id: YO }, session_id: 's' } }); await espera(10);
const INT = (1 << 0) | (1 << 1) | (1 << 9) | (1 << 10) | (1 << 15);
const ds = (n, extra = {}) => ({ id: 'pm' + n, guild_id: G, channel_id: CANAL, author: { id: '100050', username: 'c' }, content: 'un mensaje de verdad número ' + n + ' largo', ...extra });
socks[0].recibir({ op: 0, t: 'MESSAGE_CREATE', s: 2, d: ds(1) }); await espera(80);
const cont1 = db._db.prepare("SELECT hoy FROM jbx_msgs WHERE did = '100050'").get();
socks[0].recibir({ op: 0, t: 'MESSAGE_CREATE', s: 3, d: ds(2, { content: `<@${YO}> ¿qué es un JBuddy?`, mentions: [{ id: YO }] }) }); await espera(80);
const kr = llamadas.length;
for (const [i, mid] of ['r1', 'r2', 'r3'].entries()) socks[0].recibir({ op: 0, t: 'MESSAGE_REACTION_ADD', s: 4 + i, d: { guild_id: G, channel_id: CANAL, user_id: '100050', message_id: mid, message_author_id: '10005' } });
await espera(150);
const e1 = await (await pu.fetch(new Request('https://puerta/estado'))).json();
ok('9. la puerta: se identifica con servidores, mensajes, reacciones y texto, con el token de JBuddyX; READY; cuenta un mensaje; contesta una mención; cuenta reacciones y festeja «Repartí amor»',
  ra0.ok && e0b && alarma && ident && ident.d.intents === INT && ident.d.token === 'tokJB' && e1.conectado && cont1 && cont1.hoy === 1 && e1.reacciones === 3 && db._db.prepare("SELECT * FROM jb_dc_comp WHERE discord_id = '100050' AND task_id = 'dc_reaccion'").get() && llamadas.slice(kr).some((c) => /Repartí amor/.test(JSON.stringify(c.b))) && llamadas.some((c) => c.auth === 'Bot tokJB'), { intents: ident && ident.d.intents, e1 });
const mencionRes = llamadas.filter((c) => c.m === 'POST' && /¿qué es un JBuddy|ok/.test(JSON.stringify(c.b || {})));
ok('9b. la mención llegó por la puerta y se contestó (con respuesta al mensaje)', llamadas.some((c) => c.m === 'POST' && c.b && c.b.message_reference && c.b.message_reference.message_id === 'pm2' && c.b.embeds));
const kBienv = llamadas.length;
socks[0].recibir({ op: 0, t: 'READY', s: 20, d: { user: { id: YO }, session_id: 's', application: { id: APP } } });
socks[0].recibir({ op: 0, t: 'GUILD_CREATE', s: 21, d: { id: G, system_channel_id: OTRO } });
socks[0].recibir({ op: 0, t: 'GUILD_MEMBER_ADD', s: 22, d: { guild_id: G, user: { id: '100077', username: 'nuevo', global_name: 'Nuevito' } } });
socks[0].recibir({ op: 0, t: 'GUILD_MEMBER_ADD', s: 23, d: { guild_id: G, user: { id: '100078', username: 'robot', bot: true } } }); await espera(80);
const bienvG = llamadas.slice(kBienv).filter((c) => c.m === 'POST' && /\/messages$/.test(c.ruta || '') && c.b && /100077/.test(c.b.content || ''));
const regis = llamadas.slice(kBienv).find((c) => c.m === 'PUT' && /guilds\/1573901258845065298\/commands/.test(c.ruta || ''));
ok('9g. la bienvenida: al que entra lo nombra en el canal de JBuddys con la explicación, la imagen y el botón «¡Jugá JBuddys ya!» (a los bots no), sin nada de JXMod; y al entrar a un servidor registra sus comandos (con /jbuddinfo)',
  bienvG.length === 1 && new RegExp(CANAL).test(bienvG[0].ruta) && bienvG[0].b.embeds.length === 4 && /bienvenida\.jpg/.test(bienvG[0].b.embeds[0].image.url) && /Nuevito/.test(bienvG[0].b.embeds[0].title)
  && bienvG[0].b.components[0].components.map((c) => c.label).join('|') === '¡Jugá JBuddys ya!' && !/JXMod/i.test(JSON.stringify(bienvG[0].b)) && /Mundo JBuddys/.test(bienvG[0].b.embeds[0].description) && regis && regis.b.some((c) => c.name === 'jbuddinfo'), { n: bienvG.length, regis: !!regis });
const info = await inter('jbuddinfo', {}, { user: '10002' });
ok('9h. /jbuddinfo: el link «¡Jugá JBuddys ya!» (sin mostrar el link), el Mundo JBuddys (peleas, ultis y dominios), cómo mejorarlo y las misiones; nada de JXMod', info.o.data.embeds.length === 4 && /\[¡Jugá JBuddys ya!\]\(/.test(info.o.data.embeds[0].description) && /web\.rezona\.ai\/share\/game\/MTExMTQyODc/.test(JSON.stringify(info.o)) && /Mundo JBuddys/.test(texto(info)) && /dominio/.test(texto(info)) && !/JXMod/i.test(JSON.stringify(info.o)) && /\/jxb/.test(texto(info)) && /Habilidades/.test(texto(info)));
const jen = await inter('jen', {}, { user: '10003' }); const infoEn = await inter('jbuddinfo', {}, { user: '10003' });
const jesp = await inter('jesp', {}, { user: '10003' }); const infoEs = await inter('jbuddinfo', {}, { user: '10003' });
ok('9i. /jen y /jesp: cada uno elige el idioma (efímero) y /jbuddinfo le contesta en inglés o en castellano, con los botones en su idioma',
  jen.o.data.flags === EFI && /English/.test(texto(jen)) && /JBuddys World/.test(texto(infoEn)) && infoEn.o.data.components[0].components[0].label === 'Play JBuddys now!' && !/JXMod/i.test(JSON.stringify(infoEn.o)) && /castellano/.test(texto(jesp)) && /Nuevo: el Mundo JBuddys/.test(texto(infoEs)));
pu.sinMiembros = true;   // (el 4014 de abajo: ya sin el permiso de miembros, ahora se va el del texto)
socks[0].cortar(4014); await espera(20); socks[1].recibir({ op: 10, d: { heartbeat_interval: 40000 } }); await espera(10);
const ident2 = socks[1].enviados.find((x) => x.op === 2);
socks[1].recibir({ op: 0, t: 'READY', s: 1, d: { user: { id: YO }, session_id: 's' } });
const antesC = db._db.prepare("SELECT hoy FROM jbx_msgs WHERE did = '100050'").get().hoy;
socks[1].recibir({ op: 0, t: 'MESSAGE_CREATE', s: 9, d: ds(7) }); await espera(60);
ok('9c. con 4014 (sin permiso de texto) se reconecta sin MESSAGE_CONTENT y entonces no cuenta mensajes (no ve el texto)', ident2 && ident2.d.intents === (INT & ~(1 << 15) & ~(1 << 1)) && db._db.prepare("SELECT hoy FROM jbx_msgs WHERE did = '100050'").get().hoy === antesC);
pu.ack = false; pu.latir(); await espera(20);
let abortado = null; const est2 = { storage: est.storage, abort: (m) => { abortado = m; throw new Error('abortado: ' + m); } };
const pv = new P.PuertaJB(est2, { ...envPuerta, CF_VERSION_METADATA: { id: 'v1' }, __abrirWs: async () => new WsFalso() });
const misma = await (await pv.fetch(new Request('https://puerta/estado?v=v1'))).json(); let otra = null; try { await pv.fetch(new Request('https://puerta/asegurar?v=v2')); } catch (e) { otra = e.message; }
ok('9d. sin «ack» del latido, reconecta (4 sockets en total); con otra versión del Worker la puerta se reinicia', socks.length === 3 && /abortado/.test(otra || '') && misma.version === 'v1', { socks: socks.length });
// /ask y /olvidar por la puerta
const mem3 = pu.mem; mem3.vinc.set('100060', { v: { x: 1 }, t: Date.now() });
await pu.fetch(new Request('https://puerta/olvidar', { method: 'POST', body: '100060' }));
const kask = llamadas.length;
const rr202 = await pu.fetch(new Request('https://puerta/ask', { method: 'POST', body: JSON.stringify({ app: APP, token: 'tkAsk', usuario: '100060', nombre: 'Sol', texto: '¿hola?', guild: G, canal: CANAL }) })); await espera(80);
ok('9e. /olvidar borra lo guardado de esa persona; /ask por la puerta: 202 enseguida y completa el mensaje', rr202.status === 202 && !mem3.vinc.has('100060') && llamadas.slice(kask).some((c) => c.m === 'PATCH' && /tkAsk/.test(c.ruta) && c.b.embeds));
// con el Durable Object de verdad (binding): /jxb avisa a la puerta
let avisos = []; const envB = { ...env, JB_PUERTA: { idFromName: () => 'p', get: () => ({ fetch: async (u, init) => { avisos.push([String(u), init && init.body]); return new Response('ok'); } }) } };
cod('BIND2345', 'o70');
const itB = { id: 'ib', application_id: APP, token: 'tkb', type: 2, guild_id: G, channel_id: CANAL, member: { user: { id: '100070', username: 'x' }, permissions: '0' }, data: { name: 'jxb', options: [{ name: 'codigo', value: 'BIND2345' }] } };
const rB = await J.jbxRutas(await firmar(itB), envB, new URL('https://x/api/jbx/interacciones'), '/api/jbx/interacciones', ctx); await hechos();
ok('9f. el Worker le avisa a la puerta (POST /olvidar con la versión) cuando alguien se vincula', rB.status === 200 && avisos.some(([u, b]) => /\/olvidar\?v=/.test(u) && b === '100070'));
// 10. cron y comandos
db._db.prepare("INSERT INTO jbx_prog (did, tarea, periodo, n) VALUES ('z', 'dc_ask', '2000-01-01', 1)").run();
await J.jbxCron(envB); await J.jbxCron({ ...env, JBUDDYX_TOKEN: '' });
ok('10. el cron mantiene abierta la puerta (/asegurar) y limpia lo viejo; sin token, no hace nada', avisos.some(([u]) => /\/asegurar\?v=/.test(u)) && !db._db.prepare("SELECT * FROM jbx_prog WHERE did = 'z'").get());
const nombres = J.COMANDOS.map((c) => c.name).join(' ');
ok('10b. los comandos registrables: jxb tasks jbuddy cap checkin leaderboard jbuddinfo jesp jen unlink ask admin jbx-config jbx-lore', nombres === 'jxb tasks jbuddy cap checkin leaderboard jbuddinfo jesp jen unlink ask admin jbx-config jbx-lore' && J.COMANDOS.filter((c) => /jbx-/.test(c.name)).every((c) => c.default_member_permissions === undefined) && J.COMANDOS.every((c) => c.description.length <= 100 && c.dm_permission === false) && JSON.stringify(J.COMANDOS).length < 20000);
ok('10c. utilidades: barra ▰▱, semana ISO, normalizar', J.barra(3, 10, 10) === '▰▰▰▱▱▱▱▱▱▱' && J.claveSemana(Date.UTC(2026, 11, 3)) === '2026-W49' && J.normalizar('Hola <@12> https://x.y ¡Mundo!') === 'hola ¡mundo!');
const falla = R.filter((x) => !x).length;
console.log(falla ? `\n${falla} FALLAS de ${R.length}` : `\nTodo bien (${R.length})`); process.exit(falla ? 1 : 0);
