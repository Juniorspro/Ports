import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from eval3d import *
def uno(b,clip,pred,env):
    f=480.; r=corre(b,clip,pred,False,{'JXH_FOV':str(np.degrees(2*np.arctan((240 if b=='viejo' else 320)/f))),**env}); W=np.array(json.load(open(f'{V}{clip}.json'))['M']).reshape(-1,3,3); R=q2R(r[:,0,11:15]); P=r[:,0,8:11]
    d=round(pred*.03); W=W[np.minimum(np.arange(len(W))+d,len(W)-1)]; R0=np.median(R[12:28],0); U,_,Vt=np.linalg.svd(R0); R0=U@Vt; P0=np.median(P[12:28],0); m=slice(37,len(W)-d)
    er=ang(np.einsum('nji,njk->nik',W@R0,R)); T=(W@P0[:,None])[...,0]; ep=np.linalg.norm(P-T,axis=1)*1e3
    a=r[:,0,81:144].reshape(-1,21,3); X=a-a[:,[0,5,9,13,17]].mean(1,keepdims=True)+P[:,None]; X0=np.median(X[12:28],0); XT=np.einsum('nij,kj->nki',W,X0); ex=np.linalg.norm(X-XT,axis=-1).mean(1)*1e3
    return er[m].mean(),np.percentile(er[m],95),ep[m].mean(),np.percentile(ep[m],95),ex[m].mean(),np.linalg.norm(P0)*100
if __name__=='__main__':
    env=dict(a.split('=') for a in sys.argv[3:])
    for b in sys.argv[1].split(','):
        for pred in [int(x) for x in sys.argv[2].split(',')]:
            cl=[f'cam_{n}_v{v}' for v in (1,3,6) for n in ('fist','victory','up','thumb')]
            with ThreadPoolExecutor(4) as ex: R=np.array(list(ex.map(lambda c:uno(b,c,pred,env),cl)))
            for i,v in enumerate((1,3,6)): x=R[4*i:4*i+4].mean(0); print(f'{b} pred {pred} vel {v}: giro {x[0]:.1f}° (95% {x[1]:.1f}) · posición {x[2]:.1f} mm (95% {x[3]:.1f}) · los 21 puntos en el espacio {x[4]:.1f} mm (a {x[5]:.0f} cm)',flush=True)
