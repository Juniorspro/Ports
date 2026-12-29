"""hornea2.py : resuelve pelea.py (en paralelo), pega los contactos y guarda ui3/pelea.npz · mide pies, golpes y paradas"""
import sys,time; sys.path.insert(0,'ui3'); from concurrent.futures import ProcessPoolExecutor as PP
import numpy as np, pelea as L; from puntos import *
FPS=60; FIN=37.6; N=int(FIN*FPS)+1; MI=dict(d=2,i=3,D=4,I=5)
def I0(t): return int(np.ceil(t*FPS-1e-3)) # primer cuadro de una toma
def suave(a,fijos=()): # el giro sobre el propio eje no pega saltos: se mide cuadro a cuadro, se desenrolla y se suaviza dentro de cada toma
    from scipy.ndimage import gaussian_filter1d as G1
    t=a['t']; e=np.nonzero(np.diff(np.r_[-9,t,-9]))[0]
    for i0,i1 in zip(e[:-1],e[1:]):
        if t[i0]<0 or i1-i0<6: continue
        for k in range(2,6):
            # si el codo y la mano se cruzan, el bloque se daría vuelta en un cuadro: se abre ese giro en varios, por el camino corto
            from scipy.spatial.transform import Rotation as RO, Slerp
            R=a['R'][i0:i1,k]; n=i1-i0
            for _ in range(2):
                sw=np.degrees(np.arccos(np.clip(np.einsum('ni,ni->n',R[1:,:,1],R[:-1,:,1]),-1,1))); fl=np.nonzero(sw>52)[0]
                gs=[]; [gs[-1].append(j) if gs and j-gs[-1][-1]<=3 else gs.append([j]) for j in fl]
                for g in gs:
                    A,B=max(0,g[0]-4),min(n-1,g[-1]+5)
                    for fk,f0,f1 in fijos:
                        if fk==k and i0<=f0<i1:
                            c0,c1=f0-i0,f1-i0
                            if g[-1]<c0<=B: B=c0
                            if g[0]>=c1>A: A=c1
                    if B-A<2: continue
                    m=(A+B)//2; w=np.linspace(0,1,B-A+1); w=w*w*(3-2*w)*.6+w*.4; R[A:B+1]=Slerp([0,1],RO.from_matrix(R[[A,B]]))(w).as_matrix()
            u=R[:,:,1]; x=R[:,:,0]; n=i1-i0; tr=np.zeros((n,3)); tr[0]=x[0]; f=np.zeros(n)
            for i in range(n):
                if i: # lleva el costado de un cuadro al otro sin torcerlo
                    c=np.cross(u[i-1],u[i]); d=u[i-1]@u[i]; v=tr[i-1]; v=v+np.cross(c,v)+np.cross(c,np.cross(c,v))/(1+d) if d>-.98 else v; v=v-u[i]*(v@u[i]); tr[i]=v/np.linalg.norm(v)
                f[i]=np.degrees(np.arctan2(np.cross(tr[i],x[i])@u[i],tr[i]@x[i]))
            de=np.diff(f); de=(de+180)%360-180; de=np.where(np.abs(de)>110,de-180*np.sign(de),de); f=np.r_[f[0],f[0]+np.cumsum(de)]; f=G1(f,1.8,mode='nearest'); r=np.radians(f)[:,None]
            x=tr*np.cos(r)+np.cross(u,tr)*np.sin(r); a['R'][i0:i1,k]=np.stack([x,u,np.cross(x,u)],2)
        H=a['R'][i0:i1,1] # la cabeza tampoco da la vuelta en un cuadro
        from scipy.spatial.transform import Rotation as RO, Slerp
        for i in range(1,i1-i0):
            w=(RO.from_matrix(H[i-1]).inv()*RO.from_matrix(H[i])).as_rotvec(); g=np.degrees(np.linalg.norm(w)); 
            if g>44: H[i]=(RO.from_matrix(H[i-1])*RO.from_rotvec(w*44/g)).as_matrix()
    return a
def uno(a): k,j,co=a; return (k,j),resuelve(L.CU[k][j],co)
def todo(di=True):
    J=[(k,j) for k in L.CU for j in range(len(L.CU[k]))]; S={}; CO={}
    A={k:dict(R=np.zeros((N,6,3,3)),p=np.full((N,6,3),-60.),l=np.ones((N,6)),si=np.zeros(N,bool),t=np.full(N,-1)) for k in L.CU}
    def mete(k,j):
        T=L.CU[k][j]; i=I0(T.t0); r,p,l=S[k,j]; n=min(len(r),N-i,I0(T.t1)-i if T.t1<FIN-.05 else N); a=A[k]; a['R'][i:i+n],a['p'][i:i+n],a['l'][i:i+n]=r[:n],p[:n],l[:n]; a['si'][i:i+n]=True; a['t'][i:i+n]=j
    def falta(k,T,f,m,o,pz,do,g): # cuánto le falta a la punta para tocar, en el cuadro g
        q=A['E' if o is L.E else 'P']; a=A[k]; i=I0(T.t0)+int(round(g)); w=MI[m[-1]]; pz=MI.get(pz,pz); b=q['p'][i,pz]+q['R'][i,pz]@np.array(do,float); sg=1 if m=='ci' or (m=='D' and T.t0<10) else -1; return b-(a['p'][i,w]+sg*a['R'][i,w][:,1]*a['l'][i,w])
    with PP(4) as p:
        for c,r in p.map(uno,sorted([x+((),) for x in J],key=lambda a:-(L.CU[a[0]][a[1]].t1-L.CU[a[0]][a[1]].t0))): S[c]=r; mete(*c)
        TQ=[(k,j) for k,j in J if L.CU[k][j].toques]
        for v in range(3):
            for k,j in TQ:
                T=L.CU[k][j]; c=CO.setdefault((k,j),[[f,np.zeros(3),min(du,14)] for f,m,o,do,du in T.toques])
                for q,(f,m,(o,_,pz),do,du) in zip(c,T.toques):
                    if T.t0>9.6 and T.t0<10: continue # la mano apoyada no arrastra el cuerpo
                    q[1]=q[1]+falta(k,T,f,m,o,pz,do,f)*np.array([.85,.6,.85])
            for c,r in p.map(uno,[(k,j,[tuple(q) for q in CO[k,j]]) for k,j in TQ]): S[c]=r; mete(*c)
    for k in L.CU: # lo que quede lo pone la punta, con entrada y salida suaves
        for T in L.CU[k]:
            for h,(f,m,(o,_,pz),do,du) in enumerate(T.toques):
                a=A[k]; i0=I0(T.t0); w=MI[m[-1]]; fi,fj=((f-du,f) if T.t0>9.6 and T.t0<10 else (f,f+du)); mx=0
                for g in range(int(fi)-7,int(fj)+8):
                    i=i0+g
                    if not(0<=i<N) or a['t'][i]!=a['t'][i0+int(f)]: continue
                    u=0 if fi<=g<=fj else min(abs(g-fi),abs(g-fj))/7; e=(1-min(1,u))**2*(1+2*min(1,u)); d=falta(k,T,f,m,o,pz,do,g); mx=max(mx,np.linalg.norm(d)) if fi<=g<=fj else mx; a['p'][i,w]+=d*e
                if di: print(f"toque {k} {T.t0+f/60:.2f} {m}: cuerpo {np.round(CO[k,L.CU[k].index(T)][h][1],2)} mano {mx:.2f}")
    for k in A: suave(A[k],[(MI[m[-1]],I0(T.t0)+int(f),I0(T.t0)+int(f+du)) for T in L.CU[k] for f,m,o,do,du in T.toques])
    return A
if __name__=='__main__':
    t=time.time(); A=todo(); np.savez_compressed('ui3/pelea.npz',**{f'{k}_{q}':v for k,a in A.items() for q,v in a.items()}); print('%.1f s'%(time.time()-t))
