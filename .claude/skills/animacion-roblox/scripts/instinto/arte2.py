"""arte2.py : capas en alta del instinto v2: lenguas de fuego, humo de sombra plana, piedra, paredes, espiral de nubes, halos, rayos y tajos"""
import numpy as np, cv2, sys
from arte import suma,ss,lee,rampa,A
from concurrent.futures import ProcessPoolExecutor
def png(n,rgb,a=None):
    im=np.clip(rgb,0,255)[...,::-1]; im=np.dstack([im,np.clip(a,0,1)*255]) if a is not None else im; cv2.imwrite(A+n,im.round().astype(np.uint8),[] if n.endswith('png') else [1,94])
AZU=[(0,(74,40,190)),(.16,(70,84,236)),(.34,(66,150,255)),(.52,(122,220,255)),(.70,(214,248,255)),(.86,(255,255,255))]
def lengua(j): # una lengua: 8 dibujos de su vida (nace pegada al cuerpo, se estira, se corta y se deshace)
    r=np.random.default_rng(40+j); W,H=512,1024; Y,X=np.mgrid[:H,:W].astype(np.float32); u=(X-W/2)/(W/2); v=1-Y/H; n1=suma(1024,1024,6,3,400+j*7,4); n2=suma(1024,1024,18,7,430+j*7,3); C=np.zeros((1024,1024,3)); L=np.zeros((1024,1024))
    cu=r.uniform(.25,.5)*(1 if j%2 else -1); f0=r.uniform(0,6)
    for k in range(8):
        a=k/7; s=k*52; x0=cu*np.sin(v*2.6+f0*.2)*v+.10*np.sin(v*9-k*.9+f0)*v; top=.42+.52*ss(0,.55,a); bot=.02+.52*ss(.45,1.0,a); an=(.50-.20*a)*np.sin(np.pi*np.clip((v-bot)/(top-bot+1e-6),0,1)**.62)**.9
        an=np.where((v<bot)|(v>top),0,an); an*=1-.55*ss(.35,1,(v-bot)/(top-bot+1e-6)); N=(lee(n1,X*1.0+x0*60,Y+s)-.5)*.62+(lee(n2,X,Y+s*1.6)-.5)*.34; q=(an-np.abs(u-x0))/.42+N*(.55+1.1*a)*(an>0)-.55*ss(.72,1,a)
        q=np.where(an<=0.001,-1,q); q=cv2.GaussianBlur(q.astype(np.float32),(0,0),2.2); al=ss(.0,.035,q); c=rampa(np.clip(q*1.35-.10*a+N*.25,0,1),AZU); bo=al*(1-ss(.035,.10,q)); c=c*(1-bo[...,None]*.75)+np.array([188,206,255])*bo[...,None]*.75
        g=cv2.GaussianBlur(al.astype(np.float32),(0,0),16)*.42; h=g*(1-al); T=al*.97+h; c=(c*(al*.97)[...,None]+np.array([70,96,255])*h[...,None])/np.maximum(T,1e-4)[...,None]
        c=cv2.resize(c,(256,512),interpolation=cv2.INTER_AREA); T=cv2.resize(T,(256,512),interpolation=cv2.INTER_AREA); y,x=k//4*512,k%4*256; m=np.minimum(ss(0,10,np.minimum(np.arange(256),255-np.arange(256)))[None],ss(0,10,np.minimum(np.arange(512),511-np.arange(512)))[:,None]); C[y:y+512,x:x+256]=c; L[y:y+512,x:x+256]=T*m
    png(f'lengua{j+1}.png',C,L)
def humo2(j): # nube de sombra plana: globos encimados, cada uno con su medialuna de sombra bien cortada
    N=2048; r=np.random.default_rng(70+j); c=np.zeros((N,N,3),np.float32); al=np.zeros((N,N),np.uint8); P=[]
    for i in range(58): a=r.uniform(0,2*np.pi); d=r.uniform(0,1)**.55; P.append((d+r.uniform(-.2,.2),N/2+np.cos(a)*d*600,N/2+40+np.sin(a)*d*470,r.uniform(120,255)*(1.35-.62*d)))
    luz,med,som=(250,248,252),(214,208,224),(160,150,184)
    def bola(im,x,y,R,col,f): th=np.linspace(0,2*np.pi,72); q=R*(1+.022*np.sin(th*2+f)+.012*np.sin(th*3+f*2)); cv2.fillPoly(im,[np.round(np.c_[x+q*np.cos(th),y+q*np.sin(th)]*16).astype(np.int32)],col,cv2.LINE_AA,4)
    for d,x,y,R in sorted(P,reverse=True):
        f=r.uniform(0,6); M=np.zeros((N,N),np.uint8); bola(M,x,y,R,255,f); m=(M/255.)[...,None]; b=1-.10*ss(-300,520,np.float64(y-N/2)); k=np.zeros((N,N,3),np.float32); k[:]=np.array(som)*b; bola(k,x-R*.10,y-R*.13,R*.90,tuple(float(v*b) for v in med),f); bola(k,x-R*.22,y-R*.28,R*.66,tuple(float(v*b) for v in luz),f+.6); c=c*(1-m)+k*m; al=np.maximum(al,M)
    for _ in range(16): a=r.uniform(0,2*np.pi); d=r.uniform(.96,1.18); x,y,R=N/2+np.cos(a)*d*690,N/2+40+np.sin(a)*d*560,r.uniform(24,70); M=np.zeros((N,N),np.uint8); bola(M,x,y,R,255,a); m=(M/255.)[...,None]; k=np.zeros((N,N,3),np.float32); k[:]=med; bola(k,x-R*.2,y-R*.24,R*.74,tuple(map(float,luz)),a); c=c*(1-m)+k*m; al=np.maximum(al,M)
    c=cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA); al=cv2.resize(al.astype(np.float32)/255,(1024,1024),interpolation=cv2.INTER_AREA); B=cv2.blur(c*al[...,None],(9,9))/np.maximum(cv2.blur(al,(9,9)),1e-3)[...,None]; c=np.where(al[...,None]>.98,c,B); e=ss(0,26,np.minimum.reduce([np.arange(1024)[None]*np.ones((1024,1)),np.arange(1024)[:,None]*np.ones((1,1024)),1023-np.arange(1024)[None]*np.ones((1024,1)),1023-np.arange(1024)[:,None]*np.ones((1,1024))])); png(f'nube{j+1}.png',c,al*e)
def piedra(): # laja: planos apenas distintos, rayado a mano y saltaduras (12 studs por vuelta)
    N=1024; Y,X=np.mgrid[:N,:N].astype(np.float32); w=suma(N,N,4,4,1200,4); a=suma(N,N,5,7,1210,5); b=suma(N,N,24,24,1220,4); q=lee(a,X+(w-.5)*220,Y+(w-.5)*160); q=(q-q.min())/np.ptp(q); c=rampa(q,[(0,(98,74,72)),(.36,(112,86,78)),(.52,(126,98,86)),(.68,(138,108,94))]); c*=(.90+.22*b)[...,None]; im=np.clip(c,0,255).astype(np.float32); r=np.random.default_rng(12)
    def tz(p,a,L,g,col,al):
        n=14; P=[np.array(p,float)]; 
        for _ in range(n): a+=r.normal(0,.10); P.append(P[-1]+np.array((np.cos(a),np.sin(a)))*L/n)
        P=np.array(P); u=np.linspace(0,1,len(P)); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); m=np.c_[-t[:,1],t[:,0]]*(g*np.sin(np.pi*u)**.7)[:,None]; q=np.r_[P+m,(P-m)[::-1]]
        for dx in(-N,0,N):
            for dy in(-N,0,N):
                z=q+[dx,dy]
                if z.max()<0 or (z.min(0)>N).any() or (z.max(0)<0).any(): continue
                M=np.zeros((N,N),np.uint8); cv2.fillPoly(M,[np.round(z*16).astype(np.int32)],255,cv2.LINE_AA,4); k=(M/255.*al)[...,None]; im[:]=im*(1-k)+np.array(col)*k
    for _ in range(24): # manojos de rayitas de sombra
        p=r.uniform(0,N,2); a=r.uniform(-.5,.5)+(1.57 if r.random()<.35 else 0); L=r.uniform(40,130)
        for k in range(r.integers(3,7)): tz(p+np.array((-np.sin(a),np.cos(a)))*k*r.uniform(9,14)+r.uniform(-8,8,2),a,L*r.uniform(.5,1.1),r.uniform(1.2,2.4),(74,54,60),.55)
    for _ in range(30): tz(r.uniform(0,N,2),r.uniform(0,6.28),r.uniform(90,300),r.uniform(1.4,3.2),(60,42,50),.6)
    for _ in range(34): tz(r.uniform(0,N,2),r.uniform(0,6.28),r.uniform(30,110),r.uniform(1.5,3.4),(186,154,130),.5)
    png('laja.jpg',im)
def muralla(): # pared del cañón: columnas de roca con planos de luz, sombra y tinta (28 studs por vuelta)
    N=1024; S=2; r=np.random.default_rng(21); im=np.zeros((N*S,N*S,3),np.float32); im[:]=(92,68,62); bo=[0]; 
    while bo[-1]<N*S-60: bo.append(bo[-1]+int(r.choice([80,140,230,380],p=[.25,.3,.3,.15])*r.uniform(.8,1.2)))
    bo[-1]=N*S; ys=np.linspace(0,N*S,41); on=[np.concatenate([(z:=np.cumsum(r.normal(0,9,40))-0)*np.sin(np.linspace(0,np.pi,40)),[0]])*1.0 for _ in bo]
    def po(p,c): 
        for d in(-N*S,0,N*S): cv2.fillPoly(im,[np.round((np.array(p)+[d,0])*16).astype(np.int32)],tuple(map(float,c)),cv2.LINE_AA,4)
    for k in range(len(bo)-1):
        a,b=bo[k]+on[k],bo[k+1]+on[(k+1)%(len(bo)-1)]; t=r.uniform(.8,1.18); m=a+(b-a)*r.uniform(.30,.62); base=np.array((98,72,66))*t; po(np.r_[np.c_[a,ys],np.c_[b,ys][::-1]],base*.98); po(np.r_[np.c_[m+r.normal(0,5,41),ys],np.c_[b,ys][::-1]],base*(.46,.40,.50)); po(np.r_[np.c_[a+4,ys],np.c_[a+(m-a)*r.uniform(.2,.42,41),ys][::-1]],np.minimum(base*1.30,235))
        for _ in range(int(5+(b-a).mean()/26)): # cortes en cuña
            y=r.uniform(0,N*S); L=r.uniform(120,420); x=r.uniform(a.mean(),b.mean()); w=r.uniform(5,16); c=(34,20,30) if r.random()<.6 else base*1.5; [po([(x,y+d),(x+w,y+L*.3+d),(x+r.uniform(-14,14),y+L+d),(x-w*.6,y+L*.45+d)],c) for d in(-N*S,0,N*S)]
        po(np.r_[np.c_[a-5*np.abs(np.sin(ys*.011+k))-2,ys],np.c_[a+5*np.abs(np.sin(ys*.017+k))+2,ys][::-1]],(26,15,24))
    for _ in range(60): x,y=r.uniform(0,N*S,2); L=r.uniform(80,260); [po([(x,y+d),(x+L*.5,y+r.uniform(8,26)+d),(x+L,y+r.uniform(-10,10)+d),(x+L*.5,y-3+d)],(34,20,30)) for d in(-N*S,0,N*S)]
    im=cv2.resize(im,(N,N),interpolation=cv2.INTER_AREA); f=suma(N,N,12,30,1300,4); png('muralla.jpg',im*(.86+.28*f)[...,None])
def espiral(): # disco de nubes que gira en el cráter (2048 en cuatro cuartos)
    N=2048; Y,X=np.mgrid[:N,:N].astype(np.float32); x,y=(X-N/2+.5)/(N/2),(Y-N/2+.5)/(N/2); r=np.hypot(x,y)+1e-6; M=1024; t=np.arctan2(y,x)+2.5*np.log(r+.05); U=(t/(2*np.pi))%1*M; V=(np.log(r+.06)*.52%1)*M; a=suma(M,M,8,5,1401,4); b=suma(M,M,26,9,1410,3); d=suma(M,M,40,30,1420,3); n0=lee(a,U,V); n=n0*.62+lee(b,U+(n0-.5)*90,V+(n0-.5)*160)*.42+(lee(d,U,V)-.5)*.10; n=(n-n.min())/np.ptp(n)
    q=n+.22*(1-r)-.10; al=ss(.38,.44,q); c=rampa(np.clip((q-.40)/.42,0,1),[(0,(150,146,186)),(.20,(196,196,226)),(.42,(236,238,250)),(.62,(255,255,255))]); e=1-ss(.80,.99,r+(n-.5)*.18); k=np.exp(-(r/.14)**2)[...,None]; c=c*(1-k)+255*k; al=np.maximum(al*e,k[...,0]); so=.42*(1-al)*e*ss(.30,.40,q); T=al+so; c=(c*al[...,None]+np.array([92,86,140])*so[...,None])/np.maximum(T,1e-3)[...,None]
    for i in range(4): yy,xx=i//2*1024,i%2*1024; png(f'espiral{i+1}.png',c[yy:yy+1024,xx:xx+1024],T[yy:yy+1024,xx:xx+1024])
def sueltos():
    N=512; Y,X=np.mgrid[:N,:N].astype(float); x,y=(X-255.5)/256,(Y-255.5)/256; r=np.hypot(x,y); t=np.arctan2(y,x); png('halo.png',np.full((N,N,3),255.),np.exp(-(r/.40)**2)*ss(1,.7,r))
    n=suma(N,N,6,6,1500,4); a=np.exp(-((r-.74+(n-.5)*.10)/.055)**2)+.35*np.exp(-((r-.60)/.16)**2); png('aro.png',np.full((N,N,3),255.),np.clip(a,0,1)*ss(1,.93,r))
    # rayos de luz en abanico, bajan desde arriba
    N=1024; Y,X=np.mgrid[:N,:N].astype(np.float32); u=(X-N/2)/(N/2); v=Y/N; an=u/(.18+.95*v); q=np.zeros((N,N)); rg=np.random.default_rng(8)
    for _ in range(26): c,w=rg.uniform(-.95,.95),rg.uniform(.012,.10); q=np.maximum(q,ss(w,w*.35,np.abs(an-c))*rg.uniform(.35,1))
    q=q*ss(0,.10,v)*(1-ss(.45,1,v))*(1-ss(.80,1,np.abs(an))); png('rayos.png',np.full((N,N,3),255.),cv2.GaussianBlur(q.astype(np.float32),(0,0),3)*.9)
    # primer plano: borde de rocas oscuras, dos versiones
    for j in range(2):
        W,H=2048,1024; im=np.zeros((H,W,3),np.float32); al=np.zeros((H,W),np.uint8); rg=np.random.default_rng(60+j); 
        for capa,(c,h0) in enumerate((((44,32,50),.50),((30,20,36),.34),((16,10,22),.20))):
            xs=[0]; 
            while xs[-1]<W: xs.append(xs[-1]+rg.uniform(50,190))
            lad=np.abs(np.array(xs)/W*2-1); ys=[H-H*h0*(.22+.95*l**1.7)*rg.uniform(.7,1.25) for l in lad]; p=[]
            for k,(a,b) in enumerate(zip(xs,ys)): p+=[(a,b),(a+rg.uniform(14,46),b+rg.uniform(10,70))]
            p=np.array(p); q=np.round(np.r_[p,[(W+90,H+9),(-9,H+9)]]*16).astype(np.int32); cv2.fillPoly(im,[q],tuple(map(float,c)),cv2.LINE_AA,4); cv2.fillPoly(al,[q],255,cv2.LINE_AA,4)
            for k in range(0,len(p)-1,2): a,b=p[k],p[k+1]; z=np.array([a,b,b+[rg.uniform(-10,30),rg.uniform(60,190)],a+[rg.uniform(-10,20),rg.uniform(40,120)]]); cv2.fillPoly(im,[np.round(z*16).astype(np.int32)],tuple(float(min(255,v*1.7+18)) for v in c),cv2.LINE_AA,4)
        im=cv2.GaussianBlur(cv2.resize(im,(1024,512),interpolation=cv2.INTER_AREA),(0,0),2.0); al=cv2.GaussianBlur(cv2.resize(al.astype(np.float32)/255,(1024,512),interpolation=cv2.INTER_AREA),(0,0),2.4); png(f'borde{j+1}.png',im/np.maximum(cv2.GaussianBlur((al>.02).astype(np.float32),(0,0),2),.25)[...,None],al)
    # tajo: medialuna de pincel para puños y patadas
    for j in range(2):
        N=1024; Y,X=np.mgrid[:N,:N].astype(np.float32); x,y=(X-N/2)/(N/2),(Y-N/2)/(N/2); R=np.hypot(x,y-.30); th=np.arctan2(x,-(y-.30)); u=(th+1.55)/3.1; w=(.30 if j==0 else .20)*np.sin(np.pi*np.clip(u,0,1)**1.5)**.9; d=(.92-R)/np.maximum(w,1e-3); f=lee(suma(1024,1024,3,60,1600+j,4),u*300,R*1500); q=d*(u>0)*(u<1); ce=ss(0,.04,q)*(1-ss(.42,1.0,q+(f-.5)*1.25)); c=rampa(np.clip(1-q*.95+(f-.5)*.5,0,1),[(0,(84,60,220)),(.25,(70,120,255)),(.48,(120,214,255)),(.70,(226,250,255)),(.85,(255,255,255))]); png(f'tajo{j+1}.png',c,ce*ss(0,.10,u)*(1-ss(.93,1,u)))
def tarea(k): f,*a=k; globals()[f](*a); return k
if __name__=='__main__':
    T=[('lengua',j) for j in range(4)]+[('humo2',j) for j in range(4)]+[('piedra',),('muralla',),('espiral',),('sueltos',)]; T=[t for t in T if len(sys.argv)<2 or t[0] in sys.argv[1:]]
    with ProcessPoolExecutor(4) as e: print(list(e.map(tarea,T)))
    F=['lengua1.png','lengua2.png','nube1.png','nube2.png','laja.jpg','muralla.jpg','espiral1.png','rayos.png','borde1.png','tajo1.png','tajo2.png','aro.png']; I=[]
    for f in F:
        q=cv2.imread(A+f,-1).astype(float); q=q if q.shape[2]==3 else q[...,:3]*q[...,3:]/255+np.array([64,44,56])*(1-q[...,3:]/255); I.append(cv2.resize(q,(420,420 if q.shape[0]==q.shape[1] else 210),interpolation=cv2.INTER_AREA)); I[-1]=I[-1] if I[-1].shape[0]==420 else np.vstack([I[-1],np.full((210,420,3),40.)])
    cv2.imwrite('ref/h3.jpg',np.vstack([np.hstack(I[i:i+6]) for i in(0,6)]),[1,88])
