# LUCES anime: destellos, tajos, aros, rayos, vórtices, chorros, grietas. Núcleo blanco, color pleno, brillo suave y algo de tinta.
import numpy as np, pickle
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc, zoom
Q=2
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def grid(w,h=None): h=h or w; Y,X=np.mgrid[0:h*Q,0:w*Q].astype(float); return (X+.5)/(w*Q)*2-1,(Y+.5)/(h*Q)*2-1
def baja(x): h,w=x.shape; return x.reshape(h//Q,Q,w//Q,Q).mean((1,3))
def ru(r,shape,a,b,oct=3):
    o=np.zeros(shape)
    for k in range(oct): n,m=max(3,int(a*2**k)),max(3,int(b*2**k)); o+=zoom(r.standard_normal((n,m)),((shape[0]+4)/n,(shape[1]+4)/m),order=3)[:shape[0],:shape[1]]/1.8**k
    return o/1.3
def cola(I,tin=None,fu=1.0,hal=0.): # intensidad de luz → color y transparencia (tin: tinta negra por debajo de la luz)
    if hal: I=I+hal*gf(np.clip(I,0,1.4),7*Q)+hal*.5*gf(np.clip(I,0,1.4),2.5*Q)
    k=np.interp(I,[0,.12,.34,.60,.86,1.15],[.52,.545,.58,.70,.88,1.]); a=np.clip(1.25*I**.85,0,1)
    if tin is not None: k=np.where(tin>a,np.interp(np.clip(tin-a,0,1),[0,.5,1],[.45,.2,.04]),k); a=np.maximum(a,tin)
    e=.0; return baja(k),np.clip(baja(a)*fu,0,1)
def borde(k,a,m=.03):
    h,w=a.shape; y=np.minimum(np.arange(h),h-1-np.arange(h))/h; x=np.minimum(np.arange(w),w-1-np.arange(w))/w; return np.stack([k,a*sm(0,m,y)[:,None]*sm(0,m,x)[None]]).astype(np.float32)
def aguja(X,Y,a,r0,r1,w): # aguja afinada en las dos puntas, de r0 a r1 en el ángulo a
    c,s=np.cos(a),np.sin(a); u=X*c+Y*s; v=-X*s+Y*c; t=(u-r0)/(r1-r0); p=np.clip(t,0,1); W=w*np.clip(p*6,0,1)**.7*(1-p)**.85+1e-4; return np.exp(-(v/W)**2)*((t>0)&(t<1))
def impacto(sem,NF=6,C=256):
    r=np.random.default_rng(sem); X,Y=grid(C); R=np.hypot(X,Y); n=r.integers(20,27); A=np.sort(r.uniform(0,2*np.pi,n)); lar=r.uniform(.35,.80,n); gr=r.random(n)<.34; lar[gr]=r.uniform(.82,.97,gr.sum()); an=r.uniform(.010,.026,n)*(1+gr*.8); T=np.arctan2(Y,X); lob=sum(r.uniform(.5,1)*np.cos(m*T+r.uniform(0,6.28)) for m in(3,5,8,13))/3; ti=r.random(n)<.45; out=[]
    n2=16; A2=r.uniform(0,2*np.pi,n2); B2=r.uniform(.35,.75,n2); L2=r.uniform(.05,.13,n2)
    for f in range(NF):
        t=f/(NF-1); I=np.zeros_like(X); tin=np.zeros_like(X); ab=[.62,1.,1.,.96,.9,.82][f]; hu=[0,0,.12,.34,.56,.74][f]; g=[1.25,1.2,.95,.72,.48,.28][f]
        for i in range(n):
            q=aguja(X,Y,A[i],hu*lar[i]*.95,lar[i]*(ab+.10*t),an[i]*g); I=np.maximum(I,q*1.25)
            if ti[i] and f>0: tin=np.maximum(tin,aguja(X,Y,A[i]+.05,hu*lar[i]*.9,lar[i]*ab*.92,an[i]*g*.8)*.95)
        nu=[.30,.34,.24,.0,0,0][f]; 
        if nu: I=np.maximum(I,1.5*sm(1.0,.55,R/(nu*(1+.26*lob))))
        if 2<=f<=4: rr=[0,0,.40,.56,.70][f]; w=[0,0,.050,.032,.016][f]; I=np.maximum(I,np.exp(-((R-rr*(1+.05*lob))/w)**2)*sm(-.5,.3,lob+.4)*[0,0,1.1,.9,.6][f])
        for i in range(n2):
            if f>=1: d=B2[i]*(.45+.75*t); I=np.maximum(I,1.1*(1-.5*t)*aguja(X-np.cos(A2[i])*d,Y-np.sin(A2[i])*d,A2[i],0,L2[i]*(1.2-.5*t),.011))
        halo=[.80,.62,.40,.24,.14,.07][f]*np.exp(-(R/[.42,.52,.58,.62,.62,.6][f])**2)*sm(1.,.62,R); k,a=cola(np.maximum(I,0)+halo*(1-np.clip(I,0,1)*.4),gf(tin,.6*Q),1,.30*(1-t*.6)); out.append(borde(k,a))
    return out
def glint(C=256,v=0): # destello de cuatro puntas
    X,Y=grid(C); R=np.hypot(X,Y); f=lambda a,b,p,w: np.exp(-(np.abs(b)/(w*np.clip(1-np.abs(a),0,1)**p+1e-4))**1.3)*(np.abs(a)<1)
    I=np.maximum(f(X/.98,Y,1.6,.030),f(Y/(.98 if v==0 else .62),X,1.6,.026))*1.5; 
    if v: c=.7071; I=np.maximum(I,.9*np.maximum(f((X*c+Y*c)/.42,(X*c-Y*c),1.4,.018),f((X*c-Y*c)/.42,(X*c+Y*c),1.4,.018)))
    I=np.maximum(I,1.6*np.exp(-(R/.085)**2))+.42*np.exp(-(R/.24)**2)+.16*np.exp(-(R/.5)**2)*sm(1.,.6,R); return [borde(*cola(I))]
def tajo(sem,NF=6,C=256): # medialuna: filo blanco adelante, cuerpo de color con hebras a lo largo, tinta en la cola
    r=np.random.default_rng(sem); X,Y=grid(C); cx=-.30; R=np.hypot(X-cx,Y*.98); T=np.arctan2(Y*.98,X-cx); S=T/2.05; sh=X.shape; n1=ru(r,(80,80),14,3,3); n2=ru(r,(80,80),30,4,2); out=[]
    U=np.clip((R-.3)/.9,0,1)*76; W=np.clip(S*.5+.5,0,1)*76; g1=mc(n1,[U,W],order=1); g2=mc(n2,[U,W],order=1)
    for f in range(NF):
        t=f/(NF-1); ab=[.46,.86,1,1,1,1][f]; de=[0,0,0,.10,.28,.5][f]; s=(S+1)/2; lim=sm(ab+.01,ab-.10,s)*sm(de-.02,de+.12,s); per=np.sin(np.pi*np.clip(s/ab,0,1))**.62; gro=[.34,.46,.44,.36,.26,.15][f]*per; ro=.98+.10*t*0; ro=.90+[0,.0,.02,.04,.055,.07][f]
        d=(ro-R)/np.maximum(gro,1e-3); de2=(d>0)&(d<1); filo=np.exp(-((R-ro+.018)/(.020+.020*per*(1-t)))**2)*per**.5; come=[0,.05,.22,.50,.82,1.15][f]; heb=.5+.38*g1+.30*g2; cu=np.clip(1-d,0,1)**.75*de2*sm(come-.30,come+.22,heb+.62*(1-d)); I=(filo*1.45*(1-.55*t)+cu*(.92-.40*t)*(.72+.42*sm(-.4,.8,g2))+.35*np.exp(-((R-ro)/.10)**2)*per*(1-t))*lim
        tin=lim*de2*sm(.42,.62,d)*sm(come-.12,come+.10,heb+.25)*sm(1.0,.72,d)*[.5,.9,.95,.85,.55,.25][f]; k,a=cola(I,gf(tin,.8*Q),1,.22*(1-.6*t)); out.append(borde(k,a))
    return out
def aro(sem,NF=6,C=256): # onda: borde fino blanco, faldón de llamas hacia adentro que se rompe
    r=np.random.default_rng(sem); X,Y=grid(C); R=np.hypot(X,Y); T=np.arctan2(Y,X); n=np.zeros(X.shape); n2=np.zeros(X.shape)
    for m in range(2,40): p=r.uniform(0,6.28); q=np.cos(m*T+p+3*R*r.uniform(-2,2)); n+=q/m**.75*r.uniform(.4,1); n2+=(m>9)*q/m**.5*r.uniform(.3,1)
    n/=n.std(); n2/=n2.std(); out=[]
    for f in range(NF):
        t=f/(NF-1); ro=[.46,.66,.79,.87,.92,.95][f]; w=[.24,.24,.20,.15,.10,.06][f]; e=[.0,.05,.2,.5,.9,1.4][f]; d=(ro*(1+.018*n)-R)/(w*(1+.45*np.clip(n2,-1.2,2))); cu=np.clip(1-d,0,1)*(d>0)*sm(e-.6,e+.4,n+.9*(1-d)+.4); fi=np.exp(-((R-ro*(1+.018*n))/(.026*(1-.72*t)+.004))**2)*sm(e-1.1,e-.2,n+.8); I=fi*1.5*(1-.35*t)+cu*.62*(1-.4*t)+.30*(1-t)*np.exp(-((R-ro)/.13)**2); tin=(d>.55)*(d<1.05)*sm(e-.3,e+.5,n2+.4)*.75*(1-t); out.append(borde(*cola(I,gf(tin,.8*Q),1,.22*(1-.5*t))))
    return out
def linea(X,Y,P,W): # distancia a una quebrada con ancho variable
    I=np.zeros_like(X)
    for i in range(len(P)-1):
        a,b=P[i],P[i+1]; d=b-a; L=(d*d).sum()+1e-9; t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/L,0,1); D=np.hypot(X-a[0]-t*d[0],Y-a[1]-t*d[1]); I=np.maximum(I,np.exp(-(D/(W[i]*(1-t)+W[i+1]*t))**2))
    return I
def quiebra(r,a,b,amp,n=5):
    P=[np.array(a,float),np.array(b,float)]
    for k in range(n):
        O=[P[0]]
        for i in range(len(P)-1): d=P[i+1]-P[i]; O+=[(P[i]+P[i+1])/2+np.array([-d[1],d[0]])*r.normal(0,amp),P[i+1]]
        P=O; amp*=.92
    return np.array(P)
def rayo(sem,NF=5,w=128,h=256): # rayo largo de arriba a abajo, con ramas; blanco con brillo, cambia en cada cuadro
    r=np.random.default_rng(sem); X,Y=grid(w,h); X=X*.5; out=[]
    base=quiebra(r,(r.uniform(-.1,.1),-1.02),(0,1.0),.17,3)
    for f in range(NF):
        P=[]; 
        for i in range(len(base)-1): P+=list(quiebra(r,base[i],base[i+1],.16,2)[:-1])
        P=np.array(P+[base[-1]]); g=[.020,.030,.022,.013,.007][f]; m=len(P); W=g*(1+.5*r.random(m)); I=1.5*linea(X,Y,P,W); tin=np.zeros_like(I)
        for _ in range([3,5,4,3,2][f]):
            j=r.integers(2,m-4); q=P[j]; a=r.choice([-1,1])*r.uniform(.35,1.0)+np.pi/2; L=r.uniform(.22,.55); B=quiebra(r,q,q+np.array([np.cos(a),np.sin(a)])*L,.17,3); I=np.maximum(I,1.15*linea(X,Y,B,np.linspace(g*.62,.0015,len(B))))
        if f in(1,2): B=P+np.array([.035,0]); tin=linea(X,Y,B[::2],np.full(len(B[::2]),g*.5))
        if f==4: I*=sm(.35,.7,ru(r,I.shape,9,3,2)*.5+.5)
        out.append(borde(*cola(I,tin,1,.55*[.8,1,.8,.5,.3][f]),.006))
    return out
def vortice(sem,NF=5,C=256): # remolino visto de frente: brazos en espiral hechos de hebras
    r=np.random.default_rng(sem); X,Y=grid(C); R=np.hypot(X,Y)+1e-3; T=np.arctan2(Y,X); out=[]
    for f in range(NF):
        t=f/NF; gi=T+2.6*np.log(R)+t*2*np.pi/3*0; I=np.zeros_like(X); 
        rr=np.random.default_rng(sem)
        for m in range(3): s=np.cos(3*(gi+t*2*np.pi/3)+m*.9+rr.uniform(0,.6)); I+=sm(.55+.12*m,1.0,s)*[1.05,.75,.55][m]
        fi=np.cos(11*gi+rr.uniform(0,6)+t*2*np.pi)*.5+.5; I=I*(.45+.55*fi)*sm(1.0,.70,R)*sm(.04,.20,R)*(.55+.60*(1-R)); I+=1.3*np.exp(-(R/.10)**2)+.30*np.exp(-(R/.42)**2); tin=sm(.80,1.0,np.cos(3*(gi+t*2*np.pi/3)+2.4))*sm(.98,.66,R)*sm(.12,.3,R)*.8; out.append(borde(*cola(I,tin,1,.18)))
    return out
def chorro(sem,NF=4,w=256,h=64): # rayo de energía: se repite de punta a punta
    r=np.random.default_rng(sem); X,Y=grid(w,h); out=[]; n=[r.standard_normal((5*2**k,4*2**k)) for k in range(3)]
    def f(s,q): 
        o=np.zeros_like(X)
        for k,a in enumerate(n): a2=np.concatenate([a[:,-2:],a,a[:,:3]],1); m=a.shape[1]; o+=mc(a2,[np.clip((Y+1)/2*(a.shape[0]-1),0,a.shape[0]-1),((X+1)/2*m+s*m)%m+2],order=2)/1.7**k
        return o
    for j in range(NF):
        g=f(-j/NF,0); y=np.abs(Y+.05*g); nu=sm(.42,.22,y+.03*g); cu=sm(.74,.44,y+.12*g); I=nu*1.3+cu*.42; tin=sm(.95,.62,y+.20*g)*sm(.35,.6,g+.2)*sm(.40,.60,y)*.9; I=I+.30*np.exp(-(Y/.62)**2); k,a=cola(I,tin,1,.0); yb=np.minimum(np.arange(h),h-1-np.arange(h))/h; out.append(np.stack([k,a*sm(0,.12,yb)[:,None]]).astype(np.float32))
    return out
def raya(v,w=256,h=32): # trazo de luz: cabeza a la derecha
    X,Y=grid(w,h); s=(X+1)/2; W=.62*np.clip(s,0,1)**(1.0 if v==0 else .6)*np.clip((1-s)*(9 if v==0 else 2.2),0,1)**.6+1e-3; I=1.45*np.exp(-(Y/(W*.42))**2)*(W>.004)+.42*np.exp(-(Y/W)**2)*(W>.004); return [borde(*cola(I*(.25+.75*s)),.01)]
def grietas(sem,NF=2,C=256): # piso rajado que brilla, visto de arriba
    r=np.random.default_rng(sem); X,Y=grid(C); R=np.hypot(X,Y); L=[]; n=9
    for i in range(n):
        a=i/n*2*np.pi+r.uniform(-.25,.25); l=r.uniform(.62,.97); P=quiebra(r,(np.cos(a)*.05,np.sin(a)*.05),(np.cos(a)*l,np.sin(a)*l),.13,4); L.append((P,np.linspace(.022,.002,len(P))))
        for _ in range(3): j=r.integers(3,13); b=a+r.choice([-1,1])*r.uniform(.4,1.1); q=P[j]; m=r.uniform(.12,.32); B=quiebra(r,q,q+np.array([np.cos(b),np.sin(b)])*m,.15,3); L.append((B,np.linspace(.011,.0015,len(B))))
    out=[]
    for f in range(NF):
        I=np.zeros_like(X); tin=np.zeros_like(X)
        for P,W in L: I=np.maximum(I,linea(X,Y,P,W*(1 if f==0 else .62))); tin=np.maximum(tin,linea(X,Y,P+.006,W*2.1))
        out.append(borde(*cola(I*(1.35 if f==0 else .55)+(.50 if f==0 else .12)*np.exp(-(R/.40)**2),tin*(.85 if f==0 else .95),1,.45 if f==0 else .12)))
    return out
def esfera(sem,NF=4,C=192): # bola de energía: corazón blanco, plasma que gira, corona
    r=np.random.default_rng(sem); X,Y=grid(C); R=np.hypot(X,Y); T=np.arctan2(Y,X); z=ru(r,(90,90),7,7,4); out=[]
    for f in range(NF):
        a=f/NF*2*np.pi/1.0; k=1/(1.02-np.clip(R/.66,0,.98)*.55); c,s=np.cos(a*.5),np.sin(a*.5); u=(X*c-Y*s)*k; v=(X*s+Y*c)*k; n=mc(z,[np.clip(45+v*24,0,89),np.clip(45+u*24+f*2,0,89)],order=2); lob=sum(np.cos(m*T+a*(1 if m%2 else -1)+m*m)/m**.6 for m in(3,5,8,12))/2.6; b=.64*(1+.05*lob)
        I=sm(b+.02,b-.05,R)*(.50+.40*n)+1.4*np.exp(-(R/.30)**2)+1.0*np.exp(-((R-b)/.030)**2)*(.6+.4*sm(-.5,.6,lob)); I+=.50*np.exp(-np.clip(R-b,0,9)/.10)*(R>b-.01); tin=sm(b,b-.10,R)*sm(.10,.55,-n)*sm(.22,.42,R)*.75; out.append(borde(*cola(np.clip(I,0,3),tin,1,.12)))
    return out
def cristal(sem,w=96,h=192): # púa de hielo / roca de energía: facetas con canto blanco
    r=np.random.default_rng(sem); X,Y=grid(w,h); y=(1-Y)/2; ap=r.uniform(-.25,.25); W=np.where(y<.72,.42+.34*np.sin(np.clip(y/.72,0,1)*2.2),(.42+.34*np.sin(2.2))*(1-(y-.72)/.28)); cx=ap*y; x=(X-cx)/np.maximum(W,1e-3); den=(np.abs(x)<1)&(y<1); m=r.uniform(-.25,.2); I=np.where(x<m,.42+.12*y,.20+.10*y)+.20*sm(.6,1,y); I=I*den; ed=np.maximum(np.exp(-((np.abs(x)-1)/(.09))**2),np.exp(-((x-m)/.06)**2)*.9)*(y<1.0)*(np.abs(x)<1.12); I=np.maximum(I,1.2*ed)+.25*den*np.exp(-((x+.45)/.12)**2)*(y>.3); tin=gf(den.astype(float),1.3*Q)*.9*(~den); k,a=cola(I,tin,1,.18); a=np.maximum(a,baja(den*.88)); return [borde(k,a*sm(0,.06,(1-np.arange(h)/h))[:,None],.01)]
def humito(sem,NF=8,C=128): # polvo neutro (se pinta con ImageColor3): bocha que se abre y se deshace, con sombra de dos tonos
    r=np.random.default_rng(sem); X,Y=grid(C); B=[(r.uniform(0,6.28),r.uniform(.10,.46),r.uniform(.24,.42)) for _ in range(13)]; z=ru(r,X.shape,5,5,4); z2=ru(r,X.shape,12,12,3); out=[]
    for f in range(NF):
        t=(f+.5)/NF; g=.55+.45*t**.55; H=np.full_like(X,-9.)
        for a,d,s in B: dx,dy=X-np.cos(a)*d*g*1.15+.06*z,Y-np.sin(a)*d*g+.05*z2; ss=s*g*1.25; q=1-np.sqrt(dx*dx+dy*dy)/ss; H=np.logaddexp(H*9,q*9)/9
        H=np.clip(H,-1,1.2)+.07*z+.05*z2; come=1.25*max(0,t-.30)**1.25; a=sm(come*(.6+.5*sm(-1,1,z))-.03,come*(.6+.5*sm(-1,1,z))+.13,H); G=gf(H,2.0*Q); gy,gx=np.gradient(G); l=(-gx*.45-gy)*-26; l=.78+.30*np.tanh(l*1.1); l=np.where(l>.86,1,np.where(l>.66,.84,.64))*.55+l*.45; out.append(borde(np.clip(baja(gf(l,.8*Q)),0,1),baja(gf(a,.6*Q))*.92,.02))
    return out
def haz(a): f,ar=a; return globals()[f](*ar)
if __name__=='__main__':
    import multiprocessing as mp,time; t=time.time()
    L=[('impacto',(s,)) for s in range(1,7)]+[('glint',(256,v)) for v in(0,1)]+[('tajo',(s,)) for s in range(1,6)]+[('aro',(s,)) for s in range(1,4)]+[('rayo',(s,)) for s in range(1,7)]+[('vortice',(1,)),('chorro',(1,)),('chorro',(2,)),('raya',(0,)),('raya',(1,)),('grietas',(1,)),('grietas',(2,)),('esfera',(1,)),('cristal',(1,)),('cristal',(2,)),('cristal',(3,)),('humito',(1,)),('humito',(2,)),('humito',(3,))]
    with mp.Pool(4) as p: Z=p.map(haz,L,chunksize=1)
    pickle.dump(dict(zip(L,Z)),open('dib.pkl','wb')); print('listo',round(time.time()-t,1))
    from hojita import hoja; D=dict(zip(L,Z)); g=lambda *n:[D[k] for k in D if k[0] in n]
    hoja(g('impacto','glint'),'v_im.jpg',esc=.6); hoja(g('tajo','aro','vortice','grietas','esfera'),'v_tj.jpg',esc=.5); hoja(g('rayo'),'v_ry.jpg',esc=.7); hoja(g('chorro','raya'),'v_ch.jpg'); hoja(g('cristal','humito'),'v_cr.jpg')
