"""pinta2.py [nombres…] : dibujos propios del Vacío Infinito, hechos por código (1024, bordes nítidos): agujero, manchas, rayas, tinta, figura, burbuja, perla"""
import numpy as np,cv2,sys,math; from concurrent.futures import ProcessPoolExecutor as PP
D='/tmp/claude-0/s/948791003206/scratchpad/o13/dib2/'; pi=math.pi
def ru(h,w,f,rg,per=False): # ruido suave de f celdas a lo alto
    a=max(2,int(round(f))); b=max(2,int(round(f*w/h))); g=rg.random((a+3,b+3)).astype(np.float32)
    if per: g[:,-3:]=g[:,:3]
    y,x=np.mgrid[0:h,0:w].astype(np.float32); return cv2.remap(g,1+x*b/w,1+y*a/h,cv2.INTER_CUBIC)
def fbm(h,w,f,n,rg,g=.5,dx=0):
    s=np.zeros((h,w),np.float32); k=1.; t=0
    for i in range(n): s+=k*ru(h,w,min(f*2**i,h/3),rg); t+=k; k*=g
    return s/t-.5
def guarda(n,rgb,a,size=(1024,1024)):
    im=np.dstack([np.clip(rgb,0,1)[...,::-1],np.clip(a,0,1)]).astype(np.float32)
    pm=im.copy(); pm[...,:3]*=pm[...,3:]; pm=cv2.resize(pm,size,interpolation=cv2.INTER_AREA); al=np.maximum(pm[...,3:],1e-4); pm[...,:3]=np.where(pm[...,3:]>.004,pm[...,:3]/al,pm[...,:3]*0+cv2.resize(im[...,:3],size,interpolation=cv2.INTER_AREA)); cv2.imwrite(D+n+'.png',(np.clip(pm,0,1)*255).round().astype(np.uint8)); print(n,flush=True)
def mancha(h,w,campo,rg,gotas=900,esc=1.,borde=.10):
    """tinta blanca: campo>0 es blanco; gotas redondas blancas y negras apiñadas sobre el borde"""
    m=(campo>0).astype(np.uint8); d1=cv2.distanceTransform(m,cv2.DIST_L2,5); d0=cv2.distanceTransform(1-m,cv2.DIST_L2,5)
    for lado,d,v in((0,d0,1),(1,d1,0)):
        pr=np.exp(-d/(h*borde*(.10 if lado==0 else .13)))*(d>0); pr=pr.ravel()/pr.sum(); id_=rg.choice(h*w,int(gotas*(.9 if lado==0 else 1.1)),p=pr); r=np.clip((rg.pareto(1.9,len(id_))+.40)*h*.0030*esc*(1. if lado==0 else 1.15),1.2,h*.017*esc)
        for q,rr in zip(id_,r):
            y,x=divmod(int(q),w); cv2.ellipse(m,(x,y),(int(rr*rg.uniform(.8,1.15))+1,int(rr*rg.uniform(.8,1.15))+1),rg.uniform(0,180),0,360,int(v),-1)
            if rr>h*.007:
                for _ in range(rg.integers(2,6)): a=rg.uniform(0,2*pi); e=rr*rg.uniform(.9,1.7); cv2.circle(m,(int(x+math.cos(a)*e),int(y+math.sin(a)*e)),max(1,int(rr*rg.uniform(.12,.42))),int(v),-1)
    return m.astype(np.float32)
def pinta_m(n,campo,rg,sem_gris=.10,col=(1,1,1),**k):
    h,w=campo.shape; m=mancha(h,w,campo,rg,**k); d=cv2.distanceTransform((m>.5).astype(np.uint8),cv2.DIST_L2,5)/h; g=fbm(h,w,3,5,rg)
    c=1-sem_gris*(.5+1.6*g)-.16*np.exp(-d/.004); rgb=np.dstack([c*col[0]*.985,c*col[1]*.985,c*col[2]]); return rgb,m
H,W=1152,2048
def ejes(): y,x=np.mgrid[0:H,0:W].astype(np.float32); return x/W,y/H
def manchaA(q=0): # banda en diagonal que nace en el agujero y se abre a la derecha
    rg=np.random.default_rng(5); x,y=ejes(); cen=.80-.36*np.clip(x,0,.62)/.62-.10*np.clip(x-.62,0,1); an=.035+.055*np.clip(x/.5,0,1)+.30*np.clip((x-.58)/.3,0,1)**1.3
    f=1-np.abs(y-cen+.10*np.clip((x-.6)/.4,0,1))/an; f=np.maximum(f,1-np.hypot((x-.06)/.09,(y-.02)/.20)); f=np.maximum(f,.75-np.hypot((x-.93)/.05,(y-.90)/.07)); f=np.maximum(f,.7-np.hypot((x-.02)/.06,(y-.45)/.14))
    n=fbm(H,W,7,6,rg,.58); return pinta_m('',f*.55+n*1.55-q,rg,gotas=1300,esc=1.05)
def manchaB(q=0): # marco: las cuatro esquinas y una columna que baja por el medio
    rg=np.random.default_rng(11); x,y=ejes(); a=(x-.5)*16/9; b=y-.5; f=np.hypot(a*.92,b*1.25)-.60; f=np.maximum(f,.075-np.abs(x-.565-.10*(y-.3)-.03*np.sin(y*9))*1.5); f=np.maximum(f,.10-np.hypot((x-.33)*1.7,(y-.66)*1.1)); f=np.where((np.hypot(a+.06,b+.04)<.17)&(x<.54),-1,f)
    n=fbm(H,W,6,6,rg,.6); return pinta_m('',f*1.35+n*1.35-.05-q,rg,gotas=2300,esc=1.1)
def manchaC(q=0): # espuma pareja, con un claro a la izquierda del centro
    rg=np.random.default_rng(23); x,y=ejes(); a=(x-.42)*16/9; b=y-.52; f=np.clip(np.hypot(a,b)-.16,-.3,.22)*1.5-.55*np.clip(x-.80,0,1)
    n=fbm(H,W,6.5,6,rg,.62); return pinta_m('',f*.75+n*1.75-.02-q,rg,gotas=3000,esc=1.15,borde=.13)
def manchaD(q=0): # nubarrón blanco grande arriba, para las tomas de cerca
    rg=np.random.default_rng(31); x,y=ejes(); f=.24-np.abs(y-.36-.06*np.sin(x*6))*.95
    n=fbm(H,W,5,6,rg,.6); return pinta_m('',f*.75+n*1.8-.01-q,rg,gotas=1500,esc=1.35)
def h_manchas(i):
    fs=(manchaA,manchaB,manchaC,manchaD)
    if i<4: r,a=fs[i](); guarda('gj_mancha'+'ABCD'[i],r,a)
    else: # cómo nacen: un cuadro antes, todavía rotas (A arriba, B abajo)
        s=[f(.40 if j==0 else .34) for j,f in enumerate((manchaA,manchaB))]; guarda('gj_crece',np.vstack([v[0] for v in s]),np.vstack([v[1] for v in s]))
def agujero():
    n=2048; y,x=np.mgrid[0:n,0:n].astype(np.float32); u=(x/n-.5)*2*1.42; v=(y/n-.5)*2*1.42; r=np.hypot(u,v*1.0); th=np.arctan2(-v,u); rg=np.random.default_rng(3)
    def pol(fa,fr,sem,tor,oct=4): # ruido en polares: hebras alrededor del disco
        rg=np.random.default_rng(sem); s=0; k=1.
        for i in range(oct):
            A=int(fa*2**i); R_=max(3,int(fr*1.5**i)); g=rg.random((R_+3,A+4)).astype(np.float32); g[:,-4:]=g[:,:4]; a=((th+tor*r)/(2*pi)%1)*A+1; s=s+k*cv2.remap(g,a.astype(np.float32),(np.clip(r/1.65,0,1)*R_+1).astype(np.float32),cv2.INTER_CUBIC); k*=.58
        return s/2.0
    dis=np.clip((.485-r)/.008,0,1); ang=lambda c,w:np.exp(-((np.angle(np.exp(1j*(th-c))))/w)**2)
    pelo=np.clip(pol(70,5,1,-2.6)-.42,0,1)*3.2*np.exp(-np.clip(r-.485,0,9)/.085)*(r>.475)*(.45+.55*ang(2.3,1.1)+.45*ang(-.8,1.0))
    leche=np.clip(pol(9,7,2,-1.6,5)-.36,0,1)*1.55*np.exp(-((r-.76)/.17)**2)*(.35+.75*ang(3.0,1.2)+.5*ang(-.3,.9)); hebra=np.clip(pol(26,16,7,-1.3,4)-.44,0,1)*2.0*np.exp(-((r-.80)/.15)**2)
    ro=1.0+.012*np.sin(th*2+.6)+.006*np.sin(th*5); d=r-ro; I=.42+.62*ang(pi*.62,.75)+.80*ang(-pi*.5,.62)+.35*ang(.35,.5)+.45*ang(pi*.95,.5)
    fino=np.exp(-(d/.0095)**2)*2.0*I; an=np.exp(-np.abs(d)/.050)*.95*I; den=np.exp(-np.clip(-d,0,9)/.09)*(d<0)*.42*I+np.exp(-((d-.085)/.040)**2)*.62*ang(pi*.58,.62)+np.exp(-((d-.17)/.05)**2)*.34*ang(pi*.66,.7)+np.exp(-((d-.10)/.06)**2)*.42*ang(pi*.98,.55)
    ban=np.zeros_like(r)
    for i in range(26): rr=1.02+.42*rg.random()**1.4; c=rg.uniform(0,2*pi) if i>9 else rg.uniform(1.4,3.4); ban+=np.exp(-((r-rr-.02*np.sin(th+i))/rg.uniform(.004,.016))**2)*ang(c,rg.uniform(.25,.8))*rg.uniform(.15,.55)
    vel=np.clip(pol(5,14,9,-.5,4)-.38,0,1)*1.5*np.exp(-np.clip(r-1.0,0,9)/.16)*(r>1)*(.45+.9*ang(2.6,.8)+.4*ang(.2,.6))
    oro=np.array([1.,.74,.34]); azu=np.array([.62,.72,1.]); bla=np.array([1.,1.,1.]); ve=np.array([.62,.86,.76]); g=(ang(pi*.5,.70)+ang(-pi*.52,.75))[...,None].clip(0,1); cr=oro*g+np.array([.86,.93,1.])*(1-g)
    C=pelo[...,None]*np.array([.86,.90,1.])+leche[...,None]*azu*.72+hebra[...,None]*np.array([.70,.76,1.])*.55+(fino[...,None]*(cr*.45+bla*.55)+an[...,None]*cr+den[...,None]*cr)+ban[...,None]*(oro*g*.9+ve*(1-g)*.8)+vel[...,None]*(ve*g*.6+azu*(1-g))*.75
    C=1-np.exp(-1.35*C); lum=C.max(2); fund=np.clip((1.41-r)/.22,0,1); som=np.clip((1.0-r)/.05,0,1)*.80 # adentro del aro el espacio es negro
    a=np.maximum(np.maximum(dis,som),lum)*fund; rgb=C/np.maximum(a,1e-3)[...,None]*(1-dis[...,None]); guarda('gj_hoyo',rgb,a)
def rayasR(nom,pal,sem,den): # rayas que salen de un punto: miles, finas, cortadas
    n=2048; y,x=np.mgrid[0:n,0:n].astype(np.float32); u=x/n-.5; v=y/n-.5; r=np.hypot(u,v)*2; th=(np.arctan2(v,u)/(2*pi))%1; rg=np.random.default_rng(sem); C=np.zeros((n,n,3),np.float32)
    for capa,(N,an,kk) in enumerate(((260,.9,.8),(720,.8,.9),(1500,.7,.6))):
        b=th*N; i=np.floor(b).astype(int)%N; f=b-np.floor(b)-.5; R=rg.random((N,8)); c=pal[(R[:,0]**1.3*len(pal)).astype(int)]; br=np.where(R[:,1]<den,R[:,2]**1.5+.15,0)*kk
        lr=np.log(np.maximum(r,.01)); pas=.5+.5*np.sin(lr[...]*(2.0+5*R[i,3])+R[i,4]*40); pas=np.clip(pas*1.7-.35,0,1); ini=.05+.35*R[i,5]**2; l=np.exp(-(f/(.10+.22*R[i,6]))**2)*np.clip((r-ini)/.10,0,1)*pas; C+=(l*br[i])[...,None]*c[i]*1.5; C+=(np.clip(l-.6,0,1)*br[i]*1.4)[...,None]
    C=1-np.exp(-1.5*C); a=C.max(2); a*=np.clip((1.38-r)/.05,0,1); guarda(nom,C/np.maximum(C.max(2),1e-3)[...,None],a)
VP=np.array([[.42,.16,1.],[.62,.22,1.],[.86,.36,1.],[1.,.20,.42],[.30,.14,.95],[1.,.80,1.],[.95,.16,.50],[1,1,1]],np.float32); MP=np.array([[.86,.18,.82],[1.,.30,.66],[1.,.62,.92],[.62,.16,.92],[.96,.12,.40],[1,.84,.96],[1.,.40,.80],[1,1,1]],np.float32)
def rayasH(nom,pal,sem):
    n=2048; rg=np.random.default_rng(sem); C=np.zeros((n,n,3),np.float32); X=np.arange(n,dtype=np.float32)/n; Y=np.arange(n,dtype=np.float32)/n
    for i in range(430):
        y0=rg.random(); w=rg.choice([.0007,.0011,.0018,.0034],p=[.4,.32,.2,.08]); c=pal[int(rg.random()**1.3*len(pal))]; b=rg.random()**1.4+.12; k1,k2=rg.integers(1,4),rg.integers(2,7); p=np.clip(.55+.5*np.sin(2*pi*(X*k1+rg.random()))+.35*np.sin(2*pi*(X*k2+rg.random())),0,1)
        j0,j1=int((y0-4*w)*n),int((y0+4*w)*n)+1; jj=np.arange(max(0,j0),min(n,j1)); 
        if len(jj)==0: continue
        l=np.exp(-((Y[jj]-y0)/w)**2)[:,None]*p[None]; C[jj]+=(l*b)[...,None]*c*1.7+(np.clip(l-.55,0,1)*b*1.6)[...,None]
    C=1-np.exp(-1.5*C); a=C.max(2); guarda(nom,C/np.maximum(a,1e-3)[...,None],a)
def rasga(): # el dominio rompe el blanco: estallido negro de bordes desgarrados
    n=2048; y,x=np.mgrid[0:n,0:n].astype(np.float32); u=x/n-.5; v=y/n-.5; r=np.hypot(u,v)*2; th=np.arctan2(v,u); rg=np.random.default_rng(41); N=120; g=np.convolve(np.tile(rg.random(N)**1.6,3),[.2,.6,.2],'same')[N:2*N]; b=(th/(2*pi)%1)*N; i=np.floor(b).astype(int)%N; f=b-np.floor(b); pi_=g[i]*(1-f)+g[(i+1)%N]*f
    f=.46+.36*pi_-r+fbm(n,n,14,5,rg,.62)*.34; m=mancha(n,n,f,rg,gotas=900,esc=.9,borde=.09); c=np.zeros((n,n,3))+np.array([.030,.014,.055]); guarda('gj_rasga',c,m)
    f2=-(.50+.30*pi_-r+fbm(n,n,12,6,rg,.64)*.50); m2=mancha(n,n,f2,rg,gotas=1500,esc=.9,borde=.09); d=cv2.distanceTransform((m2>.5).astype(np.uint8),cv2.DIST_L2,5)/n; e=np.exp(-d/.006); guarda('gj_comido',np.dstack([1-0*e,1-.10*e,1-.34*e]),m2)
def fragmentos(): # astillas de luz que cruzan el túnel (4) 
    n=1024; O=np.zeros((2*n,2*n,3),np.float32); A=np.zeros((2*n,2*n),np.float32)
    for k in range(4):
        rg=np.random.default_rng(60+k); y,x=np.mgrid[0:n,0:n].astype(np.float32); u=x/n-.5; v=y/n-.5; e=[(1,2.2),(2.6,1.2),(1.3,1.5),(3.0,1.7)][k]; f=.20-np.hypot(u*e[0],v*e[1])+fbm(n,n,5,6,rg,.7)*.62+ (ru(n,n,40,rg)-.5)*.10; m=mancha(n,n,f,rg,gotas=260,esc=.8,borde=.05); s=cv2.GaussianBlur(m,(0,0),16)+.6*cv2.GaussianBlur(m,(0,0),44); a=np.clip(m+.75*s,0,1)*np.clip((.5-np.maximum(abs(u),abs(v)))/.05,0,1); c=np.dstack([m+(1-m)*.86,m+(1-m)*.30,m+(1-m)*1.]); i,j=divmod(k,2); O[i*n:i*n+n,j*n:j*n+n]=c; A[i*n:i*n+n,j*n:j*n+n]=a
    guarda('gj_astilla',O,A)
def espiro():
    n=2048; L=np.zeros((n,n),np.float32); 
    for (M,c,ra,al,wi) in((72,.205,.232,.55,2),(48,.330,.105,.50,2),(24,.262,.170,.55,3),(36,.395,.052,.42,2)): # círculos que giran: donde se cruzan nace el encaje
        for i in range(M): z=np.zeros((n,n),np.uint8); g=2*pi*i/M; cv2.circle(z,(int((n/2+math.cos(g)*c*n)*8),int((n/2+math.sin(g)*c*n)*8)),int(ra*n*8),255,wi,cv2.LINE_AA,3); L+=z.astype(np.float32)/255*al
    y,x=np.mgrid[0:n,0:n].astype(np.float32); r=np.hypot(x/n-.5,y/n-.5)*2; bri=np.exp(-(r/.17)**2)*1.7+np.exp(-(r/.40)**2)*.45; I=L*(.75+1.2*np.exp(-(r/.42)**2)); C=I[...,None]*np.array([.24,.88,.92])+bri[...,None]*np.array([.62,.98,1.]); C+=cv2.GaussianBlur(I,(0,0),12)[...,None]*np.array([.10,.62,.70])*.9; C=1-np.exp(-1.25*C); pu=np.clip((.052-r)/.006,0,1); a=np.maximum(C.max(2),pu); guarda('gj_figura',C/np.maximum(C.max(2),1e-3)[...,None]*(1-pu)[...,None],a)
def burbuja():
    n=1024; O=np.zeros((2*n,2*n,3),np.float32); A=np.zeros((2*n,2*n),np.float32)
    for k in range(4):
        rg=np.random.default_rng(80+k); y,x=np.mgrid[0:n,0:n].astype(np.float32); u=(x/n-.5)*2.2; v=(y/n-.5)*2.2; th=np.arctan2(v,u); w=.92+.035*np.sin(th*3+k)+.03*fbm(n,n,6,4,rg)*2; r=np.hypot(u,v)/w; gr=fbm(n,n,16,5,rg,.65); bor=np.clip((1-r)/.02,0,1); z=np.sqrt(np.clip(1-r*r,0,1)); fre=np.clip(1-z,0,1)**2.2; lz=np.clip(-.45*u/w-.70*v/w+.35*z,0,1); I=fre*(.55+.95*np.clip(.5-.55*v+.3*u,0,1))+.55*lz**4+.35*np.exp(-((r-.90)/.05)**2)*(.6+1.6*gr); I*=(.82+.9*gr); C=np.clip(I*1.35,0,1.2)[...,None]*np.array([.86,.98,.95])+(.10*z)[...,None]*np.array([.12,.42,.46]); a=bor*np.clip(.50+I*1.1,0,1); i,j=divmod(k,2); O[i*n:i*n+n,j*n:j*n+n]=C; A[i*n:i*n+n,j*n:j*n+n]=a
    guarda('gj_burbu',O,A)
def tinta():
    n=2048; rg=np.random.default_rng(91); A=np.zeros((n,n),np.float32); bx,by=n*.5,n*.97 # abanico de pincel seco que sale de abajo
    for i in range(150):
        a=np.clip(rg.normal(0,.42),-1.0,1.0); L=n*rg.uniform(.45,.98)*(1-.25*abs(a)); w0,w1=rg.uniform(4,20),rg.uniform(10,58); cu=rg.uniform(-.18,.18)+a*.25; m=int(L/3); q=np.linspace(0,1,m); an=a+cu*q**1.5; px=bx+np.cumsum(np.sin(an))*3+rg.normal(0,40)*(1-q)*.6; py=by-np.cumsum(np.cos(an))*3; pelos=rg.integers(4,14)
        for p in range(pelos):
            o=(p/(pelos-1 if pelos>1 else 1)-.5); g=rg.random(24); g=np.interp(q*23,np.arange(24),g); on=g+.55*(1-q)>rg.uniform(.35,.85); wi=max(1,int(rg.uniform(1,5))); X=px+np.cos(an)*o*(w0+(w1-w0)*q)*2; Y=py+np.sin(an)*o*(w0+(w1-w0)*q)*2; Pn=np.stack([X,Y],1).round().astype(np.int32); c=np.flatnonzero(np.diff(np.concatenate([[0],on.astype(int),[0]])))
            for s,e in zip(c[::2],c[1::2]):
                if e-s>3: cv2.polylines(A,[Pn[s:e]],False,1.,wi,cv2.LINE_AA)
    cv2.ellipse(A,(int(bx),int(by)),(150,230),0,0,360,1.,-1)
    for i in range(900): a=rg.normal(0,.55); d=n*rg.uniform(.25,1.0); r=min(26,1.5+rg.pareto(1.8)*2.6); cv2.circle(A,(int(bx+math.sin(a)*d),int(by-math.cos(a)*d)),int(r),1.,-1,cv2.LINE_AA)
    A=np.clip(A,0,1); guarda('gj_tintaF',np.zeros((n,n,3))+.02,A)
    rg=np.random.default_rng(97); x,y=ejes(); cen=.60-.36*x+.05*np.sin(x*7); f=(.115+.05*np.sin(x*5+1)-np.abs(y-cen))*2.4; f=np.maximum(f,.5-np.hypot((x-.44)/.06,(y-.82)/.12)); f=np.maximum(f,.45-np.hypot((x-.06)/.10,(y-.10)/.22)); f=np.maximum(f,.6-np.hypot((x-.97)/.10,(y-.12)/.22)); c,m=pinta_m('',f*.9+fbm(H,W,8,6,rg,.6)*.95,rg,sem_gris=.30,col=(.60,.10,.12),gotas=1500,esc=1.0); guarda('gj_tintaR',c,m)
def perla():
    n=1024; O=np.zeros((2*n,2*n,3),np.float32); A=np.zeros((2*n,2*n),np.float32); y,x=np.mgrid[0:n,0:n].astype(np.float32); u=(x/n-.5)*2.12; v=(y/n-.5)*2.12; r=np.hypot(u,v); z=np.sqrt(np.clip(1-r*r,0,1)); rg=np.random.default_rng(120); w1=fbm(n,n,3,4,rg)*1.5; w2=fbm(n,n,3,4,rg)*1.5; g=fbm(n,n,3,5,rg,.55); mx=((x+w1*n*.35).clip(0,n-1)).astype(np.float32); my=((y+w2*n*.35).clip(0,n-1)).astype(np.float32); g=cv2.remap(g,mx,my,cv2.INTER_CUBIC); mar=.5+.5*np.sin(g*17+u*2.2); luz=.60+.40*np.clip(-.4*u-.62*v+.55*z,0,1)-.16*np.clip(1-z,0,1)**2; base=(.80+.30*mar)*luz*1.12; per=np.dstack([base*.97,base*.99,base*1.03])+np.exp(-(((u+.34)**2+(v+.42)**2)/.035))[...,None]*.35; ruido=fbm(n,n,5,6,rg,.6)
    for k,q in enumerate((.26,.62,1.02,9)):
        m=mancha(n,n,q-r*1.0+ruido*1.1-(.0 if k<2 else .05),np.random.default_rng(130+k),gotas=260,esc=.9,borde=.07) if k<3 else np.ones((n,n),np.float32); neg=np.dstack([.035+.10*(1-z)**2,.04+.12*(1-z)**2,.07+.26*(1-z)**2]); C=per*m[...,None]+neg*(1-m[...,None]); a=np.clip((1-r)/.012,0,1); i,j=divmod(k,2); O[i*n:i*n+n,j*n:j*n+n]=C; A[i*n:i*n+n,j*n:j*n+n]=a
    guarda('gj_perla',O,A)
TODO={'mA':(h_manchas,0),'mB':(h_manchas,1),'mC':(h_manchas,2),'mD':(h_manchas,3),'mc':(h_manchas,4),'hoyo':(agujero,),'rV':(rayasR,'gj_rayasV',VP,51,.55),'rM':(rayasR,'gj_rayasM',MP,52,.60),'hV':(rayasH,'gj_hilosV',VP,53),'hM':(rayasH,'gj_hilosM',MP,54),'ras':(rasga,),'fra':(fragmentos,),'esp':(espiro,),'bur':(burbuja,),'per':(perla,)}
def uno(k): cv2.setNumThreads(1); f,*a=TODO[k]; f(*a)
if __name__=='__main__':
    ks=sys.argv[1:] or list(TODO)
    with PP(3) as ex: list(ex.map(uno,ks))
