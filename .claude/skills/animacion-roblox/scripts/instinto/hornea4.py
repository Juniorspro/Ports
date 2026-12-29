"""hornea4.py modulo salida : resuelve cualquier coreografía (CU, TIEMBLA) en paralelo → npz por toma, y mide saltos, caderas y alcances"""
import sys,time,importlib; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'ui4',S+'ui3']; from concurrent.futures import ProcessPoolExecutor as PP
import numpy as np; D=importlib.import_module(sys.argv[1]); from puntos import *; from hornea2 import suave
def uno(a):
    k,j=a; T=D.CU[k][j]; r,p,l=resuelve(T); n=int((T.t1-T.t0)*60+1e-6)+1; r,p,l=r[:n].copy(),p[:n].copy(),l[:n].copy(); suave(dict(R=r,p=p,l=l,t=np.zeros(n,int)))
    for q,a0,b0,am in getattr(D,'TIEMBLA',()):
        if q!=k or b0<T.t0 or a0>T.t1: continue
        t=T.t0+np.arange(n)/60; e=np.clip(np.minimum(t-a0,b0-t)/.12,0,1)*am
        for b,(c,z) in {0:(.35,1),1:(.5,2),2:(1,3),3:(1,4)}.items(): p[:,b]+=(e*c)[:,None]*np.stack([np.sin(t*(71+z*7)+z),np.sin(t*(83+z*5)+2*z),np.sin(t*(64+z*9)+3*z)],1)
    return a,(r,p,l),[(round(T.t0+f/60,2),c,round(d,2)) for f,c,d in T.alc if d>3.35]
if __name__=='__main__':
    z=time.time(); J=[(k,j) for k in D.CU for j in range(len(D.CU[k]))]; R={}; AL={}
    with PP(4) as x:
        for a,r,al in x.map(uno,sorted(J,key=lambda a:-(D.CU[a[0]][a[1]].t1-D.CU[a[0]][a[1]].t0))): R[a]=r; AL[a]=al
    np.savez_compressed(S+sys.argv[2],**{f'{k}_{j}_{c}':v for (k,j),r in R.items() for c,v in zip('Rpl',r)}); NOM=['torso','cabeza','brD','brI','piD','piI']
    for (k,j) in J:
        r,p,l=R[k,j]; T=D.CU[k][j]; t=lambda i:T.t0+i/60; av=[]
        for b in range(6):
            q=np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n',r[1:,b],r[:-1,b])-1)/2,-1,1))); i=int(q.argmax())
            if q[i]>(50 if b>1 else 34): av.append(f'{NOM[b]} {q[i]:.0f}° en {t(i):.2f}')
        ca=p[:,0]-r[:,0,:,1]; pi=[p[:,b]-r[:,b,:,1]*l[:,b,None] for b in(4,5)]; hh=ca[:,1]-np.minimum(pi[0][:,1],pi[1][:,1]); av.append('cadera %.2f/%.2f'%(np.median(hh),hh.min()))
        for b,q in zip('DI',pi):
            v=np.linalg.norm(np.diff(q[:,[0,2]],axis=0),axis=1)*60; s=(q[1:,1]<.32)&(v>2.2); av.append(f'pie{b} patina {s.sum()}c') if s.sum()>4 else 0
        if AL[k,j]: av.append('lejos '+str(AL[k,j]))
        print(k,f'{T.t0:.2f}',' · '.join(av))
    print('%.1f s'%(time.time()-z))
