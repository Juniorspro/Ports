# (Lobby: activos/lobby/cuadros.webp y salpicado.webp) Atlas de 4x4 cuadros pintados (12 pinturas + 4 afiches de películas inventadas) y alfombra salpicada.
# Todo propio: composiciones con formas simples y una pasada de pinceladas. Uso: python3 cuadros.py SALIDA_DIR
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

C = 256; S = 2 * C  # cada cuadro se arma al doble y se achica
import os
FUENTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'jbuddys', 'traidor', 'f', 'xLilitaOne.ttf')
rnd = random.Random(7)

def grad(top, bot, h=S, w=S, curva=1.0):
    t = np.linspace(0, 1, h)[:, None] ** curva
    a = np.array(top, float); b = np.array(bot, float)
    g = a + (b - a) * t[..., None]
    return Image.fromarray(np.repeat(g, w, axis=1).astype(np.uint8))

def poly(im, pts, col):
    ImageDraw.Draw(im).polygon([(x * S, y * S) for x, y in pts], fill=col)

def circ(im, cx, cy, r, col):
    ImageDraw.Draw(im).ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], fill=col)

def glow(im, cx, cy, r, col, a=0.6):
    capa = Image.new('RGB', im.size, (0, 0, 0)); circ(capa, cx, cy, r, col)
    capa = capa.filter(ImageFilter.GaussianBlur(r * S * 0.5))
    return Image.fromarray(np.clip(np.asarray(im, float) + np.asarray(capa, float) * a, 0, 255).astype(np.uint8))

def montes(im, base, alto, col, sem, n=7, nieve=None):
    r = random.Random(sem); xs = np.linspace(-0.1, 1.1, n); ys = [base - alto * (0.4 + 0.6 * r.random()) for _ in xs]
    pts = [(-0.1, 1.1)] + list(zip(xs, ys)) + [(1.1, 1.1)]; poly(im, pts, col)
    if nieve:
        for x, y in zip(xs, ys):
            if y < base - alto * 0.7: poly(im, [(x - 0.05, y + 0.06), (x, y), (x + 0.05, y + 0.06), (x + 0.02, y + 0.05), (x - 0.01, y + 0.07)], nieve)

def pino(im, x, y, h, col):
    for k in range(3):
        w = h * (0.32 - k * 0.07); yy = y - h * k * 0.28
        poly(im, [(x - w, yy), (x + w, yy), (x, yy - h * 0.45)], col)

def pinceladas(im, n=2600, largo=(6, 18), ancho=(3, 7), jit=14, sem=1):
    # pinceladas: toma el color de abajo, lo varía un poco y lo estampa como trazo inclinado según el borde
    r = random.Random(sem); a = np.asarray(im, float); g = np.asarray(im.convert('L'), float)
    gy, gx = np.gradient(g); out = im.copy(); d = ImageDraw.Draw(out)
    for _ in range(n):
        x, y = r.randrange(S), r.randrange(S); c = a[y, x]
        ang = math.atan2(gy[y, x], gx[y, x]) + math.pi / 2 if abs(gx[y, x]) + abs(gy[y, x]) > 4 else r.uniform(0, math.pi)
        L = r.uniform(*largo); W = r.uniform(*ancho); dx, dy = math.cos(ang) * L, math.sin(ang) * L
        col = tuple(int(max(0, min(255, v + r.uniform(-jit, jit)))) for v in c)
        d.line([(x - dx, y - dy), (x + dx, y + dy)], fill=col, width=int(W))
    return out

def tela(im):
    # trama de lienzo y un poco de viñeta
    a = np.asarray(im, float); h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    trama = (np.sin(xx * 1.9) * np.sin(yy * 1.9)) * 5.0
    v = 1.0 - 0.18 * (((xx / w - 0.5) ** 2 + (yy / h - 0.5) ** 2) * 2.2)
    return Image.fromarray(np.clip(a * v[..., None] + trama[..., None], 0, 255).astype(np.uint8))

def acabar(im, sem, n=2600):
    return tela(pinceladas(im, n=n, sem=sem).resize((C, C), Image.LANCZOS))

# ——— las 12 pinturas ———
def p_aurora():
    im = grad((10, 20, 60), (40, 110, 140), curva=0.8)
    for k, c in enumerate([(60, 230, 160), (120, 200, 255), (200, 120, 255)]):
        capa = Image.new('RGB', im.size, 0); d = ImageDraw.Draw(capa)
        pts = [(x * S, (0.18 + k * 0.07 + 0.06 * math.sin(x * 7 + k)) * S) for x in np.linspace(0, 1, 40)]
        d.line(pts, fill=c, width=int(S * 0.05)); capa = capa.filter(ImageFilter.GaussianBlur(14))
        im = Image.fromarray(np.clip(np.asarray(im, float) + np.asarray(capa, float) * 0.9, 0, 255).astype(np.uint8))
    for _ in range(90): circ(im, rnd.random(), rnd.random() * 0.5, 0.002, (255, 255, 240))
    montes(im, 0.78, 0.3, (40, 60, 95), 3, 8, nieve=(230, 240, 255)); montes(im, 0.9, 0.12, (225, 235, 250), 4, 6)
    for x in [0.08, 0.17, 0.82, 0.92]: pino(im, x, 0.93, 0.22, (20, 50, 45))
    return acabar(im, 11)

def p_jupiter():
    im = grad((5, 8, 30), (30, 40, 80))
    im = glow(im, 0.62, 0.36, 0.26, (255, 170, 90), 0.5)
    capa = Image.new('RGB', im.size, 0); d = ImageDraw.Draw(capa)
    for k in range(9):
        y0 = 0.14 + k * 0.045; col = [(230, 180, 130), (200, 120, 80), (240, 220, 190)][k % 3]
        d.rectangle([0, y0 * S, S, (y0 + 0.05) * S], fill=col)
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).ellipse([0.38 * S, 0.12 * S, 0.86 * S, 0.6 * S], fill=255)
    im.paste(capa, (0, 0), m); circ(im, 0.7, 0.42, 0.035, (190, 80, 60))
    for _ in range(80): circ(im, rnd.random(), rnd.random() * 0.6, 0.0022, (255, 255, 255))
    poly(im, [(0, 0.72), (1, 0.68), (1, 1), (0, 1)], (150, 190, 220))
    for k in range(6): poly(im, [(0.1 + k * 0.15, 0.75 + k % 2 * 0.06), (0.2 + k * 0.15, 0.74 + k % 2 * 0.06), (0.17 + k * 0.15, 0.78 + k % 2 * 0.06)], (220, 240, 255))
    poly(im, [(0.2, 0.86), (0.23, 0.79), (0.26, 0.86)], (240, 240, 240)); circ(im, 0.23, 0.775, 0.014, (240, 240, 240))  # alguien mirando
    return acabar(im, 12)

def p_atardecer_mar():
    im = grad((255, 120, 80), (255, 210, 140), h=S, curva=0.7)
    im = glow(im, 0.5, 0.5, 0.12, (255, 250, 200), 0.9); circ(im, 0.5, 0.5, 0.08, (255, 245, 210))
    poly(im, [(0, 0.55), (1, 0.55), (1, 1), (0, 1)], (60, 70, 140))
    for k in range(18): y = 0.58 + k * 0.022; poly(im, [(0.5 - 0.03 - k * 0.008, y), (0.5 + 0.03 + k * 0.008, y), (0.5 + 0.02 + k * 0.006, y + 0.008), (0.5 - 0.02 - k * 0.006, y + 0.008)], (255, 190, 120))
    poly(im, [(0.2, 0.68), (0.34, 0.68), (0.31, 0.71), (0.23, 0.71)], (40, 30, 40)); poly(im, [(0.27, 0.67), (0.27, 0.52), (0.33, 0.66)], (250, 240, 230))
    return acabar(im, 13)

def p_campos_color():
    im = Image.new('RGB', (S, S), (120, 30, 40)); d = ImageDraw.Draw(im)
    d.rectangle([0.1 * S, 0.08 * S, 0.9 * S, 0.42 * S], fill=(240, 150, 60)); d.rectangle([0.1 * S, 0.48 * S, 0.9 * S, 0.62 * S], fill=(250, 210, 120))
    d.rectangle([0.1 * S, 0.68 * S, 0.9 * S, 0.92 * S], fill=(70, 20, 60)); im = im.filter(ImageFilter.GaussianBlur(9))
    return acabar(im, 14, 3400)

def p_geometrico():
    im = Image.new('RGB', (S, S), (245, 238, 220)); d = ImageDraw.Draw(im)
    circ(im, 0.35, 0.38, 0.22, (230, 60, 50)); poly(im, [(0.45, 0.9), (0.9, 0.9), (0.68, 0.45)], (30, 80, 170))
    d.rectangle([0.12 * S, 0.62 * S, 0.4 * S, 0.88 * S], fill=(250, 200, 40)); d.line([(0.05 * S, 0.55 * S), (0.95 * S, 0.3 * S)], fill=(20, 20, 20), width=10)
    circ(im, 0.78, 0.2, 0.07, (20, 20, 20)); return acabar(im, 15, 1500)

def p_pueblo_noche():
    im = grad((20, 25, 70), (60, 50, 110)); circ(im, 0.8, 0.18, 0.06, (250, 245, 210)); im = glow(im, 0.8, 0.18, 0.12, (200, 200, 255), 0.4)
    poly(im, [(0, 0.8), (1, 0.75), (1, 1), (0, 1)], (220, 225, 245))
    for k, (x, w, h) in enumerate([(0.05, 0.2, 0.2), (0.3, 0.17, 0.26), (0.52, 0.22, 0.18), (0.78, 0.18, 0.24)]):
        y = 0.8 - h; poly(im, [(x, 0.82), (x, y), (x + w, y), (x + w, 0.8)], [(120, 60, 50), (90, 70, 110), (60, 90, 80), (130, 90, 60)][k])
        poly(im, [(x - 0.02, y + 0.01), (x + w / 2, y - 0.1), (x + w + 0.02, y + 0.01)], (235, 240, 255))
        for i in range(2): r = (x + 0.03 + i * w * 0.5, y + 0.05); poly(im, [r, (r[0] + 0.05, r[1]), (r[0] + 0.05, r[1] + 0.05), (r[0], r[1] + 0.05)], (255, 200, 90))
    for _ in range(140): circ(im, rnd.random(), rnd.random(), 0.003, (255, 255, 255))
    return acabar(im, 16)

def p_flores():
    im = grad((80, 110, 120), (50, 70, 90)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0.72 * S, S, S], fill=(140, 90, 60))
    poly(im, [(0.4, 0.72), (0.36, 0.5), (0.42, 0.42), (0.58, 0.42), (0.64, 0.5), (0.6, 0.72)], (60, 120, 170))
    for k in range(9):
        a = -1.2 + k * 0.3; x, y = 0.5 + math.sin(a) * 0.22, 0.25 - math.cos(a) * 0.1
        d.line([(0.5 * S, 0.44 * S), (x * S, y * S)], fill=(50, 110, 50), width=6); circ(im, x, y, 0.06, [(230, 50, 60), (250, 120, 150), (250, 200, 60)][k % 3]); circ(im, x, y, 0.018, (250, 230, 120))
    circ(im, 0.78, 0.8, 0.06, (240, 160, 40)); circ(im, 0.22, 0.82, 0.05, (200, 40, 40)); return acabar(im, 17)

def p_cielo_colina():
    im = grad((15, 30, 90), (40, 80, 140)); d = ImageDraw.Draw(im)
    for k in range(14):
        cx, cy, r0 = 0.5, 0.28, 0.08 + k * 0.035
        d.arc([(cx - r0) * S, (cy - r0 * 0.7) * S, (cx + r0) * S, (cy + r0 * 0.7) * S], 180 + k * 20, 330 + k * 20, fill=(120 + k * 6, 160 + k * 4, 230), width=7)
    for _ in range(26): x, y = rnd.random(), rnd.random() * 0.55; im = glow(im, x, y, 0.025, (255, 240, 160), 0.7); circ(im, x, y, 0.008, (255, 250, 200))
    circ(im, 0.85, 0.12, 0.05, (255, 230, 120)); poly(im, [(0, 0.82), (0.3, 0.7), (0.7, 0.74), (1, 0.84), (1, 1), (0, 1)], (30, 60, 50))
    d.line([(0.42 * S, 0.74 * S), (0.43 * S, 0.5 * S)], fill=(30, 25, 20), width=12); circ(im, 0.43, 0.48, 0.09, (20, 45, 35))
    return acabar(im, 18, 3200)

def p_buddy():
    im = grad((255, 210, 150), (250, 160, 170)); circ(im, 0.5, 0.58, 0.3, (120, 200, 255)); circ(im, 0.5, 0.7, 0.17, (190, 235, 255))
    for x in [0.39, 0.61]: circ(im, x, 0.5, 0.07, (255, 255, 255)); circ(im, x + 0.01, 0.51, 0.04, (30, 30, 50)); circ(im, x + 0.025, 0.49, 0.012, (255, 255, 255))
    circ(im, 0.3, 0.62, 0.035, (255, 150, 160)); circ(im, 0.7, 0.62, 0.035, (255, 150, 160))
    ImageDraw.Draw(im).arc([0.44 * S, 0.58 * S, 0.56 * S, 0.66 * S], 20, 160, fill=(40, 40, 60), width=7)
    poly(im, [(0.36, 0.3), (0.42, 0.18), (0.48, 0.3)], (120, 200, 255)); poly(im, [(0.52, 0.3), (0.58, 0.16), (0.64, 0.3)], (120, 200, 255))
    return acabar(im, 19)

def p_faro():
    im = grad((90, 140, 200), (190, 220, 240)); poly(im, [(0, 0.62), (0.45, 0.55), (0.55, 1), (0, 1)], (90, 80, 70))
    poly(im, [(0.45, 0.55), (1, 0.66), (1, 1), (0.55, 1)], (40, 90, 140))
    for k in range(7): y = 0.68 + k * 0.045; ImageDraw.Draw(im).arc([0.5 * S, y * S, 1.1 * S, (y + 0.06) * S], 180, 300, fill=(240, 250, 255), width=5)
    for k in range(5): y0 = 0.25 + k * 0.06; poly(im, [(0.2 + k * 0.004, y0), (0.3 - k * 0.004, y0), (0.3 - k * 0.004 - 0.004, y0 + 0.06), (0.2 + k * 0.004 + 0.004, y0 + 0.06)], [(240, 240, 240), (210, 50, 50)][k % 2])
    poly(im, [(0.21, 0.25), (0.25, 0.18), (0.29, 0.25)], (50, 50, 60)); im = glow(im, 0.25, 0.22, 0.08, (255, 240, 160), 0.8)
    return acabar(im, 20)

def p_cerezo():
    im = grad((250, 230, 220), (230, 210, 230)); d = ImageDraw.Draw(im)
    poly(im, [(0, 0.85), (1, 0.82), (1, 1), (0, 1)], (150, 180, 120))
    for a, b, w in [((0.5, 0.86), (0.48, 0.5), 18), ((0.48, 0.55), (0.3, 0.35), 10), ((0.49, 0.5), (0.7, 0.3), 10), ((0.48, 0.5), (0.5, 0.25), 8)]:
        d.line([(a[0] * S, a[1] * S), (b[0] * S, b[1] * S)], fill=(80, 50, 40), width=w)
    for _ in range(260): x, y = 0.5 + rnd.gauss(0, 0.17), 0.33 + rnd.gauss(0, 0.1); circ(im, x, y, rnd.uniform(0.01, 0.025), rnd.choice([(250, 170, 190), (255, 200, 215), (240, 140, 170)]))
    for _ in range(40): circ(im, rnd.random(), 0.75 + rnd.random() * 0.2, 0.008, (250, 180, 200))
    return acabar(im, 21)

def p_globos():
    im = grad((140, 200, 250), (230, 240, 255)); poly(im, [(0, 0.78), (1, 0.72), (1, 1), (0, 1)], (110, 170, 80))
    poly(im, [(0, 0.88), (1, 0.84), (1, 1), (0, 1)], (200, 180, 70))
    for x, y, r, c in [(0.3, 0.3, 0.12, (230, 70, 60)), (0.68, 0.22, 0.08, (60, 120, 220)), (0.82, 0.48, 0.06, (250, 200, 50))]:
        circ(im, x, y, r, c); poly(im, [(x - r * 0.8, y + r * 0.5), (x + r * 0.8, y + r * 0.5), (x + r * 0.25, y + r * 1.25), (x - r * 0.25, y + r * 1.25)], c)
        ImageDraw.Draw(im).rectangle([(x - r * 0.22) * S, (y + r * 1.35) * S, (x + r * 0.22) * S, (y + r * 1.6) * S], fill=(140, 90, 50))
        for k in range(3): ImageDraw.Draw(im).arc([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], 90 - 60 + k * 0, 90 + 60, fill=(255, 255, 255), width=2)
    for x, y in [(0.15, 0.12), (0.55, 0.08)]: circ(im, x, y, 0.05, (255, 255, 255)); circ(im, x + 0.05, y + 0.01, 0.04, (255, 255, 255))
    return acabar(im, 22)

# ——— 4 afiches de películas inventadas (más altos que anchos: se pintan a 186x256 y se estiran al cuadro) ———
def afiche(titulo, sub, fondo, dibujo, sem):
    W = int(S * 0.73); im = grad(fondo[0], fondo[1], h=S, w=W); dibujo(im, W)
    im = pinceladas(im.resize((S, S)), n=900, jit=8, sem=sem).resize((W, S))
    d = ImageDraw.Draw(im); f = ImageFont.truetype(FUENTE, int(S * 0.085)); fs = ImageFont.truetype(FUENTE, int(S * 0.04))
    y = int(S * 0.74)
    for linea in titulo.split('\n'):
        w = d.textlength(linea, font=f); d.text(((W - w) / 2 + 3, y + 3), linea, font=f, fill=(0, 0, 0)); d.text(((W - w) / 2, y), linea, font=f, fill=(255, 235, 170)); y += int(S * 0.09)
    w = d.textlength(sub, font=fs); d.text(((W - w) / 2, S * 0.93), sub, font=fs, fill=(255, 255, 255))
    d.rectangle([4, 4, W - 5, S - 5], outline=(255, 220, 140), width=5)
    return tela(im.resize((C, C), Image.LANCZOS))

def dib_traidor(im, W):
    s = W / S; circ_ = lambda x, y, r, c: ImageDraw.Draw(im).ellipse([(x - r) * S * s / s, (y - r) * S, (x + r) * S, (y + r) * S], fill=c)
    im2 = glow(im, 0.36, 0.3, 0.2, (255, 150, 80), 0.6); im.paste(im2)
    d = ImageDraw.Draw(im); d.ellipse([0.2 * S, 0.12 * S, 0.52 * S, 0.44 * S], fill=(240, 160, 90))
    d.polygon([(0.18 * S, 0.7 * S), (0.27 * S, 0.42 * S), (0.45 * S, 0.42 * S), (0.55 * S, 0.7 * S)], fill=(25, 20, 35)); d.ellipse([0.28 * S, 0.3 * S, 0.44 * S, 0.46 * S], fill=(25, 20, 35))
def dib_jupiter(im, W):
    d = ImageDraw.Draw(im)
    for k in range(8): d.ellipse([0.05 * S + k * 3, 0.1 * S + k * 3, 0.68 * S - k * 3, 0.73 * S - k * 3], outline=[(230, 170, 120), (200, 110, 70)][k % 2], width=10)
    d.ellipse([0.12 * S, 0.17 * S, 0.61 * S, 0.66 * S], fill=(225, 160, 110)); d.ellipse([0.4 * S, 0.4 * S, 0.5 * S, 0.47 * S], fill=(180, 70, 50))
    d.polygon([(0.3 * S, 0.68 * S), (0.36 * S, 0.5 * S), (0.42 * S, 0.68 * S)], fill=(230, 230, 240))
def dib_regalo(im, W):
    d = ImageDraw.Draw(im); d.rectangle([0.14 * S, 0.3 * S, 0.59 * S, 0.66 * S], fill=(200, 40, 50)); d.rectangle([0.33 * S, 0.3 * S, 0.4 * S, 0.66 * S], fill=(250, 210, 80))
    d.rectangle([0.12 * S, 0.24 * S, 0.61 * S, 0.32 * S], fill=(220, 50, 60)); d.ellipse([0.24 * S, 0.12 * S, 0.37 * S, 0.25 * S], outline=(250, 210, 80), width=12); d.ellipse([0.36 * S, 0.12 * S, 0.49 * S, 0.25 * S], outline=(250, 210, 80), width=12)
    for _ in range(40): x, y = rnd.random() * 0.73, rnd.random() * 0.7; d.ellipse([x * S, y * S, x * S + 6, y * S + 6], fill=(255, 255, 255))
def dib_pinguinos(im, W):
    d = ImageDraw.Draw(im)
    for k, (x, y, r) in enumerate([(0.2, 0.45, 0.1), (0.38, 0.38, 0.14), (0.56, 0.47, 0.09)]):
        d.ellipse([(x - r) * S, (y - r * 1.3) * S, (x + r) * S, (y + r * 1.3) * S], fill=(20, 25, 40)); d.ellipse([(x - r * 0.65) * S, (y - r * 0.8) * S, (x + r * 0.65) * S, (y + r * 1.2) * S], fill=(245, 245, 250))
        d.polygon([((x - 0.02) * S, (y - r * 0.6) * S), ((x + 0.02) * S, (y - r * 0.6) * S), (x * S, (y - r * 0.4) * S)], fill=(250, 150, 40))
        for e in [-1, 1]: d.ellipse([(x + e * r * 0.3 - 0.012) * S, (y - r * 0.95) * S, (x + e * r * 0.3 + 0.012) * S, (y - r * 0.95) * S + 10], fill=(20, 20, 20))
    d.polygon([(0, 0.66 * S), (W, 0.62 * S), (W, 0.72 * S), (0, 0.72 * S)], fill=(230, 240, 255))

def salpicado(lado=512):
    im = Image.new('RGB', (lado, lado), (238, 232, 220)); d = ImageDraw.Draw(im); r = random.Random(5)
    cols = [(230, 60, 60), (40, 120, 220), (250, 200, 40), (60, 180, 90), (180, 80, 200), (250, 130, 40), (30, 30, 40)]
    for _ in range(70):
        c = r.choice(cols); x, y = r.randrange(lado), r.randrange(lado); R = r.uniform(4, 18)
        for _ in range(r.randint(1, 9)):
            a = r.uniform(0, 6.28); dd = r.uniform(0, R * 2.2); rr = R * r.uniform(0.15, 0.6)
            for ox in (-lado, 0, lado):
                for oy in (-lado, 0, lado):
                    xx, yy = (x + math.cos(a) * dd) % lado + ox, (y + math.sin(a) * dd) % lado + oy
                    d.ellipse([xx - rr, yy - rr, xx + rr, yy + rr], fill=c)
        for ox in (-lado, 0, lado):
            for oy in (-lado, 0, lado): d.ellipse([x + ox - R, y + oy - R, x + ox + R, y + oy + R], fill=c)
    a = np.asarray(im, float); yy, xx = np.mgrid[0:lado, 0:lado]
    a += (np.sin(xx * 0.9) * np.sin(yy * 0.9))[..., None] * 4
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    out = sys.argv[1]
    cuadros = [p_aurora(), p_jupiter(), p_atardecer_mar(), p_campos_color(), p_geometrico(), p_pueblo_noche(), p_flores(), p_cielo_colina(),
               p_buddy(), p_faro(), p_cerezo(), p_globos(),
               afiche('LA NOCHE\nDEL TRAIDOR', 'pronto en JXM', ((40, 10, 30), (120, 30, 40)), dib_traidor, 31),
               afiche('JÚPITER\n2011', 'basada en hechos', ((10, 15, 40), (40, 50, 110)), dib_jupiter, 32),
               afiche('EL ÚLTIMO\nREGALO', 'esta Navidad', ((20, 60, 50), (40, 120, 90)), dib_regalo, 33),
               afiche('PINGÜINOS\nAL ATAQUE', 'para toda la familia', ((60, 150, 220), (160, 210, 250)), dib_pinguinos, 34)]
    atlas = Image.new('RGB', (C * 4, C * 4))
    for k, c in enumerate(cuadros): atlas.paste(c, ((k % 4) * C, (k // 4) * C))
    atlas.save(f'{out}/cuadros.webp', quality=84, method=6); salpicado().save(f'{out}/salpicado.webp', quality=80, method=6)
    atlas.resize((512, 512)).save(f'{out}/cuadros_vista.jpg', quality=80)
