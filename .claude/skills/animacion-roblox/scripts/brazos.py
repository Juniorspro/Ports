"""brazos.py claves.npz brazos.txt salida.npz : pone antebrazos y cabezas exactamente donde se marcan, sin tocar el resto del cuerpo.
Cada línea: cuadro personaje pieza codo_x,codo_y,mano_x,mano_y k<studs más cerca de la cámara que el torso> r<giro sobre su eje> [z-]
(z- = la mano se aleja de la cámara cuando el brazo se ve acortado; si no, viene hacia la cámara). La cabeza lleva sólo x,y (y k), igual que el torso t; d = distancia exacta a la cámara.
Con @x,y,dist e1 e2 (tomas pegadas) se da la esquina de arriba a la izquierda de la cara visible, su distancia y hacia dónde van el borde de arriba y el de la izquierda (derecha, arriba, hacia la cámara).
Entre dos marcas la pieza va derecho de una a la otra. «esc 1.2547» divide todos los píxeles; «— corte» separa tomas."""
import sys; from ajusta import *; from de_cerca import arma_abs, pon, punto, no, caja
PZ = dict(t=0, c=1, bd=2, bi=3, pd=4, pi=5)
def lee(ruta):
    T = [{}]; esc = 1.
    for l in open(ruta, encoding='utf8'):
        w = l.split('//')[0].split()
        if not w: continue
        if w[0] == 'esc': esc = float(w[1]); continue
        if w[0] == '—': T.append({}); continue
        if w[3][0] == '@': T[-1].setdefault((w[1], PZ[w[2]]), {})[int(w[0])] = np.concatenate([np.array(eval(w[3][1:]), float) / (esc, esc, 1), eval(w[4]), eval(w[5])]); continue
        d = dict(p=[float(v) / esc for v in w[3].split(',')], k=0., r=20., z=1.)
        for t in w[4:]: d[t[0]] = -1. if t == 'z-' else float(t[1:])
        T[-1].setdefault((w[1], PZ[w[2]]), {})[int(w[0])] = d
    return T
def ejes(d, f, d0):                                                 # → centro en píxeles, profundidad y dirección codo → mano vista desde la cámara
    if len(d['p']) == 2: return np.array(d['p']), d0 - d['k'], np.array([0, 0, 1.])
    x0, y0, x1, y1 = d['p']; q = np.array([x1 - x0, y0 - y1]); D = d.get('d') or d0 - d['k']; s = f / D; L = np.hypot(*q)
    if L > 2 * s: D = 2 * f / L; s = f / D
    q = q / s / 2; return np.array([(x0 + x1) / 2, (y0 + y1) / 2]), D - d0, np.array([*q, d['z'] * math.sqrt(max(0, 1 - q @ q))])
def aplica(G, T):
    for toma in T:
        for (quien, i), M in toma.items():
            fs = sorted(M)
            for k in list(G):
                n = int(k.rstrip('vb')); m = k[len(str(n)):].find(quien)
                if m < 0 or not fs[0] <= n <= fs[-1]: continue
                p = G[k]; a = max(x for x in fs if x <= n); b = min(x for x in fs if x >= n); u = 0 if a == b else (n - a) / (b - a)
                if isinstance(M[a], np.ndarray): h = M[a] * (1 - u) + M[b] * u; caja(p, m, i, *h[:3], h[3:6], h[6:], (2, 1, 1), (1, 1)); continue
                f = 174.5 / math.tan(p[6] / 2); Rc = rot(p[:3]); t = arma_abs(p, m)[0][1]; d0 = -(Rc.T @ (t - p[3:6]))[2]
                A, B = ejes(M[a], f, d0), ejes(M[b], f, d0); pesa = lambda x, y: x * (1 - u) + y * u
                if i < 2: h = arma_abs(p, m)[i]; e = pesa(np.array(M[a]['p']), np.array(M[b]['p'])); pon(p, m, i, h[0], punto(p, *e, d0 - pesa(M[a]['k'], M[b]['k']))); continue
                c = pesa(A[0], B[0]); D = d0 + pesa(A[1], B[1]); v = pesa(A[2], B[2]) + np.array([0, 0, 1e-3]); v = no(v); g = math.radians(pesa(M[a]['r'], M[b]['r'])); z = -v; ref = np.array([0, 0, 1.]) if abs(v[2]) < .93 else no(np.array([0, 1., .0])); e3 = no(ref - z * (ref @ z)); e1 = np.cross(z, e3) * -1
                y = -(e3 * math.cos(g) + e1 * math.sin(g)); x = np.cross(y, z); pon(p, m, i, Rc @ np.stack([x, y, z], 1), punto(p, *c, D))
    return G
if __name__ == '__main__': G = dict(np.load(sys.argv[1])); np.savez(sys.argv[3], **aplica(G, lee(sys.argv[2]))); print(len(G))
