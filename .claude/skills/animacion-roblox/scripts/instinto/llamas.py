"""llamas.py : llamas propias del INSTINTO, dibujadas de cero: hebras eléctricas finas con corazón blanco, cuerpo celeste y borde azul. 3 familias x 8 dibujos (nace, crece, se corta y se va)"""
import cv2,numpy as np
O='ui3/arte_n/'
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def ruido(X,Y,s):
    r=np.random.default_rng(s); T=r.random((64,64)).astype('f4'); xi,yi=np.floor(X).astype(int),np.floor(Y).astype(int); fx,fy=X-xi,Y-yi; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); q=lambda i,j:T[(yi+j)%64,(xi+i)%64]
    return (q(0,0)*(1-fx)+q(1,0)*fx)*(1-fy)+(q(0,1)*(1-fx)+q(1,1)*fx)*fy
def dibujo(fam,k,W=512,H=1024,S=2):
    x=np.linspace(-1,1,W*S); v=np.linspace(1,0,H*S)[:,None]; X=np.repeat(x[None],H*S,0); Vv=np.repeat(v,W*S,1); u=(k+.5)/8
    alto=[.58,.80,.93,.97,.97,.95,.92,.88][k]; base=[0,0,0,.03,.10,.24,.42,.60][k] # la base se despega y sube
    z=np.clip((Vv-base*.9-.03)/(alto-base*.9-.03),0,1); s=fam*31; sube=u*3.2
    ce=(.30+.05*fam)*z*np.sin(z*(4.2+fam)+fam*2-u*3.4)+.10*np.sin(z*11-u*9+fam)*z
    an=(.40-.05*fam)*np.sin(np.pi*np.clip(z,0,1)**.62)**.8*(1-z)**.35+.015
    n=ruido(X*3.2+9,Vv*7-sube*2.2,s+1)*.5+ruido(X*7+3,Vv*13-sube*3.6,s+2)*.32+ruido(X*15,Vv*24-sube*5,s+3)*.18
    d=1-np.abs(X-ce)/an+(n-.5)*2.3*(.45+.9*z)-ss(.55,1,u)*1.1*(ruido(X*4,Vv*6-sube,s+4)) # se deshace en hebras
    h2=ce+(.34 if fam%2 else -.34)*np.sin(z*3+1)*(1-z*.3); d=np.maximum(d,1-np.abs(X-h2)/(an*.30)-1.0*ss(.62,.8,z)*2+(n-.5)*1.5-.25-ss(.5,.9,u)) # hebra suelta al costado
    d=np.where((z<=0)|(z>=1),-1,d); d=d*(1-ss(.90,1,np.abs(X)))-ss(.90,1,np.abs(X)); q=lambda a,b:cv2.resize(ss(a,b,d).astype('f4'),(W,H),interpolation=cv2.INTER_AREA)
    f,ce_,bl=q(.02,.10),q(.26,.36),q(.60,.72); g=cv2.GaussianBlur(f,(0,0),18)*.55+cv2.GaussianBlur(f,(0,0),6)*.35; a=np.clip(np.maximum(f,g),0,1)*ss(0,.03,np.linspace(1,0,H))[:,None]
    c=np.array((255,86,22),'f4')*np.ones((H,W,1),'f4'); 
    for m,col in((ce_,(255,196,74)),(bl,(255,255,246))): c=c*(1-m[...,None])+np.array(col,'f4')*m[...,None]
    return np.dstack([c,a*255]).clip(0,255).round().astype('uint8')
from concurrent.futures import ProcessPoolExecutor as E
if __name__=='__main__':
    with E(4) as e: F=list(e.map(dibujo,[f for f in range(3) for k in range(8)],[k for f in range(3) for k in range(8)]))
    for f in range(3):
        for j in range(4): cv2.imwrite(f'{O}hebra{f+1}{"abcd"[j]}.png',np.hstack(F[f*8+j*2:f*8+j*2+2])) # 2 dibujos de 512x1024 por hoja
