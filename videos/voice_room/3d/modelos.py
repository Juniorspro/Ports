"""Exporta los modelos sueltos en .glb (personajes con esqueleto y objetos) y los vuelve a leer para comprobarlos.
uso: python modelos.py CARPETA SALIDA [nombre…]"""
import sys, os, math
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [AQUI, os.path.join(AQUI, '../../voice_room_pool/3d')]
import bpy, bar, persona, rezo, locos, papel, oeste
from base3d import V, carta
S, SAL = sys.argv[1:3]; CUAL = sys.argv[3:]
def ficha(e): [setattr(e.ficha(a, b), 'location', V(x * .14, 0, 0)) for x, (a, b) in enumerate([(6, 6), (1, 1), (5, 4), (3, 2)])]
def cartas(e): [setattr(carta(S, k), 'location', V(x * .14, 0, 0)) for x, k in enumerate(['mas4', 'comodin', 'r5', 'v3', 'y9'])]
def tierra(e): r, H = e.tierra(1., True); [setattr(h, 'location', V(.35 * s, 0, 0)) for h, s in zip(H, (1, -1))]
def bolas(e): [(setattr(o, 'animation_data_clear', None) if False else o.animation_data_clear(), setattr(o, 'location', V(x * .08, 0, 0))) for x, o in enumerate(v for v in bar.bolas().values() if hasattr(v, 'location'))]
def gary(e, **k): g = locos.Canica(e, **k); g.pose(0, 0, None)
MOD = {
  'max_rigged': (locos, lambda e: e.el()), 'rezo_rigged': (locos, lambda e: e.dino(0, 0, 0)), 'cat_drawing': (locos, lambda e: papel.Gato(e).pose(0)),
  'gary': (locos, lambda e: gary(e, r=.5)), 'gary_wife': (locos, lambda e: gary(e, col='#FF6FA8', r=.45, esposa=True)), 'gary_kid': (locos, lambda e: gary(e, col='#FF8A8A', r=.2)),
  'knife': (locos, lambda e: e.cuchillo()), 'knife_target': (locos, lambda e: e.diana(1., (0, 0, 0))), 'domino_tiles': (locos, ficha), 'one_card_cards': (locos, cartas), 'broken_earth': (locos, tierra), 'phone': (locos, lambda e: e.telefono()),
  'moustache': (locos, lambda e: e.bigote(e.vacio('bigote'))), 'cowboy_hat': (locos, lambda e: oeste.sombrero(k=1.2)), 'giant_pencil': (locos, lambda e: papel.Escena.lapiz(e, 1., .05, '#3FA9FF')), 'pool_table': (locos, lambda e: bar.mesa()), 'pool_cue': (locos, lambda e: bar.taco()), 'pool_balls': (locos, bolas),
}
bpy.ops.preferences.addon_enable(module='io_scene_gltf2'); os.makedirs(SAL, exist_ok=True)
for n, (M, f) in MOD.items():
    if CUAL and n not in CUAL: continue
    e = M.Escena(S, 'modelo'); f(e); bpy.context.view_layer.update()
    for o in list(e.s.collection.all_objects):
        if o.type in ('CAMERA', 'LIGHT'): bpy.data.objects.remove(o)
    for m in bpy.data.materials:                                 # los colores procedurales no viajan en .glb: queda el tono medio
        if not m.node_tree: continue
        b = next((x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None); l = b and b.inputs['Base Color'].links
        if l and l[0].from_node.type == 'VALTORGB': c = [q.color for q in l[0].from_node.color_ramp.elements]; m.node_tree.links.remove(l[0]); b.inputs['Base Color'].default_value = c[0]
    p = os.path.join(SAL, n + '.glb'); bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', export_apply=False, export_animations=False, export_skins=True, export_morph=True, export_yup=True)
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.preferences.addon_enable(module='io_scene_gltf2'); bpy.ops.import_scene.gltf(filepath=p); O = bpy.data.objects
    print(f'{n:16s} {os.path.getsize(p) / 1e6:6.2f} MB  mallas {sum(o.type == "MESH" for o in O):3d}  caras {sum(len(o.data.polygons) for o in O if o.type == "MESH"):7d}  huesos {sum(len(o.data.bones) for o in O if o.type == "ARMATURE"):3d}  formas {sum(len(o.data.shape_keys.key_blocks) - 1 for o in O if o.type == "MESH" and o.data.shape_keys):3d}', flush=True)
