"""Efectos 2D/3D para peleas R6 en Blender: cartas en píxeles de cámara, estelas de mano, contornos de silueta, resaltados, trazos, texto y cubitos.
Todo queda como objetos con claves editables, en la colección «Efectos». Las posiciones van en píxeles de una vista de ANCHO×ALTO.
Una carta se escribe como {cuadro: 'x,y ancho[xalto] a<ángulo> o<opacidad> c<celda> b<brillo> d<distancia> p<paleta>'}; lo que no se dice se hereda."""
import re, cv2; from base import *
CELDAS = dict(pluma=(1, 1, 1), ignicion=(4, 2, 1), chispazo=(4, 1, 1), pinches=(4, 1, 1), anillo=(1, 1, 1), cristales=(2, 2, 0), tinta=(1, 3, 0), sangre=(3, 2, 1), nube=(1, 1, 1), vortice=(1, 1, 1), rayones=(1, 3, 1), garabato=(1, 1, 0), estrella=(1, 1, 1), punto=(1, 1, 1), estrella_negra=(1, 1, 0), humo=(3, 2, 1), grieta=(1, 1, 0), viento=(1, 1, 1), astilla=(1, 1, 0), cortes=(1, 1, 1), llama=(6, 4, 1), llama_frente=(4, 3, 1), soplo=(4, 1, 1), golpe=(4, 1, 1), eclipse=(1, 1, 1))
def mat_estela(nombre, lineas=6., semilla=0., nucleo=.35):          # cinta que se dibuja sola: UV.x = cuadro en que pasó la mano; props t (cuadro actual), vida, op, pal
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); s = n('SeparateXYZ', n('UVMap').outputs[0]); u, v = s.outputs[0], s.outputs[1]; ed = n.m('DIVIDE', n.m('SUBTRACT', n.prop('t'), u), n.prop('vida')); viva = n.m('MULTIPLY', n.m('GREATER_THAN', ed, 0.), n('Clamp', n.m('SUBTRACT', 1., ed)).outputs[0])
    lado = n.m('ABSOLUTE', n.m('SUBTRACT', n.m('MULTIPLY', v, 2.), 1.)); hilo = n('TexNoise', n('CombineXYZ', n.m('MULTIPLY', v, lineas), n.m('MULTIPLY', u, .06), semilla).outputs[0], None, 1., 2., .7).outputs[0]; hilo = n('Clamp', n.m('MULTIPLY', n.m('SUBTRACT', hilo, n.m('ADD', .44, n.m('MULTIPLY', ed, .16))), 14.)).outputs[0]
    nuc = n('Clamp', n.m('MULTIPLY', n.m('SUBTRACT', n.m('MULTIPLY', n.m('SUBTRACT', 1., ed), nucleo), lado), 6.)).outputs[0]; bor = n('Clamp', n.m('MULTIPLY', n.m('SUBTRACT', 1., lado), 4.)).outputs[0]; a = n.m('MULTIPLY', n.m('MULTIPLY', n.m('MAXIMUM', n.m('MULTIPLY', hilo, .8), nuc), bor), n.m('POWER', viva, .8)); a = n('Clamp', n.m('MULTIPLY', a, n.prop('op'))).outputs[0]
    g = n('Clamp', n.m('SUBTRACT', n.m('ADD', .72, n.m('MULTIPLY', nuc, .35)), n.m('MULTIPLY', ed, .25))).outputs[0]; pal = n.prop('pal'); o = n.rampa(g, PAL[0])
    for i in range(1, len(PAL)): o = n.mezcla(n('Clamp', n.m('SUBTRACT', pal, float(i - 1))).outputs[0], o, n.rampa(g, PAL[i]))
    e = n('Emission', o, 1.); n.sale(n('MixShader', a, n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m
def suaviza(P, k=6):                                                # Catmull-Rom: puntos intermedios de una trayectoria
    P = np.asarray(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(k) / k: a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def mat_aro(nombre, rgb, haces=0.):                                 # banda cilíndrica translúcida: UV.y = altura; haces > 0 la rompe en rayos verticales
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); s = n('SeparateXYZ', n('UVMap').outputs[0]); u, v = s.outputs[0], s.outputs[1]
    if haces: r = n('TexNoise', n('CombineXYZ', n.m('MULTIPLY', u, haces), n.m('MULTIPLY', v, .35), 0.).outputs[0], None, 1., 3., .6).outputs[0]; k = n('Clamp', n.m('MULTIPLY', n.m('SUBTRACT', r, .40), 5.)).outputs[0]; o = n.rampa(k, [(0, tuple(int(c * .5) for c in rgb)), (.45, tuple(rgb)), (.8, tuple(int(c * .4 + 153) for c in rgb)), (1, (255, 255, 255))] if tuple(rgb) not in ((255, 214, 110), (150, 215, 255)) and 'Aro_' in nombre and rgb[1] > rgb[0] * .9 or max(rgb) - min(rgb) > 200 or rgb[2] > 180 and rgb[0] > 160 else [(0, (225, 96, 12)), (.45, (255, 176, 40)), (.8, (255, 240, 190)), (1, (255, 255, 255))] if rgb[0] > rgb[2] + 40 else [(0, (60, 110, 235)), (.45, (110, 205, 255)), (.8, (235, 250, 255)), (1, (255, 255, 255))]); a = n.m('MULTIPLY', n.m('ADD', .25, n.m('MULTIPLY', k, .75)), n.m('POWER', n('Clamp', n.m('SUBTRACT', 1.05, v)).outputs[0], .5))
    else: r = n('TexNoise', n('CombineXYZ', n.m('MULTIPLY', u, 9.), n.m('MULTIPLY', v, 2.), 0.).outputs[0], None, 1., 2., .6).outputs[0]; a = n.m('ADD', .55, n.m('MULTIPLY', r, .6)); a = n.m('MULTIPLY', a, n.m('MAXIMUM', n.m('SUBTRACT', 1., n.prop('sube')), n.m('POWER', n('Clamp', n.m('SUBTRACT', 1., v)).outputs[0], 2.))); o = (*lin(rgb), 1)
    e = n('Emission', o, 1.); n.sale(n('MixShader', n('Clamp', n.m('MULTIPLY', a, n.prop('op'))).outputs[0], n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m
class VFX:
    def __init__(s, CAM, cam, TEX, ancho=797, alto=349, fin=537, arma=None): s.CAM, s.cam, s.TEX, s.w, s.h, s.fin, s.arma, s.n = CAM, cam, TEX, ancho, alto, fin, arma, {}
    def nombre(s, b): s.n[b] = s.n.get(b, 0) + 1; return f'{b}_{s.n[b]:02d}'
    def loc(s, f, x, y, d): k = d / s.CAM[f][2]; return ((x - s.w / 2) * k, (s.h / 2 - y) * k, -d)                             # píxel + distancia → coordenadas de la cámara
    def rayo(s, f, x, y): return (s.CAM[f][1] @ Vector(s.loc(f, x, y, 1.))).normalized()
    def piso(s, f, x, y): c = s.CAM[f][0]; r = s.rayo(f, x, y); return c + r * (-c.z / r.z)                                      # píxel → punto del suelo
    def pix(s, f, P): q = s.CAM[f][1].transposed() @ (Vector(P) - s.CAM[f][0]); return (q.x / -q.z * s.CAM[f][2] + s.w / 2, s.h / 2 - q.y / -q.z * s.CAM[f][2], -q.z)
    def ver(s, o, f0, f1):
        d = {0: 1., f0: 0., f1 + 1: 1.}; d = {k: v for k, v in d.items() if k > 0 or f0 > 0 or v == 0.}; clave(o, 'hide_render', d); clave(o, 'hide_viewport', d); return o
    def material(s, tex): c, fi, p = CELDAS[tex]; return mat_carta('Fx_' + tex, f'{s.TEX}/{tex}.png', c, fi, bool(p))
    def carta(s, tex, K, d=.5, pal=0., vo=1, hasta=None, ancla=None):  # carta pegada a la cámara; ancla: (cuadro→(x,y)) que se suma
        q = dict(x=0., y=0., w=100., h=None, a=0., o=1., c=0., b=0., d=None, p=pal); T = {}
        for f in sorted(K):
            for t in K[f].split():
                if re.match(r'-?[\d.]+,', t): q['x'], q['y'] = map(float, t.split(','))
                elif re.match(r'[\d.]+x[\d.]+$', t): q['w'], q['h'] = map(float, t.split('x'))
                elif re.match(r'[\d.]+$', t): q['w'] = float(t); q['h'] = None
                else: q[t[0]] = float(t[1:])
            T[f] = dict(q)
        f0, f1 = min(T), hasta if hasta is not None else max(T); fs = sorted(T); FR = range(f0, f1 + 1); I = lambda k: {f: float(np.interp(f, fs, [T[z][k] if T[z][k] is not None else T[z]['w'] for z in fs])) for f in FR}; X, Y, W, H, A, O, B, P = (I(k) for k in 'xywhaobp'); C = {f: T[max(z for z in fs if z <= f)]['c'] for f in FR}
        D = {f: (d(f) if callable(d) else d) if T[max(z for z in fs if z <= f)]['d'] is None else T[max(z for z in fs if z <= f)]['d'] for f in FR}; o = sin_sombra(props(obj(s.nombre(tex), plano(tex, -.5, .5, -.5, .5, 0, s.material(tex)), 'Efectos'))); o.parent = s.cam; k = {f: D[f] / s.CAM[f][2] for f in FR}
        if ancla: Z = {f: ancla(f) for f in FR}; X = {f: X[f] + Z[f][0] for f in FR}; Y = {f: Y[f] + Z[f][1] for f in FR}
        clave(o, 'location', {f: s.loc(f, X[f], Y[f], D[f]) for f in FR}, 'LINEAR'); clave(o, 'scale', {f: (W[f] * k[f] * vo, H[f] * k[f], 1) for f in FR}, 'LINEAR'); clave(o, 'rotation_euler', {f: (0, 0, math.radians(A[f])) for f in FR}, 'LINEAR')
        for n_, V in (('op', O), ('bri', B), ('pal', P)): clave(o, f'["{n_}"]', V, 'LINEAR') if len(set(V.values())) > 1 else o.__setitem__(n_, V[f0])
        clave(o, '["cel"]', C); return s.ver(o, f0, f1)
    def suelo(s, tex, K, centro, z=.03, pal=0., giro=0.):           # calcomanía en el piso {cuadro: (tamaño, opacidad)}; centro en el mundo
        o = sin_sombra(props(obj(s.nombre('suelo_' + tex), plano(tex, -.5, .5, -.5, .5, 0, s.material(tex)), 'Efectos'), pal=pal)); o.location = (centro[0], centro[1], z); o.rotation_euler[2] = giro; clave(o, 'scale', {f: (v[0], v[0] if len(v) < 4 else v[3], 1) for f, v in K.items()}, 'LINEAR'); clave(o, '["op"]', {f: v[1] for f, v in K.items()}, 'LINEAR'); clave(o, '["cel"]', {f: v[2] if len(v) > 2 else 0 for f, v in K.items()}); return s.ver(o, min(K), max(K))
    def mundo(s, f, x, y, d): return s.CAM[f][0] + s.CAM[f][1] @ Vector(s.loc(f, x, y, d))
    def aro(s, K, eje='Z', rgb=(255, 255, 255), haces=0., sube=0., base=False):   # banda cilíndrica 3D {cuadro: (x, y, z, radio, alto, op)} en el mundo
        n = 72; a = np.linspace(0, 2 * math.pi, n + 1); z0 = 0. if base else -.5; V = [(math.cos(t), math.sin(t), z) for z in (z0, z0 + 1) for t in a]; F = [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]; U = [(t / (2 * math.pi), z) for z in (0, 1) for t in a]; nm = s.nombre('aro'); o = sin_sombra(props(obj(nm, malla(nm, V, F, U, mat_aro('Aro_%02x%02x%02x_%g' % (*rgb, haces), rgb, haces)), 'Efectos'), sube=sube)); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
        o.rotation_euler = dict(Z=(0, 0, 0), X=(0, math.pi / 2, 0), Y=(math.pi / 2, 0, 0))[eje] if isinstance(eje, str) else Vector(eje).to_track_quat('Z', 'Y').to_euler(); clave(o, 'location', {f: v[:3] for f, v in K.items()}, 'LINEAR'); clave(o, 'scale', {f: (v[3], v[3], v[4]) for f, v in K.items()}, 'LINEAR'); clave(o, '["op"]', {f: v[5] for f, v in K.items()}, 'LINEAR'); return s.ver(o, min(K), max(K))
    def pegado(s, o, K):                                            # objeto 3D pegado a la cámara {cuadro: (x, y, tamaño en px, distancia)}
        o.parent = s.cam; fs = sorted(K); FR = range(fs[0], fs[-1] + 1); I = [{f: float(np.interp(f, fs, [K[z][i] for z in fs])) for f in FR} for i in range(4)]; clave(o, 'location', {f: s.loc(f, I[0][f], I[1][f], I[3][f]) for f in FR}, 'LINEAR'); clave(o, 'scale', {f: (I[2][f] * I[3][f] / s.CAM[f][2],) * 3 for f in FR}, 'LINEAR'); clave(o, 'rotation_euler', {fs[0]: (0, 0, 0), fs[-1]: (.05 * (fs[-1] - fs[0]), .12 * (fs[-1] - fs[0]), .09 * (fs[-1] - fs[0]))}, 'LINEAR'); return s.ver(o, fs[0], fs[-1])
    def cinta(s, P, w, uv=None, mira=None, cierra=False):           # malla de cinta: puntos 3D, medio ancho por punto; mira = punto desde donde se ve
        P = np.asarray(P, float); w = np.broadcast_to(w, len(P)); T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if cierra else np.gradient(P, axis=0); V = (P - np.asarray(mira)) if mira is not None else np.tile([0, 0, 1.], (len(P), 1)); N_ = np.cross(T, V); N_ /= np.linalg.norm(N_, axis=1, keepdims=True) + 1e-9
        for i in range(1, len(N_)): N_[i] = -N_[i] if N_[i] @ N_[i - 1] < 0 else N_[i]
        n = len(P); A = np.empty((2 * n, 3)); A[::2] = P + N_ * w[:, None]; A[1::2] = P - N_ * w[:, None]; F = [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * n), (2 * i + 2) % (2 * n)) for i in range(n if cierra else n - 1)]; u = np.arange(n) if uv is None else np.asarray(uv, float); U = np.empty((2 * n, 2)); U[::2, 0] = U[1::2, 0] = u; U[::2, 1] = 1; U[1::2, 1] = 0; return A, F, U
    def estela(s, fn, f0, f1, ancho=.45, vida=6., pal=4., op=1., lineas=6., nucleo=.3, hasta=None, nombre='estela', vel=0.):   # fn(cuadro) → punto del mundo; vel: studs por cuadro a los que llega al ancho entero
        fs = np.arange(f0, f1 + 1); P = suaviza([fn(int(f)) for f in fs]); u = np.linspace(f0, f1, len(P)); C = np.stack([np.array(s.CAM[int(round(x))][0]) for x in u]); an = ancho * np.clip((u - f0) / 1.5 + .15, 0, 1); an = an * np.clip(np.convolve(np.linalg.norm(np.gradient(P, axis=0), axis=1) * 6, np.ones(5) / 5, 'same') / vel - .12, 0, 1) if vel else an; A, F, U = s.cinta(P, an, u, C); nm = s.nombre(nombre)
        o = sin_sombra(props(obj(nm, malla(nm, A, F, U, mat_estela(f'Estela_{lineas:g}_{nucleo:g}', lineas, 0., nucleo)), 'Efectos'), pal=pal, op=op, vida=vida, t=0.)); fin = min(hasta or int(f1 + vida), s.fin); clave(o, '["t"]', {f0: f0 + .001, fin: float(fin)}, 'LINEAR'); return s.ver(o, f0, fin)
    def barrido(s, W, l, O, FR, cortes=(), piezas=range(6), umbral=1.45, cuerpo=2.5, largo=.92, tope=2.9, sin=()):   # smear de anime: entre un cuadro y el anterior (visto desde la cámara) la pieza deja una gota sólida de su propio color, con jirones. Sólo donde va rápido de verdad
        from scipy.spatial import ConvexHull; esq = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); G = np.random.default_rng(3); o_ = []; hechos = {}
        def antes(i, f, g):                                         # pieza del cuadro g vista en el encuadre del cuadro f
            R, C = W[l, i, g]; c0, r0, _ = s.CAM[g]; c1, r1, _ = s.CAM[f]; X = np.array(r1) @ np.array(r0).T; return X @ R, np.array(c1) + X @ (C - np.array(c0))
        for i in piezas:
            med = np.array(MED[i]) * .985
            for f in FR:
                if f < 2 or f in cortes or f in sin or f - 1 in cortes and False: continue
                (Ra, Ca), (Rb, Cb) = antes(i, f, f - 1), W[l, i, f]; ps = np.array([0, 0, -1.]) if i > 1 else np.zeros(3); ta, tb = Ca + Ra @ ps, Cb + Rb @ ps; d = np.linalg.norm(tb - ta)
                if d < (umbral if i > 1 else cuerpo): continue
                Cz = antes(i, f, f - 2)[1] if f - 1 not in cortes else 2 * Ca - Cb; k = min(1., tope / d) * largo; qa, qb = Matrix(Ra).to_quaternion(), Matrix(Rb).to_quaternion(); V, F = [], []
                def caja(t, e, dx=(0, 0), an=(1, 1)): R = np.array(qa.slerp(qb, max(t, 0.)).to_matrix()); u = t; C = Ca + (Cb - Ca) * u + (Cb - 2 * Ca + Cz) * (u * u - u) * .5; m_ = med * np.array([e * an[0], e * an[1], .35 + .65 * e]); return C + (esq * m_ + np.array([dx[0] * med[0], dx[1] * med[1], 0])) @ R.T
                def casco(A, B): P = np.vstack([A, B]); h = ConvexHull(P); n = len(V); V.extend(P); cen = P.mean(0); F.extend([tuple(int(n + x) for x in (t if np.dot(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]]), P[t[0]] - cen) > 0 else t[::-1])) for t in h.simplices])
                T = np.linspace(1 - k, 1., 6); E = [max(.06, ((t - T[0]) / k) ** .6 * .97) for t in T]; B = [caja(t, e) for t, e in zip(T, E)]; [casco(a, b) for a, b in zip(B, B[1:])]
                for j in range(4): dx = G.uniform(-.8, .8, 2); t0 = 1 - k * G.uniform(1.05, 1.45); casco(caja(t0, .05, dx, (.4, .4)), caja(1 - k * .35, .30, dx, (.45, .45)))      # jirones
                o = obj(s.nombre(f'barrido_{l}{i}_{f}'), malla(f'barrido_{l}{i}_{f}', V, F, None, O[i].data.materials[0]), 'Barridos'); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); sin_sombra(o); s.ver(o, f, f); o_.append(o); hechos.setdefault(f, []).append(i)
        return o_, hechos
    def trazo(s, K, rgb=(255, 255, 255), d=.5, op=None, cierra=False, nombre='trazo'):  # {cuadro: [(x,y,ancho)…]} polilíneas en píxeles; cada una dura hasta la clave siguiente (None corta)
        fs = sorted(K)
        for a, b in zip(fs, fs[1:] + [fs[-1] + 1]):
            if K[a] is None: continue
            Q = np.array(K[a], float); dd = d(a) if callable(d) else d; P = suaviza(Q[:, :2]) if len(Q) > 2 and not cierra else Q[:, :2]; w = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(Q)), Q[:, 2]); L = np.array([s.loc(a, x, y, dd) for x, y in P]); A, F, U = s.cinta(L, w / 2 * dd / s.CAM[a][2], None, None, cierra); nm = s.nombre(nombre)
            o = sin_sombra(props(obj(nm, malla(nm, A, F, U, mat_color('Fx_%02x%02x%02x' % tuple(rgb), rgb)), 'Efectos'))); o.parent = s.cam; s.ver(o, a, b - 1)
            if op: clave(o, '["op"]', {a: op[0], b: op[1]}, 'LINEAR')
    def mancha(s, K, rgb, d=.5, op=None, nombre='mancha'):          # polígono relleno en píxeles
        fs = sorted(K)
        for a, b in zip(fs, fs[1:] + [fs[-1] + 1]):
            if K[a] is None: continue
            dd = d(a) if callable(d) else d; V = [s.loc(a, x, y, dd) for x, y in K[a]]; nm = s.nombre(nombre); o = sin_sombra(props(obj(nm, malla(nm, V, [tuple(range(len(V)))], [(0, .5)] * len(V), mat_color('Fx_%02x%02x%02x' % tuple(rgb), rgb)), 'Efectos'))); o.parent = s.cam; s.ver(o, a, b - 1)
            if op: clave(o, '["op"]', {a: op[0], b: op[1]}, 'LINEAR')
    def silueta(s, ms, f, piezas=range(6), S=4):                    # máscara de la unión de las piezas
        M = np.zeros((s.h * S + 800, s.w * S + 800), np.uint8)
        for m in ms:
            for i in piezas:
                B, C = s.arma(m, i, f)
                if i == 1: a = np.linspace(0, 2 * math.pi, 24, endpoint=False); r = .64; P = np.concatenate([np.stack([np.cos(a) * r * q, np.sin(a) * r * q, np.full(24, z)], 1) for q, z in ((1, .39), (.86, .56), (.61, .64), (1, -.39), (.86, -.56), (.61, -.64))])
                else: h = np.array(MED[i]) + 0.; P = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]) * h
                q = np.array([s.pix(f, C + B @ p) for p in P])
                if (q[:, 2] < .1).any(): continue
                cv2.fillConvexPoly(M, cv2.convexHull((q[:, :2] * S + 400).astype(np.int32)), 255)
        return M
    def contorno(s, m, fs, px=1.6, rgb=(255, 255, 255), d=.5, S=4, piezas=range(6)):
        for f in fs:
            M = cv2.dilate(s.silueta(m, f, piezas, S), np.ones((3, 3), np.uint8), iterations=max(1, int(px * S / 2)))
            for c in cv2.findContours(M, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)[0]:
                c = cv2.approxPolyDP(c, 1.2, True)[:, 0]
                if len(c) > 3: s.trazo({f: [((x - 400) / S, (y - 400) / S, px) for x, y in c]}, rgb, d, cierra=True, nombre='contorno')
    def resalta(s, piezas, K):                                      # {cuadro: (cuánto, r, g, b en 0-255)}
        for o in piezas:
            for i, k in enumerate(('res', 'rr', 'rg', 'rb')): clave(o, f'["{k}"]', {0: 0., **{f: (v[0] if i == 0 else lin(v[1:])[i - 1]) for f, v in K.items()}})
    def texto(s, tx, fuente, K, rgb=(255, 255, 255), borde=None, d=.5, inclina=0., grosor=.06, ancho=1.):  # K: {cuadro: 'x,y alto a<ángulo> o<op>'}
        for k, (c, of) in enumerate(([(borde, grosor)] if borde else []) + [(rgb, 0.)]):
            cu = bpy.data.curves.new(s.nombre('texto'), 'FONT'); cu.body = tx; cu.font = bpy.data.fonts.load(fuente, check_existing=True); cu.font.pack() if not cu.font.packed_file else None; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.shear = inclina; cu.offset = of; cu.size = 1.; cu.materials.append(mat_color('Fx_%02x%02x%02x' % tuple(c), c)); o = sin_sombra(props(obj(cu.name, cu, 'Efectos'))); o.parent = s.cam; fs = sorted(K); q = dict(x=0, y=0, h=20, a=0, o=1); T = {}
            for f in fs:
                for t in K[f].split():
                    if ',' in t: q['x'], q['y'] = map(float, t.split(','))
                    elif t[0] in 'ao': q[t[0]] = float(t[1:])
                    else: q['h'] = float(t)
                T[f] = dict(q)
            FR = range(fs[0], fs[-1] + 1); I = lambda z: {f: float(np.interp(f, fs, [T[x][z] for x in fs])) for f in FR}; X, Y, H, A, O = (I(z) for z in 'xyhao'); dd = d - .002 * k; clave(o, 'location', {f: s.loc(f, X[f], Y[f], dd) for f in FR}, 'LINEAR'); clave(o, 'scale', {f: (H[f] * dd / s.CAM[f][2] * ancho, H[f] * dd / s.CAM[f][2], H[f] * dd / s.CAM[f][2]) for f in FR}, 'LINEAR'); clave(o, 'rotation_euler', {f: (0, 0, math.radians(A[f])) for f in FR}, 'LINEAR'); clave(o, '["op"]', O, 'LINEAR'); s.ver(o, fs[0], fs[-1])
    def cubitos(s, n, f0, f1, P0, vel, rgb, tam=.08, g=28., azar=0, op=(1, 1), abre=1.):   # escombros con tiro parabólico
        G = np.random.default_rng(azar); P0 = np.array(P0, float)
        for _ in range(n):
            v = np.array(vel, float) + G.normal(size=3) * abre * np.linalg.norm(vel) * .5; p = P0 + G.normal(size=3) * .25; me = bpy.data.meshes.new('cubito'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=tam * G.uniform(.5, 1.4)); b.to_mesh(me); b.free(); me.materials.append(mat_color('Fx_%02x%02x%02x' % tuple(rgb), rgb)); o = sin_sombra(props(obj(s.nombre('cubito'), me, 'Efectos'))); w = G.normal(size=3) * .3; K = {}
            for f in range(f0, f1 + 1): t = (f - f0) / 30; q = p + v * t; q[2] -= g * t * t / 2; q[2] = max(q[2], .05); K[f] = tuple(q)
            clave(o, 'location', K, 'LINEAR'); clave(o, 'rotation_euler', {f0: (0, 0, 0), f1: tuple(w * (f1 - f0))}, 'LINEAR'); clave(o, '["op"]', {f0: op[0], f1: op[1]}, 'LINEAR'); s.ver(o, f0, f1)
