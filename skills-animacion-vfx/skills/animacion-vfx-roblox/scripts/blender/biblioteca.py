"""biblioteca.py familia [familia…] | todo : cocina las animaciones de animaciones/guiones/ y deja, por familia,
  animaciones/clips/<familia>/<nombre>.rbxmx   KeyframeSequence para Studio (30 por segundo)
  animaciones/tiras/<familia>.webp             una fila por animación (las peleas de a dos, una hoja cada una)
Familias: esperas · golpes · juego · semis · ultis. Necesita bpy: usa el mismo motor que escena.py."""
import sys,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQ,AQ+'/../actuacion']; ARG,sys.argv=sys.argv[1:],['x']
import numpy as np,cv2
import golpes as G, poses_estilos as PE, movidas as MV, horno as H
A=np.array([[-1,0,0],[0,0,1],[0,1,0]],float); SAL=os.path.join(AQ,'..','..','animaciones'); FAM='esperas golpes juego semis ultis'.split()
def rbx(W): W=np.asarray(W); R=W[...,3:].reshape(W.shape[:2]+(3,3)); return A@R@A.T,W[...,:3]@A.T,np.ones(W.shape[:2])
def fila(n,cuerpos,k=12,w=150,h=165,marca=(),ini=0):
    N=len(cuerpos[0][0]); I=[]; a0=66
    if len(cuerpos)>1: # de a dos: la cámara se para de costado a la línea que los une, así ninguno tapa al otro
        v=np.median(cuerpos[1][1][:,0]-cuerpos[0][1][:,0],0); a0=np.degrees(np.arctan2(v[0],-v[2]))+(82 if np.hypot(v[0],v[2])>.6 else 60)
    r=[int(x) for x in np.linspace(0,N-1,min(k,N))]
    for g in marca: # el contacto siempre se ve
        j=min((j for j in range(len(r)) if r[j] not in marca),key=lambda j:abs(r[j]-g),default=None)
        if j is not None and g not in r and g<N: r[j]=g
    for f in sorted(set(r)):
        im=np.full((h,w,3),(196,190,184),np.uint8); C=[tuple(x[f] for x in c) for c in cuerpos]; ce=np.mean([c[1][0] for c in C],0); ce[1]=max(2.4,ce[1]-.3); d=np.linalg.norm(C[0][1][0]-C[-1][1][0]); az=np.radians(a0); D=(12.2 if marca else 10.4)+d*1.15
        H.pinta(im,H.Cam(ce+D*np.array([np.sin(az),.16,-np.cos(az)]),ce),C); cv2.putText(im,str(f+ini)+('*' if f in marca else ''),(5,14),0,.4,(30,30,30),1,cv2.LINE_AA); I.append(im)
    while len(I)<k: I.append(np.full((h,w,3),(196,190,184),np.uint8))
    r=np.hstack(I); b=np.full((20,r.shape[1],3),44,np.uint8); cv2.putText(b,n,(6,14),0,.45,(240,240,240),1,cv2.LINE_AA); return np.vstack([b,r])
def guarda(fam,sub,L): # L: [(nombre, [cuerpos], ciclo, contactos)]
    d=f'{SAL}/clips/{fam}'; os.makedirs(d,exist_ok=True); os.makedirs(SAL+'/tiras',exist_ok=True)
    for n,C,ci,_ in L:
        for q,c in enumerate(C): H.rbxmx(f'{d}/{n}'+('' if len(C)<2 else '_AR'[q+1])+'.rbxmx',n,*c,ci,paso=1,fps=30)
    cv2.imwrite(f'{SAL}/tiras/{fam}{sub}.webp',np.vstack([fila(n,C,marca=m) for n,C,_,m in L]),[64,86]); print(fam+sub,len(L),flush=True)
def entera(fam,n,g): # semis y ultis: los dos cuerpos con su recorrido, en varias filas
    C=[rbx(np.array([[np.r_[np.asarray(g.W[l,i,f][1]),np.asarray(g.W[l,i,f][0]).ravel()] for i in range(6)] for f in range(g.fin+1)])) for l in 'AR']; d=f'{SAL}/clips/{fam}'; os.makedirs(d,exist_ok=True); os.makedirs(f'{SAL}/tiras/{fam}',exist_ok=True)
    for q,c in zip('AR',C): H.rbxmx(f'{d}/{n}_{q}.rbxmx',n,*c,False,paso=1,fps=30)
    s=[0,*[c for c in g.cortes if 0<c<=g.fin],g.fin+1]; F=[fila(f'{n}  toma {j+1}: {a}-{b-1}',[tuple(x[a:b] for x in c) for c in C],ini=a) for j,(a,b) in enumerate(zip(s,s[1:])) if b-a>1]; cv2.imwrite(f'{SAL}/tiras/{fam}/{n}.webp',np.vstack(F),[64,86]); print(fam,n,len(F),'tomas',flush=True)
def hace(fam,que=None):
    if fam=='esperas': guarda(fam,'',[(PE.E[k]['nombre'],[rbx(G.cocina('\n'.join(PE.linea('A',0,0,0,PE.E[k])),3*PE.E[k]['n'],solt=0)[0][PE.E[k]['n']:2*PE.E[k]['n']])],True,()) for k in PE.ORDEN])
    elif fam=='golpes':
        for k in que or PE.ORDEN+['nv']: guarda(fam,'_'+k,[(g['n'],[rbx(G.cocina(g['txt'],g['fin'])[0])],False,g['h']) for g in G.lee_golpes(k)])
    elif fam=='juego':
        for f in que or sorted(x[:-4] for x in os.listdir(MV.MO) if x.endswith('.txt'))+['marchas']:
            L=[MV.marcha(**v)|dict(n=k) for k,v in MV.MAR.items()] if f=='marchas' else MV.lee(f'{MV.MO}/{f}.txt'); guarda(fam,'_'+f,[(g['n'],[rbx(MV.cocina(g))],g['ciclo'],()) for g in L])
    else:
        import guion as GU
        if fam=='semis': import semis as SE
        for k in que or PE.ORDEN:
            if fam=='semis': SE.arma(k)
            entera(fam,PE.E[k]['nombre'],GU.abre(f'{SAL}/guiones/semis_enteros/{k}.txt' if fam=='semis' else GU.ruta(k)))
if __name__=='__main__':
    for a in FAM if ARG[:1]==['todo'] else ARG: f,_,q=a.partition(':'); hace(f,q.split(',') if q else None)
