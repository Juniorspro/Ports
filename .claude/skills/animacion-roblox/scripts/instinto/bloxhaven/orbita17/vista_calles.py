import sys; sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/o10')
from mapa import *; import cv2; from llena import lee
E=2; W,HH=int((X1-X0)*E),int((Y1-Y0)*E); I=np.full((HH,W,3),(70,140,60),np.uint8)
NT={18:'centro_5',19:'civica_3',22:'comercial_3',23:'comercial_5',47:'plaza_3'}
CO={G['asfalto']:(60,60,60),G['vereda']:(190,190,190),G['pasto']:(70,140,60)}; CO2={**CO,G['pasto']:(60,120,110)}
R=pickle.load(open(S+'o10/mapa_.pkl','rb'))['R']; A=np.zeros((HH,W),np.uint8)
def pinta(k,P,co):
    c,r=k
    L=[]
    for b in P:
        g,D,_=lee(b)
        if g not in co: continue
        for q,t in zip(D['Q'],D['t']):
            if q[:,2].max()<.6 and q[:,2].min()>-.6: L.append((float(q[:,2].mean()),g,q[:3] if t else q))
    for z,g,q in sorted(L,key=lambda v:v[0]):
        p=np.round(np.stack([(q[:,0]+c*PX+9-X0)*E,(Y1-q[:,1]-r*PY-4.5)*E],-1)).astype(np.int32); cv2.fillConvexPoly(I,p,co[g]); cv2.fillConvexPoly(A,p,int(g==G['asfalto']))
for k,v in R.items(): pinta(k,v['P'],CO)
for k,n in FIJAS.items(): n=NT[n] if isinstance(n,int) else n; pinta(k,pickle.load(open(f'out/tplf/{n}.pkl','rb'))['P'],CO2)
np.save(S+'o17/asf.npy',A); cv2.imwrite(S+'o17/h_calles0.png',I[...,::-1])
# carriles que usan hoy los autos
AV=V_|{(x,r) for x in(3,4) for r in range(5,10)}; J=I.copy(); mal=[]
esq=lambda c,r:np.array([c*PX-6.,r*PY-3.])
for av,Z in((1,AV),(0,H_)):
    for (c,r) in Z:
        for sg in(1,-1):
            a,b=(c,r),((c,r+1) if av else (c+1,r)); 
            if sg<0: a,b=b,a
            d=np.array([b[0]-a[0],b[1]-a[1]],float); de=np.array([d[1],-d[0]]); of,mg=(9.6,10.5) if av else (4.25,18)
            p,q=esq(*a)+de*of+d*mg,esq(*b)+de*of-d*mg; n=0; m=0
            for u in np.linspace(0,1,60):
                x,y=p+(q-p)*u; i,j=int((Y1-y)*E),int((x-X0)*E); n+=1; m+=not A[i,j]
            if m: mal.append((('A' if av else 'C'),c,r,sg,round(m/n,2)))
            f=lambda v:(int((v[0]-X0)*E),int((Y1-v[1])*E)); cv2.line(J,f(p),f(q),(230,40,40) if m else (40,90,240),4)
print(len(mal),mal[:12]); cv2.imwrite(S+'o17/h_calles1.png',cv2.resize(J,None,fx=.36,fy=.36,interpolation=cv2.INTER_AREA)[...,::-1])
