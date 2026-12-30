"""banco.py : el banco de plaza donde se sienta (madera y hierro), con cantos matados; y empaqueta yegua + banco para el juego (o21/nuevo/…Mallas*.luau)"""
import numpy as np,sys,base64; sys.argv=['x']; exec(open('o21/yegua.py').read().split("if __name__=='__main__':")[0])
from PIL import Image
def banco():
    O[0]=0; M[0]=np.eye(3)
    MA_,MB_,HI=hx(150,98,60),hx(122,76,46),hx(46,48,56)
    for i in range(5): # tablas del asiento
        z=.52+i*.255; F=lambda X,z=z:caja(X,(0,1.13,z),(5.4,.13,.215),.035); v,f,n=saca(F,(P(-2.8,1.0,z-.2),P(2.8,1.27,z+.2)),.05,150); g=np.sin(v[:,0]*2.1+i*3)*.5+.5*np.sin(v[:,0]*9+v[:,2]*40+i); guarda(1,'pelo',v,f,n,mz(np.repeat(MA_[None],len(v),0),MB_,.35+.35*g))
    for i in range(3): # respaldo
        y=1.72+i*.36; z=1.86+i*.09; F=lambda X,y=y,z=z:caja(X,(0,y,z),(5.4,.27,.11),.035,rx=-.24); v,f,n=saca(F,(P(-2.8,y-.25,z-.2),P(2.8,y+.25,z+.2)),.05,150); g=np.sin(v[:,0]*2.3+i*2)*.5+.5*np.sin(v[:,0]*8+v[:,1]*44+i); guarda(1,'pelo',v,f,n,mz(np.repeat(MA_[None],len(v),0),MB_,.30+.35*g))
    def pie(X):
        L=[]
        for x in (-2.2,2.2):
            q=X-P(x,0,0); L+=[cono(q,(0,1.02,.42),(0,.55,.50),.085,.07),cono(q,(0,.55,.50),(0,.05,.30),.07,.075),cono(q,(0,1.02,1.62),(0,.5,1.62),.085,.07),cono(q,(0,.5,1.62),(0,.05,1.95),.07,.075),cono(q,(0,1.0,.40),(0,1.0,1.70),.075,.075),cono(q,(0,1.0,1.70),(0,2.62,2.13),.075,.06),cono(q,(0,.62,.52),(0,.62,1.62),.045,.045),cono(q,(0,1.72,.50),(0,1.78,1.72),.075,.085),cono(q,(0,1.0,.46),(0,1.72,.50),.06,.065),elip(q,(0,1.72,.44),(.09,.10,.10)),elip(q,(0,.05,.27),(.11,.06,.16)),elip(q,(0,.05,1.98),(.11,.06,.16))]
        return suma(L,.05)
    for x in (-2.2,2.2): v,f,n=saca(pie,(P(x-.2,-.05,.05),P(x+.2,2.8,2.3)),.045,900); guarda(1,'cuero',v,f,n,mz(np.repeat(HI[None],len(v),0),hx(84,88,98),.5*np.clip(n[:,1],0,1)))
def empaca(L,nom):
    B=b''; H=[]
    for b,m,v,f,n,c in L:
        c0=(v.min(0)+v.max(0))/2; e=np.abs(v-c0).max()/32000; c=np.clip(c,0,255).astype(np.uint8); im=Image.fromarray(c[None]).quantize(min(160,max(2,len(np.unique(c,axis=0)))),method=Image.Quantize.MEDIANCUT,dither=0); ix=np.array(im)[0]; np_=int(ix.max())+1; pa=np.array(im.getpalette()[:np_*3],np.uint8)
        nn=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); assert len(v)<65536
        H.append(f'{{{b},"{m}",{len(v)},{len(f)},{np_},{len(B)},{e:.9f},{c0[0]:.4f},{c0[1]:.4f},{c0[2]:.4f}}}')
        B+=np.round((v-c0)/e).astype('<i2').tobytes()+np.round(nn*127).astype('i1').tobytes()+ix.astype('u1').tobytes()+pa.tobytes()+f.astype('<u2').tobytes()
        if len(B)%4: B+=b'\0'*(4-len(B)%4)
    if len(B)%3: B+=b'\0'*(3-len(B)%3)
    return B,H
Z=np.load('o21/yegua.npz'); Y=[(int(Z[f'{i}_b']),str(Z[f'{i}_m']),*(Z[f'{i}_{k}'].astype(float) if k!='f' else Z[f'{i}_f'] for k in 'vfnc')) for i in range(int(Z['n']))]
# junto lo que es del mismo hueso y material: menos piezas para el celular
J={}
for b,m,v,f,n,c in Y:
    k=(b,m); 
    if k in J: a=J[k]; J[k]=(np.r_[a[0],v],np.r_[a[1],f+len(a[0])],np.r_[a[2],n],np.r_[a[3],c])
    else: J[k]=(v,f,n,c)
Y=[(k[0],k[1],*q) for k,q in J.items()]; PZ.clear(); banco(); K={}
for b,m,v,f,n,c in PZ:
    if m in K: a=K[m]; K[m]=(np.r_[a[0],v],np.r_[a[1],f+len(a[0])],np.r_[a[2],n],np.r_[a[3],c])
    else: K[m]=(v,f,n,c)
BN=[(1,m,*q) for m,q in K.items()]; NU='o21/nuevo/ReplicatedStorage__Movimiento__Pistolero__'; T=150000; fu=0
ZS=np.load('o21/sombrero.npz'); SB=[(1,'pelo',*(ZS[k].astype(float) if k!='f' else ZS[k] for k in 'vfnc'))]
ZR=np.load('o21/revolver.npz'); RV=[(1,'pelo',*(ZR[k].astype(float) if k!='f' else ZR[k] for k in 'vfnc'))]
for nom,L in (('Yegua',Y),('Banco',BN),('Sombrero',SB),('Revolver',RV)):
    B,H=empaca(L,nom); z=base64.b64encode(B).decode(); n=-(-len(z)//T)
    for i in range(n): open(NU+f'{nom}{i+1}.luau','w').write('return "'+z[i*T:i*T+T]+'"\n')
    open(NU+nom+'.luau','w').write(f'-- {nom}: malla propia (hecha en Blender desde o21/yegua.py). {{ hueso, material, vértices, caras, colores, dónde, escala, centro }}\nreturn {{ partes = {n}, tam = {len(B)}, p = {{ '+', '.join(H)+' } }\n'); print(nom,len(L),'piezas',len(B),'bytes',n,'partes',sum(len(x[3]) for x in L),'caras')
