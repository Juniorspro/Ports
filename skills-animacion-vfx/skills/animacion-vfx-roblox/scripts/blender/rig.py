"""Poses R6 escritas en texto (FK, como en Moon o Roblox) → claves editables de Blender, con soltura: nada llega junto, todo se pasa y vuelve.
Una línea por pose:  cuadro quién [curva] | canal números | canal números …
quién: A, R (muñecos) o C (cámara). curva (de esta clave a la próxima): s suave (pasa sin frenar), l recta, c escalón, o sale rápido y frena, O igual pero más seco, i arranca lento, e lento-rápido-lento, b pasada y vuelve
canales del muñeco (lo que no se nombra no se clava: así cada parte llega a su tiempo):
  t x y z giro inclina ladea   torso (manda: todo cuelga de él); giro 0 mira a −Y, 90 a +X y crece hacia su izquierda; inclina + = hacia adelante; ladea + = hacia su izquierda
  h giro inclina ladea [x y z] cabeza, relativa al torso. Últimos tres: corrección local de cuello
  d / i  p a r [s f u]         antebrazo derecho / izquierdo en FK, relativo al torso: p balanceo (0 cuelga, 90 adelante, 180 arriba, −60 atrás), a abre (+ afuera, − cruza el cuerpo), r giro sobre su eje, s f u cuánto se despega del hombro (afuera, adelante, arriba)
  D / I  s f z [giro]          pierna con el pie clavado en el piso (lado, frente, altura); con @ (D@ x y z [giro]) el pie va en coordenadas del mundo y no patina aunque el torso se mueva; tres números más (s f u) corren la punta de arriba respecto de la cadera (afuera, adelante, arriba): así la pierna hace de canilla cuando el cuerpo baja
sufijos: ! = contacto: esa pose se cumple exacta y sin demora; ^ = pierna suelta en FK (p a [r s f u], como los brazos); > = apuntado: rumbo (0 = −Y, 90 = +X) y elevación en el mundo en vez de p a; @ = antebrazo suelto en el mundo (mano xyz, codo xyz, giro); + = suma a la clave anterior
demoras: torso 0, antebrazo derecho 1, izquierdo 2, cabeza 2 cuadros, más lo que arrastra cada resorte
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
def curva(K, f):                                                    # K [(cuadro, función(cuadro)→vector, letra)]: «s» pasa por las claves sin frenar (como AUTO_CLAMPED); las demás letras son su curva
    n = len(K); i = max([j for j in range(n) if K[j][0] <= f], default=0)
    if i == n - 1 or f <= K[0][0]: return np.asarray(K[i][1](f), float)
    fa, A, c = K[i]; fb, B, _ = K[i + 1]; pa, pb = np.asarray(A(f), float), np.asarray(B(f), float); t = (f - fa) / (fb - fa)
    if c != 's': return pa + (pb - pa) * SUAVE[c](t)
    def tan(p0, f0, p1, f1, p2, f2): m = (p2 - p0) / (f2 - f0) * (fb - fa); d0, d1 = (p1 - p0) / (f1 - f0) * (fb - fa), (p2 - p1) / (f2 - f1) * (fb - fa); m = np.where(d0 * d1 <= 0, 0, m); l = 3 * np.minimum(np.abs(d0), np.abs(d1)); return np.clip(m, -l, l)
    ma = tan(np.asarray(K[i - 1][1](f), float), K[i - 1][0], pa, fa, pb, fb) if i > 0 and K[i - 1][2] != 'c' else np.zeros_like(pa); mb = tan(pa, fa, pb, fb, np.asarray(K[i + 2][1](f), float), K[i + 2][0]) if i + 2 < n and K[i + 1][2] != 'c' else np.zeros_like(pa)
    return (2 * t ** 3 - 3 * t * t + 1) * pa + (t ** 3 - 2 * t * t + t) * ma + (3 * t * t - 2 * t ** 3) * pb + (t ** 3 - t * t) * mb
def vaiven(f, s, amp): return np.array([a * (math.sin(f * .173 + s * 1.7 + k * 2.1) * .6 + math.sin(f * .071 + s * 3.1 + k) * .5 + math.sin(f * .31 + s * .9 + k * 4.) * .18) for k, a in enumerate(amp)])      # nada queda nunca quieto del todo
class Resorte:                                                      # masa con resorte: llega tarde, se pasa y vuelve. En los contactos («!») se clava exacto
    def __init__(s, w, z, tope=None): s.w, s.z, s.tope, s.x, s.v = w, z, tope, None, None
    def reset(s, u, v=0.): s.x, s.v, s.u = np.array(u, float), np.zeros_like(np.asarray(u, float)) + v, np.array(u, float)
    def paso(s, u, fijo=0., n=8):
        u = np.asarray(u, float); dt = 1 / 30 / n; u0 = s.u
        for k in range(n): q = u0 + (u - u0) * (k + 1) / n; s.v = s.v + ((q - s.x) * s.w ** 2 - 2 * s.z * s.w * s.v) * dt; s.x = s.x + s.v * dt
        if s.tope: d = s.x - u; L = np.linalg.norm(d); s.x = u + d * (s.tope / L) if L > s.tope else s.x
        if fijo > 0: s.x = s.x + (u - s.x) * fijo; s.v = s.v + ((u - u0) * 30 * .55 - s.v) * fijo
        s.u = u; return s.x.copy()
def pesos(k, fin, antes=(1., .72, .35), despues=(1., .45, .12)):    # cuánto manda la pose escrita en cada cuadro: 1 en el contacto, sube 2 cuadros antes y se suelta después
    w = np.zeros(fin + 1)
    for f, v in k.items():
        if '!' in v[0]:
            for j, p in enumerate(antes): w[max(f - j, 0)] = max(w[max(f - j, 0)], p)
            for j, p in enumerate(despues): w[min(f + j, fin)] = max(w[min(f + j, fin)], p)
    return w
def aliviana(P, tol):                                               # saca las claves que sobran (error menor que tol): las curvas quedan livianas para retocar a mano
    fs = sorted(P); A = np.array([P[f] for f in fs]); q = {0, len(fs) - 1}; pila = [(0, len(fs) - 1)]
    while pila:
        a, b = pila.pop()
        if b - a < 2: continue
        t = np.linspace(0, 1, b - a + 1)[:, None]; e = np.abs(A[a:b + 1] - (A[a] * (1 - t) + A[b] * t)).max(1); i = int(e.argmax())
        if e[i] > tol: q.add(a + i); pila += [(a, a + i), (a + i, b)]
    return {fs[i]: tuple(A[i]) for i in sorted(q)}
DEM = dict(t=0, h=2, d=1, i=2, D=0, I=0)
def retrasa(claves,demora,inicios):
    """Cada clave ocupa por lo menos un dibujo. Un contacto, un escalón y
    el inicio de toma conservan su fecha. La holgura se reparte desde el final:
    si las fechas ideales fueran 41→43, 44→46 y 46→46, quedan 43, 45 y 46.
    Las colas pueden apuntar más allá del fin sin adelantar la salida del gesto."""
    if demora<0:raise ValueError('La demora debe ser positiva o cero')
    tiempos={}
    limite=None
    for f,(modo,_,curva_) in sorted(claves.items(),reverse=True):
        fijo=f in inicios or '!' in modo or curva_=='c'
        ideal=f if fijo else f+demora
        corte=min((i for i in inicios if i>f),default=ideal+1)
        g=min(ideal,corte-1)
        if limite is not None:g=min(g,limite-1)
        if g<f:raise ValueError('Dos claves se superponen al resolver el cuadro '+str(f))
        tiempos[f]=g
        limite=g
    return dict(sorted(tiempos.items()))

def saltos(T, fin, cortes=(), rapido=2, lento=3):
    """Animación «a saltos» (chop): qué cuadro se muestra en cada cuadro. Las poses se clavan «rapido» cuadros en la acción y «lento» en lo quieto; los contactos (!) y los cortes siempre estrenan pose."""
    if rapido<0 or lento<0 or ((rapido==0)!=(lento==0)):
        raise ValueError('chop admite 0 solo o uno o dos enteros positivos.')
    if any(not 0<=c<=fin for c in cortes):raise ValueError('Hay un corte fuera del guion.')
    if rapido <= 1 and lento <= 1: return {f: f for f in range(fin + 1)}
    K = sorted({f for (q, _), v in T.items() if q != 'C' for f in v if f <= fin}); H = sorted({0, *(c for c in cortes if c <= fin), *(f for (q, _), v in T.items() if q != 'C' for f, x in v.items() if '!' in x[0] and f <= fin)}); S = []
    for a, b in zip(H, H[1:] + [fin + 1]):
        f = a
        while f < b:
            S.append(f); g = min([k for k in K if k > f], default=fin + 9) - max([k for k in K if k <= f], default=0); n = lento if g > 9 else rapido; n = min([k - f for k in K if f + 2 <= k <= f + n + 1], default=n); f += n if b - f - n >= 2 or b - f <= n else (b - f if b - f <= n + 1 else n)
    S = sorted(set(S)); P, u = {}, 0
    for f in range(fin + 1): u = f if f in S else u; P[f] = u
    return P
class Muneco:
    """Primero manda el torso; los demás cuelgan en FK, cada uno con su demora y su resorte (masa que llega tarde, se pasa y vuelve). El antebrazo gira sobre su eje según la velocidad y se estira en los cuadros más rápidos."""
    def __init__(s, letra, nombre, T, tex, limbo, torso, fin, cortes=(), soltura=1., demora=DEM, paso=None, fluido=False, suelo=None, linea=None):
        s.linea=linea
        s.l, s.fin = letra, fin; s.O, s.cara = muneco(nombre, tex); K = {k: v for (q, k), v in T.items() if q == letra}; sem = ord(letra) * .37; ini = {0, *cortes}; ORD = sorted(ini)
        # Lección 23: permitir un primer pase de torso con canales todavía sin escribir.
        if not K.get('t'): raise ValueError(f'Falta el torso t del personaje {letra}')
        for ch in 'hdiDI':
            K.setdefault(ch, {0: ('^' if ch.isupper() else '', [0.,0.,0.], 's')})
        for i, o in enumerate(s.O): o.data.materials[0] = mat_plastico(f'{nombre}_{"torso" if i == 0 else "claro"}', torso if i == 0 else limbo); o.rotation_mode = 'QUATERNION'
        def lista(c):                                               # resuelve los «+» y corre las claves según la demora (los contactos y los arranques de toma no se corren)
            anterior,L,S=None,[],K[c]
            resueltas={}
            for f,(modo,vals,cu) in sorted(S.items()):
                if '+' in modo:
                    if anterior is None:raise ValueError(f'{letra}{c} en {f}. Una clave relativa necesita una anterior.')
                    # Una corrección puede sumar un desplazamiento cuando la clave
                    # anterior sólo tenía los ángulos. Rellenar a ambos lados con 0.
                    n=max(len(anterior),len(vals))
                    vals=[a+b for a,b in zip(list(anterior)+[0.]*(n-len(anterior)),list(vals)+[0.]*(n-len(vals)))]
                    heredado=resueltas[max(resueltas)][0]
                    modo=modo.replace('+','') or heredado
                resueltas[f]=modo,vals,cu
                anterior=vals
            for f,g in retrasa(resueltas,demora[c],ini).items():
                m,v,cu=resueltas[f]
                L.append((g,m,np.array(v,float),cu))
            return L
        def pesos(L, antes=(1., .72, .35), despues=(1., .45, .12)):
            w = np.zeros(fin + 1)
            for f, m, _, _ in L:
                if '!' in m:
                    for j, p in enumerate(antes): w[max(f - j, 0)] = max(w[max(f - j, 0)], p)
                    for j, p in enumerate(despues): w[min(f + j, fin)] = max(w[min(f + j, fin)], p)
            return w
        def corre(r, u, f, sig, w):                                 # un paso de resorte; al empezar una toma arranca ya con la velocidad que trae
            if f in ini: r.reset(u, (np.asarray(sig) - np.asarray(u)) * 30 if sig is not None else 0.); return np.array(u, float)
            return r.paso(u, w)
        cte = lambda L, a, b: [(f, (lambda x, v=v: v[a:b]), c) for f, m, v, c in L]; tray = lambda fn: [fn(f) for f in range(fin + 1)]; sg = lambda U, f: U[f + 1] if f < fin and f + 1 not in ini else None
        # @ apoyo z: quitar el vaivén justo en ! y conservar la punta durante el estirón.
        preciso = suelo is not None
        L = lista('t'); wt = pesos(L); Kp, Ka = cte(L, 0, 3), cte(L, 3, 6); r = Resorte(31., .50); Ut = tray(lambda f: curva(Ka, f) + vaiven(f, sem, (1.6, 1.3, 1.9)) * soltura * (1-wt[f] if preciso else 1)); s.pos, s.rot, s.yaw, s.W = {}, {}, {}, {}
        for f in range(fin + 1): a = corre(r, Ut[f], f, sg(Ut, f), wt[f]); s.pos[f] = Vector(curva(Kp, f) + vaiven(f, sem + 9, (.03, .03, .035)) * soltura * (1 - wt[f])); s.yaw[f] = math.radians(a[0]); s.rot[f] = giro3(*a)
        Lh=lista('h'); wh=pesos(Lh); Kh = cte(Lh, 0, 3); Kn = [(j,(lambda f, v=v:np.zeros(3) if len(v)==3 else v[3:6]),cu) for j,_,v,cu in Lh]; q = w = None; s.cab = {}
        for f in range(fin + 1):                                    # cabeza: última en llegar, con latigazo
            u = s.rot[f].to_quaternion() @ giro3(*(curva(Kh, f) + vaiven(f, sem + 4, (2.2, 1.6, 2.2)) * soltura * (1-wh[f] if preciso else 1))).to_quaternion()
            if f in ini or (preciso and wh[f] >= 1.): q, w = u, Vector((0, 0, 0))
            for _ in range(8):
                e = u @ q.inverted(); e = -e if e.w < 0 else e; ax = Vector(e.axis) * e.angle if e.angle > 1e-6 else Vector((0, 0, 0)); w = w + (ax * 21. ** 2 - w * (2 * .42 * 21.)) / 240; q = (Quaternion(w.normalized(), w.length / 240) @ q if w.length > 1e-6 else q).normalized()
            e = u @ q.inverted(); e = -e if e.w < 0 else e; q = Quaternion(e.axis, -max(0., e.angle - .8)).inverted() @ q if e.angle > .8 else q; s.cab[f] = q.copy()
        s.M = {i: {} for i in range(6)}; s.est = {i: {} for i in range(6)}
        for f in range(fin + 1): s.M[0][f] = (s.rot[f], s.pos[f]); s.M[1][f] = (s.cab[f].to_matrix(), s.pos[f] + s.rot[f] @ (Vector(C0[1])+Vector(curva(Kn,f))) + s.cab[f].to_matrix() @ Vector(C1[1]))
        for c, i in IDX.items():
            L = s.apunta(i, lista(c)); w_ = pesos(L); brazo = c in 'di'; fk = [('@' not in m) if brazo else ('^' in m) for _, m, _, _ in L]; com = lambda v: np.array([*v, *([0.] * (6 - len(v)))], float); Lf = [(f, (lambda x, v=com(v): v), cu) for (f, m, v, cu), k in zip(L, fk) if k]
            def pose(k, f):                                         # clave k evaluada en el cuadro f → (rotación sin rolido, centro)
                _, m, v, _ = L[k]
                if fk[k]: return s.cuelga(i, com(v), f)
                if brazo: return s.barra(Vector(v[:3]), Vector(v[3:6]), f)
                fa = K_f[k]; r_, a_ = s.ejes(fa); p = s.pos[fa] + r_ * ((1 if c == 'D' else -1) * v[0]) + a_ * v[1]; p.z = v[2]; p = Vector(v[:3]) if '@' in m else p; return s.apoya(c, f, p, math.radians(v[3]) if len(v) > 3 else 0., v[4:7])
            K_f = [x[0] for x in L]; Kr = [(f, (lambda x, z=(v[2] if k and len(v) > 2 else v[6] if brazo and not k and len(v) > 6 else 0.): np.array([z])), cu) for (f, m, v, cu), k in zip(L, fk)]
            BAS, PLA = [], []
            for f in range(fin + 1):
                k = max([j for j in range(len(L)) if K_f[j] <= f], default=0); k2 = min(k + 1, len(L) - 1) if f > K_f[0] else k; z = 0. if k2 == k else SUAVE[L[k][3]]((f - K_f[k]) / (K_f[k2] - K_f[k])); PLA.append((0. if fk[k] else 1.) * (1 - z) + (0. if fk[k2] else 1.) * z if not brazo else 0.)
                if fk[k] and fk[k2]: BAS.append(s.cuelga(i, curva(Lf, f), f))
                else:
                    (Ra, Ca), (Rb, Cb) = pose(k, f), pose(k2, f); C = Ca.lerp(Cb, z)
                    if not brazo and not fk[k] and not fk[k2]:      # paso: el pie se levanta en arco, no se arrastra
                        d = (Ca - Cb).length; C = C + Vector((0, 0, min(.8, d * .36) * math.sin(math.pi * z))) if d > .3 else C
                    BAS.append((Ra.to_quaternion().slerp(Rb.to_quaternion(), z).to_matrix(), C))
            rm, rc, rr = (Resorte(18., .40, 1.5), Resorte(25., .46, 1.1), Resorte(16., .45)) if brazo else (Resorte(34., .50, 1.3), Resorte(44., .60, .5), Resorte(18., .5)); gi, ant = 0., None; va = (.07, .07, .08) if brazo else (.08, .08, .08)
            local=np.array([tuple(v.co) for v in s.O[i].data.vertices])-np.array(C1[i])
            pt = lambda f, sig_: np.array(BAS[f][1] + BAS[f][0] @ Vector((0, 0, sig_))) - .8 * np.array(s.pos[f]); Um = [pt(f, -1.) + vaiven(f, sem + i, va) * soltura * (1 - w_[f]) * (1 - PLA[f]) for f in range(fin + 1)]; Uc = [pt(f, 1.) + vaiven(f, sem + i + 5, va) * .6 * soltura * (1 - w_[f]) * (1 - PLA[f]) for f in range(fin + 1)]; Ur = [curva(Kr, f) for f in range(fin + 1)]
            for f in range(fin + 1):
                fj = max(w_[f], 1. if PLA[f] > .98 else PLA[f] ** 3); mm = corre(rm, Um[f], f, sg(Um, f), fj) + .8 * np.array(s.pos[f]); cc = corre(rc, Uc[f], f, sg(Uc, f), fj if preciso and fj>=1 else fj * .9) + .8 * np.array(s.pos[f]); ro = corre(rr, Ur[f], f, sg(Ur, f), w_[f] if preciso else 0.); ve = mm - ant if ant is not None and f not in ini else np.zeros(3); ant = mm
                gi = 0. if f in ini else max(-100., min(100., gi * .8 + float(ve @ np.array(s.ejes(f)[0])) * 18 + float(ve[2]) * 10)) if brazo else 0.
                Rb, _ = BAS[f]; z = Vector(cc - mm).normalized(); Rn = (Rb @ Vector((0, 0, 1))).rotation_difference(z).to_matrix() @ Rb @ Matrix.Rotation(math.radians(float(ro[0]) + gi * soltura * (1 - w_[f] if preciso else 1)), 3, 'Z'); s.M[i][f] = (Rn, Vector(mm) + z)
                rel = ve - np.array(s.pos[f] - s.pos[f - 1]) * .5 if f and f not in ini else ve; s.est[i][f] = 1 + min(.42, max(0., abs(float(rel @ np.array(z))) - .7) * .26)
                if preciso:
                    # Se mide la suela biselada, no el centro de la cara inferior.
                    # En apoyo no se alarga la canilla. El solapamiento se controla en la pose.
                    if PLA[f]>.98:s.est[i][f]=1.
                    if s.linea and not brazo and PLA[f]>.01 and z[2]>.26:
                        # Compresión longitudinal suave al cargar peso sin ensanchar el paso.
                        peso=PLA[f]**2*s.linea[1]
                        meta=max(.85,min(1.,(s.pos[f].z-.82)/(2*z[2])))
                        s.est[i][f]+=peso*(min(s.est[i][f],meta)-s.est[i][f])
                    e=s.est[i][f]
                    xy=1. if not brazo and s.linea and e<1 else e**-.5
                    zmin=mm[2]+z[2]*e+float(np.min((local*[xy,xy,e])@np.array(Rn[2])))
                    if zmin<suelo:
                        s.M[i][f][1].z+=suelo-zmin
        paso = paso or {f: f for f in range(fin + 1)}; s.Wr = {(letra, i, f): (np.array(s.M[i][f][0]), np.array(s.M[i][f][1])) for i in range(6) for f in range(fin + 1)}; s.M = {i: {f: s.M[i][paso[f]] for f in range(fin + 1)} for i in range(6)}; s.est = {i: {f: s.est[i].get(paso[f], 1.) for f in range(fin + 1)} for i in range(6)}; s.pos = {f: s.pos[paso[f]] for f in s.pos}; s.rot = {f: s.rot[paso[f]] for f in s.rot}
        for i, o in enumerate(s.O):
            P, Qn, Sc, u = {}, {}, {}, None
            for f in range(fin + 1):
                R, C = s.M[i][f]
                origen=Vector(C1[i])
                if preciso and i>1:
                    # El pivote Motor6D está corrido: escalar en él cambia la mano en el mundo.
                    # Restar el desplazamiento exacto inducido en la punta.
                    e=s.est[i][f]
                    xy=1. if i>3 and s.linea and e<1 else e**-.5
                    origen += Vector((origen.x*(xy-1), origen.y*(xy-1), (origen.z-1)*(e-1)))
                Wm = Matrix.Translation(C - R @ origen) @ R.to_4x4(); X = (Matrix.Translation(s.pos[f]) @ s.rot[f].to_4x4()).inverted() @ Wm if i else Wm; q = X.to_quaternion(); q = -q if u and q.dot(u) < 0 else q; u = q; P[f] = tuple(X.to_translation()); Qn[f] = tuple(q); s.W[letra, i, f] = (np.array(R), np.array(C)); e = s.est[i].get(f, 1.); Sc[f] = (1.,1.,e) if i>3 and s.linea and e<1 else (e ** -.5, e ** -.5, e)
            if not fluido: clave(o, 'location', P); clave(o, 'rotation_quaternion', Qn); (clave(o, 'scale', Sc) if i > 1 else None); continue      # a saltos: cada pose queda clavada hasta la próxima, sin nada en el medio
            clave(o, 'location', s.por_tomas(P, .012, ini), 'LINEAR'); clave(o, 'rotation_quaternion', s.por_tomas(Qn, .006, ini), 'LINEAR')
            if i > 1: clave(o, 'scale', s.por_tomas(Sc, .01, ini), 'LINEAR')
    def por_tomas(s, P, tol, ini):                                  # aliviana sin mezclar tomas
        B = sorted(ini) + [s.fin + 1]; o = {}
        for a, b in zip(B, B[1:]): o.update(aliviana({f: P[f] for f in range(a, b)}, tol))
        return o
    def ejes(s, f): y = Matrix.Rotation(s.yaw[f], 3, 'Z'); return y @ Vector((-1, 0, 0)), y @ Vector((0, -1, 0))              # su derecha, su frente
    def apunta(s, i, L):                                             # «>»: rumbo y elevación en el mundo → p y a relativos al torso de ese cuadro (después sigue siendo FK)
        o, ant = [], 0.
        for f, m, v, cu in L:
            if '>' in m: h, e = math.radians(v[0]), math.radians(v[1]); d = s.rot[min(f,s.fin)].transposed() @ Vector((math.sin(h) * math.cos(e), -math.cos(h) * math.cos(e), math.sin(e))); a = math.degrees(math.asin(max(-1., min(1., d.x * (-1 if i in (2, 4) else 1))))); p = math.degrees(math.atan2(-d.y, -d.z)); p += 360 * round((ant - p) / 360); v = np.array([p, a, *v[2:]])
            if '@' not in m: ant = v[0]
            o.append((f, m, v, cu))
        return o
    def cuelga(s, i, v, f):                                          # FK: p a r s f u → (rotación sin rolido, centro) en el mundo
        g = 1 if i in (2, 4) else -1; R = s.rot[f] @ Matrix.Rotation(math.radians(-v[0]), 3, 'X') @ Matrix.Rotation(math.radians(g * v[1]), 3, 'Y'); return R, s.pos[f] + s.rot[f] @ (Vector(C0[i]) + Vector((-g * v[3], -v[4], v[5]))) + R @ Vector(C1[i])
    def barra(s, mano, codo, f):                                     # antebrazo suelto en el mundo
        z = (codo - mano).normalized(); x = -s.ejes(f)[0]; x = x - z * x.dot(z); x = x if x.length > .15 else s.ejes(f)[1] - z * s.ejes(f)[1].dot(z); x.normalize(); return Matrix((x, z.cross(x), z)).transposed(), mano + z
    def apoya(s, c, f, p, yw, corre=()):                                       # pie clavado: la pierna apunta a la cadera (y se separa de ella si hace falta)
        i = IDX[c]
        h = s.pos[f]+s.rot[f]@Vector((-.5 if c=='D' else .5,0,-1))
        r_,a_=s.ejes(f)
        signo=1 if c=='D' else -1
        lateral,adelante,arriba=corre if len(corre)==3 else (0,0,0)
        h+=r_*signo*lateral+a_*adelante+Vector((0,0,arriba))
        x=-(Matrix.Rotation(yw,3,'Z')@r_)
        if s.linea is not None:
            rumbo,cuanto=s.linea
            # Dos piernas en fila. La huella manda en el eje transversal y el
            # pie de adelante admite más desplazamiento de canilla hacia la punta.
            r=Matrix.Rotation(math.radians(rumbo),3,'Z')
            fondo,actor=r@Vector((0,-1,0)),r@Vector((-1,0,0))
            delante=math.tanh((p-s.pos[f]).dot(fondo)/.68)
            baja=min(1.,max(0.,(2.91-s.pos[f].z)*.98))
            pecho=min(.44,max(-.32,(s.rot[f]@Vector((0,0,1))).dot(fondo)*.49))
            hh=s.pos[f]+actor*(signo*(.54+lateral*.68))+Vector((0,0,-1+arriba*.61))
            hh+=fondo*(.15*delante-pecho*(.605-.345*delante)+adelante*.90+baja*(.005+.385*delante))
            hh.z=max(p.z+.43,hh.z)
            h=h.lerp(hh,cuanto)
            x=x.lerp(-(Matrix.Rotation(yw*.25,3,'Z')@actor),cuanto)
        z=(h-p).normalized()
        x=x-z*x.dot(z)
        x=x if x.length>.15 else s.ejes(f)[1]
        x=(x-z*x.dot(z)).normalized()
        return Matrix((x,z.cross(x),z)).transposed(), p+z
def camara(T, fin, sacudon=None, vertical=720., pulso=1., tomas=None):                    # cámara con pocas claves + sacudón aparte (en el hijo): devuelve objeto y CAM por cuadro
    K = {c: T[('C', c)] for c in 'pqfr'}; e = obj('Camara_ruta', None, 'Escenario'); e.empty_display_size = .5; e.rotation_mode = 'QUATERNION'; cd = bpy.data.cameras.new('Camara'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.clip_start = .05; cd.clip_end = 20000; cam = obj('Camara', cd, 'Escenario'); cam.parent = e; bpy.context.scene.camera = cam
    Kc = {c: [(f, (lambda x, v=np.array(v[1], float): v), v[2]) for f, v in sorted(K[c].items())] for c in K}; en = lambda c, f: curva(Kc[c], f) + vaiven(f, 'pqfr'.index(c) * 3.3, dict(p=(.07, .07, .05), q=(.05, .05, .05), f=(.25,), r=(.7,))[c]) * pulso
    P, Q, F = {}, {}, {}; u = None; tomas = tomas or {}
    for f in range(fin + 1):
        p, q, fo, ro = tomas.get(f) or (en('p', f), en('q', f), en('f', f)[0], en('r', f)[0]); p, q = Vector(p), Vector(q); p.z = max(p.z, .12) if f in tomas else p.z; d = (p - q).normalized(); R = d.to_track_quat('Z', 'Y') @ Quaternion((0, 0, 1), math.radians(ro)); R = -R if u and R.dot(u) < 0 else R; P[f], Q[f] = tuple(p), R; u = R; F[f] = fo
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
                    on = math.sin(fa * .30 + j * .9 + k * 2) * 6.; V[j] = V[j] * .965 + dt * (np.array([0, 0, -38.]) + 9. * np.array(viento(fa), float) + np.array([0, on, on * .5])); P[j] = P[j] + V[j] * dt
                Pv = [p.copy() for p in P]
                for _ in range(6):
                    for j in range(1, n + 1):
                        d = P[j] - P[j - 1]; L = np.linalg.norm(d) + 1e-9; c = d * (1 - lar / L)
                        if j == 1: P[j] -= c
                        else: P[j] -= c / 2; P[j - 1] += c / 2
                        P[j][2] = max(P[j][2], .06)
                    for j in range(1, n):                           # la tela no se pliega sobre sí misma
                        d = P[j + 1] - P[j - 1]; L = np.linalg.norm(d) + 1e-9
                        if L < 1.62 * lar: c = d * (1.62 * lar / L - 1) * .5; P[j + 1] += c; P[j - 1] -= c if j > 1 else 0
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
