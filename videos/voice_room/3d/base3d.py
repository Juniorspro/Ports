"""Base de los planos nuevos: mundo propio, cartas, sombrero, manos que sostienen y render que retoma. Usa los personajes de voice_room_pool/3d."""
import sys, os, math, argparse, time, random
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, '../../voice_room_pool/3d')]
import bpy
from mathutils import Matrix, Vector
import bar, persona, rezo, actuacion as A
from planos3d import Esc, coloca, espejo, FLEX, DISCO, PIUM, ARRIBA, PUNO, APUNTA, ABIERTA, _p, m, pies, rebote, ruido
V = lambda *a: Vector(a); Z = V(0, 0, 1); FPS = 30; ss = A.ease; lerp = lambda a, b, k: a + (b - a) * k
clamp = lambda x, a=0., b=1.: min(max(x, a), b)

class Mundo(Esc):
    def __init__(e, S, k):
        bpy.ops.wm.read_factory_settings(use_empty=True); e.S, e.k = S, k; s = e.s = bpy.context.scene; e.d = {}; e.lente = []; e.sin_claves = True
        c = e.c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); s.camera = c; c.data.clip_start = .02; c.data.clip_end = 400; c.rotation_mode = 'QUATERNION'; e.mov = [c]
        s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; s.view_settings.exposure = .1
    def cielo(e, tonos, fuerza=1.):                              # degradado vertical: [(altura −1…1, '#color')…]
        w = bpy.data.worlds.new('cielo'); e.s.world = w; w.use_nodes = True; n = w.node_tree; g = n.nodes.new('ShaderNodeTexCoord'); x = n.nodes.new('ShaderNodeSeparateXYZ'); r = n.nodes.new('ShaderNodeValToRGB'); mp = n.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value = -1
        n.links.new(g.outputs['Generated'], x.inputs[0]); n.links.new(x.outputs[2], mp.inputs[0]); n.links.new(mp.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value = fuerza
        while len(r.color_ramp.elements) < len(tonos): r.color_ramp.elements.new(.5)
        for q, (h, c) in zip(r.color_ramp.elements, sorted(tonos)): q.position = (h + 1) / 2; q.color = (*bar._lineal(c), 1)
    def sol(e, de, color, f, ang=3): l = bpy.data.lights.new('sol', 'SUN'); l.color = bar._lineal(color); l.energy = f; l.angle = math.radians(ang); o = bpy.data.objects.new('sol', l); e.s.collection.objects.link(o); o.rotation_euler = (-V(*de)).to_track_quat('-Z', 'Y').to_euler(); return o
    def el(e): e.p = persona.crea(e.S + '/rz/assets/avatar-g1.glb'); return e.p
    def dino(e, x=0, y=0, giro=0.): e.r = rezo.crea(e.S + '/rz/assets/rezo-g1.glb', taco=False); r = e.r['raiz']; r.location = (x, y, 0); r.rotation_mode = 'XYZ'; r.rotation_euler = (0, 0, giro); return e.r

# ------------------------------------------------------------------ cartas
_CA = {}
def _mat_carta(S, k):
    n = 'carta_' + k; mt = bpy.data.materials.get(n)
    if mt: return mt
    mt = bpy.data.materials.new(n); mt.use_nodes = True; t = mt.node_tree; b = t.nodes['Principled BSDF']; x = t.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(f'{S}/cartas/{k}.png', check_existing=True); x.extension = 'EXTEND'
    t.links.new(x.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .45; t.links.new(x.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .16; return mt
def carta(S, k, alto=.16, nombre=None):
    """Carta con esquinas redondas: frente hacia +Z, arriba hacia +Y, centro en el origen."""
    if (k, alto) not in _CA or _CA[(k, alto)].name not in bpy.data.meshes:
        w, h, r = alto * 656 / 970 / 2, alto / 2, alto * .055; P = [(sx * (w - r) + r * math.cos(a), sy * (h - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(a0 + q * 22.5) for q in range(5)]]; n = len(P); g = alto * .006
        me = bpy.data.meshes.new('carta'); me.from_pydata([(x, y, g) for x, y in P] + [(x, y, -g) for x, y in P], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]); uv = me.uv_layers.new()
        for f in me.polygons:
            for li in f.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv = ((v.x / w + 1) / 2 if f.index != 1 else (1 - v.x / w) / 2, (v.y / h + 1) / 2)
        me.materials.append(_mat_carta(S, k)); me.materials.append(_mat_carta(S, 'dorso')); me.materials.append(bar.mat('canto_carta', '#FFFFFF', .6)); [setattr(f, 'material_index', min(f.index, 2)) for f in me.polygons]; _CA[(k, alto)] = me
    o = bpy.data.objects.new(nombre or 'carta_' + k, _CA[(k, alto)]); bpy.context.scene.collection.objects.link(o); o.rotation_mode = 'QUATERNION'; return o
def marco3(arriba, frente): y = V(*arriba).normalized(); z = V(*frente); z = (z - y * z.dot(y)).normalized(); return Matrix((y.cross(z), y, z)).transposed()
def pon(o, pos, arriba=(0, 1, 0), frente=(0, 0, 1)): o.location = pos; o.rotation_quaternion = marco3(arriba, frente).to_quaternion()
def en_mano(o, d, S, alto=.16, corre=.0, frente=-1, ang=0.):      # carta en la mano del protagonista: pinza entre pulgar e índice
    M = d['A']['mano.' + S]; R = M.to_3x3().normalized(); f, n = R.col[1], R.col[2]; f = Matrix.Rotation(math.radians(ang), 3, n) @ f; pon(o, M.translation + R.col[1] * (.155 + corre) - n * .030 + f * alto * .30, f, n * frente)
PINZA = {'indice': (-34, -46, -22, 0), 'medio': (-42, -52, -26, 0), 'anular': (-58, -72, -40, 0), 'menique': (-66, -84, -48, 0), 'pulgar_dir': ((.80, .30, -.52), (.88, .10, -.46), (.92, -.05, -.38))}
def mundo_r(d): r = d['raiz']; return Matrix.LocRotScale(r.location, r.rotation_euler, r.scale)   # sin esperar a que Blender actualice la escena
def en_garra(o, d, S, alto=.16, ang=0., corre=0., lado=0.):       # carta en la mano de Rezo (S = 'D' o 'I')
    sg = -1 if S == 'D' else 1; W = mundo_r(d); M = d['M']['mano.' + S]; R = (W @ M @ d['reposo']['mano.' + S].inverted()).to_3x3().normalized(); mu = W @ M.translation
    f, p, t = R @ V(sg, 0, 0), R @ V(0, -1, 0), R @ V(0, 0, 1); f2 = Matrix.Rotation(math.radians(ang), 3, p) @ f; pon(o, mu + f * (.10 + corre) + p * (.075 + abs(lado) * .1) + t * lado + f2 * alto * .42, f2, p)

# ------------------------------------------------------------------ sombrero de vaquero (y negro de bandido)
def sombrero(color='#5A2B12', cinta='#1B1110', k=1.):
    RC, RB, H = .118, .245, .135; na, V_, F = 56, [], []; perf = [(0, 1.), (.35, 1.), (.62, .99), (.84, .93), (.96, .74), (1.0, .42), (1.05, .10), (1.10, .0)]
    def alto(r, a):
        x, y = r * math.cos(a), r * math.sin(a); return x, y
    anillos = []
    for q, h in perf:
        L = []
        for i in range(na):
            a = i / na * math.tau; r = RC * q; x, y = r * math.cos(a) * .90, r * math.sin(a) * 1.12; z = H * h - (.038 * math.exp(-(x / .030) ** 2) * (h > .8) * (1 - .55 * abs(y) / RC)); L.append((x, y, z))
        anillos.append(L)
    for j in range(1, 9):
        L = []
        for i in range(na):
            a = i / na * math.tau; t = j / 8; r = RC * 1.10 + (RB - RC * 1.10) * t; x, y = r * math.cos(a) * .98, r * math.sin(a) * 1.10; z = .095 * abs(math.cos(a)) ** 2.4 * t ** 1.7 - .028 * abs(math.sin(a)) ** 3 * t ** 1.4; x *= 1 - .16 * abs(math.cos(a)) ** 2 * t; L.append((x, y, z))
        anillos.append(L)
    for L in anillos: V_ += L
    for j in range(len(anillos) - 1): F += [(j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i) for i in range(na)]
    F.append(tuple(range(na - 1, -1, -1))); me = bpy.data.meshes.new('sombrero'); me.from_pydata([(x * k, y * k, z * k) for x, y, z in V_], [], F); [setattr(f, 'use_smooth', True) for f in me.polygons]; me.materials.append(bar.mat('fieltro' + color, color, .85)); me.materials.append(bar.mat('cinta' + cinta, cinta, .5))
    for f in me.polygons:
        if f.index // na == 5: f.material_index = 1
    o = bpy.data.objects.new('sombrero', me); bpy.context.scene.collection.objects.link(o); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = .007 * k; u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = 1; o.rotation_mode = 'QUATERNION'; return o

# ------------------------------------------------------------------ Rezo: pose a medida
MANO_I, MANO_D = 1, -1
def mano_r(sg, mu, dedos, palma, polo): return {'muneca': V(*mu), 'R': rezo._marco(dedos, palma, sg), 'polo': V(*polo)}
def pose_rezo(d, cab=(0, 0, 0), torso=(0, 0, 0), baja=0., estira=0., I=None, D=None, cI=34, cD=34, ojos=1., mal=0., ceja=0., sonrisa=0., boca=0., torcida=0., mira=0., cola=0., t=0., salto=0., aplasta=1.):
    q = rezo._pose(); rezo._reparte(q, ('cuello', 'cabeza'), cab, (.42, .58)); rezo._reparte(q, ('col1', 'col2', 'col3'), torso, (.3, .35, .35)); q['mueve']['cabeza'] = (0, 0, estira); q['mueve']['pelvis'] = (0, 0, baja); a = 1 / math.sqrt(aplasta)
    q['maestro'] = Matrix.Translation((0, -rezo._ATRAS, salto)) @ Matrix.Diagonal((a, a, aplasta, 1)) @ Matrix.Translation((0, rezo._ATRAS, 0))
    L = rezo._LIBRE; esp = {'muneca': V(-L['muneca'].x, L['muneca'].y, L['muneca'].z), 'R': rezo._marco((.05, -.62, -.70), (.92, .10, -.10), -1), 'polo': V(-1, .7, -.2)}
    q['ikI'], q['ikD'] = I or L, D or esp; q['cierraI'], q['cierraD'] = cI, cD; q['pulgarI'] = q['pulgarD'] = 12; q['giro']['mandibula'] = (30 * boca, 0, 0)
    rezo._cola(q, [(2, -30), (8, -20), (13, -8), (18, 4), (16, 14)], lambda i: (5 * math.sin(t * 4 - i * .5), 12 * math.sin(t * 5 - i * .45) + cola)); c = q['cara']; c['sonrisa'], c['labio'], c['torcida'] = sonrisa, .6 * boca, torcida
    for e, s in ((c['ojoD'], 1), (c['ojoI'], 1)):
        arr = lerp(-22, 130 - 84 * mal, ojos); e.update(parp=arr, bajo=lerp(-24, -130 + 40 * mal, ojos), adelante=.022 + .075 * mira, grande=1 + .05 * (1 - mal), ceja=.006 - .012 * mal + .030 * ceja, arco=.012 + .012 * ceja, ceja_giro=-.016 * mal)
    rezo._pon(d, q); return q

def corre(PL, FPS_=30, muestras=6, borroso=()):
    ap = argparse.ArgumentParser(); ap.add_argument('S'); ap.add_argument('plano'); ap.add_argument('--hoja', type=int, default=0); ap.add_argument('--ini', type=int, default=0); ap.add_argument('--fin', type=int, default=9999); ap.add_argument('--hilos', type=int, default=1); ap.add_argument('--esc', type=float, default=1.2); ap.add_argument('--paso', type=int, default=1); ap.add_argument('--en', default=''); ap.add_argument('--resto', type=int, default=0); ap.add_argument('--blend', default=''); ap.add_argument('--solo', default=''); ap.add_argument('--muestras', type=int, default=0)
    a = ap.parse_args(); fn, n = PL[a.plano]; e = fn.__globals__['Escena'](a.S, a.plano); f = fn(e); s = e.s; r = s.render; y = s.cycles; r.fps = 30; s.frame_end = n - 1
    r.engine = 'CYCLES'; y.device = 'CPU'; y.samples = a.muestras or muestras; y.use_denoising = True; y.denoiser = 'OPENIMAGEDENOISE'; y.denoising_quality = 'FAST'; y.denoising_prefilter = 'FAST'; y.max_bounces = 2; y.use_fast_gi = True; y.fast_gi_method = 'REPLACE'; y.ao_bounces_render = 1; y.caustics_reflective = y.caustics_refractive = False
    r.threads_mode = 'FIXED'; r.threads = a.hilos; r.use_persistent_data = True; r.resolution_x, r.resolution_y = round(540 * a.esc), round(960 * a.esc); r.image_settings.file_format = 'PNG' if getattr(e, 'alfa', 0) else 'JPEG'; r.image_settings.quality = 95
    if getattr(e, 'alfa', 0): r.film_transparent = True; r.image_settings.color_mode = 'RGBA'
    d = f'{a.S}/{"hojas" if a.hoja or a.en else "r3d"}/{a.plano}'; os.makedirs(d, exist_ok=True); ext = 'png' if getattr(e, 'alfa', 0) else 'jpg'; t0 = time.time(); q = 0
    L = [int(x) for x in a.en.split(',')] if a.en else [round((i + .5) * n / a.hoja) for i in range(a.hoja)] if a.hoja else [i for i in range(max(0, a.ini), min(n, a.fin)) if i % a.paso == a.resto]
    if a.solo: L = [int(x) for x in a.solo.split(',')]
    for i in L:
        o = f'{d}/{i:04d}.{ext}'
        if os.path.exists(o) and not (a.hoja or a.en): continue
        f(i / 30, i); r.filepath = o + '.tmp.' + ext; bpy.ops.render.render(write_still=True); os.replace(r.filepath, o); q += 1
    print(a.plano, n, 'cuadros;', q, 'hechos en %.0f s' % (time.time() - t0), flush=True)
