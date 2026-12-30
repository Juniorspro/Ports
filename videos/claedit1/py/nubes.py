# nubes: alfa por falta de azul (cielo) y color blanqueado
import numpy as np,cv2
def n(o,s,rec,lo,hi,W=1500,g=1.0):
    m=cv2.imread(f'orig/{o}.jpg').astype(np.float32)/255;h,w=m.shape[:2];x0,y0,x1,y1=[int(a*b) for a,b in zip(rec,(w,h,w,h))];m=m[y0:y1,x0:x1];k=W/m.shape[1];m=cv2.resize(m,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
    B,G,R=m[...,0],m[...,1],m[...,2];r=R/np.maximum(B,.02);a=np.clip((r-lo)/(hi-lo),0,1);a=a*a*(3-2*a)
    H,Wd=a.shape;y,x=np.mgrid[0:H,0:Wd];e=np.minimum.reduce([x/(.10*Wd),(Wd-x)/(.10*Wd),y/(.10*H),(H-y)/(.14*H)]).clip(0,1);a*=e*e*(3-2*e)
    L=(.2*B+.3*G+.5*R);p=np.percentile(L[a>.6],[3,99]);L=((L-p[0])/(p[1]-p[0])).clip(0,1);L=.52+.48*L**g;c=np.dstack([np.clip(L*1.0+.03,0,1),L,L*.985])
    cv2.imwrite(f'tex/{s}.png',(np.dstack([c,a])*255).round().astype(np.uint8));print(s,H,Wd)
import os;os.makedirs('tex',exist_ok=True)
n('nub1','n1',(0,.18,1,1),.42,.86);n('nub6','n2',(0,.15,1,1),.40,.8);n('nub3','n3',(0,.28,1,1),.62,.95,1100);n('nub4','n4',(.08,.1,1,.98),.42,.85);n('nub5','n5',(0,0,1,1),.42,.85);n('nub2','n6',(.05,.2,1,1),.72,1.05)
