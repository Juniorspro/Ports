"""Botón del salto cargado, dibujado a tinta cuadro por cuadro (9 de carga + 7 del tope) y 8 rayos sueltos.
Todo son figuras planas con contorno grueso; los puntos definidos a mano, sin degradés."""
import math,random; import numpy as np; from PIL import Image,ImageDraw
S=4; C=256; HT=1.92; H=1.72 # la celda abarca 1.72 radios para cada lado
h=lambda s:tuple(int(s[i:i+2],16) for i in(1,3,5))
NE=h('#0e0422'); BL=h('#ffffff'); AM=h('#ffd51c'); AM2=h('#ff9d0a'); CRE=h('#fff6c9')
VI=[h(c) for c in('#2f119e','#4a1fd0','#6b2ff0','#9145ff','#b566ff','#d98cff','#f6baff')]
FON=h('#1d0b45'); PUN=h('#3a1a86')
class L:
    def __init__(s,w=C,H_=C,ux=None,ox=None,oy=None):
        s.w,s.hh=w*S,H_*S; s.i=Image.new('RGBA',(s.w,s.hh),(*NE,0)); s.d=ImageDraw.Draw(s.i); s.u=ux or C*S/2/H; s.ox=s.w/2 if ox is None else ox*S; s.oy=s.hh/2 if oy is None else oy*S
    def P(s,L_): return [(s.ox+x*s.u,s.oy+y*s.u) for x,y in L_]
    def p(s,L_,c): s.d.polygon(s.P(L_),fill=(*c,255)); return s
    def borde(s,L_,w,c=NE,tope=3.4): # contorno con esquinas en punta (inglete) para que parezca plumín
        q=infla(L_,w,tope); return s.p(q,c)
    def pega(s,o,m): s.i.paste(o.i,(0,0),m); s.d=ImageDraw.Draw(s.i)
    def fin(s):
        a=np.asarray(s.i).astype(np.float32); al=a[...,3:]/255; pm=np.concatenate([a[...,:3]*al,al],2); H_,W=pm.shape[:2]; pm=pm.reshape(H_//S,S,W//S,S,4).mean((1,3)); rgb=np.where(pm[...,3:]>.004,pm[...,:3]/np.maximum(pm[...,3:],1e-4),np.array(NE,np.float32)); return np.concatenate([rgb,pm[...,3:]*255],2).round().clip(0,255).astype(np.uint8)
def area(P): return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(P,P[1:]+P[:1]))/2
def infla(P,w,tope=3.4): # contorno parejo con esquinas en punta (inglete)
    from shapely.geometry import Polygon; q=Polygon(P).buffer(0)
    if q.is_empty: return P
    q=q.buffer(w,join_style=2,mitre_limit=tope); q=max(q.geoms,key=lambda g:g.area) if hasattr(q,'geoms') else q; return list(q.exterior.coords)[:-1]
def circ(r,n=72,onda=0,sem=0,x=0,y=0): g=random.Random(sem); f=[g.uniform(0,6.28) for _ in range(3)]; return [(x+math.cos(a)*q,y+math.sin(a)*q) for i in range(n) for a in(2*math.pi*i/n,) for q in(r*(1+onda*(math.sin(2*a+f[0])*.5+math.sin(3*a+f[1])*.3+math.sin(5*a+f[2])*.2)),)]
RAYO=[(.24,-.80),(-.50,.13),(-.09,.10),(-.30,.82),(.52,-.17),(.10,-.13),(.40,-.72)] # el del medio
LUZ=[(.20,-.68),(-.33,.03),(-.17,.02),(.27,-.60)] # brillo del filo izquierdo
SOM=[(.42,-.12),(-.22,.62),(-.12,.27),(.20,-.02),(.18,-.08)] # sombra del filo de abajo
def gira(P,a=0,k=1,x=0,y=0): c,s=math.cos(a),math.sin(a); return [((px*c-py*s)*k+x,(px*s+py*c)*k+y) for px,py in P]
def zig(P,W): # rayo suelto: línea quebrada que se afina, con el escalón típico del dibujo de historieta
    I,D=[],[]; n=len(P)
    for i,(x,y) in enumerate(P):
        a=P[max(0,i-1)]; b=P[min(n-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; w=W[i]; nx,ny=-dy/l,dx/l
        if 0<i<n-1: # en cada codo un lado se adelanta y el otro se atrasa
            sg=1 if (P[i][0]-P[i-1][0])*(P[i+1][1]-P[i][1])-(P[i][1]-P[i-1][1])*(P[i+1][0]-P[i][0])>0 else -1; tx,ty=dx/l*w*.75*sg,dy/l*w*.75*sg
        else: tx=ty=0
        I.append((x+nx*w+tx,y+ny*w+ty)); D.append((x-nx*w-tx,y-ny*w-ty))
    return I+D[::-1]
CHI=[[(-.11,-.02),(.10,.0),(.05,.36),(.17,.33),(-.02,1.),(-.03,.52),(-.15,.56)],[(-.10,.0),(.11,-.02),(.19,.38),(.06,.40),(.05,1.),(-.12,.47),(.00,.44)],[(-.12,.0),(.09,.0),(-.02,.30),(.12,.29),(-.05,.62),(.06,.60),(.00,1.),(-.15,.52),(-.05,.53),(-.19,.23),(-.09,.24)]]
def chispa(l,ang,r0,L_,w,g,col,tinta=.05): # chispa que sale del borde: tres dibujos, siempre en punta
    P=CHI[g.randrange(3)]; m=g.choice((-1,1)); k=.62+.38*L_/.5; c,s_=math.cos(ang),math.sin(ang); F=[(c*(r0+y*L_)-s_*x*m*w*k,s_*(r0+y*L_)+c*x*m*w*k) for x,y in P]; l.borde(F,tinta); l.p(F,col)
def mascara(l,P): m=Image.new('L',l.i.size,0); ImageDraw.Draw(m).polygon(l.P(P),fill=255); return m
def cresta(nv,g,am): # borde de la energía: dientes de rayo, no una ola
    y0=1.02-2.04*nv; X=[-1.2]; 
    while X[-1]<1.2: X.append(X[-1]+g.uniform(.10,.24))
    return [(x,y0+(am*g.uniform(.45,1.) if i%2 else -am*g.uniform(.5,1.25))) for i,x in enumerate(X)]
def carga(k,n=9):
    g=random.Random(40+k*7); nv=k/n; l=L(); e=1+.05*nv
    # rayos de afuera: detrás del botón, cada vez más y más largos
    nr=[0,1,2,2,3,4,4,5,6][k-1]; a0=g.uniform(0,6.28)
    for i in range(nr): chispa(l,a0+i*2*math.pi/nr+g.uniform(-.3,.3),.98,.24+.30*nv+g.uniform(0,.14),.85,g,(BL,AM,VI[5])[(i+k)%3])
    B=circ(1*e,onda=.018,sem=k); l.p([(x+.045,y+.06) for x,y in circ(1.085*e,onda=.03,sem=k+20)],NE); l.p(circ(1.085*e,onda=.022,sem=k+50),NE)
    d=L(); d.p([(-2,-2),(2,-2),(2,2),(-2,2)],FON); ps=.135 # puntos de imprenta, más gordos cerca de la energía
    y0=1.02-2.04*nv
    for j in range(-9,10):
        for i in range(-9,10):
            x,y=(i+(j%2)*.5)*ps,j*ps*.87; r=.066*max(0,1-max(0,y0-y)/1.15); r>.008 and d.p(circ(r,14,x=x,y=y),PUN)
    am=.16+.05*math.sin(k*2.1); cr=cresta(nv,g,am); fo=[(1.3,2),(-1.3,2)]
    for dy,c in((-.085,NE),(0,BL),(.10,VI[5]),(.24,VI[3]),(.52,VI[2]),(.86,VI[1])):
        q=[(x,(y0+(y-y0)*(1-min(.55,max(0,dy)*.7))+dy)) for x,y in cr]; d.p(q+fo,c)
    l.pega(d,mascara(l,B))
    # el rayo del medio: apagado arriba, prendido hasta donde llega la carga
    R=gira(RAYO,.03*((k%3)-1),.86+.10*nv); l.borde(R,.085); o=L(); o.p([(-2,-2),(2,-2),(2,2),(-2,2)],VI[1]); f=lambda P:gira(P,.03*((k%3)-1),.86+.10*nv); o.p(f(SOM),VI[0]); o.p(f(LUZ),VI[2]); v=L(); v.p([(-2,-2),(2,-2),(2,2),(-2,2)],AM); v.p(f(SOM),AM2); v.p(f(LUZ),CRE); o.pega(v,mascara(o,cr+fo)); o.p([p for p in cr]+[(x,y-.05) for x,y in cr[::-1]],BL); l.pega(o,mascara(l,R))
    # brillo de tinta arriba a la izquierda: dos trazos
    for a,b,w in((3.55,4.15,.045),(4.27,4.40,.045)): A=[a+(b-a)*i/10 for i in range(11)]; l.p([(math.cos(t)*.90,math.sin(t)*.90) for t in A]+[(math.cos(t)*(.90-w*math.sin(math.pi*(.12+.76*i/10))*1.7),math.sin(t)*(.90-w*math.sin(math.pi*(.12+.76*i/10))*1.7)) for i,t in list(enumerate(A))[::-1]],BL if nv<.8 else CRE)
    return l
def tope(k,n=7): # arcoíris violeta: el rayo repite su silueta siete veces y los ecos salen para afuera sin parar
    l=L(ux=C*S/2/HT); f=k/n; a=(.05,-.03,.03,-.05,.04,-.02,.0)[k%7]; z=(1.10,1.16,1.11,1.18,1.12,1.17,1.13)[k%7]; F=lambda P:gira(P,a,z); R=F(RAYO); RR=.50 # hasta dónde llegan los ecos
    g=random.Random(70+k); a0=g.uniform(0,6.28)
    for i in range(7): chispa(l,a0+i*2*math.pi/7+g.uniform(-.25,.25),1.02,.46+g.uniform(0,.18),1.05,g,(BL,AM,VI[5])[(i+k)%3])
    e=1.06+.02*math.sin(k*2.6); l.p([(x+.05,y+.07) for x,y in circ(e,onda=.03,sem=k+20)],NE); l.borde(infla(R,RR,2.),.075); l.p(circ(e,onda=.02,sem=k),NE); B=circ(.93*e,onda=.02,sem=k+9); m=L(ux=l.u); m.p([(-2,-2),(2,-2),(2,2),(-2,2)],VI[0]); ps=.135
    for j in range(-9,10):
        for i in range(-9,10): x,y=(i+(j%2)*.5)*ps,j*ps*.87; q=.078*max(0,min(1,.62+y*.45)); q>.008 and m.p(circ(q,14,x=x,y=y),VI[1])
    l.pega(m,mascara(l,B))
    for i in range(5): # cinco ecos quietos: lo que corre es el color, un lugar por cuadro, y así el ciclo cierra justo
        w=RR-(RR-.085)*i/5; l.p(infla(R,w,2.),NE); l.p(infla(R,w-.012,2.),VI[(i+k)%7])
    l.p([(x+.05,y+.07) for x,y in infla(R,.06)],NE); l.borde(R,.085); o=L(ux=l.u); par=k%2==0; o.p([(-2,-2),(2,-2),(2,2),(-2,2)],AM if par else CRE); o.p(F(SOM),AM2 if par else AM); o.p(F(LUZ),BL); l.pega(o,mascara(l,R)); return l
# rayos sueltos: cuatro dibujos, cada uno entero y quebrándose
TRA=[[(0,0),(.17,.20),(-.10,.27),(.13,.52),(-.07,.58),(.05,.80),(-.02,1.)],[(0,0),(-.15,.16),(.12,.30),(-.06,.44),(.14,.66),(-.02,.72),(.03,1.)],[(0,0),(.13,.13),(-.13,.34),(.09,.40),(-.09,.63),(.10,.76),(0,1.)],[(0,0),(-.12,.22),(.10,.26),(-.14,.55),(.11,.61),(-.03,.84),(.02,1.)]]
RAM=[[(1,.62,(.21,.33),(.33,.44)),(3,.5,(-.17,.63),(-.31,.77))],[(2,.62,(.22,.40),(.33,.55)),(4,.45,(.21,.76),(.31,.89))],[(2,.62,(-.20,.45),(-.32,.58)),(3,.5,(.18,.51),(.32,.63))],[(3,.62,(-.21,.67),(-.32,.81)),(2,.45,(.19,.35),(.32,.45))]]
def suelto(i,roto):
    l=L(128,512,ux=470*S,ox=64,oy=20); P=[(x*.36,y) for x,y in TRA[i]]; W=[.004,.021,.018,.015,.011,.007,.0005]; F=[]
    if not roto:
        F.append(zig(P,W))
        for j,w,a,b in RAM[i]: F.append(zig([P[j],(a[0]*.36,a[1]),(b[0]*.36,b[1])],[W[j]*.5,W[j]*.55,.0005]))
        [l.borde(f,.0165,NE,7) for f in F]; [l.borde(f,.0065,VI[4],7) for f in F]; [l.p(f,BL) for f in F]
    else: # quedan pedazos sueltos, más finos y corridos
        for j in range(len(P)-1): a,b=P[j],P[j+1]; m=lambda t:(a[0]+(b[0]-a[0])*t+(.008 if j%2 else -.008),a[1]+(b[1]-a[1])*t); u,v=(.12,.70) if j%2 else (.30,.92); q=[m(u),m((u+v)/2),m(v)]; F.append(zig(q,[.001,W[j]*.62,.001]))
        [l.borde(f,.008,NE) for f in F]; [l.p(f,(VI[5],BL)[j%2]) for j,f in enumerate(F)]
    return l
def hojas():
    A=np.zeros((1024,1024,4),np.uint8)
    for i in range(16): A[i//4*C:i//4*C+C,i%4*C:i%4*C+C]=(carga(i+1) if i<9 else tope(i-9)).fin()
    B=np.zeros((512,1024,4),np.uint8)
    for i in range(8): B[:,i*128:i*128+128]=suelto(i//2,i%2).fin()
    return A,B
def indexa(I,n=256): # una sola tabla de 256 colores: un byte por punto
    import cv2; h_,w=I.shape[:2]; F=I.reshape(-1,4); u,inv,cu=np.unique(F,axis=0,return_inverse=True,return_counts=True); fl=u.astype(np.float32); top=np.argsort(-cu)[:24]
    rs=np.random.RandomState(1); cv2.setRNGSeed(3); pes=np.repeat(np.arange(len(u)),np.minimum(cu,40)); pes=pes[rs.permutation(len(pes))[:60000]]; _,_,c=cv2.kmeans(fl[pes],n-len(top),None,(3,18,.4),1,cv2.KMEANS_PP_CENTERS); T=np.concatenate([fl[top],c]).round().clip(0,255); q=np.concatenate([((fl[i:i+4000,None]-T[None])**2).sum(2).argmin(1) for i in range(0,len(fl),4000)]); return T.astype(np.uint8),q[inv.reshape(-1)].astype(np.uint8).reshape(h_,w)
if __name__=='__main__':
    A,B=hojas(); np.savez_compressed('boton.npz',A=A,B=B); f=np.array((74,120,58),np.float32); R=[]
    for I in(A,B): a=I[...,3:]/255.; R.append((I[...,:3]*a+f*(1-a)).astype(np.uint8))
    Image.fromarray(np.concatenate(R)).save('boton_ver.png')
def paquete(): # tabla + las dos hojas en un solo bloque
    d=np.load('boton.npz'); T,q=indexa(np.concatenate([d['A'],d['B']])); b=T.tobytes()+q.tobytes(); open('boton.bin','wb').write(b); a=T[q].astype(float); r=np.concatenate([d['A'],d['B']]).astype(float); print('peso',len(b),'error medio',np.abs(a-r).mean().round(2)); return b
