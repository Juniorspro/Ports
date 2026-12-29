"""tirac.py npz salida ancho cols az combo t(60fps)… : cuadros de un combo con el rival de palo a 3,2"""
import sys,math,os; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'ui4',S+'ui3']; os.chdir(S)
from tira import *; import importlib
nz,o,W,c,az,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),math.radians(float(sys.argv[5])),sys.argv[6]; Z=np.load(nz); C=importlib.import_module('combos4')
H1=lambda l:np.array([h*np.array([x**-.36,x,x**-.36]) if k>1 else h for k,(h,x) in enumerate(zip(H0,l))])
I3=np.tile(np.eye(3),(6,1,1)); I3=I3@np.diag([-1.,1,-1]); PE=np.array([(0,3,-3.2),(0,4.55,-3.2),(-1.5,3,-3.2),(1.5,3,-3.2),(-.5,1,-3.2),(.5,1,-3.2)],float)
fs=[float(a) for a in sys.argv[7:]] or sorted({x for g in C.GOLPES[n] for x in(g[0]-6,g[0]-2,g[0],g[0]+4)}); I=[]
for f in fs:
    i=min(int(round(f)),len(Z[f'{n}_0_R'])-1); H=int(W*.62); im=np.full((H,W,3),205,np.uint8); r=C.REC[n]; av=np.interp(f,[a for a,_ in r],[b for _,b in r])
    p=Z[f'{n}_0_p'][i]; c0=np.array([0,2.9,-1.7]); cam=Cam(c0+np.array([math.sin(az),.10,math.cos(az)])*13,c0,36,0)
    dib(im,cam,[(Z[f'{n}_0_R'][i],p,D.COL['P'],H1(Z[f'{n}_0_l'][i])),(I3,PE,[(190,190,190)]*6,H0)],True)
    k=[g for g in C.GOLPES[n] if g[0]==f]; cv2.putText(im,f'{n} {f:.0f}'+(' '+k[0][4] if k else ''),(5,16),0,.45,(30,30,200) if k else (40,40,40),1,cv2.LINE_AA); I.append(im)
while len(I)%c: I.append(np.zeros_like(I[0]))
cv2.imwrite(o,np.vstack([np.hstack(I[i:i+c]) for i in range(0,len(I),c)]),[1,86])
