"""Objetos de bloques para thumbnails e íconos. Cada función devuelve la lista de objetos; ubica(lista, matriz) los lleva a su lugar."""
import math, random
import bpy, numpy as np
from mathutils import Matrix, Vector
import cuerpo as K
def ubica(L, pos=(0, 0, 0), giro=(0, 0, 0), escala=1.):            # giro en grados: x (cabeceo), y (ladeo), z (hacia dónde mira)
    M = Matrix.Translation(pos) @ (K.R(giro[2], 'Z') @ K.R(giro[0], 'X') @ K.R(giro[1], 'Y')).to_4x4() @ Matrix.Scale(escala, 4)
    bpy.context.view_layer.update()                                # sin esto, los que se movieron con .location quedan en el origen
    for o in L: o.matrix_world = M @ o.matrix_world
    bpy.context.view_layer.update(); return M
def prisma(n, perfil, ancho, mat, x=0., tapa=1., radio=.06):       # perfil lateral [(y, z)…] estirado a lo ancho; tapa < 1 angosta la parte de arriba
    m = len(perfil); zs = [z for _, z in perfil]; z0, z1 = min(zs), max(zs); k = lambda z: 1 + (tapa - 1) * (z - z0) / max(z1 - z0, 1e-6); co = [(x + s * ancho / 2 * k(z), y, z) for s in (-1, 1) for y, z in perfil]; F = [tuple(range(m)), tuple(range(2 * m - 1, m - 1, -1))] + [(i, m + i, m + (i + 1) % m, (i + 1) % m) for i in range(m)]; me = bpy.data.meshes.new(n); me.from_pydata(co, [], F); me.validate(); import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); o = K.pone(n, me, [mat])
    if radio: q = o.modifiers.new('b', 'BEVEL'); q.width = radio; q.segments = 2; q.limit_method = 'ANGLE'
    return o
def disco(n, perfil, mat, pos, eje='Y', seg=40): me = K.revolucion(n, perfil, seg); me.transform(Matrix.Translation(pos) @ Matrix.Rotation(math.pi / 2, 4, eje)); return K.pone(n, me, [mat])
def auto(n='auto', c='#18c5c0', franja='#fff3d6', oscuro='#1a1c2a', faro='#fff2b0', ruedas_giran=20):   # descapotable; la trompa mira a −Y; largo 9, ancho 4.4, piso de las ruedas en z=0
    M = lambda q, c_, **k: K.material(f'{n}_{q}', c_, **k); ch = M('chapa', c, rugoso=.22, capa=.6); ne = M('negro', oscuro, rugoso=.5); cr = M('cromo', '#c9d2e6', rugoso=.12, metal=.9); L = []
    L.append(prisma(f'{n}_casco', [(-4.5, .75), (-4.55, 1.35), (-4.3, 1.75), (-1.6, 2.05), (-1.5, 1.55), (2.0, 1.55), (2.1, 2.15), (4.3, 2.0), (4.5, 1.5), (4.4, .75)], 4.4, ch, tapa=.94, radio=.12)); L.append(prisma(f'{n}_abajo', [(-4.35, .45), (-4.4, .85), (4.35, .85), (4.3, .45)], 4.15, ne))
    [L.append(prisma(f'{n}_puerta{s}', [(-1.7, .8), (-1.7, 2.03), (2.2, 2.12), (2.2, .8)], .26, ch, x=s * 2.02, radio=.08)) for s in (-1, 1)]; L.append(prisma(f'{n}_franja', [(-4.6, 1.38), (-4.33, 1.80), (-1.62, 2.09), (-1.62, 2.02), (-4.2, 1.70), (-4.5, 1.36)], .85, M('franja', franja, rugoso=.3), radio=0)); L.append(prisma(f'{n}_franja2', [(2.12, 2.14), (2.12, 2.2), (4.33, 2.05), (4.3, 1.95)], .85, M('franja', franja, rugoso=.3), radio=0))
    L.append(prisma(f'{n}_asiento', [(.9, 1.5), (1.3, 2.75), (1.7, 2.75), (1.9, 1.5)], 3.2, M('asiento', '#8a2338', rugoso=.6), radio=.12)); L.append(prisma(f'{n}_vidrio', [(-1.75, 2.0), (-1.05, 3.0), (-.95, 3.0), (-1.6, 2.0)], 3.7, M('vidrio', '#bfe8ff', rugoso=.05), tapa=.88, radio=.03)); L[-1].data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .35
    L.append(prisma(f'{n}_marco', [(-1.06, 2.98), (-1.03, 3.1), (-.9, 3.1), (-.92, 2.98)], 3.4, cr, radio=.03)); L.append(prisma(f'{n}_parrilla', [(-4.62, .88), (-4.64, 1.28), (-4.45, 1.28), (-4.45, .88)], 2.5, ne, radio=.03)); [L.append(prisma(f'{n}_diente{i}', [(-4.70, .92), (-4.72, 1.24), (-4.55, 1.24), (-4.55, .92)], .13, cr, x=-1.05 + .3 * i, radio=.02)) for i in range(8)]; L.append(prisma(f'{n}_paragolpe', [(-4.85, .42), (-4.88, .78), (-4.4, .82), (-4.4, .42)], 4.5, cr, radio=.09))
    for s in (-1, 1): L.append(disco(f'{n}_faro{s}', [(0, .12), (.30, .10), (.33, 0), (.33, -.2)], M('faro', faro, brilla=5.), (s * 1.68, -4.52, 1.30), 'X')); L.append(disco(f'{n}_aro{s}', [(.33, .08), (.42, .06), (.42, -.2)], cr, (s * 1.68, -4.50, 1.30), 'X'))
    L.append(prisma(f'{n}_aleron', [(3.7, 2.95), (3.6, 3.1), (4.75, 3.25), (4.75, 3.12)], 4.5, ch, radio=.04)); [L.append(prisma(f'{n}_pata{s}', [(3.9, 1.9), (4.0, 3.05), (4.25, 3.08), (4.25, 1.9)], .16, ne, x=s * 1.5, radio=.02)) for s in (-1, 1)]
    for i, (x, y) in enumerate(((-2.0, -2.9), (2.0, -2.9), (-2.0, 2.8), (2.0, 2.8))):
        g = ruedas_giran if y < 0 else 0; P = [disco(f'{n}_goma{i}', [(0, .30), (.62, .30), (.92, .36), (1.0, .28), (1.0, -.28), (.92, -.36), (0, -.36)], M('goma', '#16161e', rugoso=.8), (0, 0, 0)), disco(f'{n}_llanta{i}', [(0, .30), (.18, .42), (.24, .34), (.56, .34), (.60, .40), (.64, .33)], cr, (0, 0, 0), seg=10)]
        if x < 0: P[1].data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
        for o in P: o.matrix_world = Matrix.Translation((x, y, 1.0)) @ Matrix.Rotation(math.radians(g), 4, 'Z')
        L += P
    return L
def cofre(n='cofre', madera='#8a4a24', metal='#ffc23a', abre=58, brillo='#ffe07a', semilla=3): # cofre abierto con monedas; frente a −Y, ancho 4, apoyado en z=0
    z = random.Random(semilla); m = K.material(f'{n}_madera', madera, rugoso=.55); m2 = K.material(f'{n}_madera2', K.oscuro(madera, .25), rugoso=.55); o_ = K.material(f'{n}_metal', metal, rugoso=.25, metal=.6); mo = K.material(f'{n}_moneda', '#ffcf3a', rugoso=.22, metal=.45, brilla=.18); L = []; caja = lambda q, c, t, mat, r=.07: L.append(K.caja(f'{n}_{q}', c, t, mat, radio=r))
    for i in range(4): caja(f'tabla{i}', (0, -1.25, .28 + .5 * i), (3.8, .22, .46), m if i % 2 else m2)
    for s in (-1, 1): caja(f'lado{s}', (s * 1.85, 0, 1.02), (.22, 2.5, 2.0), m)
    caja('atras', (0, 1.25, 1.02), (3.8, .22, 2.0), m2); caja('fondo', (0, 0, .12), (3.8, 2.5, .2), m2)
    for s in (-1, 1): caja(f'fleje{s}', (s * 1.35, -1.33, 1.02), (.42, .20, 2.1), o_); caja(f'esq{s}', (s * 1.92, -1.28, 1.02), (.26, .34, 2.14), o_)
    caja('borde', (0, -1.30, 2.02), (4.1, .34, .22), o_); T = []; co = L; L = T; a = np.linspace(0, math.pi, 13)
    prof = [(1.25 * math.cos(t) * -1, .95 * math.sin(t)) for t in a]; T.append(prisma(f'{n}_tapa', prof, 3.8, m, radio=.05)); fl = [(1.34 * math.cos(t) * -1, 1.05 * math.sin(t)) for t in a]; [T.append(prisma(f'{n}_ftapa{i}', fl, .42 if abs(x) < 1.5 else .28, o_, x=x, radio=.04)) for i, x in enumerate((-1.35, 1.35, -1.93, 1.93))]; T.append(prisma(f'{n}_btapa', [(-1.36, -.10), (-1.36, .14), (1.3, .14), (1.3, -.10)], 4.1, o_, radio=.04)); T.append(K.caja(f'{n}_cerradura', (0, -1.42, -.02), (.7, .2, .8), o_, radio=.08)); T.append(K.caja(f'{n}_ojo', (0, -1.54, -.08), (.16, .08, .3), K.material(f'{n}_ojo', '#2a1420'), radio=.03))
    B = Matrix.Translation((0, 1.25, 2.12)) @ Matrix.Rotation(math.radians(-abre), 4, 'X') @ Matrix.Translation((0, -1.25, 0))
    for o in T: o.matrix_world = B @ Matrix.Translation(o.location) if o.location.length else B
    L = co + T; luzm = K.material(f'{n}_luz', brillo, brilla=6.); L.append(K.caja(f'{n}_luz', (0, .2, 1.75), (3.3, 1.9, .1), luzm))
    for i in range(110):                                           # montaña de monedas: paradas, tiradas y algunas que saltan
        r = math.sqrt(z.random()); t = z.uniform(0, 6.28); x, y = 1.6 * r * math.cos(t), 1.0 * r * math.sin(t) - .05; h = 1.8 + .75 * (1 - r * r) + z.uniform(-.05, .12); me = K.revolucion(f'{n}_mon{i}', [(0, .035), (.20, .035), (.215, .06), (.26, .06), (.28, .03), (.28, -.03), (.26, -.06), (0, -.06)], 22); q = K.pone(f'{n}_mon{i}', me, [mo]); q.matrix_world = Matrix.Translation((x, y, h)) @ Matrix.Rotation(z.uniform(-.9, .9), 4, 'X') @ Matrix.Rotation(z.uniform(-.9, .9), 4, 'Y'); L.append(q)
    for i, (x, y, h, c) in enumerate(((-.7, -.75, 2.45, '#ff3a6a'), (.75, -.6, 2.6, '#35d0ff'), (.1, -.9, 2.3, '#7dff6a'))): me = K.revolucion(f'{n}_gema{i}', [(0, .22), (.22, .22), (.34, .06), (0, -.36)], 6); q = K.pone(f'{n}_gema{i}', me, [K.material(f'{n}_gema{i}', c, rugoso=.08, brilla=.5)]); q.data.polygons.foreach_set('use_smooth', [False] * len(q.data.polygons)); q.matrix_world = Matrix.Translation((x, y, h)) @ Matrix.Rotation(.5, 4, 'X') @ Matrix.Rotation(i * .8, 4, 'Z') @ Matrix.Scale(1.25, 4); L.append(q)
    return L
