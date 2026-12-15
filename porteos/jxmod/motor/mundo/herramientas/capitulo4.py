#!/usr/bin/env python3
"""Las texturas del capítulo 4 («Fulgores»), hechas con código en pixel art (la misma mano que capitulo3.py):
  - cubo4: la cara del cubo de memoria (plástico blanco con bisel, costura cian y una neurona en el medio)
  - tabla4, esfera4, pelota4, barril4, vidrio4: los objetos del Moldeador y del Taller
  - puerta4: la hoja de las puertas corredizas; boton4: la placa de los botones (blanca: el material la tiñe)
  - carteles4: los carteles de las salas 04 a 07 (número en esténcil y su pictograma)
  - iconos4: los 12 íconos del menú de crear (4×3 de 64 px); botones4: los íconos de los botones del Moldeador (4×2)
uso: capitulo4.py <carpeta_activos>"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw

act = sys.argv[1] if len(sys.argv) > 1 else "activos"
def guardar(im, n):
    im.save(os.path.join(act, n)); print(n, im.size[0], "x", im.size[1])
rnd = np.random.default_rng(404)

CIAN = (77, 220, 255); CIAN2 = (170, 245, 255); TINTA = (46, 50, 58)
BL = (236, 239, 243); BL2 = (214, 219, 226); BL3 = (186, 193, 203)

# --- el cubo de memoria (128) --------------------------------------------------------------------------------------
def cubo():
    im = Image.new("RGB", (128, 128), BL); d = ImageDraw.Draw(im)
    # (el bisel: luz arriba a la izquierda, sombra abajo a la derecha, en dos escalones)
    d.rectangle([0, 0, 127, 5], fill=(250, 251, 253)); d.rectangle([0, 0, 5, 127], fill=(246, 248, 251))
    d.rectangle([0, 122, 127, 127], fill=BL3); d.rectangle([122, 0, 127, 127], fill=BL3)
    d.rectangle([6, 6, 121, 121], fill=BL2); d.rectangle([12, 12, 115, 115], fill=BL)
    # (la costura cian que brilla, con su halo de un píxel)
    d.rectangle([15, 15, 112, 112], outline=(140, 210, 235), width=3); d.rectangle([16, 16, 111, 111], outline=CIAN, width=1)
    # (las esquinas: tornillos oscuros)
    for x, y in [(9, 9), (118, 9), (9, 118), (118, 118)]: d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(120, 128, 140)); d.point((x - 1, y - 1), fill=(200, 205, 212))
    # (la neurona: un soma y tres ramas que se abren)
    cx, cy = 64, 64
    for a, l in [(-1.9, 30), (-0.3, 33), (1.4, 28), (2.6, 24)]:
        x, y = cx, cy; ang = a
        for k in range(l):
            x2, y2 = x + math.cos(ang) * 1.0, y + math.sin(ang) * 1.0
            d.line([(x, y), (x2, y2)], fill=CIAN, width=3 if k < l * 0.5 else 2); x, y = x2, y2; ang += 0.04 * math.sin(k * 0.4 + a)
        d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=CIAN2)
    d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=(120, 225, 250)); d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=CIAN2); d.ellipse([cx - 3, cy - 5, cx + 1, cy - 1], fill=(255, 255, 255))
    a = np.asarray(im).astype(np.float32); a += rnd.normal(0, 2.0, a.shape[:2])[..., None]
    guardar(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), "cubo4.png")

# --- la tabla (64: medio metro que se repite) --------------------------------------------------------------------------
def tabla():
    im = Image.new("RGB", (64, 64), (226, 230, 236)); d = ImageDraw.Draw(im)
    for y in range(0, 64, 4): d.line([(0, y), (63, y)], fill=(216, 221, 228) if (y // 4) % 2 else (230, 234, 240))
    d.rectangle([0, 0, 1, 63], fill=(176, 184, 196)); d.rectangle([62, 0, 63, 63], fill=(244, 246, 249))
    d.rectangle([28, 26, 35, 37], fill=CIAN); d.rectangle([30, 28, 33, 35], fill=CIAN2)
    a = np.asarray(im).astype(np.float32); a += rnd.normal(0, 2.5, a.shape[:2])[..., None]
    guardar(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), "tabla4.png")

# --- la esfera de energía (sin luz: brilla sola) ----------------------------------------------------------------------
def esfera():
    a = np.zeros((64, 64, 3), np.float32)
    for v in range(64):
        for u in range(64):
            th = v / 63 * math.pi; ph = u / 63 * 2 * math.pi
            banda = 0.5 + 0.5 * math.sin(ph * 3 + th * 4)
            k = 0.45 + 0.4 * math.sin(th) + 0.3 * banda ** 4
            k = round(k * 4) / 4
            a[v, u] = [40 + 120 * k, 150 + 100 * k, 210 + 45 * k]
    guardar(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)), "esfera4.png")

# --- la pelota (gajos de colores Frutiger) ----------------------------------------------------------------------------
def pelota():
    cols = [(60, 200, 255), (250, 252, 255), (150, 230, 90), (250, 252, 255), (255, 210, 70), (250, 252, 255)]
    im = Image.new("RGB", (64, 64)); d = ImageDraw.Draw(im)
    for k in range(6): d.rectangle([k * 64 // 6, 0, (k + 1) * 64 // 6, 63], fill=cols[k])
    d.rectangle([0, 0, 63, 4], fill=(250, 252, 255)); d.rectangle([0, 59, 63, 63], fill=(250, 252, 255))
    guardar(im, "pelota4.png")

# --- el barril (blanco con bandas cian y una etiqueta) ----------------------------------------------------------------
def barril():
    im = Image.new("RGB", (128, 64), BL); d = ImageDraw.Draw(im)
    for y in range(0, 64, 6): d.line([(0, y), (127, y)], fill=BL2)
    for y0 in (8, 50): d.rectangle([0, y0, 127, y0 + 5], fill=CIAN); d.line([(0, y0), (127, y0)], fill=CIAN2)
    d.rectangle([40, 20, 88, 42], fill=(250, 252, 255), outline=TINTA)
    for k in range(5): d.rectangle([44 + k * 9, 26, 48 + k * 9, 36], fill=TINTA if k % 2 == 0 else CIAN)
    guardar(im, "barril4.png")

# --- el vidrio (transparente, con borde y reflejos) -------------------------------------------------------------------
def vidrio():
    a = np.zeros((64, 64, 4), np.float32); a[..., :3] = [150, 225, 250]; a[..., 3] = 52
    for i in range(64):
        for j in range(64):
            if (i + j) % 64 in range(8, 14) or (i + j) % 64 in range(18, 20): a[i, j] = [230, 250, 255, 96]
    a[:3, :] = [210, 245, 255, 190]; a[-3:, :] = [210, 245, 255, 190]; a[:, :3] = [210, 245, 255, 190]; a[:, -3:] = [210, 245, 255, 190]
    guardar(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA"), "vidrio4.png")

# --- la hoja de puerta (blanca con la raya cian y las rayas de aviso abajo) ----------------------------------------------
def puerta():
    im = Image.new("RGB", (128, 128), BL); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 127, 127], outline=BL3, width=3)
    for y in (40, 84): d.line([(4, y), (123, y)], fill=BL3, width=2)
    d.rectangle([56, 6, 71, 121], fill=(205, 212, 222)); d.rectangle([60, 6, 67, 121], fill=CIAN)
    for k in range(-8, 18):
        x = k * 10; d.polygon([(x, 127), (x + 5, 127), (x + 15, 112), (x + 10, 112)], fill=(240, 180, 40))
    d.rectangle([0, 109, 127, 111], fill=TINTA)
    guardar(im, "puerta4.png")

# --- la placa del botón (blanca: el material la tiñe de rojo apagado o cian prendido) ------------------------------------
def boton():
    im = Image.new("RGB", (128, 128), (200, 204, 210)); d = ImageDraw.Draw(im)
    for r, c in [(62, (235, 238, 242)), (54, (250, 250, 252)), (40, (226, 230, 236)), (30, (255, 255, 255)), (12, (236, 238, 242))]: d.ellipse([64 - r, 64 - r, 64 + r, 64 + r], fill=c)
    for k in range(8):
        a = k / 8 * 2 * math.pi; x, y = 64 + 47 * math.cos(a), 64 + 47 * math.sin(a); d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(150, 156, 166))
    guardar(im, "boton4.png")

# --- los carteles de las salas 04 a 07 ------------------------------------------------------------------------------
def cifra(d, x, y, c, k=1.0):
    segs = {"0": "abcdef", "4": "bcfg", "5": "acdfg", "6": "acdefg", "7": "abc"}
    for sg in segs[c]:
        r0 = {"a": (x, y, x + 26 * k, y + 6 * k), "b": (x + 20 * k, y, x + 26 * k, y + 26 * k), "c": (x + 20 * k, y + 24 * k, x + 26 * k, y + 50 * k),
              "d": (x, y + 44 * k, x + 26 * k, y + 50 * k), "e": (x, y + 24 * k, x + 6 * k, y + 50 * k), "f": (x, y, x + 6 * k, y + 26 * k), "g": (x + 4 * k, y + 22 * k, x + 26 * k, y + 28 * k)}[sg]
        d.rectangle(r0, fill=(52, 56, 62))
def carteles():
    im = Image.new("RGB", (512, 128), (226, 228, 230)); d = ImageDraw.Draw(im); T = (52, 56, 62)
    for k, n in enumerate("4567"):
        x0 = k * 128
        d.rectangle([x0 + 3, 3, x0 + 124, 124], outline=(150, 154, 160), width=2)
        cifra(d, x0 + 18, 14, "0"); cifra(d, x0 + 54, 14, n)
        d.rectangle([x0 + 14, 76, x0 + 114, 78], fill=T)
        if n == "4":  # (el puente: tablas sobre un pozo)
            d.rectangle([x0 + 18, 98, x0 + 40, 112], fill=T); d.rectangle([x0 + 88, 98, x0 + 110, 112], fill=T)
            for i in range(3): d.rectangle([x0 + 40 + i * 16, 94 - (i % 2) * 2, x0 + 54 + i * 16, 97 - (i % 2) * 2], fill=(40, 170, 220))
        elif n == "5":  # (la escalera de cajas y la persona que salta)
            for i in range(4): d.rectangle([x0 + 20 + i * 14, 112 - (i + 1) * 6, x0 + 33 + i * 14, 112], fill=T)
            d.ellipse([x0 + 84, 86, x0 + 92, 94], fill=T); d.line([(x0 + 88, 94), (x0 + 88, 104)], fill=T, width=3); d.line([(x0 + 88, 104), (x0 + 82, 112)], fill=T, width=3); d.line([(x0 + 88, 104), (x0 + 95, 110)], fill=T, width=3)
            d.polygon([(x0 + 100, 96), (x0 + 108, 88), (x0 + 108, 96)], fill=(40, 170, 220))
        elif n == "6":  # (la balanza)
            d.rectangle([x0 + 62, 88, x0 + 66, 112], fill=T); d.rectangle([x0 + 30, 88, x0 + 98, 91], fill=T)
            d.rectangle([x0 + 26, 96, x0 + 48, 100], fill=T); d.rectangle([x0 + 80, 92, x0 + 102, 96], fill=T)
            d.rectangle([x0 + 30, 84 + 4, x0 + 44, 96], fill=(40, 170, 220)); d.rectangle([x0 + 50, 108, x0 + 78, 112], fill=T)
        else:  # (el taller: una llave y un cubo)
            d.rectangle([x0 + 22, 92, x0 + 46, 112], fill=(40, 170, 220)); d.rectangle([x0 + 26, 96, x0 + 42, 108], outline=(250, 252, 255))
            d.line([(x0 + 60, 112), (x0 + 96, 90)], fill=T, width=6); d.ellipse([x0 + 90, 82, x0 + 106, 98], fill=T); d.ellipse([x0 + 95, 86, x0 + 101, 92], fill=(226, 228, 230))
    guardar(im, "carteles4.png")

# --- los íconos del menú de crear (4×3 de 64, transparentes, con contorno oscuro) -------------------------------------
def iconos():
    im = Image.new("RGBA", (256, 192), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    O = (24, 30, 40, 255); W = (245, 248, 252, 255); G = (200, 208, 218, 255); C = (77, 220, 255, 255)
    def cubo_iso(cx, cy, s, cara=W):
        top = [(cx, cy - s), (cx + s, cy - s // 2), (cx, cy), (cx - s, cy - s // 2)]
        izq = [(cx - s, cy - s // 2), (cx, cy), (cx, cy + s), (cx - s, cy + s // 2)]
        der = [(cx, cy), (cx + s, cy - s // 2), (cx + s, cy + s // 2), (cx, cy + s)]
        for p, c in [(izq, G), (der, (220, 226, 234, 255)), (top, cara)]: d.polygon(p, fill=c, outline=O)
    for k in range(12):
        x0, y0 = (k % 4) * 64, (k // 4) * 64; cx, cy = x0 + 32, y0 + 34
        if k == 0: cubo_iso(cx, cy, 14); d.ellipse([cx - 3, cy - 10, cx + 3, cy - 4], fill=C)
        elif k == 1: cubo_iso(cx, cy, 21); d.ellipse([cx - 4, cy - 15, cx + 4, cy - 7], fill=C)
        elif k == 2: d.polygon([(x0 + 8, cy + 6), (x0 + 48, cy - 10), (x0 + 56, cy - 6), (x0 + 16, cy + 10)], fill=W, outline=O); d.line([(x0 + 8, cy + 6), (x0 + 16, cy + 10)], fill=O)
        elif k == 3: d.polygon([(x0 + 6, cy + 4), (x0 + 50, cy - 14), (x0 + 58, cy - 8), (x0 + 14, cy + 10)], fill=(150, 158, 170, 255), outline=O); d.line([(x0 + 14, cy + 10), (x0 + 14, cy + 14)], fill=O)
        elif k == 4: d.polygon([(x0 + 8, cy + 14), (x0 + 56, cy + 14), (x0 + 56, cy - 14)], fill=W, outline=O); d.line([(x0 + 56, cy + 14), (x0 + 50, cy + 18)], fill=O)
        elif k == 5: d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=C, outline=O); d.ellipse([cx - 8, cy - 9, cx - 2, cy - 3], fill=(230, 252, 255, 255))
        elif k == 6:
            d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], fill=W, outline=O)
            d.pieslice([cx - 16, cy - 16, cx + 16, cy + 16], 200, 250, fill=(60, 200, 255, 255)); d.pieslice([cx - 16, cy - 16, cx + 16, cy + 16], 300, 350, fill=(150, 230, 90, 255)); d.pieslice([cx - 16, cy - 16, cx + 16, cy + 16], 40, 90, fill=(255, 210, 70, 255))
            d.ellipse([cx - 16, cy - 16, cx + 16, cy + 16], outline=O)
        elif k == 7: d.rectangle([cx - 12, cy - 16, cx + 12, cy + 16], fill=W, outline=O); d.rectangle([cx - 12, cy - 10, cx + 12, cy - 7], fill=C); d.rectangle([cx - 12, cy + 7, cx + 12, cy + 10], fill=C)
        elif k == 8:
            d.ellipse([cx - 5, cy - 22, cx + 5, cy - 12], fill=W, outline=O); d.rectangle([cx - 6, cy - 11, cx + 6, cy + 5], fill=W, outline=O)
            d.line([(cx - 6, cy - 8), (cx - 14, cy + 4)], fill=O, width=4); d.line([(cx + 6, cy - 8), (cx + 14, cy + 4)], fill=O, width=4)
            d.line([(cx - 3, cy + 5), (cx - 6, cy + 22)], fill=O, width=5); d.line([(cx + 3, cy + 5), (cx + 6, cy + 22)], fill=O, width=5); d.rectangle([cx - 3, cy - 19, cx + 3, cy - 16], fill=C)
        elif k == 9: d.rectangle([x0 + 8, cy, x0 + 56, cy + 10], fill=(200, 210, 230, 255), outline=O); d.rectangle([x0 + 10, cy - 6, x0 + 54, cy + 2], fill=W, outline=O); d.rectangle([x0 + 12, cy - 12, x0 + 24, cy - 5], fill=(240, 240, 250, 255), outline=O)
        elif k == 10: d.polygon([(cx - 11, cy), (cx + 11, cy), (cx + 8, cy + 18), (cx - 8, cy + 18)], fill=W, outline=O); d.ellipse([cx - 16, cy - 22, cx + 16, cy + 4], fill=(90, 170, 80, 255), outline=O); d.ellipse([cx - 8, cy - 18, cx, cy - 10], fill=(150, 215, 110, 255))
        else: d.rectangle([cx - 18, cy - 13, cx + 18, cy + 12], fill=W, outline=O); d.rectangle([cx - 13, cy - 9, cx + 13, cy + 7], fill=(40, 60, 90, 255)); d.text((cx - 11, cy - 6), "NO", fill=C)
    guardar(im, "iconos4.png")

# --- los íconos de los botones del Moldeador (4×2 de 64, blancos) -----------------------------------------------------
def botones():
    im = Image.new("RGBA", (256, 192), (0, 0, 0, 0)); d = ImageDraw.Draw(im); W = (255, 255, 255, 255); C = (120, 235, 255, 255)
    for k in range(9):
        x0, y0 = (k % 4) * 64, (k // 4) * 64; cx, cy = x0 + 32, y0 + 32
        if k == 0:  # moldear: el haz que se curva hasta un cubo
            d.arc([cx - 26, cy - 6, cx + 14, cy + 34], 200, 300, fill=C, width=4); d.rectangle([cx + 6, cy - 20, cx + 22, cy - 4], outline=W, width=3); d.ellipse([cx - 24, cy + 14, cx - 14, cy + 24], fill=W)
        elif k == 1:  # soltar: la mano que se abre (una flecha hacia abajo saliendo de un cubo)
            d.rectangle([cx - 10, cy - 22, cx + 10, cy - 2], outline=W, width=3); d.line([(cx, cy + 2), (cx, cy + 20)], fill=W, width=4); d.polygon([(cx - 9, cy + 14), (cx + 9, cy + 14), (cx, cy + 24)], fill=W)
        elif k == 2:  # congelar: un copo
            for a in range(6):
                t = a * math.pi / 3; x, y = cx + 22 * math.cos(t), cy + 22 * math.sin(t); d.line([(cx, cy), (x, y)], fill=C, width=4)
                for s in (-1, 1): d.line([(cx + 13 * math.cos(t), cy + 13 * math.sin(t)), (cx + 13 * math.cos(t) + 7 * math.cos(t + s * 0.9), cy + 13 * math.sin(t) + 7 * math.sin(t + s * 0.9))], fill=C, width=3)
        elif k == 3:  # girar
            d.arc([cx - 20, cy - 20, cx + 20, cy + 20], 30, 300, fill=W, width=4); d.polygon([(cx + 14, cy - 22), (cx + 24, cy - 10), (cx + 10, cy - 8)], fill=W)
        elif k == 4:  # lanzar
            d.line([(cx - 20, cy + 16), (cx + 14, cy - 14)], fill=W, width=5); d.polygon([(cx + 22, cy - 22), (cx + 4, cy - 18), (cx + 18, cy - 4)], fill=W)
            for i in range(3): d.line([(cx - 22 + i * 6, cy + 4 + i * 6), (cx - 14 + i * 6, cy + 4 + i * 6)], fill=C, width=2)
        elif k == 5:  # saltar
            d.polygon([(cx, cy - 24), (cx - 16, cy - 4), (cx - 6, cy - 4), (cx - 6, cy + 12), (cx + 6, cy + 12), (cx + 6, cy - 4), (cx + 16, cy - 4)], fill=W); d.rectangle([cx - 20, cy + 18, cx + 20, cy + 22], fill=C)
        elif k == 6:  # crear
            d.rectangle([cx - 20, cy - 4, cx + 4, cy + 20], outline=W, width=3); d.line([(cx + 14, cy - 24), (cx + 14, cy - 4)], fill=C, width=5); d.line([(cx + 4, cy - 14), (cx + 24, cy - 14)], fill=C, width=5)
        elif k == 8:  # unir: dos eslabones y la chispa de la soldadura
            d.rounded_rectangle([cx - 24, cy - 10, cx + 2, cy + 10], 9, outline=W, width=4); d.rounded_rectangle([cx - 2, cy - 10, cx + 24, cy + 10], 9, outline=W, width=4)
            for a in range(8): t = a * math.pi / 4; d.line([(cx, cy - 18), (cx + 8 * math.cos(t), cy - 18 + 8 * math.sin(t))], fill=(255, 210, 90, 255), width=2)
        else:  # borrar
            d.rectangle([cx - 14, cy - 12, cx + 14, cy + 22], outline=W, width=3); d.rectangle([cx - 20, cy - 18, cx + 20, cy - 13], fill=W); d.rectangle([cx - 6, cy - 23, cx + 6, cy - 18], fill=W)
            for i in (-6, 0, 6): d.line([(cx + i, cy - 6), (cx + i, cy + 16)], fill=W, width=2)
    guardar(im, "botones4.png")

for f in (cubo, tabla, esfera, pelota, barril, vidrio, puerta, boton, carteles, iconos, botones): f()
