#!/usr/bin/env python3
"""Genera los activos de la app 'mundo' (y sirve para cualquier juego nuevo sobre jxmotor):
  - cielo_<i>.png: las 6 caras de un cubemap (+X -X +Y -Y +Z -Z, Y arriba) desde una imagen equirectangular
  - hud.png: atlas monoespaciado de letras ASCII 32..126 (16 x 6 celdas de 32x40) + celda 127 blanca (para formas)
  - copia las texturas del mundo (las 'px:' van con filtrado nearest en el motor)
uso: activos.py <cielo_equirect> <carpeta_texturas> <salida> [lado_cubo]"""
import sys, os, math, shutil, numpy as np
from PIL import Image, ImageDraw, ImageFont
src, texdir, out = sys.argv[1:4]; L = int(sys.argv[4]) if len(sys.argv) > 4 else 128
os.makedirs(out, exist_ok=True)
eq = np.asarray(Image.open(src).convert("RGB")).astype(np.float32); EH, EW = eq.shape[:2]
t = (np.arange(L) + 0.5) / L * 2 - 1; sc, tc = np.meshgrid(t, t)          # filas: tc de -1 (arriba) a 1
caras = [(1 + 0 * sc, -tc, -sc), (-1 + 0 * sc, -tc, sc), (sc, 1 + 0 * sc, tc), (sc, -1 + 0 * sc, -tc), (sc, -tc, 1 + 0 * sc), (-sc, -tc, -1 + 0 * sc)]
for i, (x, y, z) in enumerate(caras):
    n = np.sqrt(x * x + y * y + z * z); x, y, z = x / n, y / n, z / n
    u = (0.5 + np.arctan2(z, x) / (2 * math.pi)) % 1.0; v = np.arccos(np.clip(y, -1, 1)) / math.pi
    px = eq[np.clip((v * EH).astype(int), 0, EH - 1), np.clip((u * EW).astype(int), 0, EW - 1)]
    Image.fromarray(px.astype(np.uint8)).save(f"{out}/cielo_{i}.png")
fuentes = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf"]
f = next((ImageFont.truetype(p, 30) for p in fuentes if os.path.exists(p)), ImageFont.load_default())
atl = Image.new("RGBA", (512, 256), (255, 255, 255, 0)); d = ImageDraw.Draw(atl)
for c in range(32, 128):
    k = c - 32; cx, cy = (k % 16) * 32, (k // 16) * 40
    if c == 127: d.rectangle([cx, cy, cx + 31, cy + 39], fill=(255, 255, 255, 255)); continue
    d.text((cx + 16, cy + 21), chr(c), font=f, fill=(255, 255, 255, 255), anchor="mm")
atl.save(f"{out}/hud.png")
for n in sorted(os.listdir(texdir)):
    if n.startswith("d_") and n.endswith(".png"): shutil.copy(os.path.join(texdir, n), os.path.join(out, n[2:]))
shutil.copy(os.path.join(texdir, "sombra.png"), os.path.join(out, "sombra.png"))
print("activos en", out, sorted(os.listdir(out)))
