"""Simplifica un .bin de lobby_modelos.py (colapso de medias aristas con cuádricas). Los vértices repetidos en las costuras
de la textura (misma posición, otra UV) se mueven juntos: un vértice «geométrico» A se colapsa sobre B sólo si cada copia
de A tiene al lado una copia de B (así ninguna isla de UV se rompe ni se abre una rajadura). El borde real no se toca.
uso: python3 herramientas/simplificar.py <in.bin> <out.bin> <fracción>"""
import sys, struct, heapq
import numpy as np

def leer(b):
    nv, ni, nt = struct.unpack_from('<III', b, 4); o = 16
    v = np.frombuffer(b, '<f4', nv * 8, o).reshape(nv, 8).copy(); o += nv * 32
    ix = np.frombuffer(b, '<u4', ni, o).reshape(-1, 3).copy(); o += ni * 4
    return v, ix, b[o:o + nt]

def simplificar(v, F, frac):
    P = v[:, :3].astype(np.float64); nv = len(P)
    clave = {}; g = np.zeros(nv, int)
    for i in range(nv): g[i] = clave.setdefault(tuple(np.round(P[i], 5)), len(clave))
    ng = len(clave); copias = [[] for _ in range(ng)]
    for i in range(nv): copias[g[i]].append(i)
    Q = np.zeros((ng, 4, 4))
    for f in F:
        a, b, c = P[f[0]], P[f[1]], P[f[2]]; n = np.cross(b - a, c - a); l = np.linalg.norm(n)
        if l < 1e-12: continue
        n /= l; p = np.append(n, -n @ a); K = np.outer(p, p)
        for i in f: Q[g[i]] += K
    cuenta = {}
    for f in F:
        for a, b in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): k = (min(g[a], g[b]), max(g[a], g[b])); cuenta[k] = cuenta.get(k, 0) + 1
    fijo = np.zeros(ng, bool)
    for (a, b), n in cuenta.items():
        if n == 1: fijo[a] = fijo[b] = True
    F = [list(f) for f in F]; viva = [True] * len(F); caras = [set() for _ in range(nv)]
    for k, f in enumerate(F):
        for i in f: caras[i].add(k)
    vivo = np.ones(ng, bool); ver = np.zeros(ng, int)
    def vecinos(A): return {g[i] for a in copias[A] for k in caras[a] for i in F[k]} - {A}
    def plan(A, B):
        m = {}
        for a in copias[A]:
            if not caras[a]: continue
            bs = {i for k in caras[a] for i in F[k] if g[i] == B}
            if not bs: return None
            m[a] = min(bs)
        return m
    def costo(A, B): q = Q[A] + Q[B]; x = np.append(P[copias[B][0]], 1.0); return float(x @ q @ x)
    h = []
    def empujar(A):
        if fijo[A] or not vivo[A]: return
        mejor = None
        for B in vecinos(A):
            c = costo(A, B)
            if mejor is None or c < mejor[0]: mejor = (c, B)
        if mejor: heapq.heappush(h, (mejor[0], ver[A], A, mejor[1]))
    for A in range(ng): empujar(A)
    meta = int(len(F) * frac); quedan = len(F)
    while h and quedan > meta:
        c, vr, A, B = heapq.heappop(h)
        if vr != ver[A] or not vivo[A] or not vivo[B]: continue
        m = plan(A, B)
        if m is None: ver[A] += 1; continue
        ok = True
        for a, b in m.items():
            for k in caras[a]:
                f = F[k]
                if b in f: continue
                n0 = np.cross(P[f[1]] - P[f[0]], P[f[2]] - P[f[0]]); q = [b if i == a else i for i in f]; n1 = np.cross(P[q[1]] - P[q[0]], P[q[2]] - P[q[0]])
                l0, l1 = np.linalg.norm(n0), np.linalg.norm(n1)
                if l1 < 1e-12 or (l0 > 0 and n0 @ n1 / (l0 * l1) < 0.3): ok = False; break
            if not ok: break
        if not ok: ver[A] += 1; continue
        for a, b in m.items():
            for k in list(caras[a]):
                f = F[k]
                if b in f:
                    if viva[k]: viva[k] = False; quedan -= 1
                    for i in f: caras[i].discard(k)
                else: F[k] = [b if i == a else i for i in f]; caras[b].add(k)
            caras[a] = set()
        vivo[A] = False; Q[B] += Q[A]
        for X in vecinos(B) | {B}: ver[X] += 1; empujar(X)
    G = np.array([F[k] for k in range(len(F)) if viva[k]], np.uint32)
    usados = np.unique(G); nuevo = -np.ones(nv, np.int64); nuevo[usados] = np.arange(len(usados))
    return v[usados], nuevo[G].astype(np.uint32)

ent, sal, frac = sys.argv[1], sys.argv[2], float(sys.argv[3])
v, F, tex = leer(open(ent, 'rb').read()); v2, F2 = simplificar(v, F, frac)
out = b'JXL1' + struct.pack('<III', len(v2), F2.size, len(tex)) + v2.astype('<f4').tobytes() + F2.astype('<u4').tobytes() + tex
open(sal, 'wb').write(out); print(sal.split('/')[-1], len(F), '→', len(F2) // 3 if F2.ndim == 1 else len(F2), 'triángulos', len(out), 'bytes')
