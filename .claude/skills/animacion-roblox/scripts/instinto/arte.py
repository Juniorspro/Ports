"""arte.py : dibujos del instinto (fuego azul/violeta/celeste, telón, nubes, humo, líneas, ojos). Todo pintado con código, estilo anime propio"""
import numpy as np, cv2, sys
rg=np.random.default_rng(7); A='arte/'
def per(w,h,fx,fy,sem): # ruido suave que repite en los dos ejes: fx,fy = cuántas celdas
    r=np.random.default_rng(sem); g=r.random((fy,fx)); x=np.arange(w)*fx/w; y=np.arange(h)*fy/h; xi=x.astype(int); yi=y.astype(int); a=x-xi; b=y-yi; a=a*a*(3-2*a); b=b*b*(3-2*b); X0,X1=xi%fx,(xi+1)%fx; Y0,Y1=yi%fy,(yi+1)%fy
    return (g[Y0][:,X0]*(1-a)+g[Y0][:,X1]*a)*(1-b)[:,None]+(g[Y1][:,X0]*(1-a)+g[Y1][:,X1]*a)*b[:,None]
def oct(w,h,fx,fy,sem,n=4,p=.5): s=0;t=0;a=1.
def suma(w,h,fx,fy,sem,n=4,p=.55):
    s=np.zeros((h,w)); t=0; a=1.
    for k in range(n): s+=a*per(w,h,fx<<k,fy<<k,sem+k); t+=a; a*=p
    return s/t
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def lee(im,X,Y): h,w=im.shape[:2]; return cv2.remap(im.astype(np.float32),(np.mod(X,w)).astype(np.float32),(np.mod(Y,h)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
def rampa(v,P): # color por escalones suaves: [(umbral,(r,g,b))]
    o=np.zeros(v.shape+(3,)); o[:]=P[0][1]
    for u,c in P[1:]: k=ss(u-.035,u+.035,v)[...,None]; o=o*(1-k)+np.array(c)*k
    return o
def png(n,rgb,a=None):
    im=np.clip(rgb,0,255)[...,::-1]; im=np.dstack([im,np.clip(a,0,1)*255]) if a is not None else im; cv2.imwrite(A+n,im.round().astype(np.uint8)) if n.endswith('png') else cv2.imwrite(A+n,im.round().astype(np.uint8),[1,93])
PAL=[(0,(18,14,70)),(.30,(46,34,150)),(.46,(72,74,226)),(.60,(70,150,250)),(.74,(120,224,255)),(.88,(236,252,255))]
def telon(): # telón de fuego de pantalla completa: vetas verticales, repite en los dos ejes
    N=1024; a=suma(N,N,9,2,11,4); b=suma(N,N,14,3,40,3); w=suma(N,N,3,3,70,3); Y,X=np.mgrid[:N,:N].astype(float); v=lee(a,X+(w-.5)*150,Y+(b-.5)*260); d=lee(b,X+(w-.5)*110,Y*2+(a-.5)*200); f=suma(N,N,40,3,90,3); f=lee(f,X+(w-.5)*150,Y+(b-.5)*200)
    m=v*.55+d*.3+f*.25; m=(m-m.min())/(m.max()-m.min()); m=np.clip((m-.2)/.6,0,1); c=rampa(m,[(0,(24,14,84)),(.22,(52,34,160)),(.40,(92,74,232)),(.52,(70,130,246)),(.66,(74,186,250)),(.80,(142,228,255)),(.93,(238,252,255))]); vi=ss(.55,.8,lee(w,X*1.0,Y*1.0))[...,None]; c=c*(1-.35*vi)+np.array([150,92,240])*.35*vi
    png('telon.jpg',c); al=ss(.45,.85,m); png('telon2.png',c*.75+80,al*.85)
def fuego(): # aura del cuerpo: 16 dibujos de 512 en 4 láminas; el fuego sube una vuelta entera y repite
    N=512; Y,X=np.mgrid[:N,:N].astype(float); u=(X-N/2)/(N/2); v=1-Y/N # v 0 abajo 1 arriba
    a=suma(N,N,9,2,101,4); b=suma(N,N,20,3,140,3); w=suma(N,N,4,2,170,3); z=suma(N,N,34,2,190,2); eq=lambda q:(np.argsort(np.argsort(q.ravel())).reshape(q.shape)/q.size); a,b,z=eq(a),eq(b),eq(z); F=[]
    for k in range(16):
        s=k/16*N; dx=(lee(w,X,Y+s)-.5)*120; n1=lee(a,X+dx,Y+s); n2=lee(b,X+dx+(n1-.5)*60,Y+s*2); n3=lee(z,X+dx*.7,Y+s*2); n=(n1*.52+n2*.30+n3*.18-.5)*2
        an=.60*ss(-.04,.08,v)*(1-.66*ss(.22,.95,v)); d=1-np.abs(u)/np.maximum(an,.02); lam=.34+.86*v
        q=d*1.0+n*lam*1.25-.95*ss(.40,.96,v)-.02; q=np.where(v<.03,q-1.5*(1-v/.03),q); q-=2*ss(.86,1.0,np.abs(u)); q=q-2.6*ss(.70,.985,v)**1.6
        lleno=ss(.0,.06,q); borde=lleno*(1-ss(.14,.55,q)); hueco=ss(.45,1.2,d+.15)*(1-ss(.50,.85,v))
        val=np.clip(.20+.62*n1+.34*n2-.08+.34*borde-.20*np.clip(q,0,1.2)*.5-.16*(1-v),0,1); c=rampa(val,PAL); filo=lleno*(1-ss(.05,.12,q)); c=c*(1-filo[...,None]*.8)+np.array([206,244,255])*filo[...,None]*.8
        al=lleno*(.95-.60*hueco)*ss(0,.05,v); g=cv2.GaussianBlur(lleno*ss(0,.05,v),(0,0),12); h=np.clip(g*.5,0,1)*(1-al); T=al+h; col=(c*al[...,None]+np.array([64,92,255])*h[...,None])/np.maximum(T,1e-4)[...,None]; F.append((col,T))
    for h in range(4):
        C=np.zeros((1024,1024,3)); L=np.zeros((1024,1024))
        for j in range(4): c,al=F[h*4+j]; y,x=j//2*512,j%2*512; C[y:y+512,x:x+512]=c; L[y:y+512,x:x+512]=al
        png(f'fuego{h+1}.png',C,L)
def cielo(): # cúpula: nubes violetas revueltas (repite en x) + remolino para el techo
    W,H=1024,512; Y,X=np.mgrid[:H,:W].astype(float); a=suma(W,H,5,4,201,5); b=suma(W,H,8,6,230,4); n=lee(a,X+(b-.5)*230,Y+(lee(b,X+300,Y)-.5)*170); n=(n-n.min())/(n.max()-n.min()); m=lee(suma(W,H,10,9,260,4),X+(n-.5)*200,Y+(n-.5)*120); q=np.clip(n*.7+m*.4-.05,0,1)
    c=rampa(q,[(0,(9,5,20)),(.3,(24,12,44)),(.45,(48,22,74)),(.58,(84,36,104)),(.7,(118,60,118)),(.83,(150,104,140))]); v=Y/H; g=ss(.55,1,v)[...,None]; c=c*(1-g*.55)+np.array([62,40,66])*g*.55; png('cielo.jpg',c)
    N=1024; Y,X=np.mgrid[:N,:N].astype(float); x,y=(X-N/2)/(N/2),(Y-N/2)/(N/2); r=np.hypot(x,y)+1e-6; t=np.arctan2(y,x)+2.6/(r+.22); U=(t/(2*np.pi))%1*N; V=(np.log(r+.05)*.28%1)*N; a=suma(N,N,6,4,301,5); b=suma(N,N,14,5,330,4); n=lee(a,U,V)*.65+lee(b,U,V+(lee(a,U,V)-.5)*220)*.4; n=(n-n.min())/(n.max()-n.min()); c=rampa(n,[(0,(14,7,30)),(.32,(38,18,64)),(.48,(74,34,104)),(.62,(122,64,140)),(.76,(176,128,186)),(.9,(232,214,240))]); L=ss(1.0,.72,r); k=ss(.16,.0,r)[...,None]; c=c*(1-k)+np.array([240,236,255])*k; png('remolino.png',c,L*ss(.18,.42,n+.25))
def domo(): # techo de nubes con remolino, visto desde abajo: 4 cuartos de 1024
    N=2048; Y,X=np.mgrid[:N,:N].astype(np.float32); x,y=(X-N/2+.5)/(N/2),(Y-N/2+.5)/(N/2); r=np.hypot(x,y)+1e-6; t=np.arctan2(y,x)+1.9/(r+.20)-r*.6; M=1024; U=(t/(2*np.pi))%1*M; V=(np.log(r+.10)*.34%1)*M
    a=suma(M,M,7,4,301,5); b=suma(M,M,18,6,330,4); d=suma(M,M,30,16,350,4); n0=lee(a,U,V); n=n0*.62+lee(b,U+(n0-.5)*60,V+(n0-.5)*220)*.42; n=n*.86+.14*lee(d,U+(n-.5)*160,V+(n-.5)*160); n=(n-n.min())/(n.max()-n.min())
    c=rampa(n,[(0,(9,5,20)),(.30,(24,12,46)),(.42,(46,22,76)),(.52,(80,36,110)),(.62,(122,62,136)),(.73,(170,112,170)),(.86,(222,190,222))]); g=ss(.42,1.0,r)[...,None]; c=c*(1-g*.30)+np.array([70,42,78])*g*.30; k=np.exp(-(r/.085)**2)[...,None]; c=c*(1-k)+np.array([246,240,255])*k; e=(np.exp(-(r/.30)**2)*.35)[...,None]; c=c+np.array([120,96,190])*e
    for i in range(4): yy,xx=i//2*1024,i%2*1024; png(f'domo{i+1}.jpg',c[yy:yy+1024,xx:xx+1024])
def grieta(): # cráter con grietas para el piso
    N=1024; im=np.zeros((N,N),np.uint8); r=np.random.default_rng(31)
    def rama(p,a,L,w,n=0):
        while L>0 and w>.7:
            s=r.uniform(22,54); q=p+np.array([np.cos(a),np.sin(a)])*s; taper(im,p,q,w,w*.86,255); p=q; a+=r.normal(0,.42); L-=s; w*=.88
            if n<2 and r.random()<.42: rama(p,a+r.choice([-1,1])*r.uniform(.5,1.1),L*.55,w*.7,n+1)
    for i in range(15): a=i/15*2*np.pi+r.uniform(-.15,.15); rama(np.array([N/2,N/2])+np.array([np.cos(a),np.sin(a)])*r.uniform(20,90),a,r.uniform(230,440),r.uniform(12,24))
    Y,X=np.mgrid[:N,:N].astype(float); q=np.hypot(X-N/2,Y-N/2)/(N/2); w=suma(N,N,8,8,880,4)-.5; c=1-ss(.20,.42,q+w*.35); al=np.clip(cv2.GaussianBlur(im,(0,0),.8)/255.+c*.80,0,1); png('grieta.png',np.ones((N,N,3))*np.array([22,14,20]),al*.92)
def humo(): # 4 nubes de polvo pintadas bolita por bolita, de atrás para adelante, con luz de arriba y borde que se deshace
    N=512; C=np.zeros((1024,1024,3)); L=np.zeros((1024,1024))
    for j in range(4):
        r=np.random.default_rng(900+j); Y,X=np.mgrid[:N,:N].astype(float); w1=suma(N,N,7,7,640+j,4)-.5; w2=suma(N,N,16,16,660+j,3)-.5; c=np.ones((N,N,3))*np.array([176,172,188.]); al=np.zeros((N,N)); P=[]
        for i in range(70): a=r.uniform(0,2*np.pi); d=r.uniform(0,1)**.62*150; P.append((d+r.uniform(-34,34),256+np.cos(a)*d*1.12,266+np.sin(a)*d*.84,r.uniform(30,62)*(1.45-d/190)))
        for d,px,py,R in sorted(P,reverse=True):
            x=(X-px+w1*46+w2*14)/R; y=(Y-py+w1*-40+w2*14)/R; q=np.hypot(x,y); m=1-ss(.72,1.0,q); l=.52-.40*y-.16*x+.24*np.sqrt(np.maximum(0,1-q*q))-(py-266)/620+w2*.10; l=np.clip(l,0,1); T=lambda b:ss(b-.085,b+.085,l)[...,None]
            k=np.array([134,128,150.])+T(.30)*np.array([38,38,34.])+T(.52)*np.array([36,37,32.])+T(.76)*np.array([34,36,30.]); m=m[...,None]*.93; c=c*(1-m)+k*m; al=al*(1-m[...,0])+m[...,0]
        q=np.hypot((X-256)/1.06,(Y-266)/.92)/236; al=al*(1-ss(.62,1.0,q+w1*.34)); y,x=j//2*N,j%2*N; C[y:y+N,x:x+N]=cv2.GaussianBlur(c,(0,0),1.0); L[y:y+N,x:x+N]=cv2.GaussianBlur(al,(0,0),2)
    png('humo.png',C,L)
def columna(): # luz que sube: núcleo blanco y lenguas celestes que se abren a los costados (se repite para arriba)
    W,H=512,1024; Y,X=np.mgrid[:H,:W].astype(np.float32); x=(X-W/2+.5)/(W/2)
    def rui(kx,ky,s,o=4): # repite en Y
        return lee(suma(1024,1024,kx,ky,s,o),X*2,Y)
    a=rui(5,2,810)-.5; b=rui(14,5,811)-.5; q=np.abs(x+a*.30*np.abs(x)+b*.16*np.abs(x)); n=(rui(16,2,812,4)-.5)*.75+(rui(40,4,813,3)-.5)*.35
    v=1-q*1.12+n*(.35+.9*q); c=rampa(np.clip(v,0,1),[(0,(70,84,220)),(.16,(84,130,255)),(.30,(122,186,255)),(.44,(178,222,255)),(.60,(232,246,255)),(.74,(255,255,255))]); al=ss(.06,.40,v)*(1-ss(.80,1.0,np.abs(x))); png('columna.png',c,al)
def taper(im,p,q,w0,w1,col,n=1): # línea en punta
    p,q=np.array(p,float),np.array(q,float); d=q-p; L=np.linalg.norm(d)+1e-6; m=np.array([-d[1],d[0]])/L; P=np.array([p+m*w0/2,q+m*w1/2,q-m*w1/2,p-m*w0/2]); cv2.fillPoly(im,[np.round(P*16).astype(np.int32)],col,cv2.LINE_AA,4)
def lineas(): # radiales: 3 dibujos en blanco y negro, y diagonales rosas con la sombra del puño
    W,H=1024,576
    for k in range(3):
        r=np.random.default_rng(500+k); im=np.full((H,W,3),(247,246,244),np.uint8); c=np.array([W*(.46+.05*k),H*(.44-.03*k)])
        for _ in range(70):
            a=r.uniform(0,2*np.pi); u=np.array([np.cos(a),np.sin(a)]); L0=r.uniform(150,330)*(1 if abs(u[0])>.5 else .72); w=r.choice([2,3,5,9,26,60],p=[.3,.25,.2,.13,.08,.04]); g=int(r.choice([20,60,120,150])) if w<20 else 128; taper(im,c+u*L0,c+u*900,.3,w*2.2,(g,g,g+4))
        cv2.imwrite(A+f'lin{k+1}.jpg',im,[1,92])
    Y,X=np.mgrid[:H,:W].astype(float); g=np.clip((X*.8+(H-Y)*.5)/(W*.8+H*.5),0,1); c=rampa(g,[(0,(120,8,70)),(.2,(196,18,92)),(.45,(224,44,150)),(.7,(202,66,196)),(.9,(176,96,226))]); im=c[...,::-1].astype(np.uint8).copy(); r=np.random.default_rng(9)
    for _ in range(46): x=r.uniform(-300,W+200); w=r.choice([2,3,6,14,34]); q=(255,240,255) if r.random()<.62 else (90,10,60); y0=r.uniform(-200,H); taper(im,(x,y0+500),(x+560,y0-420),.4,w,q)
    s=np.array([[520,-10],[640,-10],[612,120],[640,210],[560,262],[538,356],[452,420],[418,520],[330,600],[190,600],[300,470],[346,352],[420,300],[446,190],[508,130]],float); cv2.fillPoly(im,[np.round(s).astype(np.int32)],(88,14,60),cv2.LINE_AA); s[:,0]+=40; o=im.copy(); cv2.fillPoly(o,[np.round(s).astype(np.int32)],(70,8,44),cv2.LINE_AA); im=cv2.addWeighted(o,.5,im,.5,0); cv2.imwrite(A+'rosa.jpg',im,[1,92])
def arcos(): # tajos de viento: medialunas finas
    N=512; C=np.full((1024,1024,3),238.); L=np.zeros((1024,1024)); Y,X=np.mgrid[:N,:N].astype(float)
    for j in range(4):
        cx,cy=256+(j%2)*60,900-j*90; R=np.hypot(X-cx,Y-cy); R0=[660,590,520,470][j]; t=(X-30)/(N-60); w=np.clip(np.sin(np.pi*np.clip(t,0,1)),0,1)**.8*[34,20,48,12][j]; d=R0-R; al=ss(0,3,d)*ss(w+2,w*.25,d)*(t>0)*(t<1); y,x=j//2*N,j%2*N; L[y:y+N,x:x+N]=al
    png('arcos.png',C,L)
def estallido(): # anillo amarillo, llamarada y estrella de impacto
    N=512; C=np.zeros((1024,1024,3)); L=np.zeros((1024,1024)); Y,X=np.mgrid[:N,:N].astype(float); x,y=(X-256)/256,(Y-256)/256; r=np.hypot(x,y); t=np.arctan2(y,x)
    a=np.exp(-((r-.62)/.05)**2)+.45*np.exp(-((r-.62)/.13)**2)+np.exp(-(r/.26)**4); c=np.array([238,240,96])*np.ones((N,N,3)); k=np.clip(np.exp(-((r-.62)/.022)**2)+np.exp(-(r/.18)**4),0,1)[...,None]; C[:N,:N]=c*(1-k)+np.array([255,255,226])*k; L[:N,:N]=np.clip(a,0,1)
    n=suma(N,N,5,3,600,4); v=1-Y/N; q=1-np.abs(x)/(.52*np.clip(1-v*.9,.05,1)+.02)+(lee(n,X,Y)-.5)*2.6*v; q=q*ss(0,.12,v); C[:N,N:]=rampa(np.clip(q,0,1),[(0,(214,206,60)),(.3,(244,240,120)),(.55,(255,255,226))]); L[:N,N:]=ss(.02,.12,q)
    p=np.zeros((N,N)); rr=np.random.default_rng(3)
    for i in range(13): a0=i/13*2*np.pi+rr.uniform(-.15,.15); d=np.abs((t-a0+np.pi)%(2*np.pi)-np.pi); p=np.maximum(p,(rr.uniform(.6,1)-r)/(.04+0)*0+np.clip(1-d/(.13*(1-r/rr.uniform(.65,1))).clip(1e-3),0,1))
    p=ss(.0,.35,p*(r<1)); k=np.exp(-(r/.3)**2)[...,None]; C[N:,:N]=np.array([190,226,255])*(1-k)+255*k; L[N:,:N]=np.clip(p+np.exp(-(r/.22)**2),0,1)
    g=np.exp(-(r/.42)**2)*ss(1,.7,r); C[N:,N:]=255.; L[N:,N:]=g; png('estallido.png',C,L)
def ojo(im,cx,cy,s,esp,ab,plata): # un ojo anime; esp=-1 espeja; ab apertura 0..1
    e=lambda P:np.round((np.array(P,float)*[s*esp,s]+[cx,cy])*16).astype(np.int32); T=lambda P,c:cv2.fillPoly(im,[e(P)],c,cv2.LINE_AA,4)
    def curva(P,n=24): P=np.array(P,float); t=np.linspace(0,1,n)[:,None]; return P[0]*(1-t)**3+3*P[1]*t*(1-t)**2+3*P[2]*t*t*(1-t)+P[3]*t**3
    N=(26,20,24,255); y=lambda v:v*ab
    ar=curva([(-1.0,y(.10)+.12*(1-ab)),(-.55,y(-.62)+.12*(1-ab)),(.35,y(-.74)+.14*(1-ab)),(1.05,y(-.10)+.10*(1-ab))]); ba=curva([(1.05,y(-.10)+.10*(1-ab)),(.6,y(.42)+.14*(1-ab)),(-.5,y(.52)+.14*(1-ab)),(-1.0,y(.10)+.12*(1-ab))])
    if ab>.05:
        for_=np.vstack([ar,ba]); T(for_,(250,250,250,255)); m=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(m,[e(for_)],255,cv2.LINE_AA,4); q=im.copy(); c=(int(cx+s*esp*.08),int(cy-s*.06*ab)); R=int(s*.47)
        if plata: cv2.circle(q,c,R,(96,84,78,255),-1,cv2.LINE_AA); cv2.circle(q,c,int(R*.86),(226,216,206,255),-1,cv2.LINE_AA); cv2.ellipse(q,(c[0],c[1]+int(R*.25)),(int(R*.72),int(R*.55)),0,0,360,(255,250,240,255),-1,cv2.LINE_AA); cv2.circle(q,c,int(R*.30),(120,108,100,255),-1,cv2.LINE_AA); cv2.circle(q,c,int(R*.15),(40,34,32,255),-1,cv2.LINE_AA)
        else: cv2.circle(q,c,R,(30,34,52,255),-1,cv2.LINE_AA); cv2.circle(q,c,int(R*.84),(66,96,150,255),-1,cv2.LINE_AA); cv2.ellipse(q,(c[0],c[1]+int(R*.3)),(int(R*.66),int(R*.5)),0,0,360,(110,150,206,255),-1,cv2.LINE_AA); cv2.circle(q,c,int(R*.42),(22,24,34,255),-1,cv2.LINE_AA)
        cv2.circle(q,(c[0]-int(R*.34),c[1]-int(R*.36)),int(R*.2),(255,255,255,255),-1,cv2.LINE_AA); so=curva([(-1.0,y(.10)),(-.55,y(-.5)),(.35,y(-.6)),(1.05,y(-.05))])+[0,.16*ab]; cv2.fillPoly(q,[e(np.vstack([ar,so[::-1]]))],(188,176,184,255) if not plata else (170,150,150,255),cv2.LINE_AA,4); k=(m/255.)[...,None]; im[:]=(q*k+im*(1-k)).astype(np.uint8)
    g=.16+.05*ab; up=ar.copy(); up[:,1]-=g*np.sin(np.linspace(.25,np.pi*.86,len(ar))); T(np.vstack([ar+[0,.05],up[::-1]]),N); T(np.array([ar[-1],ar[-1]+[.20,-.12],ar[-4]]),N)
    if ab<.3: T(np.vstack([ba+[0,.02],(ba-[0,.07])[::-1]]),N)
    w=.10 if not plata else .13; T([(-1.02,-.62 if not plata else -.34),(.2,-1.02 if not plata else -.98),(1.2,-.86 if not plata else -1.18),(1.22,-.72 if not plata else -1.0),(.22,-.82 if not plata else -.70),(-.98,-.42 if not plata else -.06)],N)
def ojos():
    C=np.zeros((1024,1024,4),np.uint8) # 4 filas de 256: cerrado, medio, abierto (civil) y plata (despierto)
    for j,(ab,pl) in enumerate(((0.02,0),(.45,0),(1,0),(.74,1))):
        f=np.zeros((512,2048,4),np.uint8); y=290
        for esp,cx in((1,1024+400),(-1,1024-400)): ojo(f,cx,y,235,esp,ab,pl)
        if pl: 
            for esp in(1,-1): cv2.polylines(f,[np.array([[1024+esp*70,250],[1024+esp*58,330]])],False,(60,40,60,150),7,cv2.LINE_AA)
        q=f.astype(np.float32); q[...,:3]*=q[...,3:]/255; q=cv2.resize(q,(1024,256),interpolation=cv2.INTER_AREA); q[...,:3]/=np.maximum(q[...,3:]/255,1e-4); C[j*256:j*256+256]=np.clip(q,0,255)
    cv2.imwrite(A+'ojos.png',C)
def roca(): # piedra marrón con grietas (celdas) para piso y paredes; repite
    N=1024; r=np.random.default_rng(77); P=r.random((150,2))*N; Y,X=np.mgrid[:N,:N].astype(np.float32); w=suma(N,N,6,6,700,4); w2=suma(N,N,6,6,720,4); X2=X+(w-.5)*150; Y2=Y+(w2-.5)*150; d1=np.full((N,N),1e9,np.float32); d2=d1.copy(); I=np.zeros((N,N),int)
    for i,(px,py) in enumerate(P): d=np.hypot((X2-px+N/2)%N-N/2,((Y2-py+N/2)%N-N/2)*1.5).astype(np.float32); k=d<d1; d2=np.where(k,d1,np.minimum(d2,d)); d1=np.where(k,d,d1); I=np.where(k,i,I)
    e=d2-d1; t=r.uniform(.72,1.12,150)[I]; f=suma(N,N,10,10,740,5); lu=t*(.78+.5*f); c=np.array([128,96,74])*lu[...,None]; luz=ss(3,13,e)*(1-ss(13,26,e)); gx=np.roll(e,3,0)-np.roll(e,-3,0); c*=(1+.32*luz*np.sign(gx))[...,None]; g=1-ss(1.5,8,e); c=c*(1-g[...,None]*.86)+np.array([26,15,20])*g[...,None]*.86; png('roca.jpg',c)
    w=suma(N,N,5,3,800,3); a=lee(suma(N,N,22,2,760,4),X+(w-.5)*120,Y); b=suma(N,N,5,2,780,4); e=lee(suma(N,N,40,5,790,3),X+(w-.5)*120,Y); q=a*.6+b*.35+e*.3; q=(q-q.min())/(q.max()-q.min()); g=np.abs(np.roll(q,5,1)-np.roll(q,-5,1)); q=np.clip((q-.12)/.76,0,1); c=rampa(q,[(0,(24,14,20)),(.3,(56,38,38)),(.45,(94,68,56)),(.62,(132,98,74)),(.8,(168,130,96))]); c*=(1-.75*ss(.10,.24,g))[...,None]; l=np.roll(q,-4,1)-np.roll(q,4,1); c*=(1+.5*np.clip(l,-.35,.35))[...,None]; png('pared.jpg',c)
def hoja():
    F=['fuego2.png','fuego1.png','cielo.jpg','remolino.png','humo.png','lin1.jpg','rosa.jpg','arcos.png','estallido.png','ojos.png','roca.jpg','pared.jpg']; I=[]
    for f in F:
        q=cv2.imread(A+f,-1).astype(float); q=q if q.shape[2]==3 else q[...,:3]*q[...,3:]/255+np.array([70,52,60])*(1-q[...,3:]/255); s=np.full((300,480,3),40.); k=min(300/q.shape[0],480/q.shape[1]); q=cv2.resize(q,None,fx=k,fy=k,interpolation=cv2.INTER_AREA); s[:q.shape[0],:q.shape[1]]=q; I.append(s)
    cv2.imwrite('ref/arte.jpg',np.vstack([np.hstack(I[i:i+4]) for i in range(0,12,4)]),[1,85])
if __name__=='__main__':
    T=dict(columna=columna,domo=domo,grieta=grieta,telon=telon,fuego=fuego,cielo=cielo,humo=humo,lineas=lineas,arcos=arcos,estallido=estallido,ojos=ojos,roca=roca)
    for k in (sys.argv[1:] or T): T[k]()
    hoja()
