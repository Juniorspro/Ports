"""mide_espera.py estilo … : revisa con números el ciclo de cada pose de espera (sin rendir nada).
Por pieza: % de su volumen metido en otra (lo peor del ciclo y en qué cuadro), pie hundido, pie que patina mientras está apoyado, cierre del bucle, y cuánto brazo apunta derecho a la cámara de frente (se lee como un cubo)."""
import sys, os
from rig import *
import poses_estilos as PE
NOM = ['torso', 'cabeza', 'braz D', 'braz I', 'pier D', 'pier I']; MED = [(1, .5, 1), (.6, .6, .6), *[(.5, .5, 1)] * 4]; G = np.stack(np.meshgrid(*[np.linspace(-.92, .92, k) for k in (6, 6, 10)], indexing='ij'), -1).reshape(-1, 3)
def metido(a, A, b, B): R, C = A; Q, D = B; p = (G * MED[a]) @ R.T + C; q = np.abs((p - D) @ Q); return 100 * (q < np.array(MED[b]) - .02).all(1).mean()
def revisa(k):
    E = PE.E[k]; n = E['n']; g = PE.guion(k, False).split('\n'); T = lee('\n'.join(l for l in g if l and l[0] not in '#@')); limpia(); m = Muneco('A', 'M', T, os.path.dirname(os.path.abspath(__file__)) + '/tex', (.6,) * 3, (.2,) * 3, 3 * n, (), 0.); W = lambda i, f: m.W['A', i, f]; o = []; mal = 0
    for a, b, tope in ((2, 0, 9), (3, 0, 9), (4, 0, 13), (5, 0, 13), (2, 1, 3), (3, 1, 3), (2, 3, 3), (4, 5, 10), (2, 4, 6), (2, 5, 6), (3, 4, 6), (3, 5, 6)):
        v = [metido(a, W(a, f), b, W(b, f)) for f in range(n, 2 * n)]; p = max(v); f = v.index(p); mal += p > tope; p > tope and o.append(f'{NOM[a]}→{NOM[b]} {p:.0f}% en {f} ({sum(x > tope for x in v)} cuadros)')
    for i, c in ((4, 'D'), (5, 'I')):
        P = [W(i, f)[1] - W(i, f)[0][:, 2] for f in range(n, 2 * n + 1)]; bajo = min(min(((np.array([x, y, -1]) * MED[i]) @ W(i, f)[0].T + W(i, f)[1])[2] for x in (-1, 1) for y in (-1, 1)) for f in range(n, 2 * n)); bajo < -.45 and o.append(f'{NOM[i]} se hunde {-bajo:.2f}')
        pat = max([np.linalg.norm((P[j + 1] - P[j])[:2]) for j in range(n) if P[j][2] < .06 and P[j + 1][2] < .06], default=0); pat > .06 and o.append(f'{NOM[i]} patina {pat:.2f}')
    ab = []                                                         # piernas abiertas de costado: ancho entre pies y cuánto se tumba cada una hacia afuera, visto de frente
    for f in range(n, 2 * n): y = math.radians(32); de = np.array([-math.cos(y), -math.sin(y), 0]); q = [(W(i, f)[1] - W(i, f)[0][:, 2]) @ de for i in (4, 5)]; ab.append((q[0] - q[1], max(math.degrees(math.asin(min(1., max(0., -(W(i, f)[0][:, 2] @ de) * g)))) for i, g in ((4, 1), (5, -1)) if (W(i, f)[1] - W(i, f)[0][:, 2])[2] < .5) if any((W(i, f)[1] - W(i, f)[0][:, 2])[2] < .5 for i in (4, 5)) else 0.))
    an, tu = max(x for x, _ in ab), max(x for _, x in ab); tu > 24 and o.append(f'pierna abierta {tu:.0f}°')
    cie = max(np.abs(np.array(W(i, n)[1]) - W(i, 2 * n)[1]).max() + np.abs(W(i, n)[0] - W(i, 2 * n)[0]).max() for i in range(6)); cie > .02 and o.append(f'el bucle no cierra: {cie:.3f}')
    w = math.radians(32); cam = np.array([0, -1, 0]); cub = [np.mean([abs(W(i, f)[0][:, 2] @ cam) > .86 for f in range(n, 2 * n)]) * 100 for i in (2, 3)]; z = [W(0, f)[1][2] for f in range(n, 2 * n)]
    print(f'{k:6s} {n} cuadros · torso z {min(z):.2f}–{max(z):.2f} · pies {an:.1f} de ancho, {tu:.0f}° · brazos hacia cámara D {cub[0]:.0f}% I {cub[1]:.0f}% · ' + ('BIEN' if not o else ' | '.join(o)))
if __name__ == '__main__':
    for k in sys.argv[1:] or PE.ORDEN: revisa(k)
