"""Planos 3D del video.  uso: python planos3d.py CARPETA PLANO [--hoja N] [--ini a --fin b] [--hilos n] [--esc k]
Cada plano hornea todas las poses a claves (así hay desenfoque de movimiento) y retoma donde quedó: saltea los cuadros ya hechos."""
import sys, os, math, argparse, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector
import bar, persona, actuacion as A

V = lambda *a: Vector(a); Z = V(0, 0, 1); B = 60 / 172.265625; FPS = 30
PULSOS = dict(S3=(9, 11), S4=(11, 13), S5=(13, 15), S6=(15, 22), S7=(22, 24), S8=(24, 31), S9=(31, 34), S10=(34, 39), S11=(39, 43), S12=(43, 45), S18=(75, 83))
CUAD = {k: (round(a * B * FPS), round(b * B * FPS)) for k, (a, b) in PULSOS.items()}
ap = argparse.ArgumentParser(); ap.add_argument('S'); ap.add_argument('plano'); ap.add_argument('--hoja', type=int, default=0); ap.add_argument('--ini', type=int, default=0); ap.add_argument('--fin', type=int, default=9999); ap.add_argument('--hilos', type=int, default=4); ap.add_argument('--esc', type=float, default=1.); ap.add_argument('--sal', default='r3d'); ap.add_argument('--borde', default='')      # borde x0,x1,y0,y1 (0 a 1): sólo esa zona, para retoques

ss = A.ease
def tramo(t, a, b): return ss((t - a) / (b - a))
def rebote(x, k=1.9):                                            # llega, se pasa y vuelve
    if x <= 0: return 0.
    if x >= 1: return 1.
    x -= 1; return x * x * ((k + 1) * x + k) + 1
def ruido(t, s=0): return math.sin(t * 7.1 + s) * .5 + math.sin(t * 12.7 + s * 2.3) * .3 + math.sin(t * 19.3 + s * 4.1) * .2

class Esc:
    def __init__(e, S, plano):
        bpy.ops.wm.read_factory_settings(use_empty=True); e.S, e.k = S, plano; s = e.s = bpy.context.scene; e.t = {}; e.mov = []
        if plano == 'S18': bar.luces(); e.d = {'taco': bar.taco()}
        else: e.d = bar.todo()
        c = e.c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c; c.data.clip_start = .02; c.rotation_mode = 'QUATERNION'; e.d['taco'].rotation_mode = 'QUATERNION'; e.mov = [c, e.d['taco']] + [e.d[b] for b in ('blanca', 'ocho') if b in e.d]
        e.lente = []
    def persona(e): e.p = persona.crea(e.S + '/rz/assets/avatar-g1.glb'); e.mov += e.p['boca']; e.luz_p(); return e.p
    def luz_p(e):                                                # luz propia del protagonista: principal cálida y contorno violeta
        co = e.heroe = bpy.data.collections.new('heroe'); [co.objects.link(o) for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and (o.name.startswith(('persona', 'mano.', 'labio', 'lengua', 'dientes', 'aro', 'patilla', 'puente')) or o is e.d['taco'])]
        if e.k != 'S18': e.sola(bar._luz('clave_p', (.55, -3.05, 2.35), (-.95, -1.80, 1.15), '#FFF3E8', 95, .8)); e.sola(bar._luz('borde_p', (-2.35, -.75, 2.3), (-.95, -1.85, 1.2), '#9A7BFF', 90, .5))
    def sola(e, l): l.light_linking.receiver_collection = e.heroe    # esta luz ilumina sólo al protagonista
    def pared_sur(e):
        r = bpy.data.objects['bar']; m = bpy.data.objects['pared_izq'].data.materials[0]; bar._pared('pared_sur', (2.8, -3.6), (-2.8, -3.6), 3.1, m, r); f = bpy.data.fonts.load(e.S + '/fuentes/Poppins-800.ttf', check_existing=True)
        n = bar.mat('neon_naranja', '#F97316'); az = bar.mat('neon_cian2', '#35D6FF', .4, 0, '#35D6FF', 1.6)
        bar._texto('100%', .34, (-.95, -3.52, 2.12), n, f, r, rz=math.pi); lg = bar._texto('LEGIT', .31, (-.95, -3.52, 1.83), az, f, r, rz=math.pi, grosor=.001); lg.data.offset = -.0075; lg.data.space_character = 1.12
        for x in (.9, 1.5): bar._tubo([(x + .22 * math.cos(q / 24 * math.tau), -3.53, 1.75 + .22 * math.sin(q / 24 * math.tau)) for q in range(24)], .012, n if x < 1 else az, r, True)
        l = bar._luz('sur', (-.6, -2.6, 2.7), (-.9, -3.6, 1.2), '#C86BFF', 18, 1.2); e.sola(bar._luz('cara', (.45, .1, 1.75), (-.75, -1.65, 1.2), '#FFF3E8', 42, .5))
    def cam(e, de, a, lente=35, rueda=0., foco=None, f=2.8):
        q = (V(*a) - V(*de)).to_track_quat('-Z', 'Y') @ Matrix.Rotation(rueda, 3, 'Z').to_quaternion(); c = e.c
        if c.rotation_quaternion.dot(q) < 0: q.negate()
        c.location = de; c.rotation_quaternion = q; c.data.lens = lente
        if foco is not None: c.data.dof.use_dof = True; c.data.dof.focus_distance = (V(*foco) - V(*de)).length; c.data.dof.aperture_fstop = f
    def taco(e, loc, dirp):
        t = e.d['taco']; q = V(*dirp).to_track_quat('Y', 'Z')
        if t.rotation_quaternion.dot(q) < 0: q.negate()
        t.location = loc; t.rotation_quaternion = q
    def tarjeta(e, alto, marco=.016):
        """El video parado sobre la baranda: recorte con borde blanco, canto naranja y piecito."""
        w = alto * 576 / 900; me = bpy.data.meshes.new('tj'); me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, alto), (-w / 2, 0, alto)], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
        r = bpy.data.objects.new('tarjeta', None); e.s.collection.objects.link(r); o = bpy.data.objects.new('tj', me); e.s.collection.objects.link(o); o.parent = r; o.location = (0, -.0075, marco)
        m = bpy.data.materials.new('video'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); tx = e.tx = nt.nodes.new('ShaderNodeTexImage'); em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tx.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], ou.inputs[0]); em.inputs[1].default_value = 1.05; me.materials.append(m)
        blanco = bar.mat('papel', '#FFFFFF', .5, 0, '#FFFFFF', .35); nar = bar.mat('canto', '#F97316', .5, 0, '#F97316', .5); bar._caja('tj_m', (w + 2 * marco, .010, alto + 2 * marco), (0, 0, marco + alto / 2), blanco, .004, r); bar._caja('tj_s', (w + 2 * marco, .010, alto + 2 * marco), (.012, .012, marco + alto / 2 - .010), nar, .004, r); bar._caja('tj_p', (w * .5, .085, .010), (0, .012, .005), nar, .003, r); r.rotation_mode = 'QUATERNION'; e.tar = r; e.mov.append(r); return r
    def pon_tarjeta(e, loc, giro, k=1., aplasta=1., rueda=0.):
        e.tar.location = loc; e.tar.rotation_quaternion = (Matrix.Rotation(giro, 3, 'Z') @ Matrix.Rotation(rueda, 3, 'Y')).to_quaternion(); q = k; e.tar.scale = (q * (2 - aplasta), q, q * aplasta)
    def video(e, pre, i):
        n = len([f for f in os.listdir(e.S + '/clip') if f.startswith(pre + '_')]); im = bpy.data.images.load(f'{e.S}/clip/{pre}_{min(max(i, 0), n - 1) + 1:03d}.jpg', check_existing=True)
        if e.tx.image is not im:
            v = e.tx.image; e.tx.image = im
            if v and not v.users: bpy.data.images.remove(v)
    def hornea(e, fn, n):
        ob = e.mov; ao = getattr(e, 'p', {}).get('esq'); q0 = {}
        for f in range(-1, n + 1):
            fn(f / FPS, f)
            for o in ob:
                o.keyframe_insert('location', frame=f); o.keyframe_insert('scale', frame=f)
                if o.rotation_mode == 'QUATERNION': o.keyframe_insert('rotation_quaternion', frame=f)
                o.keyframe_insert('hide_render', frame=f)
            e.c.data.keyframe_insert('lens', frame=f)
            if e.c.data.dof.use_dof: e.c.data.dof.keyframe_insert('focus_distance', frame=f)
            if ao:
                for b in ao.pose.bones:
                    q = b.rotation_quaternion
                    if b.name in q0 and q0[b.name].dot(q) < 0: b.rotation_quaternion = -q
                    q0[b.name] = b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion', frame=f)
                    if b.name == 'pelvis' or b.name.startswith(('brazo', 'pie')): b.keyframe_insert('location', frame=f)
        for a in bpy.data.actions:
            for cu in (cu for la in a.layers for st in la.strips for cb in st.channelbags for cu in cb.fcurves):
                for k in cu.keyframe_points: k.interpolation = 'LINEAR'

# ------------------------------------------------------------------ poses del festejo (en local: mira a -Y, pies en el origen)
def _p(pelvis, L, R, pies, **k):
    s = dict(pelvis=pelvis, frente=(0, -1, 0), cadera=.6, inclina=k.pop('inclina', 0), ladea=k.pop('ladea', 0), gira_pecho=k.pop('gira', 0), cabeza=k.pop('cabeza', 0), mira=k.pop('mira', (0, -3, 1.5)))
    s.update({'mano.L': L[:3], 'codo.L': L[3], 'dedos.L': L[4], 'mano.R': R[:3], 'codo.R': R[3], 'dedos.R': R[4], 'pie.L': pies[0], 'pie.R': pies[1], 'rodilla.L': (.45, -1, 0), 'rodilla.R': (-.45, -1, 0)}); return s
PUNO = {'indice': (-74, -98, -55, 0), 'medio': (-76, -98, -58, 0), 'anular': (-76, -98, -58, 0), 'menique': (-76, -98, -58, 0), 'pulgar_dir': ((.75, .42, -.50), (.60, -.25, -.75), (.10, -.80, -.55))}
APUNTA = {'indice': (0, -3, -2, 0), 'medio': (-72, -98, -58, 0), 'anular': (-74, -98, -58, 0), 'menique': (-74, -98, -58, 0), 'pulgar_dir': ((.55, .70, .45), (.45, .80, .40), (.40, .85, .35))}
ABIERTA = {'indice': (6, -6, -4, 6), 'medio': (4, -8, -5, 0), 'anular': (3, -9, -6, -7), 'menique': (2, -10, -7, -14), 'pulgar_dir': ((.55, .80, .1), (.60, .78, .1), (.62, .77, .1))}
def pies(a, abre=.35, z=.105): return ((a, .06, z), (abre, -1, 0)), ((-a, .06, z), (-abre, -1, 0))
def m(x, y, z, d, n, c, k): return (x, y, z), d, n, c, k
def espejo(s):
    e = lambda v: (-v[0], v[1], v[2]) if v is not None else None; o = dict(s); o['mira'] = e(s['mira']); o['pelvis'] = e(s['pelvis'])
    for k in ('ladea', 'gira_pecho', 'cabeza'): o[k] = -s[k]
    for a, b in (('L', 'R'), ('R', 'L')):
        o['mano.' + a] = tuple(e(v) for v in s['mano.' + b]); o['pie.' + a] = tuple(e(v) for v in s['pie.' + b])
        for q in ('codo.', 'rodilla.'): o[q + a] = e(s[q + b])
        o['dedos.' + a] = s['dedos.' + b]
    return o
FLEX = _p((0, .05, .79), m(.425, -.03, 1.475, (-.22, -.05, 1), (.98, .1, .2), (1, .3, -.55), PUNO), m(-.425, -.03, 1.475, (.22, -.05, 1), (-.98, .1, .2), (-1, .3, -.55), PUNO), pies(.27), inclina=-6)
DISCO = _p((.075, .03, .845), m(.285, -.03, .955, (-.75, -.35, -.55), (.55, -.55, .6), (1, .55, .1), PUNO), m(-.46, -.10, 1.625, (-.62, -.12, .78), (-.55, .75, -.35), (-.5, .6, -.6), APUNTA), pies(.215), ladea=13, cabeza=-9, gira=-10, mira=(-.7, -3, 1.9))
PIUM = _p((0, .10, .66), m(.185, -.40, 1.10, (-.12, -1, .04), (.80, 0, .6), (.9, .2, -.6), APUNTA), m(-.185, -.33, 1.02, (.12, -1, .04), (-.80, 0, .6), (-.9, .2, -.6), APUNTA), pies(.32, .6), inclina=16, cabeza=11, mira=(0, -3, 1.15))
ARRIBA = _p((0, .03, .85), m(.35, -.04, 1.71, (.18, -.05, 1), (0, 1, 0), (.8, .2, -.4), ABIERTA), m(-.35, -.04, 1.71, (-.18, -.05, 1), (0, 1, 0), (-.8, .2, -.4), ABIERTA), pies(.21), inclina=-8, mira=(0, -3, 1.9))
def coloca(s, pos, yaw, sube=0.):
    M = Matrix.Rotation(yaw, 3, 'Z'); P = V(*pos); o = dict(s); pt = lambda v, u=0: tuple(M @ V(*v) + P + Z * u); di = lambda v: tuple(M @ V(*v))
    o['pelvis'] = pt(s['pelvis'], sube); o['frente'] = di(s['frente']); o['mira'] = pt(s['mira']) if s['mira'] is not None else None
    for S in 'LR': a, d_, n = s['mano.' + S]; o['mano.' + S] = (pt(a, sube), di(d_), di(n)); a, d_ = s['pie.' + S]; o['pie.' + S] = (pt(a, max(sube, 0)), di(d_)); o['codo.' + S] = di(s['codo.' + S]); o['rodilla.' + S] = di(s['rodilla.' + S])
    return o
def huss(t, golpes, poses, sost=None):
    """Pose, giro y boca del festejo: en cada golpe cae la pose de frente; entre golpes da una vuelta entera."""
    i = max([k for k, g in enumerate(golpes) if t >= g - 1e-6], default=-1); a = golpes[i] if i >= 0 else golpes[0] - .2; b = golpes[i + 1] if i + 1 < len(golpes) else None; P = poses[i] if i >= 0 else poses[-1]; x = t - a; yaw = 0.
    imp = math.exp(-x * 15) if i >= 0 else 0.; s = P
    if b is not None:
        sig = poses[i + 1]; L = b - a; q = (t - a) / L; ini = .42 if L < .3 else .05; k = min(max((q - ini) / (1 - ini), 0), 1); k = k * k * (3 - 2 * k) if L < .3 else k; yaw = -math.tau * k; s = A.mezcla(P, sig, ss((q - .55) / .45))
    vib = math.sin(x * 62) * .010 * math.exp(-x * 5); salto = .11 * math.exp(-((x - .05) / .045) ** 2) * (i >= 0) - .055 * imp
    return s, yaw, salto + vib, max(0, 1 - max(x - .10, 0) / .07) if i >= 0 else 0., imp
LUG = V(-1.02, -1.86, 0)

# ------------------------------------------------------------------ planos
def practica(t, f=1.35, a=.055): return a + a * .95 * math.cos(t * math.tau * f)            # vaivén del taco (m hacia atrás)
def tira(e, t, d, **k): persona.posa(e.p, A.apuntando(d, **k)); e.taco(A.PUNTA0 - A.DT * d, A.DT)

def S3(e):
    e.persona()
    def f(t, i):
        k = rebote(t / .55, 1.1); tira(e, t, practica(t), resp=.6 * math.sin(t * 5)); bar.mueve_bolas(e.d, -1); de = V(1.70, -3.40, 1.00).lerp(V(1.02, -2.95, 1.12), k); e.cam(de, V(-.62, -1.40, 1.0), 30, math.radians(7 * (1 - k) - 1.5))
    return f
def S4(e):
    e.persona()
    def f(t, i): tira(e, t, practica(t + .1, 1.7, .05)); bar.mueve_bolas(e.d, -1); v = A.eje(.17); de = V(-.02, -.78, 1.02) + V(-.10, -.03, .015) * ss(t / .7); e.cam(de, v + V(.018, .02, -.012), 58, math.radians(-7 + 4 * t), foco=v, f=5.6)
    return f
def S5(e):
    e.persona(); e.pared_sur()
    def f(t, i): tira(e, t, practica(t + .35, 1.1, .05), mira=V(-.02, -.55, 1.02)); bar.mueve_bolas(e.d, -1); c = V(*e.p['A']['cabeza'].translation) + Z * .10; k = ss(t / .7); e.cam(c + V(.46, .92, -.17) * (1 - .22 * k), c + V(.0, .05, -.015), 50, math.radians(-6 + 5 * k), foco=c + V(.07, .15, 0), f=4.)
    return f
def S6(e):
    e.persona(); e.pared_sur(); e.tarjeta(.74)
    def f(t, i):
        tira(e, t, practica(t, .95, .06), mira=V(-.1, -.4, .95)); bar.mueve_bolas(e.d, -1); q = t - 3 * B; e.video('6a', i) if q < 0 else e.video('6b', i - round(3 * B * FPS))
        en = rebote(t / .26, 2.4); g = rebote(q / .20, 3) if q > 0 else 0; z = 1 + (.10 * g if q > 0 else 0)
        e.pon_tarjeta(V(.00, -1.205, bar.BARANDA_Z + .55 * max(0, 1 - t / .13)), math.radians(180 + 5 + 26 * (1 - en)), z, 1 - .16 * math.exp(-((t - .16) / .04) ** 2) + .02 * math.sin(t * math.tau / B) , math.radians(2.2 * math.sin(t * math.pi / B)))
        de = V(-.18, .72, 1.03).lerp(V(-.22, .50, 1.02), ss(t / 1.0)) if q < 0 else V(-.08, .28, 1.02).lerp(V(-.10, .12, 1.03), q / 1.4); e.cam(de, V(-.42, -1.35, 1.14) if q < 0 else V(-.25, -1.3, 1.18), 26, math.radians(3 * math.sin(t * 1.3)), foco=(.0, -1.2, 1.1), f=7.)
    return f
def S7(e):
    e.persona(); e.pared_sur()
    def f(t, i):
        g = .10; d = .13 * ss((t + .12) / .16) * (1 if t < .035 else 0); 
        if t >= .035: d = .13 - .27 * min((t - .035) / .075, 1) ** 1.6 if t < g + .02 else -.12 - .02 * ss((t - g) / .2)
        d = max(d, -.145); tira(e, t, d); tj = max(0, t - g) * .215; bar.mueve_bolas(e.d, tj)
        x = max(0, t - g); sh = .012 * math.exp(-x * 9) * (x > 0); de = V(.055 + sh * ruido(t * 9), -.545 + sh * ruido(t * 9, 3), .868); e.cam(de, V(-.40, -1.09, .872 + .02 * ss(x / .5)), 36, math.radians(9 - 12 * ss(x / .55)), foco=A.BLA if x == 0 else tuple(e.d['blanca'].location), f=8.)
    return f
def tj8(t): return .245 + (.520 - .245) * min(max(t, 0) / (6.6 * B), 1) ** .92 if t < 6.6 * B else .520 + (t - 6.6 * B) * .8
def S8(e):
    e.persona(); e.pared_sur(); e.tarjeta(.52)
    def f(t, i):
        tj = tj8(t); bar.mueve_bolas(e.d, tj); mi = e.d['ocho'].location; tira(e, t, -.14, mira=V(*mi) + Z * .1); e.video('8', i); p = t / (7 * B)
        en = rebote(t / .24, 2.2); e.pon_tarjeta(V(.655, .50, bar.BARANDA_Z), math.radians(180 - 12 - 24 * (1 - en)), .7 + .3 * en, 1 + .03 * math.sin(t * math.tau / B), math.radians(-2.5 * math.sin(t * math.pi / B)))
        if t >= 3 * B - .01: q = ss((t - 3 * B) / (4 * B)); e.cam(V(.36, 1.56, 1.02).lerp(V(.44, 1.50, .975), q), V(.53, .72, .93).lerp(V(.565, .86, .87), q), 27, math.radians(8 - 13 * q), foco=mi, f=5.); return
        de = V(.27, 1.74, 1.27).lerp(V(.38, 1.60, 1.15), ss(p)); a = V(.50, .55, .93).lerp(V(.55, .78, .88), ss(p)); e.cam(de, a, 26, math.radians(-4 + 9 * p), foco=mi, f=6.3)
    return f
def S9(e):
    e.persona(); e.pared_sur(); e.tarjeta(.52)
    def f(t, i):
        bar.mueve_bolas(e.d, .56 + t * .03); s = coloca(A.mezcla(FLEX, ARRIBA, rebote(t / .22)), V(.02, -1.95, 0), math.radians(180), .05 * abs(math.sin(t * math.pi / B * 1.))); persona.posa(e.p, s); e.taco((-.5, -2.3, .02), (-1, .15, 0)); e.video('9', i)
        g = max(math.exp(-max(t - h, 0) * 14) * (t >= h) for h in (.03, .28, .75)); e.pon_tarjeta(V(.655, .50, bar.BARANDA_Z), math.radians(180 - 16), 1.02 + .13 * g, 1 + .05 * g, math.radians(5 * g))
        k = ss(t / .16); de = V(.38, 1.60, 1.15).lerp(V(.32, 1.45, 1.10), k) + V(ruido(t * 8), ruido(t * 8, 2), ruido(t * 8, 5)) * .016 * g; e.cam(de, V(.46, .50, 1.12), 27, math.radians(5 - 12 * k + 3 * g), foco=(.65, .5, 1.1), f=6.3)
    return f
H10 = (.04, .24, .42, 1.00, 1.20, 1.40)
def _huss(e, t, golpes, poses): s, yaw, y, bo, imp = huss(t, golpes, poses); persona.posa(e.p, coloca(s, LUG, yaw, y)); persona.boca(e.p, bo * .95 + .05 * (bo > 0), .8); return yaw, imp
def S10(e):
    e.persona(); bar.mueve_bolas(e.d, 9); e.d['blanca'].hide_render = True; bar._luz('fest', (-.4, -3.6, 2.2), (-1, -1.9, 1.1), '#FFE2C4', 55, .9)
    def f(t, i):
        yaw, imp = _huss(e, t, H10, (FLEX, DISCO, PIUM, espejo(DISCO), FLEX, PIUM)); e.taco((-.25, -1.42, .02), (-.3, 1, 0)); sh = V(ruido(t * 9), 0, ruido(t * 9, 4)) * .03 * imp
        if t < .82: de = V(-.92, -4.75, .78) + V(.25, .55, .05) * (t / .82); a = V(-1.0, -1.86, 1.03); l = 40
        else: q = (t - .82) / .9; de = V(-1.55 + .9 * q, -4.0, 1.25); a = V(-1.02, -1.86, 1.18); l = 44
        e.cam(de + sh, a, l * (1 + .05 * imp), math.radians((-1) ** int(t * 5) * 5 * imp + (4 if t < .82 else -5)))
    return f
def S12(e):
    e.persona(); bar.mueve_bolas(e.d, 9); e.d['blanca'].hide_render = True; bar._luz('fest', (-.4, -3.6, 2.2), (-1, -1.9, 1.1), '#FFE2C4', 55, .9)
    def f(t, i): yaw, imp = _huss(e, t, (.04, .24, .42), (DISCO, FLEX, PIUM)); e.taco((-.25, -1.42, .02), (-.3, 1, 0)); k = ss(t / .7); e.cam(V(-1.25, -3.75, .95).lerp(V(-.95, -3.05, 1.25), k) + V(ruido(t * 9), 0, ruido(t * 9, 4)) * .035 * imp, V(-1.02, -1.86, 1.22).lerp(V(-1.0, -1.9, 1.32), k), 44, math.radians(-11 + 22 * k))
    return f
def S11(e):
    import rezo
    e.r = rezo.crea(e.S + '/rz/assets/rezo-g1.glb'); bar.mueve_bolas(e.d, 9); e.d['blanca'].hide_render = True; e.sin_claves = True
    for o in [e.d['taco'], *e.d['taco'].children_recursive]: o.hide_render = True
    e.r['raiz'].location = rezo.LUGAR_S11; rezo.luces(e.r); de, a = (V(*q) for q in rezo.camara_s11())
    def f(t, i):                                                 # acercamiento lento y, en la mirada a cámara, un golpe de zoom
        rezo.confundido(e.r, t, 4 * B); k = rebote((t - 3 * B) / .16); e.cam(de + V(0, .10, 0) * t + V(-.10, .26, .06) * k, a + V(-.13, 0, .12) * k, 45 * (1 + .08 * k), math.radians(-3 + 7 * k))
    return f
def S18(e):
    import rezo
    e.persona(); e.r = rezo.crea(e.S + '/rz/assets/rezo-g1.glb'); e.s.render.film_transparent = True; e.sin_claves = True
    for o in [e.d['taco'], *e.d['taco'].children_recursive]: o.hide_render = True
    e.r['raiz'].location = (.66, 0, 0); rezo.luces(e.r); r = e.s.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 0, .43
    bar._luz('clave', (-2.4, -3.2, 2.9), (-.6, 0, 1), '#FFF0DE', 120, 1.); bar._luz('contra2', (-2.2, 1.8, 2.4), (-.6, 0, 1.2), '#FF8A2A', 130, .8); bar._luz('contra3', (.6, 2.0, 2.6), (-.6, 0, 1.3), '#7FA8FF', 80, .6)
    P = (FLEX, DISCO, espejo(DISCO), PIUM, FLEX, espejo(DISCO), DISCO, PIUM); alto = 5.45
    def f(t, i):                                                 # una pose por pulso, con la cámara derecha y el encuadre corrido hacia abajo
        n = min(int(t / B + 1e-4), 7); x = t - n * B; s = A.mezcla(P[n - 1] if n else ARRIBA, P[n], rebote(x / .16)); persona.posa(e.p, coloca(s, V(-.70, 0, 0), math.radians(10), .07 * math.sin(math.pi * min(x / .2, 1)))); rezo.risa(e.r, t)
        e.cam((0, -8, 1.1), (0, 0, 1.1), 36 * 8 / alto); e.c.data.shift_y = (2.60 - 1.1) / alto
    return f
PL = dict(S3=S3, S4=S4, S5=S5, S6=S6, S7=S7, S8=S8, S9=S9, S10=S10, S11=S11, S12=S12, S18=S18)

def main():
    a = ap.parse_args(); e = Esc(a.S, a.plano); n = CUAD[a.plano][1] - CUAD[a.plano][0]; f = PL[a.plano](e); s = e.s; r = s.render; y = s.cycles
    r.engine = 'CYCLES'; y.device = 'CPU'; y.samples = 6; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_quality = 'FAST'; y.denoising_prefilter = 'FAST'; y.max_bounces = 2; y.use_fast_gi = True; y.fast_gi_method = 'REPLACE'; y.ao_bounces_render = 1; y.caustics_reflective = y.caustics_refractive = False; s.world.light_settings.distance = 1.
    r.threads_mode = 'FIXED'; r.threads = a.hilos; r.use_persistent_data = True; r.resolution_x, r.resolution_y = round(540 * a.esc), round(960 * a.esc); r.use_motion_blur = not a.hoja and a.plano in ('S3', 'S7', 'S10', 'S12'); r.motion_blur_shutter = .45; r.image_settings.file_format = 'PNG' if a.plano == 'S18' else 'JPEG'; r.image_settings.quality = 95
    if a.plano == 'S18': r.image_settings.color_mode = 'RGBA'
    if a.borde: r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = map(float, a.borde.split(','))
    if not getattr(e, 'sin_claves', 0): e.hornea(f, n)
    if persona.FALTA[0] > .004: print('OJO: un brazo o una pierna no llega por', round(persona.FALTA[0], 3))
    d = f'{a.S}/{"hojas" if a.hoja else a.sal}/{a.plano}'; os.makedirs(d, exist_ok=True); L = [round((i + .5) * n / a.hoja) for i in range(a.hoja)] if a.hoja else range(max(0, a.ini), min(n, a.fin)); t0 = time.time(); q = 0
    for i in L:
        o = f'{d}/{i:04d}.' + ('png' if a.plano == 'S18' else 'jpg')
        if os.path.exists(o) and not a.hoja: continue
        s.frame_set(i)
        if getattr(e, 'sin_claves', 0): e.cuadro(i / FPS, i) if hasattr(e, 'cuadro') else f(i / FPS, i)
        elif hasattr(e, 'tx'): f(i / FPS, i); s.frame_set(i)
        r.filepath = o; bpy.ops.render.render(write_still=True); q += 1
    print(a.plano, n, 'cuadros;', q, 'hechos en %.0f s' % (time.time() - t0))
main() if __name__ == '__main__' else None
