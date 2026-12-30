"""Los dibujos de los ocho golpes. Los corre hace.py:  python3 herramientas/hace.py herramientas/golpes.py SALIDA --nombre golpes --receta codigo/GolpesR.luau
Cada lámina devuelve intensidad (alto, ancho); cada malla (puntos, caras, tono) en studs, con el golpe yendo hacia +Y."""
from trazos import *
TAU = 2 * math.pi

# ═════════ LÁMINAS
def chorro(k, n=4):
    """columna que sale para arriba y se deshilacha en mechones, con huecos oscuros entre medio: gancho. El origen está abajo en el medio"""
    escena(192, 384); R = np.random.default_rng(40); L = []; fa = k / n; me = np.array([-.62, -.36, -.13, .10, .33, .58]); al = np.array([.62, .86, .74, 1., .70, .82])          # mechones: hacia dónde abre cada uno y qué tan alto llega
    for i in range(250):
        m = i % 6; an = me[m] * .30 + R.normal() * .030; u0 = (R.random() + fa) % 1.; la = R.uniform(.4, 1.3); u = np.linspace(0, 1, 60); y = (1.5 * u0 + la * u * 1.7) * al[m]; q = y / 3.5; x = an * y ** .85 * (1.25 - .35 * q) + R.normal() * .02 + .035 * np.sin(y * 3 + m * 2 + k * 1.57)
        P = np.stack([x, y - 1.86], 1); P = P + viento(P * [2., .8], 5, 1.8) * [.07, .02] * np.clip(q * 2, 0, 1)[:, None]; P[:, 0] = np.clip(P[:, 0], -.86, .86); vi = 1 - ss(.45, .98, q / al[m]); g = R.random() < .16
        L.append((P, (.020 if g else .0065) * panza(u, 1.2) * R.uniform(.5, 1.6) * (1 + .8 * q), panza(u) * vi * (R.uniform(.10, .3) if g else R.uniform(.2, 1.7)) * (1.25 - .8 * q)))
    for i in range(9):                                                                      # el corazón macizo, que muere antes que el resto
        u = np.linspace(0, 1, 50); y = R.uniform(.8, 1.9) * u; x = R.normal() * .04 * (1 + 1.2 * u) + .03 * np.sin(u * 7 + i + k * 1.6); L.append((np.stack([x, y - 1.88], 1), .032 * (1 - u) ** .7 + .002, 1.6 * (1 - u) ** .8))
    hilos(L); I = rinde(); return borde(halo(I, (.22, .16, .08), (.008, .022, .05)), .04)
def corte(k):
    """tajo recto y larguísimo, parado: filo casi blanco de un lado y hilos que se abren del otro"""
    escena(128, 384); R = np.random.default_rng(60 + k); L = []; cu = lambda v: .20 * (1 - v * v) - .10
    for i in range(300):
        q = R.random() ** 1.8; c = 2.75 * (1 - .45 * q) * R.uniform(.45, 1.); m = R.normal() * .45 * (.3 + q); y = np.clip(np.linspace(m - c, m + c, 90), -2.85, 2.85); v = y / 2.85; g = np.clip(1 - v * v, 0, 1) ** .7 * panza(np.linspace(0, 1, 90), .5)
        x = cu(v) - q * .52 * g + .012 * np.sin(y * R.uniform(2, 6) + i); L.append((np.stack([x, y], 1), R.uniform(.004, .013) * g * (1.7 - q), g * (2.0 * np.exp(-(q / .10) ** 2) + .34 * (1 - q) * R.uniform(.1, 2.) * (R.random() < .75))))
    for i in range(60):
        y0 = R.uniform(-2.3, 2.); y = np.linspace(y0, y0 + R.uniform(.3, 1.1), 24); u = np.linspace(0, 1, 24); L.append((np.stack([cu(y / 2.85) + R.uniform(.02, .16) + R.uniform(-.05, .22) * u, y], 1), R.uniform(.003, .009) * panza(u), panza(u) * R.uniform(.4, 2.)))
    hilos(L); return borde(halo(rinde(), (.32, .22, .1), (.008, .02, .045)), .04)
def rotura(k):
    """pared que se parte: grietas encendidas, anillos rotos y el centro hundido"""
    escena(320, 320); R = np.random.default_rng(80 + k); L = []; n = 11
    def va(p, a, l, w, h):
        q = quebrado(p, p + np.array([math.cos(a), math.sin(a)]) * l, R, .15, 4); u = np.linspace(0, 1, len(q)); L.append((q, w * (1 - .8 * u), (2.6 - 2.1 * u) * np.clip(1.12 - np.hypot(q[:, 0], q[:, 1]), 0, 1)))
        if h > 0:
            for _ in range(R.integers(2, 4)): va(q[R.integers(3, len(q) - 1)], a + R.choice([-1, 1]) * R.uniform(.4, 1.1), l * R.uniform(.3, .55), w * .6, h - 1)
    A = np.sort(np.arange(n) * TAU / n + R.uniform(-.24, .24, n)); La = R.uniform(.45, .92, n)
    for a, l in zip(A, La): va(np.array([math.cos(a), math.sin(a)]) * .06, a, l, R.uniform(.011, .020), 2)
    for r in (.24, .46, .68):                                                               # telaraña: tramos entre grieta y grieta, algunos faltan
        for i in range(n):
            if R.random() < .28: continue
            a, b = A[i], A[(i + 1) % n] + (TAU if i == n - 1 else 0); q = quebrado(np.array([math.cos(a), math.sin(a)]) * r * R.uniform(.85, 1.15), np.array([math.cos(b), math.sin(b)]) * r * R.uniform(.85, 1.15), R, .16, 3); L.append((q, .0065 * (1.3 - r), 1.9 * (1.05 - r)))
    for i in range(240):                                                                    # pinceladas de empuje hacia afuera
        a = R.random() * TAU; r0 = R.uniform(.12, .5); l = R.uniform(.1, .45); u = np.linspace(0, 1, 16); r = r0 + l * u; L.append((np.stack([np.cos(a) * r, np.sin(a) * r], 1), R.uniform(.0018, .008) * panza(u), panza(u) * R.uniform(.15, 1.5) * (1.1 - r0)))
    hilos(L); I = rinde(); y, x = np.mgrid[-1:1:320j, -1:1:320j]; r = np.hypot(x, y); return borde((halo(I, (.4, .3, .16), (.008, .022, .06)) + 2.6 * np.exp(-(r / .10) ** 2) + .5 * np.exp(-(r / .26) ** 2)) * (1 - ss(.86, 1, r)), .02)
def escudo(k):
    """pared de aire curvada que frena el golpe: borde macizo del lado del que pega (derecha), nervios hacia adentro"""
    escena(352, 320); R = np.random.default_rng(100 + k); L = []; e = lambda a, r: np.stack([-.62 + np.cos(a) * r * 1.32, np.sin(a) * r * .86], 1)
    for i in range(330):
        q = R.random() ** 1.7; r = 1.02 - .30 * q; c = 2.3 * (.35 + .65 * R.random()); m = R.normal() * .30 * (1 + q); u = np.linspace(-1, 1, 70); a = np.clip(m + u * c / 2, -1.32, 1.32); g = np.clip(1 - (a / 1.32) ** 2, 0, 1) ** .6 * np.cos(u * np.pi / 2) ** .6; L.append((e(a, r + .02 * np.sin(a * 5 + i)), R.uniform(.0022, .0085) * g * (1.7 - q), g * (2.1 * np.exp(-(q / .10) ** 2) + .30 * R.uniform(.1, 1.9))))
    for i in range(170):                                                                    # nervios que vienen de atrás
        a = R.uniform(-1.15, 1.15); r1 = R.uniform(.72, 1.); l = R.uniform(.15, .6); u = np.linspace(0, 1, 24); aa = a + .10 * (u - 1) * R.normal(); L.append((e(aa, r1 - l * (1 - u)), R.uniform(.0018, .007) * u, u ** 1.5 * R.uniform(.2, 1.5) * (1 - (a / 1.25) ** 2)))
    for i in range(46):                                                                     # chispazos que rebotan hacia afuera
        a = R.normal() * .55; u = np.linspace(0, 1, 16); r = 1.03 + R.uniform(.05, .22) * u; L.append((e(a + R.normal() * .25 * u, r), R.uniform(.003, .008) * (1 - u), 2.4 * (1 - u)))
    hilos(L); return borde(halo(rinde(), (.36, .26, .14), (.008, .024, .06)), .05)
def onda(k):
    """aire que se abre: aro roto con púas de presión hacia afuera"""
    escena(256, 256); R = np.random.default_rng(120 + k); L = []; hu = R.random(3) * TAU
    for i in range(330):
        a0 = R.random() * TAU
        if min(abs((a0 - h + math.pi) % TAU - math.pi) for h in hu) < .42 and R.random() < .95: continue
        q = R.random() ** 1.3; r = .74 - .17 * q; a = np.linspace(a0, a0 + R.uniform(.35, 1.15), 40); u = np.linspace(0, 1, 40); g = panza(u, .6); L.append((np.stack([np.cos(a), np.sin(a)], 1) * (r + .05 * u * R.normal() + .02 * np.sin(a * 3 + k))[:, None], R.uniform(.0016, .0052) * g * (1.6 - q), g * (2.2 * np.exp(-(q / .10) ** 2) + .34 * R.uniform(.1, 1.7))))
    for i in range(70):
        a = R.random() * TAU; u = np.linspace(0, 1, 16); r = R.uniform(.62, .76) + R.uniform(.06, .24) * u; aa = a + .22 * u; L.append((np.stack([np.cos(aa) * r, np.sin(aa) * r], 1), R.uniform(.002, .0085) * (1 - u) ** .8, 1.7 * (1 - u) * R.random()))
    hilos(L); return borde(halo(rinde()), .05)
def pique(k):
    """contacto corto y desparejo: punta caliente a la izquierda y cola hacia la derecha. Para seguidillas"""
    escena(128, 128); R = np.random.default_rng(140 + k); L = []; c = np.array([-.46, R.uniform(-.06, .06)])
    for i in range(120):
        a = R.normal() * (.34 if i % 4 else 1.5); l = R.uniform(.3, 1.4) * math.exp(-(a / .7) ** 2) + R.uniform(.12, .34); u = np.linspace(0, 1, 24); L.append((c + np.stack([np.cos(a) * u * l, np.sin(a) * u * l + .10 * R.normal() * u * u], 1), R.uniform(.004, .022) * (1 - u) ** .8, 2.4 * (1 - u) ** .7 * R.uniform(.2, 1.3)))
    for i in range(6): a = i * TAU / 6 + R.uniform(-.4, .4); u = np.linspace(0, 1, 20); l = R.uniform(.22, .46); L.append((c + np.stack([np.cos(a) * u * l, np.sin(a) * u * l], 1), .035 * (1 - u) ** 1.4, 4 * (1 - u)))
    hilos(L); I = rinde(); y, x = np.mgrid[1:-1:128j, -1:1:128j]; return borde(halo(I, (.4, .3, .16), (.014, .04, .09)) + 4 * np.exp(-(np.hypot(x - c[0], y - c[1]) / .10) ** 2), .05)
def polvo(k):
    """bocanada redonda con remolinos, sin puntas. Se tiñe de gris o del color del poder apagado"""
    escena(128, 128); R = np.random.default_rng(160); L = []; fa = k * .5
    for i in range(130):
        a = R.random() * TAU; r = .62 * R.random() ** .5; p = np.array([math.cos(a), math.sin(a)]) * r; s = R.choice([-1, 1]); q = R.uniform(.08, .24); t = np.linspace(0, R.uniform(2., 5.), 30) + a + fa * s; u = np.linspace(0, 1, 30); L.append((p + np.stack([np.cos(t * s), np.sin(t * s)], 1) * (q * (1 - .5 * u))[:, None], R.uniform(.01, .055) * panza(u), panza(u) * R.uniform(.05, .34) * (1.2 - r)))
    hilos(L); I = rinde(); y, x = np.mgrid[-1:1:128j, -1:1:128j]; b = np.hypot(x, y + .05) + .16 * (ruido(128, 128, 5, 5, 7 + k) - .5) * 2; return borde((.8 * I + .9 * cv2.GaussianBlur(I, (0, 0), 5) + .18) * (1 - ss(.55, .92, b)), .04)
def filo(k):
    """raya de velocidad acostada"""
    escena(256, 64); R = np.random.default_rng(180 + k); L = []
    for i in range(40): y = R.normal() * .045; c = R.uniform(.25, .95); m = R.uniform(-.3, .3) * (1 - c); x = np.clip(np.linspace(m - c, m + c, 40), -.95, .95); u = np.linspace(0, 1, 40); L.append((np.stack([x, np.full(40, y) * (1 - .5 * u)], 1), R.uniform(.002, .008) * panza(u), panza(u) * R.uniform(.3, 2.)))
    hilos(L); return borde(halo(rinde(), (.3, .2, .1), (.006, .014, .03)), .06)
# nombre: (función, cuadros, ancho, alto) y el lugar de cada cuadro en la hoja de 1024
HOJA = {'chorro': (chorro, [(i * 192, 0, 192, 384) for i in range(4)]), 'corte': (corte, [(768 + i * 128, 0, 128, 384) for i in range(2)]), 'rotura': (rotura, [(0, 384, 320, 320)]), 'escudo': (escudo, [(320 + i * 352, 384, 352, 320) for i in range(2)]),
        'onda': (onda, [(i * 256, 704, 256, 256) for i in range(2)]), 'pique': (pique, [(512 + i % 2 * 128, 704 + i // 2 * 128, 128, 128) for i in range(4)]), 'polvo': (polvo, [(768 + i % 2 * 128, 704 + i // 2 * 128, 128, 128) for i in range(4)]), 'filo': (filo, [(i * 256, 960, 256, 64) for i in range(4)])}

# ═════════ MALLAS. El nombre dice el tono: _osc_ sombra, _roj_ color del poder, _bla_ centro. _1 y _2 son dos dibujos que se alternan
def _arco(a0, ab, r, an, alto, sube=0., cae=.0):
    """cinta curvada alrededor del eje Y: ángulo a0..a0+ab, radio r, ancho an; alto = altura del medio de la cinta"""
    def f(u, v): a = a0 + ab * v; g = r + u * an * .55; h = alto + sube * v + u * an * .50 - cae * (v - .5) ** 2 * 4; return np.stack([np.cos(a) * g, h, np.sin(a) * g], -1)
    return f
def arco(s):
    """barrida: media vuelta larga de pinceladas anchas, con la cabeza cargada y la cola deshecha"""
    R = np.random.default_rng(200 + s); roj, bla, osc = [], [], []
    for i in range(6): r = R.uniform(5.0, 7.2); roj.append(trazo(_arco(R.uniform(-.2, .9), R.uniform(2.6, 3.9), r, R.uniform(.8, 1.6), R.uniform(-.8, .9), R.uniform(-.5, .5)), s * 100 + i, 1700, tono=lambda u, v, q: .40 + .20 * v, punta=(.72, .06), roto=.8, surcos=.42, flecos=.8, H=420, W=52, largo=5))
    for i in range(9): r = R.uniform(4.6, 8.2); roj.append(trazo(_arco(R.uniform(-.4, 1.6), R.uniform(1.4, 3.2), r, R.uniform(.05, .16), R.uniform(-1.3, 1.5), R.uniform(-.5, .5)), s * 100 + 20 + i, 130, tono=.62, punta=(.5, .3), roto=.4, surcos=0, flecos=.3, H=160, W=12, largo=4))
    for i in range(3): bla.append(trazo(_arco(R.uniform(.7, 1.2), R.uniform(2.3, 3.0), 6.0 + .45 * (i - 1), R.uniform(.7, 1.05), .35 * (i - 1), R.uniform(-.2, .2)), s * 100 + 40 + i, 1500, tono=.97, punta=(.8, .05), roto=.75, surcos=.40, flecos=.6, H=420, W=48, largo=5))
    for i in range(4): osc.append(trazo(_arco(R.uniform(-.3, .8), R.uniform(2.4, 3.6), R.uniform(6.6, 7.8), R.uniform(.7, 1.2), R.uniform(-1.2, .9)), s * 100 + 60 + i, 420, tono=.10, punta=(.7, .12), roto=.7, H=200, W=36, largo=4))
    return dict(roj=junta(roj), bla=junta(bla), osc=junta(osc))
def helice(s, L=22.):
    """taladro: pinceladas anchas que se retuercen media vuelta hacia adelante, con panza y cerradas en punta. Con más vueltas parece un resorte"""
    R = np.random.default_rng(300 + s); roj, bla, osc = [], [], []; f0 = R.random() * TAU
    def e(fi, gi, v0, v1, r, an):
        def f(u, v): q = v0 + (v1 - v0) * v; ra = r * (.36 + .95 * np.sin(np.pi * np.clip(q * .90 + .06, 0, 1)) ** .8); a = fi + gi * q + u * an * .5; return np.stack([np.cos(a) * ra, q * L, np.sin(a) * ra], -1)
        return f
    for i in range(6): roj.append(trazo(e(f0 + i * TAU / 6 + R.uniform(-.25, .25), 3.5, R.uniform(0, .16), R.uniform(.72, 1.), R.uniform(2.3, 3.1), R.uniform(.8, 1.35)), s * 100 + i, 1500, tono=lambda u, v, q: .40 + .20 * v, punta=(.45, .16), roto=.85, surcos=.46, flecos=.85, H=420, W=60, largo=4))
    for i in range(7): v0 = R.uniform(0, .4); roj.append(trazo(e(R.random() * TAU, 3.5, v0, v0 + R.uniform(.35, .65), R.uniform(2.9, 3.9), R.uniform(.05, .12)), s * 100 + 20 + i, 130, tono=.62, punta=(.5, .4), roto=.4, surcos=0, flecos=.3, H=180, W=12, largo=4))
    for i in range(3): bla.append(trazo(e(f0 + .4 + i * TAU / 3, 3.5, .03, R.uniform(.84, .99), 1.9, R.uniform(.9, 1.3)), s * 100 + 40 + i, 1300, tono=.97, punta=(.45, .14), roto=.8, surcos=.42, flecos=.6, H=420, W=54, largo=4))
    for i in range(4): osc.append(trazo(e(f0 + .7 + i * TAU / 4, 3.5, .0, R.uniform(.7, .95), 3.3, 1.2), s * 100 + 60 + i, 420, tono=.10, punta=(.4, .2), roto=.7, H=220, W=36, largo=4))
    return dict(roj=junta(roj), bla=junta(bla), osc=junta(osc))
def corona(s):
    """salpicadura del piso: pinceladas de largos muy distintos, volcadas todas para el mismo lado, con huecos. Nunca pareja: pareja parece una flor"""
    R = np.random.default_rng(400 + s); roj, bla, osc = [], [], []; hu = R.random() * TAU
    def g(fi, al, le, an, tu): # sale del piso, sube y se vuelca
        def f(u, v): r = 1.2 + le * (v ** 1.25) * .95; a = fi + tu * v * v + u * an / np.maximum(r, 1.2) * .6; h = al * np.sin(np.minimum(v * 1.9, 1.9)) * (1 - .16 * u * u); return np.stack([np.cos(a) * r, h, np.sin(a) * r], -1)
        return f
    n = 13
    for i in range(n):
        fi = hu + i * TAU / n + R.uniform(-.22, .22)
        if i in (3, 8): continue                                                            # huecos
        k = [1., .45, .72, .3][i % 4] * R.uniform(.85, 1.2); al, le = 6.4 * k, R.uniform(3.2, 6.2) * (.6 + .4 * k); an = R.uniform(1.5, 2.7) * (.6 + .4 * k); tu = R.uniform(.30, .85)
        roj.append(trazo(g(fi, al, le, an, tu), s * 100 + i, 900, tono=lambda u, v, q: .40 + .22 * v, punta=(.22, .42), roto=.8, surcos=.40, flecos=.8, H=260, W=48, largo=3))
        if i % 2 == 0: bla.append(trazo(g(fi + .05, al * .84, le * .82, an * .66, tu), s * 100 + 40 + i, 600, tono=.97, punta=(.2, .4), roto=.75, surcos=.38, flecos=.6, H=260, W=36, largo=3))
        if i % 3 == 1: osc.append(trazo(g(fi + .1, al * 1.15, le * 1.15, an * .9, tu * 1.1), s * 100 + 60 + i, 260, tono=.10, punta=(.3, .4), roto=.8, H=160, W=30, largo=3))
    return dict(roj=junta(roj), bla=junta(bla), osc=junta(osc))
def astillas(s, n=46):
    """pedazos que saltan hacia +Y: cascotes oscuros (osc) y su canto encendido (roj). Una malla sola que se agranda"""
    R = np.random.default_rng(500 + s); O, C = [], []
    for i in range(n):
        d = unit(np.array([R.normal() * .75, abs(R.normal()) * .7 + .25, R.normal() * .75])); c = d * R.uniform(2.5, 10.); e = R.uniform(.10, .42) * (1.5 if i % 9 == 0 else 1); q = np.linalg.qr(R.normal(size=(3, 3)))[0]
        P = np.array([[-1, -.6, -.5], [1, -.8, -.4], [.7, .7, -.6], [-.8, .8, -.3], [-.7, -.5, .6], [.8, -.6, .5], [.5, .6, .7], [-.6, .5, .5]]) * (1 + .3 * R.normal(size=(8, 3))); F = np.array([(0, 2, 1), (0, 3, 2), (4, 5, 6), (4, 6, 7), (0, 1, 5), (0, 5, 4), (1, 2, 6), (1, 6, 5), (2, 3, 7), (2, 7, 6), (3, 0, 4), (3, 4, 7)]); X = (P * e) @ q.T + c
        O.append((X, F, np.full(8, .12))); j = np.argsort(X @ -d)[:3]; X2 = (P * e * 1.13) @ q.T + c; ca = [f for f in F if (X2[f].mean(0) - c) @ d < 0][:4]; us, inv = np.unique(ca, return_inverse=True); C.append((X2[us], inv.reshape(-1, 3), np.full(len(us), .7)))   # el canto que mira al golpe
    return dict(osc=junta(O), roj=junta(C))
MALLA = {'arco': arco, 'helice': helice, 'corona': corona, 'astillas': astillas}
UNA = ('astillas',)
