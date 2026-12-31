# Palabras de bloques dentro de cada escena. Cada una se ubica con la cámara y después vive en el mundo (con paralaje).
from comun import *
LE.update({'B':'11110 10001 10001 11110 10001 10001 11110','P':'11110 10001 10001 11110 10000 10000 10000','M':'10001 11011 11111 10101 10001 10001 10001','V':'10001 10001 10001 10001 01010 01010 00100','X':'10001 10001 01010 00100 01010 10001 10001','K':'10001 10010 10100 11000 10100 10010 10001','C':'01111 10000 10000 10000 10000 10000 01111','J':'00111 00010 00010 00010 00010 10010 01100','T':'11111 00100 00100 00100 00100 00100 00100',"'":'11 11 01 00 00 00 00','+':'000 000 010 111 010 000 000','!':'1 1 1 1 1 0 1','*':'0110110 1111111 1111111 1111111 0111110 0011100 0001000',' ':'00 00 00 00 00 00 00'})
Rx=lambda a:Matrix.Rotation(a,4,'X');Ry=lambda a:Matrix.Rotation(a,4,'Y');Rz=lambda a:Matrix.Rotation(a,4,'Z');Tr=Matrix.Translation;rd=math.radians
def lm(c,fr,la,tapa,g):  # letra: frente, costado y tapa (los bloques sin nada arriba)
    n=f'l3{c}{fr}{la}{tapa}{g}'
    if D.meshes.get(n):return D.meshes[n]
    f=LE[c].split();w=len(f[0]);V_=np.full((w,g,7),-1,np.int16)
    for k,l in enumerate(f):
        for i,q in enumerate(l):
            if q=='1':
                V_[i,0,6-k]=N[fr];V_[i,1:,6-k]=N[la]
                if tapa and not any(f[z][i]=='1' for z in range(k)):V_[i,:,6-k]=N[tapa]
    return bloques(n,V_,(-w/2,-g/2,-3.5),False)
def anc(c):return len(LE[c].split()[0])
class Pal:
    """txt, t0→t1, u/v: lugar en pantalla (−1…1), w: ancho en pantalla, d: distancia; sg: cuánto sigue a la cámara (0 fija en el mundo)"""
    def __init__(s,up,cam,txt,t0,t1,u=0,v=.5,w=.7,d=9,fr='blanco',la='lila',tapa=None,g=2,en='cae',sa=None,sg=.8,modo='mundo',yaw=0,cab=0,rol=0,tr=None,luz=.45,dt=.05,col=None):
        s.__dict__.update(locals());s.R=np.random.RandomState(len(txt)*7+ord(txt[0]));s.piv=ob('pv3');s.L=[];tr=(t0+.12) if tr is None else tr
        T=sum(anc(c) for c in txt)+len(txt)-1;x=-T/2;up(tr);le=cam.o.data.lens;hw=d*18/le*.5625;s.e=2*hw*w/T;s.lo=(u*hw,v*d*18/le,-d);s.M0=s.base(cam.o.matrix_world.copy());s.v=s.R.normal(size=(len(txt),3));s.wv=s.R.uniform(-7,7,(len(txt),3))
        for i,c in enumerate(txt):
            a=anc(c);f,l_=(col[c] if col and c in col else(fr,la));o=ob('l3',lm(c,f,l_,tapa,g),s.piv);o['tx']=1
            if luz:
                o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(mat_brillo(f'br{luz}',luz))
            s.L.append((o,(x+a/2),i));x+=a+1
        s.piv.scale=(s.e,)*3
    def base(s,C):
        p=C@Vector(s.lo);z=C.to_euler('XYZ')
        if s.modo=='cam':r=Matrix.Rotation(0,4,'X')@C.to_quaternion().to_matrix().to_4x4()@Rx(-math.pi/2)
        else:
            f=C.to_quaternion()@Vector((0,0,-1));r=Rz(math.atan2(-f.x,f.y))
        return Tr(p)@r@Rz(rd(s.yaw))@Rx(rd(s.cab))@Ry(rd(s.rol))
    def __call__(s,t,C):
        on=s.t0-.02<=t<=s.t1+.02;s.piv.hide_render=not on
        for o,_,_ in s.L:o.hide_render=not on
        if not on:s.piv.location=(0,0,-500);return
        M=s.base(C);p=s.M0.to_translation().lerp(M.to_translation(),s.sg);q=s.M0.to_quaternion().slerp(M.to_quaternion(),min(1,s.sg+.05));pu=.05*max(0,math.exp(-((t/P)%1)*P*7));s.piv.matrix_world=Tr(p)@q.to_matrix().to_4x4()@Matrix.Diagonal((s.e*(1+pu),)*3+(1,))
        for o,x,i in s.L:
            q=t-s.t0-i*s.dt;k=re(q,2.1,6.5);X,Y,Z=x,0,.22*math.sin(t*3.1+i*.9);r=[0,rd(1.6*math.sin(t*2.3+i)),0];e=1
            if s.en=='cae':Z+=16*(1-k);e=cl(q*14+.001);r[1]+=rd(16)*math.exp(-4*max(q,0))*math.sin(q*14+i)
            elif s.en=='sube':Z-=13*(1-k);e=cl(q*12+.001)
            elif s.en=='pop':e=max(.001,k);r[2]=(1-oq(q/.35,3))*2.6
            elif s.en=='gira':e=max(.001,oq(q/.14,2));r[2]=(1-oq(q/.5,3))*6.283;Z+=5*(1-k)
            elif s.en=='zoom':Y=-(s.d/s.e*.86)*(1-oq(q/.24,3));e=cl(q*16+.001);r[0]=(1-oq(q/.3,3))*1.1
            elif s.en=='lejos':Y=90*(1-oq(q/.26,4));e=cl(q*16+.001)
            elif s.en=='domino':r[0]=-1.5*(1-k);e=cl(q*14+.001);Z-=3.5*(1-math.cos(r[0]))*.6
            d=t-(s.t1-.26)
            if s.sa and d>0:
                if s.sa=='explota':v=s.v[i];X+=v[0]*34*d;Y-=abs(v[1])*30*d;Z+=(v[2]*20+16)*d-150*d*d;r=[a+b*d for a,b in zip(r,s.wv[i]*1.8)]
                elif s.sa=='hunde':f=ei((d-i*.012)/.24,2);Z-=20*f;e*=1-.7*f
                elif s.sa=='chupa':f=ei((d-i*.015)/.2,2);e*=max(.001,1-f);r[2]+=3*f
                elif s.sa=='vuela':f=ei((d-i*.012)/.24,2.4);Z+=26*f;r[1]+=1.2*f
                elif s.sa=='pasa':f=ei(d/.26,2.6);Y-=s.d/s.e*1.05*f
            o.location=(X,Y,Z);o.rotation_euler=r;o.scale=(max(e,.001),)*3
class Aro:
    """palabra que gira en aro alrededor de un centro"""
    def __init__(s,txt,t0,t1,cen,r,e,inc=(0,0),vel=-1.6,fr='blanco',la='lila',tapa=None,g=2,luz=.45,en=.5,f0=0,col=None,foco=None):
        s.__dict__.update(locals());s.piv=ob('ar3');s.L=[];T=sum(anc(c)+1 for c in txt);x=0
        for i,c in enumerate(txt):
            a=anc(c)
            if c!=' ':
                f,l_=(col[c] if col and c in col else(fr,la));o=ob('l3',lm(c,f,l_,tapa,g),s.piv);o['tx']=1
                if luz:o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(mat_brillo(f'br{luz}',luz))
                s.L.append((o,(x+a/2)/T*6.2832,i))
            x+=a+1
        k=[a for _,a,i in s.L if i<len(txt.split(' ')[0])];s.am=(k[0]+k[-1])/2
    def __call__(s,t,C):
        on=s.t0-.02<=t<=s.t1+.02
        for o,_,_ in s.L:o.hide_render=not on
        if not on:return
        l=t-s.t0;c=s.cen(t) if callable(s.cen) else s.cen;s.piv.location=c;s.piv.rotation_euler=(rd(s.inc[0]),rd(s.inc[1]),0);R=s.r*(.35+.65*oq(l/s.en,3));pu=1+.10*math.exp(-((t/P)%1)*P*7)
        g0=s.f0+s.vel*l
        if s.foco:p=C.translation-Vector(c);g0=math.atan2(p.x,-p.y)-s.am+s.foco[1]*(t-s.foco[0])  # la primera palabra mira a cámara en foco[0] y pasa a foco[1] rad/s
        for o,a,i in s.L:b=a+g0;k=max(.001,re(l-.02*i,2,6));o.location=(R*math.sin(b),-R*math.cos(b),.12*math.sin(t*4+i));o.rotation_euler=(0,0,b);o.scale=(s.e*k*pu,)*3
def palabras(E,up,c):
    W=lambda *a,**k:Pal(up,c,*a,**k)
    if E=='A0':return[W('WAKE',.80,3.36,-.12,.66,.62,16,'crema','brasa',en='sube',sa='explota',sg=.93,dt=.08,tr=2.1),W('UP',1.80,3.36,.50,.40,.30,16,'amar','teja',en='cae',sa='explota',sg=.93,dt=.10,tr=2.1),W("DON'T",3.45,4.62,.02,.50,.74,13,'blanco','rosa',en='zoom',sg=.97,dt=.05)]
    if E=='A2':return[W('RUN',6.50,7.36,0,.56,.60,9,'blanco','tierra','pasto',en='cae',sa='explota',sg=.90,yaw=-14),W('HOT',7.40,8.30,0,.56,.60,9,'crema','teja','brasa',en='gira',sa='explota',sg=.90,yaw=-14),W('FEEL',8.62,9.60,0,.56,.72,9,'noche','lila','nieve',en='sube',sa='explota',sg=.90,yaw=-14,dt=.04),W('EMPTY',9.62,10.16,0,.58,.80,9,'blanco','noche',en='cae',sg=.90,yaw=-14,dt=.03)]
    if E=='A3':return[W('JUMP',10.17,11.02,0,.50,.74,11,'blanco','teja',en='pop',sg=.55,dt=.03,tr=10.5,luz=.7),W('FLY',11.10,12.0,0,.60,.60,9,'amar','teja',en='sube',sg=.93,modo='cam',dt=.06)]
    if E=='B0':return[W('L*VE',12.34,13.30,0,.60,.72,9,'blanco','rosa',en='pop',sa='explota',sg=.9,col={'*':('teja','rosa')}),W('DAY',13.32,13.85,0,.62,.60,9,'amar','teja',en='zoom',sg=.95,dt=.04,luz=.8)]
    if E=='B1':return[W('FOREVER',14.30,15.70,.02,.58,.78,15,'crema','brasa',en='domino',sg=1,dt=.07,luz=.7)]
    if E=='B2':return[W('DREAM',16.00,17.55,.06,.62,.72,9,'crema','lila',en='gira',sg=.6,tr=17.1,luz=.6,dt=.10)]
    if E=='B3':return[W('MAYBE',18.17,19.40,0,.68,.78,24,'rosa','lila',en='sube',sg=.93,luz=1.2,dt=.08)]
    if E=='B4':return[W('RIGHT',19.79,20.52,0,.70,.76,13,'menta','noche',en='zoom',sa='explota',sg=.95,luz=1.,dt=.04),W('HIGHER',20.55,21.24,0,.70,.84,13,'rosa','noche',en='sube',sg=.97,luz=1.2,dt=.05)]
    if E=='C1':return[Aro('FINALLY * FINALLY * FINALLY * ',21.46,23.09,(0,0,.62),2.4,.086,(5,-5),-1.5,'blanco','teja',en=.6,luz=.7,foco=(22.35,-.50),col={'*':('teja','rosa')})]
    if E=='C2':return[W('FEEL',23.38,24.28,0,.56,.70,6.2,'blanco','noche',en='lejos',sa='pasa',sg=1,modo='cam',dt=.02,luz=.7),W('FREE',24.20,24.93,0,-.62,.64,3.5,'amar','teja',en='lejos',sg=1,modo='cam',dt=.02,luz=.7)]
    if E=='C3':return[W('BOOM',25.90,26.78,0,.60,.80,6.5,'blanco','negro',en='zoom',sa='explota',sg=1,modo='cam',dt=.03)]
    if E=='C4':
        o=[]
        for x,t0,t1,k,e,f,l_ in(('WISH',26.60,28.7,0,.24,'amar','lila'),('HONEST',26.92,28.7,1,.215,'blanco','brasa'),('GROW',27.38,28.7,2,.24,'amar','hoja'),('HOME',27.86,28.7,3,.24,'teja','amar')):
            w=W(x,t0,t1,0,0,.5,9,f,l_,en='cae',sg=0,dt=.035);w.e=e;w.M0=Tr((0,-1.1,-6*k+4.35));o.append(w)
        return o
    if E=='D1':return[W('WHY',28.96,29.70,-.12,.68,.58,10,'blanco','lila',en='pop',sa='vuela',sg=.8,dt=.05),W('OUR',29.66,30.48,0,.76,.40,20,'blanco','lila',en='zoom',sg=1,dt=.04,luz=.7),W('WORLD',29.74,30.48,0,.54,.76,20,'amar','teja',en='zoom',sg=1,dt=.04,luz=.7)]
    if E=='D2':return[W('HIM',30.49,30.94,0,-.52,.70,2.45,'teja','negro',en='zoom',sg=1,dt=.03,cab=-8,luz=.6),W('HER',30.95,31.40,0,-.52,.70,2.45,'amar','noche',en='zoom',sg=1,dt=.03,cab=-8,luz=.6),W('GO!',31.40,31.87,.06,-.50,.60,1.45,'blanco','noche',en='pop',sg=.98,modo='cam',dt=.03),W('US',31.96,32.32,0,.60,.46,7,'amar','teja',en='pop',sg=1,dt=.03,luz=.6)]
    if E=='D3':return[W('FIRST',32.70,33.68,0,.66,.80,26,'blanco','lila',en='sube',sa='chupa',sg=.85,dt=.04),W('PLACE',33.66,34.17,0,.66,.80,26,'amar','teja',en='zoom',sg=.85,dt=.02,luz=.6)]
    if E=='D4':
        w=W('YOU*ME',34.22,37.5,0,.5,.8,6,'blanco','noche',en='cae',sg=0,dt=.045,luz=1.,col={'*':('blanco','teja')});w.e=.080;w.M0=Tr((.12,1.0,2.80));return[w]
    return[]
