"""Poses clave a partir de marcas a mano sobre el cuadro de referencia.
Archivo de texto, un bloque por cuadro:
  # 168 hor145 alto3.8 campo35 [rol0] [sol-.35,.45,.85]
  v t195,180,158,238 c217,167 bd190,192,193,267 pd… g80 cara70,-10,0 s:pd,pi,bd zbi-.5 e40
t = centro de arriba y de abajo del torso; c = centro de la cabeza; bd bi pd pi = hombro/cadera y punta; g = hacia dónde mira el torso
(0 = a cámara, 90 = a la derecha, −90 = a la izquierda, 180 = de espaldas); cara = lo mismo para la cabeza; s: = lo que apoya en el piso;
kbd kbi kc = cuántos studs más cerca de la cámara que el torso están brazo o cabeza;
p = centro del torso, u y f = hacia dónde apuntan su arriba y su frente vistos desde la cámara (derecha, arriba, hacia la cámara); cu cf = lo mismo para la cabeza.
En R6 el brazo se usa como antebrazo (codo → mano): bd/bi marcan codo y mano, y puede separarse del hombro, atravesar el cuerpo o girar sobre su eje (rbd rbi = giro en grados).
z.. = cuánto viene la punta hacia la cámara (−1…1); e = píxeles por stud si no hay nada apoyado."""
import sys, re
from ajusta import *
from scipy.optimize import least_squares
PZ = dict(t=0, c=1, bd=2, bi=3, pd=4, pi=5); K0 = 174.5

def lee(ruta):
    R = {}; k = None
    for l in open(ruta, encoding='utf8'):
        l = l.split('//')[0].split()
        if not l: continue
        if l[0] == '#': k = int(l[1]); R[k] = dict(cab={}); d = R[k]['cab']; l = l[2:]
        else: d = R[k][l[0]] = {}; l = l[1:]
        for w in l:
            if w.startswith('s:'): d['s'] = w[2:].split(','); continue
            m = re.match(r'(hor|alto|campo|rol|sol|cara|giro|cam|zt|zbd|zbi|zpd|zpi|pul|wg|rbd|rbi|rpd|rpi|kbd|kbi|kc|bd|bi|pd|pi|t|c|g|e|x|p|u|f|cu|cf)(-?[\d.,-]+)$', w); assert m, (k, w); v = [float(z) for z in m[2].split(',')]; d[m[1]] = v if len(v) > 1 else v[0]
    return R
def cam_de(c):
    return cam_px(c['hor'], c.get('alto', 4), c.get('campo', 35), c.get('rol', 0))
def resuelve(d, cam, previa=None):
    f = K0 / math.tan(cam[6] / 2); Rc = rot(cam[:3]); e = d.get('e')
    def base(u, v): u, v = Rc @ np.array(u, float), Rc @ np.array(v, float); u = u / np.linalg.norm(u); v = v - u * (u @ v); v /= np.linalg.norm(v); return np.stack([np.cross(u, v), -v, u], 1)
    if e is None:                                                   # profundidad por el pie más bajo
        z = [(d[k][3], d[k][2]) for k in d.get('s', []) if k in d and k != 't' and len(d[k]) == 4]
        if z: yb, xb = max(z); r = Rc @ np.array([(xb - 398.5) / f, (K0 - yb) / f, -1]); e = f / (cam[5] / max(-r[2], .02))
        else: e = math.hypot(d['t'][2] - d['t'][0], d['t'][3] - d['t'][1]) / 2
    if 'p' in d: R0 = base(d['u'], d['f']); px, py = d['p']
    else:
     (x0, y0, x1, y1) = d['t']; px, py = (x0 + x1) / 2, (y0 + y1) / 2; g = math.radians(d.get('g', 0)); up = Rc @ np.array([x0 - x1, y1 - y0, d.get('zt', 0) * -1 * math.hypot(x1 - x0, y1 - y0)]); up /= np.linalg.norm(up)
     fr = rv(0., 0., g) @ np.array([0, -1., 0]); fr = fr - up * (fr @ up); fr /= np.linalg.norm(fr) + 1e-9; R0 = np.stack([np.cross(-fr, up), -fr, up], 1)
    wg = d.get('wg', 2. if 'p' in d else 1.)
    p0 = np.concatenate([cam, np.zeros(NP)]); p0[NC:NC + 3] = log(R0); p0[NC + 3:NC + 6] = lugar(cam, px, py, e)
    M = [(0, np.zeros(3), px, py, 1.)] if 'p' in d else []
    for k, i in PZ.items():
        if k not in d: continue
        if k == 'c': M.append((1, np.zeros(3), d['c'][0], d['c'][1], 1.))
        else:
            for s, (x, y) in ((1, d[k][:2]), (-1, d[k][2:])): M.append((i, np.array([0, 0, s * MED[i][2]]), x, y, 1.))
    ca = d.get('cara'); ca = None if ca is None else E(*( (ca[1], ca[2], ca[0]) if isinstance(ca, list) and len(ca) == 3 else (ca[1], 0, ca[0]) if isinstance(ca, list) else (0, 0, ca))); Rca = None if ca is None else rot(ca)
    if 'cu' in d: Rca = base(d['cu'], d['cf'])
    if Rca is None and 'p' in d: Rca = R0
    zs = [(PZ[k], d.get('z' + k, 0)) for k in ('bd', 'bi', 'pd', 'pi') if k in d]; ap = [PZ[k] for k in d.get('s', [])]
    gi = [0] + [d.get(k, 0) for k in ('rbd', 'rbi', 'rpd', 'rpi')]
    esc = np.concatenate([[.5] * 3, [1.] * 3] + [np.array([.6] * 3 + [.3] * 3)] * 5)
    def res(q):
        p = p0.copy(); p[NC:] = suma(p0, np.concatenate([np.zeros(NC), q * esc]))[NC:]; B, C = arma(p, 1, MED, C0, C1); r = []
        for i, l, x, y, w in M: v = Rc.T @ (C[i] + B[i] @ l - cam[3:6]); z = max(-v[2], .1); r += [(398.5 + f * v[0] / z - x) * .12, (K0 - f * v[1] / z - y) * .12]
        r += list((B[0] - R0).ravel() * wg)
        if Rca is not None: r += list((B[1] - Rca).ravel() * 1.)
        for i, z in zs: r.append((B[i][:, 2] @ Rc[:, 2] + z) * .8)
        bajo = C[:, 2] - (np.abs(B[:, 2, :]) * MED).sum(1); r += list(np.minimum(0, bajo) * 8); r += [bajo[i] * 5 for i in ap]
        for j in range(5): a = p[NC + 6 + j * 6:NC + 12 + j * 6]; r += list(a[:2] * .06) + [(a[2] - math.radians(gi[j])) * (.12 if j == 0 else .5)] + list(a[3:6] * (5 if j == 0 else .7 if j < 3 else 1.1))
        r.append((-(Rc.T @ (C[0] - cam[3:6]))[2] * e / f - 1) * 8)
        for k, i in (('kc', 1), ('kbd', 2), ('kbi', 3)):              # cuántos studs más cerca de la cámara que el torso
            if k in d: r.append(((Rc.T @ (C[i] - C[0]))[2] - d[k]) * 1.5)
        if previa is not None: r += list((p[NC + 3:NC + 6] - previa[3:6]) * .3)
        return np.array(r)
    z = least_squares(res, np.zeros(NP), max_nfev=60, x_scale='jac'); p = suma(p0, np.concatenate([np.zeros(NC), z.x * esc])); n = len(M) * 2; return p[NC:], float(np.abs(z.fun[:n]).max() / .12)
def fuego(im, W, H):                                                # 0 donde hay efectos (azul fuerte, cian, blanco puro, negro): ahí no se mide
    im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(int); b, g, r = im[..., 0], im[..., 1], im[..., 2]; y = np.arange(H)[:, None] / H
    m = ((b - r > 80) & (y > .45)) | (b - r > 125) | (im.min(-1) > 222) | ((im.max(-1) < 42)) | ((g - r > 40) & (g - b > 25)); return 1 - cv2.dilate(m.astype(np.uint8), np.ones((3, 3))).astype(np.float32)
def pule(p, n, im, sol=(-.35, .45, .85), kp=6., W=200, H=88):       # acerca la pose a la imagen sin alejarse de las marcas
    a = Ajuste(n, W, H, sol); a.fijo[:NC] = True; o = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32); M = fuego(im, W, H); a.reposo = lambda q: np.zeros(1); q = p; s = np.array([.25] * 3 + [.12, .3, .12] + ([.05] * 3 + [.04] * 3) + ([.3, .3, .6] + [.25] * 3) * 4); a.sig = np.concatenate([[1.] * NC] + [s] * n)
    c0 = a.costo(p, o, 1., M)[0]
    for bl in (3., 1.5, .8): q, c = a.lm(q, o, bl, 6, prev=p, kp=kp, mask=M, esc=18.)
    return q, c0, a.costo(q, o, 1., M)[0]
def alambre(im, p, n, col=((60, 60, 255), (60, 255, 60))):          # dibuja las aristas de cada pieza encima del cuadro
    B, C = arma(p, n, MED, C0, C1); Rc = rot(p[:3]); f = K0 / math.tan(p[6] / 2)
    def pr(v): v = Rc.T @ (v - p[3:6]); return (398.5 + f * v[0] / -v[2], K0 - f * v[1] / -v[2]) if v[2] < -.05 else None
    for i in range(n * 6):
        h = MED[i % 6]; c = {0: (0, 200, 255), 1: (255, 0, 255), 2: (0, 0, 255), 3: (0, 255, 0), 4: (0, 120, 255), 5: (0, 255, 160)}[i % 6]
        for ax in range(3):
            for a in (-1, 1):
                for b in (-1, 1):
                    u = np.zeros(3); u[(ax + 1) % 3] = a; u[(ax + 2) % 3] = b; L = []
                    for s in (-1, 1): u[ax] = s; L.append(pr(C[i] + B[i] @ (u * h)))
                    if None not in L and max(map(abs, L[0] + L[1])) < 5000: cv2.line(im, *[tuple(int(z) for z in q) for q in L], c, 1, cv2.LINE_AA)
        fr = pr(C[i] + B[i] @ (np.array([0, -h[1], 0])))
        if fr and i % 6 < 2 and max(map(abs, fr)) < 5000: cv2.circle(im, tuple(int(z) for z in fr), 3, c, -1)
    return im
def todo(ruta, solo=None):
    R = lee(ruta); S = {}
    for k in sorted(R):
        if solo and k not in solo: continue
        c = cam_de(R[k]['cab']); P = [c]; er = []
        for m in 'vb':
            if m in R[k]: q, er1 = resuelve(R[k][m], c); P.append(q); er.append(round(er1, 1))
        S[k] = (np.concatenate(P), ''.join(m for m in 'vb' if m in R[k]), er, R[k]['cab'])
    return S
if __name__ == '__main__':                                          # claves.py marcas.txt carpeta_cuadros salida.jpg [cuadros…] [-p pulir] [-g poses.npz]
    import time; t = time.time(); G = {}; PULE = '-p' in sys.argv; R2 = {}; solo = [int(x) for x in sys.argv[4:] if x.isdigit()]; S = todo(sys.argv[1], solo); L = []
    for k, (p, q, er, cab) in S.items():
        o = cv2.imread(f'{sys.argv[2]}/{k:04d}.png')[96:445, 2:799]; n = len(q)
        PF = '-g' in sys.argv and sys.argv[sys.argv.index('-g') + 1]
        if PULE and cab.get('pul', 6): p, c0, c1 = pule(p, n, o, cab.get('sol', (-.35, .45, .85)), cab.get('pul', 6)); R2[k] = (round(c0), round(c1))
        r = uno(p, n, 797, 349, np.array([-.35, .45, .85]) / 1.03, colores(n))[0].clip(0, 255).astype(np.uint8); G[f'{k}{q}'] = p; w = alambre(o.copy(), p, n); cv2.putText(w, f'{k} err {er}', (300, 340), 0, .5, (0, 0, 255), 1); L.append(np.hstack([w, r]))
    if PULE: print('pulido', R2)
    if PF: np.savez(PF, **G)
    print(round(time.time() - t, 1), 's', {k: v[2] for k, v in S.items()}); cv2.imwrite(sys.argv[3], np.vstack(L), [cv2.IMWRITE_JPEG_QUALITY, 88])
