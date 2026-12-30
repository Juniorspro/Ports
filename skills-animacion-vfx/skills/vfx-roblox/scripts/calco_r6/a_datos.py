import numpy as np,cv2,os; from PIL import Image
P=5; X0,Y0,W,H=25,330,106,86
def lee(i): return np.asarray(Image.open(f'../a/{i:03d}.png').convert('RGB'),np.float32)[Y0:Y0+H*P,X0:X0+W*P]/255
if not os.path.exists('fondo.npy'): np.save('fondo.npy',np.median(np.stack([lee(i) for i in range(2,240,3)]),0))
BG=np.load('fondo.npy')
def cuadro(i):
    c=lee(i); r,g,b=c[...,0],c[...,1],c[...,2]; lila=(r-g>.03)&(r>.27)&(b-g>.03); dif=np.abs(c-BG).max(-1)>.14; m=(lila|(dif&(r>.5)&(b>.6)&(b-r<.22))).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((9,9))); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9)))
    n,L,S,_=cv2.connectedComponentsWithStats(m); 
    for k in range(1,n):
        if S[k,4]<1500: m[L==k]=0
    m=m.astype(np.float32); w1=np.maximum(m,1e-3)[...,None]; q=lambda a:a.reshape(H,P,W,P,-1).mean((1,3)); return (q(c*w1)/q(w1)).reshape(-1,3).astype(float),q(m[...,None])[...,0].ravel().astype(float)
