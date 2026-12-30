import sys; sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o10')
from mapa import *; import cv2
E=2; I=cv2.imread(S+'o17/h_calles0.png'); A=np.load(S+'o17/asf.npy'); L=[]
N=sorted({(c,r) for c,r in V_}|{(c,r+1) for c,r in V_}|{(c,r) for c,r in H_}|{(c+1,r) for c,r in H_}); print(len(N))
for c,r in N:
    x,y=c*PX-6,r*PY-3; i,j=int((Y1-y)*E),int((x-X0)*E); w=I[i-48:i+48,j-64:j+64].copy(); w=cv2.resize(w,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_NEAREST); cv2.putText(w,f'{c},{r}',(4,14),0,.45,(0,0,255),1); L.append(cv2.copyMakeBorder(w,2,2,2,2,cv2.BORDER_CONSTANT,value=(255,255,255)))
while len(L)%8: L.append(np.zeros_like(L[0]))
cv2.imwrite(S+'o17/h_nudos.jpg',np.vstack([np.hstack(L[k:k+8]) for k in range(0,len(L),8)]))
vi={(c,r) for c,r in V_ if A[int((Y1-(r+.5)*PY)*E),int((c*PX-14-X0)*E)]}; print('avenidas viejas = celda oeste fija:',vi=={(c,r) for c,r in V_ if (c-1,r) in FIJAS},[k for k in V_ if ((k in vi)!=((k[0]-1,k[1]) in FIJAS))])
hi={(c,r) for c,r in H_ if A[int((Y1-(r*PY-7))*E),int(((c+.37)*PX-X0)*E)]}; print('calles viejas = celda sur fija:',[k for k in H_ if ((k in hi)!=((k[0],k[1]-1) in FIJAS))])
