"""dragon.py : dragón largo dibujado escama por escama (lo usa ulti_fx.py). Todo sale del color de la paleta.
  @ fx dragon 6 3.6 34 108:0,2,3 117:0,88,14 150:30,-28,48      paleta, grosor del cuerpo, largo (en grosores), cuadro:x,y,z por donde pasa la cabeza
El cuerpo sigue el mismo camino que la cabeza y ondula más hacia la cola (por eso no hay que animarlo: se dibuja el camino). Cada tramo = anillo de escamas que tapan al siguiente + placa de panza + aleta de lomo. Cabeza con mandíbula que se abre, cuernos, melena, bigotes y dientes; cuatro patas con garras."""
from base import *
from alas import pluma_, ejes_, tubo, junta, tonos
from scipy.interpolate import PchipInterpolator
LIN = 'LINEAR'


def mat_ser(pal, capa):                                              # como las plumas (raíz tapada → punta, filo claro) pero con luz de arriba, para que el cuerpo tenga volumen
    nm = f'Ser_{int(pal)}_{capa}'; m = bpy.data.materials.get(nm)
    if m: return m
    _, o, md, v, c = [np.array(x[1], float) for x in PAL[int(pal)][:5]]; b = np.array((255., 255, 255)); mz = lambda a, q, t: tuple(int(x) for x in a * (1 - t) + q * t)
    r, me, p, bo = dict(escama=(mz(o, md, .15), mz(o, md, .75), mz(md, v, .55), mz(v, c, .55)), panza=(mz(md, v, .5), mz(v, c, .55), mz(c, b, .25), mz(c, b, .7)), aleta=(mz(md, v, .3), mz(v, c, .2), mz(c, b, .5), mz(c, b, .9)), cuerno=(mz(v, c, .5), mz(c, b, .4), mz(b, b, 1), mz(b, b, 1)), melena=(mz(md, v, .2), mz(v, c, .45), mz(c, b, .7), mz(c, b, .95)), luz=(mz(c, b, .8),) * 4, boca=(mz(o, md, .4), mz(o, md, .6), mz(o, md, .8), mz(o, md, .8)))[capa]
    m = bpy.data.materials.new(nm); n = N(m); s = n('SeparateXYZ', n('UVMap').outputs[0]); u, w = s.outputs[0], s.outputs[1]; a = n.m('ABSOLUTE', n.m('MULTIPLY', n.m('SUBTRACT', u, .5), 2.)); col = n.rampa(w, [(0, r), (.35, r), (.68, me), (1, p)])
    if capa in ('escama', 'panza', 'aleta', 'melena'): col = n.mezcla(n.m('MULTIPLY', n.m('GREATER_THAN', n.m('MAXIMUM', a, n.m('MULTIPLY', w, .92)), .82), .8), col, (*lin(bo), 1))
    z = n('SeparateXYZ', n('NewGeometry').outputs[1]).outputs[2]; k = n('Clamp', n.m('ADD', .72, n.m('MULTIPLY', z, .42)), .34, 1.12).outputs[0] if capa != 'luz' else None; e = n('Emission', col, k if k is not None else 1.3)
    if k is not None: m.node_tree.links.new(k, e.inputs[1])
    n.sale(n('MixShader', n('Clamp', n.prop('op')).outputs[0], n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def arma(nombre, PZ, pal):                                           # PZ = {capa: [(V, F, UV)…]} → una malla con un material por capa
    me = None; V, F, U, M = [], [], [], []
    for k, (capa, L) in enumerate(PZ.items()):
        v, f, u = junta(L); j = len(V); V += v; F += [tuple(j + i for i in c) for c in f]; U += u; M += [k] * len(f)
    me = malla(nombre, V, F, U, None); [me.materials.append(mat_ser(pal, c)) for c in PZ]; me.polygons.foreach_set('material_index', M); return me


def hoja(p, d, nr, L, W, punta=.5, curva=0., n=7):                  # escama, mechón o aleta: hojita combada desde p hacia d
    v, f, u = pluma_(punta, curva, n); d = np.array(d, float); nr = np.array(nr, float); R = ejes_(d / np.linalg.norm(d), nr / np.linalg.norm(nr)); return [tuple(np.array(p) + R @ (np.array(q) * (L, W, W))) for q in v], f, u


def casco(X, W, T, B, z=0., n=14, e=.8):                            # cuerpo por secciones con ancho, techo y piso propios (medio cuadrado, para que no sea un tubo)
    V, F, U = [], [], []; g = lambda c: math.copysign(abs(c) ** e, c)
    for i, (x, w, t, b) in enumerate(zip(X, W, T, B)):
        for k in range(n): a = k / n * 6.2832; s = math.sin(a); V.append((x, w * g(math.cos(a)), z + (t if s > 0 else b) * g(s))); U.append((.5 + .5 * math.cos(a) * .8, .45 + .5 * max(0, s)))
    return V, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(X) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple((len(X) - 1) * n + k for k in range(n))], U


def cono(p, d, L, r): p = np.array(p, float); d = np.array(d, float); d /= np.linalg.norm(d); return tubo([p, p + d * L * .5, p + d * L], (r, r * .62, r * .04), 6)


def tramo(pal):                                                      # un tramo de cuerpo, radio 1, mira a +X; las escamas van para atrás
    E1 = []
    for k in range(9): a = math.radians(-34 + 248 * (k + .5) / 9); nr = (0, math.cos(a), math.sin(a)); E1.append(hoja((.42, .96 * nr[1], .96 * nr[2]), (-1, nr[1] * .20, nr[2] * .20), nr, 1.18, .27, .45))
    for k in range(8): a = math.radians(-20 + 220 * (k + .5) / 8); nr = (0, math.cos(a), math.sin(a)); E1.append(hoja((.10, .93 * nr[1], .93 * nr[2]), (-1, nr[1] * .16, nr[2] * .16), nr, 1.05, .25, .45))
    V, F, U = [], [], []
    for i, x in enumerate((.46, -.10, -.62)):                        # placa de la panza
        for j in range(7): a = math.radians(212 + 116 * j / 6); q = (.98, 1.03, 1.10)[i]; V.append((x, q * math.cos(a), q * math.sin(a))); U.append((.5 + (j / 6 - .5) * .9, i / 2))
    F = [(i * 7 + j, i * 7 + j + 1, i * 7 + j + 8, i * 7 + j + 7) for i in range(2) for j in range(6)]; al = hoja((.30, 0, .92), (-1, 0, 1.05), (0, 1, 0), 1.35, .30, .35, -.35)
    return arma('Dragon_tramo', dict(escama=E1 + [tubo([(.5, 0, 0), (-.6, 0, 0)], (.90, .90), 12)], panza=[(V, F, U)], aleta=[al]), pal)


def cabeza_(pal):
    G = np.random.default_rng(12); S = (-1, 1); X = [-.35, .1, .6, 1.0, 1.4, 1.9, 2.4, 2.75, 2.92]; W = [.66, .88, .98, .82, .60, .52, .60, .48, .2]; T = [.66, .90, 1.02, .80, .50, .40, .52, .40, .12]
    cr = casco(X, W, T, [.55, .5, .26, .15, .10, .08, .08, .06, .03], .08); bu = [tubo([(2.40, s * .28, .50), (2.62, s * .30, .58), (2.80, s * .26, .44)], (.10, .20, .10), 8) for s in S]
    ce = [hoja((1.42, s * .56, .72), (-1, s * .28, .42), (0, s * .5, 1), 1.5, .26, .5) for s in S] + [hoja((.95 - .3 * k, s * .30, .95 + .05 * k), (-1, s * .1, .25), (0, s * .3, 1), .8, .20, .45) for s in S for k in range(3)] + [hoja((1.95 - .42 * k, 0, .50 + .12 * k), (-1, 0, .34), (0, 0, 1), .62, .20, .45) for k in range(4)] + [hoja((.9, s * .86, -.05 + .30 * k), (-1, s * .45, -.15 + .25 * k), (0, s, .2), 1.15, .22, .45) for s in S for k in range(3)]
    cu = [tubo([(.30, s * .42, .85), (-.35, s * .72, 1.42), (-1.20, s * .98, 1.80), (-2.1, s * 1.0, 1.86), (-2.8, s * .86, 1.66)], (.21, .18, .14, .09, .01), 9) for s in S] + [tubo([(-.60, s * .82, 1.55), (-.78, s * 1.10, 2.02), (-1.15, s * 1.28, 2.40)], (.12, .09, .01), 7) for s in S]
    di = [cono((x, s * float(np.interp(x, X, W)) * .84, .06), (.05, s * .10, -1), L_, .085) for s in S for x, L_ in ((1.10, .24), (1.36, .27), (1.62, .30), (1.88, .34), (2.14, .44), (2.44, .66), (2.72, .40))]
    me = [hoja((-.05 - .22 * (k % 3), math.cos(a) * .82, math.sin(a) * .82 + .1), (-1, math.cos(a) * .52 * q, math.sin(a) * .52 * q + .08), (0, math.cos(a), math.sin(a)), G.uniform(1.6, 3.0), .22, .3, G.uniform(-.2, .2)) for k, (a, q) in enumerate(zip(np.linspace(-.9, 4.04, 30), G.uniform(.6, 1.5, 30)))]
    oj = [tubo([(.86, s * .84, .46), (.98, s * .90, .50), (1.14, s * .84, .54), (1.28, s * .72, .56)], (.02, .13, .12, .02), 8) for s in S]
    ca = arma('Dragon_cabeza', dict(escama=[cr] + bu + ce, cuerno=cu + di, melena=me, luz=oj, boca=[casco([.3, 1.2, 2.5], [.7, .5, .44], [.02] * 3, [.05] * 3, .0)]), pal)
    jX = [-.15, .35, .9, 1.5, 2.0, 2.28]; jW = [.60, .68, .50, .42, .42, .2]; ja = casco(jX, jW, [.06, .05, .04, .04, .06, .04], [.40, .46, .36, .28, .32, .12]); dj = [cono((x, s * float(np.interp(x, jX, jW)) * .82, .02), (.05, s * .08, 1), L_, .075) for s in S for x, L_ in ((.95, .22), (1.25, .24), (1.55, .28), (1.90, .52), (2.12, .30))]; ba = [hoja((1.7 - .30 * k, (k % 3 - 1) * .24, -.26), (-1, (k % 3 - 1) * .2, -.75 - .05 * k), (0, 0, -1), G.uniform(.9, 1.7), .17, .3, G.uniform(-.2, .2)) for k in range(7)]
    le = tubo([(.2, 0, .08), (.9, 0, .20), (1.6, 0, .26), (2.1, 0, .46), (2.5, 0, .42)], (.22, .24, .20, .13, .01), 8); mj = arma('Dragon_mandibula', dict(escama=[ja], cuerno=dj, melena=ba, panza=[le]), pal)
    return ca, mj


def bigote(pal, s): return arma('Dragon_bigote', dict(aleta=[tubo([(0, 0, 0), (.45, s * .7, -.05), (.25, s * 1.7, .35), (-.9, s * 2.5, 1.0), (-2.6, s * 2.8, 1.1), (-4.4, s * 2.5, .5), (-5.8, s * 2.6, .6)], (.11, .12, .10, .085, .06, .04, .004), 7)]), pal)


def pata(pal, s):
    G = np.random.default_rng(5); T = [tubo([(.1, s * .55, -.35), (-.35, s * 1.15, -.75), (-.55, s * 1.45, -1.20)], (.52, .42, .26), 9), tubo([(-.55, s * 1.45, -1.15), (.0, s * 1.60, -1.60), (.45, s * 1.68, -1.86)], (.28, .22, .20), 8), tubo([(.35, s * 1.68, -1.80), (.70, s * 1.70, -1.96)], (.26, .24), 8)]
    C = [tubo([(.66, s * 1.70 + y, -1.94), (1.10, s * 1.70 + y * 1.9, -1.92), (1.42, s * 1.70 + y * 2.2, -2.14), (1.52, s * 1.70 + y * 2.2, -2.46)], (.13, .13, .09, .005), 7) for y in (-.24, -.02, .22)] + [tubo([(.40, s * 1.70, -2.0), (.12, s * 1.72, -2.22), (.06, s * 1.72, -2.52)], (.12, .09, .005), 7)]
    return arma('Dragon_pata', dict(escama=T, cuerno=C, melena=[hoja((-.45, s * (1.35 + .06 * k), -1.0 - .08 * k), (-1, s * .12 * k, .35 - .22 * k), (0, s, 0), G.uniform(.9, 1.5), .16, .3) for k in range(5)]), pal)


def dragon(E, pal, r, largo, K, paso=.60, op=1.):
    fs = sorted(K); f0, f1 = fs[0], min(fs[-1], E.fin); c = PchipInterpolator(fs, np.array([K[f] for f in fs], float)); n = int(largo / paso); d0 = np.array(K[fs[0]]) - np.array(c(fs[0] + .6)); d0 = d0 / (np.linalg.norm(d0) + 1e-9)
    T = np.arange(fs[0], fs[-1] + .01, .1); P = c(T); P[1:-1] = P[1:-1]; k_ = np.ones(9) / 9; Q = np.stack([np.convolve(np.pad(P[:, j], 4, mode='edge'), k_, 'valid') for j in range(3)], 1); A = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); en = lambda a: np.array([np.interp(a, A, Q[:, j]) for j in range(3)])
    rad = lambda u: r * float(np.interp(u, (0, .10, .30, .60, .85, 1.), (.70, .86, 1., .86, .42, .10))); ph = 7.6 * r
    def punto(f, d):                                                # lugar del cuerpo a distancia d de la cabeza
        a = float(np.interp(f, T, A)) - d; p = en(max(a, 0.)); t = en(max(a, 0.) + .4 * r) - en(max(a, 0.) - .4 * r); t = t / (np.linalg.norm(t) + 1e-9); s = np.cross((0, 0, 1.), t); s = s / (np.linalg.norm(s) + 1e-9) if np.linalg.norm(s) > .05 else np.array((1., 0, 0)); w = np.cross(t, s); g = min(1., d / (7 * r)) * min(1., max(0, a) / (5 * r)); q = 2 * math.pi * (d / ph) + f * .20
        return p + (s * math.sin(q) * 1.15 + w * math.cos(q * .8 + 1.) * .55) * r * g, a
    B = {}
    for f in range(f0, f1 + 1):                                     # base de cada tramo, con el lomo arrastrado de uno a otro para que no se dé vuelta
        PT = [punto(f, i * paso * r) for i in range(-1, n + 2)]; L_ = []; up = None
        for i in range(n + 1):
            t = PT[i][0] - PT[i + 2][0]; t = t / (np.linalg.norm(t) + 1e-9); u = np.array((0, 0, 1.)) if up is None else up * .86 + np.array((0, 0, .14)); u = u - t * (u @ t); u = u / (np.linalg.norm(u) + 1e-9); up = u; L_.append((PT[i + 1][0], np.stack([t, np.cross(u, t), u], 1), PT[i + 1][1]))
        B[f] = L_
    def pone(nm, me, i, dl=(0, 0, 0), e=1., rot=None):             # objeto pegado al tramo i
        o = sin_sombra(props(obj(E.nombre(nm), me, 'Efectos'))); o.visible_glossy = True; o.rotation_mode = 'QUATERNION'; Lc, Qt, S = {}, {}, {}; u = None; q_ = rad(i / n) if i else r * 1.22
        for f in range(f0, f1 + 1):
            p, R, a = B[f][i]; z = min(1., max(0., a / (1.2 * r) + (1 if i == 0 else 0))); M = R @ rot(f) if rot else R; q = Matrix(M.tolist()).to_quaternion(); q = -q if u and u.dot(q) < 0 else q; u = q; Lc[f] = tuple(p + R @ np.array(dl) * q_); Qt[f] = tuple(q); S[f] = (q_ * e * z,) * 3 if i else (q_ * e * min(1., (f - f0 + 1) / 3),) * 3
        clave(o, 'location', Lc, LIN); clave(o, 'rotation_quaternion', Qt, LIN); clave(o, 'scale', S, LIN); o['op'] = op; E.ver(o, f0, f1); return o
    me = tramo(pal); [pone('dragon', me, i) for i in range(1, n + 1)]; ca, mj = cabeza_(pal); ry = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); rz = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
    ab = lambda f: math.radians(20 + 12 * math.sin((f - f0) * .22) + 22 * max(0., min(1., (f - f1 + 12) / 8))); pone('dragon_cabeza', ca, 0, rot=lambda f: ry(-ab(f) * .32)); pone('dragon_mandibula', mj, 0, (.42, 0, -.16), rot=lambda f: ry(ab(f) * .85))
    for s in (-1, 1):
        pone('dragon_bigote', bigote(pal, s), 0, (2.45, s * .46, .30), rot=lambda f, s=s: ry(.22 * math.sin(f * .30 + s)) @ rz(.16 * math.sin(f * .24 + 1 + s)))
        for i, fz in ((max(4, int(n * .20)), 0), (max(6, int(n * .56)), 2.)): pone('dragon_pata', pata(pal, s), i, e=1.12, rot=lambda f, s=s, fz=fz: ry(.38 * math.sin(f * .26 + fz + s * .9)))
