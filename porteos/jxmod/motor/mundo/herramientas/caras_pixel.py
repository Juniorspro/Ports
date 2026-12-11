#!/usr/bin/env python3
"""Las caras de Dippy en pixel art (la pantalla de su cabeza): un atlas de 8x4 cuadros de 48x36 (384x144) que el juego
agranda con píxeles duros. La pantalla: azul noche con líneas de barrido, las esquinas más oscuras y un reflejo de vidrio
en diagonal; los ojos cian con su brillo, el degradé de abajo y las mejillas rosadas en tramado.
Cuadros (decor.rs, Cara::cuadro):
   0 abierta   1 parpadeo a medias   2 parpadeo cerrado   3 apagada
   4 feliz     5 feliz (rebota)      6 risa (boca abierta) 7 risa (cerrada)
   8 confundida  9 confundida (el ? sube)  10 sorprendida  11 sorprendida (pupilas chicas)
  12 neutral  13 piensa (mira arriba a la izquierda)  14 piensa (a la derecha)  15 habla (boca abierta)
  16 habla (a medias)  17 feliz hablando  18 triste  19 triste (lagrimita)
  20 guiño  21 corazones  22 corazones (laten)  23 confundida hablando
  24..27 encendido: una raya, la raya que se abre, los ojos que aparecen, «hola» con la carita
uso: caras_pixel.py <carpeta_activos>          escribe robot_cara.png"""
import sys, math
from PIL import Image, ImageDraw
A = sys.argv[1] if len(sys.argv) > 1 else "activos"
W, H = 48, 36
at = Image.new("RGB", (8 * W, 4 * H)); d = ImageDraw.Draw(at)
CI = (90, 232, 255); CIO = (40, 170, 215); CL = (225, 255, 255); RO = (255, 130, 178); FO = (6, 12, 26); LI = (11, 20, 40)

def base(i, apagada=False):
    ox, oy = (i % 8) * W, (i // 8) * H
    for y in range(H):
        for x in range(W):
            # (las esquinas más oscuras: la pantalla es una burbuja de vidrio)
            v = ((x - W / 2 + 0.5) / (W / 2)) ** 2 + ((y - H / 2 + 0.5) / (H / 2)) ** 2
            k = max(0.0, 1 - 0.35 * max(0.0, v - 0.55))
            c = (4, 6, 11) if apagada else (LI if y % 2 == 0 else FO)
            d.point((ox + x, oy + y), fill=tuple(int(q * k) for q in c))
    # el reflejo del vidrio: una franja diagonal apenas más clara arriba a la izquierda
    for y in range(H):
        for x in range(W):
            u = x + y * 0.9
            if 6 <= u <= 11 and y < 14:
                r, g, b = at.getpixel((ox + x, oy + y)); at.putpixel((ox + x, oy + y), (min(255, r + 10), min(255, g + 14), min(255, b + 22)))
    return ox, oy

def px(ox, oy, pts, c):
    for x, y in pts: d.point((ox + x, oy + y), fill=c)

def ojo(ox, oy, cx, cy, ab=1.0, pup=0, mira=(0, 0)):
    """un ojo cápsula: ab = cuánto está abierto (0..1), pup = la pupila oscura, mira = hacia dónde corre el brillo"""
    h = max(1, round(12 * ab)); x0, x1 = cx - 5, cx + 5; y0, y1 = cy - h // 2, cy + (h - 1) // 2 + 1
    if h <= 2:
        d.line([(ox + x0, oy + cy), (ox + x1, oy + cy)], fill=CI, width=2); return
    d.rounded_rectangle([ox + x0, oy + y0, ox + x1, oy + y1], radius=4, fill=CI)
    d.rounded_rectangle([ox + x0 + 1, oy + y1 - 3, ox + x1 - 1, oy + y1], radius=2, fill=CIO)   # (más oscuro abajo)
    if pup: d.rounded_rectangle([ox + cx - pup + mira[0], oy + cy - pup + mira[1], ox + cx + pup + mira[0], oy + cy + pup + mira[1]], radius=1, fill=(20, 70, 110))
    bx, by = cx - 3 + mira[0], y0 + 2 + mira[1]
    d.rectangle([ox + bx, oy + by, ox + bx + 2, oy + by + 2], fill=CL); d.point((ox + bx + 5, oy + by + 1), fill=CL)

def ojos(ox, oy, ab=1.0, pup=0, mira=(0, 0), dy=0):
    ojo(ox, oy, 15, 14 + dy, ab, pup, mira); ojo(ox, oy, 33, 14 + dy, ab, pup, mira)

def mejillas(ox, oy, dy=0, k=1.0):
    c = tuple(int(q * k + 6 * (1 - k)) for q in RO)
    for bx in (6, 37): px(ox, oy, [(bx + i, 23 + j + dy) for i in range(5) for j in range(3) if (i + j) % 2 == 0], c)

def sonrisa(ox, oy, w=4, dy=0):
    y = 25 + dy; px(ox, oy, [(24 - w, y), (24 + w - 1, y)], CI); d.line([(ox + 24 - w + 1, oy + y + 1), (ox + 24 + w - 2, oy + y + 1)], fill=CI)

def boca_abierta(ox, oy, ab=1.0, dy=0):
    h = max(2, round(7 * ab)); d.rounded_rectangle([ox + 20, oy + 23 + dy, ox + 28, oy + 23 + dy + h], radius=3, fill=CI)
    if h > 3: d.rounded_rectangle([ox + 22, oy + 23 + dy + h - 3, ox + 26, oy + 23 + dy + h - 1], radius=1, fill=RO)

def feliz_ojos(ox, oy, dy=0):
    for cx in (15, 33): d.line([(ox + cx - 5, oy + 16 + dy), (ox + cx, oy + 11 + dy), (ox + cx + 5, oy + 16 + dy)], fill=CI, width=2)

def corazon(ox, oy, cx, cy, s):
    for y in range(-6, 7):
        for x in range(-7, 8):
            u, v = x / s, -y / s
            if (u * u + v * v - 1) ** 3 - u * u * v ** 3 <= 0: d.point((ox + cx + x, oy + cy + y), fill=RO if (x + y) % 5 else (255, 190, 215))

def pregunta(ox, oy, dy):
    q = [(40, 4), (41, 3), (42, 3), (43, 4), (43, 5), (42, 6), (41, 7), (41, 8)]
    px(ox, oy, [(x, y + dy) for x, y in q], CI); d.point((ox + 41, oy + 10 + dy), fill=CI)

# 0..2 abierta y el parpadeo
for k, ab in enumerate([1.0, 0.45, 0.0]):
    ox, oy = base(k); ojos(ox, oy, ab); mejillas(ox, oy); sonrisa(ox, oy)
# 3 apagada: negra, sólo el reflejo
base(3, apagada=True)
# 4-5 feliz (rebota un píxel, las mejillas laten)
for k, dy in enumerate([0, -1]):
    ox, oy = base(4 + k); feliz_ojos(ox, oy, dy); mejillas(ox, oy, dy, 1.0 if k else 0.8); d.chord([ox + 18, oy + 21 + dy, ox + 30, oy + 30 + dy], 0, 180, fill=CI)
# 6-7 risa
for k, ab in enumerate([1.0, 0.0]):
    ox, oy = base(6 + k)
    for cx in (15, 33): d.arc([ox + cx - 6, oy + 9, ox + cx + 6, oy + 19], 200, 340, fill=CI, width=2)
    mejillas(ox, oy)
    if ab: d.chord([ox + 17, oy + 20, ox + 31, oy + 33], 0, 180, fill=CI); d.chord([ox + 20, oy + 26, ox + 28, oy + 32], 0, 180, fill=RO)
    else: d.chord([ox + 18, oy + 21, ox + 30, oy + 28], 0, 180, fill=CI)
# 8-9 confundida (un ojo entrecerrado, la boca torcida, el signo de pregunta)
for k, dy in enumerate([0, -2]):
    ox, oy = base(8 + k); ojo(ox, oy, 15, 15, 1.0, 2); ojo(ox, oy, 33, 15, 0.35)
    d.line([(ox + 18, oy + 27), (ox + 22, oy + 25), (ox + 26, oy + 27), (ox + 30, oy + 25)], fill=CI); pregunta(ox, oy, dy)
# 10-11 sorprendida (O O, las pupilas se achican, la boca en o)
for k, p in enumerate([3, 1]):
    ox, oy = base(10 + k)
    for cx in (15, 33): d.ellipse([ox + cx - 6, oy + 7, ox + cx + 6, oy + 21], outline=CI, width=2); d.rectangle([ox + cx - p // 2 - (p > 1), oy + 13, ox + cx + p // 2, oy + 15], fill=CI)
    d.ellipse([ox + 21, oy + 24, ox + 27, oy + 31], outline=CI, width=2)
# 12 neutral
ox, oy = base(12); ojos(ox, oy, 0.85); d.line([(ox + 20, oy + 26), (ox + 28, oy + 26)], fill=CI)
# 13-14 piensa (mira arriba a un lado y al otro, boca de costado)
for k, mx in enumerate([-2, 2]):
    ox, oy = base(13 + k); ojos(ox, oy, 0.85, 2, (mx, -2), dy=-1); d.line([(ox + 22, oy + 26), (ox + 28, oy + 25)], fill=CI)
# 15-16 habla (los ojos abiertos y la boca que se abre)
for k, ab in enumerate([1.0, 0.5]):
    ox, oy = base(15 + k); ojos(ox, oy); mejillas(ox, oy); boca_abierta(ox, oy, ab)
# 17 feliz hablando
ox, oy = base(17); feliz_ojos(ox, oy); mejillas(ox, oy); boca_abierta(ox, oy, 0.9)
# 18-19 triste (las cejas caídas, la boca al revés, una lagrimita)
for k in range(2):
    ox, oy = base(18 + k); ojos(ox, oy, 0.8, 0, (0, 1), dy=1)
    d.line([(ox + 10, oy + 7), (ox + 18, oy + 9)], fill=CI); d.line([(ox + 30, oy + 9), (ox + 38, oy + 7)], fill=CI)
    d.arc([ox + 18, oy + 25, ox + 30, oy + 33], 200, 340, fill=CI, width=2)
    if k: px(ox, oy, [(10, 21), (10, 22), (9, 23), (10, 23), (11, 23)], (150, 220, 255))
# 20 guiño
ox, oy = base(20); ojo(ox, oy, 15, 14); d.line([(ox + 28, oy + 15), (ox + 33, oy + 13), (ox + 38, oy + 15)], fill=CI, width=2); mejillas(ox, oy); sonrisa(ox, oy, 5)
# 21-22 corazones
for k, s in enumerate([5.0, 6.0]):
    ox, oy = base(21 + k); corazon(ox, oy, 15, 14, s); corazon(ox, oy, 33, 14, s); d.chord([ox + 19, oy + 22, ox + 29, oy + 30], 0, 180, fill=CI)
# 23 confundida hablando
ox, oy = base(23); ojo(ox, oy, 15, 15, 1.0, 2); ojo(ox, oy, 33, 15, 0.35); boca_abierta(ox, oy, 0.7, 1); pregunta(ox, oy, -1)
# 24..27 encendido
ox, oy = base(24); d.line([(ox + 22, oy + 18), (ox + 26, oy + 18)], fill=CL)
ox, oy = base(25); d.line([(ox + 6, oy + 18), (ox + 42, oy + 18)], fill=CI); d.line([(ox + 18, oy + 18), (ox + 30, oy + 18)], fill=CL)
ox, oy = base(26); ojos(ox, oy, 0.3)
ox, oy = base(27); ojos(ox, oy); mejillas(ox, oy); sonrisa(ox, oy, 6)
for i in range(28, 32): base(i)
at.save(f"{A}/robot_cara.png"); print("caras: 28 cuadros de", W, "x", H)
