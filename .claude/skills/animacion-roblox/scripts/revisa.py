"""revisa.py guion.txt : contesta con números lo que antes se miraba a ojo. Correr ANTES de renderizar.
En el guion, una línea por golpe:   @ golpe 46 A4>R1      (cuadro, quién+pieza que pega > quién+pieza que recibe)
Piezas: 0 torso, 1 cabeza, 2 brazo derecho, 3 izquierdo, 4 pierna derecha, 5 izquierda.
Mira: 1) cada golpe LLEGA  2) se VE 2 y 3 cuadros después  3) cabezas tapadas por el otro más de 2 cuadros
      4) golpes fuera de cámara  5) que en el último cuadro se vea una cara. Termina con TODO BIEN o con la lista de lo que hay que arreglar."""
import sys, os, subprocess, tempfile
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as vista
AQUI = os.path.dirname(os.path.abspath(__file__))
PIEZA = ('torso', 'cabeza', 'brazo_D', 'brazo_I', 'pierna_D', 'pierna_I')
TOPE = (1.4, .95, 1.0, 1.0, 1.0, 1.0)
if len(sys.argv) < 2: sys.exit(__doc__)
guion = sys.argv[1]; nombre, golpes = {}, []
for l in open(guion, encoding='utf8'):
    w = l.split('#')[0].split()
    if w[:2] == ['@', 'muneco']: nombre[w[2]] = w[3]
    if w[:2] == ['@', 'golpe']: golpes.append((int(w[2]), *w[3].split('>')))
with tempfile.TemporaryDirectory() as t:
    subprocess.run([sys.executable, AQUI + '/escena.py', guion, t + '/e.blend'], check=True, stdout=subprocess.DEVNULL)
    bpy.ops.wm.open_mainfile(filepath=t + '/e.blend'); s = bpy.context.scene
    def obj(q): return s.objects[f'{nombre[q[0]]}_{PIEZA[int(q[1])]}']
    def punta(o): return o.matrix_world @ Vector((0, 0, min(v.co.z for v in o.data.vertices)))
    def centro(o): return o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)
    def tapa(o, quienes, margen=None):                                             # qué pieza se cruza entre la cámara y el centro de «o»
        cam = s.camera.matrix_world.translation.copy(); meta = centro(o)
        for q in quienes:
            for n in PIEZA:
                x = s.objects.get(f'{q}_{n}')
                if not x or x == o: continue
                M = x.matrix_world.inverted(); a, b = M @ cam, M @ meta; d = b - a
                if x.ray_cast(a, d.normalized(), distance=d.length - margen if margen else d.length * .98)[0]: return x.name
    def dentro(p): v = vista(s, s.camera, p); return 0 <= v.x <= 1 and 0 <= v.y <= 1
    mal = []
    for f, a, b in golpes:
        D = {}
        for k in range(max(f - 8, 0), min(f + 8, s.frame_end) + 1): s.frame_set(k); D[k] = (punta(obj(a)) - centro(obj(b))).length
        m = min(D, key=D.get)
        if D[f] > TOPE[int(b[1])]: mal.append(f'golpe {f} {a}>{b}: NO LLEGA ({D[f]:.2f} > {TOPE[int(b[1])]}); lo más cerca en el {m} a {D[m]:.2f}')
        else: print(f'golpe {f} {a}>{b}: llega ({D[f]:.2f})')
        s.frame_set(f)
        if not dentro(centro(obj(b))): mal.append(f'golpe {f}: pasa FUERA de cámara')
        T = []
        for k in (2, 3): s.frame_set(min(f + k, s.frame_end)); T.append(tapa(obj(a), nombre.values()))
        if all(T): mal.append(f'golpe {f} {a}>{b}: TAPADO por {T[0]} después; acercá la punta a la cámara (y más chica)')
    for q, n in nombre.items():                                          # cabezas tapadas por OTRO muñeco
        ini = None; por = None
        for f in range(s.frame_end + 2):
            x = None
            if f <= s.frame_end: s.frame_set(f); x = tapa(obj(q + '1'), [o for o in nombre.values() if o != n])
            if x and ini is None: ini, por = f, x
            elif not x and ini is not None:
                if f - ini > 2: mal.append(f'cabeza de {n} tapada del {ini} al {f - 1} por {por}')
                ini = None
    s.frame_set(s.frame_end)                                             # la pose final: a alguno de los que están de pie se le tiene que ver la cara
    pie = [(n, s.objects[n + '_cara']) for n in nombre.values() if s.objects.get(n + '_cara') and s.objects[n + '_torso'].matrix_world.translation.z > 1.5]
    T = [(n, tapa(o, nombre.values(), .3)) for n, o in pie]
    if pie and all(x for _, x in T): mal.append('último cuadro: no se ve ninguna cara (' + ', '.join(f'a {n} la tapa {x}' for n, x in T) + ')')
    print('TODO BIEN' if not mal else 'A ARREGLAR:\n  ' + '\n  '.join(mal)); sys.exit(1 if mal else 0)
