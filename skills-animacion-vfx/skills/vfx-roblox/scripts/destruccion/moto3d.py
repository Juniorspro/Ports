"""moto3d.py: pasa 3 motos de Motonetas (modeladas en Blender) al formato de los autos del juego.
Saca lo que no se ve, baja los triángulos pieza por pieza y arma: carrocería, dirección (gira con el manubrio), dos ruedas, vidrio y pata de apoyo.
Marco del juego: x adelante, y izquierda, z arriba, en metros.   python3 moto3d.py  -> moto/<n>.pkl"""
import pickle,sys,numpy as np,fast_simplification as fs,time
from scipy.spatial import cKDTree
sys.path.append('../motos')
MO=dict(m_sendero=('skua','d8141c'),m_pista=('ninja','3fae2a'),m_crucero=('fatboy','7a7d80')); ES=1.2
GR=dict(rued_d='del',rued_t='tra',horq='dir',direc='dir',puno='dir',maf='dir',mae='dir',fuelle='dir',pata='pata')
VI=('vidrio','humo'); BR=('cromo','espejo','plata','alu','acero','titan','oro','bronce')
gir=lambda A:np.stack([-A[...,2],-A[...,0],A[...,1]],-1)
def une(P): # soldar: puntos únicos y caras
    q=np.round(P.reshape(-1,3)*20000).astype(np.int64); _,i,v=np.unique(q,axis=0,return_index=True,return_inverse=True); F=v.reshape(-1,3); ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]); return P.reshape(-1,3)[i],F[ok]
def comps(V,F):
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    n=len(V); e=np.concatenate([F[:,[0,1]],F[:,[1,2]]]); k,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),directed=False); lf=l[F[:,0]]; o=np.argsort(lf,kind='stable'); c=np.flatnonzero(np.diff(lf[o]))+1; return np.split(o,c)
def area(P): return np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2
def normales(P,ang=48): # suavizado por ángulo
    n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); l=np.linalg.norm(n,axis=1,keepdims=True); u=n/(l+1e-12); q=np.round(P.reshape(-1,3)*4000).astype(np.int64); _,v=np.unique(q,axis=0,return_inverse=True); v=v.ravel(); o=np.argsort(v,kind='stable'); c=np.split(o,np.flatnonzero(np.diff(v[o]))+1); N=np.repeat(u,3,0); fc=np.arange(len(P)*3)//3; co=np.cos(np.radians(ang))
    for g in c:
        if len(g)<2: continue
        f=fc[g]; m=(u[f]@u[f].T)>co; s=m@n[f]; N[g]=s/(np.linalg.norm(s,axis=1,keepdims=True)+1e-12)
    return N.reshape(-1,3,3)
def achica(P,meta,ag=5):
    V,F=une(P)
    if len(F)<=meta or len(F)<14: return V[F]
    try: v,f=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=max(int(meta),8),agg=ag)
    except Exception: return V[F]
    R=np.asarray(v,float)[f]; a=area(R); return R[a>1e-9]
def visible(P,T,n=46): # ¿se ve desde afuera? rayos desde el centro de cada cara
    i=np.arange(n)+.5; ph=np.arccos(1-2*i/n); th=i*2.39996323; H=np.stack([np.sin(ph)*np.cos(th),np.sin(ph)*np.sin(th),np.cos(ph)],1); H=H[H[:,2]>-.35]; from hornea import Escena; e=Escena(T); c=P.mean(1); g=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-12; v=np.zeros(len(P),int); D=np.linalg.norm(P-c[:,None],axis=2).max(1)
    for d in H:
        k=np.flatnonzero(g@d>.02); 
        if len(k): v[k]+=~e.tapa(c[k]+g[k]*.0012+d*.0008,np.repeat(d[None],len(k),0))
    return v
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(0,2,4)])
def cuotas(A,L,B): # reparte B triángulos según el tamaño de cada pieza
    lo,hi=1e-3,1e7
    for _ in range(50): k=(lo*hi)**.5; s=np.minimum(np.maximum(k*A**.55,6),L).sum(); lo,hi=(k,hi) if s<B else(lo,k)
    return np.minimum(np.maximum(lo*A**.55,6),L)
def arma(n):
    import mats; id_,pin=MO[n]; D=pickle.load(open(f'../motos/sal/m/{id_}.pkl','rb')); E=D['eje']; co={k:np.array(v[0]) for k,v in mats.M.items()}; co.update({k:hx(v) for k,v in D['col'].items()}); C=[] # (parte, material, P)
    for p in D['P']: C.append((GR.get(p['g'],'cha'),p['m'],gir(np.asarray(p['P'],float))*ES))
    TT=np.concatenate([c[2] for c in C if c[1] not in VI]); J={}
    for pa,m,P in C: J.setdefault((pa,m),[]).append(P)
    pz=[]; quita=0
    for (pa,m),l in J.items():
        P=np.concatenate(l); vi=np.full(len(P),9) if m in VI else visible(P,TT); V,F=une(P); PP=V[F]
        if len(PP)!=len(P): vi=np.full(len(PP),9) if m in VI else visible(PP,TT)
        for c in comps(V,F):
            q=PP[c]; w=vi[c]>0; a=area(q)
            if a[w].sum()<.02*a.sum() or len(q)<2: quita+=len(q); continue
            pz.append((pa,m,q[w] if w.mean()<.97 else q))
    # calcos: las franjas se despegan un poco de la chapa (al bajar triángulos la chapa las pisaba) y las letras se van
    from scipy.spatial import cKDTree; pu=lambda ms:cKDTree(np.concatenate([np.concatenate([q[2].reshape(-1,3),q[2].mean(1)]) for q in pz if q[1] in ms and q[0] in('cha','dir')]+[np.full((1,3),99.)])); K1,K2=pu(('pi1',)),pu(('pi2','pi3')); lim=[]; nl=0
    for pa,m,q in pz:
        ar=area(q).sum(); ca=0
        if pa in('cha','dir'):
            c=q.mean(1)
            if m in('pi1','negro','negro_b','negro_m','azul_m','rojo_m','plata','gris','grafito','pi2','pi3') and ar<9e-4 and min(np.median(K2.query(c)[0]) if m not in('pi2','pi3') else 9,np.median(K1.query(c)[0]) if m!='pi1' else 9)<.014 and np.ptp(q.reshape(-1,3),axis=0).max()<.075: nl+=1; continue
            if m=='azul_m' and ar<.02 and np.median(K1.query(c)[0])<.02: nl+=1; continue
            if m in('pi2','pi3','azul_m','rojo_m') and ar<.035 and np.median(K1.query(c)[0])<.016: ca=1
        lim.append((pa,m,q,ca))
    pz=lim; print('   letras afuera',nl,'franjas',sum(q[3] for q in pz))
    print(n,'piezas',len(pz),'triangulos',sum(len(q[2]) for q in pz),'tapados',quita,flush=True)
    def ruedas(nm): # de lejos la rueda es un neumático y dos tapas
        S=[]; ns=18 if nm=='medio' else 11
        for pa in('del','tra'):
            Q=np.concatenate([q[2] for q in pz if q[0]==pa]).reshape(-1,3); c=(Q.min(0)+Q.max(0))/2; r=np.ptp(Q[:,2])/2; w=min(np.ptp(Q[:,1])/2,.085); ll=[(q[1],area(q[2]).sum()) for q in pz if q[0]==pa and q[1] not in('goma','hueco')]; tot={}
            for m,a in ll: tot[m]=tot.get(m,0)+a
            mr=max(tot,key=tot.get); th=np.arange(ns+1)*2*np.pi/ns; an=lambda rr,y:np.stack([c[0]+np.cos(th)*rr,np.full(ns+1,c[1]+y),c[2]+np.sin(th)*rr],1)
            def cinta(a,b,m): T=[]; [T.extend([(a[i],a[i+1],b[i+1]),(a[i],b[i+1],b[i])]) for i in range(ns)]; return m,np.array(T)
            G=[cinta(an(r*.70,w),an(r*.90,w),'goma'),cinta(an(r*.90,w),an(r,w*.35),'goma'),cinta(an(r,w*.35),an(r,-w*.35),'goma'),cinta(an(r,-w*.35),an(r*.90,-w),'goma'),cinta(an(r*.90,-w),an(r*.70,-w),'goma'),cinta(an(r*.02,w*.5),an(r*.70,w),mr),cinta(an(r*.70,-w),an(r*.02,-w*.5),mr)]
            for m,T in G:
                n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); o=T.mean(1)-(c if m=='goma' else c); o[:,1]*=4; f=(n*o).sum(1)<0; T[f]=T[f][:,::-1]; S.append((pa,m,T))
        return S
    def nivel(B,dm,ag,nm): # B: triángulos por parte
        S=[]; L=[q for q in pz if np.linalg.norm(np.ptp(q[2].reshape(-1,3),axis=0))>dm and (nm=='cerca' or q[0] not in('del','tra')) and (nm!='lejos' or q[0]!='pata')]
        for pa in sorted({q[0] for q in L}):
            K=[q for q in L if q[0]==pa]; b=B[pa] if isinstance(B,dict) else B*sum(area(q[2]).sum()**.55 for q in K)/sum(area(q[2]).sum()**.55 for q in L); cu=cuotas(np.array([area(q[2]).sum() for q in K]),np.array([len(q[2]) for q in K],float),b)
            for q,t in zip(K,cu):
                if q[3]: # franja
                    R=achica(q[2],len(q[2])*dict(cerca=1,medio=.5,lejos=.3)[nm],3); R=R+normales(R,80)*dict(cerca=.005,medio=.010,lejos=.02)[nm]
                else: R=achica(q[2],t,ag)
                S.append((pa,q[1],R))
        if nm!='cerca': S+=ruedas(nm)
        return S
    O={}
    for nm,(B,dm,ag) in dict(cerca=(dict(cha=5200,dir=2600,del_=0,**{'del':1250,'tra':1250},pata=60),.016,4),medio=(2900,.06,5),lejos=(640,.21,6)).items():
        G={}; ip=0
        for pa,m,P in nivel(B,dm,ag,nm):
            if len(P)==0: continue
            N=normales(P); cl='pin' if m=='pi1' else 'vid' if m in VI else 'res'; c=np.ones(3) if cl=='pin' else np.array([.34*.92,.34*1.05,.34*1.12]) if cl=='vid' else np.maximum(co[m],.045); Cc=np.broadcast_to(c,P.shape).copy()
            if m in BR and cl=='res': u=N[...,2]; k=.42+.62*np.clip(.5+.75*u,0,1)**1.3-.30*np.exp(-((u+.12)/.16)**2); Cc=np.clip(Cc*k[...,None]*(1.1 if m in('cromo','espejo') else 1),0,1) # brillo de metal: cielo arriba, horizonte oscuro
            G.setdefault((pa,cl),[]).append((P,N,Cc,np.full(len(P),cl=='pin'),np.full(len(P),ip))); ip+=1
        O[nm]={k:tuple(np.concatenate(x) for x in zip(*v)) for k,v in G.items()}; to=np.concatenate([v[0] for k,v in O[nm].items() if k[1]!='vid'])
        for k,v in O[nm].items():
            if k[1]=='vid': fl=np.full(len(v[0]),26)
            else: w=visible(v[0][:,::-1],to,30)>0; c=np.bincount(v[4],w)/np.maximum(np.bincount(v[4]),1); fl=np.where(w|(c[v[4]]>.10),26,0)
            O[nm][k]=v[:4]+(fl,) # 26: esa cara también se ve de atrás
        print('  ',nm,{'%s_%s'%k:len(v[0]) for k,v in O[nm].items()},sum(len(v[0]) for v in O[nm].values()),flush=True)
    e=lambda v:gir(np.asarray(v,float))*ES; Q=TT.reshape(-1,3); inf=dict(del_=e(E['EJD']),tra=e(E['EJT']),s0=e(E['S0']),a=gir(np.asarray(E['A'],float)),puno=e(E['PMF']),pie=e(E['PIE']),asi=e(E['ASI']),patap=e(E['PATA']),rd=float(np.abs(np.concatenate([c[2] for c in C if c[0]=='del'])[...,2]).max()/2),rt=float(np.concatenate([c[2] for c in C if c[0]=='tra'])[...,2].max()/2),x0=float(Q[:,0].min()),x1=float(Q[:,0].max()),h=float(Q[:,2].max()),an=float(np.abs(Q[:,1]).max()),ficha=D['ficha'],col=pin)
    pickle.dump(dict(O=O,inf=inf),open(f'moto/{n}.pkl','wb')); return O,inf
# ───── el que maneja: muñeco R6 (todo en studs; X adelante, Y arriba, Z derecha). El juego usa la misma cuenta
R6=dict(To=(2,2,1),He=(1.2,1.2,1.2),Ar=(1,2,1),Le=(1,2,1))
def jinete(I,k=3.):
    X=lambda v:np.array([v[0],v[2],-v[1]])*k; asi,gr,pe=X(I['asi']),X(I['puno']),X(I['pie']); gr[2]=abs(gr[2]); pe[2]=abs(pe[2]); un=lambda v:v/np.linalg.norm(v); mejor=None
    for dx in np.arange(-.25,.9,.05):
        for th in np.radians(np.arange(4,46,2)):
            u=np.array([np.sin(th),np.cos(th),0]); b=asi+np.array([dx,.06,0]); T=b+u; sh=T+u*.5+np.array([0,0,1.5]); e=abs(np.linalg.norm(gr-sh)-1.42)*6+abs(dx)*.55+abs(th-np.radians(12))*.8
            if mejor is None or e<mejor[0]: mejor=(e,dx,th)
    _,dx,th=mejor; u=np.array([np.sin(th),np.cos(th),0]); f=np.array([np.cos(th),-np.sin(th),0]); T=asi+np.array([dx,.06,0])+u; z=np.array([0,0,1.]); O=[]
    def pone(c,y,ade,dim): y=un(y); x=un(np.cross(ade,y)); a=np.cross(y,x); O.append((c,np.stack([x,y,a],1),dim)) # columnas: x derecha, y arriba, a adelante
    pone(T,u,f,(2,2,1)); pone(T+u*1.6+f*.05,np.array([.10,1,0]),np.array([1.,-.1,0]),(1.2,1.2,1.2))
    for s in(-1,1): sh=T+u*.5+z*1.5*s; g=gr*np.array([1,1,s]); d=un(g-sh); pone(sh+d*.5,-d,f,(1,2,1))
    for s in(-1,1):
        h=T-u+z*.72*s; g=pe*np.array([1,1,0])+z*s*max(pe[2]+.22,.98)+np.array([0,.02,0]); d=un(g-h); L=np.linalg.norm(g-h); h=h+d*np.clip(L-2,-.45,.3); pone(h+d,-d,np.array([1.,0,0]) if abs(d[0])<.9 else np.array([0,1.,0]),(1,2,1))
    return O,(dx,th)
def cajas(O,col,k=3.): # -> P,N,C en metros del marco del juego
    P=[];N=[];C=[]
    for (c,R,d),q in zip(O,col):
        for ax in range(3):
            for s in(-1,1):
                n=np.zeros(3); n[ax]=s; a,b=[(1,2),(2,0),(0,1)][ax]; e=lambda i,j:np.array([s*d[ax]/2 if t==ax else i*d[a]/2 if t==a else j*d[b]/2 for t in range(3)]); v=[c+R@e(i,j) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]; w=R@n; T=[(v[0],v[1],v[2]),(v[0],v[2],v[3])]
                for t in T:
                    t=np.array(t); t=t if np.cross(t[1]-t[0],t[2]-t[0])@w>0 else t[::-1]; P.append(t); N.append([w]*3); C.append([q]*3)
    g=lambda A:np.stack([A[...,0],-A[...,2],A[...,1]],-1); return g(np.array(P))/k,g(np.array(N)),np.array(C,float)
if __name__=='__main__':
    import os; os.makedirs('moto',exist_ok=True); from concurrent.futures import ProcessPoolExecutor as PPE; t0=time.time()
    with PPE(3) as X: list(X.map(arma,sys.argv[1:] or MO))
    print(round(time.time()-t0,1),'s')
