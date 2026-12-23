"""Ropa, caras y dibujos que se pegan a un muñeco R6. Todo se pinta con skia, sin imágenes de nadie.

Cada pieza del cuerpo es un bloque de 6 caras y su textura es un atlas de 3×2 celdas (frente, espalda, derecha, izquierda, arriba, abajo).
Se dibuja en CENTÍMETROS DE STUD: el torso visto de frente mide 200×200, un brazo o una pierna 100×200, y los costados del torso 100×200.
Así un círculo sigue siendo un círculo cuando se pega al bloque. (0,0) es arriba a la izquierda de cada cara, mirándola desde afuera.
"""
import math, random
import numpy as np, skia
C = 512                                                            # píxeles por celda
FRENTE, ESPALDA, DER, IZQ, ARRIBA, ABAJO = range(6)

def color(c, a=1.):                                                # '#rrggbb' o (r,g,b) 0-255 → color de skia
    if isinstance(c, str): c = c.lstrip('#'); c = tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))
    return skia.Color(int(c[0]), int(c[1]), int(c[2]), int(round(255 * max(0, min(1, a)))))
def rgb(c): c = c.lstrip('#') if isinstance(c, str) else c; return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) if isinstance(c, str) else tuple(c)
def mezcla(a, b, t): a, b = rgb(a), rgb(b); return tuple(x + (y - x) * t for x, y in zip(a, b))
def oscuro(c, t=.35): return mezcla(c, (8, 6, 26), t)              # la sombra vira al azul, no al gris
def claro(c, t=.3): return mezcla(c, (255, 250, 236), t)           # la luz vira al crema, no al blanco puro
def pinta(c=None, a=1., grosor=None, borroso=0, modo=None, degrade=None):
    p = skia.Paint(AntiAlias=True)
    if c is not None: p.setColor(color(c, a))
    if grosor: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(grosor); p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    if borroso: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, borroso))
    if modo: p.setBlendMode(getattr(skia.BlendMode, 'k' + modo))
    if degrade: (x0, y0), (x1, y1), cs = degrade[:3]; p.setShader(skia.GradientShader.MakeLinear([skia.Point(x0, y0), skia.Point(x1, y1)], [color(k[0], k[1]) if isinstance(k, tuple) and len(k) == 2 else color(k) for k in cs], degrade[3] if len(degrade) > 3 else None))
    return p
def poli(P, cierra=True, suave=False):                             # polígono o curva suave por los puntos
    p = skia.Path(); P = [tuple(q) for q in P]
    if not suave:
        p.moveTo(*P[0]); [p.lineTo(*q) for q in P[1:]]
    else:
        n = len(P); q = lambda i: P[i % n] if cierra else P[max(0, min(n - 1, i))]; p.moveTo(*P[0])
        for i in range(n if cierra else n - 1): a, b, c, d = q(i - 1), q(i), q(i + 1), q(i + 2); p.cubicTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, *c)
    if cierra: p.close()
    return p
def trazo(P, ancho, punta=(0., 0.), n=28):                         # pincelada: gruesa en el medio, fina en las puntas (punta = grosor relativo al empezar y al terminar)
    P = np.array(P, float); t = np.linspace(0, 1, len(P)); T = np.linspace(0, 1, n)
    if len(P) > 2:
        from scipy.interpolate import CubicSpline
        Q = CubicSpline(t, P)(T)
    else: Q = np.stack([np.interp(T, t, P[:, k]) for k in (0, 1)], 1)
    d = np.gradient(Q, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; nrm = np.stack([-d[:, 1], d[:, 0]], 1); f = np.sin(np.pi * T) ** .6; f = np.maximum(f, np.where(T < .5, punta[0], punta[1])); w = (ancho / 2 * f)[:, None]
    return poli(np.vstack([Q + nrm * w, (Q - nrm * w)[::-1]]))

class Atlas:
    """Lienzo de una pieza. cara(i) devuelve el canvas de esa cara, ya recortado y en centímetros de stud."""
    def __init__(s, base, ancho=100, alto=200, fondo=100, semilla=1):
        s.sup = skia.Surface(3 * C, 2 * C); s.c = s.sup.getCanvas(); s.m = [(ancho, alto), (ancho, alto), (fondo, alto), (fondo, alto), (ancho, fondo), (ancho, fondo)]; s.az = random.Random(semilla); s.c.clear(color(base))
    def cara(s, i, f):                                             # f(canvas, ancho, alto)
        w, h = s.m[i]; s.c.save(); s.c.translate(i % 3 * C, i // 3 * C); s.c.clipRect(skia.Rect(0, 0, C, C)); s.c.scale(C / w, C / h); f(s.c, w, h); s.c.restore(); return s
    def costados(s, f): [s.cara(i, f) for i in range(4)]; return s # las 4 caras verticales
    def todas(s, f): [s.cara(i, f) for i in range(6)]; return s
    def volumen(s, c, fuerza=.42):                                 # sombra pintada: más oscuro abajo y en los bordes; es lo que saca el aspecto de plástico
        def f(k, w, h):
            k.drawRect(skia.Rect(0, 0, w, h), pinta(degrade=((0, 0), (0, h), [(oscuro(c, .8), 0), (oscuro(c, .8), .10 * fuerza), (oscuro(c, .8), fuerza)], [0, .5, 1])))
            for x in (0, w): k.drawRect(skia.Rect(x - 5, 0, x + 5, h), pinta(oscuro(c, .8), .5 * fuerza, borroso=5))
        return s.costados(f)
    def pliegues(s, c, n=7, zona=(20, 185), largo=(24, 62), ancho=(3, 8)):   # arrugas: pinceladas que nacen en un borde y se afinan, con su luz al lado
        def f(k, w, h):
            for _ in range(n):
                x = s.az.choice((0, w)); y = s.az.uniform(*zona); l = s.az.uniform(*largo) * (1 if x == 0 else -1); d = s.az.uniform(-26, 26); g = s.az.uniform(*ancho); P = [(x - math.copysign(6, l), y), (x + l * .5, y + d * .3 + 5), (x + l, y + d)]
                k.drawPath(trazo(P, g, (1, 0)), pinta(oscuro(c, .55), .55, borroso=.6)); k.drawPath(trazo([(a, b - g * .75) for a, b in P], g * .45, (1, 0)), pinta(claro(c, .35), .38, borroso=.4))
        return s.costados(f)
    def imagen(s): return np.array(s.sup.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType))

# ---------------------------------------------------------------- prendas: devuelven {pieza: matriz RGBA}
def buzo(base, detalle='#e8e8f0', remera='#d9d9e4', logo=None, piel='#f0b48c', semilla=3):   # buzo con capucha y cierre
    t = Atlas(base, 200, 200, 100, semilla); t.pliegues(base, 6, (60, 170), (30, 80), (4, 9)).volumen(base)
    def frente(k, w, h):
        k.drawPath(poli([(62, -4), (138, -4), (108, 52), (92, 52)]), pinta(remera)); k.drawPath(poli([(74, -4), (126, -4), (100, 26)], suave=False), pinta(oscuro(remera, .45), .8))
        for s in (-1, 1): k.drawPath(poli([(100 + s * 44, -4), (100 + s * 26, -4), (100 + s * 3, 56), (100 + s * 14, 66), (100 + s * 52, 18)], suave=True), pinta(claro(base, .10))); k.drawPath(trazo([(100 + s * 26, -2), (100 + s * 14, 34), (100 + s * 3, 58)], 3), pinta(oscuro(base, .7))); k.drawPath(trazo([(100 + s * 17, 40), (100 + s * 20, 70), (100 + s * 16, 96)], 3.4, (1, 1)), pinta(detalle)); k.drawCircle(100 + s * 16, 98, 3.4, pinta(detalle))
        k.drawLine(100, 56, 100, 200, pinta(oscuro(base, .75), 1, 3.6)); k.drawLine(101.4, 56, 101.4, 200, pinta(detalle, .75, 1.1))
        for s in (-1, 1): k.drawPath(poli([(100 + s * 6, 128), (100 + s * 52, 128), (100 + s * 74, 176), (100 + s * 6, 176)]), pinta(claro(base, .05))); k.drawPath(poli([(100 + s * 52, 128), (100 + s * 74, 176)], False), pinta(detalle, .9, 2.2)); k.drawPath(poli([(100 + s * 6, 176), (100 + s * 74, 176)], False), pinta(oscuro(base, .7), .8, 2))
        k.drawRect(skia.Rect(0, 184, 200, 200), pinta(oscuro(base, .35))); [k.drawLine(x, 185, x, 200, pinta(oscuro(base, .65), .7, 1.2)) for x in range(4, 200, 7)]
        if logo: logo(k, 146, 84)
    t.cara(FRENTE, frente)
    def atras(k, w, h): k.drawPath(poli([(30, -6), (170, -6), (150, 60), (100, 84), (50, 60)], suave=True), pinta(claro(base, .08))); k.drawPath(poli([(30, -6), (50, 60), (100, 84), (150, 60), (170, -6)], False, True), pinta(oscuro(base, .75), .9, 3)); k.drawRect(skia.Rect(0, 184, 200, 200), pinta(oscuro(base, .35)))
    t.cara(ESPALDA, atras); R = {0: t.imagen()}
    for i in (2, 3): R[i] = manga(base, piel, detalle, semilla + i)
    return R
def manga(base, piel, detalle=None, semilla=1, corte=150, puno=12, dibujo=None):   # brazo con manga hasta «corte» y la mano de piel
    a = Atlas(base, semilla=semilla); a.pliegues(base, 6, (15, corte - 12), (28, 66), (4, 9)).volumen(base, .3)
    def f(k, w, h):
        if detalle: k.drawRect(skia.Rect(0, corte - 34, w, corte - 27), pinta(detalle, .95))
        k.drawRect(skia.Rect(0, corte - puno, w, corte), pinta(oscuro(base, .4))); [k.drawLine(x, corte - puno, x, corte, pinta(oscuro(base, .7), .7, 1.2)) for x in range(4, w, 7)]
        k.drawRect(skia.Rect(0, corte, w, h), pinta(degrade=((0, corte), (0, h), [oscuro(piel, .42), piel, claro(piel, .12)], [0, .3, 1])))
    a.costados(f)
    if dibujo: a.cara(FRENTE, dibujo)
    return a.cara(ABAJO, lambda k, w, h: mano(k, w, h, piel)).imagen()
def mano(k, w, h, piel):                                           # la cara de abajo del brazo es el puño: borde más oscuro y centro iluminado, como en los GFX
    k.drawRect(skia.Rect(0, 0, w, h), pinta(piel)); p = skia.Paint(AntiAlias=True); p.setShader(skia.GradientShader.MakeRadial(skia.Point(w * .45, h * .4), w * .72, [color(claro(piel, .38)), color(piel), color(mezcla(piel, (196, 66, 40), .45))], [0, .55, 1])); k.drawRect(skia.Rect(0, 0, w, h), p)
def kimono(base, borde='#f0e2c8', faja='#c8322e', pecho=None, piel='#f0b48c', semilla=5):
    t = Atlas(base, 200, 200, 100, semilla); t.pliegues(base, 7, (30, 130), (34, 84), (4, 10)).volumen(base)
    def frente(k, w, h):
        k.drawPath(poli([(66, -4), (134, -4), (98, 84)]), pinta(pecho or piel)); k.drawPath(poli([(66, -4), (134, -4), (98, 84)]), pinta(degrade=((0, 0), (0, 84), [(oscuro(piel, .7), .55), (oscuro(piel, .7), 0)])))
        k.drawPath(trazo([(98, 22), (97, 44), (99, 70)], 2.6), pinta(oscuro(piel, .6), .6))
        for P, z in (([(140, -6), (118, 40), (84, 104), (60, 140)], 0), ([(60, -6), (84, 42), (118, 100), (146, 142)], 1)): k.drawPath(poli(P, False, True), pinta(oscuro(base, .8), 1, 21)); k.drawPath(poli(P, False, True), pinta(borde, 1, 16)); k.drawPath(poli([(a + 4, b) for a, b in P], False, True), pinta(oscuro(borde, .4), .5, 3))
        k.drawRect(skia.Rect(0, 134, 200, 164), pinta(faja)); k.drawRect(skia.Rect(0, 134, 200, 164), pinta(degrade=((0, 134), (0, 164), [(claro(faja, .4), .5), (faja, 0), (oscuro(faja, .7), .7)])))
        [k.drawLine(0, y, 200, y + 2, pinta(oscuro(faja, .7), .7, 1.6)) for y in (143, 153)]; k.drawPath(poli([(84, 130), (118, 132), (120, 168), (82, 166)], suave=True), pinta(claro(faja, .1))); k.drawPath(poli([(84, 130), (118, 132), (120, 168), (82, 166)], suave=True), pinta(oscuro(faja, .7), .9, 2)); [k.drawPath(poli([(92 + s, 164), (108 + s, 164), (112 + s * 1.7, 202), (90 + s * 1.7, 202)]), pinta(mezcla(faja, (0, 0, 0), .1 if s < 0 else .28))) for s in (-9, 9)]
    t.cara(FRENTE, frente); t.cara(ESPALDA, lambda k, w, h: (k.drawRect(skia.Rect(0, 134, 200, 164), pinta(faja)), k.drawPath(poli([(66, -4), (100, 16), (134, -4)], False), pinta(borde, 1, 14))))
    for i in (DER, IZQ): t.cara(i, lambda k, w, h: k.drawRect(skia.Rect(0, 134, w, 164), pinta(oscuro(faja, .2))))
    R = {0: t.imagen()}
    for i in (2, 3): R[i] = manga(base, piel, borde, semilla + i, 128, 0)
    return R
def campera(base, remera='#f2f2f2', franja='#ffd23a', dibujo=None, piel='#f0b48c', semilla=7):   # campera abierta sobre una remera
    t = Atlas(base, 200, 200, 100, semilla); t.pliegues(base, 6, (40, 180), (26, 60), (4, 9)).volumen(base)
    def frente(k, w, h):
        k.drawPath(poli([(58, -4), (142, -4), (134, 204), (66, 204)]), pinta(remera)); k.drawPath(poli([(74, -4), (126, -4), (100, 22)], suave=True), pinta(piel)); k.drawPath(poli([(74, -4), (100, 21), (126, -4)], False, True), pinta(oscuro(remera, .4), .9, 4))
        [k.drawPath(trazo([(70, y), (94, y + 12), (126, y + 4)], 6), pinta(oscuro(remera, .4), .4, borroso=.6)) for y in (112, 150, 176)]
        if dibujo: dibujo(k, 100, 78)
        for s in (-1, 1): k.drawPath(poli([(100 + s * 46, -4), (100 + s * 24, -4), (100 + s * 32, 46), (100 + s * 62, 34)]), pinta(claro(base, .14))); k.drawPath(poli([(100 + s * 24, -4), (100 + s * 32, 46), (100 + s * 62, 34)], False), pinta(oscuro(base, .75), .9, 2.4)); k.drawPath(poli([(100 + s * 31, 44), (100 + s * 35, 204)], False), pinta(franja, 1, 4.5)); k.drawPath(poli([(100 + s * 27, 44), (100 + s * 31, 204)], False), pinta(oscuro(remera, .7), .55, 5, borroso=1.4))
        k.drawRect(skia.Rect(0, 186, 66, 200), pinta(oscuro(base, .4))); k.drawRect(skia.Rect(134, 186, 200, 200), pinta(oscuro(base, .4)))
    t.cara(FRENTE, frente); R = {0: t.imagen()}
    for i in (2, 3): R[i] = manga(base, piel, franja, semilla + i)
    return R
def pantalon(base, zapato='#23232c', suela='#f4f4f4', franja=None, detalle=None, semilla=9):
    R = {}
    for i in (4, 5):
        a = Atlas(base, semilla=semilla + i); a.pliegues(base, 7, (16, 140), (28, 70), (4, 10)).volumen(base, .3)
        def f(k, w, h):
            if franja: k.drawRect(skia.Rect(w * .42, 0, w * .58, 152), pinta(franja, .95))
            k.drawRect(skia.Rect(0, 146, w, 154), pinta(oscuro(base, .5))); k.drawRect(skia.Rect(0, 154, w, h), pinta(zapato)); k.drawRect(skia.Rect(0, 184, w, h), pinta(suela)); k.drawRect(skia.Rect(0, 182, w, 185), pinta(oscuro(zapato, .7)))
        a.costados(f)
        def fr(k, w, h):
            [k.drawLine(28, y, 72, y, pinta(suela, .95, 3.4)) for y in (161, 168, 175)]; k.drawRect(skia.Rect(0, 184, w, h), pinta(suela))
            if detalle: detalle(k, 50, 80)
        R[i] = a.cara(FRENTE, fr).cara(ABAJO, lambda k, w, h: k.drawRect(skia.Rect(0, 0, w, h), pinta(oscuro(suela, .5)))).imagen()
    return R
def viste(*prendas): R = {}; [R.update(p) for p in prendas]; return R

# ---------------------------------------------------------------- caras: lienzo transparente de 1024 que envuelve el frente de la cabeza
def cara(tipo='serio', iris='#2f7bff', ceja='#1a1420', piel='#f0b48c', brillo=False, marca=None):
    """tipos: serio, furia, grito, sonrisa, picara, miedo, dolor. El cero es el centro de la cara; x de −50 a 50, y de −50 a 50 (abajo positivo)."""
    S = skia.Surface(1024, 1024); k = S.getCanvas(); k.clear(0); k.translate(512, 512); k.scale(10.24, 10.24); NEG = '#130d18'
    def ojo(s, alto=11, ancho=9, x=17, y=-4, caida=0, pupila=1., cerrado=False, blanco='#ffffff'):
        k.save(); k.translate(s * x, y); k.scale(s, 1)             # se dibuja el de un lado y se espeja: hacia afuera es +x
        if cerrado: k.drawPath(trazo([(-ancho, 2), (0, -4), (ancho, 3)], 4.4, (.3, .3)), pinta(NEG)); k.restore(); return
        F = poli([(-ancho, -alto * .30 + caida), (-ancho * .2, -alto * .80 + caida * .3), (ancho * .85, -alto * .72 - caida * .5), (ancho, alto * .1), (ancho * .55, alto * .72), (-ancho * .5, alto * .74), (-ancho * .92, alto * .25)], suave=True); k.drawPath(F, pinta(blanco)); k.save(); k.clipPath(F, True)
        k.drawPath(poli([(-ancho * 1.2, -alto), (ancho * 1.2, -alto), (ancho * 1.2, -alto * .35), (-ancho * 1.2, -alto * .1 + caida)]), pinta('#8e8bb4', .55))
        k.drawOval(skia.Rect.MakeXYWH(-4.6 * pupila - .6, -7.4 * pupila, 9.2 * pupila, 14.2 * pupila), pinta(oscuro(iris, .72))); k.drawOval(skia.Rect.MakeXYWH(-3.7 * pupila - .6, -1.6 * pupila, 7.4 * pupila, 7.6 * pupila), pinta(claro(iris, .25))); k.drawOval(skia.Rect.MakeXYWH(-2.1 * pupila - .6, -4 * pupila, 4.2 * pupila, 6.6 * pupila), pinta(NEG)); k.drawCircle(1.6 * pupila * s, -3.4 * pupila, 1.9 * pupila, pinta('#ffffff')); k.drawCircle(-2.2 * pupila * s, 2.9 * pupila, .95 * pupila, pinta('#ffffff', .9)); k.restore()
        k.drawPath(trazo([(-ancho * 1.05, -alto * .24 + caida), (-ancho * .2, -alto * .84 + caida * .3), (ancho * .85, -alto * .74 - caida * .5), (ancho * 1.35, -alto * .30)], 4.6, (.35, .1)), pinta(NEG)); k.drawPath(trazo([(-ancho * .4, alto * .76), (ancho * .2, alto * .80), (ancho * .75, alto * .58)], 1.8), pinta(NEG)); k.restore()
    def cejas(y, dy, g=5.4, x=(7, 28)): [k.drawPath(trazo([(s * x[0], y + dy), (s * (x[0] + x[1]) / 2, y - 1.5), (s * x[1], y - dy * .4)], g, (.75, .12)), pinta(ceja)) for s in (-1, 1)]
    def boca(P, dientes=True, lengua=True):
        F = poli(P, suave=True); k.drawPath(F, pinta('#4a0d1c')); k.save(); k.clipPath(F, True); b = F.getBounds()
        if lengua: k.drawOval(skia.Rect.MakeLTRB(b.left() + b.width() * .18, b.bottom() - b.height() * .42, b.right() - b.width() * .18, b.bottom() + b.height() * .35), pinta('#ff6a70'))
        if dientes: k.drawRect(skia.Rect.MakeLTRB(b.left(), b.top() - 1, b.right(), b.top() + b.height() * .26), pinta('#ffffff')); k.drawRect(skia.Rect.MakeLTRB(b.left(), b.bottom() - b.height() * .10, b.right(), b.bottom() + 1), pinta('#f2f2ff'))
        k.restore(); k.drawPath(F, pinta(NEG, 1, 2.6))
    def dentadura(P, filas=True):                                  # sonrisa apretada con separaciones
        F = poli(P, suave=True); k.drawPath(F, pinta('#ffffff')); k.save(); k.clipPath(F, True); b = F.getBounds(); k.drawRect(skia.Rect.MakeLTRB(b.left(), b.centerY() + b.height() * .1, b.right(), b.bottom()), pinta('#c9cbe6', .6)); [k.drawLine(b.left() + b.width() * i / 8, b.top(), b.left() + b.width() * i / 8, b.bottom(), pinta('#6b6a86', .8, .9)) for i in range(1, 8)]; k.drawPath(trazo([(b.left(), b.centerY() - 1), (b.centerX(), b.centerY() + 2), (b.right(), b.centerY() - 1)], 1.6, (1, 1)), pinta(NEG)); k.restore(); k.drawPath(F, pinta(NEG, 1, 2.6))
    def sombra_ojos(a=.5): k.drawPath(poli([(-34, -26), (34, -26), (32, -4), (6, 4), (0, -2), (-6, 4), (-32, -4)], suave=True), pinta(oscuro(piel, .62), a, borroso=2.4))
    if tipo == 'serio': [ojo(s, 10, 9, caida=1.4) for s in (-1, 1)]; cejas(-15, 2.8); k.drawPath(trazo([(-9, 24), (0, 22), (9, 24)], 2.8, (.3, .3)), pinta(NEG))
    if tipo == 'furia': sombra_ojos(); [ojo(s, 9.5, 10, caida=3.6, pupila=.8) for s in (-1, 1)]; cejas(-15, 7.5, 7); dentadura([(-17, 16), (0, 19), (17, 16), (15, 29), (0, 32), (-15, 29)]); [k.drawPath(trazo([(s * 3, -14), (s * 2, -9), (s * 4, -4)], 1.8), pinta(NEG, .8)) for s in (-1, 1)]
    if tipo == 'grito': sombra_ojos(.4); [ojo(s, 13, 10, y=-7, caida=2.6, pupila=.7) for s in (-1, 1)]; cejas(-21, 6, 6.6); boca([(-15, 11), (0, 8), (15, 11), (18, 24), (10, 40), (-10, 40), (-18, 24)])
    if tipo == 'sonrisa': [ojo(s, 12, 9.5) for s in (-1, 1)]; cejas(-20, -1.5, 4.6); boca([(-17, 13), (0, 15), (17, 13), (11, 28), (0, 33), (-11, 28)])
    if tipo == 'picara': ojo(-1, 9, 9.5, caida=2.4); ojo(1, 9, 9.5, caida=2.4); cejas(-15, 4.6, 5.6); dentadura([(-13, 20), (4, 21), (20, 12), (17, 24), (3, 29), (-10, 26)]); k.drawPath(trazo([(20, 9), (23, 13), (21, 18)], 2), pinta(NEG))
    if tipo == 'miedo': [ojo(s, 14, 10, y=-6, caida=-2, pupila=.42) for s in (-1, 1)]; cejas(-24, -5, 4.6); boca([(-13, 16), (-5, 13), (4, 15), (13, 13), (15, 27), (6, 32), (-4, 29), (-14, 31)]); k.drawPath(poli([(33, -18), (37.5, -7), (33, -2.5), (28.5, -7)], suave=True), pinta('#7fd0ff', .95)); k.drawPath(poli([(33, -18), (37.5, -7), (33, -2.5), (28.5, -7)], suave=True), pinta(NEG, .9, 1.4))
    if tipo == 'dolor': [k.drawPath(poli([(s * 9, -12), (s * 24, -4), (s * 9, 4)], False), pinta(NEG, 1, 4.4)) for s in (-1, 1)]; cejas(-21, -4, 5); dentadura([(-15, 17), (0, 14), (15, 17), (13, 29), (0, 27), (-13, 29)])
    if brillo: [k.drawOval(skia.Rect.MakeXYWH(s * 17 - 9, -12, 18, 16), pinta(claro(iris, .5), .55, borroso=3.6, modo='Plus')) for s in (-1, 1)]
    if marca: marca(k)
    return np.array(S.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType))
def cicatriz(k): k.drawPath(trazo([(24, -24), (19, -6), (22, 12)], 3.2), pinta('#8c3238')); [k.drawPath(trazo([(17, y), (26, y - 2)], 1.4), pinta('#8c3238')) for y in (-14, -4, 5)]
# ---------------------------------------------------------------- dibujos para remeras y buzos
def rayo(c='#ffd23a', t=1.): return lambda k, x, y: (k.drawPath(poli([(x + a * t, y + b * t) for a, b in ((4, -22), (-14, 3), (-3, 3), (-7, 22), (14, -5), (2, -5), (10, -22))]), pinta('#130d18', 1, 4 * t)), k.drawPath(poli([(x + a * t, y + b * t) for a, b in ((4, -22), (-14, 3), (-3, 3), (-7, 22), (14, -5), (2, -5), (10, -22))]), pinta(c)))
def estrella(c='#ff4d5e', t=1., puntas=5): return lambda k, x, y: k.drawPath(poli([(x + (18 if i % 2 == 0 else 7.6) * t * math.sin(i * math.pi / puntas), y - (18 if i % 2 == 0 else 7.6) * t * math.cos(i * math.pi / puntas)) for i in range(2 * puntas)]), pinta(c))
def calavera(c='#f4f4ff', t=1.): return lambda k, x, y: (k.drawOval(skia.Rect.MakeXYWH(x - 17 * t, y - 20 * t, 34 * t, 30 * t), pinta(c)), k.drawRoundRect(skia.Rect.MakeXYWH(x - 9 * t, y + 4 * t, 18 * t, 14 * t), 3, 3, pinta(c)), [k.drawCircle(x + s * 7 * t, y - 4 * t, 5 * t, pinta('#130d18')) for s in (-1, 1)], [k.drawLine(x + d * t, y + 9 * t, x + d * t, y + 18 * t, pinta('#130d18', 1, 1.6 * t)) for d in (-4, 0, 4)])
