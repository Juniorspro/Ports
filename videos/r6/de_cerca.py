"""de_cerca.py claves.npz salida.npz : corrige a mano la toma pegada a la cara (30–77), donde cada pieza llena el cuadro.
Cada caja se da por la esquina de arriba a la izquierda de su cara visible (píxel y distancia) y sus dos bordes, vistos desde la cámara (x derecha, y arriba, z hacia el que mira)."""
import sys; from ajusta import *
no = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def base2(e1, e2): e1 = no(e1); e2 = np.asarray(e2, float); e2 = no(e2 - e1 * (e1 @ e2)); e3 = np.cross(e1, e2); return e1, e2, -e3 if e3[2] > 0 else e3
def arma_abs(p, m): B, C = arma(p, m + 1, MED, C0, C1); return [(B[m * 6 + i].copy(), C[m * 6 + i].copy()) for i in range(6)]
def pon(p, m, i, R, c):                                             # fija una pieza en el espacio sin mover las demás
    A = arma_abs(p, m); A[i] = (R, c); k = NC + m * NP; T, t = A[0]; p[k:k + 3] = log(T); p[k + 3:k + 6] = t
    for j in range(1, 6): H, q = A[j]; p[k + 6 * j:k + 6 * j + 3] = log(T.T @ H); p[k + 6 * j + 3:k + 6 * j + 6] = T.T @ (q - H @ C1[j] - t) - C0[j]
def punto(p, x, y, d): f = 174.5 / math.tan(p[6] / 2); return p[3:6] + rot(p[:3]) @ np.array([(x - 398.5) / f * d, (174.5 - y) / f * d, -d])
def caja(p, m, i, x, y, d, e1, e2, dim, ejes): Rc = rot(p[:3]); e = base2(e1, e2); c = punto(p, x, y, d) + Rc @ sum(v * l / 2 for v, l in zip(e, dim)); W = [Rc @ v for v in e]; z = W[0] * ejes[0]; xx = W[1] * ejes[1]; pon(p, m, i, np.stack([xx, np.cross(z, xx), z], 1), c)
def torso(p, m, x, y, d, e1, e2): Rc = rot(p[:3]); e = base2(e1, e2); c = punto(p, x, y, d) + Rc @ (e[0] + e[1] + e[2] * .5); X, Z = Rc @ e[0], -Rc @ e[1]; pon(p, m, 0, np.stack([X, np.cross(Z, X), Z], 1), c)
def cabeza(p, m, x, y, d, u, f): Rc = rot(p[:3]); u = no(Rc @ np.array(u, float)); f = Rc @ np.array(f, float); f = no(f - u * (u @ f)); pon(p, m, 1, np.stack([np.cross(u, f) * -1 * -1 if False else np.cross(-f, u), -f, u], 1), punto(p, x, y, d) - 0 * u)
if __name__ == '__main__':
    G = dict(np.load(sys.argv[1]))
    AR = (2, 1, 1); ref = {}
    for k in list(G):
        i = int(k.rstrip('vb'))
        if 30 <= i <= 77: ref[i] = (k, G.pop(k))
    def cuadro(i, molde, vb, cab, bi=None, to=None, pie=None):
        k, p = ref[molde]; p = p.copy(); hay = k[len(str(molde)):]
        if hay == 'v' and bi: k2, q = ref[38]; p = np.concatenate([p[:NC + NP], q[NC + NP:NC + 2 * NP]])
        if not bi: p = p[:NC + NP]
        caja(p, 0, 2, *vb, AR, (1, 1)); cabeza(p, 0, *cab)
        if bi: caja(p, 1, 3, *bi, AR, (1, 1))
        if to: torso(p, 1, *to)
        if pie: caja(p, 1, 5, *pie, AR, (1, 1))
        G[f'{i}v' + ('b' if bi else '')] = p
    D, DF = (.36, .92, .1), (.8, -.25, .5); Z, ZF = (-.12, .9, -.42), (-.64, .42, .6)
    cuadro(30, 30, (50, 230, 2.3, (.93, -.36, 0), (-.5, -.3, .8)), (382, 178, 2.6, (.42, .9, .1), DF)); cuadro(32, 32, (196, 175, 2.2, (.5, -.86, 0), (-.5, -.3, .81)), (346, 156, 2.8, D, DF)); cuadro(33, 33, (228, 145, 2.2, (.75, -.65, .05), (-.35, -.35, .87)), (326, 145, 2.95, (.3, .94, .1), DF))
    cuadro(34, 34, (200, 187, 2.1, (.915, -.38, .1), (-.28, -.45, .85)), (313, 176, 3.15, (0, 1, 0), (.03, 0, 1)), (498, 155, 2.5, (.94, -.34, 0), (-.4, -.91, 0)), (702, -190, 2.95, (.99, -.13, .1), (-.13, -.99, 0)))
    def lejos(i, ax, ay, bx, by, hx, hy): cuadro(i, 44, (ax, ay, 2.2, (.96, -.26, .14), (-.25, -.45, .86)), (hx, hy, 3.35, Z, ZF), (bx, by, 2.62, (.99, -.14, .02), (-.14, -.99, 0)), (bx + 252, by - 222, 2.98, (.86, -.27, .45), (-.305, -.952, 0)), (bx + 408, by + 66, 2.3, (1, 0, 0), (-.5, -.86, 0)))
    def cerca(i, ax, ay, bx, by, hx, hy): cuadro(i, 76, (ax, ay, 1.9, (.86, -.5, .01), (-.3, -.5, .81)), (hx, hy, 2.95, Z, ZF), (bx, by, 2.18, (.99, -.115, 0), (-.17, -.98, 0)), (bx + 505, by - 260, 2.9, (.75, -.62, .2), (-.64, -.77, 0)))
    for i, *a in ((35, 140, 210, 348, 90, 330, 188), (38, 150, 218, 368, 93, 342, 196), (40, 150, 190, 352, 78, 326, 176), (42, 168, 200, 356, 76, 326, 176), (46, 140, 196, 352, 77, 326, 175), (50, 142, 196, 352, 77, 327, 175)): lejos(i, *a) if i < 50 else None
    for i, dx, dy in ((50, 0, 0), (52, 0, 0), (54, 62, -4), (56, 45, 4), (58, 26, 12), (60, 16, 9), (62, 20, 2), (66, 15, 10), (70, 8, 13), (74, 15, 15), (77, 23, 15)): cerca(i, 226 + dx, 188 + dy, 395 + dx, 51 + dy, 382 + dx, 196 + dy)
    K = sorted(G, key=lambda s: int(s.rstrip('vb'))); np.savez(sys.argv[2], **{k: G[k] for k in K}); print(len(K))
