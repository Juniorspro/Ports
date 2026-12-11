#!/usr/bin/env python3
"""La otra mano: la que sostiene el cuadro de la selfie en primera persona (2.5D, como la mano de siempre). Parte de una
imagen hecha con IA (gpt-image-2 en Rezona): la mano derecha sosteniendo el cuadro, fondo verde y la foto en magenta.
  - saca el verde (borde suave, sin el reflejo verde en la piel)
  - el hueco magenta queda transparente y se miden sus cuatro esquinas: ahí el juego pone la selfie (debajo de la
    mano: los dedos que tapan el borde quedan adelante)
  - pixelada como la otra mano: 384x256 con una paleta de 32 colores, el alfa duro
Escribe activos/mano_cuadro.png y activos/mano_cuadro_hueco.txt (las esquinas u, v: arriba izq., arriba der., abajo
der., abajo izq.). El juego la mueve: el vaivén, el balanceo al caminar y, cada tanto, la inclina de un lado al otro.
uso: mano_cuadro.py <imagen.png> <carpeta_activos>"""
import sys
import numpy as np
from PIL import Image, ImageFilter
src, A = sys.argv[1:3]
W, H = 384, 256
a = np.asarray(Image.open(src).convert("RGB").resize((W * 2, H * 2), Image.LANCZOS), np.float32) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
verde = g - np.maximum(r, b)
magenta = (r > 0.55) & (b > 0.55) & (g < 0.45) & (np.abs(r - b) < 0.35)
al = np.clip(1 - (verde - 0.1) / 0.2, 0, 1); al[magenta] = 0.0
al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)), np.float32) / 255
rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b])
# (las esquinas del hueco: los puntos extremos en las diagonales; un poco hacia afuera: la foto queda debajo del marco y no se ve una línea en el borde)
ys, xs = np.where(magenta)
if len(xs) < 50: raise SystemExit("no encontré el hueco magenta")
s, d = xs + ys, xs - ys
esq = [(xs[np.argmin(s)], ys[np.argmin(s)]), (xs[np.argmax(d)], ys[np.argmax(d)]), (xs[np.argmax(s)], ys[np.argmax(s)]), (xs[np.argmin(d)], ys[np.argmin(d)])]
cx, cy = xs.mean(), ys.mean(); esq = [(x - (cx - x) * 0.04, y - (cy - y) * 0.04) for x, y in esq]
# (achicar con el alfa premultiplicado y pixelar con una paleta de 32 colores, como la otra mano)
p = np.dstack([rgb * al[..., None], al])
q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((W, H), Image.BOX), np.float32) / 255
q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
c = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
c.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
c.save(f"{A}/mano_cuadro.png")
open(f"{A}/mano_cuadro_hueco.txt", "w").write("[" + ", ".join(f"[{x / (W * 2):.4f}, {y / (H * 2):.4f}]" for x, y in esq) + "]\n")
print("mano_cuadro.png; hueco:", [(round(x / (W * 2), 3), round(y / (H * 2), 3)) for x, y in esq])
