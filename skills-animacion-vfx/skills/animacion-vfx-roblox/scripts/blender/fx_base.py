"""Base de efectos para las escenas: destellos, cintas, chispas y aura, todo anclado a puntos 3D (manos, codos, impactos) y con claves editables. La usan escena.py y ulti_fx.py."""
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
