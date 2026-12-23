"""Poses R6 escritas en texto → claves editables de Blender. Los brazos se tratan como antebrazos: se dice dónde está la mano y hacia dónde cae el codo.
Una línea por pose:  cuadro quién [curva] | canal números | canal números …
quién: A, R (muñecos) o C (cámara). curva (de esta clave a la próxima): s suave, l recta, c escalón, o sale rápido y frena, O igual pero más seco, i arranca lento, e lento-rápido-lento, b pasada y vuelve
canales del muñeco (lo que no se nombra no se clava: así cada parte llega a su tiempo):
  t x y z giro inclina ladea   torso: centro en el mundo; giro 0 mira a −Y, 90 a +X; inclina + = hacia adelante; ladea + = hacia su derecha
  h giro inclina ladea         cabeza, relativa al torso
  d / i  ms mf mu  cs cf cu  rolido    antebrazo derecho / izquierdo: mano y codo (lado, frente, arriba) desde el centro del torso; lado + = afuera del cuerpo por ese lado
  D / I  s f z [giro]          pierna: pie apoyado (lado, frente, altura desde el piso)
sufijos: * = en los ejes del torso; @ = coordenadas del mundo; ^ = pierna colgada de la cadera hacia ese punto (patadas y vuelo; altura desde el centro del torso); + = suma a la clave anterior
cámara:  p x y z | q x y z (a dónde mira) | f ángulo | r giro"""
import re; from base import *
CUR = dict(s=('BEZIER', 'AUTO'), l=('LINEAR', 'AUTO'), c=('CONSTANT', 'AUTO'), o=('QUART', 'EASE_OUT'), O=('EXPO', 'EASE_OUT'), i=('CUBIC', 'EASE_IN'), e=('CUBIC', 'EASE_IN_OUT'), b=('BACK', 'EASE_OUT'))
SUAVE = dict(s=lambda t: t * t * (3 - 2 * t), l=lambda t: t, c=lambda t: 0. if t < 1 else 1., o=lambda t: 1 - (1 - t) ** 4, O=lambda t: 1. if t >= 1 else 1 - 2 ** (-10 * t), i=lambda t: t ** 3, e=lambda t: 4 * t ** 3 if t < .5 else 1 - (2 - 2 * t) ** 3 / 2, b=lambda t: 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2)
IDX = dict(d=2, i=3, D=4, I=5); H = lambda *a: Euler(a, 'YXZ')
def giro3(yaw, pit, rol): return Euler((math.radians(pit), math.radians(rol), math.radians(yaw)), 'YXZ').to_matrix()
def pon_claves(o, ruta, V, C):                                      # V {cuadro: valores}; C {cuadro: letra de curva}
    cs = clave(o, ruta, V, 'BEZIER')
    for c in cs:
        for k in c.keyframe_points: k.interpolation, k.easing = CUR[C.get(int(k.co[0]), 's')]
        c.update()
    return cs
def lee(texto):
    T = {}
    for l in texto.split('\n'):
        l = l.split('#')[0].strip()
        if not l: continue
        P = [x.split() for x in l.split('|')]; f, q = int(P[0][0]), P[0][1]; cu = P[0][2] if len(P[0]) > 2 else 's'
        for x in P[1:]: T.setdefault((q, x[0][0]), {})[f] = (x[0][1:], [float(v) for v in x[1:]], cu)
    return T
class Muneco:
    def __init__(s, letra, nombre, T, tex, limbo, torso, fin):
        s.l, s.fin = letra, fin; s.O, s.cara = muneco(nombre, tex); K = {k: v for (q, k), v in T.items() if q == letra}
        for i, o in enumerate(s.O): o.data.materials[0] = mat_plastico(f'{nombre}_{"torso" if i == 0 else "claro"}', torso if i == 0 else limbo); o.rotation_mode = 'YXZ' if i < 2 else 'QUATERNION'
        def abs_(c):                                                # resuelve los «+»
            u, S = None, {}
            for f in sorted(K.get(c, {})): m, v, cu = K[c][f]; v = [a + b for a, b in zip(u, v + [0] * (len(u) - len(v)))] if '+' in m else v; m = S[max(S)][0] if '+' in m else m; u = v; S[f] = (m, v, cu)
            return S
        t = abs_('t'); s.kt = t; pon_claves(s.O[0], 'location', {f: v[1][:3] for f, v in t.items()}, {f: v[2] for f, v in t.items()}); pon_claves(s.O[0], 'rotation_euler', {f: tuple(math.radians(x) for x in (v[1][4], v[1][5], v[1][3])) for f, v in t.items()}, {f: v[2] for f, v in t.items()})
        cs = {(c.data_path, c.array_index): c for c in curvas(s.O[0])}; s.pos = {}; s.rot = {}; s.yaw = {}
        for f in range(fin + 1): s.pos[f] = Vector([cs['location', i].evaluate(f) for i in range(3)]); e = [cs['rotation_euler', i].evaluate(f) for i in range(3)]; s.rot[f] = Euler(e, 'YXZ').to_matrix(); s.yaw[f] = e[2]
        h = abs_('h'); pon_claves(s.O[1], 'rotation_euler', {f: tuple(math.radians(x) for x in (v[1][1], v[1][2], v[1][0])) for f, v in h.items()}, {f: v[2] for f, v in h.items()})
        s.M = {}
        for c, i in IDX.items():
            k = abs_(c); fs = sorted(k); L = {}; cu = {}; ant = None; s.M[c] = {}
            if c in 'di':
                def pts(f): return s.puntos(c, f, *k[f][:2])
                for a, b in zip(fs, fs[1:] + [None]):
                    p = pts(a); L[a] = s.local(i, a, s.barra(p[0], p[1], p[2], f=a)); cu[a] = k[a][2]
                    if b and '@' in k[a][0] and '@' in k[b][0] and k[a][2] != 'c':       # los dos en el mundo: se hornea cuadro a cuadro para que no resbale
                        q = pts(b); cu[a] = 'l'
                        for f in range(a + 1, b): z = SUAVE[k[a][2]]((f - a) / (b - a)); L[f] = s.local(i, f, s.barra(p[0].lerp(q[0], z), p[1].lerp(q[1], z), p[2] + (q[2] - p[2]) * z, f=f)); cu[f] = 'l'
            else:                                                   # piernas: siempre horneadas (el pie no patina aunque se mueva el torso)
                for f in range(fs[0], fin + 1):
                    a = max(x for x in fs if x <= f); b = min([x for x in fs if x > a], default=None); z = SUAVE[k[a][2]]((f - a) / (b - a)) if b else 0.; A = s.pierna(c, f, a, k[a]); B = s.pierna(c, f, b, k[b]) if b else A; L[f] = s.local(i, f, s.une(A, B, z)); cu[f] = 'l'
            P, Q = {}, {}; ant = None
            for f in sorted(L): q = L[f].to_quaternion(); q = -q if ant and q.dot(ant) < 0 else q; Q[f] = ant = q; P[f] = L[f].to_translation()
            pon_claves(s.O[i], 'location', P, cu); pon_claves(s.O[i], 'rotation_quaternion', Q, cu)
    def ejes(s, f): y = Matrix.Rotation(s.yaw[f], 3, 'Z'); return y @ Vector((-1, 0, 0)), y @ Vector((0, -1, 0))              # su derecha, su frente
    def punto(s, c, f, m, v):
        g = 1 if c in 'dD' else -1
        if '@' in m: return Vector(v)
        if '*' in m: return s.pos[f] + s.rot[f] @ Vector((-g * v[0], -v[1], v[2]))
        r, a = s.ejes(f); return s.pos[f] + r * (g * v[0]) + a * v[1] + Vector((0, 0, v[2]))
    def puntos(s, c, f, m, v): return s.punto(c, f, m, v[:3]), s.punto(c, f, m, v[3:6]), v[6] if len(v) > 6 else 0.
    def barra(s, mano, codo, rol, f, ancla=0):                       # (rotación, centro) de un bloque de 2 studs con la mano exacta
        z = (codo - mano).normalized(); x = -s.ejes(f)[0]; x = x - z * x.dot(z); x = x if x.length > .15 else s.ejes(f)[1] - z * s.ejes(f)[1].dot(z); x.normalize(); y = z.cross(x); R = Matrix((x, y, z)).transposed() @ Matrix.Rotation(math.radians(rol), 3, 'Z'); return R, mano + z
    def cadera(s, c, f): return s.pos[f] + s.rot[f] @ Vector((-.5 if c == 'D' else .5, 0, -1))
    def pierna(s, c, f, fk, k):
        m, v, _ = k; h = s.cadera(c, f); g = 1 if c == 'D' else -1; yw = math.radians(v[3]) if len(v) > 3 else 0.
        if '^' in m: p = s.punto(c, f, '@' if '@' in m else '*' if '*' in m else '', v[:3]); z = (h - p).normalized(); ce = h - z
        else:
            if '@' in m: p = Vector(v[:3])
            else: r, a = s.ejes(fk); p = s.pos[fk] + r * (g * v[0]) + a * v[1]; p.z = v[2]
            z = (h - p).normalized(); ce = p + z
        x = -(Matrix.Rotation(yw, 3, 'Z') @ s.ejes(f)[0]); x = (x - z * x.dot(z)).normalized(); return Matrix((x, z.cross(x), z)).transposed(), ce
    def une(s, A, B, z): q = A[0].to_quaternion().slerp(B[0].to_quaternion(), min(1, max(0, z))); return q.to_matrix(), A[1].lerp(B[1], z)
    def local(s, i, f, RC): R, C = RC; W = Matrix.Translation(C - R @ Vector(C1[i])) @ R.to_4x4(); return (Matrix.Translation(s.pos[f]) @ s.rot[f].to_4x4()).inverted() @ W
def camara(T, fin, sacudon=None, vertical=720.):                    # cámara con pocas claves + sacudón aparte (en el hijo): devuelve objeto y CAM por cuadro
    K = {c: T[('C', c)] for c in 'pqfr'}; e = obj('Camara_ruta', None, 'Escenario'); e.empty_display_size = .5; e.rotation_mode = 'QUATERNION'; cd = bpy.data.cameras.new('Camara'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.clip_start = .05; cd.clip_end = 20000; cam = obj('Camara', cd, 'Escenario'); cam.parent = e; bpy.context.scene.camera = cam
    def en(c, f): fs = sorted(K[c]); a = max(x for x in fs if x <= f); b = min([x for x in fs if x > a], default=None); z = SUAVE[K[c][a][2]]((f - a) / (b - a)) if b else 0.; return [x + (y - x) * z for x, y in zip(K[c][a][1], K[c][b][1] if b else K[c][a][1])]
    P, Q, F = {}, {}, {}; u = None
    for f in range(fin + 1):
        p, q = Vector(en('p', f)), Vector(en('q', f)); d = (p - q).normalized(); R = d.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), math.radians(en('r', f)[0])); R = -R if u and R.dot(u) < 0 else R; P[f], Q[f] = tuple(p), R; u = R; F[f] = en('f', f)[0]
    clave(e, 'location', P, 'LINEAR'); clave(e, 'rotation_quaternion', Q, 'LINEAR'); clave(cd, 'lens', {f: 12 / math.tan(math.radians(F[f]) / 2) for f in F}, 'LINEAR')
    S = sacudon(fin) if sacudon else {f: (0., 0., 0.) for f in F}; clave(cam, 'location', {f: (v[0], v[1], 0.) for f, v in S.items()}, 'LINEAR'); clave(cam, 'rotation_euler', {f: (0., 0., v[2]) for f, v in S.items()}, 'LINEAR'); CAM = {}
    for f in F: R = Q[f].to_matrix(); CAM[f] = (Vector(P[f]) + R @ Vector((S[f][0], S[f][1], 0)), R @ Matrix.Rotation(S[f][2], 3, 'Z'), vertical / 2 / math.tan(math.radians(F[f]) / 2))
    return cam, CAM
def bufanda(m, fin, col=(.80, .27, .02), tiras=((.32, 9, .40), (-.18, 7, .36)), viento=lambda f: (-1.6, .5, 0.), cortes=(), mat=None):  # cadena de bloques con inercia: sigue al cuello, uno o dos cuadros tarde
    ma = mat or mat_plastico('Bufanda', col); o = obj('Bufanda_cuello', bloque('Bufanda_cuello', (.68, .64, .13), (0, .02, 1.02), .06), 'Bufanda'); o.data.materials.append(ma); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); o.parent = m.O[0]; TODO = [o]
    for k, (x0, n, lar) in enumerate(tiras):
        an = lambda f: m.pos[f] + m.rot[f] @ Vector((x0, .62, 1.08)); P = [np.array(an(0)) + np.array([-lar * j * .8, .1 * j, -lar * j * .6]) for j in range(n + 1)]; V = [np.zeros(3) for _ in P]; G = {}; ss = 6
        pasos = [(0, 0)] * 90 + [(max(f - 1, 0), f) for f in range(fin + 1)]
        for c in sorted(cortes, reverse=True): i = 90 + c; pasos[i:i] = [(c, -c)] * 40; pasos[i + 40] = (c, c)      # en cada corte se reacomoda sola antes de seguir
        for g_, f in pasos:
            a0, a1 = np.array(an(g_)), np.array(an(abs(f))); real = f >= 0 and not (g_ == 0 and f == 0 and 0 in G); fa = abs(f)
            if f < 0 and (V[1] is not None): P = [p + (a1 - P[0]) for p in P]; V = [v * .5 for v in V]
            for u in range(ss):
                dt = 1 / 30 / ss; P[0] = a0 + (a1 - a0) * (u + 1) / ss
                for j in range(1, n + 1):
                    on = math.sin(fa * .30 + j * .9 + k * 2) * 6.; V[j] = V[j] * .985 + dt * (np.array([0, 0, -30.]) + 9. * np.array(viento(fa), float) + np.array([0, on, on * .5])); P[j] = P[j] + V[j] * dt
                Pv = [p.copy() for p in P]
                for _ in range(6):
                    for j in range(1, n + 1):
                        d = P[j] - P[j - 1]; L = np.linalg.norm(d) + 1e-9; c = d * (1 - lar / L)
                        if j == 1: P[j] -= c
                        else: P[j] -= c / 2; P[j - 1] += c / 2
                        P[j][2] = max(P[j][2], .06)
                    P[0] = a0 + (a1 - a0) * (u + 1) / ss
                po, ro = np.array(m.pos[fa]), np.array(m.rot[fa])
                for j in range(1, n + 1):                               # no atraviesa el torso ni las piernas
                    q = ro.T @ (P[j] - po)
                    if abs(q[0]) < 1.05 and -2.6 < q[2] < 1.05 and -.55 < q[1] < .60: q[1] = .60; P[j] = po + ro @ q
                for j in range(1, n + 1): V[j] += (P[j] - Pv[j]) / dt * .92; q = np.linalg.norm(V[j]); V[j] *= min(1, 75 / (q + 1e-9))
            if real: G[f] = [p.copy() for p in P]
        for j in range(n):
            w = .30 - .012 * j; o = obj(f'Bufanda_{k + 1}_{j + 1}', bloque('Bufanda', (w, .045, lar / 2 + .035), (0, 0, -lar / 2), .03), 'Bufanda'); o.data.materials.append(ma); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); o.rotation_mode = 'QUATERNION'; L, Q = {}, {}; u = None
            for f in range(fin + 1):
                a, b = Vector(G[f][j]), Vector(G[f][j + 1]); z = (a - b).normalized(); x = m.rot[f] @ Vector((1, 0, 0)); x = x - z * x.dot(z); x = x.normalized() if x.length > .1 else z.orthogonal().normalized(); q = Matrix((x, z.cross(x), z)).transposed().to_quaternion(); q = -q if u and q.dot(u) < 0 else q; u = q; L[f], Q[f] = a, q
            clave(o, 'location', L, 'LINEAR'); clave(o, 'rotation_quaternion', Q, 'LINEAR'); TODO.append(o)
    return TODO
def mundo(ms, fin):                                                 # matrices de cada pieza por cuadro, ya evaluadas por Blender: {(letra, pieza, cuadro): (R 3×3, centro)}
    s = bpy.context.scene; W = {}
    for f in range(fin + 1):
        s.frame_set(f); d = bpy.context.evaluated_depsgraph_get()
        for m in ms:
            for i, o in enumerate(m.O): w = o.evaluated_get(d).matrix_world; W[m.l, i, f] = (np.array(w.to_3x3()), np.array(w @ Vector(C1[i])))
    return W
