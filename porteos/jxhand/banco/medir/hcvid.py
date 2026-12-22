import os, numpy as np, json, cv2
S=os.environ['JXH_MEDIR']; L=[l.split('\t') for l in open(S+'/hc/lista.tsv').read().strip().split('\n')]; seqs={}
for l in L: seqs.setdefault(l[1],[]).append(l)
rng=np.random.default_rng(2); usadas=set(); T={}
for k,v in seqs.items():
    if k[:4] in usadas: continue
    usadas.add(k[:4]); v=v[2:14]; g=[]
    with open(f'{S}/vid/hc/{k}.raw','wb') as f:
        for l in v:
            K=[float(x) for x in l[5].split()]; im=cv2.cvtColor(cv2.imread(l[0]),cv2.COLOR_BGR2RGB); M=np.float64([[1,0,240-K[2]],[0,1,320-K[3]]])
            c=cv2.warpAffine(im,M,(480,640),borderMode=cv2.BORDER_CONSTANT,borderValue=(60,80,50)).astype(np.float32); g.append([K[0]]+[float(x) for x in l[6].split()])
            for r in range(5): f.write(np.dstack([np.clip(c+rng.normal(size=c.shape)*2,0,255).astype(np.uint8),np.full((640,480),255,np.uint8)]).tobytes())
    T[k]=g
json.dump(T,open(S+'/vid/hc/verdad.json','w')); print(len(T),'secuencias')
