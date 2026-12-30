"""toma.py : el reloj (congelados del golpe y camara lenta) y la camara. Todo se escribe en cuadros de la coreografia; el reloj lo pasa a cuadros de video (60)."""
import math,numpy as np
from scipy.interpolate import PchipInterpolator as PC
N=452
PARA={58:2,67:2,73:3,104:4,112:3,142:6,240:7,293:8,301:5}          # congelado: cuadros de video clavados en el contacto (con una deriva minima)
LENTO=[(219,235.5,.42),(284,291,.42)]                               # desde, hasta, velocidad
def reloj():
    T=[]; t=0.; hechos=set()
    while t<N:
        for f,n in PARA.items():
            if f not in hechos and t>=f-1e-6: t=float(f); hechos.add(f); T+=[t+.035*k for k in range(n)]; t+=.035*n
        T.append(t); v=1.
        for a,b,q in LENTO:
            if a<t<b: e=min(1,(t-a)/2.5,(b-t)/1.8); v=1-(1-q)*max(0,e)
        nx=t+v; m=[f for f in PARA if f not in hechos and t<f<nx]; t=min([nx]+[float(f) for f in m])
    return np.array(T)
T=reloj()
def video(f): return int(np.argmin(np.abs(T-f)))                    # cuadro de la coreografia -> cuadro de video
# tomas: (desde, [(cuadro, camara X y u, mira X y u, angulo vertical, inclinacion)])
TOMAS=[
 (0,[(0,-2.4,1.5,12.2,-.35,2.5,0,40,-2),(20,-3.2,1.25,11.4,-1.0,2.4,0,40,-4),(40,-4.3,1.0,10.0,-2.1,2.3,0,42,-6),(50,-1.2,1.2,10.2,.6,2.5,0,42,-2),(58,2.0,1.35,9.8,2.6,2.7,0,40,4),(67,2.6,1.35,9.2,3.0,2.7,0,40,3),(75,3.2,1.5,9.2,3.6,2.8,0,40,5),(93,3.4,1.7,9.4,3.5,2.75,0,39,0),(104,3.7,1.1,8.4,3.2,2.6,0,40,-6),(116,3.5,1.2,8.9,2.9,2.7,0,40,-3),(130,3.0,1.0,9.0,2.6,2.7,0,40,4),(138,2.7,.9,8.7,2.4,2.75,0,39,6),(142,2.4,.9,8.8,2.0,2.7,0,41,-5),(148,1.6,.85,8.8,-.8,2.5,0,46,-3),(156,-.4,.8,8.0,-4.6,2.15,0,44,2),(165,-1.9,.8,7.0,-5.9,2.0,0,41,3),(177,-2.5,.85,6.1,-6.5,2.0,0,37,1),(190,-2.8,.9,5.6,-6.6,2.0,0,35,-1)]),
 (188.5,[(188,-13.0,2.6,5.8,-2.2,2.3,-.5,34,-3),(204,-12.7,2.1,5.8,-3.0,2.5,-.5,36,-4),(214,-12.4,1.7,5.9,-3.8,3.1,-.4,38,-6),(220,-12.3,1.6,5.9,-4.2,3.4,-.4,38,-6)]),
 (218.5,[(218,-5.0,1.7,10.4,-5.0,3.4,0,42,-4),(227,-5.1,1.4,9.6,-5.2,3.1,0,42,-6),(236,-5.0,1.1,9.0,-5.1,2.9,0,42,-7),(240,-5.0,1.1,9.4,-4.8,3.2,0,43,6),(248,-4.6,1.3,10.8,-4.4,4.4,0,49,5),(260,-4.3,1.8,12.0,-4.1,5.2,0,51,2),(268,-4.0,3.6,12.2,-3.8,6.4,0,48,0),(276,-3.5,6.6,11.6,-3.2,8.7,0,44,-3),(284,-3.2,8.6,10.8,-2.9,10.4,0,44,-7),(290,-3.1,9.2,10.6,-2.8,10.7,0,45,-8),(293,-3.0,9.3,10.0,-2.7,9.9,0,42,-9),(300,-2.7,8.8,10.2,-2.4,8.4,0,44,-4)]),
 (295.5,[(295,1.8,.8,10.6,-.9,3.4,0,48,5),(301,1.7,.7,10.4,-.8,2.2,0,46,6),(312,1.4,.75,10.2,-.9,2.2,0,45,3),(326,.6,.8,9.8,-1.2,1.9,0,42,1),(356,.2,.85,9.4,-1.4,1.9,0,40,0)]),
 (352.5,[(352,2.2,.75,8.2,-2.4,2.1,0,38,-3),(380,1.7,.7,7.9,-2.5,2.6,0,38,-3),(410,1.2,.7,7.6,-2.6,2.7,0,37,-2),(452,.7,.75,7.2,-2.7,2.8,0,36,-1)])]
GOLPE={58:.35,67:.35,73:.5,104:.6,112:.6,142:1.0,240:1.15,293:1.1,301:1.5,315:.35,321.5:.45}   # sacudon: envion y vuelta, proporcional a la importancia
DIRE={58:(1,0),67:(1,0),73:(1,.2),104:(-1,.1),112:(-1,0),142:(-1,-.1),240:(.3,1),293:(.3,-1),301:(0,-1),315:(0,-1),321.5:(0,-1)}
CORTES=[video(t[0]) for t in TOMAS[1:]]
def toma(v): f=T[v]; return max(i for i,t in enumerate(TOMAS) if f>=t[0]-1e-6)
def camara(v):
    """cuadro de video -> (ojo, matriz columnas derecha/arriba/atras, angulo vertical) en el mundo de la coreografia (x=u, y, z=-X)"""
    f=T[v]; K=np.array(TOMAS[toma(v)][1],float); q=PC(K[:,0],K[:,1:],axis=0)(np.clip(f,K[0,0],K[-1,0]))
    t=v/60; q[0:3]+=np.array([.035*math.sin(t*1.9)+.02*math.sin(t*4.3+1),.03*math.sin(t*2.3+2),.02*math.sin(t*1.3)]); q[7]+=.25*math.sin(t*1.7+.6)
    o=np.array([q[2],q[1],-q[0]]); m=np.array([q[5],q[4],-q[3]]); z=o-m; z/=np.linalg.norm(z); x=np.cross((0,1,0),z); x/=np.linalg.norm(x); y=np.cross(z,x); r=math.radians(q[7]); x,y=x*math.cos(r)+y*math.sin(r),y*math.cos(r)-x*math.sin(r)
    dx=dy=0
    for g,w in GOLPE.items():
        d=v-video(g)
        if 0<=d<26: e=w*.17*math.exp(-d/5.5)*math.cos(d*1.05); dx+=e*DIRE[g][0]; dy+=e*DIRE[g][1]
    return o+x*dx+y*dy,np.stack([x,y,z],1),q[6]
if __name__=='__main__': print(len(T),'cuadros de video',len(T)/60,'s','cortes',CORTES)
