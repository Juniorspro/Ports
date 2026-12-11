#!/usr/bin/env python3
"""Tom rascándose la cabeza (capítulo 3): la hoja de IA de 4 cuadros en fila, fondo verde → activos/tom_rasca.png
(4 cuadros de igual ancho, recortados al alto común y con los pies abajo de todo), pixelada. No va al repo (.gitignore).
uso: tom_rasca.py <hoja.png> <salida.png>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]
im = Image.open(src).convert("RGB"); W, H = im.size
a = np.asarray(im, np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
al = np.clip(1 - (g - np.maximum(r, b) - 0.1) / 0.2, 0, 1)
al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)), np.float32) / 255
rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b])
ys, xs = np.where(al > 0.5); y0, y1 = max(0, ys.min() - 6), min(H, ys.max() + 2)
fw = W // 4; FW = 128; FH = int(round((y1 - y0) * FW / fw))
hoja = Image.new("RGBA", (FW * 4, FH))
for k in range(4):
    c = slice(k * fw, (k + 1) * fw)
    p = np.dstack([rgb[y0:y1, c] * al[y0:y1, c, None], al[y0:y1, c]])
    q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((FW, FH), Image.BOX), np.float32) / 255
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
    cc = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    cc.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
    hoja.paste(cc, (k * FW, 0))
hoja.save(dst); print(dst, hoja.size, "proporción de un cuadro (ancho/alto):", round(FW / FH, 3))
