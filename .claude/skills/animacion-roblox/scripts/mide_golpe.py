"""mide_golpe.py guion.txt CONTACTO…   :  dice si cada golpe LLEGA, sin mirar la hoja.
CONTACTO = cuadro:Xn>Yn   (letra del muñeco + pieza: 0 torso, 1 cabeza, 2 brazo derecho, 3 izquierdo, 4 pierna derecha, 5 izquierda)
Ejemplo:  python mide_golpe.py pelea.txt 40:A3>R1 62:R4>A0
Mide de la punta que pega al centro de la pieza que recibe. PASA si la punta queda metida adentro en ese cuadro.
Además mira 2 y 3 cuadros después desde la cámara: «TAPADO» = el brazo quedó escondido dentro o detrás de un cuerpo (parece que nunca llegó).
Si FALLA, dice en qué cuadro cercano estuvo más cerca: después = llega tarde; antes = llega temprano; el mismo = apuntá mejor (usá «>», no «@»)."""
import sys, os, subprocess, tempfile
import bpy
from mathutils import Vector
AQUI = os.path.dirname(os.path.abspath(__file__))
PIEZA = ('torso', 'cabeza', 'brazo_D', 'brazo_I', 'pierna_D', 'pierna_I')
TOPE = (1.4, .95, 1.0, 1.0, 1.0, 1.0)                                 # distancia máxima al centro según la pieza que recibe
if len(sys.argv) < 3: sys.exit(__doc__)
guion, pedidos = sys.argv[1], sys.argv[2:]
nombre = {'A': 'A', 'R': 'R', 'B': 'B'}
for l in open(guion, encoding='utf8'):
    w = l.split('#')[0].split()
    if w[:2] == ['@', 'muneco']: nombre[w[2]] = w[3]
with tempfile.TemporaryDirectory() as t:
    subprocess.run([sys.executable, AQUI + '/escena.py', guion, t + '/e.blend'], check=True, stdout=subprocess.DEVNULL)
    bpy.ops.wm.open_mainfile(filepath=t + '/e.blend'); s = bpy.context.scene
    def obj(q): return s.objects[f'{nombre[q[0]]}_{PIEZA[int(q[1])]}']
    def punta(o): return o.matrix_world @ Vector((0, 0, min(v.co.z for v in o.data.vertices)))
    def centro(o): return o.matrix_world @ (sum((Vector(c) for c in o.bound_box), Vector()) / 8)
    def tapa(o, k):                                                     # qué pieza de un muñeco se cruza entre la cámara y el centro de «o»
        s.frame_set(k); cam = s.camera.matrix_world.translation.copy(); meta = centro(o)
        for q in nombre.values():
            for n in PIEZA:
                x = s.objects.get(f'{q}_{n}')
                if not x or x == o: continue
                M = x.matrix_world.inverted(); a, b = M @ cam, M @ meta; d = b - a
                if x.ray_cast(a, d.normalized(), distance=d.length * .98)[0]: return x.name
    mal = 0
    for p in pedidos:
        f, resto = p.split(':'); a, b = resto.split('>'); f = int(f); D = {}
        for k in range(max(f - 8, s.frame_start), min(f + 8, s.frame_end) + 1):
            s.frame_set(k); D[k] = (punta(obj(a)) - centro(obj(b))).length
        ok = D[f] <= TOPE[int(b[1])]; mejor = min(D, key=D.get); t2 = [tapa(obj(a), min(f + k, s.frame_end)) for k in (2, 3)]; oculto = all(t2); mal += (not ok) or oculto
        print(f'{p:12} {"PASA " if ok else "FALLA"} distancia {D[f]:.2f} (máximo {TOPE[int(b[1])]})' + ('' if ok else f' · lo más cerca: cuadro {mejor} a {D[mejor]:.2f}') + (f' · TAPADO por {t2[0]} después del golpe: acercá la punta a la cámara (y más chica que la del rival)' if oculto else ' · se ve'))
sys.exit(1 if mal else 0)
