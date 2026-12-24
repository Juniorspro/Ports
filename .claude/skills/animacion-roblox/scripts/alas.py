"""alas.py : alas y aves dibujadas pluma por pluma (las usa ulti_fx.py). Nada de rayitas: cada ala tiene hueso (hombro, codo, muñeca) y cinco capas, como un ala de verdad.
  @ fx alas A 60:0 66:1 90:1 94:0 6 5          alas de energía en la espalda: cuadro:apertura…, paleta, largo de cada ala
  @ fx grulla 6 60 112:0,0,2 130:0,0,60 151:-30,0,80      grulla gigante: paleta, largo de cada ala, cuadro:x,y,z por donde pasa (muestra la panza a la cámara)
  @ fx plumas 54 3,0,3 24 6 .5                 plumas que saltan y bajan flotando: cuadro, lugar, cuántas, paleta, tamaño
Capas (de arriba para abajo, claras) marginales → menores → medianas → mayores, y las de vuelo (largas y oscuras) abajo: las de la mano se abren como dedos.
El color sale solo de la paleta: puntas de las plumas de vuelo en el tono oscuro, coberteras casi blancas."""
from base import *
LIN = 'LINEAR'
MODO = dict(angel=dict(hueso=(60, 26, 2), plega=(8, 74, -70), pluma=(-104, 26)), vuelo=dict(hueso=(26, 0, -20), plega=(40, -60, 30), pluma=(-97, -6)))
#        nombre      cuántas  t0   t1   largo  ancho  capa  corre-ángulo
CAPAS = (('vuelo', 21, .07, 1., None, .062, 0, 0), ('mayor', 18, .03, .98, .235, .058, 1, 3), ('mediana', 18, .02, .97, .165, .050, 2, 6), ('menor', 17, .01, .96, .110, .042, 3, 10), ('marginal', 16, .0, .95, .066, .034, 4, 16))


def tonos(pal):                                                      # negro, oscuro, medio, vivo, claro de la paleta → color de cada capa: raíz, medio, punta, borde
    _, o, m, v, c = [np.array(x[1], float) for x in PAL[int(pal)][:5]]; b = np.array((255., 255, 255)); mz = lambda a, q, t: tuple(int(x) for x in a * (1 - t) + q * t)
    return dict(vuelo=(mz(v, c, .30), mz(m, v, .05), mz(o, m, .04), mz(v, c, .35)), mayor=(mz(v, c, .25), mz(c, b, .10), mz(c, b, .72), mz(c, b, .95)), mediana=(mz(v, c, .55), mz(c, b, .35), mz(c, b, .85), mz(b, b, 1)), menor=(mz(v, c, .8), mz(c, b, .5), mz(c, b, .92), mz(b, b, 1)), marginal=(mz(c, b, .2), mz(c, b, .65), mz(b, b, 1), mz(b, b, 1)), pico=(mz(v, c, .2), mz(m, v, .7), mz(m, v, .2), mz(v, c, .6)), cuerpo=(mz(m, v, .9), mz(v, c, .62), mz(c, b, .22), mz(c, b, .5)), teja=(mz(v, c, .2), mz(v, c, .75), mz(c, b, .45), mz(c, b, .9)), ojo=(mz(o, o, 0),) * 4)


def mat_pluma(pal, capa):                                            # a lo largo: raíz tapada (sombra de la capa de arriba) → punta; borde con filo de luz, raquis claro y barbas finitas
    nm = f'Pluma_{int(pal)}_{capa}'; m = bpy.data.materials.get(nm)
    if m: return m
    r, me, p, bo = tonos(pal)[capa]; m = bpy.data.materials.new(nm); n = N(m); s = n('SeparateXYZ', n('UVMap').outputs[0]); u, v = s.outputs[0], s.outputs[1]; a = n.m('ABSOLUTE', n.m('MULTIPLY', n.m('SUBTRACT', u, .5), 2.)); som = lambda c, k: tuple(int(x * k) for x in c)
    col = n.rampa(v, [(0, som(r, .62)), (.30, som(r, .86)), (.58, me), (1, p)]); bar = n.m('GREATER_THAN', n.m('FRACT', n.m('ADD', n.m('MULTIPLY', v, 15.), n.m('MULTIPLY', a, -3.2))), .86); col = n.mezcla(n.m('MULTIPLY', bar, .35), col, (*lin(som(me, .72)), 1))
    filo = n.m('MULTIPLY', n.m('GREATER_THAN', a, .84), n.m('GREATER_THAN', v, .22)); col = n.mezcla(n.m('MULTIPLY', filo, .85), col, (*lin(bo), 1)); col = n.mezcla(n.m('MULTIPLY', n.m('LESS_THAN', a, .07), .8), col, (*lin(bo), 1))
    e = n('Emission', col, 1.); n.sale(n('MixShader', n('Clamp', n.prop('op')).outputs[0], n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def pluma_(punta=.68, curva=.07, n=9):                               # una pluma de largo 1 para +X: nervio al medio, dos barbas en V, punta afinada y apenas curvada
    V, U = [], []
    for s in np.linspace(0, 1, n): w = min(1., (s + .02) / .16) ** .6 * (1 - max(0., (s - punta) / (1 - punta + .001)) ** 2.0); y0 = curva * s * s; V += [(s, y0 - w, -.16 * w), (s, y0, .10 * (1 - s)), (s, y0 + w, -.16 * w)]; U += [(0, s), (.5, s), (1, s)]
    return V, [t for i in range(n - 1) for t in ((3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4))], U


def esqueleto(g, sube, bate, modo, lado=1):
    """Ala de largo 1 en ejes propios (X para afuera, Y normal, Z borde de ataque). g = apertura; sube y bate = función(t) en grados (en el plano y fuera de él; la punta llega tarde). Devuelve [(capa, raíz, largo-dir, ancho-dir, normal, largo, ancho)]"""
    A = MODO[modo]; an = [math.radians(p * (1 - g) + h * g) for h, p in zip(A['hueso'], A['plega'])]; LH = (.17, .20, .19); P = [np.zeros(2)]
    for a, l in zip(an, LH): P.append(P[-1] + np.array((math.cos(a), math.sin(a))) * l * (.55 + .45 * g))
    P = np.array(P); P[1] += (P[1] - P[0]) * .25; P[2] += (P[2] - (P[1] + P[3]) / 2) * .4; bez = lambda t: P[0] * (1 - t) ** 3 + P[1] * 3 * t * (1 - t) ** 2 + P[2] * 3 * t * t * (1 - t) + P[3] * t ** 3; O = []
    def sale(t, q):                                                 # punto del plano → 3D, con el giro del ala a esa altura
        a, b = math.radians(sube(t)), math.radians(bate(t)); x, z = q[0] * math.cos(a) - q[1] * math.sin(a), q[0] * math.sin(a) + q[1] * math.cos(a); return np.array((x * math.cos(b), x * math.sin(b) + .16 * x * x, z))
    for nm, n, t0, t1, la, w, ca, da in CAPAS:
        for k in range(n):
            s = k / (n - 1); t = t0 + (t1 - t0) * (s ** .86 if nm == 'vuelo' else s); s2 = max(0., min(1., (t - .05) / .95)); e = s2 ** 2.3
            th = math.radians((A['pluma'][0] + (A['pluma'][1] - A['pluma'][0]) * e) * g + (-96 + 14 * s2) * (1 - g) + da * (1 - e) * .5 - da * e * .6)
            L = (.34 + .22 * min(1., max(0., (s2 - .25) / .5)) - .09 * max(0., (s2 - .86) / .14)) if nm == 'vuelo' else la * (1 - .28 * abs(s2 - .45)) * (1 + .05 * math.sin(k * 2.4)); L *= .72 + .28 * g; W = w * (1.12 if nm == 'vuelo' and s2 > .6 else 1.) * (.8 + .2 * g); q = bez(t); d2 = np.array((math.cos(th), math.sin(th)))
            p0, p1 = sale(t, q), sale(t, q + d2 * L); d = p1 - p0; ll = np.linalg.norm(d); d = d / ll; O.append((nm, ca + k * .012, p0, d, ll, W * .5))
    return O


def ejes_(d, nrm):                                                   # base de la pluma: largo, ancho y normal lo más parecida a «nrm»
    n = nrm - d * (nrm @ d); n = n / (np.linalg.norm(n) + 1e-9); return np.stack([d, np.cross(n, d), n], 1)


def ala(E, marco, lado, G, largo, pal, modo, sube, bate, op=1.):
    """Un ala con cada pluma como objeto propio. marco(f) → (raíz, X hacia afuera, Y normal, Z borde de ataque) en el mundo; G {cuadro: apertura}; sube/bate(f, t) en grados."""
    FR = sorted(G); ME = {}
    for nm, *_ in CAPAS: V, F, U = pluma_(.62 if nm == 'vuelo' else .45, .07 if nm == 'vuelo' else .03); ME[nm] = malla(f'Pluma_{nm}', V, F, U, mat_pluma(pal, nm))
    H = {f: esqueleto(max(0., min(1.1, G[f])), lambda t, f=f: sube(f, t), lambda t, f=f: bate(f, t), modo) for f in FR}; n = len(H[FR[0]]); M = {f: marco(f) for f in FR}; cam = {f: np.array(E.CAM[f][0]) for f in FR}; e_ = {f: largo * (.18 + .82 * min(1., max(0., G[f]) * 1.6)) for f in FR}; vis = {}
    for f in FR: o, X, Y, Z = M[f]; vis[f] = 1. if (cam[f] - (o + (X * .4 + Z * .2) * largo)) @ Y > 0 else -1.
    for k in range(n):
        nm = H[FR[0]][k][0]; o = sin_sombra(props(obj(E.nombre('pluma_' + nm), ME[nm], 'Efectos'))); o.visible_glossy = True; o.rotation_mode = 'QUATERNION'; Lc, Q, S = {}, {}, {}; u = None
        for f in FR:
            _, ca, p, d, L, W = H[f][k]; o_, X, Y, Z = M[f]; B = np.stack([X, Y, Z], 1); d = B @ d; nr = Y * vis[f]; R = ejes_(d, nr); q = Matrix(R.tolist()).to_quaternion(); q = -q if u and q.dot(u) < 0 else q; u = q; Lc[f] = tuple(o_ + B @ p * e_[f] + nr * ca * .008 * e_[f]); Q[f] = tuple(q); S[f] = (L * e_[f], W * e_[f], W * e_[f])
        clave(o, 'location', Lc); clave(o, 'rotation_quaternion', Q); clave(o, 'scale', S); clave(o, '["op"]', {f: min(1., max(0., G[f]) * 3.) * op for f in FR}); E.ver(o, FR[0], min(FR[-1], E.fin))


def lleno(K, fin): fs = sorted(K); return {f: float(np.interp(f, fs, [K[z] for z in fs])) for f in range(fs[0], min(fs[-1], fin) + 1)}


def alas(E, pose, l, K, pal, largo):                                 # en la espalda del muñeco: se abren de golpe, se pasan un poco y respiran
    G = lleno(K, E.fin); fs = sorted(G)
    for lado in (-1, 1):
        def marco(f, lado=lado):
            R, C = pose(l, 0, f); X = R[:, 0] * lado; X = X * np.array((1, 1, .35)); X = X / np.linalg.norm(X); up = R[:, 2] * .45 + np.array((0, 0, .55)); Z = up - X * (up @ X); Z = Z / np.linalg.norm(Z); Y = np.cross(Z, X); Y = Y * (1 if Y @ R[:, 1] > 0 else -1); return np.array(C) + R[:, 1] * .62 + Z * .45 + X * .22, X, Y, Z
        g = lambda f: G[min(max(int(round(f)), fs[0]), fs[-1])]
        sube = lambda f, t: 5 * math.sin((f - 5 * t) * .24) - 20 * (g(f) - g(f - 4 * t)) * (1 if t > 0 else 0); bate = lambda f, t: 10 + 9 * math.sin((f - 6 * t) * .24 + 1.1) + 34 * (g(f) - g(f - 3 - 4 * t))
        ala(E, marco, lado, G, largo, pal, 'angel', sube, bate)


def tubo(P, r, n=14):                                               # cuerpo de revolución por una línea de puntos: V, F, UV (v a lo largo)
    P = np.array(P, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); V, F, U = [], [], []
    for i, (p, t, q) in enumerate(zip(P, T, r)):
        a = np.array((0, 1., 0)); b = np.cross(t, a); b /= np.linalg.norm(b) + 1e-9
        for k in range(n): w = k / n * 2 * math.pi; V.append(tuple(p + (a * math.cos(w) + b * math.sin(w) * 1.05) * q)); U.append((.25 + .25 * math.sin(w), .35 + .6 * i / (len(P) - 1)))
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(P) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple((len(P) - 1) * n + k for k in range(n))]; return V, F, U


def junta(L):                                                        # varias mallas (V, F, UV) en una
    V, F, U = [], [], []
    for v, f, u in L: k = len(V); V += [tuple(x) for x in v]; F += [tuple(k + i for i in c) for c in f]; U += list(u)
    return V, F, U


def ave_cuerpo(pal):
    """Cuerpo de grulla de largo 1 (del pico a la cola), +X adelante, +Z el lomo: {capa: malla}. Panza y lomo emplumados, cuello estirado, pico, corona, ojos, patas largas para atrás y cola en abanico."""
    cu = tubo([(-.30, 0, .0), (-.24, 0, .005), (-.14, 0, .005), (-.02, 0, -.005), (.08, 0, -.008), (.15, 0, .0), (.20, 0, .012), (.26, 0, .028), (.34, 0, .038), (.42, 0, .040), (.48, 0, .046), (.52, 0, .050), (.56, 0, .049), (.59, 0, .044)], (.010, .040, .066, .078, .070, .050, .033, .024, .020, .019, .022, .029, .027, .012)); pl = pluma_(.45, .0); G = np.random.default_rng(4); FE = []
    def pega(p, d, nr, L, W): R = ejes_(np.array(d) / np.linalg.norm(d), np.array(nr) / np.linalg.norm(nr)); return [tuple(np.array(p) + R @ (np.array(v) * (L, W, W))) for v in pl[0]], pl[1], pl[2]
    for i, x in enumerate(np.linspace(.17, -.25, 13)):              # tejas de plumas: la fila de adelante tapa a la de atrás
        r = float(np.interp(x, [-.30, -.24, -.14, -.02, .08, .15, .20], [.010, .040, .066, .078, .070, .050, .033])); m = max(6, int(r * 170))
        for k in range(m): a = (k + .5 * (i % 2)) / m * 2 * math.pi; nr = (0, math.cos(a), math.sin(a)); FE.append(pega((x, r * .97 * math.cos(a), r * 1.0 * math.sin(a)), (-1, nr[1] * .16, nr[2] * .16), nr, .070 * G.uniform(.9, 1.15), .024))
    CO = [pega((-.25, .012 * k, .004 + .002 * (4 - abs(k))), (-1, .16 * k, -.02), (0, 0, 1), .17 - .008 * abs(k), .021) for k in range(-4, 5)]
    pi = tubo([(.585, 0, .043), (.62, 0, .040), (.70, 0, .032), (.78, 0, .022)], (.013, .011, .007, .001), 8); pa = [tubo([(-.20, s * .022, -.045), (-.34, s * .026, -.050), (-.36, s * .026, -.050), (-.50, s * .024, -.040), (-.56, s * .024, -.044), (-.60, s * .022, -.056)], (.009, .006, .009, .005, .006, .002), 7) for s in (-1, 1)] + [tubo([(-.55, s * .024, -.043), (-.61, s * (.024 + d), -.050)], (.004, .001), 5) for s in (-1, 1) for d in (-.018, .018)]
    cr = tubo([(.505, 0, .070), (.53, 0, .077), (.555, 0, .072), (.575, 0, .060)], (.005, .012, .012, .004), 9); oj = junta([tubo([(.552, s * .020, .055), (.558, s * .0255, .056), (.564, s * .020, .055)], (.0015, .0055, .0015), 8) for s in (-1, 1)])
    return dict(cuerpo=cu, teja=junta(FE), mayor=junta(CO), pico=junta([pi, cr] + pa), ojo=oj)


def grulla(E, pal, largo, K, periodo=24., escala=1.55):
    """K {cuadro: (x, y, z)}: el ave pasa por ahí. Vuela hacia donde va el camino, mostrando la panza a la cámara como en la foto de abajo; aletea pesado, con las puntas atrasadas, y el cuerpo sube y baja con cada aleteo."""
    fs = sorted(K); FR = range(fs[0], min(fs[-1], E.fin) + 1); from scipy.interpolate import PchipInterpolator; c = PchipInterpolator(fs, np.array([K[f] for f in fs], float)); v = c.derivative(); fa = lambda f, t=0.: 2 * math.pi * (f - fs[0] - 3.2 * t) / periodo; B = {}; Cu = largo * escala; ant = None
    for f in FR:
        p = c(f); d = sum(np.array(v(min(max(f + j, fs[0]), fs[-1]))) for j in range(-4, 5)) + np.array((0, 0, .02 * largo)); d = d / np.linalg.norm(d); d = d if ant is None else ant * .72 + d * .28; d = d / np.linalg.norm(d); ant = d; w = p - np.array(E.CAM[f][0]); w = w / np.linalg.norm(w); lo = w - d * (w @ d); lo = lo / np.linalg.norm(lo)        # lomo: para el lado contrario a la cámara
        lo = lo + np.cross(d, lo) * .16 * math.sin(f * .07); lo = lo / np.linalg.norm(lo); B[f] = (p - lo * largo * .035 * math.sin(fa(f) - .9), d, lo, np.cross(lo, d))
    nac = lambda f: min(1., (f - fs[0]) / 7.) ** .5
    for nm, (V, F, U) in ave_cuerpo(pal).items():
        o = sin_sombra(props(obj(E.nombre('ave_' + nm), malla('Ave_' + nm, V, F, U, mat_pluma(pal, nm)), 'Efectos'))); o.visible_glossy = True; o.rotation_mode = 'QUATERNION'; Q = {}; u = None
        for f in FR: _, d, lo, s = B[f]; q = Matrix(np.stack([d, s, lo], 1).tolist()).to_quaternion(); q = -q if u and q.dot(u) < 0 else q; u = q; Q[f] = tuple(q)
        clave(o, 'location', {f: tuple(B[f][0]) for f in FR}, LIN); clave(o, 'rotation_quaternion', Q, LIN); clave(o, 'scale', {f: (Cu * nac(f),) * 3 for f in FR}, LIN); E.ver(o, FR[0], FR[-1])
    for lado in (-1, 1):
        marco = lambda f, lado=lado: (B[f][0] + (B[f][1] * .085 + B[f][3] * lado * .045 + B[f][2] * .030) * Cu * nac(f), B[f][3] * lado, B[f][2], B[f][1])
        ala(E, marco, lado, {f: .25 + .75 * nac(f) for f in FR}, largo, pal, 'vuelo', lambda f, t: 4 * math.sin(fa(f, t) + .6), lambda f, t: 7 + 27 * math.sin(fa(f, t)) - 10 * t * math.cos(fa(f, t)))


def bandada(L, n, P, largo, pal, v, G, color=None):                  # aves lejanas: mismo dibujo, pero cada ala es una sola malla que gira en el hombro. P = posiciones; v = studs por cuadro
    H = esqueleto(1., lambda t: 0., lambda t: 0., 'vuelo'); CU = ave_cuerpo(pal); W = {}
    for nm, *_ in CAPAS:
        V, F, U = pluma_(.62 if nm == 'vuelo' else .45, .07 if nm == 'vuelo' else .03, 5); W[nm] = junta([([tuple(p + np.array((0, -ca * .006, 0)) + ejes_(d, np.array((0, -1., 0))) @ (np.array(q) * (l, w, w))) for q in V], F, U) for m_, ca, p, d, l, w in H if m_ == nm])
    for i in range(n):
        p0 = np.array(P[i], float); d = np.array(v, float); d /= np.linalg.norm(d); vis = np.array((p0[0], p0[1], p0[2] * .3)); vis /= np.linalg.norm(vis); lo = np.array((0, 0, 1.)) * .55 + vis * .85; lo -= d * (lo @ d); lo /= np.linalg.norm(lo); s = np.cross(lo, d); R = np.stack([d, s, lo], 1); e = largo * G.uniform(.8, 1.2); fz, w_ = G.uniform(0, 6.28), G.uniform(.20, .27); q = Matrix(R.tolist()).to_quaternion()
        pos = lambda f, z=np.zeros(3): tuple(p0 + np.array(v, float) * f + lo * e * .05 * -math.sin(f * w_ + fz - .9) + R @ z * e * 1.55)
        for nm, (V, F, U) in CU.items(): o = L.pon('Ave', malla('Ave', V, F, U), mat_pluma(pal, nm), False); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q; o.scale = (e * 1.55,) * 3; clave(o, 'location', {f: pos(f) for f in range(0, L.fin + 1, 2)}, LIN)
        for lado in (-1, 1):
            for nm, (V, F, U) in W.items():                         # del ala (X afuera, Y normal, Z adelante) al ave (X adelante, Y costado, Z lomo)
                o = L.pon('Ave_ala', malla('Ave_ala', [(z, x * lado, y) for x, y, z in V], F, U), mat_pluma(pal, nm), False); o.rotation_mode = 'QUATERNION'; o.scale = (e,) * 3; clave(o, 'location', {f: pos(f, np.array((.085, .045 * lado, .03))) for f in range(0, L.fin + 1, 2)}, LIN); clave(o, 'rotation_quaternion', {f: tuple(q @ Quaternion((1, 0, 0), lado * math.radians(8 + 30 * math.sin(f * w_ + fz)))) for f in range(0, L.fin + 1, 2)}, LIN)


def plumas(E, f, p, n, pal, tam):                                    # estallan para todos lados, frenan enseguida en el aire y bajan hamacándose
    G = np.random.default_rng(f + 77); V, F, U = pluma_(.55, .16); ME = [malla('Pluma_suelta', V, F, U, mat_pluma(pal, c)) for c in ('vuelo', 'mayor', 'mediana')]; p = np.array(p, float)
    for k in range(int(n)):
        d = G.normal(size=3); d[2] = abs(d[2]) * .8 + .1; d /= np.linalg.norm(d); a = G.uniform(5, 13) * tam ** .5; L = tam * G.uniform(.7, 1.5); fz = G.uniform(0, 6.28); w = G.uniform(.11, .18); q0 = Quaternion(tuple(G.normal(size=3)), G.uniform(0, 6.28)); ej = Vector(tuple(G.normal(size=3))).normalized(); o = sin_sombra(props(obj(E.nombre('pluma_suelta'), ME[k % 3], 'Efectos'))); o.rotation_mode = 'QUATERNION'; Lc, Q = {}, {}; fi = min(E.fin, f + int(G.uniform(38, 60)))
        for i in range(f, fi + 1): t = i - f; z = p + d * a * (1 - math.exp(-t / 4.5)); z = z + np.array((math.sin(t * w + fz), math.cos(t * w * .8 + fz), 0)) * tam * min(1., t / 12) * 1.1; z[2] -= .055 * max(0, t - 5) * (1 + .5 * math.sin(2 * t * w + fz)); Lc[i] = tuple(z); Q[i] = tuple(Quaternion(ej, 2.6 * (1 - math.exp(-t / 7)) * 2 + .5 * math.sin(t * w + fz)) @ q0)
        clave(o, 'location', Lc, LIN); clave(o, 'rotation_quaternion', Q, LIN); clave(o, 'scale', {f: (L * .4, L * .1, L * .1), f + 3: (L, L * .17, L * .17), max(f + 4, fi - 8): (L, L * .17, L * .17), fi + 1: (0, 0, 0)}, LIN); E.ver(o, f, fi)
