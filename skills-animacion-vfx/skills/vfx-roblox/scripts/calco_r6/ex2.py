"""escribe Paso6D.luau: 3 animaciones, 30 cuadros, 6 piezas (posición + cuaternión)"""
import numpy as np; from scipy.spatial.transform import Rotation as Ro
z=np.load('tres.npz'); N=30; CAB={'camina':(0,-2,1.),'corre':(.18,-16,.6),'pica':(.15,-14,.6)}; ORD=[0,1,3,2,5,4]; o=['-- PASO6D: caminata, corrida y sprint calcados cuadro por cuadro de los videos de referencia. 30 cuadros · 6 piezas: x y z (milésimas de stud) y giro','return {']
for n,(ky,inc,_) in CAB.items():
    P,R,alt=z[n+'P'].copy(),z[n+'R'].copy(),float(z[n+'a']); P[:,0]-=P[:,0].mean(0); T=Ro.from_matrix(R[:,0]).as_euler('YXZ')
    for i in range(120): # la cabeza mira adelante: acompaña apenas el giro del torso
        Hw=Ro.from_euler('YXZ',[T[i,0]*ky,np.radians(inc)+(T[i,1]-T[:,1].mean())*.4,T[i,2]*ky]).as_matrix(); L=R[i,0].T@Hw; P[i,1]=np.array([0,1.,0])+L@np.array([0,.5,0])*1.0; R[i,1]=L
    L=[]
    for i in range(0,120,4):
        for k in ORD:
            p=P[i,k]+([0,alt,0] if k==0 else [0,0,0]); q=Ro.from_matrix(R[i,k]).as_quat(); q=q*np.sign(q[3] or 1); L+=[int(round(v*1000)) for v in p]+[int(round(v*10000)) for v in q[:3]]
    o.append('\t%s = { %s },'%(n,', '.join(map(str,L))))
o.append('}'); open('../../mov/src/Paso6D.luau','w').write('\n'.join(o)); print(sum(map(len,o))//1024,'KB')
