"""Guarda un plano como .blend editable: animación en fotogramas clave, texturas y fuentes adentro, todo ordenado en colecciones.
uso: python blend.py CARPETA (oeste|papel|bar) PLANO salida.blend [--uno cada_cuantos_cuadros=2]"""
import sys, os, math, importlib
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, '../../voice_room_pool/3d')]
S, archivo, plano, sal = sys.argv[1:5]; CADA = int(sys.argv[6]) if len(sys.argv) > 6 else 2
import bpy, numpy as np
if archivo == 'bar': import planos3d as M; n = M.CUAD[plano][1] - M.CUAD[plano][0]; e = M.Esc(S, plano); f = M.PL[plano](e)
else: M = importlib.import_module(archivo); fn, n = M.PL[plano]; e = M.Escena(S, plano); f = fn(e)
pinta = lambda i: e.cuadro(i / 30, i) if hasattr(e, 'cuadro') else f(i / 30, i)
s = e.s; F = sorted({*range(0, n, CADA), n - 1}); ojos = list(getattr(e, 'r', {}).get('ojos', {}).values()) if getattr(e, 'r', None) else []; nv = [len(o.data.vertices) for o in ojos]; visto = {}; OJ = [[] for _ in ojos]

def clave(d, prop, valor, i, dueno):                             # sólo escribe la clave si el valor se movió: las curvas quedan limpias
    k = (dueno, prop); v = tuple(valor) if hasattr(valor, '__len__') else (valor,); a = visto.get(k)
    if a is None: visto[k] = [v, i, v, False]; return
    if any(abs(p - q) > 1e-5 for p, q in zip(v, a[2])):
        if not a[3]: d.keyframe_insert(prop, frame=a[1]) if False else None
        a[3] = True
    a[2] = v

obj = [o for o in s.collection.all_objects if o.type not in ('LIGHT',)]; esq = [o for o in obj if o.type == 'ARMATURE']; q0 = {}
def continuo(b, k):                                              # el cuaternión nunca da la vuelta larga
    q = b.rotation_quaternion
    if k in q0 and q0[k].dot(q) < 0: b.rotation_quaternion = -q
    q0[k] = b.rotation_quaternion.copy()
# primera pasada: qué se mueve
def foto():
    D = {}
    for o in obj:
        D[o.name, 'location'] = tuple(o.location); D[o.name, 'scale'] = tuple(o.scale); D[o.name, 'hide_render'] = (float(o.hide_render),); D[o.name, 'rot'] = tuple(o.rotation_quaternion if o.rotation_mode == 'QUATERNION' else o.rotation_euler)
    for a in esq:
        for b in a.pose.bones: D[a.name, b.name, 'location'] = tuple(b.location); D[a.name, b.name, 'scale'] = tuple(b.scale); D[a.name, b.name, 'rot'] = tuple(b.rotation_quaternion if b.rotation_mode == 'QUATERNION' else b.rotation_euler)
    return D
pinta(0); base = foto(); mueve = set()
for i in F[1:]:
    pinta(i)
    for k, v in foto().items():
        if k not in mueve and any(abs(p - q) > 1e-5 for p, q in zip(v, base[k])): mueve.add(k)
# segunda pasada: claves
for i in F:
    pinta(i); fr = i + 1
    for o in obj:
        r = 'rotation_quaternion' if o.rotation_mode == 'QUATERNION' else 'rotation_euler'
        if o.rotation_mode == 'QUATERNION': continuo(o, o.name)
        for p, k in (('location', 'location'), ('scale', 'scale'), ('hide_render', 'hide_render'), (r, 'rot')):
            if (o.name, k) in mueve: o.keyframe_insert(p, frame=fr)
        if (o.name, 'hide_render') in mueve: o.hide_viewport = o.hide_render; o.keyframe_insert('hide_viewport', frame=fr); o.hide_viewport = False
    for a in esq:
        for b in a.pose.bones:
            r = 'rotation_quaternion' if b.rotation_mode == 'QUATERNION' else 'rotation_euler'
            if b.rotation_mode == 'QUATERNION': continuo(b, (a.name, b.name))
            for p, k in (('location', 'location'), ('scale', 'scale'), (r, 'rot')):
                if (a.name, b.name, k) in mueve: b.keyframe_insert(p, frame=fr)
    for o in obj:
        ks = getattr(o.data, 'shape_keys', None) if o.type == 'MESH' else None
        if ks: [k.keyframe_insert('value', frame=fr) for k in ks.key_blocks[1:]]
    e.c.data.keyframe_insert('lens', frame=fr)
    if e.c.data.dof.use_dof: e.c.data.dof.keyframe_insert('focus_distance', frame=fr)
    for j, o in enumerate(ojos): v = np.empty(nv[j] * 3, np.float32); o.data.vertices.foreach_get('co', v); OJ[j].append(v)
# ojos de Rezo (se deforman por vértice): una forma por gesto distinto
for o, L in zip(ojos, OJ):
    o.data.vertices.foreach_set('co', L[0]); o.shape_key_add(name='Base'); usadas = [(0, L[0], None)]; quien = []
    for v in L:
        for j, w, _ in usadas:
            if np.abs(v - w).max() < 4e-4: quien.append(j); break
        else: k = o.shape_key_add(name=f'gesto_{len(usadas):02d}'); k.data.foreach_set('co', v); usadas.append((len(usadas), v, k)); quien.append(len(usadas) - 1)
    for j, _, k in usadas[1:]:
        ant = None
        for x, i in enumerate(F):
            on = float(quien[x] == j)
            if on != ant or x + 1 < len(F) and float(quien[x + 1] == j) != on: k.value = on; k.keyframe_insert('value', frame=i + 1)
            ant = on
for a in bpy.data.actions:
    for cu in (cu for la in a.layers for st in la.strips for cb in st.channelbags for cu in cb.fcurves):
        for k in cu.keyframe_points: k.interpolation = 'CONSTANT' if cu.data_path.startswith('hide') else 'LINEAR'
# ── orden: colecciones, cámara, luces, render y textos ──
def col(nom): c = bpy.data.collections.new(nom); s.collection.children.link(c); return c
MAX, REZ, SET, LUZ, UTI = (col(f'{plano} {k}') for k in ('MAX rig', 'REZO rig', 'SCENE', 'LIGHTS', 'PROPS')); C = {'esqueleto': MAX}
def raiz(o):
    while o.parent: o = o.parent
    return o
rz = {o.name for o in ojos} | {getattr(e, 'r', {}).get(k).name for k in ('raiz', 'malla', 'huesos') if getattr(e, 'r', None) and getattr(e.r.get(k), 'name', None)} if getattr(e, 'r', None) else set()
for o in list(s.collection.all_objects):
    b = raiz(o); n_ = o.name; m_ = [x.object for x in o.modifiers if x.type == 'ARMATURE'] if o.type in ('MESH', 'CURVE') else []
    c = LUZ if o.type == 'LIGHT' else REZ if n_ in rz or b.name in rz or any(x.name in rz for x in m_) else MAX if b.name.startswith('esqueleto') or n_.startswith(('persona', 'mano.')) or any(x.name.startswith('esqueleto') for x in m_) else UTI if any(k[0] in (n_, b.name) for k in mueve) and o.type != 'CAMERA' else SET
    [k.objects.unlink(o) for k in list(o.users_collection) if k.name not in ('heroe',)]; c.objects.link(o)
for c in (MAX, REZ, UTI):
    if not c.objects: bpy.data.collections.remove(c)
s.name = plano
if archivo == 'bar' and s.world: s.world.light_settings.distance = 1.
s.frame_start, s.frame_end = 1, n; s.frame_set(1); r = s.render; r.fps = 30; r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, 100; r.engine = 'CYCLES'; y = s.cycles; y.samples = 64; y.use_denoising = True; y.max_bounces = 2; y.use_fast_gi = True; y.fast_gi_method = 'REPLACE'; y.ao_bounces_render = 1; y.caustics_reflective = y.caustics_refractive = False; r.use_motion_blur = archivo == 'bar' and plano in ('S3', 'S7', 'S10', 'S12'); r.motion_blur_shutter = .45; r.filepath = '//render/'; r.film_transparent = bool(getattr(e, 'alfa', 0) or plano == 'S18'); s.camera = e.c; e.c.name = f'{plano} CAMERA'; r.use_border = False
t = bpy.data.texts.new(f'READ ME {plano}'); t.write(f'''Rezona Voice Room - shot {plano} ({archivo})
{n} frames at 30 fps, 1080 x 1920. Press Space to play, F12 to render a frame, Ctrl+F12 to render all.

Collections
  MAX rig     character with skeleton "esqueleto" (pose mode to edit)
  REZO rig    dino with skeleton, face shape keys and eye shape keys (gesto_XX)
  PROPS       everything animated that is not a character
  SCENE       set and camera
  LIGHTS      lights

Animation is baked: one key every {CADA} frames, linear. Textures and fonts are packed inside this file.
''')
try: bpy.ops.file.pack_all()
except RuntimeError as x: print('pack:', x)
bpy.ops.outliner.orphans_purge(do_recursive=True); os.makedirs(os.path.dirname(os.path.abspath(sal)), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sal), compress=True); print(plano, n, 'cuadros,', len(mueve), 'canales,', round(os.path.getsize(sal) / 1e6, 1), 'MB')
