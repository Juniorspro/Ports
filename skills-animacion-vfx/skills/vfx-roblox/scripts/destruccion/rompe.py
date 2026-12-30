"""despega de las manzanas ya horneadas los muebles de la calle (faroles, tachos, bancos…) y los deja como objetos sueltos que se pueden romper.
No vuelve a hornear: la manzana se arma igual que siempre y se anota qué caras dibujó cada mueble; esas caras salen de la malla y en su lugar queda un objeto.
python3 rompe.py  -> out/tplm/*.pkl (manzanas sin muebles) y out/muebles.pkl (cada mueble entero y en pedazos)"""
import sys,os,glob,pickle,math,hashlib,collections,time,numpy as np
from pchoca import *; import kit,manzana as MZ,parque,costa,campo,civico,locales
from concurrent.futures import ProcessPoolExecutor as PPE
MODS=[MZ,parque,costa,campo,civico,locales]
# nombre de la función -> (clase, tamaño 1 chico / 2 grande, ¿trae giro como 4º argumento?, copias distintas como mucho)
CL=dict(farol=('poste',2,1,1),semaforo=('poste',2,1,1),farola=('poste',2,0,1),farolito=('poste',2,0,1),farol_alto=('poste',2,0,1),farola_p=('poste',2,0,1),hidrante=('hidrante',1,0,1),tacho=('tacho',1,0,1),banco_=('banco',1,1,2),
        bolsas=('bolsas',1,0,3),caja_luz=('caja',1,0,1),canterito=('cantero',1,0,2),mesapic=('mesa',1,1,1),parrilla=('parrilla',1,0,1),mesa=('mesita',1,0,3),silla=('silla',1,1,3),sombrilla=('sombrilla',2,0,4),sombrillat=('sombrilla',2,0,4))
PR=dict(parq=('parq',1,2),diarios=('diarios',1,1),buzon=('buzon',1,1),carrito0=('carrito',2,1)); PED=dict(poste=2,banco=5,mesa=4,mesita=2,silla=1,sombrilla=3,caja=2,diarios=2,buzon=1,carrito=4,parrilla=2,tacho=1,hidrante=1,bolsas=3,cantero=3,parq=1)
def yaw(m): return math.degrees(math.atan2(m.m[1,0],m.m[0,0]))
def con_marcas(z,sem): # arma la manzana anotando qué dibujó cada mueble
    L=[]; ori={}; nivel=[0]
    def env(n,f):
        def g(m,x,y,*a,**k):
            if m.inte or nivel[0] or abs(m.m[2,2]-1)>1e-6: return f(m,x,y,*a,**k)
            q0,e0=len(m.Q),len(m.ex); o=m.w((x,y,a[0] if n in('farola_p','sombrilla') and a else 0)); r=yaw(m)+(a[0] if CL[n][2] and a else 0); nivel[0]+=1
            try: v=f(m,x,y,*a,**k)
            finally: nivel[0]-=1
            L.append((n,o,r,q0,len(m.Q),e0,len(m.ex))); return v
        g.__name__=f.__name__; return g
    for M in MODS+[campo]:
        for n in CL:
            f=M.__dict__.get(n)
            if callable(f) and getattr(f,'__name__','')==n and (M,n) not in ori: ori[(M,n)]=f
    nue={}
    for (M,n),f in ori.items(): nue.setdefault(id(f),env(n,f)); setattr(M,n,nue[id(f)])
    te=MZ.terraza
    def terr(m,x,y,rz,rg,n=3): # las sombrillas de las mesas se dibujan sueltas: es lo que queda entre la última silla y la mesa siguiente
        i0=len(L); q0=len(m.Q); te(m,x,y,rz,rg,n); H=[k for k in L[i0:] if k[0] in('mesa','silla')]; H.sort(key=lambda k:k[3]); fin=[k[4] for k in H]; ini=[k[3] for k in H]+[len(m.Q)]
        for j,k in enumerate(H):
            if fin[j]<ini[j+1]: ms=[h for h in H[:j+1] if h[0]=='mesa'][-1]; L.append(('sombrillat',ms[1],ms[2],fin[j],ini[j+1],0,0))
    MZ.terraza=terr; pr=Malla.prop
    def prop(m,n,x=0,y=0,z=0,rz=0,e=1,*a,**k):
        e0=len(m.ex); pr(m,n,x,y,z,rz,e,*a,**k)
        if n in PR and not m.inte and not nivel[0]: L.append((n,m.w((x,y,z)),yaw(m)+rz,0,0,e0,len(m.ex)))
    Malla.prop=prop
    try: m=arma(z,sem)
    finally:
        Malla.prop=pr; MZ.terraza=te
        for (M,n),f in ori.items(): setattr(M,n,f)
    return m,L
def caras(m,B,k): # índices de las caras de un mueble dentro de los arreglos de la manzana
    n,o,r,q0,q1,e0,e1=k; nq=len(m.Q); I=list(range(q0,q1))
    if e1>e0:
        c=nq
        for j,x in enumerate(m.ex):
            Pq=x[0]; ok=np.linalg.norm(np.cross(Pq[:,1]-Pq[:,0],Pq[:,2]-Pq[:,0]),axis=1)>1e-9; s=int(ok.sum())
            if e0<=j<e1: I+=range(c,c+s)
            c+=s
    return np.array(I,int)
def uno(f):
    b=os.path.basename(f)[:-4]; z,s=b.rsplit('_',1); m,L=con_marcas(z,int(s)); A,_,mm=pickle.load(open('out/cru/%s.pkl'%b,'rb')); B=m.arr(); nb=len(B['Q']); ig=(A['n'][:nb]*B['n']).sum(1)>0; assert len(A['src'])==len(A['Q']) and np.abs(B['Q'][ig]-A['Q'][:nb][ig]).max()<1e-6,b
    R=[]
    for k in L:
        I=caras(m,B,k)
        if not len(I): continue
        n,o,r=k[:3]; a=math.radians(-r); M=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]); lo=lambda X:X@M.T; R.append(dict(n=n,o=np.array(o,float),r=r%360,I=I,Q=lo(B['Q'][I]-np.array(o)),C=B['C'][I],g=B['g'][I],t=B['t'][I],N=lo(B['N'][I]),U=B['U'][I]))
    return b,R
def firma(d,col=True): return hashlib.md5(np.round(np.sort(d['Q'].reshape(-1,12),0),2).astype('f4').tobytes()+(np.round(d['C'],2).astype('f4').tobytes() if col else b'')).hexdigest()
def trozos(d,K): # pedazos naturales: grupos de caras que se tocan, juntando los más chicos con su vecino
    Q=d['Q']; n=len(Q); P=np.round(Q.reshape(-1,3),3); u,iv=np.unique(P,axis=0,return_inverse=True); iv=iv.reshape(n,4); pa=list(range(n+len(u)))
    def ra(x):
        while pa[x]!=x: pa[x]=pa[pa[x]]; x=pa[x]
        return x
    for i in range(n):
        for v in iv[i]: pa[ra(i)]=ra(n+v)
    g=np.array([ra(i) for i in range(n)]); G=[np.flatnonzero(g==k) for k in np.unique(g)]; cen=lambda i:Q[i].reshape(-1,3).mean(0); vol=lambda i:float(np.prod(np.maximum(np.ptp(Q[i].reshape(-1,3),0),.05)))
    while len(G)>K:
        j=min(range(len(G)),key=lambda j:vol(G[j])); c=cen(G[j]); o=min((i for i in range(len(G)) if i!=j),key=lambda i:np.linalg.norm(cen(G[i])-c)); G[o]=np.concatenate([G[o],G[j]]); G.pop(j)
    return G
def poste(d): # el pie queda clavado, el resto se cae
    Q=d['Q']; z=Q[...,2]; i=np.flatnonzero(z.max(1)<.62); r=np.setdiff1d(np.arange(len(Q)),i); return [i,r] if len(i) else [r]
if __name__=='__main__':
    t0=time.time(); T=sorted(glob.glob('out/tpl/[a-z]*.pkl'))
    with PPE(4) as X: R=dict(X.map(uno,T))
    por=collections.defaultdict(collections.Counter); ej={}
    for b,L in R.items():
        for d in L: f=firma(d); por[d['n']][f]+=1; ej.setdefault(f,d)
    MU={}; de={}
    for n,C in por.items():
        cl,tam,mx=(CL[n][0],CL[n][1],CL[n][3]) if n in CL else (PR[n][0],PR[n][1],PR[n][2]); top=[f for f,_ in C.most_common(mx)]
        for i,f in enumerate(top): MU['r_%s%d'%(n.strip('_'),i)]=dict(d=ej[f],cl=cl,tam=tam); de[f]='r_%s%d'%(n.strip('_'),i)
        for f in C:
            if f not in de: # el más parecido de los elegidos
                a=ej[f]; k=lambda q:(abs(len(ej[q]['Q'])-len(a['Q']))*.02+np.abs(ej[q]['C'].reshape(-1,3).mean(0)-a['C'].reshape(-1,3).mean(0)).sum()+np.abs(np.ptp(ej[q]['Q'].reshape(-1,3),0)-np.ptp(a['Q'].reshape(-1,3),0)).sum()); de[f]=de[min(top,key=k)]
    for n,q in MU.items(): d=q['d']; q['ped']=poste(d) if q['cl']=='poste' else trozos(d,PED[q['cl']]); P=d['Q'].reshape(-1,3); q['lo'],q['hi']=P.min(0),P.max(0); print(n,q['cl'],'caras',len(d['Q']),'pedazos',[len(x) for x in q['ped']],'mide',np.round(q['hi']-q['lo'],2),'hay',sum(c for f,c in por[d['n']].items() if de[f]==n))
    pickle.dump(MU,open('out/muebles.pkl','wb')); os.makedirs('out/tplm',exist_ok=True); from empaca2 import compone,partes; tot=0
    for b,L in R.items():
        A,_,_m=pickle.load(open('out/cru/%s.pkl'%b,'rb')); v=pickle.load(open('out/tpl/%s.pkl'%b,'rb')); k=np.ones(len(A['Q']),bool)
        for d in L: k[d['I']]=False
        C=compone(A); A2={x:(y[k] if isinstance(y,np.ndarray) and len(y)==len(k) else y) for x,y in A.items()}; v['P'],v['tri']=partes(A2,C[k]); v['inst']=list(v['inst'])+[(de[firma(d)],*d['o'],d['r'],(1,1,1)) for d in L]; tot+=len(L); f='out/tplm/%s.pkl'%b; s=pickle.dumps(v)
        if not os.path.exists(f) or open(f,'rb').read()!=s: open(f,'wb').write(s)
    print('manzanas',len(R),'muebles sueltos',tot,'moldes',len(MU),'%.0f s'%(time.time()-t0))
