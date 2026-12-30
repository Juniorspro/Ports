# LLAMITAS: humo 2D simulado (Navier-Stokes) → calor y densidad → dibujo anime (blanco, color, negro) en 15 cuadros de 128
import numpy as np, sys
from scipy.ndimage import map_coordinates as mc, gaussian_filter as gf, zoom
N=224
kx=np.fft.fftfreq(N)[:,None]*2*np.pi; ky=np.fft.rfftfreq(N)[None]*2*np.pi; K2=kx**2+ky**2; K2[0,0]=1
Y,X=np.mgrid[0:N,0:N].astype(float)
def ruido(r,esc,oct=3):
    o=np.zeros((N,N))
    for k in range(oct):
        n=max(3,int(esc*2**k)); a=r.standard_normal((n,n)); z=zoom(a,(N+8)/n,order=3)[:N,:N]; o+=z/2**k
    return o
def proy(u,v):
    U,V=np.fft.rfft2(u),np.fft.rfft2(v); d=(ky*U+kx*V)/K2; return np.fft.irfft2(U-ky*d,s=(N,N)),np.fft.irfft2(V-kx*d,s=(N,N))
def adv(f,u,v,dt,o=1): return mc(f,[Y-v*dt,X-u*dt],order=o,mode='constant')
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def llama(sem,NF=15,sube=1.0,gir=22,conf=.12,ens=1.0,puf=4):
    r=np.random.default_rng(sem); u=np.zeros((N,N)); v=np.zeros((N,N)); c=N/2; dens=np.zeros((N,N)); cal=np.zeros((N,N))
    # nace como 3-4 bocanadas pegadas que se abren, con remolinos
    psi=ruido(r,5,3); psi=(psi-psi.mean())/psi.std(); gy,gx=np.gradient(gf(psi,3)); u+=gy*gir; v-=gx*gir
    bl=[]
    for k in range(puf): a=r.uniform(0,6.28); m=r.uniform(0,.12)*N; bl.append((c+np.cos(a)*m,c+.10*N+np.sin(a)*m*.8,r.uniform(.066,.105)*N*ens,a))
    fr=[]; pasos=int(NF*3); er=ruido(r,7,4); er=(er-er.min())/(er.max()-er.min())
    for i in range(pasos+3):
        t=i/pasos
        if i<9:
            for x,y,s,a in bl:
                g=np.exp(-((X-x)**2+(Y-y)**2)/(2*s*s)); dens=np.maximum(dens,g*1.35); g2=np.exp(-((X-x)**2+(Y-y-.12*s)**2)/(2*(.80*s)**2)); cal=np.maximum(cal,g2*1.24*(1 if a>1.6 else .72)); d=np.hypot(X-x,Y-y)+1; f=g*1.5*(1-i/9); u+=(X-x)/s*f*1.5; v+=(Y-y)/s*f*1.5
        w=np.gradient(v,axis=1)-np.gradient(u,axis=0); aw=np.abs(w); gy,gx=np.gradient(gf(aw,1.2)); m=np.hypot(gx,gy)+1e-4; e=conf*(1-.4*t); u+=e*gy/m*w*6*.16; v-=e*gx/m*w*6*.16
        v-=cal*.16*sube; u,v=proy(u,v); u0,v0=u,v; u=adv(u0,u0,v0,1.)*.985; v=adv(v0,u0,v0,1.)*.985
        dens=adv(dens,u,v,1.,1); cal=adv(cal,u,v,1.,1)*(.984-.040*t); er=adv(er,u,v,1.,1)
        if i%3==2 and len(fr)<NF:
            fr.append((dens.copy(),cal.copy(),er.copy(),t))
    return fr
def pinta(fr):
    out=[]
    for d,c,e,t in fr:
        # el calor se come desde los bordes; lo frío queda negro; el agujero se abre desde adentro
        come=.17+.95*max(0,t-.44)**1.35; m=d*(1.10-.36*e*min(1,t*1.8))*(1-.50*smooth(.45,.95,t)*smooth(.45,1.0,gf(c,5)*2.2)); a=smooth(come-.05,come+.05,gf(m,.7)); a=np.maximum(a,.38*smooth(come-.12,come,gf(m,2.0)))
        h=np.clip(gf(c,2.2)*(.95+.40*(e-.5)),0,1.5); nac=min(1,.35+t*9)
        # calor→índice del color: 0 negro · .28 oscuro · .5 color pleno · .74 claro · 1 blanco (con escalones suaves de dibujo)
        k=np.interp(h,[0,.11,.19,.26,.44,.70,.90,1.05,1.30],[0,.02,.20,.44,.535,.60,.72,.86,1.0])
        out.append((k,a*min(1,nac)))
    return encaja(out)
def una(s): return pinta(llama(s))
def encaja(out,lle=.44):
    # centra y escala toda la vida del dibujo para que entre justo en la celda
    Z=np.max([q[1]>.3 for q in out],0); yy,xx=np.where(Z); cx,cy=(xx.min()+xx.max())/2,(yy.min()+yy.max())/2; e=max(xx.max()-xx.min(),yy.max()-yy.min())/2/(N*lle); C=np.stack([(Y-N/2)*e+cy,(X-N/2)*e+cx]); b=np.minimum.reduce([X,Y,N-1-X,N-1-Y])/N; bo=smooth(.004,.05,b); return [(mc(gf(k,.4*e),C,order=1,mode='nearest'),mc(gf(a,.4*e),C,order=1)*bo) for k,a in out]
def borde(fr): return max(float(a[[0,1,-2,-1]].max()+a[:,[0,1,-2,-1]].max()) for k,a in fr)
def celda(x,c=128): f=c/N; return np.clip(mc(gf(x,.35),(np.mgrid[0:c,0:c]+.5)/f-.5,order=1),0,1)
def mancha(sem):
    # MANCHAS planas que pasan por delante del cuerpo: el mismo humo, con más remolino y rasgado, en color pleno con halo
    fr=llama(sem,12,.5,52,.42,1.25,5); out=[]
    for d,c,e,t in fr:
        come=.24+1.25*max(0,t-.30)**1.2; m=d*(1.15-.72*e*min(1,.35+t*1.6)); a=smooth(come-.075,come+.085,gf(m,1.0)); hal=np.clip(gf(a,11)*.60+gf(a,4)*.30,0,.8); osc=smooth(.45,.95,e); vel=.62+.38*smooth(.15,.75,gf(c,3)); out.append((.565-.085*osc*a+.035*gf(a,6),np.maximum(a*vel*(1-.22*osc),hal*.85)*min(1,.4+t*8)))
    return encaja(out,.40)
if __name__=='__main__':
    import multiprocessing as mp
    S=[int(x) for x in sys.argv[1:]] or [1,2,3,4,5,6,7,8]
    with mp.Pool(4) as p: R=p.map(una,S); Q=p.map(mancha,range(1,17))
    np.save('llamas.npy',np.array([[[celda(k),celda(a)] for k,a in f] for f in R],np.float32))
    np.save('manchas.npy',np.array([[[celda(k),celda(a)] for k,a in f] for f in Q],np.float32))
