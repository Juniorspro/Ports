"""cielos pintados a pinceladas (estilo película de animación pintada): python3 pinta.py nombre [ancho] -> nombre.png . u = giro antihorario, v = 90° arriba a -6° abajo"""
import sys,numpy as np,cv2
W=int(sys.argv[2]) if len(sys.argv)>2 else 2048; H=W*3//8; E=W/2048; SOL=(228.,48.)
def hx(s): return np.array([int(s[i:i+2],16) for i in (0,2,4)],np.float32)/255
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
u=(np.arange(W)+.5)/W*360; el=90-(np.arange(H)+.5)/H*96; U,EL=np.meshgrid(u,el); Dx,Dy,Dz=np.cos(np.radians(EL))*np.cos(np.radians(U)),np.cos(np.radians(EL))*np.sin(np.radians(U)),np.sin(np.radians(EL)); DD=np.stack([Dx,Dy,Dz],-1).astype(np.float32)
def dirv(a,e): a,e=np.radians(a),np.radians(e); return np.array([np.cos(e)*np.cos(a),np.cos(e)*np.sin(a),np.sin(e)],np.float32)
def ruido(P,sem): # ruido de gradiente 3D
    rg=np.random.default_rng(sem); pe=rg.permutation(256); pe=np.concatenate([pe,pe]); g=rg.normal(size=(256,3)).astype(np.float32); g/=np.linalg.norm(g,axis=1,keepdims=True); i=np.floor(P).astype(int); f=(P-i).astype(np.float32); w=f*f*f*(f*(f*6-15)+10); i&=255; r=0
    for a in (0,1):
        for b in (0,1):
            for c in (0,1):
                h=pe[pe[(i[...,0]+a)&255]+((i[...,1]+b)&255)]; h=pe[h+((i[...,2]+c)&255)]; v=(g[h]*(f-np.array([a,b,c],np.float32))).sum(-1); r=r+v*(w[...,0] if a else 1-w[...,0])*(w[...,1] if b else 1-w[...,1])*(w[...,2] if c else 1-w[...,2])
    return r
def fbm(P,sem,o=5,g=.5): return sum(ruido(P*2**k+k*7.3,sem+k)*g**k for k in range(o))
def grad(par): # par: [(elevación, color)...] mezcla en luz lineal
    e=np.array([p[0] for p in par],np.float32); c=np.array([hx(p[1])**2.2 for p in par]); o=np.argsort(e); return (np.stack([np.interp(EL,e[o],c[o,k]) for k in range(3)],-1)**(1/2.2)).astype(np.float32)
def mez(a,b,k): k=np.clip(k,0,1)[...,None] if np.ndim(k)==2 else k; return a+(b-a)*k
def nubes(sem,esc,cub,alt,sua=.16,luz=SOL,est=(1,1,2.4),turb=.5): # densidad y luz de una capa de nubes; esc: tamaño, cub: cuánto tapan, alt: (desde, hasta) elevación
    P=DD*np.array(est,np.float32)*esc; q=fbm(P*.6,sem+50,3); P=P+np.stack([q,np.roll(q,W//5,1),-q],-1)*turb; d=fbm(P,sem); L=dirv(*luz)*np.array(est,np.float32)*.16*esc**.5; d2=fbm(P+L*.5,sem,4); m=ss(alt[0]-6,alt[0]+4,EL)*(1-ss(alt[1]-14,alt[1]+6,EL)); x=d+cub; k=ss(0,sua,x)*m; l=np.clip((d-d2)*2.6+.5,0,1); return k,l,np.clip(x,0,1)
def pinceles(rg,n=14): # cerdas: manchas alargadas con rayas y puntas gastadas
    out=[]
    for _ in range(n):
        h,w=48,160; y=np.linspace(-1,1,h)[:,None]; x=np.linspace(-1,1,w)[None]; ce=cv2.GaussianBlur(rg.random((h,1)).astype(np.float32),(1,3),0); ce=(ce-ce.min())/(np.ptp(ce)+1e-6); lar=cv2.resize(rg.random((h,7)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC); cur=.18*rg.normal()*x**2; a=np.clip((1-np.abs(y+cur)**2.6)*3,0,1)*np.clip((1-np.abs(x)-.32*(1-ce)*rg.random()-.10*rg.random((h,1)))*6,0,1)*np.clip(.62+.6*ce-.55*lar*(x+1)/2,0,1); out.append(cv2.GaussianBlur(a.astype(np.float32),(3,3),0))
    return out
def pinta(T,sem=1,capas=((150,1.0,.0),(74,1.0,.035),(36,.95,.05),(18,.85,.07)),jit=.035,ang=None,vivo=None,fuerza=1.):
    """T: imagen buscada 0..1. Pinta de lo grueso a lo fino; donde ya se parece no insiste, y así quedan las pinceladas grandes a la vista"""
    rg=np.random.default_rng(sem); B=pinceles(rg); M=int(180*E); cvs=cv2.GaussianBlur(np.concatenate([T[:,-M:],T,T[:,:M]],1),(0,0),30*E).astype(np.float32); TT=np.concatenate([T[:,-M:],T,T[:,:M]],1).astype(np.float32); WW=W+2*M
    g=cv2.GaussianBlur(TT.mean(-1),(0,0),7*E); gx,gy=cv2.Sobel(g,cv2.CV_32F,1,0),cv2.Sobel(g,cv2.CV_32F,0,1); gx,gy=cv2.GaussianBlur(gx,(0,0),9*E),cv2.GaussianBlur(gy,(0,0),9*E); A=np.arctan2(gx,-gy) # a lo largo de los bordes
    if ang is not None: ag=np.concatenate([ang[:,-M:],ang,ang[:,:M]],1); fz=np.clip(np.hypot(gx,gy)*60,0,1); A=np.arctan2(np.sin(A)*fz+np.sin(ag)*(1-fz)*1.0,np.cos(A)*fz+np.cos(ag)*(1-fz))
    n=0
    for L,al,um in capas:
        L=L*E; ref=cv2.GaussianBlur(TT,(0,0),max(L*.12,.7)); ps=max(L*.30,2.2); Y,X=np.mgrid[0:H:ps,0:WW:ps]; Y=(Y+rg.uniform(-.5,.5,Y.shape)*ps).ravel(); X=(X+rg.uniform(-.5,.5,X.shape)*ps).ravel(); o=rg.permutation(len(X))
        for i in o:
            y,x=int(np.clip(Y[i],0,H-1)),int(np.clip(X[i],0,WW-1)); e=90-(y+.5)/H*96; ce=max(np.cos(np.radians(e)),.13)
            if rg.random()>ce**.8*1.15: continue # arriba las pinceladas se estiran a lo ancho: hacen falta menos
            c=ref[y,x]; 
            if um and np.abs(cvs[y,x]-c).max()<um: continue
            c=c+rg.normal(0,jit,3)*.6+rg.normal(0,jit); 
            if vivo is not None and rg.random()<vivo[1]: c=mez(c,vivo[0][rg.integers(len(vivo[0]))],rg.uniform(.10,.34))
            b=B[rg.integers(len(B))]; l=L*rg.uniform(.7,1.25); an=l*rg.uniform(.22,.34); a=A[y,x]+rg.normal(0,.16); ca,sa=np.cos(a),np.sin(a); hh,ww=b.shape; sx,sy=l/ww,an/hh
            m=np.array([[ca*sx/ce,-sa*sy/ce,0],[sa*sx,ca*sy,0]],np.float32); ex=(abs(m[0,0])*ww+abs(m[0,1])*hh)/2+2; ey=(abs(m[1,0])*ww+abs(m[1,1])*hh)/2+2; x0,x1,y0,y1=int(max(x-ex,0)),int(min(x+ex,WW)),int(max(y-ey,0)),int(min(y+ey,H))
            if x1-x0<2 or y1-y0<2: continue
            m[0,2]=x-x0-m[0,0]*ww/2-m[0,1]*hh/2; m[1,2]=y-y0-m[1,0]*ww/2-m[1,1]*hh/2; k=cv2.warpAffine(b,m,(x1-x0,y1-y0),flags=cv2.INTER_AREA if sx<.4 else cv2.INTER_LINEAR)[...,None]*al*fuerza; r=cvs[y0:y1,x0:x1]; r+=(c-r)*k; n+=1
    o=cvs[:,M:M+W].copy(); f=ss(0,60*E,np.arange(W))[None,:,None]; o2=np.roll(o,W//2,1); return np.clip(o,0,1),n
def disco(a,e,r): c=np.degrees(np.arccos(np.clip(DD@dirv(a,e),-1,1))); return c
def cenit(C,g=74): k=ss(g,88,EL)[...,None]; return C+(C[:int(H*.06)].mean((0,1))-C)*k*.85
def estrellas(C,rg,n,cols,emin=6,tapa=None):
    for _ in range(n):
        e=np.degrees(np.arcsin(rg.uniform(np.sin(np.radians(emin)),.97))); x,y=rg.uniform(0,W),(90-e)/96*H; ce=np.cos(np.radians(e)); r=E*rg.choice([.8,1.0,1.4,2.2,3.2],p=[.42,.3,.17,.08,.03]); yi,xi=int(y),int(x)
        if tapa is not None and tapa[min(yi,H-1),min(xi,W-1)]>.35: continue
        R=int(r*4+3); Rx=int(R/ce)+1; ys=np.arange(max(yi-R,0),min(yi+R+1,H)); xs=np.arange(xi-Rx,xi+Rx+1); dy=(ys-y)[:,None]; dx=((xs-x)*ce)[None]; d=np.hypot(dx,dy); k=np.clip(r+.5-d,0,1)+.30*np.exp(-(d/(r*2.2))**2)
        if r>2*E: k=np.maximum(k,np.exp(-np.abs(dy)/(.5*E))*np.clip(1-np.abs(dx)/(r*3.6),0,1)*.8); k=np.maximum(k,np.exp(-np.abs(dx)/(.5*E))*np.clip(1-np.abs(dy)/(r*3.6),0,1)*.8)
        c=cols[rg.integers(len(cols))]; q=xs%W; C[ys[:,None],q[None]]+= (c-C[ys[:,None],q[None]])*np.clip(k,0,1)[...,None]
    return C
def corrido(C,px): # los tonos apenas corridos, como una impresión pintada
    p=int(round(px*E)); 
    if p<1: return C
    O=C.copy(); O[...,0]=np.roll(C[...,0],p,1); O[...,2]=np.roll(C[...,2],-p,1); return C*.45+O*.55
def horiz(sem,amp=1.): return (np.pi*0+.22*np.sin(np.radians(U*3+sem*40))*np.cos(np.radians(EL*4)))*amp

def noche():
    C=grad([(90,'0b0a2c'),(60,'14114a'),(38,'2a1a78'),(20,'5a26a0'),(8,'a838b0'),(1,'ee5aa8'),(-6,'ff8a9a')]); az=np.cos(np.radians(U-70)); C=mez(C,np.broadcast_to(hx('12c8d8'),C.shape),(ss(26,-2,EL)*np.clip(az,0,1)**2*.55)); md=disco(228,42,9); C=mez(C,np.broadcast_to(hx('8f6cff'),C.shape),np.exp(-(md/22)**2)*.55); C=mez(C,np.broadcast_to(hx('d8b6ff'),C.shape),np.exp(-(md/12.5)**2)*.45)
    tapa=np.zeros((H,W),np.float32); lu=(228,42)
    r=11.5; P=fbm(DD*9,5,4); cr=ss(.02,.16,P)*.55+ss(.10,.22,ruido(DD*22,9))*.3; mo=mez(np.broadcast_to(hx('fff4e6'),C.shape),np.broadcast_to(hx('c79be8'),C.shape),cr); bor=ss(r-5,r,md); mo=mez(mo,np.broadcast_to(hx('ffc6e4'),C.shape),bor*.55); C=mez(C,mo,ss(r+.35,r-.35,md)); tapa=np.maximum(tapa,ss(r+3,r,md))
    k1,l1,_=nubes(11,1.7,.02,(4,64),.20,lu); k1=k1*(1-.93*np.exp(-(md/17)**4)); c1=mez(np.broadcast_to(hx('2b1660'),C.shape),np.broadcast_to(hx('8a4ae0'),C.shape),l1); c1=mez(c1,np.broadcast_to(hx('ff7ad0'),C.shape),ss(.62,.95,l1)*.8); C=mez(C,c1,k1*.80)
    k2,l2,x2=nubes(31,2.3,-.02,(-6,30),.12,lu); k2=k2*(1-.8*np.exp(-(md/14)**4)); c2=mez(np.broadcast_to(hx('3a1470'),C.shape),np.broadcast_to(hx('d04ab8'),C.shape),l2); c2=mez(c2,np.broadcast_to(hx('ffb08a'),C.shape),ss(.66,1,l2)*.9); c2=mez(c2,np.broadcast_to(hx('18d0e0'),C.shape),ss(.42,.18,l2)*.30*ss(24,4,EL)); C=mez(C,c2,k2*.95)
    O,n=pinta(C,3,jit=.028,ang=horiz(1),vivo=([hx('24d6ea'),hx('ff4fb0'),hx('7a4dff')],.12)); rg=np.random.default_rng(8); O=estrellas(O,rg,900,[hx('ffffff'),hx('ffd6f4'),hx('b8f0ff'),hx('fff0b8')],8,np.maximum(tapa,np.maximum(k1*.9,k2)))
    return corrido(cenit(O),1.6)
def neon():
    C=grad([(90,'0f2a78'),(66,'1d4fa8'),(48,'1fa0c0'),(34,'6a78d8'),(22,'c04ac8'),(12,'ff4f8e'),(4,'ff8a4a'),(-1,'ffd06a'),(-6,'ffe08a')]); az=np.clip(np.cos(np.radians(U-228)),-1,1); C=mez(C,np.broadcast_to(hx('5a2ab0'),C.shape),(ss(.2,-1,az)*ss(44,0,EL))*.55); C=mez(C,np.broadcast_to(hx('ff6a3c'),C.shape),np.clip(az,0,1)**6*ss(26,2,EL)*.55); sd=disco(228,13,8)
    for r,k,c in ((34,.22,'ff9a5a'),(24,.26,'ffb45a'),(16,.36,'ffd27a')): C=mez(C,np.broadcast_to(hx(c),C.shape),ss(r+1.2,r-1.2,sd)*k)
    C=mez(C,np.broadcast_to(hx('fff6d8'),C.shape),ss(9.3,8.7,sd)); lu=(228,16)
    k0,l0,_=nubes(71,1.2,-.02,(28,86),.26,lu,(1,1,1.6)); c0=mez(np.broadcast_to(hx('3a4fc0'),C.shape),np.broadcast_to(hx('ff9ac8'),C.shape),l0); C=mez(C,c0,k0*.72)
    k1,l1,_=nubes(23,1.6,.05,(12,58),.18,lu,(1,1,3.)); k1=k1*(1-.92*np.exp(-(sd/13.5)**4)); c1=mez(np.broadcast_to(hx('6a2aa8'),C.shape),np.broadcast_to(hx('ff5f9a'),C.shape),l1); c1=mez(c1,np.broadcast_to(hx('ffc46a'),C.shape),ss(.60,.92,l1)); c1=mez(c1,np.broadcast_to(hx('25c8d8'),C.shape),ss(.36,.10,l1)*.45); C=mez(C,c1,k1*.92)
    k2,l2,_=nubes(47,2.6,-.03,(-6,18),.10,lu,(1,1,5.)); k2=k2*(1-.75*np.exp(-(sd/11)**4)); c2=mez(np.broadcast_to(hx('7a2a90'),C.shape),np.broadcast_to(hx('ff7a5a'),C.shape),l2); C=mez(C,c2,k2*.85)
    O,n=pinta(C,5,jit=.03,ang=horiz(2),vivo=([hx('1fd8d8'),hx('ff3f90'),hx('ffd04a'),hx('6a3cff')],.13)); return corrido(cenit(O),1.6)
def acuarela():
    C=grad([(90,'8fa8e8'),(62,'b4b0f0'),(44,'d8b8f0'),(28,'f6c0dc'),(14,'ffd0c8'),(4,'fff0d0'),(-6,'fff6e4')]); q=fbm(DD*1.5,91,5); C=mez(C,np.broadcast_to(hx('8ee6d0'),C.shape),ss(.02,.34,q)*.75*ss(-4,14,EL)); q2=fbm(DD*1.3+9,97,5); C=mez(C,np.broadcast_to(hx('ff9ec8'),C.shape),ss(.04,.36,q2)*.70); q3=fbm(DD*1.9+4,103,5); C=mez(C,np.broadcast_to(hx('7a9cf0'),C.shape),ss(.08,.40,q3)*.55)
    k1,l1,x1=nubes(113,1.7,.05,(2,72),.10,SOL,(1,1,1.7),.8); c1=mez(np.broadcast_to(hx('d6c2f2'),C.shape),np.broadcast_to(hx('fffaf4'),C.shape),ss(.2,.6,l1)); C=mez(C,c1,k1*.80); bor=np.clip(k1*(1-k1)*4,0,1); C=mez(C,np.broadcast_to(hx('9a86dc'),C.shape),bor*.34) # borde de pigmento, como cuando se seca
    O,n=pinta(C,9,capas=((190,.8,.0),(96,.6,.03),(44,.5,.05)),jit=.022,ang=horiz(3)+.5,vivo=([hx('ff8ac0'),hx('70e0d0'),hx('8a8cf8'),hx('ffe08a')],.16)); O=cv2.GaussianBlur(O.astype(np.float32),(0,0),1.1*E); O=O*.72+C*.28; rg=np.random.default_rng(4); pa=cv2.resize(rg.normal(0,1,(H//2,W//2)).astype(np.float32),(W,H)); O=O+pa[...,None]*.010
    return cenit(np.clip(O,0,1))
def pintado(): # día: azul fuerte y nubes enormes a brochazos
    C=grad([(90,'0f4fb8'),(60,'1a74d8'),(38,'2f9cec'),(20,'6cc6f4'),(8,'b4e4f2'),(1,'fbead0'),(-6,'ffe6c4')]); sd=disco(*SOL,6); C=mez(C,np.broadcast_to(hx('fff3c8'),C.shape),np.exp(-(sd/20)**2)*.60); C=mez(C,np.broadcast_to(hx('fffdf0'),C.shape),ss(5.6,4.6,sd))
    k0,l0,_=nubes(141,1.1,-.04,(38,86),.30,SOL,(1,1,1.4)); C=mez(C,np.broadcast_to(hx('d6f0ff'),C.shape),k0*.45)
    k1,l1,x1=nubes(131,1.45,.02,(3,50),.09,SOL,(1,1,1.5),.45); c1=mez(np.broadcast_to(hx('6a7fd0'),C.shape),np.broadcast_to(hx('f3e4f0'),C.shape),ss(.12,.52,l1)); c1=mez(c1,np.broadcast_to(hx('fffaf0'),C.shape),ss(.5,.8,l1)); c1=mez(c1,np.broadcast_to(hx('ffc9a8'),C.shape),ss(16,2,EL)*.45); C=mez(C,c1,k1*.97)
    O,n=pinta(C,13,jit=.026,ang=horiz(4),vivo=([hx('ff9ac0'),hx('40d8e8'),hx('ffd884'),hx('5a6cf0')],.09)); return corrido(cenit(O),1.2)
def portal(): # multiverso: un remolino de colores que gira alrededor de un punto alto
    a0,e0=228,46; r=disco(a0,e0,1); f=dirv(a0,e0); ex=np.cross([0,0,1],f); ex/=np.linalg.norm(ex); ey=np.cross(f,ex); th=np.arctan2(DD@ey.astype(np.float32),DD@ex.astype(np.float32)); esp=th+np.log(np.maximum(r,.6))*1.55
    q=fbm(np.stack([np.cos(esp)*1.6,np.sin(esp)*1.6,r/26],-1).astype(np.float32),201,5,.55); q2=fbm(np.stack([np.cos(esp)*3.4,np.sin(esp)*3.4,r/14+5],-1).astype(np.float32),211,4); C=mez(np.broadcast_to(hx('0c0826'),DD.shape),np.broadcast_to(hx('3a14a0'),DD.shape),ss(-.30,.25,q))
    for c,a,b,k in (('e01a90',.02,.30,.95),('ff6a2a',.18,.42,.9),('12c4e8',-.10,-.36,.9),('2ae0a0',-.26,-.50,.6)): C=mez(C,np.broadcast_to(hx(c),DD.shape),ss(a,b,q)*k)
    C=mez(C,np.broadcast_to(hx('fff0b0'),DD.shape),ss(.20,.42,q2)*.55*ss(100,14,r)); C=mez(C,np.broadcast_to(hx('fffbe8'),DD.shape),np.exp(-(r/7.)**2)); C=mez(C,np.broadcast_to(hx('ff8ad8'),DD.shape),np.exp(-((r-13)/4.5)**2)*.6); C=mez(C,grad([(90,'0c0826'),(14,'2a1070'),(4,'c02a98'),(-6,'ff7a7a')]),ss(20,-2,EL)*.85)
    # dirección de la pincelada: sigue el remolino, calculada en la imagen
    ph=(esp); gx=np.gradient(np.unwrap(ph,axis=1),axis=1)*np.cos(np.radians(EL)).clip(.13)**-1; gy=np.gradient(np.unwrap(ph,axis=0),axis=0); ang=np.arctan2(gx,-gy); O,n=pinta(C,17,jit=.03,ang=ang,vivo=([hx('20e0f0'),hx('ff3a9a'),hx('ffd23a'),hx('8a4cff')],.16)); rg=np.random.default_rng(12); O=estrellas(O,rg,420,[hx('ffffff'),hx('ffd6f4'),hx('b8f0ff')],10); return corrido(cenit(O,80),2.2)
if __name__=='__main__':
    k=sys.argv[1]; O=globals()[k](); cv2.imwrite(k+'.png',(np.clip(O,0,1)*255+.5).astype(np.uint8)[...,::-1]); print(k,'listo')
