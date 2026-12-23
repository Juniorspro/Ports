"""Mano estilizada de 5 dedos: se esculpe con distancias (SDF), sale con pesos de hueso limpios y uñas.
Ejes locales: muñeca en el origen, +X hacia las puntas, +Y hacia el pulgar, +Z dorso de la mano. Metros."""
import numpy as np
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, float)
DEDOS = {                                 # base, dirección, falanges, radio
    'indice':  (V(.090,  .0315,  .002), V(1,  .10, -.02), (.041, .027, .022), .0098),
    'medio':   (V(.095,  .0095,  .004), V(1,  .02, -.02), (.045, .030, .023), .0101),
    'anular':  (V(.091, -.0125,  .002), V(1, -.06, -.02), (.041, .028, .022), .0096),
    'menique': (V(.081, -.0330, -.001), V(1, -.15, -.03), (.032, .021, .019), .0084),
    'pulgar':  (V(.026,  .0300, -.006), V(.66, .74, -.16), (.040, .034, .027), .0116),
}
def cadena(n):                            # puntos de las articulaciones del dedo
    b, d, l, r = DEDOS[n]; d = d / np.linalg.norm(d); p = [b]
    for q in l: p.append(p[-1] + d * q)
    return p
def huesos():                             # {nombre: (cabeza, cola)} en espacio local
    h = {}
    for n in DEDOS:
        p = cadena(n)
        for i in range(3): h[f'{n}{i+1}'] = (p[i], p[i + 1])
    return h
def capsula(P, a, b, ra, rb):
    ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(P - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)
def elips(P, c, r): q = (P - c) / r; k = np.linalg.norm(q, axis=1); return (k - 1) * min(r)
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def dedo(P, n):
    p = cadena(n); r = DEDOS[n][3]; g = 1.12 if n == 'pulgar' else 1.
    d = capsula(P, p[0], p[1], r * 1.10, r); d = smin(d, capsula(P, p[1], p[2], r * 1.02, r * .93), .003); d = smin(d, capsula(P, p[2], p[3] - (p[3] - p[2]) * .22, r * .95, r * .80 * g), .003)
    return smin(d, elips(P, p[1] + V(0, 0, r * .25), V(r * 1.02, r * .98, r * .95)), .004)      # nudillo
def palma(P):
    d = capsula(P, V(.010, .004, .001), V(.082, .024, .001), .0165, .0150); d = smin(d, capsula(P, V(.012, -.006, .001), V(.082, -.002, .002), .0165, .0155), .012)
    d = smin(d, capsula(P, V(.014, -.012, .0), V(.074, -.025, -.001), .0155, .0135), .012); d = smin(d, capsula(P, V(.018, .014, -.004), V(.045, .034, -.007), .0150, .0130), .012)   # eminencia del pulgar
    E = P * V(1, .80, 1); return smin(d, capsula(E, V(-.045, 0, .001), V(.008, 0, .001), .0250, .0195), .014)      # muñeca
def malla(paso=.0021):
    """-> verts, caras, pesos {hueso: array}, uña (máscara por vértice)"""
    lo, hi = V(-.078, -.075, -.040), V(.205, .135, .040); n = np.ceil((hi - lo) / paso).astype(int); g = np.stack(np.meshgrid(*[lo[i] + paso * np.arange(n[i]) for i in range(3)], indexing='ij'), -1).reshape(-1, 3)
    ds = [dedo(g, k) for k in DEDOS]; p = palma(g); d = p
    todos = np.minimum.reduce(ds[:4]); d = smin(d, todos, .009); d = smin(d, ds[4], .012)
    v, c, _, _ = marching_cubes(d.reshape(n), 0., spacing=(paso,) * 3); v = v + lo; c = c[:, ::-1]
    W = {}; D = np.stack([dedo(v, k) for k in DEDOS]); cual = D.argmin(0); libre = np.ones(len(v)); una = np.zeros(len(v), bool)
    for i, k in enumerate(DEDOS):
        q = cadena(k); m = cual == i; dr = (q[3] - q[0]) / np.linalg.norm(q[3] - q[0]); s = (v - q[0]) @ dr; L = np.cumsum((0,) + DEDOS[k][2]); an = .0065
        suave = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); e = [suave((s - L[j] + an + (.004 if j == 0 else 0)) / (2 * an)) for j in range(3)]
        cerca = suave(1 - (D[i] - .001) / .010) * m; w1, w2, w3 = e[0] * (1 - e[1]), e[1] * (1 - e[2]), e[2] * e[1]
        for j, w in enumerate((w1, w2, w3)): W[f'{k}{j+1}'] = w * cerca; libre = libre - w * cerca
        lado = np.cross(dr, V(0, 0, 1)); lado /= np.linalg.norm(lado); arr = V(0, 0, 1) if k != 'pulgar' else np.cross(V(0, 0, 1), dr) * .55 + V(0, 0, .8); arr = arr / np.linalg.norm(arr); lado = np.cross(arr, dr); rr = DEDOS[k][3]
        x = (s - (L[3] - .0085)) / .0078; y = ((v - q[0]) @ lado) / (rr * .66); una |= m & (x ** 4 + y ** 4 < 1) & (((v - q[0]) @ arr) > rr * .25)
    W['mano'] = np.clip(libre, 0, 1); return v, c, W, una
