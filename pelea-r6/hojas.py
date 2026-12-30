"""hojas.py carpeta salida ancho columnas filas [desde hasta paso] : junta los cuadros rendidos en hojas de contacto para mirarlos."""
import sys,glob,os,cv2,numpy as np
sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.path.join(os.path.dirname(os.path.abspath(__file__)),'motor')]
import toma
d,o,w,c,r=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]); k=list(map(int,sys.argv[6:9])) or [0,9999,1]; os.makedirs(o,exist_ok=True)
F=[f for f in sorted(glob.glob(d+'/????.png')) if k[0]<=int(f[-8:-4])<=k[1] and (int(f[-8:-4])-k[0])%k[2]==0]; h=w*9//16
for i in range(0,len(F),c*r):
    T=[]
    for f in F[i:i+c*r]:
        im=cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_AREA); v=int(f[-8:-4]); [cv2.putText(im,f'{v} c{toma.T[v]:.1f}',(5,17),0,.45,q,g,cv2.LINE_AA) for q,g in(((0,0,0),3),((255,255,255),1))]; T.append(im)
    while len(T)%c: T.append(np.zeros((h,w,3),np.uint8))
    cv2.imwrite(f'{o}/h{k[0]}_{i//(c*r):02d}.jpg',np.vstack([np.hstack(T[j:j+c]) for j in range(0,len(T),c)]),[1,90])
print(len(F),'cuadros')
