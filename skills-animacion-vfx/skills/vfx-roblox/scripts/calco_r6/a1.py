import sys,numpy as np; from r6 import *; from a_datos import *
def cam(f): return rayos(W,H,X0,Y0,P,f,288,512,np.arctan((430-512)/f))
def sombra(p,D,IM,MA):
    n=len(D); ID=np.empty(n,np.int64); CA=np.empty(n,np.int64); NO=np.zeros((n,3)); dibuja(p,D,ID,CA,NO); S=np.zeros((2,4,3))
    for c in(0,1):
        s=(MA>.9)&((ID==0) if c==0 else (ID>1))
        if s.sum()<30: continue
        A=np.c_[np.ones(s.sum()),NO[s]]; S[c]=np.linalg.solve(A.T@A+np.diag([.01,2,2,2]),A.T@IM[s])
    return S
S0=np.array([[[.43,.35,.48],[.0,-.01,.0],[.10,.13,.10],[-.02,-.02,-.02]],[[.75,.68,.87],[.09,.11,.06],[.07,.08,.05],[-.03,-.03,-.01]]],float)
def reg(X): # giros sobre el propio eje y aperturas grandes cuestan; cabeza cerca del torso
    return (14*np.abs(X[:,[9,12,15,18]]).clip(.45)-6.3).sum(1)+(10*np.abs(X[:,[11,14,17,20]]).clip(.6)-6).sum(1)+6*(X[:,6:9]**2).sum(1)+25*np.abs(X[:,5]).clip(.35)-8.75+5*(X[:,21:]**2).sum(1)+30*(X[:,21:24]**2).sum(1)
PUN={22:{1:(360,420),2:(112,472),3:(480,522),4:(265,722),5:(190,575),0:(312,520)}}
@nb.njit(cache=True)
def proy_(X,f,pit):
    o=np.empty((len(X),6,2)); c,s=np.cos(-pit),np.sin(-pit)
    for j in range(len(X)):
        P,R=arma(X[j])
        for k in range(6):
            q=P[k].copy()
            if k>1: q=q-R[k,:,1]*.95
            y=c*q[1]-s*q[2]; z=s*q[1]+c*q[2]; o[j,k,0]=288+f*q[0]/-z; o[j,k,1]=512-f*y/-z
    return o
def puntos(X,i,f): o=proy_(X,f,np.arctan((430-512)/f)); return sum((((o[:,k]-np.array(v))/30)**2).sum(1)*(.3 if k==5 else 1) for k,v in PUN[i].items())
if __name__=='__main__':
    f=float(sys.argv[1]); i=int(sys.argv[2]); D=cam(f); IM,MA=cuadro(i); PE=np.ones(len(D)); z=-1.18*f/100; pi=np.pi; best=None
    for sem in range(int(sys.argv[3])):
        r=np.random.default_rng(sem); x0=np.zeros(36); x0[:3]=[.1,-.75,z]; x0[3]=-pi/2-(.15,.45,.75)[sem%3]; x0[4]=-.5; x0[6:9]=[0,.3,0]; x0[10]=-1.2; x0[13]=1.8; x0[16]=.5; x0[19]=-.9; x0[[10,13,16,19]]+=r.normal(0,.15,4)
        s=np.array([.25,.25,.5,.2,.15,.12,.2,.2,.1]+[.15,.25,.2]*4+[.05]*3+[.12]*12); S=S0.copy(); x,e=x0,1e9
        for ro in range(3): x,e=cma(lambda X:loteA(X,D,IM,MA,PE,S),x,s*(1,.4,.2)[ro],ite=(200,120,140)[ro],pop=40,sem=sem*7+ro,reg=lambda X,w=(12,3,.5)[ro]:reg(X)+w*puntos(X,i,f)); S=.5*S+.5*sombra(x,D,IM,MA) if ro<2 else S
        print(sem,round(e,1),flush=True)
        if best is None or e<best[1]: best=(x,e,S)
    np.savez(f'ini_{i}_{int(f)}.npz',x=best[0],S=best[2]); im,ID=pinta(best[0],D,W,H,best[2]); A=np.hstack([IM.reshape(H,W,3)*MA.reshape(H,W,1),im,np.repeat(MA.reshape(H,W,1),3,2)]); Image.fromarray((A.clip(0,1)*255).astype('uint8')).resize((W*3*5,H*5),0).save(f'ini_{i}.png'); print(np.round(best[0],2).tolist())
