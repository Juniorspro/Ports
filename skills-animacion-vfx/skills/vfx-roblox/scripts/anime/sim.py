# DIBUJOS ANIME grandes con la receta del aura: humo simulado (núcleo blanco → color → puntas negras que se enrulan).
import numpy as np, sys
from scipy.ndimage import map_coordinates as mc, gaussian_filter as gf, zoom
N=300
kx=np.fft.fftfreq(N)[:,None]*2*np.pi; ky=np.fft.rfftfreq(N)[None]*2*np.pi; K2=kx**2+ky**2; K2[0,0]=1
Y,X=np.mgrid[0:N,0:N].astype(float); C=N/2; R=np.hypot(X-C,Y-C)+1e-3; TH=np.arctan2(Y-C,X-C)
def ruido(r,esc,oct=3,ex=None):
    o=np.zeros((N,N))
    for k in range(oct):
        n=max(3,int(esc*2**k)); m=max(3,int((ex or esc)*2**k)); z=zoom(r.standard_normal((n,m)),((N+8)/n,(N+8)/m),order=3)[:N,:N]; o+=z/2**k
    return o
def n01(e): return (e-e.min())/(e.max()-e.min())
def proy(u,v):
    U,V=np.fft.rfft2(u),np.fft.rfft2(v); d=(ky*U+kx*V)/K2; return np.fft.irfft2(U-ky*d,s=(N,N)),np.fft.irfft2(V-kx*d,s=(N,N))
def adv(f,u,v): return mc(f,[Y-v,X-u],order=1,mode='constant')
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def conf(u,v,e):
    w=np.gradient(v,axis=1)-np.gradient(u,axis=0); gy,gx=np.gradient(gf(np.abs(w),1.4)); m=np.hypot(gx,gy)+1e-4; return u+e*gy/m*w,v-e*gx/m*w
RAM=([0,.10,.18,.26,.44,.68,.88,1.04,1.30],[0,.02,.20,.44,.535,.60,.72,.87,1.0])
def tinta(d,c,e,come,nac=1,borde=1.0,hal=.30):
    m=d; a=sm(come-.05,come+.05,gf(m,.8)); a=np.maximum(a,.38*borde*sm(come-.13,come,gf(m,2.2))); h=np.clip(gf(c,1.8)*(.95+.42*(e-.5)),0,1.6); k=np.interp(h,*RAM)
    g=np.clip(gf(a*sm(.30,.9,h),12)*hal*2.2,0,.55); k=np.where(a>.06,k,.56); return k,np.maximum(a,g)*nac
def polar(r,na,nr,oct=3): # ruido estirado como rayos que salen del centro
    o=np.zeros((N,N)); lr=np.log(R/N+.04); lr=(lr-lr.min())/(lr.max()-lr.min())
    for k in range(oct):
        n=na*2**k; m=max(3,int(nr*1.6**k)); z=r.standard_normal((m+4,n)); z=np.concatenate([z[:,-3:],z,z[:,:4]],1); o+=mc(z,[lr*m+1,(TH/(2*np.pi)%1)*n+3],order=3)/1.8**k
    return o
def explota(sem,NF=11,lob=.62,calor=1.0,gir=46,plano=0.):
    r=np.random.default_rng(sem); psi=ruido(r,9,3); psi/=psi.std(); gy,gx=np.gradient(gf(psi,2.2)); u=gy*gir; v=-gx*gir; u,v=proy(u,v); d=np.zeros((N,N)); c=np.zeros((N,N)); er=n01(ruido(r,10,5)); ray=n01(gf(polar(r,17,3),1.0))
    ang=sum(r.uniform(.6,1)*np.cos(m*TH+r.uniform(0,6.28))/m**.28 for m in(4,7,9,11,13,17,21,27)); ang/=np.abs(ang).max(); L=np.clip(1+lob*ang,.32,2); rr=R/(N*.5)
    pasos=NF*4; out=[]; s0=.095*N
    for i in range(pasos):
        t=i/pasos
        if i<8: d=np.maximum(d,np.exp(-(R/(s0*(.8+.10*i)*L))**2*.9)*1.55); c=np.maximum(c,np.exp(-(R/(s0*(.72+.085*i)*L))**2)*1.75*calor)
        A=10.6*np.exp(-i/6.2)+.55*np.exp(-i/24); vr=A*L*np.exp(-(rr/.90)**6)*np.clip(R/(s0*.55),0,1); ux,uy=vr*(X-C)/R,vr*(Y-C)/R
        u,v=conf(u,v,.62*(1-.3*t)); u,v=proy(u,v); u0,v0=u,v; tu,tv=u0+ux,v0+uy; u=adv(u0,tu,tv)*.984; v=adv(v0,tu,tv)*.984
        dil=1-.026*np.exp(-i/9); d=adv(d,tu,tv)*dil; c=adv(c,tu,tv)*(.980-.030*t)*dil; er=adv(er,tu,tv); ray=adv(ray,tu,tv)
        if i%4==3:
            q=.55*er+.45*ray; hu=sm(.20,.75,t)*np.exp(-(R/(N*(.10+.40*t)))**2); come=.15+.80*max(0,t-.26)**1.1; m=np.minimum(d,1.15)*(1.16-(.42+1.25*t**1.3)*sm(.24,.80,q)*min(1,.35+t*2.2))*(1-.42*hu*sm(.30,.6,q))
            ve=sm(.42,.70,q)*sm(.06,.30,t); out.append(tinta(m,c*(1.10-.62*ve)*(1-.25*hu),er,come,min(1,.5+t*8)))
    return encaja(out,.475)
def humareda(sem,NF=8): # HUMO neutro: la misma simulación, sin calor; blanco arriba y gris abajo con vetas (se pinta con ImageColor3)
    global tinta; g0=tinta; L=[]
    def otra(m,c,er,come,nac=1,borde=1,hal=0):
        a=sm(come-.06,come+.10,gf(m,1.3)); s=gf(np.minimum(m,1.1),5); gy,gx=np.gradient(s); l=.80+.55*np.tanh((gy*-1.0+gx*-.45)*-26)*.55-.26*sm(.52,.80,gf(er,1.2))+.10*sm(.6,.2,er); return np.clip(l,.35,1),a*nac*.95
    tinta=otra
    try: L=explota(sem,NF=11,lob=.34,gir=60)
    finally: tinta=g0
    return [L[i] for i in(0,1,2,4,5,7,8,9)]
def fbmy(r,nx,ny,oct=4): # ruido que se repite en vertical (para que la llama corra en bucle): devuelve f(desplazamiento 0..1)
    L=[]
    for k in range(oct): a=r.standard_normal((ny*2**k,nx*2**k+6)); L.append(a)
    def f(s,dx=0.):
        o=np.zeros((N,N))
        for k,a in enumerate(L): n,m=a.shape; o+=mc(np.concatenate([a,a[:4]],0),[((Y/N+s)*n)%n,np.clip((X/N)*(m-6)+2.5+dx,0,m-1)],order=1)/1.75**k
        return o
    return f
def columna(sem,NF=11,bucle=5,ancho=.150):
    # LLAMARADA dibujada: cuerpo que se afina hacia arriba, lenguas que suben en bucle, puntas negras que se despegan
    r=np.random.default_rng(sem); f1=fbmy(r,7,3); f2=fbmy(r,11,4); f3=fbmy(r,5,2,2); out=[]; y=1-Y/N
    for j in range(NF):
        naz=min(1,(j+1)/3); muer=max(0,(j-2-bucle)/3); s=((j-3)%bucle)/bucle if 3<=j<3+bucle else j/bucle; w1=f3(s*1.0)*.055*y**.7+.018*np.sin(y*9-s*6.28); x=(X/N-.5)+w1; al=naz**.6
        a1=f1(s*1.)/1.6; a2=f2(s*2.)/1.6; yy=np.clip(y/al,0,2); w=ancho*(1.15-.14*np.cos(yy*3.2))*np.clip(1-yy*.98,0,1)**.55; b=1-np.abs(x+.020*a2*yy)/np.maximum(w,1e-3); d=np.clip(b,-1.5,1)+(.50*a1+.40*a2)*sm(.02,.75,yy)*1.15-.15*yy
        d-=1.5*muer*(.30+.70*sm(-.7,.8,a2+.6*a1))*(1.2-.6*yy); d=np.where(w<.004,-1,d)*sm(0,.03,y); h=np.clip(d,0,1)*1.75-.34*yy-.55*muer+.22*a2*yy; out.append(tinta(np.clip(d+.10,0,1.4)*(d>-.10),np.clip(h,0,1.6),np.full((N,N),.5),.17,1,.6,.42))
    return out
def encaja(out,lle=.44):
    Z=np.max([q[1]>.34 for q in out],0); yy,xx=np.where(Z); cx=cy=N/2; e=max(np.abs(xx-cx).max(),np.abs(yy-cy).max())/(N*lle); K=np.stack([(Y-N/2)*e+cy,(X-N/2)*e+cx]); b=np.minimum.reduce([X,Y,N-1-X,N-1-Y])/N; bo=sm(.002,.035,b)
    return [(mc(gf(k,.3*e),K,order=1,mode='nearest'),mc(gf(a,.3*e),K,order=1)*bo) for k,a in out]
def celda(x,w,h=None,caja=None): # recorta caja (x0,y0,x1,y1 en 0..1) a w×h
    h=h or w; x0,y0,x1,y1=caja or (0,0,1,1); n=x.shape[0]; yy=(y0+(np.arange(h)+.5)/h*(y1-y0))*n-.5; xx=(x0+(np.arange(w)+.5)/w*(x1-x0))*n-.5; f=(x1-x0)*n/w; return np.clip(mc(gf(x,.30*f),np.meshgrid(yy,xx,indexing='ij'),order=1,mode='nearest'),0,1).astype(np.float32)
def haz(a):
    k,s=a
    if k=='ex': return [np.stack([celda(q[0],256),celda(q[1],256)]) for q in explota(s)]
    if k=='hu': return [np.stack([celda(q[0],128),celda(q[1],128)]) for q in humareda(s)]
    if k=='pi':
        o=[]
        for q in columna(s): bo=sm(.0,.03,np.arange(256)/256)[:,None]*sm(0,.06,np.minimum(np.arange(128),127-np.arange(128))/128)[None]; o.append(np.stack([celda(q[0],128,256,(.25,.03,.75,1.)),celda(q[1],128,256,(.25,.03,.75,1.))*bo]))
        return o
if __name__=='__main__':
    import multiprocessing as mp,pickle,time
    t=time.time(); L=[('ex',s) for s in range(1,9)]+[('pi',s) for s in range(1,7)]+[('hu',s) for s in range(1,9)]
    with mp.Pool(4) as p: Z=p.map(haz,L,chunksize=1)
    pickle.dump(dict(zip(L,Z)),open('sim.pkl','wb')); print('listo',round(time.time()-t,1),'s')
