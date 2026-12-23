"""Las dos versiones del avatar en pose T, mismo encuadre: 2D dibujado (tintas planas y línea) y 3D.  uso: avatar.py CARPETA"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, persona
from mathutils import Vector
from scipy import ndimage as nd
from PIL import Image
S = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); d = persona.crea(S + '/rz/assets/avatar-g1.glb'); persona.posa(d, persona.T_()); s = bpy.context.scene; r = s.render; y = s.cycles; r.engine = 'CYCLES'; y.samples = 24; y.use_denoising = True; y.max_bounces = 3
r.resolution_x, r.resolution_y = 1080, 1920; r.film_transparent = True; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.threads_mode = 'FIXED'; r.threads = 3
c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; c.location = (0, -7, .90); c.rotation_euler = (Vector((0, 0, .90)) - c.location).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = 36 * 7 / 3.32
s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.32, .33, .40, 1); s.view_settings.view_transform = 'Khronos PBR Neutral'
L = []
for p, e, col, tam in (((-2.2, -3.2, 2.6), 210, (1, .90, .80), 1.0), ((2.4, 1.6, 2.4), 160, (.62, .60, 1), .8), ((-2.2, 1.8, 2.2), 120, (1, .55, .22), .8)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.color, l.size = e, col, tam; o = bpy.data.objects.new('l', l); o.location = p; s.collection.objects.link(o); o.rotation_euler = (Vector((0, 0, 1.1)) - o.location).to_track_quat('-Z', 'Y').to_euler(); L.append(o)
r.filepath = S + '/2d/avatar3d.png'; bpy.ops.render.render(write_still=True)
# 2D: color plano (sin luces, fondo blanco) + sombra dura en dos tonos + línea de tinta
s.view_settings.view_transform = 'Standard'; [setattr(o, 'hide_render', True) for o in L]
for m in bpy.data.materials:
    b = m.node_tree and m.node_tree.nodes.get('Principled BSDF')
    if b:
        nt = m.node_tree; em = nt.nodes.new('ShaderNodeEmission'); k = b.inputs['Base Color']; em.inputs[0].default_value = k.default_value
        if k.links: nt.links.new(k.links[0].from_socket, em.inputs[0])
        nt.links.new(em.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
y.samples = 16; y.use_denoising = False; r.filepath = S + '/2d/plano.png'; bpy.ops.render.render(write_still=True)
A = np.asarray(Image.open(S + '/2d/plano.png').convert('RGBA')).astype(float) / 255; T = np.asarray(Image.open(S + '/2d/avatar3d.png').convert('RGBA')).astype(float) / 255; al = A[..., 3]; c_ = A[..., :3].copy()
for i in range(3): c_[..., i] = nd.median_filter(c_[..., i], 5)
luz = nd.gaussian_filter((T[..., :3].mean(2) + .04) / (c_.mean(2) + .10), 5); som = nd.gaussian_filter((luz < np.percentile(luz[al > .5], 36)).astype(float), 1.1)[..., None]; bri = nd.gaussian_filter((luz > np.percentile(luz[al > .5], 90)).astype(float), 1.1)[..., None]
c_ = np.clip((c_ - .5) * 1.06 + .53, 0, 1); q = c_ * (1 - som * np.array([.36, .40, .26])); q = q + (1 - q) * bri * .20
g = nd.gaussian_filter(c_, (1.4, 1.4, 0)); bor = np.sqrt(sum(nd.sobel(g[..., i], 0) ** 2 + nd.sobel(g[..., i], 1) ** 2 for i in range(3))); lin = np.clip((bor - .42) * 3.2, 0, 1); lin = nd.gaussian_filter(lin, .7)
yy, xx = np.mgrid[:al.shape[0], :al.shape[1]]; cara = np.exp(-(((xx - 540) / 60) ** 4 + ((yy - 585) / 62) ** 4)); lin = (lin * (1 - .75 * cara))[..., None]; tinta = np.array([.045, .035, .06]); q = q * (1 - lin) + tinta * lin
ext = nd.binary_dilation(al > .5, iterations=6); sil = nd.gaussian_filter(ext.astype(float), .9); a = np.maximum(sil, al); q = q * al[..., None] + tinta * (1 - al[..., None])
Image.fromarray((np.dstack([np.clip(q, 0, 1), a]) * 255).astype('uint8')).save(S + '/2d/avatar2d.png')
