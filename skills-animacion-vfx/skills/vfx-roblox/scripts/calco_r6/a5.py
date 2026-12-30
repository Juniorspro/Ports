"""tercera pasada: con las piernas ya cruzadas bien, se alterna «ciclo suave» y «volver a calcar» con un tirón leve hacia el ciclo"""
import sys; from a3 import *; from a4 import *; from cruza import *
def param(P,R): # de piezas (torso en el mundo + resto relativo) a los 36 parámetros
    p=np.zeros(36); p[:3]=P[0]; p[3:6]=eu(R[0])
    for k in range(1,6): p[6+(k-1)*3:9+(k-1)*3]=eu(R[k]); p[21+(k-1)*3:24+(k-1)*3]=P[k]-PIV[k]-R[k]@CEN[k]
    return p
def tiron(X,Pm,Rm,w):
    o=np.zeros(len(X))
    for j in range(len(X)):
        P,R=arma(X[j]); T=R[0]; s=((P[0]-Pm[0])**2).sum()+((T-Rm[0])**2).sum()
        for k in range(1,6): s+=((T.T@(P[k]-P[0])-Pm[k])**2).sum()+.6*((T.T@R[k]-Rm[k])**2).sum()
        o[j]=w*s
    return o
def dos(a):
    i,C,Pm,Rm,w,ite=a; IM,MA=cuadro(i); best=None; pr=param(Pm,Rm); C=np.array([pr]+C); g=lambda X:reg2(X)+tiron(X,Pm,Rm,w); e0=loteA(C,D,IM,MA,PE,S)+g(C); o=np.argsort(e0)[:2]
    for s in o:
        q,e=cma(lambda X:loteA(X,D,IM,MA,PE,S),C[s],sg,ite=ite,pop=26,sem=i+int(s),reg=g)
        if best is None or e<best[1]: best=(q,e)
    return np.r_[i,best[0],loteA(best[0][None],D,IM,MA,PE,S)[0]]
def reg2(X): return 3*(X[:,6:9]**2).sum(1)+3*(X[:,21:]**2).sum(1)+20*(X[:,21:24]**2).sum(1)
if __name__=='__main__':
    T=np.load('p2.npy'); fa=((T[:,0]-2)/PER)%1
    for j in range(len(T)):
        if .115<fa[j]<.62: T[j,1:37]=cruza(T[j,1:37])
    K=2
    with mp.Pool(4) as p:
        for v,(K,w,ite) in enumerate(((2,9,45),(4,5,60),(6,2.5,70))):
            PR=[piezas(r[1:37]) for r in T]; P=np.array([a for a,_ in PR]); R=np.array([b for _,b in PR]); oP,oR,er=ciclo(P,R,fa,np.repeat((100/T[:,37:38])**2,6,1),K,120)
            J=[]
            for j in range(len(T)):
                i=int(T[j,0]); q=int(round(fa[j]*120))%120; d=np.abs((fa-fa[j]+.5)%1-.5); k=[c for c in np.argsort(d)[:4]]; J.append((i,[T[c,1:37] for c in k],oP[q],oR[q],w,ite))
            T=np.array(p.map(dos,J,chunksize=2)); print(v,'ruido',er,'error medio',round(T[:,37].mean(),1),flush=True)
    np.save('p5.npy',T); print(np.round(T[:,37]).astype(int).tolist())
