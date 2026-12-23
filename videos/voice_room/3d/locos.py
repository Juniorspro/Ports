"""Videos 4 a 7 (cuchillo, dominó, Gary y «una más»): sólo los momentos fuertes van en 3D.  uso: python locos.py CARPETA PLANO [--hoja N | --solo 0,10 | --ini a --fin b] [--hilos n] [--esc k]"""
from base3d import *
from base3d import _p
import bmesh
import oeste
from papel import Gato, agarra, EPICO, MIEDO, BAILA1, BAILA2
UNO, UNO2, GANO, PORQUE, SUSTO2 = (getattr(oeste, k) for k in ('UNO', 'UNO2', 'GANO', 'PORQUE', 'SUSTO2')); 
def mat(n, *a, **k):                                             # lo que brilla se ve, pero no se muestrea como lámpara (si no, cada rayo del fondo es una luz)
    m_ = bar.mat(n, *a, **k); m_.cycles.emission_sampling = 'NONE'; return m_
CIELOS = dict(K=[(-1, '#1C0712'), (0, '#5A1230'), (.25, '#A3263B'), (.6, '#F0603A'), (1, '#FFB347')], M=[(-1, '#053B3F'), (0, '#0B7C78'), (.22, '#13B79A'), (.55, '#FFC24D'), (1, '#FF7A3D')], G=[(-1, '#7A3B12'), (0, '#D98A3D'), (.3, '#FFC977'), (1, '#FFE9BF')], N=[(-1, '#0B0620'), (0, '#24105A'), (.3, '#4A28B4'), (1, '#120A30')], X=[(-1, '#05030C'), (0, '#0A0620'), (.4, '#1B0D45'), (1, '#05030C')], F=[(-1, '#0E1420'), (0, '#2A3550'), (.3, '#4C5C80'), (1, '#1A2338')])

class Escena(Mundo):
    def __init__(e, S, k): super().__init__(S, k); e.fuente = bpy.data.fonts.load(S + '/fuentes/Poppins-900.ttf')
    def cie(e, k, f=.85): e.cielo(CIELOS[k], f)
    def vacio(e, n='v', padre=None): o = bpy.data.objects.new(n, None); e.s.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; o.parent = padre; return o
    def hijo(e, o, padre, loc=None, rot=None):
        if o.name not in e.s.collection.objects and not o.users_collection: e.s.collection.objects.link(o)
        o.parent = padre
        if loc is not None: o.location = loc
        if rot is not None: o.rotation_mode = 'XYZ'; o.rotation_euler = [math.radians(a) for a in rot]
        return o
    def bola(e, r, m, loc=(0, 0, 0), padre=None, seg=32):
        k = f'esf{seg}'; me = bpy.data.meshes.get(k)
        if not me: bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1); me = bpy.data.meshes.new(k); bm.to_mesh(me); me.materials.append(None); [setattr(f, 'use_smooth', True) for f in me.polygons]
        o = bpy.data.objects.new('bola', me); e.s.collection.objects.link(o); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m; o.scale = r if isinstance(r, tuple) else (r,) * 3; o.location = loc; o.parent = padre; return o
    def tubo(e, pts, r, m, padre=None):
        cu = bpy.data.curves.new('tubo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = True; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for p, v in zip(sp.points, pts): p.co = (*v, 1)
        cu.materials.append(m); o = bpy.data.objects.new('tubo', cu); e.s.collection.objects.link(o); o.parent = padre; return o
    def texto(e, s, tam, m, padre, loc, rot=(90, 0, 0), ext=.006): o = bar._texto(s, tam, loc, m, e.fuente, padre, 0, tam * .012, ext); o.rotation_euler = [math.radians(a) for a in rot]; return o
    def piso(e, col, z=0, rough=.9, t=30): return bar._caja('piso', (t, t, .02), (0, 0, z - .01), mat('piso' + col, col, rough))
    def luces(e, x=0, z=1.3, k=1., c1='#FFF1E2', c2='#FF6FB5', c3='#7FD0FF'): bar._luz('f', (x - 1.4, -3.0, 2.8), (x, 0, z), c1, 190 * k, 1.1); bar._luz('l', (x - 1.8, 1.4, 2.4), (x, 0, z), c2, 140 * k, .7); bar._luz('r', (x + 1.9, 1.2, 2.3), (x, 0, z), c3, 130 * k, .7)
    def rayos(e, y=4.2, z=1.4, c1='#C22B46', c2='#7E1636', n=22, R=9):  # sol de circo detrás
        for i in range(n): a, b = i / n * math.tau, (i + 1) / n * math.tau; me = bpy.data.meshes.new('rayo'); me.from_pydata([(0, y, z), (R * math.cos(a), y, z + R * math.sin(a)), (R * math.cos(b), y, z + R * math.sin(b))], [], [(0, 1, 2)]); c = c1 if i % 2 else c2; me.materials.append(mat('ray' + c, c, 1, 0, c, .55)); o = bpy.data.objects.new('rayo', me); e.s.collection.objects.link(o); o.visible_shadow = False
    def estrellas(e, n=150, sem=5, y=9., R=9.):
        random.seed(sem); m_ = mat('estrella', '#FFFFFF', .5, 0, '#FFFFFF', 4.)
        for _ in range(n): r = random.choice((.012, .018, .03)); e.bola(r, m_, (random.uniform(-R * .6, R * .6), y + random.uniform(0, 3), random.uniform(-R, R)), seg=8)
    # ── objetos ──
    def cuchillo(e, k=1.):                                       # punta hacia +Y
        o = e.vacio('cuchillo'); ac, or_, ro, cr = mat('acero', '#DCE7F5', .16, .9), mat('oro', '#FFC53D', .25, .8), mat('mango', '#C2203A', .5), mat('hilo', '#FFD9A0', .7)
        P = [(0, .36), (.022, .315), (.040, .23), (.036, .0), (-.030, .0), (-.036, .20), (-.022, .31)]; e.hijo(bar._prisma('hoja', P, -.006, .006, ac, .004), o); e.hijo(bar._caja('guarda', (.13, .030, .036), (0, -.012, 0), or_, .008), o)
        e.tubo([(0, -.02, 0), (0, -.17, 0)], .021, ro, o); [e.tubo([(-.016, y, .012), (.016, y + .012, .012)], .0045, cr, o) for y in (-.05, -.08, -.11, -.14)]; e.bola(.027, or_, (0, -.185, 0), o, 16); o.scale = (k,) * 3; return o
    def diana(e, R=1., centro=(0, 2.4, 1.5)):                    # la ruleta del juego, de frente a −Y
        o = e.vacio('diana'); o.location = centro; w = e.vacio('rueda', o); P = [10, 30, 20, 10, 50, 20, 10, 30, 10, 20, 50, 10]; C = {10: '#E74542', 20: '#FF9948', 30: '#48DAD2', 50: '#FFC53D'}; n = 48
        disc = lambda r, z0, z1, m_, b=0: e.hijo(bar._prisma('disco', [(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau)) for i in range(n)], z0, z1, m_, b), w)
        disc(1.16 * R, -.10, .0, mat('aro', '#8A4A20', .6), .02); disc(1.13 * R, -.02, .02, mat('aro2', '#D99A4C', .5), .01); disc(1.02 * R, .0, .028, mat('aro3', '#4A1820', .6))
        for i, v in enumerate(P):
            a0 = math.pi / 2 - i * math.tau / 12; L = [(0, 0)] + [(R * math.cos(a0 - math.pi / 12 + q * math.pi / 30 * .985 + .004), R * math.sin(a0 - math.pi / 12 + q * math.pi / 30 * .985 + .004)) for q in range(6)]; e.hijo(bar._prisma('gajo', L, .02, .045, mat('g%d' % v, C[v], .45, 0, C[v], .12), .003), w)
            e.texto(str(v), .19 * R, mat('num' + ('b' if v == 10 else 'n'), '#FFFFFF' if v == 10 else '#2A0D18', .5), w, (.76 * R * math.cos(a0), .76 * R * math.sin(a0), .05), (0, 0, math.degrees(a0) - 90))
        for i in range(12): a = i * math.tau / 12 + math.pi / 12; e.bola(.030 * R, mat('oro', '#FFC53D', .25, .8), (1.08 * R * math.cos(a), 1.08 * R * math.sin(a), .03), w, 16)
        disc(.40 * R, .03, .07, mat('aro3', '#4A1820', .6), .008); disc(.33 * R, .05, .085, mat('cen', '#C54C28', .5), .008); S = [(((.27 if i % 2 == 0 else .12) * R) * math.cos(math.pi / 2 + i * math.pi / 5), ((.27 if i % 2 == 0 else .12) * R) * math.sin(math.pi / 2 + i * math.pi / 5)) for i in range(10)]; e.hijo(bar._prisma('astro', S, .07, .11, mat('oro', '#FFC53D', .25, .8), .008), w)
        w.rotation_mode = 'XYZ'; o.rotation_mode = 'XYZ'; o.rotation_euler = (math.pi / 2, 0, 0); return o, w
    def ficha(e, a, b, k=1.):                                    # ficha de dominó: frente +Z, larga en Y (.10 × .20 × .032)
        o = e.vacio('ficha'); hu = mat('hueso', '#FFF6E4', .3); e.hijo(bar._caja('f', (.10, .20, .032), (0, 0, 0), hu, .010), o); e.hijo(bar._caja('r', (.080, .005, .004), (0, 0, .0155), mat('raya', '#C8B297', .6)), o); D = {0: [], 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}; C = {1: '#ED5651', 2: '#0B9C9A', 3: '#4664C5', 4: '#E48121', 5: '#BD4AA5', 6: '#12304D'}
        for v, cy in ((a, .05), (b, -.05)):
            for q in D[v]: e.bola((.0092, .0092, .004), mat('pto%d' % v, C[v], .35), (.026 * (q % 3 - 1), cy + .026 * (q // 3 - 1), .0155), o, 16)
        o.scale = (k,) * 3; return o
    def tierra(e, r=1., partida=False):
        m_ = bpy.data.materials.get('tierra')
        if not m_:
            m_ = bpy.data.materials.new('tierra'); m_.use_nodes = True; t = m_.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .55; g, nz, cr = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeValToRGB'); nz.inputs['Scale'].default_value = 1.7; nz.inputs['Detail'].default_value = 3.; cr.color_ramp.interpolation = 'CONSTANT'; E_ = cr.color_ramp.elements; E_[0].color = (*bar._lineal('#1C7BF2'), 1); E_[1].position = .53; E_[1].color = (*bar._lineal('#35C46A'), 1); x = E_.new(.64); x.color = (*bar._lineal('#F2D08A'), 1); x = E_.new(.70); x.color = (*bar._lineal('#FFFFFF'), 1); x = E_.new(.49); x.color = (*bar._lineal('#5DB4FF'), 1)
            t.links.new(g.outputs['Object'], nz.inputs['Vector']); t.links.new(nz.outputs[0], cr.inputs[0]); t.links.new(cr.outputs[0], b.inputs['Base Color']); t.links.new(cr.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .18
        raiz = e.vacio('tierra'); H = []
        for s_ in ((1, -1) if partida else (0,)):
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1)
            if s_:
                q = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(s_, 0, 0), clear_inner=True); bor = [x for x in q['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]; f = bmesh.ops.contextual_create(bm, geom=bor)['faces']; [setattr(x, 'material_index', 1) for x in f]; random.seed(3); [setattr(v.co, 'x', v.co.x + s_ * .10 * math.sin(v.co.z * 17 + 1) * (1 if abs(v.co.x) < .02 else 0) * s_) for v in bm.verts]
            me = bpy.data.meshes.new('tierra'); bm.to_mesh(me); me.materials.append(m_); me.materials.append(mat('lava', '#FF5A10', .8, 0, '#FF5208', .75)); [setattr(f, 'use_smooth', f.material_index == 0) for f in me.polygons]; o = bpy.data.objects.new('media', me); e.s.collection.objects.link(o); o.parent = raiz; o.rotation_mode = 'XYZ'; H.append(o)
        raiz.scale = (r,) * 3; return raiz, H
    def telefono(e, col='#7C4DFF'): o = e.vacio('tel'); e.hijo(bar._caja('t', (.082, .165, .010), (0, 0, 0), mat('tel', '#15131F', .3), .006), o); e.hijo(bar._caja('p', (.072, .150, .002), (0, 0, .006), mat('pant' + col, col, .4, 0, col, 2.2)), o); return o
    def bigote(e, o, col='#F4F1EA'):                             # bigotón: dos lóbulos hacia −Y
        for s_ in (1, -1): e.bola((.036, .020, .019), mat('pelo' + col, col, .9), (s_ * .021, 0, 0), o, 20).rotation_euler = (0, math.radians(s_ * 18), 0); e.bola((.026, .014, .012), mat('pelo' + col, col, .9), (s_ * .054, .006, -.006), o, 16).rotation_euler = (0, math.radians(-s_ * 20), 0)
        return o

class Canica:
    """Bolita de Jackaroo con cara. Mira hacia −Y; radio 1 (se escala con r)."""
    def __init__(g, e, col='#F02D3A', r=.5, esposa=False):
        g.e, g.r = e, r; o = g.raiz = e.vacio('canica'); m_ = mat('vid' + col, col, .10, 0, col, .10); m_.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 1.; e.bola(1., m_, (0, 0, 0), o, 48); bl, ne = mat('ojo_b', '#FFFFFF', .25), mat('ojo_n', '#17131F', .15); g.O = []
        for s_ in (1, -1):
            c = e.vacio('ojo', o); c.location = (s_ * .33, -.80, .22); e.bola((.27, .15, .31), bl, (0, 0, 0), c, 24); p = e.vacio('pup', c); p.location = (0, -.13, 0); e.bola((.135, .05, .155), ne, (0, 0, 0), p, 20); e.bola((.045, .02, .05), bl, (-.04, -.045, .06), p, 12); lu = e.bola((.03, .02, .03), bl, (.045, -.045, -.05), p, 12); ce = e.tubo([(-.17, 0, 0), (0, -.02, .05), (.17, 0, 0)], .038, ne, o); ce.location = (s_ * .34, -.86, .66); g.O.append((c, p, ce, s_))
            e.bola((.12, .05, .07), mat('rubor', '#FF8FB0', .8), (s_ * .60, -.76, -.16), o, 16)
            if esposa: [e.tubo([(0, 0, 0), (s_ * a, -.05, .13)], .020, ne, c).__setattr__('location', (s_ * b, -.06, h)) for a, b, h in ((.02, .06, .28), (.07, .15, .24), (.12, .22, .17))]
        g.son = e.tubo([(x, -.02 * (1 - (x / .24) ** 2), .13 * (x / .24) ** 2) for x in [i * .04 - .24 for i in range(13)]], .036, ne, o); g.son.location = (0, -.965, -.30); g.tri = e.tubo([(x, 0, -.12 * (x / .22) ** 2) for x in [i * .04 - .20 for i in range(11)]], .036, ne, o); g.tri.location = (0, -.955, -.22); g.bo = e.vacio('boca', o); g.bo.location = (0, -.90, -.34); e.bola((.22, .10, .24), ne, (0, 0, 0), g.bo, 24); e.bola((.13, .06, .09), mat('leng', '#FF5C7A', .5), (0, -.06, -.12), g.bo, 16)
        if esposa: ro = mat('mono', '#FF5CA8', .4); [e.bola((.19, .10, .15), ro, (s_ * .17, -.25, 1.03), o, 16) for s_ in (1, -1)]; e.bola(.08, ro, (0, -.28, 1.03), o, 12)
        g.lag = [e.bola((.06, .05, .09), mat('lagr', '#7FD4FF', .1, 0, '#7FD4FF', .4), (s_ * .42, -.98, -.02), o, 16) for s_ in (1, -1)]
    def pose(g, x=0, y=0, z=None, giro=0., rueda=(0, 0), aplasta=1., feliz=1., boca=0., ojos=1., mira=(0, 0), pena=0., llora=None):
        r, a = g.r, 1 / math.sqrt(aplasta); o = g.raiz; o.location = (x, y, r * aplasta if z is None else z); o.scale = (r * a, r * a, r * aplasta); o.rotation_quaternion = (Matrix.Rotation(giro, 3, 'Z') @ Matrix.Rotation(rueda[1], 3, 'Y') @ Matrix.Rotation(rueda[0], 3, 'X')).to_quaternion(); q = lambda v: max(v, .001)
        for c, p, ce, s_ in g.O: c.scale = (ojos, 1, ojos); p.location = (mira[0] * .12, -.13, mira[1] * .13); ce.rotation_mode = 'XYZ'; ce.rotation_euler = (0, math.radians(s_ * 20 * pena), 0); ce.location.z = .66 + .10 * (ojos - 1)
        ab = clamp(boca); g.son.scale = (q(feliz * (1 - 2 * ab)),) * 3 if feliz > 0 else (.001,) * 3; g.tri.scale = (q(-feliz * (1 - 2 * ab)),) * 3 if feliz < 0 else (.001,) * 3; g.bo.scale = (q(ab), q(ab), q(ab))
        for i, l in enumerate(g.lag): u = None if llora is None else (llora * 1.3 + i * .45) % 1; l.scale = (.001,) * 3 if u is None else (.06, .05, .09); l.location.z = .02 - .62 * (u or 0); l.location.y = -.98 + .16 * (u or 0) ** 2

def lleva(o, d, S, ang=0., corre=.085, baja=.030, medio=.095):    # objeto largo (eje +Y) en el puño
    M = d['A']['mano.' + S]; R = M.to_3x3().normalized(); ej = Matrix.Rotation(math.radians(ang), 3, R.col[2]) @ R.col[0]; o.rotation_quaternion = marco3(ej, -R.col[1]).to_quaternion(); o.location = M.translation + R.col[1] * corre - R.col[2] * baja + ej * medio * o.scale[0]
def en_pata(o, d, S, ang=0., corre=0.): en_garra(o, d, S, .16, ang, corre)
def alfa(e, alto=.45): e.alfa = 1; r = e.s.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, alto
def cam_cierre(e): e.cam((0, -8, 1.1), (0, 0, 1.1), 36 * 8 / 5.45); e.c.data.shift_y = (2.60 - 1.1) / 5.45

# ------------------------------------------------------------------ poses de Max
FILO = _p((0, .05, .84), m(.13, -.40, 1.36, (-.30, -1, .05), (1, -.30, 0), (1, .2, -.8), PUNO), m(-.42, .02, 1.06, (-.3, -.5, -.6), (-.9, .1, .1), (-1, .6, .1), ABIERTA), pies(.30, .5), inclina=6, cabeza=5, mira=(0, -3, 1.45))
CARGA = _p((-.06, .10, .80), m(.44, .16, 1.62, (.25, .35, .9), (.8, -.5, .2), (1, .5, -.3), PUNO), m(-.30, -.46, 1.36, (.10, -1, .15), (-.8, 0, .6), (-1, .2, -.6), APUNTA), pies(.34, .7), inclina=-8, ladea=6, mira=(0, -3, 1.5))
ARRI = _p((0, .06, .86), m(.20, -.02, 2.00, (-.10, -.25, 1), (.2, 1, .2), (1, .3, -.3), ABIERTA), m(-.42, -.16, 1.10, (-.35, -.7, .3), (-.5, .2, .85), (-1, .4, -.2), ABIERTA), pies(.30, .5), inclina=-12, cabeza=-4, mira=(0, -2.4, 2.1))
PUM = _p((.03, -.06, .74), m(.10, -.66, .985, (-.05, -1, -.05), (.05, 0, 1), (1, .2, .3), ABIERTA), m(-.44, -.30, 1.08, (-.5, -.7, .2), (-.3, .3, .9), (-1, .4, -.1), ABIERTA), pies(.34, .5), inclina=34, cabeza=-22, mira=(0, -3, 1.25))
ORGULLO = _p((0, .05, .83), m(.30, .02, 1.02, (-.7, -.2, -.5), (.5, .6, .5), (1, .6, .1), PUNO), m(-.30, .02, 1.02, (.7, -.2, -.5), (-.5, .6, .5), (-1, .6, .1), PUNO), pies(.26, .5), inclina=-9, cabeza=-7, mira=(0, -3, 1.75))
LUTO = _p((0, .05, .82), m(.07, -.30, .98, (-.8, -.3, -.5), (.2, -.9, .3), (1, .3, -.4), PUNO), m(-.07, -.30, 1.0, (.8, -.3, -.5), (-.2, -.9, .3), (-1, .3, -.4), PUNO), pies(.16, .3), inclina=10, cabeza=24, mira=(0, -1.2, .7))
CELU = _p((0, .04, .82), m(.08, -.42, 1.08, (-.15, -.55, .80), (.1, .80, .55), (1, .1, -.9), PINZA), m(-.10, -.42, 1.06, (.15, -.55, .80), (-.1, .80, .55), (-1, .1, -.9), PINZA), pies(.24, .4), inclina=10, cabeza=14, mira=(0, -1.0, 1.15))

# ------------------------------------------------------------------ video 4: el cuchillo
BK = 60 / 140.
def K1(e):                                                       # «He needed ONE gold.»: héroe de circo
    e.cie('K', .55); e.el(); c = e.cuchillo(1.25); e.rayos(); e.piso('#5A1028'); bar._luz('f', (-1.0, -2.4, 2.3), (0, 0, 1.5), '#FFE6C8', 95, .7); bar._luz('l', (-1.7, 1.2, 2.4), (0, 0, 1.5), '#FF3B5C', 190, .6); bar._luz('r', (1.7, 1.2, 2.3), (0, 0, 1.4), '#FFB347', 170, .6)
    def f(t, i):
        s = dict(FILO); s['mira'] = (0, -3, 1.45 + .006 * ruido(t * 9)); persona.posa(e.p, coloca(s, V(0, 0, 0), math.radians(10 - 8 * t))); persona.boca(e.p, 0, 1); lleva(c, e.p, 'L', 0); k = ss(t / 1.3); b = V(*e.p['A']['cabeza'].translation) + Z * .08; e.cam(V(-.35, -2.6, 1.05).lerp(V(.10, -1.25, 1.42), k), V(.03, 0, 1.42).lerp(b, k * .8), 40, math.radians(-9 + 12 * k))
    return f
def K2(e):                                                       # 360 no scope: gira como trompo y tira
    e.cie('K', .55); e.el(); c = e.cuchillo(1.25); e.rayos(c1='#FFB347', c2='#F0603A'); e.piso('#7E1636'); e.luces(0, 1.3, .9, c2='#FF3B5C', c3='#FFB347')
    def f(t, i):
        g = clamp((t - .06) / .70); yaw = -math.tau * 4 * (g * g * (3 - 2 * g)); s = A.mezcla(FILO, CARGA, ss(t / .12)) if t < .80 else A.mezcla(CARGA, FILO, rebote((t - .80) / .14)); est = 1 + .30 * math.sin(math.pi * g); persona.posa(e.p, coloca(s, V(0, 0, 0), yaw, .22 * math.sin(math.pi * g))); persona.boca(e.p, .9 * (t > .8), 1.); lleva(c, e.p, 'L', 0)
        if t > .84: u = t - .84; c.location = V(.10, -.6 - 5.4 * u, 1.45 + .15 * u); c.rotation_quaternion = marco3((0, -1, .05), (math.sin(u * 60), 0, math.cos(u * 60))).to_quaternion()
        k = t / 1.29; im = math.exp(-max(t - .82, 0) * 9) * (t > .82); e.cam(V(.05, -3.7, .70) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .04 * im, V(0, 0, 1.20), 36 / est * (1 + .10 * im), math.radians(-6 + 12 * k + 22 * math.sin(math.pi * g)))
    return f
def K4(e):                                                       # «It's in SPACE!»: órbita y Rezo que pasa haciendo la T
    e.cie('X', .6); e.estrellas(); T_, _ = e.tierra(1.35); T_.location = (-.2, 1.5, .1); c = e.cuchillo(2.1); e.dino(0, 0, 0); r = e.r['raiz']; e.sol((-3, -4, 3), '#FFF4E0', 3.2, 2); bar._luz('b', (3, 2.5, 2), (0, 0, 0), '#7C4DFF', 500, 1.5)
    def f(t, i):
        k = t / 1.29; T_.rotation_quaternion = Matrix.Rotation(t * .5, 3, 'Z').to_quaternion(); a = -2.6 + 3.4 * k; p = V(1.75 * math.sin(a), -.4 - .9 * math.cos(a), .55 * math.sin(a * 1.1) + .2); d = V(math.cos(a), .5 * math.sin(a), .55 * math.cos(a)); c.location = p; c.rotation_quaternion = marco3(d, (math.sin(t * 22), -math.cos(t * 22), .2)).to_quaternion()
        pose_rezo(e.r, cab=(0, 0, 0), t=t, sonrisa=.6, ojos=1., I=mano_r(1, (.62, -.10, .78), (1, 0, 0), (0, 0, -1), (0, 1, -.2)), D=mano_r(-1, (-.62, -.10, .78), (-1, 0, 0), (0, 0, -1), (0, 1, -.2)), cI=5, cD=5); r.location = (2.3 - 4.2 * k, -1.6, -1.75 + .5 * k); r.rotation_euler = (.15, .5 - 1.1 * k, t * 11.); r.scale = (.80,) * 3
        e.cam(V(0, -6.2, .1), V(0, 0, 0), 48, math.radians(-10 + 20 * k))
    return f
def K5(e):                                                       # clava en el dorado
    e.cie('K', .6); o, w = e.diana(1., (0, 1.2, 1.5)); c = e.cuchillo(1.5); e.rayos(2.6, 1.5); bar._luz('f', (-1.6, -2.6, 3.0), (0, 1, 1.5), '#FFF1E2', 230, 1.); bar._luz('r', (2.2, -.8, 1.0), (0, 1, 1.5), '#FF7A5C', 90, .8); random.seed(6); C = [(bar._caja('conf', (.05, .08, .004), (0, 0, 0), mat('cf%d' % (i % 5), ('#FFC53D', '#48DAD2', '#FF5CA8', '#FFFFFF', '#7C4DFF')[i % 5], .5)), V(random.gauss(0, 1), random.uniform(-2.2, -.6), random.gauss(.6, 1)), random.uniform(3, 9), V(random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)).normalized()) for i in range(60)]; [setattr(x[0], 'rotation_mode', 'QUATERNION') for x in C]; TI = .20
    def f(t, i):
        w.rotation_euler = (0, 0, math.radians(120) + (-.9 * (TI - t) if t < TI else .06 * math.exp(-(t - TI) * 7) * math.sin((t - TI) * 40))); h = V(0, 1.10, 1.5 - .56)
        if t < TI: u = 1 - t / TI; c.location = h + V(.5, -4.2, -.5) * u; c.rotation_quaternion = marco3((-.1, 1, .1), (math.sin(t * 60), 0, math.cos(t * 60))).to_quaternion()
        else: v = math.exp(-(t - TI) * 9) * math.sin((t - TI) * 60) * .16; d_ = V(.10 + v, .62, .78).normalized(); c.location = h - d_ * .47; c.rotation_quaternion = marco3(d_, (.5, -.7, .4)).to_quaternion()
        for q, vv, ww, ej in C: u = max(t - TI, 0); q.location = h + vv * u * 1.6 + V(0, 0, -1.8 * u * u) if u else V(0, 9, -5); q.rotation_quaternion = Matrix.Rotation(ww * u + ww, 3, ej).to_quaternion()
        im = math.exp(-max(t - TI, 0) * 8) * (t > TI); k = t / 1.29; e.cam(V(1.15, -1.7, .45).lerp(V(.45, -1.9, .75), ss(k)) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .06 * im, V(0, 1.1, 1.14), 34 * (1 + .10 * im), math.radians(9 - 10 * k + 4 * im))
    return f
def K6(e):                                                       # «My turn?»: con el celu y sin mirar
    e.cie('K', .6); e.dino(0, 0, 0); o, w = e.diana(.62, (.72, 2.6, 1.62)); c = e.cuchillo(1.15); te = e.telefono(); e.rayos(4., 1.4); e.piso('#5A1028'); bar._luz('f', (-1.4, -2.9, 2.6), (0, 0, 1), '#FFF1E2', 150, 1.); bar._luz('d', (-.6, .4, 3.0), (.72, 2.6, 1.6), '#FFE9C8', 110, .8); bar._luz('l', (-1.8, 1.3, 2.2), (0, 0, 1), '#FF3B5C', 120, .7); T1, T2 = .62, .80
    def f(t, i):
        w.rotation_euler = (0, 0, math.radians(-60) - .8 * min(t, T2)); a = ss((t - .30) / .22); b = rebote((t - T1 + .06) / .10, 1.3) if t > T1 - .06 else 0; mu = V(.42, -.44, .60).lerp(V(.56, -.20, .95), a).lerp(V(.40, .05, 1.36), b); fd = V(.2, -.4, .8).lerp(V(.3, .2, 1), a).lerp(V(.0, .8, .6), b); mm = ss((t - 1.0) / .14)
        pose_rezo(e.r, cab=(17 - 13 * mm, 10 - 10 * mm, 14 + 9 * mm), t=t, mal=.25, ojos=.62 + .3 * mm, sonrisa=.25 + .5 * mm, boca=.35 * math.exp(-((t - .18) / .12) ** 2), mira=.4, I=mano_r(1, mu, fd, (-.2, -1, .1), (1, .5, -.4)), D=mano_r(-1, (-.16, -.56, .74), (.25, -.35, .9), (.1, .9, .4), (-1, .4, -.5)), cI=50, cD=40); en_garra(te, e.r, 'D', .16, ang=0, corre=-.02); te.rotation_quaternion = te.rotation_quaternion @ Matrix.Rotation(math.pi, 3, 'Y').to_quaternion()
        h = V(.72, 2.55, 1.62 - .45)
        if t < T1: en_garra(c, e.r, 'I', .16, ang=10, corre=.02)
        elif t < T2: u = (t - T1) / (T2 - T1); c.location = V(.45, .1, 1.5).lerp(h, u) + V(0, 0, .5 * u * (1 - u)); c.rotation_quaternion = marco3((math.sin(u * 14), math.cos(u * 14), .2), (1, 0, 0)).to_quaternion()
        else: v = math.exp(-(t - T2) * 9) * math.sin((t - T2) * 60) * .2; c.location = h + V(0, -.33, 0); c.rotation_quaternion = marco3((v, 1, .2 + v), (0, 0, 1)).to_quaternion()
        k = t / 1.5; e.cam(V(-.25, -3.0, 1.05).lerp(V(-.10, -2.6, 1.12), k), V(.10, 0, 1.12), 38, math.radians(3 - 3 * k), foco=(0, -.4, 1.1), f=6.)
    return f
def KN(e):                                                       # cuchillo suelto que gira (transparente), para que cruce la interfaz real
    e.alfa = 1; e.cie('G', .9); c = e.cuchillo(1.); bar._luz('f', (-1, -2.4, 1.6), (0, 0, 0), '#FFFFFF', 60, .8); bar._luz('b', (1.2, .8, 1.), (0, 0, 0), '#FF7AB6', 40, .5)
    def f(t, i): a = i / 12 * math.tau; c.location = (-.09, 0, 0); c.rotation_quaternion = marco3((1, 0, 0), (0, -math.cos(a), math.sin(a))).to_quaternion(); e.cam((0, -3, 0), (0, 0, 0), 92)
    return f
def KC(e):                                                       # cierre del 4
    alfa(e); e.cie('K', .8); e.el(); e.dino(.64, 0, 0); c = e.cuchillo(1.1); d = e.cuchillo(1.1); e.luces(0, 1.2, 1.1, c3='#FFB347'); P = (UNO, UNO2, GANO, espejo(DISCO))
    def f(t, i):
        n = int(t / BK + 1e-4) % 4; x = t - int(t / BK + 1e-4) * BK; s = A.mezcla(P[(n - 1) % 4], P[n], rebote(x / .18)); persona.posa(e.p, coloca(s, V(-.70, 0, 0), math.radians(10), .08 * math.sin(math.pi * clamp(x / .24)))); persona.boca(e.p, .7 * math.exp(-x * 7), .9); lleva(c, e.p, 'R', 0); k = 1 if n % 2 else -1
        pose_rezo(e.r, cab=(-3, 10 * k * (2 * ss(x / .25) - 1), -14), sonrisa=1., boca=.35 + .3 * math.cos(x * 14), t=t, mira=.6, ceja=.4, salto=.085 * math.sin(math.pi * clamp(x / .30)), aplasta=1 - .09 * math.exp(-x * 16) + .05 * math.sin(math.pi * clamp(x / .3)), I=mano_r(1, (.42, -.42, .98), (.10 + .2 * k, -.18, 1), (0, -1, -.18), (1, .4, -.6)), cI=60); en_garra(d, e.r, 'I', .24, ang=0); cam_cierre(e)
    return f

# ------------------------------------------------------------------ video 5: dominó
BM = .4
def _mesa(e, partida=True):                                      # mesa de madera en dos mitades (para que se parta)
    H = []; ma, pa = mat('mad5', '#B5652B', .5), mat('pata5', '#7A3E18', .6)
    for s_ in (1, -1): h = e.vacio('mitad'); e.hijo(bar._caja('tapa', (.90, .95, .06), (s_ * .45, 0, 0), ma, .012), h); e.hijo(bar._caja('pano', (.80, .82, .012), (s_ * .41, 0, .032), mat('pano5', '#0E7A62', .9), .004), h); [e.hijo(bar._caja('pata', (.07, .07, .74), (s_ * .80, y, -.40), pa, .008), h) for y in (-.38, .38)]; h.location = (0, -.62, .77); H.append(h)
    return H
def M0(e):                                                       # foto del abuelo
    e.cie('M', .6); e.el(); so = sombrero('#E9D3A0', '#7A2E1A', 1.32); b = e.bigote(e.vacio('big')); f_ = e.ficha(6, 6, 1.5); e.luces(0, 1.4, .85, c2='#FFD9A0', c3='#FFB060'); bar._caja('fondo', (6, .1, 5), (0, 1.6, 1.5), mat('fondo5', '#7E5A34', .9)); S_ = dict(ORGULLO)
    def f(t, i):
        s = dict(S_); s['mira'] = (0, -3, 1.66); persona.posa(e.p, coloca(s, V(0, 0, 0), math.radians(-5 + 2 * math.sin(t * 4)))); persona.boca(e.p, 0, 1); M = e.p['A']['cabeza']; R = M.to_3x3().normalized(); q = Matrix((R.col[0], -R.col[2], R.col[1])).transposed(); so.location = M.translation + R.col[1] * .222 + R.col[2] * -.02; so.rotation_quaternion = q.to_quaternion(); b.location = M.translation + R.col[1] * .036 + R.col[2] * .150; b.rotation_quaternion = q.to_quaternion(); b.scale = (1.15,) * 3
        f_.location = V(.20, -.42, 1.24); f_.rotation_quaternion = marco3((.12, 0, 1), (0, -1, 0)).to_quaternion(); e.cam(V(-.10, -1.55, 1.42), V(.02, 0, 1.55), 42, math.radians(2))
    return f
def M1(e):                                                       # levanta la ficha: contrapicado heroico
    e.cie('M', .5); e.el(); f_ = e.ficha(1, 1, 2.0); e.rayos(4.5, 1.6, '#0E8F84', '#0A6E70'); bar._luz('f', (-1.3, -2.6, 1.2), (0, 0, 1.5), '#FFE1B8', 150, .9); bar._luz('l', (-1.6, 1.4, 2.6), (0, 0, 1.6), '#35FFD0', 170, .6); bar._luz('r', (1.8, 1.0, 2.8), (0, 0, 1.7), '#FFC23D', 220, .6)
    def f(t, i):
        k = ss(t / 1.5); s = A.mezcla(PUM, ARRI, ss(t / .55)); s['mira'] = (0, -2.4, 2.1 - .6 * k); persona.posa(e.p, coloca(s, V(ruido(t * 14) * .010 * k, 0, 0), math.radians(6 * math.sin(t * 2)))); persona.boca(e.p, .55 * ss((t - .7) / .5) * (.8 + .2 * math.sin(t * 40)), 1.); M = e.p['A']['mano.L']; R = M.to_3x3().normalized(); f_.location = M.translation + V(-.02, -.05, .20); f_.rotation_quaternion = marco3((math.sin(t * 3) * .15, 0, 1), (.15, -1, -.15)).to_quaternion()
        e.cam(V(-.70, -2.45, .62).lerp(V(.35, -2.0, .80), k), V(.02, 0, 1.50).lerp(V(.10, 0, 1.78), k), 36, math.radians(-10 + 17 * k))
    return f
def M2(e):                                                       # ¡SLAM!
    e.cie('M', .8); e.el(); H = _mesa(e); f_ = e.ficha(1, 1, 2.0); e.rayos(4.5, 1.2, '#13B79A', '#0E8F84'); e.piso('#0B5E5A'); e.luces(0, 1.1, 1.1, c2='#35FFD0', c3='#FFC23D'); random.seed(9); L = [(e.ficha(random.randrange(7), random.randrange(7), 1.), V(random.uniform(-.7, .7), -.62 + random.uniform(-.3, .3), .82), V(random.uniform(-2.4, 2.4), random.uniform(-3.2, .8), random.uniform(2.2, 5.2)), V(random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)).normalized(), random.uniform(8, 20)) for _ in range(20)]; TI = .13
    def f(t, i):
        k = clamp(t / TI) ** 2; u = max(t - TI, 0); s = A.mezcla(ARRI, PUM, k); persona.posa(e.p, coloca(s, V(0, 0, 0), 0)); persona.boca(e.p, .95, 1.1); M = e.p['A']['mano.L'].translation; f_.location = M + (V(-.02, -.05, .20).lerp(V(0, -.10, -.06), k)); f_.rotation_quaternion = marco3(V(0, 0, 1).lerp(V(.2, -1, 0), k), V(.15, -1, -.15).lerp(V(0, 0, 1), k)).to_quaternion()
        for h, s_ in zip(H, (1, -1)): a = s_ * min(u * 5.5, .62); h.rotation_quaternion = Matrix.Rotation(a, 3, 'Y').to_quaternion(); h.location = (s_ * u * .35, -.62, .77 - min(u * 1.8, .30))
        for o, p, v, ej, w in L: o.location = p + v * u + V(0, 0, -5 * u * u); o.rotation_quaternion = (Matrix.Rotation(w * u, 3, ej) @ marco3((1, .3, 0), (0, 0, 1))).to_quaternion()
        im = math.exp(-u * 6) * (t > TI); e.cam(V(-1.25, -3.1, 1.25) + V(ruido(t * 11), 0, ruido(t * 11, 4)) * .11 * im, V(.02, -.35, 1.02), 34 * (1 + .12 * im), math.radians(8 + 7 * im))
    return f
def M3(e):                                                       # se parte el planeta
    e.cie('X', .7); e.estrellas(170, 8); T_, H = e.tierra(1.45, True); lu = e.bola(.30, mat('luna', '#D9DCE8', .9), (1.5, .6, 1.7)); e.sol((-3, -4, 3), '#FFF4E0', 3.0, 2); la = bpy.data.lights.new('lava', 'POINT'); la.color = bar._lineal('#FF6A1A'); lo = bpy.data.objects.new('lava', la); e.s.collection.objects.link(lo); lo.location = (0, -.4, 0); random.seed(4); R_ = [(e.bola(random.uniform(.03, .10), mat('lava', '#FF5A10', .8, 0, '#FF5208', .75) if i % 2 else mat('roca', '#5A3A28', .9), seg=8), V(random.uniform(-1.4, 1.4), random.uniform(-2.6, .4), random.uniform(-2.4, 2.4))) for i in range(46)]; TI = .22
    def f(t, i):
        u = max(t - TI, 0); ab = .52 * (1 - math.exp(-u * 4.5)) + .16 * u; te = math.exp(-u * 3) * .05 * (t > .05)
        for h, s_ in zip(H, (1, -1)): h.location = (s_ * ab, 0, 0); h.rotation_euler = (0, s_ * ab * .42, 0)
        T_.location = (ruido(t * 13) * te, 0, ruido(t * 13, 5) * te); T_.rotation_quaternion = (Matrix.Rotation(-.25, 3, 'Y') @ Matrix.Rotation(-.55, 3, 'Z')).to_quaternion() if True else None; la.energy = 160 * clamp(u * 6); lu.location = V(1.5, .6, 1.7) + V(1.9, -2.0, 1.1) * u * 1.3
        for o, v in R_: o.location = v * u * 1.15 if u else V(0, 9, 0)
        im = math.exp(-u * 5) * (t > TI); e.cam(V(0, -6.6, .1) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .22 * im, V(0, 0, 0), (48 - 13 * ss(u / .5)) * (1 + .1 * im), math.radians(-6 + 8 * t))
    return f
def M4(e):                                                       # silencio: parado en el cráter, orgulloso
    e.cie('M', .7); e.el(); f_ = e.ficha(1, 1, 2.6); e.piso('#274B45'); e.luces(0, 1.2, 1., c2='#35FFD0', c3='#FFC23D'); random.seed(7); m1, m2 = mat('esc', '#17302C', 1.), mat('esc2', '#3A6A60', .95); e.bola((1.35, 1.2, .015), m1, (0, -.15, .004), seg=40)
    for i in range(46): a = random.uniform(0, math.tau); r = random.uniform(1.0, 1.75); q = random.uniform(.08, .30); o = bar._caja('escombro', (q, q * .8, q * .7), (r * math.cos(a), -.15 + r * math.sin(a) * .85, q * .25), m2 if i % 3 else mat('mad5', '#B5652B', .5), .01); o.rotation_euler = (random.uniform(-.7, .7), random.uniform(-.7, .7), a)
    f_.location = (.52, -.72, .20); f_.rotation_quaternion = marco3((.25, .10, 1), (-.1, -1, .15)).to_quaternion()
    def f(t, i):
        s = dict(ORGULLO); m_ = ss((t - .85) / .10); s['mira'] = (0 + .9 * m_, -3, 1.75 - .75 * m_); s['cabeza'] = -7 + 12 * m_; persona.posa(e.p, coloca(s, V(-.12, 0, 0), math.radians(-6))); persona.boca(e.p, .22 * ss((t - 1.0) / .1), .8)
        k = ss(t / 1.4); e.cam(V(-.1, -4.0, .95).lerp(V(.12, -3.2, .85), k), V(.10, 0, .92), 41, math.radians(1.5))
    return f
def M6(e):                                                       # Rezo apoya la última con la puntita
    e.cie('M', .8); e.dino(0, 0, 0); f_ = e.ficha(3, 5, 1.15); e.rayos(4.5, 1.2, '#13B79A', '#0E8F84'); me_ = e.hijo(bar._caja('tapa', (2.4, .8, .06), (0, 0, 0), mat('mad5', '#B5652B', .5), .012), None); me_.location = (0, -.98, .60); pa = bar._caja('pano', (2.2, .7, .012), (0, -.98, .636), mat('pano5', '#0E7A62', .9), .004); g_ = [e.ficha(a, b, 1.15) for a, b in ((6, 6), (6, 3))]; bar._luz('f', (-1.4, -3.0, 2.6), (0, 0, 1), '#FFF1E2', 160, 1.); bar._luz('l', (-1.8, 1.3, 2.2), (0, 0, 1), '#35FFD0', 120, .7); bar._luz('r', (1.8, 1.0, 2.2), (0, 0, 1), '#FFC23D', 120, .7)
    for o, x in zip(g_, (-.62, -.38)): o.location = (x, -1.0, .66); o.rotation_quaternion = marco3((1, 0, 0), (0, 0, 1)).to_quaternion()
    def f(t, i):
        k = ss(t / .42); mu = V(.42, -.62, 1.02).lerp(V(.20, -.80, .80), k); q = V(.16, -1.0, .98).lerp(V(-.14, -1.0, .66), k); pose_rezo(e.r, cab=(9, 5, -24), t=t, mal=0, ojos=.10 + .5 * ss((t - .55) / .12), sonrisa=.8, boca=.35 * math.exp(-((t - .60) / .10) ** 2), mira=.3, I=mano_r(1, mu, (-.55, -.62, -.35), (-.2, -.2, -1), (1, .3, .2)), cI=30); f_.location = q; f_.rotation_quaternion = marco3((1, 0, 0), (0, -.4 * (1 - k), 1)).to_quaternion(); e.cam(V(-.15, -3.0, 1.45), V(.0, -.3, 1.02), 40, math.radians(-2))
    return f
def MC(e):                                                       # cierre del 5: él golpea y Rezo salta
    alfa(e); e.cie('M', .9); e.el(); e.dino(.64, 0, 0); f_ = e.ficha(6, 6, 1.7); e.luces(0, 1.2, 1.1, c3='#FFC23D')
    def f(t, i):
        n = int(t / BM + 1e-4); x = t - n * BM; ab = n % 2 == 0; s = A.mezcla(ARRI, PUM, rebote(x / .10, 1.2)) if ab else A.mezcla(PUM, ARRI, ss(x / .28)); persona.posa(e.p, coloca(s, V(-.70, 0, 0), math.radians(10))); persona.boca(e.p, .8 * math.exp(-x * 6) * ab, .9); M = e.p['A']['mano.L']; f_.location = M.translation + V(0, -.10, .06); f_.rotation_quaternion = marco3((0, 0, 1), (.1, -1, 0)).to_quaternion()
        sal = .24 * math.sin(math.pi * clamp((x - .06) / .32)) if ab else 0; pose_rezo(e.r, cab=(-3, 6, -24), sonrisa=1., boca=.6 * (sal > .02), t=t, mira=.6, ceja=.6 * (sal > .02), salto=sal, aplasta=1 - .10 * math.exp(-x * 14) * (not ab) + .06 * (sal > .02), I=mano_r(1, (.44, -.30, .98 + .1 * (sal > .02)), (.35, -.18, .95), (0, -1, -.18), (1, .4, -.6)), cI=20); cam_cierre(e)
    return f

# ------------------------------------------------------------------ video 6: Gary
def _tablero(e, casa_x=None):                                    # madera, pocitos y el carril rojo a casa
    bar._caja('tab', (14, 9, .3), (0, 1.0, -.15), mat('mad6', '#E8A45C', .55), .03); [bar._caja('veta', (14, .02 + .02 * (i % 3), .002), (0, -3 + i * .46, .001), mat('veta', '#C9803E', .6)) for i in range(18)]
    for i in range(-5, 6): e.bola((.30, .30, .02), mat('pozo', '#8A4A20', .8), (i * 1.25, 0, .0), seg=28); e.bola((.24, .24, .022), mat('pozo2', '#4A2210', .9), (i * 1.25, 0, .001), seg=28)
    if casa_x is not None:
        h = e.vacio('casa'); h.location = (casa_x, .55, 0); e.hijo(bar._caja('p', (1.0, .8, .75), (0, 0, .375), mat('casa_p', '#FFE9C9', .7), .02), h); e.hijo(bar._prisma('techo', [(-.68, .0), (.68, .0), (0, .55)], -.5, .5, mat('techo', '#E8323C', .6), .02), h, (0, 0, .74), (90, 0, 0)); e.hijo(bar._caja('pu', (.30, .04, .46), (0, -.41, .23), mat('puerta', '#8A4A20', .6), .01), h); [e.hijo(bar._caja('ve', (.20, .04, .20), (s_ * .33, -.41, .42), mat('vent', '#FFE37A', .4, 0, '#FFD24A', 5.), .01), h) for s_ in (1, -1)]; e.hijo(bar._caja('chi', (.14, .14, .36), (.34, .1, 1.10), mat('casa_p', '#FFE9C9', .7), .01), h); e.hijo(bar._caja('ca', (.80, .05, .24), (0, -.56, .90), mat('cart', '#8A4A20', .6), .02), h); e.texto('HOME', .19, mat('letra', '#FFFFFF', .5, 0, '#FFFFFF', .5), h, (0, -.59, .90)); return h
def _calido(e): e.sol((-3, -3, 4.), '#FFE2B0', 2.6, 6); bar._luz('f', (-1.6, -2.6, 1.8), (0, 0, .5), '#FFF1DA', 60, 1.1); bar._luz('c', (2.2, 1.6, 1.6), (0, 0, .5), '#FF9A5C', 90, .9)
def _pest(t, c): return 1 - .93 * max([math.exp(-((t - x) / .045) ** 2) for x in c])
def G1(e):                                                       # «This is Gary.»
    e.cie('G', .75); _tablero(e); g = Canica(e); _calido(e)
    def f(t, i): k = ss(t / 1.6); o = _pest(t, (.62, .80)); g.pose(0, 0, None, giro=math.radians(-12 + 10 * k), aplasta=1 + .035 * math.sin(t * 7), feliz=1., mira=(.5 * math.sin(t * 2.4), .1)); [setattr(c, 'scale', (1, 1, o)) for c, *_ in g.O]; e.cam(V(-.75, -2.7, .42).lerp(V(.15, -2.0, .55), k), V(0, 0, .52), 45, math.radians(-3 + 3 * k), foco=(0, -.4, .5), f=2.2)
    return f
def G2(e):                                                       # a un paso de casa
    e.cie('G', .75); _tablero(e, .86); g = Canica(e); _calido(e)
    def f(t, i): k = ss(t / 1.6); m_ = ss((t - .35) / .2) - ss((t - 1.15) / .2); g.pose(-.70, -.2, None, giro=math.radians(8 + 34 * m_), aplasta=1 + .05 * math.sin(t * 9), feliz=1., mira=(.9 * m_, .2 * m_), ojos=1 + .12 * m_); e.cam(V(-.2, -5.0, 1.0).lerp(V(.1, -4.3, .9), k), V(.10, 0, .66), 34, math.radians(2 - 3 * k))
    return f
def G3(e):                                                       # «He has a wife. Two kids.»
    e.cie('G', .8); _tablero(e); g = Canica(e, r=.48); w = Canica(e, '#FF6FA8', .44, True); h1 = Canica(e, '#FF4B4B', .22); h2 = Canica(e, '#FF8A8A', .19); _calido(e)
    def f(t, i):
        a = rebote((t - .52) / .16) if t > .52 else 0; b = rebote((t - 1.02) / .16) if t > 1.02 else 0; c = rebote((t - 1.16) / .16) if t > 1.16 else 0; g.pose(-.40, .05, None, giro=.12 + .25 * a, aplasta=1 + .04 * math.sin(t * 9), mira=(.7 * a, -.3 * b)); w.pose(.62, .05, .44 + 1.8 * (1 - a), giro=-.25, aplasta=1 + .04 * math.sin(t * 9 + 1), mira=(-.6 + .3 * b, -.3 * b)); h1.pose(-.02, -.62, .22 + 1.5 * (1 - b) + .12 * abs(math.sin(t * 12)) * (t > 1.2), giro=.1, ojos=1.1); h2.pose(.46, -.66, .19 + 1.5 * (1 - c) + .12 * abs(math.sin(t * 12 + 1.4)) * (t > 1.35), giro=-.1, ojos=1.15); k = t / 1.9; e.cam(V(-.15, -4.2, .78).lerp(V(.12, -3.6, .70), k), V(.10, 0, .52), 40, math.radians(2 - 4 * k))
    return f
def _volante(e): o = e.vacio('volante'); m_ = mat('vol', '#17131F', .4); e.tubo([(.17 * math.cos(i / 28 * math.tau), .17 * math.sin(i / 28 * math.tau), 0) for i in range(29)], .022, m_, o); [e.tubo([(0, 0, 0), (.165 * math.cos(a), .165 * math.sin(a), 0)], .014, m_, o) for a in (0, 2.2, 4.1)]; e.bola((.05, .05, .02), mat('oro', '#FFC53D', .25, .8), (0, 0, 0), o, 16); return o
def G4(e):                                                       # Rezo maneja una bolita gigante: «Beep beep.»
    e.cie('G', .75); _tablero(e); e.dino(0, 0, 0); b = Canica(e, '#1E7BFF', .62); [setattr(o, 'hide_render', True) for o in b.raiz.children_recursive if not (o.type == 'MESH' and o.scale.x > .99)]; ra = e.vacio('raya', b.raiz); [e.bola((.30, .05, .30), mat('lunar', '#FFFFFF', .2), (0, -.97 * math.cos(a), .97 * math.sin(a)), b.raiz, 20).__setattr__('rotation_euler', (-a, 0, 0)) for a in (0, 1.57, 3.14, 4.71)]; vo = _volante(e); _calido(e); bar._luz('f2', (-1.5, -5.0, 2.8), (0, -1, 1.2), '#FFF1E2', 160, 1.)
    def f(t, i):
        y = 4.2 - 5.0 * clamp(t / 1.4) ** 1.15; b.pose(0, y, None, rueda=((4.2 - y) / .62, 0)); bo = .02 * math.sin(t * 30); e.r['raiz'].location = (0, y, 1.21 + bo); g_ = math.sin(t * 9) * .5; tk = math.exp(-((t - .52) / .07) ** 2) + math.exp(-((t - .80) / .07) ** 2)
        pose_rezo(e.r, cab=(4 - 5 * tk, 6 * math.sin(t * 5), -24), t=t, mal=.35, ojos=.72, sonrisa=.45, boca=.6 * tk, mira=.6, I=mano_r(1, (.20, -.62, .58 + .05 * g_), (-.3, -.6, .6), (-.6, .3, -.5), (1, .3, -.5)), D=mano_r(-1, (-.20, -.62, .58 - .05 * g_), (.3, -.6, .6), (.6, .3, -.5), (-1, .3, -.5)), cI=60, cD=60); W = mundo_r(e.r); vo.location = W @ V(0, -.66, .62); vo.rotation_quaternion = (marco3((0, .35, 1), (0, -1, .35)) @ Matrix.Rotation(g_, 3, 'Z')).to_quaternion(); vo.scale = (1.3,) * 3
        e.cam(V(.55, -3.3, .55), V(.0, y * .35, 1.30 + .1 * clamp(t)), 33, math.radians(-7 + 9 * t))
    return f
def G5(e):                                                       # Gary sale volando (transparente, una vuelta)
    e.alfa = 1; e.cie('G', .9); g = Canica(e, r=.5); bar._luz('f', (-1.4, -2.6, 1.6), (0, 0, 0), '#FFFFFF', 90, .9); bar._luz('b', (1.6, 1.2, 1.2), (0, 0, 0), '#7FB0FF', 90, .7)
    def f(t, i): a = i / 24 * math.tau; g.pose(0, 0, 0, giro=.25 * math.sin(a), rueda=(0, a), aplasta=1 + .10 * math.sin(a * 3), feliz=0, boca=.95 + .05 * math.sin(a * 6), ojos=1.35 + .08 * math.sin(a * 4), pena=1., mira=(.3 * math.sin(a * 2), .3 * math.cos(a * 2)), llora=i / 24); e.cam((0, -5, 0), (0, 0, 0), 92)
    return f
def G6(e):                                                       # el entierro, con lluvia
    e.cie('F', .6); e.piso('#2E4038'); e.el(); e.dino(.95, .62, -.25); w = Canica(e, '#FF6FA8', .27, True); h1 = Canica(e, '#FF4B4B', .15); h2 = Canica(e, '#FF8A8A', .13); l = e.vacio('lap'); pi_ = mat('piedra', '#8E97A8', .9); n = 16; e.hijo(bar._prisma('l', [(-.36, 0), (.36, 0)] + [(.36 * math.cos(i / n * math.pi), .58 + .30 * math.sin(i / n * math.pi)) for i in range(n + 1)], -.07, .07, pi_, .015), l, (0, 0, 0), (90, 0, 0)); ne = mat('grab', '#262C38', .8); e.texto('GARY', .22, ne, l, (0, -.075, .60)); e.texto('one step away', .078, ne, l, (0, -.075, .40)); e.texto('0:00 - 0:09', .078, ne, l, (0, -.075, .27)); l.location = (-.05, -.72, 0); [e.bola(r_, mat('flor' + c, c, .6), p, seg=12) for r_, c, p in ((.05, '#FF5C7A', (-.30, -.95, .06)), (.05, '#FFC53D', (-.21, -.98, .05)), (.05, '#FFFFFF', (-.38, -.99, .05)))]
    pa = e.vacio('paraguas'); m_ = mat('par', '#17131F', .6); nn = 24; me = bpy.data.meshes.new('par'); pf = [(0, .24), (.18, .215), (.34, .15), (.46, .05), (.50, .0)]; me.from_pydata([(r_ * math.cos(i / nn * math.tau), r_ * math.sin(i / nn * math.tau), z) for r_, z in pf for i in range(nn)], [], [((j) * nn + i, (j) * nn + (i + 1) % nn, (j + 1) * nn + (i + 1) % nn, (j + 1) * nn + i) for j in range(4) for i in range(nn)]); me.materials.append(m_); e.hijo(bpy.data.objects.new('tela', me), pa); e.tubo([(0, 0, .24), (0, 0, -.75)], .012, mat('palo', '#C9803E', .5), pa)
    bar._luz('f', (-1.8, -3.4, 3.2), (0, 0, 1), '#C8D8FF', 190, 1.4); bar._luz('b', (2.0, 2.0, 2.8), (0, 0, 1.2), '#8FB0FF', 170, 1.); bar._luz('g', (-.4, -2.6, .9), (0, -.7, .4), '#FFD9B0', 26, .5); random.seed(3); gm = mat('gota', '#BFD6FF', .2, 0, '#BFD6FF', .8); GO = [(bar._caja('gota', (.006, .006, .20), (0, 0, 0), gm), random.uniform(-2.2, 2.2), random.uniform(-2.6, 1.6), random.uniform(0, 4)) for _ in range(150)]
    def f(t, i):
        so = .012 * math.sin(t * 26); s = dict(LUTO); s['pelvis'] = (0, .05, .82 + so); persona.posa(e.p, coloca(s, V(-.78, .10, 0), math.radians(28))); persona.boca(e.p, .35 + .2 * math.sin(t * 9), .9); m2 = ss((t - 1.9) / .12); pose_rezo(e.r, cab=(9 - 8 * m2, -4, 12 - 22 * m2), t=t * .4, mal=.0, ojos=.8, sonrisa=.0 + .5 * m2, mira=.5, I=mano_r(1, (.34, -.42, .92), (0, -.4, .9), (-.7, -.5, 0), (1, .3, -.5)), cI=75); W = mundo_r(e.r); pa.location = W @ V(.30, -.50, 1.62); pa.rotation_quaternion = Matrix.Rotation(.10, 3, 'Y').to_quaternion()
        w.pose(.42, -1.02, None, giro=.55, aplasta=1 + .06 * math.sin(t * 22), feliz=0, boca=.55 + .3 * math.sin(t * 22), pena=1, llora=t, mira=(-.6, .2)); h1.pose(.76, -1.30, None, giro=.6, aplasta=1 + .06 * math.sin(t * 25), feliz=-1, pena=1, llora=t + .3, mira=(-.6, .2)); h2.pose(.12, -1.36, None, giro=.2, aplasta=1 + .06 * math.sin(t * 24 + 1), feliz=-1, pena=1, llora=t + .6, mira=(0, .5))
        for o, x, y, z in GO: o.location = (x, y, 4 - (z + t * 7) % 4)
        k = ss(t / 3); e.cam(V(-.25, -5.2, 1.25).lerp(V(.05, -4.0, 1.0), k), V(.0, -.2, .86), 38, math.radians(-2 + 3 * k))
    return f
def G7(e):                                                       # vendado, con ilusión… y no
    e.cie('G', .75); bar._caja('base', (6, 6, .3), (0, .5, -.15), mat('base6', '#D8413F', .6), .05); [e.bola((.42, .42, .03), mat('pozo2', '#4A2210', .9), (x, y, .0), seg=28) for x in (-1.3, 0, 1.3) for y in (0, 1.4)]; g = Canica(e); _calido(e); bl = mat('venda', '#FFF4E4', .9); e.tubo([(1.02 * math.cos(a), 1.02 * math.sin(a), .52 + .10 * math.sin(a * 2)) for a in [i / 30 * math.tau for i in range(31)]], .075, bl, g.raiz).scale = (.90, .90, 1.); [e.hijo(bar._caja('cu', (.34, .03, .10), (0, 0, 0), bl, .01), g.raiz, (-.52, -.86, -.32), (0, a, -25)) for a in (45, -45)]
    def f(t, i): m_ = ss((t - 1.02) / .07); g.pose(.012 * ruido(t * 20) * (1 - m_), 0, None, giro=0, aplasta=1 + .05 * math.sin(t * 14) * (1 - m_) - .07 * m_, feliz=(1 - m_) - .9 * m_, ojos=1.18 - .30 * m_, mira=(0, .75 - .75 * m_), pena=.7 * (1 - m_)); e.cam(V(0, -2.9, .55), V(0, 0, .55), 44 + 16 * m_, math.radians(-3 * (1 - m_)))
    return f
def GC(e):                                                       # cierre del 6: la familia y Rezo
    alfa(e); e.cie('G', .95); e.dino(.66, 0, 0); g = Canica(e, r=.46); w = Canica(e, '#FF6FA8', .34, True); h1 = Canica(e, '#FF4B4B', .18); e.luces(0, 1., 1.1, c3='#FFC23D')
    def f(t, i):
        n = int(t / BM + 1e-4) % 4; x = t - int(t / BM + 1e-4) * BM; k = 1 if n % 2 else -1; h = math.sin(math.pi * clamp(x / .32)); sq = 1 - .16 * math.exp(-x * 14) + .10 * h; g.pose(-.78, 0, .46 * sq + .30 * h * (k > 0), giro=.15, aplasta=sq, boca=.5 * h, ojos=1.1); w.pose(-.10, .1, .34 * sq + .30 * h * (k < 0), giro=-.1, aplasta=sq); h1.pose(-.36, -.5, .18 * sq + .40 * h, giro=0, ojos=1.2)
        pose_rezo(e.r, cab=(-3, 10 * k * (2 * ss(x / .25) - 1), -14), sonrisa=1., boca=.35 + .3 * math.cos(x * 14), t=t, mira=.6, ceja=.4, salto=.085 * h, aplasta=1 - .09 * math.exp(-x * 16) + .05 * h, I=mano_r(1, (.44, -.38, 1.0), (.30 + .3 * k, -.18, .95), (0, -1, -.18), (1, .4, -.6)), cI=15); cam_cierre(e)
    return f

# ------------------------------------------------------------------ video 7: una más
def N1(e):                                                       # con el celu en la oscuridad (se deforma después, en 2D)
    e.cie('N', .45); e.el(); te = e.telefono('#8A6BFF'); bar._caja('pared', (8, .1, 5), (0, 1.5, 1.5), mat('pared7', '#2A1466', .9)); [e.bola(.035, mat('luz7' + c, c, .5, 0, c, 6.), (x, 1.36, 2.42 - .10 * math.cos(x * 5)), seg=12) for x, c in zip([i * .28 - 1.4 for i in range(11)], ['#FF7AB6', '#FFC53D', '#3FA9FF'] * 4)]; bar._luz('p', (0, -.62, 1.10), (0, 0, 1.6), '#B9A8FF', 16, .22); bar._luz('l', (-1.5, .9, 2.2), (0, 0, 1.4), '#FF5CA8', 130, .6); bar._luz('r', (1.5, .9, 2.2), (0, 0, 1.4), '#3FA9FF', 130, .6); bar._luz('f', (-.8, -2.6, 2.2), (0, 0, 1.4), '#FFE6D0', 34, 1.)
    def f(t, i): s = dict(CELU); s['pelvis'] = (0, .04, .82 + .006 * math.sin(t * 8)); s['mira'] = (.05 * math.sin(t * 5), -1.0, 1.30); persona.posa(e.p, coloca(s, V(0, 0, 0), 0)); persona.boca(e.p, .30 + .30 * abs(math.sin(t * 9)), .9); a, b = (V(*e.p['A']['mano.' + q].translation) for q in 'LR'); te.location = (a + b) / 2 + V(0, -.10, .05); te.scale = (1.35,) * 3; te.rotation_quaternion = marco3((0, -.35, 1), (0, 1, .35)).to_quaternion(); e.cam(V(.0, -1.75, 1.36), V(0, 0, 1.46), 42, 0)
    return f
def N5(e):                                                       # el jefe: corbata, taza y mirada
    e.cie('N', .6); e.dino(0, 0, 0); bar._caja('pared', (8, .1, 5), (0, 1.7, 1.5), mat('of', '#C9D3E8', .9)); [bar._caja('per', (3.0, .03, .07), (.2, 1.6, 1.0 + i * .13), mat('persi', '#FFFFFF', .7, 0, '#FFF3D0', .5), .004) for i in range(14)]; tz = e.vacio('taza'); mt = mat('taza', '#FFFFFF', .3); n = 28; e.hijo(bar._prisma('tz', [(.075 * math.cos(i / n * math.tau), .075 * math.sin(i / n * math.tau)) for i in range(n)], -.085, .085, mt, .01), tz); e.tubo([(.075 + .05 * math.sin(a), 0, .05 * math.cos(a)) for a in [i / 10 * math.pi for i in range(11)]], .012, mt, tz); e.texto('BOSS', .066, mat('letb', '#E8323C', .5), tz, (0, -.080, 0), ext=.002)
    co = e.vacio('corbata'); e.hijo(bar._prisma('c', [(-.045, 0), (.045, 0), (.085, -.40), (0, -.50), (-.085, -.40)], -.014, .014, mat('corb', '#E8323C', .6), .006), co, (0, 0, 0), (90, 0, 0)); e.hijo(bar._prisma('n', [(-.055, .07), (.055, .07), (.035, -.01), (-.035, -.01)], -.024, .024, mat('corb', '#E8323C', .6), .008), co, (0, -.01, .0), (90, 0, 0)); bar._luz('f', (-1.4, -3.0, 2.6), (0, 0, 1), '#FFF6EA', 170, 1.); bar._luz('l', (-1.8, 1.2, 2.4), (0, 0, 1), '#9FC0FF', 110, .8); bar._luz('r', (1.8, 1.0, 2.2), (0, 0, 1), '#FFD9A0', 110, .8)
    def f(t, i):
        k = ss((t - 1.35) / .25); L_ = ss((t - 1.62) / .10) - 2 * ss((t - 1.86) / .10) + ss((t - 2.10) / .10); bo = max([a * (.55 + .45 * abs(math.sin((t - x0) * 16))) for x0, x1, a in ((.12, .40, .5), (.62, 1.18, .5), (2.15, 2.85, .35)) if x0 <= t < x1] or [0]); pose_rezo(e.r, cab=(4 + 6 * k, 9 * L_, -25 + 25 * (L_ + abs(L_)) - 6 * k), t=t * .5, mal=.85 - .75 * k, ojos=.60 + .4 * k, sonrisa=.05 + .55 * k, boca=bo, ceja=.5 * k, mira=.6, torso=(7 * k, 0, 0), D=mano_r(-1, (-.36, -.52, .66), (.15, -.45, .85), (.8, -.2, .1), (-1, .3, -.5)), cD=60); en_garra(tz, e.r, 'D', .16, corre=-.02, lado=0); tz.rotation_quaternion = marco3((0, 0, 1), (0, -1, 0)).to_quaternion() @ Matrix.Rotation(0, 3, 'X').to_quaternion(); tz.rotation_quaternion = (Matrix.Rotation(-.15, 3, 'Z')).to_quaternion(); W = mundo_r(e.r); co.location = W @ (e.r['M']['col3'].translation + V(0, -.31, .10)) if 'col3' in e.r['M'] else V(0, -.37, .86); co.rotation_quaternion = Matrix.Rotation(-.18, 3, 'X').to_quaternion()
        e.cam(V(-.05, -3.3, 1.18).lerp(V(0, -1.95, 1.22), k * .9), V(0, 0, 1.06).lerp(V(0, 0, 1.18), k), 38, 0)
    return f
def NC(e):                                                       # cierre del 7: todos
    BN = .375; alfa(e, .47); e.cie('N', 1.2); e.el(); e.dino(.72, .25, 0); g = Gato(e); y = Canica(e, r=.24); e.luces(0, 1., 1.25); P = (BAILA1, UNO, BAILA2, GANO)
    def f(t, i):
        n = int(t / BN + 1e-4) % 4; x = t - int(t / BN + 1e-4) * BN; k = 1 if n % 2 else -1; h = math.sin(math.pi * clamp(x / .30)); s = A.mezcla(P[(n - 1) % 4], P[n], rebote(x / .17)); persona.posa(e.p, coloca(s, V(.02, .35, 0), 0, .08 * h)); persona.boca(e.p, .7 * math.exp(-x * 7), .9); g.pose(t, x=-.86, y=-.30, giro=math.radians(8 * k), salto=.13 * h, aplasta=1 - .14 * math.exp(-x * 16) + .07 * h, paso=.55, mira=(.5 * k, .1), ojos=1.12, cola=2.); g.raiz.scale = tuple(v * .72 for v in g.raiz.scale); y.pose(.20, -.95, .24 + .34 * h, aplasta=1 - .16 * math.exp(-x * 14) + .10 * h, boca=.5 * h)
        pose_rezo(e.r, cab=(-3, 10 * k * (2 * ss(x / .25) - 1), -14), sonrisa=1., boca=.35 + .3 * math.cos(x * 14), t=t, mira=.6, ceja=.4, salto=.085 * h, aplasta=1 - .09 * math.exp(-x * 16) + .05 * h, I=mano_r(1, (.44, -.38, 1.0), (.30 + .3 * k, -.18, .95), (0, -1, -.18), (1, .4, -.6)), cI=15); cam_cierre(e)
    return f

qk = lambda n: round(n * BK * 30)
PL = dict(K1=(K1, qk(3)), K2=(K2, qk(3)), K4=(K4, qk(3)), K5=(K5, qk(3)), K6=(K6, qk(3.5)), KN=(KN, 12), KC=(KC, qk(4)), M0=(M0, 24), M1=(M1, 54), M2=(M2, 24), M3=(M3, 36), M4=(M4, 42), M6=(M6, 24), MC=(MC, 48), G1=(G1, 48), G2=(G2, 48), G3=(G3, 57), G4=(G4, 42), G5=(G5, 24), G6=(G6, 92), G7=(G7, 48), GC=(GC, 48), N1=(N1, 60), N5=(N5, 90), NC=(NC, 45))
if __name__ == '__main__': corre(PL)
