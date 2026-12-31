# une.py base capa salida a b: palabras sobre el render, en luz lineal
import cv2,numpy as np,sys,os
B,C,O,a,b=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]);os.makedirs(O,exist_ok=True);cv2.setNumThreads(1)
x=np.arange(256)/255.;LI=np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4).astype(np.float32);sr=lambda v:np.where(v<=.0031308,v*12.92,1.055*np.maximum(v,1e-6)**(1/2.4)-.055)
for f in range(a,b):
    o=f'{O}/{f:05d}.jpg';c=f'{C}/{f:05d}.png';r=f'{B}/{f:05d}.jpg'
    if os.path.exists(o) or not os.path.exists(r):continue
    if not os.path.exists(c):os.link(r,o);continue
    m=cv2.imread(r);k=cv2.imread(c,-1)
    if k.shape[:2]!=m.shape[:2]:m=cv2.resize(m,k.shape[1::-1],interpolation=3)
    A=k[...,3:].astype(np.float32)/255;z=LI[m]*(1-A)+LI[k[...,:3]]*A;cv2.imwrite(o+'.t.jpg',np.clip(sr(z)*255+.5,0,255).astype(np.uint8),[1,97]);os.replace(o+'.t.jpg',o)
