#!/usr/bin/env python3
"""Pixel amigos: personajitos propios que andan por la barra de tareas del inicio (pixel art, 18x18, 6 cuadros por acción).

Cuatro personajes (un duende de gorro, un muñeco de nieve, un pinito y un robot burbuja aqua) y 36 acciones: caminar,
correr, construir, regalar, pescar, patinar, tirar bolas de nieve, aparecer en una burbuja, etc.

Uso: python3 herramientas/pixel_amigos.py <carpeta> [--vista archivo.png]
Sale amigos_px.png (todo x2): el cuadro n = (acción * 4 + personaje) * 6 + cuadro, de a 32 por fila.
El orden de ACCIONES es el de `aero::dibujo::amigos` (dibujo.rs): si se cambia uno, cambiar el otro.
"""
import math, sys
from PIL import Image

S, NF, ESC, COLS = 18, 6, 2, 32
CONT = (24, 32, 72, 255)
def C(r, g, b, a=255): return (r, g, b, a)
def osc(c, k): return (int(c[0] * k), int(c[1] * k), int(c[2] * k), 255)
BLANCO, ROJO, AMAR, MARRON, GRIS, AQUA = C(255, 255, 255), C(230, 52, 60), C(255, 214, 40), C(140, 92, 50), C(150, 160, 176), C(90, 214, 240)

PJ = [
    dict(piel=C(255, 212, 168), ropa=C(44, 162, 92), pierna=C(52, 70, 140), pie=C(70, 44, 30), gorro=C(220, 36, 48), extra=BLANCO),
    dict(piel=C(244, 250, 255), ropa=C(236, 246, 255), pierna=C(222, 236, 250), pie=C(190, 206, 228), gorro=C(54, 132, 230), extra=C(255, 140, 30)),
    dict(piel=C(70, 176, 86), ropa=C(44, 146, 72), pierna=C(128, 84, 44), pie=C(96, 60, 30), gorro=AMAR, extra=ROJO),
    dict(piel=C(118, 218, 246), ropa=C(196, 210, 226), pierna=C(150, 166, 190), pie=C(110, 124, 150), gorro=C(90, 230, 170), extra=BLANCO),
]


class L:
    def __init__(s):
        s.im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); s.px = s.im.load()

    def p(s, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < S and 0 <= y < S: s.px[x, y] = c

    def linea(s, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(n + 1): t = i / n; s.p(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, c)

    def rect(s, x0, y0, x1, y1, c):
        for y in range(int(round(y0)), int(round(y1)) + 1):
            for x in range(int(round(x0)), int(round(x1)) + 1): s.p(x, y, c)

    def disco(s, cx, cy, r, c):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r + 0.3: s.p(x, y, c)

    def aro(s, cx, cy, r, c):
        for i in range(64): a = i / 64 * 2 * math.pi; s.p(cx + r * math.cos(a), cy + r * math.sin(a), c)


def brazo(l, sx, sy, a, col, mano):
    r = math.radians(a); ex, ey = sx + 3.6 * math.sin(r), sy + 3.6 * math.cos(r)
    l.linea(sx, sy, ex, ey, col); l.p(ex, ey, mano); return (round(ex), round(ey))


def figura(l, i, P):
    """el personaje mirando a la derecha; devuelve las manos (adelante, atrás) y el centro"""
    pj = PJ[i]; cx = 8 + P.get("dx", 0); dy = P.get("dy", 0); hip = 14 + dy
    pa, ph = P.get("piernas", "parado"), P.get("fase", 0.0)
    if pa == "camina": a = round(1.6 * math.sin(ph)); pies = [(cx - a, 17), (cx + a, 17)]
    elif pa == "corre": a = round(2.6 * math.sin(ph)); pies = [(cx - a, 17 - (a < 0)), (cx + a, 17 - (a > 0))]
    elif pa == "sentado": pies = [(cx + 3, hip), (cx + 4, hip)]
    elif pa == "salto": pies = [(cx - 2, hip + 2), (cx + 1, hip + 3)]
    elif pa == "patada": pies = [(cx - 1, 17), (cx + 4, hip + 1)]
    else: pies = [(cx - 1, 17), (cx + 1, 17)]
    for k, (fx, fy) in enumerate(pies):
        col = osc(pj["pierna"], 0.78) if k == 0 else pj["pierna"]
        l.linea(cx, hip, fx, fy - (pa != "sentado"), col); l.p(fx, fy, pj["pie"])
    mB = brazo(l, cx - 1, 10 + dy, P.get("aB", -12), osc(pj["ropa"], 0.75), osc(pj["piel"] if i == 0 else pj["ropa"], 0.8))
    # el cuerpo y la cabeza
    if i == 0:
        l.rect(cx - 2, 10 + dy, cx + 2, 13 + dy, pj["ropa"]); l.rect(cx - 2, 13 + dy, cx + 2, 13 + dy, osc(pj["ropa"], 0.7)); l.p(cx + 1, 11 + dy, AMAR)
        l.rect(cx - 1, 5 + dy, cx + 1, 5 + dy, pj["piel"]); l.rect(cx - 2, 6 + dy, cx + 2, 8 + dy, pj["piel"]); l.rect(cx - 1, 9 + dy, cx + 1, 9 + dy, pj["piel"])
        l.rect(cx - 2, 4 + dy, cx + 2, 4 + dy, pj["extra"]); l.rect(cx - 2, 3 + dy, cx + 1, 3 + dy, pj["gorro"]); l.rect(cx - 3, 2 + dy, cx - 1, 2 + dy, pj["gorro"]); l.p(cx - 4, 3 + dy, pj["extra"])
        ojos, boca = (cx, cx + 2, 6 + dy), (cx + 1, 8 + dy)
    elif i == 1:
        l.disco(cx, 12.3 + dy, 2.8, pj["ropa"]); l.p(cx + 1, 11 + dy, CONT); l.p(cx + 1, 13 + dy, CONT)
        l.disco(cx, 6.8 + dy, 2.4, pj["piel"]); l.rect(cx - 1, 3 + dy, cx + 1, 3 + dy, pj["gorro"]); l.rect(cx - 2, 4 + dy, cx + 2, 4 + dy, pj["gorro"]); l.p(cx, 2 + dy, BLANCO)
        l.p(cx + 3, 7 + dy, pj["extra"]); l.p(cx + 4, 7 + dy, pj["extra"])
        l.rect(cx - 2, 9 + dy, cx + 2, 9 + dy, pj["gorro"]); l.p(cx - 2, 10 + dy, pj["gorro"]); l.p(cx - 3, 11 + dy, pj["gorro"])
        ojos, boca = (cx, cx + 2, 5 + dy), (cx + 1, 8 + dy)
    elif i == 2:
        for y in range(3, 14):
            hw = round((y - 3) * 0.42); c = pj["ropa"] if (y % 3) else osc(pj["ropa"], 0.72)
            l.rect(cx - hw, y + dy, cx + hw, y + dy, c); l.p(cx + hw, y + dy, pj["piel"]) if y % 3 else None
        for x, y in [(cx - 2, 11), (cx + 3, 12), (cx - 1, 5)]: l.p(x, y + dy, pj["extra"])
        l.p(cx + 2, 9 + dy, AQUA)
        for x, y in [(cx, 2), (cx - 1, 2), (cx + 1, 2), (cx, 1), (cx, 3)]: l.p(x, y + dy, pj["gorro"])
        ojos, boca = (cx, cx + 2, 6 + dy), (cx + 1, 8 + dy)
    else:
        l.rect(cx - 2, 10 + dy, cx + 2, 13 + dy, pj["ropa"]); l.p(cx, 11 + dy, pj["gorro"]); l.rect(cx - 2, 13 + dy, cx + 2, 13 + dy, osc(pj["ropa"], 0.72))
        l.p(cx, 3 + dy, GRIS); l.p(cx, 2 + dy, pj["gorro"])
        l.disco(cx, 6.6 + dy, 2.8, pj["piel"]); l.aro(cx, 6.6 + dy, 2.9, osc(pj["piel"], 0.7)); l.p(cx - 1, 5 + dy, BLANCO); l.p(cx - 2, 6 + dy, BLANCO)
        ojos, boca = (cx, cx + 2, 6 + dy), (cx + 1, 8 + dy)
    ox = -2 if P.get("ojos") == "atras" else 0
    for x in ojos[:2]:
        o = P.get("ojos", "abiertos")
        if o == "cerrados": l.p(x + ox, ojos[2] + 1, CONT)
        elif o == "felices": l.p(x + ox, ojos[2], CONT)
        else: l.p(x + ox, ojos[2], CONT); l.p(x + ox, ojos[2] + 1, CONT)
    if P.get("boca"): l.p(boca[0], boca[1], C(200, 60, 80) if i != 2 else CONT); l.p(boca[0] + 1, boca[1], C(200, 60, 80) if P["boca"] == "sonrisa" and i != 2 else (0, 0, 0, 0)) if P["boca"] == "sonrisa" else None
    mF = brazo(l, cx + 1, 10 + dy, P.get("aF", 12), pj["ropa"], pj["piel"] if i == 0 else pj["ropa"])
    return mF, mB, cx, dy


def chispas(l, cx, cy, f, col=AMAR):
    for k in range(4):
        a = k * math.pi / 2 + f * 0.5; r = 2 + f % 3
        l.p(cx + r * math.cos(a), cy + r * math.sin(a), col)


TAU = 2 * math.pi
def s_(f): return math.sin(TAU * f / NF)


# —— las acciones: cada una dibuja el cuadro f y devuelve (giro, efectos sin contorno) ——
def caminar(l, i, f): figura(l, i, dict(piernas="camina", fase=TAU * f / NF, aF=25 * s_(f), aB=-25 * s_(f), dy=-(f % 3 == 1))); return 0, None
def correr(l, i, f): figura(l, i, dict(piernas="corre", fase=TAU * f / NF, aF=60 * s_(f) + 20, aB=-60 * s_(f) + 20, dy=-(f % 3 == 1))); return 8, None
def saltar(l, i, f):
    dy = [1, -3, -5, -5, -3, 1][f]; up = f in (2, 3)
    figura(l, i, dict(dy=dy, piernas="salto" if f in (0, 5) or up else "parado", aF=160 if up else 40, aB=150 if up else -40, ojos="felices" if up else "abiertos", boca="sonrisa" if up else None)); return 0, None
def saludar(l, i, f): figura(l, i, dict(aF=150 + 25 * s_(f), ojos="felices", boca="sonrisa")); return 0, None
def sentarse(l, i, f): figura(l, i, dict(dy=3, piernas="sentado", aF=60, aB=40, ojos="cerrados" if f == 4 else "abiertos")); return 0, None
def dormir(l, i, f):
    figura(l, i, dict(dy=3 + (f % 3 == 2), piernas="sentado", aF=40, aB=30, ojos="cerrados"))
    def fx(l):
        for k in range(2):
            t = (f + k * 3) % NF; x, y = 12 + t // 2, 6 - t
            l.rect(x, y, x + 2, y, BLANCO); l.p(x + 1, y + 1, BLANCO); l.rect(x, y + 2, x + 2, y + 2, BLANCO)
    return 0, fx
def martillar(l, i, f):
    a = [160, 130, 80, 55, 100, 140][f]; mF, _, cx, dy = figura(l, i, dict(aF=a, aB=20))
    r = math.radians(a + 90); hx, hy = mF[0] + 2 * math.sin(math.radians(a)), mF[1] + 2 * math.cos(math.radians(a))
    l.linea(mF[0], mF[1], hx, hy, MARRON); l.rect(hx - 1 * math.cos(r), hy, hx + 1, hy + 1, GRIS)
    l.rect(13, 15, 17, 17, MARRON); l.rect(13, 15, 17, 15, osc(MARRON, 1.25))
    return 0, (lambda l: chispas(l, 14, 14, f)) if f == 3 else None
def cargar_caja(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(piernas="camina", fase=TAU * f / NF, aF=85, aB=80, dy=-(f % 3 == 1)))
    l.rect(cx + 2, 8 + dy, cx + 6, 12 + dy, MARRON); l.rect(cx + 2, 10 + dy, cx + 6, 10 + dy, osc(MARRON, 0.7)); return 0, None
def empujar_bola(l, i, f):
    _, _, cx, dy = figura(l, i, dict(piernas="camina", fase=TAU * f / NF, aF=85, aB=75, dx=-2))
    l.disco(13, 14.2, 3.0, BLANCO); a = TAU * f / NF; l.p(13 + 2 * math.cos(a), 14 + 2 * math.sin(a), C(200, 214, 236)); return 6, None
def tirar_bola(l, i, f):
    a = [-60, -90, 110, 60, 20, 10][f]; mF, _, cx, dy = figura(l, i, dict(aF=a, aB=30, boca="sonrisa" if f > 2 else None))
    if f < 2: l.disco(mF[0], mF[1], 1.1, BLANCO); return 0, None
    if f < 5: x = [0, 0, 12, 15, 17][f]; l.disco(x, [0, 0, 8, 7, 8][f], 1.1, BLANCO)
    return 0, None
def bailar(l, i, f):
    up = f % 2 == 1; figura(l, i, dict(dx=[-1, 0, 1, 0, -1, 0][f], piernas="camina", fase=TAU * f / NF, aF=160 if up else 30, aB=30 if up else 160, ojos="felices", boca="sonrisa")); return 0, None
def caerse(l, i, f):
    g = [12, 40, 80, 90, 90, 30][f]; figura(l, i, dict(ojos="cerrados" if f in (2, 3, 4) else "abiertos", aF=120, aB=-60, dy=[0, 0, 2, 3, 3, 2][f]))
    return -g, (lambda l: chispas(l, 4, 6, f)) if f in (3, 4) else None
def mirar(l, i, f): figura(l, i, dict(aF=140 if f in (0, 1, 4, 5) else 15, ojos="atras" if f in (2, 3) else "abiertos")); return 0, None
def estornudar(l, i, f):
    figura(l, i, dict(ojos="cerrados" if f in (1, 2, 3) else "abiertos", boca="o" if f in (1, 2, 3) else None, aF=30, aB=-20))
    def fx(l):
        for k in range(4): l.p(13 + k, 6 + (k % 2), C(200, 236, 255))
    return [0, -8, -12, 12, 4, 0][f], fx if f == 3 else None
def comer(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(aF=150 if f % 3 else 120, aB=-10, boca="o" if f % 3 == 0 else None))
    l.disco(mF[0] + 1, mF[1], 1.0, C(196, 132, 70)); l.p(mF[0] + 1, mF[1], C(90, 50, 30))
    return 0, (lambda l: l.p(cx + 3, 13, C(196, 132, 70))) if f in (2, 5) else None
def leer(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dy=3, piernas="sentado", aF=70, aB=75))
    l.rect(mF[0], mF[1] - 2, mF[0] + 3, mF[1], BLANCO); l.rect(mF[0], mF[1] + 1, mF[0] + 3, mF[1] + 1, C(60, 110, 220))
    l.p(mF[0] + 1 + (f == 3), mF[1] - 1, CONT); return 0, None
def pescar(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dy=3, piernas="sentado", aF=110, aB=90))
    tx, ty = mF[0] + 5, mF[1] - 5; l.linea(mF[0], mF[1], tx, ty, MARRON)
    def fx(l):
        yb = 16 + (f % 2); l.linea(tx, ty + 1, tx, yb - 1, C(220, 230, 240)); l.p(tx, yb, ROJO)
        if f == 4:
            for x, y in [(15, 12), (16, 11), (17, 12)]: l.p(x, y, C(150, 200, 230))
    return 0, fx
def patinar(l, i, f):
    _, _, cx, dy = figura(l, i, dict(piernas="camina", fase=TAU * f / NF / 2, aF=80, aB=-80))
    return 0, (lambda l: l.linea(cx - 3, 17, cx + 4, 17, GRIS))
def trineo(l, i, f):
    _, _, cx, dy = figura(l, i, dict(dy=2, piernas="sentado", aF=70, aB=40, ojos="felices", boca="sonrisa"))
    l.rect(cx - 4, 16, cx + 5, 16, ROJO); l.rect(cx - 4, 17, cx + 5, 17, osc(ROJO, 0.7)); l.p(cx + 6, 16, ROJO); l.p(cx + 6, 15, ROJO)
    def fx(l):
        for k in range(3): l.p(cx - 6 - k - (f % 2), 16 - (k + f) % 3, BLANCO)
    return 0, fx
def abrir_regalo(l, i, f):
    feliz = f >= 4; figura(l, i, dict(dx=-2, aF=150 if feliz else 80, aB=140 if feliz else 60, ojos="felices" if feliz else "abiertos", boca="sonrisa" if feliz else None))
    l.rect(11, 13, 16, 17, ROJO); l.rect(13, 13, 14, 17, AMAR)
    tapa = [12, 12, 10, None, None, None][f]
    if tapa is not None: l.rect(10, tapa, 17, tapa, osc(ROJO, 1.15)); l.p(13, tapa - 1, AMAR); l.p(14, tapa - 1, AMAR)
    return 0, (lambda l: chispas(l, 13, 9, f, AMAR)) if f >= 3 else None
def colgar_adorno(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dx=-3, aF=[90, 110, 125, 125, 40, 30][f], ojos="felices" if f >= 4 else "abiertos", boca="sonrisa" if f >= 4 else None))
    for y in range(6, 17):
        hw = round((y - 6) * 0.35); l.rect(14 - hw, y, 14 + hw, y, C(40, 140, 70))
    l.p(14, 17, MARRON); l.p(14, 5, AMAR)
    if f < 4: l.p(mF[0], mF[1] + 1, ROJO)
    else: l.p(13, 12, ROJO)
    return 0, None
def campana(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(aF=130 + 20 * s_(f), aB=-15, ojos="felices", boca="sonrisa"))
    bx = mF[0] + round(s_(f)); l.rect(bx - 1, mF[1] + 1, bx + 1, mF[1] + 2, AMAR); l.p(bx, mF[1] + 3, osc(AMAR, 0.7))
    def fx(l):
        x, y = 13 + (f % 3), 5 - (f % 3); l.p(x, y, AQUA); l.p(x, y - 1, AQUA); l.p(x + 1, y - 1, AQUA)
    return 0, fx
def tambor(l, i, f):
    golpe = f % 2 == 0; mF, mB, cx, dy = figura(l, i, dict(aF=60 if golpe else 100, aB=100 if golpe else 60))
    l.rect(cx + 2, 12, cx + 6, 15, ROJO); l.rect(cx + 2, 12, cx + 6, 12, BLANCO); l.rect(cx + 2, 15, cx + 6, 15, AMAR)
    l.p(mF[0] + 1, mF[1] - 1, MARRON); l.p(mB[0] + 1, mB[1] - 1, MARRON); return 0, None
def malabares(l, i, f):
    figura(l, i, dict(aF=120 if f % 2 else 95, aB=95 if f % 2 else 120, ojos="felices"))
    def fx(l):
        for k, c in enumerate([ROJO, C(60, 200, 90), AMAR]):
            a = TAU * (f / NF + k / 3); l.disco(9 + 3.5 * math.cos(a), 3 + 2 * math.sin(a), 0.6, c)
    return 0, fx
def voltereta(l, i, f): figura(l, i, dict(aF=170, aB=170, piernas="salto", dy=-1, ojos="felices")); return -f * 60, None
def patear(l, i, f):
    figura(l, i, dict(piernas="patada" if f == 2 else "camina", fase=1.5 if f < 2 else 0, aF=-30 if f == 2 else 20, aB=40, ojos="felices" if f > 2 else "abiertos", boca="sonrisa" if f > 2 else None))
    x = [13, 12, 12, 15, 17, 19][f]; y = [16, 16, 16, 13, 11, 10][f]
    l.disco(x, y, 1.2, BLANCO); l.p(x, y, CONT); return 0, None
def foto(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(aF=140, aB=-20, ojos="felices", boca="sonrisa" if f in (2, 3) else None))
    l.rect(mF[0], mF[1] - 2, mF[0] + 1, mF[1], C(50, 56, 70))
    return 0, (lambda l: chispas(l, mF[0], mF[1] - 2, f, BLANCO)) if f == 3 else None
def cavar(l, i, f):
    a = [90, 120, 130, 100, 80, 90][f]; mF, _, cx, dy = figura(l, i, dict(dx=-2, aF=a, aB=a - 20))
    tx, ty = mF[0] + 3, min(mF[1] + 5, 16); l.linea(mF[0] - 1, mF[1] - 1, tx, ty, MARRON); l.rect(tx, ty, tx + 1, ty + 1, GRIS)
    l.rect(14, 16, 17, 17, C(110, 80, 50)); l.rect(15, 15, 16, 15, C(110, 80, 50))
    return 0, (lambda l: [l.p(15 + k, 12 - k, C(110, 80, 50)) for k in range(2)]) if f == 3 else None
def regar(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dx=-2, aF=95, aB=20))
    l.rect(mF[0], mF[1] - 1, mF[0] + 2, mF[1] + 1, C(60, 190, 120)); l.p(mF[0] + 3, mF[1] + 1, C(60, 190, 120))
    h = 1 + f // 2; l.linea(15, 17, 15, 17 - h, C(60, 170, 80)); l.p(14, 17 - h, C(90, 210, 100)); l.p(16, 17 - h, C(90, 210, 100))
    def fx(l):
        for k in range(2): l.p(mF[0] + 4, mF[1] + 2 + (f + k * 2) % 4, AQUA)
    return 0, fx
def pintar(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dx=-2, aF=90 if f % 2 else 110, aB=10))
    l.rect(12, 6, 16, 12, BLANCO); l.linea(12, 13, 11, 17, MARRON); l.linea(16, 13, 17, 17, MARRON)
    cols = [ROJO, AQUA, AMAR, C(60, 200, 90), C(200, 90, 220), ROJO]
    for k in range(f + 1): l.p(13 + k % 3, 7 + k // 2 * 2, cols[k])
    l.p(mF[0] + 1, mF[1] - 1, cols[f]); return 0, None
def bandera(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(aF=150, aB=-20, ojos="felices", boca="sonrisa"))
    px = mF[0]; l.linea(px, 1, px, mF[1] + 2, MARRON)
    for y in range(1, 5):
        for x in range(1, 6): l.p(px + x, y + round(math.sin(TAU * f / NF + x * 0.9) * 0.6), AQUA if (y + x) % 4 else BLANCO)
    return 0, None
def estirarse(l, i, f):
    up = f in (1, 2, 3); figura(l, i, dict(aF=170 if up else 20, aB=170 if up else -20, dy=-1 if up else 0, ojos="cerrados", boca="o" if f in (2, 3) else None)); return 0, None
def esconderse(l, i, f):
    figura(l, i, dict(dy=[5, 5, 2, 1, 2, 5][f], piernas="sentado", ojos="atras" if f == 2 else "abiertos", aF=20))
    def fx(l):
        l.disco(9, 17, 5.5, BLANCO); l.aro(9, 17, 5.6, C(190, 210, 236))
        for x in range(4, 15): l.p(x, 17, C(220, 232, 248))
    return 0, fx
def construir_muneco(l, i, f):
    mF, _, cx, dy = figura(l, i, dict(dx=-3, aF=80 if f % 2 else 110, aB=60, ojos="felices" if f == 5 else "abiertos", boca="sonrisa" if f == 5 else None))
    bx = 13
    if f >= 0: l.disco(bx, 15.6, 1.2 + min(f, 1) * 0.8, BLANCO)
    if f >= 2: l.disco(bx, 12.2, 1.5, BLANCO)
    if f >= 3: l.disco(bx, 9.6, 1.2, BLANCO)
    if f >= 4: l.p(bx, 9, CONT); l.p(bx + 1, 10, C(255, 140, 30))
    if f >= 5: l.rect(bx - 1, 7, bx + 1, 7, CONT); l.p(bx, 6, CONT)
    return 0, None
def aparecer(l, i, f):
    if f >= 2: figura(l, i, dict(aF=150 if f >= 4 else 20, ojos="felices" if f >= 3 else "abiertos", boca="sonrisa" if f >= 4 else None))
    def fx(l):
        if f < 3: r = [2, 5, 8][f]; l.aro(9, 17 - r, r, AQUA); l.p(9 - r * 0.5, 17 - r * 1.5, BLANCO)
        else: chispas(l, 9, 9, f, AQUA)
    return 0, fx
def irse(l, i, f):
    if f < 3: figura(l, i, dict(aF=150 + 20 * s_(f), dy=-[0, 0, 2][f], ojos="felices"))
    def fx(l):
        if f == 0: return
        if f < 5: r = [0, 8, 8, 6, 3][f]; cy = [0, 9, 7, 4, 2][f]; l.aro(9, cy, r, AQUA); l.p(9 - r * 0.5, cy - r * 0.5, BLANCO)
        else: chispas(l, 9, 3, f, AQUA)
    return 0, fx

ACCIONES = [caminar, correr, saltar, saludar, sentarse, dormir, martillar, cargar_caja, empujar_bola, tirar_bola, bailar, caerse,
            mirar, estornudar, comer, leer, pescar, patinar, trineo, abrir_regalo, colgar_adorno, campana, tambor, malabares,
            voltereta, patear, foto, cavar, regar, pintar, bandera, estirarse, esconderse, construir_muneco, aparecer, irse]


def cuadro(a, i, f):
    l = L(); giro, fx = ACCIONES[a](l, i, f)
    im = l.im
    if giro: im = im.rotate(giro, resample=Image.NEAREST, center=(8.5, 12))
    px = im.load(); borde = []
    for y in range(S):
        for x in range(S):
            if px[x, y][3] == 0 and any(0 <= x + dx < S and 0 <= y + dy < S and px[x + dx, y + dy][3] > 0 and px[x + dx, y + dy] != CONT for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): borde.append((x, y))
    for x, y in borde: px[x, y] = CONT
    if fx: l2 = L(); l2.im = im; l2.px = im.load(); fx(l2)
    return im


def barra():
    """la barra de tareas donde andan: un tramo de 32x17 que se repite —nieve arriba con carámbanos, vidrio aqua abajo—"""
    im = Image.new("RGBA", (32, 17), (0, 0, 0, 0)); px = im.load()
    for x in range(32):
        if (x * 7) % 11 < 6: px[x, 0] = C(255, 255, 255)
        px[x, 1] = C(255, 255, 255); px[x, 2] = C(214, 236, 252)
        px[x, 3] = C(210, 244, 255, 215)
        for y in range(4, 9): px[x, y] = C(54, 168, 222, 168)
        px[x, 5] = C(110, 206, 244, 178)
        for y in range(9, 16): px[x, y] = C(18, 98, 160, 184)
        px[x, 16] = C(8, 46, 96, 225)
    for x, n in [(5, 3), (6, 1), (18, 4), (19, 2), (27, 2)]:
        for y in range(3, 3 + n): px[x, y] = C(232, 248, 255, 240)
    for x, y in [(11, 7), (24, 11), (2, 13), (15, 14)]: px[x, y] = C(220, 250, 255, 200)
    return im


def main():
    if len(sys.argv) < 2: print(__doc__); sys.exit(1)
    n = len(ACCIONES) * len(PJ) * NF; filas = (n + COLS - 1) // COLS
    at = Image.new("RGBA", (COLS * S, filas * S), (0, 0, 0, 0))
    for a in range(len(ACCIONES)):
        for i in range(len(PJ)):
            for f in range(NF):
                k = (a * len(PJ) + i) * NF + f; at.paste(cuadro(a, i, f), ((k % COLS) * S, (k // COLS) * S))
    big = at.resize((at.width * ESC, at.height * ESC), Image.NEAREST)
    big.save(f"{sys.argv[1]}/amigos_px.png", optimize=True)
    barra().resize((32 * 4, 17 * 4), Image.NEAREST).save(f"{sys.argv[1]}/barra_px.png", optimize=True)
    print(f"{len(ACCIONES)} acciones x {len(PJ)} personajes x {NF} cuadros → {big.width}x{big.height}")
    if "--vista" in sys.argv:
        # hoja para mirar: cada fila una acción, los 4 personajes uno al lado del otro, x5 sobre gris
        v = Image.new("RGBA", (len(PJ) * NF * (S + 2) * 5, len(ACCIONES) * (S + 2) * 5), (120, 150, 190, 255))
        for a in range(len(ACCIONES)):
            for i in range(len(PJ)):
                for f in range(NF):
                    c = cuadro(a, i, f).resize((S * 5, S * 5), Image.NEAREST); v.alpha_composite(c, (((i * NF + f) * (S + 2)) * 5, a * (S + 2) * 5))
        v.save(sys.argv[sys.argv.index("--vista") + 1])


if __name__ == "__main__":
    main()
