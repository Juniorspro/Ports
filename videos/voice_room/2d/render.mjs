// Render final del montaje, en paralelo.  uso: node render.mjs VIDEO CARPETA salida.mp4 audio.wav [procesos=4] [--solo-cuadros ini fin]
// Guarda los cuadros en CARPETA/cuadros (JPEG 96) y retoma: saltea los que ya están. Después codifica una sola vez con ffmpeg.
import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [v, base, sal, audio, np = '4', , ini, fin] = process.argv.slice(2), dir = path.join(base, 'cuadros_v' + v); fs.mkdirSync(dir, { recursive: true });
const html = path.join(path.dirname(fileURLToPath(import.meta.url)), 'montaje.html'), url = 'file://' + html + '?v=' + v + '&base=' + encodeURIComponent(base), nom = f => path.join(dir, String(f).padStart(5, '0') + '.jpg');
const nav = await chromium.launch({ args: ['--allow-file-access-from-files'] }), T0 = Date.now(); let tot = 0, malos = [], cola = null;
await Promise.all(Array.from({ length: +np }, async () => {
  const p = await nav.newPage({ viewport: { width: 1080, height: 1920 } }); await p.goto(url); await p.evaluate(() => window.seek(0));
  if (!cola) { tot = await p.evaluate(() => Math.round(window.DUR * window.FPS)); cola = []; for (let f = +(ini || 0); f < Math.min(tot, +(fin || tot)); f++) if (!fs.existsSync(nom(f))) cola.push(f); }
  while (cola.length) { const f = cola.shift(); try { await p.evaluate(t => window.seek(t), f / 30); await p.screenshot({ path: nom(f) + '.tmp.jpg', type: 'jpeg', quality: 96 }); fs.renameSync(nom(f) + '.tmp.jpg', nom(f)); } catch (e) { malos.push(f + ': ' + e.message.split('\n')[0]); } }
}));
await nav.close(); console.log('cuadros', tot, 'en', ((Date.now() - T0) / 1000).toFixed(0) + ' s', malos.length ? 'FALLARON ' + malos.slice(0, 5).join(' | ') : 'sin fallas');
const hay = Array.from({ length: tot }, (_, f) => fs.existsSync(nom(f))).filter(Boolean).length;
if (ini === undefined && hay === tot) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', path.join(dir, '%05d.jpg'), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-t', String(tot / 30), sal]);
