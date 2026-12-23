"""Mide cómo se mueve la cámara sobre el piso siguiendo las baldosas cuadro a cuadro.
piso.py claves.npz carpeta_cuadros salida.npz desde hasta  → por cuadro: giro, x, y acumulados desde el comienzo de cada toma"""
import sys, numpy as np, cv2, math
from ajusta import *
G = np.load(sys.argv[1]); K = sorted({int(k.rstrip('vb')) for k in G.files}); a, b = int(sys.argv[4]), int(sys.argv[5])
cam = {k: G[[z for z in G.files if z.rstrip('vb') == str(k)][0]][:7] for k in K}
def cam_en(i):
    j = min(max(np.searchsorted(K, i, 'right') - 1, 0), len(K) - 2); u = np.clip((i - K[j]) / (K[j + 1] - K[j]), 0, 1); return cam[K[j]] * (1 - u) + cam[K[j + 1]] * u
def caja(i, im):                                                    # tapa los muñecos (cajas proyectadas de las claves vecinas)
    M = np.full(im.shape[:2], 255, np.uint8)
    for k in [z for z in K if abs(z - i) <= 6] or [min(K, key=lambda z: abs(z - i))]:
        n = [z for z in G.files if z.rstrip('vb') == str(k)][0]; p = G[n]; la = uno(p, (len(p) - NC) // NP, 797, 349, np.array([-.35, .45, .85]), colores((len(p) - NC) // NP), False)[1]; M[cv2.dilate((la >= 0).astype(np.uint8), np.ones((41, 41))) > 0] = 0
    return M
def suelo(p, q):                                                    # píxeles → punto del piso relativo a la cámara
    f = 174.5 / math.tan(p[6] / 2); d = np.stack([(q[:, 0] - 398.5) / f, (174.5 - q[:, 1]) / f, -np.ones(len(q))], 1) @ rot(p[:3]).T; t = -p[5] / np.minimum(d[:, 2], -1e-3); return d[:, :2] * t[:, None], t * np.linalg.norm(d, axis=1)
def lee(i): return cv2.imread(f'{sys.argv[2]}/{i:04d}.png')[96:445, 2:799]
R = {}; ant = lee(a); ga = cv2.createCLAHE(6, (8, 8)).apply(cv2.cvtColor(ant, cv2.COLOR_BGR2GRAY)); rng = np.random.default_rng(0)
for i in range(a, b):
    sig = lee(i + 1); gs = cv2.createCLAHE(6, (8, 8)).apply(cv2.cvtColor(sig, cv2.COLOR_BGR2GRAY)); dif = float(np.abs(cv2.resize(ant, (80, 35), interpolation=3).astype(int) - cv2.resize(sig, (80, 35), interpolation=3)).mean())
    p, q = cam_en(i), cam_en(i + 1); f = 174.5 / math.tan(p[6] / 2); M = caja(i, ant); hz = 174.5 - f * math.tan(math.asin(np.clip(-rot(p[:3])[2, 2] * -1, -1, 1))) if False else 0
    y0 = int(np.clip(174.5 + f * math.tan(math.asin(rot(p[:3])[2, 2] * 1.)) + 8, 0, 340)); M[:y0] = 0; pt = cv2.goodFeaturesToTrack(ga, 250, .01, 7, mask=M); r = (0., 0., 0., 0, 99., dif)
    if pt is not None and len(pt) > 12:
        nx, st, _ = cv2.calcOpticalFlowPyrLK(ga, gs, pt, None, winSize=(25, 25), maxLevel=3); vu, s2, _ = cv2.calcOpticalFlowPyrLK(gs, ga, nx, None, winSize=(25, 25), maxLevel=3); ok = (st[:, 0] == 1) & (np.linalg.norm(vu - pt, axis=2)[:, 0] < .7); A, B = pt[ok, 0], nx[ok, 0]
        if len(A) > 10:
            P, da = suelo(p, A); Q, db = suelo(q, B); w = f / da; best = None
            def aj(I): c, d = P[I].mean(0), Q[I].mean(0); U, V = P[I] - c, Q[I] - d; t = math.atan2((U[:, 0] * V[:, 1] - U[:, 1] * V[:, 0]).sum(), (U * V).sum()); Rr = np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]); return t, Rr, d - Rr @ c
            for _ in range(400):
                I = rng.choice(len(P), 2, False); t, Rr, tr = aj(I); e = np.linalg.norm(P @ Rr.T + tr - Q, axis=1) * w * .6; n = (e < 1.2).sum()
                if abs(t) < .5 and (best is None or n > best[0]): best = (n, e < 1.2)
            if best and best[0] > 8: t, Rr, tr = aj(best[1]); e = np.linalg.norm(P @ Rr.T + tr - Q, axis=1) * w * .6; I = e < 1.5; t, Rr, tr = aj(I) if I.sum() > 5 else (t, Rr, tr); r = (t, tr[0], tr[1], int(I.sum()) / len(P), float(np.median(e[I])), dif)
    R[i] = r; ant, ga = sig, gs
np.savez(sys.argv[3], i=np.array(list(R)), r=np.array(list(R.values())))
for i, r in R.items(): print(i, '%.2f° %.2f %.2f ok%.2f e%.2f dif%.0f' % (math.degrees(r[0]), *r[1:]))
