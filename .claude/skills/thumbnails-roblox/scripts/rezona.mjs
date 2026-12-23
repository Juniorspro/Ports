// Imágenes con Rezona sin el conector (si el conector MCP está, usar directamente submit_image_generation / check_generation_tasks / fetch_generated_asset).
// Antes, una sola vez:  npm i rezona@0.3.0   y   npx rezona login   (la credencial queda en ~/.rezona: no copiarla ni subirla nunca).
// uso:  node rezona.mjs CARPETA saldo
//       node rezona.mjs CARPETA sube                 publica CARPETA/dist (las referencias) en un proyecto propio e imprime sus links
//       node rezona.mjs CARPETA pide lote.json       lote: [{"salida":"assets/a.png","prompt":"…","size":"1536x864","model":"gpt-image-2","source_urls":["ref:01.jpg"]}]
//                                                    MODELO=gpt-image-2 lo pone en todos los que no digan otro; el servicio acepta 12 pedidos sin terminar a la vez y no deja cancelar
//       node rezona.mjs CARPETA mira [segundos]      baja lo que esté listo a CARPETA/assets
// «ref:01.jpg» = un archivo de CARPETA/dist ya subido;  «gen:assets/a-g1.png» = una imagen ya generada en este proyecto (para seguir retocándola).
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const raiz = process.env.REZONA_PKG || path.dirname(createRequire(path.join(process.cwd(), 'x.js')).resolve('rezona/package.json')); const trae = (p) => import(pathToFileURL(path.join(raiz, 'dist', p)).href);
const { RezonaClient } = await trae('api/client.js'); const { packProject } = await trae('mcp/archive.js');
const [,, dir, orden, arg] = process.argv; const R = path.resolve(dir), E = path.join(R, 'tareas.json'); const c = new RezonaClient(); const st = fs.existsSync(E) ? JSON.parse(fs.readFileSync(E)) : { proyecto: null, tareas: {} }; const guarda = () => fs.writeFileSync(E, JSON.stringify(st, null, 1));
const saldo = async () => (await c.getPatBalance()).balance; const url = (s) => `${c.baseUrl}/pv/${st.proyecto}/${s}`; const ref = (u) => u.startsWith('ref:') ? url(`${st.version}/dist/${u.slice(4)}`) : u.startsWith('gen:') ? url(u.slice(4)) : u;
if (orden === 'saldo') console.log('saldo', await saldo());
if (orden === 'sube') {
  if (!st.proyecto) { st.proyecto = (await c.createProject(process.env.NOMBRE || 'Thumbnails')).public_id; guarda(); }
  const v = await c.uploadVersion(st.proyecto, packProject(R).bytes, 'project.tar.gz'); st.version = v.version_id; guarda(); console.log(JSON.stringify(v));
  for (const f of fs.readdirSync(path.join(R, 'dist'))) console.log(url(`${st.version}/dist/${f}`));
}
if (orden === 'pide') { st.antes = await saldo(); for (const { salida, ...x } of JSON.parse(fs.readFileSync(arg))) { if (process.env.MODELO) x.model ??= process.env.MODELO; if (x.source_urls) x.source_urls = x.source_urls.map(ref); try { const d = await c.submitGeneration(st.proyecto, 'image', salida, x); st.tareas[d.task_id] = { salida: d.output_path, estado: 'pedido', prompt: x.prompt, modelo: x.model, hora: new Date().toISOString() }; console.log('pedido', d.output_path, JSON.stringify(d).slice(0, 300)); } catch (e) { console.log('ERROR', salida, e.message); } guarda(); } }
if (orden === 'mira') {
  const fin = Date.now() + (+arg || 0) * 1000;
  for (;;) {
    const f = Object.entries(st.tareas).filter(([, t]) => t.estado === 'pedido'); if (!f.length) break;
    for (const it of (await c.checkTasks(f.map((x) => x[0]))).items) { const t = st.tareas[it.task_id]; if (it.status === 'failed') { t.estado = 'fallo'; t.error = JSON.stringify(it.failure ?? it).slice(0, 300); console.log('FALLO', t.salida, t.error); } if (it.status === 'ready') { const rel = it.asset_path ?? it.asset_filename ?? t.salida, [seg, ...resto] = rel.split('/'), dst = path.join(R, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); await c.downloadTo(st.proyecto, seg, resto.join('/'), dst); t.estado = 'bajado'; console.log('listo', dst, fs.statSync(dst).size); } }
    guarda(); if (Date.now() > fin) break; await new Promise((r) => setTimeout(r, 4000));
  }
  const s = await saldo(); console.log('saldo', s, 'gastado en este pedido', (st.antes ?? s) - s, 'pendientes', Object.values(st.tareas).filter((t) => t.estado === 'pedido').length);
}
process.exit(0);
