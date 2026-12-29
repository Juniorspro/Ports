"""hornea3.py : resuelve despierta2.py en paralelo -> ui3/despierta.npz (un tramo por toma: k_j_R, k_j_p, k_j_l) y mide saltos, pies y piso"""
import sys,time; sys.path.insert(0,'ui3'); from concurrent.futures import ProcessPoolExecutor as PP
import numpy as np, despierta2 as D; from puntos import *; from hornea2 import suave
def uno(a):
    k,j=a; T=D.CU[k][j]; r,p,l=resuelve(T); n=int((T.t1-T.t0)*60+1e-6)+1; r,p,l=r[:n].copy(),p[:n].copy(),l[:n].copy()
    suave(dict(R=r,p=p,l=l,t=np.zeros(n,int)))
    for q,a0,b0,am in D.TIEMBLA: # temblor chico de fuerza: no es parejo y entra y sale suave
        if q!=k or b0<T.t0 or a0>T.t1: continue
        t=T.t0+np.arange(n)/60; e=np.clip(np.minimum(t-a0,b0-t)/.12,0,1)*am
        for b,(c,z) in {0:(.35,1),1:(.5,2),2:(1,3),3:(1,4)}.items(): p[:,b]+=(e*c)[:,None]*np.stack([np.sin(t*(71+z*7)+z),np.sin(t*(83+z*5)+2*z),np.sin(t*(64+z*9)+3*z)],1)
    return a,(r,p,l)
if __name__=='__main__':
    z=time.time(); J=[(k,j) for k in D.CU for j in range(len(D.CU[k]))]; S={}
    with PP(4) as x:
        for a,r in x.map(uno,sorted(J,key=lambda a:-(D.CU[a[0]][a[1]].t1-D.CU[a[0]][a[1]].t0))): S[a]=r
    np.savez_compressed('ui3/despierta.npz',**{f'{k}_{j}_{c}':v for (k,j),r in S.items() for c,v in zip('Rpl',r)}); NOM=['torso','cabeza','brD','brI','piD','piI']
    for (k,j) in J:
        r,p,l=S[k,j]; T=D.CU[k][j]; t=lambda i:T.t0+i/60; av=[]
        for b in range(6):
            q=np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n',r[1:,b],r[:-1,b])-1)/2,-1,1))); i=int(q.argmax())
            if q[i]>(46 if b>1 else 30): av.append(f'{NOM[b]} gira {q[i]:.0f}° en {t(i):.2f}')
        ca=p[:,0]-r[:,0,:,1]; pi=[p[:,b]-r[:,b,:,1]*l[:,b,None] for b in(4,5)]; hh=ca[:,1]-np.minimum(pi[0][:,1],pi[1][:,1]); av.append('cadera %.2f/%.2f'%(np.median(hh),hh.min()))
        for b,q in zip('DI',pi):
            v=np.linalg.norm(np.diff(q[:,[0,2]],axis=0),axis=1)*60; s=(q[1:,1]<.32)&(v>2.2); av.append(f'pie{b} patina {s.sum()}c') if s.sum()>4 else 0
        print(k,f'{T.t0:.2f}',' · '.join(av))
    print('%.1f s'%(time.time()-z))
