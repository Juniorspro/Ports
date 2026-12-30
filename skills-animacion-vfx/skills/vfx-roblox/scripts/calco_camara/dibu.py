"""dibuja las 6 cajas (mundo) desde una cámara cualquiera, con piso de losas y cielo"""
import numpy as np,cv2
from nucleo import TA
CO=[(56,52,60),(214,206,200),(206,200,196),(222,190,150),(206,200,196),(222,190,150)]
CA=[((0,1),1,2),((1,2),2,0),((2,0),0,1)]
def caras(R,C):
    L=[]
    for i in range(6):
        for e in range(3):
            for s in(-1,1):
                a,b=(e+1)%3,(e+2)%3; P=np.zeros((4,3)); P[:,e]=s; P[:,a]=[-1,1,1,-1]; P[:,b]=[-1,-1,1,1]; n=R[i][:,e]*s; L.append(((P*TA[i])@R[i].T+C[i],n,i))
    return L
def pinta(R,C,c,A,F,W=478,H=270,fondo=None,sol=(-.0,.68,-.72),linea=None):
    im=np.zeros((H,W,3),np.uint8) if fondo is None else fondo.copy()
    if fondo is None:
        y,x=np.mgrid[0:H,0:W]; d=np.stack([(x-W/2)/F,-(y-H/2)/F,-np.ones((H,W))],-1)@A.T; t=np.where(d[...,1]<-1e-3,-c[1]/np.minimum(d[...,1],-1e-3),0); px=c[0]+d[...,0]*t; pz=c[2]+d[...,2]*t; g=(np.floor(px/4)+np.floor(pz/4))%2; f=np.exp(-t/60)[...,None]; pi=np.where(g[...,None]>0,[120,116,118],[104,100,104]); im=np.where((d[...,1]<-1e-3)[...,None],pi*f+np.array([176,150,130])*(1-f),[220,150,70]).astype(np.uint8)
    s=np.array(sol)/np.linalg.norm(sol); Q=[]
    for P,n,i in caras(R,C):
        if (P.mean(0)-c)@n>=0: continue
        q=(P-c)@A; 
        # recorte cercano
        O=[]
        for k in range(4):
            a,b=q[k],q[(k+1)%4]; ia,ib=-a[2]>.1,-b[2]>.1
            if ia: O.append(a)
            if ia!=ib: t=(-.1-a[2])/(b[2]-a[2]); O.append(a+t*(b-a))
        if len(O)<3: continue
        O=np.array(O); uv=np.stack([W/2-F*O[:,0]/O[:,2],H/2+F*O[:,1]/O[:,2]],1); Q.append((np.linalg.norm(P.mean(0)-c),np.clip(uv,-5000,5000),n,i))
    for d,uv,n,i in sorted(Q,key=lambda t:-t[0]):
        l=.55+.45*max(0,n@s)+.12*n[1]; 
        if linea is None: cv2.fillConvexPoly(im,(uv*16).astype(np.int32),tuple(float(min(255,v*l)) for v in CO[i]),cv2.LINE_AA,4)
        cv2.polylines(im,[(uv*16).astype(np.int32)],True,(60,60,235) if linea else tuple(float(v*l*.8) for v in CO[i]),1,cv2.LINE_AA,4)
    return im
def mira(c,o):
    f=np.array(o,float)-c; f/=np.linalg.norm(f); r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); return np.stack([r,np.cross(r,f),-f],1)
