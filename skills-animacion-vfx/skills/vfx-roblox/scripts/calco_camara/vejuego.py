import sys; from dibu import *; from scipy.spatial.transform import Rotation as S; Z=np.load('juego.npz')
def p6(l): q=np.array(l,float).reshape(-1,6); R=[];C=[]
def des(l):
    q=np.array(l,float).reshape(-1,6); C=q[:,:3]/1e3; v=q[:,3:]/1e4; w=np.sqrt(np.maximum(0,1-(v**2).sum(1))); return S.from_quat(np.c_[v,w]).as_matrix(),C
O=[]
k,ck,fov=(('I','CI',88),('G','CG',70))[sys.argv[2]=='g']; F=135/np.tan(np.radians(fov/2))
for f in [int(x) for x in sys.argv[3:]]:
    R,C=des(Z[k][f]); cR,c=des(Z[ck][f]); a=pinta(R,C,c[0],cR[0],F,W=600); b=pinta(R,C,np.array([8.,3.4,1.5]),mira(np.array([8.,3.4,1.5]),[0,2.4,-1]),F*1.2,W=600); cv2.putText(a,str(f),(4,20),0,.6,(0,0,255),1); O.append(np.vstack([a,b]))
cv2.imwrite(sys.argv[1],cv2.resize(np.vstack([np.hstack(O[i:i+5]) for i in range(0,len(O),5)]),None,fx=.64,fy=.64,interpolation=cv2.INTER_AREA),[1,88])
