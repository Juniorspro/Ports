// Pone en marcha JBuddyX (tienda/jbuddyx.js) con sólo su token (/root/.jbuddyx/token; nunca se imprime ni va al repo).
//   info                 → nombre, ID y clave pública de la aplicación (el token no se muestra)
//   comandos [GUILD...]  → registra los comandos en esos servidores (por defecto, el de pruebas JXApps). Sirven en el
//                          acto (los de servidor no tardan como los globales)
//   endpoint             → le dice a Discord a qué URL mandar los comandos. Discord la prueba con un PING firmado, así que
//                          el Worker ya tiene que estar desplegado con JBUDDYX_PUBLIC_KEY y JBUDDYX_TOKEN
//   todo [GUILD...]      → endpoint y después comandos
// uso: NODE_USE_ENV_PROXY=1 node jbx_registrar.mjs endpoint|comandos|todo|info [GUILD...]
// Para el servidor de Rezona: node jbx_registrar.mjs comandos <ID del servidor de Rezona>
import fs from 'fs';
const TOKEN = fs.readFileSync('/root/.jbuddyx/token', 'utf8').trim();
const URL_BOT = 'https://rezobox-tienda.holasoyjuniors365.workers.dev/api/jbx/interacciones';
const PRUEBAS = '1573901258845065298';   // JXApps
const API = 'https://discord.com/api/v10', UA = 'DiscordBot (https://rezona.ai, 1.0)';
async function dc(m, ruta, cuerpo) {
  const r = await fetch(API + ruta, { method: m, headers: { Authorization: 'Bot ' + TOKEN, 'User-Agent': UA, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const t = await r.text(); if (!r.ok) throw new Error(`${m} ${ruta}: ${r.status} ${t.slice(0, 300)}`); return t ? JSON.parse(t) : null;
}
const [, , que = 'info', ...guilds] = process.argv;
const servidores = guilds.length ? guilds : [PRUEBAS];
const aplicacion = () => dc('GET', '/applications/@me');
async function endpoint() {
  const a = await dc('PATCH', '/applications/@me', { interactions_endpoint_url: URL_BOT });
  console.log('endpoint', a.interactions_endpoint_url);
}
async function comandos() {
  const { COMANDOS } = await import('../tienda/jbuddyx.js'); const a = await aplicacion();
  for (const g of servidores) { const r = await dc('PUT', `/applications/${a.id}/guilds/${g}/commands`, COMANDOS); console.log('comandos en', g, r.map((c) => '/' + c.name).join(' ')); }
}
if (que === 'info') { const a = await aplicacion(); console.log(JSON.stringify({ nombre: a.name, id: a.id, verify_key: a.verify_key, servidores: a.approximate_guild_count, endpoint: a.interactions_endpoint_url || null })); }
else if (que === 'endpoint') await endpoint();
else if (que === 'comandos') await comandos();
else if (que === 'todo') { await endpoint(); await comandos(); }
else console.log('uso: node jbx_registrar.mjs info|endpoint|comandos|todo [GUILD...]');
