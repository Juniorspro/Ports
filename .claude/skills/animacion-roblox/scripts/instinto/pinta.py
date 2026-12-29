"""pinta.py : ropa, piel y caras dibujadas a mano por código (sombra plana en puntas, pliegues, tinta fina) → arte/hd_*.png"""
import numpy as np, cv2, sys
from cuerpos_malla import PT,PM,PC
from concurrent.futures import ProcessPoolExecutor
S=2; A='arte/'
mix=lambda a,b,u:tuple(np.array(a)*(1-u)+np.array(b)*u)
def ton(c):
    c=np.array(c,float)
    if c[0]>c[2]+22 and c[0]>110 and c[1]>70 and c[0]<253 and c[1]<220 and c[1]>c[2]: return dict(b=tuple(c),s=tuple(c*(.74,.52,.52)),o=tuple(c*(.42,.26,.30)),l=tuple(c+(255-c)*.42),t=tuple(c*(.22,.10,.12)))
    return dict(b=tuple(c),s=tuple(c*.50+np.array((26,8,52))*.30),o=tuple(c*.26+np.array((16,6,36))*.35),l=tuple(c+(255-c)*.38),t=tuple(c*.13+np.array((12,6,24))*.6))
class Pan: # un recuadro del dibujo, en studs desde arriba a la izquierda
    def __init__(s,im,r,w,h): x,y,W,H=[int(q*S) for q in r]; x-=6;y-=6;W+=12;H+=12; s.im=im[max(y,0):y+H,max(x,0):x+W]; s.k=np.array((r[2]*S/w,r[3]*S/h)); s.o=np.array((6 if x>=0 else 6+x,6 if y>=0 else 6+y)); s.w,s.h=w,h; s.kk=min(s.k)
    def P(s,p): return np.round((np.asarray(p,float)*s.k+s.o)*16).astype(np.int32)
    def poli(s,p,c): cv2.fillPoly(s.im,[s.P(p)],tuple(map(float,c)),cv2.LINE_AA,4)
    def caja(s,x,y,w,h,c): s.poli([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],c)
    def todo(s,c): s.im[:]=c
    def linea(s,p,c,g=.012,ab=True): # trazo que afina en las puntas
        p=curva(p,ab); n=len(p); u=np.linspace(0,1,n); an=g*np.sin(np.pi*np.clip(u*.9+.05,0,1))**.6; t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; m=np.c_[-t[:,1],t[:,0]]*an[:,None]; s.poli(np.r_[p+m,(p-m)[::-1]],c)
    def hoja(s,a,b,w,c,cu=0.): # punta: ancha en a, filosa en b
        a,b=np.array(a,float),np.array(b,float); d=b-a; m=np.array((-d[1],d[0])); L=np.linalg.norm(d)+1e-9; m/=L; u=np.linspace(0,1,16)[:,None]; q=a+d*u+m*(4*cu*L*u*(1-u)); an=w*(1-u)**.8*(1+.35*np.sin(np.pi*u)); s.poli(np.r_[q+m*an,(q-m*an)[::-1]],c)
    def lado(s,x,d,c,r,n=4,dir=-1,y0=0,y1=None,cae=.35): # sombra que entra desde un costado y termina en puntas
        y1=y1 or s.h; s.poli([(x,y0),(x+dir*d*.42,y0),(x+dir*d*.34,(y0+y1)/2),(x+dir*d*.46,y1),(x,y1)],c)
        for k in range(n): y=y0+(y1-y0)*(k+.5+r.uniform(-.25,.25))/n; e=d*r.uniform(.6,1.25); s.hoja((x+dir*d*.2,y),(x+dir*e,y+cae*r.uniform(.4,1.3)*(y1-y0)/n*1.4),.09*r.uniform(.7,1.3)*(y1-y0),c,.10*dir)
def curva(p,ab=True):
    p=np.asarray(p,float)
    if len(p)<3: return p[0]+(p[-1]-p[0])*np.linspace(0,1,12)[:,None]
    q=np.r_[p[:1]*2-p[1:2],p,p[-1:]*2-p[-2:-1]]; o=[]
    for k in range(1,len(q)-2):
        for u in np.linspace(0,1,10,endpoint=False): a,b,c,d=q[k-1:k+3]; o.append(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3))
    o.append(p[-1]); return np.array(o)
def lienzo(c=(0,0,0)): im=np.zeros((1024*S,1024*S,3),np.float32); im[:]=c; return im
def sale(n,im,q=94): im=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA); cv2.imwrite(A+n+'.jpg',np.clip(im[...,::-1],0,255).astype(np.uint8),[1,q])
def degr(im,a,b): h=im.shape[0]; im*=np.linspace(a,b,h)[:,None,None]
def pliegues(p,T,r,zonas): # zonas: (x,y) de donde nace la tensión, dirección, cuántos, largo
    for (x,y),(dx,dy),n,l in zonas:
        a0=np.arctan2(dy,dx)
        for k in range(n):
            a=a0+(k-(n-1)/2)*.42+r.uniform(-.1,.1); L=l*r.uniform(.6,1.15); b=(x+np.cos(a)*L,y+np.sin(a)*L); p.hoja((x+r.uniform(-.03,.03),y+r.uniform(-.03,.03)),b,.045*r.uniform(.8,1.4)*(l/.5)**.5,T['s'],r.uniform(-.14,.14)); 
            if k%2==0: p.linea([(x,y),((x+b[0])/2+.02,(y+b[1])/2),b],T['t'],.007)
def costura(p,y,T,g=.05,onda=.0):
    p.caja(0,y,p.w,g,T['s']); p.linea([(0,y),(p.w/2,y+onda),(p.w,y)],T['t'],.012,False); p.linea([(0,y+g),(p.w/2,y+g+onda),(p.w,y+g)],T['t'],.010,False)
def roto(p,y,c,T,r,alto=.16,n=9): # borde deshilachado
    x=np.linspace(-.05,p.w+.05,n*2+1); q=[(a,y+(alto*r.uniform(.4,1.1) if k%2 else -alto*r.uniform(0,.35))) for k,a in enumerate(x)]; p.poli([(-.1,y-.6)]+q+[(p.w+.1,y-.6)],T['b']); return q
# ───────── torso
def torso(n,D):
    r=np.random.default_rng(D['s']); im=lienzo(D['ropa']); R=ton(D['ropa']); Q=ton(D['piel']); C=ton(D['faja']); G=ton(D['panta']); E=ton(D.get('det',D['faja'])); I=ton(D.get('inte',D['piel'])); tipo=D['tipo']
    for c,(w,h) in dict(fr=(2,2),es=(2,2),de=(1,2),iz=(1,2)).items():
        p=Pan(im,PT[c],w,h); p.todo(R['b']); fr=c=='fr'; es=c=='es'
        if tipo in('gi','tunica'):
            if fr:
                p.poli([(.62,0),(1.38,0),(1.02,.78)],Q['b']); p.poli([(1.02,0),(1.38,0),(1.02,.78),(.96,.5)],Q['s']); p.linea([(1.0,.12),(.99,.62)],Q['t'],.008); p.linea([(.70,.10),(.9,.17),(.98,.15)],Q['t'],.007); p.linea([(1.3,.10),(1.1,.17),(1.02,.15)],Q['t'],.007)
                p.poli([(.50,0),(.64,0),(1.05,.80),(1.0,.98),(.92,.86)],E['b']); p.poli([(1.50,0),(1.36,0),(1.0,.76),(.96,.94),(1.08,.88)],E['s']); p.linea([(.50,0),(.92,.86),(1.0,.98)],R['t'],.012,False); p.linea([(1.5,0),(1.08,.88),(.98,1.02)],R['t'],.012,False); p.linea([(.64,0),(1.05,.80)],E['t'],.009)
            if es: p.poli([(.6,0),(1.4,0),(1.2,.14),(.8,.14)],E['b']); p.linea([(.6,0),(.8,.14),(1.2,.14),(1.4,0)],R['t'],.010)
            if tipo=='tunica' and fr: p.linea([(1.0,.98),(.72,1.62)],R['t'],.012); p.hoja((1.0,1.0),(.62,1.6),.05,R['s'])
        if tipo=='capucha':
            if fr: p.poli([(.45,0),(1.55,0),(1.38,.30),(1.0,.44),(.62,.30)],R['s']); p.linea([(.45,0),(.62,.30),(1.0,.44),(1.38,.30),(1.55,0)],R['t'],.014); p.linea([(.82,.38),(.80,.86)],E['l'],.016); p.linea([(1.18,.38),(1.21,.80)],E['l'],.016); p.poli([(.42,1.12),(1.58,1.12),(1.74,1.62),(.26,1.62)],R['s']); p.linea([(.26,1.62),(.42,1.12),(1.58,1.12),(1.74,1.62)],R['t'],.013,False); p.poli([(.48,1.16),(1.1,1.16),(1.0,1.5),(.36,1.58)],R['b'])
            if es: p.poli([(.3,0),(1.7,0),(1.42,.62),(1.0,.82),(.58,.62)],R['s']); p.poli([(.42,0),(1.35,0),(1.12,.5),(.82,.62),(.6,.46)],R['b']); p.linea([(.3,0),(.58,.62),(1.0,.82),(1.42,.62),(1.7,0)],R['t'],.014)
        if tipo=='chaqueta':
            if fr:
                p.poli([(.66,0),(1.34,0),(1.24,2),(.76,2)],I['b']); p.poli([(1.05,0),(1.34,0),(1.24,2),(1.06,2)],I['s']); pliegues(p,I,r,[((1.0,1.62),(0,-1),3,.42)]); p.poli([(.40,0),(.68,0),(.82,.62),(.60,.80),(.66,.52),(.44,.44)],E['b']); p.poli([(1.6,0),(1.32,0),(1.18,.62),(1.4,.80),(1.34,.52),(1.56,.44)],E['s']); p.linea([(.66,0),(.80,.7),(.76,2)],R['t'],.014); p.linea([(1.34,0),(1.2,.7),(1.24,2)],R['t'],.014)
            if es: p.poli([(.35,.2),(1.65,.2),(1.0,1.15)],E['s']); p.poli([(.52,.27),(1.48,.27),(1.0,.98)],E['b']); p.poli([(.74,.36),(1.26,.36),(1.0,.76)],R['s'])
        if tipo=='malla':
            if fr or es: p.poli([(.0,.0),(.5,0),(1.0,.62),(1.5,0),(2,0),(2,.42),(1.0,1.16),(0,.42)],E['b']); p.poli([(1.0,.62),(1.5,0),(2,0),(2,.42),(1.0,1.16)],E['s']); p.linea([(0,.42),(1.0,1.16),(2,.42)],R['t'],.013,False); p.linea([(.5,0),(1.0,.62),(1.5,0)],R['t'],.013,False); p.linea([(1.0,1.2),(1.0,1.62)],R['o'],.010)
            else: p.caja(0,0,1,.42,E['s'])
            if fr: [p.linea([(1.0+x*.10,1.22+k*.14),(1.0+x*.34,1.20+k*.14)],R['s'],.016) for k in range(3) for x in(-1,1)]
        if tipo=='armadura':
            M=E
            if fr or es:
                p.poli([(.12,.0),(1.88,0),(1.82,.80),(1.42,1.06),(1.0,1.12),(.58,1.06),(.18,.80)],M['b']); p.poli([(1.1,0),(1.88,0),(1.82,.80),(1.42,1.06),(1.1,1.1),(1.24,.5)],M['s']); p.poli([(.3,.12),(.8,.10),(.62,.4),(.34,.62)],M['l']); p.linea([(1.0,.0),(1.02,.55),(1.0,1.1)],M['t'],.014); p.linea([(.12,0),(.18,.80),(.58,1.06),(1.0,1.12),(1.42,1.06),(1.82,.80),(1.88,0)],M['t'],.018,False)
                for k in range(2): y=1.12+k*.23; p.poli([(.24,y),(1.0,y+.09),(1.76,y),(1.72,y+.20),(1.0,y+.29),(.28,y+.20)],M['b']); p.poli([(1.0,y+.09),(1.76,y),(1.72,y+.20),(1.0,y+.29)],M['s']); p.linea([(.24,y),(1.0,y+.09),(1.76,y)],M['t'],.012,False); p.linea([(.28,y+.2),(1.0,y+.29),(1.72,y+.2)],M['t'],.012,False)
                [cv2.circle(p.im,tuple(p.P((x,.2+.0*x))//16),int(.045*p.kk),M['l'],-1,cv2.LINE_AA) for x in(.3,1.7)]
            else: p.caja(0,.1,1,.75,M['s']); costura(p,.85,M)
        # sombras y pliegues
        if tipo!='armadura':
            if fr: p.lado(2,.40,R['s'],r,5); pliegues(p,R,r,[((.05,.35),(1,.55),3,.55),((1.95,.35),(-1,.55),3,.5),((.35,1.62),(.35,-1),4,.55),((1.6,1.62),(-.35,-1),3,.6)]); p.hoja((.10,.04),(.42,.62),.05,R['l'],.1)
            elif es: p.lado(2,.55,R['s'],r,4); p.lado(0,.30,R['s'],r,4,1); pliegues(p,R,r,[((.4,1.62),(.3,-1),4,.7),((1.55,1.62),(-.3,-1),4,.7),((1.0,.25),(0,1),3,.6)])
            else: p.lado(1 if c=='de' else 0,.55,R['s'],r,4,-1 if c=='de' else 1); pliegues(p,R,r,[((.5,.12),(0,1),4,.55),((.5,1.6),(0,-1),3,.5)])
        # faja
        if D.get('faja_si',True):
            p.caja(0,1.80,w,.3,G['b']); p.lado(w,.3,G['s'],r,1,y0=1.8); p.caja(0,1.56,w,.27,C['b']); p.poli([(0,1.70),(w*.5,1.74),(w,1.68),(w,1.83),(0,1.83)],C['s']); [p.linea([(0,1.60+k*.075),(w/2,1.625+k*.075),(w,1.59+k*.075)],C['t'],.006) for k in range(3)]; p.linea([(0,1.56),(w/2,1.575),(w,1.56)],C['t'],.013); p.linea([(0,1.83),(w/2,1.84),(w,1.83)],C['t'],.013); [p.hoja((x,1.57),(x+.12,1.80),.03,C['s'],.1) for x in np.arange(.2,w,.42)]
            if fr and D.get('nudo',1): p.poli([(1.28,1.52),(1.52,1.55),(1.50,1.86),(1.26,1.84)],C['l']); p.poli([(1.42,1.54),(1.52,1.55),(1.50,1.86),(1.40,1.85)],C['b']); p.linea([(1.28,1.52),(1.52,1.55),(1.50,1.86),(1.26,1.84),(1.28,1.52)],C['t'],.012,False); p.poli([(1.30,1.84),(1.46,1.84),(1.56,2.02),(1.34,2.02)],C['b'])
        degr(p.im,1.0,.86)
    for c in('ar','ab'):
        p=Pan(im,PT[c],2,1); p.todo(R['b'] if c=='ar' else G['s'])
        if c=='ar': p.poli([(.55,.2),(1.45,.2),(1.5,.8),(.5,.8)],Q['s'] if tipo in('gi','tunica') else R['s'])
    sale('hd_t_'+n,im)
# ───────── brazos y piernas
def miembros(n,D):
    r=np.random.default_rng(D['s']+50); im=lienzo(D['piel']); R=ton(D.get('manga_c',D['ropa'])); Q=ton(D['piel']); V=ton(D['venda']); G=ton(D['panta']); B=ton(D['bota']); E=ton(D.get('det',D['faja'])); m=D['manga']; X=PM(8,8,False); Y=PM(476,484,False)
    for c in('fr','de','es','iz'):
        p=Pan(im,X[c],1,2); p.todo(Q['b']); s={'fr':1,'de':1,'es':0,'iz':0}[c]; d=-1 if s else 1
        p.lado(s,.36,Q['s'],r,3,d,.0,1.4,.5); p.linea([(.5-.2*d,.62),(.5-.05*d,.95),(.5-.12*d,1.2)],Q['t'],.008); p.linea([(.5+.22*d,1.02),(.5+.1*d,1.22)],Q['t'],.007); p.hoja((.5-.30*d,.55),(.5-.34*d,1.1),.05,Q['l'],.1)
        # mano: nudillos y dedos
        if D.get('guante'): U=ton(D['guante']); p.caja(0,1.44,1,.6,U['b']); p.lado(s,.4,U['s'],r,2,d,1.44,2)
        else: U=Q; p.lado(s,.36,Q['s'],r,1,d,1.6,2)
        if c in('fr','es'): [p.linea([(x,1.84),(x+.01,2.0)],U['t'],.012) for x in(.27,.5,.73)]; p.lado(s,.30,U['s'],r,1,d,1.7,2)
        else: p.linea([(.5+.30*d,1.70),(.5+.10*d,1.78),(.5+.06*d,1.94)],U['t'],.011); [p.linea([(x,1.90),(x+.01,2.0)],U['t'],.009) for x in(.5-.12*d,.5-.30*d)]
        if D.get('tatuaje'): W=ton(D['tatuaje']); p.poli([(.1,.75),(.5,.60),(.9,.75),(.5,.68)],W['b']); p.poli([(.1,.90),(.5,.75),(.9,.90),(.5,.83)],W['b'])
        # manga
        if m>0:
            if D.get('rota'): roto(p,m,R['b'],R,r,.18,4)
            else: p.caja(0,0,1,m,R['b'])
            p.lado(s,.42,R['s'],r,max(1,int(m*2.4)),d,0,m*.96); pliegues(p,R,r,[((.5+.42*d,.10),(-d,.8),3,.42)]+([((.5-.4*d,.95),(d,.3),3,.4),((.5+.4*d,1.05),(-d,-.2),3,.4)] if m>1.2 else [])); p.hoja((.5-.4*d,.05),(.5-.34*d,min(m*.8,.6)),.04,R['l'])
            if not D.get('rota'): costura(p,m-.05,E,.07)
        # muñequera: vendas
        y0=1.36; p.caja(0,y0,1,.30,V['b']); p.poli([(0,y0+.17),(1,y0+.13),(1,y0+.30),(0,y0+.30)],V['s']); [p.linea([(0,y0+.02+k*.08+.03*(k%2)),(1,y0+.05+k*.08-.03*(k%2))],V['t'],.008) for k in range(4)]; p.linea([(0,y0),(.5,y0+.01),(1,y0)],V['t'],.013); p.linea([(0,y0+.30),(.5,y0+.31),(1,y0+.30)],V['t'],.013)
        # pierna
        p=Pan(im,Y[c],1,2); p.todo(G['b']); p.lado(s,.44,G['s'],r,4,d,0,1.4,.5); pliegues(p,G,r,[((.5+.45*d,.06),(-d,1.1),4,.6),((.5-.35*d,.86),(d,.25),3,.45),((.5+.4*d,.98),(-d,-.1),3,.4),((.5,1.38),(0,-1),5,.34)]); p.hoja((.5-.40*d,.1),(.5-.36*d,.8),.05,G['l'])
        if D.get('raya'): W=ton(D['raya']); c in('de',) and (p.poli([(.40,0),(.60,0),(.58,1.4),(.42,1.4)],W['b']),p.linea([(.40,0),(.42,1.4)],G['t'],.008),p.linea([(.60,0),(.58,1.4)],G['t'],.008))
        [p.hoja((x,1.40),(x+.05,1.26),.05,G['b']) for x in np.arange(.08,1,.2)]
        p.caja(0,1.38,1,.62,B['b']); p.lado(s,.42,B['s'],r,2,d,1.38,2.0,.3); p.caja(0,1.38,1,.10,E['b']); p.caja(0,1.43,1,.05,E['s']); p.linea([(0,1.38),(.5,1.37),(1,1.38)],B['t'],.013); p.linea([(0,1.48),(.5,1.49),(1,1.48)],B['t'],.012); p.caja(0,1.88,1,.12,B['o']); p.linea([(0,1.88),(.5,1.88),(1,1.88)],B['t'],.012)
        if c=='fr': [ (p.linea([(.3,1.54+k*.09),(.7,1.58+k*.09)],E['l'],.012),p.linea([(.7,1.54+k*.09),(.3,1.58+k*.09)],E['l'],.012)) for k in range(3)]
        p.hoja((.5-.36*d,1.52),(.5-.30*d,1.84),.05,B['l'])
        degr(p.im,1.04,.84)
    for k,c in(('ar',R['b'] if m>0 else Q['b']),('ab',mix(ton(D['guante'])['b'],ton(D['guante'])['s'],.35) if D.get('guante') else mix(Q['b'],Q['s'],.35))): Pan(im,X[k],1,1).todo(c)
    Pan(im,Y['ar'],1,1).todo(G['s']); Pan(im,Y['ab'],1,1).todo(B['o']); sale('hd_m_'+n,im)
# ───────── cabeza (sin cara) 
def cabeza(n,D):
    r=np.random.default_rng(D['s']+90); im=lienzo(D['piel']); Q=ton(D['piel']); H=ton(D['pelo'])
    for c in('fr','es','de','iz'):
        p=Pan(im,PC[c],1.2,1.2); p.todo(Q['b'])
        if c=='fr': p.poli([(1.2,.25),(1.02,.45),(1.06,.75),(.92,1.02),(.62,1.12),(.45,1.2),(1.2,1.2)],Q['s']); D.get('calvo') or [p.hoja((x,-.02),(x+.10*(1 if x>.6 else -1),.30+.08*np.sin(x*9)),.12,Q['s']) for x in(.1,.32,.55,.8,1.05)]
        elif c=='es': p.todo(Q['s'] if D.get('calvo') else H['s']); p.caja(0,.98,1.2,.3,Q['s'])
        else:
            a=1 if c=='de' else -1; X=lambda x:.6+a*(x-.6); p.poli([(X(.62),0),(X(1.2),0),(X(1.2),1.0),(X(.86),.92),(X(.80),.55),(X(.66),.4)],Q['s'] if D.get('calvo') else H['s']); p.poli([(X(.2),1.2),(X(.42),.96),(X(1.2),.98),(X(1.2),1.2)],Q['s'])
            e=curva([(X(.56),.56),(X(.63),.50),(X(.68),.57),(X(.65),.69),(X(.59),.73),(X(.56),.64),(X(.56),.56)]); p.poli(e,Q['b']); p.linea([(X(.56),.62),(X(.60),.50),(X(.68),.55),(X(.65),.70),(X(.59),.74)],Q['s'],.010)
    Pan(im,PC['ar'],1.2,1.2).todo(Q['b'] if D.get('calvo') else H['s']); Pan(im,PC['ab'],1.2,1.2).todo(Q['o']); sale('hd_c_'+n,im)
# ───────── caras: placa de 1,2 x 1,2 studs con fondo transparente
def cara(D,ex,N=1024):
    im=np.zeros((N*2,N*2,4),np.float32); K=N*2/1.2; Q=ton(D['piel']); ce=D.get('ceja',D['pelo']); T=ton(ce); INK=(22,12,20); ir=D['iris']
    def P(p): return np.round((np.asarray(p,float)+.6)*K*16).astype(np.int32) # x derecha del que mira, y abajo, centro 0
    def poli(p,c,a=255): cv2.fillPoly(im,[P(p)],tuple(map(float,c))+(float(a),),cv2.LINE_AA,4)
    def trazo(p,c,g,f=.6): p=curva(p); u=np.linspace(0,1,len(p)); an=g*np.sin(np.pi*np.clip(u*.92+.04,0,1))**f; t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; m=np.c_[-t[:,1],t[:,0]]*an[:,None]; poli(np.r_[p+m,(p-m)[::-1]],c)
    def elip(c,a,b,col,clip=None):
        th=np.linspace(0,2*np.pi,60); q=np.c_[c[0]+a*np.cos(th),c[1]+b*np.sin(th)]
        if clip is None: poli(q,col); return
        M=np.zeros(im.shape[:2],np.uint8); cv2.fillPoly(M,[P(clip)],255,cv2.LINE_AA,4); L=im.copy(); cv2.fillPoly(L,[P(q)],tuple(map(float,col))+(255.,),cv2.LINE_AA,4); w=(M/255.)[...,None]; im[:]=im*(1-w)+L*w
    ab=dict(serio=.62,choque=1.25,fuerza=.42,cerrado=0,baja=.30,quieto=.8)[ex]*D.get('ojo',1); eno=dict(serio=.6,choque=-.55,fuerza=1.0,cerrado=.1,baja=.2,quieto=.15)[ex]+D.get('eno',0)
    for s in(-1,1):
        cx=.245*s; w=.165; f=lambda x,y:(cx+s*x,y) # x hacia afuera
        yc=.06
        sup=curva([f(-w,yc+.03+.02*eno),f(-w*.45,yc-.075*ab+.02*eno),f(w*.35,yc-.095*ab-.01*eno),f(w*1.02,yc-.035*ab-.03*eno)]); inf=curva([f(w*1.02,yc-.035*ab-.03*eno),f(w*.6,yc+.055*ab),f(-w*.25,yc+.07*ab),f(-w,yc+.03+.02*eno)])
        if ab>0:
            ojo=np.r_[sup,inf]; poli(ojo,(246,248,252)); iy=yc-.006+(.02 if ex=='baja' else 0)
            ri=.082 if ex!='choque' else .058; poli(np.r_[sup,(sup+[0,.034])[::-1]],(168,176,206)); I=ton(ir); elip((cx-s*.012,iy),ri*.84,ri,I['t'],ojo); elip((cx-s*.012,iy),ri*.70,ri*.86,ir,ojo); elip((cx-s*.012,iy+ri*.34),ri*.52,ri*.44,I['l'],ojo); elip((cx-s*.012,iy),ri*.30,ri*.38,(10,8,16),ojo); elip((cx-s*.012-.028,iy-.034),ri*.20,ri*.20,(255,255,255),ojo); elip((cx-s*.012+.030,iy+.034),ri*.10,ri*.10,(255,255,255),ojo)
            poli(np.r_[sup,(sup+[0,.010])[::-1]],INK); trazo(np.r_[sup[::6],sup[-1:]]-[0,.004],INK,.0175,.35); trazo([f(w*.8,yc-.055*ab),f(w*1.22,yc-.075*ab-.035*eno)],INK,.012); trazo(inf[2:-8:4],INK,.0065)
            trazo([f(-w*.5,yc-.15*max(ab,.6)),f(w*.3,yc-.165*max(ab,.6)),f(w*.95,yc-.10*max(ab,.6))],Q['t'],.005)
        else: trazo([f(-w,yc+.0),f(-w*.2,yc+.045),f(w*.6,yc+.03),f(w*1.1,yc-.01)],INK,.017,.35); [trazo([f(w*q,yc+.035-.03*q),f(w*(q+.22),yc+.065-.05*q)],INK,.007) for q in(.5,.85)]
        by=yc-.155-.05*max(0,ab-.6)-.02*(ab==0); g=D.get('gceja',.024); q=curva([f(-w*1.02,by+.075*eno),f(-w*.2,by+.012*eno-.012),f(w*.6,by-.055*eno-.015),f(w*1.25,by-.03*eno+.02)]); u=np.linspace(0,1,len(q)); an=g*(1-u)**.55+.003; poli(np.r_[q-np.c_[0*u,an],(q+np.c_[0*u,an*.7])[::-1]],T['t'] if sum(ce)<330 else T['s'])
        if eno>.4 or ex=='fuerza': trazo([f(-w*1.10,by+.06),f(-w*1.22,by+.12)],Q['t'],.006); trazo([f(-w*1.1,yc+.09),f(-w*.5,yc+.115),f(.0,yc+.10)],Q['s'],.008)
        if D.get('marca')=='rayas': [trazo([(s*.50,.20+k*.05),(s*(.36+.02*k),.23+k*.05)],D['mc'],.011) for k in range(3)]
        if D.get('marca')=='ojos': poli([f(-w*.3,yc+.085*max(ab,.5)),f(w*.35,yc+.075*max(ab,.5)),f(.02,yc+.32)],D['mc'])
        if D.get('ojera'): trazo([f(-w*.9,yc+.10),f(-w*.1,yc+.13),f(w*.7,yc+.095)],Q['s'],.010)
    # nariz y boca
    poli([(.018,.10),(.060,.245),(.004,.262),(-.012,.245)],Q['s']); trazo([(-.030,.250),(.004,.268),(.040,.250)],Q['t'],.0065)
    if ex=='choque': b=curva([(-.085,.385),(0,.350),(.085,.385),(.075,.47),(0,.515),(-.075,.47),(-.085,.385)]); poli(b,(70,16,30)); poli(curva([(-.05,.478),(0,.445),(.05,.478),(0,.508),(-.05,.478)]),(206,92,96)); poli([(-.07,.383),(0,.356),(.07,.383),(.062,.398),(-.062,.398)],(250,250,250)); trazo(b[::5],INK,.008,.2)
    elif ex=='fuerza': b=curva([(-.135,.375),(0,.392),(.135,.365),(.120,.455),(0,.470),(-.120,.462),(-.135,.375)]); poli(b,(248,248,250)); trazo([(-.12,.42),(0,.432),(.12,.415)],INK,.005,.2); [trazo([(x,.385),(x*.97,.462)],(120,110,130),.004) for x in(-.08,-.04,0,.04,.08)]; trazo(b[::5],INK,.0085,.2); trazo([(-.17,.35),(-.185,.42),(-.16,.47)],Q['t'],.007); trazo([(.17,.34),(.185,.41),(.16,.46)],Q['t'],.007)
    else: k=dict(serio=.006,cerrado=-.004,baja=-.008,quieto=-.004)[ex]; trazo([(-.085,.402+k),(0,.398-k),(.09,.404+k)],INK,.0085); trazo([(-.03,.452),(.035,.452)],Q['s'],.007)
    if D.get('cicatriz'): trazo([(.36,-.16),(.30,.02),(.34,.24)],(190,96,90),.012)
    if D.get('barba'): B_=ton(D['barba']); b=[(-.58,.16),(-.47,.34),(-.30,.43),(-.18,.345),(0,.325),(.18,.345),(.30,.43),(.47,.34),(.58,.16),(.6,.6),(-.6,.6)]; M=im.copy(); poli(b,B_['b']); [poli([(x-.05,.60),(x+.05,.60),(x+.02,.46)],B_['s']) for x in np.arange(-.5,.6,.13)]; poli(curva([(-.12,.40),(0,.385),(.12,.40),(.1,.44),(0,.448),(-.1,.44),(-.12,.40)]),Q['s']); trazo([(-.1,.415),(0,.412),(.1,.415)],INK,.008)
    if D.get('vincha'): W=ton(D['vincha']); poli([(-.6,-.38),(0,-.35),(.6,-.38),(.6,-.24),(0,-.21),(-.6,-.24)],W['b']); poli([(-.6,-.30),(0,-.27),(.6,-.30),(.6,-.24),(0,-.21),(-.6,-.24)],W['s']); trazo([(-.6,-.38),(0,-.35),(.6,-.38)],W['t'],.007); trazo([(-.6,-.24),(0,-.21),(.6,-.24)],W['t'],.007); poli([(-.07,-.36),(.07,-.36),(.05,-.22),(-.05,-.22)],W['l'])
    if D.get('gema'): W=ton(D['gema']); poli([(0,-.32),(.05,-.24),(0,-.15),(-.05,-.24)],W['b']); poli([(0,-.32),(.05,-.24),(0,-.24)],W['l']); trazo([(0,-.32),(.05,-.24),(0,-.15),(-.05,-.24),(0,-.32)],W['t'],.006)
    if ex in('serio','fuerza') and D.get('raspon'): [trazo([(-.46+.05*k,.20),(-.40+.05*k,.29)],(196,92,84),.0055) for k in range(3)]; [trazo([(.36+.05*k,-.26),(.40+.05*k,-.19)],(196,92,84),.005) for k in range(2)]
    a=im[...,3:]/255; o=np.dstack([im[...,:3]*a,a]); o=cv2.resize(o,(N,N),interpolation=cv2.INTER_AREA); al=o[...,3:]; c=np.where(al>.003,o[...,:3]/np.maximum(al,.003),np.array(Q['b'])); return np.dstack([c[...,::-1],al*255])
GENTE=dict(
 heroe=dict(s=1,tipo='gi',piel=(246,206,170),ropa=(44,50,92),faja=(232,92,52),panta=(236,226,206),bota=(40,42,78),venda=(238,232,220),det=(96,206,232),manga=.34,rota=1,pelo=(30,30,48),iris=(150,190,216),raspon=1,ceja=(26,26,40),raya=(96,206,232)),
 rival=dict(s=2,tipo='malla',piel=(206,196,226),ropa=(38,34,56),faja=(196,150,70),panta=(38,34,56),bota=(168,24,48),venda=(196,150,70),det=(176,26,50),manga=1.36,pelo=(150,20,40),iris=(206,40,52),eno=.35,gceja=.030,calvo=1,guante=(236,228,240),nudo=0,marca='ojos',mc=(150,24,48),raya=(176,26,50)),
 n0=dict(s=3,tipo='tunica',piel=(150,120,186),ropa=(54,40,96),faja=(214,170,80),panta=(40,34,72),bota=(60,44,40),venda=(214,170,80),manga=1.36,pelo=(228,224,240),iris=(246,196,60),calvo=1,gema=(250,206,90),eno=.1),
 n1=dict(s=4,tipo='chaqueta',piel=(178,122,84),ropa=(30,110,112),inte=(232,226,214),faja=(70,44,34),panta=(58,62,84),bota=(74,48,36),venda=(226,214,196),det=(236,178,72),manga=1.36,pelo=(226,228,236),iris=(70,150,130),barba=(226,228,236),cicatriz=1),
 n2=dict(s=5,tipo='gi',piel=(240,196,166),ropa=(120,64,170),faja=(248,214,120),panta=(52,44,86),bota=(120,64,170),venda=(248,214,120),det=(248,214,120),manga=.5,pelo=(70,34,110),iris=(150,96,220),gema=(130,230,220),ojo=1.12,gceja=.017),
 n3=dict(s=6,tipo='armadura',piel=(206,152,112),ropa=(58,62,72),faja=(120,72,40),panta=(66,70,82),bota=(58,46,42),venda=(120,72,40),det=(86,146,96),manga=1.36,pelo=(196,84,40),iris=(110,170,90),barba=(196,84,40),gceja=.034,eno=.2),
 n4=dict(s=7,tipo='capucha',piel=(250,214,184),ropa=(246,186,60),faja=(246,186,60),faja_si=False,panta=(70,104,164),bota=(224,84,70),venda=(255,255,255),det=(255,250,240),manga=1.36,pelo=(120,72,40),iris=(110,76,44),ojo=1.3,gceja=.015,marca='rayas',mc=(240,150,130)),
 n5=dict(s=8,tipo='tunica',piel=(226,176,134),ropa=(240,236,226),faja=(202,60,54),panta=(240,236,226),bota=(120,84,54),venda=(202,60,54),det=(202,60,54),manga=.9,pelo=(40,34,40),iris=(90,60,40),vincha=(202,60,54),eno=.1),
 n6=dict(s=9,tipo='chaqueta',piel=(120,80,60),ropa=(64,72,150),inte=(38,38,52),faja=(230,230,240),panta=(38,38,52),bota=(230,230,240),venda=(64,72,150),det=(236,96,150),manga=1.36,pelo=(236,96,150),iris=(236,130,170),marca='rayas',mc=(236,96,150)))
def hace(k):
    D=GENTE[k]; torso(k,D); miembros(k,D); cabeza(k,D)
    if k in('heroe','rival','n0'):
        for e in dict(heroe=('serio','fuerza','cerrado','baja'),rival=('serio','fuerza','choque','cerrado'),n0=('cerrado','baja','quieto','choque'))[k]: cv2.imwrite(A+f'cara_{k}_{e}.png',np.clip(cara(D,e),0,255).astype(np.uint8))
    else:
        L=np.zeros((1024,1024,4),np.uint8); [L.__setitem__((slice(j//2*512,j//2*512+512),slice(j%2*512,j%2*512+512)),np.clip(cara(D,e,512),0,255).astype(np.uint8)) for j,e in enumerate(('serio','choque','fuerza','cerrado'))]; cv2.imwrite(A+f'cara_{k}.png',L)
    return k
def pelos():
    im=lienzo(); W=2048/10; L=[GENTE[k]['pelo'] for k in('heroe','n1','n2','n3','n4','n5','n6','rival')]; Y=np.linspace(1,0,2048) # abajo raíz, arriba punta
    for j,c in enumerate(L):
        x0,x1=int(j*W),int((j+1)*W); T=ton(c); im[:,x0:x1]=T['b']; p=Pan(im,(x0/S,0,W/S,1024),1,10); r=np.random.default_rng(j); p.todo(T['b']); p.poli([(.62,0),(1.05,0),(1.05,10),(.70,10),(.58,6),(.74,3)],T['s']); [p.hoja((x,10),(x+r.uniform(-.1,.1),r.uniform(1,5)),.05,T['o' if k%3==0 else 's']) for k,x in enumerate(np.linspace(.08,.95,9))]; [p.hoja((x,r.uniform(3,6)),(x+.04,r.uniform(6.5,8.5)),.05,T['l']) for x in(.2,.34)]
        tip=(206,226,246) if j==0 else mix(c,(255,255,255),.45); u=np.clip((Y-.52)/.30,0,1)[:,None,None]; u=u*u*(3-2*u); im[:,x0:x1]=im[:,x0:x1]*(1-u)+np.array(tip)*u*(im[:,x0:x1].mean(2,keepdims=True)/max(np.mean(c),1)*.35+.65)
    im[:,int(8*W):]=(255,255,255); sale('pelos',im)
def telas(): # capa del rival, capa de n3, bufanda de n1
    def capa(n,c,bo,r): 
        T=ton(c); im=np.zeros((2048,2048,4),np.float32); p=Pan(np.zeros((2048,2048,3),np.float32),(0,0,1024,1024),1,1); p.todo(T['b']); [p.hoja((x,-.02),(x+r.uniform(-.06,.06),r.uniform(.6,1.05)),.022,T['s'],r.uniform(-.05,.05)) for x in np.linspace(.06,.96,10)]; [p.hoja((x,1.02),(x+r.uniform(-.05,.05),r.uniform(.2,.6)),.03,T['s'],r.uniform(-.05,.05)) for x in np.linspace(.0,1,11)]; [p.linea([(x,.02),(x+r.uniform(-.03,.03),.5),(x+r.uniform(-.05,.05),r.uniform(.8,1))],T['t'],.003) for x in np.linspace(.1,.9,8)]; [p.hoja((x,.02),(x+.02,r.uniform(.3,.6)),.012,T['l']) for x in(.18,.42,.70)]
        if bo: p.caja(0,0,.03,1,bo); p.caja(.97,0,.03,1,mix(bo,(0,0,0),.4))
        x=np.linspace(0,1,34); y=[.985-(.13*r.random() if k%2 else .02+.03*r.random()) for k in range(34)]; M=np.zeros((2048,2048),np.uint8); cv2.fillPoly(M,[np.round(np.c_[np.r_[0,x,1],np.r_[0,y,0]]*2048*16).astype(np.int32)],255,cv2.LINE_AA,4)
        for _ in range(5): a,b=r.uniform(.1,.9),r.uniform(.55,.8); q=np.array([(a,b),(a+.03,b+.05),(a+.012,b+.13),(a-.02,b+.06)]); cv2.fillPoly(M,[np.round(q*2048*16).astype(np.int32)],0,cv2.LINE_AA,4)
        o=np.dstack([p.im[...,::-1][:2048,:2048],M]); cv2.imwrite(A+n+'.png',np.clip(cv2.resize(o,(512,512) if 'buf' in n else (1024,1024),interpolation=cv2.INTER_AREA),0,255).astype(np.uint8))
    r=np.random.default_rng(4); capa('capa_rival',(150,20,44),(196,150,70),r); capa('capa_n3',(70,112,78),(150,110,60),r); capa('capa_buf',(214,70,50),None,r); capa('capa_n6',(236,232,240),(236,96,150),r)
    im=lienzo((176,26,50)); p=Pan(im,(0,0,1024,1024),1,1); T=ton((176,26,50)); O=ton((214,170,84)); r=np.random.default_rng(6)
    for k in range(3): y=k/3; p.caja(0,y,1,1/3,T['b']); [p.hoja((x,y+.01),(x+.02,y+r.uniform(.1,.24)),.03,T['s']) for x in np.linspace(.05,.95,7)]; p.hoja((.2,y+.03),(.6,y+.05),.02,T['l']); p.caja(0,y+.255,1,.075,O['b']); p.caja(0,y+.295,1,.036,O['s']); p.linea([(0,y+.255),(.5,y+.255),(1,y+.255)],O['t'],.004); p.linea([(0,y+.33),(.5,y+.33),(1,y+.33)],O['t'],.005)
    sale('hombro',im)
if __name__=='__main__':
    L=sys.argv[1:] or list(GENTE)
    with ProcessPoolExecutor(4) as e: print(list(e.map(hace,L)))
    pelos(); telas()
    H=lambda k:np.hstack([cv2.resize(cv2.imread(A+f'hd_{q}_{k}.jpg'),(380,380),interpolation=cv2.INTER_AREA) for q in 'tm']); cv2.imwrite('ref/h1.jpg',np.vstack([np.hstack([H('heroe'),H('rival')]),np.hstack([H('n3'),H('n2')])]))
    F=[]
    for f in('cara_heroe_serio','cara_heroe_fuerza','cara_rival_serio','cara_rival_fuerza','cara_n1','cara_n2','cara_n3','cara_n4'): q=cv2.imread(A+f+'.png',-1).astype(float); k=GENTE[f.split('_')[1]]['piel'][::-1]; q=q[...,:3]*(q[...,3:]/255)+np.array(k)*(1-q[...,3:]/255); F.append(cv2.resize(q,(380,380),interpolation=cv2.INTER_AREA))
    cv2.imwrite('ref/h2.jpg',np.vstack([np.hstack(F[:4]),np.hstack(F[4:])]))
