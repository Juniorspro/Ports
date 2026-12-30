"""junta las poses clave y da la pose (cámara) de cualquier cuadro 1..144"""
import numpy as np,os; from scipy.spatial.transform import Rotation as S
E8=[1,20,46,52,58,66,72,79,81,83,94,96,98,100,102,103,104,106,108,109,112,120,136,138,140,144]; R8=[86,87,88,89,90,91,92,134]
KQ={f:np.load('e88/%03d.npy'%f) for f in E8}; KQ.update({f:np.load('r88/%03d.npy'%f) for f in R8})
IG={97:96,135:134,137:136,139:138,141:140,142:140,143:144}; KS=sorted(KQ)
def mezcla(a,b,t):
    q=(1-t)*a+t*b
    for i in [0]+[6+6*k for k in range(5)]: A=S.from_rotvec(a[i:i+3]); B=S.from_rotvec(b[i:i+3]); q[i:i+3]=(A*S.from_rotvec((A.inv()*B).as_rotvec()*t)).as_rotvec()
    return q
def pose(f):
    f=IG.get(f,f)
    if f in KQ: return KQ[f].copy()
    a=max(k for k in KS if k<f); b=min(k for k in KS if k>f); return mezcla(KQ[a],KQ[b],(f-a)/(b-a))
