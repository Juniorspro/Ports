# posiciones de los autos en vivo ("MOV PISA x,y …") contra el asfalto dibujado del mapa y las 12 esquinas agregadas
import re,sys,os; sys.argv[1]=os.path.abspath(sys.argv[1]); sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o10'); arch=sys.argv[1]
from mapa import *; E=2; A=np.load(S+'o17/asf.npy').copy(); px=lambda x,y:(int((x-X0)*E),int((Y1-y)*E))
for c,r,i,j in [(0,0,-1,-1),(0,14,-1,1),(1,6,-1,-1),(1,7,-1,1),(1,8,-1,-1),(1,9,-1,1),(3,4,-1,-1),(6,6,1,1),(6,7,1,-1),(6,8,1,1),(7,0,1,-1),(7,14,1,1)]:
    x,y=c*PX,r*PY; a,b=px(min(x,x+9*i),max(y,y+4.5*j)); d,e=px(max(x,x+9*i),min(y,y+4.5*j)); A[b:e+1,a:d+1]=1
L=[]
for l in open(arch,errors='ignore'):
    if 'MOV PISA' in l: L+=[tuple(map(float,q.split(','))) for q in re.findall(r'-?\d+\.\d,-?\d+\.\d',l)]
mal=[]
for x,y in L:
    a,b=px(x,y)
    if not (0<=b<A.shape[0] and 0<=a<A.shape[1] and A[max(b-1,0):b+2,max(a-1,0):a+2].any()): mal.append((x,y))
print('posiciones',len(L),'fuera del asfalto',len(mal),mal[:10])
