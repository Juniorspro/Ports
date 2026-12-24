"""telones.py : qué fondos hay que pintar en Blender para cada ulti (plan), los pinta (rinde) y los empaqueta
  python3 telones.py plan [ulti…]          lista de telones por plano
  python3 telones.py rinde ulti [f…]       los pinta (sin los muñecos) en tel/<ulti>/0000.png"""
import sys, os, json, math
D = os.path.dirname(os.path.abspath(__file__)); BL = os.environ.get('ULTIS_BLEND', os.path.join(D, 'ulti'))  # carpeta con los .blend de las ultis
MAR = 1.16; ASP = 2.05                                               # cuánto más ancho que la pantalla se pinta, y proporción
RAPIDO = {'lobo', 'dragon', 'grulla', 'alas', 'gigante', 'tornado', 'torbellino', 'meteoro'}; LENTO = {'esfera', 'pilar', 'llamarada', 'crater', 'aros', 'piedras', 'lluvia', 'sello', 'espiral'}
def rangos(AJ, fin):
    O = []
    for a in AJ:
        if a[0] != 'fx': continue
        k, r = a[1], a[2:]; ks = [int(x.split(':')[0]) for x in r if ':' in x]; n = lambda i, d=0.: float(r[i]) if i < len(r) else d
        if k in ('lobo', 'dragon', 'grulla', 'alas', 'gigante', 'sello'): O.append((k, min(ks), max(ks)))
        elif k in ('tornado', 'torbellino', 'lluvia', 'piedras'): O.append((k, int(n(0)), int(n(1))))
        elif k in ('meteoro', 'espiral'): O.append((k, int(n(1)), int(n(2))))
        elif k == 'esfera': O.append((k, int(n(0)), int(n(0) + n(4, 16))))
        elif k == 'pilar': O.append((k, int(n(0)), int(n(0) + n(5, 12))))
        elif k == 'llamarada': O.append((k, int(n(0)), int(n(0) + n(4, 30))))
        elif k == 'crater': O.append((k, int(n(0)), int(n(0)) + 14))
        elif k == 'aros': O.append((k, int(n(0)), int(n(0)) + 12))
    f = next((a[1:] for a in AJ if a[0] == 'fondo'), []); num = [int(x) for x in f if x.isdigit()]
    for x in num[:1] if 'canon' not in f else [int(f[f.index('rompe') + 1]), int(f[f.index('salta') + 1])]: O.append(('escenario', x, x + 46))
    return O
ASP = 2.25; RAPIDO = {'lobo', 'dragon', 'grulla', 'alas', 'gigante', 'tornado', 'torbellino', 'meteoro'}; LENTO = {'esfera', 'pilar', 'llamarada', 'crater', 'aros', 'sello'}
def plan(k):                                                         # grupos de cuadros que comparten cámara: {f0, f1, cam (pos, giro 3x3), d (profundidad del telón), tx, ty (tangentes que cubre), w, h, claves: [f…]}
    import guion as GU; import numpy as np; g = GU.abre(GU.ruta(k)); R = rangos(g.AJ, g.fin); cs = [0, *g.cortes, g.fin + 1]; O = []
    C = {f: (np.array(g.CAM[f][0]), np.array(g.CAM[f][1]), 360 / g.CAM[f][2]) for f in range(g.fin + 1)}; act = lambda f, S: any(x[0] in S and x[1] <= f <= x[2] for x in R); esc = [x[1:] for x in R if x[0] == 'escenario']
    dist = lambda f: min(np.linalg.norm(g.W[l, 0, f][1] - C[f][0]) for l in 'AR')
    for a, b in zip(cs, cs[1:]):
        i = a
        while i < b:
            j = i
            while j + 1 < b:
                n = j + 1; an = math.degrees(math.acos(np.clip(C[n][1][:, 2] @ C[i][1][:, 2], -1, 1))); tr = np.linalg.norm(C[n][0] - C[i][0]) / max(4, min(dist(i), dist(n)))
                if an > 17 or tr > .42: break
                j = n
            me = min(range(i, j + 1), key=lambda f: np.linalg.norm(C[f][0] - (C[i][0] + C[j][0]) / 2) / max(4, dist(f)) + 3 * np.linalg.norm(C[f][1] - (C[i][1] + C[j][1]) / 2)); c, r, _ = C[me]; F = range(i, j + 1)
            z = [float(-(g.W[l, q, f][1] - c) @ r[:, 2]) for f in F for l in 'AR' for q in (0, 1, 4, 5)]; ze = [x for x in z if x > .5]; d = (max(x for x in ze if x < 4 * (np.median(ze) + 3)) if ze else 20.) + 2.4; tx = ty = 0
            for f in F:                                                # lo que ve la cámara de verdad, proyectado sobre el telón
                p, q, t = C[f]
                for sx in (-1, 1):
                    for sy in (-1, 1):
                        v = r.T @ (q @ np.array([sx * t * ASP, sy * t, -1.])); o = r.T @ (p - c); u = (-d - o[2]) / v[2] if v[2] < -.05 else 60; x = o + v * u; tx = max(tx, abs(x[0]) / d); ty = max(ty, abs(x[1]) / d)
            tx, ty = min(tx * 1.05, 3.4), min(ty * 1.05, 2.4); lejos = np.median([dist(f) for f in F]) > 40; tm = min(C[f][2] for f in F); claves = [i]
            for f in range(i + 1, j + 1):
                paso = 3 if act(f, RAPIDO) else 4 if act(f, LENTO) or any(x0 <= f <= (x1 if lejos else x0 + 16) for x0, x1 in esc) else 99
                if f - claves[-1] >= paso and (j + 1 - f >= 2 or paso < 4): claves.append(f)
            S = 380 if j - i >= 24 and len(claves) < 4 else 290 if j - i >= 9 or lejos else 215; h = S * ty / tm; w = h * tx / ty; e = min(1, 896 / w, 512 / h); w, h = (max(64, int(round(x * e / 8)) * 8) for x in (w, h)); O.append(dict(f0=i, f1=j, me=me, cam=[c.tolist(), r.tolist()], d=d, tx=tx, ty=ty, w=w, h=h, claves=claves, lejos=bool(lejos))); i = j + 1
    return O, g
def rinde(k, sel=None, parte=0, de=1):
    import bpy, glob, mathutils; import guion as GU; n = os.path.basename(GU.ruta(k))[:-4]; bpy.ops.wm.open_mainfile(filepath=f'{BL}/{n}/e.blend'); s = bpy.context.scene; P = json.load(open(f'{D}/tel/{k}.json')); os.makedirs(f'{D}/tel/{k}', exist_ok=True)
    mun = [c for c in bpy.data.collections if any(o.name.endswith('_torso') for o in c.objects)] + [c for c in bpy.data.collections if c.name in ('Barridos', 'Bufanda')]
    for c in mun:
        for o in list(c.objects): bpy.data.objects.remove(o)
    fuera = ('golpe', 'punto', 'estela', 'cubito', 'estrella', 'rayito', 'poder', 'fondo_viento', 'soplo', 'fantasma', 'uña', 'garra', 'espiral', 'puño', 'puno', 'Fogonazo', 'fondo'); cam0 = s.camera
    import re
    for o in list(bpy.data.objects):
        b = re.sub(r'[_.0-9]+$', '', o.name)
        if o.parent == cam0 or b in fuera or b == 'fondo': bpy.data.objects.remove(o)
    cd = bpy.data.cameras.new('Telon'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 24; cd.clip_start = .05; cd.clip_end = 20000; cam = bpy.data.objects.new('Telon', cd); s.collection.objects.link(cam); s.camera = cam; cam.rotation_mode = 'QUATERNION'
    s.cycles.samples = 8; s.cycles.denoising_quality = 'FAST'; s.cycles.denoising_prefilter = 'FAST'; s.render.use_persistent_data = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HILOS', 2)); s.render.resolution_percentage = 100; s.cycles.seed = 3; s.cycles.use_animated_seed = False
    L = [(p, f) for p in P for f in p['claves'] if not sel or f in sel][parte::de]
    for p, f in L:
        o = f'{D}/tel/{k}/{f:04d}.png'
        if os.path.exists(o) and not sel: continue
        c, r = p['cam']; cam.matrix_world = mathutils.Matrix.LocRotScale(mathutils.Vector(c), mathutils.Matrix(r), None); cd.lens = 12 / p['tx']; s.render.resolution_x, s.render.resolution_y = p['w'], p['h']; s.render.pixel_aspect_x = 1; s.render.pixel_aspect_y = 1; s.frame_set(f); s.render.filepath = o; bpy.ops.render.render(write_still=True)
def rinde2(k, sel=None, parte=0, de=1):
    import bpy, glob, mathutils; import guion as GU; n = os.path.basename(GU.ruta(k))[:-4]; bpy.ops.wm.open_mainfile(filepath=f'{BL}/{n}/e.blend'); s = bpy.context.scene; P = json.load(open(f'{D}/tel2/{k}.json')); os.makedirs(f'{D}/tel2/{k}', exist_ok=True)
    mun = [c for c in bpy.data.collections if any(o.name.endswith('_torso') for o in c.objects)] + [c for c in bpy.data.collections if c.name in ('Barridos', 'Bufanda')]
    for c in mun:
        for o in list(c.objects): bpy.data.objects.remove(o)
    fuera = ('golpe', 'punto', 'estela', 'cubito', 'estrella', 'rayito', 'poder', 'fondo_viento', 'soplo', 'fantasma', 'uña', 'garra', 'espiral', 'puño', 'puno', 'Fogonazo', 'fondo'); cam0 = s.camera
    import re
    for o in list(bpy.data.objects):
        b = re.sub(r'[_.0-9]+$', '', o.name)
        if o.parent == cam0 or b in fuera or b == 'fondo': bpy.data.objects.remove(o)
    cd = bpy.data.cameras.new('Telon'); cd.sensor_fit = 'HORIZONTAL'; cd.sensor_width = 24; cd.clip_start = .05; cd.clip_end = 20000; cam = bpy.data.objects.new('Telon', cd); s.collection.objects.link(cam); s.camera = cam; cam.rotation_mode = 'QUATERNION'
    s.cycles.samples = int(os.environ.get('MU', 4)); s.cycles.denoising_quality = 'FAST'; s.cycles.denoising_prefilter = 'FAST'; s.render.use_persistent_data = True; s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('HILOS', 2)); s.render.resolution_percentage = 100; s.cycles.seed = 3; s.cycles.use_animated_seed = False
    L = [(p, f, wh) for p in P for f, wh in zip(p['claves'], p['wh']) if not sel or f in sel][parte::de]
    for p, f, wh in L:
        o = f'{D}/tel2/{k}/{f:04d}.png'
        if os.path.exists(o) and not sel: continue
        c, r = p['cam']; cam.matrix_world = mathutils.Matrix.LocRotScale(mathutils.Vector(c), mathutils.Matrix(r), None); cd.lens = 12 / p['tx']; s.render.resolution_x, s.render.resolution_y = wh[0], wh[1]; s.render.pixel_aspect_x = 1; s.render.pixel_aspect_y = 1; s.frame_set(f); s.render.filepath = o; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    os.makedirs(D + '/tel', exist_ok=True)
    if sys.argv[1] == 'plan':
        tot = 0
        for k in sys.argv[2:] or ['calle', 'bx', 'ka', 'tk', 'cp', 'mt', 'gr', 'lu', 'bo', 'be']:
            P, g = plan(k); json.dump(P, open(f'{D}/tel/{k}.json', 'w')); kb = sum(p['w'] * p['h'] // 2 * len(p['claves']) for p in P) // 1024; tot += kb; print(k, len(P), 'grupos', sum(len(p['claves']) for p in P), 'telones', kb, 'KB sin comprimir'); print('  ', ' '.join(f"{p['f0']}-{p['f1']}({len(p['claves'])}·{p['w']}x{p['h']} d{p['d']:.0f})" for p in P))
        print('total', tot, 'KB')
    if sys.argv[1] == 'rinde': a = sys.argv[3:]; p, d = map(int, os.environ.get('PARTE', '0/1').split('/')); rinde(sys.argv[2], {int(x) for x in a} or None, p, d)
    if sys.argv[1] == 'rinde2': a = sys.argv[3:]; p, d = map(int, os.environ.get('PARTE', '0/1').split('/')); rinde2(sys.argv[2], {int(x) for x in a} or None, p, d)
