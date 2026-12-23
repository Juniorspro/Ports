"""Escenario del bar de pool nocturno (bpy). Importarlo no hace nada: llamar todo().

Ejes: x derecha, y al fondo, z arriba; piso z=0, paño z=0,80. El jugador va del lado -y.
La pared -y no existe; para la cámara: |x| < 2,6, y < 2,2, z < 2,9.
"""
import math
import os
import random
import sys
from bisect import bisect_right

import bpy
import bmesh      # después de bpy: viene dentro del módulo
from mathutils import Quaternion, Vector

PANO_Z = 0.80
BARANDA_Z = 0.836
R = 0.0286                      # radio de bola
JX, JY = 0.56, 1.12             # media área de juego (nariz de las bandas)
MX, MY = 0.73, 1.29             # borde exterior del marco
# troneras (x, y, radio): 4 esquinas y 2 medias
TRONERAS = [(sx * 0.585, sy * 1.145, 0.062) for sx in (-1, 1) for sy in (-1, 1)] + \
           [(sx * 0.622, 0.0, 0.056) for sx in (-1, 1)]

BLANCA = [(0, -.393, -1.068), (.035, -.331, -.981), (.084, -.182, -.777), (.133, -.022, -.553),
          (.182, .121, -.357), (.231, .276, -.144), (.275, .410, .050), (.300, .436, .082), (.330, .524, .034),
          (.377, .514, -.064), (.425, .505, -.157), (.476, .500, -.243), (.526, .493, -.317),
          (.574, .492, -.393), (.622, .490, -.462), (.720, .489, -.574), (.820, .489, -.698),
          (.916, .489, -.846), (1.015, .488, -.974), (1.110, .490, -1.086), (1.160, .522, -1.090),
          (1.210, .560, -1.120), (1.260, .590, -1.150)]
OCHO = [(0, .442, .139), (.275, .442, .139), (.330, .464, .355), (.377, .486, .560),
        (.425, .507, .760), (.476, .528, .960), (.520, .590, 1.150)]
CAIDA, T_CAIDA = 0.12, 0.12


# ---------------------------------------------------------------- materiales y mallas

def _lineal(c):
    if isinstance(c, str):
        h = c.lstrip('#')
        v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v)
    return tuple(c[:3])


def mat(nombre, color, rough=.5, metal=0, emision=None, fuerza=0):
    """Material Principled; color en '#RRGGBB' o tupla lineal. Reusa por nombre."""
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True              # (en 6.0 deja de hacer falta)
    b = m.node_tree.nodes['Principled BSDF']
    c = _lineal(color)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emision is not None:
        b.inputs['Emission Color'].default_value = (*_lineal(emision), 1)
        b.inputs['Emission Strength'].default_value = fuerza
    m.diffuse_color = (*c, 1)
    return m


def _obj(nombre, me, loc=(0, 0, 0), padre=None):
    o = bpy.data.objects.new(nombre, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    if padre:
        o.parent = padre
    return o


def _malla(nombre, verts, caras, mats, idx=None, suave=False):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(verts, [], caras)
    for m in mats:
        me.materials.append(m)
    if idx:
        me.polygons.foreach_set('material_index', idx)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    if suave:
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(38))
    return me


def _prisma(nombre, pts, z0, z1, m, bisel=0, loc=(0, 0, 0), padre=None):
    """Extruye un contorno 2D entre z0 y z1."""
    n = len(pts)
    v = [(x, y, z0) for x, y in pts] + [(x, y, z1) for x, y in pts]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    f += [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    o = _obj(nombre, _malla(nombre, v, f, [m]), loc, padre)
    if bisel:
        b = o.modifiers.new('bisel', 'BEVEL')
        b.width, b.segments, b.limit_method = bisel, 2, 'ANGLE'
    return o


def _caja(nombre, tam, loc, m, bisel=0, padre=None):
    x, y, z = (t / 2 for t in tam)
    return _prisma(nombre, [(-x, -y), (x, -y), (x, y), (-x, y)], -z, z, m, bisel, loc, padre)


def _redondeado(mx, my, r, n=5):
    p = []
    for cx, cy, a0 in ((mx - r, my - r, 0), (-mx + r, my - r, 90),
                       (-mx + r, -my + r, 180), (mx - r, -my + r, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            p.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return p


def _torno(nombre, perfil, mats, seg=24, suave=True):
    """Sólido de revolución sobre z. perfil = [(r, z, indice_de_material_del_tramo)]."""
    v, f, idx = [], [], []
    for r, z, *_ in perfil:
        v += [(r * math.cos(2 * math.pi * i / seg), r * math.sin(2 * math.pi * i / seg), z)
              for i in range(seg)]
    for k in range(len(perfil) - 1):
        for i in range(seg):
            a, b = k * seg + i, k * seg + (i + 1) % seg
            f.append((a, b, b + seg, a + seg))
            idx.append(perfil[k][2] if len(perfil[k]) > 2 else 0)
    return _malla(nombre, v, f, mats, idx, suave)


def _cortar(obj, cortadores):
    """Aplica diferencias booleanas y deja la malla resultante (conserva el bisel)."""
    bis = [(m.width, m.segments) for m in obj.modifiers if m.type == 'BEVEL']
    obj.modifiers.clear()
    for c in cortadores:
        b = obj.modifiers.new('corte', 'BOOLEAN')
        b.operation, b.object, b.solver, b.material_mode = 'DIFFERENCE', c, 'EXACT', 'TRANSFER'
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    obj.modifiers.clear()
    obj.data = me
    for w, s in bis:
        b = obj.modifiers.new('bisel', 'BEVEL')
        b.width, b.segments, b.limit_method = w, s, 'ANGLE'
    return obj


# ---------------------------------------------------------------- mesa

def _banda(nombre, ini, fin, eje, lado, m, padre):
    """Banda de goma. ini/fin = (extremo en la nariz, extremo en el fondo); eje 'x' o 'y'."""
    nariz = JX if eje == 'y' else JY
    # (u hacia afuera desde la nariz, z)
    perfil = [(.019, .799), (0, .822), (0, .829), (.007, .8355), (.041, .8358), (.041, .799)]
    n = len(perfil)
    v = []
    for e0, e1 in (ini, fin):
        for u, z in perfil:
            a = e0 + (e1 - e0) * min(1, u / .04)
            d = lado * (nariz + u)
            v.append((d, a, z) if eje == 'y' else (a, d, z))
    f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    f += [tuple(range(n)), tuple(range(n, 2 * n))]
    return _obj(nombre, _malla(nombre, v, f, [m]), padre=padre)


def mesa():
    """Mesa completa. Devuelve el objeto vacío raíz."""
    raiz = _obj('mesa', None)
    pano = mat('pano', '#2B9BC4', .92)
    pano.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .15
    goma = mat('goma', '#2590BA', .85)
    madera = mat('madera_marco', '#1C100C', .22)
    madera2 = mat('madera_pata', '#2A140C', .3)
    plata = mat('plata', '#DDE2EC', .28, .75, '#8E97AE', .12)
    cuero = mat('cuero', '#24160F', .5)
    negro = mat('hueco', '#000000', 1)
    negro.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    nacar = mat('nacar', '#F6F4EE', .2, 0, '#F6F4EE', .25)
    oro = mat('oro', '#D9A441', .25, 1)

    cortes = []
    for i, (x, y, r) in enumerate(TRONERAS):
        c = _obj(f'corte{i}', _torno(f'corte{i}', [(0, .55), (r, .55), (r, .95), (0, .95)],
                                    [cuero], 40, False), (x, y, 0))
        cortes.append(c)

    pn = _prisma('pano', [(-.601, -1.161), (.601, -1.161), (.601, 1.161), (-.601, 1.161)],
                 .76, PANO_Z, pano, padre=raiz)
    _cortar(pn, cortes)

    # marco: cuatro largueros de madera
    ext = _redondeado(MX, MY, .085)
    marco = _prisma('marco', ext, .765, BARANDA_Z, madera, .007, padre=raiz)
    hueco = _prisma('hueco_marco', [(-.60, -1.16), (.60, -1.16), (.60, 1.16), (-.60, 1.16)],
                    .5, 1, madera)
    _cortar(marco, [hueco] + cortes)
    bpy.data.objects.remove(hueco)

    # esquineros plateados y placas de las troneras medias
    for sx in (-1, 1):
        for sy in (-1, 1):
            r = .087
            q = [(.60, 1.16), (.60, MY + .002)]
            q += [(MX - r + (r + .002) * math.cos(math.radians(a)),
                   MY - r + (r + .002) * math.sin(math.radians(a))) for a in range(90, -1, -15)]
            q += [(MX + .002, 1.075), (.66, 1.075), (.60, 1.10)]
            q = [(.545 if (x, y) == (.60, 1.16) else x, y) for x, y in q]
            q = q[1:] + [(.60, 1.16)]
            p = _prisma('esquinero', [(sx * x, sy * y) for x, y in q], .80, BARANDA_Z + .003,
                        plata, .003, padre=raiz)
            _cortar(p, cortes)
        p = _prisma('placa', [(sx * x, y) for x, y in ((.601, -.095), (.70, -.07), (.70, .07),
                                                       (.601, .095))],
                    .80, BARANDA_Z + .003, plata, .003, padre=raiz)
        _cortar(p, cortes)

    # interior de las troneras: tubo de cuero y fondo negro
    for x, y, r in TRONERAS:
        t = _torno('bolsa', [(0, .625, 1), (r + .0012, .625, 1), (r + .0012, .70, 1),
                             (r + .0012, .7995, 0)], [cuero, negro], 40)
        _obj('bolsa', t, (x, y, 0), raiz)
        # media caña sobre la madera, del lado de afuera de la mesa
        a0 = math.atan2(0, x) if not y else math.atan2(math.copysign(1, y), math.copysign(1, x))
        amp = 1.45 if not y else 1.75
        _tubo([(x + (r + .003) * math.cos(a0 - amp + amp * i / 10),
                y + (r + .003) * math.sin(a0 - amp + amp * i / 10), BARANDA_Z + .003)
               for i in range(21)], .0055, cuero, raiz)
    for c in cortes:
        bpy.data.objects.remove(c)

    # bandas: 2 cortas y 4 largas; las puntas se abren hacia la tronera
    for s in (-1, 1):
        _banda('banda', (-.495, -.522), (.495, .522), 'x', s, goma, raiz)
        _banda('banda', (.062, .050), (1.055, 1.082), 'y', s, goma, raiz)
        _banda('banda', (-1.055, -1.082), (-.062, -.050), 'y', s, goma, raiz)

    # diamantes
    def diamante(x, y, largo_en_y):
        a, b = (.011, .021) if largo_en_y else (.021, .011)
        _prisma('diamante', [(x - a, y), (x, y - b), (x + a, y), (x, y + b)],
                BARANDA_Z - .002, BARANDA_Z + .0012, nacar, padre=raiz)
    for s in (-1, 1):
        for y in (-.84, -.56, -.28, .28, .56, .84):
            diamante(s * .668, y, True)
        for x in (-.28, 0, .28):
            diamante(x, s * 1.228, False)

    # filete dorado, faldón (hueco: adentro van las bolsas) y patas torneadas
    def anillo(nombre, mx, my, ancho, z0, z1, m, r, bisel=.006):
        o = _prisma(nombre, _redondeado(mx, my, r), z0, z1, m, bisel, padre=raiz)
        h = _prisma('h', [(-mx + ancho, -my + ancho), (mx - ancho, -my + ancho),
                          (mx - ancho, my - ancho), (-mx + ancho, my - ancho)], z0 - .1, z1 + .1, m)
        _cortar(o, [h])
        bpy.data.objects.remove(h)
    anillo('filete', MX - .006, MY - .006, .05, .752, .766, oro, .08, .002)
    anillo('faldon', MX - .012, MY - .012, .040, .625, .754, madera, .075, .012)
    anillo('zocalo', MX - .004, MY - .004, .055, .600, .627, madera2, .08)
    _caja('fondo', (1.34, 2.46, .02), (0, 0, .61), madera2, padre=raiz)
    pata = _torno('pata', [(0, 0, 1), (.062, 0, 1), (.078, .012, 1), (.078, .045, 1),
                           (.05, .06, 0), (.052, .10, 0), (.078, .17, 0), (.088, .27, 0),
                           (.072, .37, 0), (.060, .45, 1), (.082, .475, 1), (.064, .50, 0),
                           (.085, .54, 0), (.085, .60, 0), (0, .60, 0)], [madera2, plata], 24)
    for x in (-.58, .58):
        for y in (-1.10, 1.10):
            _obj('pata', pata, (x, y, 0), raiz)
    return raiz


# ---------------------------------------------------------------- bolas

def _textura_bola(nombre, base, marcas):
    """Textura equirectangular. marcas = [(eje, radio_angular, color, con_ocho)]."""
    import numpy as np
    W, H = 768, 384
    u = (np.arange(W) + .5) / W * 2 * math.pi
    v = (np.arange(H) + .5) / H * math.pi - math.pi / 2      # fila 0 = abajo
    u, v = np.meshgrid(u, v)
    d = np.stack([np.cos(v) * np.cos(u), np.cos(v) * np.sin(u), np.sin(v)], -1)
    rgb = np.empty((H, W, 4), np.float32)
    rgb[:] = (*[int(base[i:i + 2], 16) / 255 for i in (1, 3, 5)], 1)
    for eje, ang, color, ocho in marcas:
        e = np.array(eje, float)
        e /= np.linalg.norm(e)
        der = np.cross((0, 1, 0), e)          # "derecha" del número visto de frente
        der /= np.linalg.norm(der)
        arr = np.cross(e, der)
        c = d @ e > math.cos(ang)
        rgb[c, :3] = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        if ocho:
            a, b = (d @ der) / math.sin(ang), (d @ arr) / math.sin(ang)
            n = np.zeros_like(c)
            for cy, rx, ry in ((.27, .23, .21), (-.23, .28, .26)):
                q = np.hypot(a / rx, (b - cy) / ry)
                n |= (q > .55) & (q < 1.32)
            rgb[c & n, :3] = .02
    img = bpy.data.images.new(nombre, W, H, alpha=True)
    img.pixels.foreach_set(rgb.ravel())
    img.pack()
    return img


def _bola(nombre, img):
    seg, anillos = 48, 24
    v, f, uvs = [(0, 0, -R)], [], []
    for j in range(1, anillos):
        la = math.pi * j / anillos - math.pi / 2
        v += [(R * math.cos(la) * math.cos(2 * math.pi * i / seg),
               R * math.cos(la) * math.sin(2 * math.pi * i / seg), R * math.sin(la))
              for i in range(seg)]
    v.append((0, 0, R))
    for j in range(anillos):
        for i in range(seg):
            a, b = 1 + (j - 1) * seg + i, 1 + (j - 1) * seg + (i + 1) % seg
            u0, u1, v0, v1 = i / seg, (i + 1) / seg, j / anillos, (j + 1) / anillos
            if j == 0:
                f.append((0, 1 + (i + 1) % seg, 1 + i))
                uvs += [(u0, 0), (u1, v1), (u0, v1)]
            elif j == anillos - 1:
                f.append((a, b, len(v) - 1))
                uvs += [(u0, v0), (u1, v0), (u0, 1)]
            else:
                f.append((a, b, b + seg, a + seg))
                uvs += [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(v, [], f)
    capa = me.uv_layers.new(name='uv')
    capa.data.foreach_set('uv', [c for p in uvs for c in p])
    me.shade_smooth()
    m = mat('bola_' + nombre, '#FFFFFF', .07)
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = img
    nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.append(m)
    o = _obj(nombre, me)
    o.rotation_mode = 'QUATERNION'
    return o


def bolas():
    """{'blanca': obj, 'ocho': obj} en la posición del golpe."""
    punto = '#C4342A'
    bl = _bola('blanca', _textura_bola('tex_blanca', '#F4F0E2', [
        ((1, .2, .5), .13, punto, False), ((-1, -.2, -.5), .13, punto, False),
        ((0, -1, .2), .13, punto, False)]))
    cara = (-.15, -.62, .77)           # el 8 mira al jugador y arriba
    oc = _bola('ocho', _textura_bola('tex_ocho', '#07070A', [
        (cara, .66, '#FBF8EE', True), (tuple(-c for c in cara), .66, '#FBF8EE', True)]))
    d = {'blanca': bl, 'ocho': oc}
    mueve_bolas(d, 0)
    return d


def _estado(tabla, t):
    """Posición y giro en t: interpolación lineal y rodadura acumulada."""
    ts = [p[0] for p in tabla]
    t = max(0.0, t)
    i = min(bisect_right(ts, t), len(tabla) - 1)
    t0, x0, y0 = tabla[i - 1]
    t1, x1, y1 = tabla[i]
    k = min(1.0, (t - t0) / (t1 - t0))
    pos = Vector((x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, PANO_Z + R))
    q = Quaternion()
    camino = [Vector((x, y, 0)) for _, x, y in tabla[:i]] + [Vector((pos.x, pos.y, 0))]
    for a, b in zip(camino, camino[1:]):
        d = b - a
        if d.length > 1e-9:
            q = Quaternion(Vector((0, 0, 1)).cross(d).normalized(), d.length / R) @ q
    if t > ts[-1]:
        c = min(1.0, (t - ts[-1]) / T_CAIDA)
        pos.z -= CAIDA * c * c
    return pos, q


def mueve_bolas(d, t):
    """Ubica y gira las bolas en el instante t (segundos desde el golpe)."""
    for clave, tabla in (('blanca', BLANCA), ('ocho', OCHO)):
        d[clave].location, d[clave].rotation_quaternion = _estado(tabla, t)


# ---------------------------------------------------------------- taco

def _malla_taco(nombre):
    ms = [mat('suela', '#1F5FD0', .8), mat('virola', '#F2EEDF', .25),
          mat('arce', '#E3B574', .25), mat('oro', '#D9A441', .25, 1),
          mat('mango', '#24100B', .2)]
    # (radio, distancia desde la punta, material del tramo)
    p = [(0, 0, 0), (.0042, .0008, 0), (.0062, .004, 0), (.0066, .012, 1), (.0068, .040, 2),
         (.0112, .80, 3), (.0114, .815, 4), (.0117, .828, 3), (.0119, .840, 4),
         (.0135, 1.09, 3), (.0137, 1.105, 2), (.0139, 1.14, 3), (.0141, 1.155, 4),
         (.0158, 1.40, 3), (.0159, 1.415, 4), (.0150, 1.44, 4), (.010, 1.449, 4), (0, 1.45, 4)]
    me = _torno(nombre, p, ms, 24)
    # del eje +z al eje -Y
    for v in me.vertices:
        x, y, z = v.co
        v.co = (x, -z, y)
    return me


def taco():
    """Taco con el origen en la punta y el eje hacia -Y local (1,45 m)."""
    return _obj('taco', _malla_taco('taco'))


# ---------------------------------------------------------------- bar

def _carpeta_s():
    for c in (os.environ.get('POOL_S'), os.getcwd(), os.path.dirname(os.path.dirname(sys.prefix))):
        if c and os.path.isfile(os.path.join(c, 'fuentes', 'Poppins-800.ttf')):
            return c
    raise FileNotFoundError('No encuentro fuentes/Poppins-800.ttf (definir POOL_S)')


def _texto(txt, tam, loc, m, fuente, padre, rz=0, grosor=.0035, ext=.012):
    c = bpy.data.curves.new(txt, 'FONT')
    c.body, c.font, c.size = txt, fuente, tam
    c.align_x, c.align_y = 'CENTER', 'CENTER'
    c.extrude, c.bevel_depth, c.bevel_resolution, c.resolution_u = ext, grosor, 1, 3
    c.materials.append(m)
    o = _obj(txt, c, loc, padre)
    o.rotation_euler = (math.radians(90), 0, rz)
    return o


def _tubo(pts, radio, m, padre, cerrado=False):
    c = bpy.data.curves.new('tubo', 'CURVE')
    c.dimensions, c.bevel_depth, c.bevel_resolution = '3D', radio, 2
    s = c.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts):
        p.co = (*q, 1)
    s.use_cyclic_u = cerrado
    c.materials.append(m)
    return _obj('tubo', c, padre=padre)


def _ladrillo():
    m = bpy.data.materials.get('ladrillo')
    if m:
        return m
    m = mat('ladrillo', '#4A2430', .85)
    nt = m.node_tree
    uv = nt.nodes.new('ShaderNodeTexCoord')
    b = nt.nodes.new('ShaderNodeTexBrick')
    for k, v in (('Color1', '#6A2B30'), ('Color2', '#46202E'), ('Mortar', '#1C121C')):
        b.inputs[k].default_value = (*_lineal(v), 1)
    b.inputs['Scale'].default_value = 1
    b.inputs['Brick Width'].default_value = .26
    b.inputs['Row Height'].default_value = .085
    b.inputs['Mortar Size'].default_value = .008
    nt.links.new(uv.outputs['UV'], b.inputs['Vector'])
    nt.links.new(b.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return m


def _pared(nombre, a, b, alto, m, padre):
    """Plano vertical de a a b (x, y) con UV en metros."""
    largo = math.dist(a, b)
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([(*a, 0), (*b, 0), (*b, alto), (*a, alto)], [], [(0, 1, 2, 3)])
    me.uv_layers.new(name='uv').data.foreach_set('uv', [0, 0, largo, 0, largo, alto, 0, alto])
    me.materials.append(m)
    return _obj(nombre, me, padre=padre)


def bar():
    """Local alrededor de la mesa. Devuelve el objeto vacío raíz."""
    raiz = _obj('bar', None)
    azar = random.Random(8)
    fuente = bpy.data.fonts.load(os.path.join(_carpeta_s(), 'fuentes', 'Poppins-800.ttf'),
                                 check_existing=True)
    madera = mat('madera_bar', '#3B1D12', .35)
    oscuro = mat('panel', '#1D1220', .5)
    moldura = mat('moldura', '#40221A', .35)
    laton = mat('laton', '#C98F35', .28, 1)
    plata = mat('plata', '#DDE2EC', .28, .75, '#8E97AE', .12)
    negro = mat('negro_mate', '#0B0B12', .45)
    naranja = mat('neon_naranja', '#F97316', .4, 0, '#FF7A00', .95)
    amarillo = mat('neon_amarillo', '#FBBF24', .4, 0, '#FBB016', 2.6)
    violeta = mat('neon_violeta', '#8B5CF6', .4, 0, '#7A45F5', 3.0)
    celeste = mat('neon_celeste', '#38BDF8', .4, 0, '#22B4F5', 2.6)

    # piso de tablas
    tablas = [mat(f'tabla{i}', c, .34) for i, c in
              enumerate(('#4A2716', '#5A3019', '#3E2013', '#65381E'))]
    _caja('base_piso', (5.6, 7.4, .02), (0, -.6, -.018), negro, padre=raiz)
    ancho = .18
    for i in range(int(5.6 / ancho)):
        x = -2.8 + ancho * (i + .5)
        y = -4.3 - azar.random()
        while y < 3.05:
            L = azar.uniform(.9, 1.8)
            y1 = min(3.05, y + L)
            y0 = max(-4.3, y)
            if y1 - y0 > .02:
                _caja('tabla', (ancho - .005, y1 - y0 - .005, .016), (x, (y0 + y1) / 2, -.008),
                      azar.choice(tablas), padre=raiz)
            y = y1

    # paredes: fondo de ladrillo, costados con ladrillo y zócalo de paneles
    lad = _ladrillo()
    _pared('pared_fondo', (-2.8, 3.0), (2.8, 3.0), 3.1, lad, raiz)
    _pared('pared_izq', (-2.8, -3.6), (-2.8, 3.0), 3.1, lad, raiz)
    _pared('pared_der', (2.8, 3.0), (2.8, -3.6), 3.1, lad, raiz)
    for s in (-1, 1):
        _caja('zocalo_lat', (.05, 6.6, 1.0), (s * 2.775, -.3, .5), oscuro, padre=raiz)
        _caja('cornisa', (.09, 6.6, .06), (s * 2.765, -.3, 1.03), moldura, .012, raiz)
        for k in range(10):
            _caja('cuarteron', (.02, .46, .64), (s * 2.745, -3.2 + k * .66, .52), moldura,
                  .01, raiz)

    # barra
    _caja('barra', (3.0, .42, 1.0), (-.45, 2.38, .50), oscuro, .01, raiz)
    _caja('tapa', (3.16, .54, .07), (-.45, 2.35, 1.035), madera, .02, raiz)
    for k in range(9):
        _caja('liston', (.20, .03, .78), (-1.77 + k * .33, 2.158, .52), moldura, .012, raiz)
    _tubo([(-1.95, 2.10, .17), (1.05, 2.10, .17)], .022, laton, raiz)
    _tubo([(-1.93, 2.155, .975), (1.03, 2.155, .975)], .011, naranja, raiz)

    # taburetes a los costados (no tapan el centro)
    asiento = _torno('asiento', [(0, .72), (.15, .72), (.17, .745), (.16, .785), (0, .795)],
                     [mat('cuero_rojo', '#8E1F24', .35)], 20)
    cano = _torno('cano', [(0, 0), (.17, 0), (.16, .02), (.03, .05), (.028, .72), (0, .72)],
                  [plata], 16)
    for x in (-1.75, -1.15, .62):
        _obj('asiento', asiento, (x, 1.93, 0), raiz)
        _obj('cano', cano, (x, 1.93, 0), raiz)

    # estantes retroiluminados
    luz_est = mat('retro', '#3A1B52', .6, 0, '#6B2A8A', .75)
    _caja('mueble', (2.82, .04, 1.02), (-.45, 2.975, 1.55), moldura, .01, raiz)
    _caja('retro', (2.68, .02, .90), (-.45, 2.955, 1.55), luz_est, padre=raiz)
    for x in (-1.83, -.90, 0.0, .93):
        _caja('parante', (.05, .2, 1.0), (x, 2.87, 1.55), madera, .008, raiz)
    for z in (1.12, 1.55):
        _caja('estante', (2.82, .22, .035), (-.45, 2.86, z), madera, .006, raiz)
        _tubo([(-1.80, 2.748, z - .008), (.90, 2.748, z - .008)], .006, amarillo, raiz)

    colores = ('#F97316', '#22C55E', '#38BDF8', '#FBBF24', '#EF4444', '#A855F7', '#EC4899')
    etiqueta = mat('etiqueta', '#FFF4E6', .5)
    formas = [
        [(0, 0, 0), (.036, 0, 0), (.038, .05, 1), (.038, .12, 0), (.037, .17, 0), (.014, .21, 0),
         (.013, .265, 2), (.016, .29, 2), (0, .29, 2)],
        [(0, 0, 0), (.046, 0, 0), (.048, .045, 1), (.048, .10, 0), (.046, .14, 0), (.016, .165, 0),
         (.015, .215, 2), (.019, .24, 2), (0, .24, 2)],
        [(0, 0, 0), (.030, 0, 0), (.032, .06, 1), (.032, .14, 0), (.026, .21, 0), (.011, .26, 0),
         (.010, .31, 2), (.013, .33, 2), (0, .33, 2)]]
    botellas = []
    for i, c in enumerate(colores):
        vidrio = mat(f'botella{i}', c, .12, 0, c, .75)
        botellas.append(_torno(f'botella{i}', formas[i % 3], [vidrio, etiqueta, laton], 12))
    for z in (1.138, 1.568):
        x = -1.75
        while x < .86:
            if min(abs(x + .90), abs(x)) > .07:
                o = _obj('botella', azar.choice(botellas), (x, 2.84 + azar.uniform(-.02, .02), z),
                         raiz)
                o.scale = (1, 1, azar.uniform(.92, 1.08))
            x += azar.uniform(.11, .14)
    vaso = _torno('vaso', [(0, 0), (.032, 0), (.040, .10), (.034, .10), (.028, .012), (0, .012)],
                  [mat('vaso', '#BFE6F5', .05, .6)], 14)
    for x in (-1.35, -1.22, .15, .5):
        _obj('vaso', vaso, (x, 2.33, 1.07), raiz)

    # carteles de neón sobre chapa oscura
    _texto('REZONA', .43, (-.10, 2.93, 2.57), naranja, fuente, raiz)
    _texto('VOICE ROOM', .225, (-.10, 2.93, 2.23), mat('neon_ambar', '#FB8C1E', .4, 0,
                                                        '#FF9500', .95), fuente, raiz)
    for esc, m in ((1.0, naranja), (.955, violeta)):
        pts = [(x - .10, 2.95, z + 2.42) for x, z in _redondeado(1.02 * esc, .39 - 1.02 * (1 - esc),
                                                                 .12)]
        _tubo(pts, .010, m, raiz, True)

    # rocola
    rx, ry = 1.78, 2.72
    cuerpo = [(-.36, 0), (.36, 0), (.36, 1.02)] + \
             [(.36 * math.cos(a), 1.02 + .36 * math.sin(a))
              for a in (math.pi * i / 16 for i in range(1, 16))] + [(-.36, 1.02)]
    o = _prisma('rocola', cuerpo, -.17, .17, mat('rocola', '#7C2D12', .22), .02,
                (rx, ry, .005), raiz)
    o.rotation_euler.x = math.radians(90)
    frente = ry - .19
    for rad, m in ((.32, naranja), (.265, amarillo), (.21, violeta)):
        pts = [(rx - rad, frente, .10)] + \
              [(rx + rad * math.cos(a), frente, 1.02 + rad * math.sin(a))
               for a in (math.pi * (1 - i / 16) for i in range(17))] + [(rx + rad, frente, .10)]
        _tubo(pts, .017, m, raiz)
    _caja('visor', (.32, .02, .20), (rx, frente + .01, 1.02),
          mat('visor', '#FFE7B0', .3, 0, '#FFC766', 1.6), .005, raiz)
    _caja('rejilla', (.34, .02, .46), (rx, frente + .01, .43), negro, .01, raiz)
    for k in range(5):
        _caja('barrote', (.026, .02, .44), (rx - .12 + .06 * k, frente, .43), laton, .005, raiz)
    for k in range(6):
        _caja('tecla', (.032, .025, .04), (rx - .125 + .05 * k, frente, .80), celeste, .004, raiz)

    # arcade contra la pared derecha
    ax, ay = 2.50, 1.25
    perfil = [(-.28, 0), (.28, 0), (.28, 1.75), (-.18, 1.75), (-.24, 1.55), (-.12, 1.42),
              (-.20, 1.00), (-.34, .93), (-.28, .80)]
    n = len(perfil)
    v = [(ax + x, ay + s, z) for s in (-.32, .32) for x, z in perfil]
    f = [tuple(range(n)), tuple(range(n, 2 * n))] + \
        [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    _obj('arcade', _malla('arcade', v, f, [mat('arcade', '#2A1650', .35)]), padre=raiz)
    for s in (-.325, .325):
        _tubo([(ax + x, ay + s, z) for x, z in perfil], .012, celeste, raiz)
    p = _caja('pantalla', (.015, .50, .36), (ax - .165, ay, 1.21),
              mat('pantalla', '#123A70', .2, 0, '#1C62C9', 1.3), padre=raiz)
    p.rotation_euler.y = math.radians(11)
    _caja('marquesina', (.015, .56, .15), (ax - .217, ay, 1.65), amarillo, padre=raiz)
    for k, m in enumerate((naranja, celeste, violeta)):
        _caja('boton', (.04, .04, .02), (ax - .27, ay - .03 + .09 * k, .955), m, .008, raiz)

    # taquera contra la pared izquierda
    tx, ty = -2.72, .9
    _caja('tablero', (.04, .80, 1.45), (tx - .03, ty, .95), madera, .012, raiz)
    for z in (.30, 1.35):
        _caja('soporte', (.12, .80, .07), (tx + .03, ty, z), moldura, .012, raiz)
    mt = _malla_taco('taco_rack')
    for k in range(6):
        o = _obj('taco_rack', mt, (tx + .055, ty - .30 + .12 * k, 1.70), raiz)
        o.rotation_euler.x = math.radians(90)      # punta arriba

    # cuadros y aro de neón con la 8 en las paredes laterales
    for s, y, m in ((-1, 2.2, celeste), (1, -.3, naranja), (-1, -.7, violeta)):
        pts = [(s * 2.77, y + a, 1.78 + b) for a, b in _redondeado(.30, .38, .06)]
        _tubo(pts, .012, m, raiz, True)
        _caja('lamina', (.02, .50, .66), (s * 2.79, y, 1.78), negro, padre=raiz)
        for rad in (.17, .075):
            _tubo([(s * 2.765, y + rad * math.cos(a), 1.78 + rad * math.sin(a))
                   for a in (2 * math.pi * i / 24 for i in range(24))], .01, m, raiz, True)

    # lámparas colgantes sobre la mesa
    chapa = mat('pantalla_lampara', '#C2510F', .22, .35, '#7C2D12', .25)
    dentro = mat('lampara_dentro', '#FFD79A', .5, 0, '#FFB557', 2.2)
    foco = mat('foco', '#FFF1D0', .5, 0, '#FFE2AE', 6)
    campana = _torno('campana', [(.20, 1.86, 2), (.214, 1.875, 0), (.17, 1.955, 0),
                                 (.09, 2.01, 0), (.035, 2.025, 2), (.03, 2.07, 2), (0, 2.07, 2)],
                     [chapa, dentro, laton], 32)
    interior = _torno('interior', [(.199, 1.862), (.165, 1.945), (.08, 2.0), (0, 2.01)],
                      [dentro], 32)
    bombilla = _torno('bombilla', [(0, 1.89), (.035, 1.905), (.045, 1.94), (.03, 1.975),
                                   (0, 1.985)], [foco], 16)
    aro = [(.214 * math.cos(a), .214 * math.sin(a), 1.874)
           for a in (2 * math.pi * i / 32 for i in range(32))]
    for y in (-.55, .55):
        _tubo([(x, y + b, z) for x, b, z in aro], .007, amarillo, raiz, True)
        for me in (campana, interior, bombilla):
            _obj(me.name, me, (0, y, 0), raiz)
        _tubo([(0, y, 2.06), (0, y, 3.05)], .007, negro, raiz)
    return raiz


# ---------------------------------------------------------------- luces y armado

def _luz(nombre, loc, hacia, color, energia, tam, forma='DISK', tam_y=None):
    d = bpy.data.lights.new(nombre, 'AREA')
    d.color, d.energy, d.shape, d.size = _lineal(color), energia, forma, tam
    if tam_y:
        d.size_y = tam_y
    o = _obj(nombre, d, loc)
    o.rotation_euler = (Vector(hacia) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
    return o


def luces():
    """5 luces, mundo y manejo de color. Devuelve un dict."""
    s = bpy.context.scene
    w = s.world or bpy.data.worlds.new('noche')
    s.world = w
    w.use_nodes = True
    f = w.node_tree.nodes['Background']
    f.inputs['Color'].default_value = (*_lineal('#221A48'), 1)
    f.inputs['Strength'].default_value = .9
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.view_settings.look = 'None'
    s.view_settings.exposure = .15
    return {
        'lampara_a': _luz('lampara_a', (0, -.55, 1.85), (0, -.55, 0), '#FFD9AC', 24, .30),
        'lampara_b': _luz('lampara_b', (0, .55, 1.85), (0, .55, 0), '#FFD9AC', 24, .30),
        'relleno': _luz('relleno', (-2.2, -2.3, 2.5), (0, 0, .8), '#8C92FF', 60, 2.0),
        'contra': _luz('contra', (2.2, 1.9, 2.0), (0, -.1, .85), '#FF7A1A', 48, .7),
        'fondo': _luz('fondo', (-.3, 1.5, 2.85), (-.1, 3.0, 1.2), '#C86BFF', 22, 1.6,
                      'RECTANGLE', .3),
    }


def todo():
    """Arma la escena completa. Devuelve {'mesa','bar','blanca','ocho','taco','luces'}."""
    d = {'mesa': mesa(), 'bar': bar()}
    d.update(bolas())
    d['taco'] = taco()
    d['luces'] = luces()
    return d


# ---------------------------------------------------------------- vistas de prueba

def _pruebas(vistas=None, ancho=360, alto=640):
    import time
    bpy.ops.wm.read_factory_settings(use_empty=True)
    d = todo()
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device, c.samples, c.max_bounces = 'CPU', 12, 4
    c.use_adaptive_sampling, c.adaptive_threshold = True, .05
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    s.render.threads_mode, s.render.threads = 'FIXED', 2
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y = ancho, alto
    cam = _obj('camara', bpy.data.cameras.new('camara'))
    s.camera = cam
    dg = bpy.context.evaluated_depsgraph_get()
    total = 0
    for i in dg.object_instances:
        if i.object.type in {'MESH', 'CURVE', 'FONT'}:
            me = i.object.to_mesh()
            total += len(me.polygons)
            i.object.to_mesh_clear()
    print('caras', total, flush=True)
    salida = os.path.join(_carpeta_s(), 'out')
    os.makedirs(salida, exist_ok=True)
    # nombre: (posición, mira, focal mm, t de las bolas)
    todas = {
        'jugador': ((-.95, -2.55, 1.95), (.04, .1, .98), 30, 0),
        'tronera': ((.10, .62, 1.04), (.57, 1.13, .80), 40, .47),
        'general': ((1.75, -3.15, 2.25), (-.1, .35, .95), 30, 0),
    }
    # el taco apunta del jugador a la blanca
    dire = Vector((.59, .81, -.09)).normalized()
    punta = Vector((-.393, -1.068, PANO_Z + R)) - dire * (R + .02)
    d['taco'].location = punta
    d['taco'].rotation_euler = dire.to_track_quat('Y', 'Z').to_euler()
    for n, (pos, mira, f, t) in todas.items():
        if vistas and n not in vistas:
            continue
        mueve_bolas(d, t)
        d['taco'].hide_render = t > 0
        cam.location = pos
        cam.rotation_euler = (Vector(mira) - Vector(pos)).to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens, cam.data.sensor_fit, cam.data.clip_start = f, 'VERTICAL', .02
        cam.data.sensor_height = 36
        s.render.filepath = os.path.join(salida, f'bar_{n}.png')
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(n, '%.1f s' % (time.time() - t0), flush=True)


if __name__ == '__main__':
    _pruebas(sys.argv[1:] or None)
