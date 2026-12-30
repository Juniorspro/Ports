"""segunda pasada: cada cuadro arranca de las mejores poses de los cuadros con fase parecida (las tres vueltas se ayudan)"""
import sys,glob; from a1 import *
import multiprocessing as mp
PER=59/3; F=900.; D=cam(F); PE=np.ones(len(D)); S=np.load('ini_22_900.npz')['S']
sg=np.array([.10,.10,.12,.14,.12,.10,.12,.12,.08]+[.14,.30,.16]*4+[.04]*3+[.12]*12)*.55
def uno(a):
    i,C=a; IM,MA=cuadro(i); best=None
    e0=loteA(np.array(C),D,IM,MA,PE,S)+reg(np.array(C)); o=np.argsort(e0)[:2]
    for s in o:
        q,e=cma(lambda X:loteA(X,D,IM,MA,PE,S),C[s],sg,ite=90,pop=26,sem=i+int(s),reg=reg)
        if best is None or e<best[1]: best=(q,e)
    return np.r_[i,best[0],best[1]]
if __name__=='__main__':
    T=np.concatenate([np.load(f) for f in sys.argv[2:]]); fa=((T[:,0]-2)/PER)%1; J=[]
    for i in range(2,61):
        d=np.abs((fa-(i-2)/PER+.5)%1-.5); k=np.where(d<.09)[0]; k=k[np.argsort(T[k,37]*(1+4*d[k]))][:5]; J.append((i,[T[q,1:37] for q in k]))
    with mp.Pool(4) as p: R=np.array(p.map(uno,J,chunksize=2))
    np.save(sys.argv[1],R); print(np.round(R[:,37]).astype(int).tolist())
