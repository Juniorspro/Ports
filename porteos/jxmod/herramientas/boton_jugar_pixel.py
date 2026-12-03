#!/usr/bin/env python3
"""Botón «JUGAR» en pixel art (propio), estilo Frutiger Aero: píldora de vidrio aqua con brillo, burbujas que suben,
un destello que la cruza y una estrellita. Sale una tira de N cuadros (cada uno W×H píxeles) para animar en el HUD.
Uso: boton_jugar_pixel.py salida.png [escala_de_vista_previa]"""
import sys, math
from PIL import Image

W, H, N = 100, 34, 12
CONT = (16, 40, 86, 255)        # contorno grueso azul noche (como el menú navideño)
ARR, MED, ABA = (150, 246, 255), (52, 196, 240), (18, 120, 200)
VERDE_A, VERDE_B = (170, 255, 140), (60, 190, 80)
BLANCO = (255, 255, 255, 255)

# letras 5×7 propias
G = {
 "J": ["..###", "....#", "....#", "....#", "#...#", "#...#", ".###."],
 "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
 "G": [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
 "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
 "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
}

def dentro(x, y, r=H / 2):
    """la píldora: rectángulo con puntas redondas (radio H/2), 1 px de margen"""
    cx = min(max(x + 0.5, r), W - r); cy = H / 2
    return (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= (r - 1) ** 2

def mezcla(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def cuadro(f):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); px = im.load()
    fase = f / N
    for y in range(H):
        for x in range(W):
            if not dentro(x, y): continue
            # degradé en bandas con tramado de damero (pixel art)
            t = y / (H - 1); tt = t * 3.0; k = int(tt); fr = tt - k
            cols = [ARR, MED, ABA, ABA]
            c = cols[k] if fr < 0.5 or (x + y) % 2 else cols[k + 1]
            if fr > 0.8: c = cols[k + 1]
            # un toque de verde abajo (pasto aero)
            if y >= H - 7 and ((x + y) % 2 == 0 or y >= H - 5): c = mezcla(c, VERDE_B, 0.55 if y >= H - 5 else 0.3)
            px[x, y] = c + (255,)
    # contorno de 2 px
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 0:
                cerca = any(0 <= x + dx < W and 0 <= y + dy < H and px[x + dx, y + dy][3] == 255 and px[x + dx, y + dy] != CONT
                            for dx in (-2, -1, 0, 1, 2) for dy in (-2, -1, 0, 1, 2) if abs(dx) + abs(dy) <= 2)
                if cerca: px[x, y] = CONT
    # el brillo de vidrio: media píldora de arriba, más clara (sin el contorno)
    for y in range(3, H // 2 - 1):
        for x in range(6, W - 6):
            if dentro(x, y + 2, H / 2 - 3) and px[x, y][3] == 255 and px[x, y] != CONT:
                a = 0.75 - (y - 3) / (H / 2) * 0.6
                if (x + y) % 2 == 0 or a > 0.5: px[x, y] = mezcla(px[x, y], (255, 255, 255), a) + (255,)
    # burbujas que suben (cada una con su ritmo)
    for i in range(7):
        bx = 14 + i * 10 + (3 if i % 2 else 0)
        by = (H - 4) - ((fase * (1 + i % 3) + i * 0.37) % 1.0) * (H - 6)
        r = 1 if i % 3 else 2
        for y in range(int(by) - r, int(by) + r + 1):
            for x in range(bx - r, bx + r + 1):
                d = (x - bx) ** 2 + (y - by) ** 2
                if 0 <= x < W and 0 <= y < H and px[x, y][3] == 255 and px[x, y] != CONT and d <= (r + 0.4) ** 2:
                    px[x, y] = mezcla(px[x, y], (255, 255, 255), 0.85 if d >= (r - 0.6) ** 2 else 0.25) + (255,)
    # el destello en diagonal que cruza (dos rayas)
    sx = -20 + fase * (W + 40)
    for y in range(H):
        for x in range(W):
            if px[x, y][3] == 255 and px[x, y] != CONT:
                u = x - sx + y * 0.6
                if 0 <= u < 4 or 6 <= u < 7: px[x, y] = mezcla(px[x, y], (255, 255, 255), 0.7) + (255,)
    # el círculo con el triángulo de «play», a la izquierda
    cx, cy, rr = 15, H // 2, 9
    for y in range(H):
        for x in range(W):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if d <= rr: px[x, y] = CONT if d > rr - 1.6 else (mezcla(VERDE_A, VERDE_B, (y - (cy - rr)) / (2 * rr)) + (255,))
    for y in range(cy - 5, cy + 6):
        for x in range(cx - 3, cx + 6):
            if abs(y + 0.5 - cy) <= (x - (cx - 3)) * -0.62 + 5.6 and x >= cx - 3: px[x, y] = BLANCO
    # las letras JUGAR (2×: 10×14), con sombra y contorno, rebotando de a una
    x0 = 33
    for k, ch in enumerate("JUGAR"):
        dy = -1 if (f // 2) % 5 == k else 0
        for gy, fila in enumerate(G[ch]):
            for gx, c in enumerate(fila):
                if c != "#": continue
                for sy in range(2):
                    for sx2 in range(2):
                        X, Y = x0 + k * 12 + gx * 2 + sx2, 10 + gy * 2 + sy + dy
                        for ox, oy in ((1, 1), (2, 2), (-1, 0), (1, 0), (0, -1), (0, 1)):
                            if 0 <= X + ox < W and 0 <= Y + oy < H and px[X + ox, Y + oy] != BLANCO: px[X + ox, Y + oy] = CONT
        for gy, fila in enumerate(G[ch]):
            for gx, c in enumerate(fila):
                if c == "#":
                    for sy in range(2):
                        for sx2 in range(2): px[x0 + k * 12 + gx * 2 + sx2, 10 + gy * 2 + sy + dy] = BLANCO
    # nieve arriba (es el lobby navideño): una capa blanca despareja con su sombra celeste
    for x in range(8, W - 8):
        g = 2 + int(1.6 * (math.sin(x * 0.55) + math.sin(x * 0.23 + 1.0)) / 2 + 1.0)
        if x % 13 == 5: g += 2
        ytop = next((y for y in range(H) if px[x, y][3] == 255), None)
        if ytop is None: continue
        for y in range(ytop, ytop + g + 1):
            if px[x, y][3] == 255: px[x, y] = (205, 235, 255, 255) if y == ytop + g else BLANCO
        if ytop > 0: px[x, ytop - 1] = CONT
    # la estrellita que titila arriba a la derecha
    s = [0, 1, 2, 1, 0, 0][f % 6]
    if s:
        ex, ey = W - 12, 4
        for d in range(-s - 1, s + 2):
            for (X, Y) in ((ex + d, ey), (ex, ey + d)):
                if 0 <= X < W and 0 <= Y < H: px[X, Y] = BLANCO if abs(d) <= s else (255, 250, 170, 255)
    return im

sal = sys.argv[1]
if sal.endswith("_atlas.png"):
    # para el juego: los cuadros agrandados ×4 al píxel (sin suavizar) en una grilla de 3 × 4 (1200 × 544, entra en 1280)
    E, C = 4, 3; at = Image.new("RGBA", (W * E * C, H * E * ((N + C - 1) // C)), (0, 0, 0, 0))
    for f in range(N): at.paste(cuadro(f).resize((W * E, H * E), Image.NEAREST), ((f % C) * W * E, (f // C) * H * E))
    at.save(sal, optimize=True); print(f"atlas {at.size} → {sal}"); sys.exit(0)
tira = Image.new("RGBA", (W * N, H))
for f in range(N): tira.paste(cuadro(f), (f * W, 0))
tira.save(sal)
if len(sys.argv) > 2:
    e = int(sys.argv[2]); fondo = Image.new("RGBA", (W * e * 4 + 30, (H * e + 10) * 3 + 10), (120, 170, 220, 255))
    for f in range(N):
        c = cuadro(f).resize((W * e, H * e), Image.NEAREST); fondo.alpha_composite(c, (10 + (f % 4) * (W * e + 5), 10 + (f // 4) * (H * e + 10)))
    fondo.save(sal.replace(".png", "_vista.png"))
print(f"{N} cuadros de {W}x{H} → {sal}")
