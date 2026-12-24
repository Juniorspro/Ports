"""Piezas de Blender para peleas R6: muñeco editable (Motor6D), piso de baldosas, cielo, cámara, aura de los antebrazos, estelas y cartas de efectos.
Cada carta tiene propiedades animables: op (opacidad), cel (cuadro del flipbook), pal (0 azul, 1 violeta, 2 rojo, 3 cian, 4 blanco, 5 sangre)."""
import bpy, bmesh, math, os, numpy as np
from mathutils import Matrix, Vector, Quaternion, Euler
PIEZAS = ['torso', 'cabeza', 'brazo_D', 'brazo_I', 'pierna_D', 'pierna_I']
C0 = [(0, 0, 0), (0, 0, 1), (-1, 0, .5), (1, 0, .5), (-1, 0, -1), (1, 0, -1)]; C1 = [(0, 0, 0), (0, 0, .5), (-.5, 0, -.5), (.5, 0, -.5), (.5, 0, -1), (-.5, 0, -1)]; MED = [(1, .5, 1), (.6, .6, .62)] + [(.5, .5, 1)] * 4
def lin(c): return tuple(((x / 255 + .055) / 1.055) ** 2.4 if x > 10 else x / 255 / 12.92 for x in c)
PAL = [[(0, (0, 0, 0)), (.15, (2, 12, 62)), (.42, (10, 80, 220)), (.7, (30, 135, 255)), (1, (140, 215, 255))], [(0, (0, 0, 0)), (.15, (30, 5, 50)), (.42, (110, 60, 190)), (.7, (185, 110, 235)), (1, (250, 215, 255))], [(0, (0, 0, 0)), (.15, (50, 0, 4)), (.42, (185, 14, 18)), (.7, (255, 45, 25)), (1, (255, 165, 95))],
       [(0, (0, 0, 0)), (.15, (3, 30, 70)), (.5, (10, 150, 240)), (.75, (40, 235, 255)), (1, (240, 255, 255))], [(0, (0, 0, 0)), (1, (255, 255, 255))], [(0, (24, 0, 3)), (1, (104, 13, 15))], [(0, (70, 0, 2)), (.5, (205, 10, 12)), (1, (255, 34, 26))], [(0, (46, 26, 12)), (1, (150, 108, 62))], [(0, (74, 44, 24)), (.55, (214, 172, 124)), (1, (255, 240, 210))], [(0, (0, 0, 0)), (.15, (44, 12, 0)), (.42, (214, 104, 4)), (.7, (255, 186, 36)), (1, (255, 246, 200))]]
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = 6; c.use_adaptive_sampling = False; c.use_denoising = True; c.max_bounces = 3; c.diffuse_bounces = 0; c.glossy_bounces = 1; c.transmission_bounces = 0; c.transparent_max_bounces = 24; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3
    s.view_settings.view_transform = 'Standard'; s.render.fps = 30; s.render.resolution_x, s.render.resolution_y = 1600, 700; s.render.use_persistent_data = True; s.render.image_settings.file_format = 'PNG'; return s
def col(nombre):
    c = bpy.data.collections.get(nombre)
    if not c: c = bpy.data.collections.new(nombre); bpy.context.scene.collection.children.link(c)
    return c
def obj(nombre, datos, coleccion): o = bpy.data.objects.new(nombre, datos); col(coleccion).objects.link(o); return o
def curvas(o):
    d = o.animation_data; a = d.action if d else None
    if not a: return []
    return a.fcurves if hasattr(a, 'fcurves') else [c for l in a.layers for s in l.strips for b in s.channelbags for c in b.fcurves]
CORTES = set()                                                       # cortes de cámara: ninguna curva mezcla el cuadro de antes con el de después (se nota al rendir medios cuadros)
def clave(o, ruta, valores, interp='CONSTANT'):                     # valores: {cuadro: valor o tupla}; escribe las curvas de una sola vez
    fs = sorted(valores); v0 = valores[fs[0]]; vec = isinstance(v0, (tuple, list, np.ndarray, Vector, Quaternion, Euler)); n = len(v0) if vec else 1
    if ruta.startswith('['): o[ruta[2:-2]] = float(v0)
    else: setattr(o, ruta, tuple(v0) if vec else bool(v0) if ruta.startswith('hide') else v0)
    o.keyframe_insert(ruta, frame=fs[0]); pr = o == o.id_data; cam = ruta if pr else o.path_from_id(ruta); C = [c for c in curvas(o.id_data) if c.data_path == cam]
    for c in C:
        while len(c.keyframe_points): c.keyframe_points.remove(c.keyframe_points[0], fast=True)
        c.keyframe_points.add(len(fs)); d = np.empty(2 * len(fs)); d[::2] = fs; d[1::2] = [valores[f][c.array_index] if vec else float(valores[f]) for f in fs]; c.keyframe_points.foreach_set('co', d); I = {'CONSTANT': 0, 'LINEAR': 1, 'BEZIER': 2}
        for k, f in zip(c.keyframe_points, fs): k.interpolation = ('CONSTANT' if interp == 'LINEAR' and f + 1 in CORTES and f + 1 in valores else interp) if isinstance(interp, str) else interp.get(f, 'BEZIER'); k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
        c.update()
    return C
# ---------- materiales ----------
class N:                                                            # atajo para armar nodos
    def __init__(s, mat): mat.use_nodes = True; s.t = mat.node_tree; s.t.nodes.clear(); s.y = 0
    def __call__(s, tipo, *ent, **k):
        n = s.t.nodes.new('ShaderNode' + tipo); s.y -= 40; n.location = (len(s.t.nodes) * 60 - 900, s.y)
        for a, v in k.items(): setattr(n, a, v)
        for i, e in enumerate(ent):
            if e is None: continue
            if hasattr(e, 'is_output'): s.t.links.new(e, n.inputs[i])
            else: n.inputs[i].default_value = e
        return n
    def m(s, op, a, b=None, c=None): return s('Math', a, b, c, operation=op).outputs[0]
    def rampa(s, fac, puntos):
        n = s('ValToRGB', fac); e = n.color_ramp.elements
        while len(e) < len(puntos): e.new(.5)
        for x, (p, c) in zip(e, puntos): x.position = p; x.color = (*lin(c), 1)
        return n.outputs[0]
    def mezcla(s, f, a, b): n = s('Mix', data_type='RGBA'); [s.t.links.new(v, n.inputs[i]) if hasattr(v, 'is_output') else setattr(n.inputs[i], 'default_value', v if not isinstance(v, tuple) or len(v) == 4 else (*v, 1)) for i, v in ((0, f), (6, a), (7, b))]; return n.outputs[2]
    def prop(s, nombre): return s('Attribute', attribute_type='OBJECT', attribute_name=nombre).outputs[2]
    def sale(s, sh): s.t.links.new(sh, s('OutputMaterial').inputs[0])
def mat_plastico(nombre, alb, amb=(.178, .265, .465), prop=True, punta=None):   # plástico mate de Roblox + resaltado (Highlight): props res (cuánto) y rr rg rb (color)
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); som = lambda c: (*[a * b * .62 for a, b in zip(c, amb)], 1); es = n.m('LESS_THAN', n('SeparateXYZ', n('TexCoord').outputs[3]).outputs[2], punta[1]) if punta else None; dos = lambda q: n.mezcla(es, q(alb), q(punta[0])) if punta else q(alb)      # punta (color, altura): guante
    d = n('BsdfDiffuse', dos(lambda c: (*c, 1))); no = n.mezcla(n.prop('noche'), dos(som), (0, 0, 0, 1)); e = n('Emission', no, 1.); s1 = n('AddShader', d.outputs[0], e.outputs[0])
    c = n('CombineColor', n.prop('rr'), n.prop('rg'), n.prop('rb')); h = n('Emission', c.outputs[0], 1.); n.sale(n('MixShader', n.prop('res'), s1.outputs[0], h.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m
def imagen(ruta, pack=True):
    im = bpy.data.images.load(ruta, check_existing=True); im.colorspace_settings.name = 'Non-Color'; im.pack() if pack and not im.packed_file else None; return im
def mat_carta(nombre, ruta, cols=1, filas=1, paleta=True, fuerza=1.):  # imagen (flipbook) → emisión con opacidad
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); im = imagen(ruta)
    if not paleta: im.colorspace_settings.name = 'sRGB'
    uv = n('UVMap').outputs[0]; s = n('SeparateXYZ', uv); c = n.m('FLOOR', n.prop('cel')); cx = n.m('MODULO', c, float(cols)); fy = n.m('FLOOR', n.m('DIVIDE', c, float(cols)))
    x = n.m('DIVIDE', n.m('ADD', s.outputs[0], cx), float(cols)); y = n.m('SUBTRACT', 1., n.m('DIVIDE', n.m('ADD', n.m('SUBTRACT', 1., s.outputs[1]), fy), float(filas))); t = n('TexImage', n('CombineXYZ', x, y).outputs[0], image=im, interpolation='Linear', extension='CLIP')
    if paleta:
        g = n('SeparateColor', t.outputs[0]).outputs[0]; pal = n.prop('pal'); o = n.rampa(g, PAL[0])
        for i in range(1, len(PAL)): o = n.mezcla(n('Clamp', n.m('SUBTRACT', pal, float(i - 1))).outputs[0], o, n.rampa(g, PAL[i]))
    else: o = t.outputs[0]
    a = n.m('MULTIPLY', t.outputs[1], n.prop('op')); e = n('Emission', o, n.m('MULTIPLY', n.m('ADD', n.prop('bri'), 1.), fuerza)); n.sale(n('MixShader', a, n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m
def mat_color(nombre, rgb, op=1., borde=False):                     # emisión plana con opacidad animable
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); a = n.m('MULTIPLY', n.prop('op'), op)
    if borde: s = n('SeparateXYZ', n('UVMap').outputs[0]); u = s.outputs[1]; a = n.m('MULTIPLY', a, n.m('MULTIPLY', n('Clamp', n.m('MULTIPLY', u, 5.)).outputs[0], n('Clamp', n.m('MULTIPLY', n.m('SUBTRACT', 1., u), 5.)).outputs[0]))
    e = n('Emission', (*lin(rgb), 1), 1.); n.sale(n('MixShader', a, n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m
# ---------- geometría ----------
def bloque(nombre, h, c, bisel=.06):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=2); [setattr(v, 'co', Vector((v.co.x * h[0] + c[0], v.co.y * h[1] + c[1], v.co.z * h[2] + c[2]))) for v in b.verts]; bmesh.ops.bevel(b, geom=b.edges[:], offset=bisel, segments=2, profile=.5, affect='EDGES'); me = bpy.data.meshes.new(nombre); b.to_mesh(me); b.free(); return me
def cabeza(nombre, r=.64, h=.64, c=(0, 0, .53), bisel=.24, n=48):
    b = bmesh.new(); p = [(0, -h)] + [(r - bisel + bisel * math.sin(a), -h + bisel - bisel * math.cos(a)) for a in np.linspace(0, math.pi / 2, 6)] + [(r - bisel + bisel * math.cos(a), h - bisel + bisel * math.sin(a)) for a in np.linspace(0, math.pi / 2, 6)] + [(0, h)]; A = []
    for x, z in p: A.append([b.verts.new((x * math.cos(t) + c[0], x * math.sin(t) + c[1], z + c[2])) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)] if x > 1e-6 else [b.verts.new((c[0], c[1], z + c[2]))])
    for i in range(len(A) - 1):
        for k in range(n): q = [A[i][k % len(A[i])], A[i][(k + 1) % len(A[i])], A[i + 1][(k + 1) % len(A[i + 1])], A[i + 1][k % len(A[i + 1])]]; q = list(dict.fromkeys(q)); b.faces.new(q)
    me = bpy.data.meshes.new(nombre); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(me); b.free(); [setattr(f, 'use_smooth', True) for f in me.polygons]; return me
def malla(nombre, V, F, UV=None, mat=None):
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(map(float, v)) for v in V], [], F)
    if UV is not None:
        u = me.uv_layers.new(name='UVMap'); idx = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); u.data.foreach_set('uv', np.asarray(UV, float)[idx].ravel())
    if mat: me.materials.append(mat)
    return me
def plano(nombre, x0, x1, y0, y1, z=0, mat=None): return malla(nombre, [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat)
def props(o, **k):
    for a, v in dict(dict(op=1., cel=0., pal=0., bri=0.), **k).items(): o[a] = float(v)
    return o
def sin_sombra(o): o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def muneco(nombre, tex, limbo=(.60, .60, .60), torso=(.155, .150, .165)):  # raíz → torso → cinco articulaciones con el pivote de Motor6D
    ml, mt = mat_plastico('Plastico_claro', limbo), mat_plastico('Plastico_oscuro', torso); O = []
    for i, p in enumerate(PIEZAS):
        me = cabeza(f'{nombre}_{p}') if i == 1 else bloque(f'{nombre}_{p}', MED[i], C1[i]); me.materials.append(mt if i == 0 else ml); o = obj(f'{nombre}_{p}', me, nombre); o.rotation_mode = 'QUATERNION'; o.location = C0[i]; props(o, res=0., rr=1., rg=0., rb=0., noche=0.)
        if i: o.parent = O[0]
        O.append(o)
    xs = np.linspace(-.61, .61, 25); V = [(x, -math.sqrt(.647 ** 2 - x * x), z + .53) for z in (-.64, .64) for x in xs]; F = [(k, k + 1, k + 26, k + 25) for k in range(24)]; UV = [((x + .64) / 1.28, (z)) for z in (0, 1) for x in xs]
    f = sin_sombra(props(obj(f'{nombre}_cara', malla(f'{nombre}_cara', V, F, UV, mat_carta('Carita', tex + '/carita.png')), nombre), pal=4.)); f.parent = O[1]; return O, f
def piso(tam=9000):
    m = bpy.data.materials.new('Baldosas'); n = N(m); p = n('NewGeometry').outputs[0]; s = n('SeparateXYZ', p); x, y = s.outputs[0], s.outputs[1]; q = lambda v, k: n.m('FLOOR', n.m('DIVIDE', v, k)); par = n.m('MODULO', n.m('ABSOLUTE', n.m('ADD', q(x, 4.), q(y, 4.))), 2.)
    def raya(k, g): f = lambda v: n.m('ABSOLUTE', n.m('SUBTRACT', n.m('FRACT', n.m('DIVIDE', v, k)), .5)); return n.m('GREATER_THAN', n.m('MAXIMUM', f(x), f(y)), .5 - g / k)
    ru = n('TexNoise', p, None, .35, 4., .6); ru2 = n('TexNoise', p, None, 9., 3., .6); base = n.mezcla(par, (*lin((158, 157, 160)), 1), (*lin((169, 168, 170)), 1)); l1 = n.m('MULTIPLY', raya(1., .035), n.m("MULTIPLY", par, .11)); l4 = n.m('MULTIPLY', raya(4., .05), .15); k = n.m('MULTIPLY', n.m('SUBTRACT', 1., n.m('MAXIMUM', l1, l4)), n.m('ADD', .84, n.m('ADD', n.m('MULTIPLY', ru.outputs[0], .22), n.m('MULTIPLY', ru2.outputs[0], .10))))
    c = n('VectorMath', base, None, None, k, operation='SCALE'); d = n('BsdfDiffuse', c.outputs[0]); ds = n('CameraData').outputs[2]; f = n.m('SUBTRACT', 1., n.m('EXPONENT', n.m('DIVIDE', n.m('MAXIMUM', n.m('SUBTRACT', ds, 26.), 0.), -170.))); ne = n('Emission', (*lin((160, 171, 190)), 1), 1.)
    dia = n('MixShader', n.m('MULTIPLY', f, n.m('SUBTRACT', 1., n.prop('noche'))), d.outputs[0], ne.outputs[0]); hz = n('Emission', n.mezcla(n.prop('ocaso'), (*lin((70, 80, 100)), 1), (*lin((96, 62, 26)), 1)), n.m('MULTIPLY', n.prop('hori'), n.m('SUBTRACT', 1., n.m('EXPONENT', n.m('DIVIDE', n.m('MAXIMUM', n.m('SUBTRACT', ds, 14.), 0.), -110.))))); n.sale(n('AddShader', dia.outputs[0], hz.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'
    return props(obj('Piso', plano('Piso', -tam, tam, -tam, tam, 0, m), 'Escenario'), noche=0., hori=0., ocaso=0.)
def cielo():                                                        # mundo con tres climas (día, noche, atardecer): valores animables NOCHE, OCASO, VIOLETA, AMBIENTE
    w = bpy.data.worlds.new('Cielo'); bpy.context.scene.world = w; n = N.__new__(N); w.use_nodes = True; n.t = w.node_tree; n.t.nodes.clear(); n.y = 0; val = {}
    for k, v in (('NOCHE', 0.), ('OCASO', 0.), ('VIOLETA', 0.), ('AMBIENTE', 1.)): x = n('Value'); x.name = x.label = k; x.outputs[0].default_value = v; val[k] = x
    g = n('TexCoord').outputs[0]; s = n('SeparateXYZ', g); z = s.outputs[2]; h = n.m('POWER', n('Clamp', n.m('DIVIDE', z, .62)).outputs[0], .72); dia = n.rampa(h, [(0, (201, 224, 236)), (.12, (178, 212, 231)), (.45, (128, 187, 224)), (1, (72, 146, 207))]); no = n.rampa(h, [(0, (9, 13, 24)), (.3, (5, 7, 14)), (1, (2, 3, 8))]); vi = n.rampa(h, [(0, (28, 22, 58)), (.4, (22, 19, 52)), (1, (14, 14, 42))])
    oc = n.rampa(h, [(0, (96, 96, 80)), (.25, (80, 90, 82)), (.6, (68, 82, 80)), (1, (56, 74, 78))]); az = n('VectorMath', g, (.16, .985, .06), operation='DOT_PRODUCT').outputs[1]; br = n.m('POWER', n('Clamp', az).outputs[0], 9.); oc = n.mezcla(n.m('MULTIPLY', br, .75), oc, (*lin((150, 121, 80)), 1))
    c = n.mezcla(val['NOCHE'].outputs[0], dia, no); c = n.mezcla(val['VIOLETA'].outputs[0], c, vi); c = n.mezcla(val['OCASO'].outputs[0], c, oc); am = n('Background', n.mezcla(val['OCASO'].outputs[0], (.10, .21, .52, 1), (.10, .085, .06, 1)), n.m('MULTIPLY', val['AMBIENTE'].outputs[0], .26)); vis = n('Background', c, 1.); lp = n('LightPath').outputs[0]; mx = n('MixShader', lp, am.outputs[0], vis.outputs[0]); n.t.links.new(mx.outputs[0], n('OutputWorld').inputs[0]); w.cycles.sampling_method = 'NONE'; return val
def sol(direc=(-.22, .42, .88), e=2.1): l = bpy.data.lights.new('Sol', 'SUN'); l.energy = e; l.angle = math.radians(2.); l.color = (1, .97, 1); o = obj('Sol', l, 'Escenario'); o.rotation_euler = Vector(direc).to_track_quat('Z', 'Y').to_euler(); return o
def llamas(nombre, brazo, lado, tex, cam):                          # aura de un antebrazo: carta lateral (sigue el eje del brazo y mira a cámara) + carta de frente en la mano
    x = -.5 if lado == 'D' else .5; H, W, s = 256, 448, 100.
    a = sin_sombra(props(obj(f'{nombre}_lado', plano(f'{nombre}_lado', -.75, W / s - .75, 1.42 - H / s, 1.42, 0, mat_carta('Llama', tex + '/llama.png', 6, 4)), 'Efectos_llama'))); a.parent = brazo; a.matrix_local = Matrix.Translation((x, 0, -1.5)) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))).to_3x3().to_4x4(); a.matrix_local = Matrix.Translation((x, 0, -1.5)) @ Euler((0, -math.pi / 2, 0)).to_matrix().to_4x4()
    c = a.constraints.new('LOCKED_TRACK'); c.target = cam; c.track_axis = 'TRACK_Z'; c.lock_axis = 'LOCK_X'
    b = sin_sombra(props(obj(f'{nombre}_frente', plano(f'{nombre}_frente', -1.12, 1.12, -1.12, 1.12, 0, mat_carta('Llama_frente', tex + '/llama_frente.png', 4, 3)), 'Efectos_llama'))); b.parent = brazo; b.location = (x, 0, -1.35); c = b.constraints.new('COPY_ROTATION'); c.target = cam
    l = bpy.data.lights.new(f'{nombre}_luz', 'POINT'); l.shadow_soft_size = .5; l.color = (.02, .25, 1.); l.energy = 0; o = obj(f'{nombre}_luz', l, 'Efectos_llama'); o.parent = brazo; o.location = (x, 0, -1.1); return a, b, o
