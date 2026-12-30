# cuadros faltantes, negros, congelados y cortes contra el pulso
import cv2,numpy as np,glob,os,sys
from concurrent.futures import ThreadPoolExecutor as E
N=int(sys.argv[1]) if len(sys.argv)>1 else 1056;f=[i for i in range(N) if not os.path.exists(f'f24/{i:05d}.jpg')];print('faltan',f[:10],len(f))
cv2.setNumThreads(1)
def g(i):
    m=cv2.imread(f'f24/{i:05d}.jpg',cv2.IMREAD_REDUCED_COLOR_8);return cv2.resize(m,(54,96),interpolation=cv2.INTER_AREA).astype(np.float32) if m is not None else np.zeros((96,54,3),np.float32)
with E(3) as e:A=np.stack(list(e.map(g,range(N))))
np.save('fin.npy',A);L=A.mean((1,2,3));D=np.abs(np.diff(A,axis=0)).mean((1,2,3))
def tr(m,k):
    o=[];s=None
    for i,v in enumerate(list(m)+[False]):
        if v and s is None:s=i
        if not v and s is not None:
            if i-s>=k:o.append((round(s/24,2),i-s))
            s=None
    return o
print('negros',tr(L<6,3));print('quietos',tr(D<.35,4))
c=[i+1 for i in range(1,len(D)-1) if D[i]>22 and D[i]>=D[i-1] and D[i]>=D[i+1]];print('cortes',len(c),[round(i/24,2) for i in c])
