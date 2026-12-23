"""Video 3, Draw & Guess: el gato mal dibujado cobra vida.  uso: python papel.py CARPETA PLANO [--hoja N | --solo 0,10 | --ini a --fin b] [--hilos n] [--esc k]"""
from base3d import *
from base3d import _p
import json
B = .4; q = lambda n: round(n * B * 30)                          # 150 ppm: 12 cuadros por tiempo
ESC, X0, Y0 = .0047, 235, 332                                    # del papel (px) al mundo (m): los pies quedan en el piso
GATO = {k: [v] for k, v in json.load(open(os.path.join(AQUI, '../sala/gato.json'))).items()}
xz = lambda p: ((p[0] - X0) * ESC, (Y0 - p[1]) * ESC)

class Gato:
    """El dibujo hecho cuerpo: panza blanca inflada, trazos de tinta gruesos y partes que se mueven desde su bisagra."""
    def __init__(g, e):
        g.e = e; r = g.raiz = bpy.data.objects.new('gato', None); e.s.collection.objects.link(r); r.rotation_mode = 'XYZ'; g.P = {}
        tinta = bar.mat('tinta', '#17131F', .38); g.tinta = tinta; hoja = bar.mat('hoja', '#FFFFFF', .8); rosa = bar.mat('rosa_gato', '#FF5C8A', .5); gris = bar.mat('mancha', '#FF9A3D', .8)
        V2 = [xz(p) for p in GATO['cuerpo'][0][2]]
        cu = bpy.data.curves.new('panza', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = .045; cu.bevel_depth = .085; cu.bevel_resolution = 5; cu.offset = -.085; sp = cu.splines.new('POLY'); L = V2[::3]; sp.points.add(len(L) - 1); sp.use_cyclic_u = True
        for p, (x, z) in zip(sp.points, L): p.co = (x, z, 0, 1)
        cu.materials.append(hoja); o = bpy.data.objects.new('panza', cu); o.rotation_euler = (math.pi / 2, 0, 0); g._parte('cuerpo', (0, 0, .55)); g._pega(o, 'cuerpo')
        F = -.150                                                # cara de adelante
        g._trazo('cuerpo', 'cuerpo', -.055, .8, True); g._trazo('cuerpo', 'cuerpo', .055, .8, True)
        for k in ('oreja1', 'oreja2'): x, z = xz(GATO[k][0][2][0]); g._parte(k, (x + .06, 0, z)); g._trazo(k, k, -.02, 1.1)
        for k, lado in (('ojo1', 1), ('ojo2', 2)):
            P = [xz(p) for p in GATO[k][0][2]]; cx, cz = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P); rx = (max(p[0] for p in P) - min(p[0] for p in P)) / 2; g._parte(k, (cx, F - .01, cz)); b = g._bola(k, (rx * 1.02, .05, rx * 1.02), hoja, (0, .012, 0)); g._trazo(k, k, -.03, .9, True, F - .01)
            g._parte('pup%d' % lado, (0, -.052, 0), k); g._bola('pup%d' % lado, (rx * .36,) * 3, tinta); g._bola('pup%d' % lado, (rx * .11,) * 3, hoja, (-rx * .12, -rx * .30, rx * .14)); g.P['r%d' % lado] = rx
        g._parte('nariz', (*[xz(p)[0] for p in GATO['nariz'][0][2][:1]], F - .02, xz((156, 181))[1])); g._bola('nariz', (.045, .035, .033), rosa)
        g._parte('boca', (xz((160, 200))[0], F - .005, xz((160, 200))[1])); g._trazo('boca', 'boca', 0, 1.1, False, F - .005); g._trazo('diente', 'boca', -.005, 1, True, F - .005)
        g._parte('grito', (xz((162, 206))[0], F + .02, xz((162, 206))[1])); g._bola('grito', (.115, .045, .15), tinta); g._bola('grito', (.070, .03, .055), rosa, (0, -.03, -.065)); g._bola('grito', (.028, .018, .038), hoja, (-.035, -.036, .100)); g._bola('grito', (.022, .018, .030), hoja, (.03, -.036, .105))
        for k in ('bigote1', 'bigote2', 'bigote3'): x, z = xz(GATO[k][0][2][0]); g._parte(k, (x, F + .02, z)); g._trazo(k, k, 0, .9, False, F + .02)
        for k in ('manchas', 'mancha2'): P = [xz(p) for p in GATO[k][0][2]]; g._curva([(x, F + .012, z) for x, z in P], .034, gris, 'cuerpo')
        for i in range(1, 6): k = f'pata{i}'; x, z = xz(GATO[k][0][2][0]); y = (-.05, .06, -.03, .07, -.05)[i - 1]; g._parte(k, (x, y, z + .02)); g._trazo(k, k, y, 1.25, False, y)
        x, z = xz(GATO['cola'][0][2][0]); g._parte('cola', (x, .02, z)); g._trazo('cola', 'cola', .02, 1.25, False, .02)
    def _parte(g, k, piv, padre=None): o = bpy.data.objects.new('p_' + k, None); g.e.s.collection.objects.link(o); o.rotation_mode = 'XYZ'; o.parent = g.P[padre] if padre else g.raiz; o.location = piv; g.P[k] = o; g.P['b_' + k] = V(*piv); return o
    def _pega(g, o, k): b = g.P['b_' + k]; g.e.s.collection.objects.link(o); o.parent = g.P[k]; o.location = V(*o.location) - b
    def _curva(g, pts, r, m, k, cerrada=False):
        cu = bpy.data.curves.new('trazo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cerrada
        for p, v in zip(sp.points, pts): p.co = (*v, 1)
        cu.materials.append(m); o = bpy.data.objects.new('trazo', cu); g._pega(o, k)
        if not cerrada:
            for v in (pts[0], pts[-1]): g._bola(k, (r,) * 3, m, V(*v) - g.P['b_' + k])
    def _trazo(g, nom, k, y, grueso=1., cerrada=False, plano=None):
        for pen, an, P in GATO[nom]: g._curva([(x, (plano if plano is not None else y) + (y if plano is not None and cerrada else 0) * 0, z) for x, z in map(xz, P[::2] + ([P[-1]] if not cerrada else []))], an * ESC * .55 * grueso, g.tinta, k, cerrada)
    def _bola(g, k, r, m, pos=(0, 0, 0)):
        if not hasattr(g, 'esf'): import bmesh; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1); g.esf = bpy.data.meshes.new('esf_g'); bm.to_mesh(g.esf); g.esf.materials.append(None); [setattr(f, 'use_smooth', True) for f in g.esf.polygons]
        o = bpy.data.objects.new('bola', g.esf); g.e.s.collection.objects.link(o); o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m; o.parent = g.P[k]; o.location = pos; o.scale = r; return o
    def pose(g, t, x=0., y=0., giro=0., salto=0., aplasta=1., paso=0., grito=0., mira=(0, 0), ojos=1., cola=1., inclina=0., tiembla=0.):
        """paso: fuerza de la caminata · grito 0–1 · mira: (−1…1, −1…1) pupilas · ojos: tamaño"""
        a = 1 / math.sqrt(aplasta); r = g.raiz; r.location = (x + tiembla * ruido(t * 26), y, salto); r.rotation_euler = (math.radians(inclina), math.radians(3 * math.sin(t * 7.85) * paso + tiembla * 40 * ruido(t * 22, 3)), giro); r.scale = (a, a, aplasta)
        for i in range(1, 6): o = g.P[f'pata{i}']; f = t * 15.7 + i * 2.2; o.rotation_euler = (math.radians(32 * paso * math.sin(f)), math.radians(9 * math.sin(t * 5 + i) * (1 - paso) + 24 * paso * math.cos(f)), 0)
        g.P['cola'].rotation_euler = (0, math.radians(14 * math.sin(t * 7.85) * cola), 0)
        for k, s in (('oreja1', 1), ('oreja2', -1)): g.P[k].rotation_euler = (0, math.radians(s * (7 * math.sin(t * 7.85 + s) - 16 * grito)), 0)
        for i, k in enumerate(('bigote1', 'bigote2', 'bigote3')): g.P[k].rotation_euler = (0, math.radians(8 * math.sin(t * 11 + i * 2)), 0)
        for n in (1, 2): rr = g.P[f'r{n}']; o = g.P[f'ojo{n}']; o.scale = (ojos,) * 3; p = g.P[f'pup{n}']; p.location = (mira[0] * rr * .52, -.052 + .012 * math.hypot(*mira), mira[1] * rr * .52); p.scale = (1 - .45 * grito,) * 3
        b = max(grito, .001); g.P['grito'].scale = (b * 1.25, b, b * 1.35); g.P['boca'].scale = (max(1 - grito * 1.4, .001),) * 3

class Escena(Mundo):
    def __init__(e, S, k): super().__init__(S, k); e.cielo([(-1, '#3A1C9E'), (0, '#6B3DF0'), (.18, '#9A5BFF'), (.5, '#FF6FB5'), (1, '#FFB45E')], .85); e.sol((-2, -6, 7), '#E9DCFF', 1.5, 12); e.set()
    def set(e):                                                  # ciclorama violeta, lápices gigantes y papeles
        n = 26; perf = [(-14, 0), (3.6, 0)] + [(3.6 + 1.6 * math.sin(a), 1.6 - 1.6 * math.cos(a)) for a in [math.pi / 2 * i / 9 for i in range(1, 10)]] + [(5.2, 9.5)]; V_ = [(x, y, z) for y, z in perf for x in (-16, 16)]; me = bpy.data.meshes.new('cic'); me.from_pydata(V_, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(perf) - 1)]); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.materials.append(bar.mat('cic', '#7C4DFF', .95)); o = bpy.data.objects.new('cic', me); e.s.collection.objects.link(o)
        for i, (x, y, al, col, gi) in enumerate(((-2.5, 2.7, 3.2, '#FFC53D', 5), (-1.75, 3.6, 4.3, '#FF5C8A', -3), (2.35, 2.9, 3.6, '#34D399', -6), (3.1, 3.5, 4.8, '#3FA9FF', 4), (-3.4, 3.3, 5.0, '#FF8A3D', 2))): L = e.lapiz(al, al * .062, col); L.location = (x, y, 0); L.rotation_euler = (0, math.radians(gi), .3 * i)
        random.seed(4)
        for i in range(9): a = random.uniform(.5, .8); bar._caja('papel', (a * .75, a, .006), (random.choice((-1, 1)) * random.uniform(1.0, 3.0), random.uniform(-1.6, 2.6), .006 + .004 * i), bar.mat('papel', '#FFF8EA', .95), .001).rotation_euler = (0, 0, random.uniform(0, 3))
    def disco(e, x=0, z=1.55, r=1.30, col='#FFC53D'):              # sol de papel detrás del artista
        me = bpy.data.meshes.new('disco'); me.from_pydata([(r * math.cos(a), 0, r * math.sin(a)) for a in [i / 64 * math.tau for i in range(64)]], [], [tuple(range(64))]); me.materials.append(bar.mat('disco_p', col, .9, 0, col, .55)); o = bpy.data.objects.new('disco', me); o.location = (x, 2.3, z); e.s.collection.objects.link(o); o.visible_shadow = False; return o
    def lapiz(e, al, r, color):                                  # punta hacia +Z
        n = 6; perf = [(0, 0, 'g'), (r * .92, 0, 'g'), (r * .98, r * 1.1, 'g'), (r * .98, r * 1.2, 'm'), (r * .98, r * 2.2, 'm'), (r, r * 2.25, 'c'), (r, al - r * 3.2, 'c'), (r * .98, al - r * 3.2, 'w'), (r * .30, al - r * .85, 'w'), (r * .30, al - r * .85, 't'), (.0004, al, 't')]; M = dict(g=bar.mat('goma', '#FF7AA8', .8), m=bar.mat('metal_l', '#C9CEDA', .3), c=bar.mat('lap' + color, color, .45), w=bar.mat('madera_l', '#F3C88F', .8), t=bar.mat('mina', '#1B1726', .5)); V_ = [(a * math.cos(i / n * math.tau), a * math.sin(i / n * math.tau), z) for a, z, _ in perf for i in range(n)]
        me = bpy.data.meshes.new('lapiz'); me.from_pydata(V_, [], [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(perf) - 1) for i in range(n)]); [me.materials.append(M[k]) for k in 'gmcwt']
        for f in me.polygons: f.material_index = 'gmcwt'.index(perf[f.index // n + 1][2])
        o = bpy.data.objects.new('lapiz', me); e.s.collection.objects.link(o); return o
    def boina(e):
        me = bpy.data.meshes.new('boina'); n = 40; perf = [(0, .070), (.06, .068), (.11, .055), (.145, .030), (.150, .008), (.128, -.010), (.100, -.018), (.094, -.030), (.086, -.030)]; me.from_pydata([(a * math.cos(i / n * math.tau), a * math.sin(i / n * math.tau) * 1.06, z) for a, z in perf for i in range(n)], [], [((j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n, j * n + i) for j in range(len(perf) - 1) for i in range(n)]); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.materials.append(bar.mat('boina', '#E8203A', .9)); o = e.b = bpy.data.objects.new('boina', me); e.s.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; m_ = o.modifiers.new('g', 'SOLIDIFY'); m_.thickness = .006; o.scale = (1.22, 1.22, 1.45)
        c = bpy.data.objects.new('rabito', bpy.data.meshes.new('rab')); return o
    def pon_boina(e, dx=-.030, dz=.305, lado=-13):
        M = e.p['A']['cabeza']; R = M.to_3x3().normalized(); f, u = -R.col[2] if abs(R.col[2].z) < .7 else -R.col[1], R.col[1]; e.b.location = M.translation + u * dz + R.col[0] * dx; e.b.rotation_quaternion = (Matrix((R.col[0], -R.col[2], R.col[1])).transposed() @ Matrix.Rotation(math.radians(lado), 3, 'Y')).to_quaternion()
    def luz(e, n, de, a, col, w, tam=1.2): return bar._luz(n, de, a, col, w, tam)
    def luces(e, x, z=1.3, k=1.): e.luz('f', (x - 1.4, -3.0, 2.8), (x, 0, z), '#FFF6EC', 190 * k, 1.1); e.luz('l', (x - 1.8, 1.4, 2.4), (x, 0, z), '#FF6FB5', 130 * k, .7); e.luz('r', (x + 1.9, 1.2, 2.3), (x, 0, z), '#7FD0FF', 120 * k, .7)

def agarra(o, M, corre=.085, baja=.030, ang=0.):                 # objeto con eje +Z cruzado en el puño
    R = M.to_3x3().normalized(); ej = Matrix.Rotation(math.radians(ang), 3, R.col[2]) @ R.col[0]; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = ej.to_track_quat('Z', 'Y'); return ej, M.translation + R.col[1] * corre - R.col[2] * baja

# ------------------------------------------------------------------ poses
EPICO = _p((0, .05, .84), m(.24, -.22, 1.82, (-.10, -.10, 1), (.25, 1, 0), (1, .3, -.5), PUNO), m(-.36, -.06, 1.02, (.40, -.30, -.70), (-.9, .1, -.3), (-1, .5, .0), PUNO), pies(.27), inclina=-6, cabeza=4, mira=(0, -3, 1.72))
DIB1 = _p((.02, .04, .82), m(.26, -.50, 1.42, (-.10, -.75, .55), (.2, .5, .8), (1, .2, -.5), PUNO), m(-.34, -.20, 1.10, (.15, -.85, .2), (.1, -.2, 1), (-1, .4, -.3), ABIERTA), pies(.27, .4), inclina=10, cabeza=6, mira=(0, -3, 1.30))
DIB2 = _p((-.02, .04, .80), m(-.02, -.52, 1.22, (-.30, -.80, .35), (.2, .4, .85), (1, .2, -.5), PUNO), m(-.36, -.16, 1.14, (.15, -.85, .2), (.1, -.2, 1), (-1, .4, -.3), ABIERTA), pies(.27, .4), inclina=13, cabeza=-7, mira=(0, -3, 1.26))
MIEDO = _p((.05, .10, .80), m(.36, -.20, 1.17, (.12, -.30, .92), (.05, -.95, .2), (1, .3, -.7), ABIERTA), m(-.26, -.26, 1.12, (-.05, -.35, .90), (-.05, -.95, .2), (-1, .3, -.7), ABIERTA), pies(.17), inclina=-9, ladea=7, cabeza=-4, mira=(-2.4, -1.4, .95))
BAILA1 = _p((-.05, .05, .82), m(.42, -.10, 1.66, (.12, -.15, 1), (0, -1, .1), (.95, .3, -.5), ABIERTA), m(-.40, -.12, 1.12, (-.35, -.4, .8), (0, -1, 0), (-1, .4, -.4), ABIERTA), pies(.28, .5), ladea=-8, cabeza=7, mira=(0, -3, 1.55))
BAILA2 = espejo(BAILA1)

# ------------------------------------------------------------------ planos
def D1(e):                                                       # «He had sixty seconds…»: héroe con boina y lápiz enorme
    e.el(); e.boina(); e.disco(); L = e.lapiz(1.15, .050, '#3FA9FF'); e.luces(0, 1.4)
    def f(t, i):
        k = rebote((t + .02) / .26, 1.3); s = A.mezcla(DIB2, EPICO, k); persona.posa(e.p, coloca(s, V(0, 0, 0), math.radians(-10 + 10 * k))); persona.boca(e.p, .0, 1); e.pon_boina(); ej, c = agarra(L, e.p['A']['mano.L'], ang=8); L.location = c - ej * .50
        im = math.exp(-max(t - .16, 0) * 9) * (t > .16); z = t / 1.2; e.cam(V(-.50, -3.3, .75).lerp(V(.12, -2.35, 1.10), ss(z)) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .03 * im, V(.04, 0, 1.52), 33, math.radians(-8 + 9 * z + 3 * im))
    return f
def D2(e):                                                       # dibuja como loco, de frente
    e.el(); e.boina(); e.disco(0, 1.50, 1.15, '#FF7AB6'); L = e.lapiz(.62, .034, '#3FA9FF'); e.luces(0, 1.4)
    def f(t, i):
        x = t * 5.2; s = A.mezcla(DIB1, DIB2, .5 + .5 * math.sin(x * math.pi)); persona.posa(e.p, coloca(s, V(0, 0, 0), math.radians(6 * math.sin(x * 1.5)))); persona.boca(e.p, .22 + .12 * math.sin(t * 20), 1.); e.pon_boina(); M = e.p['A']['mano.L']; ej, c = agarra(L, M); d = V(.25 * math.sin(x * 3.1), -1, .35 * math.cos(x * 2.7)).normalized(); L.rotation_quaternion = d.to_track_quat('Z', 'Y'); L.location = c - d * .20
        k = t / .8; e.cam(V(-.10, -1.50, 1.02).lerp(V(.12, -1.36, 1.10), k), V(.03, 0, 1.55), 31, math.radians(8 - 16 * k), foco=(0, -.25, 1.5), f=6.)
    return f
def D3(e):                                                       # ¡sale del papel y corre a cámara!
    g = Gato(e); e.luces(0, .8, 1.15); random.seed(2); Pz = []
    for i in range(16): a = random.uniform(.16, .42); o = bar._caja('pedazo', (a, a * .8, .008), (0, 0, 0), bar.mat('papel', '#FFF8EA', .95), .001); o.rotation_mode = 'QUATERNION'; an = random.uniform(-.6, math.pi + .6); Pz.append((o, V(math.cos(an) * random.uniform(1.6, 3.4), random.uniform(-3.4, -1.2), math.sin(an) * random.uniform(1.8, 3.6) + 1), V(random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)).normalized(), random.uniform(4, 9)))
    def f(t, i):
        k = rebote(t / .22, 1.6); u = max(t - .10, 0); y = 1.3 - 4.05 * clamp((t - .18) / 1.36) ** 1.2; g.pose(t, x=.08 * math.sin(t * 8) + .46 * ss((t - .35) / .9), y=y, giro=math.radians(8 * math.sin(t * 7)), salto=.18 * abs(math.sin(t * 9.4)) * (t > .2), aplasta=max(.15, k) * (1 + .09 * math.sin(t * 18.8)), paso=1. * (t > .15), grito=clamp((t - .04) * 9) * (.86 + .14 * math.sin(t * 40)), mira=(.15 * math.sin(t * 9), -.1), ojos=1.25 + .1 * math.sin(t * 30), inclina=8)
        for o, v, ej, w in Pz: o.location = V(0, 1.2, .9) + v * u + V(0, 0, -3.4 * u * u); o.rotation_quaternion = Matrix.Rotation(w * u + w, 3, ej).to_quaternion()
        e.cam(V(.25, -4.2, .72) + V(ruido(t * 10), 0, ruido(t * 10, 4)) * .05, V(-.10, 0, .86 - .02 * t), 34, math.radians(-7 + 9 * t + 2 * math.sin(t * 22)))
    return f
def D4(e):                                                       # «He lives here now.»
    e.el(); e.boina(); g = Gato(e); e.luces(0, 1.0, 1.05)
    def f(t, i):
        s = dict(MIEDO); v = .008 * ruido(t * 24); s['pelvis'] = (.05 + v, .10, .80); mm = ss((t - .62) / .16); s['mira'] = (-2.4 * (1 - mm), -1.4 - 1.6 * mm, .95 + .55 * mm); persona.posa(e.p, coloca(s, V(.62, .10, 0), math.radians(-6))); persona.boca(e.p, .28 + .05 * math.sin(t * 30), .9); e.pon_boina()
        mi = ss((t - .30) / .14); g.pose(t * .6, x=-.42, y=-.05, giro=math.radians(6), aplasta=1 + .02 * math.sin(t * 8), mira=(.95 - .80 * mi, .15 - .15 * mi), ojos=1.12, cola=1.6); k = t / 1.2; e.cam(V(.02, -4.4, 1.02).lerp(V(-.04, -3.8, 1.0), ss(k)), V(-.04, 0, .98), 33, math.radians(2 - 3 * k))
    return f
def D5(e):                                                       # cierre: bailan los dos (transparente, vuelta de 4 tiempos)
    for o in list(e.s.collection.objects):
        if o is not e.c: bpy.data.objects.remove(o)
    e.alfa = 1; e.el(); e.boina(); g = Gato(e); L = e.lapiz(.95, .046, '#FFC53D'); e.luces(0, 1.0, 1.1); r = e.s.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, .45; P = (BAILA1, EPICO, BAILA2, EPICO)
    def f(t, i):
        n = int(t / B + 1e-4) % 4; x = t - int(t / B + 1e-4) * B; s = A.mezcla(P[(n - 1) % 4], P[n], rebote(x / .17)); persona.posa(e.p, coloca(s, V(.78, 0, 0), math.radians(-8), .08 * math.sin(math.pi * clamp(x / .24)))); persona.boca(e.p, .7 * math.exp(-x * 7), .9); e.pon_boina(); ej, c = agarra(L, e.p['A']['mano.L'], ang=8); L.location = c - ej * .42
        k = 1 if n % 2 else -1; g.pose(t, x=-.58, giro=math.radians(8 * k * ss(x / .2)), salto=.13 * math.sin(math.pi * clamp(x / .3)), aplasta=1 - .14 * math.exp(-x * 16) + .07 * math.sin(math.pi * clamp(x / .3)), paso=.55, mira=(.5 * k, .1), ojos=1.12, cola=2.)
        e.cam((0, -8, 1.1), (0, 0, 1.1), 36 * 8 / 5.45); e.c.data.shift_y = (2.60 - 1.1) / 5.45
    return f
PL = dict(D1=(D1, q(3)), D2=(D2, q(2)), D3=(D3, q(4)), D4=(D4, q(3)), D5=(D5, q(4)))
if __name__ == '__main__': corre(PL)
