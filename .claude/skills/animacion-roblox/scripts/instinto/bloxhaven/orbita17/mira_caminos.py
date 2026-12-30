import sys; sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o10')
from mapa import *; import cv2; from collections import Counter
E=2; A=np.load(S+'o17/asf.npy').copy(); I=cv2.imread(S+'o17/h_calles0.png')
px=lambda x,y:(int((x-X0)*E),int((Y1-y)*E))
for c,r,i,j in [(0,0,-1,-1),(0,14,-1,1),(1,6,-1,-1),(1,7,-1,1),(1,8,-1,-1),(1,9,-1,1),(3,4,-1,-1),(6,6,1,1),(6,7,1,-1),(6,8,1,1),(7,0,1,-1),(7,14,1,1)]:
    x,y=c*PX,r*PY; a,b=px(min(x,x+9*i),max(y,y+4.5*j)); d,e=px(max(x,x+9*i),min(y,y+4.5*j)); A[b:e+1,a:d+1]=1; I[b:e+1,a:d+1]=(90,60,60)
mal=Counter(); n=Counter()
for l in open(S+'o17/caminos.tsv'):
    k,*v=l.rstrip('\n').split('\t'); v=[float(q) for q in v]; n[k]+=1
    for t in range(3):
        a,b=px(v[2*t],v[2*t+1])
        if not A[max(b-1,0):b+2,max(a-1,0):a+2].any(): mal[k]+=1; cv2.circle(I,(a,b),2,(0,0,255),-1)
        elif t==0: cv2.circle(I,(a,b),1,(255,120,40),-1)
print('fuera de asfalto:',sum(mal.values()),'puntos en',len(mal),'recorridos de',len(n)); print(mal.most_common(25))
cv2.imwrite(S+'o17/h_caminos.png',I)
