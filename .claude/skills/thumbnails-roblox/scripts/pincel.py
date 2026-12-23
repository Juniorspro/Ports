"""Pinceles: todo lo que se dibuja a mano en una thumbnail (cielos, nubes, luna, montañas, fuego, agua, rayos, humo, chispas, tajos, títulos).

Cada función devuelve una capa RGBA float32 (alfa directo) del tamaño del lienzo; se apila con retoque.capa(base, capa, modo, opacidad).
Dos familias:
  · de LÍNEA (skia): formas con borde limpio.
  · de CAMPO (ruido): se calcula un relieve y se corta en 4 o 5 niveles de color. Es lo que da el fuego y el agua «de dibujo», con capas de borde duro.
"""
import math, os, random
import cv2, numpy as np, skia
from ropa import color, rgb as _rgb, pinta, poli, trazo, claro, oscuro, mezcla as mez
from retoque import f4, rgb, suavepaso, desenfoca, capa, MODOS
AQUI = os.path.dirname(os.path.abspath(__file__)); FUENTES = os.path.join(AQUI, 'fuentes')
PALETAS = dict(fuego=['#5a0410', '#d9190f', '#ff6a12', '#ffc62e', '#fffbd6'], agua=['#0a2a8c', '#1473ee', '#27bdf7', '#8bf0ff', '#ffffff'], rayo=['#2b0a78', '#6a2cff', '#a97bff', '#e2d0ff', '#ffffff'], veneno=['#073b1c', '#0f9a3a', '#3be05a', '#c4ff6b', '#fdffe0'], sombra=['#07040f', '#1d0f3d', '#46218a', '#9a4bff', '#f0d8ff'], sangre=['#2a0006', '#7d0212', '#d40a1e', '#ff4a4a', '#ffd9d0'], oro=['#5a2a00', '#c87400', '#ffb01e', '#ffe36a', '#fffdf0'], rosa=['#5a0646', '#d11aa0', '#ff4fc4', '#ff9de4', '#ffffff'], humo=['#2a2735', '#4d495e', '#7c7890', '#b4b1c4', '#ecebf4'], hielo=['#1b4a8f', '#58a7e8', '#a8dcff', '#e0f6ff', '#ffffff'])

class Lienzo:
    """Lienzo de skia. l.c es el canvas; l.capa() lo devuelve como RGBA float."""
    def __init__(s, w=1920, h=1080): s.w, s.h = w, h; s.sup = skia.Surface.MakeRaster(skia.ImageInfo.MakeN32Premul(w, h)); s.c = s.sup.getCanvas(); s.c.clear(0)
    def capa(s): a = np.array(s.sup.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kUnpremul_AlphaType)); return a.astype(f4) / 255
def apila(*cs):                                                    # junta capas RGBA (la primera abajo)
    r = cs[0].copy()
    for c in cs[1:]: a = c[..., 3:]; A = a + r[..., 3:] * (1 - a); r = np.concatenate([(c[..., :3] * a + r[..., :3] * r[..., 3:] * (1 - a)) / np.maximum(A, 1e-5), A], -1).astype(f4)
    return r
def solo(c, a): return np.concatenate([np.broadcast_to(rgb(c), a.shape + (3,)), a[..., None]], -1).astype(f4)

# ---------------------------------------------------------------- ruido
def ruido(w, h, ex, ey, octavas=4, semilla=1, X=None, Y=None):     # ruido de valor suave; ex, ey = tamaño de la mancha en píxeles. X, Y: dónde mirarlo
    z = np.random.default_rng(semilla); r = 0; k = 1.; t = 0
    if X is None: X, Y = np.meshgrid(np.arange(w, dtype=f4), np.arange(h, dtype=f4))
    for o in range(octavas): g = z.random((256, 256)).astype(f4); r = r + k * cv2.remap(g, np.asarray(X / ex * 2 ** o + 17 * o, f4) % 256, np.asarray(Y / ey * 2 ** o + 9 * o, f4) % 256, cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP); t += k; k *= .5
    return (r / t - .5) * 2
def niveles_color(campo, pal, cortes=(0., .16, .36, .58, .80), px=None, op=1.):   # relieve → capas planas de borde duro
    pal = PALETAS.get(pal, pal) if isinstance(pal, str) else pal; g = np.maximum(np.hypot(cv2.Sobel(campo.astype(f4), -1, 1, 0) / 8, cv2.Sobel(campo.astype(f4), -1, 0, 1) / 8), 1e-5) if px is None else px; r = np.broadcast_to(rgb(pal[0]), campo.shape + (3,)).copy()
    for c, q in zip(pal[1:], cortes[1:]): r += (rgb(c) - r) * np.clip((campo - q) / g + .5, 0, 1)[..., None]
    return np.concatenate([r, (np.clip((campo - cortes[0]) / g + .5, 0, 1) * op)[..., None]], -1).astype(f4)

# ---------------------------------------------------------------- campos que siguen un camino
def _camino(w, h, P, n=500):                                       # para cada píxel: dónde cae a lo largo (u 0–1) y a lo ancho (v en píxeles, con signo)
    from scipy.interpolate import CubicSpline; from scipy.spatial import cKDTree
    P = np.array(P, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); S = CubicSpline(L / L[-1], P); T = np.linspace(0, 1, n); Q = S(T); d = S(T, 1); d /= np.linalg.norm(d, axis=1, keepdims=True); e = 2; Y, X = np.mgrid[0:h:e, 0:w:e].astype(f4); q = np.stack([X.ravel(), Y.ravel()], 1); D, i = cKDTree(Q).query(q); r = q - Q[i]; v = r[:, 0] * -d[i, 1] + r[:, 1] * d[i, 0]; a = r[:, 0] * d[i, 0] + r[:, 1] * d[i, 1]; u = T[i] + a / L[-1]; f = lambda k: cv2.resize(k.reshape(X.shape).astype(f4), (w, h), interpolation=cv2.INTER_LINEAR); return f(u), f(np.where(v >= 0, 1, -1) * D), L[-1]
def corriente(w, h, P, ancho=90, pal='fuego', semilla=1, lenguas=.75, atras=1., punta=(.10, .55), escala=1., op=1., cortes=(0., .15, .33, .54, .76)):
    """Fuego, agua o energía que corre por los puntos P. ancho en píxeles (puede ser una lista a lo largo). lenguas: cuánto se deshilacha. punta: qué fracción se afina al empezar y al terminar."""
    u, v, L = _camino(w, h, P); A = np.interp(u, np.linspace(0, 1, len(ancho)), ancho).astype(f4) if hasattr(ancho, '__len__') else ancho; am = float(np.mean(ancho)); en = suavepaso(-.02, punta[0], u) * suavepaso(1.02, 1 - punta[1], u); s = u * L; av = np.abs(v); e = am * escala
    n = ruido(w, h, e * 1.5, e * .42, 4, semilla, s + av * 1.35 * atras, v) ; n2 = ruido(w, h, e * .55, e * .20, 3, semilla + 7, s + av * 1.7 * atras, v); c = np.maximum(en, 1e-3) - av / A + (n * .95 + n2 * .42) * lenguas * (.30 + .9 * np.clip(av / A, 0, 1.6)); c = c - (1 - suavepaso(0, .10, en)) * 1.5; return niveles_color(desenfoca(c, 1.1), pal, cortes, op=op)
def fuego(w, h, base, ancho, alto, pal='fuego', semilla=1, inclina=0., op=1.):   # llamarada que sube desde un punto del piso: base=(x, y)
    Y, X = np.mgrid[0:h, 0:w].astype(f4); t = (base[1] - Y) / alto; x = (X - base[0] - inclina * np.clip(t, 0, 2) ** 1.4 * alto) / (ancho / 2); n = ruido(w, h, ancho * .30, alto * .34, 4, semilla, X - base[0], Y + 0 * t) ; n2 = ruido(w, h, ancho * .13, alto * .20, 3, semilla + 3, X, Y); c = 1.02 - t * .95 - np.abs(x + n * .55 * np.clip(t + .15, 0, 1.3)) ** 1.5 * (.55 + t * 1.2) + n * .60 * np.clip(t + .2, 0, 1) + n2 * .32; c = np.where(t < -.06, -1, c); return niveles_color(desenfoca(c, 1.), pal, (0, .20, .42, .66, .92), op=op)
def explosion(w, h, centro, radio, semilla=1, pal=('#2f0c2a', '#7a1020', '#e0200e', '#ff7a14', '#ffd63a', '#fffdf2'), picos=13, humo=True):
    """La del dibujo de solicel: masa oscura con bordes de humo, lenguas rojas y amarillas que salen del centro y estallidos blancos."""
    Y, X = np.mgrid[0:h, 0:w].astype(f4); dx, dy = X - centro[0], Y - centro[1]; r = np.hypot(dx, dy) / radio; a = np.arctan2(dy, dx); n = ruido(w, h, radio * .42, radio * .42, 5, semilla, X, Y); cs = lambda k, s: ruido(w, h, 1, 1, 3, s, (np.cos(a) * k + 40), (np.sin(a) * k + 40) + r * 1.3)
    m = 1.0 - r + n * .55; humo_ = niveles_color(desenfoca(m, 1.5), [pal[0], pal[1]], (0, .30)); f = 1.14 - r * 1.12 + cs(5.5, semilla + 2) * .62 + n * .36; f = niveles_color(desenfoca(f, 1.), [pal[1], pal[2], pal[3], pal[4], pal[5]], (.12, .26, .52, .72, .98)); z = random.Random(semilla); l = Lienzo(w, h)
    for i in range(picos): an = z.uniform(0, 6.28); q = z.uniform(.25, .9) * radio; estallido(l.c, centro[0] + math.cos(an) * q, centro[1] + math.sin(an) * q * .9, z.uniform(.08, .22) * radio, z.randint(7, 11), pal[5], z.randint(0, 999), pal[4])
    return apila(*([humo_] if humo else []), f, l.capa())
def estallido(k, x, y, r, picos=11, c='#ffffff', semilla=1, borde=None, hueco=.36):   # estrella despareja, la chispa blanca de los golpes
    z = random.Random(semilla); P = []; g = z.uniform(0, 6.28)
    for i in range(2 * picos): a = g + math.pi * i / picos + z.uniform(-.12, .12); q = r * (z.uniform(.62, 1.15) if i % 2 == 0 else hueco * z.uniform(.7, 1.1)); P.append((x + math.cos(a) * q, y + math.sin(a) * q))
    if borde: k.drawPath(poli([(x + (a - x) * 1.28, y + (b - y) * 1.28) for a, b in P]), pinta(borde))
    k.drawPath(poli(P), pinta(c))

# ---------------------------------------------------------------- rayos, chispas, líneas de velocidad, tajos
def rayo(w, h, a, b, ancho=9, pal='rayo', semilla=1, quiebre=.20, ramas=5, brillo=26, puntos=7):
    pal = PALETAS.get(pal, pal) if isinstance(pal, str) else pal; z = random.Random(semilla); T = []
    def zig(a, b, q, n):
        P = [a, b]
        for _ in range(n):
            R = [P[0]]
            for p, s in zip(P, P[1:]): dx, dy = s[0] - p[0], s[1] - p[1]; t = z.uniform(.35, .65); o = z.uniform(-q, q); R += [(p[0] + dx * t - dy * o, p[1] + dy * t + dx * o), s]
            P = R; q *= .82
        return P
    M = zig(a, b, quiebre, max(2, round(math.log2(puntos)) + 1)); T.append((M, ancho)); largo = math.dist(a, b)
    for _ in range(ramas): i = z.randint(1, len(M) * 3 // 4); d = math.atan2(b[1] - a[1], b[0] - a[0]) + z.choice((-1, 1)) * z.uniform(.4, 1.0); q = largo * z.uniform(.16, .42); T.append((zig(M[i], (M[i][0] + math.cos(d) * q, M[i][1] + math.sin(d) * q), quiebre * 1.1, 3), ancho * z.uniform(.35, .6)))
    l = Lienzo(w, h); k = l.c
    def dib(c, f, bl=0, al=1.):
        for P, g in T:
            n = len(P)
            for i, (p, q) in enumerate(zip(P, P[1:])): g0, g1 = (g * f * (1 - .8 * (j / (n - 1)) ** 1.3) for j in (i, i + 1)); dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy) + 1e-6; nx, ny = -dy / L, dx / L; k.drawPath(poli([(p[0] + nx * g0 / 2, p[1] + ny * g0 / 2), (q[0] + nx * g1 / 2, q[1] + ny * g1 / 2), (q[0] - nx * g1 / 2, q[1] - ny * g1 / 2), (p[0] - nx * g0 / 2, p[1] - ny * g0 / 2)]), pinta(c, al, borroso=bl)); k.drawCircle(*q, g1 / 2, pinta(c, al, borroso=bl))
    dib(pal[1], 3.4, brillo, .55); dib(pal[1], 2.4, 3); dib(pal[3], 1.45, .8); dib('#ffffff', .75); return l.capa()
def chispas(w, h, n=90, zona=None, desde=None, c='#ffb347', tam=(2, 9), largo=(1, 5), semilla=1, desenfocadas=.18, op=1.):
    """Partículas sueltas: rayitas que se alejan de «desde» y unas pocas grandes y desenfocadas adelante (dan profundidad)."""
    z = random.Random(semilla); l = Lienzo(w, h); x0, y0, x1, y1 = zona or (0, 0, w, h)
    for _ in range(n):
        x, y = z.uniform(x0, x1), z.uniform(y0, y1); t = z.uniform(*tam) ** 1.0; g = z.random() < desenfocadas; a = math.atan2(y - desde[1], x - desde[0]) + z.uniform(-.25, .25) if desde else z.uniform(-.9, .3); col = z.choice((c, claro(c, .5), '#ffffff')) if not g else c
        if g: l.c.drawCircle(x, y, t * 2.4, pinta(col, .45 * op, borroso=t * .5))
        else: q = t * z.uniform(*largo); P = trazo([(x - math.cos(a) * q, y - math.sin(a) * q), (x + math.cos(a) * q, y + math.sin(a) * q)], t, (0, .3)); l.c.drawPath(P, pinta(c, .5 * op, borroso=t * .9)); l.c.drawPath(P, pinta(col, op))
    return l.capa()
def velocidad(w, h, centro, n=46, dentro=.55, c='#ffffff', ancho=(3, 26), semilla=1, op=.8):   # líneas que apuntan al centro de interés; dentro = radio libre (fracción de media diagonal)
    z = random.Random(semilla); l = Lienzo(w, h); D = math.hypot(w, h)
    for i in range(n): a = 2 * math.pi * (i + z.uniform(-.4, .4)) / n; r = D / 2 * dentro * z.uniform(.85, 1.5); g = z.uniform(*ancho) / 1000; l.c.drawPath(poli([(centro[0] + math.cos(a) * r, centro[1] + math.sin(a) * r), (centro[0] + math.cos(a - g) * D * 1.2, centro[1] + math.sin(a - g) * D * 1.2), (centro[0] + math.cos(a + g) * D * 1.2, centro[1] + math.sin(a + g) * D * 1.2)]), pinta(c, op * z.uniform(.4, 1)))
    return l.capa()
def tajo(w, h, P, ancho=70, pal='agua', semilla=1, brillo=24):     # medialuna de un filo: filo blanco afuera, color adentro, jirones
    pal = PALETAS.get(pal, pal) if isinstance(pal, str) else pal; l = Lienzo(w, h); P = np.array(P, float); z = random.Random(semilla); l.c.drawPath(trazo(P, ancho * 1.25, n=60), pinta(pal[1], .6, borroso=brillo)); c = P.mean(0)
    for i in range(9): t = z.uniform(.02, .30); f = z.uniform(.4, .95); Q = c + (P - c) * (1 - t); i0 = z.randint(0, max(0, len(P) - 3)); l.c.drawPath(trazo(Q[i0:], ancho * z.uniform(.06, .22), n=40), pinta(z.choice(pal[1:4]), f))
    l.c.drawPath(trazo(P, ancho, n=60), pinta(pal[2])); l.c.drawPath(trazo(P + (P - c) * .012, ancho * .66, n=60), pinta(pal[3])); l.c.drawPath(trazo(P + (P - c) * .024, ancho * .34, n=60), pinta('#ffffff')); return l.capa()
def destello(w, h, p, r, c='#ffffff', puntas=4, giro=.0, fino=.06): # brillo en cruz para filos y ojos
    l = Lienzo(w, h); l.c.drawCircle(*p, r * .42, pinta(c, .55, borroso=r * .22)); R = []
    for i in range(2 * puntas): a = giro + math.pi * i / puntas; q = r * (1 if i % 4 == 0 else .62) if i % 2 == 0 else r * fino; R.append((p[0] + math.cos(a) * q, p[1] + math.sin(a) * q))
    l.c.drawPath(poli(R), pinta(claro(c, .7))); return l.capa()

# ---------------------------------------------------------------- fondos
def degrade(w, h, cs, a=(0, 0), b=(0, 1)): X, Y = np.meshgrid(np.linspace(0, 1, w, dtype=f4), np.linspace(0, 1, h, dtype=f4)); d = np.array(b, float) - np.array(a, float); t = np.clip(((X - a[0]) * d[0] + (Y - a[1]) * d[1]) / (d @ d), 0, 1); cs = [(c if isinstance(c, tuple) and len(c) == 2 and not np.isscalar(c[0]) or isinstance(c, tuple) and isinstance(c[0], str) else (c, i / (len(cs) - 1))) for i, c in enumerate(cs)]; x = [q for _, q in cs]; C = np.stack([rgb(c) for c, _ in cs]); n = (np.random.default_rng(0).random((h, w)).astype(f4) - .5) / 255; return np.stack([np.interp(t, x, C[:, i]) + n for i in range(3)], -1).astype(f4)
def nubes(w, h, y, alto=140, c=('#ffffff', '#bfe9ff', '#6cc6f5'), semilla=1, borde='#ffffff', bultos=16, op=1., arriba=True):
    """Banco de nubes de dibujo: una fila de círculos unidos, degradé de arriba a abajo y un filo claro. y = altura media en píxeles."""
    z = random.Random(semilla); p = skia.Path(); paso = w / bultos; p.addRect(skia.Rect(-10, y, w + 10, h + 10))
    for i in range(-1, bultos + 2): r = alto * z.uniform(.42, .95) * (1 + .35 * math.sin(i * 1.3 + semilla)); x = i * paso + z.uniform(-.3, .3) * paso; q = skia.Path(); q.addOval(skia.Rect.MakeXYWH(x - r * 1.35, y - r * .72, r * 2.7, r * 1.9)); p = skia.Op(p, q, skia.PathOp.kUnion_PathOp)
    l = Lienzo(w, h); a, b = y - alto * .8, min(h, y + alto * 2.2); l.c.drawPath(p, pinta(degrade=((0, a), (0, b), [(k, op) for k in c]))); l.c.save(); l.c.clipPath(p, True)
    for i in range(bultos): x, r = z.uniform(0, w), alto * z.uniform(.4, .9); yy = y + alto * z.uniform(.25, 1.3); l.c.drawOval(skia.Rect.MakeXYWH(x - r * 1.5, yy - r * .5, r * 3, r * 1.5), pinta(degrade=((0, yy - r * .5), (0, yy + r * .7), [(c[0], .75 * op), (c[1], 0)])))
    l.c.restore()
    if borde: l.c.drawPath(p, pinta(borde, .9 * op, 3))
    return l.capa()
def humo(w, h, P, ancho=120, c=('#3a3448', '#8d86a3', '#e9e6f2'), semilla=1, op=.8, suave=2.):   # jirones suaves de polvo o niebla que siguen un camino
    u, v, L = _camino(w, h, P); n = ruido(w, h, ancho * 2.4, ancho * .5, 5, semilla, u * L + np.abs(v) * .6, v); n2 = ruido(w, h, ancho * .9, ancho * .28, 4, semilla + 5, u * L, v); en = np.clip(np.sin(np.clip(u, 0, 1) * np.pi), 0, 1) ** .6; en = en - 1.5 * (en < .02); a = np.clip((en - np.abs(v) / ancho * .9 + n * .9) * 1.2, 0, 1); t = np.clip(.5 + n2 * .7 - v / ancho * .35, 0, 1); C = np.stack([rgb(q) for q in c]); x = np.linspace(0, 1, len(c)); return np.concatenate([np.stack([np.interp(t, x, C[:, i]) for i in range(3)], -1), desenfoca(a * op, suave)[..., None]], -1).astype(f4)
def luna(w, h, c, r, col='#f4ffff', mancha='#c8f4fb', halo='#39b6ff', semilla=1, brillo=1.):
    Y, X = np.mgrid[0:h, 0:w].astype(f4); d = np.hypot(X - c[0], Y - c[1]); m = np.clip(r - d + .5, 0, 1); n = suavepaso(.02, .16, ruido(w, h, r * .5, r * .42, 5, semilla)) * .55 + suavepaso(.10, .14, ruido(w, h, r * .3, r * .3, 3, semilla + 4)) * .25; C = rgb(col) + (rgb(mancha) - rgb(col)) * np.clip(n, 0, 1)[..., None]; g = np.exp(-np.clip(d - r, 0, None) / (r * .32)) * .75 * brillo + np.exp(-np.clip(d - r, 0, None) / (r * .95)) * .35 * brillo; return apila(solo(halo, np.clip(g, 0, 1) * (1 - m)), np.concatenate([C, m[..., None]], -1).astype(f4))
def estrellas(w, h, n=160, semilla=1, c='#dff4ff', zona=1.): z = random.Random(semilla); l = Lienzo(w, h); [l.c.drawCircle(z.uniform(0, w), z.uniform(0, h * zona), z.choice((.8, 1.1, 1.5, 2.3)), pinta(c, z.uniform(.3, 1))) for _ in range(n)]; return l.capa()
def montanas(w, h, y, alto, c, semilla=1, picos=7, c2=None, luz=None): # silueta de montañas en capas; luz = color del lado iluminado
    z = random.Random(semilla); P = [(-20, h + 20), (-20, y)]; x = -20; l = Lienzo(w, h); C = []
    while x < w + 20: q = w / picos * z.uniform(.7, 2.1); a = alto * z.uniform(.35, .8) * min(1.25, .55 + q * picos / w * .5); C.append((x + q * .5, y - a, q)); P += [(x + q * .28, y - a * .62 + z.uniform(-12, 12)), (x + q * .5, y - a), (x + q * .66, y - a * .7 + z.uniform(-14, 14)), (x + q, y - a * z.uniform(0, .2))]; x += q
    P += [(w + 20, h + 20)]; p = poli(P); l.c.drawPath(p, pinta(degrade=((0, y - alto), (0, min(h, y + alto)), [c, c2 or claro(c, .25)])))
    if luz: l.c.save(); l.c.clipPath(p, True); [l.c.drawPath(poli([(a, b), (a + q * .16, b + alto * .3), (a + q * .10, b + alto * .45), (a + q * .34, b + alto * 1.1), (a + q, b + alto * 1.2), (a + q * .16, b + (z.uniform(.0, .1)) * alto)]), pinta(luz, .55)) for a, b, q in C]; l.c.restore()
    return l.capa()
def ciudad(w, h, y, c='#1a1440', semilla=1, alto=(120, 420), ancho=(60, 150), ventanas='#ffd98a', c2=None):
    z = random.Random(semilla); l = Lienzo(w, h); x = -30
    while x < w: q = z.uniform(*ancho); a = z.uniform(*alto); l.c.drawRect(skia.Rect(x, y - a, x + q, h), pinta(degrade=((0, y - a), (0, y), [c, c2 or claro(c, .22)]))); (z.random() < .4) and l.c.drawRect(skia.Rect(x + q * .44, y - a - z.uniform(20, 70), x + q * .52, y - a), pinta(c)); [z.random() < .34 and l.c.drawRect(skia.Rect(x + 10 + i * 19, y - a + 16 + j * 25, x + 20 + i * 19, y - a + 28 + j * 25), pinta(ventanas, z.uniform(.35, .95))) for i in range(int((q - 18) / 19)) for j in range(int(a / 25))] if ventanas else None; x += q * z.uniform(.8, 1.1)
    return l.capa()
def vortice(w, h, centro, r, pal='sombra', semilla=1, vueltas=2.2, brazos=5): # remolino de energía detrás del personaje
    Y, X = np.mgrid[0:h, 0:w].astype(f4); dx, dy = X - centro[0], Y - centro[1]; d = np.hypot(dx, dy) / r; a = np.arctan2(dy, dx); g = a + vueltas * np.log(d + .12); n = ruido(w, h, 1, 1, 4, semilla, np.cos(g * 1) * 2.4 + 50 + d * 1.2, np.sin(g * 1) * 2.4 + 50); c = .5 + .5 * np.cos(g * brazos) + n * .9 - np.abs(d - .55) * .7; return niveles_color(desenfoca(c, 1.2), pal, (.18, .42, .68, .95, 1.22))

# ---------------------------------------------------------------- títulos
def titulo(w, h, texto, x, y, alto=200, fuente='Bangers', relleno=('#fff6b0', '#ffc21a', '#ff7a00'), borde='#1a0a24', grosor=16, borde2=None, grosor2=14, fondo3d='#5a1200', hondo=(0, 0), giro=-4, inclina=-.10, separa=0, brillo=.5, salta=.0, semilla=1, ancla='centro', resplandece=None):
    """Título de juego: extrusión + borde grueso + (segundo borde) + degradé + banda de luz arriba. salta: letras que suben y bajan. ancla: izq, centro, der. (x, y) = base del texto."""
    f = skia.Font(skia.Typeface.MakeFromFile(os.path.join(FUENTES, fuente + '.ttf')), alto); z = random.Random(semilla); L = []; cx = 0
    for ch in texto: A = f.getWidths(f.textToGlyphs(ch))[0]; L.append((ch, cx, z.uniform(-1, 1) * salta * alto, z.uniform(-1, 1) * salta * 30)); cx += A + separa
    cx -= separa; x0 = {'izq': 0, 'centro': -cx / 2, 'der': -cx}[ancla]; T = skia.Path()
    for ch, px, dy, gi in L:
        q = skia.Path(); g = f.textToGlyphs(ch); q = f.getPath(g[0])
        if q is None or q.isEmpty(): continue
        c = q.getBounds(); m = skia.Matrix(); m.setRotate(gi, c.centerX(), c.centerY()); m.postTranslate(x0 + px, dy); q.transform(m); T.addPath(q)
    m = skia.Matrix(); m.setSkew(inclina, 0); T.transform(m); m = skia.Matrix(); m.setRotate(giro); m.postTranslate(x, y); T.transform(m); T = skia.Simplify(T) or T; b = T.getBounds(); l = Lienzo(w, h); k = l.c
    if resplandece: k.drawPath(T, pinta(resplandece, .9, grosor * 3, borroso=alto * .16))
    n = int(max(abs(hondo[0]), abs(hondo[1])))
    for i in range(n, -1, -1):
        k.save(); k.translate(hondo[0] * i / max(n, 1), hondo[1] * i / max(n, 1))
        if borde2: k.drawPath(T, pinta(borde2, 1, 2 * (grosor + grosor2)))
        k.restore()
    for i in range(n, 0, -1): k.save(); k.translate(hondo[0] * i / n, hondo[1] * i / n); k.drawPath(T, pinta(borde, 1, 2 * grosor)); k.drawPath(T, pinta(fondo3d, 1, max(1, grosor * .5))); k.restore()
    if grosor: k.drawPath(T, pinta(borde, 1, 2 * grosor))
    k.drawPath(T, pinta(degrade=((0, b.top()), (0, b.bottom()), list(relleno)))); k.save(); k.clipPath(T, True)
    if brillo: k.drawPath(poli([(b.left(), b.top() - 5), (b.right(), b.top() - 5), (b.right(), b.top() + b.height() * .40), (b.left(), b.top() + b.height() * .56)]), pinta('#ffffff', brillo * .55)); k.drawPath(T, pinta('#ffffff', brillo, 5)); k.translate(0, 5); k.drawPath(T, pinta(oscuro(relleno[-1], .3), .35, 5))
    k.restore(); return l.capa()
def logo_flecha(w, h, a, b, grosor=46, c='#ff2436', borde='#ffffff', curva=.22): # flecha roja de thumbnail de YouTube, de a hacia b
    a, b = np.array(a, float), np.array(b, float); d = b - a; n = np.array([-d[1], d[0]]); m = (a + b) / 2 + n * curva; t = (b - m) / np.linalg.norm(b - m); e = np.array([-t[1], t[0]]); T = np.linspace(0, 1, 40)[:, None]; Q = (1 - T) ** 2 * a + 2 * T * (1 - T) * m + T ** 2 * (b - t * grosor * 1.2); dq = np.gradient(Q, axis=0); dq /= np.linalg.norm(dq, axis=1, keepdims=True); N = np.stack([-dq[:, 1], dq[:, 0]], 1) * grosor / 2 * (.45 + .55 * T); p = poli(np.vstack([Q + N, [b - t * grosor * 1.25 + e * grosor * 1.15], [b], [b - t * grosor * 1.25 - e * grosor * 1.15], (Q - N)[::-1]])); l = Lienzo(w, h); l.c.drawPath(p, pinta('#14060a', .5, 10, borroso=10)); l.c.drawPath(p, pinta(borde, 1, 14)); l.c.drawPath(p, pinta(degrade=((0, min(a[1], b[1])), (0, max(a[1], b[1])), [claro(c, .25), c]))); return l.capa()
