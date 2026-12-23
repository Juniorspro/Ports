"""Junta varias tomas .blend en un solo archivo, una escena por toma, sin repetir texturas ni mallas.  uso: python junta.py salida.blend toma.blend=«Nombre»…"""
import bpy, sys, os, re, hashlib, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True); vieja = bpy.context.scene; T = []
for x in sys.argv[2:]:
    f, nom = x.split('=', 1)
    with bpy.data.libraries.load(f, link=False) as (a, b): b.scenes, b.texts = a.scenes, a.texts[:0]
    s = b.scenes[0]; s.name = nom; T.append(s)
bpy.context.window.scene = T[0] if bpy.context.window else T[0]; bpy.data.scenes.remove(vieja)
raiz = lambda n: re.sub(r'\.\d{3}$', '', n)
def une(col, firma):
    D, q = {}, 0
    for x in sorted(col, key=lambda x: x.name):
        k = firma(x)
        if k is None: continue
        if k in D: x.user_remap(D[k]); q += 1
        else: D[k] = x
    bpy.ops.outliner.orphans_purge(do_recursive=True); return q
def fm(m):
    if m.shape_keys: return None
    v = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', v); i = np.empty(len(m.polygons), np.int32); m.polygons.foreach_get('material_index', i); return (len(m.polygons), hashlib.md5(v.tobytes() + i.tobytes()).hexdigest(), tuple(x.name if x else '' for x in m.materials))
q = [une(bpy.data.images, lambda i: (raiz(i.name), tuple(i.size), i.packed_file.size if i.packed_file else i.name)), une(bpy.data.fonts, lambda f: raiz(f.name)), une(bpy.data.materials, lambda m: (raiz(m.name), len(m.node_tree.nodes) if m.node_tree else 0, tuple(round(c, 4) for c in m.diffuse_color), tuple(tuple(np.round(n.inputs[0].default_value[:], 4)) for n in (m.node_tree.nodes if m.node_tree else []) if n.type == 'BSDF_PRINCIPLED'))), une(bpy.data.meshes, fm)]
t = bpy.data.texts.new('READ ME'); t.write('''Rezona Voice Room - editable 3D scenes
Each shot is a SCENE: pick it in the scene menu, top right.
''' + '\n'.join(f'  {s.name}   {s.frame_end} frames' for s in T) + '''

30 fps, 1080 x 1920. Space = play, F12 = render one frame, Ctrl+F12 = render the shot.
Collections in every shot: MAX rig, REZO rig, PROPS (animated things), SCENE (set and camera), LIGHTS.
Characters: select the skeleton and go to Pose Mode. Animation is baked, one key every 2 frames.
Rezo's face: shape keys on the body (smile, lip, crooked) and on the eyes (gesto_XX).
Textures and fonts are packed inside the file.
''')
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[1])), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[1]), compress=True); print('unidos', q, 'escenas', len(bpy.data.scenes), 'objetos', len(bpy.data.objects), round(os.path.getsize(sys.argv[1]) / 1e6, 1), 'MB')
