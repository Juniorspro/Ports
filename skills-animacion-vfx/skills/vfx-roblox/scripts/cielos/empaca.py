"""cielos pintados -> bloques (2 mitades de 1024x768 por cielo) + hoja de miniaturas"""
import sys,cv2,numpy as np; sys.path.insert(0,'..'); from bc import bc
K=['pintado','neon','noche','acuarela','portal']; M=np.zeros((256,1024,3),np.uint8)
for i,k in enumerate(K):
    I=cv2.imread(k+'.png')[...,::-1]; assert I.shape==(768,2048,3),k; b=np.concatenate([bc(I[:,:1024].copy()).reshape(-1),bc(I[:,1024:].copy()).reshape(-1)]); b.tofile(k+'.bin')
    c=649*2 if k!='pintado' else 700; R=np.roll(I,1024-c,1)[150:750,1024-450:1024+450]; M[(i//4)*128:(i//4)*128+120,(i%4)*200:(i%4)*200+192]=cv2.resize(R,(192,120),interpolation=cv2.INTER_AREA)
J=cv2.imread('../cielo/ref_real.jpg') if 0 else None
g=np.linspace(0,1,120)[:,None,None]; real=(np.array([58,120,200])*(1-g)+np.array([196,216,232])*g); real=np.broadcast_to(real,(120,192,3)).copy(); rg=np.random.default_rng(2)
for _ in range(16):
    x,y,r=rg.integers(10,182),rg.integers(30,80),rg.integers(8,20); yy,xx=np.mgrid[0:120,0:192]; real+=(250-real)*(np.exp(-(((xx-x)/(r*1.8))**2+((yy-y)/(r*.55))**2))*.55)[...,None]
M[128:248,200:392]=np.clip(real,0,255)
# «va cambiando»: tajadas de todos
T=[cv2.resize(np.roll(cv2.imread(k+'.png')[...,::-1],1024-1298,1)[150:750,574:1474],(192,120),interpolation=cv2.INTER_AREA) for k in K]; xx=np.arange(192)[None]+np.arange(120)[:,None]*.35-20; A=np.zeros((120,192,3),np.uint8)
for i in range(5): m=(xx>=i*38.4)&(xx<(i+1)*38.4) if 0<i<4 else (xx<38.4 if i==0 else xx>=153.6); A[m]=T[i][m]
M[128:248,400:592]=A; bc(M).reshape(-1).tofile('mini.bin'); cv2.imwrite('mini.png',M[...,::-1]); print('listo')
