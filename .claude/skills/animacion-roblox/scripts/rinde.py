"""rinde.py escena.blend carpeta [-e porcentaje] [-s muestras] cuadros… | desde-hasta[:paso]     (se puede pedir medio cuadro, 12.5 o 0-208:.5, para armar el video a 60: sale como 0012_5.png)"""
import bpy, sys, os, time
a = sys.argv[1:]; bl, d = a[0], a[1]; e = int(a[a.index('-e') + 1]) if '-e' in a else 100; mu = int(a[a.index('-s') + 1]) if '-s' in a else 6; F = []; i = 2
while i < len(a):
    if a[i] in ('-e', '-s'): i += 2; continue
    if '-' in a[i]: r, p = (a[i].split(':') + ['1'])[:2]; x, y = map(float, r.split('-')); F += [x + float(p) * k for k in range(int((y - x) / float(p) + 1e-6) + 1)]
    else: F.append(float(a[i]))
    i += 1
bpy.ops.wm.open_mainfile(filepath=bl); s = bpy.context.scene; s.render.resolution_percentage = e; s.cycles.samples = mu; os.makedirs(d, exist_ok=True); s.cycles.denoising_quality = 'FAST'; s.cycles.denoising_prefilter = 'FAST'; s.render.use_persistent_data = True; fin = time.time() + float(os.environ.get('TOPE', 1e9))
if 'HILOS' in os.environ: s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ['HILOS'])
for f in F:
    n = f'{int(f):04d}' + ('_5' if f % 1 else '')
    if os.path.exists(f'{d}/{n}.png') or time.time() > fin: continue            # lo que ya está no se repite; TOPE = segundos como mucho
    s.frame_set(int(f), subframe=f % 1); s.render.filepath = f'{d}/{n}.png'; bpy.ops.render.render(write_still=True)
