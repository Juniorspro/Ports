"""escenario2.py : suelo de lajas con relieve de verdad, cráter de placas levantadas, murallas altas y rocas → malla/*.npz"""
import numpy as np
from scipy.spatial import Voronoi
from arte import suma
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
NN=suma(512,512,8,8,900,5); no=lambda x,z,e=.012:NN[int(z*e*512)%512,int(x*e*512)%512]-.5
class M:
    def __init__(s): s.P=[];s.U=[];s.D=[];s.d=(0,1.,0)
    def t(s,a,b,c,ua,ub,uc): s.D.append(s.d); s.P+=[a,b,c]; s.U+=[ua,ub,uc]
    def q(s,a,b,c,d,u): s.t(a,b,c,u[0],u[1],u[2]); s.t(a,c,d,u[0],u[2],u[3])
    def guarda(s,n,arriba=None):
        P=np.array(s.P,float).reshape(-1,3,3); U=np.array(s.U,float).reshape(-1,3,2); f=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); 
        if arriba is not None: d=np.array(s.D) if arriba=='d' else arriba(P.mean(1)); k=(f*d).sum(1)<0; P[k]=P[k][:,::-1]; U[k]=U[k][:,::-1]; f[k]*=-1
        a=np.linalg.norm(f,axis=1); k=a>1e-5; P,U,f=P[k],U[k],f[k]/a[k][:,None]; p=P.reshape(-1,3); np.savez_compressed(f'malla/{n}.npz',p=p.astype('f4'),n=np.repeat(f,3,0).astype('f4'),u=U.reshape(-1,2).astype('f4'),i=np.arange(len(p)).reshape(-1,3).astype('u4')); print(n,'caras',len(P),'tamaño',np.ptp(p,0).round(1))
def lajas(n,r0,r1,paso,sem):
    r=np.random.default_rng(sem); g=np.arange(-r1-paso*2,r1+paso*2,paso); S=np.array([(x+(.5*paso if i%2 else 0)+r.uniform(-.40,.40)*paso,z+r.uniform(-.40,.40)*paso) for i,z in enumerate(g) for x in g]); S=S[np.hypot(*S.T)<r1+paso*2]; V=Voronoi(S); m=M()
    for i,c in enumerate(S):
        d=np.hypot(*c); 
        if not(r0<=d<r1): continue
        R=V.regions[V.point_region[i]]
        if -1 in R or len(R)<3: continue
        p=V.vertices[R]; c0=p.mean(0); a=np.argsort(np.arctan2(p[:,1]-c0[1],p[:,0]-c0[0])); p=p[a]; k=ss(50,80,d); h=(no(*c)*15+5*ss(66,100,d)**1.4*4)*k+r.uniform(-1,1)*(.045+1.4*k); tl=np.array(r.uniform(-1,1,2))*(.006+.14*k)
        e=lambda q:h+(q-c0)@tl; L=np.linalg.norm(p-c0,axis=1,keepdims=True); A=c0+(p-c0)*(1-.10*paso/4.4/np.maximum(L,.6)*1.0); B=c0+(p-c0)*np.maximum(.35,(1-(.36+.10*k*3)*paso/4.4/np.maximum(L,.6))); an=r.uniform(0,6.28); of=r.uniform(0,1,2); ca,sa=np.cos(an)/12.,np.sin(an)/12.; uv=lambda q:((q[0]*ca-q[1]*sa)+of[0],(q[0]*sa+q[1]*ca)+of[1]); K=len(p); H=.16+.5*k
        T=[(q[0],e(q),q[1]) for q in B]; W=[(q[0],e(q)-H,q[1]) for q in A]; Z=[(q[0],-1.6+h*.9*(k>0),q[1]) for q in A]; cc=(c0[0],h+.0,c0[1])
        for j in range(K): b=(j+1)%K; m.d=(0,1.,0); m.t(cc,T[j],T[b],uv(c0),uv(B[j]),uv(B[b])); g_=(p[j]+p[b])/2-c0; m.d=(g_[0],.3,g_[1]); m.q(T[j],T[b],W[b],W[j],[uv(B[j]),uv(B[b]),uv(A[b]),uv(A[j])]); m.q(W[j],W[b],Z[b],Z[j],[uv(A[j]),uv(A[b]),(uv(A[b])[0],uv(A[b])[1]+.12),(uv(A[j])[0],uv(A[j])[1]+.12)])
    m.guarda(n,'d')
lajas('suelo1',0,27,3.5,3); lajas('suelo2',27,52,4.6,4); lajas('suelo3',52,122,10.5,5)
def losa(m,c,ex,ey,ez,r,esc=12.,f=.14): # placa quebrada: polígono extruido con bisel. ex largo, ey alto, ez espesor (vectores)
    K=r.integers(5,8); a=np.sort(r.uniform(0,2*np.pi,K)*.35+np.arange(K)/K*2*np.pi*.65+np.arange(K)/K*2*np.pi*.35); q=np.c_[np.cos(a),np.sin(a)]*r.uniform(.72,1.05,(K,1)); X=lambda u,v,w:tuple(np.array(c)+np.array(ex)*u+np.array(ey)*v+np.array(ez)*w); of=r.uniform(0,1,2); lx,ly=np.linalg.norm(ex),np.linalg.norm(ey); uv=lambda u,v:(u*lx/esc+of[0],v*ly/esc+of[1]); cen=np.array(c)
    for s in(1,-1):
        for j in range(K): b=(j+1)%K; A,B=q[j]*(1-f),q[b]*(1-f); m.t(X(0,0,s),X(*A,s),X(*B,s),uv(0,0),uv(*A),uv(*B)); m.q(X(*A,s),X(*B,s),X(*q[b],s*.45),X(*q[j],s*.45),[uv(*A),uv(*B),uv(*q[b]),uv(*q[j])])
    for j in range(K): b=(j+1)%K; m.q(X(*q[j],.45),X(*q[b],.45),X(*q[b],-.45),X(*q[j],-.45),[uv(*q[j]),uv(*q[b]),(uv(*q[b])[0],uv(*q[b])[1]+.08),(uv(*q[j])[0],uv(*q[j])[1]+.08)])
    return cen
def conlosas(n,L):
    G=[]; 
    for f in L: m=M(); c=f(m); P=np.array(m.P).reshape(-1,3,3); U=np.array(m.U).reshape(-1,3,2); d=P.mean(1)-c; k=(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0])*d).sum(1)<0; P[k]=P[k][:,::-1]; U[k]=U[k][:,::-1]; G.append((P,U))
    m=M(); m.P=list(np.concatenate([g[0] for g in G]).reshape(-1,3)); m.U=list(np.concatenate([g[1] for g in G]).reshape(-1,2)); m.guarda(n)
# cráter: tres coronas de placas arrancadas que se acuestan hacia afuera
r=np.random.default_rng(17); L=[]
for R0,K,al,an,es,inc in((18.5,26,3.0,3.1,.55,48),(21.5,30,4.6,3.3,.62,64),(25.5,34,2.6,3.6,.6,30)):
    for k in range(K):
        a=(k+r.uniform(-.3,.3))/K*2*np.pi; q=R0+r.uniform(-1.3,1.3); i=np.radians(inc+r.uniform(-14,14)); g=a+r.uniform(-.28,.28); fu=np.array([np.cos(g),0,np.sin(g)]); la=np.array([-np.sin(g),0,np.cos(g)]); h=al*r.uniform(.7,1.3); up=fu*np.cos(i)+np.array([0,1,0])*np.sin(i); nn=np.cross(la,up); L.append(lambda m,c=(q*np.cos(a)+up[0]*h*.5,up[1]*h*.42-.3,q*np.sin(a)+up[2]*h*.5),e=la*an*r.uniform(.7,1.15),u=up*h,z=nn*es*r.uniform(.8,1.4):losa(m,c,e,u,z,r))
conlosas('crater',L)
# grupo de rocas grandes para acompañar a la gente (se clona girado)
for n,sem in(('grupo1',31),('grupo2',47)):
    r=np.random.default_rng(sem); L=[]
    for k in range(11): 
        a=r.uniform(0,6.28); d=r.uniform(0,1)**.7*4.6; s=r.uniform(.9,1.5)*(3.6-d*.42); inc=np.radians(r.uniform(52,100)); fu=np.array([np.cos(a),0,np.sin(a)]); la=np.array([-np.sin(a),0,np.cos(a)]); up=fu*np.cos(inc)+np.array([0,1,0])*np.sin(inc); L.append(lambda m,c=(np.cos(a)*d,s*.62,np.sin(a)*d),e=la*s*.62,u=up*s*1.25,z=np.cross(la,up)*s*.44:losa(m,c,e,u,z,r,f=.2))
    conlosas(n,L)
def muralla(n,R0,H0,K,sem,hueco=()):
    r=np.random.default_rng(sem); A=np.linspace(0,2*np.pi,K,endpoint=False)+r.uniform(-.2,.2,K)*2*np.pi/K; gr=np.repeat(r.uniform(-1,1,K//3+1),3)[:K]; al=H0*(.74+.34*np.repeat(r.uniform(0,1,K//4+1),4)[:K]+.10*r.uniform(-1,1,K)); 
    for g,p in hueco: d=np.abs((A-g+np.pi)%(2*np.pi)-np.pi); al*=1-.55*np.exp(-(d/p)**2)
    niv=[0,.22,.46,.70,.90,1.0]; ret=[0,2.0,3.6,6.0,8.0,14]; F=[]
    for j,(v,b) in enumerate(zip(niv,ret)): F.append([((q:=R0+gr[k]*7+b+(5.5 if k%2 else 0)+r.uniform(-1,1))*np.cos(A[k]),al[k]*v-5+(r.uniform(-1.5,1.5) if 0<j<4 else 0),q*np.sin(A[k])) for k in range(K)])
    m=M(); W=46.; au=np.r_[0,np.cumsum([np.hypot(F[0][(k+1)%K][0]-F[0][k][0],F[0][(k+1)%K][2]-F[0][k][2]) for k in range(K)])]/W; au*=round(au[-1])/au[-1]
    for j in range(len(niv)-1):
        for k in range(K): b=(k+1)%K; u=lambda kk,jj,w:(au[w],-(F[jj][kk][1]+ret[jj]*.5)/W); a_,b_,c_,d_=F[j][k],F[j][b],F[j+1][b],F[j+1][k]; m.q(a_,b_,c_,d_,[u(k,j,k),u(b,j,k+1),u(b,j+1,k+1),u(k,j+1,k)]) if (j+k)%2 else m.q(b_,c_,d_,a_,[u(b,j,k+1),u(b,j+1,k+1),u(k,j+1,k),u(k,j,k)])
    m.guarda(n,lambda c:np.c_[-c[:,0],0*c[:,1]+30,-c[:,2]])
muralla('muro1',104,40,120,3,((-np.pi/2,.30),(1.9,.26))); muralla('muro2',160,74,96,8,((-np.pi/2,.24),))

import glob,json,os
T={}
for f in sorted(glob.glob('malla/*.npz')): p=np.load(f)['p']; a,b=p.max(0),p.min(0); T[os.path.basename(f)[:-4]]=[float(v) for v in (*(a-b),*((a+b)/2))]
json.dump(T,open('tam.json','w')); print(len(T),'mallas medidas')
