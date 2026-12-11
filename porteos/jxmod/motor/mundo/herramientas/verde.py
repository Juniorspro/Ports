#!/usr/bin/env python3
"""Una imagen con fondo verde de croma (IA) → PNG con alfa, pixelado y con pocos colores, como las otras manos.

uso: verde.py <imagen.png> <salida.png> [ancho=384] [colores=32] [recortar=1]

- el verde se saca por cuánto domina el verde sobre el rojo y el azul (con un borde suave de dos pasos) y el halo verde
  de las orillas se apaga (el verde no puede pasar al rojo ni al azul);
- con recortar=1 se corta al contenido y se imprime dónde quedó (u0 v0 u1 v1 de la imagen original): el juego lo usa para
  poner la imagen en su lugar.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

src, dst = sys.argv[1:3]
ancho = int(sys.argv[3]) if len(sys.argv) > 3 else 384
colores = int(sys.argv[4]) if len(sys.argv) > 4 else 32
recortar = (sys.argv[5] if len(sys.argv) > 5 else "1") == "1"
im = Image.open(src).convert("RGB"); W0, H0 = im.size
a = np.asarray(im, np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
verde = g - np.maximum(r, b)
al = np.clip(1 - (verde - 0.1) / 0.2, 0, 1)
al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)), np.float32) / 255
rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b])
caja = (0, 0, W0, H0)
if recortar:
    ys, xs = np.where(al > 0.5); pad = 8
    caja = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(W0, xs.max() + pad), min(H0, ys.max() + pad))
x0, y0, x1, y1 = caja
rgb, al = rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]
alto = int(round((y1 - y0) * ancho / (x1 - x0)))
p = np.dstack([rgb * al[..., None], al])
q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((ancho, alto), Image.BOX), np.float32) / 255
q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
c = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(colores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
c.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
c.save(dst)
print(f"{dst}: {ancho}x{alto}; caja {x0 / W0:.4f} {y0 / H0:.4f} {x1 / W0:.4f} {y1 / H0:.4f}")
