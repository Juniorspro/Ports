"""python3 ver6.py escena az cuadros... -> tira de cuadros de la simulación R6"""
import sys,json,numpy as np; sys.path.insert(0,'../anim/cal'); from r6 import *; from PIL import Image,ImageDraw
from scipy.spatial.transform import Rotation as Ro
def eu(R): return Ro.from_matrix(R).as_euler('YXZ')
def param(P,R):
    p=np.zeros(36); p[:3]=P[0]; p[3:6]=eu(R[0])
    for k in range(1,6): p[6+(k-1)*3:9+(k-1)*3]=eu(R[k]); p[21+(k-1)*3:24+(k-1)*3]=P[k]-PIV[k]-R[k]@CEN[k]
    return p
def cam(F,az,el=.18,dist=12,W=110,H=120,esc=2):
    c=[np.array(z) for z in F['c']]; P=np.array([z[:3] for z in c]); R=np.array([z[3:].reshape(3,3) for z in c]); o=[0,1,3,2,5,4]; P,R=P[o],R[o]; ce=np.array(F['p'])+[0,3,0]; Q=Ro.from_euler('y',az)*Ro.from_euler('x',-el); C=Q.as_matrix(); eye=ce+C@[0,0,dist]
    P=(P-eye)@C; R=np.einsum('ba,nbc->nac',C,R); T=R[0]; rP=np.concatenate([P[:1],(P[1:]-P[0])@T]); rR=np.stack([T]+[T.T@R[k] for k in range(1,6)]); D=rayos(W,H,0,0,1,W*1.35,W/2,H/2,0); im,ID=pinta(param(rP,rR),D,W,H)
    yy=(D@C.T); t=(F['p'][1]-eye[1])/yy[:,1]; g=eye+yy*t[:,None]; k=((np.floor(g[:,0]/2)+np.floor(g[:,2]/2))%2==0)&(t>0); f=np.where(t[:,None]>0,np.where(k[:,None],.34,.26),.55)*np.array([.8,.9,1.]); im=np.where((ID>=0)[...,None],im*.9+.08,f.reshape(H,W,3)); return Image.fromarray((im.clip(0,1)*255).astype('uint8')).resize((W*esc,H*esc))
if __name__=='__main__':
    S=json.load(open('sal6.json')); L=[]
    for a in sys.argv[2:]:
        n,az,i0,pa,cu=a.split(':'); f=[cam(S[n][min(int(i0)+int(pa)*j,len(S[n])-1)],float(az)) for j in range(int(cu))]; w,h=f[0].size; o=Image.new('RGB',(w*len(f),h)); [o.paste(q,(j*w,0)) for j,q in enumerate(f)]; ImageDraw.Draw(o).text((4,4),a,fill='white'); L.append(o)
    O=Image.new('RGB',(max(q.width for q in L),sum(q.height for q in L))); y=0
    for q in L: O.paste(q,(0,y)); y+=q.height
    O.save(sys.argv[1],quality=88)
