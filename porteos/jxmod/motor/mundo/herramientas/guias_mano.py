#!/usr/bin/env python3
"""Guías de pose (procedurales) para pedirle a la IA los cuadros de la mano que se cierra: una silueta gris con contorno,
en el mismo encuadre que la foto (el brazo sale abajo a la derecha). `c` va de 0 (abierta) a 1 (puño); los dedos se
desfasan (el índice adelante, el meñique atrás: acción superpuesta) y las poses se juntan cerca de los extremos
(entrada y salida suaves).
uso: guias_mano.py <carpeta>"""
import sys, os, math
from PIL import Image, ImageDraw
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
N = 1024; GRIS, LINEA = (196, 186, 182), (70, 60, 60)

def cap(d, a, b, r, fill):
    (x0, y0), (x1, y1) = a, b; dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy) or 1; nx, ny = -dy / l * r, dx / l * r
    d.polygon([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], fill=fill)
    for (x, y) in ((x0, y0), (x1, y1)): d.ellipse([x - r, y - r, x + r, y + r], fill=fill)

def mano(c):
    img = Image.new("RGB", (N, N), (255, 255, 255)); capas = []
    # el antebrazo y la palma (fijos: sólo se mueven los dedos)
    capas.append(((900, 1100), (640, 640), 92)); capas.append(((640, 640), (560, 520), 110))
    bases = [(470, 430), (515, 395), (565, 385), (612, 400)]; largos = [210, 235, 220, 180]; angs = [-122, -104, -88, -72]
    for i, (b, lg, a0) in enumerate(zip(bases, largos, angs)):
        ci = min(max((c * 1.25 - i * 0.07), 0.0), 1.0); ci = ci * ci * (3 - 2 * ci)
        p = b; a = math.radians(a0)
        for k, (f, dobla) in enumerate([(0.45, 70), (0.32, 95), (0.23, 75)]):
            a -= math.radians(dobla * ci) * (-1)                                # se doblan hacia la palma
            q = (p[0] + math.cos(a) * lg * f, p[1] + math.sin(a) * lg * f); capas.append((p, q, 30 - k * 3 - i * 1.5)); p = q
    # el pulgar se cruza al final
    cp = min(max((c - 0.45) / 0.55, 0), 1); a = math.radians(-160 + 95 * cp); p = (470, 560)
    for f in (0.5, 0.42):
        q = (p[0] + math.cos(a) * 150 * f, p[1] + math.sin(a) * 150 * f); capas.append((p, q, 30)); p = q; a += math.radians(30 * cp)
    d = ImageDraw.Draw(img)
    for a, b, r in capas: cap(d, a, b, r + 5, LINEA)
    for a, b, r in capas: cap(d, a, b, r, GRIS)
    return img

for k, c in enumerate([0.0, 0.08, 0.25, 0.5, 0.75, 0.92, 1.0]):
    mano(c).save(f"{out}/guia_{k}.png")
print("guías: 7")
