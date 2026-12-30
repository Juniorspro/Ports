"""llamas.py : fuego dibujado de cero para auras. 3 familias × 8 dibujos (nace, crece, se corta y se va), con corazón claro, cuerpo de color y borde hondo.
  python3 llamas.py [--juego azul] [--sale carpeta]      juego: azul · brasa · jade, o "nombre=#borde,#cuerpo,#corazón"
Deja <juego>_llama<familia>_<1..4>.png (dos dibujos de 512 × 1024 por hoja), cinta.png (haces y chispas de bordes suaves) y <juego>_llamas_ver.jpg."""
import cv2,numpy as np,argparse,os
JU={'azul':'#1656ff,#4ac4ff,#f6ffff','brasa':'#d81e10,#ff9a2c,#fffbe6','jade':'#0c8f7a,#5cf0b8,#f6fff8'}
_a=argparse.ArgumentParser(); _a.add_argument('--juego',default='azul'); _a.add_argument('--sale',default='hojas'); ARG=_a.parse_args(); N,_,P=ARG.juego.partition('='); P=P or JU.get(N) or _a.error('no conozco ese juego: pasale tres colores')
C=[tuple(int(c.strip().lstrip('#')[i:i+2],16) for i in(4,2,0)) for c in P.split(',')] # BGR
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
    c=np.array(C[0],'f4')*np.ones((H,W,1),'f4')
    for m,col in((ce_,C[1]),(bl,C[2])): c=c*(1-m[...,None])+np.array(col,'f4')*m[...,None]
    return np.dstack([c,a*255]).clip(0,255).round().astype('uint8')
def _d(a): return dibujo(*a)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as E
    os.makedirs(ARG.sale,exist_ok=True); L=[(f,k) for f in range(3) for k in range(8)]
    with E(os.cpu_count()) as e: F=list(e.map(_d,L))
    for f in range(3):
        for j in range(4): cv2.imwrite(f'{ARG.sale}/{N}_llama{f+1}_{j+1}.png',np.hstack(F[f*8+j*2:f*8+j*2+2]))
    y=np.linspace(-1,1,128); a=np.exp(-(y/.42)**2)*(1-np.abs(y)**6); z=np.full((128,256,4),255,'uint8'); z[...,3]=(a[:,None]*255).clip(0,255); cv2.imwrite(f'{ARG.sale}/cinta.png',z)
    v=np.zeros((3*256,8*128,3),'f4')
    for q,(f,k) in enumerate(L):
        s=cv2.resize(F[q],(128,256),interpolation=cv2.INTER_AREA).astype('f4'); al=s[...,3:]/255; b=np.array([150,170,120] if k%2 else [44,34,30],'f4'); v[f*256:f*256+256,k*128:k*128+128]=s[...,:3]*al+b*(1-al)
    cv2.imwrite(f'{ARG.sale}/{N}_llamas_ver.jpg',v)
