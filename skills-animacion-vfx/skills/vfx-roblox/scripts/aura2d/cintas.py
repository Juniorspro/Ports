# CINTAS: mancha plana de color que serpentea, con halo suave. RAYOS: línea quebrada de centro negro y brillo de color. GOTAS y ASTILLAS.
import numpy as np
from scipy.ndimage import gaussian_filter as gf, zoom
from PIL import Image, ImageDraw
import humo as H
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def cinta(sem,NF=12):
    N=H.N; X,Y=H.X,H.Y; r=np.random.default_rng(sem); u=np.zeros((N,N)); v=np.zeros((N,N)); d=np.zeros((N,N)); er=H.ruido(r,6,3); er=(er-er.min())/(er.max()-er.min())
    psi=H.ruido(r,4,2); psi/=psi.std(); gy,gx=np.gradient(gf(psi,5)); u+=gy*62; v-=gx*62; u,v=H.proy(u,v)
    a0=r.uniform(0,6.28); gi=r.choice([-1,1])*r.uniform(1.4,2.6); p=np.array([N/2+np.cos(a0+3.1)*N*.20,N/2+np.sin(a0+3.1)*N*.17]); out=[]; P=NF*3; toca=0; er2=H.ruido(r,16,2); er2/=er2.std()
    for i in range(P):
        t=i/P
        if t<.42:
            k=t/.42; a=a0+gi*k*1.7; vel=np.array([np.cos(a),np.sin(a)]); p=p+vel*N*.028; s=N*(.030+.040*np.sin(np.pi*min(1,.12+k)))*1.05; g=np.exp(-((X-p[0])**2+(Y-p[1])**2)/(2*s*s)); d=np.maximum(d,g*1.4); u+=g*vel[0]*2.6; v+=g*vel[1]*2.6
        u,v=H.proy(u,v); u0,v0=u,v; u=H.adv(u0,u0,v0,1.)*.975; v=H.adv(v0,u0,v0,1.)*.975; d=H.adv(d,u,v,1.); er=H.adv(er,u,v,1.); er2=H.adv(er2,u,v,1.)
        if i%3==2:
            come=.30+1.15*max(0,t-.40)**1.3; toca=max(toca,d[[8,-8]].max(),d[:,[8,-8]].max()); m=gf(d*(1.12-.62*er*min(1,.3+t*2)+.20*er2*min(1,.35+t*2)),.9); a=sm(come-.07,come+.08,m); hal=gf(a,10)*.66+gf(a,4)*.24; al=np.maximum(a,np.clip(hal,0,.85)); os=sm(.4,.95,er+.12*er2); al=np.maximum(a*(.74+.26*sm(.3,1.1,gf(d,3)))*(1-.2*os),np.clip(hal,0,.85)*.9); k=.565+.05*(gf(a,5)-.6)*a-.08*os*a; out.append((k,al))
    return H.encaja(out,.37),toca
def rayo(sem,NF=7,C=128,Q=4):
    r=np.random.default_rng(sem); S=C*Q; n=r.integers(6,9); a=r.uniform(0,6.28); L=[]; p=np.array([0.,0.]); gi=r.choice([-1,1])
    for i in range(n): a+=gi*r.uniform(-.35,.95)+(r.choice([-1,1])*r.uniform(.5,1.1) if r.random()<.35 else 0); L.append(p.copy()); p=p+np.array([np.cos(a),np.sin(a)])*r.uniform(.5,1.25)
    L=np.array(L+[p]); L-= (L.max(0)+L.min(0))/2; L*= .39*S/np.abs(L).max(); L+=S/2
    # suaviza un poco las esquinas (curvas con quiebres, como tinta) y engrosa en el medio
    T=[]; 
    for i in range(len(L)-1):
        c=(L[i]+L[i+1])/2; q=L[i+1]-L[i]; c=c+np.array([-q[1],q[0]])*r.uniform(-.22,.22)
        for t in np.linspace(0,1,26,endpoint=False): T.append((1-t)**2*L[i]+2*t*(1-t)*c+t*t*L[i+1])
    T=np.array(T+[L[-1]]); M=len(T); gro=r.uniform(.7,1.25,len(L)); W=np.interp(np.arange(M),np.linspace(0,M-1,len(L)),gro); W*=np.sin(np.pi*np.linspace(.02,.98,M))**.55
    rama=[]; 
    if r.random()<.7: j=r.integers(M//4,3*M//4); b=T[j]; a=r.uniform(0,6.28); rama=[(b+np.array([np.cos(a),np.sin(a)])*q*S*.02+r.normal(0,S*.004,2),1-q/8) for q in range(9)]
    hue=r.uniform(0,1,M//13+2); hue=np.interp(np.arange(M),np.linspace(0,M-1,len(hue)),hue); out=[]
    for f in range(NF):
        t=(f+.5)/NF; i0,i1=0,1.0
        if t<.3: i1=.25+t/.3*.75
        come=max(0,(t-.42)/.62); esp=1.0 if t<.42 else 1-come*.45
        tin=Image.new('L',(S,S)); ne=Image.new('L',(S,S)); dt,dn=ImageDraw.Draw(tin),ImageDraw.Draw(ne)
        for j in range(M):
            if j/M>i1 or hue[j]<come*1.05: continue
            x,y=T[j]; w=W[j]*S*.0105*esp; dt.ellipse((x-w*2.1,y-w*2.1,x+w*2.1,y+w*2.1),fill=255); dn.ellipse((x-w,y-w,x+w,y+w),fill=255)
        if .15<t<.7:
            for (x,y),q in rama: w=S*.007*q*esp; dt.ellipse((x-w*2.1,y-w*2.1,x+w*2.1,y+w*2.1),fill=255); dn.ellipse((x-w*.8,y-w*.8,x+w*.8,y+w*.8),fill=255)
        dw=lambda im: np.asarray(im.resize((C,C),Image.LANCZOS),float)/255
        a,b=dw(tin),dw(ne); hal=np.clip(gf(a,5)*1.9+gf(a,2)*.5,0,.70); al=np.maximum(a,hal); cl=sem%2; k=(.68 if cl else .60)*(1-b)+(.47 if cl else .03)*b; k=np.where(a>.05,k,.56); out.append((k,al))
    return out
def gota(k,C=128):
    Y,X=np.mgrid[0:C,0:C]; x,y=(X+.5)/C*2-1,(Y+.5)/C*2-1
    if k==0: d=np.hypot(x,y); a=sm(.50,.44,d); return np.full((C,C),.02),a                     # gota negra
    if k==1: d=np.hypot(x,y); a=sm(.46,.38,d); h=np.exp(-d*d*5)*.55; return np.where(a>.1,.50+.12*(1-d),.55),np.maximum(a,h) # brasa de color
    if k==2: d=np.hypot(x,y); return np.full((C,C),.56),np.exp(-d*d*4.2)*sm(1,.72,d)*.9            # halo de color (hace de brillo del juego)
    if k>=4: # corazón encendido: mancha irregular blanca, borde claro y mucho brillo de color
        r=np.random.default_rng(k*7); q=sum(r.uniform(.5,1)*np.cos(m*np.arctan2(y,x)+r.uniform(0,6.28))/m for m in(1,2,3,5)); f=np.zeros((C,C))
        for _ in range(5): bx,by=r.normal(0,.13,2); s=r.uniform(.07,.17); f=np.maximum(f,np.exp(-((x-bx)**2+((y-by)*r.uniform(.6,1.1))**2)/(2*s*s)))
        f=np.clip(f*(1+.22*q),0,1); d=np.hypot(x,y); g=np.clip(gf(f,9)*1.25,0,1); a=np.maximum(sm(.18,.5,f),g*.92)*sm(1,.75,d); return np.clip(.555+.17*sm(.10,.55,g)*sm(.02,.35,f)+.27*sm(.55,.97,f),0,1),a
    d=np.hypot(x*3.4-y*y*.9,y*.8); a=sm(.62,.5,d); h=np.exp(-np.hypot(x*1.6,y*.9)**2*6)*.5; return np.full((C,C),.60),np.maximum(a,h) # astilla de luz
if __name__=='__main__':
    import multiprocessing as mp
    with mp.Pool(4) as p: R=[q[0] for q in p.map(cinta,range(1,33)) if q[1]<.10]; Q=p.map(rayo,range(1,33)); print('cintas',len(R))
    np.save('cintas.npy',np.array([[[H.celda(k),H.celda(a)] for k,a in f] for f in R],np.float32)); np.save('rayos.npy',np.array(Q,np.float32)); np.save('gotas.npy',np.array([[gota(i)] for i in range(8)],np.float32))
