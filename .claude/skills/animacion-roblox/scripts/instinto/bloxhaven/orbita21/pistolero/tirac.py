import sys,math; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+'pist',S+'ui4',S+'ui3']; import os; os.chdir(S)
from tira import *; import combos_p as N; Z=np.load('pist/c.npz')
H1=lambda l:np.array([h*np.array([x**-.36,x,x**-.36]) if k>1 else h for k,(h,x) in enumerate(zip(H0,l))]); I=[]; W=230; H=190
for n in sys.argv[2:]:
    G=[g[0] for g in N.GOLPES[n]]; F=[]
    for f in G: F+=[max(0,f-7),f]+([f+3] if len(G)<4 else [])
    F+=[min(G[-1]+7,len(Z[n+'_0_p'])-1),min(G[-1]+18,len(Z[n+'_0_p'])-1)]
    F=(F+[F[-1]]*12)[:12]
    for f in F:
        im=np.full((H,W,3),205,np.uint8); p=Z[f'{n}_0_p'][f]; c0=np.array([0,2.9,-1.6]); a=math.radians(62); cam=Cam(c0+np.array([math.sin(a),.14,math.cos(a)])*13,c0,38,0)
        R=Z[f'{n}_0_R'][f]; B=R[2]; M=p[2]+B@np.array([0,-1.05,0]); ca=[(80,80,80)]*6
        gR=np.stack([B,B,R[1],R[1],B,B]); gp=np.stack([M+B@np.array([0,-.55,-.05]),M+B@np.array([0,.05,.30]),p[1]+R[1]@np.array([0,.62,0]),p[1]+R[1]@np.array([0,.95,0]),M,M]); gH=np.array([[.09,.6,.09],[.09,.16,.32],[1.25,.05,1.4],[.62,.3,.7],[.08,.08,.08],[.08,.08,.08]])
        dib(im,cam,[(R,p,D.COL['P'],H1(Z[f'{n}_0_l'][f])),(gR,gp,[(70,70,75),(40,70,120),(60,90,150),(60,90,150),(70,70,75),(70,70,75)],gH)],True); cv2.putText(im,f'{n} {f}',(5,15),0,.45,(30,30,200) if f in G else (90,90,90),1,cv2.LINE_AA); I.append(im)
cv2.imwrite(sys.argv[1],np.vstack([np.hstack(I[i:i+12]) for i in range(0,len(I),12)])[:, :],[1,84])
