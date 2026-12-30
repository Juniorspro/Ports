"""tridente.py horneado.json : lo que deja animaciones/guiones/tridente/hornea.luau → clips .rbxmx, Clips.luau, Arma.json (dónde va el arma, medida desde la mano derecha) y la tira."""
import sys,os,json; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ); import numpy as np,cv2,horno as H
from nuevas import SAL
G=np.diag([-1.,1,-1]) # el guion mira a +Z; acá todo mira a −Z
def cuerpo(o): C=np.array([[w[0] for w in r] for r,_ in o]); T=np.array([[w[1] for w in r] for r,_ in o]); return G@C[...,3:].reshape(C.shape[:2]+(3,3)),C[...,:3]@G,np.r_['-1',np.ones((len(o),2)),T[:,2:,1]/2]
def arma(o): A=np.array([a for _,a in o]); return G@A[:,3:].reshape(-1,3,3),A[:,:3]@G
def dibuja(im,cam,R,p):
    for a,b,g in(((0,-3.4,0),(0,2.5,0),4),((-.62,2.5,0),(.62,2.5,0),4),((0,2.5,0),(0,3.82,0),3),((-.62,2.5,0),(-.62,3.45,0),3),((.62,2.5,0),(.62,3.45,0),3)):
        s,z=cam.pr(p+np.array([a,b],float)@R.T,im.shape[1],im.shape[0])
        if z.min()>.2: q=[tuple(int(v*8) for v in x) for x in s]; cv2.line(im,*q,(20,20,40),g+2,cv2.LINE_AA,3); cv2.line(im,*q,(60,50,215),g-1,cv2.LINE_AA,3)
def fila(n,Q,W,imp,k=12,w=230,h=200):
    N=len(Q[0]); f={int(x[0]) for x in imp}; r=[int(x) for x in np.linspace(0,N-1,k)]
    for g in f-set(r): j=min((j for j in range(k) if r[j] not in f),key=lambda j:abs(r[j]-g)); r[j]=g
    I=[]
    for i in sorted(set(r)):
        im=np.full((h,w,3),(196,190,184),np.uint8); ce=Q[1][i,0]*np.array([1,.3,1])+np.array([0,2.1,-1.2]); a=np.radians(104); cam=H.Cam(ce+20*np.array([np.sin(a),.2,-np.cos(a)]),ce); H.pinta(im,cam,[tuple(x[i] for x in Q)]); dibuja(im,cam,W[0][i],W[1][i]); cv2.putText(im,str(i)+('*' if i in f else ''),(5,14),0,.4,(30,30,30),1,cv2.LINE_AA); I.append(im)
    while len(I)<k: I.append(np.full((h,w,3),(196,190,184),np.uint8))
    r=np.hstack(I); b=np.full((20,r.shape[1],3),44,np.uint8); cv2.putText(b,f'{n}   ({N} cuadros, * = contacto)',(6,14),0,.45,(240,240,240),1,cv2.LINE_AA); return np.vstack([b,r])
S=json.load(open(sys.argv[1])); d=SAL+'/clips/tridente'; os.makedirs(d,exist_ok=True); F=[]; Q={}; AR={}
for n,(o,imp,ci) in S.items():
    q=cuerpo(o); w=arma(o); Q[n]=q; H.rbxmx(f'{d}/{n}.rbxmx',n,*q,bool(ci)); F.append(fila(n,q,w,imp))
    Rm,pm=q[0][:,2],q[1][:,2]-q[0][:,2,:,1]*q[2][:,2,None]; AR[n]=np.round(np.c_[np.einsum('nji,nj->ni',Rm,w[1]-pm),(Rm.transpose(0,2,1)@w[0]).reshape(-1,9)],3).tolist()
open(d+'/Clips.luau','w').write(H.luau(Q,[n for n,v in S.items() if v[2]])); json.dump(AR,open(d+'/Arma.json','w'),separators=(',',':')); cv2.imwrite(SAL+'/tiras/tridente.webp',np.vstack(F),[64,86]); print('clips',len(Q))
