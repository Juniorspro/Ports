"""UltiD.luau: el inicio (144 cuadros) y el golpe (13..26) calcados, en el marco del héroe: origen en el piso, adelante = hacia el ladrón (-Z)"""
import numpy as np,sys; from scipy.spatial.transform import Rotation as S,Slerp; from golpe import *; from nucleo import TA
def Ry(a): a=np.radians(a); c,s=np.cos(a),np.sin(a); return np.array([[c,0,-s],[0,1,0],[s,0,c]])
M_=np.diag([-1.,1,1]); V8=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float)
def esp(R,C): # espejo: cambia izquierda y derecha
    R=np.array([M_@r@M_ for r in R]); C=np.array(C)*[-1,1,1]; o=[0,1,3,2,5,4]; return R[o],C[o]
def bajo(R,C,i): return ((V8*TA[i])@R[i].T+C[i])[:,1].min()
def ints(P,Q):
    q=S.from_matrix(Q).as_quat(); q=q if q[3]>=0 else -q; return [round(v*1000) for v in P]+[round(v*1e4) for v in q[:3]]
# ── inicio: el ladrón está a rumbo 207
Z=np.load('inicio.npz'); G=Ry(-207.); I=[];CI=[]
for f in range(144):
    R=[G@r for r in Z['R'][f]]; C=[G@c for c in Z['C'][f]]; I.append(sum((ints(C[i],R[i]) for i in range(6)),[])); CI.append(ints(G@Z['cp'][f],G@Z['cR'][f]))
# ── golpe
HY={13:141,15:142,16:143,18:145,20:148,23:152,24:153.5,25:155,32:158}; YA={13:0,15:1,16:2,18:4,20:6.5,23:10,24:11,25:12,32:19}
KE={}
for f in HY:
    q=np.load('g/%03d.npy'%f); R,C=partes(q); p=np.arctan2(HY[f]-134,F); E=np.array([[1,0,0],[0,np.cos(p),-np.sin(p)],[0,np.sin(p),np.cos(p)]]) # cámara con cabeceo hacia arriba p
    A=Ry(YA[f]-YA[25]-270.)@E; KE[f]=[np.array([A@r for r in R]),np.array([A@c for c in C]),np.zeros(3),A]
def mueve(K,d): K[1]=K[1]+d; K[2]=K[2]+d
def piso_(K): mueve(K,np.array([0,-min(bajo(K[0],K[1],4),bajo(K[0],K[1],5)),0]))
pie=lambda K,i:K[1][i]-K[0][i][:,1]
for f in KE: piso_(KE[f])
b=pie(KE[25],5); mueve(KE[25],-np.array([b[0],0,b[2]])) # pie de adelante de 25 = origen
for f in(16,18,20,23,24): d=pie(KE[25],5)-pie(KE[f],5); mueve(KE[f],d*[1,0,1])
for f in(13,15): d=(pie(KE[16],5)+pie(KE[16],4)-pie(KE[f],5)-pie(KE[f],4))/2; mueve(KE[f],d*[1,0,1])
d=pie(KE[25],4)-pie(KE[32],4); mueve(KE[32],d*[1,0,1])
# impacto: cuerpo de 32 con el brazo del golpe estirado hacia el ladrón como en 25
R,C,cc,cR=[np.array(x) for x in KE[32]]; dr=np.array([-.10,.06,-1.]); dr/=np.linalg.norm(dr); y=-dr; x=np.cross(y,[0,0,1.]); 
x=KE[25][0][2][:,0]-y*(KE[25][0][2][:,0]@y); x/=np.linalg.norm(x); Rb=np.stack([x,y,np.cross(x,y)],1); ho=C[0]+R[0]@np.array([-1.2,.55,0]); C[2]=ho+dr*1.05; R[2]=Rb; KE[26]=[R,C,KE[25][2]*.7+cc*.3,KE[25][3]]
for f in(13,15,16,18,20,23,24,25,32,26): R,C=KE[f][:2]; print(f,'torso',C[0].round(2),'puño',(C[2]-R[2][:,1]).round(2),'pie at',pie(KE[f],4).round(2),'ad',pie(KE[f],5).round(2),'cam',KE[f][2].round(1))
KE[19]=KE[20]; KE[14]=KE[13]; ks=sorted(k for k in KE if k<=26)
def mez(f):
    if f in KE: return KE[f]
    a=max(k for k in ks if k<f); b=min(k for k in ks if k>f); t=(f-a)/(b-a); s=lambda p,q:Slerp([0,1],S.from_matrix([p,q]))(t).as_matrix(); A,B=KE[a],KE[b]; return [np.array([s(A[0][i],B[0][i]) for i in range(6)]),(1-t)*A[1]+t*B[1],(1-t)*A[2]+t*B[2],s(A[3],B[3])]
SX=-(KE[26][1][2]-KE[26][0][2][:,1])[0]*0-(-(KE[26][1][2]-KE[26][0][2][:,1])[0]-.15) # corrimiento al costado: el puño termina sobre el eje
GP=[];CG=[]
# la cámara va lisa: posición = ajuste suave sobre los cuadros
fs=np.arange(13,27); cp=np.array([mez(f)[2] for f in fs]); from scipy.ndimage import gaussian_filter1d as gf; cp=gf(cp,1.6,axis=0,mode='nearest')
for j,f in enumerate(fs):
    R,C,_,cR=mez(f); R,C=esp(R,C); C=C+[SX,0,0]; c=cp[j]*[-1,1,1]+[SX,0,0]; Q=M_@cR@M_; ob=np.array([0,2.6,-1.4]); c=ob+(c-ob)*.62; GP.append(sum((ints(C[i],R[i]) for i in range(6)),[])); CG.append(ints(c,Q))
def tab(n,L): return '\t%s = {\n%s\n\t},\n'%(n,',\n'.join('\t\t{ '+', '.join(map(str,l))+' }' for l in L))
open('../mov/src/UltiD.luau','w').write('-- ULTI: el inicio y el golpe calcados cuadro por cuadro (30 por segundo). Marco del héroe: origen en el piso, -Z hacia el ladrón. Por pieza: x y z (milésimas) y giro. ci y cg: la cámara\nreturn {\n'+tab('i',I)+tab('ci',CI)+tab('g',GP)+tab('cg',CG)+'}\n')
pu=np.array(GP[-1]).reshape(6,6); q=pu[3,3:]/1e4; Rm=S.from_quat([*q,np.sqrt(1-q@q)]).as_matrix(); print('impacto: puño',(pu[3,:3]/1e3-Rm[:,1]).round(2),'torso',pu[0,:3]/1e3,'SX %.2f'%SX,'cam0',CG[0][:3],'camF',CG[-1][:3]); np.savez('juego.npz',I=np.array(I),CI=np.array(CI),G=np.array(GP),CG=np.array(CG)); print('inicio torso',np.array(I)[[0,95,111,133,139,143],:3]/1000,'cam',np.array(CI)[[0,95,111,133],:3]/1000)
