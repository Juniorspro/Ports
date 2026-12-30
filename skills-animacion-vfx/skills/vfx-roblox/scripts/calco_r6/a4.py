"""junta las tres vueltas en un ciclo suave: por pieza, giro y lugar respecto del torso, con curvas periódicas y robustas"""
import sys,numpy as np; from r6 import arma; from scipy.spatial.transform import Rotation as Ro
M=np.diag([-1.,1,1])
def piezas(p):
    P,R=arma(p); T=R[0]; return np.concatenate([P[:1],(P[1:]-P[0])@T]),np.stack([T]+[T.T@R[k] for k in range(1,6)])
def base(fa,K): a=2*np.pi*fa[:,None]*np.arange(1,K+1); return np.c_[np.ones(len(fa)),np.cos(a),np.sin(a)]
def ajuste(fa,Y,w,K,it=12,c=.10):
    A=base(fa,K); W=w.copy()
    for _ in range(it): C=np.linalg.solve((A*W[:,None]).T@A+1e-4*np.diag(np.r_[0,np.tile(np.arange(1,K+1)**2.,2)]),(A*W[:,None]).T@Y); r=np.linalg.norm(Y-A@C,axis=1); W=w/(1+(r/c)**2)
    return C,r
def media(R): # giro medio
    U,_,V=np.linalg.svd(R.sum(0)); return U@np.diag([1,1,np.linalg.det(U@V)])@V
def ciclo(Pp,Rp,fa,w,K,n):
    g=np.arange(n)/n; oP=np.zeros((n,6,3)); oR=np.zeros((n,6,3,3)); er=[]
    for k in range(6):
        C,r=ajuste(fa,Pp[:,k],w[:,k],K); oP[:,k]=base(g,K)@C; m=media(Rp[:,k]); v=Ro.from_matrix(np.einsum('ab,nbc->nac',m.T,Rp[:,k])).as_rotvec(); C,q=ajuste(fa,v,w[:,k],K,c=.2); oR[:,k]=np.einsum('ab,nbc->nac',m,Ro.from_rotvec(base(g,K)@C).as_matrix()); er.append((round(float(np.median(r)),3),round(float(np.degrees(np.median(q))),1)))
    return oP,oR,er
if __name__=='__main__':
    T=np.load('p2.npy'); fa=((T[:,0]-2)/(59/3))%1; PR=[piezas(r[1:37]) for r in T]; P=np.array([a for a,_ in PR]); R=np.array([b for _,b in PR]); w=np.repeat((100/T[:,37:38])**2,6,1)
    oP,oR,er=ciclo(P,R,fa,w,6,40); print('ruido (studs, grados) torso cabeza bD bI pD pI',er)
    h=20; mir=lambda R:M@R@M
    for a,b,n in((2,3,'brazos'),(4,5,'piernas')):
        d=[np.degrees(np.linalg.norm(Ro.from_matrix(oR[i,a].T@mir(oR[(i+h)%40,b])).as_rotvec())) for i in range(40)]; q=[np.linalg.norm(oP[i,a]-oP[(i+h)%40,b]*[-1,1,1]) for i in range(40)]; print(n,'espejo: grados',np.round(d[::4]).tolist(),'studs',np.round(q[::4],2).tolist())
    # rumbo: el que hace que el torso sea espejo a media vuelta
    best=min((sum(np.linalg.norm(Ro.from_euler('y',-g).as_matrix()@oR[i,0]-mir(Ro.from_euler('y',-g).as_matrix()@oR[(i+h)%40,0])) for i in range(0,40,2)),g) for g in np.arange(-3.0,-1.2,.01)); print('rumbo',best)
    G=Ro.from_euler('y',-best[1]).as_matrix(); T6=Ro.from_matrix(np.einsum('ab,nbc->nac',G,oR[:,0])).as_euler('YXZ',degrees=True); print('torso giro',np.round(T6[::4,0]).tolist(),'incl',np.round(T6[::4,1]).tolist(),'ladeo',np.round(T6[::4,2]).tolist()); pp=(oP[:,0]-oP[:,0].mean(0))@G.T; print('sube',np.round(pp[::4,1],2).tolist(),'adelante',np.round(-pp[::4,2],2).tolist())
    for k,n in((2,'brazo D'),(3,'brazo I'),(4,'pierna D'),(5,'pierna I')): print(n,'giro X',np.round(Ro.from_matrix(oR[::4,k]).as_euler('YXZ',degrees=True)).astype(int).tolist(),'centro',np.round(oP[::4,k],1).tolist())
