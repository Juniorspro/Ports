#!/usr/bin/env python3
"""Tom en la toma del capítulo 3 (persona generada con IA): la hoja de IA de 4 columnas (1 o 2 filas), fondo verde →
activos/tom_rasca.png: 4 columnas por las mismas filas, todos los cuadros del mismo tamaño y con los pies abajo de todo
(la fila de cuadros se alinea por los pies: si no, Tom salta al cambiar de cuadro), pixelada. No va al repo (.gitignore).
uso: tom_rasca.py <hoja.png> <salida.png> [filas=1]"""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]; filas = int(sys.argv[3]) if len(sys.argv) > 3 else 1
im = Image.open(src).convert("RGB"); W, H = im.size
a = np.asarray(im, np.float32) / 255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
al = np.clip(1 - (g - np.maximum(r, b) - 0.1) / 0.2, 0, 1)
al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)), np.float32) / 255
rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b])
fw, fh = W // 4, H // filas
# (cada cuadro: su caja vertical; el alto común es el mayor, y cada uno se pega abajo por los pies)
cajas = []
for f in range(filas):
    for k in range(4):
        sub = al[f * fh:(f + 1) * fh, k * fw:(k + 1) * fw]; ys, xs = np.where(sub > 0.5)
        cajas.append((ys.min(), ys.max() + 1) if len(ys) else (0, fh))
alto = max(c[1] - c[0] for c in cajas) + 8
FW = 128; FH = int(round(alto * FW / fw))
hoja = Image.new("RGBA", (FW * 4, FH * filas))
for f in range(filas):
    for k in range(4):
        y0, y1 = cajas[f * 4 + k]; y0 = max(0, y1 + 2 - alto)
        sl = (slice(f * fh + y0, f * fh + y1 + 2), slice(k * fw, (k + 1) * fw))
        p = np.dstack([rgb[sl] * al[sl][..., None], al[sl]])
        lienzo = np.zeros((alto, fw, 4), np.float32); lienzo[alto - p.shape[0]:] = p
        q = np.asarray(Image.fromarray((lienzo * 255).astype(np.uint8), "RGBA").resize((FW, FH), Image.BOX), np.float32) / 255
        q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
        cc = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
        cc.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
        hoja.paste(cc, (k * FW, f * FH))
hoja.save(dst); print(dst, hoja.size, "cuadro", FW, "x", FH, "proporción", round(FW / FH, 3))
