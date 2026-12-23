"""guion.py : lee un guion de ulti o semiulti (el mismo formato que escena.py) y devuelve cuerpos, cámara y efectos ya resueltos por cuadro"""
import sys, os, glob, re
K = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); sys.path.insert(0, K + '/scripts')
_a = sys.argv; sys.argv = ['x']
import escena as ES, desgarre, fondos, ulti_fx, eclipse_fx
from rig import *
sys.argv = _a
ULTIS = ['calle', 'bx', 'ka', 'tk', 'cp', 'mt', 'gr', 'lu', 'bo', 'be']
def ruta(k): i = ULTIS.index(k) + 1; return next(x for x in glob.glob(f'{K}/ejercicios/ultis/{i:02d}-*.txt') if 'sonido' not in x)
class G: pass
def abre(p, fondo=False, alto=720):
    g = G(); tx = open(p, encoding='utf8').read(); g.AJ, poses = ES.separa(tx); uno = g.uno = lambda k, d=None: next((a[1:] for a in g.AJ if a[0] == k), d); g.tx = tx
    T = g.T = lee(poses); fin = g.fin = int(uno('fin')[0]); cor = {int(x) for a in g.AJ if a[0] == 'cortes' for x in a[1:]} | {c for a in g.AJ if a[0] == 'toma' for c in (int(a[1]), int(a[2]) + 1) if 0 < c <= fin}; g.cortes = tuple(sorted(cor))
    CORTES.clear(); CORTES.update(g.cortes); limpia(); PASO = saltos(T, fin, g.cortes, 1, 1); g.M = {}
    for l in 'AR':
        if (l, 't') in T or any(q == l for q, _ in T):
            so = next((float(a[a.index('soltura') + 1]) for a in g.AJ if a[0] == 'muneco' and a[1] == l and 'soltura' in a), 1.); g.M[l] = Muneco(l, l, T, K + '/scripts/tex', (.9, .7, .5), (.2, .2, .2), fin, g.cortes, so, paso=PASO, fluido=False)
    W = g.W = {q: v for m in g.M.values() for q, v in m.W.items()}; LI = {q: v for m in g.M.values() for q, v in m.Wr.items()}
    for c, d in (('r', [0.]), ('f', [40.])): T.setdefault(('C', c), {0: ('', d, 's')})
    en = lambda D, l, i, f: D[l, i, min(max(int(f), 0), fin)]
    g.punta = lambda l, i, f, D=W: en(D, l, i, f)[1] + en(D, l, i, f)[0] @ np.array([0, 0, -1. if i > 1 else 0.])
    fija = lambda l, i, f: g.punta(l, i, f, LI)
    g.cam, g.CAM = camara(T, fin, ES.temblor(ES.pares(uno('sacudon', []))), vertical=alto, pulso=float(uno('pulso', [1])[0]), tomas=desgarre.tomas([a[1:] for a in g.AJ if a[0] == 'toma'], fija, fin))
    g.pose = lambda l, i, f: en(W, l, i, f)
    if fondo:
        g.pi = piso(); s_ = [-.45, -.55, .70, 2.3]; g.su = sol(s_[:3], s_[3]); g.cie = cielo(); cl = uno('cielo', ['dia'])[0]
        for k, v in ES.CLIMAS[cl].items(): g.cie[k].outputs[0].default_value = v
        g.E = ES.FX(g.CAM, g.cam, K + '/scripts/tex', 960, 540, fin, g.pose); a = uno('fondo'); g.lu = fondos.arma_fondo(a[0], a[1:], g.E, g.cie, g.pi, fin); g.pi.hide_render = g.lu.sin_piso
    return g
if __name__ == '__main__':
    for k in sys.argv[1:] or ULTIS:
        g = abre(ruta(k)); cs = [0, *g.cortes, g.fin + 1]; print('==', k, 'fin', g.fin, g.uno('fondo'))
        for a, b in zip(cs, cs[1:]):
            P = np.array([g.CAM[f][0] for f in range(a, b)]); d = -np.array(g.CAM[(a + b) // 2][1])[:, 2]; fo = [math.degrees(2 * math.atan(360 / g.CAM[f][2])) for f in (a, b - 1)]; A = np.array([g.W['A', 0, f][1] for f in range(a, b)]); print(f'  {a:3d}-{b-1:3d} cam {np.round(P[0],1)} → {np.round(P[-1],1)} mira {np.round(d,2)} fov {fo[0]:.0f}-{fo[1]:.0f}  A {np.round(A[0],1)}→{np.round(A[-1],1)}')
