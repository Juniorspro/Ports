"""charcos(r) : le abre huecos con forma de charco a la calle y a la vereda de una manzana ya horneada y devuelve las tapas aparte (grupo 19 calle, 20 vereda).
Seco: la tapa es igual al piso. Mojado: se vuelve agua transparente y abajo se ve la ciudad espejada."""
import struct,random,numpy as np,shapely as sh; import empaca2 as E2
from shapely.geometry import Polygon,Point,box; from shapely.ops import unary_union,nearest_points
def abre(b): # bytes de una pieza -> caras
    g,f,nv,nc,nn,nu,nf=struct.unpack_from('<BBHHHHH',b,0); c=np.array(struct.unpack_from('<3f',b,12)); e=np.array(struct.unpack_from('<3f',b,24)); smo=f//4%2; tex=f//2%2; o=36
    def t(n,d,k): nonlocal o; a=np.frombuffer(b,d,n*k,o); o+=a.nbytes; return a.reshape(k,n).T
    P=(t(nv,'<u2',3)/65535-.5)*e+c; C=t(nc,'u1',3)/255; N=t(nn,'i1',3)/120; assert not tex; K=t(nf,'u1',1)[:,0]
    li=lambda n:np.cumsum(t(n,'<i2',1)[:,0].astype(int))%65536
    vi=li(nf*4).reshape(4,nf).T; ci=li(nf*4).reshape(4,nf).T; ni=li(nf*4).reshape(4,nf).T if smo else np.repeat(li(nf)[:,None],4,1)
    return dict(g=g,inte=f%2,Q=P[vi],C=C[ci],N=N[ni],t=K==0)
def mancha(rg,cx,cy,a,b,an):
    k=[(rg.uniform(0,6.28),rg.uniform(.05,.17)/n**.5) for n in(1,2,3,4,5)]; n=26 if a>2 else 18; L=[]
    for i in range(n):
        w=i*6.28318/n; r=1+sum(m*np.sin(j*w+f) for j,(f,m) in zip((1,2,3,4,5),k)); x,y=a*r*np.cos(w),b*r*np.sin(w); L.append((cx+x*np.cos(an)-y*np.sin(an),cy+x*np.sin(an)+y*np.cos(an)))
    p=Polygon(L); return p if p.is_valid else p.buffer(0)
def planas(p,z): return np.flatnonzero((np.abs(p['N'][:,:,2]-p['N'][:,:1,2]).max(1)<.02)&(p['N'][:,0,2]>.9)&(np.abs(p['Q'][:,:,2]-z).max(1)<.035))
def color(Q,C,t,xy): # color de la cara en un punto de adentro
    for tri in((0,1,2),(0,2,3)):
        a,b,c=Q[list(tri),:2]; d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        u=((xy[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(xy[1]-a[1]))/d; v=((b[0]-a[0])*(xy[1]-a[1])-(xy[0]-a[0])*(b[1]-a[1]))/d
        if t or tri==(0,2,3) or (u>-.01 and v>-.01 and u+v<1.01): u,v=max(u,0),max(v,0); w=max(u+v,1); u/=w; v/=w; return np.clip(C[tri[0]]*(1-u-v)+C[tri[1]]*u+C[tri[2]]*v,0,1)
    return C.mean(0)
def corta(p,H,z,ha=None): # saca H de las caras planas; con ha: devuelve además las tapas
    idx=planas(p,z); G=[Polygon(q[:3,:2] if t else q[:,:2]).buffer(0) for q,t in zip(p['Q'][idx],p['t'][idx])]; st=sh.STRtree(G); toca=set(st.query(H,predicate='intersects').tolist()); fuera=set(); nue=[]; tap=[]
    def tris(geo,i,zz,dst):
        for pol in getattr(geo,'geoms',[geo]):
            if pol.geom_type!='Polygon' or pol.area<1e-5: continue
            pol=pol.simplify(.0008)
            for tr in sh.constrained_delaunay_triangles(pol).geoms:
                xy=np.array(tr.exterior.coords)[:3]
                u,w=xy[1]-xy[0],xy[2]-xy[0]
                if u[0]*w[1]-u[1]*w[0]<0: xy=xy[::-1]
                if tr.area<1e-10: continue # los finitos también van: si faltan, queda una rendija
                Q=np.zeros((4,3)); Q[:3,:2]=xy; Q[3]=Q[2]; Q[:3,2]=zz; Q[3]=Q[2]; C=np.array([color(p['Q'][i],p['C'][i],p['t'][i],v) for v in xy]); dst.append((Q,np.vstack([C,C[2:]])))
    for k in toca:
        i=idx[k]; g=G[k]; zz=p['Q'][i,:,2].mean(); d=g.difference(H).buffer(.012,join_style='mitre'); fuera.add(i); tris(d,i,zz,nue)
    H2=H.buffer(.32) # la tapa va 8 mm más abajo: si entra poco, de lejos y al ras se ve el cielo por la rendija
    if ha:
        base=[k for k in set(st.query(H2,predicate='intersects').tolist()) if abs(p['Q'][idx[k],:,2].mean()-z)<.004]
        for k in base: tris(G[k].intersection(H2),idx[k],z-.008,tap)
    qd=np.array([i for i in range(len(p['Q'])) if i not in fuera],int); mk=lambda L:(np.array([q for q,_ in L]).reshape(-1,4,3),np.array([c for _,c in L]).reshape(-1,4,3)); Qn,Cn=mk(nue); up=np.tile([0,0,1.],(len(Qn),4,1))
    r=dict(g=p['g'],inte=p['inte'],Q=np.concatenate([p['Q'][qd],Qn]),C=np.concatenate([p['C'][qd],Cn]),N=np.concatenate([p['N'][qd],up]),t=np.concatenate([p['t'][qd],np.ones(len(Qn),bool)])); return r,mk(tap)
def cierra(p,g=None): Q=p['Q']; A=dict(Q=Q,t=p['t'],N=p['N'],U=np.zeros((len(Q),4,2))); return E2.malla(A,p['C'],np.arange(len(Q)),p['g'] if g is None else g,p['inte'])[0]
def tapado(P): # planta de todo lo que se levanta del piso
    B=[]
    for b in P:
        g,f,nv=struct.unpack_from('<BBH',b,0); c=np.array(struct.unpack_from('<3f',b,12)); e=np.array(struct.unpack_from('<3f',b,24)); q=(np.frombuffer(b,'<u2',nv*3,36).reshape(3,nv).T/65535-.5)*e+c; q=q[q[:,2]>.08]; B.append(np.unique(np.round(q[:,:2]*2)/2,axis=0))
    q=np.unique(np.concatenate(B),axis=0); T=unary_union(sh.box(q[:,0]-.75,q[:,1]-.75,q[:,0]+.75,q[:,1]+.75)).buffer(1.2).buffer(-1.0); return unary_union([Polygon(p.exterior) for p in getattr(T,'geoms',[T])]+[box(-10,-6,38,80),box(133.5,-6,192,80)]) # lo encerrado y los edificios de los costados también cuentan
def charcos(r):
    """r: manzana (out/tpl). Devuelve (piezas nuevas, lista de charcos [x,y,radio,z])"""
    rg=random.Random(r['sem']*7+sum(map(ord,r['z']))); P=list(r['P']); L=[]; Hs={}
    PZ=r['z'] in('plaza','civica') # plazas: el piso está 1 cm más arriba y es enorme
    for g,z,g2 in((5,-.16,19),(6,0.,20))+(((6,.01,20),) if PZ else ()):
        ks=[k for k,b in enumerate(P) if b[0]==g and not b[1]%2]
        if not ks: continue
        ps=[abre(P[k]) for k in ks]; U=unary_union([Polygon(q[:3,:2] if t else q[:,:2]).buffer(.004) for p in ps for i in planas(p,z) if abs(p['Q'][i,:,2].mean()-z)<.004 for q,t in[(p['Q'][i],p['t'][i])]])
        if U.is_empty or U.area<60: continue
        # donde no: arriba de lo que apoya en el piso (troncos, patas) y pegado al borde de la manzana
        no=unary_union([Point(q[1],q[2]).buffer(.9) for q in r['inst'] if q[0][:2]!='a_' and abs(q[3]-z)<.3] or [Point(1e5,1e5)]); ad=U.buffer(-.10 if g==5 else -.35).intersection(box(-8.7,-4.2,190.7,75.2)).difference(no); bor=U.boundary
        if z==.01: ad=ad.difference(tapado(r['P'])) # nada adentro de edificios ni debajo de sombrillas, árboles o canteros
        if ad.is_empty: continue
        nq=min(26,int(U.area/95)) if g==5 else min(26,int(ad.area/190)) if z==.01 else min(12,int(U.area/120)); H=[]; x0,y0,x1,y1=ad.bounds; v=0
        while len(H)<nq and v<900:
            v+=1; x,y=rg.uniform(x0,x1),rg.uniform(y0,y1); pt=Point(x,y)
            if not ad.contains(pt): continue
            d=pt.distance(bor)
            if g==5 and d>1.9 and rg.random()<.72: continue # casi todos contra el cordón
            c=nearest_points(bor,pt)[0]; an=np.arctan2(y-c.y,x-c.x)+1.5708 if d>.02 else 0; s=rg.random(); a=(rg.uniform(3.2,5.6) if s<.34 else rg.uniform(1.4,2.8) if s<.75 else rg.uniform(.6,1.1))*(1 if g==5 else 1.1 if z==.01 else .55); b=a*rg.uniform(.38,.62) if a>1.2 else a*.8
            q=mancha(rg,x,y,a,b,an).intersection(ad); q=max(getattr(q,'geoms',[q]),key=lambda w:w.area) if not q.is_empty else q
            if q.is_empty or q.area<.5 or any(q.distance(h)<.5 for h in H): continue
            q=q.simplify(.03); H.append(Polygon(q.exterior))
        if not H: continue
        U2=unary_union(H); T=[]
        for k,p in zip(ks,ps):
            n,t=corta(p,U2,z,True); P[k]=cierra(n)
            if len(t[0]): T.append(t)
        if T: Q=np.concatenate([t[0] for t in T]); C=np.concatenate([t[1] for t in T]); P.append(cierra(dict(g=g2,inte=0,Q=Q,C=C,N=np.tile([0,0,1.],(len(Q),4,1)),t=np.ones(len(Q),bool))))
        L+=[(h.centroid.x,h.centroid.y,(h.area/3.1416)**.5,z) for h in H]
    return P,L
if __name__=='__main__':
    import glob,pickle,time,sys
    for f in sorted(glob.glob('out/tpl/%s*.pkl'%sys.argv[1])):
        t0=time.time(); r=pickle.load(open(f,'rb')); P,L=charcos(r); print(f,len(L),'charcos','bytes',sum(map(len,r['P'])),'->',sum(map(len,P)),'%.1fs'%(time.time()-t0))
