"""yegua.py : modela a Canela como un cuerpo continuo (volumen + piel lisa) sobre los 26 huesos en reposo, la corta por hueso con solape,
le hace crines y cola por mechones, y la ropa de montar siguiendo la forma del lomo. Deja o21/yegua.npz (piezas) para el juego y para mirar."""
import json,numpy as np,sys
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
import bpy,bmesh
R=np.array(json.load(open('o21/yegua_h.json'))['reposo']); O=R[:,:3]; M=R[:,3:].reshape(26,3,3)
rng=np.random.default_rng(7); P=lambda *c:np.array(c,float)
def hx(*c): return np.array(c,float)
C1,C1b,C2,C3=hx(136,74,44),hx(166,98,58),hx(94,50,33),hx(50,31,27); CR,CR2,CR3=hx(240,224,188),hx(218,194,150),hx(176,146,106); NEG=hx(20,16,16); CAS,CAS2=hx(74,60,52),hx(108,92,78); BLA=hx(244,238,226); ROS=hx(150,104,94)
MO1,MO2,MO3=hx(142,86,50),hx(96,57,36),hx(62,38,27); TU,TE,HIE,ORO=hx(48,150,144),hx(204,104,64),hx(200,194,184),hx(222,178,96); SOGA=hx(212,192,150)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def suma(L,k):
    d=L[0]
    for x in L[1:]: d=smin(d,x,k)
    return d
def loc(X,b): return (X-O[b-1])@M[b-1]           # mundo -> hueso
def elip(X,c,r,ry=0,rx=0,rz=0):
    q=X-P(*c)
    for an,i,j in ((rx,1,2),(ry,2,0),(rz,0,1)):
        if an: co,si=np.cos(an),np.sin(an); q=q.copy(); a,b=q[...,i].copy(),q[...,j].copy(); q[...,i]=co*a+si*b; q[...,j]=-si*a+co*b
    r=P(*r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cono(X,a,b,ra,rb,ax=1.):                      # tubo que se afina; ax<1 lo aplasta de costado
    a,b=P(*a),P(*b); S=P(1/ax,1,1); q=(X-a)*S; d=(b-a)*S; h=np.clip((q@d)/(d@d),0,1); return (np.linalg.norm(q-h[...,None]*d,axis=-1)-(ra+(rb-ra)*h))*min(1,(1+ax)/2)
def caja(X,c,t,r=.03,rx=0,rz=0):
    q=X-P(*c)
    for an,i,j in ((rx,1,2),(rz,0,1)):
        if an: co,si=np.cos(an),np.sin(an); q=q.copy(); a,b=q[...,i].copy(),q[...,j].copy(); q[...,i]=co*a+si*b; q[...,j]=-si*a+co*b
    q=np.abs(q)-P(*t)/2+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
ES=np.array([(-2.62,.02,-.55,.30),(-2.42,.42,-.86,.58),(-2.05,.86,-1.02,.78),(-1.6,1.14,-1.12,.90),(-1.15,1.24,-1.13,.95),(-.6,1.10,-1.13,.99),(0,.98,-1.10,1.03),(.6,.96,-1.0,1.04),(1.1,1.04,-.84,1.0),(1.6,1.12,-.70,.98),(2.05,1.05,-.60,.90),(2.45,.78,-.42,.70),(2.72,.42,-.22,.40)])
def tronco(X):
    from scipy.interpolate import PchipInterpolator as I
    z=np.clip(X[...,2],ES[0,0],ES[-1,0]); t,b,w=(I(ES[:,0],ES[:,i])(z) for i in (1,2,3)); cy=(t+b)/2; hh=(t-b)/2; y=(X[...,1]-cy)/hh; w=w*(1-.10*np.clip(y,0,1)**2); e=2.25
    f=(np.abs(X[...,0]/w)**e+np.abs(y)**e)**(1/e)-1; d=f*np.minimum(w,hh)*.92; o=np.abs(X[...,2]-z); return np.where(o>0,np.hypot(np.maximum(d,0),o)+np.minimum(d,0),d)
def hueso_cuerpo(X):
    L=[tronco(X)]
    for s in (-1,1):
        L+=[elip(X,(s*.60,-.02,-1.50),(.42,1.02,.62),rx=.30),elip(X,(s*.60,-.62,-1.42),(.36,.56,.52)),elip(X,(s*.30,-.40,-2.22),(.40,.52,.40)),elip(X,(s*.55,.18,1.72),(.52,.92,.90),rx=-.2),elip(X,(s*.58,-.42,1.62),(.42,.72,.72)),elip(X,(s*.36,.86,1.35),(.34,.30,.62)),elip(X,(s*.30,.30,2.34),(.34,.66,.40))]
    return suma(L,.22)
def pata_d(X,b,s): # brazo, caña y casco de adelante
    if b==0: return suma([cono(X,(0,.25,.04),(0,-.62,.02),.46,.30,.80),cono(X,(0,-.55,.02),(0,-1.24,0),.28,.185,.86),elip(X,(0,-.42,-.14),(.24,.48,.26)),elip(X,(s*.06,-.34,.18),(.24,.44,.22))],.16)
    if b==1: return suma([elip(X,(0,.0,-.03),(.195,.23,.225)),cono(X,(0,-.05,-.02),(0,-.95,-.01),.145,.118,.92),cono(X,(0,-.1,.09),(0,-.95,.07),.075,.07),elip(X,(0,-1.0,.03),(.165,.17,.19))],.07)
    return casco(X)
def casco(X):
    c=cono(X,(0,.02,.0),(0,-.24,-.07),.150,.140); y=np.clip((X[...,1]+.52)/.27,0,1); r=.265-.085*y; q=X-P(0,0,-.075); f=np.hypot(q[...,0]*1.02,q[...,2]+.05*y-.05)-r; d=np.maximum(f*.95,np.abs(q[...,1]+.385)-.135); return smin(smin(c,d-.012,.05),elip(X,(0,-.10,.13),(.09,.12,.08)),.06)
def pata_a(X,b,s):
    if b==0: return suma([cono(X,(0,.2,.05),(0,-.75,.02),.62,.44,.74),elip(X,(s*.10,-.35,.28),(.34,.80,.48)),elip(X,(0,-1.02,-.10),(.29,.40,.36)),elip(X,(s*.12,-.30,-.24),(.32,.72,.40))],.20)
    if b==1: return suma([cono(X,(0,.02,.02),(0,-.60,.05),.36,.24,.76),cono(X,(0,-.5,.05),(0,-1.0,.03),.22,.155,.8),elip(X,(s*.04,-.28,.16),(.22,.42,.24)),cono(X,(0,-.62,.20),(0,-1.06,.17),.07,.075)],.13)
    if b==2: return suma([elip(X,(0,.0,.0),(.185,.24,.24)),elip(X,(0,.10,.17),(.10,.17,.12)),cono(X,(0,-.05,.02),(0,-.90,.0),.155,.125,.92),cono(X,(0,-.1,.12),(0,-.9,.08),.08,.07),elip(X,(0,-.97,.03),(.17,.175,.195))],.07)
    return casco(X)
def cuello(X,b,solo=False):
    r=[((.62,1.04),(.51,.86)),((.51,.86),(.42,.69)),((.42,.69),(.36,.55))][b]; h=[.86,.84,.90][b]; u=np.clip(X[...,1]/h,-.35,1.15); w=r[0][0]+(r[1][0]-r[0][0])*u; p=r[0][1]+(r[1][1]-r[0][1])*u; z=(X[...,2]+.02)/p
    w=w*(1-.42*np.clip(z,0,1)**1.5-.10*np.clip(-z,0,1)); f=(np.hypot(X[...,0]/w,z)-1)*np.minimum(w,p)*.9; o=np.maximum(np.maximum(-.30-X[...,1],X[...,1]-h-.12),0)
    return np.hypot(np.maximum(f,0),o)+np.minimum(f,0) if solo else (f,np.maximum(np.maximum(-X[...,1],X[...,1]-h),0))
def pescuezo(X): # los tres huesos del cuello como un solo tubo, sin lomitas
    S=[cuello(loc(X,b),b-2) for b in (2,3,4)]; w=[np.exp(-(o/.16)**1.0) +1e-12 for _,o in S]; t=sum(w); f=sum(a*q[0] for a,q in zip(w,S))/t; q0=loc(X,2)[...,1]; q1=loc(X,4)[...,1]-.95; o=np.maximum(np.maximum(-.35-q0,q1),0); f=np.hypot(np.maximum(f,0),o)+np.minimum(f,0)
    g=[cono(loc(X,b),(0,-.1,-p),(0,h,-k),ra,rb) for b,p,k,h,ra,rb in ((2,.52,.44,.86,.27,.24),(3,.44,.35,.84,.24,.21),(4,.35,.28,.9,.21,.19))]; return smin(f,np.minimum(np.minimum(g[0],g[1]),g[2]),.16)
def cabeza(X):
    L=[elip(X,(0,.06,-.14),(.37,.42,.50)),cono(X,(0,.10,-.42),(0,-.02,-1.42),.335,.215,.90),elip(X,(0,-.11,-1.66),(.255,.27,.32)),elip(X,(0,-.355,-1.55),(.165,.125,.26)),cono(X,(0,-.34,-.50),(0,-.33,-1.45),.215,.115,.80),cono(X,(0,.02,.12),(0,-.12,-.05),.38,.38,.86)]
    for s in (-1,1): L+=[elip(X,(s*.175,-.20,-.30),(.185,.43,.46)),elip(X,(s*.265,.20,-.54),(.12,.10,.20),rx=.15),cono(X,(s*.285,.02,-.62),(s*.20,-.05,-1.12),.055,.035),elip(X,(s*.155,-.05,-1.84),(.115,.135,.13))]
    d=suma(L,.10)
    for s in (-1,1): d=smax(d,-elip(X,(s*.225,-.045,-1.945),(.075,.075,.05),ry=s*.7),.04); d=smax(d,-elip(X,(s*.335,.115,-.56),(.075,.085,.115)),.05)
    return smax(d,-cono(X,(-.3,-.285,-1.86),(.3,-.285,-1.86),.018,.018),.03)
def oreja(X,s):
    d=elip(X,(0,.24,0),(.125,.36,.10)); return smax(d,-elip(X,(0,.27,-.10),(.075,.27,.085)),.03)
FO={1:lambda X:hueso_cuerpo(loc(X,1))}
for b in (2,3,4): FO[b]=(lambda b:lambda X:cuello(loc(X,b),b-2,True))(b)
FO[5]=lambda X:cabeza(loc(X,5))
for i,s in ((6,-1),(7,1)): FO[i]=(lambda i,s:lambda X:oreja(loc(X,i),s))(i,s)
for j,s in ((0,-1),(1,1)):
    for b in range(3): FO[13+j*3+b]=(lambda q,b,s:lambda X:pata_d(loc(X,q),b,s))(13+j*3+b,b,s)
    for b in range(4): FO[19+j*4+b]=(lambda q,b,s:lambda X:pata_a(loc(X,q),b,s))(19+j*4+b,b,s)
def aparte(b): # de qué carne se corta cada pieza: lo que se mueve suelto no se lleva pliegues ajenos
    if b in (1,2,3): return lambda X:smin(FO[1](X),pescuezo(X),.40)
    if b==4: return pescuezo
    if b==5: return lambda X:smin(smin(FO[5](X),FO[6](X),.05),FO[7](X),.05)
    if b in (6,7): return FO[b]
    a=13+(b-13)//3*3 if b<19 else 19+(b-19)//4*4; ks=(.07,.05) if b<19 else (.12,.08,.05)
    def F(X):
        d=FO[a](X)
        for i,k in enumerate(ks): d=smin(d,FO[a+1+i](X),k)
        return smin(d,FO[1](X),.14) if b==a else d
    return F
def junta(X): # la yegua entera, con la carne unida entre huesos
    d=smin(FO[1](X),pescuezo(X),.40); d=smin(d,FO[5](X),.17)
    for i in (6,7): d=smin(d,FO[i](X),.05)
    for a in (13,16): d=smin(d,smin(smin(FO[a](X),FO[a+1](X),.07),FO[a+2](X),.05),.20)
    for a in (19,23): d=smin(d,smin(smin(smin(FO[a](X),FO[a+1](X),.12),FO[a+2](X),.08),FO[a+3](X),.05),.22)
    return d
def rejilla(a,b,h):
    n=np.ceil((np.array(b)-a)/h).astype(int)+1; g=np.stack(np.meshgrid(*[a[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1); return g
def caja_de(v,m=.12): return v.min(0)-m,v.max(0)+m
def simple(v,f,meta):
    if len(f)<=meta: return v,f
    me=bpy.data.meshes.new('x'); me.from_pydata(v.tolist(),[],f.tolist()); ob=bpy.data.objects.new('x',me); bpy.context.collection.objects.link(ob); md=ob.modifiers.new('d','DECIMATE'); md.ratio=meta/len(f); ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=ev.to_mesh(); m.calc_loop_triangles(); v2=np.array([x.co[:] for x in m.vertices]); f2=np.array([t.vertices[:] for t in m.loop_triangles]); ev.to_mesh_clear(); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me); return v2,f2
def saca(F,cota,h,meta,N=None):   # F: volumen en el mundo -> malla con normales del propio volumen
    g=rejilla(*cota,h); d=np.concatenate([F(x) for x in np.array_split(g,8)],0) if g.shape[0]>16 else F(g)
    v,f,_,_=marching_cubes(d,0); f=f[:,::-1]; v=v*h+np.array(cota[0]); v,f=simple(v,f,meta); e=.02; Q=N or F
    n=np.stack([Q(v+e*np.eye(3)[i])-Q(v-e*np.eye(3)[i]) for i in range(3)],-1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
    c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); 
    if (c*n[f].mean(1)).sum(1).mean()<0: f=f[:,::-1]
    return v,f,n
PZ=[] # hueso, material, vértices (en el hueso), caras, normales, colores
def guarda(b,mat,v,f,n,c): PZ.append((b,mat,(v-O[b-1])@M[b-1],f,n@M[b-1],np.clip(c,0,255)))
def mz(a,b,u): u=np.clip(u,0,1)[...,None]; return a*(1-u)+b*u
def ru(v,k=3.): return (np.sin(v[:,0]*k+1.3)*np.sin(v[:,1]*k*1.17+.4)*np.sin(v[:,2]*k*.93+2.)+.5*np.sin(v[:,0]*k*2.3+v[:,2]*k*1.9)*np.sin(v[:,1]*k*2.1))/1.5
def pelaje(b,v,n):
    q=loc(v,b); c=np.repeat(C1[None],len(v),0); c=mz(c,C1b,.55*np.clip(n[:,1],0,1)+.18*ru(v,2.2)); c=mz(c,C2,.75*np.clip(-n[:,1]-.05,0,1)); c=mz(c,C1b*1.06,.30*np.clip(ru(v,4.4)-.15,0,1))
    if b in (13,14,15,16,17,18,19,20,21,22,23,24,25,26):
        izq=b in (13,14,15); der=b in (23,24,25,26); claro=izq or der; y=v[:,1]; c=mz(c,C2,(2.5-y)/1.2); c=mz(c,C3,(1.55-y)/.45)
        if claro: c=mz(c,BLA,(.98+.07*np.sin(v[:,0]*19)-y)/.05)
        casc=(q[:,1]<-.225)&(b in (15,18,22,26)); k=mz(np.repeat(CAS[None],len(v),0),CAS2,.5+.5*np.sin(q[:,1]*46)); c=np.where(casc[:,None],k,c)
    if b==5:
        c=mz(c,C2,(-q[:,2]-1.0)/.7*.6); c=mz(c,C3,(-q[:,2]-1.45)/.22); c=mz(c,ROS,((-q[:,2]-1.70)/.12)*np.clip(1.2-np.abs(q[:,0])/.12,0,1)*(q[:,1]>-.25)*.8)
        an=.075+.05*np.sin(q[:,2]*3.4+.6)+.05*np.exp(-((q[:,2]+.42)/.16)**2); bl=np.clip((an-np.abs(q[:,0]))/.035,0,1)*np.clip((q[:,1]-.02)/.06,0,1)*np.clip((-q[:,2]-.26)/.06,0,1)*np.clip((q[:,2]+1.62)/.08,0,1); c=mz(c,BLA,bl)
        for s in (-1,1): c=mz(c,NEG*1.5,1.25-np.linalg.norm((q-P(s*.225,-.045,-1.945))/P(.075,.075,.09),axis=1)); c=mz(c,C3*.8,2.0*(1.35-np.linalg.norm((q-P(s*.33,.115,-.56))/P(.13,.115,.15),axis=1)))
        c=mz(c,NEG*1.6,1.5-np.abs(q[:,1]+.285)/.022-np.clip((q[:,2]+1.45)*9,0,9))
    if b in (6,7): c=mz(c,C3,(q[:,1]-.42)/.12); c=np.where((elip(q,(0,.27,-.10),(.085,.29,.095))<.0)[:,None],mz(np.repeat(C3[None],len(v),0),CR2,.25+0*v[:,0]),c)
    return c
META={1:2300,2:420,3:380,4:380,5:1900,6:150,7:150,13:420,14:340,15:330,19:560,20:360,21:340,22:330}; META.update({16:420,17:340,18:330,23:560,24:360,25:340,26:330})
EXT={1:.16,2:.24,3:.2,4:.16,5:.06,6:.03,7:.03,13:.05,16:.05,19:.06,23:.06}
def cuerpo():
    for b in list(range(1,8))+list(range(13,27)):
        g=rejilla([-1.7,-.05,-6.4],[1.7,7.2,3.3],.16); m=FO[b](g)<.25; v=g[m]; co=caja_de(v,.1); e=EXT.get(b,.09); h=.075 if b==1 else .034 if b in (5,6,7) else .04 if b in (15,18,22,26,14,17,21,25) else .055
        A_=aparte(b); F=lambda X,b=b,e=e,A_=A_:smax(A_(X),FO[b](X)-e,.02); v,f,n=saca(F,co,h,META[b],N=junta); guarda(b,'pelo',v,f,n,pelaje(b,v,n))
def ojo():
    for s in (-1,1):
        F=lambda X,s=s:elip(loc(X,5),(s*.315,.112,-.56),(.085,.082,.115)); c0=O[4]+M[4]@P(s*.315,.112,-.56); v,f,n=saca(F,(c0-.2,c0+.2),.03,130); q=loc(v,5); c=mz(np.repeat(hx(34,20,16)[None],len(v),0),hx(96,56,32),1.6*np.clip((-(q[:,1]-.112))/.08,0,1)); guarda(5,'ojo',v,f,n,c)
        F=lambda X,s=s:elip(loc(X,5),(s*.392,.150,-.60),(.018,.022,.026)); c0=O[4]+M[4]@P(s*.392,.150,-.60); v,f,n=saca(F,(c0-.08,c0+.08),.016,40); guarda(5,'pelo',v,f,n,np.repeat(BLA[None],len(v),0))
# ---- mechones: tubo aplastado que nace ancho, se dobla y termina en punta
def mechon(p,w,g,lado,c0,c1,nl=6,ns=6):
    p=np.array(p,float); t=np.linspace(0,1,len(p)); u=np.linspace(0,1,nl); from scipy.interpolate import PchipInterpolator as I
    q=I(t,p)(u); d=np.gradient(q,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); L=np.array(lado,float); V,F,N,C=[],[],[],[]
    for i in range(nl):
        a=L-d[i]*(L@d[i]); a/=np.linalg.norm(a); b=np.cross(d[i],a); k=np.sin(np.pi*min(1,(u[i]*.80+.20)))**.8 if i<nl-1 else .06
        for j in range(ns):
            an=2*np.pi*j/ns; r=a*np.cos(an)*w*k+b*np.sin(an)*g*k; V.append(q[i]+r); m=a*np.cos(an)/w+b*np.sin(an)/g; N.append(m/np.linalg.norm(m)); C.append(c0*(1-u[i])+c1*u[i]-(14 if j%2 else 0)*np.array([1,1,.8]))
    for i in range(nl-1):
        for j in range(ns): a=i*ns+j; b=i*ns+(j+1)%ns; F+= [(a,b,b+ns),(a,b+ns,a+ns)]
    F+=[(0,j+1,j) for j in range(1,ns-1)]; F+=[((nl-1)*ns,(nl-1)*ns+j,(nl-1)*ns+j+1) for j in range(1,ns-1)]
    V,F,N,C=np.array(V),np.array(F),np.array(N),np.array(C); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    if (c*N[F].mean(1)).sum()<0: F=F[:,::-1]
    return V,F,N,C
def pelos(b,L):
    V,F,N,C=[],[],[],[]; k=0
    for v,f,n,c in L: V.append(v);F.append(f+k);N.append(n);C.append(c);k+=len(v)
    PZ.append((b,'crin',np.concatenate(V),np.concatenate(F),np.concatenate(N),np.clip(np.concatenate(C),0,255)))
def crines():
    tn=[CR,CR2,hx(248,234,204),CR3]
    for b in (2,3,4):
        L=[]; h=.88; pr=[(1.0,.86),(.86,.70),(.70,.55)][b-2]
        for i in range(8):
            y=(i+.3)/8*h+.06; z=pr[0]+(pr[1]-pr[0])*y/h-.10; s=1 if i%4 else -1; la=rng.uniform(.62,1.05)*(1.05-.10*(b-2)); an=rng.uniform(.42,.58); r=lambda a:rng.uniform(-a,a); c=tn[rng.integers(0,3)]
            L.append(mechon([(0,y,z-.03),(s*.16,y+.08,z+.07),(s*(.30+r(.03)),y-.18*la,z-.02+r(.05)),(s*(an+r(.05)),y-.66*la,z-.22+r(.08)),(s*(an-.02+r(.05)),y-1.02*la,z-.26+r(.12))],.155,.062,(0,.45,1),c,CR3))
        L.append(mechon([(0,-.12,pr[0]-.12),(0,h*.35,pr[0]*.94-.02),(0,h*.75,pr[1]*1.02),(0,h*1.12,pr[1]-.12)],.12,.13,(1,0,0),CR2,CR)) ; pelos(b,L)
    L=[]
    for i in range(6): x=(i-2.5)*.055; r=lambda a:rng.uniform(-a,a); L.append(mechon([(x*.6,.46,.02),(x,.60,-.18),(x*1.7+r(.03),.50,-.46),(x*2.4+r(.04),.33+r(.03),-.70),(x*2.7+r(.06),.18+r(.05),-.90+r(.08))],.095,.05,(1,0,0),tn[i%3],CR3))
    for i in range(3): L.append(mechon([(0,.30,.38-.05*i),(.10,.44-.02*i,.24),(.24,.34,.16+.05*i),(.36,.06,.12+.06*i),(.40,-.30,.10+.08*i)],.13,.055,(0,.4,1),tn[i],CR3))
    pelos(5,L)
    for k in range(5): # cola: cada hueso trae sus mechones y pisan al siguiente
        L=[]; w=[.20,.30,.33,.30,.22][k]; n=[5,8,9,8,7][k]; la=[1.15,1.35,1.45,1.40,1.25][k]
        for i in range(n):
            an=2*np.pi*i/n+k*.6; x,z=np.cos(an)*w,np.sin(an)*w*.85; r=lambda a:rng.uniform(-a,a); m=[.55,1.0,1.1,1.0,.8][k]; l2=la*rng.uniform(.82,1.1); L.append(mechon([(x*m*.5,.14,z*m*.5),(x*.95,-.22*l2,z*.95),(x*1.15+r(.05),-.58*l2,z*1.15+r(.05)),(x*(.95 if k<4 else .5)+r(.08),-1.0*l2,z*(.95 if k<4 else .5)+r(.08))],.17*[.8,1,1.05,1,.85][k],.085,(-np.sin(an),0,np.cos(an)),tn[i%4],CR3 if k>1 else CR2,nl=6))
        L.append(mechon([(0,.2,0),(0,-.3,0),(0,-.7,0),(0,-1.05,0)],w*.75,w*.65,(1,0,0),CR2,CR2)); pelos(8+k,L)
# ---- ropa de montar: cáscaras que copian el cuerpo
def cinto(X,F,n,o,anc,e0=-.03,e1=.035): return smax(smax(F-e1,-(F-e0),.01),np.abs((X-P(*o))@P(*n))-anc,.012)
def aro(X,c,r,g,eje=0): q=X-P(*c); i=[k for k in range(3) if k!=eje]; return np.hypot(np.hypot(q[...,i[0]],q[...,i[1]])-r,q[...,eje])-g
def montura():
    W=lambda F:(lambda X:F(loc(X,1))); Cu=hueso_cuerpo; G=lambda a,b:(O[0]+P(*a),O[0]+P(*b))
    nz,na=46,32; Zs=np.linspace(-1.34,1.40,nz+1); As=np.linspace(-1.98,1.98,na+1); V=np.zeros((nz+1,na+1,3)); lar=1+.0*Zs
    for i,zz in enumerate(Zs):
        lo,hi=np.full(na+1,.3),np.full(na+1,2.2); fl=.055+.02*np.sin(As*7)*np.clip(np.abs(As)-1.2,0,1)+.012*np.sin(zz*9)*np.clip(np.abs(As)-1.2,0,1)
        for _ in range(16): r=(lo+hi)/2; q=np.stack([np.sin(As)*r,np.cos(As)*r-.05,np.full(na+1,zz)],-1); d=Cu(q)-fl; lo,hi=np.where(d<0,r,lo),np.where(d<0,hi,r)
        V[i]=np.stack([np.sin(As)*r,np.cos(As)*r-.05,np.full(na+1,zz)],-1)
    N=np.cross(np.gradient(V,axis=1),np.gradient(V,axis=0)); N/=np.linalg.norm(N,axis=-1,keepdims=True); N*=np.sign((N*V)[...,:2].sum(-1,keepdims=True).mean())
    BA=[MO3,CR,CR,TU,TU,TU,CR,TE,TE,CR,TU,TU]; v,f,n,c=[],[],[],[]
    def col(i,j):
        if j in (0,na-1): return CR if i%2 else CR3
        k=(i+abs((j%8)-4))%23; u=k; 
        if i<2 or i>=nz-2: return MO3
        if u<5: return TU
        if u<6: return CR
        if u<9: return TE
        if u<10: return CR
        if u<13: return MO2
        if u<14: return CR
        if u<16: return TE
        if u<17: return CR
        if u<22: return TU
        return CR
    for i in range(nz):
        for j in range(na):
            k=len(v); v+=[V[i,j],V[i,j+1],V[i+1,j+1],V[i+1,j]]; n+=[N[i,j],N[i,j+1],N[i+1,j+1],N[i+1,j]]; co=col(i,j)*(1-.05*((i+j)%2)); c+=[co]*4; f+=[(k,k+1,k+2),(k,k+2,k+3)]
    for j in range(na): # canto de adelante y de atrás
        for i,sg in ((0,-1),(nz,1)): k=len(v); d=V[i][[j,j+1]]*np.array([.93,.93,1]); v+=[V[i,j],V[i,j+1],d[1],d[0]]; n+=[(0,0,sg)]*4; c+=[MO3]*4; f+=[(k,k+1,k+2),(k,k+2,k+3)]
    v,f,n,c=np.array(v),np.array(f),np.array(n,float),np.array(c); g=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); m=(g*n[f].mean(1)).sum(1)<0; f[m]=f[m][:,::-1]
    PZ.append((1,'tela',v,f,n,c))
    def cuero(X):
        d=Cu(X); y,z,x=X[...,1],X[...,2],np.abs(X[...,0]); fal=smax(smax(smax(d-.15,-(d+.02),.03),((z-.04)/.62)**2*.5+((y-.70)/.72)**2*.5-.5,.05),-(y-.12),.05)
        fen=smax(smax(d-.205,-(d-.05),.03),(np.abs(z+.02)-.17-.05*np.clip(1-y,0,1)),.04); fen=smax(fen,-(y+.62),.05); fen=smax(fen,y-.95,.05)
        as_=smax(elip(X,(0,1.12,.10),(.60,.30,.92)),-elip(X,(0,1.66,.10),(.62,.40,.66)),.10); pom=elip(X,(0,1.30,-.72),(.46,.30,.20),rx=-.35); cu=smin(cono(X,(0,1.45,-.78),(0,1.78,-.86),.085,.075),elip(X,(0,1.86,-.87),(.18,.075,.19)),.06); arz=smax(elip(X,(0,1.22,.94),(.60,.50,.16),rx=.42),-(y-.95),.05); bor=cono(X,(-.40,1.58,1.02),(.40,1.58,1.02),.06,.06); s=suma([as_,pom,arz],.10); s=smin(s,bor,.08); s=smin(s,cu,.08); s=smin(s,fal,.06); return smin(s,fen,.03)
    v,f,n=saca(W(cuero),G((-1.5,-.8,-1.3),(1.5,2.1,1.4)),.045,1900); q=loc(v,1); d=Cu(q); c=mz(np.repeat(MO1[None],len(v),0),MO2,.45*np.clip(.4-n[:,1],0,1)+.25*ru(v,5)); c=mz(c,hx(176,112,66),.6*np.clip(n[:,1]-.55,0,1)*(q[:,1]>1.0)); ct=np.abs(((q[:,2]-.04)/.60)**2*.5+((q[:,1]-.62)/.80)**2*.5-.42)<.035; c[ct&(q[:,1]<1.0)&(q[:,1]>.05)]=MO3; guarda(1,'cuero',v,f,n,c)
    def correas(X):
        d=Cu(X); y,z,x=X[...,1],X[...,2],np.abs(X[...,0]); ci=smax(smax(d-.055,-(d+.03),.01),np.abs(z+.42)-.14,.02); ci=smax(ci,y-.35,.03); pe=smax(smax(d-.05,-(d+.03),.01),np.abs((y+.02)-(z+1.4)*.30-.10)-.075,.02); pe=smax(pe,z+.95,.03)
        co=caja(np.stack([x,y,z],-1),(1.22,-.62,-.02),(.05,.62,.12),.02); return smin(smin(ci,pe,.01),co,.01)
    v,f,n=saca(W(correas),G((-1.5,-1.4,-3.0),(1.5,.6,.3)),.045,900); q=loc(v,1); guarda(1,'cuero',v,f,n,mz(np.repeat(MO3[None],len(v),0),MO2,.4+.3*n[:,1]))
    def alf(X): Y=np.stack([np.abs(X[...,0]),X[...,1],X[...,2]],-1); a=caja(Y,(1.10,.36,1.50),(.40,.92,.94),.16,rz=.10); t=caja(Y,(1.15,.60,1.50),(.42,.50,.99),.14,rz=.10); return smin(smin(a,t,.02),smax(smax(Cu(X)-.13,-(Cu(X)-.0),.02),np.maximum(np.abs(X[...,2]-1.5)-.24,.55-X[...,1]),.03),.03)
    v,f,n=saca(W(alf),G((-1.6,-.3,.8),(1.6,1.5,2.2)),.05,760); q=loc(v,1); c=mz(np.repeat(MO2[None],len(v),0),MO1,((q[:,1]-.36)/.03)*(np.abs(q[:,0])>1.0)); guarda(1,'cuero',v,f,n,c)
    def rollo(X): d=np.maximum(np.hypot(X[...,1]-1.40,X[...,2]-1.44)-.27,np.abs(X[...,0])-.86); return d-.02
    v,f,n=saca(W(rollo),G((-1.1,1.0,1.0),(1.1,1.8,1.9)),.045,420); q=loc(v,1); r=np.hypot(q[:,1]-1.40,q[:,2]-1.44); an=np.arctan2(q[:,1]-1.40,q[:,2]-1.44); c=mz(np.repeat(SOGA[None],len(v),0),TE,(np.abs(np.abs(q[:,0])-.66)<.06)*1.); e=np.abs(q[:,0])>.83; c[e]=np.where((np.sin(r*46+an)>0)[e][:,None],SOGA,CR3); c[np.abs(np.abs(q[:,0])-.36)<.055]=MO3; guarda(1,'tela',v,f,n,c)
    def lazo(X): # soga enrollada colgada adelante, del lado derecho
        q=X-P(1.05,.62,-.86); L=[aro(q,(.05+.045*i,-.02*i,0),.34-.012*i,.034,0) for i in range(3)]; return suma(L,.01)
    v,f,n=saca(W(lazo),G((.9,.15,-1.4),(1.4,1.1,-.4)),.028,520); q=loc(v,1); guarda(1,'tela',v,f,n,mz(np.repeat(SOGA[None],len(v),0),CR3,.5+.5*np.sin(np.arctan2(q[:,1]-.62,q[:,2]+.86)*34+q[:,0]*30)))
    def estr(X): Y=np.stack([np.abs(X[...,0]),X[...,1],X[...,2]],-1); t=Y-P(1.22,-1.06,-.04); a=smax(np.hypot(np.hypot(t[...,0]*1.05,np.maximum(t[...,1],-.10)*1.0)-.20,np.maximum(np.abs(t[...,2])-.10,0))-.028,-(t[...,1]+.16),.02); return smin(a,caja(t,(0,-.16,0),(.44,.065,.34),.03),.03)
    v,f,n=saca(W(estr),G((-1.6,-1.4,-.4),(1.6,-.75,.3)),.03,480); guarda(1,'cuero',v,f,n,mz(np.repeat(MO2[None],len(v),0),MO1,n[:,1]))
    def met(X):
        Y=np.stack([np.abs(X[...,0]),X[...,1],X[...,2]],-1); L=[elip(X,(0,-.10,-2.66),(.15,.15,.05)),aro(Y,(1.17,.06,-.02),.095,.024,0)]
        for y,z in ((.92,-.50),(.92,.66)): L.append(elip(Y,(.98,y,z),(.05,.095,.095)))
        L+=[elip(Y,(1.33,.36,1.50),(.04,.085,.085)),elip(X,(0,1.945,-.87),(.10,.025,.10)),aro(Y,(1.03,.30,-.42),.10,.024,0)]; return suma(L,.005)
    v,f,n=saca(W(met),G((-1.5,-.4,-2.9),(1.5,2.1,1.8)),.032,620); guarda(1,'metal',v,f,n,mz(np.repeat(HIE[None],len(v),0),TU*1.1,(np.abs(loc(v,1)[:,2]+2.66)<.2)*.0))
def cabezada():
    W=lambda F:(lambda X:F(loc(X,5))); c0=O[4]; G=(c0-P(.8,1.2,2.2),c0+P(.8,1.0,.8))
    def ti(X):
        d=cabeza(X); Y=np.stack([np.abs(X[...,0]),X[...,1],X[...,2]],-1); a=cinto(X,d,(0,.12,.993),(0,0,-1.20),.055); b=smax(cinto(X,d,(0,.42,-.907),(0,.42,-.30),.045),-(X[...,1]-.20),.02); g=smax(cinto(X,d,(0,.50,.866),(0,.40,-.02),.048),-(X[...,1]+.36),.02)
        n=P(0,.86,.51); ca=smax(cinto(X,d,(0,.80,-.60),(0,-.02,-.72),.05),np.maximum(X[...,2]+.32,-X[...,2]-1.42),.02); ca=smax(ca,.12-Y[...,0],.02); return suma([a,b,g,ca],.012)
    v,f,n=saca(W(ti),G,.030,950); q=loc(v,5); c=mz(np.repeat(MO3[None],len(v),0),MO2,.35+.3*n[:,1]); fr=(np.abs((q-P(0,.42,-.30))@P(0,.42,-.907))<.05)&(q[:,1]>.22); c[fr]=np.where((np.sin(q[fr][:,0]*42)>0)[:,None],TU,CR); guarda(5,'cuero',v,f,n,c)
    def me(X): Y=np.stack([np.abs(X[...,0]),X[...,1],X[...,2]],-1); return suma([aro(Y,(.262,-.26,-1.40),.105,.024,0),elip(Y,(.345,.24,-.36),(.045,.085,.085)),elip(Y,(.275,-.06,-1.215),(.035,.06,.06))],.005)
    v,f,n=saca(W(me),G,.024,400); guarda(5,'metal',v,f,n,mz(np.repeat(HIE[None],len(v),0),ORO,(np.abs(loc(v,5)[:,2]+.36)<.13)*1.))
if __name__=='__main__':
    import time; t=time.time(); q=sys.argv[1:] ; cuerpo(); print('cuerpo',round(time.time()-t,1)); ojo(); crines(); montura(); print('montura',round(time.time()-t,1)); cabezada()
    d={}
    for i,(b,m,v,f,n,c) in enumerate(PZ): d.update({f'{i}_b':b,f'{i}_m':m,f'{i}_v':v.astype('f4'),f'{i}_f':f.astype('i4'),f'{i}_n':n.astype('f4'),f'{i}_c':c.astype('f4')})
    np.savez('o21/yegua.npz',n=len(PZ),**d); print(len(PZ),'piezas',sum(len(p[2]) for p in PZ),'vért',sum(len(p[3]) for p in PZ),'caras',round(time.time()-t,1),'s')
