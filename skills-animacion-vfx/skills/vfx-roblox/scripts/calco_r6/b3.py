"""cierra el sprint en bucle simétrico: alterna ciclo suave y volver a calcar"""
from b2 import *; from a5 import piezas,ciclo,param,tiron
PAR=[0,1,3,2,5,4]; M=np.diag([-1.,1,1])
def cic(T,K,n,per):
    fa=((T[:,0]-1)/per)%1; PR=[piezas(r[1:37]) for r in T]; P=np.array([a for a,_ in PR]); R=np.array([b for _,b in PR]); c0=np.median(P[:,0],0); P[:,0]-=c0
    P2=P[:,PAR]*[-1,1,1]; R2=np.einsum('ab,nkbc,cd->nkad',M,R[:,PAR],M); w=np.repeat((45/T[:,37:38])**2,6,1); return ciclo(np.r_[P,P2],np.r_[R,R2],np.r_[fa,(fa+.5)%1],np.r_[w,w],K,n)+(c0,)
def otra(a):
    i,C,Pm,Rm,w,ite=a; _,r=etiq(i); g=lambda X:regB(X)*.5+tiron(X,Pm,Rm,w); C=np.array([param(Pm,Rm)]+C); e=loteB(C,Db,r,PEb)+g(C); B=None
    for s in np.argsort(e)[:2]:
        x,e2=cma(lambda X:loteB(X,Db,r,PEb),C[s],sgB*.6,ite=ite,pop=26,sem=i+int(s),reg=g)
        if B is None or e2<B[1]: B=(x,e2)
    return np.r_[i,B[0],loteB(B[0][None],Db,r,PEb)[0],0]
if __name__=='__main__':
    T=np.concatenate([np.load('ini_b1.npy'),np.load('ini_b2.npy')]); 
    for per in(13.6,13.8,14,14.2): oP,oR,er,_=cic(T,3,120,per); print(per,round(sum(e[0]+e[1]/40 for e in er),3))
    per=min((13.6,13.8,14,14.2),key=lambda q:sum(e[0]+e[1]/40 for e in cic(T,3,120,q)[2]))
    with mp.Pool(4) as p:
        for K,w,ite in((2,5,45),(4,3,55),(5,1.5,60)):
            oP,oR,er,c0=cic(T,K,120,per); fa=((T[:,0]-1)/per)%1; J=[]
            for j in range(len(T)):
                q=int(round(fa[j]*120))%120; Pm=oP[q].copy(); Pm[0]=Pm[0]+c0; d=np.abs((fa-fa[j]+.5)%1-.5); J.append((int(T[j,0]),[T[c,1:37] for c in np.argsort(d)[:3]],Pm,oR[q],w,ite))
            T=np.array(p.map(otra,J,chunksize=1)); print('ruido',er,'error',round(T[:,37].mean(),1),flush=True)
    np.save('pb.npy',T); oP,oR,er,c0=cic(T,5,120,per); np.savez('sprint_B.npz',P=oP,R=oR,per=per,c0=c0); print('final',er)
    V=T[:16].copy(); fa=((V[:,0]-1)/per)%1
    for j in range(16): q=int(round(fa[j]*120))%120; Pm=oP[q].copy(); Pm[0]=Pm[0]+c0; V[j,1:37]=param(Pm,oR[q])
    ver(V,'vb.jpg')
