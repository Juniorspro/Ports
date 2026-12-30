"""cielo nublado: panza de nubes vista desde abajo (ruido 3D plegado, proyectado en una capa plana) -> nublado.png y nublado.bin (2 mitades de 1024x768)"""
import sys,numpy as np,cv2; sys.path.insert(0,'..'); from bc import bc
W,H=2048,768; u=(np.arange(W)+.5)/W*360; el=90-(np.arange(H)+.5)/H*96; U,EL=np.meshgrid(np.radians(u),el); e=np.radians(np.maximum(EL,.0)); k=1/(np.sin(e)+.105); X,Y=np.cos(e)*np.cos(U)*k,np.cos(e)*np.sin(U)*k
def ruido(x,y,sem):
    rg=np.random.default_rng(sem); g=rg.normal(size=(256,256,2)); g/=np.linalg.norm(g,axis=-1,keepdims=True); i,j=np.floor(x).astype(int),np.floor(y).astype(int); f,h=x-i,y-j; w=lambda t:t*t*t*(t*(t*6-15)+10); o=0
    for a in(0,1):
        for b in(0,1): q=g[(i+a)&255,(j+b)&255]; o=o+(w(f) if a else 1-w(f))*(w(h) if b else 1-w(h))*(q[...,0]*(f-a)+q[...,1]*(h-b))
    return o*1.5
GR=np.maximum(np.hypot(*np.gradient(X)),np.hypot(*np.gradient(Y)))
def fbm(x,y,s,n,esc=.6):
    o=0; am=1; t=0; f=1
    for q in range(n):
        lod=np.clip(2-5.0*f*esc*GR,0,1)
        o=o+am*ruido(x*f+17.3*q,y*f-9.1*q,s+q)*lod; t+=am; am*=.52; f*=2.03
    return o/t
def bil(x,y,s,n,esc): # bultos: valor absoluto del ruido, redondos abajo y con pliegues claros
    o=0; am=1; t=0; f=1
    for q in range(n): lod=np.clip(2-5.0*f*esc*GR,0,1); o=o+am*((np.abs(ruido(x*f+17.3*q,y*f-9.1*q,s+q))*2-.5)*lod); t+=am; am*=.5; f*=2.03
    return o/t
K=1.7; wx,wy=fbm(X*.8*K,Y*.8*K,3,4,.8*K)*.55,fbm(X*.8*K+5,Y*.8*K+3,9,4,.8*K)*.55; x,y=X*K+wx,Y*K+wy
b=bil(x,y,33,7,K); a=fbm(x*.55,y*.55,21,6,.55*K); c=fbm(X*.22*K,Y*.22*K,55,2,.22*K); fi=bil(x*2.7,y*2.7,71,5,2.7*K)
g=.5+.5*np.tanh(1.5*(b*2.1+a*1.5+c*1.3)) # espesor: 1 panza gorda y oscura
s=np.roll(cv2.GaussianBlur(g.astype(np.float32),(0,0),2),7,0)-cv2.GaussianBlur(g.astype(np.float32),(0,0),2) # luz de arriba en cada bulto
s[:10]=0; l=np.clip(.76-.54*g+fi*.13+s*.75*np.clip((EL+2)/30,.12,1),0,1); hz=np.exp(-np.maximum(EL-1.5,0)/7.); l=l*(1-hz)+.70*hz
C0,C1,C2=np.array([.26,.31,.41]),np.array([.60,.66,.74]),np.array([.90,.92,.95]); t=l[...,None]; I=np.where(t<.55,C0+(C1-C0)*(t/.55),C1+(C2-C1)*((t-.55)/.45)); I=I*(1-.08*hz[...,None]*np.array([1,.4,0])); I=np.clip(I,0,1)
I=np.clip(I*255+np.random.default_rng(1).normal(0,1.2,I.shape[:2])[...,None],0,255).astype(np.uint8); cv2.imwrite('nublado.png',I[...,::-1]); np.concatenate([bc(I[:,:1024].copy()).reshape(-1),bc(I[:,1024:].copy()).reshape(-1)]).tofile('nublado.bin')
