"""la panza de los autos: se ve cuando vuelan o quedan dados vuelta. Largueros, travesaños, caño de escape con silenciador, cárter, tanque, ejes y parrillas"""
import numpy as np
def piezas(I,zf):
    P=[];N=[];C=[]
    def tri(a,b,c,n,col): P.append((a,b,c));N.append((n,)*3 if np.ndim(n[0])==0 else n);C.append((col,)*3)
    def caja(x0,x1,y0,y1,z0,z1,col,ch=.0): # ch: bisel de abajo
        A=np.array([(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)],float); B=np.array([(x0+ch,y0+ch,z0),(x1-ch,y0+ch,z0),(x1-ch,y1-ch,z0),(x0+ch,y1-ch,z0)],float); c=(A.mean(0)+B.mean(0))/2
        for q in((B[0],B[1],B[2],B[3]),*[(A[i],A[(i+1)%4],B[(i+1)%4],B[i]) for i in range(4)]):
            n=np.cross(q[1]-q[0],q[2]-q[0]); n=n/(np.linalg.norm(n)+1e-9)
            if n@(np.mean(q,0)-c)<0: q=q[::-1]; n=-n
            tri(q[0],q[1],q[2],tuple(n),col); tri(q[0],q[2],q[3],tuple(n),col)
    def cano(L,r,col,k=6): # tubo por una lista de puntos
        an=[]; L=[np.array(p,float) for p in L]
        for i,p in enumerate(L):
            d=L[min(i+1,len(L)-1)]-L[max(i-1,0)]; d/=np.linalg.norm(d); u=np.cross(d,(0,0,1.)); u=u/np.linalg.norm(u) if np.linalg.norm(u)>.1 else np.array([1.,0,0]); w=np.cross(u,d); rr=r[i] if hasattr(r,'__len__') else r
            an.append([(p+(u*np.cos(t)+w*np.sin(t))*rr,u*np.cos(t)+w*np.sin(t)) for t in np.arange(k)/k*2*np.pi])
        for a,b in zip(an,an[1:]):
            for j in range(k):
                q=(a[j],a[(j+1)%k],b[(j+1)%k],b[j]); m=np.mean([v[1] for v in q],0); f=np.cross(q[1][0]-q[0][0],q[2][0]-q[0][0])
                if f@m<0: q=q[::-1]
                for s in((0,1,2),(0,2,3)): tri(*[q[i][0] for i in s],tuple(tuple(q[i][1]) for i in s),col)
    xf,xt,r,w=I['xf'],I['xt'],I['r'],I['yr']; b=max(.09,zf-.115); g=lambda v,t=(1,1,1.04):tuple(np.clip(v*np.array(t),0,1)); zr=I['zr']
    y=w*.56
    for s in(1,-1):
        caja(xt-.42,xf+.5,min(s*y,s*(y-.11)),max(s*y,s*(y-.11)),zf-.055,zf+.01,g(.34),.012)
        cano([(xf,s*(w-.1),zr),(xf-.05,s*(y-.02),zf-.02)],.032,g(.42)); cano([(xt,s*(w-.1),zr),(xt+.34,s*(y-.02),zf-.02)],.034,g(.42))
    for x in(xf-.52,xt+.6): caja(x-.07,x+.07,-y,y,zf-.045,zf+.01,g(.31),.012)
    caja(xf-.34,xf+.3,-.27,.21,b,zf+.01,g(.46,(1,.99,.96)),.06); caja(xf-.78,xf-.34,-.13,.13,b+.03,zf+.01,g(.40),.04) # cárter y caja
    cano([(xf-.7,0,zf-.045),(xt+.12,0,zf-.045)],.03,g(.52)); cano([(xt,-(w-.1),max(zr-.05,b+.06)),(xt,w-.1,max(zr-.05,b+.06))],.045,g(.38)); cano([(xt,-.1,max(zr-.05,b+.07)),(xt,0,max(zr-.05,b+.07)),(xt,.1,max(zr-.05,b+.07))],[.07,.115,.07],g(.44),8) # cardán, eje y diferencial
    caja(xt+.2,xt+.56,.1,y-.14,b+.035,zf+.01,g(.22),.05) # tanque
    e=g(.60,(1.04,.98,.90)); cano([(xf-.3,-.25,zf-.05),(xf-.75,-.24,zf-.05),(xt+.62,-.24,zf-.05),(xt+.4,-.3,zf-.05)],.03,e); cano([(xt+.44,-.3,zf-.055),(xt+.4,-.3,zf-.055),(xt+.02,-.3,zf-.055),(xt-.02,-.3,zf-.055)],[.03,.075,.075,.03],g(.55),8)
    cano([(xt-.02,-.3,zf-.05),(xt-.3,-.4,zf-.04),(I['x0']+.06,-.4,zf-.01)],.028,e)
    return np.array(P,float),np.array(N,float),np.array(C,float)
def monta(D,I): # resto del auto (P,N,C,pintura) -> con panza
    P,N,C,pi=D; a=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); L=np.linalg.norm(a,axis=1); nz=a[:,2]/np.maximum(L,1e-9); z=P[...,2]
    gr=(np.abs(nz)>.9)&(L/2>.25)&(z.max(1)<.55); zf=float(z[gr].mean(1).min()) if gr.any() else I['zs']-.06
    ba=(nz<-.55)&(z.max(1)<zf+.32)&(np.abs(P[...,1]).min(1)<I['yr'])&(L/2>.02)&~pi; C=C.copy(); C[ba]=np.maximum(C[ba],np.array([.25,.255,.27]))
    p,n,c=piezas(I,zf); c=c*np.clip(.86+.2*(-n[...,2:3])+.10*n[...,0:1],.6,1.15)
    return np.concatenate([P,p]),np.concatenate([N,n]),np.concatenate([C,np.clip(c,0,1)]),np.concatenate([pi,np.zeros(len(p),bool)]),zf,len(p)
