// JBuddys (porteos/jbuddys): la app aparte de las mascotas. El Worker la sirve en /jb —los archivos salen del repo
// (raw.githubusercontent) con su tipo correcto y quedan en la caché de Cloudflare— y guarda el estado de cada dueño en
// /jb/api, para que JXMod lea sus mascotas con un código de 6 letras.
//   (misiones de Discord y Rezona: ver jbmisiones.js)
//   POST /jb/api/crear            → { id, codigo, token }  (el token se guarda sólo en el celu; acá queda su hash)
//   PUT  /jb/api/estado            Authorization: Bearer <token>, { datos }  (hasta 64 KB)
//   GET  /jb/api/estado            Authorization: Bearer <token> → { datos }
//   GET  /jb/api/codigo/<CODIGO>   → lo que JXMod necesita: la mascota activa, las que tiene y la decoración
//   POST /jb/api/jx/<CODIGO>       { p: puesto, n: jugadores, j: juego } → oro ganado en la sala de los JBuddys de JXMod (tope diario)
//   GET  /jb/api/ranking           → { top: [{ n, m, nv, v, p, o }] } los 10 con más victorias en JXMod
//   PUT  /jb/api/cap               Authorization: Bearer <token>, cuerpo JPEG (hasta 300 KB) → la foto del JBuddy para el /cap del bot
//   GET  /jb/api/cap/<clave>.jpg   → esa foto (la clave es al azar, no dice de quién es)
//   POST /jb/api/google           Authorization: Bearer <sesión de Google de /api/cuenta>, X-JB-Token: <token viejo de este
//                                  aparato, si había> → { id, codigo, token, datos, mismo, nombre }. Cada cuenta de Google tiene UN dueño de
//                                  JBuddys: si ya tenía, vuelve ese (con su mascota); si no, se le ata el de este aparato o uno nuevo.
//                                  Cada aparato recibe su propio token (jb_tokens), así dos celulares de la misma cuenta no se pisan.
// El juego sólo se abre adentro de Rezona (los juegos de Rezona se sirven desde prod.cdn-rezona.com): index.html pedido como página
// suelta, o en un iframe de otro sitio, devuelve el cartel «JBuddys se juega en Rezona». El juego chequea lo mismo del lado del cliente.
import { misionesApi } from './jbmisiones.js';
import { cuentaUsuario } from './cuenta.js';
const RAMA = 'claude/ports-continuation-dm754a';
const ORIGEN = `https://raw.githubusercontent.com/Juniorspro/Ports/${RAMA}/porteos/jbuddys/`;
const TIPOS = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json',
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', svg: 'image/svg+xml', mp3: 'audio/mpeg', ogg: 'audio/ogg', glb: 'model/gltf-binary',
  bin: 'application/octet-stream', woff2: 'font/woff2', ttf: 'font/ttf',   // (el render de «El Traidor» en traidor/)
};
const PESADOS = new Set(['jpg', 'png', 'webp', 'mp3', 'ogg', 'glb', 'bin', 'woff2', 'ttf']);
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-JB-Token', 'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS' };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS } });

const TOPE_JX = 20;
let tablaJxLista = false;
async function tablaJx(env) {
  if (tablaJxLista) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS jb_jx (codigo TEXT PRIMARY KEY, dia TEXT, hoy INTEGER, vict INTEGER, part INTEGER, oro INTEGER, t INTEGER)').run();
  tablaJxLista = true;
}
let tablaLista = false;
async function tabla(env) {
  if (tablaLista) return;
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS jb_duenos (id TEXT PRIMARY KEY, codigo TEXT UNIQUE, token_h TEXT, datos TEXT, creado INTEGER, cambiado INTEGER, ip TEXT)').run();
  await env.DB.prepare('CREATE INDEX IF NOT EXISTS jb_duenos_token ON jb_duenos (token_h)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS jb_caps (id TEXT PRIMARY KEY, clave TEXT UNIQUE, img BLOB, t INTEGER)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS jb_google (usuario TEXT PRIMARY KEY, owner_id TEXT UNIQUE, creado INTEGER)').run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS jb_tokens (h TEXT PRIMARY KEY, owner_id TEXT, creado INTEGER)').run();
  tablaLista = true;
}
async function sha(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
const azar = (n) => crypto.getRandomValues(new Uint8Array(n));
const codigoNuevo = () => [...azar(6)].map((x) => LETRAS[x % LETRAS.length]).join('');
const tokenNuevo = () => btoa(String.fromCharCode(...azar(24))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function dueno(req, env) {
  const a = req.headers.get('Authorization') || ''; const t = a.startsWith('Bearer ') ? a.slice(7).trim() : '';
  if (t.length < 20 || t.length > 64) return null;
  const h = await sha(t);
  return (await env.DB.prepare('SELECT id, codigo, datos FROM jb_duenos WHERE token_h = ?').bind(h).first())
    || (await env.DB.prepare('SELECT d.id, d.codigo, d.datos FROM jb_tokens k JOIN jb_duenos d ON d.id = k.owner_id WHERE k.h = ?').bind(h).first());
}
// un dueño nuevo (código de 6 letras único); devuelve su id y código, o null
async function duenoNuevo(env, ip, ahora) {
  const id = [...azar(8)].map((x) => x.toString(16).padStart(2, '0')).join('');
  for (let i = 0; i < 6; i++) {
    const codigo = codigoNuevo();
    try { await env.DB.prepare('INSERT INTO jb_duenos (id, codigo, token_h, datos, creado, cambiado, ip) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, codigo, '', '{}', ahora, ahora, ip).run(); return { id, codigo }; }
    catch (e) { /* (código repetido: otro) */ }
  }
  return null;
}

// (lo que ve JXMod: sin el token ni nada de la cuenta, sólo las mascotas)
function resumen(datos) {
  let d = {}; try { d = JSON.parse(datos || '{}') || {}; } catch (e) { d = {}; }
  const mascotas = (Array.isArray(d.mascotas) ? d.mascotas : []).slice(0, 64).map((m) => ({
    id: String(m.id || '').slice(0, 40), fase: Math.max(1, Math.min(3, m.fase | 0 || 1)), nombre: String(m.nombre || '').slice(0, 24), nivel: Math.max(1, m.nivel | 0 || 1),
  }));
  // (cada uno tiene un solo JBuddy: «mascota»; las 6 habilidades van de 0 a 100, para las batallas en JXMod)
  if (d.mascota && typeof d.mascota === 'object' && d.mascota.id) {
    const m = d.mascota; const h = d.habilidades && typeof d.habilidades === 'object' ? d.habilidades : {};
    // (la mascota no guarda el nivel: sale de la lista que arma la app —resumirMascotas, con la XP—; antes quedaba siempre en 1)
    const prev = mascotas.find((x) => x.id === String(m.id).slice(0, 40));
    const uno = { id: String(m.id).slice(0, 40), fase: Math.max(1, Math.min(3, m.fase | 0 || 1)), nombre: String(m.nombre || '').slice(0, 24), nivel: Math.max(1, m.nivel | 0 || (prev && prev.nivel) || 1) };
    if (!mascotas.some((x) => x.id === uno.id)) mascotas.unshift(uno); else mascotas.splice(mascotas.findIndex((x) => x.id === uno.id), 1, uno);
    d.activa = uno.id;
    d.habilidades = Object.fromEntries(['fuerza', 'velocidad', 'defensa', 'energia', 'carisma', 'suerte'].map((k) => [k, Math.max(0, Math.min(100, h[k] | 0))]));
  }
  const adornos = d.adornos && Array.isArray(d.adornos.puestos) ? d.adornos.puestos.slice(0, 12).map((x) => String(x).slice(0, 40)) : [];
  return { activa: String(d.activa || (mascotas[0] && mascotas[0].id) || ''), mascotas, habilidades: d.habilidades || null, adornos, deco: d.deco && typeof d.deco === 'object' ? d.deco : {}, oro: d.oro | 0, monedas: d.plata | 0 || d.monedas | 0 };
}

async function api(req, env, r) {
  if (!env.DB) return json({ error: 'sin base' }, 503);
  await tabla(env);
  { const x = await misionesApi(req, env, r, dueno); if (x) return x; }   // misiones de Discord y de Rezona (jbmisiones.js)
  if (r === 'cap' && req.method === 'PUT') {
    const d = await dueno(req, env); if (!d) return json({ error: 'token' }, 401);
    const b = new Uint8Array(await req.arrayBuffer());
    if (b.length < 1000 || b.length > 300000 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return json({ error: 'imagen' }, 400);
    const ahora = Date.now(), ya = await env.DB.prepare('SELECT clave, t FROM jb_caps WHERE id = ?').bind(d.id).first();
    if (ya && ahora - ya.t < 15000) return json({ error: 'espera' }, 429);
    const clave = (ya && ya.clave) || [...azar(10)].map((x) => x.toString(16).padStart(2, '0')).join('');
    await env.DB.prepare('INSERT INTO jb_caps (id, clave, img, t) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET img = ?3, t = ?4').bind(d.id, clave, b, ahora).run();
    return json({ ok: true, url: `${new URL(req.url).origin}/jb/api/cap/${clave}.jpg?t=${ahora}` });
  }
  const mc = r.match(/^cap\/([0-9a-f]{20})\.jpg$/);
  if (mc && (req.method === 'GET' || req.method === 'HEAD')) {
    const f = await env.DB.prepare('SELECT img FROM jb_caps WHERE clave = ?').bind(mc[1]).first();
    if (!f || !f.img) return new Response('no está', { status: 404, headers: CORS });
    return new Response(new Uint8Array(f.img), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=300', ...CORS } });
  }
  if (r === 'google' && req.method === 'POST') {
    const yo = await cuentaUsuario(req, env); if (!yo) return json({ error: 'sin sesión' }, 401);
    const ip = await sha((req.headers.get('CF-Connecting-IP') || '') + (env.SAL || 'rezobox')), ahora = Date.now();
    const viejoT = (req.headers.get('X-JB-Token') || '').trim();
    const viejo = viejoT.length >= 20 && viejoT.length <= 64 ? await dueno(new Request(req.url, { headers: { Authorization: 'Bearer ' + viejoT } }), env) : null;
    const ya = await env.DB.prepare('SELECT owner_id FROM jb_google WHERE usuario = ?').bind(yo.id).first();
    let owner = ya && ya.owner_id;
    if (!owner && viejo && !(await env.DB.prepare('SELECT 1 FROM jb_google WHERE owner_id = ?').bind(viejo.id).first())) owner = viejo.id;
    if (!owner) { const n = await duenoNuevo(env, ip, ahora); if (!n) return json({ error: 'sin código' }, 500); owner = n.id; }
    if (!ya) await env.DB.prepare('INSERT OR IGNORE INTO jb_google (usuario, owner_id, creado) VALUES (?, ?, ?)').bind(yo.id, owner, ahora).run();
    const token = tokenNuevo();
    await env.DB.prepare('INSERT INTO jb_tokens (h, owner_id, creado) VALUES (?, ?, ?)').bind(await sha(token), owner, ahora).run();
    const d = await env.DB.prepare('SELECT id, codigo, datos FROM jb_duenos WHERE id = ?').bind(owner).first();
    let datos = null; try { datos = JSON.parse((d && d.datos) || 'null'); } catch (e) { datos = null; }
    return json({ id: owner, codigo: d ? d.codigo : '', token, datos, mismo: !!(viejo && viejo.id === owner), nombre: yo.nombre });
  }
  if (r === 'crear' && req.method === 'POST') {
    const ip = await sha((req.headers.get('CF-Connecting-IP') || '') + (env.SAL || 'rezobox'));
    const ahora = Date.now();
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM jb_duenos WHERE ip = ? AND creado > ?').bind(ip, ahora - 86400000).first();
    if (n && n.n >= 30) return json({ error: 'demasiados' }, 429);
    const token = tokenNuevo(); const h = await sha(token); const id = [...azar(8)].map((x) => x.toString(16).padStart(2, '0')).join('');
    for (let i = 0; i < 6; i++) {
      const codigo = codigoNuevo();
      try {
        await env.DB.prepare('INSERT INTO jb_duenos (id, codigo, token_h, datos, creado, cambiado, ip) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, codigo, h, '{}', ahora, ahora, ip).run();
        return json({ id, codigo, token });
      } catch (e) { /* (código repetido: otro) */ }
    }
    return json({ error: 'sin código' }, 500);
  }
  if (r === 'estado') {
    const d = await dueno(req, env); if (!d) return json({ error: 'token' }, 401);
    if (req.method === 'GET') { let datos = null; try { datos = JSON.parse(d.datos || 'null'); } catch (e) { datos = null; } return json({ datos, codigo: d.codigo }); }
    if (req.method === 'PUT') {
      const t = await req.text(); if (t.length > 65536) return json({ error: 'grande' }, 413);
      let o; try { o = JSON.parse(t); } catch (e) { return json({ error: 'json' }, 400); }
      if (!o || typeof o.datos !== 'object' || o.datos === null) return json({ error: 'datos' }, 400);
      delete o.datos.cuenta;   // (el token no se guarda adentro de los datos)
      await env.DB.prepare('UPDATE jb_duenos SET datos = ?, cambiado = ? WHERE id = ?').bind(JSON.stringify(o.datos), Date.now(), d.id).run();
      return json({ ok: true });
    }
  }
  // JXMod: lo que gana el JBuddy en la sala de los JBuddys del lobby (puesto p entre n jugadores, juego j): oro para la app
  // (3, 2 y 1 a los tres primeros si eran 2 o más; 1 al que juega solo; hasta TOPE_JX por día y una partida por minuto) y la
  // cuenta de victorias para el ranking. El oro se suma en sus datos (la app lo trae con bajarServidor)
  const mj = r.match(/^jx\/([A-Za-z0-9]{6})$/);
  if (mj && req.method === 'POST') {
    const cod = mj[1].toUpperCase(); let b = {}; try { b = await req.json(); } catch (e) { b = {}; }
    const n = Math.max(1, Math.min(8, b.n | 0 || 1)), p = Math.max(1, Math.min(9, b.p | 0 || 9));
    const d = await env.DB.prepare('SELECT id FROM jb_duenos WHERE codigo = ?').bind(cod).first(); if (!d) return json({ error: 'codigo' }, 404);
    await tablaJx(env);
    const ahora = Date.now(), dia = new Date(ahora).toISOString().slice(0, 10);
    const f = (await env.DB.prepare('SELECT * FROM jb_jx WHERE codigo = ?').bind(cod).first()) || { dia, hoy: 0, vict: 0, part: 0, oro: 0, t: 0 };
    const hoy = f.dia === dia ? f.hoy | 0 : 0;
    if (ahora - (f.t | 0) < 45000) return json({ ganado: 0, hoy, tope: TOPE_JX, vict: f.vict | 0, part: f.part | 0, espera: true });
    const gana = n >= 2 ? [0, 3, 2, 1][p] || 0 : (p === 1 ? 1 : 0), dar = Math.max(0, Math.min(gana, TOPE_JX - hoy));
    const vict = (f.vict | 0) + (n >= 2 && p === 1 ? 1 : 0), part = (f.part | 0) + 1;
    await env.DB.prepare('INSERT INTO jb_jx (codigo, dia, hoy, vict, part, oro, t) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(codigo) DO UPDATE SET dia = excluded.dia, hoy = excluded.hoy, vict = excluded.vict, part = excluded.part, oro = excluded.oro, t = excluded.t')
      .bind(cod, dia, hoy + dar, vict, part, (f.oro | 0) + dar, ahora).run();
    if (dar) await env.DB.prepare("UPDATE jb_duenos SET datos = json_set(CASE WHEN json_valid(datos) THEN datos ELSE '{}' END, '$.oro', COALESCE(json_extract(CASE WHEN json_valid(datos) THEN datos ELSE '{}' END, '$.oro'), 0) + ?), cambiado = ? WHERE codigo = ?").bind(dar, ahora, cod).run();
    return json({ ganado: dar, hoy: hoy + dar, tope: TOPE_JX, vict, part });
  }
  // el ranking de la sala de los JBuddys: los 10 con más victorias (el nombre y el nivel de su mascota; nada de la cuenta)
  if (r === 'ranking') {
    await tablaJx(env);
    const { results } = await env.DB.prepare('SELECT j.vict, j.part, j.oro, d.datos FROM jb_jx j JOIN jb_duenos d ON d.codigo = j.codigo WHERE j.part > 0 ORDER BY j.vict DESC, j.oro DESC, j.part ASC LIMIT 10').all();
    const top = (results || []).map((x) => { const s = resumen(x.datos), m = s.mascotas.find((q) => q.id === s.activa) || s.mascotas[0] || {};
      return { n: m.nombre || 'JBuddy', m: m.id || '', nv: m.nivel || 1, v: x.vict | 0, p: x.part | 0, o: x.oro | 0 }; });
    return new Response(JSON.stringify({ top }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=30', ...CORS } });
  }
  const m = r.match(/^codigo\/([A-Za-z0-9]{6})$/);
  if (m && req.method === 'GET') {
    const d = await env.DB.prepare('SELECT datos FROM jb_duenos WHERE codigo = ?').bind(m[1].toUpperCase()).first();
    if (!d) return json({ error: 'no existe' }, 404);
    return json(resumen(d.datos));
  }
  return json({ error: 'ruta' }, 404);
}

// ¿la página la pide un iframe adentro de Rezona? (los juegos de Rezona se sirven desde *.cdn-rezona.com, la app en rezona.ai)
const REZONA_OK = /(^|\.)cdn-rezona\.com$|(^|\.)rezona\.ai$/;
function desdeRezona(req) {
  if ((req.headers.get('Sec-Fetch-Dest') || '') !== 'iframe') return false;
  const ref = req.headers.get('Referer') || ''; if (!ref) return true;   // (sin Referer: lo decide el juego con location.ancestorOrigins)
  try { return REZONA_OK.test(new URL(ref).hostname); } catch (e) { return false; }
}
// el link del dueño (?dueno=CLAVE): sólo está el hash de la clave
const DUENO_HASH = '1953dc5d1b7f4a205fb999ef9114a5e9ad6132f1c223d135dcdb1ca570944772';
async function esDueno(k) { if (!k) return false; const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(k)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('') === DUENO_HASH; }
function cartelFuera() {
  const h = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JBuddys</title>
<style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(#5fb8ff,#2a6fd6);font:700 17px/1.4 system-ui,Arial,sans-serif;color:#fff;text-align:center;padding:20px}
.c{max-width:360px;background:rgba(255,255,255,.16);border:3px solid #fff;border-radius:26px;padding:26px 22px;box-shadow:0 6px 0 #0b2468}h1{margin:0 0 10px;font-size:30px}a{display:inline-block;margin-top:16px;background:#fff;color:#1f5fc4;padding:12px 22px;border-radius:999px;text-decoration:none}</style></head>
<body><div class="c"><h1>JBuddys</h1><p>JBuddys se juega adentro de Rezona. Buscalo ahí para encontrar a tu mascota.</p><a href="https://rezona.ai">Ir a Rezona</a></div></body></html>`;
  return new Response(h, { status: 403, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export async function jbuddysRutas(req, env, ctx) {
  const url = new URL(req.url); const p = url.pathname;
  if (p === '/jb') return Response.redirect(url.origin + '/jb/' + url.search, 301);
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (p.startsWith('/jb/api/')) { try { return await api(req, env, p.slice(8).replace(/\/+$/, '')); } catch (e) { return json({ error: 'error' }, 500); } }
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('no', { status: 405 });
  let ruta = p.slice(4); if (ruta === '' || ruta.endsWith('/')) ruta += 'index.html';
  if (!/^[A-Za-z0-9_\-./]+$/.test(ruta) || ruta.includes('..') || ruta.startsWith('/')) return new Response('no', { status: 400 });
  const ext = (ruta.split('.').pop() || '').toLowerCase(); const tipo = TIPOS[ext];
  if (!tipo) return new Response('no', { status: 404 });
  if (ruta === 'index.html' && !desdeRezona(req) && !(await esDueno(url.searchParams.get('dueno')))) return cartelFuera();
  const pesado = PESADOS.has(ext);
  // lo pesado se cachea un día: para cambiarlo, la app le pone ?v=… (también cambia la clave en el borde de Cloudflare)
  const v = pesado && /^\?v=[A-Za-z0-9]{1,12}$/.test(url.search) ? url.search : '';
  const res = await fetch(ORIGEN + ruta + v, { cf: { cacheEverything: true, cacheTtl: pesado ? 86400 : 30 } });
  if (!res.ok) return new Response('no está', { status: res.status === 404 ? 404 : 502 });
  // código y páginas: el navegador revalida siempre (ETag → 304), así cada push se ve al recargar
  const cab = { 'Content-Type': tipo, 'Cache-Control': pesado ? 'public, max-age=86400' : 'no-cache', 'X-Content-Type-Options': 'nosniff', ...CORS };
  const etag = res.headers.get('ETag');
  if (etag) { cab.ETag = etag; if (!pesado && req.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: cab }); }
  return new Response(res.body, { headers: cab });
}
