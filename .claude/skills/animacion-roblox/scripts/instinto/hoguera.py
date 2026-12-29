"""hoguera.py : el fuego blanco gigante de la segunda ulti. 6 dibujos de 1024 (blanco con transparencia) → ui3/arte_n/hoguera1..6"""
import numpy as np; from PIL import Image,ImageDraw,ImageFilter; from concurrent.futures import ProcessPoolExecutor as PP
from scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
D='../ui3/arte_n/'; N=1024; S=2
def lengua(d,x,y,a,L,w,cur,val,punta=1.25,onda=0): # una lengua de fuego: ancha abajo, curva, termina en punta
    n=64; P=[(x,y)]; A=[a]
    for i in range(n):
        s=i/n; a+=(cur*(.35+1.3*s)+onda*np.sin(s*9))/n; P.append((P[-1][0]+np.cos(a)*L/n,P[-1][1]-np.sin(a)*L/n)); A.append(a)
    iz,de=[],[]
    for i,((px,py),q) in enumerate(zip(P,A)):
        s=i/n; g=w*(1-s)**punta*(1+.5*np.sin(np.pi*min(1,s*1.5))); iz.append((px-np.sin(q)*g,py-np.cos(q)*g)); de.append((px+np.sin(q)*g,py+np.cos(q)*g))
    d.polygon([(int(a*S),int(b*S)) for a,b in iz+de[::-1]],fill=int(val))
def capa(r,n,lar,anc,val,abre,base=(512,905),ab=250,curva=1.9):
    im=Image.new('L',(N*S,N*S)); d=ImageDraw.Draw(im)
    for i in range(n):
        q=(i+.5+r.uniform(-.35,.35))/n*2-1; x=base[0]+q*ab*r.uniform(.8,1.05); y=base[1]-r.uniform(0,150)*(1-abs(q)); a=np.pi/2-q*abre*r.uniform(.75,1.2)
        L=lar*(1-.50*abs(q)**1.5)*r.uniform(.66,1.08); lengua(d,x,y,a,L,anc*r.uniform(.6,1.25)*(1-.35*abs(q)),curva*q*r.uniform(-.5,1.2)+r.uniform(-.5,.5),val*r.uniform(.75,1.),r.uniform(.8,1.25),r.uniform(-.8,.8))
    return np.asarray(im.resize((N,N),Image.LANCZOS),float)/255
def huecos(r,I,n,lim): # aire entre las lenguas: gotas negras que siguen la subida
    im=Image.new('L',(N*S,N*S)); d=ImageDraw.Draw(im)
    for _ in range(n):
        q=r.uniform(-1,1); y=r.uniform(*lim); lengua(d,512+q*300,y,np.pi/2-q*.55,r.uniform(90,230),r.uniform(12,34),q*1.2,255*r.uniform(.5,1),1.0,r.uniform(-1,1))
    return I*(1-gf(np.asarray(im.resize((N,N),Image.LANCZOS),float)/255,2.4)*.92)
def tuerce(I,r,am,es): # deja el borde vivo
    dx,dy=(gf(r.normal(size=(N,N)),es)*es*am*3.5 for _ in(0,1)); Y,X=np.mgrid[0:N,0:N]; return mc(I,[Y+dy,X+dx],order=1,mode='constant')
def dibujo(k):
    r=np.random.default_rng(311+k*17); ab=[205,250,190,265,225,240][k]; Y,X=np.mgrid[0:N,0:N]
    fondo=huecos(r,capa(r,12,860,104,130,.66,ab=ab*1.15,curva=2.4),11,(200,620)); medio=huecos(r,capa(r,13,760,82,215,.56,ab=ab*1.05),10,(220,560)); lleno=capa(r,15,620,80,255,.44,ab=ab*.9,curva=1.2)
    hilos=capa(r,9,700,20,200,1.05,ab=ab*1.3,curva=3.6)
    cu=np.exp(-(((X-512)/(ab*.92))**2+((Y-690)/250)**2)**1.7)
    I=1-(1-.62*tuerce(gf(fondo,2.2),r,5,22))*(1-.85*tuerce(gf(medio,1.6),r,5,18))*(1-tuerce(gf(lleno,1.8),r,4,16))*(1-.75*tuerce(gf(hilos,1.0),r,7,24))*(1-cu)
    I=np.clip(I+gf(I,14)*.16+gf(I,44)*.14,0,1); y=Y/N; I*=np.clip((N-40-Y)/130,0,1)**.8*np.clip(Y/90,0,1)*np.clip(np.minimum(X,N-X)/70,0,1); I*=.55+.45*np.clip((y-.05)/.45,0,1)
    a=(np.clip(I*1.04,0,1)*255).astype('uint8'); Image.fromarray(np.dstack([np.full_like(a,255)]*3+[a]),'RGBA').save(f'{D}hoguera{k+1}.png',optimize=True); return a
if __name__=='__main__':
    with PP(4) as e: A=list(e.map(dibujo,range(6)))
    Image.fromarray(np.vstack([np.hstack([a[::2,::2] for a in A[i:i+3]]) for i in(0,3)])).save('v/hoguera.jpg')
