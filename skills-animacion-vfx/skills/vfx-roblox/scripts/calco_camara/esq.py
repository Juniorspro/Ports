"""esq.py : pose R6 exacta desde esquinas marcadas a mano (u,v en píxeles del cuadro espejado). D/I derecha/izquierda del personaje, A/B arriba/abajo, F/T frente/atrás.
P: esquina -> punto · L: dos esquinas -> la recta pasa por ese punto · c: centro de una cara"""
CX,CY,AS=239.,135.,1.
import numpy as np,sys; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as S
from nucleo import JT,JP,TA
IX={'T':0,'C':1,'BI':2,'BD':3,'PI':4,'PD':5}; W,H=478,270; SI={'D':(0,1),'I':(0,-1),'A':(1,1),'B':(1,-1),'F':(2,-1),'T':(2,1)}
def loc(p,s):
    v=np.zeros(3)
    for ch in s:
        if ch in SI: a,b=SI[ch]; v[a]=b*TA[IX[p]][a]
    return v
def partes(q):
    R0=S.from_rotvec(q[:3]).as_matrix(); Rs=S.from_rotvec(q[6:].reshape(5,6)[:,:3]).as_matrix(); O=q[6:].reshape(5,6)[:,3:]; R=[R0]; C=[q[3:6]]
    for k in range(5): A=R0@Rs[k]; R.append(A); C.append(q[3:6]+R0@(JT[k]+O[k])-A@JP[k])
    return R,C
def comp(M):
    P,L=[],[]
    for part,d in M.items():
        for k,v in d.items():
            if k=='z': P.append((IX[part],np.zeros(3),v[0],None,None,v[1])); continue
            ks=k.split('-'); w=v[2] if len(v)>2 else 1.
            (L if len(ks)==2 else P).append((IX[part],loc(part,ks[0]),loc(part,ks[-1]),v[0],v[1],w))
    return P,L
def resid(q,P,L,F,q0,sr,so=.05):
    R,C=partes(q); r=[]; f=lambda i,l:R[i]@l+C[i]
    for i,a,_,u,v,w in P:
        if u is None: r+=[w*30*(-C[i][2]+C[0][2]-_),0.]; continue
        X=f(i,a); z=max(-X[2],.35) if X[2]>-.35 else -X[2]; r+=[w*(F*X[0]+((u-CX)*AS)*X[2])/z,w*(-F*X[1]+(v-CY)*X[2])/z]
    for i,a,b,u,v,w in L: A,B=f(i,a),f(i,b); n=np.cross(A,B); n/=np.linalg.norm(n)+1e-9; d=np.array([((u-CX)*AS)/F,-(v-CY)/F,-1.]); r.append(w*F*(n@d)/np.hypot(n[0],n[1]).clip(.05))
    m=q[6:].reshape(5,6); r+=list((m[:,3:]/(so if np.isscalar(so) else so[:,None])).ravel())
    if q0 is not None: dR=S.from_rotvec(q[6:].reshape(5,6)[:,:3]).inv()*S.from_rotvec(q0[6:].reshape(5,6)[:,:3]); r+=list((dR.as_rotvec()/(sr if np.isscalar(sr) else sr[:,None])).ravel())
    return np.array(r)
def resuelve(M,F,sem,n=24,sr=2.5,seed=0,so=.05):
    P,L=comp(M); rg=np.random.default_rng(seed); O=[]
    for i in range(n):
        q=sem[i%len(sem)].copy()
        if i>=len(sem): q[:3]=(S.from_rotvec(rg.normal(size=3)*(.35+.9*(i/n)))*S.from_rotvec(q[:3])).as_rotvec(); q[6:]+=(rg.normal(size=(5,6))*np.array([.5,.5,.5,0,0,0])).ravel()*1.4; q[5]*=rg.uniform(.6,1.5)
        try: r=least_squares(resid,q,args=(P,L,F,sem[0],sr,so),loss='soft_l1',f_scale=3.,max_nfev=60)
        except Exception: continue
        O.append((r.cost,r.x))
    O.sort(key=lambda x:x[0]); q=O[0][1]; e=resid(q,P,L,F,None,1.,so); k=2*len(P)+len(L); return q,O[0][0],[round(o[0],1) for o in O[:4]],np.abs(e[:k])
