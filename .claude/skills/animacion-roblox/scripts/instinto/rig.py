"""rig.py : cuerpo R6 por ángulos, claves con curvas, resortes y vista rápida. Unidades: studs. Frente = -z, derecha = +x"""
import numpy as np, math, cv2
rad=np.radians
def Rx(a): c,s=math.cos(rad(a)),math.sin(rad(a)); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def Ry(a): c,s=math.cos(rad(a)),math.sin(rad(a)); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rz(a): c,s=math.cos(rad(a)),math.sin(rad(a)); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
# canales: x y z (centro del torso; y=None apoya solo) · g giro (izq +) · i inclinación (adelante +) · l ladeo (a su derecha +)
#   hg hi hl cabeza · brazos: a adelante, b afuera, c torsión, d sale del hombro (studs) · piernas igual
CAN=['x','y','z','g','i','l','hg','hi','hl','Aa','Ab','Ac','Ad','Ba','Bb','Bc','Bd','Pa','Pb','Pc','Pd','Qa','Qb','Qc','Qd'] # A brazo der, B brazo izq, P pierna der, Q pierna izq
IX={k:i for i,k in enumerate(CAN)}; BASE=np.zeros(len(CAN)); BASE[IX['y']]=3; BASE[IX['Ab']]=BASE[IX['Bb']]=4
TAM=np.array([[2,2,1],[1.2,1.2,1.2],[1,2,1],[1,2,1],[1,2,1],[1,2,1]],float) # torso cabeza bd bi pd pi
def cuerpo(v,apoya=False):
    """canales -> (R[6,3,3], p[6,3])"""
    g=lambda k:float(v[IX[k]]); T=Ry(g('g'))@Rx(-g('i'))@Rz(-g('l')); c=np.array([g('x'),g('y'),g('z')]); R=[T]; P=[c]
    H=T@Ry(g('hg'))@Rx(-g('hi'))@Rz(-g('hl')); n=c+T@np.array([0,1.,0]); R.append(H); P.append(n+H@np.array([0,.6,0]))
    for L,s,j,o in(('A',1,(1.,.5,0),(.5,-.5,0)),('B',-1,(-1.,.5,0),(-.5,-.5,0)),('P',1,(.5,-1.,0),(0,-1.,0)),('Q',-1,(-.5,-1.,0),(0,-1.,0))):
        M=T@Rx(g(L+'a'))@Rz(s*g(L+'b'))@Ry(s*g(L+'c')); q=c+T@np.array(j); R.append(M); P.append(q+M@(np.array(o)+np.array([0,-g(L+'d'),0])))
    R=np.array(R); P=np.array(P)
    if apoya: P[:,1]-=bajo(R,P)
    return R,P
def esq(R,P,k):
    h=TAM[k]/2; return P[k]+np.array([[a*h[0],b*h[1],c*h[2]] for a in(-1,1) for b in(-1,1) for c in(-1,1)])@R[k].T
def bajo(R,P): return min(esq(R,P,k)[:,1].min() for k in range(6))
EA=dict(lin=lambda u:u,io=lambda u:u*u*(3-2*u),io5=lambda u:u**3*(u*(6*u-15)+10),sal=lambda u:1-(1-u)**3,ent=lambda u:u**3,sal5=lambda u:1-(1-u)**5,ent5=lambda u:u**5,exp=lambda u:1-2**(-10*u) if u<1 else 1,cae=lambda u:u*u,hold=lambda u:0. if u<1 else 1.,back=lambda u:1+2.7*(u-1)**3+1.7*(u-1)**2)
class Pista:
    """claves (t, canales que cambian, curva hasta esta clave); lo que no se nombra sigue como estaba"""
    def __init__(s,ini=None): v=BASE.copy(); s.K=[]; s.v=v; s.apo=[]; s.K.append((0.,v.copy(),'hold')); ini and s.pon(0.,**ini)
    def pon(s,t,e='io',corte=False,**k):
        v=s.v.copy()
        for a,b in k.items():
            if a in('A','B','P','Q'):
                for q,w in zip('abcd',b): v[IX[a+q]]=w
            elif a=='h': v[IX['hg']],v[IX['hi']],v[IX['hl']]=b
            elif a=='p': v[IX['x']],v[IX['y']],v[IX['z']]=b
            elif a=='r': v[IX['g']],v[IX['i']],v[IX['l']]=b
            else: v[IX[a]]=b
        s.v=v
        if s.K and abs(s.K[-1][0]-t)<1e-6: s.K[-1]=(t,v.copy(),s.K[-1][2])
        else: s.K.append((t,v.copy(),'corte' if corte else e))
        return s
    def en(s,t):
        K=s.K
        if t<=K[0][0]: return K[0][1].copy()
        for a,b in zip(K,K[1:]):
            if t<b[0]: return a[1].copy() if b[2]=='corte' else a[1]+(b[1]-a[1])*EA[b[2]]((t-a[0])/(b[0]-a[0]))
        return K[-1][1].copy()
    def cortes(s): return [k[0] for k in s.K if k[2]=='corte']
RES=dict(hg=(5.5,.62),hi=(5.,.6),hl=(5.,.6),Aa=(6.5,.58),Ab=(6.,.55),Ac=(6.,.7),Ba=(6.,.58),Bb=(5.6,.55),Bc=(6.,.7),Pa=(9.,.75),Pb=(8.,.75),Qa=(9.,.75),Qb=(8.,.75),g=(9.,.8),i=(8.,.75),l=(8.,.75))
def simula(pi,t0,t1,fps=60,duro=(),apoya=lambda t:False,vida=None):
    """pasa los resortes a 240 Hz: cada pieza llega tarde y se pasa apenas. duro = tramos (a,b) donde la pose escrita manda"""
    h=1/240; n=int(round((t1-t0)*fps))+1; x=pi.en(t0); v=np.zeros_like(x); f=np.array([RES.get(k,(0,1))[0] for k in CAN]); z=np.array([RES.get(k,(0,1))[1] for k in CAN]); w=2*np.pi*f; li=f==0; O=np.zeros((n,len(CAN))); O[0]=x; C=pi.cortes(); k=0; t=t0
    for i in range(1,n):
        T=t0+i/fps
        while t<T-1e-9:
            a=t; t+=h; q=pi.en(t)
            if any(a<c<=t+1e-9 for c in C): x=q.copy(); v[:]=0; continue
            D=1. if any(A<=t<=B for A,B in duro) else 0.
            ac=w*w*(q-x)-2*z*w*v; v=v+ac*h; y=x+v*h; y[li]=q[li]
            if D: v=(q-x)/h*.0+v*.6; y=y+(q-y)*.35
            x=y
        O[i]=x
    if vida is not None:
        for i in range(n): O[i]=vida(t0+i/fps,O[i])
    return O
# ── vista rápida
FAZ=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
class Cam:
    def __init__(s,o,m,fov=50,rol=0): s.o=np.array(o,float); f=np.array(m,float)-s.o; f/=np.linalg.norm(f); r=np.cross(f,(0,1.,0)); r/=np.linalg.norm(r)+1e-9; u=np.cross(r,f); c,q=math.cos(rad(rol)),math.sin(rad(rol)); s.r,s.u,s.f=r*c+u*q,u*c-r*q,f; s.fov=fov
    def pr(s,P,W,H): d=np.asarray(P,float)-s.o; z=d@s.f; k=(H/2)/math.tan(rad(s.fov)/2); zz=np.maximum(z,.05); return np.stack([W/2+(d@s.r)/zz*k,H/2-(d@s.u)/zz*k],-1),z
def dibuja(im,cam,C,extra=()):
    """C = lista de (R,P,colores[6])"""
    H,W=im.shape[:2]; L=[]
    for R,P,col in C:
        for k in range(6):
            q=esq(R,P,k); s,z=cam.pr(q,W,H)
            if z.min()<.06: continue
            for f,n in zip(FAZ,((-1,0,0),(1,0,0),(0,-1,0),(0,1,0),(0,0,-1),(0,0,1))):
                nn=R[k]@np.array(n,float); ce=q[list(f)].mean(0)
                if (cam.o-ce)@nn<=0: continue
                sh=.55+.45*max(0,nn@np.array([.35,.8,.45])); c=np.array(col[k],float)*sh; L.append((z[list(f)].mean(),s[list(f)],c,k==1 and n==(0,0,-1),q[list(f)]))
    for z,s,c,ca,_ in sorted(L,key=lambda v:-v[0]):
        p=np.round(s*8).astype(np.int32); cv2.fillConvexPoly(im,p,tuple(float(v) for v in c),cv2.LINE_AA,3); cv2.polylines(im,[p],True,tuple(float(v)*.45 for v in c),1,cv2.LINE_AA,3)
        if ca: # ojos y boca para leer adónde mira
            a,b,e,d=s[0],s[1],s[2],s[3]; f=lambda u,v:tuple(int(w) for w in (a*(1-u)+d*u)*(1-v)+(b*(1-u)+e*u)*v); r=max(1,int(np.linalg.norm(d-a)*.07)); [cv2.circle(im,f(u,.62),r,(20,20,20),-1,cv2.LINE_AA) for u in(.3,.7)]; cv2.line(im,f(.35,.3),f(.65,.3),(20,20,20),1,cv2.LINE_AA)
    return im
def piso(im,cam,paso=4,n=14,col=(120,120,130)):
    H,W=im.shape[:2]
    for i in range(-n,n+1):
        for a,b in(((i*paso,0,-n*paso),(i*paso,0,n*paso)),((-n*paso,0,i*paso),(n*paso,0,i*paso))):
            P=np.linspace(a,b,40); s,z=cam.pr(P,W,H)
            for j in range(39):
                if z[j]>.3 and z[j+1]>.3 and np.abs(s[j:j+2]).max()<6000: cv2.line(im,tuple(int(v) for v in s[j]),tuple(int(v) for v in s[j+1]),col,1,cv2.LINE_AA)
