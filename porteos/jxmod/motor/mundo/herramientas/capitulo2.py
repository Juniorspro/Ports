#!/usr/bin/env python3
"""Las texturas del capítulo 2 (el cuadro de la cama y los papeles de la mesa):
  - selfie_px.png: la selfie de Tom (generada con IA) al estilo PS1: 128 px y 32 colores con tramado
  - cuadro_frente.png: el marco blanco redondeado (con un filo celeste, de plástico como todo el domo) y la selfie adentro
  - cuadro_dorso.png: el dorso de cartón con su patita y unas marcas de lápiz
  - nota.png: la hoja de los manuales de Dippy: papel gastado con renglones en un idioma extraño (glifos inventados), un
    doblez, una mancha y, en el medio, el lugar del párrafo que se llega a leer (lo escribe el juego en el idioma elegido)
  - mano_icono.png: el ícono del botón de agarrar (una mano en línea blanca dentro del disco transparente, como los pulmones)
uso: capitulo2.py <selfie.png> <carpeta_activos>"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
selfie_p, A = sys.argv[1:3]
rng = random.Random(625)
# ---- la selfie al estilo PS1
s = Image.open(selfie_p).convert("RGB"); l = min(s.size); s = s.crop(((s.width - l) // 2, (s.height - l) // 2, (s.width + l) // 2, (s.height + l) // 2))
px = s.resize((128, 128), Image.BOX).quantize(32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).convert("RGB")
px.save(f"{A}/selfie_px.png")
# ---- el frente del cuadro: marco y foto (256x256)
F = Image.new("RGBA", (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(F)
d.rounded_rectangle([0, 0, 255, 255], radius=26, fill=(244, 248, 252, 255))
d.rounded_rectangle([6, 6, 249, 249], radius=22, outline=(150, 210, 240, 255), width=3)
for k in range(10): d.line([(14 + k, 12), (60 + k, 12)], fill=(255, 255, 255, 120))          # (un brillo arriba)
F.paste(px.resize((200, 200), Image.NEAREST), (28, 28))
d.rectangle([28, 28, 227, 227], outline=(205, 215, 225, 255), width=2)
F.save(f"{A}/cuadro_frente.png")
# ---- el dorso
D = Image.new("RGBA", (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(D)
d.rounded_rectangle([0, 0, 255, 255], radius=26, fill=(236, 240, 245, 255))
d.rounded_rectangle([22, 22, 233, 233], radius=6, fill=(176, 142, 104, 255))
n = np.asarray(D, np.float32); ruido = np.random.default_rng(3).normal(0, 7, n.shape[:2])[..., None]; m = (n[..., 3:4] > 0) & (n[..., 0:1] < 200)
n[..., :3] = np.where(m, np.clip(n[..., :3] + ruido, 0, 255), n[..., :3]); D = Image.fromarray(n.astype(np.uint8), "RGBA"); d = ImageDraw.Draw(D)
d.polygon([(118, 120), (138, 120), (150, 228), (106, 228)], fill=(150, 118, 84, 255))             # (la patita)
for x in (60, 196): d.ellipse([x - 5, 46, x + 5, 56], fill=(120, 120, 128, 255))
d.line([(40, 200), (88, 196)], fill=(70, 60, 60, 180), width=2)
D.save(f"{A}/cuadro_dorso.png")
# ---- la nota: papel con glifos de un idioma extraño
W, H = 288, 384; N = Image.new("RGB", (W, H), (238, 232, 214)); d = ImageDraw.Draw(N)
arr = np.asarray(N, np.float32) + np.random.default_rng(5).normal(0, 4, (H, W, 1)); N = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(N)
def glifo(x, y, s):
    for _ in range(rng.randint(2, 4)):
        t = rng.random()
        if t < 0.35: d.line([(x + rng.random() * s, y + rng.random() * s), (x + rng.random() * s, y + rng.random() * s)], fill=(60, 52, 70), width=1)
        elif t < 0.65: d.arc([x, y, x + s, y + s], rng.randint(0, 360), rng.randint(0, 360), fill=(60, 52, 70))
        else: d.ellipse([x + s * 0.3, y + s * 0.3, x + s * 0.5, y + s * 0.5], outline=(60, 52, 70))
d.text((22, 18), "", fill=(0, 0, 0))
y = 26
while y < H - 30:
    if 106 <= y <= 266: y += 14; continue                                                      # (el hueco del párrafo que se lee)
    x = 22
    while x < W - 30:
        for _ in range(rng.randint(2, 6)): glifo(x, y, 7); x += 8
        x += 7
    y += 15
d.line([(0, H * 0.48), (W, H * 0.5)], fill=(222, 214, 194), width=2)                              # (el doblez)
for r, a in [(26, 22), (22, 30), (16, 26)]: d.ellipse([W - 80 - r, H - 70 - r, W - 80 + r, H - 70 + r], outline=(200, 175, 140), width=2)
N = N.filter(ImageFilter.SMOOTH)
N.save(f"{A}/nota.png")
# ---- el ícono de agarrar: disco transparente y una mano en línea blanca
S = 1024; I = Image.new("RGBA", (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(I); c = S / 2
g.ellipse([c - 430, c - 430, c + 430, c + 430], fill=(255, 255, 255, 38)); g.ellipse([c - 430, c - 430, c + 430, c + 430], outline=(255, 255, 255, 160), width=14)
palma = [(c - 150, c + 40), (c - 150, c - 80), (c + 130, c - 80), (c + 160, c + 40), (c + 120, c + 220), (c - 110, c + 230)]
g.polygon(palma, fill=(255, 255, 255, 60)); g.line(palma + [palma[0]], fill=(255, 255, 255, 235), width=14, joint="curve")
for k, (dx, h) in enumerate([(-120, 230), (-40, 290), (40, 280), (115, 220)]):
    x = c + dx; g.rounded_rectangle([x - 34, c - 80 - h, x + 34, c - 70], radius=34, fill=(255, 255, 255, 60), outline=(255, 255, 255, 235), width=12)
g.rounded_rectangle([c + 150, c - 120, c + 300, c - 50], radius=34, fill=(255, 255, 255, 60), outline=(255, 255, 255, 235), width=12)
g.chord([c - 360, c - 400, c + 200, c - 80], 200, 320, fill=(255, 255, 255, 40))
I.resize((256, 256), Image.LANCZOS).save(f"{A}/mano_icono.png")
# ---- el destello: un brillo redondo y suave (blanco que se apaga hacia el borde) con cuatro rayitas
S2 = 256; yy, xx = np.mgrid[0:S2, 0:S2]; r = np.hypot(xx - S2 / 2, yy - S2 / 2) / (S2 / 2)
a = np.clip(1 - r, 0, 1) ** 2.2 * 0.9 + np.clip(1 - r * 4, 0, 1) * 0.6
rayo = (np.exp(-((xx - S2 / 2) / 3.0) ** 2) + np.exp(-((yy - S2 / 2) / 3.0) ** 2)) * np.clip(1 - r, 0, 1) ** 1.5 * 0.7
a = np.clip(a + rayo, 0, 1)
Image.fromarray(np.dstack([np.full((S2, S2, 3), 255, np.uint8), (a * 255).astype(np.uint8)]), "RGBA").save(f"{A}/destello.png")
print("capítulo 2: selfie_px, cuadro_frente, cuadro_dorso, nota, mano_icono, destello")
