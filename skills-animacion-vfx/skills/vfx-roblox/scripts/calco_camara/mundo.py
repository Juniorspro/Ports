"""arma el movimiento en el mundo: cámara (posición, cabeceo, rolido, giro, FOV 88) + 6 cajas; piso y=0"""
from losas import *; from juntar import *; from esq import partes; from nucleo import TA; from scipy.interpolate import PchipInterpolator as PI_
F=135/np.tan(np.radians(44))
PS={1:-8,78:-8,79:-7.4,80:-6.2,81:-5.6,82:-3,83:-1.5,84:2,85:7,86:14.5,87:17.5,88:22.5,89:26.8,90:29.5,91:36.7,92:41.9,94:53,96:68,98:103,100:126,102:146,103:151,104:157,106:176,108:199,109:207,112:221.5,114:224,116:226,120:228.5,124:230.5,129:231.5,145:231.5}
psi=PI_(list(PS),list(PS.values()))
def Ry(a): a=np.radians(a); c,s=np.cos(a),np.sin(a); return np.array([[c,0,-s],[0,1,0],[s,0,c]]) # giro a la derecha a grados
def nivel(f): return Ry(float(psi(f)))@ejes(HZ[f-1],F)
def rel(f):
    A=nivel(f); q=pose(f); R,C=partes(q); return [A@r for r in R],[A@c for c in C]
def bajo(R,C,i): return min((R[i]@(np.array([sx,sy,sz])*TA[i])+C[i])[1] for sx in(-1,1) for sy in(-1,1) for sz in(-1,1))
def pie(R,C,i): return R[i]@np.array([0,-1.,0])+C[i]
if __name__=='__main__':
    for f in KS:
        R,C=rel(f); fr=-R[0][:,2]; print(f,'frente',round(float(np.degrees(np.arctan2(fr[0],-fr[2]))%360)),'cam alto pies %.2f %.2f'%(-bajo(R,C,4),-bajo(R,C,5)),'| torso',C[0].round(1),'| pieI',pie(R,C,4).round(1),'pieD',pie(R,C,5).round(1),'| manoI',(pie(R,C,2)-C[0]).round(1),'manoD',(pie(R,C,3)-C[0]).round(1))
