import subprocess, sys, json, numpy as np, os, glob
from concurrent.futures import ThreadPoolExecutor
S=os.environ['JXH_MEDIR']; V=S+'/vid/'; MOD=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','modelos')
BIN={'viejo':S+'/target_viejo/release/jxhand-banco','nuevo':S+'/target/release/jxhand-banco'}
def corre(b,clip,pred=0,liv=False,env={}):
    o=f'{V}{clip}.{b}.{pred}.{int(liv)}.bin'; e=dict(os.environ,JXH_HILOS='1',JXH_PRED=str(pred),**env)
    if clip.startswith('cruce') or clip.startswith('tapada') : e['JXH_PAUSA']='15'
    subprocess.run([BIN[b],'seguir',MOD,f'{V}{clip}.raw','480','640','30',o]+(['liviano'] if liv else []),env=e,check=True); return np.fromfile(o,'<f4').reshape(-1,2,144)
def pts(R): return R[...,18:81].reshape(R.shape[:-1]+(21,3))*np.array([480,640,480])
def ap(M,p): M=np.asarray(M).reshape(-1,2,3); return np.einsum('nij,kj->nki',M[:,:,:2],p)+M[:,None,:,2]
_ref={}
def ref(n):
    if n not in _ref:
        f=f'{V}ref_{n}.npy'
        if not os.path.exists(f):
            r=corre('viejo','ref_'+n); M=np.array(json.load(open(f'{V}ref_{n}.json'))['M']); p=pts(r)[-1,0,:,:2]; np.save(f,np.linalg.solve(M[:,:2],(p-M[:,2]).T).T)
        _ref[n]=np.load(f)
    return _ref[n]
def barrido(b,clip,pred=0,liv=False,env={}):
    r=corre(b,clip,pred,liv,env); j=json.load(open(f'{V}{clip}.json')); g=ap(j['M'],ref(j['fotos'][0])); p=pts(r)[:,0,:,:2]; v=r[:,0,4]>0; lado=np.linalg.norm(g[:,9]-g[:,0],axis=1)
    e=np.linalg.norm(p-g,axis=-1).mean(1)/lado*100; q=slice(10,29); jit=np.linalg.norm(np.diff(p,axis=0)-np.diff(g,axis=0),axis=-1).mean(1)/lado[1:]*100
    m=np.arange(len(v))>36
    d=int(round(pred*30/1000)); ef=e
    if pred:
        g2=ap(np.array(j['M'])[np.minimum(np.arange(len(v))+d,len(v)-1)],ref(j['fotos'][0])); ef=np.linalg.norm(p-g2,axis=-1).mean(1)/lado*100; jit=np.linalg.norm(np.diff(p,axis=0)-np.diff(g2,axis=0),axis=-1).mean(1)/lado[1:]*100; m&=np.arange(len(v))<len(v)-d
    return dict(clip=clip,quieta=jit[q].mean(),mov=ef[m&v].mean() if (m&v).any() else np.nan,p95=np.percentile(ef[m&v],95) if (m&v).any() else np.nan,tjit=jit[36:][v[37:]].mean() if v[37:].any() else np.nan,perd=int((~v[m]).sum()),n=int(m.sum()),ids=len(set(r[v,0,5])),inf=r[m,0,2].mean(),det=int(r[m,0,3].sum()),ms=np.median(r[5:,0,1]))
def cruce(b,clip,liv=False):
    r=corre(b,clip,0,liv); j=json.load(open(f'{V}{clip}.json')); M=np.array(j['M']); T=len(r); ga=ap(M[:,0],ref('A')); gb=ap(M[:,1],ref('B')); P=pts(r)[...,:2]; asig=[]
    for k in range(T):
        L=[None,None]
        for q in range(2):
            if r[k,q,4]>0:
                ea=np.linalg.norm(P[k,q]-ga[k],axis=-1).mean(); eb=np.linalg.norm(P[k,q]-gb[k],axis=-1).mean(); w=0 if ea<eb else 1; lado=np.linalg.norm(ga[k,9]-ga[k,0])
                if min(ea,eb)<lado*.35: L[w]=int(r[k,q,5])
        asig.append(L)
    out=[]
    for w in range(2):
        ids=[a[w] for a in asig[15:]]; vis=[i for i in ids if i is not None]; camb=sum(1 for x,y in zip(vis,vis[1:]) if x!=y); out.append((sum(i is None for i in ids),camb,len(set(vis))))
    return clip,out,T-15
def tapada(b,clip,liv=False):
    r=corre(b,clip,0,liv); seg=.3 if 'corta' in clip else .7; v=r[:,0,4]>0; res=[]
    for ini in (1.5,2.9):
        k1=int(np.ceil((ini+seg)*30-1e-6)); a=r[int(ini*30)-2,0,5]; w=[k for k in range(k1,len(v)) if v[k]]; k=w[0] if w else None; res.append((None if k is None else k-k1, None if k is None else bool(r[k,0,5]==a)))
    return clip,res,sum(v[int(1.5*30)+1:int((1.5+seg)*30)])
def lejos(b,clip,liv=False):
    r=corre(b,clip,0,liv); j=json.load(open(f'{V}{clip}.json')); M=np.array(j['M']); ok=0; P=pts(r)[...,:2]; er=[]; prim=[]
    for q in range(4):
        fr=None
        for k in range(q*12,q*12+12):
            g=ap(M[k],ref('A' if q%2==0 else 'B'))[0]; l=np.linalg.norm(g[9]-g[0]); es=[np.linalg.norm(P[k,h]-g,axis=-1).mean()/l*100 for h in range(2) if r[k,h,4]>0]
            if es and min(es)<40: ok+=1; er.append(min(es)); fr=k-q*12 if fr is None else fr
        prim.append(fr)
    return clip,ok/48*100,np.mean(er) if er else np.nan,prim
if __name__=='__main__':
    quien=sys.argv[1].split(','); que=sys.argv[2].split(','); liv='liviano' in sys.argv; env=dict(a.split('=') for a in sys.argv[3:] if '=' in a)
    for n in ['mediapipe-assets_fist','mediapipe-assets_victory','mediapipe-assets_pointing_up','mediapipe-assets_thumb_up','A','B']: ref(n)
    with ThreadPoolExecutor(4) as ex:
        for b in quien:
            if 'barrido' in que:
                for pred in ([0,67] if 'pred' in que else [0]):
                    cl=[f'{n}_v{v}' for v in (1,3,6) for n in ('fist','victory','up','thumb')]; R=list(ex.map(lambda c:barrido(b,c,pred,liv,env),cl))
                    for i,v in enumerate((1,3,6)):
                        X=R[i*4:i*4+4]; f=lambda k:np.nanmean([x[k] for x in X]); print(f"{b:6s} pred {pred} ms · velocidad {v}: quieta {f('quieta'):.3f}% · en movimiento error {f('mov'):.2f}% (95%: {f('p95'):.2f}) temblor {f('tjit'):.2f}% · perdidos {sum(x['perd'] for x in X)}/{sum(x['n'] for x in X)} · pistas {[x['ids'] for x in X]} · redes por cuadro {f('inf'):.2f} · detector {sum(x['det'] for x in X)} · {f('ms'):.0f} ms",flush=True)
            if 'cruce' in que:
                for c in ex.map(lambda c:cruce(b,c,liv),['cruce_lento','cruce_rapido']): print(b,c[0],f'por mano (cuadros perdidos de {c[2]}, cambios de número, números usados):',c[1],flush=True)
            if 'tapada' in que:
                for c in ex.map(lambda c:tapada(b,c,liv),['tapada_corta','tapada_larga']): print(b,c[0],'cuadros hasta volver y si es la misma mano:',c[1],'· fantasma mientras está tapada:',c[2],flush=True)
            if 'lejos' in que:
                for c in ex.map(lambda c:lejos(b,c,liv),[f'lejos_{p}' for p in (120,90,70,55,45,36,30)]): print(b,c[0],f'encontrada {c[1]:.0f}% error {c[2]:.1f}% primer cuadro',c[3],flush=True)
