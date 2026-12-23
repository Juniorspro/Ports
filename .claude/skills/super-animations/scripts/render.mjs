// Renderiza una animación HTML determinista a MP4 (y hoja de control) sin tiempo real.
// La página tiene que exponer: window.DUR (s), window.FPS, window.W, window.H y window.seek(t) (dibuja el instante t).
// Uso:
//   node render.mjs pieza.html salida.mp4                 # video final
//   node render.mjs pieza.html salida.mp4 --hoja          # sólo hoja de control (8 cuadros, barato)
//   node render.mjs pieza.html salida.mp4 --escala 0.5    # prueba rápida a media resolución
//   node render.mjs pieza.html salida.mp4 --cada 3        # prueba rápida: 1 de cada 3 cuadros
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
// require (no import) para encontrar el Playwright global del entorno además del local
const { chromium } = createRequire(import.meta.url)('playwright');

const [, , html, salida, ...resto] = process.argv;
if (!html || !salida) { console.error('uso: node render.mjs pieza.html salida.mp4 [--hoja] [--escala k] [--cada n] [--audio a.wav]'); process.exit(1); }
const op = (n, d) => { const i = resto.indexOf(n); return i < 0 ? d : resto[i + 1]; };
const hoja = resto.includes('--hoja');
const escala = parseFloat(op('--escala', '1'));
const cada = parseInt(op('--cada', '1'), 10);
const audio = op('--audio', null);

const nav = await chromium.launch();
const pag = await nav.newPage();
await pag.goto(pathToFileURL(path.resolve(html)).href);
await pag.evaluate(() => document.fonts.ready);
const { DUR, FPS, W, H } = await pag.evaluate(() => ({ DUR: window.DUR, FPS: window.FPS, W: window.W, H: window.H }));
await pag.setViewportSize({ width: W, height: H });
await pag.evaluate(() => document.fonts.ready);
const total = Math.round(DUR * FPS);
const tomar = async t => { await pag.evaluate(t => window.seek(t), t); return pag.screenshot({ type: 'png' }); };

if (hoja) {
  // 8 momentos repartidos: se revisa esto ANTES del render largo
  const dir = mkdtempSync(path.join(tmpdir(), 'hoja-'));
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8 * DUR;
    await pag.evaluate(t => window.seek(t), t);
    await pag.screenshot({ path: path.join(dir, `h${i}.png`) });
  }
  const anchoCelda = Math.round(W * 0.25);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'h%d.png'),
    '-vf', `scale=${anchoCelda}:-2,tile=4x2:padding=6:color=white`, '-frames:v', '1', salida]);
  rmSync(dir, { recursive: true, force: true });
  await nav.close();
  console.log('hoja:', salida);
  process.exit(0);
}

const fpsSalida = FPS / cada;
const args = ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fpsSalida), '-i', '-'];
if (audio) args.push('-i', audio, '-shortest', '-c:a', 'aac', '-b:a', '192k');
const ow = Math.round(W * escala / 2) * 2, oh = Math.round(H * escala / 2) * 2;
args.push('-vf', `scale=${ow}:${oh}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart', salida);
const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = 0; f < total; f += cada) {
  const png = await tomar(f / FPS);
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await nav.close();
console.log(`listo: ${salida} (${Math.ceil(total / cada)} cuadros, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
