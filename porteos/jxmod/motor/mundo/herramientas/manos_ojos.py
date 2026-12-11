#!/usr/bin/env python3
"""Las dos manos que se frotan los ojos al despertar (primera persona, 2.5D como la mano de siempre): de una hoja de 2x2
hecha con IA (gpt-image-2 en Rezona, fondo verde: suben los puños, frotan, frotan, bajan abiertas) al atlas
activos/manos_ojos.png de 2x2 cuadros de 256x170: sin el verde (y sin su reflejo en la piel), pixeladas y con una sola
paleta de 32 colores para los cuatro cuadros (así no titilan).
uso: manos_ojos.py <hoja.png> <carpeta_activos>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
hoja, act = sys.argv[1:3]
CW, CH = 256, 170
a = np.asarray(Image.open(hoja).convert("RGB"), np.float32) / 255; H, W = a.shape[:2]
cuadros = []
for k in range(4):
    x0, y0 = (k % 2) * W // 2, (k // 2) * H // 2
    c = a[y0 + 4:y0 + H // 2 - 4, x0 + 4:x0 + W // 2 - 4]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    al = np.clip(1 - ((g - np.maximum(r, b)) - 0.1) / 0.2, 0, 1)
    al = np.where((c.min(2) > 0.85), 0.0, al)                         # (la rayita blanca entre cuadros)
    al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b])
    p = np.dstack([rgb * al[..., None], al])
    q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((CW, CH), Image.BOX), np.float32) / 255
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4); cuadros.append(np.clip(q, 0, 1))
tira = Image.fromarray((np.hstack([c[..., :3] for c in cuadros]) * 255).astype(np.uint8))
pal = tira.quantize(32, method=Image.Quantize.MEDIANCUT)
atlas = Image.new("RGBA", (CW * 2, CH * 2))
for k, c in enumerate(cuadros):
    q = Image.fromarray((c[..., :3] * 255).astype(np.uint8)).quantize(palette=pal, dither=Image.Dither.NONE).convert("RGBA")
    q.putalpha(Image.fromarray((c[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
    atlas.paste(q, ((k % 2) * CW, (k // 2) * CH))
atlas.save(f"{act}/manos_ojos.png", optimize=True); print("manos_ojos.png: 4 cuadros de", CW, "x", CH)
