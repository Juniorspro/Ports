"""paredes que se ven transparentes (se miran de atrás y el motor no las dibuja) y paredes que se atraviesan.
python3 paredes.py [zona_sem…]  -> informe; con 'guarda' deja out/par/<zona_sem>.pkl con lo que hay que duplicar y los choques nuevos"""
import sys,os,glob,pickle,time,numpy as np
from hornea import Escena,tris
import choca; from choca import nivel,pisos,RES
TRANSP={10,16}; DOBLE={11,17}; OX,OY=-9.,-4.5
def sitios(C,L=()): # por piso: celdas donde se puede estar de verdad (con cielo arriba, o conectadas con la calle, o una pieza con luz)
    from scipy.ndimage import label
    R=[]; tc=C[(C[:,3]-C[:,0])*(C[:,4]-C[:,1])>12]; ix=lambda v,o,n:int(np.clip(round((v-o)/RES),0,n)); an=None
    for z in pisos(C):
        a=nivel(C,z); la,n=label(a); te=np.zeros_like(a)
        for t in tc:
            if z+1.9<t[2]<z+14: te[ix(t[0],OX,a.shape[0]):ix(t[3],OX,a.shape[0]),ix(t[1],OY,a.shape[1]):ix(t[4],OY,a.shape[1])]=True
        # tapado también por lo macizo que arranca en el piso y sigue para arriba no hace falta: ahí no hay celdas
        cnt=np.bincount(la.ravel(),minlength=n+1); ab=np.bincount(la[a&~te].ravel(),minlength=n+1); bien=(ab>120)&(cnt>0); bien[0]=False
        for l in L: # piezas con luz
            x0,x1=sorted((l[3],l[6])); y0,y1=sorted((l[4],l[7])); z0,z1=sorted((l[5],l[8]))
            if z0-.6<z<z1-1.2: s_=la[ix(x0+.3,OX,a.shape[0]):ix(x1-.3,OX,a.shape[0]),ix(y0+.3,OY,a.shape[1]):ix(y1-.3,OY,a.shape[1])]; q=np.bincount(s_.ravel(),minlength=n+1); q[0]=0; bien|=(q>40)
        R.append((z,bien[la]&a,te))
    return R
def ojos(S,rg,alto=(1.5,2.5,4.6)): # puntos donde puede estar la cámara
    R=[]
    for z,a,te in S:
        ij=np.argwhere(a)
        if not len(ij): continue
        b=ij//8; _,k=np.unique(b[:,0]*100000+b[:,1],return_index=True); k=np.concatenate([k,rg.choice(len(ij),min(len(ij),2500))]); ij=ij[k]; p=ij*RES+[OX,OY]
        tq=te[ij[:,0],ij[:,1]]
        for h in alto: o=~tq if h>3 else np.ones(len(p),bool); R.append(np.c_[p,np.full(len(p),z+h),tq][o])
    return np.concatenate(R)
def detras(A,S,rg,n=20,lejos=34.): # caras que alguien puede mirar de atrás
    from scipy.spatial import cKDTree
    Q,t,g,nn=A['Q'],A['t'],A['g'],A['n']; T,de=tris(A); op=~np.isin(g,list(TRANSP)); E=Escena(T[op[de]]); O=ojos(S,rg); K=cKDTree(O[:,:3]); vis=np.zeros(len(Q),int); den=np.zeros(len(Q),int); s=np.flatnonzero(op&~np.isin(g,list(DOBLE)))
    c=Q[s].mean(1); c[t[s]]=Q[s][t[s]][:,:3].mean(1); d1=Q[s][:,0]-c; d2=Q[s][:,1]-c; mu=[c,c+d1*.7,c-d1*.7,c+d2*.7]
    _,ve=K.query(c,k=n*3,distance_upper_bound=lejos)
    for j in range(n):
        o=ve[:,rg.integers(0,n*3)] if j>=n//2 else ve[:,j]; ok=o<len(O); q=mu[j%4]-nn[s]*.004; P=O[np.where(ok,o,0),:3]; d=q-P; L=np.linalg.norm(d,axis=1); ok&=((d*nn[s]).sum(1)>.04*L)&(L>.05); k=np.flatnonzero(ok)
        if not len(k): continue
        u=d[k]/L[k][:,None]; r=E.primero_d(P[k],u); li=r>L[k]-.007; vis[s[k[li]]]+=1; den[s[k[li]]]+=O[o[k[li]],3].astype(int)
    return vis,den
def _pd(s,o,d): # distancia al primer choque
    i,ir,loc=[],[],[]; h,ir,_=s.r.intersects_location(o,d,multiple_hits=False); R=np.full(len(o),1e9); R[ir]=np.linalg.norm(h-o[ir],axis=1); return R
Escena.primero_d=_pd
def cruza(A,S,rg): # paredes por las que se pasa caminando
    Q,t,g=A['Q'],A['t'],A['g']; T,de=tris(A); op=~np.isin(g,[11]); E=Escena(T[op[de]]); idx=np.flatnonzero(op[de]); H={}
    for z,a,_ in S:
        st=3
        for ax in(0,1):
            b=a.copy()
            for i in range(1,st+1): b&=np.roll(a,-i,ax)
            if ax==0: b[-st:]=False
            else: b[:,-st:]=False
            ij=np.argwhere(b); ij=ij[(ij[:,1-ax]%2)==0]; 
            if not len(ij): continue
            p=ij*RES+[OX,OY]; d=np.zeros((len(p),3)); d[:,ax]=1
            for h in(.7,1.15,1.6):
                for sg in(1,-1):
                    o=np.c_[p,np.full(len(p),z+h)]
                    if sg<0: o[:,ax]+=st*RES
                    loc,ir,tr=E.r.intersects_location(o,d*sg,multiple_hits=False); 
                    if not len(ir): continue
                    m=np.linalg.norm(loc-o[ir],axis=1)<st*RES
                    for q,l in zip(de[idx[tr[m]]],loc[m]): H.setdefault(int(q),[]).append(l)
    return H
def cajas(A,H): # de las paredes que se cruzan salen los choques que faltaban
    B=[]
    for q,l in H.items():
        P=A['Q'][q]; n=A['n'][q]; e=np.ptp(P,0); ar=np.linalg.norm(np.cross(P[2]-P[0],P[1]-P[0]))
        if .35<abs(n[2])<.97 and ar>1.5 and A['g'][q] not in(17,11) and max(abs(n[0]),abs(n[1]))>.2*abs(n[2]) and min(abs(n[0]),abs(n[1]))<.05: # techos en punta: escalones
            u,w=np.meshgrid(np.linspace(0,1,9),np.linspace(0,1,33)); u,w=u[...,None],w[...,None]; X=((1-w)*((1-u)*P[0]+u*P[1])+w*((1-u)*P[3]+u*P[2])).reshape(-1,3); m=min(16,max(1,int(np.ceil(e[2]/.8)))); z0=P[:,2].min(); dz=e[2]/m
            for j in range(m):
                Y=X[(X[:,2]>=z0+dz*j-.05)&(X[:,2]<=z0+dz*(j+1)+.05)]
                if len(Y)>2: B.append(np.array([*Y[:,:2].min(0)-.03,z0+dz*j,*Y[:,:2].max(0)+.03,z0+dz*(j+1)]))
            continue
        if A['g'][q] in(17,11) or abs(n[2])>.35 or ar<.05 or len(l)<3 or max(e[0],e[1])<.2: continue
        i=P[:,:2]; k=int(np.argmax(e[:2])); L=e[k]; m=1 if min(e[0],e[1])<.12 else max(1,int(np.ceil(min(e[0],e[1])/.3))); lo,hi=P.min(0),P.max(0); s0=i[np.argmin(i[:,k])]; s1=i[np.argmax(i[:,k])]
        for j in range(min(m,30)):
            a=s0+(s1-s0)*j/m; b=s0+(s1-s0)*(j+1)/m; pts=np.array([a,b,a-n[:2]*.16,b-n[:2]*.16]); B.append(np.array([*pts.min(0),lo[2],*pts.max(0),hi[2]]))
    return np.array(choca.junta(B)).reshape(-1,6) if B else np.zeros((0,6))
def piezas_ok(C,Lu): # qué piezas con luz siguen conectadas con la calle
    from scipy.ndimage import label
    R=[]; F={}
    for l in Lu:
        x0,x1=sorted((l[3],l[6])); y0,y1=sorted((l[4],l[7])); z0=min(l[5],l[8])
        if z0>.5: R.append(None); continue
        z=0.
        if z not in F: la,_=label(nivel(C,z)); F[z]=(la,np.bincount(la.ravel()))
        la,cnt=F[z]; ix=lambda v,o,n:int(np.clip(round((v-o)/RES),0,n)); s=la[ix(x0+.3,OX,la.shape[0]):ix(x1-.3,OX,la.shape[0]),ix(y0+.3,OY,la.shape[1]):ix(y1-.3,OY,la.shape[1])].ravel(); s=s[s>0]
        R.append(bool(len(s) and np.bincount(s).argmax()==np.argmax(cnt[1:])+1))
    return R
GIR=np.array([0,3,2,1]); GIT=np.array([0,2,1,1])
def vuelta(A,k): # las mismas caras mirando para el otro lado
    ix=np.where(A['t'][k][:,None],GIT,GIR); f=lambda X:np.take_along_axis(X[k],ix[...,None],1); return dict(Q=f(A['Q']),C=f(A['C']),U=f(A['U']),N=-f(A['N']),n=-A['n'][k],g=A['g'][k],t=A['t'][k],i=A['i'][k])
def arregla(A,C,Lu,saca=(),sem=3): # -> malla y choques arreglados + informe
    rg=np.random.default_rng(sem); C=np.asarray(C,float).reshape(-1,6); ba=C[:,5]<=C[:,2]; bar,C=C[ba],C[~ba]; ok0=piezas_ok(C,Lu); C0=C; inf={}
    for v in range(3):
        S=sitios(C,Lu); H=cruza(A,S,rg); B=cajas(A,H); inf.setdefault('cruza',[]).append(sum(1 for q,l in H.items() if A['g'][q] not in(17,11) and len(l)>2))
        if not len(B): break
        ok=piezas_ok(np.concatenate([C,B]),Lu); mal=[i for i in range(len(Lu)) if ok0[i] and not ok[i]]
        for i in mal: # la caja que tapa una entrada no va
            l=Lu[i]; x0,x1=sorted((l[3],l[6])); y0,y1=sorted((l[4],l[7])); ce=[j for j in range(len(B)) if B[j][0]<x1+1.2 and B[j][3]>x0-1.2 and B[j][1]<y1+1.2 and B[j][4]>y0-1.2]; ce.sort(key=lambda j:-np.prod(B[j][3:]-B[j][:3]))
            for j in ce:
                k=np.ones(len(B),bool); k[j]=False
                if piezas_ok(np.concatenate([C,B[k]]),[l])[0]: B=B[k]; break
            else: B=np.delete(B,ce,0)
        C=np.concatenate([C,B])
    inf['cajas']=len(C)-len(C0); inf['cerradas']=sum(1 for a,b in zip(ok0,piezas_ok(C,Lu)) if a and not b); inf['sin_entrada']=sum(1 for a in ok0 if a is False)
    nb=len(A['Q']); no=np.zeros(nb,bool); no[np.asarray(saca,int)]=True; A={k:v.copy() for k,v in A.items()}; S=sitios(C,Lu); Q=A['Q']; ar=np.linalg.norm(np.cross(Q[:,2]-Q[:,0],Q[:,1]-Q[:,0]),axis=1)*np.where(A['t'],.5,1); src=np.arange(nb); inf['flip']=inf['dup']=0
    for v in range(3): # de a poco: lo que se da vuelta tapa lo que está atrás
        k=np.flatnonzero((detras(A,S,rg)[0][:nb]>1)&~no&(ar>(.25 if v==0 else .04))); 
        if v: hechas=set(src[nb:].tolist()); k=np.array([i for i in k if i not in hechas],int)
        if not len(k): continue
        A2=dict(A); A2['n']=-A['n']; fr=detras(A2,S,rg,n=30)[0][k]>0; vs,de=detras(A,S,rg); adn=de[k]>=.5*np.maximum(vs[k],1)
        g=k[~fr]; f=vuelta(A,g)
        for x in f: A[x][g]=f[x]
        d=k[fr]; f=vuelta(A,d); f['i']=f['i']|adn[fr]
        for x in f: A[x]=np.concatenate([A[x],f[x]])
        src=np.concatenate([src,d]); inf['flip']+=len(g); inf['dup']+=len(d)
    q=detras(A,S,rg)[0][:nb]; z=(q>1)&(ar>.05)&~no; z[src[nb:]]=False; inf['quedan']=int(z.sum()); inf['tri']=int(np.where(A['t'][nb:],1,2).sum()); A['src']=src
    return A,np.concatenate([C,bar]),inf
def uno(n):
    import rompe; from pchoca import choques; from empaca2 import junta
    z,s=n.rsplit('_',1); t0=time.time(); m,L=rompe.con_marcas(z,int(s)); A=m.arr(); I=[rompe.caras(m,A,k) for k in L]; I=np.concatenate([i for i in I if len(i)]) if any(len(i) for i in I) else np.zeros(0,int); C=junta(choques(m)[0],m); t1=time.time(); A,C,inf=arregla(A,C,m.luces,I); return n,inf,round(t1-t0),round(time.time()-t1)
if __name__=='__main__':
    from multiprocessing import Pool
    L=[a for a in sys.argv[1:]] or [os.path.basename(x)[:-4] for x in sorted(glob.glob('out/cru/*.pkl'))]
    with Pool(4) as p:
        for r in p.imap_unordered(uno,L): print(*r,flush=True)
