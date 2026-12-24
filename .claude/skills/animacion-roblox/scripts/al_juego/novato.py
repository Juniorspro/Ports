"""golpes de principiante (golpes/nv.txt → sal/nv.pkl con golpes.py nv) → R6P1.luau y EstilosN.luau (cuándo pega y cuánto dura cada uno)"""
import os, sys, pickle; AC = os.path.dirname(os.path.abspath(__file__)); os.environ.setdefault('JUEGO_SRC', AC + '/sal'); sys.path.insert(0, AC); import exporta as X
Z = pickle.load(open(AC + '/sal/nv.pkl', 'rb')); D = {n: X.paq(z['W']) for n, z in Z.items()}
print('módulos', X.escribe(D, 'R6P'), list(D)); open(X.SRC + 'EstilosN.luau', 'w').write('-- cuándo pega y cuánto dura cada golpe de principiante (lo escribe novato.py)\nreturn { ' + ', '.join(f"{n} = {{ h = {{ {', '.join(f'{x/30:.3f}' for x in z['h'])} }}, d = {z['fin']/30:.3f} }}" for n, z in Z.items()) + ' }\n')
