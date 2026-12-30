"""alinea fases y exporta las tres animaciones para Roblox (torso, cabeza, brazo I, brazo D, pierna I, pierna D)"""
import numpy as np; from scipy.spatial.transform import Rotation as Ro; from r6 import TAM,arma; from c1 import camina,mundo; from a4 import ciclo
from a5 import piezas,param
N=30; EQ=np.array([[(i>>j&1)*2-1 for j in range(3)] for i in range(8)],float)
def bajo(P,R): W=mundo(P,R); return [(W[0][k]+EQ*TAM[k]/2@W[1][k].T)[:,1].min() for k in(4,5)]
def desde(P,R,n=120): # suaviza con curvas periódicas y vuelve a muestrear
    f=np.arange(len(P))/len(P); return ciclo(P,R,f,np.ones((len(P),6)),6,n)[:2]
W=[camina(i/120) for i in range(120)]; W=(np.array([a for a,_ in W]),np.array([b for _,b in W])); A=np.load('corre_A.npz'); A=(A['P'],A['R']); B=np.load('sprint_B.npz'); B=(B['P'],B['R'])
def dist(X,Y): # pies y manos relativas al torso, en el mundo
    def pu(Z): return np.array([[ (mundo(*(Z[0][i],Z[1][i]))[0][k]-mundo(*(Z[0][i],Z[1][i]))[1][k][:,1]-Z[0][i][0]) for k in(2,3,4,5)] for i in range(0,120,5)])
    a,b=pu(X),pu(Y); e=[np.linalg.norm(a-np.roll(b,-s,0),axis=2).mean() for s in range(24)]; return e
rot=lambda Z,s:(np.roll(Z[0],-s,0),np.roll(Z[1],-s,0))
e=dist(W,A); s=int(np.argmin(e))*5; print('corrida: fase',s,round(min(e),2),round(max(e),2)); A=rot(A,s); e=dist(A,B); s=int(np.argmin(e))*5; print('sprint: fase',s,round(min(e),2),round(max(e),2)); B=rot(B,s)
# cabeza: mirando adelante de verdad
out={}
for n,Z in(('camina',W),('corre',A),('pica',B)):
    P,R=Z[0].copy(),Z[1].copy(); P[:,0]-=P[:,0].mean(0); H=np.einsum('nab,nbc->nac',R[:,0],R[:,1]); eu=Ro.from_matrix(H).as_euler('YXZ',degrees=True); T=Ro.from_matrix(R[:,0]).as_euler('YXZ',degrees=True)
    lo=np.array([bajo(P[i],R[i]) for i in range(120)]); alt=-lo.min(); vu=lo.min(1)+alt
    print(n,'torso incl %.0f (±%.0f) giro ±%.0f ladeo ±%.0f | cabeza giro %.0f±%.0f incl %.0f±%.0f ladeo ±%.0f | alto %.2f (parado 3) vuela %.2f | sube y baja %.2f'%(T[:,1].mean(),np.ptp(T[:,1])/2,np.ptp(T[:,0])/2,np.ptp(T[:,2])/2,eu[:,0].mean(),np.ptp(eu[:,0])/2,eu[:,1].mean(),np.ptp(eu[:,1])/2,np.ptp(eu[:,2])/2,alt,vu.max(),np.ptp(P[:,0,1])))
    out[n]=(P,R,alt)
np.savez('tres.npz',**{n+k:v for n,(P,R,a) in out.items() for k,v in(('P',P),('R',R),('a',a))})
