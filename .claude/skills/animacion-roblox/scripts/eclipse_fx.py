"""Efectos de «Eclipse»: todo anclado a puntos 3D (manos, codos, impactos) y con claves editables. monta(globals de eclipse.py)"""
from vfx import *
ORO, BL, ROJO, NARJ = 9., 4., 6., 2.; W_, H_ = 1280, 720
class FX(VFX):
    def giro_px(s, f, p, d): a, b = s.pix(f, p), s.pix(f, Vector(p) + Vector(d) * .2); return math.degrees(math.atan2(a[1] - b[1], b[0] - a[0]))
    def sello(s, tex, p, K, pal=ORO, delante=0., dirs=None, nombre=None):   # carta en el mundo mirando a cámara: K {cuadro: (ancho, alto|None, ángulo, opacidad, celda, brillo)} en studs; p fijo o función del cuadro; dirs = dirección 3D a la que se alinea
        fs = sorted(K); FR = range(fs[0], min(fs[-1], s.fin) + 1); T = {f: (list(K[f]) + [None, 0., 1., 0, 0.][len(K[f]) - 1:]) for f in fs}; I = lambda i, d=None: {f: float(np.interp(f, fs, [T[z][i] if T[z][i] is not None else T[z][d] for z in fs])) for f in FR}; A_, B_, G_, O_, R_ = I(0), I(1, 0), I(2), I(3), I(5); C_ = {f: T[max(z for z in fs if z <= f)][4] for f in FR}
        o = sin_sombra(props(obj(s.nombre(nombre or tex), plano(tex, -.5, .5, -.5, .5, 0, s.material(tex)), 'Efectos'), pal=pal)); o.rotation_mode = 'QUATERNION'; L, S, Qn = {}, {}, {}; u = None
        for f in FR:
            P = Vector(p(f) if callable(p) else p); c, R, _ = s.CAM[f]; d = (c - P); k = 1 - delante / max(d.length, delante * 1.4 + .01); L[f] = c - d * k; S[f] = (max(A_[f], 1e-4) * k, max(B_[f], 1e-4) * k, 1); g = G_[f] + (s.giro_px(f, P, dirs(f) if callable(dirs) else dirs) if dirs is not None else 0.); q = (R @ Matrix.Rotation(math.radians(g), 3, 'Z')).to_quaternion(); q = -q if u and q.dot(u) < 0 else q; u = Qn[f] = q
        clave(o, 'location', L, 'LINEAR'); clave(o, 'scale', S, 'LINEAR'); clave(o, 'rotation_quaternion', Qn, 'LINEAR')
        for n_, V in (('op', O_), ('bri', R_)): clave(o, f'["{n_}"]', V, 'LINEAR') if len(set(V.values())) > 1 else o.__setitem__(n_, V[fs[0]])
        clave(o, '["cel"]', C_); return s.ver(o, fs[0], min(fs[-1], s.fin))
    def golpe(s, f, p, t=4., pal=ORO, eje=None, ch=14, delante=1.7, fin=6, polvo=0., rgb=(255, 190, 50)):   # núcleo con agujas → aro → aro fino, en 5 cuadros; más onda, brillo, chispas y polvo
        a = (f * 47) % 360; s.sello('golpe', p, {f: (t * .95, None, a, 1, 0), f + 1: (t * 1.0, None, a + 12, .8, 1), f + 2: (t * 1.15, None, a + 20, .35, 2), f + 3: (t * 1.25, None, a + 26, .12, 3), f + 4: (t * 1.4, None, a + 32, 0, 3)}, pal, delante)
        s.sello('punto', p, {f: (t * 1.5, None, 0, .8), f + 2: (t * 1.8, None, 0, .35), f + 5: (t * 2., None, 0, 0)}, pal, delante + .1); s.sello('soplo', p, {f + 1: (t * .9, None, 40, .4, 1), f + 3: (t * 1.4, None, 55, .3, 2), f + 7: (t * 2., None, 70, 0, 3)}, BL, delante * .5)
        if ch: s.cubitos(ch, f, f + 11, p, tuple(np.array(eje if eje is not None else (0, 0, 1), float) * 9), rgb, .045 * t ** .5, 22., f, (1, 0), 1.5)
        if eje is not None: s.onda(f, p, eje, t * .62)
        if polvo: s.polvo(f, (p[0], p[1], 0), polvo)
    def toque(s, f, p, t, k=0, pal=ORO):                             # golpe rápido de ráfaga: cada uno distinto y se va en 3 cuadros, para no tapar el siguiente
        a = (f * 67) % 360; s.sello('golpe', p, {f: (t, None, a, 1, 0), f + 1: (t * .7, None, a + 30, 0, 0)}, pal, 1.7); s.sello('chispazo', p, {f: (t * 1.1, None, a, .9, k % 3), f + 1: (t * 1.5, None, a + 14, .9, (k + 1) % 3), f + 2: (t * 1.8, None, a + 20, .4, (k + 2) % 3), f + 3: (t * 1.9, None, a + 24, 0, 3)}, pal, 1.6)
        s.sello('soplo', p, {f + 1: (t * 1., t * .8, a, .5, 1), f + 3: (t * 1.5, t, a + 14, .3, 2), f + 5: (t * 1.8, t * 1.2, a + 20, 0, 3)}, BL, .6); s.cubitos(8, f, f + 9, p, (7, -5, 2 - 6 * (k % 2)), (255, 190, 50), .055, 22., f, (1, 0), 1.6)
    def onda(s, f, p, eje, r, n=8, rgb=(255, 246, 225), op=.8):      # anillo que se abre; nunca de canto: el eje se inclina hacia la cámara. En el piso ('Z') es una banda bajita
        if not isinstance(eje, str): v = (s.CAM[f][0] - Vector(p)).normalized(); e = Vector(eje).normalized(); e = -e if e.dot(v) < 0 else e; e = (e + v * max(0., 1.15 - e.dot(v))).normalized(); eje = tuple(e)
        al = .035 if eje == 'Z' else .10; s.aro({f: (*p, r * .25, r * al, op), f + 2: (*p, r * .95, r * al * 1.2, op * .8), f + n: (*p, r * 1.55, r * .02, 0.)}, eje, rgb)
    def polvo(s, f, p, t=1.6, n=4, dur=16, op=.62, bri=-.18, dire=(0, 0, 0), az=None):   # nubes bajas que se abren y se aplastan
        bri -= getattr(s, 'oscuro', 0.); G = np.random.default_rng(abs(f * 7 + int(p[0] * 13) + n) if az is None else az)
        for i in range(n):
            a = G.uniform(0, 2 * math.pi); v = np.array([math.cos(a), math.sin(a) * .7, 0]) * t * G.uniform(.5, 1.1) + np.array(dire, float); e = t * G.uniform(.7, 1.2); g = G.uniform(0, 360); d = int(dur * G.uniform(.7, 1.1)); q = np.array(p, float)
            fn = lambda x, v=v, e=e, d=d: tuple(q + v * (1 - math.exp(-(x - f) / (d * .28))) + np.array([0, 0, e * .30 + .02 * (x - f) * t]))
            s.sello('nube', fn, {f: (e * .5, e * .4, g, op * .7, 0, bri), f + 2: (e * 1.3, e * .95, g + 8, op, 0, bri), f + d // 2: (e * 2., e * 1.35, g + 20, op * .5, 0, bri), f + d: (e * 2.5, e * 1.6, g + 30, 0, 0, bri)}, BL, .2, nombre='polvo')
    def fondo(s, f0, f1, rgb):                                       # cuadro de impacto: color plano detrás de los personajes, sin piso
        s.mancha({f0: [(-40, -40), (W_ + 40, -40), (W_ + 40, H_ + 40), (-40, H_ + 40)], f1 + 1: None}, rgb, 260., nombre='fondo')
def aura(g, m, i, l, F, pal=ORO, col=(1., .50, .06), en_mano=1.55, luz=120.):   # fuego de un antebrazo (misma idea que en el estudio): carta de costado o de frente según hacia dónde apunta. F {cuadro: intensidad}
    CAM, MUN, FR = g['CAM'], g['MUN'], g['FR']; a, b, lu = llamas(f'Aura_{m.l}{l}_{min(F)}', m.O[i], l, g['TEX'], g['cam']); fs = sorted(F); L, F2, E, S, PA, PB, SB = {}, {}, {}, {}, {}, {}, {}
    for f in FR:
        g0 = float(np.interp(f, fs, [F[z] for z in fs])) if fs[0] <= f <= fs[-1] else 0.
        if g0 <= 0: L[f] = F2[f] = E[f] = 0.; S[f] = SB[f] = (1, 1, 1); PA[f] = PB[f] = tuple(a.location); continue
        B, C = MUN[m.l, i, f]; vis = np.array(CAM[f][0]) - C; vis /= np.linalg.norm(vis); ej = B[:, 2]; k = float(-(ej @ vis)); fr = float(np.clip((abs(k) - .62) / .25, 0, 1)); L[f], F2[f], E[f] = (1 - fr) * min(1, g0), fr * min(1, g0), luz * g0; y = np.cross(vis, ej); sg = 1. if y @ np.array(CAM[f][1].col[1]) >= 0 else -1.; cp = np.array(CAM[f][0])
        for off, P, SS, g2 in ((-1., PA, S, sg), (-.85 if k > 0 else .85, PB, SB, 1.)): O_ = C + ej * off; dd = float((O_ - cp) @ -np.array(CAM[f][1].col[2])); q = max(.35, 1 - en_mano / max(dd, 1.2)); w = B.T @ (cp + (O_ - cp) * q - C) + np.array(C1[i]); P[f] = tuple(map(float, w)); SS[f] = (q, q * g2, q)
    for o, d in ((a, L), (b, F2)): clave(o, '["op"]', d); clave(o, '["cel"]', {f: (f + (7 if l == 'I' else 0)) % (24 if o is a else 12) for f in FR}); o['pal'] = float(pal); h = {f: float(d[f] < .01) for f in FR}; clave(o, 'hide_render', {f: h[f] for f in FR if f == 0 or h[f] != h[f - 1]})
    clave(a, 'scale', S); clave(b, 'scale', SB); clave(a, 'location', PA); clave(b, 'location', PB); clave(lu.data, 'energy', E); lu.data.color = col
def monta(g):
    CAM, cam, TEX, MUN, FIN, FR, A, R, esc, pi_, su, cie, BUF = (g[k] for k in ('CAM', 'cam', 'TEX', 'MUN', 'FIN', 'FR', 'A', 'R', 'esc', 'pi_', 'su', 'cie', 'BUF')); m = lambda l, i, f: MUN[l, i, min(max(int(f), 0), FIN)]
    E = FX(CAM, cam, TEX, W_, H_, FIN, m); pt = lambda l, i, f, d=-1.: tuple(m(l, i, f)[1] + m(l, i, f)[0] @ np.array([0, 0, d])); LIN = 'LINEAR'; FU = os.path.join(os.path.dirname(TEX.rstrip('/')), 'Anton.ttf'); TODOS = A.O + R.O + BUF
    # ---------- caras ----------
    mc = mat_carta('Caras', TEX + '/caras.png', 4, 3)
    for q, K, pal in ((A, {0: 2, 23: 1, 41: 2, 47: 1, 62: 2, 71: 1, 104: 0, 126: 2, 144: 1, 178: 2, 190: 1, 212: 0, 219: 2, 234: 3, 243: 0, 260: 1, 265: 0, 274: 2}, 4.), (R, {0: 4, 38: 5, 103: 4, 136: 6, 163: 4, 168: 5, 194: 7}, 4.)): q.cara.data.materials[0] = mc; q.cara['pal'] = pal; clave(q.cara, '["cel"]', K)
    # ---------- cielo, sol y contraluz ----------
    val = lambda n_, d: clave(cie[n_].outputs[0], 'default_value', d, LIN); val('NOCHE', {0: 0., 113: 0., 128: .94, 193: .94, 194: .94, 199: 0.}); val('VIOLETA', {0: 0., 113: 0., 130: .30, 193: .30, 197: 0.}); val('OCASO', {0: 0., 193: 0., 199: .62, 295: .72}); val('AMBIENTE', {0: 1., 113: 1., 128: .30, 193: .30, 199: .95, 295: .9})
    SOLES = {0: (-.45, -.55, .70), 104: (.50, -.75, .45), 136: (-.75, -.45, .45), 144: (-.40, -.60, .70), 169: (-.3, -.7, .6), 192: (.62, -.60, .50), 212: (.72, -.42, .42)}; su.rotation_mode = 'QUATERNION'; clave(su, 'rotation_quaternion', {f: Vector(v).to_track_quat('Z', 'Y') for f, v in SOLES.items()}); clave(su.data, 'energy', {0: 2.4, 113: 2.4, 128: .16, 193: .16, 199: 2.3, 295: 2.2}, LIN); clave(su.data, 'color', {0: (1, .97, 1), 193: (1, .97, 1), 199: (1, .72, .46), 295: (1, .66, .38)}, LIN)
    co = sol((-.79, .61, .32), 0.); co.name = 'Contraluz'; co.data.color = (1., .56, .12); co.rotation_mode = 'QUATERNION'; clave(co, 'rotation_quaternion', {f: Vector(v).to_track_quat('Z', 'Y') for f, v in {0: (-.7, .7, .35), 136: (-.80, -.25, .35), 144: (-.35, .85, .45), 169: (-.1, .9, .38), 192: (-.80, .50, .35)}.items()}); clave(co.data, 'energy', {0: 0., 114: 0., 130: 3.4, 193: 3.4, 196: 0.}, LIN)
    fr = sol((.35, -.8, .25), 0.); fr.name = 'Frente_calido'; fr.data.color = (1., .74, .42); clave(fr.data, 'energy', {0: 0., 143: 0., 144: .7, 168: .7, 169: 1.1, 193: 1.1, 194: 0.}, LIN); fr.data.use_shadow = False
    no = {0: 0., 113: 0., 128: .85, 193: .85, 199: 0.}
    noA = {**no, 143: .85, 144: .5, 168: .5, 169: .22, 193: .22}
    for o in [pi_] + TODOS: clave(o, '["noche"]', noA if o in A.O + BUF else no, LIN)
    clave(pi_, '["hori"]', {0: 0., 113: 0., 128: .30, 193: .30, 199: .22, 295: .25}, LIN); clave(pi_, '["ocaso"]', {0: 1.}, LIN)
    # ---------- barridos (smears) ----------
    IMPACTOS = (73, 74, 168, 169, 194, 195); BA, ha = E.barrido(MUN, 'A', A.O, FR, g['CORTES'], sin=IMPACTOS); BR, hr = E.barrido(MUN, 'R', R.O, FR, g['CORTES'], sin=IMPACTOS + (92, 93, 94, 196, 197)); TODOS = TODOS + BA + BR; print('barridos', len(BA), len(BR))
    for o in BA + BR: clave(o, '["noche"]', noA if o in BA else no, LIN)
    raya = lambda l, i, f0, f1, an=.55, pal=ORO, d=-1., vida=6., op=1.: E.estela(lambda f: pt(l, i, f, d), f0, f1, an, vida, pal, op, 6., .45, nombre='estela_' + ('prota' if l == 'A' else 'rival'))
    # ---------- toma 1: la corrida ----------
    for f, i in ((0, 4), (4, 5), (8, 4), (12, 5), (15, 5), (18, 4)): p = pt('R', i, f); f < 12 and E.polvo(f, (p[0], p[1], 0), 1.1, 4, 9, .7, dire=(1.6, 0, .2)); f > 12 and E.polvo(f, (p[0], p[1], 0), 1.3, 5, 14, .6, dire=(1.2, 0, .3))
    for dy, z, w in ((.9, 3.4, .10), (-.7, 2.6, .12), (.3, 4.0, .07), (-1.1, 3.7, .05), (1.4, 1.6, .06), (-1.3, 1.2, .07)): E.estela(lambda f, dy=dy, z=z: Vector(m('R', 0, f)[1]) + Vector((1.1, dy, z - 3)), 0, 12, w, 6, BL, .55, 2., .3)
    G0 = np.random.default_rng(11)
    for k in range(16): a = G0.uniform(0, 1, 5); f0 = int(a[0] * 9); E.sello('viento', lambda f, a=a, f0=f0: (m('R', 0, f)[1][0] - 9 + (f - f0) * 3.6, 3.5 + 7 * a[1], .3 + 6.5 * a[2]), {f0: (4 + 5 * a[3], .08 + .14 * a[4], 0, 0), f0 + 1: (5 + 5 * a[3], .08 + .14 * a[4], 0, .5), min(f0 + 5, 12): (5 + 5 * a[3], .06, 0, .3)}, BL, 0., nombre='fondo_viento')
    raya('R', 2, 13, 21, .22, ROJO, vida=7.); raya('R', 3, 13, 20, .16, ROJO, vida=6.); E.polvo(18, (9.2, .3, 0), 2.0, 6, 14, .7, dire=(1., 0, .3)); E.onda(18, (9.2, .3, .15), 'Z', 1.8, 8, (232, 226, 214), .6)
    E.sello('estrella', lambda f: pt('R', 2, f), {20: (.3, None, 0, 0), 22: (2.8, None, 20, 1), 24: (1.8, None, 45, .8)}, ROJO, 1.4)
    # ---------- toma 2: gancho al aire y salida de cohete ----------
    raya('R', 2, 25, 33, .62, ROJO, vida=7.); E.estela(lambda f: pt('R', 2, f, -.4), 26, 32, .95, 9, BL, .5, 11., .1); raya('R', 3, 27, 35, .2, ROJO, vida=6.); q = pt('R', 2, 29); E.sello('soplo', q, {29: (2.2, 1.4, 20, .7, 0), 31: (4., 2.4, 24, .5, 1), 34: (5.6, 3., 28, .2, 2), 36: (6.4, 3.4, 30, 0, 3)}, BL, .4)
    p = pt('A', 4, 27); E.polvo(26, (p[0], p[1], 0), 1.2, 4, 13, .6, dire=(-.8, 0, .1)); E.polvo(29, (2.9, .3, 0), 1.2, 4, 14, .5, dire=(-1., -.4, .1))
    E.sello('estrella', lambda f: Vector(m('A', 1, f)[1]) + Vector((.45, -.62, .1)), {31: (.2, None, 0, 0), 33: (2.0, None, 15, 1), 35: (1.0, None, 40, .7), 37: (.2, None, 60, 0)}, BL, 1.)
    raya('A', 2, 34, 43, .62, vida=7.); E.estela(lambda f: pt('A', 2, f, .2), 35, 41, .85, 9, BL, .45, 12., .05); c = pt('A', 2, 38); E.golpe(38, c, 4.0, eje=(.45, -.35, .9), ch=20, polvo=1.5); E.contorno('A', (38, 39), 2.2, (255, 214, 90), piezas=(2,)); E.sello('viento', (5.4, .8, 6.), {39: (6., 1.4, 0, .8), 42: (8., 1.8, 0, .45), 46: (9., 2., 0, 0)}, BL, 0., (.25, 0, 1))
    E.estela(lambda f: m('A', 0, f)[1] + np.array([0, .3, -1.]), 37, 45, .7, 9, BL, .45, 12., .08)
    # ---------- toma 3: ráfaga ----------
    HIT = [(38, 2, 0), (49, 3, 2.3), (52, 2, 2.5), (54, 3, 2.3), (56, 2, 2.7), (59, 3, 3.0), (61, 2, 3.6), (61, 3, 0), (73, 4, 0)]
    for n, (f, i, t) in enumerate(HIT[1:-1]):
        raya('A', i, f - 2, f + 2, .55, vida=5.); E.estela(lambda x, i=i: pt('A', i, x, .3), f - 2, f + 1, .7, 7, BL, .4, 12., .05)
        if t: c = Vector(pt('A', i, f)) - Vector((.35, .25, 0)); E.toque(f, tuple(c), t, n)
    for i in (2, 3): raya('A', i, 62, 71, .16, vida=8.); raya('R', i, 74, 83, .2, ROJO, vida=8.)
    raya('A', 4, 62, 72, .2, vida=9.); raya('A', 4, 71, 76, .75, vida=7.); E.estela(lambda f: pt('A', 4, f, .1), 71, 75, .9, 8, BL, .5, 12., .05)
    E.sello('estrella', lambda f: pt('A', 4, f), {66: (.3, None, 0, 0), 69: (3.4, None, 12, 1), 71: (1.6, None, 40, .9), 72: (.4, None, 60, 0)}, ORO, 1.4)
    for k in range(5): E.estela(lambda f, k=k: Vector(pt('A', 4, f)) + Vector((math.cos(k * 1.26 + f * .4), .1, math.sin(k * 1.26 + f * .4))) * max(.1, 3.2 - .42 * (f - 63)), 63, 70, .05, 5, ORO, 1., 2., .5, nombre='espiral')
    # cuadros de impacto: silueta negra sobre blanco → silueta blanca sobre negro
    def impacto(f, fondo, pj, dur=1, extra=()): E.fondo(f, f + dur - 1, fondo); [E.resalta([o], {f: (1., *pj), f + dur: (0, 0, 0, 0)}) for o in extra]
    NEG, BLA, OR2 = (6, 5, 9), (250, 248, 242), (255, 186, 36)
    k_ = [E.fondo(73, 73, BLA), E.fondo(74, 74, NEG), E.fondo(168, 168, NEG), E.fondo(169, 169, OR2), E.fondo(194, 194, BLA), E.fondo(195, 195, NEG)]
    IMP = {73: NEG, 74: BLA, 168: BLA, 169: NEG, 194: NEG, 195: OR2}; sinpiso = {0: 0., **{f: 1. for f in IMP}, **{f + 1: 0. for f in IMP if f + 1 not in IMP}}; clave(pi_, 'hide_render', sinpiso)
    base = {0: (0., 255, 0, 0)}
    for f, c_ in IMP.items(): base[f] = (1., *c_); base.setdefault(f + 1, (0., *c_))
    sil = dict(base); sil.update({178: (0., 4, 3, 8), 179: (.55, 4, 3, 8), 180: (.9, 4, 3, 8), 188: (.9, 4, 3, 8), 189: (.5, 4, 3, 8), 190: (0., 4, 3, 8)}); 
    for o in TODOS:
        d = dict(sil)
        for f, i, _ in HIT[:-1]: o is A.O[i] and d.update({f - 1: (0., 255, 190, 40), f: (.9, 255, 190, 40), f + 1: (.35, 255, 170, 30), f + 2: (0., 255, 170, 30)})
        if o in A.O + BUF: d.update({f: (0., *v[1:]) for f, v in d.items() if 178 <= f <= 190})
        E.resalta([o], d)
    c = tuple(Vector(m('R', 0, 73)[1]) + Vector((-.3, -.7, .5))); E.golpe(73, c, 4.2, eje=(.35, -.35, -1), ch=26, fin=8); E.sello('chispazo', c, {73: (5.5, None, 10, 1, 1), 74: (7., None, 16, 1, 2), 75: (7.5, None, 20, 0, 3)}, ORO, 2.); E.sello('viento', (6.4, .6, 4.6), {75: (6, 1.8, 0, .7), 77: (8, 2.2, 0, .5)}, BL, 0., (.5, 0, -1))
    # ---------- vuelo, rebote y frenada ----------
    E.estela(lambda f: m('R', 0, f)[1], 78, 94, .75, 8, BL, .5, 12., .1); c = tuple(m('R', 0, 84)[1]); E.onda(81, m('R', 0, 81)[1], (1, -.3, -.7), 1.8, 8); E.golpe(84, (c[0], c[1] - .6, .5), 3.4, BL, (.2, -.3, 1), 22, polvo=2.2, rgb=(150, 146, 140)); E.onda(84, (c[0], c[1], .1), 'Z', 3.6, 12, (232, 226, 214), .7); E.suelo('grieta', {84: (2., 1.), 86: (7., 1.), 103: (7.4, .9)}, (c[0], c[1]), .02, BL, .6)
    E.golpe(94, (m('R', 0, 94)[1][0], -.8, .3), 1.9, BL, (0, -.3, 1), 10, polvo=1.4, rgb=(150, 146, 140))
    for f in range(94, 103, 2): x = pt('R', 5, f); E.polvo(f, (x[0] - .3, x[1], 0), 1.15 - (f - 94) * .04, 3, 14, .6, dire=(-1., 0, .2)); h = pt('R', 3, f); E.polvo(f, (h[0], h[1], 0), .8, 2, 12, .55, dire=(-.8, 0, .15)); E.cubitos(5, f, f + 8, (h[0], h[1], .1), (-7, -1, 5), (255, 200, 90), .045, 24., f, (1, .2), 1.1)
    # ---------- toma 4: cae blandito ----------
    E.polvo(107, (2.7, 0, 0), 1.5, 7, 18, .6); E.onda(107, (2.7, 0, .1), 'Z', 2.0, 9, (232, 226, 214), .6)
    # ---------- toma 4: se suelta y tapa el sol ----------
    ec = [];
    for f0, f1, foco, lejos, tam, K in ((113, 135, tuple(Vector(m('A', 1, 132)[1]).lerp(Vector(m('A', 2, 132)[1]), .55)), 190., 140., {113: (.05, .0), 117: (.55, 1.), 121: (1.08, 1.), 124: (.97, 1.), 135: (1.06, 1.)}), (144, 151, tuple(Vector(m('A', 1, 149)[1]) + Vector((1.6, 0, .4))), 150., 105., {144: (1., 1.), 151: (1.03, 1.)}), (169, 191, (17.0, 0, 9.6), 190., 190., {169: (.80, 1.), 191: (.92, 1.)}), (192, 197, (18.6, 0, 4.4), 170., 150., {192: (1., 1.), 194: (1.05, 1.), 195: (1.5, .9), 197: (2.4, 0.)})):
        cf = f1 if f0 != 169 else 183; c, _, _ = CAM[cf]; P = c + (Vector(foco) - c).normalized() * lejos; ec.append(E.sello('eclipse', P, {f: (v[0] * tam, None, (f - f0) * .35, v[1], 0, .1) for f, v in K.items()}, ORO, 0.)); E.sello('punto', P, {f: (v[0] * tam * 1.9, None, 0, v[1] * .40, 0, -.35) for f, v in K.items()}, ORO, -3.)
    aura(g, A, 2, 'D', {113: .0, 118: .1, 123: .45, 128: .9, 135: 1., 151: 1., 168: 1., 193: 1., 195: 0.}); aura(g, A, 3, 'I', {178: 0., 181: .9, 193: 1., 195: 0.}); ce = lambda f: tuple(m('A', 2, f)[1])
    E.onda(113, pt('A', 2, 113, 1.), (.4, -.3, 1), 1.6, 8, (255, 200, 80)); E.toque(114, pt('A', 2, 114, 1.), 1.5)
    for f in (117, 121, 125, 128, 131): x = np.array(ce(f)); z0, z1 = -1.3, 1.5; E.aro({f: (x[0], x[1], x[2] + z0, 1.5, .10, 0.), f + 3: (x[0], x[1], x[2] + z0 * .3, 1.15, .16, .95), f + 7: (x[0], x[1], x[2] + z1, .8, .05, 0.)}, 'Z', (255, 200, 80))
    for k in range(5): E.estela(lambda f, k=k: Vector(ce(f)) + Vector((math.cos(f * .55 + k * 1.26), math.sin(f * .55 + k * 1.26), 0)) * (3.6 - .13 * (f - 114)) + Vector((0, 0, -2.4 + .19 * (f - 114) + .3 * k)), 114 + k, 134, .07 + .02 * (k % 2), 9, ORO, .95, 2., .5, nombre='espiral')
    E.suelo('grieta', {114: (.5, 0.), 118: (6., 1.), 135: (17., 1.), 152: (18., 1.)}, (2.9, 0), .02, ORO, .3); G = np.random.default_rng(4); roca = mat_plastico('Roca', (.21, .20, .20)); ROC = []
    def piedra(n_, h): o = obj(E.nombre(n_), bloque(n_, h, (0, 0, 0), min(h) * .35), 'Escombros'); o.data.materials.append(roca); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); ROC.append(o); return o
    for k in range(26):                                              # piedritas que se despegan del piso
        a, r = G.uniform(0, 6.28), G.uniform(1.6, 6.5); x, y = 2.9 + r * math.cos(a), r * math.sin(a); t0 = int(G.uniform(115, 128)); v = G.uniform(.05, .16); o = piedra('Piedrita', tuple(G.uniform(.05, .19, 3))); w = G.normal(size=3) * .12; clave(o, 'location', {t0: (x, y, -.2), t0 + 3: (x, y, .15), 151: (x, y, .15 + v * (148 - t0)), 153: (x + .6 * math.cos(a), y + .6 * math.sin(a), .1 + v * (148 - t0)), 160: (x + 1.5 * math.cos(a), y + 1.5 * math.sin(a), .08)}, LIN); clave(o, 'rotation_euler', {t0: (0, 0, 0), 160: tuple(w * (160 - t0))}, LIN); E.ver(o, t0, 168)
    E.sello('estrella', lambda f: pt('A', 2, f), {131: (.5, None, 0, 0), 133: (5.5, None, 10, 1), 135: (8., None, 24, 1)}, ORO, 1.8)
    # ---------- toma 5: la cara ----------
    for k in range(16): a = G.uniform(0, 1, 6); E.sello('punto', lambda f, a=a: (15.4 + 2.6 * a[0], -1.2 + 2. * a[1], 1.6 + 2.6 * a[2] + (f - 136) * .06 * (1 + a[3])), {136: (.05 + .10 * a[4], None, 0, .9), 143: (.04 + .08 * a[4], None, 0, .5)}, ORO, 0.)
    # ---------- toma 6: el puñetazo a su propio antebrazo ----------
    E.sello('estrella', pt('A', 2, 149, 1.), {146: (.4, None, 0, 0), 148: (4.4, None, 20, 1), 150: (1.2, None, 45, 0)}, ORO, 1.); c = tuple(Vector(pt('A', 3, 151)) + Vector((0, -.5, 0))); E.golpe(151, c, 3.9, eje=(1, -.4, 0), ch=22, polvo=1.8); E.estela(lambda f: pt('A', 3, f), 149, 153, .6, 6, BL, .8, 8., .4); E.onda(151, c, (1, -.45, .1), 2.8, 9, (255, 214, 120))
    for f in range(153, 163): x = pt('A', 2, f, .9); E.onda(f, x, (1, -.4, .12), 1.0 + .08 * (f % 3), 6, (255, 206, 96) if f % 2 else (255, 246, 225), .75)
    for k in range(3): E.estela(lambda f, k=k: Vector(pt('A', 2, f, .3)) + Vector((0, math.cos(f * 1.25 + k * 2.09), math.sin(f * 1.25 + k * 2.09))) * .95, 152, 166, .10, 8, ORO if k else BL, 1., 2., .6, nombre='espiral')
    E.estela(lambda f: pt('A', 2, f, .8), 152, 163, .75, 7, ORO, .95, 9., .25, nombre='estela_prota'); E.sello('viento', lambda f: Vector(ce(f)) + Vector((-5.6, .4, 0)), {154: (6, 1.3, 180, .2), 157: (8, 1.7, 180, .32), 162: (9, 1.7, 180, .32), 164: (7, 1.5, 180, 0)}, ORO, 0.)
    for k in range(18): a = G.uniform(0, 1, 5); f0 = 153 + int(a[0] * 7); z = .5 + 6.5 * a[1]; y = 2 + 7 * a[2]; E.sello('viento', lambda f, y=y, z=z, a=a: (m('A', 2, f)[1][0] + 9 - (f - f0) * 3.4 * (1 + .4 * a[3]), y, z), {f0: (5 + 4 * a[4], .10 + .2 * a[3], 0, .0), f0 + 1: (6 + 4 * a[4], .10 + .2 * a[3], 0, .55), f0 + 5: (6 + 4 * a[4], .10, 0, .3), f0 + 6: (6, .1, 0, 0)}, BL, 0., nombre='fondo_viento')
    c = tuple(Vector(pt('A', 2, 163)) + Vector((.1, -.5, .1))); E.golpe(163, c, 3.2, eje=(-1, -.5, .2), ch=16, polvo=1.4)
    for f in range(164, 168): E.cubitos(9, f, f + 8, c, (-9, -2, 5), (255, 200, 70), .055, 24., f, (1, .2), 1.3); E.sello('chispazo', c, {f: (2.6 + .5 * (f % 2), None, f * 70, 1, (f % 2) + 1), f + 1: (2.8, None, f * 70 + 9, .7, 2)}, ORO, 1.8); E.polvo(f, (18.3, 0, 0), .8, 2, 12, .3, -.75, (.9, 0, 0))
    # ---------- 168–169: se rompe la guardia ----------
    c = tuple(Vector(pt('A', 2, 168)) + Vector((.6, -.5, .2))); E.golpe(168, c, 4.8, eje=(.4, 0, 1), ch=30, polvo=2.4); E.sello('pinches', c, {168: (7.5, None, 0, 1, 0), 169: (9.5, None, 8, 1, 1), 170: (11, None, 14, .22, 2), 172: (13, None, 20, 0, 3)}, ORO, 2.2); E.sello('garabato', (c[0], 6, 3.4), {168: (20, 11, 0, .9)}, BL, 0.); E.onda(169, (17.4, 0, .15), 'Z', 5.2, 12, (255, 206, 120), .7)
    E.estela(lambda f: m('R', 0, f)[1], 168, 179, .7, 9, ORO, .7, 12., .1)
    # ---------- toma 7: silueta contra el eclipse ----------
    x = m('A', 0, 178)[1]; E.sello('estrella', x, {175: (.4, None, 0, 0), 177: (9., None, 12, 1), 180: (3., None, 40, 0)}, BL, 1.6); E.onda(177, x, (.3, -.8, .3), 3.6, 8, (255, 220, 140)); E.estela(lambda f: m('A', 0, f)[1], 170, 178, .5, 7, ORO, .95, 8., .4, nombre='estela_prota')
    E.contorno('A', range(180, 189), 2.0, (255, 196, 70)); E.contorno('R', range(180, 189), 1.6, (255, 150, 40))
    ma = lambda f: (Vector(pt('A', 2, f)) + Vector(pt('A', 3, f))) / 2
    for k in range(7): a0 = k * .9; E.estela(lambda f, a0=a0: ma(f) + Vector((math.cos(a0 + f * .34), .2, math.sin(a0 + f * .34))) * max(.15, 4.4 - .50 * (f - 179 - k % 3)), 179 + k % 3, 188, .06 + .03 * (k % 2), 6, ORO, 1., 2., .5, nombre='espiral')
    E.sello('estrella', ma, {183: (.6, None, 0, 0), 186: (4., None, 15, 1), 188: (7.5, None, 30, 1), 190: (2., None, 50, 0)}, ORO, 1.5)
    for i in (2, 3): E.estela(lambda f, i=i: pt('A', i, f), 187, 194, .7, 8, ORO, 1., 7., .55, nombre='estela_prota')
    E.estela(lambda f: m('A', 0, f)[1], 188, 194, 1., 7, BL, .5, 14., .05)
    # ---------- toma 8: al piso ----------
    c = (19.2, -.5, .9); E.golpe(194, c, 10., eje=(0, 0, 1), ch=46, rgb=(255, 200, 70), fin=9); E.sello('pinches', c, {194: (10, None, 0, 1, 0), 195: (15, None, 10, 1, 1), 197: (19, None, 18, .7, 2), 200: (23, None, 24, 0, 3)}, ORO, 2.4); E.aro({194: (19.3, 0, 0, .8, 14, .9), 196: (19.3, 0, 0, 2.0, 22, .95), 200: (19.3, 0, 0, 2.6, 24, .32), 205: (19.3, 0, 0, 2.9, 24, 0.)}, 'Z', (255, 214, 110), 26., base=True)
    for r, d, op in ((5., 0, .9), (8.5, 1, .7), (12., 3, .5)): E.onda(194 + d, (19.3, 0, .15), 'Z', r, 14, (255, 236, 200), op)
    E.suelo('grieta', {194: (4., 1.), 196: (15., 1.), 211: (16., 1.)}, (19.3, 0), .02, ORO, 1.1); E.suelo('grieta', {212: (16., 1.), 250: (16., .8), 295: (16., .7)}, (19.3, 0), .02, BL, .6)
    for k in range(17):                                              # losas levantadas en corona
        a = k / 17 * 6.283 + G.uniform(-.12, .12); r = G.uniform(3.0, 3.9); lejos = abs((a + 1.0 + math.pi) % (2 * math.pi) - math.pi) > 1.3; h = (G.uniform(.55, .95) * (1 if lejos else .35), G.uniform(.5, .9) * (1 if lejos else .4), .22 if lejos else .12); o = piedra('Losa', h); t = math.radians(G.uniform(26, 62)); q = (Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(-t, 3, 'Y')).to_quaternion(); q0 = Matrix.Rotation(a, 3, 'Z').to_quaternion(); o.rotation_mode = 'QUATERNION'; x, y = 19.3 + r * math.cos(a), r * math.sin(a); z = h[0] * math.sin(t) * .55; clave(o, 'location', {194: (x, y, -.25), 196: (x + .2 * math.cos(a), y + .2 * math.sin(a), z + .35), 199: (x + .3 * math.cos(a), y + .3 * math.sin(a), z)}, LIN); clave(o, 'rotation_quaternion', {194: q0, 196: q, 199: q}, LIN); E.ver(o, 194, FIN)
    for k in range(34):                                              # cascotes con tiro parabólico
        a, v, u = G.uniform(0, 6.283), G.uniform(4, 13), G.uniform(9, 21); s_ = G.uniform(.07, .30); o = piedra('Cascote', (s_, s_ * G.uniform(.6, 1.1), s_ * G.uniform(.5, .9))); w = G.normal(size=3) * .28; K, Rr = {}, {}
        for f in range(194, 234): t = (f - 194) / 30; z = u * t - 17 * t * t; K[f] = (19.3 + (1.2 + v * t) * math.cos(a), (1.2 + v * t) * math.sin(a), max(z, s_ * .6)); Rr[f] = tuple(w * (f - 194)); 
        ult = next((f for f in range(200, 234) if K[f][2] <= s_ * .61), 233); K = {f: p for f, p in K.items() if f <= ult}; Rr = {f: p for f, p in Rr.items() if f <= ult}; clave(o, 'location', K, LIN); clave(o, 'rotation_euler', Rr, LIN); E.ver(o, 194, FIN)
    for k in range(12): a = k / 12 * 6.283; E.polvo(196, (19.3 + 2.6 * math.cos(a), 2.6 * math.sin(a), 0), 1.7, 2, 30, .55, -.30, (4.2 * math.cos(a), 4.2 * math.sin(a), .2), 100 + k)
    x = E.pix(205, m('A', 0, 205)[1])[0]; E.texto('ECL', FU, {196: f'{x - 275:.0f},250 300 a-3 o1', 198: f'{x - 305:.0f},240 356 a-3', 211: f'{x - 312:.0f},236 368 a-3 o1'}, (255, 190, 46), (18, 10, 6), 46., .12, .02); E.texto('PSE', FU, {196: f'{x + 285:.0f},216 300 a-3 o1', 198: f'{x + 315:.0f},202 356 a-3', 211: f'{x + 322:.0f},196 368 a-3 o1'}, (255, 190, 46), (18, 10, 6), 46., .12, .02)      # la I es él
    # ---------- toma 9: vuelve y se encastra ----------
    for k in range(8): a = G.uniform(0, 1, 5); x0, y0 = 19.3 + 3 * (a[0] - .5), 2.4 * (a[1] - .5); E.sello('nube', lambda f, a=a, x0=x0, y0=y0: (x0 + math.sin(f * .05 + a[2] * 6) * .4 + (f - 212) * .012, y0, .8 + (f - 212) * .045 * (1 + a[3])), {212: (1.4, 1.8, a[4] * 360, .42, 0, -.45), 250: (2.6, 3.2, a[4] * 360 + 25, .24, 0, -.45), 295: (4., 4.6, a[4] * 360 + 50, .06, 0, -.45)}, BL, 0., nombre='humito')
    for k in range(26): a = G.uniform(0, 1, 6); f0 = 212 + int(a[0] * 40); E.sello('punto', lambda f, a=a, f0=f0: (15 + 8 * a[1] + math.sin(f * .12 + a[2] * 9) * .25, -2.5 + 5 * a[3], .3 + (f - f0) * .05 * (1 + a[4])), {f0: (.02, None, 0, 0), f0 + 6: (.10 + .10 * a[5], None, 0, 1), min(f0 + 45, FIN): (.03, None, 0, 0)}, ORO, 0., nombre='brasa')
    E.polvo(215, (15.6, -1.6, 0), 1.2, 6, 18, .5); E.golpe(247, (19.3, -.5, .9), 2.0, eje=(-.2, 0, 1), ch=16, polvo=1.3, rgb=(120, 112, 104)); aura(g, A, 2, 'D', {246: 0., 248: .35, 258: .3, 260: .7, 263: 0.}, en_mano=.8, luz=40.); E.estela(lambda f: ce(f), 248, 260, .34, 9, ORO, .95, 5., .45, nombre='estela_prota')
    E.sello('soplo', lambda f: pt('A', 3, f), {243: (.6, None, 0, .9, 0), 245: (1.5, None, 10, .7, 1), 248: (2.4, None, 20, 0, 2)}, BL, .8); E.sello('estrella', lambda f: pt('A', 3, f), {242: (.3, None, 0, 0), 243: (1.8, None, 0, 1), 246: (.3, None, 40, 0)}, BL, 1.)
    c = pt('A', 2, 260, .9); E.golpe(260, c, 1.9, eje=(-.6, -.2, .5), ch=14); E.polvo(260, (14.2, -2.6, 0), 1., 4, 16, .45); E.onda(268, ce(268), (.2, -1, .2), 1.3, 7, (255, 220, 140)); E.sello('estrella', lambda f: Vector(m('A', 1, f)[1]) + Vector((.18, -.72, .16)), {278: (.1, None, 0, 0), 281: (1.9, None, 20, 1), 284: (.9, None, 45, .8), 288: (.1, None, 70, 0)}, BL, .5)
    for o in ROC: clave(o, '["noche"]', no, LIN)
