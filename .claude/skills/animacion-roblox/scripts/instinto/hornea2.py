"""hornea2.py : resuelve pelea.py (en paralelo), pega los contactos y guarda ui3/pelea.npz · mide pies, golpes y paradas"""
import sys,time; sys.path.insert(0,'ui3'); from concurrent.futures import ProcessPoolExecutor as PP
import numpy as np, pelea as L; from puntos import *
FPS=60; FIN=37.6; N=int(FIN*FPS)+1; MI=dict(d=2,i=3,D=4,I=5)
def uno(a): k,j=a; return a,resuelve(L.CU[k][j])
def todo():
    J=[(k,j) for k in L.CU for j in range(len(L.CU[k]))]; S={}
    with PP(4) as p:
        for (k,j),r in p.map(uno,sorted(J,key=lambda a:-(L.CU[a[0]][a[1]].t1-L.CU[a[0]][a[1]].t0))): S[k,j]=r
    A={k:dict(R=np.zeros((N,6,3,3)),p=np.full((N,6,3),-60.),l=np.ones((N,6)),si=np.zeros(N,bool),t=np.full(N,-1)) for k in L.CU}
    for k,j in J:
        T=L.CU[k][j]; i=int(round(T.t0*FPS)); r,p,l=S[k,j]; n=min(len(r),N-i); a=A[k]; a['R'][i:i+n],a['p'][i:i+n],a['l'][i:i+n]=r[:n],p[:n],l[:n]; a['si'][i:i+n]=True; a['t'][i:i+n]=j
    for k in L.CU: # contactos: corre la punta lo que falte, con entrada y salida suaves
        for T in L.CU[k]:
            for f,m,(o,_,pz),do,du in T.toques:
                q=A['E' if o is L.E else 'P']; a=A[k]; i0=int(round(T.t0*FPS)); w=MI[m]; pz=MI.get(pz,pz); fi,fj=((f-du,f) if du>30 and pz==0 and m=='d' and T.t0<10 else (f,f+du)); mx=0
                for g in range(int(fi)-7,int(fj)+8):
                    i=i0+g
                    if not(0<=i<N) or a['t'][i]!=a['t'][i0+int(f)]: continue
                    e=1. if fi<=g<=fj else max(0,1-(min(abs(g-fi),abs(g-fj)))/7)**2*(3-2*max(0,1-(min(abs(g-fi),abs(g-fj)))/7)); b=q['p'][i,pz]+q['R'][i,pz]@np.array(do,float); y=a['p'][i,w]-a['R'][i,w][:,1]*a['l'][i,w]
                    if m=='I' and 'rod': y=a['p'][i,w]+a['R'][i,w][:,1]*a['l'][i,w] # pega con la rodilla
                    d=b-y; mx=max(mx,np.linalg.norm(d)) if fi<=g<=fj else mx; a['p'][i,w]+=d*e
                print(f"toque {k} {T.t0+f/60:.2f} {m}: corrí hasta {mx:.2f}")
    return A
if __name__=='__main__':
    t=time.time(); A=todo(); np.savez_compressed('ui3/pelea.npz',**{f'{k}_{q}':v for k,a in A.items() for q,v in a.items()}); print('%.1f s'%(time.time()-t))
