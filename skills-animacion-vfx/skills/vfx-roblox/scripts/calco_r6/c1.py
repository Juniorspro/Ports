"""caminata a mano, encimada al video. ciclo: fase 0 = pierna derecha bien adelante"""
import numpy as np; from PIL import Image,ImageDraw; from r6 import arma,TAM; from scipy.spatial.transform import Rotation as Ro
PW=29.; F0=44.
def E(y,x,z): return Ro.from_euler('YXZ',[y,x,z]).as_matrix()
def camina(f,c=None): # f en vueltas -> P,R (torso en el mundo; el resto relativo al torso)
    a=2*np.pi*f; C,S=np.cos,np.sin; c=c or {}
    g=lambda k,d:c.get(k,d); P=np.zeros((6,3)); R=np.zeros((6,3,3)); 
    tw=g('tw',.05)*C(a); R[0]=E(tw,-g('incl',.05),g('lad',.03)*S(a)); P[0]=[g('lat',.03)*S(a),.07*C(2*a)-.10,0]
    R[1]=E(-tw*.9,g('incl',.05)*.6,-.02*S(a)); P[1]=np.array([0,1.0,0])+R[1]@[0,.5,0]
    for s,k in((1,4),(-1,5)):
        b=a if s>0 else a+np.pi; q=g('pie',.60)*C(b)-.04+.10*C(2*b)*0; su=max(0,-S(b))**1.5 # vuelve por el aire
        L=E(-tw,q,s*g('abre',.0)); P[k]=np.array([s*.5,-1.0,0])+np.array([0,g('mete',.30)*su+.08*abs(C(b)),-.18*C(b)-.10*su])+L@[0,-1.,0]; R[k]=L
        b=a+np.pi+g('ade',-.45) if s>0 else a+g('ade',-.45); q=g('bra',.42)*C(b)+g('b0',.06); L=E(-s*.04,q,s*(g('ab',.035)+.045*C(b))); P[k-2]=np.array([s*1.0,.5,0])+np.array([s*.02,.03*C(b),-.10*C(b)])+L@[s*.5,-.5,0]; R[k-2]=L
    return P,R
def mundo(P,R): T=R[0]; return np.array([P[0]]+[P[0]+T@P[k] for k in range(1,6)]),np.array([T]+[T@R[k] for k in range(1,6)])
AR=[(a,b) for a in range(8) for b in range(8) if a<b and bin(a^b).count('1')==1]; EQ=np.array([[(i>>j&1)*2-1 for j in range(3)] for i in range(8)],float)
def cajas(d,P,R,cam,col=('white','yellow','cyan','cyan','lime','magenta')):
    for k in range(6):
        q=(EQ*TAM[k]/2@R[k].T+P[k]); s=cam(q)
        vis=set()
        for ax in range(3):
            for sg in(-1,1):
                n=R[k][:,ax]*sg; c=P[k]+n*TAM[k][ax]/2
                if cam.frente(c,n): vis|={(a,b) for a,b in AR if EQ[a][ax]==sg and EQ[b][ax]==sg}
        for a,b in vis: d.line([tuple(s[a]),tuple(s[b])],fill=col[k],width=2)
class Cam:
    def __init__(s,f,cx,cy,pit,yaw,dist,alto,x0=0): s.f,s.cx,s.cy=f,cx,cy; s.R=(Ro.from_euler('y',yaw)*Ro.from_euler('x',pit)).as_matrix(); s.o=np.array([0,alto,0])-s.R@np.array([0,0,-dist]); s.o=s.o+s.R@np.array([x0,0,0])
    def __call__(s,q): v=(q-s.o)@s.R; return np.stack([s.cx+s.f*v[:,0]/-v[:,2],s.cy-s.f*v[:,1]/-v[:,2]],1)
    def frente(s,c,n): return (s.o-c)@n>0
if __name__=='__main__':
    fr=[44,47,50,54,58,62,66,70]; e=2.2; o=Image.new('RGB',(4*400,4*500)); 
    for j,i in enumerate(fr):
        im=Image.open(f'../c/{i:04d}.jpg').convert('RGB').crop((205,175,365,375)); im=im.resize((400,500)); y=j//4*2; o.paste(im,(j%4*400,y*500)); im2=im.copy(); d=ImageDraw.Draw(im2); P,R=mundo(*camina((i-F0)/PW))
        cm=Cam(731*2.5,(288-205)*2.5,(512-310-175)*2.5,.0137,np.pi+.09,24.6,1.66,.03); cajas(d,P,R,cm); o.paste(im2,(j%4*400,(y+1)*500)); d=ImageDraw.Draw(o); d.text((j%4*400+5,y*500+5),str(i),fill='yellow')
    o.save('vc.jpg',quality=88)
