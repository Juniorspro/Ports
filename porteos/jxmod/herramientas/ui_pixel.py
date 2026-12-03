#!/usr/bin/env python3
"""Las piezas del menú navideño en pixel art (propias), estilo Frutiger Aero: vidrio aqua en bandas con brillo, borde azul
noche, nieve y acebo de píxeles. Mismo armado que las de activos/navidad_ui (se estiran por partes): cada una se dibuja
chica y se agranda ×4 al píxel. También la tira animada del botón JUGAR (ancha, como las barras de la lista).
Uso: ui_pixel.py CARPETA_SALIDA [--vista archivo.png]"""
import sys, math, os
from PIL import Image

E = 4
NOCHE = (16, 40, 86, 255); BL = (255, 255, 255, 255)
AQUA = [(170, 248, 255), (96, 222, 250), (40, 176, 236), (20, 128, 206)]
ORO = [(255, 246, 170), (255, 214, 90), (240, 166, 40), (196, 112, 24)]
HIELO = [(236, 250, 255), (214, 240, 255), (190, 226, 250), (170, 210, 244)]
VERDE = [(120, 220, 110), (52, 160, 70), (24, 104, 52)]
ROJO = [(255, 90, 90), (210, 30, 40), (130, 10, 20)]
DORADO = [(255, 236, 140), (240, 190, 60), (170, 116, 20)]

def lienzo(w, h): return Image.new("RGBA", (w, h), (0, 0, 0, 0))
def grande(im): return im.resize((im.size[0] * E, im.size[1] * E), Image.NEAREST)
def mezcla(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (255,)

def pildora(im, x0, y0, w, h, r, cols, alfa=255, brillo=True, contorno=2):
    """una píldora de vidrio en bandas (sin tramado en el medio: se estira sin rayas)"""
    px = im.load()
    def dentro(x, y, rr):
        cx = min(max(x + 0.5, x0 + rr), x0 + w - rr); cy = min(max(y + 0.5, y0 + rr), y0 + h - rr)
        return (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rr * rr
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            if not dentro(x, y, r): continue
            if not dentro(x, y, r - contorno) or not (x0 + contorno <= x < x0 + w - contorno and y0 + contorno <= y < y0 + h - contorno):
                px[x, y] = NOCHE; continue
            t = (y - y0 - contorno) / max(1, h - 2 * contorno - 1); k = min(int(t * len(cols)), len(cols) - 1)
            c = cols[k] + (alfa,)
            if brillo and t < 0.42 and dentro(x, y, r - contorno - 1) and x0 + contorno + 2 <= x < x0 + w - contorno - 2:
                c = mezcla(c, (255, 255, 255), 0.55 if t < 0.22 else 0.3)[:3] + (alfa,)
            px[x, y] = c
    return px

def nieve(im, x0, x1, ytop_de):
    px = im.load()
    for x in range(x0, x1):
        g = 1 + (1 if math.sin(x * 0.9) > 0.2 else 0) + (1 if x % 7 == 3 else 0)
        yt = ytop_de(x)
        if yt is None: continue
        for y in range(yt, yt + g + 1):
            if px[x, y][3] > 0: px[x, y] = (205, 235, 255, 255) if y == yt + g else BL
        if yt > 0: px[x, yt - 1] = NOCHE

def acebo(im, cx, cy):
    """dos hojas de acebo con tres bolitas rojas y una campanita dorada (de píxeles)"""
    px = im.load()
    hoja = ["..##....", ".####...", "######..", ".######.", "..######", "...####.", "....##.."]
    for k, (ox, sx) in enumerate(((-7, 1), (1, -1))):
        for y, f in enumerate(hoja):
            for x, c in enumerate(f):
                if c == "#":
                    X = cx + ox + (x if sx > 0 else 7 - x); Y = cy - 5 + y
                    if 0 <= X < im.size[0] and 0 <= Y < im.size[1]: px[X, Y] = VERDE[1] + (255,) if (x + y) % 3 else VERDE[2] + (255,)
    for (bx, by) in ((cx - 1, cy - 1), (cx + 1, cy - 2), (cx, cy + 1)):
        if 0 <= bx < im.size[0] and 0 <= by < im.size[1]: px[bx, by] = ROJO[1] + (255,)
    # la campanita abajo
    for y, f in enumerate([".#.", "###", "###", "#####"[:3]]):
        for x, c in enumerate(f):
            X, Y = cx - 1 + x, cy + 2 + y
            if c == "#" and 0 <= X < im.size[0] and 0 <= Y < im.size[1]: px[X, Y] = DORADO[1] + (255,) if x < 2 else DORADO[2] + (255,)

def barra(cols, nombre):
    # 180 × 18: el cuerpo ocupa las filas 0..16 (y1 = 16/18); la punta derecha (36 px) lleva el acebo colgando
    im = lienzo(180, 18); pildora(im, 0, 0, 177, 16, 8, cols)
    px = im.load()
    # (la nieve: despareja sólo en la punta izquierda —lo del medio se estira— y una franja pareja arriba)
    for x in range(3, 174):
        yt = next((y for y in range(16) if px[x, y][3] > 0 and px[x, y] != NOCHE), None)
        if yt is None: continue
        g = (2 + (x % 3 == 0)) if x < 12 else 1
        for y in range(yt, yt + g): px[x, y] = BL
        px[x, yt + g] = (205, 235, 255, 255)
    acebo(im, 166, 9)
    return im

def chico():
    im = lienzo(46, 14); pildora(im, 0, 0, 46, 14, 7, HIELO, alfa=235); return im

def burbuja():
    im = lienzo(40, 40); px = im.load(); c, r = 20.0, 19.0
    for y in range(40):
        for x in range(40):
            d = math.hypot(x + 0.5 - c, y + 0.5 - c)
            if d > r: continue
            if d > r - 1.5: px[x, y] = (220, 248, 255, 255)
            elif d > r - 3: px[x, y] = (150, 220, 250, 200)
            else:
                t = (y / 40.0); px[x, y] = mezcla((220, 246, 255), (140, 205, 245), t)[:3] + (110,)
    # el brillo arriba a la izquierda y la chispa
    for a in range(200, 290, 3):
        rad = math.radians(a); x, y = int(c + math.cos(rad) * (r - 5)), int(c + math.sin(rad) * (r - 5))
        px[x, y] = BL; px[x + 1, y] = BL
    for (x, y) in ((28, 27), (29, 26), (27, 28), (29, 28), (27, 26)): px[x, y] = (255, 255, 255, 230)
    return im

def panel():
    # 197 × 42: el vidrio ocupa x 4..197, filas 0..34; abajo a la izquierda el acebo y los carámbanos en las puntas
    im = lienzo(197, 42); pildora(im, 4, 0, 193, 34, 5, HIELO, alfa=228, brillo=False)
    px = im.load()
    for x in range(6, 194):
        if px[x, 2][3] > 0 and px[x, 2] != NOCHE: px[x, 2] = BL; px[x, 3] = mezcla(HIELO[0], (255, 255, 255), 0.5)
    for x in list(range(8, 34, 5)) + list(range(186, 195, 4)):
        for y in range(34, 34 + 2 + (x * 7) % 5):
            if y < 42: px[x, y] = (200, 236, 255, 255) if y < 37 else (230, 248, 255, 255)
    acebo(im, 14, 30)
    return im

def mono():
    # el moño rojo con la campana y ramitas de pino (44 × 24)
    im = lienzo(44, 24); px = im.load()
    for x in range(44):
        for y in range(9, 15):
            if abs(x - 22) > 4 and (x + y) % 2 == 0 and abs(y - 12) <= 2 - abs(x - 22) // 12: px[x, y] = VERDE[2 if x % 3 else 1] + (255,)
    for s in (-1, 1):
        for y in range(4, 16):
            for x in range(4, 16):
                if (x - 4) ** 2 / 120 + (y - 10) ** 2 / 30 <= 1: px[22 + s * x, y] = ROJO[1] + (255,) if y < 12 else ROJO[2] + (255,)
    for y in range(8, 14):
        for x in range(19, 26): px[x, y] = ROJO[0] + (255,)
    for y in range(14, 22):
        for x in range(22 - (y - 13) // 2 - 1, 23 + (y - 13) // 2 + 1): px[x, y] = DORADO[1] + (255,) if x < 22 else DORADO[2] + (255,)
    px[22, 22] = DORADO[2] + (255,)
    return im

G = {"J": ["..###", "....#", "....#", "....#", "#...#", "#...#", ".###."], "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
     "G": [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"], "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
     "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"]}

def jugar(f, N=12):
    """el JUGAR ancho (180 × 26) como las barras: dorado aqua, burbujas, brillo que cruza, letras que rebotan"""
    W, H = 180, 26; im = lienzo(W, H); px = pildora(im, 0, 0, W, H - 2, 12, [(150, 250, 255), (70, 214, 250), (30, 160, 230), (40, 170, 120)])
    fase = f / N
    for i in range(10):
        bx = 34 + i * 13; by = (H - 6) - ((fase * (1 + i % 3) + i * 0.37) % 1.0) * (H - 10)
        for (dx, dy) in ((0, -1), (-1, 0), (1, 0), (0, 1)):
            X, Y = bx + dx, int(by) + dy
            if px[X, Y][3] > 0 and px[X, Y] != NOCHE: px[X, Y] = mezcla(px[X, Y][:3], (255, 255, 255), 0.8)
    sx = -20 + fase * (W + 40)
    for y in range(H):
        for x in range(W):
            u = x - sx + y * 0.6
            if (0 <= u < 4 or 6 <= u < 7) and px[x, y][3] > 0 and px[x, y] != NOCHE: px[x, y] = mezcla(px[x, y][:3], (255, 255, 255), 0.7)
    nieve(im, 14, W - 14, lambda x: next((y for y in range(H) if px[x, y][3] > 0 and px[x, y] != NOCHE), None))
    cx, cy, rr = 15, 12, 9
    for y in range(H):
        for x in range(32):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if d <= rr: px[x, y] = NOCHE if d > rr - 1.6 else mezcla((170, 255, 140), (60, 190, 80), (y - (cy - rr)) / (2 * rr))
    for y in range(cy - 5, cy + 6):
        for x in range(cx - 3, cx + 6):
            if abs(y + 0.5 - cy) <= (x - (cx - 3)) * -0.62 + 5.6: px[x, y] = BL
    x0 = (W - 5 * 12) // 2 + 6
    for pasada in (0, 1):
        for k, ch in enumerate("JUGAR"):
            dy = -1 if (f // 2) % 5 == k else 0
            for gy, fila in enumerate(G[ch]):
                for gx, c in enumerate(fila):
                    if c != "#": continue
                    for sy in range(2):
                        for sx2 in range(2):
                            X, Y = x0 + k * 12 + gx * 2 + sx2, 5 + gy * 2 + sy + dy
                            if pasada == 0:
                                for ox, oy in ((1, 1), (2, 2), (-1, 0), (1, 0), (0, -1), (0, 1)):
                                    if px[X + ox, Y + oy] != BL: px[X + ox, Y + oy] = NOCHE
                            else: px[X, Y] = BL
    s = [0, 1, 2, 1, 0, 0][f % 6]
    if s:
        for d in range(-s - 1, s + 2):
            for (X, Y) in ((W - 22 + d, 4), (W - 22, 4 + d)): px[X, Y] = BL if abs(d) <= s else (255, 250, 170, 255)
    acebo(im, W - 9, 15)
    return im

sal = sys.argv[1]; os.makedirs(sal, exist_ok=True)
piezas = {"boton": barra(AQUA, "boton"), "oro": barra(ORO, "oro"), "chico": chico(), "burbuja": burbuja(), "panel": panel(), "mono": mono()}
for n, im in piezas.items(): grande(im).save(os.path.join(sal, f"{n}_px.png"), optimize=True)
tira = lienzo(180 * E, 26 * E * 12)
for f in range(12): tira.paste(grande(jugar(f)), (0, f * 26 * E))
tira.save(os.path.join(sal, "jugar_pixel_atlas.png"), optimize=True)
if "--vista" in sys.argv:
    v = sys.argv[sys.argv.index("--vista") + 1]; fondo = Image.new("RGBA", (800, 640), (90, 140, 200, 255)); y = 8
    for n in ("boton", "oro", "chico", "burbuja", "panel", "mono"):
        im = grande(piezas[n]); fondo.alpha_composite(im, (8, y)); y += im.size[1] + 8
    fondo.alpha_composite(grande(jugar(3)), (200, 210)); fondo.save(v)
print("listo:", sorted(os.listdir(sal)))
