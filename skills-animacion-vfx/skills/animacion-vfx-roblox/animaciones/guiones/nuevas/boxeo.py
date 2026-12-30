"""boxeo.py : combos de boxeo. Todo sale del piso, gira la cadera, y entre golpe y golpe el cuerpo pasa por abajo. El rival está en (0,·,−3.2).
b1 un-dos-hígado-salto · b2 doble gancho, gancho de abajo y el de arriba · b3 el ∞ corto y el cierre
l1 entra por abajo · l2 resorte · l3 metralla al cuerpo y el que gira · p el poder: el ∞ entero"""
import os,sys; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','..','scripts','actuacion'))
from puntos import *
from puntos import a as A
import math
class Tr(Toma): # tiempos en segundos de escena
    def queda(s,x,y): return queda(s,x*60,y*60)
CU={}; GOLPES={}; REC={}; pi=math.pi
PK=lambda x=0,u=0,f=0:(1.20+x,-.50+u*.5,.66+f*.5,.46+x*.5,1.02+u,1.26+f,50)
def pies(z=0,g=0,ab=0,x=0,sd=0,si=0): return dict(D=w(.72+ab+x,z+.62+sd,-34+g*.5,.62,-.80,.55),I=w(-.64-ab+x,z-.62+si,8+g*.35,.60,-.76,.78))
K0=dict(p=(0,2.84,0),r=(-22,8,2),h=(-2,3,0),d=PK(),i=PK(0,-.05,.12),**pies())
def T(n,N,**k): t=Tr(0,N/60,**k); CU[n]=[t]; return t
def cierra(t,N,z): t.k(N+3,p=(0,2.84,z),r=(-22,8,2),h=(-2,3,0),d=PK(),i=PK(0,-.05,.12),**pies(z))
# tipo: (carga: x,y,dz, giro,cabeceo,vuelco, brazo) (golpe: x,y,dz, giro,cabeceo,vuelco, mano(x,y,z), afuera, arriba) (sigue: giro,cabeceo,vuelco, brazo)
TI=dict(
 jab=((.06,2.80,.16,14,12,3,(1.30,-.35,.35,.80,.85,.75,60)),(-.08,2.84,-.22,52,5,-3,(.04,4.52,-3.22),.12,.04),(34,8,-2,(.80,.30,1.25,.40,.70,2.55,140))),
 cruz=((.12,2.74,.16,-36,12,6,(1.62,.10,-.55,1.55,-.35,.85,70)),(-.12,2.82,-.42,62,10,-7,(.05,4.50,-3.25),.14,.05),(70,13,-9,(.62,.45,1.30,-.10,.70,2.75,150))),
 higado=((.62,2.30,.10,-42,24,24,(1.65,-.15,-.50,1.70,-.95,.75,80)),(-.12,2.62,-.46,56,12,-10,(.50,2.95,-3.00),.70,-.22),(72,12,-16,(.75,.10,1.25,-.55,.35,1.75,150))),
 gancho=((.42,2.62,.10,-38,16,14,(1.72,.45,-.35,1.95,.25,.95,90)),(-.18,2.84,-.40,58,6,-9,(.20,4.52,-3.02),.74,.16),(76,8,-14,(.60,.42,1.30,-.85,.75,1.65,150))),
 sube=((.40,2.18,.06,-40,30,16,(1.60,-.35,-.25,1.50,-1.25,.80,60)),(-.06,3.04,-.42,40,-10,6,(.10,4.32,-3.00),.24,-.95),(52,-14,10,(1.00,1.05,1.00,.10,2.45,1.55,150))),
 maza=((.34,2.98,.24,-46,-6,10,(1.55,1.10,-.65,1.40,2.05,-.15,60)),(-.18,2.66,-.60,62,26,-14,(.05,4.40,-3.15),.50,.85),(74,34,-18,(.70,.35,1.35,-.55,-.35,2.25,150))))
def g(t,f,s,tipo,z,pre=6,av=0.,ex=1.,fin=False): # z = dónde está parado; av = cuánto avanza con el golpe
    C,H,S=TI[tipo]; M,O=('d','i') if s>0 else ('i','d'); a=f-pre
    t.k(a,p=(C[0]*s,C[1],z+C[2]),r=(C[3]*s*ex,C[4],C[5]*s),h=(C[3]*s*.12,2,C[5]*s*.4),**{M:C[6],O:PK()},**pies(z,C[3]*s,.03,.10*s)); q=max(1,round(pre*.28)); t.queda(a/60,(a+q)/60)
    z2=z-av; hp=H[6]; t.k(f,p=(H[0]*s,H[1],z2+H[2]),r=(H[3]*s*ex,H[4],H[5]*s),h=(H[3]*s*.18,2,-3*s),**{M:A((hp[0]*s,hp[1],hp[2]-(av if False else 0)),H[7],H[8],150),O:PK(.05)},**pies(z2,H[3]*s,.04,0,.20*(s>0),-.10)); t.golpe(f)
    e=f+(7 if fin else 4); t.k(e,p=(-.24*s,H[1]-.02,z2+H[2]+.04),r=(S[0]*s*ex,S[1],S[2]*s),h=(S[0]*s*.22,2,-6*s),**{M:S[3],O:PK(.05)},**pies(z2,S[0]*s,.04,0,.20*(s>0),-.10)); return z2
def guardia(t,f,z,x=0,y=2.80): t.k(f,p=(x,y,z),r=(-16,10,2),h=(-2,3,0),d=PK(),i=PK(0,-.05,.12),**pies(z))
def bajo(t,f,z,x,s,y=2.36): t.k(f,p=(x*s,y,z),r=(-20*s,24,20*s),h=(-5*s,3,10*s),d=PK(),i=PK(),**pies(z,-20*s,.05,.14*s)) # pasa por abajo
t=T('g',156,vivo=1.); t.k(-20,**K0)
for f in range(0,196,13): # rebota en las puntas: nunca dos rebotes iguales
    k=f//13; u=k%2; s=1 if (k//4)%2 else -1; t.k(f,p=(.07*s*(1 if k%4>1 else .4),2.74+.17*u,0),r=(-22+3*s*(k%4>1),9-2*u,1+2*s*(k%4>1)),h=(-2,3-2*u,0),d=PK(0,.05*u,.03*u),i=PK(0,-.05+.06*u,.12-.05*u),**pies())
t.k(220,**K0)
# ═══ b1 · un, dos, al hígado y el salto que cierra
N=82; t=T('b1',N,vivo=.2); t.k(-6,**K0); z=g(t,9,-1,'jab',0,4); guardia(t,15,z-.05); z=g(t,23,1,'cruz',z,6,.35); bajo(t,31,z,.45,-1,2.42); z=g(t,40,-1,'higado',z,6,.15); t.k(48,p=(-.30,2.20,z+.10),r=(18,32,-12),h=(2,-6,-4),i=(1.60,-.35,-.30,1.45,-1.25,.70,60),d=PK(),**pies(z,10,.08)); t.queda(48/60,53/60)
z-=.75; t.k(60,p=(.02,3.42,z-.35),r=(-46,-8,8),h=(-6,-14,2),i=A((.0,4.62,-3.20),.40,-.60,150),d=PK(.05),D=(.55,-1.0,-.30,.70,-2.60,-1.20,0),I=(.50,-.70,.95,.55,-1.85,.55,0)); t.golpe(60); t.k(65,p=(.04,3.66,z-.40),r=(-62,-14,12),h=(-8,-18,4),i=(.95,1.10,1.0,.05,2.50,1.45,150),d=PK(.05)).k(74,p=(.02,2.52,z),r=(-34,18,4),h=(-4,4,0),i=PK(),d=PK(),**pies(z)); cierra(t,N,z)
GOLPES['b1']=[(9,'I',7,3.3,'golpeA',.6,'recto'),(23,'D',9,3.4,'golpeB',1,'recto'),(40,'I',10,3.2,'panza',1.2,'palma'),(60,'I',17,3.6,'arriba',1.4,'gacela')]; REC['b1']=[]
# ═══ b2 · dos ganchos del mismo lado (abajo y arriba), el de abajo y el que cae
N=86; t=T('b2',N,vivo=.2); t.k(-6,**K0); z=g(t,10,-1,'higado',0,5,.25); t.k(17,p=(-.44,2.60,z+.08),r=(34,15,-13),h=(4,2,-5),i=TI['gancho'][0][6],d=PK(),**pies(z,30,.03,-.1)); z=g(t,23,-1,'gancho',z,5,.1); bajo(t,31,z,.62,1,2.24); z=g(t,40,1,'sube',z,6,.25); guardia(t,47,z,.05,2.92); z=g(t,61,1,'maza',z,9,.55,fin=True); t.k(76,p=(-.10,2.50,z-.2),r=(20,18,-4),h=(2,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['b2']=[(10,'I',9,3.2,'panza',1.,'palma'),(23,'I',8,3.3,'golpeA',.9,'curva'),(40,'D',11,3.2,'arriba',.8,'sube'),(61,'D',17,3.8,'aplasta',1.3,'baja')]; REC['b2']=[]
# ═══ b3 · el ∞ corto: seis ganchos cruzando el medio y el cierre
def rueda(t,F,z,s0=1,av=.10,tp='gancho'): # cada golpe nace abajo del costado contrario
    s=s0
    for k,f in enumerate(F): z=g(t,f,s,tp if k%3 else 'gancho',z,5,av,1.05); s=-s
    return z,s
N=96; t=T('b3',N,vivo=0); t.k(-6,**K0); bajo(t,5,0,.55,1,2.30); RB=[12,22,32,42,52]; z,s=rueda(t,RB,0,1,.12)
for k,f in enumerate(RB[:-1]): ss=-1 if k%2==0 else 1; t.k(f+6.2,p=(.66*ss,2.26,z*(k+1)/5+.05),r=(-30*ss,26,24*ss),h=(-6*ss,3,10*ss))
t.k(62,p=(.70,2.12,z+.20),r=(-52,30,22),h=(-8,4,8),d=(1.62,.10,-.90,1.75,-.70,.50,70),i=PK(),**pies(z,-40,.1,.15)); t.queda(62/60,67/60); z=g(t,74,1,'gancho',z,3,.75,1.15,True); t.k(74-3,p=(.40,2.40,z+.45),r=(-14,22,10),d=(1.72,.35,-.10,1.95,.0,1.25,90)); t.k(88,p=(-.10,2.55,z-.15),r=(14,16,-3),h=(2,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['b3']=[(f,'D' if k%2==0 else 'I',6,3.3,'golpeB' if k%2==0 else 'golpeA',.4,'curva') for k,f in enumerate(RB)]+[(74,'D',19,4.0,'vuela',1.6,'curva')]; REC['b3']=[]
# ═══ l1 · entra por abajo: pasa, castiga el cuerpo de los dos lados y sube con el gancho
N=82; t=T('l1',N,vivo=.2); t.k(-6,**K0); bajo(t,6,-.2,.75,1,2.10); z=g(t,14,1,'higado',-.1,4,.5); bajo(t,21,z,.72,-1,2.10); z=g(t,30,-1,'higado',z,5,.15); bajo(t,38,z,.55,1,2.16); z=g(t,52,1,'cruz',z,7,.9,1.1,True); t.k(68,p=(-.05,2.60,z-.1),r=(10,14,-2),h=(0,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['l1']=[(14,'D',9,3.4,'panza',1.,'palma'),(30,'I',10,3.2,'panza',1.1,'palma'),(52,'D',16,4.0,'vuela',1.3,'recto')]; REC['l1']=[]
# ═══ l2 · resorte: de abajo, de abajo, salta y baja con todo
N=92; t=T('l2',N,vivo=.2); t.k(-6,**K0); z=g(t,13,1,'sube',0,7,.3); bajo(t,21,z,.40,-1,2.14); z=g(t,31,-1,'sube',z,6,.2); t.k(42,p=(.15,2.16,z+.10),r=(-20,30,6),h=(-4,-10,2),d=PK(),i=PK(),**pies(z,-10,.1)); t.queda(42/60,45/60)
t.k(53,p=(.12,4.55,z-.25),r=(-44,-12,8),h=(-6,14,2),d=(1.55,1.20,-.70,1.35,2.35,-.35,60),i=(1.35,.25,1.05,.75,.35,2.25,60),D=(.52,-.70,.75,.60,-1.90,-.45,0),I=(.52,-.45,1.10,.55,-1.65,.25,0)); t.queda(53/60,56/60); z-=.55
t.k(65,p=(-.10,2.40,z-.35),r=(52,34,-12),h=(8,4,-2),d=A((.08,3.70,-3.05),.45,.90,150),i=PK(.1),**pies(z,40,.12)); t.golpe(65); t.k(70,p=(-.16,2.24,z-.38),r=(60,40,-15),h=(10,2,-3),d=(.75,.15,1.35,-.30,-.90,2.05,150)); t.k(82,p=(0,2.56,z-.1),r=(6,16,0),h=(0,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['l2']=[(13,'D',10,3.2,'golpeB',.9,'sube'),(31,'I',11,3.2,'arriba',1.,'sube'),(65,'D',17,3.7,'aplasta',1.4,'baja')]; REC['l2']=[]
# ═══ l3 · metralla al cuerpo y el puño que gira
N=94; t=T('l3',N,vivo=0); t.k(-6,**K0); PA=[8,15,22,29,36]; z=-.1
for k,f in enumerate(PA):
    s=-1 if k%2==0 else 1; M,O=('d','i') if s>0 else ('i','d'); y=(3.3,2.9,3.6,3.0,4.3)[k]; z-=.10
    t.k(f-3.5,p=(.10*s,2.52,z+.12),r=(-26*s,18,5*s),h=(-3*s,2,2*s),**{M:(1.45,-.10,.05,1.05,.20,1.05,70),O:PK(.05)},**pies(z,-10*s,.06)); t.k(f,p=(-.10*s,2.56,z-.30),r=(48*s,14,-5*s),h=(7*s,2,-2*s),**{M:A((.16*s,y,-3.05),.16,-.05,150),O:PK(.05)},**pies(z,16*s,.06)); t.golpe(f)
guardia(t,43,z,.1,2.6); t.k(52,p=(.40,2.24,z+.34),r=(-66,22,14),h=(-12,4,6),d=(1.55,.35,-1.05,1.40,.05,.15,-120),i=PK(-.1,.0,.3),**pies(z,-50,.10)); t.queda(52/60,57/60); z-=.7
t.k(64,p=(-.12,2.78,z-.45),r=(70,12,-8),h=(14,2,-3),d=A((.02,3.75,-3.35),.10,.02,330),i=PK(.05),**pies(z,60,.10)); t.golpe(64); t.k(71,p=(-.16,2.76,z-.50),r=(76,13,-10),h=(16,2,-4),d=(.55,.40,1.45,.05,.55,3.35,420)); t.k(84,p=(0,2.60,z-.1),r=(10,14,0),h=(0,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['l3']=[(f,'I' if k%2==0 else 'D',5,3.3,'panza' if k<4 else 'golpeB',.4,'recto') for k,f in enumerate(PA)]+[(64,'D',18,4.1,'vuela',1.5,'gira')]; REC['l3']=[]
# ═══ p · el poder: dos vueltas de ∞ y la ráfaga completa
N=134; t=T('p',N,vivo=0); t.k(-6,**K0)
for k in range(9): # el balanceo que arranca
    f=k*3.; a=2*pi*k/8+pi*.15; s,c=math.sin(a),math.cos(a); t.k(f+1,p=(.95*s,2.52+.30*math.sin(2*a),-.05*k),r=(-26*c,20-8*math.sin(2*a),18*s),h=(-8*c,3,8*s*c),d=PK(),i=PK(),**pies(-.05*k,-20*c,.06,.12*s))
RP=[31+8*k for k in range(9)]; z,s=rueda(t,RP,-.4,1,.10)
for k,f in enumerate(RP[:-1]): ss=-1 if k%2==0 else 1; t.k(f+5.,p=(.78*ss,2.18,-.4-.1*(k+1)+.05),r=(-32*ss,28,26*ss),h=(-6*ss,3,11*ss))
t.k(106,p=(.72,2.06,z+.26),r=(-56,32,24),h=(-10,4,8),d=(1.62,.10,-1.00,1.75,-.75,.35,70),i=PK(),**pies(z,-40,.12,.15)); t.queda(106/60,111/60); z=g(t,117,1,'gancho',z,3,.95,1.2,True); t.k(114,p=(.42,2.36,z+.55),r=(-14,22,10),d=(1.72,.35,-.10,1.95,.0,1.25,90)); t.k(127,p=(-.08,2.55,z-.15),r=(14,16,-3),h=(2,4,0),d=PK(),i=PK(),**pies(z)); cierra(t,N,z)
GOLPES['p']=[(f,'D' if k%2==0 else 'I',6,3.3,'golpeB' if k%2==0 else 'golpeA',.3,'curva') for k,f in enumerate(RP)]+[(117,'D',22,4.2,'vuela',1.8,'curva')]; REC['p']=[]
# para horno.py: el contacto se mide contra el lugar escrito en cada golpe
_C=CU; CU={n:t[0] for n,t in _C.items()}; CICLO=['g']
