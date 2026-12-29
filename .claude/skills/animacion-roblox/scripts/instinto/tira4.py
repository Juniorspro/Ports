"""tira4.py modulo npz salida cols ancho t1 t2 … (o a:b:paso) [lib=az] [cam=cam2] : tira de cuadros de cualquier coreografía"""
import sys,math,importlib; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'ui4',S+'ui3']; import os; os.chdir(S)
from tira import *; mo,nz,o,c,W=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); N=importlib.import_module(mo); Z=np.load(nz)
H1=lambda l:np.array([h*np.array([x**-.36,x,x**-.36]) if k>1 else h for k,(h,x) in enumerate(zip(H0,l))]); lib=None; CM='cam2'; TT=[]
for a in sys.argv[6:]:
    if a.startswith('lib='): lib=math.radians(float(a[4:]))
    elif a.startswith('cam='): CM=a[4:]
    elif ':' in a: x,y,s=map(float,a.split(':')); TT+=list(np.arange(x,y+1e-6,s))
    else: TT.append(float(a))
def en(t):
    L=[]
    for k in N.CU:
        for j,T in enumerate(N.CU[k]):
            if T.t0-1e-6<=t<T.t1: i=min(int(round((t-T.t0)*60)),len(Z[f'{k}_{j}_R'])-1); L.append((Z[f'{k}_{j}_R'][i],Z[f'{k}_{j}_p'][i],D.COL[k if k in 'PE' else 'N'],H1(Z[f'{k}_{j}_l'][i])))
    return L
I=[]; CA=importlib.import_module(CM) if lib is None else None
for t in TT:
    L=en(t); H=int(W*.5625); im=np.full((H,W,3),205,np.uint8)
    if lib is None: e,m_,f,r=CA.en(t); cam=Cam(e,m_,f,r)
    else: c0=np.mean([p[0] for _,p,_,_ in L] or [np.zeros(3)],0); sep=max([np.linalg.norm(p[0]-c0) for _,p,_,_ in L] or [0]); cam=Cam(c0+np.array([math.sin(lib),.12,math.cos(lib)])*(10+2.4*sep),c0,40,0)
    if L: dib(im,cam,L,True)
    cv2.putText(im,f'{t:.2f}',(5,16),0,.48,(30,30,200),1,cv2.LINE_AA); I.append(im)
while len(I)%c: I.append(np.zeros_like(I[0]))
cv2.imwrite(o,np.vstack([np.hstack(I[i:i+c]) for i in range(0,len(I),c)]),[1,86])
