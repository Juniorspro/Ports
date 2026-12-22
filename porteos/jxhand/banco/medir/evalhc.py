import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from evalv import *
from concurrent.futures import ThreadPoolExecutor
np.seterr(all='ignore'); T={k:v for k,v in json.load(open(V+'hc/verdad.json')).items() if len(v)>2}
def pa(X,Y):
    a=X-X.mean(1,keepdims=True); b=Y-Y.mean(1,keepdims=True); U,s,Vt=np.linalg.svd(np.einsum('nki,nkj->nij',a,b)); d=np.sign(np.linalg.det(U@Vt)); s2=s.copy(); s2[:,2]*=d; F=np.ones_like(s); F[:,2]=d; R=np.einsum('nij,nj,njk->nik',U,F,Vt); sc=s2.sum(1)/(a**2).sum((1,2)); return np.linalg.norm(sc[:,None,None]*np.einsum('nki,nij->nkj',a,R)-b,axis=-1)
def marco(X):
    y=X[:,9]-X[:,0]; y/=np.linalg.norm(y,axis=1,keepdims=True); x=X[:,5]-X[:,17]; x-=y*(x*y).sum(1,keepdims=True); x/=np.linalg.norm(x,axis=1,keepdims=True); return np.stack([x,y,np.cross(x,y)],2)
def ang(R): return np.degrees(np.arccos(np.clip((np.trace(R,axis1=1,axis2=2)-1)/2,-1,1)))
def dob(X): # doblez de cada articulación de los dedos (grados), no depende de dónde esté la mano
    o=[]
    for d in range(5):
        c=[0]+list(range(1+4*d,5+4*d)); v=[X[:,c[i+1]]-X[:,c[i]] for i in range(4)]
        for i in range(3): a,b=v[i],v[i+1]; o.append(np.degrees(np.arccos(np.clip((a*b).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(b,axis=1),-1,1))))
    return np.stack(o,1)
def una(b,k,liv,env):
    g=np.array(T[k]); f=g[:,0].mean(); e=dict(env)
    if b=='viejo' and 'JXH_FOV' not in e: e['JXH_FOV']=str(np.degrees(2*np.arctan(240/f)))
    if b=='nuevo': e['JXH_FOV']=str(np.degrees(2*np.arctan(320/f)))
    r=corre(b,'hc/'+k,0,liv,e)[4::5]; G=g[:,1:].reshape(-1,21,3); M=r[...,81:144].reshape(len(r),2,21,3); P=r[...,8:11]; uv=pts(r)[...,:2]
    guv=np.stack([f*G[...,0]/G[...,2]+240,f*G[...,1]/G[...,2]+320],-1); o=[]
    for i in range(len(r)):
        q=[(np.linalg.norm(uv[i,h]-guv[i],axis=-1).mean(),h) for h in range(2) if r[i,h,4]>0]
        if q and min(q)[0]<60: h=min(q)[1]; o.append((i,(G[i],M[i,h],P[i,h])))
    return o,len(r)
def datos(b,liv=False,env={}):
    with ThreadPoolExecutor(4) as ex: R=list(ex.map(lambda k:una(b,k,liv,env),list(T)))
    return R
def informe(nom,R,comun=None):
    o=[(ki,i,x) for ki,(l,_) in enumerate(R) for i,x in l if comun is None or (ki,i) in comun]; n=sum(x[1] for x in R); vis=sum(len(l) for l,_ in R)
    G,M,P=[np.array([x[2][q] for x in o]).astype(float) for q in range(3)]
    pp=[0,5,9,13,17]; gc=G[:,pp].mean(1); X=M-M[:,pp].mean(1,keepdims=True)+P[:,None]
    Rr=np.einsum('nji,njk->nik',marco(G),marco(M)); B=np.eye(3)
    for _ in range(10): a=ang(np.einsum('ij,njk->nik',B.T,Rr)); U,_,Vt=np.linalg.svd(Rr[a<30].mean(0)); B=U@np.diag([1,1,np.linalg.det(U@Vt)])@Vt
    a=ang(np.einsum('ij,njk->nik',B.T,Rr)); er=np.linalg.norm((M-M[:,pp].mean(1,keepdims=True))-(G-gc[:,None]),axis=-1)*1e3; dd=dob(M)-dob(G); dd=np.abs(dd-np.median(dd,axis=0)); ep=np.linalg.norm(P-gc,axis=1)*100; ea=np.linalg.norm(X-G,axis=-1)*100
    print(f"{nom:28s} vistas {vis}/{n} | giro {np.median(a):.1f}°/{a.mean():.1f}° | puntos palma alin. {er.mean():.1f} mm, puntas {er[:,[4,8,12,16,20]].mean():.1f} | PA {pa(M,G).mean()*1e3:.1f} mm | doblez {dd.mean():.1f}° (pulgar {dd[:,:3].mean():.1f}, base {dd[:,[3,6,9,12]].mean():.1f}, media {dd[:,[4,7,10,13]].mean():.1f}, punta {dd[:,[5,8,11,14]].mean():.1f}) | posición {np.median(ep):.1f} cm 90% {np.percentile(ep,90):.1f} | todo {np.median(ea.mean(1)):.1f} cm",flush=True)
if __name__=='__main__':
    liv='liviano' in sys.argv; RR={}
    for q in sys.argv[1].split(';'):
        if q=='app': RR[q]=datos('viejo',liv,{'JXH_FOV':'66'})
        else:
            b,*e=q.split(','); RR[q]=datos(b,liv,dict(x.split('=') for x in e))
    c=None
    for R in RR.values(): s={(ki,i) for ki,(l,_) in enumerate(R) for i,x in l}; c=s if c is None else c&s
    print('en común',len(c))
    for n,R in RR.items(): informe(n,R,c)
