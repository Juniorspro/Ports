"""Calcomanía de la cara para el render «Vick atrapado»: proyecta de frente (+X del modelo de Rezona) la zona de los ojos
y la boca de juni.glb, toma la piel de su textura (la capa más honda que mira al frente: el flequillo queda afuera),
borra los ojos rellenando con la piel de alrededor (difusión) y guarda:
  cara_base.png  — la cara sin ojos en el espacio de la calcomanía (W×H)
  cara.json      — la grilla de puntos sobre la cara (para armar la malla pegada al hueso Head) y dónde estaban los ojos
uso: python3 herramientas/cara_decal.py juni.glb carpeta_salida"""
import sys, json, struct, io
import numpy as np
from PIL import Image

glb, dst = sys.argv[1], sys.argv[2]
b = open(glb, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin0 = 20 + n + 8
T = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32}; C = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def acc(i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]; o = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    return np.frombuffer(b, dtype=T[a['componentType']], count=a['count'] * C[a['type']], offset=o).reshape(a['count'], C[a['type']])
pr = j['meshes'][0]['primitives'][0]
P = acc(pr['attributes']['POSITION']).astype(np.float64); UV = acc(pr['attributes']['TEXCOORD_0']).astype(np.float64); I = acc(pr['indices']).reshape(-1, 3)
src = j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
bv = j['bufferViews'][j['images'][src]['bufferView']]; o = bin0 + bv.get('byteOffset', 0)
tex = np.asarray(Image.open(io.BytesIO(b[o:o + bv['byteLength']])).convert('RGB')).astype(np.float64); TH, TW = tex.shape[:2]

# la ventana (de frente: x de la imagen = -z, y de la imagen = -y)
Z0, Z1, Y0, Y1 = -0.075, 0.075, 0.806, 0.906
W, H = 480, int(round(480 * (Y1 - Y0) / (Z1 - Z0)))
zs = Z1 - (np.arange(W) + 0.5) / W * (Z1 - Z0); ys = Y1 - (np.arange(H) + 0.5) / H * (Y1 - Y0)
ZZ, YY = np.meshgrid(zs, ys)
hx = np.full((H, W), -9.0); hu = np.zeros((H, W)); hv = np.zeros((H, W))
A, Bv, Cv = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
nrm = np.cross(Bv - A, Cv - A); cen = (A + Bv + Cv) / 3
sel = (cen[:, 0] > 0.03) & (cen[:, 1] > Y0 - 0.02) & (cen[:, 1] < Y1 + 0.02) & (np.abs(cen[:, 2]) < 0.1) & (nrm[:, 0] > 0)
print('triángulos', sel.sum(), 'imagen', W, H)
for t in np.nonzero(sel)[0]:
    a, bb, c = P[I[t]]; ua, ub, uc = UV[I[t]]
    zmin, zmax = min(a[2], bb[2], c[2]), max(a[2], bb[2], c[2]); ymin, ymax = min(a[1], bb[1], c[1]), max(a[1], bb[1], c[1])
    i0 = max(0, int((Z1 - zmax) / (Z1 - Z0) * W) - 1); i1 = min(W, int((Z1 - zmin) / (Z1 - Z0) * W) + 2)
    k0 = max(0, int((Y1 - ymax) / (Y1 - Y0) * H) - 1); k1 = min(H, int((Y1 - ymin) / (Y1 - Y0) * H) + 2)
    if i0 >= i1 or k0 >= k1: continue
    pz, py = ZZ[k0:k1, i0:i1], YY[k0:k1, i0:i1]
    d = (bb[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (bb[1] - a[1])
    if abs(d) < 1e-12: continue
    l1 = ((pz - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (py - a[1])) / d
    l2 = ((bb[2] - a[2]) * (py - a[1]) - (pz - a[2]) * (bb[1] - a[1])) / d
    l0 = 1 - l1 - l2; m = (l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6)
    x = l0 * a[0] + l1 * bb[0] + l2 * c[0]
    cur = hx[k0:k1, i0:i1]; better = m & ((cur < -1) | (x < cur))  # (la capa más honda que mira al frente: la piel)
    cur[better] = x[better]
    hu[k0:k1, i0:i1][better] = (l0 * ua[0] + l1 * ub[0] + l2 * uc[0])[better]; hv[k0:k1, i0:i1][better] = (l0 * ua[1] + l1 * ub[1] + l2 * uc[1])[better]
ok = hx > -1
img = np.zeros((H, W, 4)); px = np.clip((hu * (TW - 1)).round().astype(int), 0, TW - 1); py_ = np.clip((hv * (TH - 1)).round().astype(int), 0, TH - 1)
img[..., :3] = tex[py_, px]; img[..., 3] = ok * 255
# los ojos (donde estaban, en la imagen) y la boca
OJOS = [((Z1 - 0.030) / (Z1 - Z0) * W, (Y1 - 0.8745) / (Y1 - Y0) * H), ((Z1 + 0.030) / (Z1 - Z0) * W, (Y1 - 0.8745) / (Y1 - Y0) * H)]
BOCA = ((Z1 - 0.0) / (Z1 - Z0) * W, (Y1 - 0.833) / (Y1 - Y0) * H)
yy, xx = np.mgrid[0:H, 0:W]
mask = np.zeros((H, W), bool)
for (cx, cy) in OJOS: mask |= ((xx - cx) / 62) ** 2 + ((yy - cy) / 30) ** 2 < 1
mask &= ok
# relleno por difusión (Laplace) con la piel del borde
f = img[..., :3].copy(); f[mask] = f[~mask & ok].mean(0)
okf = ok.astype(float)
for it in range(1400):
    s = np.zeros_like(f); c = np.zeros((H, W))
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        s += np.roll(np.roll(f * okf[..., None], dy, 0), dx, 1); c += np.roll(np.roll(okf, dy, 0), dx, 1)
    nf = s / np.maximum(c, 1)[..., None]; f[mask] = nf[mask]
img[..., :3] = f
Image.fromarray(img.clip(0, 255).astype(np.uint8), 'RGBA').save(dst + '/cara_base.png')
# la grilla para la malla (49×33 puntos), un poco por delante de la piel
GW, GH = 49, 33; pts = []
hxf = hx.copy()
for _ in range(60):  # (huecos: el vecino válido más cercano, para que la malla no se doble)
    bad = hxf < -1
    if not bad.any(): break
    nb = np.maximum.reduce([np.roll(hxf, 1, 0), np.roll(hxf, -1, 0), np.roll(hxf, 1, 1), np.roll(hxf, -1, 1)]); hxf[bad] = nb[bad]
for gy in range(GH):
    for gx in range(GW):
        u, v = gx / (GW - 1), gy / (GH - 1); i = min(W - 1, int(u * (W - 1))); k = min(H - 1, int(v * (H - 1)))
        pts += [round(float(hxf[k, i]) + 0.0016, 5), round(float(Y1 - v * (Y1 - Y0)), 5), round(float(Z1 - u * (Z1 - Z0)), 5)]
json.dump({'w': W, 'h': H, 'gw': GW, 'gh': GH, 'pts': pts, 'ojos': [[round(x, 1), round(y, 1)] for x, y in OJOS], 'boca': [round(BOCA[0], 1), round(BOCA[1], 1)],
           'caja': [Z0, Z1, Y0, Y1]}, open(dst + '/cara.json', 'w'))
print('ok', ok.mean().round(3), 'ojos', OJOS, 'boca', BOCA)
