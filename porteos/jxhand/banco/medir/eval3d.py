import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from evalv import *
def q2R(q):
    x,y,z,w=[q[...,i] for i in range(4)]; return np.stack([1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def Rz(a): c,s=np.cos(a),np.sin(a); o=np.zeros(a.shape+(3,3)); o[...,0,0]=c;o[...,0,1]=-s;o[...,1,0]=s;o[...,1,1]=c;o[...,2,2]=1; return o
def ang(R): return np.degrees(np.arccos(np.clip((np.trace(R,axis1=-2,axis2=-1)-1)/2,-1,1)))
def Gr(u,v,f):
    r=np.stack([(u-240)/f,(v-320)/f,np.ones_like(u)],-1); r/=np.linalg.norm(r,axis=-1,keepdims=True); x,y,z=r[...,0],r[...,1],r[...,2]; k=1/(1+z); return np.stack([1-x*x*k,-x*y*k,x,-x*y*k,1-y*y*k,y,-x,-y,z],-1).reshape(r.shape[:-1]+(3,3))
def uno(b,clip,pred):
    f=480.; r=corre(b,clip,pred,False,{'JXH_FOV':str(np.degrees(2*np.arctan((240 if b=='viejo' else 320)/f)))}); j=json.load(open(f'{V}{clip}.json')); M=np.array(j['M']); R=q2R(r[:,0,11:15]); P=r[:,0,8:11]
    d=round(pred*.03); i2=np.minimum(np.arange(len(M))+d,len(M)-1); M=M[i2].reshape(-1,6)
    th=np.arctan2(M[:,3],M[:,0]); e=np.hypot(M[:,0],M[:,3]); g=ap(M,ref(j['fotos'][0])); c=g[:,[0,5,9,13,17]].mean(1); q=slice(10,28-d)
    G=Gr(c[:,0],c[:,1],f) if b!='viejo' else np.broadcast_to(np.eye(3),(len(M),3,3)); W=G@Rz(th); R0=np.einsum('nji,njk->nik',W,R); U,_,Vt=np.linalg.svd(np.median(R0[8:],0)); R0=U@Vt; er=ang(np.einsum('nji,njk->nik',W@R0,R)); jr=ang(np.einsum('nji,njk->nik',R[:-1],R[1:]))
    k=np.median(P[8:,2]*e[8:]); Z=k/e; T=np.stack([(c[:,0]-240)/f*Z,(c[:,1]-320)/f*Z,Z],1); T+=0; ep=np.linalg.norm(P-T,axis=1)*1e3; sc=Z*0+1; jp=np.linalg.norm(np.diff(P,axis=0),axis=1)*1e3
    a=r[:,0,81:144].reshape(-1,21,3); loc=np.einsum('nji,nkj->nki',R,a-a[:,:1]); jl=np.linalg.norm(np.diff(loc,axis=0),axis=-1).mean(1)*1e3; m=slice(37,len(M)-d)
    return jr[q].mean(),er[m].mean(),jp[q].mean(),ep[m].mean(),np.median(np.linalg.norm(T-np.array([0,0,0]),axis=1)),jl[q].mean(),jl[37:].mean()
if __name__=='__main__':
    for b in sys.argv[1].split(','):
        for pred in [int(x) for x in sys.argv[2].split(',')]:
            cl=[f'{n}_v{v}' for v in (1,3,6) for n in ('fist','victory','up','thumb')]
            with ThreadPoolExecutor(4) as ex: R=np.array(list(ex.map(lambda c:uno(b,c,pred),cl)))
            for i,v in enumerate((1,3,6)): x=R[4*i:4*i+4].mean(0); print(f'{b} pred {pred} vel {v}: giro quieta {x[0]:.3f}°/cuadro, moviéndose error {x[1]:.1f}° | posición quieta {x[2]:.2f} mm/cuadro, moviéndose {x[3]:.1f} mm (a {x[4]*100:.0f} cm) | dedos: tiembla {x[5]:.3f} mm quieta, {x[6]:.2f} mm moviéndose',flush=True)
