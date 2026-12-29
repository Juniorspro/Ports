"""tubo.py : dibujos del tubo de luz del despertar y del velo pegado al cuerpo. Todo blanco con opacidad: el color se elige en el juego"""
import cv2,numpy as np
O='ui3/arte_n/'; rng=np.random.default_rng(7)
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def ruido(w,h,cx,cy,ty=True): # ruido suave que repite en los dos sentidos: cx por cy celdas
    g=rng.random((cy,cx)).astype('f4'); g=np.pad(g,((0,2),(0,2)),mode='wrap'); x=np.arange(w)*cx/w; y=np.arange(h)*cy/h
    xi,yi=x.astype(int),y.astype(int); fx=x-xi; fy=y-yi; fx=fx*fx*(3-2*fx); fy=(fy*fy*(3-2*fy))[:,None]
    return (g[yi][:,xi]*(1-fx)+g[yi][:,xi+1]*fx)*(1-fy)+(g[yi+1][:,xi]*(1-fx)+g[yi+1][:,xi+1]*fx)*fy
def png(n,a,c=None):
    a=np.clip(a,0,1); h,w=a.shape; im=np.full((h,w,4),255,'uint8'); im[...,3]=(a*255).round()
    if c is not None: im[...,:3]=np.clip(c,0,255)
    cv2.imwrite(O+n+'.png',im)
# tubo: núcleo lleno y bordes que se deshacen en hebras verticales
W,H=512,1024; x=np.abs(np.linspace(-1,1,W)); f=ruido(W,H,60,3)*.6+ruido(W,H,130,4)*.4; b=ruido(W,H,2,5)*.05
png('tubo',np.maximum(1-ss(.26,.40,x+b),(1-ss(.26,1,x))**1.7*(.30+.75*f)))
# falda: campana de luz en la base, con humo barrido hacia los costados
W,H=1024,512; X=np.abs(np.linspace(-1,1,W)); Y=np.linspace(1,0,H)[:,None]; n=ruido(W,H,7,4)*.6+ruido(W,H,16,9)*.4; top=.06+.94*np.exp(-(X/.17)**.95)+.10*(1-X)**2
a=(1-ss(.62,1.25,Y/top+(n-.5)*.55))*(1-ss(.72,1,X))*ss(0,.10,Y); png('falda',cv2.GaussianBlur(a.astype('f4'),(0,0),5))
# cinta: a lo largo de X, bordes barridos
W,H=1024,256; y=np.linspace(-1,1,H)[:,None]; n=ruido(W,H,5,22)*.6+ruido(W,H,9,48)*.4; b=(ruido(W,H,6,2)-.5)*.5
png('cintal',(1-ss(.0,.92,np.abs(y+b*.45)))**1.1*(.62+.85*n)*(1-ss(.75,1,np.abs(y))))
# radial: haces en abanico, centro tapado de blanco
N=1024; g=np.linspace(-1,1,N); Xx,Yy=np.meshgrid(g,g); R=np.hypot(Xx,Yy); an=(np.arctan2(Yy,Xx)/(2*np.pi)+.5)
def anillo(n): v=rng.random(n); v=np.append(v,v[0]); u=an*n; i=np.clip(u.astype(int),0,n-1); k=u-i; k=k*k*(3-2*k); return v[i]*(1-k)+v[i+1]*k
q=anillo(17)*.5+anillo(41)*.32+anillo(96)*.18; q=ss(.42,.72,q); a=np.maximum(q*(1-ss(.55,1,R)),1-ss(.05,.42,R+.16*(q-.5))); png('radial',cv2.GaussianBlur(a.astype('f4'),(0,0),2.2))
q=anillo(23)*.6+anillo(60)*.4; q=ss(.50,.66,q); a=q*ss(.10,.26,R)*(1-ss(.62,1,R)); png('vetas',cv2.GaussianBlur(a.astype('f4'),(0,0),1.6))
# púas: estrella de cristal, dos dibujos
def puas(sem,N=512,S=4):
    r=np.random.default_rng(sem); M=N*S; m=np.zeros((M,M),'uint8'); c=np.array([M/2,M*.60])
    for i in range(11):
        t=np.radians(-90+(i-5)*21+r.uniform(-8,8)); L=M*r.uniform(.38,.60)*(1 if i%2==0 else .62); an_=M*r.uniform(.022,.046); d=np.array([np.cos(t),np.sin(t)*.92]); p=np.array([-d[1],d[0]])
        cv2.fillPoly(m,[np.round(np.array([c+d*L,c+d*L*.30+p*an_,c-d*M*.03,c+d*L*.30-p*an_])).astype(np.int32)],255,cv2.LINE_AA)
    m=cv2.resize(m,(N,N),interpolation=cv2.INTER_AREA).astype('f4')/255; return np.maximum(m,cv2.GaussianBlur(m,(0,0),9)*.8+cv2.GaussianBlur(m,(0,0),26)*.7)
png('puas',np.hstack([puas(3),puas(11)]))
# foco: disco fuera de foco · orbe: esfera con anillo
N=256; g=np.linspace(-1,1,N); R=np.hypot(*np.meshgrid(g,g)); png('foco',np.hstack([(1-ss(.78,.92,R))*(.55+.35*ss(.4,.86,R)),np.maximum(np.exp(-(R/.20)**2),.75*np.exp(-((R-.52)/.09)**2)+.30*np.exp(-(R/.6)**2))*(1-ss(.8,1,R))]))
# velo: luz pegada al cuerpo; hebras verticales que suben. Repite cada 512 de alto
W,H=512,512; x=np.linspace(-1,1,W); f=ruido(W,H,38,2)*.5+ruido(W,H,84,3)*.5; b=(ruido(W,H,1,3)*0+ruido(W,H,14,2)-.5)*.34
a=(1-ss(.34,.98,np.abs(x)+b))*(.34+1.0*ss(.22,.80,f)); a=cv2.GaussianBlur(np.vstack([a]*3).astype('f4'),(0,0),1.4)[H:2*H]; png('velo',np.vstack([a,a]))
L=[]
for k in('tubo','falda','cintal','radial','vetas','puas','foco','velo'):
    m=cv2.imread(O+k+'.png',-1).astype('f4'); a=m[...,3:]/255; v=m[...,:3]*a+np.array((70,44,40))*(1-a); h,w=v.shape[:2]; e=min(470/w,470/h); v=cv2.resize(v,(int(w*e),int(h*e)),interpolation=cv2.INTER_AREA); z=np.zeros((480,480,3),'f4'); z[5:5+v.shape[0],5:5+v.shape[1]]=v; L.append(z)
cv2.imwrite('ui3/ref/z.jpg',np.vstack([np.hstack(L[:4]),np.hstack(L[4:])]))
