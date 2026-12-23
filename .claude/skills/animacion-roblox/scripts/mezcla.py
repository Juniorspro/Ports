"""Une las poses clave en una sola línea de tiempo: mundo fijo, cámara que se mueve y muñecos interpolados.
mezcla.py claves.npz carpeta_piso salida.npz  → claves por muñeco en el mundo y cámara de cada cuadro
Uso como módulo: M = Mezcla(...); M.cuadro(i) → parámetros de ajusta (relativos a la cámara) para comparar con el video."""
import sys, glob, math, numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.spatial.transform import Rotation as Ro
from ajusta import *
TOMAS = [0, 30, 50, 78, 94, 95, 144, 252, 253, 270, 271, 345, 352, 360, 378, 396, 418, 419]                # primer cuadro de cada toma
FIN = 540
def toma(i): return int(np.searchsorted(TOMAS, i, 'right')) - 1
def z2(t): return np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]])
class Mezcla:
    def __init__(s, claves, piso=None, extra=None):
        G = dict(np.load(claves)); G.update(dict(np.load(extra)) if extra else {}); s.G = {}
        for k, p in G.items():
            i = int(k.rstrip('vb')); d = s.G.setdefault(i, {}); d['cam'] = p[:7]
            for j, m in enumerate(k[len(str(i)):]): d[m] = p[NC + j * NP:NC + (j + 1) * NP]
        s.K = sorted(s.G); s.cam = {}                               # cámara (relativa) de cada cuadro
        for t, a in enumerate(TOMAS):
            b = (TOMAS + [FIN + 1])[t + 1]; k = [z for z in s.K if a <= z < b]
            if not k: continue
            v = np.stack([s.G[z]['cam'] for z in k])
            for i in range(a, b): s.cam[i] = np.array([np.interp(i, k, v[:, c]) for c in range(7)])
        r = {}                                                      # paso del piso entre i e i+1
        for f in sorted(glob.glob(piso + '/*.npz')) if piso else []: z = np.load(f); r.update({int(i): v for i, v in zip(z['i'], z['r'])})
        bueno = {i: v[:3] for i, v in r.items() if v[3] > .3 and v[4] < .97 and abs(v[0]) < .06 and np.abs(v[1:3]).max() < 1.1}; s.paso = {}
        for t, a in enumerate(TOMAS):
            b = (TOMAS + [FIN + 1])[t + 1]; q = [i for i in range(a, b - 1) if i in bueno]
            for i in range(a, b - 1): s.paso[i] = np.array([np.interp(i, q, [np.median([bueno[z][c] for z in q if abs(z - w) <= 3]) for w in q]) for c in range(3)]) if q else np.zeros(3)
        for i in range(271, 276): s.paso[i] = np.array([0, .02, .005])
        s.W = {}                                                    # (giro, x, y): de la cámara al mundo
        for t, a in enumerate(TOMAS):
            b = (TOMAS + [FIN + 1])[t + 1]; s.W[a] = (0., np.zeros(2))
            for i in range(a, b - 1): th, x = s.W[i]; g = s.paso[i]; n = th - g[0]; s.W[i + 1] = (n, x - z2(n) @ g[1:3])
        s.une(); s.curvas()
    def une(s):                                                     # cada toma arranca donde quedó el atacante
        ult = None
        for t, a in enumerate(TOMAS):
            b = (TOMAS + [FIN + 1])[t + 1]; k = [z for z in s.K if a <= z < b and 'b' in s.G[z]] or [z for z in s.K if a <= z < b]
            if not k: continue
            p = lambda z: s.al_mundo(z, s.G[z].get('b', s.G[z].get('v')))[3:5]
            if ult is not None:
                d = ult - p(k[0])
                for i in range(a, b): s.W[i] = (s.W[i][0], s.W[i][1] + d)
            ult = p(k[-1])
    def al_mundo(s, i, q):
        th, x = s.W[i]; q = q.copy(); q[:3] = log(rv(0., 0., th) @ rot(q[:3])); q[3:5] = z2(th) @ q[3:5] + x; return q
    def curvas(s):
        s.C = {}
        for m in 'vb':
            for t, a in enumerate(TOMAS):
                b = (TOMAS + [FIN + 1])[t + 1]; k = [z for z in s.K if a <= z < b and m in s.G[z]]
                if not k: continue
                V = np.stack([s.al_mundo(z, s.G[z][m]) for z in k]).reshape(len(k), 6, 6); Q = Ro.from_rotvec(V[:, :, :3].reshape(-1, 3)).as_quat().reshape(len(k), 6, 4)
                for z in range(1, len(k)): Q[z] *= np.where((Q[z] * Q[z - 1]).sum(-1, keepdims=True) < 0, -1, 1)
                D = np.concatenate([Q, V[:, :, 3:]], 2); s.C[m, t] = (k, D, PchipInterpolator(k, D, axis=0) if len(k) > 1 else None)
    def mundo(s, m, i):                                             # 6×(rotvec, pos) en el mundo, o None si no está en la toma
        c = s.C.get((m, toma(i)))
        if c is None: return None
        k, D, f = c; d = D[0] if f is None else f(min(max(i, k[0]), k[-1])); q = d[:, :4] / np.linalg.norm(d[:, :4], axis=1, keepdims=True); return np.concatenate([Ro.from_quat(q).as_rotvec(), d[:, 4:]], 1).ravel()
    def cuadro(s, i):
        P = [s.cam[i]]; th, x = s.W[i]; q = ''
        for m in 'vb':
            w = s.mundo(m, i)
            if w is not None: w = w.copy(); w[:3] = log(rv(0., 0., -th) @ rot(w[:3])); w[3:5] = z2(-th) @ (w[3:5] - x); P.append(w); q += m
        return np.concatenate(P), q
if __name__ == '__main__':                                          # mezcla.py claves.npz carpeta_piso carpeta_cuadros desde hasta  → costo de cada cuadro interpolado contra el video
    import cv2; from claves import fuego
    M = Mezcla(sys.argv[1], sys.argv[2], None); o = []
    for i in range(int(sys.argv[4]), int(sys.argv[5])):
        if i not in M.cam: continue
        p, q = M.cuadro(i); n = len(q); im = cv2.imread(f'{sys.argv[3]}/{i:04d}.png')[96:445, 2:799]
        if not n: continue
        a = Ajuste(n, 200, 88, (-.35, .45, .85)); c = a.costo(p, cv2.resize(im, (200, 88), interpolation=cv2.INTER_AREA).astype(np.float32), 1., fuego(im, 200, 88))[0]; o.append(f"{i}{'*' if i in M.K else ''}:{c:.0f}")
    print(' '.join(o))
