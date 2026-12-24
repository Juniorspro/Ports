"""hoja_v.py : hoja de cuadros rápida, una fila por animación (la usa movidas.py hoja …)"""
import os,sys; A=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[os.path.dirname(A),A]
import numpy as np,cv2,golpes as G
def hoja(D,ns,sal,k=8,w=150,h=165,cam=((-7.6,-5.2,3.2),(0,-.3,2.4),44)):
    F=[]
    for n in ns:
        W=D[n][0] if isinstance(D[n],tuple) else D[n]; r=[]
        for f in np.linspace(0,len(W)-1,k).astype(int):
            im=np.full((h,w,3),44,np.uint8); c=W[f][0][:3]; o=np.array((c[0],c[1],0)); G.pinta(im,[(W[f],None)],np.array(cam[0])+o,np.array(cam[1])+o+np.array((0,0,min(0,c[2]-2.4))),cam[2]); cv2.putText(im,f'{n} {f}' if not r else str(f),(4,12),0,.36,(240,240,240),1,cv2.LINE_AA); r.append(im)
        F.append(np.hstack(r))
    cv2.imwrite(sal,np.vstack(F),[1,86])
