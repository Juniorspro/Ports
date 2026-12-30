"""desgarre.py : exageración de anime que se escribe en el guion (la usa escena.py).
  @ desgarre A R fuerza 1.4 [desde 1.0] [sin 12 13]   cada pieza que va rápido se desgarra en jirones de su propio color (el guante también); los pedazos quedan 2 cuadros en el aire
  @ exagera A 1.3                                     en cada golpe con «!>» el brazo o la pierna llega estirado y más grande, y vuelve de un latigazo
  @ deforma A2 96:1,1 98:1.5,2.2 101:1,1              a mano: cuadro:grande,largo (la punta queda clavada donde estaba: lo que se estira va para atrás)
  @ toma 40 46 en A4 .9 -1.2 .2 mira A1 0 0 .3 fov 104 116 giro -10 6 [sigue .8]     cámara pegada a una zona exacta (0 torso 1 cabeza 2 mano der 3 mano izq 4 pie der 5 pie izq), con lente que se abre"""
from base import *
from mathutils import Vector, Matrix, Quaternion
CAJA = [(-1, -1), (1, -1), (1, 1), (-1, 1)]


def desgarra(E, W, l, O, guante, FR, cortes=(), x=1.4, umbral=1.0, sin=(), paso=None, piezas=None, en_cuadros=None, restos=True):
    """La pieza, entre donde estaba (tres cuadros atrás, vista desde la cámara de ahora) y donde está: un haz de tiras que nacen gruesas en la pieza y terminan en punta, cada una de un largo distinto."""
    G = np.random.default_rng(ord(l)); T = []
    def antes(i, f, g):
        R, C = W[l, i, g]; c0, r0, _ = E.CAM[g]; c1, r1, _ = E.CAM[f]; X = np.array(r1) @ np.array(r0).T; return X @ R, np.array(c1) + X @ (C - np.array(c0))
    for i in range(6):
        if piezas is not None and i not in piezas:continue
        med = np.array(MED[i]); um = umbral if i > 1 else umbral * 1.9; ult = -9
        for f in FR:
            if f < 1 or f in cortes or f in sin: continue
            if en_cuadros is not None and f not in en_cuadros:continue
            if paso and paso[f] != f: continue
            FS, g = [], f
            while len(FS) < 3 and g > 0 and g not in cortes: g = paso[g - 1] if paso else g - 1; FS.append(g)
            n = len(FS)
            if not n: continue
            Y = [antes(i, f, k) for k in FS[::-1]] + [W[l, i, f]]; ps = np.array([0, 0, -1.]) if i > 1 else np.zeros(3); d = max(np.linalg.norm(Y[-1][1] + Y[-1][0] @ q - Y[-2][1] - Y[-2][0] @ q) for q in (ps, -ps * .6))
            if d < um: continue
            qs = [Matrix(R).to_quaternion() for R, _ in Y]
            def en(u, m):                                           # punto «m» de la pieza en el momento u (0 = ahora, −1 = un cuadro antes…), por arco
                u = max(-n + .001, min(0., u)); k = int(math.floor(u)) + n; k = min(k, n - 1); t = u + n - k; R = np.array(qs[k].slerp(qs[k + 1], t).to_matrix()); C0_, C1_ = Y[k][1], Y[k + 1][1]
                # Hermite acotado. Antes se calculaban tangentes y no se usaban:
                # el centro seguía segmentos rectos aunque la mano trazara un arco.
                delta=C1_-C0_
                a=(C1_-Y[k-1][1])*.5 if k else delta
                b=(Y[k+2][1]-C0_)*.5 if k+2<=n else delta
                def tangente(v):
                    if np.dot(v,delta)<=0:return np.zeros_like(v)
                    return v*min(1.,1.35*np.linalg.norm(delta)/(np.linalg.norm(v)+1e-8))
                C=C0_+delta*(t*t*(3-2*t))+t*(1-t)*((1-t)*tangente(a)-t*tangente(b))
                return C + R @ m, R
            largo = min(1.9, .75 + .45 * x) * min(1., 5.2 * x / max(d, .1)); fuer = min(1., (d - um) / 1.2 + .45); N_ = int((13 if i > 1 else 11) * (.7 + .4 * x)); V, F, MI = [], [], []; V2, F2, MI2 = [], [], []
            for j in range(N_):
                m = G.uniform(-.86, .86, 3) * med; bo = G.random() < .3; m = m * (1 if not bo else 1.18); an = G.uniform(.13, .34) * (.55 if bo else 1) * (1 if i > 1 else 1.7); u1 = -largo * fuer * G.uniform(.45, 1.) * (1.25 if bo else 1); S = np.linspace(0, 1, 6); k0 = len(V); gu = int(guante is not None and i in (2, 3) and m[2] < -.36)
                for s_ in S:
                    p, R = en(u1 * s_, m); w = an * (1 - s_) ** .75 + .004; V += [tuple(p + R @ np.array([a * w, b * w, 0 if i > 1 else c_ * w])) for (a, b), c_ in zip(CAJA, (1, -1, 1, -1))] if abs(R[:, 2] @ (en(0, m)[0] - en(-.5, m)[0])) > .35 * np.linalg.norm(en(0, m)[0] - en(-.5, m)[0]) + 1e-6 else [tuple(p + R @ np.array([a * w * .9, 0, b * w * 1.25])) if abs(R[:, 1] @ (en(0, m)[0] - en(-.5, m)[0])) > abs(R[:, 0] @ (en(0, m)[0] - en(-.5, m)[0])) else tuple(p + R @ np.array([0, a * w * .9, b * w * 1.25])) for a, b in CAJA]
                for s_ in range(5): F += [(k0 + 4 * s_ + a, k0 + 4 * s_ + (a + 1) % 4, k0 + 4 * s_ + 4 + (a + 1) % 4, k0 + 4 * s_ + 4 + a) for a in range(4)]; MI += [gu] * 4
                if j % 2 == 0:                                      # pedazo que se corta y queda en el aire
                    a0, a1 = u1 * G.uniform(.35, .55), u1 * G.uniform(.9, 1.15); k0 = len(V2)
                    for s_ in np.linspace(0, 1, 4):
                        p, R = en(a0 + (a1 - a0) * s_, m); w = an * .62 * math.sin(math.pi * (.12 + .86 * s_)) ; V2 += [tuple(p + R @ np.array([a * w * .8, b * w * .8, b * w])) for a, b in CAJA]
                    for s_ in range(3): F2 += [(k0 + 4 * s_ + a, k0 + 4 * s_ + (a + 1) % 4, k0 + 4 * s_ + 4 + (a + 1) % 4, k0 + 4 * s_ + 4 + a) for a in range(4)]; MI2 += [gu] * 4
            def arma(nm, V, F, MI, a, b):
                me = malla(nm, V, F, None, O[i].data.materials[0] if not guante else guante[1]); me.materials.append(guante[0] if guante else O[i].data.materials[0]); me.polygons.foreach_set('material_index', MI); o = obj(E.nombre(nm), me, 'Barridos'); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); sin_sombra(o); E.ver(o, a, b); T.append(o); return o
            if i not in (2,3) or not guante:                       # torso, cabeza y piernas usan el material de la pieza
                me_m = O[i].data.materials[0]; gx = guante; 
                def arma(nm, V, F, MI, a, b, me_m=me_m): me = malla(nm, V, F, None, me_m); o = obj(E.nombre(nm), me, 'Barridos'); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); sin_sombra(o); E.ver(o, a, b); T.append(o); return o
            arma(f'desgarre_{l}{i}_{f}', V, F, MI, f, f)
            if restos and f + 1 not in sin and f + 1 not in cortes and f + 1 <= FR[-1] and V2: arma(f'jiron_{l}{i}_{f}', V2, F2, MI2, f + 1, min(f + 2, FR[-1]) if f + 2 not in cortes and f + 2 not in sin else f + 1)
            ult = f
    return T


def pares2(ps): return {int(a): tuple(map(float, b.split(','))) for a, b in (p.split(':') for p in ps if ':' in p)}


def deforma(o, W, l, i, K, fin, paso=None, fluido=False):                                    # multiplica la escala que ya trae la pieza y corre el objeto para que la punta no se mueva
    fs = sorted(K); val = lambda f, j: float(np.interp(f, fs, [K[k][j] for k in fs])); cu = {c.array_index: c for c in curvas(o) if c.data_path == 'scale'}; p = np.array(C1[i]) + np.array([0, 0, -1. if i > 1 else 0.]); S, D = {}, {}; B = {f: [cu[k].evaluate(f) if k in cu else 1. for k in range(3)] for f in range(fin + 1)}
    for f in range(fin + 1):
        z = paso[f] if paso else f; g, a = (val(z, 0), val(z, 1)) if fs[0] <= z <= fs[-1] else (1., 1.); q = np.array([g, g, g * a]); S[f] = tuple(np.array(B[f]) * q); R = W[l, 0, f][0].T @ W[l, i, f][0] if i else W[l, 0, f][0]; D[f] = tuple(-R @ ((np.array(S[f]) - np.array(B[f])) * p))
    q = 'LINEAR' if fluido else 'CONSTANT'; clave(o, 'scale', S, q); clave(o, 'delta_location', D, q)


def exagera(T, l, x):                                               # claves de deformación de cada golpe que toca («!» con «>»): se estira al salir, llega grande, vuelve
    R = {}
    for c, i in dict(d=2, i=3, D=4, I=5).items():
        K = {}; ant = -9
        for f, (m, *_) in sorted(T.get((l, c), {}).items()):
            if '!' in m and '>' in m:
                if f - ant < 6: K = {k: v for k, v in K.items() if k <= ant}
                K.update({**({f - 4: (1., 1.)} if f - 4 > ant else {}), f - 2: (1 + .10 * x, 1 + .75 * x), f: (1 + .30 * x, 1 + .42 * x), f + 2: (1 + .16 * x, 1 - .06 * x), f + 5: (1., 1.)}); ant = f
        if K: R[i] = K
    return R


def tomas(L, punta, fin):                                           # lista de «@ toma» → {cuadro: (posición, mira, fov, giro)}
    O = {}
    for a in L:
        f0, f1 = int(a[0]), min(int(a[1]), fin); k = lambda n, c, d: list(a[a.index(n) + 1:a.index(n) + 1 + c]) if n in a else d; en, mi = k('en', 4, None), k('mira', 4, None); fo, gi = [list(map(float, k(n, 2, d))) for n, d in (('fov', [90, 90]), ('giro', [0, 0]))]; sg = float(k('sigue', 1, [.8])[0])
        def tray(e, s):
            if not e:raise ValueError('@ toma necesita en y mira')
            if len(e)==1 or e[1] in ('fov','giro','sigue','en','mira') or ',' in e[0]:of=np.zeros(3)
            else:
                if len(e)<4: raise ValueError('El corrimiento de @ toma lleva x y z')
                of=np.array(list(map(float,e[1:4])))     # «x,y,z» fijo, o pieza + corrimiento
            if ',' in e[0]: b = np.array(list(map(float, e[0].split(',')))); return lambda f: b + of
            P = {f: np.array(punta(e[0][0], int(e[0][1]), f)) for f in range(f0, f1 + 1)}; me = sum(P.values()) / len(P); sua = lambda f: sum(P[min(max(f + j, f0), f1)] * w for j, w in ((-2, .1), (-1, .2), (0, .4), (1, .2), (2, .1))); return lambda f: me * (1 - s) + sua(f) * s + of
        p, q = tray(en, sg), tray(mi, .9)
        for f in range(f0, f1 + 1): t = (f - f0) / max(1, f1 - f0); e = 1 - (1 - t) ** 2.2; O[f] = (p(f), q(f), fo[0] + (fo[1] - fo[0]) * e, gi[0] + (gi[1] - gi[0]) * e)
    return O
