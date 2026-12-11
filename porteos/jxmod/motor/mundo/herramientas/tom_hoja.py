#!/usr/bin/env python3
"""Tom durmiendo al estilo de los videos de Vick Vacilo: un personaje 2.5D (una persona de verdad recortada) dentro del
mundo 3D, animado con pocos cuadros —entrecortado, como stop-motion—. Parte de UNA hoja generada con IA (gpt-image-2 en
Rezona) con 4 cuadros de la respiración uno debajo del otro, sobre fondo verde: al salir de la misma imagen, la cara, la
ropa y la luz son iguales en los 4.
  - corta las 4 filas, saca el verde (borde suave, sin el reflejo verde en el pelo y la piel)
  - alinea cada cuadro con el primero (la IA los corre unos píxeles: así el cuerpo no salta, sólo respira)
  - los recorta con la misma caja, los achica a celdas de CW x CH (pixeladas: se ven con píxeles duros) y arma el atlas
    activos/tom_cama.png de 2x2, con la sombra de contacto con la cama abajo
La hoja (1024x1536, calidad media) se pidió con la imagen de Tom acostado sobre verde como referencia y este texto:
  "Animation sprite sheet: 4 frames stacked vertically in 4 equal horizontal rows ... of the SAME man ... sleeping on
  his right side, full body ... identical pose, framing, size, position and lighting in all 4 frames. Only his breathing
  changes, subtly: row 1 fully exhaled; row 2 inhaling ...; row 3 fully inhaled ...; row 4 exhaling ... Plain flat
  chroma-key green background (#00FF00)"
(el video desde una imagen no sirve: el proveedor rechaza imágenes realistas de personas)
uso: tom_hoja.py <hoja.png> <carpeta_activos>"""
import sys
import numpy as np
from PIL import Image, ImageFilter

hoja, act = sys.argv[1:3]
CW, CH, N = 512, 176, 4
a = np.asarray(Image.open(hoja).convert("RGB"), np.float32) / 255
H = a.shape[0]

def sin_verde(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    exceso = g - np.maximum(r, b)
    al = np.clip(1 - (exceso - 0.08) / 0.22, 0, 1)
    blanco = c.min(2) > 0.85                                        # (las rayitas blancas entre filas)
    al = np.where(blanco & (exceso < 0.05), 0.0, al)
    al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
    return np.dstack([r, np.minimum(g, np.maximum(r, b) * 1.05 + 0.02), b, al])

filas = [sin_verde(a[int(k * H / N) + 6:int((k + 1) * H / N) - 6]) for k in range(N)]
h = min(f.shape[0] for f in filas); filas = [f[:h] for f in filas]
# alinear con el primero: el corrimiento (±24 px) que mejor encima las siluetas
ref = filas[0][..., 3] > 0.5; alin = [filas[0]]
for f in filas[1:]:
    mejor, best = 1e18, f
    for dy in range(-24, 25, 2):
        for dx in range(-24, 25, 2):
            s = np.roll(f[..., 3] > 0.5, (dy, dx), (0, 1)); e = np.logical_xor(s, ref).sum()
            if e < mejor: mejor, best = e, (dy, dx)
    dy, dx = best
    for ddy in range(dy - 1, dy + 2):
        for ddx in range(dx - 1, dx + 2):
            s = np.roll(f[..., 3] > 0.5, (ddy, ddx), (0, 1)); e = np.logical_xor(s, ref).sum()
            if e < mejor: mejor, best = e, (ddy, ddx)
    alin.append(np.roll(f, best, (0, 1))); print("  corrimiento", best)
m = np.max([f[..., 3] for f in alin], axis=0) > 0.5
ys, xs = np.where(m); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
w, h = x1 - x0 + 1, y1 - y0 + 1; esc = min((CW - 8) / w, (CH - 12) / h)
cw, ch = int(w * esc), int(h * esc); ox, oy = (CW - cw) // 2, CH - ch - 4

def sombra(q):
    al = q[..., 3]; hh, ww = al.shape; s = np.zeros((hh, ww), np.float32)
    for x in range(ww):
        f = np.where(al[:, x] > 0.5)[0]
        if len(f): b = f.max(); s[max(b - 5, 0):min(b + 3, hh), x] = 1.0
    s = np.asarray(Image.fromarray((s * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255 * 0.5
    o = q.copy(); a2 = al + s * (1 - al)
    o[..., :3] = (q[..., :3] * al[..., None] + np.array([0.12, 0.13, 0.2]) * (s * (1 - al))[..., None]) / np.maximum(a2, 1e-4)[..., None]
    o[..., 3] = a2; return o

atlas = np.zeros((CH * 2, CW * 2, 4), np.float32)
for i, f in enumerate(alin):
    p = f[y0:y1 + 1, x0:x1 + 1].copy(); p[..., :3] *= p[..., 3:4]
    q = np.asarray(Image.fromarray((np.clip(p, 0, 1) * 255).astype(np.uint8), "RGBA").resize((cw, ch), Image.BOX), np.float32) / 255
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
    c = np.zeros((CH, CW, 4), np.float32); c[oy:oy + ch, ox:ox + cw] = q
    atlas[(i // 2) * CH:(i // 2 + 1) * CH, (i % 2) * CW:(i % 2 + 1) * CW] = sombra(c)
Image.fromarray((np.clip(atlas, 0, 1) * 255).astype(np.uint8), "RGBA").save(f"{act}/tom_cama.png", optimize=True)
print(f"tom_cama.png: {N} cuadros de {CW}x{CH} (2x2); el cuerpo ocupa x {ox}..{ox + cw}, y {oy}..{oy + ch} de la celda")
