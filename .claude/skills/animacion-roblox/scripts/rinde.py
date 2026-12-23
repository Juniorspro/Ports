"""rinde.py escena.blend carpeta [-e porcentaje] [-s muestras] cuadros… | desde-hasta[:paso]"""
import bpy, sys, os, time
a = sys.argv[1:]; bl, d = a[0], a[1]; e = int(a[a.index('-e') + 1]) if '-e' in a else 100; mu = int(a[a.index('-s') + 1]) if '-s' in a else 6; F = []; i = 2
while i < len(a):
    if a[i] in ('-e', '-s'): i += 2; continue
    if '-' in a[i]: r, p = (a[i].split(':') + ['1'])[:2]; x, y = map(int, r.split('-')); F += range(x, y + 1, int(p))
    else: F.append(int(a[i]))
    i += 1
bpy.ops.wm.open_mainfile(filepath=bl); s = bpy.context.scene; s.render.resolution_percentage = e; s.cycles.samples = mu; os.makedirs(d, exist_ok=True); s.cycles.denoising_quality = 'FAST'; s.cycles.denoising_prefilter = 'FAST'; s.render.use_persistent_data = True; fin = time.time() + float(os.environ.get('TOPE', 1e9))
if 'HILOS' in os.environ: s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['HILOS'])
for f in F:
    if os.path.exists(f'{d}/{f:04d}.png') or time.time() > fin: continue            # lo que ya está no se repite; TOPE = segundos como mucho
    s.frame_set(f); s.render.filepath = f'{d}/{f:04d}.png'; bpy.ops.render.render(write_still=True)
