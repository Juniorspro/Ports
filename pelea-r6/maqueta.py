"""maqueta.py [desde hasta paso | mide] : hoja de cuadros sin Blender, para revisar el movimiento antes de gastar en render."""
import sys,os,math,numpy as np,cv2,pickle
from concurrent.futures import ProcessPoolExecutor as PP
import coreografia as C
from puntos import resuelve
SAL=os.environ.get('SAL','maqueta')
def uno(n): return n,resuelve(C.CU[n],fino=True)
def giro_suave(R,tope=13,fijos=()): # el bloque nunca se da vuelta en un cuadro (a 240 por segundo): el salto se reparte por el camino corto
    from scipy.spatial.transform import Rotation as RO, Slerp
    for k in range(2,6):
        for _ in range(3):
            g=np.degrees(np.arccos(np.clip(np.einsum('ni,ni->n',R[1:,k,:,1],R[:-1,k,:,1]),-1,1))); fl=np.nonzero(g>tope)[0]
            for j in fl:
                a,b=max([0,j-14]+[f for f in fijos if f<=j]),min([len(R)-1,j+15]+[f for f in fijos if f>j]); u=np.linspace(0,1,b-a+1); u=u*u*(3-2*u)*.6+u*.4; R[a:b+1,k]=Slerp([0,1],RO.from_matrix(R[[a,b],k]))(u).as_matrix()
    return R
def todo():
    with PP(2) as e: Q=dict(e.map(uno,'AB'))
    for n,(R,p,l) in Q.items():
        P0=[p[:,k]+R[:,k,:,1]*l[:,k,None] for k in range(6)]; Q[n]=(giro_suave(R,fijos=[int(round(f*4)) for f,a,_,_ in C.CONT if a==n]),p,l)
    return Q
def punta(q,k,j): R,p,l=q; return p[j,k]-R[j,k,:,1]*l[j,k]
MI=dict(d=2,i=3,D=4,I=5)
def mide(Q):
    for f,n,c,o in C.CONT: print(f'contacto {f:>4} {n} {c}: a {np.linalg.norm(punta(Q[n],MI[c],int(round(f*4)))-np.array(o)):.3f}')
    for n,(R,p,l) in Q.items():
        r=R[::4]; g=np.degrees(np.arccos(np.clip(np.einsum('nki,nki->nk',r[1:,2:,:,1],r[:-1,2:,:,1]),-1,1)))
        for k in range(4): print(n,['bD','bI','pD','pI'][k],'giro/cuadro>52:',[(int(i),int(g[i,k])) for i in np.nonzero(g[:,k]>52)[0]])
        for k in(4,5):
            q=np.array([punta(Q[n],k,j) for j in range(0,len(p),4)]); s=(q[1:,1]<.1)&(q[:-1,1]<.1); d=np.linalg.norm(np.diff(q[:,[0,2]],axis=0),axis=1)*s; print(n,'pie',k,'patina>.12:',[(int(i),round(float(d[i]),2)) for i in np.nonzero(d>.12)[0]])
    d=np.linalg.norm(Q['A'][1][::4,0]-Q['B'][1][::4,0],axis=1); print('distancia minima de torsos',round(float(d.min()),2),'cuadro',int(d.argmin()))
if __name__=='__main__':
    import horno
    os.makedirs(SAL,exist_ok=True); Q=todo(); mide(Q); W,H,col=384,270,5
    import toma; W,H,col=480,270,4
    for arg in sys.argv[1:]:                                            # desde-hasta-paso en cuadros de la coreografia, con la camara final
        a,b,s=map(float,arg.split('-')); T=[]; V=range(toma.video(a),toma.video(b)+1,int(s))
        for v in V:
            f=toma.T[v]; j=min(int(round(f*4)),len(Q['A'][0])-1); C2=[tuple(x[j] for x in Q[n]) for n in 'AB']; o,M,fo=toma.camara(v); im=np.full((H,W,3),(200,194,188),np.uint8); cam=horno.Cam(o,o-M[:,2],fo); cam.x,cam.y,cam.z=M.T
            for g in range(-16,17,2):
                for u,w in(((-10,0,g),(10,0,g)),((g*.6,0,-16),(g*.6,0,16))):
                    P=np.linspace(u,w,24).astype(float); q,z=cam.pr(P,W,H)
                    for i in range(23):
                        if z[i]>.4 and z[i+1]>.4: cv2.line(im,tuple(int(t) for t in np.clip(q[i],-9e3,9e3)),tuple(int(t) for t in np.clip(q[i+1],-9e3,9e3)),(178,172,166),1,cv2.LINE_AA)
            horno.pinta(im,cam,C2); cv2.putText(im,f'{f:.1f} t{toma.toma(v)}',(6,20),0,.55,(20,20,20),1,cv2.LINE_AA); T.append(im)
        while len(T)%col: T.append(np.full((H,W,3),40,np.uint8))
        cv2.imwrite(f'{SAL}/{arg}.jpg',np.vstack([np.hstack(T[i:i+col]) for i in range(0,len(T),col)]),[1,88])
