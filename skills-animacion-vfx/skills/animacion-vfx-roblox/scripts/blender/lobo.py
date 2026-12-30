"""lobo.py : lobo gigante de energía dibujado mechón por mechón y animado por poses (lo usa ulti_fx.py). Todo sale del color de la paleta.
  @ fx lobo 6 3 84:0,14,0,0:quieto 100:0,12,0,0:aulla 108:0,2,3,180:salta 111:0,-3,1,180:muerde      paleta, tamaño, cuadro:x,y,z(piso),rumbo:pose
Poses: quieto grune aulla salta muerde galope (galope corre solo, con el cuerpo que se estira y se junta). Rumbo como en los muñecos: 0 mira a −Y, 90 a +X.
Anatomía: cráneo con ceño, hocico, nariz, orejas de dos capas, colmillos y muelas, mandíbula con lengua; cuello con melena, pecho y cadera separados (la espalda se dobla), patas de tres tramos con garras y cola peluda."""
from base import *
from alas import pluma_, ejes_, tubo, junta
from dragon import mat_ser, arma, hoja, casco, cono
LIN = 'LINEAR'


def pelaje(G, X, W, T, B, z, x0, x1, filas, n, L, An, abre=.35, cae=0., desde=0., hasta=360., punta=.35):   # mechones que salen de un cuerpo de casco() peinados para atrás; (desde, hasta) = arco en grados, 90 = lomo
    O = []
    for i, x in enumerate(np.linspace(x1, x0, filas)):
        w, t, b = (float(np.interp(x, X, q)) for q in (W, T, B))
        for k in range(n):
            a = math.radians(desde + (hasta - desde) * (k + .5 * (i % 2) + G.uniform(-.2, .2)) / n); s, c = math.sin(a), math.cos(a); nr = np.array((.12, c / max(w, .05), s / max(t if s > 0 else b, .05))); nr /= np.linalg.norm(nr); q = abre * G.uniform(.6, 1.4)
            O.append(hoja((x, w * .93 * c, z + (t if s > 0 else b) * .93 * s), (-1, nr[1] * q + G.uniform(-.12, .12), nr[2] * q - cae + G.uniform(-.1, .1)), nr, L * G.uniform(.7, 1.35), An * G.uniform(.8, 1.2), punta, G.uniform(-.15, .15)))
    return O


def partes(pal):
    G = np.random.default_rng(31); S = (-1, 1); P = {}; EL = lambda a, b: math.degrees(math.atan2(b, a))
    # cabeza: origen en la nuca, +X hocico
    X = [-.35, .1, .5, .88, 1.15, 1.55, 1.95, 2.32, 2.50]; W = [.46, .74, .82, .70, .47, .36, .33, .30, .17]; T = [.50, .72, .76, .60, .36, .26, .23, .22, .10]; B = [.42, .46, .40, .30, .17, .13, .11, .09, .05]
    or_ = [(hoja((.12, s * .44, .74), (-.38, s * .30, 1), (1, s * .55, .30), 1.18, .34, .10, .05), hoja((.19, s * .455, .80), (-.38, s * .30, 1), (1, s * .55, .30), .92, .20, .10, .05)) for s in S]
    ce = [hoja((1.42 - .10 * k, s * (.17 + .11 * k), .40 + .085 * k), (-1, s * (.30 + .10 * k), .30), (.2, s * .3, 1), .80 + .1 * k, .13, .4) for s in S for k in range(4)] + [hoja((2.25 - .30 * k, G.uniform(-.05, .05), .27 + .03 * k), (-1, 0, .16), (0, 0, 1), .52, .13, .4) for k in range(5)] + [hoja((2.0 - .28 * k, s * (.34 + .03 * k), .12), (-1, s * .16, .02), (0, s, .2), .52, .12, .4) for s in S for k in range(5)]
    ca = pelaje(G, X, W, T, B, .1, -.2, .72, 5, 15, .85, .16, .42) + [hoja((.62 - .16 * k, s * (.76 + .03 * k), -.02 - .10 * (k % 3)), (-1, s * .55, -.42 + .1 * (k % 3)), (0, s, .2), 1.05, .17, .35) for s in S for k in range(6)]
    oj = [tubo([(.84, s * .585, .50), (.98, s * .545, .505), (1.10, s * .465, .455), (1.26, s * .345, .365)], (.015, .095, .090, .01), 8) for s in S]; na = [tubo([(2.34, 0, .20), (2.48, 0, .22), (2.60, 0, .16), (2.64, 0, .08)], (.16, .19, .16, .05), 10)]
    di = [cono((x, s * float(np.interp(x, X, W)) * .84, .02), (.06, s * .05, -1), L_, r_) for s in S for x, L_, r_ in ((1.10, .15, .055), (1.28, .18, .06), (1.46, .20, .06), (1.64, .17, .055), (1.82, .14, .05), (2.10, .50, .085), (2.36, .16, .045))]
    P['cabeza'] = arma('Lobo_cabeza', dict(escama=[casco(X, W, T, B, .1)] + ce + [o[0] for o in or_], melena=[c for c in ca], panza=[o[1] for o in or_], cuerno=di, luz=oj, boca=na + [casco([.3, 1.2, 2.3], [.6, .38, .26], [.02] * 3, [.05] * 3, .02)]), pal)
    jX = [-.10, .30, .75, 1.20, 1.52, 1.68]; jW = [.46, .46, .32, .27, .25, .13]; dj = [cono((x, s * float(np.interp(x, jX, jW)) * .82, .0), (.05, s * .04, 1), L_, .05) for s in S for x, L_ in ((.55, .15), (.74, .18), (.93, .16), (1.12, .13), (1.44, .42), (1.62, .13))]
    P['mandibula'] = arma('Lobo_mandibula', dict(escama=[casco(jX, jW, [.05] * 6, [.30, .27, .20, .16, .15, .06])], cuerno=dj, panza=[tubo([(.1, 0, .06), (.6, 0, .13), (1.1, 0, .12), (1.5, 0, .02)], (.16, .19, .16, .02), 8)], melena=[hoja((.6 - .16 * (k // 3), (k % 3 - 1) * .24, -.20), (-1, (k % 3 - 1) * .3, -.45), (0, 0, -1), G.uniform(.6, .95), .13, .35) for k in range(12)]), pal)
    # cuello (origen en la cruz, +X hacia la cabeza), pecho y cadera
    nX = [-.6, 0, .7, 1.45]; nW = [.86, .80, .66, .52]; nT = [.80, .74, .66, .56]; nB = [1.0, .92, .74, .5]
    P['cuello'] = arma('Lobo_cuello', dict(escama=[casco(nX, nW, nT, nB)] + pelaje(G, nX, nW, nT, nB, 0, -.4, 1.45, 7, 17, 1.35, .22, .50, .0, 0, 360, .3), melena=pelaje(G, nX, nW, nT, nB, 0, -.3, 1.55, 6, 11, 1.75, .20, .72, .1, 20, 160, .25) + pelaje(G, nX, nW, nT, nB, 0, -.2, 1.4, 5, 7, 1.5, .20, .7, .25, 200, 340, .25)), pal)
    cX = [-1.7, -1.0, -.2, .6, 1.25, 1.65]; cW = [.72, .84, .98, 1.02, .80, .42]; cT = [.76, .84, .94, 1.0, .86, .5]; cB = [.74, .92, 1.18, 1.30, 1.05, .5]
    P['pecho'] = arma('Lobo_pecho', dict(escama=[casco(cX, cW, cT, cB)] + pelaje(G, cX, cW, cT, cB, 0, -1.6, 1.4, 11, 18, 1.0, .20, .30, .05, -30, 210), melena=pelaje(G, cX, cW, cT, cB, 0, -1.5, 1.2, 10, 4, 1.35, .19, .62, 0, 62, 118, .25), panza=pelaje(G, cX, cW, cT, cB, 0, -1.4, 1.6, 9, 9, .95, .19, .42, .15, 205, 335)), pal)
    hX = [-1.75, -1.4, -.7, .1, .8]; hW = [.34, .66, .80, .76, .70]; hT = [.30, .62, .80, .78, .74]; hB = [.34, .62, .74, .68, .70]
    P['cadera'] = arma('Lobo_cadera', dict(escama=[casco(hX, hW, hT, hB)] + pelaje(G, hX, hW, hT, hB, 0, -1.5, .7, 9, 16, .95, .19, .28, .05, -40, 220), melena=pelaje(G, hX, hW, hT, hB, 0, -1.3, .7, 7, 3, 1.15, .17, .5, 0, 66, 114, .25), panza=pelaje(G, hX, hW, hT, hB, 0, -1.2, .7, 6, 7, .8, .17, .35, .1, 215, 325)), pal)
    # cola (origen en la raíz, cuelga para −X)
    q = lambda t: np.array((-3.3 * t, 0, .35 * math.sin(t * 3.0) - .55 * t)); P['cola'] = arma('Lobo_cola', dict(escama=[tubo([q(t) for t in np.linspace(0, .9, 7)], (.20, .24, .28, .30, .26, .18, .05), 8)] + [hoja(q(t) + .24 * np.array((0, math.cos(a), math.sin(a))), (-1, math.cos(a) * .38, math.sin(a) * .38 - .1), (0, math.cos(a), math.sin(a)), G.uniform(.8, 1.3), .17, .3) for t in np.linspace(.02, .82, 9) for a in np.arange(8) * .785 + t * 5], melena=[hoja(q(t), (-1, math.cos(a) * .22, math.sin(a) * .22), (0, math.cos(a), math.sin(a)), G.uniform(.9, 1.4), .16, .25) for t in (.7, .85, .95) for a in np.arange(6) * 1.047]), pal)
    # patas: cada tramo cuelga para −Z desde su articulación
    pelo = lambda Z, r, n, L, An, at=.5: [hoja((r * math.cos(a) * .9 - .02, r * math.sin(a) * .9, z), (math.cos(a) * .2 - at, math.sin(a) * .22, -1), (math.cos(a), math.sin(a), .1), L * G.uniform(.75, 1.25), An, .4) for z in Z for a in np.arange(n) * 6.283 / n + z]
    dedos = lambda x, z: [tubo([(x, y * .7, z + .05), (x + .22, y, z + .06), (x + .42, y * 1.15, z - .02), (x + .52, y * 1.18, z - .10)], (.10, .15, .13, .05), 7) for y in (-.21, -.07, .07, .21)]; unas = lambda x, z: [tubo([(x + .46, y * 1.18, z), (x + .66, y * 1.28, z - .03), (x + .80, y * 1.32, z - .16)], (.065, .05, .004), 6) for y in (-.21, -.07, .07, .21)]
    P['brazo'] = arma('Lobo_brazo', dict(escama=[tubo([(.05, 0, .55), (.06, 0, .0), (.02, 0, -.7), (0, 0, -1.5)], (.36, .52, .42, .25), 10)] + pelo((.2, -.25, -.65, -1.0), .44, 9, .85, .18)), pal)
    P['antebrazo'] = arma('Lobo_antebrazo', dict(escama=[tubo([(0, 0, .1), (.02, 0, -.5), (0, 0, -1.1), (0, 0, -1.5)], (.24, .25, .18, .17), 9)] + pelo((0, -.4), .24, 7, .62, .12), melena=[hoja((-.18, 0, -.1 - .28 * k), (-.75, G.uniform(-.2, .2), -1), (-1, 0, 0), .75, .13, .3) for k in range(4)]), pal)
    P['mano'] = arma('Lobo_mano', dict(escama=[tubo([(0, 0, .08), (.04, 0, -.18), (.16, 0, -.34)], (.17, .19, .20), 8)] + dedos(.08, -.36), cuerno=unas(.08, -.36)), pal)
    P['muslo'] = arma('Lobo_muslo', dict(escama=[tubo([(-.1, 0, .5), (-.05, 0, .0), (.05, 0, -.75), (0, 0, -1.6)], (.40, .66, .56, .28), 10)] + pelo((.25, -.2, -.6, -1.0), .56, 10, .95, .20)), pal)
    P['pierna'] = arma('Lobo_pierna', dict(escama=[tubo([(0, 0, .1), (-.04, 0, -.45), (0, 0, -1.1), (0, 0, -1.5)], (.28, .28, .18, .16), 9)] + pelo((0, -.4, -.8), .24, 7, .66, .13)), pal)
    P['pie'] = arma('Lobo_pie', dict(escama=[tubo([(0, 0, .1), (0, 0, -.5), (.02, 0, -.95), (.12, 0, -1.10)], (.17, .15, .16, .19), 8)] + dedos(.06, -1.12), cuerno=unas(.06, -1.12), melena=[hoja((-.12, 0, .05), (-.6, 0, -1), (-1, 0, 0), .6, .12, .3)]), pal); return P


#         cuerpo: alto cabeceo espalda | cuello cabeza mandíbula | mano D (hombro codo muñeca) mano I | pata D (cadera rodilla tobillo) pata I | cola
POSE = dict(quieto=(0, 4, 0, 34, -30, 5, -18, 20, 14, -12, 16, 12, 26, -58, 40, 20, -54, 40, -28), grune=(0, -7, -6, 6, -4, 24, -6, 6, 14, -30, 46, 8, 34, -72, 44, 22, -60, 44, -6), aulla=(0, 9, 4, 62, 14, 34, -22, 24, 10, -14, 18, 10, 30, -62, 42, 22, -58, 42, -42),
            salta=(.0, 13, -10, 12, -2, 66, 78, 6, 24, 62, 18, 24, -44, -18, 26, -56, -12, 26, 10), muerde=(0, -8, 14, -8, -8, 3, 46, 20, 10, 30, 34, 10, 10, -60, 40, -8, -50, 36, 14))
def pose_(n, f):
    if n != 'galope': return np.array(POSE[n], float)
    u = f * 2 * math.pi / 13; m = lambda q: max(0., math.cos(q)); mano = lambda q: (6 + 52 * math.sin(q), 14 - 88 * m(q), 12 + 20 * m(q)); pata = lambda q: (8 + 50 * math.sin(q), -42 - 50 * m(q), 34 + 22 * m(q)); return np.array((0, 8 * math.sin(u + 1.9), 15 * math.sin(u + .6), 20 - 6 * math.sin(u + 1.9), -10, 26 + 8 * math.sin(u), *mano(u), *mano(u - .7), *pata(u + 2.6), *pata(u + 2.0), 6 + 14 * math.sin(u + 1.)), float)


def lobo(E, pal, e, K, funde=(3, 5)):
    fs = sorted(K); f0, f1 = fs[0], min(fs[-1], E.fin); P = partes(pal); Up = lambda a: np.array([[math.cos(math.radians(a)), 0, -math.sin(math.radians(a))], [0, 1, 0], [math.sin(math.radians(a)), 0, math.cos(math.radians(a))]]); T = {}
    for f in range(f0, f1 + 1):
        i = max(k for k, g in enumerate(fs) if g <= f); a, b = fs[i], fs[min(i + 1, len(fs) - 1)]; u = (f - a) / (b - a) if b > a else 0.; s = u * u * (3 - 2 * u); (la, na), (lb, nb) = K[a], K[b]; cor = na == nb == 'galope'; m = u if cor or 'salta' in (na, nb) else s
        lu = np.array(la, float) * (1 - m) + np.array(lb, float) * m; q = pose_(na, f) * (1 - s) + pose_(nb, f) * s; y = math.radians(lu[3]); R0 = np.array([[math.sin(y), math.cos(y), 0], [-math.cos(y), math.sin(y), 0], [0, 0, 1.]]); r_ = math.sin(f * .16); q[1] += r_ * 1.2; q[3] += r_ * 2; Rc = R0 @ Up(q[1]); Rh = R0 @ Up(q[1] - q[2]); O = np.zeros(3); D = {}
        D['pecho'] = (O, Rc); ju = Rc @ (-1.15, 0, .02); D['cadera'] = (ju + Rh @ (-.9, 0, 0), Rh); hi = D['cadera'][0]; Rn = Rc @ Up(q[3]); ne = Rc @ (1.05, 0, .38); D['cuello'] = (ne, Rn); Rk = Rn @ Up(q[4]); hd = ne + Rn @ (1.45, 0, .05); D['cabeza'] = (hd, Rk); D['mandibula'] = (hd + Rk @ (.52, 0, -.12), Rk @ Up(-q[5])); D['cola'] = (hi + Rh @ (-1.55, 0, .12), Rh @ Up(-q[18])); zs = []
        for n0, s_, j, (n1, n2, n3), (l1, l2) in (('md', -1, 6, ('brazo', 'antebrazo', 'mano'), (1.5, 1.5)), ('mi', 1, 9, ('brazo', 'antebrazo', 'mano'), (1.5, 1.5)), ('pd', -1, 12, ('muslo', 'pierna', 'pie'), (1.6, 1.5)), ('pi', 1, 15, ('muslo', 'pierna', 'pie'), (1.6, 1.5))):
            R, c = (Rc, Rc @ (.75, s_ * .62, -.45)) if j < 12 else (Rh, hi + Rh @ (-.75, s_ * .50, -.12)); a1, a2, a3 = q[j], q[j] + q[j + 1], q[j] + q[j + 1] + q[j + 2]; R1, R2 = R @ Up(a1), R @ Up(a2); R3 = R @ Up(a3); p2 = c + R1 @ (0, 0, -l1); p3 = p2 + R2 @ (0, 0, -l2); D[n0 + n1] = (c, R1); D[n0 + n2] = (p2, R2); D[n0 + n3] = (p3, R3); zs.append((p3 + R3 @ (.25, 0, -.52 if j < 12 else -1.28))[2])
        z0 = lu[2] - e * min(zs) + e * (max(0., math.sin(f * 2 * math.pi / 13 + 1.2)) * .7 if 'galope' in (na, nb) else 0); T[f] = {k: (np.array((lu[0], lu[1], z0)) + e * p, R) for k, (p, R) in D.items()}
    for k in T[f0]:
        me = P[k] if k in P else P[k[2:]]; o = sin_sombra(props(obj(E.nombre('lobo_' + k), me, 'Efectos'))); o.rotation_mode = 'QUATERNION'; o.scale = (e,) * 3; Lc, Q, u = {}, {}, None
        for f in T: p, R = T[f][k]; q = Matrix(R.tolist()).to_quaternion(); q = -q if u and u.dot(q) < 0 else q; u = q; Lc[f] = tuple(p); Q[f] = tuple(q)
        clave(o, 'location', Lc, LIN); clave(o, 'rotation_quaternion', Q, LIN); a, b = funde; clave(o, '["op"]', {**({f0: 0., f0 + a: 1.} if a else {f0: 1.}), **({f1 - b: 1., f1: 0.} if b else {})}, LIN); E.ver(o, f0, f1)
