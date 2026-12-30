"""semis.py [estilos] : animaciones/guiones/semis/<estilo>.txt (guion corto, en coordenadas del personaje: derecha frente alto) → semis/<estilo>.txt (guion entero, el mismo formato que las ultis)
  fin 70 · color naranja · @ … (pasa igual, con lugares r,f,u o pieza dr df du)
  A usa bx.bx3 3-9 en 14 av .5 [alto .3] [espejo] [giro 360]     copia un golpe ya hecho: cuadros a-b, desde cuándo, cuánto más adelante
  A 30 i | t … | d …                                             pose escrita a mano (torso derecha frente alto giro inclina ladea; D/I pies en el piso)
  R 0 s para 3.4 [der] [alto] [amp]                               pose del rival por nombre
  R gira 30 60 0 900 3.4 2.4                                      el rival da vueltas agarrado de los pies: desde, hasta, giro, giro, radio, alto
  G 5 A2 3 cab_d * [der] [alto]                                   golpe que toca: cuadro, miembro, fuerza 1 a 5, reacción, distancia (* = justo donde llega el miembro)
  C 0 s | r f u | r f u | fov giro                                cámara
  S 12 trueno 1 [tono]                                            sonido aparte de los que se ponen solos"""
import sys, os, re; AQ = os.path.dirname(os.path.abspath(__file__)); EJ = os.path.join(AQ, '..', '..', 'animaciones', 'guiones'); os.makedirs(EJ + '/semis_enteros', exist_ok=True); sys.path.insert(0, AQ)
import numpy as np, golpes as GO
g = lambda x: f'{x:.3f}'.rstrip('0').rstrip('.') or '0'
# reacción: giro inclina ladea alto | cabeza | brazo d | brazo i | pierna D | pierna I
P = dict(
 para=(0, 10, 4, 2.72, (0, 6, 0), 'd 142 -14 25 0 .7 -.36', 'i 132 -10 -30 0 .92 -.36', 'D .54 -.66 0', 'I .44 .8 0'),
 tira=(42, 16, 10, 2.70, (-36, 2, 0), 'd> 180 4 160 .2 .9 .2', 'i 120 0 -40 0 .7 -.3', 'D .5 .9 0', 'I .44 -.8 0'),
 cab_d=(-46, -10, -20, 2.80, (-48, -16, -18), 'd 44 46 50 .25 .2 0', 'i 70 40 -50 .25 .3 0', 'D .5 -.8 0', 'I .44 .5 0'),
 cab_i=(46, -10, 20, 2.80, (48, -16, 18), 'd 70 40 50 .25 .3 0', 'i 44 46 -50 .25 .2 0', 'D .5 -.5 0', 'I .44 .8 0'),
 atras=(6, -30, 5, 2.86, (4, -46, 6), 'd 96 44 60 .3 .3 .1', 'i 84 48 -50 .3 .3 .1', 'D .5 -.9 0', 'I .44 .4 0'),
 panza=(6, 48, 4, 2.86, (0, 34, 0), 'd 78 22 60 .2 .4 0', 'i 88 18 -50 .2 .4 0', 'D .5 -.5 0', 'I .44 .3 0'),
 cost_d=(-30, 22, -34, 2.62, (-10, 10, 30), 'd 60 30 50 .2 .2 0', 'i 24 8 -40 0 .3 -.2', 'D .6 -.7 0', 'I .44 .4 0'),
 cost_i=(30, 22, 34, 2.62, (10, 10, -30), 'd 24 8 40 0 .3 -.2', 'i 60 30 -50 .2 .2 0', 'D .5 -.4 0', 'I .54 .7 0'),
 dobla=(4, 30, 6, 2.30, (0, 26, 6), 'd 34 18 40 .15 .2 0', 'i 22 16 -40 .12 .1 0', 'D .5 -.7 0 0 0 .6 0', 'I .44 .6 0 0 0 .5 0'),
 agarra=(0, 40, 0, 2.60, (0, 30, 0), 'd 110 20 50 .2 .5 0', 'i 116 18 -50 .2 .5 0', 'D .5 -.9 0', 'I .44 -.3 0'),
 alza=(0, -38, 8, 4.6, (2, -50, 6), 'd 30 56 60 .3 .1 0', 'i 22 60 -60 .3 .1 0', 'D^ 24 10', 'I^ 40 12'),
 aire_d=(-60, -56, -40, 5.0, (-40, -20, -14), 'd 110 66 70 .4 .1 .1', 'i 60 74 -80 .4 .1 .1', 'D^ 60 14', 'I^ 20 18'),
 aire_i=(60, -56, 40, 5.0, (40, -20, 14), 'd 60 74 70 .4 .1 .1', 'i 110 66 -80 .4 .1 .1', 'D^ 20 14', 'I^ 60 18'),
 aire_p=(4, 52, 6, 5.0, (0, 40, 0), 'd 92 26 60 .2 .3 0', 'i 100 24 -60 .2 .3 0', 'D^ 62 10', 'I^ 74 12'),
 vuela=(8, -78, 10, 3.2, (0, 24, 4), 'd 120 40 60 .4 .2 .2', 'i 104 52 -60 .4 .2 .2', 'D^ 56 12', 'I^ 34 16'),
 cae=(4, -96, 0, 1.0, (0, 30, 0), 'd 150 50 60 .3 .3 0', 'i 140 56 -60 .3 .3 0', 'D^ 70 12', 'I^ 90 10'),
 boca=(0, 92, 6, .9, (0, -40, 0), 'd 150 40 50 .3 .2 .2', 'i 130 50 -50 .3 .2 .2', 'D^ -20 12', 'I^ -44 14'))
MASA = dict(cab=1.55, atras=1.45, alza=1.2, aire=.6)                 # a qué altura del cuerpo pega cada reacción
def pose(n, f, cu, fwd, der=0, alto=None, amp=1., rel=(), nota='', suma=0, clava=False):
    y, p, r, z, h, d, i, D, I = P[n]; b = P['para']; m = lambda a, c: c + (a - c) * amp; ex = '!' if clava else ''
    def bra(x, q):
        k, *v = x.split(); k0, *v0 = q.split()
        if '>' in k or '^' in k: return x
        n_ = max(len(v), len(v0)); a = [float(t) for t in v] + [0.] * (n_ - len(v)); c = [float(t) for t in v0] + [0.] * (n_ - len(v0)); return k + ' ' + ' '.join(g(m(t, u)) for t, u in zip(a, c))
    z = alto if alto is not None else m(z, b[3]); air = '^' in D
    return f"{f} R {cu} | t{ex} {g(-der)} {g(-fwd)} {g(z)} {g(180 + suma + m(y, 0))} {g(m(p, b[1]))} {g(m(r, b[2]))} | h {' '.join(g(m(a, c)) for a, c in zip(h, b[4]))} | {bra(d, b[5])} | {bra(i, b[6])} | {D if air else bra(D, b[7])} | {I if air else bra(I, b[8])}"
def espejo(l):
    o = [l.split('|')[0]]
    for c in l.split('|')[1:]:
        a = c.split(); m = a[0]; v = [float(x) for x in a[1:]]
        if m[0] in 'th': [v.__setitem__(j, -v[j]) for j in ((0, 3, 5) if m[0] == 't' else (0, 2)) if j < len(v)]
        elif m[0] in 'DI' and '^' not in m: [v.__setitem__(j, -v[j]) for j in (0, 3) if j < len(v)]
        else: [v.__setitem__(j, -v[j]) for j in ((0, 2) if '>' in m else (2,)) if j < len(v)]
        if m[0] in 'diDI': m = dict(d='i', i='d', D='I', I='D')[m[0]] + m[1:]
        o.append(f" {m} {' '.join(map(g, v))} ")
    return '|'.join(o)
def corre(l, f, av, alto, gi, der=0):
    p = l.split('|'); c = p[0].split(); o = [f"{f} {c[1] if len(c) > 1 else 's'} "]
    for x in p[1:]:
        a = x.split(); m = a[0]
        if m[0] == 't' or m[0] in 'DI' and '^' not in m:
            a[1] = g(float(a[1]) + der); a[2] = g(float(a[2]) + av)
            if m[0] == 't': a[3] = g(float(a[3]) + alto)
            if len(a) > 4: a[4] = g(float(a[4]) + gi)
        elif '>' in m: pass
        o.append(' ' + ' '.join(a) + ' ')
    return '|'.join(o)
def lug(w):                                                         # lugares: r,f,u → −r,−f,u ; pieza dr df du → pieza −dr −df du
    o = []; j = 0
    while j < len(w):
        if re.fullmatch(r'-?[\d.]+,-?[\d.]+,-?[\d.]+', w[j]): r, f, u = map(float, w[j].split(',')); o.append(f'{g(-r)},{g(-f)},{g(u)}')
        elif re.fullmatch(r'[AR][0-5]', w[j]) and o and o[-1] in ('en', 'mira'): o += [w[j], g(-float(w[j + 1])), g(-float(w[j + 2])), w[j + 3]]; j += 3
        else: o.append(w[j])
        j += 1
    return o
def arma(k):
    A, R, G, C, S, X = [], [], [], [], [], []; le = 1.; fin = 60; col = 'azul'; tit = ''
    for l in open(f'{EJ}/semis/{k}.txt', encoding='utf8'):
        if l.startswith('# SEMI'): tit = l.strip()
        l = l.split('#')[0].strip(); w = l.split()
        if not w: continue
        if w[0] == 'fin': fin = int(w[1])
        elif w[0] == 'color': col = w[1]
        elif w[0] == 'lejos': le = float(w[1])                      # aleja todas las cámaras de costado sin tocar la lente
        elif w[0] == '@': X.append(' '.join(lug(w)))
        elif w[0] == 'A' and w[1] == 'usa':
            e, n = w[2].split('.'); a, b = map(int, w[3].split('-')); op = lambda q, d: float(w[w.index(q) + 1]) if q in w else d; en = int(op('en', 0)); gi = op('giro', 0); G_ = next(x for x in GO.lee_golpes(e) if x['n'] == n)
            for f, c, r in G_['t']:
                if a <= f <= b: q = f'{f} {c} |{r}'; q = espejo(q) if 'espejo' in w else q; A.append(corre(q, en + f - a, op('av', 0), op('alto', 0), gi, op('der', 0)))
        elif w[0] == 'A': A.append(l[1:].strip())
        elif w[0] == 'R' and w[1] == 'gira': R.append(('gira', *map(float, w[2:8])))
        elif w[0] == 'R': v = [float(x) for x in w[4:]]; R.append((int(w[1]), w[2], w[3], *v))
        elif w[0] == 'G': G.append((int(w[1]), w[2], int(w[3]), w[4], w[5], *w[6:]))
        elif w[0] == 'C': C.append(l[1:].strip())
        elif w[0] == 'S': S.append((int(w[1]), w[2], float(w[3]), float(w[4]) if len(w) > 4 else 1.))
    A.sort(key=lambda x: int(x.split()[0])); pa = [x for x in A if int(x.split()[0]) > fin]; A = [x for x in A if int(x.split()[0]) <= fin] + ([f'{fin} s |' + pa[0].split('|', 1)[1]] if pa and not any(int(x.split()[0]) == fin for x in A) else [])     # lo que pasa del final se junta en el último cuadro
    q = sorted((x for x in R if x[0] != 'gira'), key=lambda x: x[0]); de = [x for x in q if x[0] > fin]; an = [x for x in q if x[0] <= fin]
    if de: a, b = an[-1], de[0]; u = (fin - a[0]) / (b[0] - a[0]); R = [x for x in R if x[0] == 'gira' or x[0] <= fin] + [(fin, 's', b[2], a[3] + (b[3] - a[3]) * u, *b[4:])] * (a[0] < fin)
    A = [GO.neg('%s A %s' % (x.split('|')[0].split()[0], x.split('|')[0].split()[1] if len(x.split('|')[0].split()) > 1 else 's') + ' |' + x.split('|', 1)[1]) for x in A]
    hs = {x[0] for x in G}; A = [re.sub(r'\| *t ', '| t! ', x) if int(x.split()[0]) in hs else x for x in A]; A = [f'0 A s | {GO.guardia(k)}'] + A
    W, _ = GO.cocina('\n'.join(A), fin, cortes=(), solt=.7); punta = lambda i, f: W[f, i, :3] + W[f, i, 3:].reshape(3, 3) @ np.array([0, 0, -1. if i > 1 else 0.])
    L = []; G.sort(); inf = []; su = 0; pos = next((x[3] for x in R if x[0] == 0), 3.4); ya = {x[0] for x in R if x[0] != 'gira'}
    for j, q in enumerate(G):
        f, mi, fz, n, fw = q[:5]; der = float(q[5]) if len(q) > 5 and q[5] != '-' else 0.; al = q[6] if len(q) > 6 else '-'; t = punta(int(mi[1]), f); base = n.split('_')[0]; dz = next((v for c, v in MASA.items() if n.startswith(c)), 0.); z = P[n][3]
        if al == '*': z = t[2] - dz * .8
        elif al != '-': z = float(al)
        F = -t[1] + (.72 if dz > 1 else .92) if fw[0] == '*' else float(fw); F += float(fw[1:] or 0) if fw[0] == '*' else 0; sg = G[j + 1][0] if j + 1 < len(G) else 999; d2 = min(2, max(1, sg - f - 1)); amp = 1. + .12 * (fz - 2)
        air = z > 3.6 or n in ('vuela', 'cae', 'boca', 'aire_p', 'aire_d', 'aire_i'); zc = z if air or al != '-' else P['para'][3] * .5 + z * .5; L.append(pose(n, f, 'O', F, der, zc, .5 if not air else .8, clava=True))
        em = {1: .10, 2: .18, 3: .35, 4: .6, 5: 1.6}[fz]
        if f + d2 not in ya: L.append(pose(n, f + d2, 's' if sg - f > 5 else 'i', F + em, der, z + (.25 if air and n not in ('cae', 'boca') else 0), amp))
        inf.append((f, n, round(float(-t[1]), 2), round(float(t[2]), 2), 'rival a', round(F, 2), 'alto', round(z, 2)))
        if fz <= 2: X.append(f'@ fx toque {f} {mi} {1.8 + .5 * fz:.1f} 6')
        else: X += [f'@ fx golpe {f} {mi} {[2.6, 4.2, 6.4][fz - 3]} 6', f'@ fx luz {f} {g(t[0])},{g(t[1])},{g(t[2] + .8)} {[90, 220, 520][fz - 3]} 255 225 200 {[5, 7, 10][fz - 3]}']
        X.append(f'@ fx estela {mi} {max(0, f - 3 - (fz > 2))} {f + (1 if fz < 3 else 2)} {.26 + .09 * fz:.2f} {4 if fz < 3 else 6}'); S += [(max(0, f - 3), 'aire', .4 + .14 * fz, 1.15 - .07 * fz), (f, 'golpe', .5 + .2 * fz, 1.14 - .07 * fz)]
    for x in R:
        if x[0] == 'gira':
            _, a, b, y0, y1, ra, z = x; a, b = int(a), int(b)
            for f in range(a, b + 1, 2):
                q = W[f, 0]; u = (f - a) / (b - a); y = y0 + (y1 - y0) * u; s = np.radians(y); L.append(f"{f} R l | t{'!' if f in (a, b) else ''} {g(q[0] + np.sin(s) * ra)} {g(q[1] - np.cos(s) * ra)} {g(z + .5 * np.sin(u * 9))} {g(180 + y)} -84 {g(8 * np.sin(u * 12))} | h 0 20 {g(14 * np.sin(u * 9))} | d 168 {g(40 + 14 * np.sin(u * 14))} 60 .3 .1 .3 | i 160 {g(46 + 14 * np.cos(u * 13))} -60 .3 .1 .3 | D^ 4 6 | I^ 8 6")
        else: f, cu, n, fw, *re_ = x; L.append(pose(n, f, cu, fw, re_[0] if re_ else 0, re_[1] if len(re_) > 1 and re_[1] else None, re_[2] if len(re_) > 2 else 1.))
    L.sort(key=lambda x: int(x.split()[0])); CC = []
    for c in C:
        a, p, q, z = [x.split() for x in c.split('|')]; p = [g(float(v) + (float(u) - float(v)) * (1 if int(a[0]) >= G[-1][0] else le if j < 2 else 1 + (le - 1) * .4)) for j, (u, v) in enumerate(zip(p, q))]; p[2] = g(max(.35, float(p[2]))); CC.append(f"{a[0]} C {a[1] if len(a) > 1 else 's'} | p {g(-float(p[0]))} {g(-float(p[1]))} {p[2]} | q {g(-float(q[0]))} {g(-float(q[1]))} {q[2]} | f {z[0]} | r {z[1] if len(z) > 1 else 0}")
    cg = [f'{f}:{ {3: 2, 4: 3, 5: 4}[z]}' for f, _, z, *_ in G if z > 2]; sa = ' '.join(f'{f}:{[.18, .3, .6, 1.0, 1.7][z - 1]}' for f, _, z, *_ in G); D = {}
    for f, mi, z, *_ in G:
        if z >= 4 and mi[1] in '2345': D.setdefault(mi, []).append(f"{f - 5}:1,1 {f - 2}:1.2,1.5 {f}:{1.4 + .15 * z:.2f},{1.3 + .16 * z:.2f} {f + 3}:1.3,1.2 {f + 7}:1,1")
    T = [tit or f'# SEMI {k}', f"# contactos: {' '.join(str(x[0]) for x in G)}", f"# congela {','.join(cg)}" if cg else '#', f'@ fin {fin}', '@ tamano 960 540', '@ ambiente 0:dia', f'@ color {col}', '@ pulso .4', '@ exagera A 1.5', '@ exagera R 1.2', '@ desgarre A R fuerza 1.6 desde .9', f'@ sacudon {sa}', *(f'@ deforma {m} ' + ' '.join(v) for m, v in D.items()), '@ muneco A Heroe soltura .7', '@ muneco R Rival soltura .8', *X, '# cámara', *CC, '# A', *A, '# R', *L]
    open(f'{EJ}/semis_enteros/{k}.txt', 'w', encoding='utf8').write('\n'.join(T) + '\n'); open(f'{EJ}/semis_enteros/{k}.sonido.txt', 'w', encoding='utf8').write('\n'.join(f'{f} {n} {v:.2f} 0 0 0 {t:.2f}' for f, n, v, t in sorted(S)) + '\n'); return inf
def hoja(k, n=5, cada=3):                                            # revisión rápida con la cámara del guion
    import cv2, guion as GU; h = GU.abre(f'{EJ}/semis_enteros/{k}.txt'); I = []; w = {l: np.array([[np.r_[np.asarray(h.W[l, i, f][1]), np.asarray(h.W[l, i, f][0]).ravel()] for i in range(6)] for f in range(h.fin + 1)]) for l in 'AR'}
    for f in range(0, h.fin + 1, cada):
        im = np.full((203, 360, 3), (54, 50, 48), np.uint8); p, M, fo = h.CAM[f][:3]; M = np.array(M); p = np.array(p); z = -M[:, 2]; fov = 2 * np.degrees(np.arctan(360 / fo)); x = np.cross(z, (0, 0, 1)); x /= np.linalg.norm(x); y = np.cross(x, z); ro = np.degrees(np.arctan2(M[:, 0] @ y, M[:, 0] @ x))
        try: GO.pinta(im, [(w['A'][f], None), (w['R'][f], (96, 96, 214))], p, p + z, fov, ro)
        except Exception as e: cv2.putText(im, str(e)[:30], (5, 100), 0, .4, (0, 0, 255), 1)
        cv2.putText(im, f'{f}  {fov:.0f}', (6, 16), 0, .45, (255, 255, 255), 1); I.append(im)
    while len(I) % n: I.append(np.zeros_like(I[0]))
    cv2.imwrite(f'{AQ}/tmp/s_{k}.jpg', np.vstack([np.hstack(I[j:j + n]) for j in range(0, len(I), n)]), [1, 82])
if __name__ == '__main__':
    for k in [x for x in sys.argv[1:] if x[0] != '-']:
        for x in arma(k): print(k, *x)
        hoja(k)
