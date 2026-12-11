#!/usr/bin/env python3
"""El título del menú, «FindIt», en estilo Frutiger Aero: letras de vidrio (degradé de blanco a celeste, un brillo
arriba como de burbuja y el borde claro), un halo celeste suave alrededor y una sombra apenas corrida. Hecho por código
(Inter Display, licencia SIL OFL). Escribe activos/titulo.png (1024x320, transparente).
uso: titulo.py <carpeta_activos>"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
act = sys.argv[1] if len(sys.argv) > 1 else "activos"
W, H, S = 1024, 320, 2                                   # (se dibuja al doble y se achica: bordes suaves)
F = ImageFont.truetype("/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf", 230 * S)
txt = "FindIt"
m = Image.new("L", (W * S, H * S), 0); d = ImageDraw.Draw(m)
bb = d.textbbox((0, 0), txt, font=F); tw, th = bb[2] - bb[0], bb[3] - bb[1]
x0, y0 = (W * S - tw) // 2 - bb[0], (H * S - th) // 2 - bb[1] - 10 * S
d.text((x0, y0), txt, font=F, fill=255)
a = np.asarray(m, np.float32) / 255
ys = np.arange(H * S)[:, None] / (H * S)
top, bot = (y0 + bb[1]) / (H * S), (y0 + bb[3]) / (H * S); u = np.clip((ys - top) / (bot - top), 0, 1)
# el relleno: blanco arriba, celeste en el medio y un aqua más intenso abajo
c0, c1, c2 = np.array([1.0, 1.0, 1.0]), np.array([0.62, 0.9, 1.0]), np.array([0.2, 0.72, 0.95])
col = np.where(u[..., None] < 0.5, c0 + (c1 - c0) * (u[..., None] / 0.5), c1 + (c2 - c1) * ((u[..., None] - 0.5) / 0.5))
col = np.broadcast_to(col, (H * S, W * S, 3)).copy()
# el brillo de burbuja: la mitad de arriba de cada letra más clara, con un borde suave
brillo = np.clip((0.47 - u) / 0.05, 0, 1)[..., None] * 0.35; col = col + (1 - col) * brillo
# el borde claro: donde la letra termina (la diferencia con la letra achicada)
nuc = np.asarray(m.filter(ImageFilter.MinFilter(9)), np.float32) / 255
col = col + (1 - col) * ((a - nuc).clip(0, 1)[..., None] * 0.6)
letra = np.dstack([col, a])
# el halo y la sombra
halo = np.asarray(m.filter(ImageFilter.GaussianBlur(26 * S)), np.float32) / 255 * 0.55
sombra = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6 * S)), np.float32) / 255 * 0.35
sombra = np.roll(sombra, (5 * S, 3 * S), (0, 1))
fondo = np.zeros((H * S, W * S, 4), np.float32)
fondo[..., :3] = np.array([0.35, 0.8, 1.0]); fondo[..., 3] = halo
sm = np.zeros_like(fondo); sm[..., :3] = np.array([0.0, 0.12, 0.3]); sm[..., 3] = sombra
def sobre(b, f):
    al = f[..., 3:4] + b[..., 3:4] * (1 - f[..., 3:4])
    return np.dstack([(f[..., :3] * f[..., 3:4] + b[..., :3] * b[..., 3:4] * (1 - f[..., 3:4])) / np.maximum(al, 1e-4), al])
out = sobre(sobre(fondo, sm), letra)
im = Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8), "RGBA").resize((W, H), Image.LANCZOS)
im.save(f"{act}/titulo.png", optimize=True); print("titulo.png", im.size)
