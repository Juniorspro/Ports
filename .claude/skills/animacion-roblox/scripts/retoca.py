"""retoca.py marcas.txt < cambios : «168 b palabra…» cambia o agrega palabras de una línea (por su nombre); «168 # pul0» cambia el encabezado"""
import sys, re
L = open(sys.argv[1], encoding='utf8').read().split('\n'); C = {}
for l in sys.stdin:
    w = l.split()
    if w: [C.setdefault((int(k), w[1]), []).extend(w[2:]) for k in w[0].split(',')]
nom = lambda w: re.match(r's:|[a-z]+', w)[0]; k = 0; hechos = set()
for i, l in enumerate(L):
    if l.startswith('# '): k = int(l.split()[1]); t = '#'
    elif l[:2] in ('v ', 'b '): t = l[0]
    else: continue
    if (k, t) not in C: continue
    n = {nom(w): w for w in C[k, t]}; quita = {'cu', 'cf', 'cara'} if {'cu', 'cara'} & set(n) else set(); W = l.split(); cab, cu = (W[:2], W[2:]) if t == '#' else (W[:1], W[1:]); cu = [w for w in cu if nom(w) not in n and nom(w) not in quita]; L[i] = ' '.join(cab + cu + list(n.values())); hechos.add((k, t))
open(sys.argv[1], 'w', encoding='utf8').write('\n'.join(L)); print(len(hechos), 'cambios; sin aplicar:', set(C) - hechos)
