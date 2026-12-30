"""Biblioteca de efectos anime: cada efecto es una lista de cuadros; cada cuadro, triángulos por capa de color.
La técnica es la de los VFX de pelea: superficie + campo de ruido + erosión, con el degradé cortado en capas duras (tinta, índigo, lavanda, blanco)."""
import numpy as np, zlib
TAU=2*np.pi; INK,IND,LAV,BLA,GRI,GRO,CAS=range(7) # CAS: casco de tinta, sólo se ve de atrás (contorno)
COL={INK:(12,13,34),IND:(70,66,255),LAV:(166,178,255),BLA:(255,255,255),GRI:(196,201,226),GRO:(122,127,164),CAS:(12,13,34)}
sm=lambda a,b,x: (lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def rng(*k): return np.random.default_rng(zlib.crc32(repr(k).encode()))
def ruido(seed,PU=16,PV=16):
    T=rng('r',seed).random((PU,PV))*2-1
    def f(x,y):
        x=np.asarray(x,float); y=np.asarray(y,float); x,y=np.broadcast_arrays(x,y); i=np.floor(x).astype(int); j=np.floor(y).astype(int); a=x-i; b=y-j; a=a*a*(3-2*a); b=b*b*(3-2*b); g=lambda p,q:T[p%PU,q%PV]
        return (g(i,j)*(1-a)+g(i+1,j)*a)*(1-b)+(g(i,j+1)*(1-a)+g(i+1,j+1)*a)*b
    return f
def fbm(seed,PU=16,PV=16):
    a,b=ruido((seed,1),PU,PV),ruido((seed,2),PU*2,PV*2); return lambda x,y:(a(x,y)+.5*b(np.asarray(x)*2,np.asarray(y)*2))/1.5
# ── recorte de triángulos por un campo
def corta(X,i,u,s=1):
    if len(X)==0: return X
    d=s*(X[:,:,3+i]-u); I=d>=0; c=I.sum(1); R=[X[c==3]]
    for n in (1,2):
        m=c==n
        if not m.any(): continue
        Y,D=X[m],d[m]; k=(np.argmax(I[m],1) if n==1 else np.argmin(I[m],1)); q=(k[:,None]+np.arange(3))%3; r=np.arange(len(Y))[:,None]; Y=Y[r,q]; D=D[r,q]
        t1=(D[:,0]/(D[:,0]-D[:,1]))[:,None]; t2=(D[:,0]/(D[:,0]-D[:,2]))[:,None]; A,B,C=Y[:,0],Y[:,1],Y[:,2]; P=A+(B-A)*t1; Q=A+(C-A)*t2
        R+= [np.stack([A,P,Q],1)] if n==1 else [np.stack([P,B,C],1),np.stack([P,C,Q],1)]
    return np.concatenate(R)
def rejilla(P,*F):
    X=np.concatenate([P]+[np.broadcast_to(f,P.shape[:2])[...,None] for f in F],-1); a,b,c,d=X[:-1,:-1],X[1:,:-1],X[1:,1:],X[:-1,1:]; k=X.shape[-1]
    return np.concatenate([np.stack([a,b,c],2).reshape(-1,3,k),np.stack([a,c,d],2).reshape(-1,3,k)])
class Malla:
    def __init__(s): s.b={}
    def pon(s,c,T):
        if len(T): s.b.setdefault(c,[]).append(T[:,:,:3])
        return s
    def capas(s,X,i,L): # L: [(umbral,color)...] de menor a mayor
        for k,(u,c) in enumerate(L):
            if c is None: continue
            Y=corta(X,i,u) if u>-9 else X; Y=corta(Y,i,L[k+1][0],-1) if k+1<len(L) else Y; s.pon(c,Y)
        return s
    def cerrar(s,hull=()):
        R={}
        for c,l in s.b.items():
            T=np.concatenate(l); a=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1); T=T[a>1.5e-4]
            if len(T)==0: continue
            q=np.round(T.reshape(-1,3),4); V,ix=np.unique(q,axis=0,return_inverse=True); ix=ix.reshape(-1,3); ok=(ix[:,0]!=ix[:,1])&(ix[:,1]!=ix[:,2])&(ix[:,0]!=ix[:,2]); R[c]=(V,ix[ok])
        return R
GLOW=[(-99,INK),(.2,IND),(.42,LAV),(.62,BLA)]
def cinta(M,C,W,f,g,L=GLOW):
    v=np.linspace(-1,1,f.shape[1]); P=C[:,None]+W[:,None]*v[None,:,None]; X=rejilla(P,f,g); return M.capas(corta(X,0,0.),1,L)
def uv(nu,nv): return np.linspace(0,1,nu)[:,None],np.linspace(-1,1,nv)[None,:]
def filo(u,a=.55,b=.45): p=np.clip(u,0,1)**a*np.clip(1-u,0,1)**b; return p/(a/(a+b))**a/(b/(a+b))**b # huso afilado en las dos puntas
def pila(l): return np.stack(np.broadcast_arrays(*l),-1).astype(float)
def polar(r,a,y=0.): r,a,y=np.broadcast_arrays(r,a,y); return pila([r*np.cos(a),y,r*np.sin(a)])
def hoja(M,C,W,seed,t,corre=0.,erosion=0.,dientes=.5,L=GLOW,nu=26,nv=6,a=.8,b=.4,borde=0.,fu=6,fib=0.):
    """una hoja de energía: huso con dientes inclinados como llama. borde: corre el centro brillante hacia un lado"""
    u,v=uv(nu,nv); n1=fbm((seed,'a')); n2=fbm((seed,'b')); h=filo(u,a,b); d=n1(u*fu-corre,v*1.2+u*2+seed%7); half=h*(1-dientes*(.5+.5*d)); f=half-np.abs(v)*.98-.02-erosion*(.75+.6*n2(u*9-corre,v*2+5)); f=np.broadcast_to(f,(nu,nv)).copy(); f[0]=f[-1]=-.05
    g=1-np.abs(v-borde*h)/np.maximum(half+.12,.05); g=g+(.32*n2(u*10-corre*1.5,v*2.2) if not fib else fib*n2(u*3.2-corre,v*5.5+u*1.5))*(h>.02); return cinta(M,C,W,f,np.broadcast_to(g,(nu,nv)),L)
# ───────────────── EFECTOS (t: 0..1 a lo largo del efecto; radio o largo ~1; adelante = -Z, arriba = +Y)
def remolino(t,k,N):
    M=Malla(); R=rng('rem2')
    A=[(1.02,2.7,.17,0,1),(.95,2.1,.13,2.2,1),(1.06,1.6,.10,4.3,1),(.90,2.3,.20,.9,0),(.80,2.0,.19,3.1,0),(.86,1.7,.13,5.0,0),(.66,2.4,.20,1.7,0),(.56,2.0,.18,4.0,0),(.72,1.5,.10,5.8,2),(.44,2.6,.16,.2,0),(.97,1.2,.07,5.6,2),(.36,1.8,.10,2.9,1)]
    for i,(r,L,w,f0,tipo) in enumerate(A):
        inc=R.uniform(-.09,.09); y=.02+.035*i*(.6 if tipo==1 else 1)-(.05 if tipo==1 else 0); u=np.linspace(0,1,16); a=f0+TAU*t+(u-1)*L; rr=r*(1.10-.10*u-.10*(1-u)**2); C=polar(rr,a,y+inc*np.sin(a+i)); e=polar(1,a)*.85+np.array([0,[.35,.8,-.5][i%3],0]); hoja(M,C,e*w,100+i,t,corre=t*16,dientes=.8 if tipo==1 else .6,nu=16,nv=4 if tipo==0 else 3,a=1.2,b=.25,borde=.25,fu=8,fib=0,L=[(-99,INK),(.9,IND)] if tipo==1 else ([(-99,LAV),(.5,BLA)] if tipo==2 else [(-99,INK),(.17,IND),(.36,LAV),(.54,BLA)]))
    for i in range(12):
        q=(t+i/12)%1; a=i*2.4+q*1.3; r=.92+.42*q; p=polar(r,a,.03+(.75*q if i%3 else .05)); d=polar(1,a+1.0,.0)+np.array([0,.9*(i%3!=0),0]); astilla(M,p,d,.34*np.sin(np.pi*q)**.7*(1.3 if i%3 else .8),.035,INK if i%4 else LAV,i)
    return M
def astilla(M,p,d,l,w,c,sem=0):
    d=np.array(d,float); d/=np.linalg.norm(d)+1e-9; x=np.cross(d,[.3,1,.2]); x/=np.linalg.norm(x)+1e-9; y=np.cross(d,x); a,b=p-d*l,p+d*l; q=[p+x*w,p-x*w*.5+y*w*.8,p-x*w*.5-y*w*.8]; T=[]
    for i in range(3): T+=[(a,q[(i+1)%3],q[i]),(b,q[i],q[(i+1)%3])]
    return M.pon(c,np.array(T))
def tajo(t,k,N): # medialuna en el plano XZ, radio 1, avanza en +ángulo
    M=Malla(); h=3.7*(1-(1-min(t*1.8,1))**2.2)+.45; c=2.9*sm(.30,1.1,t); u=np.linspace(0,1,34); a=c+(h-c)*u; w=.34*(1-.45*t); er=.8*sm(.42,1.02,t); C=polar(1-w*.35,a,.05*np.sin(a*2)); W=polar(1,a)*w+np.array([0,.10,0])
    hoja(M,polar(1.05+w*.10,a,.05*np.sin(a*2)),W*.52,8,t,corre=t*4,erosion=er*.75,dientes=.75,nu=34,nv=6,a=1.1,b=.22,fu=11,L=[(-99,INK)])
    hoja(M,C,W,7,t,corre=t*5,erosion=er,dientes=.55,nu=34,nv=9,a=1.0,b=.24,borde=.30,fu=9,fib=.62,L=[(-99,INK),(.20,IND),(.44,LAV),(.62,BLA)])
    for i,(r,w2,l,t2) in enumerate([(1.20,.05,1.7,1),(.60,.09,1.9,0),(1.30,.03,1.2,1),(.74,.045,1.3,1),(1.12,.04,1.0,2)]):
        u=np.linspace(0,1,20); hh=h-.22*i; l=l*(1-.45*t); a=hh-l+u*l; hoja(M,polar(r+.10*(u-1)*(1 if i%2 else -1),a,.06*(i-2)),polar(1,a)*w2+np.array([0,w2*.4,0]),20+i,t,erosion=er*.9,dientes=.5,nu=20,nv=4,a=1,b=.3,L=[(-99,INK)] if t2==1 else ([(-99,LAV),(.4,BLA)] if t2==2 else GLOW))
    return M
def aro(t,k,N): # aro parado: eje Z, radio 1. brilla como cromo y se rompe
    M=Malla(); nu=48; a=np.linspace(0,TAU,nu); n=fbm('aro',10,8); m=fbm('aro2',12,8); an=.30*(1-t)**.8+.05; v=np.linspace(-1,1,6)[None]; A=a[:,None]; q=a/TAU*10
    gro=.55+.45*n(q,0*q+t*2); r=1+.04*n(q,0*q+3); C=pila([np.cos(a)*r,np.sin(a)*r,0*a]); W=pila([np.cos(a)*.42,np.sin(a)*.42,0*a+1.])*an
    f=(gro[:,None]-np.abs(v))-1.25*sm(.35,1,t)*(.55+.75*m(A/TAU*12,v*1.4+t*3)); g=.5+.5*np.sin(A*3+1.2+v*1.5)+.22*m(A/TAU*12,v*2)-.15*np.abs(v); cinta(M,C,W,f,g,[(-99,INK),(.20,IND),(.34,LAV),(.6,BLA)])
    for j,(rr,w2,z,c) in enumerate([(1.16,.045,.06,INK),(.80,.05,-.05,LAV)]):
        for s in range(3):
            u=np.linspace(0,1,14); a=s*TAU/3+j+u*(1.5-.9*t)+t*.7; C=pila([np.cos(a)*rr,np.sin(a)*rr,0*a+z]); hoja(M,C,pila([np.cos(a),np.sin(a),0*a])*w2*(1-.6*t),40+j*3+s,t,dientes=.3,erosion=.4*t,nu=14,nv=3,L=[(-99,c)])
    return M
def lanza(t,k,N): # proyectil de plasma: cola en z=0, punta en z=-1
    M=Malla(); L=.62+.45*(1-(1-t)**2.4); nu,na=20,14; s=np.linspace(0,1,nu)[:,None]; A=np.linspace(0,TAU,na)[None]; n=fbm('lz',12,8); w=fbm('lz2',12,8); gordo=.27*(1-.45*t); pico=.62-.12*t; R=gordo*np.where(s<pico,(s/pico)**(.55+.5*t),(np.clip(1-(s-pico)/(1-pico),0,1))**(.62+.2*t)); q=A/TAU*8; R=R*(1+.16*n(s*5-t*7,q))
    def sup(k2): return pila([np.cos(A)*R*k2,np.sin(A)*R*k2,np.broadcast_to(-s*L*(1+.015*(k2-1)*20),(nu,na))])
    war=w(s*3-t*5,q+2*n(s*3,q)); fil=np.abs(n(s*3.2-t*6+.9*war,q*.5+war)); f=1.1-1.9*sm(.25,1,t)*(1.15-s*.9+.7*war); g=np.clip(1-fil*3.1,0,1)+.55*sm(.72,.98,s)+.35*sm(.12,0,s); X=rejilla(sup(1),f,g); X=corta(X,0,0.); M.capas(X,1,[(-99,IND),(.38,LAV),(.6,BLA)])
    X=rejilla(sup(1.17)[:,::-1],np.broadcast_to(f-.05,(nu,na))[:,::-1]); M.pon(CAS,corta(X,0,0.)) # casco dado vuelta: contorno de tinta
    for i in range(8):
        a=i*TAU/8+.3; u=np.linspace(0,1,15); r=gordo*(.75+.6*u*(1-u)*2)+.05*(i%3); z=.18-(L+.28)*u*(.75+.25*((i*5)%8)/8)-.15*t; C=pila([np.cos(a+u*.5)*r,np.sin(a+u*.5)*r,z]); W=pila([-np.sin(a+u*.5),np.cos(a+u*.5),0*u])*(.05 if i%2 else .035)*(1-.3*t); hoja(M,C,W,60+i,t,corre=t*9,erosion=.7*sm(.45,1,t),dientes=.45,nu=15,nv=3,a=1,b=.35,L=[(-99,INK)] if i%2 else [(-99,IND),(.35,LAV),(.6,BLA)])
    return M
def arcos(t,k,N): # surtidores que salen del golpe, arquean y se vuelven astillas negras
    M=Malla(); R=rng('arc')
    for i in range(9):
        a=i*TAU/9+R.uniform(-.2,.2); d=R.uniform(.7,1.05); h=R.uniform(.75,1.5); ret=R.uniform(0,.12); q=np.clip((t-ret)/(1-ret),0,1); cab=1.12*(1-(1-q)**1.9)+.12; col=.95*sm(.22,1.0,q)*cab
        u=np.linspace(0,1,17); s=col+(cab-col)*u; tw=.25*np.sin(s*3+i); C=pila([np.cos(a+tw*.3)*(.10+d*s),h*3.4*s*(1-s*.86)*.62,np.sin(a+tw*.3)*(.10+d*s)]); W=pila([-np.sin(a),0*u+.35*(1 if i%2 else -1),np.cos(a)])*np.array([1,1,1])*(.23 if i%2 else .16)*(1-.25*q); osc=1.25*sm(.42,.8,q)
        u2,v=uv(17,5); n1=fbm((i,'arco')); n2=fbm((i,'arco2')); hf=filo(u2,.75,.5); half=hf*(1-.72*(.5+.5*n1(u2*7-q*5,v*1.6+u2*3))); f=half-np.abs(v)-.03-.75*sm(.55,1,q)*(.7+.6*n2(u2*10,v*2)); f[0]=f[-1]=-.05; g=1-np.abs(v)/np.maximum(half+.1,.05)+.3*n2(u2*9,v*2+3)-osc*(1.05-u2*.7); cinta(M,C,W,f,g,[(-99,INK),(.16,IND),(.32,LAV),(.46,BLA)])
    return M
def agujas(t,k,N): # agujas de velocidad: salen en cono hacia -Z y arriba
    M=Malla(); R=rng('agu')
    for i in range(34):
        a=R.random()*TAU; ap=R.uniform(.15,1.25); d=np.array([np.cos(a)*np.sin(ap),np.sin(a)*np.sin(ap),-np.cos(ap)]); r=.18+(.95*(1-(1-t)**2))*R.uniform(.7,1.1); l=R.uniform(.16,.42)*(1-t)**.7+.01; astilla(M,d*r,d,l,R.uniform(.008,.022)*(1-.5*t),INK if i%3 else (BLA if i%2 else LAV),i)
    return M
def estallido(t,k,N): # destello con púas
    M=Malla(); R=rng('est')
    for i in range(20):
        v=R.normal(size=3); v/=np.linalg.norm(v); l=(.55+.45*R.random())*(1.15 if i%4==0 else .7); l*=[.75,1,.9,.6,.3][min(k,4)]; w=.15*[1,.8,.5,.28,.12][min(k,4)]; x=np.cross(v,[.2,1,.1]); x/=np.linalg.norm(x); y=np.cross(v,x)
        for esc,c in ((1.,BLA if i%3 else LAV),(1.45,CAS)):
            q=[(x*np.cos(j*TAU/4)+y*np.sin(j*TAU/4))*w*esc for j in range(4)]; p=v*l*(1+.10*(esc-1)); T=[(q[j],q[(j+1)%4],p) for j in range(4)]; M.pon(c,np.array([t2[::-1] for t2 in T] if esc>1 else T))
    return M
def puntos(t,k,N): # trama de cómic en abanico (plano XY, mira a +Z)
    M=Malla(); on=1.25*t
    for i in range(11):
        r=.22+i*.085
        for j in range(16):
            a=(j+.5*(i%2))/16*TAU; s=.036*(.45+r)*np.exp(-((r-.25-on*.8)/.24)**2)*(1-t*.55)*(1.2 if np.sin(a*3+1)>-.4 else .55)
            if s<.006: continue
            c=np.array([np.cos(a)*r,np.sin(a)*r,-.35*r]); h=[c+np.array([np.cos(q)*s,np.sin(q)*s,0]) for q in np.arange(6)*TAU/6]; M.pon(IND if (i+j)%5 else LAV,np.array([(h[0],h[q],h[q+1]) for q in range(1,5)]))
    return M
_ico=None
def ico():
    global _ico
    if _ico is None:
        p=(1+5**.5)/2; V=[(-1,p,0),(1,p,0),(-1,-p,0),(1,-p,0),(0,-1,p),(0,1,p),(0,-1,-p),(0,1,-p),(p,0,-1),(p,0,1),(-p,0,-1),(-p,0,1)]; F=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
        V=np.array(V,float); V/=np.linalg.norm(V,axis=1)[:,None]; T=V[np.array(F)]; m=lambda a,b:(lambda q:q/np.linalg.norm(q,axis=1)[:,None])(a+b); a,b,c=T[:,0],T[:,1],T[:,2]; ab,bc,ca=m(a,b),m(b,c),m(c,a); _ico=np.concatenate([np.stack(q,1) for q in ((a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca))])
    return _ico
def nube(M,c,r,sem,er,L=(GRO,GRI),luz=(.3,1,.35),cont=1.16):
    S=ico(); n=fbm((sem,'nube')); p=S.reshape(-1,3); d=1+.15*n(p[:,0]*1.5+sem,p[:,1]*1.5+p[:,2]*1.2); P=(p*d[:,None]); f=1.-1.9*er*(.75+.9*n(p[:,0]*2.2+7+sem,p[:,2]*2.2+p[:,1])); lu=np.array(luz)/np.linalg.norm(luz); g=p@lu+.25*n(p[:,0]*3,p[:,2]*3+sem)
    X=np.concatenate([P*r+c,f[:,None],g[:,None]],1).reshape(-1,3,5); X=corta(X,0,0.); M.capas(X,1,[(-99,L[0]),(.12,L[1])])
    X=np.concatenate([P*r*cont+c,f[:,None]],1).reshape(-1,3,4)[:,::-1]; M.pon(CAS,corta(X,0,.04)); return M
def humo(t,k,N): # corona de nubes de caricatura pegada al piso, abierta en el medio
    M=Malla(); R=rng('humo2')
    for i in range(15):
        a=i*TAU/15+R.uniform(-.16,.16); v=R.uniform(.72,1.08); r=.34+.70*v*(1-(1-t)**2.6); g=1 if i%3 else 1.32; s=R.uniform(.085,.125)*g*(.6+.8*sm(0,.3,t))*(1-.45*sm(.45,1,t)); nube(M,np.array([np.cos(a)*r,s*.5+.26*t*R.uniform(.3,1.4),np.sin(a)*r]),s,i,sm(.26+.14*R.random(),1.0,t),cont=1.17)
    return M
def piso(t,k,N): # mancha y grietas de energía en el suelo
    M=Malla(); na,nr=43,5; A=np.linspace(0,TAU,na)[:,None]; r=np.linspace(0,1,nr)[None]; n=fbm('piso',12,8); m=fbm('piso2',24,8); q=A/TAU; g0=(1-(1-min(t*3.2,1))**2)
    pico=np.abs(((q*13+.35*n(q*12,0*q))%1)-.5)*2; bor=(.50+.5*pico**2.2*(1+.3*n(q*12,0*q+2)))*g0; P=polar(np.broadcast_to(r,(na,nr)),A,.0); f=np.broadcast_to(bor-r,(na,nr)).copy()-.9*sm(.55,1.05,t)*(.55+.8*m(q*24,r*5)); f[:,0]=f[:,1]; g=f/np.maximum(bor,.05)+.25*m(q*24,r*4)
    M.capas(corta(rejilla(P,f,g),0,0.),1,[(-99,INK),(.17,GRO),(.5,GRI)])
    for i in range(9): # grietas que brillan y se apagan
        a=i*TAU/9+.2*n(i*1.7,2.); u=np.linspace(0,1,12); l=(.95+.35*n(i*2.3,1.))*g0; z=.05*np.sin(u*17+i*2)*u+.03*np.sin(u*31+i); C=polar(.06+u*l,a+z,.02); W=pila([-np.sin(a+z),0*z,np.cos(a+z)])*.075*(1-.55*sm(.2,1,t)); fr=.75*sm(.3,.95,t); hoja(M,C,W,90+i,t,dientes=.4,nu=12,nv=3,a=.25,b=.9,erosion=.35*sm(.6,1,t),L=[(-99,INK),(.12+fr,IND),(.34+fr,LAV),(.52+fr,BLA)])
    return M
def chispas(t,k,N):
    M=Malla(); R=rng('chi')
    for i in range(30):
        a=R.random()*TAU; vh=R.uniform(.35,1.1); vy=R.uniform(.7,1.9); q=1-(1-t)**1.5; p=np.array([np.cos(a)*vh*q,max(vy*q-1.55*q*q,.01),np.sin(a)*vh*q]); d=np.array([np.cos(a)*vh,vy-3.1*q,np.sin(a)*vh]); s=R.uniform(.6,1.2)*(1-t**2.5); astilla(M,p,d,.075*s,.02*s,[INK,INK,BLA,IND,INK,LAV][i%6],i)
    return M
def viento(t,k,N): # ráfaga: cintas largas que corren hacia +Z, dos con rulo
    M=Malla()
    for i in range(6):
        a=i*TAU/6+.4; r=[.44,.36,.52,.40,.33,.48][i]; ret=[0,.10,.05,.16,.08,.2][i]; q=np.clip((t-ret)/(.80-ret*.2),0,1); cab=1.3*(1-(1-q)**1.7)+.02; col=1.3*sm(.38,1.08,q)**1.2; u=np.linspace(0,1,30); s=col+(max(cab,col+.02)-col)*u; z=-.55+s; an=a+1.7*s+.5*np.sin(s*4+i); x,y=np.cos(an)*r*(1+.25*np.sin(s*5+i*2)),np.sin(an)*r*(1+.25*np.sin(s*4+i))
        if i in (0,3):
            ini=.62 if i==0 else .5; ph=np.clip((s-ini)/.55,0,1)*TAU*1.25; dz=np.clip(s-ini,0,None); R0=.085*(1-.35*ph/TAU); z=-.55+np.minimum(s,ini)+dz*.35+R0*np.sin(ph); y=y+R0*(1-np.cos(ph))
        C=np.stack([x,y,z],-1); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; ra=np.stack([np.cos(an),np.sin(an),0*an],-1); W=np.cross(T,ra); W/=np.linalg.norm(W,axis=1)[:,None]+1e-9; w=[.032,.020,.028,.030,.016,.014][i]
        hoja(M,C,W*w,130+i,t,dientes=.30,erosion=.3*sm(.75,1,q),nu=30,nv=4,a=.8,b=.5,L=[(-99,INK)] if i in(4,5) else [(-99,IND),(.16,LAV),(.40,BLA)])
    return M
def salpica(t,k,N): # surco al deslizarse: dos chorros a los costados que van hacia +Z (bucle)
    M=Malla()
    for lado in (-1,1):
        for i in range(4):
            u=np.linspace(0,1,15); l=[1,.75,.55,.85][i]; ab=[.34,.52,.20,.12][i]; al=[.20,.36,.5,.08][i]; C=pila([lado*(.06+ab*u**1.3),.02+al*u*(1.35-u),-.1+l*u]); W=pila([0*u+lado*.45,0*u+.8,0*u+.2])*[.11,.09,.06,.07][i]; hoja(M,C,W,150+i*2+(lado>0),t,corre=t*16,dientes=.75,nu=15,nv=4,a=.4,b=.7,fu=7,borde=-.2,L=[(-99,INK),(.5,IND)] if i==3 else GLOW)
    R=rng('sal')
    for i in range(10): q=(t+i/10)%1; la=1 if i%2 else -1; p=np.array([la*(.1+.6*q*R.uniform(.5,1.1)),.05+.9*q*(1-q)*R.uniform(.5,1.2),-.05+.9*q]); astilla(M,p,[la*.5,.6-1.2*q,.8],.05*(1-q)+.01,.014,INK if i%3 else BLA,i)
    return M
def lineas(t,k,N): # líneas de energía por el piso, de z=0 (atrás) a z=-1
    M=Malla()
    for i in range(6):
        x0=(-1)**i*(.05+.055*i); u=np.linspace(0,1,18); q=np.clip(t*1.5-.05*i,0,1); cab=1-(1-q)**2; col=.9*sm(.45,1.1,t+.03*i); s=col+(max(cab,col+.02)-col)*u; x=x0*(1.5-1.1*s)+.006*np.sign(np.sin(s*19+i*2))*np.abs(np.sin(s*19+i*2))**.5; C=pila([x,0*u+.004*i,-s]); hoja(M,C,pila([0*u+1,0*u,0*u])*[.045,.034,.02,.024,.014,.012][i],170+i,t,dientes=.45,erosion=.45*sm(.6,1,t),nu=18,nv=4,a=.5,b=.6,L=[(-99,INK),(.2,IND),(.45,LAV),(.68,BLA)] if i<4 else [(-99,INK)])
    return M
# ───────────────── EFECTOS v3: más grandes, más filosos, más de historieta
def cuchilla(M,p,d,l,w,capas,sem,quieb=.35,lado=None): # hoja plana y quebrada, afilada en la punta: capas = [(color, escala)] de atrás para adelante
    d=np.array(d,float); d/=np.linalg.norm(d)+1e-9; R=rng('cu',sem); x=np.cross(d,[.13,1,.31] if lado is None else lado); x/=np.linalg.norm(x)+1e-9; n=np.cross(x,d); u=np.array([0,.16,.34,.52,.74,1.]); a=np.array([.30,1.,.78,.86,.42,0]); q1=a*(1+quieb*R.uniform(-1,1,6)); q2=a*(1+quieb*R.uniform(-1,1,6)); q1[-1]=q2[-1]=0; co=np.cumsum(R.uniform(-.05,.05,6))*l*.6
    for k,(c,e) in enumerate(capas):
        P=[p+d*(l*(.5+(v-.5)*(e*.5+.5 if e<1 else e)))+x*co[i] for i,v in enumerate(u)]; T=[]
        for i in range(5):
            a1,b1=P[i]+x*w*q1[i]*e+n*k*.006,P[i]-x*w*q2[i]*e+n*k*.006; a2,b2=P[i+1]+x*w*q1[i+1]*e+n*k*.006,P[i+1]-x*w*q2[i+1]*e+n*k*.006; T+=[(a1,b1,b2),(a1,b2,a2)]
        M.pon(c,np.array(T))
    return M
def corona(t,k,N): # corona de púas: onda que sale del piso (eje Y, radio 1 en las puntas)
    M=Malla(); g=1-(1-t)**2.6; np_=17; R=rng('cor')
    for cap,(rb,rt,al,gi,cas) in enumerate(((.42,1.02,.78,0,1),(.30,.66,1.15,.5,0))):
        rb=rb*(.45+.55*g)*(1+.25*t); rt=rt*(.35+.65*g); al=al*np.sin(np.pi*min(t*.62+.22,1))**.8; er=1.35*sm(.42,1.05,t)
        for i in range(np_):
            a0=(i+gi)*TAU/np_; h=R.uniform(.62,1.25); an=TAU/np_*.56; nu=7; u=np.linspace(0,1,nu)[:,None]; v=np.linspace(-1,1,5)[None]; w=(1-u**1.25)*an; an2=a0+v*w+.10*u*u; r=rb+(rt*(.8+.2*h)-rb)*u**1.25; y=al*h*u**.85*(1-.18*u); P=pila([np.cos(an2)*r,y,np.sin(an2)*r]); n=fbm(('co',cap,i)); f=np.broadcast_to(1.06-er*(.7+.8*n(u*3,v*1.5))-.0*v,(nu,5)).copy(); g2=1-u*1.05-np.abs(v)*.35+.28*n(u*4+3,v*2)
            X=corta(rejilla(P,f,np.broadcast_to(g2,(nu,5))),0,0.); M.capas(X,1,[(-99,INK),(.12,IND),(.42,LAV),(.66,BLA)] if cap==0 else [(-99,IND),(.45,LAV),(.7,BLA)])
            if cas: Q=pila([np.cos(a0+v*w*1.22+.10*u*u)*(r*1.03+.02),y*1.05-.02,np.sin(a0+v*w*1.22+.10*u*u)*(r*1.03+.02)]); M.pon(CAS,corta(rejilla(Q,f),0,0.)); M.pon(CAS,corta(rejilla(Q,f),0,0.)[:,::-1])
    return M
def erizo(t,k,N): # reventón de púas quebradas: cada cuadro cambia, como dibujado de nuevo
    M=Malla(); R=rng('eri',k//1); e=[.62,1.,.94,.82,.62,.40][k]; g=[1.25,1.,.82,.62,.42,.24][k]
    for i in range(26):
        v=R.normal(size=3); v/=np.linalg.norm(v); l=e*R.uniform(.45,1.05)*(1.18 if i%5==0 else .8); w=.085*g*R.uniform(.6,1.4); p=v*(.10+.28*t+.10*R.random()); tipo=i%4
        cuchilla(M,p,v,l*(1-.25*t),w,[(INK,1.55),(IND,1.),(LAV,.55),(BLA,.30)] if tipo==0 else [(INK,1.4),(IND,.9)] if tipo<3 else [(INK,1.)],(k,i))
    if k<4:
        for i in range(12): v=R.normal(size=3); v/=np.linalg.norm(v); cuchilla(M,v*.02,v,.42*g,.11*g,[(LAV,1.3),(BLA,.9)],(k,i,'n'))
    return M
_ic3=None
def ico3():
    global _ic3
    if _ic3 is None: T=ico(); m=lambda a,b:(lambda q:q/np.linalg.norm(q,axis=1)[:,None])(a+b); a,b,c=T[:,0],T[:,1],T[:,2]; ab,bc,ca=m(a,b),m(b,c),m(c,a); _ic3=np.concatenate([np.stack(q,1) for q in ((a,ab,ca),(b,bc,ab),(c,ca,bc),(ab,bc,ca))])
    return _ic3
def esfera(t,k,N): # cáscara de energía que se agujerea y se rompe (radio 1)
    M=Malla(); S=ico3(); p=S.reshape(-1,3); C=rng('esf').normal(size=(34,3)); C/=np.linalg.norm(C,axis=1)[:,None]; tam=rng('esf2').uniform(.16,.42,34); d=np.linalg.norm(p[:,None]-C[None],axis=2); n=fbm('esfn'); ru=n(p[:,0]*3+9,p[:,1]*3+p[:,2]*2.4); f=(d-tam[None]*(.35+1.55*t**1.3)).min(1)+.10*ru; f=np.minimum(f,1.15-1.05*sm(.6,1.1,t)*(1+.5*ru)); r=.55+.45*(1-(1-t)**2.6); g=np.clip(f*2.2,0,1)+.12*ru
    for esc,L in ((1.,[(-99,BLA),(.16,LAV),(.38,IND),(.74,INK)]),): X=corta(np.concatenate([p*r*esc,f[:,None],g[:,None]],1).reshape(-1,3,5),0,0.); M.capas(X,1,L)
    return M
def tornado(t,k,N): # embudo de cintas (eje Y, alto 1, radio 1 arriba)
    M=Malla()
    for i in range(13):
        y0=.03+.94*(i/13); y1=y0+.10+.05*(i%3); r0,r1=.20+.62*y0**1.15,.20+.62*min(y1,1.05)**1.15; L=[4.4,3.1,3.8,2.4][i%4]; u=np.linspace(0,1,22); a=i*2.39+TAU*t*(1 if i%2 else 2)+(u-1)*L; r=(r0+(r1-r0)*u)*(1+.05*np.sin(a*3+i)); C=polar(r,a,y0+(y1-y0)*u); W=polar(1,a)*.20+np.array([0,1.,0]); hoja(M,C,W*[.058,.036,.047,.026][i%4]*(.7+.6*y0),300+i,t,corre=t*16,dientes=.62,nu=22,nv=4,a=1.1,b=.3,borde=.2,fu=9,L=[(-99,INK)] if i%4==3 else [(-99,LAV),(.45,BLA)] if i%5==2 else [(-99,INK),(.16,IND),(.40,LAV),(.60,BLA)])
    R=rng('tor')
    for i in range(16): q=(t+i/16)%1; a=i*2.4+q*5; r=.34+.75*q; astilla(M,polar(r,a,q*1.02),polar(1,a+1.45)+np.array([0,.5,0]),.09*np.sin(np.pi*q)+.01,.018,INK if i%3 else LAV,i)
    return M
def garra(t,k,N): # zarpazo: cuatro uñadas que giran y se juntan (plano XZ, radio 1)
    M=Malla(); h=3.3*(1-(1-min(t*2.0,1))**2.4)+.5; c=2.7*sm(.34,1.08,t); er=.8*sm(.45,1.02,t)
    for i in range(5):
        u=np.linspace(0,1,24); a=c+(h-c)*u-.10*i; r=(.50+.125*i)*(1+.10*np.sin(u*np.pi)); y=(i-2)*.13*(1-.75*u)+.05*np.sin(a*2+i); C=polar(r,a,y); W=polar(1,a)*.9+np.array([0,.45*(i-2)/2,0]); w=[.050,.085,.100,.080,.045][i]*(1-.35*t); hoja(M,C,W*w*1.7,340+i,t,corre=t*4,erosion=er*.7,dientes=.7,nu=24,nv=4,a=1.2,b=.2,fu=12,L=[(-99,INK)]); hoja(M,C+np.array([0,.004,0]),W*w,350+i,t,corre=t*5,erosion=er,dientes=.45,nu=24,nv=5,a=1.1,b=.22,borde=.2,fu=9,L=[(-99,IND),(.34,LAV),(.56,BLA)])
    return M
def tinta(t,k,N): # aro de tinta que se corta y chorrea (eje Z, radio 1)
    M=Malla(); nu=64; a=np.linspace(0,TAU,nu); A=a[:,None]; v=np.linspace(-1,1,5)[None]; n=fbm('tin',12,8); m=fbm('tin2',24,8); g=1-(1-t)**2.2; r=.45+.5*g; q=A/TAU; go=(.05+.30*np.clip(n(q*12,0*q+t*1.2)*1.5+.30,0,1.3))*(1-.5*t); f=np.broadcast_to(go*(1-np.abs(v)**1.4)-.13*sm(.18,1.0,t)*(.55+1.1*m(q*24,v*.6+t*1.5)),(nu,5)).copy(); P=pila([np.cos(A)*(r+v*.22),np.sin(A)*(r+v*.22),0*v+.02*n(q*12,v)]); M.capas(corta(rejilla(P,f*9),0,0.),0,[(-99,INK)])
    R=rng('tin3')
    for i in range(34):
        a=R.random()*TAU; rr=r*R.uniform(.92,1.0)+.42*g*R.random()**1.6; s=.045*R.uniform(.4,1.5)*(1-t*.8); c=np.array([np.cos(a)*rr,np.sin(a)*rr,0]); e=1+1.3*R.random(); rad=np.array([np.cos(a),np.sin(a),0]); ta=np.array([-np.sin(a),np.cos(a),0]); h=[c+rad*np.cos(z)*s*e+ta*np.sin(z)*s for z in np.arange(7)*TAU/7]; M.pon(IND if i%5==0 else INK,np.array([(h[0],h[z],h[z+1]) for z in range(1,6)]))
    return M
def rayo(t,k,N): # descargas quebradas alrededor de una esfera de radio 1: cada cuadro es otro dibujo
    M=Malla(); R=rng('ray',k)
    for i in range(6):
        a,b=R.normal(size=3),R.normal(size=3); a/=np.linalg.norm(a); b=b/np.linalg.norm(b)*.9+a*.5; b/=np.linalg.norm(b); m=8; u=np.linspace(0,1,m)[:,None]; P=a*(1-u)+b*u; P=P/np.linalg.norm(P,axis=1)[:,None]*R.uniform(.72,1.05); P[1:-1]+=R.normal(size=(m-2,3))*.13; T=np.gradient(P,axis=0); S=np.cross(T,P); S/=np.linalg.norm(S,axis=1)[:,None]+1e-9; w=np.sin(np.pi*(u*.86+.07))[:,0]*(.040 if i%2 else .058)
        for e,c,z in ((2.1,INK,0),(1.15,IND if i%3 else LAV,.012),(.45,BLA,.022)): A,B=P*(1+z)+S*(w*e)[:,None],P*(1+z)-S*(w*e)[:,None]; M.pon(c,np.array([q for j in range(m-1) for q in ((A[j],B[j],B[j+1]),(A[j],B[j+1],A[j+1]))]))
        if i%2==0:
            j=R.integers(2,5); d=P[j]*.5+R.normal(size=3)*.5; cuchilla(M,P[j],d,.34,.035,[(INK,1.8),(IND,1.),(BLA,.4)],(k,i),.6)
    return M
def canon(t,k,N): # cañonazo: nace en z=0 y se abre hacia z=-1. Hojas rojas, blancas y de tinta que hierven
    M=Malla(); L=.35+.75*(1-(1-min(t*1.7,1))**2.4); ab=.30*(1-.75*sm(.6,1,t)); er=.95*sm(.62,1.04,t); ini=.9*sm(.72,1.1,t)
    for i in range(15):
        R=rng('can',i); a=i*TAU/15*2.0+R.uniform(-.2,.2); cap=0 if i<5 else 1 if i<10 else 2; ra=[.25,.62,1.][cap]*R.uniform(.8,1.15); u=np.linspace(0,1,16); s=ini+(L*R.uniform(.82,1.)-ini)*u; r=.03+ab*ra*np.clip(s,0,1)**.72; tw=a+.35*s*(1 if i%2 else -1); C=pila([np.cos(tw)*r,np.sin(tw)*r,-s]); W=pila([-np.sin(tw),np.cos(tw),0*u])*(.15 if cap==0 else .12 if cap==1 else .085)*(ab/.30+.15)*(.35+.9*u)[:,None]; hoja(M,C,W,400+i,t,corre=t*22,erosion=er,dientes=.62,nu=16,nv=5,a=.42,b=.55,fu=6,L=[(-99,LAV),(.22,BLA)] if cap==0 else [(-99,INK),(.14,IND),(.62,LAV)] if cap==1 else ([(-99,INK),(.45,IND)] if i%2 else [(-99,INK)]))
    R=rng('can2',k)
    for i in range(12): a=R.random()*TAU; d=np.array([np.cos(a),np.sin(a),R.uniform(-1.4,.5)]); cuchilla(M,d*.03,d,R.uniform(.10,.24)*(1-.6*t),.022,[(INK,1.5),(IND,.9)] if i%3 else [(LAV,1.),(BLA,.6)],(k,i,'b'))
    for i in range(14): a=R.random()*TAU; z=R.random(); r=(.05+ab*1.2*z**.7); astilla(M,np.array([np.cos(a)*r,np.sin(a)*r,-z*L]),[0,0,-1],.020,.006,BLA if i%2 else LAV,i)
    return M
def krackle(t,k,N): # racimos de puntos negros flotando (radio 1): energía cósmica de historieta
    M=Malla(); R=rng('kra')
    for i in range(12):
        v=R.normal(size=3); v/=np.linalg.norm(v); ce=v*(.45+.55*(1-(1-t)**2)*R.uniform(.7,1.1)); x=np.cross(v,[.2,1,.1]); x/=np.linalg.norm(x); y=np.cross(v,x)
        for j in range(7):
            o=x*R.normal()*.17+y*R.normal()*.17; s=.105*R.uniform(.35,1.25)*np.sin(np.pi*min(t*.8+.2,1))**.8*(1-t*.35); c=ce+o*(1+.4*t)+v*.012*j; 
            for e,col,z in ((1.32,IND if i%2 else LAV,-.004),(1.,INK,.004)): h=[c+(x*np.cos(q)+y*np.sin(q))*s*e+v*z for q in np.arange(9)*TAU/9]; M.pon(col,np.array([(h[0],h[q],h[q+1]) for q in range(1,8)]))
    return M
def aros(t,k,N): # anillos planos en fila, con dientes, como una onda dibujada (eje Z, radio 1)
    M=Malla(); m=72; a=np.linspace(0,TAU,m+1)
    for i in range(4):
        g=np.clip(t*1.25-.10*i,0,1); r=(.25+.75*(1-(1-g)**2))*(1-.17*i); w=.075*(1-g)**.8*(1-.12*i)+.004; d=1+(.10 if i==0 else .0)*(np.arange(m+1)%2)*(1-t); f=np.clip(1.2-1.6*sm(.5,1,t)*(.6+.8*fbm(('ar',i),12,8)(a/TAU*12,0*a+t)),0,1); P=pila([np.cos(a)*(r+w)*d,np.sin(a)*(r+w)*d,0*a-.05*i]); Q=pila([np.cos(a)*(r-w*f),np.sin(a)*(r-w*f),0*a-.05*i]); P=Q+(P-Q)*np.maximum(f,.0)[:,None]; M.pon([IND,LAV,INK,BLA][i],np.array([z for j in range(m) if f[j]>.05 for z in ((Q[j],P[j],P[j+1]),(Q[j],P[j+1],Q[j+1]))]))
    return M
def estrella(t,k,N): # cartel en estrella para las letras (plano XY, mira a +Z, radio 1)
    M=Malla(); e=[.55,1.12,1.,.97,1.0][k]; R=rng('estr'); m=15; ra=R.uniform(.82,1.15,m); ri=R.uniform(.60,.72,m); gi=[.12,-.03,0,.02,-.02][k]
    def pol(esc,z): return [np.array([np.cos(gi+q*TAU/(2*m))*(ra[q//2] if q%2==0 else ri[q//2])*esc*e*1.1,np.sin(gi+q*TAU/(2*m))*(ra[q//2] if q%2==0 else ri[q//2])*esc*e*.74,z]) for q in range(2*m)]
    for esc,z,c in ((1.16,0,INK),(1.05,.02,IND),(.90,.04,LAV),(.70,.06,BLA)): P=pol(esc,z); o=np.array([0,0,z]); M.pon(c,np.array([(o,P[q],P[(q+1)%(2*m)]) for q in range(2*m)]))
    for i in range(6):
        for j in range(22):
            x=(j-10.5)*.085+(i%2)*.042; y=-.44+i*.075; s=.036*(1-i/6.5)*e
            if (x/.66)**2+(y/.50)**2<.95: h=[np.array([(x*e+np.cos(q)*s),(y*e+np.sin(q)*s),.08]) for q in np.arange(6)*TAU/6]; M.pon(IND,np.array([(h[0],h[q],h[q+1]) for q in range(1,5)]))
    return M
# ── piezas de los cuadros de impacto (un solo color, se pintan en el juego)
def raya_h(M,x,y,l,h,pl): # pincelada seca: un hilo afilado, en el piso (pl=1) o de pie (pl=0)
    P=[(x-l,y),(x-l*.3,y+h),(x+l,y+h*.2),(x+l*.4,y-h)]; P=[np.array([a,0,b]) if pl else np.array([a,b,0]) for a,b in P]; M.pon(BLA,np.array([(P[0],P[1],P[2]),(P[0],P[2],P[3])]))
def rajas(t,k,N): # cuñas de tinta que apuntan al centro (plano XY)
    M=Malla(); R=rng('raj',k); n=40
    for i in range(n):
        a=(i+R.random()*.9)/n*TAU; w=R.uniform(.012,.075) if i%3 else R.uniform(.004,.010); r0=R.uniform(.40,.95); f=lambda r,b:np.array([np.cos(b)*r,np.sin(b)*r,0]); M.pon(BLA,np.array([(f(r0,a),f(2.4,a-w),f(2.4,a+w))]))
    return M
def charco(t,k,N): # luz blanca en el piso con el borde raspado (plano XZ)
    M=Malla(); R=rng('cha',k); n=fbm(('cha',k),14,4); m=110; a=np.arange(m)/m*TAU; r=.62+.20*n(a/TAU*14,0*a)+.05*R.uniform(-1,1,m); P=np.stack([np.cos(a)*r*1.15,0*a,np.sin(a)*r*.8],1); M.pon(BLA,np.array([(np.zeros(3),P[j],P[(j+1)%m]) for j in range(m)]))
    for i in range(190): b=R.random()*TAU; q=.60+.55*R.random()**1.7; raya_h(M,np.cos(b)*q*1.2,np.sin(b)*q*.82,R.uniform(.03,.16)*(1.35-q),R.uniform(.003,.012),1)
    return M
def luz(t,k,N): # haz de luz detrás del personaje, hecho con renglones cortados (plano XY, base en y=0)
    M=Malla(); R=rng('luz',k); 
    for j in range(74):
        y=j*.030; w=.34+.30*(y/2.2)+.05*np.sin(y*7+k); q=R.uniform(.55,1.0)*w; e=R.uniform(.55,1.0)*w; h=.0165 if y<1.75 else .0165*(1-(y-1.75)/.5); M.pon(BLA,np.array([((-q,y-h,0),(e,y-h,0),(e+.02,y+h,0)),((-q,y-h,0),(e+.02,y+h,0),(-q-.02,y+h,0))]))
        for s in (-1,1):
            for z in range(3): raya_h(M,s*(w*R.uniform(.9,1.45)),y+R.uniform(-.01,.01),R.uniform(.02,.12),R.uniform(.004,.010),0)
    return M
# ── golpes exagerados: destello gigante, púa hacia adelante, cúpula, vueltas de aire, esquirlas de tinta, brillo de cristal y llama del aura
def punta(M,c,d,l,w,z,col,x0=0.): # triángulo largo y plano (plano XY) con la base en c
    n=np.array([-d[1],d[0],0]); a=c+d*x0; M.pon(col,np.array([(a+n*w+[0,0,z],a-n*w+[0,0,z],a+d*l+[0,0,z])]))
def nova(t,k,N): # reventón dibujado de frente (plano XY): púas blancas largas con borde violeta y esquirlas; el centro se abre
    M=Malla(); R=rng('nova',k); e=[.72,1.,1.04,1.06,1.06,1.05][k]; g=[1.5,1.15,.78,.50,.28,.12][k]; hu=[0,0,.16,.42,.66,.84][k]; m=30; gi=R.uniform(0,.2)
    lar=[R.uniform(.34,.66) for _ in range(m)]
    for i in R.choice(m,6,replace=False): lar[i]=R.uniform(.86,1.18)
    for lx,esc,col in ((0,1.62,INK),(.006,1.26,IND),(.012,.98,LAV),(.018,.70,BLA)):
        for i in range(m):
            a=gi+(i+.5*((i*7)%3-1)*.4)/m*TAU; d=np.array([np.cos(a),np.sin(a),0]); l=lar[i]*e; ini=hu*l*1.02
            if l-ini<.03: continue
            w=(.085 if lar[i]>.8 else .058)*g*esc; P=d*ini; n=np.array([-d[1],d[0],0]); z=np.array([0,0,lx]); q=.26 if k>1 else 0.; med=P+d*(l-ini)*q; fin=d*(l+.030*esc) if esc>1.2 else d*(l-.05*(1-esc)); M.pon(col,np.array([(med+n*w+z,med-n*w+z,fin+z)]+([(P+z,med-n*w+z,med+n*w+z)] if q else [])))
    if k<2:
        for r,z,c in ((.33,.003,INK),(.30,.009,IND),(.265,.015,LAV),(.225,.021,BLA)): h=[np.array([np.cos(q)*r*g*.8,np.sin(q)*r*g*.8,z]) for q in np.arange(16)*TAU/16]; M.pon(c,np.array([(h[0],h[q],h[q+1]) for q in range(1,15)]))
    for i in range(26): # esquirlas que saltan
        a=R.random()*TAU; d=np.array([np.cos(a),np.sin(a),0]); r=(.35+.75*(1-(1-t)**1.8))*R.uniform(.6,1.25); s=R.uniform(.03,.085)*(1-.72*t); b=a+R.uniform(-.9,.9); f=np.array([np.cos(b),np.sin(b),0]); n=np.array([-f[1],f[0],0]); c=d*r; z=np.array([0,0,.03]); T=lambda q:np.array([(c-f*s*q+z*q,c+n*s*.42*q+z*q,c+f*s*1.9*q+z*q),(c-f*s*q+z*q,c+f*s*1.9*q+z*q,c-n*s*.30*q+z*q)]); M.pon(INK if i%3 else IND,T(1.)); 
        if i%2==0: M.pon(BLA if i%4 else LAV,T(1.25)*0+np.array([(c-f*s*.55+z*1.6,c+n*s*.2+z*1.6,c+f*s*1.2+z*1.6),(c-f*s*.55+z*1.6,c+f*s*1.2+z*1.6,c-n*s*.14+z*1.6)]))
    return M
def huso3(M,A,B,w,cols,rot=0.,caras=6,panza=.16,casco=1.55,rota=0.): # huso macizo afilado de A a B: caras de colores y casco de tinta
    A,B=np.array(A,float),np.array(B,float); d=B-A; L=np.linalg.norm(d); d/=L; x=np.cross(d,[.13,1,.31]); x/=np.linalg.norm(x)+1e-9; y=np.cross(d,x)
    def an(p,r): return [p+(x*np.cos(rot+q*TAU/caras)+y*np.sin(rot+q*TAU/caras))*r for q in range(caras)]
    R1=an(A+d*L*panza,w); R2=an(A+d*L*(panza+.28),w*.62)
    for q in range(caras):
        z=(q+1)%caras; c=cols[q%len(cols)]; M.pon(c,np.array([(A,R1[z],R1[q]),(R1[q],R1[z],R2[z]),(R1[q],R2[z],R2[q]),(R2[q],R2[z],B)])[:,::-1])
    if casco:
        g=w*(casco-1); H1=an(A+d*L*panza,w+g); H2=an(A+d*L*(panza+.28),w*.62+g); A2,B2=A-d*g*1.6,B+d*g*3
        for q in range(caras): z=(q+1)%caras; M.pon(CAS,np.array([(A2,H1[z],H1[q]),(H1[q],H1[z],H2[z]),(H1[q],H2[z],H2[q]),(H2[q],H2[z],B2)])[:,::-1])
    return M
def pua(t,k,N): # púa blanca larguísima que sale del puño: de z=0 a z=-1
    M=Malla(); L=[.80,1.,1.04,1.06,1.07,1.08][k]; g=[1.3,1.,.66,.40,.22,.10][k]; ini=[-.10,-.06,.10,.34,.58,.80][k]; R=rng('pua',k); huso3(M,(0,0,-ini),(0,0,-L),.125*g,[BLA,BLA,LAV,BLA,BLA,IND],.4,casco=1.42)
    for i in range(13):
        a=i*2.4+R.uniform(-.3,.3); r=R.uniform(.07,.22)*(1+.5*t); l0=ini+R.uniform(-.05,.30); l1=min(L*1.02,l0+R.uniform(.22,.62)); o=np.array([np.cos(a)*r,np.sin(a)*r,0]); huso3(M,o+[0,0,-l0],o*1.35+[0,0,-l1],.017*g*R.uniform(.7,1.7)+.002,[[BLA],[INK],[LAV],[IND]][i%4],a,3,casco=1.7 if i%4 in(0,2) else 0)
    for i,(z,r) in enumerate(((.20,.20),(.44,.15),(.66,.10))): # aros que atraviesa
        q=np.clip(t*1.7-.22*i+.25,0,1.3)
        if .02<q<1.15:
            rr=r*(.45+.85*q); w=.060*(1-min(q,1))**.7+.004; m=22; A=np.linspace(0,TAU,m+1); u=1+.12*(np.arange(m+1)%2)
            for e,c,dz in ((1.6,INK,-.012),(.8,BLA if i!=1 else LAV,.012)):
                P=pila([np.cos(A)*(rr+w*e)*u,np.sin(A)*(rr+w*e)*u,0*A-z-.03+dz]); Q=pila([np.cos(A)*(rr-w*e*.6),np.sin(A)*(rr-w*e*.6),0*A-z+.03+dz]); M.pon(c,np.array([y for j in range(m) for y in ((Q[j],P[j],P[j+1]),(Q[j],P[j+1],Q[j+1]))]))
    return M
def cupula(t,k,N): # media esfera de arcos de luz que se abre desde el piso y se deshilacha (radio 1, base en y=0)
    M=Malla(); R=rng('cup'); r0=.40+.62*(1-(1-t)**2.6); er=.95*sm(.50,1.08,t)
    for i in range(26):
        az=R.random()*TAU; el=R.uniform(.05,1.05); n=np.array([np.cos(az)*np.cos(el),np.sin(el),np.sin(az)*np.cos(el)]); x=np.cross(n,[0,1,.02]); x/=np.linalg.norm(x); y=np.cross(n,x); la=R.uniform(.9,2.5)*(1-.25*t); f0=R.random()*TAU+t*(1.4 if i%2 else -1.); ab=R.uniform(.35,1.2); u=np.linspace(0,1,15); a=f0+(u-.5)*la; r=r0*R.uniform(.90,1.06)
        C=(n[None]*np.cos(ab)+(np.cos(a)[:,None]*x+np.sin(a)[:,None]*y)*np.sin(ab)); C[:,1]=np.abs(C[:,1])*.98+.01; W=np.cross(np.gradient(C,axis=0),C); W/=np.linalg.norm(W,axis=1)[:,None]+1e-9; w=[.13,.060,.095,.045][i%4]*(1-.35*t)
        hoja(M,C*r*(1+.0*u[:,None]),W*w,700+i,t,corre=t*6,erosion=er,dientes=.45 if i%3 else .7,nu=15,nv=4,a=.9,b=.35,borde=.2,fu=8,L=[(-99,INK)] if i%4==3 else [(-99,LAV),(.35,BLA)] if i%4==1 else [(-99,INK),(.13,IND),(.32,LAV),(.50,BLA)])
    m=30 # corona contra el piso
    for i in range(m): a=i/m*TAU+R.uniform(-.06,.06); d=np.array([np.cos(a),0,np.sin(a)]); cuchilla(M,d*r0*.92+[0,.02,0],d+np.array([0,R.uniform(.05,.6),0]),R.uniform(.12,.42)*(1-t)**.6+.01,.030*(1-.6*t),[(INK,1.6),(BLA if i%3 else LAV,.9)],(i,'cu'),.5)
    return M
def vueltas(t,k,N): # aros finos de aire que giran alrededor del cuerpo (plano XZ, radio 1)
    M=Malla()
    for i,(r,y,inc,az,l,w,c) in enumerate(((1.0,0,.10,0,4.6,.034,BLA),(.84,.16,.22,1.9,3.8,.026,LAV),(1.12,-.12,.16,3.6,3.2,.022,BLA),(.72,-.04,.30,5.0,4.2,.030,INK),(.95,.30,.12,2.7,2.6,.020,BLA),(1.20,.10,.20,.8,2.6,.018,INK),(.60,.22,.10,3.9,3.4,.022,IND))):
        n=26; u=np.linspace(0,1,n); L=l*np.clip(t*2.6+.35,0,1)*(1-.85*sm(.5,1.0,t)); h=az+5.2*(1-(1-t)**1.7); a=h-L+u*L; rr=r*(.72+.34*(1-(1-t)**2)); f=filo(u,.8,.25)[:,None]*w*(1.15-.5*t); C=polar(rr,a,y+inc*np.sin(a-az)); e=polar(1,a)
        for esc,co,dr in ((1,c,0),)+(((.8,INK,.020),) if c!=INK else ()): # cinta en V para que se vea desde cualquier lado
            A=C+e*dr+np.array([0,1.,0])*f*esc; B=C+e*dr-np.array([0,1.,0])*f*esc; D=C+e*dr+e*f*esc*1.3; M.pon(co,np.array([z for j in range(n-1) for z in ((A[j],D[j],D[j+1]),(A[j],D[j+1],A[j+1]),(D[j],B[j],B[j+1]),(D[j],B[j+1],D[j+1]))]))
    return M
def esquirla(t,k,N): # pedazos de tinta filosos que vuelan para todos lados
    M=Malla(); R=rng('esq'); s1=1-(1-t)**2.3
    for i in range(46):
        v=R.normal(size=3); v[1]=abs(v[1])*.9-.15; v/=np.linalg.norm(v); d=(.12+1.02*s1*R.uniform(.45,1.1)); p=v*d+np.array([0,-.42*t*t,0]); g=R.uniform(-5,5)*t+i; x=np.cross(v,[.3,1,.1]); x/=np.linalg.norm(x); y=np.cross(v,x); f=x*np.cos(g)+v*np.sin(g); n=np.cross(f,y*np.cos(g*.7)+v*np.sin(g*.7)); n/=np.linalg.norm(n)+1e-9; l=(R.uniform(.05,.15) if i%6 else R.uniform(.20,.30))*(1-.72*t**1.4); w=l*R.uniform(.25,.60); o=np.cross(f,n); q=[p-f*l,p+n*w*.8,p+f*l*1.25,p-n*w*.45]; z=p+o*w*.35; M.pon(INK,np.array([(q[a],q[(a+1)%4],z) for a in range(4)]+[(q[a],p-o*w*.3,q[(a+1)%4]) for a in range(4)]))
        if i%3==0: e=o*(w*.35+.004); M.pon(BLA if i%2 else IND,np.array([(p-f*l*.7+e*.5,p+n*w*.5+e,p+f*l*.9+e*.6)]))
    return M
def destello(t,k,N): # brillo de cristal: cruz de cuatro puntas con rombo adentro (plano XY)
    M=Malla(); e=[.55,1.,.92,.70,.42][k]; g=[1.4,1.,.72,.45,.22][k]; gi=[-.10,0,.03,.05,.06][k]
    for esc,c,z in ((1.55,INK,0),(1.18,IND,.004),(.86,LAV,.008),(.55,BLA,.012)):
        for i in range(8):
            a=gi+i*TAU/8; l=(1. if i%4==0 else .62 if i%2==0 else .24)*e; w=(.075 if i%2==0 else .045)*g*esc; d=np.array([np.cos(a),np.sin(a),0]); n=np.array([-d[1],d[0],0]); o=np.array([0,0,z]); M.pon(c,np.array([(o-n*w,o+d*(l+.05*(esc-.5))*(1. if esc>.6 else .82),o+n*w)][0:1])[:,::-1])
    for i in range(6): a=gi+.5+i*TAU/6; d=np.array([np.cos(a),np.sin(a),0]); r=.30+.45*t+.05*(i%3); s=.035*(1-t)*(1+(i%2)); p=d*r; M.pon(BLA if i%2 else LAV,np.array([(p+[s,0,.01],p+[0,s,.01],p-[s,0,-.01]),(p+[s,0,.01],p-[s,0,-.01],p-[0,s,-.01])]))
    return M
def llama(t,k,N): # aura: fuego que rodea la silueta y sube (plano XY, base en y=0, alto 1, mira a +Z)
    M=Malla(); na,nr=58,8; A=np.linspace(-.42*np.pi,1.42*np.pi,na)[:,None]; r=np.linspace(0,1,nr)[None]; n=fbm('lla',8,8); m=fbm('lla2',8,8); ca,sa=np.cos(A),np.sin(A); arr=.5+.5*sa
    q=np.abs(A-np.pi/2)/(TAU*.46) # 0 arriba, 1 abajo: el fuego corre hacia arriba
    lar=(.13+.40*arr**1.5)*(.62+.62*n(q*7+t*8,np.sign(A-np.pi/2)*2.+.4)+.38*np.abs(np.sin(q*17+t*TAU*2+(A>np.pi/2)*1.3)))*np.clip((1.02-q)*5,0,1); lar=np.maximum(lar,.012)
    X0,Y0=ca*.215,.37+sa*.40; up=(1-np.abs(ca)*.35)*arr; P=pila([X0+ca*lar*r*(1-.45*arr)+.03*np.sin(r*4+t*TAU+q*9)*arr*r,Y0+sa*lar*r*.55+lar*r*up*.55,0*r]); f=1.02-r-.42*m(q*9+t*8,r*2.2)*r; g=(1-r)+.30*m(q*10+t*8,r*3+4)
    M.capas(corta(rejilla(P,np.broadcast_to(f,(na,nr)),np.broadcast_to(g,(na,nr))),0,0.),1,[(-99,INK),(.16,IND),(.44,LAV),(.72,BLA)])
    for i in range(12): # lenguas y chispas sueltas que suben
        R=rng('ll3',i); v=(t+R.random())%1; x=R.uniform(-.36,.36)*(1-.35*v); y=.30+.85*v; s=.050*np.sin(np.pi*v)**.8*R.uniform(.6,1.3); M.pon([IND,LAV,BLA][i%3],np.array([((x-s*.45,y,.01),(x+s*.45,y,.01),(x+.02*np.sin(v*9),y+s*2.3,.01)),((x+s*.45,y,.01),(x-s*.45,y,.01),(x,y-s*.8,.01))]))
    return M
FX={'remolino':(remolino,8,1),'tajo':(tajo,7,0),'aro':(aro,8,0),'lanza':(lanza,9,0),'arcos':(arcos,11,0),'agujas':(agujas,5,0),'estallido':(estallido,5,0),'puntos':(puntos,5,0),'humo':(humo,9,0),'piso':(piso,10,0),'chispas':(chispas,8,0),'viento':(viento,9,0),'salpica':(salpica,6,1),'lineas':(lineas,8,0),'corona':(corona,8,0),'erizo':(erizo,6,0),'esfera':(esfera,8,0),'tornado':(tornado,8,1),'garra':(garra,7,0),'tinta':(tinta,7,0),'rayo':(rayo,6,1),'canon':(canon,9,0),'krackle':(krackle,6,0),'aros':(aros,6,0),'estrella':(estrella,5,0),'rajas':(rajas,3,0),'charco':(charco,2,0),'luz':(luz,2,0),'nova':(nova,6,0),'pua':(pua,6,0),'cupula':(cupula,8,0),'vueltas':(vueltas,8,0),'esquirla':(esquirla,6,0),'destello':(destello,5,0),'llama':(llama,8,1)}
def cuadro(a): n,k=a; f,N,b=FX[n]; return n,k,f((k/N) if b else (k+.35)/(N-.3),k,N).cerrar()
def todos():
    from multiprocessing import Pool
    L=[(n,k) for n in FX for k in range(FX[n][1])]
    with Pool(4) as p: R=p.map(cuadro,L,chunksize=2)
    D={n:[None]*FX[n][1] for n in FX}
    for n,k,m in R: D[n][k]=m
    return D
if __name__=='__main__':
    import time,pickle; t=time.time(); D=todos(); pickle.dump(D,open('fx.pkl','wb')); print(round(time.time()-t,1),'s'); tt=0
    for n in D: q=[sum(len(b[1]) for b in m.values()) for m in D[n]]; tt+=sum(q); print(n,q,'capas',[len(m) for m in D[n]])
    print('total',tt)
