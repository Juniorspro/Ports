"""dibujos del aura nueva (la del video de 4 s): gotas, fogon, rulo, lluvia → ui3/arte_n"""
import numpy as np; from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
R=np.random.default_rng(7); D='../ui3/arte_n/'
def ruido(h,w,sy,sx,s):
    r=np.random.default_rng(s).normal(size=(h,w)); z=gf(r,(sy,sx),mode='wrap'); z-=z.min(); return z/z.max()
def ramp(I,cs): # I 0..1 → color
    x=np.linspace(0,1,len(cs)); c=np.array(cs,float); return np.stack([np.interp(I,x,c[:,k]) for k in range(3)],-1)
def guarda(n,rgb,a): Image.fromarray(np.dstack([np.clip(rgb,0,255),np.clip(a,0,1)*255]).astype('uint8'),'RGBA').save(D+n+'.png'); print(n)
AZ=[(38,28,226),(70,66,255),(132,136,255),(214,222,255),(255,255,255),(255,255,255)]
# gotas: fila 0 = 8 celdas 128x512 (4 rayitas, 4 orbes) · fila 1 = 4 celdas 256x512 (2 columnas de luz, brillo redondo, destello largo)
G=np.zeros((1024,1024))
Y,X=np.mgrid[0:512,0:128]; u=(X-63.5)/64; v=(Y-255.5)/256
for k in range(4):
    w=[.075,.055,.10,.065][k]; al=[.62,.86,.46,.74][k]; e=np.clip(1-np.abs(v/al)**2.2,0,1)
    n=.8+.2*ruido(512,128,26,4,k+3); I=np.exp(-(u/w)**2)*e*1.25*n+.42*np.exp(-(u/(w*3.4))**2)*e**1.5; G[0:512,k*128:k*128+128]=I
for k in range(4):
    a,b=[(.20,.34),(.16,.44),(.24,.30),(.18,.52)][k]; r=np.sqrt((u/a)**2+(v/b)**2); q=np.exp(-r**2*1.3)*1.5; c=np.exp(-(u/.05)**2)*np.clip(1-np.abs(v/.94),0,1)**1.6*.75
    I=q+c+.42*np.exp(-((u/(a*2.6))**2+(v/(b*1.8))**2)); I*=np.clip(1-np.abs(u),0,1)**.6*np.clip((1-np.abs(v))*6,0,1); G[0:512,512+k*128:640+k*128]=I
Y,X=np.mgrid[0:512,0:256]; u=(X-127.5)/128; y=Y/511
for k in range(2): # la columna: fina arriba, ancha y encendida abajo
    w=.018+.13*y**(2.1+k*.6); I=1.6*np.exp(-(u/w)**2)+.75*np.exp(-(u/(w*2.6))**2)*(.25+.75*y); I*=np.clip(y*7,0,1)*np.clip((1-y)*9,0,1); G[512:,k*256:k*256+256]=I
v=(Y-255.5)/256; r=np.sqrt(u**2+v**2); G[512:,512:768]=np.clip(1-r,0,1)**2.6*1.1
G[512:,768:]=(1.5*np.exp(-(u/.03)**2)+.5*np.exp(-(u/.12)**2))*np.clip(1-np.abs(v),0,1)**1.4+1.2*np.exp(-(u**2+v**2)/.012)
guarda('gotas',ramp(np.clip(G/1.25,0,1)**.8,AZ),np.clip(G*1.05,0,1))
# fogon: 4 dibujos de luz al rojo blanco con flecos de humo azul violeta, más ancho que alto
O=np.zeros((1024,1024,4)); Y,X=np.mgrid[0:512,0:512]; x=(X-255.5)/256; y=(Y-255.5)/256
for k in range(4):
    n1=ruido(512,512,9,26,20+k)-.5; n2=ruido(512,512,26,60,40+k)-.5; xx=x+n2*.30; yy=y+n1*.34+n2*.22
    r=np.sqrt((xx/.44)**2+(yy/.23)**2); N=np.exp(-r**2*1.25)*1.9; an=np.arctan2(yy*1.7,xx); rr=np.sqrt(x**2+(y*1.5)**2)
    pu=np.zeros_like(x); g=np.random.default_rng(60+k)
    for j in range(26):
        a=g.uniform(-np.pi,np.pi); a=a*.5 if g.random()<.5 else np.pi-a*.42; d=np.angle(np.exp(1j*(an-a))); L=g.uniform(.45,.95); pu+=np.exp(-(d/g.uniform(.03,.08))**2)*np.clip(1-rr/L,0,1)**1.5*g.uniform(.4,1)
    h=np.clip(ruido(512,512,13,13,80+k)*1.9-.55,0,1); H=np.exp(-((xx/.72)**2+((yy+.06)/.46)**2)*1.5)*h*.85
    bo=np.clip(np.minimum(1-np.abs(x),1-np.abs(y))*7,0,1); I=(N+pu*.62+H)*bo; j=np.clip(I/1.35,0,1); i0,j0=k//2*512,k%2*512
    O[i0:i0+512,j0:j0+512,:3]=ramp(j**.85,[(44,30,214),(66,54,250),(112,108,255),(190,196,255),(255,255,255),(255,255,255),(255,255,255)]); O[i0:i0+512,j0:j0+512,3]=np.clip(I*1.02,0,1)
guarda('fogon',O[...,:3],O[...,3])
# lluvia: velo azul de rayitas verticales; repite para arriba. Va dentro de velo()
a=ruido(512,512,40,2.2,5); b=ruido(512,512,80,7,6); c=ruido(512,512,90,34,9); I=np.clip((a-.44)*3.4,0,1)*.9+np.clip((b-.42)*2.4,0,1)*.6; I*=np.clip(c*1.9-.35,0,1); fi=np.clip((ruido(512,512,26,1.1,12)-.60)*7,0,1)
x=np.linspace(-1,1,512); co=np.clip((1-np.abs(x))*2.4,0,1)**1.2; I=(I+fi*.8)*co; I=np.vstack([I,I]); guarda('lluvia',ramp(np.clip(I/1.5,0,1),[(10,26,190),(26,62,255),(70,120,255),(150,186,255),(236,242,255)]),np.clip(I*.92,0,1))
# rulos: 8 celdas de 256, trazos que se enroscan (humo dibujado)
S=4; im=Image.new('L',(1024*S,512*S)); d=ImageDraw.Draw(im); g=np.random.default_rng(15)
def camino(a,curv): # curva cuya vuelta cambia de a poco; vuelve los puntos
    n=90; P=[(0.,0.)]
    for i in range(n): s=i/n; a+=np.interp(s,np.linspace(0,1,len(curv)),curv)/n; P.append((P[-1][0]+np.cos(a)/n,P[-1][1]-np.sin(a)/n))
    return np.array(P)
FO=[[(1.2,[1,3,-5,-9]),(1.9,[-1,-6,5,8])],[(2.2,[-5,-1,6,11]),(1.0,[3,6,-8,-3])],[(.9,[2,7,12,14]),(2.0,[-3,-4,6,2])],[(1.6,[-7,4,9,-4]),(1.2,[6,-3,-9,-12])],
    [(2.4,[-4,-8,-3,9]),(1.3,[1,5,10,6])],[(1.0,[5,2,-8,-13]),(1.9,[-2,-7,-2,7])],[(1.7,[8,-6,-10,3]),(2.3,[-6,-9,2,10])],[(1.4,[-3,7,12,5]),(.8,[4,8,-2,-10])]]
for k in range(8):
    T=[camino(a,c)*(1 if j==0 else .8)+(0 if j==0 else np.array([.16,.05])) for j,(a,c) in enumerate(FO[k])]; Q=np.vstack(T); lo,hi=Q.min(0),Q.max(0); e=176/max(hi-lo); o=np.array([k%4*256+128,k//4*256+128])-(lo+hi)/2*e
    for j,P in enumerate(T):
        for i in range(len(P)-1):
            for r in np.linspace(0,1,8):
                x,y=(P[i]*(1-r)+P[i+1]*r)*e+o; s=(i+r)/90; w=(6.4 if j==0 else 4.4)*np.sin(np.pi*min(1,.05+s*.97))**.7*(1+.4*np.sin(s*15+k)); d.ellipse([(x-w)*S,(y-w)*S,(x+w)*S,(y+w)*S],fill=255)
I=np.asarray(im.resize((1024,512),Image.LANCZOS),float)/255; h=np.clip(ruido(512,1024,8,8,31)*2-.35,.15,1); I=I*h
gl=np.zeros_like(I)
for i in range(2):
    for j in range(4): s=np.s_[i*256:i*256+256,j*256:j*256+256]; gl[s]=gf(I[s],7)*1.5+gf(I[s],2.4)*.8
T=I+gl*.8; guarda('rulo',ramp(np.clip(T/1.5,0,1),[(30,40,210),(44,70,255),(96,130,255),(180,200,255)]),np.clip(T*.95,0,1))
# hoja para mirar sobre oscuro
f=lambda n,t:Image.alpha_composite(Image.new('RGBA',t,(24,22,34,255)),Image.open(D+n+'.png').resize(t)).convert('RGB')
H=Image.new('RGB',(1800,560)); H.paste(f('gotas',(560,560)),(0,0)); H.paste(f('fogon',(560,560)),(565,0)); H.paste(f('lluvia',(280,560)),(1130,0)); H.paste(f('rulo',(380,190)).resize((380,190)),(1415,0)); H.save('v/dib.jpg',quality=88)
