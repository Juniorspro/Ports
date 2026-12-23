# La distancia y la forma de la mano que recibe el juego, contra manos de verdad medidas en 3D (HanCo, sólo para medir: no está
# en el repo). Uso: medir_hanco.py CARPETA_MP CARPETA_JX verdad.json   (salidas de MediaPipe y de PruebaMotor sobre esos clips)
import sys, json, numpy as np; from medir import P, al_juego
T={k:v for k,v in json.load(open(sys.argv[3])).items() if len(v)>2}; D=[(0,9),(5,17),(0,5),(0,17),(0,13),(9,13)]; W=np.array([480,640]); R={'antes':[],'ahora':[]}; tot=0
for k,v in T.items():
    g=np.array(v); f=g[:,0].mean(); G=g[:,1:].reshape(-1,21,3); n=len(G); tot+=n; esc=f/480*.975 # (la distancia del juego: metros sobre lo que ve la cámara)
    uv=G[...,:2]/G[...,2:]*f+W/2; w=al_juego(uv,G[...,2]/esc*2.2)
    m=np.fromfile(f'{sys.argv[1]}/hc_{k}.bin','<f4').reshape(-1,2,127)[4::5]; j=np.fromfile(f'{sys.argv[2]}/hc_{k}.bin','<f4').reshape(-1,297)[4::5,1:].reshape(-1,2,148)
    for i in range(n):
        for q,x in (('antes',m),('ahora',j)):
            best=None
            for h in range(2):
                if q=='antes':
                    if x[i,h,0]<.5: continue
                    p=x[i,h,1:64].reshape(21,3); mu=x[i,h,64:].reshape(21,3); a=np.array([240,320])/240; d=np.clip(sum(np.hypot(*(mu[A,:2]-mu[B,:2])) for A,B in D)/(max(sum(np.hypot(*((p[A,:2]-p[B,:2])*a)) for A,B in D),.01)*.975),.12,1.6); l=d*(1+p[:,2]*.975)
                else:
                    p=x[i,h,1:64].reshape(21,3); l=x[i,h,127:]
                    if l.mean()<=0: continue
                e=np.linalg.norm(p[:,:2]*W-uv[i],axis=1).mean()
                if e<60 and (best is None or e<best[0]): best=(e,l,p[:,:2]*W)
            if best: R[q].append((k,i,best[1],best[2],G[i,:,2]/esc,w[i],G[i]))
c=set((x[0],x[1]) for x in R['antes'])&set((x[0],x[1]) for x in R['ahora']); print('vistas',tot,'· en común',len(c))
for q,r in R.items():
    o=[x for x in r if (x[0],x[1]) in c]; rz=np.array([np.log(x[2][P].mean()/x[4][P].mean()) for x in o]); med=np.median(rz); s=np.exp(-med)
    b=np.array([al_juego(x[3],x[2]*s*2.2) for x in o]); w=np.array([x[5] for x in o]); L=np.linalg.norm(w[:,9]-w[:,0],axis=1)
    e=np.linalg.norm(b-w,axis=-1)/L[:,None]*100; fb,fw=[z-z[:,P].mean(1,keepdims=True) for z in (b,w)]; ef=np.linalg.norm(fb-fw,axis=-1)/L[:,None]*100
    print(f'{q}: encontradas {len(r)}/{tot} | distancia {np.exp(med):.3f} de la real, desvío {np.abs(rz-med).mean()*100:.1f}% (90 %: {np.percentile(np.abs(rz-med),90)*100:.1f}%) | mano en el juego, error {np.median(e.mean(1)):.1f}% (media {e.mean():.1f}) | forma {ef.mean():.1f}%, puntas {ef[:,[4,8,12,16,20]].mean():.1f}%')
