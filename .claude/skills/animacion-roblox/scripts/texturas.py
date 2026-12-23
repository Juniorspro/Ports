"""Dibuja las texturas de los efectos (todo por código, con semilla). texturas.py carpeta_salida [nombres…]
Las que se recolorean guardan en R=G=B la «temperatura» (0 negro … 1 lo más brillante) y en A la opacidad; el material de Blender les pone el color."""
import sys, math, numpy as np, cv2
def ruido(h, w, f, sem=0, oct=4, caida=.55):                        # fractal periódico (se repite en los dos ejes); f = manchas por alto
    G = np.random.default_rng(sem); fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.fftfreq(w)[None] * w * h / w; r = np.hypot(fx, fy); o = 0.
    for k in range(oct): c = f * 2 ** k; F = np.exp(-((r - c) / (c * .45)) ** 2) * np.exp(2j * np.pi * G.random((h, w))); z = np.fft.ifft2(F).real; o = o + z / z.std() * caida ** k
    o /= o.std(); return .5 + .5 * np.tanh(o * .8)
def corre(a, dx, dy): h, w = a.shape; X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)); return cv2.remap(a.astype(np.float32), ((X + dx) % w).astype(np.float32), ((Y + dy) % h).astype(np.float32), 1, borderMode=cv2.BORDER_WRAP)
def sm(a, b, x): t = np.clip((x - a) / (b - a + 1e-9), 0, 1); return t * t * (3 - 2 * t)
def banda(d, a, b, s): return sm(a - s, a, d) * (1 - sm(b, b + s, d))
def linea(n, c=.5, g=.03): return 1 - sm(g * .4, g, np.abs(n - c) / (np.hypot(*np.gradient(n)) * 40 + .35))
def png(ruta, t, a): cv2.imwrite(ruta, np.dstack([np.clip(t, 0, 1) * 255] * 3 + [np.clip(a, 0, 1) * 255]).astype(np.uint8))
def color(ruta, rgb, a): cv2.imwrite(ruta, np.dstack([np.clip(rgb[..., ::-1], 0, 1) * 255, np.clip(a, 0, 1) * 255]).astype(np.uint8))
def tira(L, col): return np.vstack([np.hstack(L[i:i + col]) for i in range(0, len(L), col)])
def encima(t0, a0, t, a): A = a + a0 * (1 - a); return (t * a + t0 * a0 * (1 - a)) / np.maximum(A, 1e-6), A

def llama(d, N=24, H=256, W=448, s=100.):                           # aura del antebrazo: mano a la izquierda, cola a la derecha
    n1, n2, n3 = ruido(H, W, 4, 1, 3), ruido(H, W, 7, 2, 2), ruido(H, W, 3, 3, 3); u, v = np.meshgrid((np.arange(W) + .5) / s - .75, -(np.arange(H) + .5) / s + 1.42); T, A = [], []
    for k in range(N):
        q = k / N; a = corre(n1, -W * q, H * q); b = corre(n2, -W * 2 * q, 0); c = corre(n3, -W * q, 0); vv = v + (b - .5) * .10; uu = u + (a - .5) * .12
        w = np.where(uu < 1.5, .60, .60 * np.clip((3.1 - uu) / 1.6, 0, 1) ** .8); d0 = np.where(uu < .25, np.hypot(uu - .25, vv) - .60, np.abs(vv) - w); d0 = np.where(uu > 3.1, np.hypot(uu - 3.1, vv), d0)
        am = .04 + .09 * sm(.1, 1.2, u) + .10 * sm(1.4, 2.6, u); dd = d0 + (a - .5) * am * 2 + (b - .5) * am; fr = 1 - sm(.15, .95, u); lado = (.35 + .65 * sm(.3, .6, b)) * (1 - sm(2.3, 3., u)); brillo = np.clip(fr + lado * .9, 0, 1)
        t = np.zeros((H, W)); al = np.zeros((H, W))
        t, al = encima(t, al, np.full_like(t, .46), np.exp(-np.maximum(dd, 0) / .2) * .46 * np.where(dd > 0, 1, .35) * (1 - .6 * sm(1.6, 3.2, u)))                              # halo
        den = (1 - sm(-.02, .0, dd)); t, al = encima(t, al, .28 + .24 * a, den * (.05 + .16 * sm(.52, .75, b) + .42 * np.exp(dd / .075)))                                                     # relleno translúcido
        ce = linea(a, .52, .055) * den * sm(-.02, -.12, dd) * sm(.40, .55, c); t, al = encima(t, al, np.full_like(t, .10 + 0 * a), ce * .8)                                   # celdas
        ra = banda(dd, -.12 * brillo - .02, -.02, .05) * brillo; t, al = encima(t, al, .50 + .24 * b, ra * .95); r2 = banda(dd, -.055 * brillo - .01, -.02, .018) * sm(.25, .6, brillo); t, al = encima(t, al, np.full_like(t, .84), r2 * .9)
        ng = banda(dd, -.012, .045 + .03 * fr, .014) * np.clip(fr * 1.4 + sm(.55, .75, a) * (1 - sm(1.9, 2.7, u)), 0, 1); t, al = encima(t, al, np.full_like(t, .02), ng * .95)
        z = corre(n1, -W * q + 60, H * q + 40) * (sm(-.4, .3, u) * (1 - sm(1.6, 2.5, u))) * banda(d0, .12, .52, .1) * np.where(v > 0, 1, .55); g = sm(.52, .60, z); t, al = encima(t, al, .12 + .5 * g * b, g * .55); hs = sm(.50, .72, corre(n2, -W * 2 * q, 0) * .5 + z * .5) * (1 - sm(.2, .5, np.hypot((u - .35) / 2.2, (v - .85) / 1.2))); t, al = encima(t, al, np.full_like(t, .07), hs * .62); g2 = linea(z, .55, .04) * (z > .45); t, al = encima(t, al, np.full_like(t, .05), g2 * .7)
        yy, xx = np.mgrid[0:H, 0:W]; al = al * sm(0, 26, np.minimum(np.minimum(xx, W - 1 - xx), np.minimum(yy, H - 1 - yy)))      # el halo muere antes del borde de la carta
        T.append(t); A.append(al)
    png(d + '/llama.png', tira(T, 6), tira(A, 6))

def polar(n, c=(.5, .5)): Y, X = np.mgrid[0:n, 0:n].astype(np.float64); x, y = X / n - c[0], c[1] - Y / n; return np.hypot(x, y) * 2, np.arctan2(y, x)
def picos(th, n, G, lo=.4, ag=2.2):                                 # perfil de púas alrededor del círculo
    o = np.zeros_like(th)
    for i in range(n): a = 2 * math.pi * (i + G.random() * .8) / n; w = G.uniform(.5, 1.3) * math.pi / n; d = np.abs((th - a + math.pi) % (2 * math.pi) - math.pi); o = np.maximum(o, G.uniform(lo, 1) * np.clip(1 - d / w, 0, 1) ** ag)
    return o
def ignicion(d, n=640):                                             # 134–143: la llama prende: masa celeste plana con celdas de borde negro sobre una estrella azul de púas; después se rompe en jirones
    n1, n2, n3 = ruido(n, n, 3, 11, 3), ruido(n, n, 7, 12, 3), ruido(n, n, 5, 13, 2); r, th = polar(n); G = np.random.default_rng(4); p = picos(th, 17, G, .35, 1.3); p2 = picos(th + .2, 40, G, .2, 1.2); T, A = [], []
    for k in range(8):
        R = [.40, .56, .70, .80, .88, .92, .95, .97][k]; hu = [0, 0, 0, .46, .53, .60, .66, .71][k]; w1 = corre(n1, 16 * k, 12 * k); w2 = corre(n2, -22 * k, 9 * k); w3 = corre(n3, 10 * k, -14 * k); t = np.zeros((n, n)); al = np.zeros((n, n))
        if k < 3:                                                   # púas: azul oscuro en la punta, celeste hacia el centro, filo negro
            e = r - R * (.72 + .62 * np.maximum(p, p2 * .62)); m = 1 - sm(-.006, .008, e); t, al = encima(t, al, np.clip(.74 - .46 * sm(R * .78, R * 1.12, r), 0, 1), m); t, al = encima(t, al, np.full_like(t, .02), banda(e, -.014, .004, .006))
        e = r - R * (.80 + .34 * (w1 - .5) + .12 * (w3 - .5)); f = w1 * .62 + w3 * .38; m = (1 - sm(-.006, .008, e)) * (sm(hu, hu + .02, f + .10 * r) if k > 2 else 1); cuerpo = np.clip(.74 + .05 * (w2 - .5) - .20 * sm(.62, .85, w3) + .06 * sm(.70, .8, w2), 0, 1)
        t, al = encima(t, al, cuerpo, m * [1, 1, 1, .96, .93, .90, .85, .7][k]); g = np.maximum(linea(f, .50, .045) * sm(.40, .55, w2), linea(w3, .58, .03) * .8 * sm(.45, .6, w1)) * m; t, al = encima(t, al, np.full_like(t, .05), g * .9)
        bo = banda(e, -.018, .006, .006) if k < 3 else np.maximum(banda(e, -.02, .004, .006) * sm(hu, hu + .02, f + .10 * r), linea(f + .10 * r, hu + .015, .05 + .05 * sm(.5, .7, w2)) * (1 - sm(0, .01, e))); t, al = encima(t, al, np.full_like(t, .02), np.clip(bo, 0, 1) * .95); T.append(t); A.append(al * (1 - sm(.95, 1., r)))
    png(d + '/ignicion.png', tira(T, 4), tira(A, 4))
def chispazo(d, n=512):                                             # destello del golpe: centro blanco, púas y astillas
    r, th = polar(n); T, A = [], []
    for k in range(4):
        G = np.random.default_rng(20 + k); p = picos(th, 34, G, .25, 1.6); p2 = picos(th, 60, G, .3, 1.2); R = [.30, .52, .62, .60][k]; e = r - R * (.55 + .75 * p); m = 1 - sm(-.03, .03, e); t = 1.05 - .55 * sm(R * .5, R * 1.25, r); al = m * [1, 1, 1, .5][k]
        ra = (1 - sm(0, .02, r - R * (.9 + .9 * p2 ** 2))) * .5; t, al = encima(np.full_like(t, .5), ra * (1 - m) * [1, 1, .8, .4][k], t, al)
        for _ in range(26 * (k > 0)):
            a = G.uniform(0, 6.283); q = G.uniform(R * .9, min(.95, R * 1.7)); l = G.uniform(.03, .09); x, y = n / 2 * (1 + q * math.cos(a)), n / 2 * (1 - q * math.sin(a)); w = a + G.normal(0, .5); P = np.array([[x + math.cos(w) * l * n, y - math.sin(w) * l * n], [x - math.sin(w) * l * n * .18, y - math.cos(w) * l * n * .18], [x - math.cos(w) * l * n * .5, y + math.sin(w) * l * n * .5]], np.int32); M = np.zeros((n, n), np.uint8); cv2.fillPoly(M, [P], 255, cv2.LINE_AA); t, al = encima(t, al, np.full_like(t, G.choice([.12, .55, .9])), M / 255 * .9)
        T.append(t); A.append(al * (1 - sm(.92, 1, r)))
    png(d + '/chispazo.png', tira(T, 4), tira(A, 4))
def pinches(d, n=512):                                              # anillo con púas (golpe fuerte) y centro que se vacía
    r, th = polar(n); T, A = [], []
    for k in range(4):
        G = np.random.default_rng(40 + k // 2); p = picos(th, 40, G, .35, 1.8); R = [.45, .62, .72, .78][k]; g = [.45, .26, .14, .06][k]; e = r - R * (1 + .55 * p * [.9, 1, .7, .4][k]); m = 1 - sm(-.01, .02, e); hu = sm(R * (1 - g) - .05, R * (1 - g * .6), r) if k else 1.; t = .95 - .4 * sm(R * .9, R * 1.35, r); al = m * hu * [1, 1, .85, .55][k]
        if k < 2: c = 1 - sm(R * .25, R * .8, r); t, al = encima(t, al, np.full_like(t, 1.2), c * [.95, .5][k])
        bo = banda(e, -.05, .0, .02); t, al = encima(t, al, np.full_like(t, .12), bo * .55 * al); T.append(t); A.append(al * (1 - sm(.93, 1, r)))
    png(d + '/pinches.png', tira(T, 4), tira(A, 4))
def agujas(n, G, N, r0, r1, w, grupo=0):                            # agujas radiales afiladas (en racimos si grupo > 0)
    M = np.zeros((n * 2, n * 2), np.uint8); cen = G.uniform(0, 6.283, grupo or 1)
    for _ in range(N):
        a = G.uniform(0, 6.283) if not grupo or G.random() < .4 else G.choice(cen) + G.normal(0, .16); q0, q1 = r0 * G.uniform(.9, 1.1), r0 + (r1 - r0) * G.uniform(.25, 1) ** 1.2; g = w * G.uniform(.5, 1.3); f = lambda q, o: (n * (1 + q * math.cos(a) - o * math.sin(a)), n * (1 - q * math.sin(a) - o * math.cos(a))); cv2.fillPoly(M, [np.array([f(q0, g), f(q1, 0), f(q0, -g)], np.int32)], 255, cv2.LINE_AA)
    return cv2.resize(M, (n, n), interpolation=cv2.INTER_AREA) / 255.
def golpe(d, n=512):                                                # golpe seco en 4 dibujos: núcleo con agujas → aro blanco y celeste → aro celeste hueco → aro finito
    r, th = polar(n); g1 = ruido(n, n, 6, 300, 3); pl = ruido(256, 512, 26, 301, 3); u = ((th + 3.1416) / 6.2832 * 512).astype(np.float32) % 512; ra = cv2.remap(pl.astype(np.float32), u, (r * 26).astype(np.float32), 1, borderMode=cv2.BORDER_WRAP); T, A = [], []; F = lambda v: np.full((n, n), float(v))
    for k in range(4):
        G = np.random.default_rng(310 + k); t, al = F(0), F(0)
        if k == 0: t, al = encima(t, al, F(.70), agujas(n, G, 26, .22, .62, .055)); t, al = encima(t, al, F(.10), agujas(n, G, 70, .34, .95, .020, 9)); t, al = encima(t, al, F(1.), np.maximum(agujas(n, G, 46, .20, .62, .05), 1 - sm(.30, .36, r + .1 * (g1 - .5))))
        if k == 1:
            t, al = encima(t, al, F(.72), np.exp(-((r - .66) / .07) ** 2) * (.45 + .4 * ra) + banda(r, .725, .74, .008) * .8); t, al = encima(t, al, F(.10), agujas(n, G, 64, .68, .97, .016, 9) * .9); t, al = encima(t, al, F(.30), (1 - sm(.28, .5, r)) * .55); al2 = np.maximum(agujas(n, G, 80, .54, .70, .030), banda(r, .50, .57, .03) * (.65 + .4 * ra)); t, al = encima(t, al, F(1.), np.clip(al2, 0, 1)); t, al = encima(t, al, F(1.), banda(r, .395, .42, .01) * .8 + (1 - sm(.36, .5, r)) * sm(.2, .36, r) * sm(.5, .7, ra) * .7)
        if k == 2:
            t, al = encima(t, al, F(.68), (sm(.46, .5, r) * (1 - sm(.60, .78, r))) * np.clip(.35 + .9 * ra * (.55 + .45 * np.abs(np.sin(th))), 0, 1)); t, al = encima(t, al, F(.14), agujas(n, G, 70, .58, .96, .020, 11) * .85); t, al = encima(t, al, F(.76), banda(r, .485, .515, .008) + banda(r, .675, .69, .006) * .4); t, al = encima(t, al, F(.95), np.maximum(agujas(n, G, 60, .10, .43, .022), (1 - sm(.25, .42, r)) * .35) * .8); t, al = encima(t, al, F(.05), np.maximum(agujas(n, G, 34, .03, .34, .018), 1 - sm(.05, .12, r)) * .75)
        if k == 3: t, al = encima(t, al, F(.68), banda(r, .905, .925, .008) * (.45 + .6 * g1) + agujas(n, G, 26, .90, .99, .012) * .5); al = al * .9
        T.append(t); A.append(np.clip(al, 0, 1) * (1 - sm(.97, 1, r)))
    png(d + '/golpe.png', tira(T, 4), tira(A, 4))
def anillo(d, n=512):                                               # medialuna finita de aire comprimido
    r, th = polar(n); g = .012 + .06 * np.abs(np.cos((th - math.pi) / 2)) ** 6; e = np.abs(r - .82 + g * .5) - g; z = ruido(n, n, 6, 50, 3); al = (1 - sm(-.012, .012, e)) * np.clip(.25 + 1.1 * np.cos((th - math.pi) / 2) ** 2, 0, 1); ha = np.exp(-np.maximum(e, 0) / .05) * .3 * np.cos((th - math.pi) / 2) ** 2; png(d + '/anillo.png', np.full((n, n), .88) + .15 * z, np.maximum(al, ha))
def cristales(d, n=768):                                            # estallido de cristales: triángulos largos desde el centro
    T, A = [], []
    for k in range(4):
        G = np.random.default_rng(60 + k); C = np.zeros((n, n, 3)); al = np.zeros((n, n)); esc = [.7, 1., 1.05, 1.1][k]; r, th = polar(n)
        hz = np.exp(-(r / (.33 * esc)) ** 2) * [.9, 1, .8, .5][k]; C[:] = (.62, .93, 1.); al = np.clip(hz * 1.4, 0, 1)
        for i in range(150):
            a = G.uniform(0, 6.283); q0 = G.uniform(0, .35) * esc; q1 = q0 + G.uniform(.15, .62) * esc * (1.15 if abs(math.cos(a)) > .7 else .85); w = G.uniform(.010, .05) * (1.6 if i < 40 else 1); m = G.uniform(.25, .6); f = lambda q, o: (n / 2 * (1 + q * math.cos(a) - o * math.sin(a)), n / 2 * (1 - q * math.sin(a) - o * math.cos(a))); P = np.array([f(q0, 0), f(q0 + (q1 - q0) * m, w), f(q1, 0), f(q0 + (q1 - q0) * m, -w)], np.int32); M = np.zeros((n, n), np.uint8); cv2.fillPoly(M, [P], 255, cv2.LINE_AA); M = M / 255 * G.uniform(.55, .95) * [1, 1, .75, .45][k]
            c = [(1, 1, 1), (.55, .92, 1), (.1, .55, 1), (.04, .10, .45), (.8, .97, 1)][G.choice(5, p=[.28, .27, .2, .1, .15])]; C = C * (1 - M[..., None]) + np.array(c) * M[..., None]; al = M + al * (1 - M)
        T.append(C); A.append(al * (1 - sm(.94, 1, r)))
    color(d + '/cristales.png', tira(T, 2), tira(A, 2))
def trazo(w, h, G, n, y0, disp, largo, grueso, foco=None):          # pinceladas horizontales que nacen finas, engordan y se deshilachan
    M = np.zeros((h, w), np.uint8)
    for _ in range(n):
        y = y0 + G.normal(0, disp); x = G.uniform(-.05, .35) * w; l = G.uniform(*largo) * w; g = G.uniform(*grueso) * h; b = (y - y0) * (foco or 0); P = [(x, h * y)] + [(x + l * z, h * (y + b * z) - g * (1 - abs(2 * z - .7)) * G.uniform(.7, 1)) for z in np.linspace(.1, .9, 7)] + [(x + l, h * (y + b))] + [(x + l * z, h * (y + b * z) + g * (1 - abs(2 * z - .7)) * G.uniform(.7, 1)) for z in np.linspace(.9, .1, 7)]; cv2.fillPoly(M, [np.array(P, np.int32)], 255, cv2.LINE_AA)
    return M / 255
def tinta(d, w=1024, h=512):                                        # cono de tinta negra que se abre hacia la derecha; las hebras celestes salen recién en la segunda mitad
    T, A = [], []; Y, X = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
    for k in range(3):
        G = np.random.default_rng(80 + k); ab = [.14, .42, .36][k]; bo = np.zeros((h, w), np.uint8); P = [(0, .5)]; n = trazo(w, h, G, [30, 60, 30][k], .5, [.05, .15, .11][k], (.6, 1.05), (.012, .05), 1.7)
        ma = (np.abs(Y - .5) < .003 + ab * X ** .85 * (.75 + .5 * ruido(h, w, 7, 400 + k, 3))) * (1 - sm(.40, .90, X + .28 * (ruido(h, 64, 40, 410 + k, 3)[:, :1] - .5))) if k else n * 0; al = np.maximum(n, ma); C = np.zeros((h, w, 3)) + (.012, .014, .025)
        ce = np.zeros((h, w), np.uint8)
        for _ in range([10, 34, 16][k]): x = w * G.uniform(.42, .8); l = w * G.uniform(.15, .45); v = G.normal(0, .5); y = h * (.5 + v * ab * .8 * x / w); dy = v * ab * h * .8 * l / w; g = h * G.uniform(.006, .03); cv2.fillPoly(ce, [np.array([(x, y), (x + l * .5, y + dy * .5 - g), (x + l, y + dy), (x + l * .5, y + dy * .5 + g)], np.int32)], 255, cv2.LINE_AA)
        ce = ce / 255. * sm(.22, .55, X); C = C * (1 - ce[..., None]) + np.array((.06, .66, 1.)) * ce[..., None]; T.append(C); A.append(np.maximum(al, ce) * sm(0, .02, X) * (1 - sm(.97, 1, X)))
    color(d + '/tinta.png', np.vstack(T), np.vstack(A))
def sangre(d, n=512):                                               # salpicadura con dedos que salen del centro, y nube
    r, th = polar(n); pl = ruido(256, 512, 3, 90, 3); g = ruido(n, n, 5, 91, 3); T, A = [], []
    for k in range(6):
        q = k / 5; R = .45 + .5 * q ** .6; u = ((th + 3.1416) / 6.2832 * 512 + 60 * (ruido(n, n, 4, 92, 2) - .5)).astype(np.float32) % 512; v = (r / R * 70 + 30 - 24 * q).astype(np.float32); f = cv2.remap(pl.astype(np.float32), u, v, 1, borderMode=cv2.BORDER_WRAP) * sm(.05, .5, r) * .55 + g * (.45 + .25 * (1 - sm(.05, .5, r))) - .22 * (r / R) ** 2; m = sm(.40 + .10 * q, .52 + .10 * q, f) * (1 - sm(R, R + .08, r)); T.append(.25 + .4 * g); A.append(cv2.GaussianBlur(m * (1 - .75 * q ** 2), (0, 0), 3.5))
    png(d + '/sangre.png', tira(T, 3), tira(A, 3)); nu = ruido(n, n, 3, 95, 5); png(d + '/nube.png', .35 + .4 * nu, np.clip(1.25 - 1.5 * r, 0, 1) ** 1.2 * (.35 + .8 * nu))
def vortice(d, n=640):                                              # estrella de cuchillas + anillo de trazos girando
    r, th = polar(n); a = th + 2.4 * r; p = ((a * 9 / (2 * math.pi)) % 1); R = .30 * (1 + .42 * (1 - p) ** 1.5); c = 1 - sm(-.01, .01, r - R); z = np.zeros((n, n)); G = np.random.default_rng(3)
    for _ in range(240): q = .80 + G.normal(0, .045); t0 = G.uniform(0, 360); l = G.uniform(20, 120); cv2.ellipse(z, (n // 2, n // 2), (int(q * n / 2), int(q * n / 2)), 0, t0, t0 + l, float(G.uniform(.3, 1)), int(G.integers(1, 4)), cv2.LINE_AA)
    an = np.exp(-((r - .80) / .045) ** 2) * .55; al = np.clip(c + z * .8 + an, 0, 1); png(d + '/vortice.png', np.clip(.76 * c + .58 * z + .50 * an, 0, 1), al * (1 - sm(.97, 1, r)))
def rayones(d, w=1024, h=448):                                      # barrido blanco en abanico desde la izquierda, corrido como pincel seco: el centro queda negro (420–423)
    A = []; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); X /= w; Y /= h
    for k in range(3):
        G = np.random.default_rng(110 + k); an = np.arctan2(Y - .5, X + .42); u = (an / 1.75 + .5) * 2047; lar = np.hypot(Y - .5, X + .42)
        def hebras(n, p, blan): r = np.kron(G.random((n, 10)), np.ones((max(1, 2048 // n), 1))).astype(np.float32); r = cv2.GaussianBlur(cv2.resize(r, (512, 2048), interpolation=cv2.INTER_CUBIC), (0, 0), blan, sigmaY=blan); return cv2.remap(r, np.clip(lar / 1.6, 0, 1) * 511, u, cv2.INTER_LINEAR) ** p
        m = sm(.50, .92, hebras(64, 1., 5.)) * (.45 + .55 * hebras(512, 1., 1.2)); fi = sm(.80, .97, hebras(256, 1., 1.5)) * .9; bo = sm(.05, .34, np.abs(an)); a = np.clip(m * .75 + fi, 0, 1) * (.10 + .90 * bo) * sm(0, .10, X) * (1 - sm(.93, 1, X)) * sm(0, .05, Y) * (1 - sm(.95, 1, Y)); A.append(a)
    a = np.vstack(A); png(d + '/rayones.png', np.ones_like(a), a)
def garabato(d, w=1024, h=448):                                     # cuadro de impacto: negro con garabatos blancos (36)
    G = np.random.default_rng(5); M = np.zeros((h, w), np.uint8); Y, X = np.mgrid[0:h, 0:w]
    for _ in range(95):
        a = G.uniform(0, 6.283); q0 = G.uniform(30, 260); q1 = q0 + G.uniform(40, 520); g = G.uniform(1, 7); c = (w * .43, h * .55); j = G.normal(0, .06); f = lambda q, o, a: (c[0] + q * math.cos(a) - o * math.sin(a), c[1] - (q * math.sin(a) + o * math.cos(a)) * .8); P = [f(q0, 0, a), f((q0 + q1) / 2, g, a + j / 2), f(q1, 0, a + j), f((q0 + q1) / 2, -g, a + j / 2)]; cv2.fillPoly(M, [np.array(P, np.int32)], 255, cv2.LINE_AA)
    for _ in range(16):
        x, y = w * G.uniform(.15, .8), h * G.uniform(.15, .9); P = [(x, y)]; t = G.uniform(0, 6.28)
        for _ in range(26): t += G.normal(0, .75); x += 16 * math.cos(t); y += 11 * math.sin(t); P.append((x, y))
        cv2.polylines(M, [np.array(P, np.int32)], False, 255, int(G.integers(1, 5)), cv2.LINE_AA)
    color(d + '/garabato.png', np.repeat(M[..., None] / 255., 3, 2), np.ones((h, w)))
def estrellas(d, n=384):
    r, th = polar(n); Y, X = np.mgrid[0:n, 0:n]; x, y = np.abs(X / n - .5) * 2, np.abs(Y / n - .5) * 2; s = np.exp(-(x * y) ** .5 * 16) * np.clip(1 - np.maximum(x, y), 0, 1) + np.exp(-(r / .09) ** 2) + .22 * np.exp(-(r / .25) ** 2); png(d + '/estrella.png', .55 + .6 * np.clip(s, 0, 1), np.clip(s * 1.3, 0, 1))
    png(d + '/punto.png', .5 + .6 * np.exp(-(r / .25) ** 2), np.exp(-(r / .33) ** 2) * (1 - sm(.85, 1, r))); G = np.random.default_rng(8); p = picos(th, 15, G, .35, 1.5); ne = 1 - sm(0, .02, r - .30 - .62 * p); bl = 1 - sm(0, .02, r - .16 - .60 * picos(th + .1, 11, G, .4, 1.8)); t = np.where(bl > .3, 1., 0.); png(d + '/estrella_negra.png', t, np.maximum(ne, bl))
def humo(d, n=512):                                                 # anillo de humo con bucles (rojo en 424–430, gris en 38–42)
    n1, n2 = ruido(n, n, 4, 120), ruido(n, n, 9, 121, 3); r, th = polar(n); T, A = [], []
    for k in range(6):
        q = k / 5; R = .45 + .38 * q; w1 = corre(n1, 12 * k, 20 * k); w2 = corre(n2, -20 * k, 8 * k); e = np.abs(r - R + (w1 - .5) * .22) - .20 * (1 - .4 * q); m = (1 - sm(-.05, .06, e)) * sm(.25 + .35 * q, .5 + .3 * q, w1 * .6 + w2 * .4); li = linea(w1, .5, .07) * (1 - sm(0, .12, e)) * (1 - .5 * q); a = np.clip(m * (1 - .5 * q) + li * .7, 0, 1); T.append(.45 + .5 * w2 + .3 * li); A.append(a * (1 - sm(.93, 1, r)))
    png(d + '/humo.png', tira(T, 3), tira(A, 3))
def grieta(d, n=1024):                                              # piso negro con una red fina que brilla de a ratos
    from scipy.spatial import cKDTree
    r, th = polar(n); G = np.random.default_rng(130); z = ruido(n, n, 6, 131); z2 = ruido(n, n, 5, 132, 3); Y, X = np.mgrid[0:n, 0:n]; P = np.stack([X + 34 * (ruido(n, n, 9, 133, 3) - .5), Y + 34 * (ruido(n, n, 9, 134, 3) - .5)], -1).reshape(-1, 2)
    q = cKDTree(G.random((260, 2)) * n).query(P, k=2)[0]; e = (q[:, 1] - q[:, 0]).reshape(n, n); br = sm(.42, .68, z2); li = np.exp(-e / 2.2) * (.25 + .75 * br) + np.exp(-e / 10.) * .42 * br; ne = 1 - sm(-.10, .06, r - .70 - .5 * (z - .5) - .16 * picos(th, 23, G, .3, 1.2)); t = np.clip(li * 1.1, 0, 1) * .9; al = ne * .95 + (1 - ne) * np.clip(1 - sm(.1, .3, r - .70), 0, 1) * .35 * z; png(d + '/grieta.png', t, al * (1 - sm(.92, 1, r)))
def soplo(d, n=512):                                                # onda de aire del golpe: disco → aro grueso → medialunas
    r, th = polar(n); pl = ruido(256, 512, 6, 140, 3); g = ruido(n, n, 5, 141, 3); T, A = [], []; u = ((th + 3.1416) / 6.2832 * 512).astype(np.float32) % 512
    for k in range(4):
        R, w, c = [(.42, .16, 1.), (.55, .16, 1.), (.72, .10, .9), (.82, .07, .55)][k]; f = cv2.remap(pl.astype(np.float32), (u + 25 * r).astype(np.float32) % 512, (r * 90 + 20 * k).astype(np.float32), 1, borderMode=cv2.BORDER_WRAP); an = np.exp(-(np.abs(r - R) / w) ** 2.4); lad = .35 + .65 * sm(-.5, .8, np.cos(th - 2.6)); a = an * np.clip(.35 + 1.1 * f, 0, 1) * (1 if k < 2 else lad); pl2 = np.exp(-((r - R - .22) / .13) ** 2) * sm(.5, .72, f) * .6
        if k == 0: a = np.maximum(a, (1 - sm(.36, .5, r)) * (.55 + .45 * np.cos(r * 60 + th) ** 2 * sm(.05, .3, r)))
        T.append(.7 + .3 * g); A.append(np.clip(np.maximum(a, pl2) * c, 0, 1) * (1 - sm(.93, 1, r)))
    png(d + '/soplo.png', tira(T, 4), tira(A, 4))
def viento(d, w=1024, h=128):                                       # estela: muchas líneas finas (a lo largo de X se desvanece)
    G = np.random.default_rng(140); y = np.zeros(h)
    for _ in range(26): c, s, a = G.uniform(6, h - 6), G.uniform(.7, 4), G.uniform(.25, 1); y = np.maximum(y, a * np.exp(-((np.arange(h) - c) / s) ** 2))
    y = np.maximum(y, .28 * np.exp(-((np.arange(h) - h / 2) / (h * .33)) ** 4)); x = np.linspace(0, 1, w); a = y[:, None] * (np.clip(1.25 * (1 - x) ** .8, 0, 1) * sm(0, .10, x))[None] * (.75 + .25 * ruido(h, w, 2, 5)); png(d + '/viento.png', .6 + .5 * a, a)
def astilla(d, w=256, h=768):                                       # tajo diagonal negro con filo cian (300, 324)
    G = np.random.default_rng(150); C = np.zeros((h, w, 3)); al = np.zeros((h, w))
    for i in range(34):
        x = w * (.5 + G.normal(0, .13)); y0 = h * G.uniform(0, .45); y1 = y0 + h * G.uniform(.25, .55); g = w * G.uniform(.02, .11); M = np.zeros((h, w), np.uint8); cv2.fillPoly(M, [np.array([(x, y0), (x + g, y0 + (y1 - y0) * G.uniform(.3, .6)), (x + G.normal(0, 8), y1), (x - g, y0 + (y1 - y0) * G.uniform(.3, .6))], np.int32)], 255, cv2.LINE_AA); M = M / 255; c = [(.01, .02, .06), (.05, .75, 1), (.5, .95, 1), (.03, .3, .9)][G.choice(4, p=[.5, .25, .1, .15])]; C = C * (1 - M[..., None]) + np.array(c) * M[..., None]; al = np.maximum(al, M)
    color(d + '/astilla.png', C, al)
def cortes(d, n=256):                                               # ojos: tajos rojos en V (381–383)
    al = np.zeros((n, n)); t = np.zeros((n, n))
    for i, (x, y, l, g, a) in enumerate([(.42, .30, .52, .085, -68), (.62, .55, .46, .07, -62), (.24, .24, .42, .025, -72), (.80, .52, .36, .02, -58), (.36, .66, .40, .03, -64), (.55, .16, .3, .02, -66)]):
        a = math.radians(a); c, s = math.cos(a), math.sin(a); P = np.array([(x - c * l / 2, y - s * l / 2), (x + s * g / 2, y - c * g / 2), (x + c * l / 2, y + s * l / 2), (x - s * g / 2, y + c * g / 2)]) * n; M = np.zeros((n, n), np.uint8); cv2.fillPoly(M, [P.astype(np.int32)], 255, cv2.LINE_AA); M = cv2.GaussianBlur(M / 255., (0, 0), 1.2); al = np.maximum(al, M); t = np.maximum(t, M * (1 if i < 2 else .7))
    al = np.maximum(al, cv2.GaussianBlur(al, (0, 0), 9) * .5); png(d + '/cortes.png', .35 + .5 * t, al)
def carita(d, n=512):                                               # ojos y sonrisa (frente de la cabeza, de borde a borde)
    m = n * 4; M = np.zeros((m, m), np.uint8)
    for s in (-1, 1): cv2.ellipse(M, (int(m * (.5 + s * .105)), int(m * .43)), (int(m * .029), int(m * .088)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    a = np.linspace(-1.25, 1.25, 80); g = .021 * np.cos(a * .9); P = np.stack([.5 + .205 * np.sin(a), .70 + .19 * np.cos(a)], 1); N = np.stack([np.sin(a), np.cos(a)], 1); cv2.fillPoly(M, [(np.concatenate([P + N * g[:, None], (P - N * g[:, None])[::-1]]) * m).astype(np.int32)], 255, cv2.LINE_AA)
    png(d + '/carita.png', np.zeros((n, n)), cv2.resize(M, (n, n), interpolation=cv2.INTER_AREA) / 255.)
def llama_frente(d, N=12, n=256):                                   # el aura vista de punta: disco con borde celeste y negro
    n1, n2 = ruido(n, n, 4, 201, 3), ruido(n, n, 7, 202, 2); r, th = polar(n); T, A = [], []
    for k in range(N):
        q = k / N; a = corre(n1, n * q, 0); b = corre(n2, 0, -n * q); dd = r - .60 + (a - .5) * .12 + (b - .5) * .07; t = np.zeros((n, n)); al = np.zeros((n, n)); t, al = encima(t, al, np.full_like(t, .46), np.exp(-np.maximum(dd, 0) / .14) * .36 * np.where(dd > 0, 1, .35)); den = 1 - sm(-.02, 0, dd); t, al = encima(t, al, .36 + .22 * a, den * (.10 + .36 * np.exp(dd / .10)))
        ce = linea(a, .5, .055) * den * sm(-.05, -.15, dd); t, al = encima(t, al, np.full_like(t, .04), ce * .7); br = .55 + .45 * b; ra = banda(dd, -.13 * br, -.02, .04); t, al = encima(t, al, .6 + .2 * b, ra * .9); r2 = banda(dd, -.06 * br, -.02, .018); t, al = encima(t, al, np.full_like(t, .84), r2 * .9); ng = banda(dd, -.012, .055, .014) * (.5 + .5 * sm(.3, .5, a)); t, al = encima(t, al, np.full_like(t, .02), ng * .95); T.append(t); A.append(al * (1 - sm(.9, 1, r)))
    png(d + '/llama_frente.png', tira(T, 4), tira(A, 4))
def caras(d, n=512):                                                # 0 serio 1 esfuerzo 2 sonrisa pícara 3 «¿y mi brazo?» (protagonista, tinta negra) · 4 furia 5 dolor 6 susto 7 nocaut (rival, trazo blanco) · 8 serio de pelea 9 mirada fija 10 dientes apretados 11 concentrado (tinta negra)
    m = n * 2; L = []; q = lambda P: (np.array(P) * m).astype(np.int32)
    def lin_(M, P, g): cv2.polylines(M, [q(P)], False, 255, int(g * m), cv2.LINE_AA); [cv2.circle(M, tuple(q(p)), int(g * m / 2), 255, -1, cv2.LINE_AA) for p in (P[0], P[-1])]
    def ojo(M, x, y, a, b, c=255): cv2.ellipse(M, tuple(q((x, y))), (int(a * m), int(b * m)), 0, 0, 360, c, -1, cv2.LINE_AA)
    def arco(x, y, a, b, t0, t1): t = np.linspace(t0, t1, 30); return np.stack([x + a * np.cos(t), y + b * np.sin(t)], 1)
    for k in range(12):
        M = np.zeros((m, m), np.uint8)
        if k == 0: [ojo(M, .5 + s * .11, .45, .030, .075) for s in (-1, 1)]; [cv2.fillPoly(M, [q([(.5 + s * .04, .36), (.5 + s * .18, .36), (.5 + s * .18, .405), (.5 + s * .04, .425)])], 0) for s in (-1, 1)]; lin_(M, [(.42, .73), (.50, .735), (.585, .715)], .024)
        if k == 1: [(ojo(M, .5 + s * .12, .47, .034, .060), cv2.fillPoly(M, [q([(.5 + s * .02, .38), (.5 + s * .20, .34), (.5 + s * .20, .415), (.5 + s * .06, .465)])], 0), lin_(M, [(.5 + s * .055, .425), (.5 + s * .185, .355)], .026)) for s in (-1, 1)]; cv2.rectangle(M, tuple(q((.36, .67))), tuple(q((.64, .79))), 255, int(.020 * m), cv2.LINE_AA); lin_(M, [(.37, .73), (.63, .73)], .012); [lin_(M, [(x, .68), (x, .78)], .010) for x in (.43, .5, .57)]
        if k == 2: [lin_(M, arco(.5 + s * .12, .49, .055, .060, math.pi * 1.08, math.pi * 1.92), .030) for s in (-1, 1)]; lin_(M, [((1 - t) ** 2 * .36 + 2 * t * (1 - t) * .51 + t * t * .68, (1 - t) ** 2 * .69 + 2 * t * (1 - t) * .86 + t * t * .63) for t in np.linspace(0, 1, 20)], .028); lin_(M, [(.655, .615), (.70, .645)], .020)
        if k == 3: ojo(M, .39, .46, .026, .050); ojo(M, .61, .45, .038, .088); lin_(M, [(.33, .37), (.44, .385)], .020); lin_(M, arco(.61, .34, .06, .035, math.pi * 1.1, math.pi * 1.9), .020); lin_(M, [(.44, .75), (.47, .735), (.50, .755), (.53, .735), (.56, .752)], .020)
        if k == 4: [cv2.fillPoly(M, [q([(.5 + s * .045, .49), (.5 + s * .205, .39), (.5 + s * .175, .52), (.5 + s * .09, .54)])], 255, cv2.LINE_AA) for s in (-1, 1)]; cv2.fillPoly(M, [q([(.35, .72), (.42, .65), (.58, .65), (.65, .72), (.60, .80), (.40, .80)])], 255, cv2.LINE_AA); cv2.fillPoly(M, [q([(.40, .722), (.44, .69), (.56, .69), (.60, .722), (.57, .765), (.43, .765)])], 0, cv2.LINE_AA)
        if k == 5: [lin_(M, [(.5 + s * .19, .38), (.5 + s * .07, .45), (.5 + s * .19, .52)], .028) for s in (-1, 1)]; ojo(M, .5, .74, .085, .070); ojo(M, .5, .745, .055, .042, 0)
        if k == 6: [(ojo(M, .5 + s * .125, .45, .078, .098), ojo(M, .5 + s * .125, .45, .056, .076, 0), ojo(M, .5 + s * .115, .455, .018, .024)) for s in (-1, 1)]; ojo(M, .5, .76, .050, .068); ojo(M, .5, .765, .028, .044, 0); lin_(M, [(.79, .30), (.775, .36)], .022)
        if k == 7: [(lin_(M, [(.5 + s * .12 - .055, .395), (.5 + s * .12 + .055, .505)], .028), lin_(M, [(.5 + s * .12 + .055, .395), (.5 + s * .12 - .055, .505)], .028)) for s in (-1, 1)]; lin_(M, [(.40, .71), (.60, .71)], .024); cv2.ellipse(M, tuple(q((.545, .72))), (int(.040 * m), int(.075 * m)), 0, 0, 180, 255, -1, cv2.LINE_AA)
        if k >= 8:                                                  # serios: ojo recortado por una ceja recta que baja hacia la nariz
            alto, baja, bo = {8: (.062, .060, [(.42, .735), (.50, .728), (.58, .738)]), 9: (.040, .040, [(.44, .73), (.56, .73)]), 10: (.055, .085, None), 11: (.050, .025, [(.43, .74), (.50, .725), (.57, .74)])}[k]
            for s in (-1, 1): ojo(M, .5 + s * .12, .475, .036, alto); cv2.fillPoly(M, [q([(.5 + s * .02, .34), (.5 + s * .22, .34), (.5 + s * .22, .43 - baja * .3), (.5 + s * .02, .43 + baja * .62)])], 0); lin_(M, [(.5 + s * .045, .425 + baja * .45), (.5 + s * .205, .425 - baja * .55)], .030)
            if bo: lin_(M, bo, .024)
            else: cv2.rectangle(M, tuple(q((.40, .70))), tuple(q((.60, .765))), 255, int(.018 * m), cv2.LINE_AA); [lin_(M, [(x, .705), (x, .76)], .009) for x in (.45, .5, .55)]
        a = cv2.resize(M, (n, n), interpolation=cv2.INTER_AREA) / 255.; L.append((np.full((n, n), 0. if k < 4 or k > 7 else 1.), a))
    png(d + '/caras.png', tira([t for t, _ in L], 4), tira([a for _, a in L], 4))
def eclipse(d, n=1024):                                             # disco negro con corona: rayos finos, borde encendido y el «anillo de diamante»
    r, th = polar(n); r0 = .36; u = (th / (2 * math.pi) % 1) * n; R = ruido(8, n, 1, 610, 1) * 0; G = np.random.default_rng(9)
    def rayos(k, s): v = np.interp(np.arange(n), np.linspace(0, n, k + 1), np.append(z := G.random(k), z[0])); return v[u.astype(int) % n] ** s
    ry = .55 * rayos(26, 1.4) + .45 * rayos(170, 1.); ex = np.clip(r - r0, 0, None); co = np.exp(-ex / (.055 + .16 * ry)) * (.55 + .45 * ry) + .9 * np.exp(-ex / .014); fuera = sm(r0 - .004, r0 + .004, r); X, Y = np.mgrid[0:n, 0:n][1] / n - .5, .5 - np.mgrid[0:n, 0:n][0] / n; ad = math.radians(38); dx, dy = X - r0 / 2 * math.cos(ad), Y - r0 / 2 * math.sin(ad); dd = np.hypot(dx, dy); br = np.exp(-dd / .020) * 1.3 + np.exp(-np.abs(dx * math.cos(ad) + dy * math.sin(ad)) / .05) * np.exp(-np.abs(-dx * math.sin(ad) + dy * math.cos(ad)) / .0035) * .8
    g = np.clip(co * fuera + br, 0, 1); a = np.clip(np.maximum(1 - fuera, np.maximum(co * fuera, br)), 0, 1) * (1 - sm(.86, 1., r)); png(d + '/eclipse.png', g, a)
def pluma(d, w=768, h=160):                                          # pluma de energía: la raíz a la izquierda, la punta a la derecha; barbas inclinadas y dos cortes
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(-1, 1, h)); G = np.random.default_rng(3); m = .82 * np.sin(np.pi * np.clip(x, 0, 1) ** 1.35) ** .55 * (1 - .35 * x); u = np.clip(x - .16 * np.abs(y), 0, 1); b = np.interp(u.ravel(), np.linspace(0, 1, 90), G.uniform(.72, 1., 90)).reshape(u.shape); e = np.abs(y + .10 * np.sin(x * 3)) / np.maximum(m * b, 1e-3)
    a = np.clip((1 - e) * 5, 0, 1) * np.clip(x / .04, 0, 1) * np.clip((1 - x) / .03, 0, 1)
    for c, l in ((.44, 1), (.68, -1)): a *= 1 - np.clip(1 - np.abs(u - c) / .010, 0, 1) * (y * l > .12)
    g = np.clip(1.06 - .62 * e ** 1.3 + .12 * np.sin(u * 230) * (e > .15), .30, 1); png(d + '/pluma.png', g, a)
if __name__ == '__main__':
    F = [pluma, llama, ignicion, chispazo, pinches, golpe, anillo, cristales, tinta, sangre, vortice, rayones, garabato, estrellas, humo, grieta, soplo, viento, astilla, cortes, carita, llama_frente, caras, eclipse]
    for f in F:
        if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]: f(sys.argv[1])
