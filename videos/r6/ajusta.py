"""Ajustador por síntesis: mueve dos muñecos R6 y una cámara hasta que el dibujo calce con el cuadro del video.
Mundo: Z arriba, piso z=0, 1 unidad = 1 stud. El muñeco mira a −Y, su izquierda es +X. Orden de piezas: torso, cabeza, brazo D, brazo I, pierna D, pierna I."""
import numpy as np, cv2, math
from numba import njit, prange
MED = np.array([[1, .5, 1], [.6, .6, .62], [.5, .5, 1], [.5, .5, 1], [.5, .5, 1], [.5, .5, 1]])          # medias medidas
C0 = np.array([[0, 0, 0], [0, 0, 1], [-1, 0, .5], [1, 0, .5], [-1, 0, -1], [1, 0, -1]], float)            # pivote en el torso
C1 = np.array([[0, 0, 0], [0, 0, .5], [-.5, 0, -.5], [.5, 0, -.5], [.5, 0, -1], [-.5, 0, -1]], float)     # centro de la pieza desde el pivote
NP = 36; NC = 7                                                                                           # por muñeco: raíz(rot3,pos3)+5×(rot3,pos3); cámara: rot3,pos3,campo

@njit(cache=True, fastmath=True)
def rv(a, b, c):
    t = math.sqrt(a * a + b * b + c * c); R = np.eye(3)
    if t < 1e-9: return R
    x, y, z = a / t, b / t, c / t; s, k = math.sin(t), 1 - math.cos(t); q = math.cos(t)
    R[0, 0] = q + x * x * k; R[0, 1] = x * y * k - z * s; R[0, 2] = x * z * k + y * s; R[1, 0] = x * y * k + z * s; R[1, 1] = q + y * y * k; R[1, 2] = y * z * k - x * s; R[2, 0] = x * z * k - y * s; R[2, 1] = y * z * k + x * s; R[2, 2] = q + z * z * k
    return R

@njit(cache=True, fastmath=True)
def arma(p, n, MED_, C0_, C1_):                                     # parámetros → cajas (R 3×3, centro)
    B = np.zeros((n * 6, 3, 3)); C = np.zeros((n * 6, 3))
    for m in range(n):
        q = p[NC + m * NP:NC + (m + 1) * NP]; R = rv(q[0], q[1], q[2]); T = q[3:6]; B[m * 6] = R; C[m * 6] = T
        for j in range(5):
            r = R @ rv(q[6 + j * 6], q[7 + j * 6], q[8 + j * 6]); piv = T + R @ (C0_[j + 1] + q[9 + j * 6:12 + j * 6]); B[m * 6 + j + 1] = r; C[m * 6 + j + 1] = piv + r @ C1_[j + 1]
    return B, C

@njit(cache=True, fastmath=True)
def dibuja(p, n, W, H, sol, col, MED_, C0_, C1_, sombra, out, lab, nor):
    """out: HxWx3; lab: pieza por píxel (−1 cielo, −2 piso, −3 piso en sombra); nor: normal"""
    B, C = arma(p, n, MED_, C0_, C1_); Rc = rv(p[0], p[1], p[2]); o = p[3:6]; f = (H / 2) / math.tan(p[6] / 2); zb = np.full((H, W), 1e9)
    for y in range(H):                                              # fondo
        for x in range(W):
            a, b = (x + .5 - W / 2) / f, (H / 2 - y - .5) / f; dx = Rc[0, 0] * a + Rc[0, 1] * b - Rc[0, 2]; dy = Rc[1, 0] * a + Rc[1, 1] * b - Rc[1, 2]; dz = Rc[2, 0] * a + Rc[2, 1] * b - Rc[2, 2]; e = dz / math.sqrt(dx * dx + dy * dy + dz * dz)
            if e >= -0.004:
                k = min(max(e, 0.) / .6, 1.) ** .8
                for c in range(3): out[y, x, c] = col[0, c] + (col[1, c] - col[0, c]) * k
                lab[y, x] = -1
            else:
                k = min(-e / .5, 1.); lab[y, x] = -2; s = 1.
                if sombra and o[2] > 0:
                    t = -o[2] / dz; px, py = o[0] + dx * t, o[1] + dy * t
                    for i in range(n * 6):
                        qx, qy, qz = C[i, 0] - px, C[i, 1] - py, C[i, 2]; pr = qx * sol[0] + qy * sol[1] + qz * sol[2]; d2 = qx * qx + qy * qy + qz * qz - pr * pr
                        if d2 > 1.6: continue
                        t0, t1 = -1e9, 1e9; h = MED_[i % 6]
                        for ax in range(3):
                            oo = -(B[i, 0, ax] * qx + B[i, 1, ax] * qy + B[i, 2, ax] * qz); dd = B[i, 0, ax] * sol[0] + B[i, 1, ax] * sol[1] + B[i, 2, ax] * sol[2]
                            if abs(dd) < 1e-9: dd = 1e-9
                            u, v = (-h[ax] - oo) / dd, (h[ax] - oo) / dd
                            if u > v: u, v = v, u
                            t0 = max(t0, u); t1 = min(t1, v)
                        if t1 > max(t0, 0.): s = 0.; break
                if s == 0.: lab[y, x] = -3
                for c in range(3): z = col[2, c] + (col[3, c] - col[2, c]) * k; out[y, x, c] = z if s > 0 else z * col[4, c]
    for i in range(n * 6):                                          # piezas
        h = MED_[i % 6]; x0, x1, y0, y1 = 1e9, -1e9, 1e9, -1e9; malo = False
        for a in (-1, 1):
            for b in (-1, 1):
                for c in (-1, 1):
                    vx = C[i, 0] + B[i, 0, 0] * h[0] * a + B[i, 0, 1] * h[1] * b + B[i, 0, 2] * h[2] * c - o[0]; vy = C[i, 1] + B[i, 1, 0] * h[0] * a + B[i, 1, 1] * h[1] * b + B[i, 1, 2] * h[2] * c - o[1]; vz = C[i, 2] + B[i, 2, 0] * h[0] * a + B[i, 2, 1] * h[1] * b + B[i, 2, 2] * h[2] * c - o[2]
                    cx = Rc[0, 0] * vx + Rc[1, 0] * vy + Rc[2, 0] * vz; cy = Rc[0, 1] * vx + Rc[1, 1] * vy + Rc[2, 1] * vz; cz = -(Rc[0, 2] * vx + Rc[1, 2] * vy + Rc[2, 2] * vz)
                    if cz < .05: malo = True; continue
                    sx, sy = W / 2 + f * cx / cz, H / 2 - f * cy / cz; x0 = min(x0, sx); x1 = max(x1, sx); y0 = min(y0, sy); y1 = max(y1, sy)
        if malo:
            if x1 < x0: continue
            x0, x1, y0, y1 = 0, W, 0, H
        xa, xb, ya, yb = int(max(0, math.floor(x0))), int(min(W, math.ceil(x1) + 1)), int(max(0, math.floor(y0))), int(min(H, math.ceil(y1) + 1)); cab = i % 6 == 1; mt = 5 + col.shape[1] * 0 + (i % 6 == 0) * 1 + (cab) * 2
        w0, w1, w2 = o[0] - C[i, 0], o[1] - C[i, 1], o[2] - C[i, 2]; ox = B[i, 0, 0] * w0 + B[i, 1, 0] * w1 + B[i, 2, 0] * w2; oy = B[i, 0, 1] * w0 + B[i, 1, 1] * w1 + B[i, 2, 1] * w2; oz = B[i, 0, 2] * w0 + B[i, 1, 2] * w1 + B[i, 2, 2] * w2
        for y in range(ya, yb):
            for x in range(xa, xb):
                a, b = (x + .5 - W / 2) / f, (H / 2 - y - .5) / f; dx = Rc[0, 0] * a + Rc[0, 1] * b - Rc[0, 2]; dy = Rc[1, 0] * a + Rc[1, 1] * b - Rc[1, 2]; dz = Rc[2, 0] * a + Rc[2, 1] * b - Rc[2, 2]
                ex = B[i, 0, 0] * dx + B[i, 1, 0] * dy + B[i, 2, 0] * dz; ey = B[i, 0, 1] * dx + B[i, 1, 1] * dy + B[i, 2, 1] * dz; ez = B[i, 0, 2] * dx + B[i, 1, 2] * dy + B[i, 2, 2] * dz
                if abs(ez) < 1e-9: ez = 1e-9
                u, v = (-h[2] - oz) / ez, (h[2] - oz) / ez; t0, t1, ax, sg = min(u, v), max(u, v), 2, (1. if ez < 0 else -1.); nx = ny = 0.; nz = sg
                if cab:                                             # cilindro
                    A = ex * ex + ey * ey; Bq = ox * ex + oy * ey; Cq = ox * ox + oy * oy - h[0] * h[0]; D = Bq * Bq - A * Cq
                    if D <= 0: continue
                    D = math.sqrt(D); u, v = (-Bq - D) / A, (-Bq + D) / A
                    if u > t0: t0 = u; nx, ny, nz = (ox + u * ex) / h[0], (oy + u * ey) / h[0], 0.
                    t1 = min(t1, v)
                else:
                    if abs(ex) < 1e-9: ex = 1e-9
                    if abs(ey) < 1e-9: ey = 1e-9
                    u, v = (-h[0] - ox) / ex, (h[0] - ox) / ex
                    if u > v: u, v = v, u
                    if u > t0: t0 = u; nx, ny, nz = (1. if ex < 0 else -1.), 0., 0.
                    t1 = min(t1, v); u, v = (-h[1] - oy) / ey, (h[1] - oy) / ey
                    if u > v: u, v = v, u
                    if u > t0: t0 = u; nx, ny, nz = 0., (1. if ey < 0 else -1.), 0.
                    t1 = min(t1, v)
                if t1 <= t0 or t0 < .02 or t0 >= zb[y, x]: continue
                zb[y, x] = t0; lab[y, x] = i; gx = B[i, 0, 0] * nx + B[i, 0, 1] * ny + B[i, 0, 2] * nz; gy = B[i, 1, 0] * nx + B[i, 1, 1] * ny + B[i, 1, 2] * nz; gz = B[i, 2, 0] * nx + B[i, 2, 1] * ny + B[i, 2, 2] * nz; nor[y, x, 0] = gx; nor[y, x, 1] = gy; nor[y, x, 2] = gz
                l = max(0., gx * sol[0] + gy * sol[1] + gz * sol[2]); K = 5 + 3 * i; osc = 1.
                if cab and nz == 0. and ny < 0:                     # carita
                    q = math.atan2(nx, -ny) * h[0]; w = oz + t0 * ez
                    if ((abs(q) - .16) / .055) ** 2 + ((w - .12) / .11) ** 2 < 1: osc = .15
                    elif abs(q) < .24 and abs(w - (-.50 + 4.4 * q * q)) < .045: osc = .2
                for c in range(3): out[y, x, c] = (col[K, c] + col[K + 1, c] * l + col[K + 2, c] * gz) * osc

@njit(parallel=True, cache=True, fastmath=True)
def lote(P, n, W, H, sol, col, MED_, C0_, C1_, sombra, ss):          # muchos candidatos a la vez, con antialias ss×ss
    N = P.shape[0]; R = np.zeros((N, H, W, 3), np.float32)
    for k in prange(N):
        o = np.zeros((H * ss, W * ss, 3)); la = np.zeros((H * ss, W * ss), np.int64); no = np.zeros((H * ss, W * ss, 3)); dibuja(P[k], n, W * ss, H * ss, sol, col, MED_, C0_, C1_, sombra, o, la, no)
        for y in range(H):
            for x in range(W):
                for c in range(3):
                    s = 0.
                    for a in range(ss):
                        for b in range(ss): s += o[y * ss + a, x * ss + b, c]
                    R[k, y, x, c] = s / (ss * ss)
    return R

def uno(p, n, W, H, sol, col, sombra=True):
    o = np.zeros((H, W, 3)); la = np.zeros((H, W), np.int64); no = np.zeros((H, W, 3)); dibuja(p, n, W, H, sol, col, MED, C0, C1, sombra, o, la, no); return o, la, no

def rot(p): return rv(*map(float, p))
def log(R):
    c = np.clip((np.trace(R) - 1) / 2, -1, 1); t = math.acos(c); v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]])
    if t < 1e-6: return v / 2
    if math.pi - t < 1e-3: w, U = np.linalg.eigh((R + R.T) / 2); a = U[:, -1]; a = a if a @ v >= 0 else -a; return a * t
    return v * t / (2 * math.sin(t))
def suma(p, d):                                                     # aplica un incremento: rotaciones por la derecha, el resto se suma
    q = p.copy(); n = (len(p) - NC) // NP; q[:] += d
    for i in [0] + [NC + m * NP + j * 6 for m in range(n) for j in range(6)]: q[i:i + 3] = log(rot(p[i:i + 3]) @ rot(d[i:i + 3]))
    return q

COL0 = np.array([[219, 207, 181], [214, 160, 88], [166, 150, 140], [162, 146, 138], [.56, .36, .24]], float)
def colores(n, llama=()):
    L = []
    for i in range(n * 6):
        z = [[77, 55, 47], [90, 90, 92], [0, 0, 0]] if i % 6 == 0 else [[144, 111, 92], [72, 82, 94], [0, 0, 0]]
        if i in llama: z = [[205, 115, 55], [15, 15, 15], [0, 0, 0]]
        L += z
    return np.vstack([COL0, np.array(L, float)])
def calibra(obs, p, n, sol, col, llama=(), reg=30.):               # ajusta colores de cada material a lo que se ve
    H, W = obs.shape[:2]; _, la, no = uno(p, n, W, H, sol, col); col = col.copy()
    G = [[m * 6 for m in range(n)], [i for i in range(n * 6) if i % 6 == 1 and i not in llama], [i for i in range(n * 6) if i % 6 > 1 and i not in llama], list(llama)]
    base = colores(n, llama)
    for g in G:
        if not g: continue
        M = np.isin(la, g); 
        if M.sum() < 25: continue
        N = no[M]; X = np.stack([np.ones(len(N)), np.maximum(0, N @ sol), N[:, 2]], 1); Y = obs[M]; k = 5 + 3 * g[0]; c0 = base[k:k + 3]; w = np.ones(len(N))
        for _ in range(4): A = X.T @ (X * w[:, None]) + reg * np.eye(3); c = c0 + np.linalg.solve(A, X.T @ ((Y - X @ c0) * w[:, None])); r = np.abs(Y - X @ c).mean(1); w = 1 / (1 + (r / 14) ** 2)
        for i in g: col[5 + 3 * i:8 + 3 * i] = c
    for z, (a, b) in ((-2, (2, 3)),):
        M = la == z
        if M.sum() > 200: m = np.median(obs[M], 0); d = m - (col[a] + col[b]) / 2; col[a] += d; col[b] += d
    return col

class Ajuste:
    def __init__(s, n, W=160, H=70, sol=(-.45, .35, .82), llama=()):
        s.n, s.W, s.H = n, W, H; s.sol = np.array(sol, float); s.sol /= np.linalg.norm(s.sol); s.llama = tuple(llama); s.col = colores(n, s.llama); s.D = NC + n * NP
        r = np.array([.35] * 3 + [.5] * 3); j = np.concatenate([np.array([.6] * 3 + [.12] * 3)] * 5); s.sig = np.concatenate([[.05] * 3, [.4] * 3, [.05]] + [r, j] * n)      # cuánto puede cambiar cada cosa entre cuadros
        s.paso = np.concatenate([[.004] * 3, [.03] * 3, [.01]] + [np.array([.03] * 3 + [.03] * 3), np.concatenate([np.array([.04] * 3 + [.03] * 3)] * 5)] * n)
        s.fijo = np.zeros(s.D, bool)
    def res(s, P, obs, bl):
        R = lote(np.atleast_2d(P), s.n, s.W, s.H, s.sol, s.col, MED, C0, C1, True, 2); return np.stack([cv2.GaussianBlur(r - obs, (0, 0), bl) if bl else r - obs for r in R])
    def reposo(s, p):                                               # castigo suave: piezas en su lugar y articulaciones sin locuras
        r = []; 
        for m in range(s.n):
            for j in range(5): q = p[NC + m * NP + 6 + j * 6:]; r += list(q[:3] * (.5 if j else 1.2)) + list(q[3:6] * (6 if j == 0 else 3 if j < 3 else 1.5))
        return np.concatenate([r, s.marcas(p)])
    plano = ()                                                      # [(pieza, cuánto viene la punta hacia la cámara −1…1, peso)]
    giro = ()                                                       # [(pieza, matriz objetivo, peso)]
    puntos = ()                                                     # [(pieza, (x,y,z) en medias medidas, px, py)…] sobre el cuadro de 797×349
    fuerza = .25
    def marcas(s, p):
        B, C = arma(p, s.n, MED, C0, C1); h = MED[np.arange(s.n * 6) % 6]; hundido = np.minimum(0, C[:, 2] - (np.abs(B[:, 2, :]) * h).sum(1)) * 12    # nada atraviesa el piso
        Rc = rot(p[:3]); hundido = np.concatenate([hundido, [(B[i][:, 2] @ Rc[:, 2] + z) * w for i, z, w in s.plano]] + [(B[i] - R) .ravel() * w for i, R, w in s.giro])
        if not len(s.puntos): return hundido
        f = 174.5 / math.tan(p[6] / 2); r = []
        for i, l, x, y in s.puntos: v = Rc.T @ (C[i] + B[i] @ (np.array(l) * MED[i % 6]) - p[3:6]); z = max(-v[2], .1); r += [(398.5 + f * v[0] / z - x) * s.fuerza, (174.5 - f * v[1] / z - y) * s.fuerza]
        return np.concatenate([hundido, r])
    def costo(s, p, obs, bl=1., mask=None, esc=22.):
        r = s.res(p, obs, bl); e = np.sqrt((r ** 2).sum(-1)); q = esc ** 2 * np.log1p((e / esc) ** 2)
        if mask is not None: q = q * mask
        return q.mean((1, 2))
    def lm(s, p, obs, bl=1.5, it=10, prev=None, kp=1., mask=None, esc=22., lam=1e-2, kr=1., verb=False):
        libre = np.where(~s.fijo)[0]; M = 1. if mask is None else mask[..., None]; Ob = obs.astype(np.float32); mejor = None; npx = s.W * s.H
        def total(q): e = s.costo(q, Ob, bl, mask, esc)[0]; a = kr * (s.reposo(q) ** 2).sum() * .02; b = 0. if prev is None else kp * .02 * (s.dif(prev, q) ** 2).sum(); return e + a + b
        c = total(p)
        for k in range(it):
            Q = np.stack([p] + [suma(p, s.paso * (np.arange(s.D) == i)) for i in libre]); R = s.res(Q, Ob, bl); r = R[0]; e = np.sqrt((r ** 2).sum(-1)); w = (1 / (1 + (e / esc) ** 2))[..., None] * M; sw = np.sqrt(w)
            J = ((R[1:] - r) * sw).reshape(len(libre), -1) / s.paso[libre][:, None]; rr = (r * sw).ravel(); A = (J @ J.T) / npx; g = (J @ rr) / npx
            h = 1e-4; r0 = s.reposo(p); Jr = np.stack([(s.reposo(suma(p, h * (np.arange(s.D) == i))) - r0) / h for i in libre]); A += kr * .02 * Jr @ Jr.T; g += kr * .02 * Jr @ r0
            if prev is not None: d = s.dif(prev, p)[libre]; A += np.diag(kp * .02 / s.sig[libre] ** 2); g += kp * .02 * d / s.sig[libre]
            ok = False
            cand = []; lams = [lam * z for z in (.1, 1, 10, 100)]
            for l in lams: x = np.zeros(s.D); x[libre] = -np.linalg.solve(A + np.diag(l * np.diag(A) + 1e-6), g); x = np.clip(x, -.6, .6); cand.append(suma(p, x))
            v = [total(q) for q in cand]; i = int(np.argmin(v))
            if v[i] < c - 1e-4: mej = c - v[i]; p, c, lam, ok = cand[i], v[i], max(lams[i], 1e-5), True
            else: lam *= 100
            if verb: print(k, round(c, 2), lam)
            if (ok and mej < .003 * c) or lam > 1e3: break
        return p, c
    def dif(s, a, b):                                               # diferencia normalizada (rotaciones en su espacio)
        d = b - a
        for i in [0] + [NC + m * NP + j * 6 for m in range(s.n) for j in range(6)]: d[i:i + 3] = log(rot(a[i:i + 3]).T @ rot(b[i:i + 3]))
        return d / s.sig

def busca(s, p, obs, bl=4., N=1200, amp=1., mask=None, top=3, it=10, sem=0, bloques=None):
    """azar + refinado: prueba N variantes de p (por muñeco o por pieza), refina las mejores"""
    G = np.random.default_rng(sem); L = [p]; Ob = obs.astype(np.float32)
    pie = [np.arange(NC + m * NP, NC + m * NP + 6) for m in range(s.n)] + [np.arange(NC + m * NP + 6 + j * 6, NC + m * NP + 9 + j * 6) for m in range(s.n) for j in range(5)]
    if bloques is not None: pie = [pie[i] for i in bloques]
    for _ in range(N):
        d = np.zeros(s.D); a = amp * G.choice([.3, .7, 1.3])
        for b in pie:
            if G.random() < .55: d[b] = G.normal(0, a, len(b)) * (s.sig[b] * 1.6)
        d[s.fijo] = 0; L.append(suma(p, d))
    L = np.array(L); C = np.concatenate([s.costo(L[i:i + 200], Ob, bl, mask) + [.02 * (s.reposo(q) ** 2).sum() for q in L[i:i + 200]] for i in range(0, len(L), 200)]); o = np.argsort(C); el = [0]
    for i in o:
        if len(el) > top: break
        if all(np.abs(s.dif(L[i], L[j])).max() > .5 for j in el) or i == 0: el.append(i)
    F = [s.lm(L[i], obs, bl, it, mask=mask) for i in el]; return sorted(F, key=lambda z: z[1])
Ajuste.busca = busca
def desde_marcas(s, p0, obs, giros=((0, 0),), it=40):
    """arranca de las marcas (sin mirar la imagen) con varios giros posibles y se queda con el que más se parece al cuadro"""
    from scipy.optimize import least_squares
    L = []; an = np.concatenate([[60] * 3, [.0] * 3, [60]] + [np.array([.05, .05, .05, 0, 0, 0] + [0.] * 30)] * s.n); F = s.fuerza; s.fuerza = .25
    for g in giros:
        p = p0.copy()
        for m in range(s.n): i = NC + m * NP; p[i:i + 3] = log(rv(0., 0., math.radians(g[m])) @ rot(p[i:i + 3]))
        q0 = p.copy(); esc = np.where(np.arange(s.D) < NC, .02, .5); f = lambda d: np.concatenate([s.reposo(suma(q0, d * esc)), (d * esc) * an * 4, .3 * d[3:6]])
        z = least_squares(f, np.zeros(s.D), max_nfev=it); q = suma(q0, z.x * esc); L.append((s.costo(q, obs.astype(np.float32), 3.)[0] + .02 * (s.reposo(q) ** 2).sum(), q, g))
    s.fuerza = F; return sorted(L, key=lambda z: z[0])
Ajuste.desde_marcas = desde_marcas

# --- armar una pose a mano (grados) ---
def E(x=0, y=0, z=0):                                               # Rz·Ry·Rx en grados
    x, y, z = map(math.radians, (x, y, z)); return log(rv(0., 0., z) @ rv(0., y, 0.) @ rv(x, 0., 0.))
def camara(pos, mira, rol=0., campo=70.):
    pos, mira = np.array(pos, float), np.array(mira, float); f = mira - pos; f /= np.linalg.norm(f); r = np.cross(f, [0, 0, 1.]); r /= np.linalg.norm(r); u = np.cross(r, f); R = np.stack([r, u, -f], 1) @ rv(0., 0., math.radians(rol)); return np.concatenate([log(R), pos, [math.radians(campo)]])
def cam_px(hor, alto, campo=70., rol=0., giro=0.):                   # cámara desde la fila del horizonte (cuadro 797×349); mira a +Y
    f = 174.5 / math.tan(math.radians(campo / 2)); inc = math.atan((174.5 - hor) / f); return np.concatenate([log(rv(0., 0., math.radians(giro)) @ rv(math.pi / 2 - inc, 0., 0.) @ rv(0., 0., math.radians(rol))), [0, 0, alto], [math.radians(campo)]])
def lugar(cam, x, y, esc):                                          # punto del mundo que cae en el píxel (x, y) con esc píxeles por stud
    f = 174.5 / math.tan(cam[6] / 2); d = f / esc; return cam[3:6] + rot(cam[:3]) @ np.array([(x - 398.5) / f * d, (174.5 - y) / f * d, -d])
def muneco(pos=(0, 0, 3), giro=(0, 0, 0), cab=(0, 0, 0), bd=(0, 0, 0), bi=(0, 0, 0), pd=(0, 0, 0), pi=(0, 0, 0)):
    q = np.zeros(NP); q[:3] = E(*giro); q[3:6] = pos
    for j, a in enumerate((cab, bd, bi, pd, pi)): q[6 + j * 6:9 + j * 6] = E(*a)
    return q
def gira_cabeza(p, m, cu, cf):                                      # orienta la cabeza del muñeco m (vectores vistos desde la cámara) sin mover su centro
    p = p.copy(); i = NC + m * NP; Rc = rot(p[:3]); u, v = Rc @ np.array(cu, float), Rc @ np.array(cf, float); u /= np.linalg.norm(u); v -= u * (u @ v); v /= np.linalg.norm(v); H = np.stack([np.cross(u, v), -v, u], 1); R = rot(p[i:i + 3]); h0 = R @ rot(p[i + 6:i + 9])
    p[i + 9:i + 12] += R.T @ (h0 @ C1[1] - H @ C1[1]); p[i + 6:i + 9] = log(R.T @ H); return p
