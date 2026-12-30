"""sigue la pose cuadro por cuadro a partir de la 22: python3 a2.py f desde hasta (desde>hasta = para atrás)"""
import sys; from a1 import *
f=float(sys.argv[1]); a,b=int(sys.argv[2]),int(sys.argv[3]); D=cam(f); PE=np.ones(len(D)); z=np.load('ini_22_900.npz'); x=z['x'].copy(); S=z['S']; x[2]*=f/900; ant=x.copy(); R={}
sg=np.array([.10,.10,.12,.14,.12,.10,.12,.12,.08]+[.14,.30,.16]*4+[.04]*3+[.12]*12); paso=1 if b>=a else -1
for i in range(a,b+paso,paso):
    IM,MA=cuadro(i); ini=x+.75*np.clip(x-ant,-.5,.5) if i!=a else x; best=None
    for s in (0,1):
        q,e=cma(lambda X:loteA(X,D,IM,MA,PE,S),(ini,x)[s],sg*(1,1.4)[s],ite=100,pop=30,sem=i*3+s,reg=reg)
        if best is None or e<best[1]: best=(q,e)
    q,e=cma(lambda X:loteA(X,D,IM,MA,PE,S),best[0],sg*.3,ite=60,pop=30,sem=i,reg=reg); ant,x=x,q; R[i]=np.r_[q,e]; print(i,round(e,1),flush=True)
    np.save(f'tr_{a}_{b}.npy',np.array([np.r_[k,v] for k,v in R.items()]))
