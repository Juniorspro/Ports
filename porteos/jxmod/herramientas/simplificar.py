"""Simplifica un .bin de lobby_modelos.py (colapso de medias aristas con cuádricas): los vértices del borde y de las
costuras de la textura no se tocan, así las UV quedan bien. uso: python3 herramientas/simplificar.py <in.bin> <out.bin> <fracción>"""
import sys, struct, heapq
import numpy as np

def leer(b):
    nv, ni, nt = struct.unpack_from('<III', b, 4); o = 16
    v = np.frombuffer(b, '<f4', nv * 8, o).reshape(nv, 8).copy(); o += nv * 32
    ix = np.frombuffer(b, '<u4', ni, o).reshape(-1, 3).copy(); o += ni * 4
    return v, ix, b[o:o + nt]

def simplificar(v, F, frac):
    P = v[:, :3].astype(np.float64); nv = len(P)
    # (las cuádricas de cada vértice: la suma de los planos de sus caras)
    Q = np.zeros((nv, 4, 4))
    def plano(f):
        a, b, c = P[f[0]], P[f[1]], P[f[2]]; n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-12: return None
        n /= l; return np.append(n, -n @ a)
    for f in F:
        p = plano(f)
        if p is not None:
            K = np.outer(p, p)
            for i in f: Q[i] += K
    # (el borde: aristas de una sola cara; esos vértices quedan fijos)
    cuenta = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): k = (min(a, b), max(a, b)); cuenta[k] = cuenta.get(k, 0) + 1
    fijo = np.zeros(nv, bool)
    for (a, b), n in cuenta.items():
        if n != 1: continue
        fijo[a] = fijo[b] = True
    caras = [set() for _ in range(nv)]; F = [list(f) for f in F]; viva = [True] * len(F)
    for k, f in enumerate(F):
        for i in f: caras[i].add(k)
    vivo = np.ones(nv, bool); ver = np.zeros(nv, int)
    def costo(a, b):
        q = Q[a] + Q[b]; x = np.append(P[b], 1.0); return float(x @ q @ x)
    def vecinos(a): return {i for k in caras[a] for i in F[k] if i != a}
    h = []
    def empujar(a):
        if fijo[a] or not vivo[a]: return
        mejor = None
        for b in vecinos(a):
            c = costo(a, b)
            if mejor is None or c < mejor[0]: mejor = (c, b)
        if mejor: heapq.heappush(h, (mejor[0], ver[a], a, mejor[1]))
    for a in range(nv): empujar(a)
    meta = int(len(F) * frac); quedan = len(F)
    while h and quedan > meta:
        c, vr, a, b = heapq.heappop(h)
        if vr != ver[a] or not vivo[a] or not vivo[b]: continue
        # (que ninguna cara se dé vuelta ni se aplaste)
        ok = True
        for k in caras[a]:
            f = F[k]
            if b in f: continue
            n0 = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]])
            g = [b if i == a else i for i in f]; n1 = np.cross(P[g[1]] - P[g[0]], P[g[2]] - P[g[0]])
            l0, l1 = np.linalg.norm(n0), np.linalg.norm(n1)
            if l1 < 1e-12 or (l0 > 0 and n0 @ n1 / (l0 * l1) < 0.3): ok = False; break
        if not ok:
            ver[a] += 1; continue
        for k in list(caras[a]):
            f = F[k]
            if b in f:
                viva[k] = False; quedan -= 1
                for i in f: caras[i].discard(k)
            else:
                F[k] = [b if i == a else i for i in f]; caras[b].add(k)
        caras[a] = set(); vivo[a] = False; Q[b] += Q[a]
        for i in vecinos(b) | {b}: ver[i] += 1; empujar(i)
    G = np.array([F[k] for k in range(len(F)) if viva[k]], np.uint32)
    usados = np.unique(G); nuevo = -np.ones(nv, np.int64); nuevo[usados] = np.arange(len(usados))
    return v[usados], nuevo[G].astype(np.uint32)

ent, sal, frac = sys.argv[1], sys.argv[2], float(sys.argv[3])
v, F, tex = leer(open(ent, 'rb').read()); v2, F2 = simplificar(v, F, frac)
out = b'JXL1' + struct.pack('<III', len(v2), F2.size, len(tex)) + v2.astype('<f4').tobytes() + F2.astype('<u4').tobytes() + tex
open(sal, 'wb').write(out); print(sal.split('/')[-1], len(F), '→', len(F2), 'triángulos', len(out), 'bytes')
