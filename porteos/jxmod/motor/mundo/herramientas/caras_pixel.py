#!/usr/bin/env python3
"""Las caras de Dippy en pixel art: un atlas de 4x4 cuadros de 40x30 (160x120), que el juego agranda con píxeles duros.
Cada expresión tiene sus cuadros de animación (decor.rs, Cara::cuadro):
  0 abierta, 1 parpadeo, 2 apagada, 3-4 feliz (rebota), 5-6 risa (boca que se abre y se cierra), 7-8 confundida (el
  signo de pregunta sube y baja), 9-10 sorprendida (las pupilas se achican), 11 neutral, 12 piensa (mira arriba)
uso: caras_pixel.py <carpeta_activos>          escribe robot_cara.png"""
import sys
from PIL import Image, ImageDraw
A = sys.argv[1] if len(sys.argv) > 1 else "activos"
W, H = 40, 30; at = Image.new('RGB', (4 * W, 4 * H), (8, 14, 28)); d = ImageDraw.Draw(at)
CI = (96, 236, 250); CL = (214, 255, 255); OS = (40, 120, 150); RO = (255, 138, 182); FO = (8, 14, 28); LI = (14, 24, 44)
def base(i):
    ox, oy = (i % 4) * W, (i // 4) * H
    d.rectangle([ox, oy, ox + W - 1, oy + H - 1], fill=FO)
    for yy in range(0, H, 2): d.line([(ox, oy + yy), (ox + W - 1, oy + yy)], fill=LI)   # (líneas de pantalla)
    return ox, oy
def px(ox, oy, pts, c):
    for (x, y) in pts: d.point((ox + x, oy + y), fill=c)
def ojo(ox, oy, cx, cy, ab=1.0, pup=0):
    h = max(1, int(7 * ab)); d.rounded_rectangle([ox + cx - 4, oy + cy - h // 2 - 3, ox + cx + 4, oy + cy + h // 2 + 3], radius=3, fill=CI)
    if ab > 0.5:
        d.rectangle([ox + cx - 3, oy + cy - h // 2 - 2, ox + cx - 1, oy + cy - h // 2], fill=CL); d.point((ox + cx + 2, oy + cy + h // 2 + 1), fill=CL)
        if pup: d.rectangle([ox + cx - 1 - pup // 2, oy + cy - 1, ox + cx + pup // 2, oy + cy + 1], fill=OS)
def mejillas(ox, oy):
    for bx in (6, 30): px(ox, oy, [(bx + i, 20 + j) for i in range(4) for j in range(2) if (i + j) % 2 == 0], RO)
def boca_sonrisa(ox, oy, y=21, w=3):
    px(ox, oy, [(20 - w, y), (20 + w, y)], CI); d.line([(ox + 20 - w + 1, oy + y + 1), (ox + 20 + w - 1, oy + y + 1)], fill=CI)
for k, ab in enumerate([1.0, 0.15]):                                     # 0-1 abierta y parpadeo
    ox, oy = base(k); ojo(ox, oy, 12, 12, ab); ojo(ox, oy, 28, 12, ab); mejillas(ox, oy); boca_sonrisa(ox, oy)
ox, oy = base(2); d.rectangle([ox, oy, ox + W - 1, oy + H - 1], fill=(4, 6, 10))   # 2 apagada (un reflejo)
d.line([(ox + 6, oy + 3), (ox + 12, oy + 3)], fill=(20, 26, 38)); d.line([(ox + 5, oy + 5), (ox + 8, oy + 5)], fill=(20, 26, 38))
for k, dy in enumerate([0, -1]):                                          # 3-4 feliz (^ ^ que rebota)
    ox, oy = base(3 + k)
    for cx in (12, 28): d.line([(ox + cx - 4, oy + 14 + dy), (ox + cx, oy + 10 + dy), (ox + cx + 4, oy + 14 + dy)], fill=CI, width=2)
    mejillas(ox, oy); d.chord([ox + 15, oy + 18 + dy, ox + 25, oy + 26 + dy], 0, 180, fill=CI)
for k, ab in enumerate([1, 0]):                                           # 5-6 risa
    ox, oy = base(5 + k)
    for cx in (12, 28): d.arc([ox + cx - 5, oy + 8, ox + cx + 5, oy + 16], 200, 340, fill=CI, width=2)
    mejillas(ox, oy)
    if ab: d.chord([ox + 14, oy + 17, ox + 26, oy + 28], 0, 180, fill=CI); d.chord([ox + 17, oy + 22, ox + 23, oy + 27], 0, 180, fill=RO)
    else: d.chord([ox + 15, oy + 18, ox + 25, oy + 24], 0, 180, fill=CI)
for k, dy in enumerate([0, -2]):                                          # 7-8 confundida
    ox, oy = base(7 + k); ojo(ox, oy, 12, 13, 1.0, 2); d.rectangle([ox + 24, oy + 12, ox + 31, oy + 13], fill=CI)
    d.line([(ox + 15, oy + 23), (ox + 20, oy + 21), (ox + 25, oy + 23)], fill=CI)
    q = [(33, 3), (34, 2), (35, 2), (36, 3), (36, 4), (35, 5), (34, 6), (34, 7)]; px(ox, oy, [(x, y + dy + 1) for x, y in q], CI); d.point((ox + 34, oy + 9 + dy + 1), fill=CI)
for k, p in enumerate([3, 1]):                                            # 9-10 sorprendida
    ox, oy = base(9 + k)
    for cx in (12, 28): d.ellipse([ox + cx - 5, oy + 6, ox + cx + 5, oy + 18], outline=CI, width=2); d.rectangle([ox + cx - p // 2, oy + 11, ox + cx + (p - 1) // 2 + (1 if p > 1 else 0), oy + 13], fill=CI)
    d.ellipse([ox + 18, oy + 21, ox + 22, oy + 26], outline=CI)
ox, oy = base(11); ojo(ox, oy, 12, 12, 0.9); ojo(ox, oy, 28, 12, 0.9); d.line([(ox + 16, oy + 22), (ox + 24, oy + 22)], fill=CI)   # 11 neutral
ox, oy = base(12); ojo(ox, oy, 12, 10, 0.9); ojo(ox, oy, 28, 10, 0.9); d.line([(ox + 17, oy + 22), (ox + 23, oy + 21)], fill=CI)   # 12 piensa
for i in range(13, 16): base(i)
at.save(f'{A}/robot_cara.png'); print("caras: 13 cuadros")
