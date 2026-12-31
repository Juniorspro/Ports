"""pesado_no_lento.py : LAS MISMAS POSES con dos relojes (lección 65). Un gancho pesado que arrastra al cuerpo y, con ese envión, un gancho de abajo que levanta al otro.
  python3 scripts/actuacion/horno.py ejemplos/pesado_no_lento.py salida/
'pesado': carga larga, aguante que deriva, descarga de 5 a 6 cuadros, sigue de largo.   'lento': las mismas claves repartidas parejas. Se ve de cartón aunque las poses sean idénticas.
Cuadros de 60. Frente = -z. p = centro del torso; r = (giro, inclina, ladea); h = cabeza; d/i = brazos (codo→mano); D/I = piernas (rodilla→pie)."""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','scripts','actuacion'))
from puntos import *
CU={}; GOLPES={}; PAREJA={}; CICLO=()
B1,B2=(-.10,4.45,-3.05),(.0,4.05,-3.35) # mandíbula de costado y mentón desde abajo, en el mundo
# cada pose una sola vez: así las dos versiones comparten TODO menos el tiempo
Q=dict(
 guardia=dict(p=(0,2.70,0),r=(-28,10,0),h=(-4,2,0),d=m(0,1.5,-.55,.15,.75,.60,.95,40),i=m(0,1.35,-.45,.60,.80,.90,1.75,35),D=w(.65,.75,-36,.55,-.85,.35),I=w(-.5,-.65,6,.55,-.80,.55)),
 # la carga: el peso se va al pie de atrás, se ve la espalda, el codo escondido y la otra mano apunta
 carga=dict(p=(.18,2.30,.42),r=(-84,-6,12),h=(-8,6,-4),d=(1.70,.42,-1.35,1.62,-.45,.30,75),i=m(0,1.15,-.10,1.00,.35,.75,2.35,60),D=w(.65,.75,-58,.55,-.70,.75),I=w(-.5,-.65,-10,.45,-.55,.95)),
 carga2=dict(p=(.21,2.22,.50),r=(-90,-9,14),h=(-9,7,-5),d=(1.72,.40,-1.50,1.70,-.55,.05,80),i=m(0,1.10,-.05,1.05,.30,.75,2.45,64)),
 gancho=dict(p=(-.10,2.42,-1.02),r=(48,24,-10),h=(4,-4,0),d=a(B1,.95,-.15,120),i=m(0,1.75,.30,-.75,1.65,-.35,-.35,-30),D=w(.62,.55,-66,.45,-1.05,-.35),I=w(-.5,-1.35,14,.55,-.60,.95)),
 # sigue de largo: el envión lo tuerce hasta mostrar el otro hombro y lo hunde. ESO ya es la carga del segundo golpe
 pasa=dict(p=(-.22,2.12,-1.10),r=(92,30,-14),h=(30,-10,6),d=m(0,.55,.15,1.35,-1.35,-.05,1.25,150),i=(1.62,-.20,-1.10,1.35,-1.35,-.55,40),D=w(.62,.50,-78,.40,-1.05,-.55),I=w(-.5,-1.35,34,.55,-.45,1.05)),
 pasa2=dict(p=(-.26,2.02,-1.06),r=(97,33,-16),h=(26,-14,4),i=(1.66,-.30,-1.25,1.45,-1.55,-.35,45)),
 sube=dict(p=(-.02,3.02,-1.42),r=(-46,-12,8),h=(-6,10,0),i=a(B2,.25,-.75,170),d=m(0,1.65,.10,-.60,1.75,-.85,-1.10,-20),D=w(.62,.35,-40,.50,-1.15,-.15,.12),I=w(-.5,-1.35,4,.50,-1.15,.10)),
 flota=dict(p=(.02,3.14,-1.50),r=(-66,-18,12),h=(-10,16,0),i=m(0,.95,1.05,.85,.40,2.85,.95,190),d=m(0,1.70,.15,-.65,1.95,-.75,-1.30,-24)),
 vuelve=dict(p=(0,2.60,-1.20),r=(-34,14,0),h=(-4,2,0),d=m(0,1.5,-.50,.20,.80,.62,1.05,40),i=m(0,1.35,-.40,.62,.82,.92,1.8,35),D=w(.65,.10,-36,.55,-.80,.45),I=w(-.5,-1.35,6,.55,-.75,.65)))
def arma(n,F,vivo):
    T=CU[n]=Toma(0,F['fin']/60,vivo=vivo); T.k(-6,**Q['guardia']); T.k(F['sale'],**Q['guardia'])
    for q in('carga','carga2','gancho','pasa','pasa2','sube','flota','vuelve'): T.k(F[q],**Q[q])
    T.k(F['gancho']-2.5,I=w(-.5,-1.05,0,.50,-.55,.95,.24)) # el pie de adelante viaja despegado; el de atrás no se mueve
    T.golpe(F['gancho']); T.golpe(F['sube']); GOLPES[n]=[(F['gancho'],'d',B1),(F['sube'],'i',B2)]; return T
PES=dict(sale=2,carga=18,carga2=27,gancho=33,pasa=38,pasa2=49,sube=55,flota=63,vuelve=92,fin=112)
LEN=dict(sale=2,carga=24,carga2=36,gancho=48,pasa=60,pasa2=72,sube=84,flota=96,vuelve=126,fin=140)
T=arma('pesado',PES,.3)
T.k(23,d=(1.71,.41,-1.42,1.66,-.50,.18,77)) # el aguante deriva siempre para el lado de la intención
arma('lento',LEN,.3)
# ═══ quien lo recibe. Se dobla DONDE le pegan; los brazos salen al revés y llegan tarde; vuela por gravedad, toca primero el hombro y rebota una vez
def recibe(n,F):
    g,Z=180,-3.75; a1,a2,N=F['gancho'],F['sube'],F['fin']; T=CU[n]=Toma(0,N/60,vivo=.35)
    P0=dict(p=(0,2.74,Z),r=(g-24,8,0),h=(g-4,2,0),d=m(g,1.5,-.55,.15,.8,.5,1.0,40),i=m(g,1.35,-.45,.6,.8,.8,1.6,35),D=w(-.6,Z-.65,g-34,.55,-.85,.35),I=w(.5,Z+.65,g+6,.55,-.8,.5)); T.k(-6,**P0); T.k(a1-1,**P0)
    T.k(a1+3,p=(-.22,2.62,Z-.25),r=(g+26,2,-24),h=(g+62,-10,-20)); T.k(a1+8,p=(-.34,2.42,Z-.35),r=(g+34,18,-30),h=(g+50,14,-16),d=m(g,1.9,.55,.20,2.9,.25,.55,-10),i=m(g,1.2,-.1,1.0,.2,-.9,1.7,20),D=w(-.85,Z-.95,g-20,.60,-.75,.55)); T.k(a2-1,p=(-.20,2.36,Z-.30),r=(g+16,26,-12),h=(g+14,20,-6),d=m(g,1.6,-.1,.5,1.7,-1.0,1.2,0),i=m(g,1.35,-.2,.7,.9,-.8,1.6,20))
    T.k(a2+2,p=(-.12,2.85,Z-.35),r=(g+4,-16,-2),h=(g+2,-46,0),D=w(-.85,Z-1.05,g-20,.55,-.95,.35,.22),I=w(.5,Z+.50,g+6,.55,-.95,.30,.20)); v0,gr=20.,90. # studs/s y studs/s²: 0,44 s en el aire
    tv=2*v0/gr*60
    for j in range(1,8):
        u=j/8*tv/60; y=2.85+v0*u-.5*gr*u*u-2.1*(j/8)**2; T.k(a2+2+j/8*tv,p=(-.12,max(.75,y),Z-.35-8.2*u),r=(g+4,-16-74*(j/8)**.8,-2+6*j/8))
    T.k(a2+7,D=(.45,-.75,.95,.55,-2.0,1.55,0),I=(.50,-.95,.45,.60,-2.6,.90,0),d=m(g,1.7,.4,.7,2.2,-.4,2.1,0),i=m(g,1.6,.3,.8,1.9,-.7,2.2,0)); T.k(a2+20,D=(.50,-.55,1.05,.60,-1.6,2.1,0),I=(.55,-.80,.75,.65,-2.2,1.7,0),h=(g,-20,0),d=(1.6,1.0,.3,2.0,2.6,.9,0),i=(1.6,.9,.4,2.3,2.3,1.1,0))
    q=a2+2+tv; Zf=Z-.35-8.2*tv/60; T.k(q,p=(-.12,.62,Zf),r=(g+6,-94,6)); T.k(q+5,p=(-.12,1.05,Zf-.5),r=(g+8,-84,8),D=(.50,-.75,.95,.60,-2.2,1.6,0),I=(.55,-.9,.6,.65,-2.7,1.2,0)); T.k(q+10,p=(-.12,.55,Zf-.8),r=(g+8,-90,4),h=(g,-10,0),d=(1.6,.6,.2,2.7,-.3,.35,0),i=(1.6,.6,.2,2.4,.9,.35,0)); T.k(q+24,p=(-.12,.52,Zf-.85),r=(g+8,-90,2),D=(.50,-1.05,.25,.60,-2.9,.05,0),I=(.55,-.9,.75,.60,-2.3,-.05,0))
for n,F in(('recibe_p',PES),('recibe_l',LEN)): recibe(n,F)
PAREJA.update(pesado='recibe_p',lento='recibe_l')
