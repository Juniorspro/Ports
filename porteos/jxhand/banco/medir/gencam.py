import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from gen import *
def Re(y,p,r):
    cy,sy,cp,sp,cr,sr=np.cos(y),np.sin(y),np.cos(p),np.sin(p),np.cos(r),np.sin(r)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]])@np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]])
K=np.array([[480,0,240],[0,480,320],[0,0,1.]])
for n,c0,base in [('mediapipe-assets_fist',(330,330),.85),('mediapipe-assets_victory',(290,330),.85),('mediapipe-assets_pointing_up',(260,300),.85),('mediapipe-assets_thumb_up',(290,310),.85)]:
    im=foto(n); k='thumb' if 'thumb' in n else n.split('_')[-1]; A=np.array([[base,0,240-base*c0[0]],[0,base,320-base*c0[1]],[0,0,1]])
    for v in (1,3,6):
        f=lambda t:(lambda m:Re(.24*np.sin(m*v*.55*2.0),.22*np.sin(m*v*.55*1.6+.5)-.22*np.sin(.5),.4*np.sin(m*v*.55*1.3)))(max(0,t-1.0)); cs=[];ve=[]
        for q in range(120):
            t=q/30; ac=0
            for d in np.linspace(-1/120,1/120,7): ac=ac+cv2.warpPerspective(im,K@f(t+d)@np.linalg.inv(K)@A,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101).astype(np.float32)
            cs.append(ruido(ac/7)); ve.append(f(t).ravel().tolist())
        guarda(f'cam_{k}_v{v}',cs,dict(fotos=[n],M=ve))
