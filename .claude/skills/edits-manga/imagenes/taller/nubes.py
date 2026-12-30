# fotos de nubes -> texturas (tono, alfa) para usar como tarjetas 2.5D
import numpy as np,cv2
from PIL import Image
def ab(n,l=1500):
    m=Image.open(f'cielo/n{n}.jpg').convert('RGB');k=l/max(m.size);return np.asarray(m.resize((round(m.width*k),round(m.height*k)),Image.LANCZOS)).astype(np.float32)/255
def st(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def g(a):return a@np.array([.3,.59,.11],np.float32)
def pluma(h,w,l=.1,r=.1,t=.0,b=.12):
    x=np.linspace(0,1,w)[None];y=np.linspace(0,1,h)[:,None];f=np.ones((h,w),np.float32)
    if l:f*=st(x,.05,.05+l)
    if r:f*=st(1-x,.05,.05+r)
    if t:f*=st(y,.05,.05+t)
    if b:f*=st(1-y,.05,.05+b)
    return f
def nit(t,c=2.2):q=cv2.createCLAHE(c,(6,6)).apply((np.clip(t,0,1)*255).astype(np.uint8)).astype(np.float32)/255;return q
def guarda(n,t,a):
    Image.fromarray((np.dstack([t,t,t,a]).clip(0,1)*255).round().astype(np.uint8)).save(f'tex/{n}.png');print(n,t.shape)
# cielos de tormenta (opacos)
a=nit(g(ab(56)),3);guarda('cielo1',st(a,.12,.95)**1.5,np.ones_like(a))
a=nit(g(ab(41)),2.5);guarda('cielo2',st(a,.2,1.)**1.5,np.ones_like(a))
a=nit(g(ab(0)),2.5);guarda('cielo3',st(a,.12,1.)**1.4,np.ones_like(a))
# cúmulos con fondo recortado
c=ab(77);s=(c.max(-1)-c.min(-1))/(c.max(-1)+1e-3);m=st(cv2.GaussianBlur(1-s,(0,0),1.2),.28,.62);t=nit(g(c),2.4);guarda('cum1',st(t,.18,.95),m*pluma(*t.shape,.10,.10,.12,.2))
c=g(ab(51));m=st(cv2.GaussianBlur(c,(0,0),1.5),.27,.45);guarda('cum2',st(nit(c,2.6),.2,.98),m*pluma(*c.shape,.08,.10,.05,.18))
c=g(ab(12));m=st(cv2.GaussianBlur(c,(0,0),1.5),.24,.42);h=c.shape[0];m[:int(h*.33)]*=0;m[:, :]*=1;guarda('cum3',st(nit(c,2.6),.2,.95),m*pluma(*c.shape,.05,.10,0,.2))
c=g(ab(47));z=c[int(.3*len(c)):int(.68*len(c))];m=st(cv2.GaussianBlur(z,(0,0),2),.10,.34);guarda('cum4',st(nit(z,2.2),.1,.95),m*pluma(*z.shape,.10,.10,.12,.25))
# mar de nubes
c=g(ab(59));z=c[int(.44*len(c)):];h,w=z.shape;m=st(np.linspace(0,1,h)[:,None]*np.ones((1,w))+ .55*(cv2.GaussianBlur(z,(0,0),6)-.4),.02,.34);guarda('mar1',st(nit(z,2.4),.12,.92),m*pluma(h,w,.10,.10,.22,.1))
c=g(ab(52));z=c[int(.27*len(c)):];h,w=z.shape;m=st(np.linspace(0,1,h)[:,None]*np.ones((1,w))+ .55*(cv2.GaussianBlur(z,(0,0),6)-.4),.03,.36);guarda('mar2',st(nit(z,2.8),.15,.88),m*pluma(h,w,.10,.10,.22,.1))
