import sys; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'pist',S+'ui4',S+'ui3']; import os; os.chdir(S)
from tira import *; import importlib; M=sys.argv.pop(1); N=importlib.import_module('pist_'+M); CA=importlib.import_module('cam_p'+M); Z=np.load(f'pist/{M}.npz'); H1=lambda l:np.array([h*np.array([x**-.36,x,x**-.36]) if k>1 else h for k,(h,x) in enumerate(zip(H0,l))]); I=[]
CO={'P':D.COL['P'],'E':D.COL.get('E',D.COL['P'])}
ts=[float(x) for x in sys.argv[2].split(',')]; n=int(sys.argv[3]) if len(sys.argv)>3 else 7
for t in ts:
    im=np.full((180,320,3),205,np.uint8); e,mi,f,r=CA.en(t); cam=Cam(e,mi,f,r); L=[]
    for q in [k for k in 'PE' if k in N.CU]:
        for j,T in enumerate(N.CU[q]):
            if T.t0<=t<T.t1: i=min(len(Z[f'{q}_{j}_p'])-1,int(round((t-T.t0)*60))); p=Z[f'{q}_{j}_p'][i].copy(); p[:,1]+=getattr(T,'sube',0); L.append((Z[f'{q}_{j}_R'][i],p,CO[q],H1(Z[f'{q}_{j}_l'][i])))
    if L: dib(im,cam,L,True)
    cv2.putText(im,f'{t:.2f}',(5,15),0,.45,(30,30,200),1,cv2.LINE_AA); I.append(im)
while len(I)%n: I.append(I[0]*0)
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(I[i:i+n]) for i in range(0,len(I),n)]),[1,86])
