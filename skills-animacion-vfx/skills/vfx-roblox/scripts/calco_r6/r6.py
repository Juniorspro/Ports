"""Muñeco R6 virtual: se dibuja con rayos y se compara con un cuadro de video. Ejes: x derecha del muñeco... mundo: x derecha, y arriba, z hacia la cámara.
Muñeco: mira hacia -z (como Roblox), su derecha es +x. Parámetros por cuadro: torso pos(3) rot(3) | cabeza rot(3) | brazo D, brazo I, pierna D, pierna I: rot(3) cada uno (en radianes, orden Y·X·Z)"""
import numpy as np, numba as nb
TAM=np.array([[2,2,1],[1.18,1.18,1.18],[1,2,1],[1,2,1],[1,2,1],[1,2,1]],float) # torso cabeza brD brI piD piI
PIV=np.array([[0,0,0],[0,1,0],[1,.5,0],[-1,.5,0],[1,-1,0],[-1,-1,0]],float) # dónde engancha en el torso
CEN=np.array([[0,0,0],[0,.55,0],[.5,-.5,0],[-.5,-.5,0],[-.5,-1,0],[.5,-1,0]],float) # centro de la pieza respecto del enganche
@nb.njit(cache=True,fastmath=True)
def eul(y,x,z):
    cy,sy,cx,sx,cz,sz=np.cos(y),np.sin(y),np.cos(x),np.sin(x),np.cos(z),np.sin(z)
    return np.array([[cy*cz+sy*sx*sz,-cy*sz+sy*sx*cz,sy*cx],[cx*sz,cx*cz,-sx],[-sy*cz+cy*sx*sz,sy*sz+cy*sx*cz,cy*cx]])
@nb.njit(cache=True,fastmath=True)
def arma(p):
    P=np.zeros((6,3)); R=np.zeros((6,3,3)); T=eul(p[3],p[4],p[5]); P[0]=p[:3]; R[0]=T
    for k in range(1,6):
        i=6+(k-1)*3; L=eul(p[i],p[i+1],p[i+2]); 
        for a in range(3):
            for b in range(3):
                s=0.
                for c in range(3): s+=T[a,c]*L[c,b]
                R[k,a,b]=s
        for a in range(3):
            s=p[a]
            for c in range(3): s+=T[a,c]*(PIV[k,c]+p[21+(k-1)*3+c])+R[k,a,c]*CEN[k,c]
            P[k,a]=s
    return P,R
@nb.njit(cache=True,fastmath=True)
def dibuja(p,D,ID,CA,NO):
    # D: rayos (n,3) en el mundo, cámara en el origen. ID: pieza, CA: cara 0..5 (+x -x +y -y +z -z), NO: normal
    P,R=arma(p); n=D.shape[0]; O=np.zeros((6,3)); Q=np.zeros(6); RR=np.zeros(6)
    for k in range(6): Q[k]=P[k,0]**2+P[k,1]**2+P[k,2]**2; RR[k]=(TAM[k,0]**2+TAM[k,1]**2+TAM[k,2]**2)*.25+1e-6

    for k in range(6):
        for a in range(3): O[k,a]=-(R[k,0,a]*P[k,0]+R[k,1,a]*P[k,1]+R[k,2,a]*P[k,2])
    for i in range(n):
        best=1e9; ID[i]=-1; dd=D[i,0]**2+D[i,1]**2+D[i,2]**2
        for k in range(6):
            b=D[i,0]*P[k,0]+D[i,1]*P[k,1]+D[i,2]*P[k,2]
            if Q[k]-b*b/dd>RR[k]: continue
            t0=-1e9; t1=1e9; f=0; ok=True
            for a in range(3):
                d=R[k,0,a]*D[i,0]+R[k,1,a]*D[i,1]+R[k,2,a]*D[i,2]; o=O[k,a]; h=TAM[k,a]*.5
                if abs(d)<1e-9:
                    if abs(o)>h: ok=False; break
                    continue
                q0=(-h-o)/d; q1=(h-o)/d; g=2*a+1
                if q0>q1: q0,q1=q1,q0; g=2*a
                if q0>t0: t0=q0; f=g
                if q1<t1: t1=q1
                if t0>t1: ok=False; break
            if ok and t0>.1 and t0<best: best=t0; ID[i]=k; CA[i]=f
        if ID[i]>=0:
            a=CA[i]//2; s=1. if CA[i]%2==0 else -1.
            for c in range(3): NO[i,c]=s*R[ID[i],c,a]
@nb.njit(cache=True,fastmath=True)
def costoA(p,D,IM,MA,PE,S): # S[clase 0 torso,1 miembros][4][3] : sombreado lineal en la normal
    n=D.shape[0]; ID=np.empty(n,np.int64); CA=np.empty(n,np.int64); NO=np.empty((n,3)); dibuja(p,D,ID,CA,NO); e=0.
    for i in range(n):
        if PE[i]==0: continue
        if (ID[i]>=0)!=(MA[i]>.5): e+=.22*(abs(MA[i]-.5)*2); continue
        if ID[i]<0: continue
        c=0 if ID[i]==0 else 1; w=.35 if ID[i]==1 else 1.; q=0.
        for a in range(3): m=S[c,0,a]+S[c,1,a]*NO[i,0]+S[c,2,a]*NO[i,1]+S[c,3,a]*NO[i,2]; q+=(m-IM[i,a])**2
        e+=w*min(q*4.,.22)
    return e
@nb.njit(cache=True,fastmath=True)
def costoB(p,D,CL,PE): # CL: qué cara de color se ve en el video (-1 fondo, 6 cabeza gris, 7 dudoso)
    n=D.shape[0]; ID=np.empty(n,np.int64); CA=np.empty(n,np.int64); NO=np.empty((n,3)); dibuja(p,D,ID,CA,NO); e=0.
    for i in range(n):
        if PE[i]==0: continue
        v=CL[i]; m=-1 if ID[i]<0 else (6 if ID[i]==1 else CA[i])
        if v==7: e+= .15 if m==-1 else 0.; continue
        if (v==-1)!=(m==-1): e+=.3
        elif v!=m: e+=.16
    return e
@nb.njit(parallel=True,cache=True)
def loteA(X,D,IM,MA,PE,S):
    o=np.empty(len(X))
    for j in nb.prange(len(X)): o[j]=costoA(X[j],D,IM,MA,PE,S)
    return o
@nb.njit(parallel=True,cache=True)
def loteB(X,D,CL,PE):
    o=np.empty(len(X))
    for j in nb.prange(len(X)): o[j]=costoB(X[j],D,CL,PE)
    return o
def cma(f,x0,s0,ite=120,pop=28,sem=0,reg=None):
    r=np.random.default_rng(sem); n=len(x0); s0=np.broadcast_to(np.asarray(s0,float),(n,)); m=np.zeros(n); sg=1.; mu=pop//2; w=np.log(mu+.5)-np.log(np.arange(1,mu+1)); w/=w.sum(); me=1/(w**2).sum()
    cc=(4+me/n)/(n+4+2*me/n); cs=(me+2)/(n+me+5); c1=2/((n+1.3)**2+me); cm=min(1-c1,2*(me-2+1/me)/((n+2)**2+me)); da=1+2*max(0,np.sqrt((me-1)/(n+1))-1)+cs; pc=np.zeros(n); ps=np.zeros(n); C=np.eye(n); B=np.eye(n); d=np.ones(n); chi=np.sqrt(n)*(1-1/(4*n)+1/(21*n*n)); bx,bf=np.array(x0,float),1e18
    for g in range(ite):
        Z=r.standard_normal((pop,n)); Y=(Z*d)@B.T; X=m+sg*Y; XX=x0+X*s0; F=f(XX)
        if reg is not None: F=F+reg(XX)
        o=np.argsort(F)
        if F[o[0]]<bf: bf=F[o[0]]; bx=XX[o[0]].copy()
        y=w@Y[o[:mu]]; m=m+sg*y; ps=(1-cs)*ps+np.sqrt(cs*(2-cs)*me)*(B@((B.T@y)/d)); h=np.linalg.norm(ps)/np.sqrt(1-(1-cs)**(2*(g+1)))<(1.4+2/(n+1))*chi; pc=(1-cc)*pc+h*np.sqrt(cc*(2-cc)*me)*y
        C=(1-c1-cm)*C+c1*(np.outer(pc,pc)+(1-h)*cc*(2-cc)*C)+cm*(Y[o[:mu]].T*w)@Y[o[:mu]]; sg*=np.exp((cs/da)*(np.linalg.norm(ps)/chi-1))
        if g%4==0: q,B=np.linalg.eigh((C+C.T)/2); d=np.sqrt(np.maximum(q,1e-12))
        if sg*d.max()<2e-3: break
    return bx,bf
def rayos(W,H,x0,y0,paso,f,cx,cy,pitch):
    xs=np.arange(x0+paso/2,x0+W*paso,paso); ys=np.arange(y0+paso/2,y0+H*paso,paso); X,Y=np.meshgrid(xs,ys); d=np.stack([(X-cx)/f,-(Y-cy)/f,-np.ones_like(X)],-1).reshape(-1,3); c,s=np.cos(pitch),np.sin(pitch); M=np.array([[1,0,0],[0,c,-s],[0,s,c]]); return (d@M.T).copy()
def pinta(p,D,W,H,S=None):
    n=len(D); ID=np.empty(n,np.int64); CA=np.empty(n,np.int64); NO=np.zeros((n,3)); dibuja(p,D,ID,CA,NO)
    if S is None: COL=np.array([[60,190,90],[190,160,40],[60,170,220],[200,120,40],[30,100,190],[180,30,60],[150,150,160]],float)/255; c=np.where(ID==1,6,CA); im=np.where((ID>=0)[:,None],COL[np.clip(c,0,6)],.12)
    else: k=(ID!=0).astype(int); im=np.where((ID>=0)[:,None],S[k,0]+S[k,1]*NO[:,:1]+S[k,2]*NO[:,1:2]+S[k,3]*NO[:,2:],.12)
    return im.reshape(H,W,3),ID.reshape(H,W)
