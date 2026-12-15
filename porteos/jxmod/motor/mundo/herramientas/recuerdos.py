#!/usr/bin/env python3
"""Los recuerdos del capítulo 4 (los fulgores) en pixel art, hechos con código: tres escenas de 320×180, cada una en tres
capas para el paralaje (a: el fondo, b: el medio, c: el frente; las de adelante transparentes donde no hay nada).
  1. El laboratorio: de noche, la ciudad por la ventana, el pizarrón con neuronas, el prototipo del domo en una mesa, los
     monitores y Tom de espaldas, con el borde iluminado por las pantallas.
  2. La cocina: la tarde naranja por la ventana, la mamá en la cocina, los dos chicos dibujando en la mesa, y en la
     heladera el dibujo del domo celeste con una cama y un robotito (Dippy).
  3. El mensaje: Tom habla a la cámara, de frente, delante de la máquina con la camilla donde se entra.
Los degradés van tramados (Bayer 4×4) y cada escena tiene su paleta corta; recuerdos.rs les pone encima la luz que
titila, el polvo, el REC y la salida.
uso: recuerdos.py <carpeta_activos>"""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw

act = sys.argv[1] if len(sys.argv) > 1 else "activos"
W, H = 320, 180
BAY = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + 0.5) / 16
rnd = np.random.default_rng(7)

def lienzo(c=(0, 0, 0, 0)): im = Image.new("RGBA", (W, H), c); return im, ImageDraw.Draw(im)
def degrade(im, caja, c0, c1, vertical=True, pasos=6):
    """un degradé tramado en escalones (pixel art: nunca suave)"""
    x0, y0, x1, y1 = caja; a = np.array(im)
    for y in range(y0, y1):
        for x in range(x0, x1):
            u = (y - y0) / max(1, y1 - y0 - 1) if vertical else (x - x0) / max(1, x1 - x0 - 1)
            k = u * pasos; i = int(k); f = k - i
            if f > BAY[y % 4, x % 4]: i += 1
            u2 = min(1.0, i / pasos)
            a[y, x, :3] = [int(c0[j] + (c1[j] - c0[j]) * u2) for j in range(3)]; a[y, x, 3] = 255
    im.paste(Image.fromarray(a))
def trama(d, caja, c, k):
    """puntos tramados (una luz, una sombra) con intensidad k"""
    x0, y0, x1, y1 = caja
    for y in range(max(0, y0), min(H, y1)):
        for x in range(max(0, x0), min(W, x1)):
            if k > BAY[y % 4, x % 4]: d.point((x, y), fill=c)
def halo(d, cx, cy, r, c, k=0.6):
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            dd = math.hypot(x - cx, y - cy) / r
            if 0 <= x < W and 0 <= y < H and dd < 1 and (1 - dd) * k > BAY[y % 4, x % 4]: d.point((x, y), fill=c)
def guardar(im, n): im.save(os.path.join(act, n)); print(n)

# ------------------------------------------------------------------------------------------- 1. el laboratorio ---
def laboratorio():
    a, d = lienzo((10, 14, 30, 255))
    degrade(a, (0, 0, W, 135), (14, 18, 40), (24, 30, 58), pasos=5); d = ImageDraw.Draw(a)
    # (la ventana: la noche, la luna y la ciudad con ventanitas prendidas)
    d.rectangle([18, 16, 124, 112], fill=(8, 12, 30)); degrade(a, (20, 18, 123, 111), (10, 16, 44), (40, 34, 78), pasos=5); d = ImageDraw.Draw(a)
    halo(d, 98, 36, 14, (70, 70, 110), 0.7); d.ellipse([92, 30, 104, 42], fill=(232, 230, 210)); d.ellipse([95, 31, 101, 37], fill=(250, 248, 236))
    x = 20
    while x < 123:
        w = int(rnd.integers(8, 18)); h = int(rnd.integers(24, 70)); d.rectangle([x, 111 - h, min(123, x + w), 111], fill=(16, 18, 34))
        for yy in range(111 - h + 4, 108, 5):
            for xx in range(x + 2, min(122, x + w - 1), 4):
                if rnd.random() < 0.35: d.rectangle([xx, yy, xx + 1, yy + 1], fill=(250, 210, 120) if rnd.random() < 0.8 else (150, 220, 255))
        x += w + 2
    for xx in (18, 70, 124): d.rectangle([xx - 1, 16, xx + 1, 112], fill=(40, 46, 70))
    d.rectangle([18, 62, 124, 63], fill=(40, 46, 70)); d.rectangle([14, 112, 128, 116], fill=(48, 54, 80))
    # (el pizarrón con el dibujo de una neurona y fórmulas)
    d.rectangle([140, 14, 300, 46], fill=(30, 36, 50)); d.rectangle([142, 16, 298, 44], fill=(58, 66, 74))
    d.ellipse([160, 24, 170, 34], outline=(120, 230, 255));
    for a0, l in [(0.2, 26), (-0.5, 20), (2.6, 18), (3.6, 16)]:
        d.line([(165, 29), (165 + math.cos(a0) * l, 29 + math.sin(a0) * l * 0.5)], fill=(120, 230, 255))
    for i, s in enumerate(["T = t/600", "x^", "<>", "~~~ ~~", "=="]):
        yy = 20 + (i % 3) * 8; xx = 200 + (i // 3) * 46
        d.line([(xx, yy), (xx + 30 - i * 3, yy)], fill=(220, 224, 230)); d.line([(xx, yy + 3), (xx + 18, yy + 3)], fill=(170, 176, 186))
    # (los estantes con cajas y carpetas, a la derecha)
    for yy in (60, 88, 116):
        d.rectangle([250, yy, 318, yy + 3], fill=(46, 52, 76))
        x = 252
        while x < 314:
            w = int(rnd.integers(4, 10)); h = int(rnd.integers(10, 22)); c = [(60, 70, 100), (90, 70, 60), (50, 90, 110), (110, 100, 80)][int(rnd.integers(0, 4))]
            d.rectangle([x, yy - h, x + w, yy - 1], fill=c); d.line([(x, yy - h), (x, yy - 1)], fill=tuple(min(255, v + 30) for v in c)); x += w + 1
    d.rectangle([0, 135, W, H], fill=(18, 20, 34)); degrade(a, (0, 135, W, H), (28, 30, 48), (12, 12, 22), pasos=4)
    guardar(a, "recuerdo1_a.png")
    # ---- el medio: el escritorio, los monitores, la lámpara y el prototipo del domo ----
    b, d = lienzo()
    d.rectangle([120, 118, 318, 128], fill=(60, 48, 44)); d.rectangle([120, 118, 318, 119], fill=(96, 78, 68)); d.rectangle([126, 128, 132, 170], fill=(40, 32, 30)); d.rectangle([306, 128, 312, 170], fill=(40, 32, 30))
    for (x, y, w, h) in [(150, 58, 38, 26), (194, 54, 44, 30), (244, 60, 34, 24)]:
        d.rectangle([x - 3, y - 3, x + w + 3, y + h + 3], fill=(22, 24, 30)); d.rectangle([x, y, x + w, y + h], fill=(16, 40, 56))
        d.rectangle([x + w // 2 - 2, y + h + 3, x + w // 2 + 2, 117], fill=(30, 32, 38)); d.rectangle([x + w // 2 - 8, 115, x + w // 2 + 8, 117], fill=(30, 32, 38))
        trama(d, (x - 6, y + h + 4, x + w + 6, 118), (40, 110, 140), 0.1)
    # (la lámpara de escritorio: luz cálida en cono)
    d.line([(296, 117), (290, 92), (276, 84)], fill=(50, 50, 56), width=2); d.polygon([(270, 80), (284, 80), (280, 88), (272, 88)], fill=(70, 70, 76))
    for yy in range(88, 118):
        k = (yy - 88) / 30; xa = 276 - k * 18; xb = 278 + k * 18
        for xx in range(int(xa), int(xb)):
            if 0.35 * (1 - k * 0.6) > BAY[yy % 4, xx % 4]: d.point((xx, yy), fill=(255, 210, 140, 255))
    # (el prototipo del domo en su mesita: la cúpula de vidrio celeste, la camita adentro, la base que brilla)
    d.rectangle([44, 122, 116, 128], fill=(70, 74, 90)); d.rectangle([52, 128, 58, 172], fill=(50, 54, 66)); d.rectangle([102, 128, 108, 172], fill=(50, 54, 66))
    d.rectangle([54, 116, 106, 122], fill=(200, 220, 235)); d.rectangle([54, 120, 106, 122], fill=(90, 210, 250))
    halo(d, 80, 104, 34, (80, 190, 240, 255), 0.35)
    d.pieslice([56, 80, 104, 152], 180, 360, fill=(150, 210, 240, 255)); d.pieslice([59, 83, 101, 149], 180, 360, fill=(190, 230, 250, 255))
    d.rectangle([70, 108, 90, 115], fill=(240, 244, 250)); d.rectangle([70, 106, 75, 110], fill=(255, 255, 255)); d.point((86, 104), fill=(90, 220, 255)); d.rectangle([84, 105, 88, 109], fill=(220, 226, 236))
    d.arc([60, 84, 100, 148], 200, 250, fill=(255, 255, 255))
    guardar(b, "recuerdo1_b.png")
    # ---- el frente: Tom de espaldas en la silla, el borde iluminado por las pantallas; una taza y cables ----
    c, d = lienzo()
    d.rectangle([188, 132, 232, 180], fill=(20, 22, 30)); d.rectangle([196, 118, 224, 140], fill=(26, 28, 36))
    d.polygon([(178, 180), (186, 116), (210, 104), (234, 116), (242, 180)], fill=(34, 30, 38))
    d.ellipse([197, 76, 223, 106], fill=(28, 22, 24)); d.ellipse([199, 74, 221, 92], fill=(22, 18, 20))
    for (x0, y0, x1, y1) in [(186, 116, 210, 104), (210, 104, 234, 116), (197, 90, 199, 102), (221, 90, 223, 102)]: d.line([(x0, y0), (x1, y1)], fill=(80, 170, 200))
    d.arc([197, 76, 223, 106], 200, 340, fill=(110, 200, 230))
    d.line([(234, 116), (238, 150)], fill=(60, 120, 150)); d.line([(186, 116), (182, 150)], fill=(60, 120, 150))
    d.rectangle([22, 150, 36, 170], fill=(220, 220, 225)); d.rectangle([36, 154, 40, 164], outline=(220, 220, 225)); d.rectangle([24, 150, 34, 153], fill=(60, 40, 30))
    for k in range(3): d.line([(0, 176 - k * 3), (60 + k * 30, 172 - k * 6), (130, 179)], fill=(14, 14, 20), width=2)
    guardar(c, "recuerdo1_c.png")

# ---------------------------------------------------------------------------------------------- 2. la cocina ---
def cocina():
    a, d = lienzo((240, 214, 170, 255))
    degrade(a, (0, 0, W, 140), (236, 196, 150), (214, 160, 120), pasos=5); d = ImageDraw.Draw(a)
    # (la ventana con la tarde naranja y el sol que baja)
    d.rectangle([110, 18, 210, 86], fill=(120, 80, 60)); degrade(a, (114, 22, 207, 83), (255, 170, 90), (250, 110, 80), pasos=5); d = ImageDraw.Draw(a)
    halo(d, 160, 74, 22, (255, 220, 140, 255), 0.6); d.pieslice([148, 64, 172, 88], 180, 360, fill=(255, 236, 170))
    for xx in range(114, 207, 6): d.rectangle([xx, 76 - (xx % 13), xx + 5, 83], fill=(200, 90, 80))
    d.rectangle([158, 22, 161, 83], fill=(120, 80, 60)); d.rectangle([114, 50, 207, 52], fill=(120, 80, 60))
    # (los muebles de arriba y la mesada)
    for x in range(0, 105, 34): d.rectangle([x + 2, 10, x + 32, 44], fill=(232, 222, 200)); d.rectangle([x + 2, 10, x + 32, 44], outline=(190, 170, 140)); d.rectangle([x + 26, 26, x + 28, 32], fill=(150, 140, 120))
    d.rectangle([0, 96, 106, 104], fill=(200, 190, 175)); d.rectangle([0, 104, 106, 150], fill=(222, 210, 190)); d.rectangle([0, 104, 106, 150], outline=(190, 170, 140))
    for x in (34, 70): d.line([(x, 104), (x, 150)], fill=(190, 170, 140))
    d.rectangle([20, 90, 44, 96], fill=(80, 80, 90)); d.ellipse([22, 84, 42, 92], fill=(150, 150, 160))
    # (la heladera con el dibujo de los chicos: el domo celeste, la cama, el robotito y el sol)
    d.rectangle([236, 30, 296, 150], fill=(238, 240, 244)); d.rectangle([236, 30, 296, 150], outline=(180, 184, 192)); d.line([(236, 96), (296, 96)], fill=(180, 184, 192)); d.rectangle([240, 60, 242, 80], fill=(170, 176, 186))
    d.rectangle([250, 56, 282, 94], fill=(252, 250, 240)); d.point((266, 55), fill=(220, 60, 60))
    d.arc([253, 64, 279, 100], 180, 360, fill=(60, 170, 240)); d.arc([254, 65, 278, 99], 180, 360, fill=(60, 170, 240))
    d.line([(252, 82), (280, 82)], fill=(110, 200, 90)); d.rectangle([258, 77, 266, 81], fill=(250, 250, 255)); d.rectangle([258, 77, 266, 81], outline=(120, 120, 140))
    d.rectangle([270, 74, 275, 79], fill=(250, 250, 255)); d.rectangle([270, 74, 275, 79], outline=(80, 80, 110)); d.point((272, 76), fill=(40, 200, 250)); d.point((274, 76), fill=(40, 200, 250)); d.line([(272, 80), (273, 81)], fill=(80, 80, 110))
    d.ellipse([275, 58, 281, 64], fill=(255, 200, 40))
    for k in range(5): d.point((256 + k * 4, 91), fill=(80, 80, 200))
    d.rectangle([0, 140, W, H], fill=(170, 120, 90)); degrade(a, (0, 140, W, H), (186, 132, 100), (140, 96, 74), pasos=4)
    guardar(a, "recuerdo2_a.png")
    # ---- el medio: la mamá en la cocina (de espaldas), los dos chicos dibujando en la mesa ----
    b, d = lienzo()
    # (la mamá: pelo largo, buzo verde, delantal; luz de la ventana en el borde)
    d.ellipse([52, 52, 70, 72], fill=(70, 44, 34)); d.rectangle([54, 62, 68, 84], fill=(70, 44, 34))
    d.polygon([(46, 76), (76, 76), (80, 140), (42, 140)], fill=(90, 140, 110)); d.rectangle([50, 84, 72, 136], fill=(230, 226, 214))
    d.line([(76, 78), (90, 92)], fill=(90, 140, 110), width=5); d.ellipse([88, 90, 94, 96], fill=(232, 186, 150)); d.line([(76, 78), (80, 140)], fill=(255, 200, 150))
    # (la mesa y los chicos)
    d.rectangle([84, 118, 230, 126], fill=(150, 100, 70)); d.rectangle([84, 118, 230, 119], fill=(190, 140, 100))
    for (cx, col, pelo) in [(120, (250, 210, 70), (60, 40, 30)), (182, (90, 190, 220), (150, 90, 50))]:
        d.ellipse([cx - 11, 82, cx + 11, 104], fill=(234, 188, 152)); d.pieslice([cx - 12, 80, cx + 12, 100], 180, 360, fill=pelo); d.rectangle([cx - 12, 88, cx - 9, 98], fill=pelo)
        d.point((cx - 4, 94), fill=(40, 30, 30)); d.point((cx + 3, 94), fill=(40, 30, 30)); d.line([(cx - 2, 99), (cx + 2, 99)], fill=(180, 90, 80))
        d.polygon([(cx - 15, 104), (cx + 15, 104), (cx + 18, 120), (cx - 18, 120)], fill=col); d.line([(cx + 8, 108), (cx + 16, 117)], fill=col, width=4); d.ellipse([cx + 14, 114, cx + 19, 119], fill=(234, 188, 152))
        d.line([(cx - 15, 104), (cx - 18, 120)], fill=(255, 230, 170))
    d.line([(198, 116), (202, 110)], fill=(220, 60, 60), width=2)
    guardar(b, "recuerdo2_b.png")
    # ---- el frente: el borde de la mesa con los dibujos y los crayones ----
    c, d = lienzo()
    d.rectangle([0, 150, W, 180], fill=(130, 86, 60)); d.rectangle([0, 150, W, 152], fill=(176, 124, 88))
    for (x, y, r) in [(40, 156, -0.15), (130, 158, 0.1), (230, 155, -0.05)]:
        pts = [(x + math.cos(r) * dx - math.sin(r) * dy, y + math.sin(r) * dx + math.cos(r) * dy) for dx, dy in [(0, 0), (60, 0), (60, 22), (0, 22)]]
        d.polygon(pts, fill=(250, 248, 238))
    d.arc([140, 160, 170, 190], 180, 360, fill=(60, 170, 240)); d.ellipse([240, 160, 250, 170], fill=(255, 200, 40)); d.line([(52, 166), (80, 162)], fill=(220, 60, 60))
    for k, col in enumerate([(220, 60, 60), (60, 170, 240), (110, 200, 90), (255, 200, 40), (160, 90, 200)]): d.line([(190 + k * 9, 176), (198 + k * 9, 168)], fill=col, width=3)
    guardar(c, "recuerdo2_c.png")

# ---------------------------------------------------------------------------------------------- 3. el mensaje ---
def mensaje():
    a, d = lienzo((12, 14, 20, 255))
    degrade(a, (0, 0, W, H), (20, 24, 34), (8, 8, 14), pasos=5); d = ImageDraw.Draw(a)
    # (la máquina: un anillo enorme con luces cian y, adentro, la camilla donde se entra)
    halo(d, 160, 96, 92, (30, 60, 80, 255), 0.4)
    d.ellipse([70, 10, 250, 182], outline=(60, 66, 80), width=14); d.ellipse([80, 20, 240, 172], outline=(36, 40, 52), width=4)
    for k in range(16):
        t = k / 16 * 2 * math.pi; x = 160 + 83 * math.cos(t); y = 96 + 79 * math.sin(t); d.rectangle([x - 2, y - 2, x + 2, y + 2], fill=(90, 220, 255) if k % 2 else (40, 120, 150))
    d.polygon([(110, 150), (210, 150), (220, 160), (100, 160)], fill=(200, 210, 222)); d.rectangle([150, 160, 170, 180], fill=(60, 64, 76))
    for k in range(4): d.line([(0, 140 + k * 9), (80, 130 + k * 6)], fill=(30, 32, 42), width=3); d.line([(W, 138 + k * 9), (240, 128 + k * 6)], fill=(30, 32, 42), width=3)
    guardar(a, "recuerdo3_a.png")
    # ---- Tom de frente (el busto, 37 años, cansado; la luz fría de la pantalla desde la izquierda) ----
    b, d = lienzo()
    piel, piel_s, piel_l = (226, 176, 142), (176, 124, 100), (244, 206, 176)
    d.polygon([(104, 180), (114, 132), (142, 120), (178, 120), (206, 132), (216, 180)], fill=(236, 238, 242))
    d.polygon([(140, 122), (160, 150), (180, 122)], fill=(40, 44, 56)); d.polygon([(142, 122), (150, 180), (136, 180)], fill=(200, 204, 212)); d.polygon([(178, 122), (170, 180), (184, 180)], fill=(200, 204, 212))
    d.rectangle([150, 106, 170, 124], fill=piel_s)
    d.ellipse([136, 56, 184, 114], fill=piel); d.ellipse([160, 60, 184, 112], fill=piel_s); d.ellipse([138, 58, 162, 100], fill=piel_l)
    d.chord([134, 46, 186, 92], 180, 360, fill=(46, 32, 26)); d.rectangle([134, 66, 140, 84], fill=(46, 32, 26)); d.rectangle([180, 66, 186, 82], fill=(46, 32, 26))
    for x in range(140, 182, 3): d.line([(x, 60 + (x * 7) % 5), (x + 2, 70)], fill=(60, 42, 32))
    for (ex) in (148, 168):
        d.rectangle([ex - 5, 78, ex + 5, 79], fill=(70, 50, 40)); d.rectangle([ex - 4, 82, ex + 4, 85], fill=(250, 250, 250)); d.rectangle([ex - 2, 82, ex + 1, 85], fill=(60, 70, 80)); d.point((ex - 1, 82), fill=(255, 255, 255))
        d.line([(ex - 4, 87), (ex + 4, 87)], fill=piel_s)
    d.line([(158, 84), (156, 96)], fill=piel_s); d.line([(156, 96), (160, 97)], fill=piel_s)
    d.line([(151, 103), (167, 103)], fill=(150, 90, 80)); d.line([(153, 104), (165, 104)], fill=(190, 120, 104))
    trama(d, (142, 96, 180, 112), (170, 132, 110, 255), 0.25)
    d.arc([136, 56, 184, 114], 120, 240, fill=(140, 210, 240))
    guardar(b, "recuerdo3_b.png")
    c, d = lienzo()
    d.rectangle([0, 168, W, 180], fill=(18, 18, 24)); d.rectangle([228, 150, 236, 172], fill=(30, 30, 36)); d.ellipse([224, 140, 240, 154], fill=(40, 40, 48))
    guardar(c, "recuerdo3_c.png")

laboratorio(); cocina(); mensaje()
