from mundo import *; from scipy.optimize import least_squares; from scipy.ndimage import gaussian_filter1d as gf; from scipy.spatial.transform import Rotation as S, Slerp
V8=np.array([[sx,sy,sz] for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)],float); XZ=np.array([1,0,1.])
KW=[f for f in KS if f not in(134,87,94)]; K={}
for f in KW:
    R,C=rel(f); K[f]=[np.array(R),np.array(C)]
# 108: pierna izquierda tapada -> entre 106 y 109 (respecto del torso)
def loc(f,i): R,C=K[f]; return R[0].T@R[i],R[0].T@(C[i]-C[0])
a,b=loc(106,4),loc(109,4); t=2/3; Rm=Slerp([0,1],S.from_matrix([a[0],b[0]]))(t).as_matrix(); K[108][0][4]=K[108][0][0]@Rm; K[108][1][4]=K[108][0][0]@((1-t)*a[1]+t*b[1])+K[108][1][0]
CAMK={}
def apoya(f,ref): # ref = xz en el mundo donde queda el punto de anclaje; devuelve posición de cámara
    R,C=K[f]; y=min(bajo(R,C,4),bajo(R,C,5)); a_=(pie(R,C,4)+pie(R,C,5))/2 if ref[0]=='pies' else C[0]; d=np.array([ref[1][0]-a_[0],-y,ref[1][1]-a_[2]]); K[f][1]=C+d; CAMK[f]=d
for f in KW:
    if f<=92: apoya(f,('pies',(0,0)))
T92=K[92][1][0][[0,2]]; W=np.array([np.sin(np.radians(207)),-np.cos(np.radians(207))]); av=PI_([92,96,103,111,130],[0,.1,.9,1.6,1.7])
for f in KW:
    if 92<f<=120: apoya(f,('torso',T92+W*float(av(f))))
# 124..134: cuerpo quieto (pose 120); la cámara sale de ajustar esa pose a la calcada
def proy(P,A,c): d=(P-c)@A; return np.stack([-d[:,0]/d[:,2],-d[:,1]/d[:,2]],1)*np.array([F,F])
def cam_de(f,Rw,Cw,c0,ps0=None):
    q=np.load('r88/%03d.npy'%f); R,C=partes(q); B=np.concatenate([(V8*TA[i])@R[i].T+C[i] for i in(0,3,5)]); z=np.stack([-B[:,0]/B[:,2],-B[:,1]/B[:,2]],1)*F; P=np.concatenate([(V8*TA[i])@Rw[i].T+Cw[i] for i in(0,3,5)]); E=ejes(HZ[f-1],F)
    def r(v): A=Ry(v[3])@E; e=(proy(P,A,v[:3])-z); return np.concatenate([np.clip(e,-60,60).ravel(),[(v[1]-.75)*20,(v[3]-float(psi(f)))*1.5]])
    s=least_squares(r,[*c0,float(psi(f))],loss='soft_l1',f_scale=3); return s.x,np.median(np.abs(r(s.x)))
PSK={f:float(psi(f)) for f in KW}; c=CAMK[120]
for f in(124,128,130,132,134):
    v,e=cam_de(f,*K[120],c); c=v[:3]; CAMK[f]=c; PSK[f]=v[3]; print('cam',f,v.round(2),'err px %.1f'%e)
c=np.mean([CAMK[f] for f in(130,132,134)],0); ps=np.mean([PSK[f] for f in(130,132,134)])
for f in(130,132,134): CAMK[f]=c; PSK[f]=ps
K[134]=[K[120][0].copy(),K[120][1].copy()]
D=Ry(ps-float(psi(136)))
for f in(136,138,140,144): # cámara fija: el cuerpo se mueve
    R,C=K[f]; K[f]=[np.array([D@r for r in R]),np.array([D@x for x in C])+c]; CAMK[f]=c; PSK[f]=ps
    y=min(bajo(*K[f],4),bajo(*K[f],5)); print(f,'pie más bajo y=%.2f'%y); 
    if f!=144: K[f][1]=K[f][1]-np.array([0,y,0])
    else: K[f][1]=K[f][1]-np.array([0,max(-1,min(0,y)),0])
KS2=sorted(K)
def mundo(f):
    f=IG.get(f,f)
    if f in K: return K[f][0].copy(),K[f][1].copy()
    a=max(k for k in KS2 if k<f); b=min(k for k in KS2 if k>f); t=(f-a)/(b-a); Ra,Ca=K[a]; Rb,Cb=K[b]; R=[];C=[]
    for i in range(6):
        if i==0: R.append(Slerp([0,1],S.from_matrix([Ra[0],Rb[0]]))(t).as_matrix()); C.append((1-t)*Ca[0]+t*Cb[0]); continue
        la,lb=Ra[0].T@Ra[i],Rb[0].T@Rb[i]; pa,pb=Ra[0].T@(Ca[i]-Ca[0]),Rb[0].T@(Cb[i]-Cb[0]); r=Slerp([0,1],S.from_matrix([la,lb]))(t).as_matrix(); R.append(R[0]@r); C.append(R[0]@((1-t)*pa+t*pb)+C[0])
    R,C=np.array(R),np.array(C); y=min(bajo(R,C,4),bajo(R,C,5)); C=C-np.array([0,y if f<134 else min(0,y),0]); return R,C
# cámara lisa
def afina(f):
    q=pose(f); R,C=partes(q); Rw,Cw=K[f]; ii=[i for i in range(6) if not (f==108 and i==4)]; B=np.concatenate([(V8*TA[i])@R[i].T+C[i] for i in ii]); ok=-B[:,2]>.35; z=np.stack([-B[:,0]/B[:,2],-B[:,1]/B[:,2]],1)*F; P=np.concatenate([(V8*TA[i])@Rw[i].T+Cw[i] for i in ii]); E=ejes(HZ[f-1],F); w=ok*np.where((np.abs(z[:,0])<300)&(np.abs(z[:,1])<190),1,.15); p0=PSK[f]
    def r(v): A=Ry(v[3])@E; e=np.clip(np.nan_to_num(proy(P,A,v[:3])-z,nan=99),-80,80)*w[:,None]; return np.concatenate([e.ravel(),[(v[3]-p0)*1.5]])
    s=least_squares(r,[*CAMK[f],p0],loss='soft_l1',f_scale=3); return s.x,np.median(np.abs(r(s.x)))
for f in KW:
    if 81<=f<=120: v,e=afina(f); CAMK[f]=v[:3]; PSK[f]=v[3]; print('afina',f,v.round(2),'%.1f px'%e)
c1=np.mean([CAMK[f] for f in(1,20,46,52,58,66,72,79)],0); 
for f in(1,20,46,52,58,66,72): CAMK[f]=c1; PSK[f]=-8.
PSK[79]=-7.4; CAMK[79]=.7*c1+.3*CAMK[79]
fk=sorted(CAMK); X=np.array([CAMK[f] for f in fk]); fx=np.arange(1,145); cp=PI_(fk,X)(np.minimum(fx,134)); pp=PI_(sorted(PSK),[PSK[f] for f in sorted(PSK)])(np.minimum(fx,134)); hz=np.array([HZ[f-1] for f in fx])
m=np.clip((fx-79)/4,0,1)*np.clip((129-fx)/3,0,1); s=1.1; cs=gf(cp,s,axis=0,mode='nearest'); ps_=gf(pp,1.1,mode='nearest'); cp=cp*(1-m[:,None])+cs*m[:,None]; pp=pp*(1-m)+ps_*m
def ab(h): A=ejes(h,F); return A
CAM=[(cp[i],Ry(pp[i])@ab(hz[i])) for i in range(len(fx))]
if __name__=='__main__':
    P=[mundo(f) for f in range(1,145)]; np.savez('inicio.npz',R=np.array([p[0] for p in P]),C=np.array([p[1] for p in P]),cp=cp[:144],cR=np.array([c[1] for c in CAM])[:144],psi=pp[:144]); 
    for i in range(0,144,8): print(fx[i],cp[i].round(2),pp[i].round(1))
