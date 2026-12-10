#!/usr/bin/env python3
"""El botón de respirar del Domo Aero, transparente como el joystick: un disco blanco translúcido con su aro y, adentro,
los pulmones en línea blanca (dos lóbulos con relleno suave, cisuras, la tráquea con anillos y el árbol bronquial) y un
brillo de vidrio arriba. Se dibuja a 1024 y se achica a 256.
  pulmones_0.png quieto | pulmones_1.png inspirando (un 8% más grandes y con un aura celeste)
uso: pulmones.py <carpeta_activos>"""
import sys, math
from PIL import Image, ImageDraw
A = sys.argv[1] if len(sys.argv) > 1 else "activos"
def pulmones(esc, aura):
    N = 1024; im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); g = ImageDraw.Draw(im); c = N / 2
    if aura:
        for r, a in [(500, 24), (470, 36), (445, 50)]: g.ellipse([c - r, c - r, c + r, c + r], outline=(200, 245, 255, a), width=18)
    g.ellipse([c - 430, c - 430, c + 430, c + 430], fill=(255, 255, 255, 38)); g.ellipse([c - 430, c - 430, c + 430, c + 430], outline=(255, 255, 255, 160), width=14)
    def P(x, y): return (c + x * esc, c + y * esc)
    izq = [P(-40, -170), P(-120, -200), P(-210, -150), P(-270, -30), P(-290, 110), P(-260, 220), P(-170, 250), P(-80, 210), P(-55, 120), P(-40, -20)]
    der = [P(40, -170), P(120, -200), P(205, -150), P(255, -30), P(270, 110), P(250, 215), P(160, 245), P(95, 215), P(85, 160), P(60, 130), P(50, -20)]
    for poly in (izq, der): g.polygon(poly, fill=(255, 255, 255, 70)); g.line(poly + [poly[0]], fill=(255, 255, 255, 235), width=12, joint='curve')
    g.line([P(-245, 30), P(-170, 0), P(-95, -60)], fill=(255, 255, 255, 150), width=7); g.line([P(-260, 150), P(-170, 120), P(-90, 90)], fill=(255, 255, 255, 150), width=7)
    g.line([P(235, 60), P(160, 40), P(90, -40)], fill=(255, 255, 255, 150), width=7)
    g.rounded_rectangle([c - 22 * esc, c - 330 * esc, c + 22 * esc, c - 120 * esc], radius=18, fill=(255, 255, 255, 90), outline=(255, 255, 255, 235), width=10)
    for y in range(-310, -130, 30): g.line([P(-20, y), P(20, y)], fill=(255, 255, 255, 200), width=6)
    def rama(x, y, ang, lg, gr, n):
        if n == 0 or lg < 18: return
        x2, y2 = x + math.cos(ang) * lg, y + math.sin(ang) * lg
        g.line([P(x, y), P(x2, y2)], fill=(255, 255, 255, 225), width=max(3, int(gr)))
        rama(x2, y2, ang - 0.42, lg * 0.72, gr * 0.72, n - 1); rama(x2, y2, ang + 0.38, lg * 0.7, gr * 0.72, n - 1)
    rama(-5, -120, math.radians(128), 95, 18, 5); rama(5, -120, math.radians(52), 95, 18, 5)
    g.chord([c - 360, c - 400, c + 200, c - 80], 200, 320, fill=(255, 255, 255, 40))
    return im.resize((256, 256), Image.LANCZOS)
pulmones(1.0, False).save(f'{A}/pulmones_0.png'); pulmones(1.08, True).save(f'{A}/pulmones_1.png'); print("pulmones: listo")
