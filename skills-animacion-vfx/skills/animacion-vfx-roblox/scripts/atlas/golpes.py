"""golpes.py : hojas de impacto pintadas a trazos. Cada cuadro se dibuja de nuevo: la cabeza del trazo corre, la cola la alcanza y la forma se abre por huecos.
  python3 golpes.py [--juego azul] [--sale carpeta] [--triple] [nombre …]
  --juego   azul · brasa · jade · gris, o siete colores propios de claro a tinta:  --juego "rosa=#fff6fb,#ffd6ea,#ff9ac8,#ff3f92,#c02ad0,#5a0f66,#1a0820"
  --triple  el tajo sale con tres filos (arma de varias puntas)
Deja <juego>_<nombre>_<hoja>.png de 1024 (cuatro cuadros de 512) y <juego>_ver.jpg con todo sobre fondo claro y oscuro: mirarla antes de subir.
nombres: nucleo 8 · masa 8 · onda 8 · tajo 8 · humo 8 · rayo 4 · suelo 4 · tinta 4 · brillos 4 cuadros. «gris» es para polvo y tierra (se tiñe en el juego)."""
import numpy as np, cv2, sys
from concurrent.futures import ProcessPoolExecutor
N=512; SS=2; Z=N*SS; M=14*SS
import argparse,os
PALETAS={
 'azul': '#ffffff,#d6ecff,#84c4ff,#427eff,#7454f4,#1e2896,#090a1e',
 'brasa':'#fffaec,#ffe0b2,#ff964a,#ee2622,#b00a2e,#60041a,#14040e',
 'jade': '#fbfff8,#d2ffe4,#7cf0c0,#1fc292,#2a7ce0,#0c4a66,#04141c',
 'gris': '#ffffff,#eceae6,#cfcbc4,#a8a29a,#8c867e,#5a5650,#161412'}
_a=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter); _a.add_argument('--juego',default='azul'); _a.add_argument('--sale',default='hojas'); _a.add_argument('--triple',action='store_true'); _a.add_argument('nombres',nargs='*'); ARG=_a.parse_args()
JUEGO,_,_p=ARG.juego.partition('='); _p=_p or PALETAS.get(JUEGO) or _a.error(f'no conozco el juego «{JUEGO}»: pasale siete colores')
_h=[tuple(int(c.strip().lstrip('#')[i:i+2],16) for i in(0,2,4)) for c in _p.split(',')]; assert len(_h)==7,'van siete colores, de claro a tinta'
BL,HI,CE,AZ,VI,PR,TI=[np.array(c,np.float32)/255 for c in _h]; DIR=ARG.sale; TRI=ARG.triple; SE=sum(map(ord,JUEGO))%7*100 # cada juego tiene su propio trazo
fr=lambda u:1-(1-np.clip(u,0,1))**3
sm=lambda u:(lambda x:x*x*(3-2*x))(np.clip(u,0,1))
yy,xx=np.mgrid[0:Z,0:Z].astype(np.float32); 
class Lienzo:
    def __init__(s): s.c=np.zeros((Z,Z,3),np.float32); s.a=np.zeros((Z,Z),np.float32)
    def pon(s,m,col,op=1):
        m=np.clip(m*op,0,1); 
        if isinstance(col,tuple): f,A,B=col; c=A+(B-A)*np.clip(f,0,1)[...,None]
        else: c=col
        na=m+s.a*(1-m); s.c=np.where(na[...,None]>1e-5,(c*m[...,None]+s.c*(s.a*(1-m))[...,None])/np.maximum(na,1e-5)[...,None],s.c); s.a=na
    def halo(s,m,col,sig,op):
        k=cv2.GaussianBlur(cv2.resize(m,(Z//4,Z//4),interpolation=cv2.INTER_AREA),(0,0),sig*SS/4); k=cv2.resize(k,(Z,Z),interpolation=cv2.INTER_LINEAR); b=Lienzo(); b.pon(k,col,op); b.pon2(s); s.c,s.a=b.c,b.a
    def pon2(s,o): 
        m=o.a; na=m+s.a*(1-m); s.c=np.where(na[...,None]>1e-5,(o.c*m[...,None]+s.c*(s.a*(1-m))[...,None])/np.maximum(na,1e-5)[...,None],s.c); s.a=na
    def sale(s):
        d=np.minimum(np.minimum(xx,Z-1-xx),np.minimum(yy,Z-1-yy)); a=s.a*np.clip((d-4*SS)/(16*SS),0,1)
        c=cv2.resize(s.c*a[...,None],(N,N),interpolation=cv2.INTER_AREA); a=cv2.resize(a,(N,N),interpolation=cv2.INTER_AREA)
        c=np.where(a[...,None]>.004,c/np.maximum(a,.004)[...,None],AZ); return np.dstack([np.clip(c,0,1)*255+.5,np.clip(a,0,1)*255+.5]).astype(np.uint8)
def nueva(): return np.zeros((Z,Z),np.uint8)
def trazo(m,P,w,v=255,forma=(.32,.8)):
    """P: puntos (n,2) de cola a punta en 0..1; w: ancho; la parte gorda en forma[0], punta afilada"""
    P=np.asarray(P,np.float32)*Z; n=len(P); u=np.linspace(0,1,n); k,e=forma
    W=np.where(u<k,(u/k)**.75,((1-u)/(1-k))**e)*w*Z/2
    T=np.gradient(P,axis=0); T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-6); Nn=np.stack([-T[:,1],T[:,0]],1)
    q=np.concatenate([P+Nn*W[:,None],(P-Nn*W[:,None])[::-1]]); cv2.fillPoly(m,[np.round(q*16).astype(np.int32)],int(v),cv2.LINE_AA,4)
def fl(m): return m.astype(np.float32)/255
def ruido(r,esc,se):
    g=np.zeros((Z,Z),np.float32); a=1
    for o in range(4): k=max(2,int(esc*2**o)); g+=a*cv2.resize(r.random((k,k)).astype(np.float32),(Z,Z),interpolation=cv2.INTER_CUBIC); a*=.55
    return (g-g.min())/(g.max()-g.min())
def recta(o,a,r0,r1,c=0,n=9):
    r=np.linspace(r0,r1,n); th=a+c*(r-r0)/max(.05,r1); return np.stack([o[0]+r*np.cos(th),o[1]+r*np.sin(th)],1)
# ───────────────────────────────────────── núcleo: agujas desparejas que nacen, vacían el centro y se sueltan
def nucleo(i,n,seed=3+SE):
    r=np.random.default_rng(seed); t=.03+.80*i/(n-1); L=Lienzo(); o=(.44,.5); capas=[(TI,150,1.0,.030,.10),(PR,110,.95,.026,.06),(AZ,150,.92,.022,.02),(CE,130,.84,.018,0),(BL,170,.80,.016,-.05)]
    hu=r.uniform(0,6.28,3); hw=r.uniform(.16,.3,3)
    for ci,(col,k,R,w,ret) in enumerate(capas):
        m=nueva(); 
        for j in range(k):
            z=r.random(); a=r.normal(0,.42) if z<.46 else (r.normal(3.14,.35) if z<.58 else r.uniform(0,6.28)); 
            la=(r.random()**1.7*.75+.25)*(1.0 if abs((a+3.14)%6.28-3.14)<.8 else .66); d=r.random()*.16; ww=w*(.35+1.1*r.random()**2); cu=r.normal(0,.14)
            if any(abs((a-h+3.14)%6.28-3.14)<q for h,q in zip(hu,hw)): la*=.38
            u=t-ret-d*.3
            if u<=-.02: continue
            r1=.60*R*la*(.42+.58*fr(u/.3)); r0=.58*R*la*np.clip((u-.10-d)/.62,0,1)**.8*1.04+.02
            if r1-r0<.015: continue
            trazo(m,recta(o,a,r0,r1,cu),ww*(1-.72*np.clip(u,0,1)),forma=(.22,.9))
        if t<.5:
            q=[]; ce=.15*(1-t/.5)**.6*R*(1.25 if ci==0 else 1)
            for j in range(46): a=j/46*6.283; q.append((o[0]+ce*(1+(.9 if j%2 else -.12)*r.random())*np.cos(a),o[1]+ce*(1+(.9 if j%2 else -.12)*r.random())*np.sin(a)))
            cv2.fillPoly(m,[np.round(np.array(q)*Z*16).astype(np.int32)],255,cv2.LINE_AA,4)
        if t>.28: # el centro se abre
            h=np.hypot((xx/Z-o[0])*1.05,yy/Z-o[1]); m=(m*np.clip((h-(.30*(t-.28)))*40,0,1)).astype(np.uint8)
        op=[.92,1,1,1,1][ci]*(1-sm((t-(.62+.09*(4-ci)))/.34))
        L.pon(fl(m),col,op)
        if ci==4: bl=fl(m)
    L.halo(bl,AZ,26,.75*(1-t)); L.halo(bl,CE,9,.6*(1-t)); return L.sale()
# ───────────────────────────────────────── masa: la fuerza sale para un lado en mechones; tinta afuera, luz en la cresta
def masa(i,n,seed=11+SE):
    r=np.random.default_rng(seed); t=.06+.82*i/(n-1); L=Lienzo(); o=(.13,.5); er=ruido(np.random.default_rng(seed+5),9,0)
    def capa(k,ab,R,w,ret,por,cola,sal=0):
        m=nueva()
        for j in range(k):
            a0=r.normal(0,ab); la=(.45+.55*r.random())*(1-.35*(a0/.8)**2)*R; d=r.random()*.2; cu=r.normal(0,.10)-a0*.35; ox=r.normal(0,.012); 
            for q in range(por):
                a=a0+r.normal(0,.045); l2=la*(1-.35*r.random()); u=t-ret-d*.35+r.random()*.03; oy=r.normal(0,.03)
                if u<=0: continue
                r1=.86*l2*(.3+.7*fr(u/.32)); r0=.84*l2*np.clip((u-cola-d)/.62,0,1)**.9+.01
                if r1-r0>.02: trazo(m,recta((o[0]+ox,o[1]+oy),a,r0,r1,cu,11),w*(.3+1.2*r.random()**1.6)*(1-.55*u),forma=(.4,.7))
        return m
    def come(m,q): return fl(m)*np.clip((er-q)*9+.5,0,1) if q>0 else fl(m)
    e=np.clip((t-.42)/.62,0,1)*.78
    L.pon(come(capa(30,.40,1.0,.038,.05,5,.24),e*.9),TI,.95)
    L.pon(come(capa(24,.36,.97,.034,.03,5,.18),e),(xx/Z,PR,VI),1)
    L.pon(come(capa(26,.33,.92,.030,.02,5,.14),e),(xx/Z*1.2-.1,VI,AZ),1)
    az=come(capa(22,.27,.86,.024,.0,5,.10),e*1.05); L.pon(az,(xx/Z*1.3-.1,CE,AZ),1)
    b=come(capa(17,.2,.8,.018,-.03,4,.05),e*1.1); L.pon(b,BL,1-.5*sm((t-.5)/.4))
    m=nueva() # gotas sueltas que se adelantan
    for j in range(34):
        a=r.normal(0,.42); u=t-.1-r.random()*.2; d=.3+.62*r.random(); 
        if u>0: R=d*(.55+.45*fr(u/.5)); s=.012*(1-u)*r.random(); trazo(m,recta(o,a,R-.05*r.random()-.01,R,0,4),s+.003,forma=(.7,.6))
    L.pon(fl(m),HI,1-sm((t-.7)/.3)); L.halo(np.clip(b+az*.5,0,1),AZ,22,.55*(1-t)); return L.sale()
# ───────────────────────────────────────── onda: aro de aire roto, grueso contra la salida
def onda(i,n,seed=21+SE):
    r=np.random.default_rng(seed); t=.05+.84*i/(n-1); L=Lienzo(); R=.12+.25*fr(t/.75); bl=None
    def arco(m,a0,a1,rr,w,ab=0,f=(.5,.7)): 
        a=np.linspace(a0,a1,30); q=rr*(1+ab*np.linspace(0,1,30)); trazo(m,np.stack([.5+q*np.cos(a),.5+q*np.sin(a)],1),w,forma=f)
    gr=[(k0+r.normal(0,.2),l0) for k0,l0 in ((.2,2.1),(2.0,1.5),(3.5,1.9),(5.0,1.0),(4.4,.7))]
    for ci,(col,k,w,ab,ret) in enumerate([(TI,46,.022,.03,.12),(PR,40,.018,.02,.06),(AZ,54,.015,.0,.02),(CE,40,.011,-.01,0),(BL,44,.009,-.015,-.02)]):
        m=nueva()
        for j in range(k):
            g=gr[j%5]; c=g[0]+r.normal(0,.13)+t*.9; la=g[1]*(.35+.65*r.random()); u=t-ret
            if u<0: continue
            la*=(.55+.45*fr(u/.25))*(1-.9*np.clip((u-.3-.25*r.random())/.62,0,1)); 
            if la<.05: continue
            arco(m,c-la/2,c+la/2,R*(1+ab*1.4+r.normal(0,.05+.05*t)),w*(.3+1.3*r.random()**1.5)*(1-.5*t),r.normal(.03,.05)+.10*t,(.3+.4*r.random(),.7))
        for j in range(20): # hebras que se van para afuera
            a=r.uniform(0,6.28); u=t-ret-.1*r.random()
            if u>0: s=R*(1.02+.1*u); trazo(m,recta((.5,.5),a,s,s+(.03+.09*r.random())*(1-u*.8),r.normal(.3,.25),6),w*.45*(1-u),forma=(.2,.9))
        L.pon(fl(m),col,(1-sm((t-.6-.06*(4-ci)*0)/.42)) if ci>1 else (.85*(1-sm((t-.7)/.32)))); bl=fl(m)
    L.halo(bl,AZ,12,.7*(1-t)); return L.sale()
# ───────────────────────────────────────── tajo: media luna con vientre; la punta corre, la cola la alcanza y se astilla
def tajo(i,n,seed=31+SE):
    r=np.random.default_rng(seed); t=.10+.78*i/(n-1); L=Lienzo(); c=(.5,.56); A0,A1=-3.35,.55; bl=None
    ca=lambda u:A0+(A1-A0)*fr(u/.42); co=lambda u:A0+(A1-A0)*sm((u-.10)/.72)**1.15
    for R,E,at in ([(.42,.36,0),(.335,.30,.035),(.25,.26,.07)] if TRI else [(.40,1,0)]):
        for ci,(col,k,w,den,ret,esp) in enumerate([(TI,46,.024,.40,.05,.16),(PR,40,.022,.30,.03,.13),(VI,38,.020,.22,.02,.10),(AZ,48,.018,.15,.01,.075),(CE,36,.014,.07,0,.05),(BL,40,.013,.02,-.02,.028)]):
            m=nueva(); ret=ret+at; esp=esp*E; k=int(k*(.62 if TRI else 1)); w=w*(.72 if TRI else 1)
            for j in range(k):
                d=min(abs(r.normal(0,1)),2.1)*esp; u=t-ret-d*.35-.03*r.random(); f0,f1=r.random()*.3,1-r.random()*(.12+d*1.6)
                if u<=0: continue
                a0,a1=co(u-.02*r.random()),ca(u); la=a1-a0; a1=a0+la*f1; a0=a0+la*f0*.6
                if a1-a0<.06: continue
                a=np.linspace(a0,a1,34); q=R*(1-den*.0)-d*np.sin(np.clip((a-A0)/(A1-A0),0,1)*np.pi)**.8*1.25+r.normal(0,.004); q=q*(1+.05*t)
                trazo(m,np.stack([c[0]+q*np.cos(a)*1.02,c[1]+q*np.sin(a)*.98],1),w*(.3+1.2*r.random()**1.5)*(1-.45*t),forma=(.62,.6))
            for j in range(int(16+20*t)): # astillas en la tangente
                a=ca(t-.05)-abs(r.normal(0,.5)); u=t-ret-.12
                if u>0: q=R*(1+.02*r.normal()+.22*u*r.random()); p=np.array([c[0]+q*np.cos(a),c[1]+q*np.sin(a)]); T=np.array([-np.sin(a),np.cos(a)])+.35*np.array([np.cos(a),np.sin(a)]); l=(.02+.07*r.random())*(1-u*.6); trazo(m,np.stack([p+T*l*s for s in np.linspace(0,1,5)]),w*.4*(1-u),forma=(.3,.8))
            e=1-sm((t-.66-.03*ci)/.34) if ci<5 else 1-sm((t-.55)/.35); L.pon(fl(m),col,e*(.95 if ci==0 else 1)); bl=fl(m) if bl is None or ci<5 or R>.4 or not TRI else np.maximum(bl,fl(m))
    L.halo(bl,AZ,16,.8*(1-t)); return L.sale()
# ───────────────────────────────────────── humo dibujado: bocanadas de tres tonos que se abren en anillo y se comen por huecos
def humo(i,n,seed=41+SE):
    r=np.random.default_rng(seed); t=.05+.87*i/(n-1); L=Lienzo(); w=ruido(np.random.default_rng(seed+1),9,0); w2=ruido(np.random.default_rng(seed+2),9,0); X=xx/Z+(w-.5)*.022; Yv=yy/Z+(w2-.5)*.022
    B=[]
    for j in range(15): # bocanadas madre en anillo, cada una con sus hijas en el borde de afuera
        a=j/15*6.283+r.normal(0,.13); d=r.uniform(.72,1.05); g=r.uniform(.7,1.2); mu=r.uniform(.42,.86); gi=r.uniform(-1,1); B.append((a,d,g,mu,gi,0,0))
        for k in range(4): B.append((a+r.normal(0,.22),d+r.uniform(.05,.34),g*r.uniform(.32,.62),mu+r.uniform(-.12,.1),gi,k,1))
    f=np.full((Z,Z),-1.,np.float32); alt=np.zeros((Z,Z),np.float32); prof=np.zeros((Z,Z),np.float32); G=[]
    for q,(a,d,g,mu,gi,k,hij) in enumerate(sorted(B,key=lambda b:-np.sin(b[0])*0+b[1])):
        R=(.05+.285*fr(t/.62))*d; viv=np.clip((t+.02)/.16,0,1)**.6*(1-sm((t-mu*.72)/(.40)))
        g2=g*(.040+.066*fr(t/.45))*viv
        if g2<.004: continue
        px,py=.5+R*np.cos(a+gi*.12*t),.5+R*np.sin(a+gi*.12*t)*.92-.03*t; nx,ny=(X-px)/g2,(Yv-py)/g2; h=1-np.hypot(nx,ny); k=h>np.maximum(f,0) if hij else h>f
        k=k if not hij else (h>0)&(h*.8>f); f=np.where(k,h,f); alt=np.where(k,-(nx*.5+ny*.86),alt); G.append((px,py,g2,a,hij))
    m=np.clip(f*np.float32(1/.03),0,1); c1,c2,c3,c4=PR*.55+CE*.35,AZ*.35+CE*.55,CE*.35+HI*.65,BL
    g=np.hypot(xx/Z-.5,yy/Z-.47)/.36; luz=alt+.25*(.55-(yy/Z)) # cada bocanada con luz de arriba, más la del conjunto
    L.pon(m,c1); L.pon(m*np.clip((luz+.42)*18,0,1),c2); L.pon(m*np.clip((luz-.02)*18,0,1),c3); L.pon(m*np.clip((luz-.46)*18,0,1),c4)
    ri=nueva()
    for px,py,g2,a,hij in G:
        if hij and g2<.02: continue
        q=np.linspace(0,3.6,18)+a-1.2; rr=g2*(.80-.15*(q-q[0])); trazo(ri,np.stack([px+rr*np.cos(q),py+rr*np.sin(q)],1),.006,forma=(.4,.8))
    L.pon(fl(ri)*m,c1,.75); L.a*=1-.35*sm((t-.6)/.4); return L.sale()
# ───────────────────────────────────────── rayo: descarga con ramas, otra en cada cuadro
def rayo(i,n,seed=51+SE):
    r=np.random.default_rng(seed+i*7); L=Lienzo(); ms=[nueva(),nueva(),nueva()]
    def rama(p,a,l,w,niv):
        P=[p]; k=9; 
        for j in range(k): a+=r.normal(0,.5); a2=a+r.choice([-1,1])*r.uniform(.1,.6); q=P[-1]+np.array([np.cos(a2),np.sin(a2)])*l/k*r.uniform(.6,1.4); P.append(q); a=a*.6+np.arctan2(q[1]-p[1],q[0]-p[0])*.4
        P=np.array(P)
        for m,e in zip(ms,(3.4,1.9,.85)): 
            for j in range(len(P)-1): g=w*e*(1-j/len(P)*.85); cv2.line(m,tuple(np.round(P[j]*Z*16).astype(int)),tuple(np.round(P[j+1]*Z*16).astype(int)),255,max(1,int(round(g*Z))),cv2.LINE_AA,4)
        if niv<3:
            for _ in range(r.integers(1,4)): j=r.integers(1,k-1); rama(P[j],a+r.choice([-1,1])*r.uniform(.5,1.2),l*r.uniform(.3,.55),w*.55,niv+1)
    b=r.uniform(0,6.28)
    for j in range(6): a=b+j*1.047+r.normal(0,.25); rama(np.array([.5,.5])+.05*np.array([np.cos(a),np.sin(a)]),a,r.uniform(.34,.52),.0075,0)
    L.pon(fl(ms[0]),TI,.75); L.pon(fl(ms[1]),AZ); L.pon(fl(ms[2]),BL); L.halo(fl(ms[1]),AZ,12,.9); return L.sale()
# ───────────────────────────────────────── suelo: rajaduras con luz adentro que se enfría hasta quedar en tinta
def suelo(i,n,seed=61+SE):
    r=np.random.default_rng(seed); t=i/(n-1); L=Lienzo(); an,lu,nu=nueva(),nueva(),nueva(); al=.55+.45*fr(t/.34)
    def raja(p,a,l,w,niv):
        P=[p]; k=7
        for j in range(k): a+=r.normal(0,.36); P.append(P[-1]+np.array([np.cos(a),np.sin(a)])*l/k)
        P=np.array(P)*1.; q=.5+(P-.5)*al; q=np.concatenate([np.linspace(q[j],q[j+1],4,endpoint=False) for j in range(k)]+[q[-1:]])
        trazo(an,q,w*2.1,forma=(.06,.8)); trazo(lu,q,w*1.25*(1-.55*t),forma=(.06,.8)); trazo(nu,q[:int(len(q)*(1-.6*t))],w*.6*(1-t),forma=(.06,.8))
        if niv<2:
            for _ in range(r.integers(1,4)): j=r.integers(1,k); raja(P[j],a+r.choice([-1,1])*r.uniform(.5,1.1),l*r.uniform(.3,.6),w*.6,niv+1)
    for j in range(9): a=j*.698+r.normal(0,.2); raja(np.array([.5,.5])+.03*np.array([np.cos(a),np.sin(a)]),a,r.uniform(.24,.42),.0165,0)
    h=np.hypot(xx/Z-.5,yy/Z-.5); q=ruido(np.random.default_rng(9),8,0); s=np.clip((.24*al-h+(q-.5)*.2)*9,0,1); L.pon(s,TI,.5*(1-.35*t)); L.pon(fl(an),TI,1)
    L.pon(fl(lu),(np.full((Z,Z),t,np.float32),CE,AZ),1-sm((t-.55)/.45)); L.pon(fl(nu),BL,1-t); L.halo(fl(lu),AZ,15,1.1*(1-t)); return L.sale()
# ───────────────────────────────────────── tinta: mancha negra con dedos y filo claro (cuadro de contraste)
def tinta(i,n,seed=71+SE):
    r=np.random.default_rng(seed); t=i/(n-1); L=Lienzo(); o=(.4,.5); m,b=nueva(),nueva()
    for j in range(150):
        z=r.random(); a=r.normal(0,.5) if z<.5 else r.uniform(0,6.28); la=(.3+.7*r.random()**1.5)*(1 if abs((a+3.14)%6.28-3.14)<.9 else .6); r1=.54*la*(.55+.45*fr(t/.4)); r0=.5*la*np.clip((t-.2)/.8,0,1)
        if r1-r0<.02: continue
        w=.05*(.3+r.random()**2)*(1-.55*t); q=recta(o,a,r0,r1,r.normal(0,.12)); trazo(b,q,w+.012*(1-t),forma=(.25,.75)); trazo(m,q,w,forma=(.25,.75))
    for j in range(40): a=r.normal(0,.7); d=.2+.36*r.random()*(.6+.4*t); g=.013*r.random()*(1-.5*t); c=(int((o[0]+d*np.cos(a))*Z*16),int((o[1]+d*np.sin(a))*Z*16)); cv2.circle(b,c,int((g+.004)*Z*16),255,-1,cv2.LINE_AA,4); cv2.circle(m,c,int(g*Z*16),255,-1,cv2.LINE_AA,4)
    L.pon(fl(b),HI); L.pon(fl(m),TI); return L.sale()
# ───────────────────────────────────────── brillos sueltos: estrella, punto, aguja y foco
def brillos(i,n,seed=81+SE):
    L=Lienzo(); r=np.random.default_rng(seed+i); m=nueva(); 
    if i==0:
        for a,l,w in [(0,.46,.03),(1.571,.40,.028),(.78,.2,.02),(2.35,.22,.02),(.36,.15,.012),(1.2,.16,.012),(2.0,.14,.012),(2.8,.15,.012)]:
            for s in (0,3.1416): trazo(m,recta((.5,.5),a+s,-.02,l,0,5),w,forma=(.05,1.7))
        L.pon(fl(m),BL); L.halo(fl(m),AZ,20,1.2); L.halo(fl(m),CE,6,.8)
    elif i==1: h=np.hypot(xx/Z-.5,yy/Z-.5)/.46; L.pon(np.clip(1-h,0,1)**2.2,(h*1.5,HI,AZ),1)
    elif i==2: # mechón de velocidad
        for ci,(c,k,w,e) in enumerate([(TI,14,.03,.10),(AZ,16,.024,.07),(CE,12,.018,.045),(BL,10,.015,.02)]):
            m=nueva()
            for j in range(k): y=.5+r.normal(0,1)*e; x0=.04+r.random()*.25; x1=.97-abs(y-.5)*2.2-r.random()*.12; trazo(m,np.stack([np.linspace(x0,x1,8),np.linspace(y,.5+(y-.5)*.35,8)],1),w*(.3+r.random()),forma=(.7,.6))
            L.pon(fl(m),c)
    else: # anillo de foco para el piso
        h=np.hypot(xx/Z-.5,yy/Z-.5)/.46; a=np.arctan2(yy/Z-.5,xx/Z-.5); q=ruido(r,30,0); L.pon(np.clip(1-h,0,1)**1.3*(.75+.5*(q-.5)),AZ,.9)
    return L.sale()
Q=dict(nucleo=(nucleo,8),masa=(masa,8),onda=(onda,8),tajo=(tajo,8),humo=(humo,8),rayo=(rayo,4),suelo=(suelo,4),tinta=(tinta,4),brillos=(brillos,4))
def uno(a): n,i=a; f,k=Q[n]; return n,i,f(i,k)
if __name__=='__main__':
    cv2.setNumThreads(1); os.makedirs(DIR,exist_ok=True); ns=ARG.nombres or list(Q); T=[(n,i) for n in ns for i in range(Q[n][1])]; R={}
    with ProcessPoolExecutor(os.cpu_count()) as e:
        for n,i,im in e.map(uno,T): R[n,i]=im
    fil=[]
    for n in ns:
        k=Q[n][1]
        for h in range(k//4):
            S=np.zeros((1024,1024,4),np.uint8)
            for j in range(4): S[(j//2)*512:(j//2+1)*512,(j%2)*512:(j%2+1)*512]=R[n,h*4+j]
            cv2.imwrite(f'{DIR}/{JUEGO}_{n}_{h+1}.png',cv2.cvtColor(S,cv2.COLOR_RGBA2BGRA))
        f=np.zeros((240,1920,3),np.float32)
        for j in range(k): a=cv2.resize(R[n,j],(240,240),interpolation=cv2.INTER_AREA).astype(np.float32); al=a[...,3:]/255; bg=np.array([92,140,84] if j%2 else [40,48,84],np.float32); f[:,j*240:(j+1)*240]=a[...,:3]*al+bg*(1-al)
        fil.append(f)
    cv2.imwrite(f'{DIR}/{JUEGO}_ver.jpg',np.concatenate(fil)[...,::-1])
