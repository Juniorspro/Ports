"""lamina_poses.py [salida.jpg] : dibuja TODAS las poses de puntos.py (brazos codo→mano, piernas rodilla→pie) con sus dos puntas marcadas.
La línea de puntos es la parte del cuerpo que en R6 no se ve pero existe: hombro→codo y cadera→rodilla. Punto claro = codo o rodilla; punto de color = mano o pie."""
import sys,os,math,numpy as np,cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from puntos import BR,PI,orienta,loc
from horno import pinta,Cam,H0
W,H,COL=300,330,8
def celda(nom,v,br):
    im=np.full((H*2,W*2,3),(196,190,184),np.uint8); T=np.array([0,3.,0]); I=np.eye(3)
    k,l=loc(v[:3],1)+T,loc(v[3:6],1)+T; d=(l-k)/np.linalg.norm(l-k); R=np.stack([I,I]+[I]*4); p=np.array([T,T+[0,1.6,0]]+[[0,-90,0]]*4,float); L=np.ones(6)
    q=2 if br else 4; R[q]=orienta(d,1,v[6]); p[q]=l-d; e=np.array([0,3.05 if br else 2.75,0]); D=15.2; az=math.radians(52); cam=Cam(e+D*np.array([math.sin(az),.16,-math.cos(az)]),e,33)
    x=[np.array([[a,0,-5.],[a,0,5.]]) for a in range(-5,6,2)]+[np.array([[-5.,0,a],[5.,0,a]]) for a in range(-5,6,2)]
    for s in x: t,_=cam.pr(s,W*2,H*2); cv2.line(im,tuple(map(int,t[0])),tuple(map(int,t[1])),(178,172,166),2,cv2.LINE_AA)
    pinta(im,cam,[(R,p,L)])
    o=T+np.array([1.,.55,0] if br else [.5,-1.,0]); codo=l-d*2; t,_=cam.pr(np.stack([o,codo,l]),W*2,H*2)
    for a in np.linspace(0,1,9)[:-1]: b=a+.07; cv2.line(im,tuple(map(int,t[0]+(t[1]-t[0])*a)),tuple(map(int,t[0]+(t[1]-t[0])*b)),(40,40,40),5,cv2.LINE_AA)
    c=(40,200,120) if br else (60,60,235)
    for j,cc,r in((0,(90,90,90),8),(1,(250,250,250),13),(2,c,13)): z=tuple(map(int,t[j])); cv2.circle(im,z,r+4,(20,20,20),-1,cv2.LINE_AA); cv2.circle(im,z,r,cc,-1,cv2.LINE_AA)
    im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA); cv2.rectangle(im,(0,0),(W,30),(38,34,32),-1); cv2.putText(im,nom,(9,21),0,.62,(245,245,245),1,cv2.LINE_AA); return im
def franja(t): im=np.full((46,W*COL,3),(28,24,22),np.uint8); cv2.putText(im,t,(14,31),0,.85,(120,220,255),2,cv2.LINE_AA); return im
def main():
    F=[]
    for t,B,br in(('BRAZO = CODO (blanco) -> MANO (verde)     linea de puntos: el brazo de arriba, que no se ve pero existe',BR,1),('PIERNA = RODILLA (blanco) -> PIE (rojo)     linea de puntos: el muslo, que no se ve pero existe',PI,0)):
        C=[celda(n,v,br) for n,v in B.items()]; C+=[np.full((H,W,3),(28,24,22),np.uint8)]*(-len(C)%COL); F+=[franja(t)]+[np.hstack(C[i:i+COL]) for i in range(0,len(C),COL)]
    o=sys.argv[1] if len(sys.argv)>1 else 'poses.jpg'; cv2.imwrite(o,np.vstack(F),[cv2.IMWRITE_JPEG_QUALITY,88]); print(o,len(BR),'brazos',len(PI),'piernas')
if __name__=='__main__': main()
