"""movidas.py [hoja NOMBRES | todo] : cocina los guiones de animaciones/guiones/juego/*.txt (heroe, gente, autos; otra carpeta con MOVS=…) y las marchas calculadas → poses R6 por cuadro (MOVS_SAL/sal.pkl) y R6W*.luau
«= nombre fin [ciclo] [medio] [lento N] [solt X]»: ciclo = se escriben tres vueltas y queda la del medio (cierra sola con los resortes andando); medio = la segunda mitad es la primera en espejo; lento = se cocina N veces más despacio (poses que maneja el juego, sin arrastre)."""
import sys, os, re, pickle, math; AC = os.path.dirname(os.path.abspath(__file__)); AQ = os.path.dirname(AC); MO = os.environ.get('MOVS', AC + '/../../animaciones/guiones/juego'); SA = os.environ.get('MOVS_SAL', AC); os.environ.setdefault('JUEGO_SRC', SA); sys.path[:0] = [AQ, AQ + '/al_juego', AC]
import numpy as np, golpes as G
num = lambda v: ' '.join(f'{x:.3f}'.rstrip('0').rstrip('.') for x in v)
ESP = dict(d='i', i='d', D='I', I='D')
def espejo(r):                                                      # una línea vista en el espejo
    o = []
    for c in r.split('|'):
        a = c.split()
        if not a: continue
        m, v = a[0], [float(x) for x in a[1:]]; k = m[0]
        if k == 't': v[0] *= -1; v[3] *= -1; v[5] *= -1
        elif k == 'h': v[0] *= -1; v[2] *= -1
        elif k in 'DI' and '^' not in m: v[0] *= -1; v[3] *= -1
        elif '@' in m: v[0] *= -1; v[3] *= -1
        elif len(v) > 2: v[2] *= -1
        o.append(ESP.get(k, k) + m[1:] + ' ' + num(v))
    return ' | '.join(o)
def ne(l):                                                          # las manos «@» también van en coordenadas del personaje
    P = l.split('|'); o = [P[0]]
    for c in P[1:]:
        a = c.split()
        if a[0][0] in 'di' and '@' in a[0]:
            for i in (1, 2, 4, 5): a[i] = str(-float(a[i]))
        o.append(' ' + ' '.join(a) + ' ')
    return G.neg('|'.join(o))
def lee(f):
    L = []
    for l in open(f, encoding='utf8'):
        l = l.split('#')[0].strip()
        if not l: continue
        if l[0] == '=': a = l[1:].split(); g = lambda k, d: float(a[a.index(k) + 1]) if k in a else d; L.append(dict(n=a[0], fin=int(a[1]), ciclo='ciclo' in a, medio='medio' in a, lento=int(g('lento', 1)), solt=g('solt', 0 if 'ciclo' in a else .35), t=[])); continue
        a = l.split('|', 1); q = a[0].split(); L[-1]['t'].append((int(q[0]), q[1] if len(q) > 1 else 's', a[1]))
    return L
def cocina(g):
    T, n, k = g['t'], g['fin'], g['lento']
    if g['medio']: T = T + [(f + n // 2, c, espejo(r)) for f, c, r in T]
    if g['ciclo']: T = [(f + j * n, c, r) for j in range(3) for f, c, r in T] + [(3 * n, T[0][1], T[0][2])]
    W, m = G.cocina('\n'.join(ne(f'{f * k} A {c} | {r}') for f, c, r in T), (3 * n if g['ciclo'] else n) * k, solt=g['solt']); return W[n:2 * n] if g['ciclo'] else W[::4] if g['n'] == 'x_maneja' else W[::k]
def marcha(n, L, rumbo=0, z=2.8, bote=.07, yt=0, osc=8, incl=4, lad=3, sep=.34, ap=.56, alza=.45, corr=(0, 0), tl=0, tx=0, br=24, bp=(8, 4), ab=(12, 15), bf=(.05, .05), bu=(-.05, 0), ru=(20, -24), hy=0, hp=2, pie=None, desf=.12):
    """un ciclo de caminar o correr para cualquier rumbo (0 adelante, 90 derecha, 180 atrás): L = studs que avanza por vuelta; el pie que apoya va exacto a esa velocidad, así que no patina"""
    u = (math.sin(math.radians(rumbo)), math.cos(math.radians(rumbo))); p = (u[1], -u[0]); T = []; Le = L * ap; pie = yt * .9 if pie is None else pie; W = 2 * math.pi
    for f in range(n):
        h = f / n; F = {}
        for k, o in (('D', 0.), ('I', .5)):
            q = (h + o) % 1; sg = 1 if k == 'D' else -1
            if q < ap: s, al = Le * (.5 - q / ap), 0.
            else: x = (q - ap) / (1 - ap); s, al = Le * (-.5 + x * x * (3 - 2 * x)), alza * math.sin(math.pi * x) ** .8
            F[k] = (u[0] * s + p[0] * sg * sep + corr[0], u[1] * s + p[1] * sg * sep + corr[1], al, pie)
        w = W * (h - desf); a = math.cos(w)
        T.append((f, 'l', f't {num((tx + .05 * math.sin(W * h) * p[0], .05 * math.sin(W * h) * p[1], z + bote * math.cos(2 * W * (h - .30 * ap)), yt + osc * math.cos(W * (h - .04)), incl + 2 * math.sin(2 * W * h), tl - lad * math.sin(W * (h - .1))))} | h {num((hy - yt - osc * .8 * math.cos(W * (h - .1)), hp, -tl * .6 + lad * .7 * math.sin(W * (h - .2))))} | d {num((bp[0] - br * a, ab[0] + 5 * math.sin(w), ru[0] + 16 * a, .08, bf[0] - .10 * a, bu[0]))} | i {num((bp[1] + br * 1.12 * math.cos(w - .35), ab[1] - 6 * math.sin(w - .3), ru[1] + 14 * a, .08, bf[1] + .12 * a, bu[1]))} | D {num(F["D"])} | I {num(F["I"])}'))
    return dict(n='', fin=n, ciclo=True, medio=False, lento=1, solt=0, t=T)
# nombre: (vuelta en cuadros, studs que avanza, resto). El juego lee «studs por vuelta» de M.CIC en Paso6
MAR = dict(
  m_costado=dict(n=24, L=3.6, rumbo=90, yt=-46, hy=0, z=2.86, osc=6, incl=6, ap=.60, br=12, bp=(62, 74), ab=(10, 14), bf=(.35, .4), bu=(-.25, -.2), ru=(40, -40), hp=4),
  m_costado_c=dict(n=16, L=7.4, rumbo=90, yt=-58, hy=0, z=2.74, bote=.13, osc=10, incl=16, ap=.38, alza=.8, br=34, bp=(40, 46), ab=(16, 20), bf=(.3, .3), bu=(-.15, -.1), ru=(40, -40), hp=0),
  m_atras=dict(n=28, L=3.4, rumbo=180, yt=-14, z=2.86, osc=7, incl=3, ap=.62, br=13, bp=(58, 72), ab=(10, 14), bf=(.35, .4), bu=(-.25, -.2), ru=(40, -40), hp=5),
  m_atras_c=dict(n=17, L=6.6, rumbo=180, yt=-18, z=2.72, bote=.12, osc=12, incl=10, ap=.40, alza=.7, br=30, bp=(38, 44), ab=(18, 22), bf=(.25, .25), bu=(-.1, -.1), ru=(34, -34), hp=2),
  m_agacha_c=dict(n=24, L=4.4, z=2.12, bote=.07, osc=11, incl=36, lad=5, ap=.60, alza=.35, sep=.32, br=26, bp=(48, 44), ab=(14, 18), bf=(.2, .2), bu=(-.25, -.2), ru=(34, -34), hp=-28),
  m_equil=dict(n=30, L=2.7, z=2.84, bote=.05, osc=6, incl=2, lad=9, sep=.05, ap=.62, alza=.55, br=10, bp=(4, 8), ab=(74, 80), bf=(0, 0), bu=(.05, .1), ru=(10, -16), hp=16),
  l_camina=dict(n=22, L=3.1, z=2.78, bote=.08, yt=-20, osc=10, incl=13, lad=6, ap=.58, alza=.4, br=12, bp=(104, 88), ab=(4, 8), bf=(.45, .6), bu=(-.42, -.38), ru=(40, -44), hy=0, hp=2, pie=-12),
  m_estrecho=dict(n=20, L=3.0, rumbo=90, yt=0, z=2.88, bote=.07, osc=6, incl=-3, lad=5, sep=.30, ap=.58, alza=.35, br=14, bp=(62, 84), ab=(32, 36), bf=(-.35, -.45), bu=(.05, .15), ru=(20, -26), hy=-52, hp=6),
  m_pared=dict(n=15, L=8.8, z=2.86, bote=.10, osc=12, yt=8, incl=22, tl=24, tx=-.35, corr=(.42, 0), sep=.24, ap=.40, alza=.6, br=40, bp=(8, 24), ab=(14, 46), ru=(20, -34), hp=-14))
if __name__ == '__main__':
    quiero = sys.argv[2].split(',') if len(sys.argv) > 2 and sys.argv[1] in ('hoja', 'ver') else None; F = SA + '/sal.pkl'; S = pickle.load(open(F, 'rb')) if os.path.exists(F) else {}; import inspect
    GU = {g['n']: g for f in sorted(os.listdir(MO)) if f.endswith('.txt') for g in lee(f'{MO}/{f}')} | {k: marcha(**v) | dict(n=k) for k, v in MAR.items()}; hechos = 0
    for n, g in GU.items():
        fi = repr({k: v for k, v in g.items()})
        if n in S and S[n][1] == fi or quiero and n not in quiero: continue
        S[n] = (cocina(g), fi); hechos += 1
    S = {n: v for n, v in S.items() if n in GU}; pickle.dump(S, open(F, 'wb')); print('clips', len(S), 'cocinados', hechos)
    if quiero:
        import hoja_v; hoja_v.hoja({n: S[n][0] for n in quiero}, quiero, sys.argv[3], *(map(int, sys.argv[4:7]) if len(sys.argv) > 4 else ()))
    if sys.argv[1:2] == ['todo']:
        import exporta as X; D = {n: X.paq(v[0]) for n, v in S.items()}; print('módulos', X.escribe(D, 'R6W'), 'letras', sum(map(len, D.values())), {n: len(v[0]) for n, v in S.items()})
