# lleva los recortes clave a todos los cuadros con flujo óptico (de los dos lados) → clip/a%04d.png (alfa)
import cv2,numpy as np,json,glob,os,sys
cv2.setNumThreads(4);K=sorted(int(f[6:10]) for f in glob.glob('clip/m*.webp'));F=json.load(open('clip/map.json'));n=max(F)+1
I=[cv2.imread(f'clip/f/{i+1:04d}.png') for i in range(n)];h,w=I[0].shape[:2];e=.5;G=[cv2.cvtColor(cv2.resize(x,None,fx=e,fy=e,interpolation=3),6) for x in I]
R={k:cv2.imread((f'clip/lim/m{k:04d}.webp' if os.path.exists(f'clip/lim/m{k:04d}.webp') else f'clip/m{k:04d}.webp'),-1)[...,3].astype(np.float32)/255 for k in K}
D=cv2.DISOpticalFlow_create(1);yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
def paso(A,i,j): # alfa en i → j, usando el flujo j→i
    f=D.calc(G[j],G[i],None);f=cv2.resize(f,(w,h))/e;return cv2.remap(A,xx+f[...,0],yy+f[...,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
ad={};at={}
for k0,k1 in zip(K,K[1:]+[None]):
    A=R[k0];ad[k0]=A
    for j in range(k0+1,(k1 if k1 is not None else n)):A=paso(A,j-1,j);ad[j]=A
for k0,k1 in zip([None]+K[:-1],K):
    A=R[k1]
    for j in range(k1-1,(k0 if k0 is not None else -1),-1):A=paso(A,j+1,j);at[j]=A
b=lambda x,r:cv2.blur(x,(2*r+1,2*r+1))
for i in range(n):
    if i in R:A=R[i]
    else:
        a=[k for k in K if k<i];d=[k for k in K if k>i]
        if a and d:u=(i-a[-1])/(d[0]-a[-1]);A=ad[i]*(1-u)+at[i]*u
        else:A=ad[i] if a else at[i]
        g=I[i].astype(np.float32).mean(2)/255;mi,mp=b(g,4),b(A,4);c=(b(g*A,4)-mi*mp)/(b(g*g,4)-mi*mi+4e-4);r=b(c,4)*g+b(mp-c*mi,4);A=np.where((A>.985)|(A<.015),A,r)
        A=((A-.12)/.76).clip(0,1)
    cv2.imwrite(f'clip/a{i:04d}.png',(A*255).astype(np.uint8))
print(n,K)
