"""asientos.py [nombre…] : los asientos de los cinco bandos, modelados finos pero livianos. Deja piezas/u_*.npz"""
import sys,os; from forja import *
F_={}
def pieza(n):
    def d(f): F_[n]=f; return f
    return d
sen=sin=math.sin; cos=math.cos
def espiral(cx,cz,r0,r1,a0,v,n=16,y=0.): return [(cx+cos(a0+v*TAU*t)*(r0+(r1-r0)*t),y,cz+sin(a0+v*TAU*t)*(r0+(r1-r0)*t)) for t in np.linspace(0,1,n)]
def rect_r(w,h,r=.3,n=2): # corte de barra con esquinas redondas (w,h mitades)
    q=min(w,h)*r*2 if r<=.5 else r; S=[]
    for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)): S+=[(sx*(w-q)+q*cos(math.radians(a0+90*i/n)),sy*(h-q)+q*sin(math.radians(a0+90*i/n))) for i in range(n+1)]
    return S
def ceja(R,L,m,r=.008): [R.pon(tubo(P,r,5,c),m,60) for P,c in L]
def borla(R,m,x,y,z,e=1.): R.pon(torno([(0,-.10*e),(.022*e,-.10*e),(.016*e,-.035*e),(.008*e,-.028*e),(.014*e,-.014*e),(0,0)],7,x,y).__class__ and mover(torno([(.024*e,-.10*e),(.017*e,-.035*e),(.008*e,-.028*e),(.015*e,-.014*e),(.004*e,0)],7),x,y,z),m,50)
def tejido(pat,w,d,cols,z=.012,onda=.0): # alfombra: dibujo por celdas, juntando las iguales de cada fila
    ny,nx=len(pat),len(pat[0]); V=[];F=[];K=[]
    for j in range(ny):
        i=0
        while i<nx:
            k=i
            while k<nx and pat[j][k]==pat[j][i]: k+=1
            a=len(V); V+=[(-w/2+w*q/nx,-d/2+d*p/ny,z+onda*sen(q*.6+p*.4)) for q,p in((i,j),(k,j),(k,j+1),(i,j+1))]; F.append((a,a+1,a+2,a+3)); K+=[cols[pat[j][i]]]*4; i=k
    K=np.array(K); o=nuevo(V,F); return o,(lambda V_,N_,C_:K*(.94+.12*np.clip(ruid(V_,3.)+.5,0,1))[:,None])
# ── AURORA
TRAV=dict(claro=1.14,hueco=.55,ru=.13,re=2.6,col2='#a99a80',suelo=.30)
@pieza('u_au_banco')
def _(R,rg): # banco en media luna de travertino, con volutas en las puntas
    T=M(MARMOL,'#bfb097',**TRAV); BZ=M(METAL,'#8a6535',col2='#4f8576',tipo='bronce'); r=2.5; A=math.radians(33); arc=lambda dy=0,a=A,n=17:[((r+dy)*sen(t),-r+(r+dy)*cos(t),0) for t in np.linspace(-a,a,n)]; sw=lambda S,a=A,n=17:tubo(arc(0,a,n),1.,sec=S)
    R.pon(sw([(-.60,.395),(-.55,.375),(-.02,.375),(-.02,.465),(-.56,.465),(-.595,.452),(-.61,.425)]),T,40)
    R.pon(sw([(-.05,.10),(.12,.10),(.12,.80),(.15,.83),(.165,.87),(.14,.91),(.09,.925),(.03,.915),(0,.88),(.005,.84),(.03,.82),(-.01,.60),(-.03,.46)],A*.985),T,40)
    R.pon(sw([(-.46,0),(.16,0),(.16,.10),(-.40,.10),(-.46,.07)],A*.97,13),T,40); R.pon(sw([(-.613,.418),(-.600,.418),(-.600,.434),(-.613,.434)],A*.995),BZ,30)
    for g in(-1,0,1): # patas en ménsula
        P=[(-.50,.375),(-.02,.375),(-.02,.10),(-.34,.10),(-.375,.135),(-.36,.18),(-.30,.22),(-.31,.28),(-.38,.32),(-.47,.335)][::-1]; o=silueta(P,-.10,.10,.014,1,'x'); o.matrix_world=Matrix.Translation((0,-r,0))@Matrix.Rotation(-g*A*.80,4,'Z')@Matrix.Translation((0,r,0))@o.matrix_world; R.pon(o,T)
    for g in(-1,1): # brazos con voluta
        t=Matrix.Translation((0,-r,0))@Matrix.Rotation(-g*(A+.012),4,'Z')@Matrix.Translation((0,r,0)); P=[(.13,.10),(.13,.86),(.05,.90),(-.05,.83),(-.18,.73),(-.34,.70),(-.47,.72),(-.545,.66),(-.555,.58),(-.50,.52),(-.52,.44),(-.47,.30),(-.43,.10)]; o=silueta(P[::-1],-.075,.075,.018,2,'x'); o.matrix_world=t@o.matrix_world; R.pon(o,T)
        for h in(-1,1): 
            o=tubo([(x*0+h*.076,y_,z_) for y_,x,z_ in espiral(-.455,.615,.085,.012,PI*.5,-1.6,18)],[.017]*13+[.014,.013,.012,.012,.020],5,0); o.matrix_world=t@o.matrix_world; R.pon(o,T,60)
    LI=M(TELA,'#cfc4ae',claro=1.05,hueco=.75,ru=.08); LZ=M(TELA,'#34507c',claro=1.08,hueco=.7,ru=.10)
    for x,rz,m,w,s in((-.72,16,LZ,.48,2),(-.32,-4,LI,.42,3)): y=-r+math.sqrt(r*r-x*x)-.14; R.pon(mover(almohada(w,w*.92,.21,9,.55,arr=.012,sem=s,red=.12),x,y,.465+w*.44,72,0,-math.degrees(math.asin(x/r))+rz*.4),m,70)
    c=[(-1.55,1.55,-.95,.14,0,.47)] if 0 else [(-.75,.75,-.62,-.02,0,.46),(-.85,.85,-.14,.16,.46,.92),(-1.5,-.70,-.90,-.16,0,.46),(.70,1.5,-.90,-.16,0,.46)]; R.cho+=c
def silla_viena(R,x,y,rz,md,es,rg): # silla de madera curvada
    S=Pieza(); S.sem=R.sem; p=lambda *a,**k:S.pon(tubo(*a,**k),md,70)
    S.pon(torno([(.185,.435),(.205,.44),(.212,.455),(.205,.47),(.185,.474),(.176,.466),(.176,.44)],20,cerr=False),md,60); S.pon(torno([(0,.452),(.10,.455),(.178,.464)],14,cerr=False),es,80); p([(.165*cos(a),.165*sen(a),.25) for a in np.linspace(0,TAU,15)[:-1]],.009,5,0,True)
    for g in(-1,1): p([(g*.15,-.12,.45),(g*.165,-.155,.28),(g*.185,-.20,0)],[.018,.016,.012],6,2)
    p([(-.19,.24,0),(-.165,.19,.26),(-.170,.175,.46),(-.185,.215,.70),(-.150,.26,.88),(0,.275,.945),(.150,.26,.88),(.185,.215,.70),(.170,.175,.46),(.165,.19,.26),(.19,.24,0)],[.012,.015,.016,.015,.014,.014,.014,.015,.016,.015,.012],6,3)
    p([(-.10,.178,.46),(-.115,.21,.66),(-.085,.243,.79),(0,.252,.835),(.085,.243,.79),(.115,.21,.66),(.10,.178,.46)],.010,5,3)
    t=Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(rz),4,'Z'); K=np.array(t); junta(R,S,K); R.sem=S.sem
def junta(R,S,K,e=1.):
    for P,N,C,G in zip(S.P,S.N,S.C,S.G): R.P.append((P@K[:3,:3].T+K[:3,3])); n=N@np.linalg.inv(K[:3,:3]); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9; R.N.append(n); R.C.append(C); R.G.append(G)
@pieza('u_au_cafe')
def _(R,rg): # mesa de mármol con pie de hierro, sombrilla de lona y dos sillas de Viena
    MA_=M(MARMOL,'#cfc6b4',claro=1.08,hueco=.7,ru=.06); H=M(METAL,'#3c3a36',claro=1.6,hueco=.6,ru=.1); MD=M(MADERA,'#7a4f2c',claro=1.25,hueco=.6,tipo='veta',eje=2); ES=M(TELA,'#c8a872',claro=1.05,ru=.06); BR=M(METAL,'#a98044',claro=1.3,hueco=.5); LO=M(TELA,'#d9cfb9',claro=1.04,hueco=.8,ru=.05); PO=M(LISO,'#e9e4da',claro=1.05,hueco=.8,ru=.02)
    R.pon(torno([(0,.715),(.36,.715),(.385,.722),(.39,.735),(.378,.747),(.36,.75),(0,.75)],28),MA_); R.pon(torno([(.10,.02),(.06,.06),(.035,.10),(.045,.14),(.028,.18),(.024,.45),(.036,.52),(.028,.56),(.05,.66),(.12,.70),(.13,.715)],12),H,50)
    for i in range(4): a=PI/4+i*PI/2; R.pon(tubo([(cos(a)*q,sen(a)*q,z) for q,z in((.03,.16),(.12,.17),(.21,.09),(.27,.03),(.32,.035))],[.022,.024,.020,.020,.012],6,2),H,60)
    R.pon(torno([(.024,.70),(.022,2.42),(.012,2.60),(0,2.61)],8),MD); R.pon(torno([(.03,1.98),(.055,1.99),(.055,2.03),(.03,2.04)],10),BR); R.pon(torno([(0,2.575),(.045,2.58),(.05,2.61),(.022,2.63),(.03,2.665),(0,2.70)],10),BR)
    n=8; k=5; V=[];F_c=[];K=[] # lona: curva entre varillas y faldón ondulado
    for i in range(n):
        a=len(V)
        for j in range(6):
            t=j/5
            for q in range(k): u=q/(k-1); th=TAU*(i+u)/n; s=4*u*(1-u); q_=1.30*t*(1-.055*s*t) if j<5 else 1.30*(1-.055*s); z=2.55-.60*t**1.18-.055*s*t; V.append((cos(th)*q_,sen(th)*q_,z)); K.append(i%2)
        for q in range(k): u=q/(k-1); th=TAU*(i+u)/n; s=4*u*(1-u); q_=1.31*(1-.055*s); V.append((cos(th)*q_,sen(th)*q_,1.95-.055*s-.13-.035*abs(sen(u*TAU)))); K.append(i%2)
        for j in range(6): F_c+=[(a+j*k+q,a+(j+1)*k+q,a+(j+1)*k+q+1,a+j*k+q+1) for q in range(k-1)]
    lo=nuevo(V,F_c); V_i=[(a*.992,b*.992,c-.012) for a,b,c in V]; m_=len(V); lo=nuevo(V+V_i,F_c+[tuple(m_+q for q in f[::-1]) for f in F_c]); K=np.array(K+K); R.pon(lo,M(TELA,'#d9cfb9',ru=.05),50,col=lambda V_,N_,C_:np.where(K[:,None]==1,hx('#a8772f'),hx('#ddd3bd'))*(1+.10*ruid(V_,2.))[:,None])
    for i in range(n): a=TAU*i/n; R.pon(tubo([(cos(a)*.03,sen(a)*.03,2.50),(cos(a)*.68,sen(a)*.68,2.215),(cos(a)*1.29,sen(a)*1.29,1.93)],.008,4),MD,60)
    for x,y,a in((-.16,-.10,20),(.17,.08,200)): R.pon(mover(torno([(0,0),(.05,.002),(.072,.012),(.070,.015),(.03,.008)],12),x,y,.75),PO); R.pon(mover(torno([(.018,.008),(.032,.03),(.036,.062),(.033,.062),(.028,.03),(0,.045)],10),x,y,.75),PO,60)
    silla_viena(R,-.62,-.18,72,MD,ES,rg); silla_viena(R,.60,.20,-104,MD,ES,rg); R.cho+=[(-.36,.36,-.36,.36,0,.75),(-.84,-.42,-.38,.02,0,.46),(.40,.82,0,.40,0,.46)]
# ── CENTELLA
@pieza('u_ce_banco')
def _(R,rg): # una sola cinta que se dobla: piso, asiento y cabecera, con listones de teca
    B=M(LISO,'#cdd2d6',claro=1.07,hueco=.62,ru=.05,re=1.2,suelo=.25); TK=M(MADERA,'#8d6039',claro=1.2,hueco=.6,tipo='veta',eje=1); AL=M(METAL,'#6d757c',claro=1.3,hueco=.6); L=M(LUZ,'#7fe6f5',ru=0)
    P=[(1.05,0,.035),(.30,0,.035),(-.70,0,.035),(-1.16,0,.055),(-1.33,0,.20),(-1.20,0,.36),(-.85,0,.415),(0,0,.42),(.80,0,.42),(1.20,0,.47),(1.42,0,.68),(1.33,0,.92),(1.04,0,.975),(.78,0,.93)]; R.pon(tubo(P,[1]*14,suave=3,sec=rect_r(.29,.036,.45,2)),B,50)
    for i in range(17): x=-.86+i*.098; R.pon(caja(x,x+.083,-.268,.268,.452,.476,.006,1),TK,var=.16)
    for g in(-1,1): R.pon(tubo([(x,g*.292,z) for x,z in((-1.18,.352),(-.85,.405),(0,.41),(.80,.41),(1.19,.455),(1.40,.68),(1.32,.905),(1.04,.955))],.0075,4,3),L)
    for x in(-.55,.55): R.pon(silueta([(.20,.40),(.27,.40),(.40,.86),(.375,.875),(.33,.86)],x-.012,x+.012,.004,1,'x'),AL)
    for i,z in enumerate((.58,.68,.78)): R.pon(tubo([(-.80,.275+i*.029,z),(.80,.275+i*.029,z)],1.,sec=[(q[0]*.95+q[1]*.0,q[1]) for q in rect_r(.013,.040,.35,1)]),TK,var=.12)
    R.cho+=[(-1.33,1.42,-.29,.29,0,.475),(-.8,.8,.27,.38,.475,.84),(.80,1.42,-.29,.29,.475,.97)]
@pieza('u_ce_sillon')
def _(R,rg): # butaca de casco moldeado, giratoria
    B=M(LISO,'#c9ced2',claro=1.06,hueco=.6,ru=.04); T=M(TELA,'#3f5563',claro=1.12,hueco=.65,ru=.10); AL=M(METAL,'#7a8288',claro=1.3); L=M(LUZ,'#7fe6f5',ru=0)
    def casco(d,n=22,k=8): # huevo cortado: borde alto atrás, bajo adelante
        V=[];F=[]
        for j in range(k+1):
            for i in range(n): a=TAU*i/n; at=.5+.5*sen(a); bo=.40+.72*at**1.5; t=j/k; f=t*bo; q=(.10+.36*sen(min(1,t*1.15)*PI/2))*(1-.16*max(0,t-.6)*at)+d; V.append((cos(a)*q*1.02,sen(a)*q*.95+.13*at*t**2-.02,.30+f-d*.8))
        for j in range(k): F+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
        return V,F,n,k
    V,F,n,k=casco(0); V2,F2,_n,_k=casco(-.035); m=len(V); F=F+[tuple(m+q for q in f[::-1]) for f in F2]+[(k*n+i,k*n+(i+1)%n,m+k*n+(i+1)%n,m+k*n+i) for i in range(n)]+[tuple(range(n))[::-1]]; o=nuevo(V+V2,F); KK=len(V); nor=lambda V_,N_,C_:np.where((np.arange(len(V_))>=KK)[:,None],hx('#46606f')*(1+.12*ruid(V_,3.))[:,None],C_); R.pon(o,B,75,col=nor)
    R.pon(mover(almohada(.62,.58,.20,10,.42,red=1),0,-.03,.545,-3),T,70); R.pon(mover(almohada(.48,.40,.17,9,.52,arr=.006,sem=2,red=.25),0,.21,.76,72),T,70); R.pon(torno([(.30,0),(.30,.012),(.27,.022),(.05,.034),(.035,.06),(.032,.26),(.10,.30)],20),AL,50); R.pon(torno([(.300,.004),(.307,.008),(.300,.012)],20,cerr=False),L); R.cho+=[(-.44,.44,-.44,.44,0,.54),(-.40,.40,.28,.52,.54,1.3)]
# ── ECLIPSE
@pieza('u_ec_banco')
def _(R,rg): # banco de hierro forjado con volutas y listones
    H=M(METAL,'#35323a',claro=1.75,hueco=.6,ru=.12,re=5); MD=M(MADERA,'#5b3527',claro=1.35,hueco=.6,tipo='veta',eje=0); PL=M(METAL,'#a99cc0',claro=1.2,hueco=.5); b=lambda P,r=.013,s=2,k=0,pl=.6:R.pon(tubo(P,r,6 if pl==1 else 4,s,plano=pl,giro=k),H,60); W=.78
    for g in(-1,1): # costados: pata, asiento, apoyabrazos con voluta
        x=g*W; yz=lambda P:[(x,y,z) for y,z in P]; e=lambda cy,cz,r0,r1,a0,v,n=11:[(q[0],q[2]) for q in espiral(cy,cz,r0,r1,a0,v,n)]
        b(yz([(-.34,0),(-.27,.10),(-.23,.24),(-.26,.40)]+[(-.30,.52),(-.29,.62),(-.20,.68),(-.05,.665),(.12,.67),(.235,.70)]),[.017]*10,3,pl=1); b(yz([(.36,0),(.26,.14),(.215,.36),(.235,.62),(.29,.86),(.33,.99)]),.017,3,pl=1); b(yz([(-.27,.40),(0,.385),(.215,.40)]),.015,2)
        b(yz(e(-.255,.60,.085,.012,PI*.55,1.5)),.010); b(yz(e(-.02,.52,.115,.014,-PI*.5,1.4)),.010); b(yz(e(.10,.17,.13,.016,PI*.5,-1.35)),.010); b(yz(e(-.13,.17,.12,.016,PI*.5,1.35)),.010); R.pon(ico_(.026,2,x,-.34,.02),H,60); R.pon(ico_(.026,2,x,.36,.02),H,60); R.pon(torno([(.018,0),(.026,.02),(.022,.045),(.010,.06),(.018,.08),(0,.11)],8).__class__ and mover(torno([(.018,0),(.028,.02),(.022,.05),(.010,.062),(.017,.082),(.002,.115)],8),x,.33,.985),H,60)
    for i in range(6): y=-.255+i*.088; R.pon(caja(-W-.03,W+.03,y,y+.070,.400-.010*(1-abs(i-2.5)/2.5),.424-.010*(1-abs(i-2.5)/2.5),.006,1),MD,var=.14)
    yb=lambda z:.235+(z-.52)*.2; pl=lambda P:[(p[0],yb(p[2]),p[2]) for p in P]
    b([(-W,yb(.52),.52),(W,yb(.52),.52)],.013,0); b(pl([(-W,0,.90),(-.52,0,.935),(-.25,0,.975),(0,0,1.02),(.25,0,.975),(.52,0,.935),(W,0,.90)]),.015,3,pl=1)
    for g in(-1,1): # corazón de volutas
        b(pl(espiral(g*.345,.69,.15,.016,PI/2 if g>0 else PI/2,g*1.6,18)),.011); b(pl([(g*.345,0,.84),(g*.20,0,.90),(g*.10,0,.93)]),.010); b(pl(espiral(g*.625,.80,.085,.012,-PI/2,g*1.4,12)),.009); b(pl([(g*.625,0,.715),(g*.55,0,.60),(g*.60,0,.52)]),.009); b(pl([(g*.345,0,.54),(g*.20,0,.58),(g*.115,0,.66)]),.009)
    lu=[(cos(a)*.125,sen(a)*.125) for a in np.linspace(math.radians(50),math.radians(310),17)]+[(.045+cos(a)*.105,sen(a)*.105) for a in np.linspace(math.radians(295),math.radians(65),13)]; o=silueta(lu,-.014,.014,.006,1); mover(o,.01,yb(.775)-.005,.775,-11); R.pon(o,PL,50)
    R.cho+=[(-.80,.80,-.28,.24,0,.425),(-.80,.80,.22,.36,.425,1.0)]
def orejero(R,x,y,rz,rg,c='#5a1f2b'): # sillón orejero capitoné
    S=Pieza(); S.sem=R.sem; T=M(TELA,c,claro=1.45,hueco=.45,ru=.10); O_=M(METAL,'#9a7440',claro=1.3); MD=M(MADERA,'#3a2019',claro=1.6,hueco=.6,tipo='veta',eje=2)
    S.pon(caja(-.335,.335,-.33,.30,.20,.37,.045,3),T,60); S.pon(mover(almohada(.58,.64,.20,8,.30),0,-.045,.435),T,75)
    bt=[(a,b) for j,b in enumerate((-.45,0,.45)) for a in((-.5,0,.5) if j%2==0 else (-.25,.25))]; o=almohada(.60,.80,.26,16,.24,botones=bt); o=aplica(o); [setattr(v,'co',(v.co.x,v.co.y,v.co.z-.9*v.co.x**2*0+.10*(v.co.x/.3)**2)) for v in o.data.vertices]; mover(o,0,.235,.80,79); S.pon(o,T,75)
    for a,b in bt: S.pon(ico_(.013,1,a*.30,.125+(b*.4)*.19+.03*(a/.5)**2*.6,.80+b*.40),T,60)
    S.pon(caja(-.32,.32,.27,.36,.22,1.13,.04,3) if 0 else mover(caja(-.315,.315,-.05,.05,-.46,.46,.045,3),0,.335,.72,-10),T,60)
    for g in(-1,1): # brazo enrollado y oreja
        S.pon(tubo([(g*.375,-.36,.575),(g*.375,.26,.60)],[.085,.080],14),T,60); S.pon(caja(g*.375-.055,g*.375+.055,-.335,.27,.20,.55,.03,2),T,60); S.pon(mover(torno([(.088,0),(.088,.012),(.060,.022),(.02,.026),(0,.018)],14),g*.375,-.36,.575,90),T,60)
        S.pon(silueta([(-.02,.60),(.32,.60),(.42,1.16),(.34,1.20),(.16,1.14),(.05,1.0),(.03,.84)][::-1],g*.335-.045,g*.335+.045,.038,3,'x'),T,60)
        for i in range(9): a=TAU*i/9; S.pon(mover(ico_(.0075,1),g*.375+cos(a)*.075,-.382,.575+sen(a)*.075),O_,60)
        S.pon(tubo([(g*.30,-.29,.21),(g*.335,-.335,.14),(g*.305,-.315,.06),(g*.33,-.35,.012)],[.034,.030,.016,.022],7,2),MD,60); S.pon(tubo([(g*.28,.27,.21),(g*.29,.36,.0)],[.026,.017],6),MD,60)
    K=np.array(Matrix.Translation((x,y,0))@Matrix.Rotation(math.radians(rz),4,'Z')); junta(R,S,K); R.sem=S.sem
@pieza('u_ec_mesa')
def _(R,rg): # mesa de cartas con paño, candelabro y dos sillones orejeros
    MD=M(MADERA,'#3f241b',claro=1.6,hueco=.55,tipo='veta',eje=0); FE=M(TELA,'#1f3d36',claro=1.05,ru=.08); PL=M(METAL,'#b9b3c4',claro=1.2,hueco=.5); CE=M(LISO,'#e6dcc6',claro=1.05); 
    R.pon(torno([(0,.70),(.46,.70),(.49,.71),(.50,.728),(.49,.746),(.455,.752),(.445,.744),(0,.744)],28),MD); R.pon(torno([(0,.7455),(.445,.7455)],24,cerr=False),FE); R.pon(torno([(.11,.14),(.12,.17),(.07,.21),(.05,.27),(.085,.36),(.095,.42),(.05,.50),(.04,.56),(.07,.64),(.17,.69),(.18,.70)],16),MD,50)
    for i in range(3): a=PI/2+i*TAU/3; R.pon(tubo([(cos(a)*q,sen(a)*q,z) for q,z in((.05,.20),(.16,.21),(.27,.12),(.34,.03),(.40,.03))],[.036,.038,.030,.026,.018],7,2),MD,60)
    R.pon(mover(torno([(.055,0),(.055,.008),(.02,.02),(.012,.05),(.018,.07),(.010,.10),(.012,.15),(.028,.165),(.028,.17),(.012,.172),(.012,.26),(0,.262)],10),0,.22,.745),PL,45); R.pon(mover(torno([(.004,0),(.010,.012),(.006,.030),(0,.045)],6),0,.22,1.012),M(LUZ,'#ffc36b',ru=0),60); R.pon(mover(torno([(.012,0),(.0125,.088),(0,.09)],8),0,.22,.918),CE)
    for x,y,a,c in((-.17,-.05,18,'#efe9dd'),(-.13,-.04,2,'#efe9dd'),(-.09,-.045,-14,'#efe9dd'),(.16,.03,200,'#6a2438'),(.20,.05,182,'#6a2438')): R.pon(mover(caja(-.032,.032,-.045,.045,0,.002,0),x,y,.747+.002*rg.random(),0,0,a),M(LISO,c,ru=.02))
    for x,y,c,k in((.08,-.20,'#7a2436',5),(.135,-.17,'#d8cfc0',3),(.05,-.14,'#4b3a72',4)): R.pon(mover(torno([(0,0),(.021,0),(.021,.0065*k),(0,.0065*k)],10),x,y,.746),M(LISO,c,ru=.03,claro=1.2))
    orejero(R,-.98,-.12,82,rg); orejero(R,.96,.16,-104,rg,'#3b2c55'); R.cho+=[(-.44,.44,-.44,.44,0,.75),(-1.36,-.62,-.52,.28,0,.45),(-1.38,-1.2,-.5,.26,.45,1.2),(.60,1.34,-.24,.56,0,.45),(1.18,1.36,-.22,.54,.45,1.2)]
@pieza('u_ec_sillon')
def _(R,rg): orejero(R,0,0,0,rg); R.cho+=[(-.46,.46,-.38,.32,0,.45),(-.36,.36,.20,.44,.45,1.2)]
# ── COLMENA
def tronco_(R,x,y,z0,z1,r,co,ma,n=18,sem=0): # tocón con corteza y anillos
    rg=random.Random(sem); fa=[rg.uniform(0,TAU) for _ in range(3)]; f=lambda a,z:r*(1+.07*sen(3*a+fa[0])+.05*sen(7*a+fa[1]+z*3)+.035*(1 if int(a/TAU*n)%2 else -1)+.22*math.exp(-(z-z0)/.07)*(.6+.4*sen(4*a+fa[2]))); V=[];F=[]; Z=np.linspace(z0,z1,5)
    for z in Z: V+=[(x+cos(TAU*i/n)*f(TAU*i/n,z),y+sen(TAU*i/n)*f(TAU*i/n,z),z) for i in range(n)]
    for j in range(4): F+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    R.pon(nuevo(V,F),co,30); T=[]; k=5; G=[]
    for j in range(k): q=[.92,.70,.46,.24,.05][j]; T+=[(x+cos(TAU*i/n)*f(TAU*i/n,z1)*q*(1 if j else 1.0),y+sen(TAU*i/n)*f(TAU*i/n,z1)*q,z1+.004) for i in range(n)]
    T=[(p[0],p[1],p[2]-(.004 if j<n else 0)) for j,p in enumerate(T)]; T=[(x+(p[0]-x)/.92,y+(p[1]-y)/.92,p[2]) if j<n else p for j,p in enumerate(T)]
    for j in range(k-1): G+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    G+=[tuple((k-1)*n+i for i in range(n))]; R.pon(nuevo(T,G),ma,60,col=lambda V_,N_,C_:C_*(.80+.28*(.5+.5*np.sin(np.hypot(V_[:,0]-x,V_[:,1]-y)/r*17)))[:,None])
def hongo_(R,x,y,z,h,r,c,rg,incl_=0): # hongo suave con láminas
    P=Pieza(); P.sem=R.sem; TA=M(LISO,'#d8ccb2',claro=1.05,hueco=.7,ru=.08); SO=M(LISO,c,claro=1.10,hueco=.7,ru=.12,re=6)
    P.pon(tubo([(0,0,0),(.12*r,0,h*.5),(0,0,h)],[r*.26,r*.17,r*.15],7,2),TA,70); P.pon(torno([(r*.14,h-.02*r),(r*.86,h+.02*r),(r*1.0,h+.06*r),(r*.96,h+.24*r),(r*.76,h+.46*r),(r*.40,h+.60*r),(0,h+.64*r)],14),SO,62,col=lambda V_,N_,C_:np.where((N_[:,2]<-.3)[:,None],hx('#cdbb9a')*(.82+.18*np.cos(np.arctan2(V_[:,1],V_[:,0])*14))[:,None],C_*(.86+.20*np.clip((V_[:,2]-h)/(.6*r),0,1))[:,None]))
    junta(R,P,np.array(Matrix.Translation((x,y,z))@Euler((math.radians(incl_),0,rg.uniform(0,TAU))).to_matrix().to_4x4())); R.sem=P.sem
def musgo(R,x,y,z,rx,ry,h,sem): o=ico_(1,2); o.data.transform(Matrix.Diagonal((rx,ry,h,1))); o=ruido(aplica(o),.035,5.,2,sem); mover(o,x,y,z); R.pon(o,M(7,'#5f7a35',claro=1.2,hueco=.6,ru=.2,col2='#7d9242'),70)
CORT=lambda:M(MADERA,'#5a4530',claro=1.5,hueco=.5,tipo='veta',eje=2,ru=.2,suelo=.25)
@pieza('u_co_banco')
def _(R,rg): # tablón de borde vivo sobre dos tocones, con musgo y hongos
    CO=CORT(); MA=M(MADERA,'#a97c4a',claro=1.15,hueco=.6,tipo='veta',eje=0,ru=.1); n=20; V=[];F=[]; S=((-1,-.55),(-.93,.2),(-.84,1),(-.4,1.0),(0,1.0),(.4,1.0),(.86,1),(.95,.25),(1,-.5),(.7,-1),(-.7,-1)); k=len(S)
    for i in range(n+1):
        t=i/n; x=-1.12+2.24*t; w=.255+.030*sen(t*7+1)+.018*sen(t*17); ce=.035*sen(t*4.2); e=(1-abs(2*t-1)**14*.25)
        for j,(a,b) in enumerate(S): V.append((x+(.03*sen(j*2.1) if i in(0,n) else 0),ce+a*w*e+(.012*sen(i*2.7+j) if b<1 else 0),.42+b*.052+(.010*sen(i*1.9+j*2) if b<0 else 0)))
    for i in range(n): F+=[(i*k+j,(i+1)*k+j,(i+1)*k+(j+1)%k,i*k+(j+1)%k)[::-1] for j in range(k)]
    F+=[tuple(range(k)),tuple(n*k+j for j in range(k))[::-1]]; o=nuevo(V,F); bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(o.data); bm.free(); cy=lambda x:.035*np.sin((x+1.12)/2.24*4.2)
    R.pon(o,MA,36,col=lambda V_,N_,C_:np.where(((V_[:,2]<.468)&(np.abs(V_[:,0])<1.09))[:,None],hx('#54402c')*(1+.35*ruid(V_,7.))[:,None],C_*(1-.16*np.clip(np.abs(V_[:,1]-cy(V_[:,0]))/.25,0,1)**4)[:,None]))
    tronco_(R,-.70,.02,0,.37,.19,CO,MA,16,3); tronco_(R,.72,-.02,0,.37,.21,CO,MA,16,5)
    for x,y,rx,ry,h,s in((-.98,.10,.10,.09,.03,1),(.98,-.12,.12,.10,.03,2)): musgo(R,x,y,.47,rx,ry,h,s)
    musgo(R,-.86,-.20,.03,.16,.10,.06,4); musgo(R,.90,.20,.03,.15,.12,.07,6)
    for x,y,h,r,c in((-.98,-.24,.16,.085,'#b5653a'),(-1.10,-.12,.09,.055,'#b5653a'),(-.90,-.33,.07,.042,'#c07a48'),(1.02,.22,.20,.095,'#c9973f'),(1.14,.10,.11,.06,'#c9973f')): hongo_(R,x,y,0,h,r,c,rg,rg.uniform(-8,8))
    R.cho+=[(-1.12,1.12,-.27,.30,0,.475)]
@pieza('u_co_pod')
def _(R,rg): # huevo de mimbre colgado de una rama doblada
    CO=CORT(); MI=M(MADERA,'#b08a55',claro=1.25,hueco=.5,ru=.12,re=4); CU_=M(TELA,'#c98d35',claro=1.12,hueco=.6,ru=.08); VE=M(TELA,'#6f8246',claro=1.1,hueco=.6,ru=.08); SO=M(TELA,'#8a7350',claro=1.2)
    R.pon(tubo([(.10,.62,-.05),(.16,.70,.35),(.12,.80,1.0),(.02,.74,1.65),(-.04,.46,2.12),(-.02,.14,2.26),(.0,-.04,2.20)],[.125,.095,.080,.070,.056,.040,.022],8,3),CO,60)
    for a in(200,320,80,30): R.pon(tubo([(.12,.66,.28),(.12+cos(math.radians(a))*.18,.66+sen(math.radians(a))*.18,.08),(.12+cos(math.radians(a))*.42,.66+sen(math.radians(a))*.42,-.03)],[.07,.05,.018],6,2),CO,60)
    cz=1.02; ab=lambda p:p[1]<-.16+.10*abs(p[2]-cz) # la boca del huevo
    e=lambda a,t:(cos(a)*.50*sen(t)*(1-.10*cos(t)),sen(a)*.47*sen(t)*(1-.10*cos(t)),cz+.70*cos(t)*-1)
    N=13
    for g in(-1,1): # dos familias de varas cruzadas, cortadas en la boca
        for i in range(N):
            P=[]; L=[]
            for t in np.linspace(.12,PI-.12,17):
                p=e(TAU*i/N+g*(t-PI/2)*.95,t); q=np.array(p); q[:2]*=(1.012 if g>0 else .988)
                if ab(p): 
                    if len(P)>2: L.append(P)
                    P=[]
                else: P.append(q)
            if len(P)>2: L.append(P)
            for P in L: R.pon(tubo(P,.0115,4,0,plano=.55),MI,70)
    B=[]
    for a in np.linspace(0,TAU,27)[:-1]: # aro de la boca, buscado sobre el huevo
        zz=cz+.53*sen(a); th=math.acos(np.clip(-(zz-cz)/.70,-1,1)); y=-.16+.10*abs(zz-cz); rx=sen(th)*(1-.10*cos(th)); q=max(0,1-(y/(.47*rx))**2) if rx>.01 else 0; B.append((cos(a)/max(.2,abs(cos(a)))*0+math.copysign(math.sqrt(q)*.50*rx,cos(a)),y,zz))
    R.pon(tubo(B,.024,6,0,True),MI,70)
    for g in(-1,1): R.pon(tubo([(g*.08,0,cz+.68),(g*.03,-.02,cz+.95),(0,-.04,2.20)],.012,5,2),SO,70)
    R.pon(mover(almohada(.80,.74,.26,10,.42,hund=.12,red=1),0,.05,.60),CU_,75); R.pon(mover(almohada(.48,.44,.19,9,.52,arr=.010,sem=3,red=.2),.05,.24,.88,70,8,-8),VE,75); R.cho+=[(-.45,.45,-.18,.45,.38,.66),(0,.26,.55,.82,0,2.1)]
    musgo(R,.36,.60,0,.16,.12,.07,3); hongo_(R,-.16,.42,0,.13,.07,'#b5653a',rg); hongo_(R,-.07,.36,0,.08,.045,'#b5653a',rg)
# ── ERRANTES
KI=dict(a='#7c2f22',b='#c9a25c',c='#23404a',d='#d9ccb0',e='#a8552c')
def kilim(nx,ny,f=1): # guarda de rombos y cenefas
    P=[]
    for j in range(ny):
        r=''
        for i in range(nx):
            bo=min(i,nx-1-i,j,ny-1-j); u=(i+.5)%12-6; v=(j+.5-ny/2); q=abs(u)*1.0+abs(v)*(6/(ny/2-3)); r+='c' if bo==0 else ('d' if (i+j)%4<2 else 'a') if bo==1 else 'c' if bo==2 else 'b' if q<1.6 else 'a' if q<3.0 else 'd' if q<3.9 else 'e' if q<5.4 else ('b' if (i+j)%5==0 else 'a')
        P.append(r)
    return P
def franjas_(P): # almohadón a rayas tejidas: color por la posición en el largo
    return lambda V_,N_,C_:C_
@pieza('u_er_banco')
def _(R,rg): # catre de madera torneada con soga tejida, manta y almohadones
    MD=M(MADERA,'#6f4527',claro=1.4,hueco=.5,tipo='veta',eje=2,suelo=.2); MX=M(MADERA,'#6f4527',claro=1.4,hueco=.5,tipo='veta',eje=0); SO=M(TELA,'#bfa270',claro=1.1,hueco=.6,ru=.12,re=6); W,D=.98,.40
    for x in(-W,W):
        for y in(-D,D): R.pon(torno([(.022,0),(.030,.02),(.024,.05),(.036,.09),(.044,.15),(.030,.20),(.026,.24),(.038,.26),(.038,.28),(.030,.30),(.047,.31),(.047,.45),(.034,.46),(.026,.475),(.036,.50),(.030,.53),(0,.55)],10).__class__ and mover(torno([(.022,0),(.031,.02),(.024,.05),(.038,.10),(.044,.15),(.028,.21),(.039,.26),(.028,.30),(.047,.31),(.047,.45),(.026,.475),(.037,.505),(.02,.535),(.0,.55)],10),x,y,0),MD,48)
    for y in(-D,D): R.pon(tubo([(-W,y,.385),(W,y,.385)],.033,8),MX,60)
    for x in(-W,W): R.pon(tubo([(x,-D,.385),(x,D,.385)],.031,8),MX,60)
    for i in range(22): x=-W+.05+(2*W-.10)*i/21; R.pon(tubo([(x,-D-.034,.385),(x,-D+.03,.424),(x,0,.402),(x,D-.03,.424),(x,D+.034,.385)],[.024]*5,4,0,plano=.32),SO,70,var=.12)
    for i in range(9): y=-D+.05+(2*D-.10)*i/8; R.pon(tubo([(-W-.03,y,.395),(-W+.04,y,.430),(0,y,.412),(W-.04,y,.430),(W+.03,y,.395)],[.022]*5,4,0,plano=.30),SO,70,var=.12)
    for g in(-1,1): R.pon(silueta([(-.38,.52),(-.38,.60),(-.30,.66),(-.20,.67),(-.12,.74),(0,.79),(.12,.74),(.20,.67),(.30,.66),(.38,.60),(.38,.52)][::-1],g*W-.016,g*W+.016,.007,1,'x',huecos=([(cos(a)*.052,.655+sen(a)*.052) for a in np.linspace(0,TAU,11)[:-1]],)),MD)
    # manta kilim que cae por el frente
    nx,ny=36,20; P=kilim(nx,ny); L=[(0,.36,.445),(.18,.14,.437),(.42,-.16,.437),(.62,-.40,.452),(.68,-.448,.42),(.80,-.455,.28),(1.,-.452,.13)]; ya=lambda t:[np.interp(t,[q[0] for q in L],[q[k] for q in L]) for k in(1,2)]; V=[];F=[];K=[]
    for j in range(ny):
        i=0
        while i<nx:
            k=i
            while k<nx and P[j][k]==P[j][i] and k-i<6: k+=1
            a=len(V)
            for q,p in((i,j),(k,j),(k,j+1),(i,j+1)): y,z=ya(1-p/ny); t=1-p/ny; V.append((-.10+.62*q/nx+.012*sen(t*9),y-(.012*sen(q*.55) if t>.66 else 0),z+.004+(.004*sen(q*.8+p) if t<.6 else 0)))
            F.append((a,a+1,a+2,a+3)); K+=[hx(KI[P[j][i]])]*4; i=k
    K=np.array(K); R.pon(nuevo(V,F),M(DOBLE,'#ffffff',ru=0),70,col=lambda V_,N_,C_:K*(.92+.2*np.clip(ruid(V_,5.)+.4,0,1))[:,None])
    for i in range(16): x=-.09+.60*i/15; R.pon(tubo([(x,-.455,.135),(x+rg.uniform(-.008,.008),-.462,.075)],[.006,.009],3),M(TELA,KI['d'],ru=.1),70)
    ray=lambda c1,c2,c3,ej,e:(lambda V_,N_,C_:np.where((np.abs(V_@ej)*e%1<.16)[:,None],hx(c2),np.where((np.abs(V_@ej)*e%1>.84)[:,None],hx(c3),hx(c1)))*(1+.12*ruid(V_,5.))[:,None]); X_=np.array((1.,0,0))
    TE=M(TELA,'#ffffff',ru=0)
    for x,c in((-.70,('#7c2f22','#d9ccb0','#c9a25c')),): # rodillo
        R.pon(tubo([(x,-.30,.545),(x,-.28,.545),(x,.28,.545),(x,.30,.545)],[.055,.115,.115,.055],14),M(TELA,c[0],claro=1.15,hueco=.6),60); [R.pon(tubo([(x,y-.012,.545),(x,y+.012,.545)],.119,14),M(TELA,c[1],ru=.05),60) for y in(-.17,-.13,.13,.17)]; borla(R,M(TELA,c[2]),x,-.315,.56,1.1)
    for x,y,rx,rz,c,s in((.74,.10,74,-78,'#23404a',1),(.60,.20,70,-20,'#a8552c',2)): 
        w=.44; R.pon(mover(almohada(w,w,.21,9,.55,arr=.012,sem=s,red=.12),x,y,.445+w*.46,rx,0,rz),M(TELA,c,claro=1.15,hueco=.6,ru=.08),75)
    R.cho+=[(-1.02,1.02,-.43,.43,0,.44)]
@pieza('u_er_tapete')
def _(R,rg): # ronda de té: alfombra, pufs de cuero cosido y bandeja de bronce
    o,c=tejido(kilim(48,32),2.5,1.75,{k:hx(v) for k,v in KI.items()},.014); R.pon(o,M(TELA,'#ffffff',ru=0),60,col=c); R.pon(caja(-1.25,1.25,-.875,.875,0,.013,0),M(TELA,KI['c']))
    for g in(-1,1):
        for i in range(22): y=-.85+1.70*i/21; R.pon(tubo([(g*1.25,y,.008),(g*(1.33+.01*sen(i*3)),y+rg.uniform(-.01,.01),.006)],[.008,.010],3,plano=.6),M(TELA,KI['d'],ru=.1),70)
    def puf(x,y,r,h,c1,c2): # gajos hundidos en la costura
        n=12;k=3;Z=((.55,0),(.86,.10),(1.,.32),(1.,.62),(.90,.86),(.66,.98),(.34,1.02),(.10,.985)); V=[];F=[]; m=n*k
        for q,z in Z: V+=[(x+cos(TAU*i/m)*r*q*(1-.055*(i%k==0)*(q>.2)),y+sen(TAU*i/m)*r*q*(1-.055*(i%k==0)*(q>.2)),z*h-.010*(i%k==0)*(z>.8)) for i in range(m)]
        for j in range(len(Z)-1): F+=[(j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i) for i in range(m)]
        F.append(tuple((len(Z)-1)*m+i for i in range(m))); C1,C2=hx(c1),hx(c2)
        def col(V_,N_,C_): a=np.arctan2(V_[:,1]-y,V_[:,0]-x)/TAU*n; q=np.hypot(V_[:,0]-x,V_[:,1]-y)/r; es=np.abs((a%1)-.5)*2; f=(V_[:,2]>.80*h)&(q<.95-.55*es); return np.where(f[:,None],C2,C1)*(1-.30*(es>.98)+.16*ruid(V_,5.))[:,None]
        R.pon(nuevo(V,F),M(CUERO,c1,ru=0),62,col=col)
    puf(-.80,-.30,.29,.34,'#6b3a20','#c59b5a'); puf(.82,-.22,.27,.32,'#7c2f22','#d9ccb0'); puf(.10,.55,.30,.33,'#8a5a2c','#23404a'); R.cho+=[(-1.06,-.54,-.56,-.04,0,.34),(.58,1.06,-.46,.02,0,.32),(-.17,.37,.28,.82,0,.33),(-.36,.36,-.42,.30,0,.40)]
    MD=M(MADERA,'#5d3a22',claro=1.4,hueco=.5,tipo='veta',eje=2); BZ=M(METAL,'#b08542',claro=1.3,hueco=.5,ru=.08)
    for i in range(6): a=TAU*i/6; b=TAU*(i+3)/6; R.pon(tubo([(cos(a)*.27,sen(a)*.27-.06,.0),(cos(a)*.24,sen(a)*.24-.06,.38)],[.016,.014],6),MD,60); a2=a+TAU/6; q=.25; p0=np.array((cos(a)*q,sen(a)*q-.06)); p1=np.array((cos(a2)*q,sen(a2)*q-.06)); R.pon(tubo([(*(p0),.24),(*(p0*.75+p1*.25),.32),(*((p0+p1)/2),.345),(*(p0*.25+p1*.75),.32),(*(p1),.24)],.012,5,0),MD,60)
    R.pon(mover(torno([(0,.385),(.33,.385),(.365,.392),(.38,.415),(.372,.418),(.35,.402),(.30,.396),(.16,.396),(.15,.400),(0,.400)],28),0,-.06,0),BZ,40)
    R.pon(mover(torno([(.045,0),(.075,.03),(.082,.07),(.066,.115),(.035,.145),(.028,.165),(.036,.172),(.030,.19),(.010,.21),(.014,.225),(0,.245)],14),0,-.03,.40),M(METAL,'#b7b2a6',claro=1.2,hueco=.5),50); R.pon(tubo([(-.07,-.03,.455),(-.12,-.03,.47),(-.135,-.03,.55),(-.165,-.03,.585)],[.018,.014,.009,.007],6,2),M(METAL,'#b7b2a6',claro=1.2,hueco=.5),60); R.pon(tubo([(.035,-.03,.56),(.10,-.03,.575),(.125,-.03,.51),(.075,-.03,.455)],.007,5,3),M(METAL,'#b7b2a6',claro=1.2,hueco=.5),60)
    for a in(210,265,320): x,y=cos(math.radians(a))*.21,-.06+sen(math.radians(a))*.21; R.pon(mover(torno([(.020,0),(.024,.02),(.020,.035),(.028,.075),(.026,.075),(.018,.04),(0,.045)],9),x,y,.40),M(LISO,'#5f8f7a',claro=1.2,hueco=.7),60)
if __name__=='__main__':
    os.makedirs('piezas',exist_ok=True)
    for n in(sys.argv[1:] or F_): limpia(); R=Pieza(); F_[n](R,random.Random(7)); print(n,R.guarda(f'piezas/{n}.npz'))
