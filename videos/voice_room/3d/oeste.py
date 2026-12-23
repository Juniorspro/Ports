"""Video 2, One Card: duelo al atardecer.  uso: python oeste.py CARPETA PLANO [--hoja N | --en 0,10 | --ini a --fin b] [--hilos n] [--esc k]"""
from base3d import *
from base3d import _p
B = 60 / 140.; q = lambda a, b: round(b * B * 30) - round(a * B * 30)
GX, RX = -1.05, 1.0                                              # dónde se para cada uno

class Escena(Mundo):
    def __init__(e, S, k):
        super().__init__(S, k); e.cielo([(-1, '#5A2C6E'), (-.02, '#D8557A'), (.03, '#FFB84D'), (.11, '#FF6F4E'), (.25, '#B8337F'), (.46, '#5B2496'), (1, '#241263')], .9); e.sol((-3, 12, 5.2), '#FFB45E', 2.6); e.set()
    def set(e):
        c = lambda n, col, r=.95: bar.mat(n, col, r); import numpy as np; rng = np.random.default_rng(5)
        n = 70; P = [((i / n - .5) * 90, -14 + (j / n) ** 1.6 * 74) for j in range(n + 1) for i in range(n + 1)]; h = lambda x, y: .10 * math.sin(x * .9 + y * .35) * clamp((abs(x) + max(y, 0) - 2.6) / 4) + .55 * math.sin(x * .16 + 1.7) * clamp((y - 8) / 14)
        me = bpy.data.meshes.new('arena'); me.from_pydata([(x, y, h(x, y)) for x, y in P], [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.materials.append(c('arena', '#A9577A')); bpy.context.scene.collection.objects.link(bpy.data.objects.new('arena', me))
        s = bpy.data.meshes.new('disco'); s.from_pydata([(7.6 * math.cos(a), 0, 7.6 * math.sin(a)) for a in [i / 72 * math.tau for i in range(72)]], [], [tuple(range(72))]); s.materials.append(bar.mat('sol_disco', '#FFE9A8', 1, 0, '#FFD873', 2.4)); o = e.disco = bpy.data.objects.new('disco', s); o.location = (0, 58, 6.8); e.s.collection.objects.link(o); o.visible_shadow = False
        for x, y, w, al, t in ((-19, 50, 9, 9.5, .72), (-29, 46, 7, 6.5, .6), (20, 52, 11, 8, .7), (31, 47, 6, 11, .55), (12, 55, 4, 5, .5), (-10.5, 56, 3.6, 4.4, .5)):          # mesetas
            V_ = []; niv = [(0, 1.25), (.45, 1.0), (.47, .86), (.98, .80), (1.0, .74)]; m_ = 14; r = [1 + rng.uniform(-.13, .13) for _ in range(m_)]
            for z, k in niv: V_ += [(x + w / 2 * k * r[i] * math.cos(i / m_ * math.tau), y + w / 3 * k * r[i] * math.sin(i / m_ * math.tau), al * z) for i in range(m_)]
            F = [(j * m_ + i, j * m_ + (i + 1) % m_, (j + 1) * m_ + (i + 1) % m_, (j + 1) * m_ + i) for j in range(len(niv) - 1) for i in range(m_)] + [tuple(range((len(niv) - 1) * m_, len(niv) * m_))]
            me = bpy.data.meshes.new('meseta'); me.from_pydata(V_, [], F); me.materials.append(c('meseta', '#6A2A6B')); e.s.collection.objects.link(bpy.data.objects.new('meseta', me))
        verde = c('cactus', '#2F9C74', .7)
        def tubo(pts, r):
            cu = bpy.data.curves.new('cactus', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); [setattr(p, 'co', (*v, 1)) for p, v in zip(sp.points, pts)]; cu.use_fill_caps = True; cu.materials.append(verde); o = bpy.data.objects.new('cactus', cu); e.s.collection.objects.link(o)
            for v in (pts[0], pts[-1]): b = bpy.data.objects.new('cactus', esf); b.location = v; b.scale = (r,) * 3; e.s.collection.objects.link(b)
        esf = bpy.data.meshes.new('esf'); import bmesh; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=1); bm.to_mesh(esf); [setattr(f, 'use_smooth', True) for f in esf.polygons]; esf.materials.append(verde)
        for x, y, k in ((-3.6, 5.5, 1.25), (4.2, 8.5, 1.6), (-7.5, 15, 2.1), (8.5, 18, 2.0), (2.7, 14, 1.2)):
            tubo([(x, y, -.1), (x, y, 1.9 * k)], .20 * k); arc = lambda sg, z, al: [(x + sg * .15 * k, y, z * k), (x + sg * .45 * k, y, z * k), (x + sg * .56 * k, y, (z + .08) * k), (x + sg * .60 * k, y, (z + .2) * k), (x + sg * .60 * k, y, (z + al) * k)]
            tubo(arc(1, .85, .75), .125 * k); tubo(arc(-1, .65, .55), .115 * k)
        # cartel de la sala
        md = c('madera', '#7A3E1C', .8); mc = c('madera_clara', '#C9783A', .8); f = bpy.data.fonts.load(e.S + '/fuentes/Poppins-800.ttf', check_existing=True); r = bpy.data.objects.new('cartel', None); e.s.collection.objects.link(r); r.location = (0, 4.6, 0); e.cartel = r
        for x in (-2.1, 2.1): bar._caja('poste', (.18, .18, 4.1), (x, 0, 2.0), md, .02, r)
        bar._caja('tabla', (4.9, .14, .86), (0, -.05, 3.72), mc, .03, r); bar._texto('VOICE ROOM', .52, (0, -.16, 3.70), bar.mat('letra', '#FFF4E6', .5, 0, '#FFE2B8', .5), f, r)
    def mesa(e, x=0, y=0):
        md = bar.mat('mesa_m', '#8A4A22', .6); pa = bar.mat('pano', '#1F7A54', .95); r = bpy.data.objects.new('mesa', None); e.s.collection.objects.link(r); r.location = (x, y, 0)
        for perf, mm in (([(0, .70), (.52, .70), (.565, .715), (.575, .745), (.560, .772), (.525, .778)], md), ([(0, .770), (.525, .770)], pa), ([(0, 0), (.26, 0), (.27, .03), (.10, .07), (.065, .20), (.065, .60), (.13, .70)], md)):
            n = 40; V_ = [(a * math.cos(i / n * math.tau), a * math.sin(i / n * math.tau), z) for a, z in perf for i in range(n)]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(perf) - 1) for i in range(n)]; me = bpy.data.meshes.new('mesa'); me.from_pydata(V_, [], F); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.materials.append(mm); o = bpy.data.objects.new('mesa', me); o.parent = r; e.s.collection.objects.link(o)
        random.seed(3); ks = ('r5', 'a1', 'v3', 'y9', 'a2', 'v6', 'y2')
        for i in range(9): o = carta(e.S, ks[i % 7], .17); a = random.uniform(-.5, .5) * (i < 8); pon(o, (x - .10 + random.uniform(-.05, .05) * (i < 8), y + random.uniform(-.05, .05) * (i < 8), .775 + i * .0022), (math.sin(a), math.cos(a), 0))
        for i in range(12): o = carta(e.S, 'v3', .17); pon(o, (x + .17, y + .02, .775 + i * .0024), (math.sin(-.15), math.cos(.15), 0), (0, 0, -1))
    def luz(e, n, de, a, col, w, tam=1.2): return bar._luz(n, de, a, col, w, tam)
    def sombre(e, k=1.2): e.h = sombrero(k=k); return e.h
    def pon_sombrero(e, atras=0., ang=14.):                      # sobre la cabeza de Rezo
        W = mundo_r(e.r); M = W @ e.r['M']['cabeza'] @ e.r['reposo']['cabeza'].inverted(); R = M.to_3x3(); o = e.h; o.location = M @ V(0, -.30 + atras, 1.435); o.rotation_quaternion = (R @ Matrix.Rotation(math.radians(ang), 3, 'X')).to_quaternion()
    def luces_r(e, x, y, giro=0.):                               # luz de personaje
        M = Matrix.Rotation(giro, 3, 'Z'); P = lambda v: tuple(M @ V(*v) + V(x, y, 0)); e.luz('rp', P((-1.2, -2.3, 2.3)), P((0, 0, 1.05)), '#FFF1E2', 92, .9); e.luz('rr', P((1.7, -2.0, 1.0)), P((0, 0, .9)), '#B9A2FF', 34, 1.6); e.luz('rc', P((.9, 1.4, 2.2)), P((0, 0, 1.2)), '#FFC45A', 80, .7)
    def rodadora(e):
        random.seed(8); cu = bpy.data.curves.new('rod', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .011; cu.materials.append(bar.mat('rama', '#7B4A21', .9))
        for i in range(26):
            R = Matrix.Rotation(random.uniform(0, 6.28), 3, V(random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1)).normalized()); r = random.uniform(.17, .30); sp = cu.splines.new('POLY'); sp.points.add(23); sp.use_cyclic_u = True
            for j, p in enumerate(sp.points): a = j / 24 * math.tau; p.co = (*(R @ V(r * math.cos(a) * (1 + .1 * math.sin(3 * a + i)), r * math.sin(a), .05 * math.sin(2 * a + i))), 1)
        o = bpy.data.objects.new('rod', cu); e.s.collection.objects.link(o); return o

# ------------------------------------------------------------------ poses
MESA_L = lambda k=0.: m(.30, -.40, 1.02 + k, (-.25, -1, .25), (.3, 0, 1), (1, .2, -.5), PINZA)
def duelo(t, x=GX):                                              # parado frente a la mesa, cartas contra el pecho
    s = _p((0, .05, .855), m(.20, -.30, 1.16, (-.55, -.18, .82), (.10, -.95, .10), (.9, .2, -.8), PINZA), m(-.33, -.20, .93, (.05, -.35, -.92), (-.95, -.2, 0), (-1, .5, -.1), ABIERTA), pies(.20), inclina=7, mira=(0, -3, 1.22)); s['pelvis'] = (0, .05, .855 + .004 * math.sin(t * 5)); return s
UNO = _p((-.03, .05, .84), m(.40, -.05, 1.44, (-.20, -.10, 1), (.98, .1, .2), (1, .3, -.55), PUNO), m(-.27, -.16, 1.80, (-.10, -.12, 1), (0, 1, .1), (-.9, .3, -.4), PINZA), pies(.27), inclina=-7, ladea=-5, cabeza=5, mira=(0, -3, 1.55))
UNO2 = _p((.05, .05, .80), m(.42, -.08, 1.05, (-.55, -.7, -.35), (.55, -.55, .6), (1, .5, .1), PUNO), m(-.22, -.44, 1.42, (-.05, -.35, 1), (0, 1, .35), (-.9, .2, -.6), PINZA), pies(.29, .5), inclina=3, ladea=7, cabeza=-8, mira=(0, -3, 1.45))
GANO = _p((0, .06, .80), m(.44, -.02, 1.50, (-.20, -.05, 1), (.98, .1, .2), (1, .3, -.5), PUNO), m(-.24, -.30, 1.66, (-.08, -.25, 1), (0, 1, .25), (-.9, .2, -.5), PINZA), pies(.31, .5), inclina=-9, cabeza=0, mira=(0, -3, 1.75))
SUSTO = _p((0, .10, .82), m(.20, -.28, 1.20, (-.28, -.25, .95), (.25, -.95, .15), (1, .2, -.8), PINZA), m(-.20, -.28, 1.20, (.28, -.25, .95), (-.25, -.95, .15), (-1, .2, -.8), PINZA), pies(.24), inclina=-4, mira=(0, -3, 1.45))
PORQUE = _p((0, .02, .86), m(.52, -.12, 1.74, (.35, -.15, .95), (-.15, .95, .1), (.9, .4, -.5), ABIERTA), m(-.52, -.12, 1.74, (-.35, -.15, .95), (.15, .95, .1), (-.9, .4, -.5), ABIERTA), pies(.25), inclina=-16, cabeza=0, mira=(0, -1.8, 4.2))
SUSTO2 = _p((0, .10, .82), m(.30, -.27, 1.15, (.06, -.25, .95), (.10, -.95, .15), (1, .2, -.8), PINZA), m(-.30, -.27, 1.15, (-.06, -.25, .95), (-.10, -.95, .15), (-1, .2, -.8), PINZA), pies(.26), inclina=-4, mira=(0, -3, 1.45))

# ------------------------------------------------------------------ planos
def O1(e):                                                       # el duelo, general: sol enorme, rodadora
    e.el(); e.dino(RX, 0, math.radians(-90)); e.mesa(); e.sombre(); ca = carta(e.S, 'uno', .15); cs = [carta(e.S, 'mas4', .15) for _ in range(3)]; ro = e.rodadora(); e.luz('f', (0, -4.4, 2.6), (0, 0, 1.0), '#FFEBD8', 190, 2.6); e.luz('l', (-3.2, 1.6, 2.2), (GX, 0, 1.2), '#FF8A3A', 120, .8); e.luz('r', (3.2, 1.6, 2.2), (RX, 0, 1.0), '#FF5FA0', 90, .8)
    def f(t, i):
        persona.posa(e.p, coloca(duelo(t), V(GX, 0, 0), math.radians(90))); persona.boca(e.p, 0, 1); en_mano(ca, e.p, 'L', .15, frente=1); pose_rezo(e.r, cab=(10 + 1.2 * math.sin(t * 4), 0, 0), mal=.8, t=t, I=mano_r(1, (.20, -.50, .80), (-.35, -.25, .9), (-.1, 1, .2), (1, .3, -.8))); e.pon_sombrero()
        for j, c in enumerate(cs): en_garra(c, e.r, 'I', .15, ang=(j - 1) * 16, lado=(j - 1) * .012); c.rotation_quaternion = c.rotation_quaternion @ Matrix.Rotation(math.pi, 3, 'Y').to_quaternion()
        x = -2.6 + 3.1 * t; ro.location = (x, -1.75, .30 + .16 * abs(math.sin(t * 5.2))); ro.rotation_euler = (0, x * 3.4, .3); k = t / .86; e.cam(V(0, -6.9, .42).lerp(V(0, -6.35, .50), k), V(0, 0, 1.55), 40, math.radians(-2 + 2 * k))
    return f
def O2(e):                                                       # ojos de él
    e.el(); e.dino(RX, 0, math.radians(-90)); e.luz('f', (.4, -1.9, 1.95), (GX, 0, 1.6), '#FFE0BC', 55, .5); e.luz('b', (-2.2, 1.0, 2.2), (GX, 0, 1.6), '#FF7A2A', 110, .5); e.r['raiz'].location.x = 9
    def f(t, i): persona.posa(e.p, coloca(duelo(t), V(GX, 0, 0), math.radians(90))); persona.boca(e.p, 0, 1); c = V(*e.p['A']['cabeza'].translation) + Z * .115; k = t / .86; e.cam(c + V(.92, -.52 + .10 * k, -.05), c + V(0, -.01, .0), 122 + 16 * k, math.radians(3 - 4 * k), foco=c + V(.10, -.05, 0), f=9.)
    return f
def O3(e):                                                       # ojos de Rezo bajo el ala
    e.dino(RX, 0, 0); e.sombre(); e.luces_r(RX, 0)
    def f(t, i): k = t / .86; pose_rezo(e.r, cab=(15 - 9 * ss(t / .5), -5, -22), mal=1., ojos=1 - .95 * math.exp(-((t - .50) / .05) ** 2), ceja=0, sonrisa=.3, t=t, mira=.8); e.pon_sombrero(); e.cam(V(RX - .10, -2.35, 1.10).lerp(V(RX - .02, -2.25, 1.12), k), V(RX + .10, -.35, 1.235), 104 + 12 * k, math.radians(-4 + 5 * k), foco=(RX + .15, -.50, 1.2), f=7.)
    return f
def O4(e):                                                       # la mesa entre los dos: la mano baja una carta
    e.el(); e.dino(RX, 0, math.radians(-90)); e.mesa(); e.sombre(); ca = carta(e.S, 'uno', .15); cs = [carta(e.S, 'mas4', .15) for _ in range(3)]; e.luz('f', (0, -3.4, 2.5), (0, 0, .9), '#FFEBD8', 150, 1.8); e.luz('l', (-2.4, 1.6, 2.2), (GX, 0, 1.2), '#FF8A3A', 90, .8); e.luz('r', (2.4, 1.6, 2.2), (RX, 0, 1.0), '#FF5FA0', 70, .8)
    def f(t, i):
        persona.posa(e.p, coloca(duelo(t), V(GX, 0, 0), math.radians(90))); persona.boca(e.p, 0, 1); en_mano(ca, e.p, 'L', .15, frente=1); pose_rezo(e.r, cab=(8, 0, 0), mal=.8, t=t, I=mano_r(1, (.20, -.50, .80), (-.35, -.25, .9), (-.1, 1, .2), (1, .3, -.8))); e.pon_sombrero()
        for j, c in enumerate(cs): en_garra(c, e.r, 'I', .15, ang=(j - 1) * 16, lado=(j - 1) * .012); c.rotation_quaternion = c.rotation_quaternion @ Matrix.Rotation(math.pi, 3, 'Y').to_quaternion()
        k = ss(t / .86); e.cam(V(-.30, -2.0, 1.02).lerp(V(.05, -1.35, 1.36), k), V(0, .1, .92 - .08 * k), 27, math.radians(5 - 6 * k), foco=(0, 0, .8), f=3.)
    return f
def O5(e):                                                       # «ONE!» y giro
    e.el(); ca = carta(e.S, 'uno', .21); e.luz('f', (GX - 1.3, -3.2, 2.5), (GX, 0, 1.25), '#FFF3E8', 190, 1.1); e.luz('l', (GX - 1.6, 1.8, 2.3), (GX, 0, 1.3), '#FF7A2A', 170, .7); e.luz('r', (GX + 1.7, 1.5, 2.2), (GX, 0, 1.2), '#FF5FA0', 110, .7)
    def f(t, i):
        g1 = ss((t - .56) / .44); s = A.mezcla(A.mezcla(UNO2, UNO, rebote((t + .05) / .16)), UNO2, ss((t - .84) / .18)); yaw = -math.tau * g1; y = .13 * math.sin(math.pi * clamp((t + .03) / .28)) + .10 * math.sin(math.pi * clamp((t - .62) / .36)); persona.posa(e.p, coloca(s, V(GX, 0, 0), yaw, y)); b = max(clamp(1 - (t - .32) / .10) * (t > .02), (.45 + .55 * abs(math.sin(t * 13))) * (1.0 < t < 1.68)); persona.boca(e.p, b * .95, .85); en_mano(ca, e.p, 'R', .21); g = math.exp(-max(t - .03, 0) * 9) + (t > 1.02) * math.exp(-(t - 1.02) * 9); sh = V(ruido(t * 9), 0, ruido(t * 9, 4)) * .03 * g
        k = t / 1.71; e.cam(V(GX - .25, -4.0, .62).lerp(V(GX + .30, -3.3, .85), ss(k)) + sh, V(GX, 0, 1.24), 42 * (1 + .06 * g), math.radians(-6 + 10 * k + 3 * g))
    return f
def O6(e):                                                       # «I'm gonna WIN!» desde abajo
    e.el(); ca = carta(e.S, 'uno', .21); e.luz('f', (GX - 1.2, -2.6, 2.3), (GX, 0, 1.4), '#FFF3E8', 150, .9); e.luz('l', (GX - 1.6, 1.8, 2.3), (GX, 0, 1.3), '#FF7A2A', 170, .7); e.luz('r', (GX + 1.7, 1.5, 2.2), (GX, 0, 1.2), '#FF5FA0', 110, .7)
    def f(t, i):
        x = t / B; n = int(x); u = (x - n) * B; P = (UNO2, GANO, UNO, GANO); s = A.mezcla(P[(n - 1) % 4], P[n % 4], rebote(u / .15)); salto = .11 * math.sin(math.pi * clamp(u / .26)) ; persona.posa(e.p, coloca(s, V(GX, 0, 0), math.radians(8 * math.sin(t * 5)), salto)); persona.boca(e.p, (.35 + .65 * abs(math.sin(t * 11))) * (.33 < t < 1.46), .9); en_mano(ca, e.p, 'R', .21)
        im = math.exp(-u * 9); e.cam(V(GX + .22, -2.05, .60) + V(0, .30, .02) * (t / 1.7) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .02 * im, V(GX - .06, 0, 1.50), 33 * (1 + .05 * im), math.radians(7 * math.sin(t * 3.6)))
    return f
def O7(e):                                                       # «Are you, though?»
    e.dino(RX, 0, 0); e.sombre(); e.luces_r(RX, 0)
    HA = [(.06, .30), (.30, .20), (.46, .55), (.72, .25), (.90, .6)]
    def f(t, i):
        k = ss((t - .02) / .55); b = max(math.exp(-((t - c) / .07) ** 2) * a for c, a in HA); pose_rezo(e.r, cab=(27 - 26 * k, -9 * k, -20 + 3 * k), mal=1., ojos=ss((t - .10) / .25), sonrisa=.15 + .65 * ss((t - .5) / .4), boca=b, t=t, mira=.75, ceja=.25 * ss((t - .7) / .15)); e.pon_sombrero(); k2 = t / 1.3
        e.cam(V(RX - .22, -2.55, .98).lerp(V(RX - .10, -1.72, 1.10), ss(k2)), V(RX - .03, -.25, 1.16), 46, math.radians(-7 + 7 * k2), foco=(RX, -.5, 1.15), f=3.2)
    return f
def O8(e):                                                       # saca el +4… y son tres
    e.dino(RX, 0, 0); e.sombre(); e.luces_r(RX, 0); cs = [carta(e.S, 'mas4', .40) for _ in range(3)]
    def f(t, i):
        k = rebote((t - .10) / .30, 1.6); a = rebote((t - .80) / .22, 1.8); mu = V(.36, -.52, .52).lerp(V(.40, -.62, .86), k); pose_rezo(e.r, cab=(2, -9 - 4 * a, -19), mal=1. - .25 * a, sonrisa=.75 + .25 * a, boca=.5 * a * (.6 + .4 * math.sin(t * 24)), t=t, mira=.8, I=mano_r(1, mu, (.10 - .1 * k, -.18, 1), (.02, -1, -.18), (1, .2, -.8)), cI=62, ceja=.4 * a); e.pon_sombrero()
        for j, c in enumerate(cs): en_garra(c, e.r, 'I', .40, ang=-6 + (j - 1) * 24 * a, corre=.02, lado=(1 - j) * .006 - .004)
        im = math.exp(-abs(t - .30) * 12) * (t > .3) + math.exp(-abs(t - .92) * 10) * (t > .92); e.cam(V(RX + .06, -2.30, 1.02) + V(0, .30, .02) * (t / 1.3), V(RX + .20, -.25, 1.12), 36 * (1 + .05 * im), math.radians(5 - 5 * t))
    return f
def O9(e):                                                       # «No. No, no, no…»: vértigo
    e.el(); ca = carta(e.S, 'uno', .16); e.luz('f', (GX - .9, -2.2, 2.1), (GX, 0, 1.6), '#FFF3E8', 95, .7); e.luz('l', (GX - 1.6, 1.4, 2.3), (GX, 0, 1.5), '#FF5FA0', 130, .6); e.luz('r', (GX + 1.5, 1.4, 2.2), (GX, 0, 1.4), '#FF7A2A', 120, .6)
    NO = [(.0, .20), (.95, 1.12), (1.14, 1.30), (1.33, 1.50), (1.55, 1.85)]
    def f(t, i):
        g = 0; b = 0
        for a_, c_ in NO:
            if a_ <= t < c_: b = .35 + .55 * (t > .9)
        g = math.sin((t - .92) * 32) * clamp((t - .92) * 6) * .55 if t > .92 else 0.; s = dict(SUSTO); s['mira'] = (g, -3, 1.52 - .12 * (t < .9)); s['pelvis'] = (.02 * g, .10 + .05 * t, .82); persona.posa(e.p, coloca(s, V(GX, 0, 0), 0)); persona.boca(e.p, b, .8); en_mano(ca, e.p, 'R', .16, frente=1); k = ss(t / 1.25); l = lerp(78, 24, k); D = .98 * l / 36 + .02; c = V(GX, -.06, 1.58)
        e.cam(c + V(.03, -max(D, .60), -.04), c, l, math.radians(-3 + 7 * k + 2 * g))
    return f
def _caida(e, N, sem, al=.17):                                    # lluvia de cartas: [objeto, x, y, z0, vel, fase, eje]
    random.seed(sem); ks = ('mas4', 'r5', 'a1', 'v3', 'y9', 'a2', 'v6', 'y2', 'mas4', 'comodin'); return [(carta(e.S, ks[i % 10], al), random.uniform(-1.5, 1.5), random.uniform(-1.7, 1.5), random.uniform(1.8, 6.2), random.uniform(2.2, 3.4), random.uniform(0, 6.28), V(random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, .4)).normalized()) for i in range(N)]
def _llueve(L, t, x0, piso):
    for o, x, y, z, v, a, ej in L:
        if abs(x) < .55 and y < .45: x = math.copysign(.55 + abs(x) * .8, x or 1)          # la cara queda libre
        zz = z + 1.6 - v * t; zz = (zz - piso) % 6.4 + piso; o.location = (x0 + x + .16 * math.sin(t * 3 + a), y + .16 * math.cos(t * 2.6 + a), zz); o.rotation_quaternion = Matrix.Rotation(a + t * 5.5, 3, ej).to_quaternion()
def _pila(e, x0, N=1000, R=1.75, H=1.25, sem=2, al=.20):           # montaña de cartas
    random.seed(sem); r = bpy.data.objects.new('pila', None); e.s.collection.objects.link(r); r.location = (x0, 0, 0); al_ = lambda d: H * (math.exp(-(d / (R * .52)) ** 2) - .025); n = 48; P = [(0, 0, al_(0) - .05)] + [(R * j / 12 * math.cos(i / n * math.tau), R * j / 12 * math.sin(i / n * math.tau), al_(R * j / 12) - .05) for j in range(1, 13) for i in range(n)]
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + (j - 1) * n + i, 1 + j * n + i, 1 + j * n + (i + 1) % n, 1 + (j - 1) * n + (i + 1) % n) for j in range(1, 12) for i in range(n)]; me = bpy.data.meshes.new('pila'); me.from_pydata(P, [], F); me.materials.append(bar.mat('pila_m', '#24305C', .9)); o = bpy.data.objects.new('pila_b', me); o.parent = r; e.s.collection.objects.link(o)
    ks = ('mas4', 'r5', 'a1', 'v3', 'y9', 'mas4', 'a2', 'v6', 'y2', 'mas4')
    for i in range(N):
        d = R * random.random() ** .72 * .98; a = random.uniform(0, math.tau); h = .02; g = (al_(d + h) - al_(d - h)) / (2 * h); no = V(-g * math.cos(a), -g * math.sin(a), 1).normalized(); no = (no + V(random.gauss(0, .22), random.gauss(0, .22), 0)).normalized(); o = carta(e.S, ks[i % 10], al); o.parent = r; b = random.uniform(0, math.tau); up = V(math.cos(b), math.sin(b), 0); pon(o, (d * math.cos(a), d * math.sin(a), al_(d) - .02 + random.uniform(0, .035)), up, no if random.random() < .8 else -no)
    return r
def O10(e):                                                      # «ANOTHER one?!»: abanico enorme y un +4 en la cara
    e.el(); ks = ('uno', 'mas4', 'a1', 'v3', 'y9', 'a2', 'v6', 'y2', 'r5'); F1 = [carta(e.S, k, .20) for k in ks[:5]]; F2 = [carta(e.S, k, .20) for k in ks[4:]]; pa = carta(e.S, 'mas4', .26); e.luz('f', (GX - 1.0, -2.4, 2.2), (GX, 0, 1.5), '#FFF3E8', 120, .8); e.luz('l', (GX - 1.6, 1.4, 2.3), (GX, 0, 1.5), '#FF5FA0', 130, .6); e.luz('r', (GX + 1.5, 1.4, 2.2), (GX, 0, 1.4), '#FF7A2A', 120, .6)
    def f(t, i):
        s = dict(SUSTO2); im = math.exp(-max(t - .16, 0) * 9) * (t > .16); s['mira'] = (0, -3, 1.45 + 1.1 * im); s['inclina'] = -4 - 9 * im; s['pelvis'] = (0, .10 + .05 * im, .82); persona.posa(e.p, coloca(s, V(GX, 0, 0), 0)); persona.boca(e.p, .9 * clamp((t - .24) * 12) * (.55 + .45 * abs(math.sin(t * 12))), .9); c = V(*e.p['A']['cabeza'].translation) + Z * .10
        for j, o in enumerate(F1): en_mano(o, e.p, 'L', .20, frente=-1, ang=(j - 2) * 17); o.location += V(0, -.004 * j, 0)
        for j, o in enumerate(F2): en_mano(o, e.p, 'R', .20, frente=-1, ang=(j - 2) * 17); o.location += V(0, -.004 * j, 0)
        k = clamp(t / .16); u = max(t - .20, 0); p = V(GX + .9, -2.6, 2.1).lerp(c + V(0, -.20, .03), k ** 1.5) if t < .20 else c + V(.10 * u, -.20 - .5 * u, .03 - 3.6 * u * u); pon(pa, p, (math.sin(k * 9.42) * (t < .16) + .12, 0, 1) if t < .20 else (.12 + u, -2.4 * u, 1), (0, -1, .1)); e.cam(V(GX + .02, -2.25 + .35 * t, 1.42) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .035 * im, V(GX, 0, 1.50), 41, math.radians(5 - 8 * t + 4 * im))
    return f
def O11(e):                                                      # «WHYYYY»: hundido en cartas, la grúa se aleja
    e.el(); r = _pila(e, GX); L = _caida(e, 110, 4); e.luz('f', (GX - 1.6, -2.8, 3.6), (GX, 0, 1.5), '#FFF3E8', 260, 1.2); e.luz('l', (GX - 2.0, 1.8, 2.6), (GX, 0, 1.3), '#FF5FA0', 80, .8); e.luz('r', (GX + 2.0, 1.6, 2.4), (GX, 0, 1.3), '#FF7A2A', 190, .8)
    def f(t, i):
        k = ss(t / 2.3); s = dict(PORQUE); v = .02 * ruido(t * 6); s['mira'] = (v * 9, -1.6, 4.0); s['pelvis'] = (v, .02, .86); persona.posa(e.p, coloca(s, V(GX, 0, -.02), math.radians(6 * math.sin(t * 2.2)))); persona.boca(e.p, clamp(t * 14) * clamp((2.85 - t) * 6) * (.93 + .07 * math.sin(t * 40)), 1.05); r.location.z = -.62 + .62 * k; _llueve(L, t, GX, .2); q_ = ss(t / 2.9); e.cam(V(GX + .10, -1.55, 2.30).lerp(V(GX + .30, -3.1, 3.75), q_ ** .8), V(GX, -.05, 1.58).lerp(V(GX, -.05, 1.20), q_), lerp(38, 44, q_), math.radians(-8 + 26 * q_))
    return f
def O12(e):                                                      # Rezo arriba de la montaña; asoma una mano
    e.el(); e.dino(RX, 0, 0); r = _pila(e, RX, N=950, H=1.02); e.sombre(); e.r['raiz'].location.z = .93; e.luz('rp', (RX - 1.4, -2.9, 3.0), (RX, 0, 1.9), '#FFF1E2', 120, 1.); e.luz('rr', (RX + 1.9, -2.4, 1.6), (RX, 0, 1.4), '#B9A2FF', 45, 1.6); e.luz('rc', (RX + 1.0, 1.6, 3.2), (RX, 0, 2.0), '#FFC45A', 120, .7); e.luz('rd', (RX - 1.6, 1.6, 2.6), (RX, 0, 1.6), '#FF5FA0', 120, .7); L = _caida(e, 26, 9)
    HB = [(.05, .25, .6), (.30, .62, .5), (.72, 1.22, .8)]
    def f(t, i):
        x = t / B; u = (x % 1) * B; sal = .085 * math.sin(math.pi * clamp(u / .30)); ap = 1 - .10 * math.exp(-u * 16) + .05 * math.sin(math.pi * clamp(u / .3)); b = max([a * (.5 + .5 * abs(math.sin((t - i0) * 15))) for i0, i1, a in HB if i0 <= t < i1] or [0]); o = math.sin(t * 9)
        pose_rezo(e.r, cab=(-4, -12 + 5 * math.sin(t * math.pi / B), -10), mal=.0, sonrisa=1., boca=b, t=t, mira=.7, ceja=.5, ojos=1., salto=sal, aplasta=ap, I=mano_r(1, (.46 + .03 * o, -.38, 1.02), (.30 + .42 * o, -.18, .90), (-.10, -1, -.15), (1, .5, -.5)), cI=10); e.pon_sombrero(ang=10)
        s = dict(PORQUE); w = math.sin(t * 7); s['mano.R'] = ((-.20, -.45, 1.76), (.25 * w, -.1, 1), (0, 1, .1)); persona.posa(e.p, coloca(s, V(RX - .52, -.98, -1.20), 0)); _llueve(L, t, RX, .6); k = ss(t / 1.7); e.cam(V(RX - .25, -4.4, 1.35).lerp(V(RX - .02, -3.65, 1.62), k), V(RX - .06, -.1, 1.50), 38, math.radians(4 - 5 * k))
    return f
def O13(e):                                                      # cierre: los dos bailan con las cartas (transparente)
    for o in list(e.s.collection.objects): 
        if o is not e.c and not o.name.startswith('sol'): bpy.data.objects.remove(o)
    e.alfa = 1; e.el(); e.dino(.64, 0, 0); e.sombre(); e.r['raiz'].location.x = .64; cs = [carta(e.S, 'mas4', .24) for _ in range(3)]; ca = carta(e.S, 'uno', .21); e.luces_r(.64, 0); e.luz('f', (-2.2, -3.2, 2.9), (-.7, 0, 1.2), '#FFF0DE', 150, 1.); e.luz('l', (-2.2, 1.8, 2.4), (-.7, 0, 1.2), '#FF8A2A', 150, .8); r = e.s.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, .45; P = (UNO, UNO2, GANO, espejo(DISCO), UNO, GANO, UNO2, DISCO, UNO, GANO, UNO2)
    def f(t, i):
        n = min(int(t / B + 1e-4), 10); x = t - n * B; s = A.mezcla(P[(n - 1) % 11], P[n], rebote(x / .18)); persona.posa(e.p, coloca(s, V(-.70, 0, 0), math.radians(10), .08 * math.sin(math.pi * clamp(x / .24)))); persona.boca(e.p, .7 * math.exp(-x * 7), .9); en_mano(ca, e.p, 'R', .21); sal = .085 * math.sin(math.pi * clamp(x / .30)); k = 1 if n % 2 else -1
        pose_rezo(e.r, cab=(-3, 10 * k * ss(x / .25) - 10 * k * (1 - ss(x / .25)), -14), sonrisa=1., boca=.35 + .3 * math.cos(x * 14), t=t, mira=.6, ceja=.4, salto=sal, aplasta=1 - .09 * math.exp(-x * 16) + .05 * math.sin(math.pi * clamp(x / .3)), I=mano_r(1, (.42, -.42, .98), (.10 + .2 * k, -.18, 1), (0, -1, -.18), (1, .4, -.6)), cI=60); e.pon_sombrero(ang=10)
        for j, c in enumerate(cs): en_garra(c, e.r, 'I', .24, ang=(j - 1) * 24, lado=(1 - j) * .006)
        e.cam((0, -8, 1.1), (0, 0, 1.1), 36 * 8 / 5.45); e.c.data.shift_y = (2.60 - 1.1) / 5.45
    return f
PL = dict(O1=(O1, q(0, 2)), O2=(O2, q(2, 4)), O3=(O3, q(4, 6)), O4=(O4, q(6, 8)), O5=(O5, q(21, 25)), O6=(O6, q(25, 29)), O7=(O7, q(29, 32)), O8=(O8, q(32, 35)), O9=(O9, q(35, 38)), O10=(O10, q(41, 43)), O11=(O11, q(45, 52)), O12=(O12, q(52, 56)), O13=(O13, q(67, 78)))
if __name__ == '__main__': corre(PL)
