"""unir.py base.npz nuevas.npz… salida.npz : junta poses (las últimas pisan a las primeras)"""
import sys, numpy as np
G = {}
for f in sys.argv[1:-1]:
    for k, v in np.load(f).items():
        i = k.rstrip('vb'); [G.pop(z) for z in list(G) if z.rstrip('vb') == i]; G[k] = v
K = sorted(G, key=lambda s: int(s.rstrip('vb'))); np.savez(sys.argv[-1], **{k: G[k] for k in K}); print(len(K))
