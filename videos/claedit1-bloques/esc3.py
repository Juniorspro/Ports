from comun import *
from esc2 import _luna
def cielo_doble(a,b,luz=1.,ver=1.):  # mitad de día (−X) y mitad de noche (+X), con borde escalonado
    cielo(*a,luz,ver,.6);t=bpy.context.scene.world.node_tree;n=t.nodes;l=t.links;r=n['r'];r2=n.new('ShaderNodeValToRGB');e=r2.color_ramp.elements;e[0].position=0;e[1].position=1;x=e.new(.3);y=e.new(.6)
    for q,c in zip(e,(b[0],b[1],b[2],b[2])):q.color=(*hx(c),1)
    s=next(q for q in n if q.bl_idname=='ShaderNodeSeparateXYZ');l.new(s.outputs[2],r2.inputs[0]);w=n.new('ShaderNodeMath');w.operation='GREATER_THAN';w.inputs[1].default_value=0
    z=n.new('ShaderNodeMath');z.operation='SNAP';z.inputs[1].default_value=.045;m=n.new('ShaderNodeMath');m.operation='SINE';k=n.new('ShaderNodeMath');k.operation='MULTIPLY';k.inputs[1].default_value=40;u=n.new('ShaderNodeMath');u.operation='MULTIPLY_ADD';u.inputs[1].default_value=.03
    l.new(s.outputs[2],z.inputs[0]);l.new(z.outputs[0],k.inputs[0]);l.new(k.outputs[0],m.inputs[0]);l.new(m.outputs[0],u.inputs[0]);l.new(s.outputs[0],u.inputs[2]);l.new(u.outputs[0],w.inputs[0])
    mx=n.new('ShaderNodeMix');mx.data_type='RGBA';l.new(w.outputs[0],mx.inputs[0]);l.new(r.outputs[0],mx.inputs[6]);l.new(r2.outputs[0],mx.inputs[7]);l.new(mx.outputs[2],n['b'].inputs[0])
def solc(nom,c,f,s,loc,rot=(0,0,0)):
    o=ob(nom,bloques(nom,np.full((9,1,9),N['luz'],np.int16),(-4.5,0,-4.5),False),loc=loc,rot=rot,esc=s);o.data.materials.clear();o.data.materials.append(mat_color(nom+'m',c,f,fog=False));return o
def estrella(nom='est',c=('#ffe27a','#fff8d8'),u=.0625,em=2.):
    f=['0010100'[:7],'0011100','1111111','0111110','0011100','0110110','1100011'];f=['0001000','0001000','1111111','0111110','0011100','0110110','1100011'];A=cubo(7,2,7)
    for k,l in enumerate(f):
        for i,q in enumerate(l):
            if q=='1':A[i,:,6-k]=1 if 2<k<5 and 1<i<5 else 0
    return micro(nom,A,list(c),u,(3.5,1,3.5),em={0:em*.5,1:em})
def parej(e=1):
    G=gira(e);Q=noa(e);return G,Q
def manos(G,Q,t,al=-88):
    for p,s in((G,1),(Q,-1)):p.g('bi',al,-6,0);p.g('bd',al,6,0);p.g('tor',-6,0,0);p.g('cab',6+3*math.sin(t*5),3*math.sin(t*4),0);p.g('pi',26*math.sin(t*9)+16,0,4);p.g('pd',-26*math.sin(t*9)+16,0,-4);petalos(p,t,-10,9,5);capa(p,t,46,12)
# ---------- C1 · 23–25: se encuentran, mitad día y mitad noche
def C1():
    R=np.random.RandomState(31);cielo_doble(('#ffd08a','#ff9a62','#4f9af0'),('#6a4ab8','#2f3390','#0c0e38'),1.15);sol((50,0,-40),3.6,'#ffeccc',2);pon_niebla('#c08ac8',40,300,.35)
    r=8;n=2*r+1;x,y=np.mgrid[:n,:n]-r;V_=np.full((n,n,4),-1,np.int16);d=np.hypot(x,y)
    for k in range(4):m=d<r+.3-(3-k)**1.5*.9;V_[m,k]=np.where(x[m]<0,N['prado'] if k==3 else N['tierra'],N['lila'] if k==3 else N['noche'])
    V_[(d<2.3),3]=N['crema'];pl=ob('pl',bloques('pl',V_,(-r-.5,-r-.5,-4),False));sf=[girasol('s0',16,.0625,5,inc=62),girasol('s1',11,.0625,4,inc=60)];mg2=florc('d9','#ffd23a','#ffffff');mg=[florc('l1','#ffe27a','#ffffff'),mata('m4',('#a98bf0','#6a50c0'),s=6)];C=[]
    for i in range(120):
        a=R.uniform(0,6.283);q=R.uniform(4.,7.8);bajo=math.sin(a)<.25 or math.cos(a-2.88)>.75;X,Y=q*math.cos(a),q*math.sin(a);M_=([mg2,mg2] if bajo and X<0 else sf if X<0 else mg)[i%2];e=R.uniform(.7,1.) if bajo else R.uniform(1.,1.6);C.append((ob('c',M_,None,(X,Y,0),(0,0,a+1.57),e),e,q))
    s1=solc('so','#ffd56a',5,1.5,(-46,0,13),(0,0,1.571));m,_=_luna();lu=ob('lu',m,None,(46,0,14),(0,0,-1.571),1.0)
    es=estrella();pe=FlorG(.05,3);pe.r.location=(0,0,-60);S=[]
    for i in range(110):S.append((ob('p',es if i%2 else pe.pt[i%4][0].data,None,(0,0,-50)),R.uniform(0,6.28),R.uniform(1.8,7),R.uniform(0,1),R.uniform(-7,7,3),R.uniform(.5,1.1)))
    piv=ob('piv');G,Q=parej();G.r.parent=piv;Q.r.parent=piv;G.r.location=(-.66,0,0);G.r.rotation_euler=(0,0,math.pi/2);Q.r.location=(.66,0,0);Q.r.rotation_euler=(0,0,-math.pi/2);c=Cam(30,150,'#fff0e6',3);t0=B(23);an=ob('an',bloques('an',np.where(np.repeat(((d<r+.3)&(d>r-1.2))[:,:,None],1,2),N['amar'],-1).astype(np.int16),(-r-.5,-r-.5,0),False),None,(0,0,.1));an.data.materials.clear();an.data.materials.append(mat_brillo('anm',.7))
    def up(t):
        l=t-t0;w=l/(2*P);a=9.5*(1-math.exp(-1.0*l))+1.3*l;z=.95*bk(l/.7,2)+.12*math.sin(l*5);piv.rotation_euler=(0,.10*math.sin(l*3),a);piv.location=(0,0,z);manos(G,Q,t)
        for o,e,q in C:k=re(l-.03*q,2,5);o.scale=(max(.001,e*k),)*3
        for o,f,q,h,v,e in S:
            k=l/1.9;r_=q*(1-math.exp(-3.2*l));A=f+1.6*l+h*2;o.location=(r_*math.cos(A),r_*math.sin(A),mix(.8,-1.5+8.5*h,1-math.exp(-2.4*l)));o.rotation_euler=tuple(v*l+f);o.scale=(e*min(1,l*9+.01)*(1 if (o.location-c.o.location).length>1.9 else .001),)*3
        an.scale=(.3+3.4*oq(l/.8,2),)*2+(max(.01,.6*(1-l/.75)),);an.location.z=.1 if l<.75 else -90
        b=-1.05-2.35*w;d_=mix(4.6,7.6,io(w,2));c.v((d_*math.cos(b),d_*math.sin(b),mix(1.2,3.4,w)+z*.4),(0,0,z+mix(.95,.85,w)),mix(-12,8,w),mix(25,28,w),t,1.6)
    return up
# ---------- C2 · 25–27: túnel de mundos
def C2():
    R=np.random.RandomState(32);cielo('#fff2c0','#fff2c0','#fff2c0',.5,1.6);pon_niebla('#ffe9a8',26,64,1.,1.25);n=13;T=[('pasto','amar'),('duna','brasa'),('nieve','hielo'),('hojaR','rosa'),('noche','lila'),('menta','luz')];RI=[]
    x,z=np.mgrid[:n,:n]-n//2;mk=np.maximum(abs(x),abs(z));fr=(mk>=5)&~((abs(x)>5)&(abs(z)>5))
    ms={}
    for i in range(70):
        a,b=T[(i//6)%6];k=(a,b,i%3)
        if k not in ms:
            V_=np.full((n,2,n),-1,np.int16);q=fr&(rv(x*1.,z*1.,i%3+3)<.86);V_[:,0][q]=N[a];V_[:,1][q]=N[a];e=(mk==5)&(rv(x*1.,z*1.,i%3+9)<(.16 if b not in('luz','brasa') else .10));V_[:,0][e]=N[b];ms[k]=bloques(f'r{k}',V_,(-n/2,0,-n/2),False)
        RI.append(ob('ri',ms[k],None,(0,i*2.0,0)))
    pp=[estrella(),florc('d1','#ff8fb0'),corazon('co'),girasol('s0',10,.0625,4,inc=60)];O=[(ob('o',pp[i%4],None,(R.uniform(-3.8,3.8),R.uniform(0,130),R.uniform(-3.8,3.8)),tuple(R.uniform(0,6,3)),R.uniform(.9,1.8)),R.uniform(-4,4,3)) for i in range(110)]
    G,Q=parej();Z=zum(1.);c=Cam(22,130,'#fff2dc',3,(-1,1.2,.5));pl=punto((0,0,0),900,'#fff0d0',1.5);t0=B(25)
    def up(t):
        l=t-t0;w=l/(2*P);y=6+46*l;tw=1.6*l
        for i,o in enumerate(RI):o.rotation_euler=(0,.085*i+1.3*l+.12*math.sin(i*.3-l*6),0);s=1+.10*gol((t/P*2)%1,0,6);o.scale=(s,1,s)
        for o,v in O:o.rotation_euler=tuple(v*l*1.4)
        for p,s in((G,-1),(Q,1)):
            a=tw+(0 if s>0 else math.pi);R_=.95+.15*math.sin(l*4);p.r.location=(R_*math.cos(a),y+.4*math.sin(l*5+s),R_*math.sin(a)-.8);p.r.rotation_euler=(math.radians(-24+8*math.sin(l*4)),math.radians(-s*18)+.5*math.sin(tw),.25*s);k=math.sin(t*8+s);p.g('tor',10,0,0);p.g('cab',-8,8*s,0);p.g('bi',-24+10*k,-104,0);p.g('bd',-24-10*k,104,0);p.g('pi',30+14*k,-16,0);p.g('pd',30-14*k,16,0);petalos(p,t,-18,10,6);capa(p,t,56,14)
        alas(Z,t);Z.r.location=(1.9*math.cos(-tw*1.4),y+1.2,1.9*math.sin(-tw*1.4));pl.location=(0,y-3,0);d_=mix(5.6,4.0,io(w,2));c.v((.5*math.sin(l*3),y-d_,.4*math.cos(l*2.6)),(0,y+6,0),40*l+10*math.sin(l*4),mix(19,23,w),t,1.5);pon_cielo('#fff2c0','#fff2c0','#fff2c0',.5,1.6)
    return up
# ---------- C3 · 27–29: DAY / NIGHT y el piso que se cae
def C3():
    R=np.random.RandomState(33);cielo('#ffffff','#ffffff','#ffffff',1.,1.);S=sol((38,0,-30),3.2,'#ffffff',2);lose={}
    def piso(y0,a,b,nx=16,ny=16,z=0.):
        o=[]
        for i in range(nx):
            for j in range(ny):
                k=a if (i+j)%2==0 else b
                if k not in lose:lose[k]=bloques('lo'+k,np.full((1,1,1),N[k],np.int16),(-.5,-.5,-1),False)
                o.append((ob('lo',lose[k],None,(i-nx/2+.5,y0+j-ny/2+.5,z)),i-nx/2+.5,j-ny/2+.5,R.rand(),R.uniform(-3,3,3)))
        return o
    A=piso(0,'blanco','crema');L1=palabra('DAY','carbon','amar',2.2,0,.385,3);G=gira(.95);s1=solc('s1','#ffb814',.95,.80,(0,14,6.2))
    B_=piso(200,'negro','carbon');L2=palabra('NIGHT','blanco','lila',202.2,0,.245,3);Q=noa(.95);punto((-1.6,197.5,4.6),170,'#fff0d8',1);G.r.location=(0,0,-60);Q.r.location=(0,200,-60);m,_=_luna();lu=ob('lu',m,None,(1.4,216,8.4),(0,0,0),.62)
    Cc=piso(400,'amar','carbon',16,16);L3=[];G2=gira();Q2=noa();G2.r.location=Q2.r.location=(0,400,1);c=Cam(28,120,'#ffffff',3);t0=B(27);f1,f2=round(B(27.5)*24),round(B(28)*24);vol=[(R.uniform(-4,4),R.uniform(-5,5),R.uniform(-9,-3),R.uniform(-3,3,3)) for _ in L3]
    pn=lambda c0,a,b,f=1.:(pon_cielo(c0,c0,c0,.95,f),pon_niebla(c0,a,b,1.,f))
    def up(t):
        f=t*24;l=t-t0;h=.5*P
        if f<f1-.3:
            pn('#ffffff',14,40);u=l/h
            for i,o in enumerate(L1):q=l*1.6+.06-i*.05;o.location.z=mix(-4.5,0,re(q,2.2,6))
            for o,x,y,r,v in A:o.location.z=.35*math.sin(math.hypot(x,y-2)*1.1-l*16)*math.exp(-l*5)
            k=cl((l-.02)*7);salta(G,t,k);G.r.location=(0,1.7,2.80+.9*math.sin(min(1,u)*math.pi)*.6);G.r.rotation_euler=(0,0,.2*math.sin(l*9));c.v((mix(-2.2,1.2,u),mix(-7.4,-8.6,oq(u,2)),mix(.7,1.5,u)),(0,2,mix(2.5,2.6,u)),mix(-9,3,u),mix(26,28,u),t,1)
        elif f<f2-.3:
            pn('#0b0915',14,46);l2=l-h;u=l2/h
            for i,o in enumerate(L2):q=l2*1.8+.06-i*.03;o.location.z=mix(-3.5,0,re(q,2.2,6))
            for o,x,y,r,v in B_:o.location.z=.35*math.sin(math.hypot(x,y-2)*1.1-l2*16)*math.exp(-l2*5)
            k=cl((l2-.02)*7);Q.r.location=(0,201.8,1.80+.7*math.sin(min(1,u)*math.pi));salta(Q,t,k);Q.r.rotation_euler=(0,0,-.2*math.sin(l2*9));c.v((mix(2.4,-1.2,u),mix(192.4,191.2,oq(u,2)),mix(.7,1.5,u)),(0,202,mix(2.2,2.3,u)),mix(9,-3,u),mix(27,29,u),t,1)
        else:
            pn('#ff5a36',18,44,1.);l3=l-2*h;u=l3/P
            for o,x,y,r,v in Cc:d_=math.hypot(x,y);q=max(0,l3-.05-d_*.045-r*.12);o.location=(x*(1+.25*q),400+y*(1+.25*q),-15*q*q-2*q);o.rotation_euler=tuple(v*q*1.6)
            for (a,b,z,v),o in zip(vol,L3):o.location.x+=0;o.location.y=400+b*.9;o.location.z=z*.5-6*l3-3;o.rotation_euler=tuple(v*(.3+l3))
            for p,s in((G2,-1),(Q2,1)):p.r.location=(s*(1.05+.35*l3),400+.35*s,1.5-3.4*l3-2.2*l3*l3);p.r.rotation_euler=(math.radians(-78),0,s*.35+l3*1.5*s);k=math.sin(t*9+s);p.g('tor',8);p.g('cab',-10);p.g('bi',-20+12*k,-108,0);p.g('bd',-20-12*k,108,0);p.g('pi',20+18*k,-18,0);p.g('pd',20-18*k,18,0);petalos(p,t,-20,12,7);capa(p,t,50,14)
            c.v((.6*math.sin(l3*3),398.8-.6*u,8.4-2.5*l3),(0,400.1,-3-3*l3),30*l3-14,mix(25,22,u),t,2)
    return up
# ---------- C4 · 29–31: la casa cortada al medio
def C4():
    R=np.random.RandomState(34);cielo('#7fd6e8','#4a9fe0','#2f5fc0',1.,1.);pon_niebla('#4a9fe0',60,200,.3);sol((46,0,-24),2.6,'#fff3e0',2);W_,D_,H_=9,5,6;X0=-W_/2
    def cuarto(i,par,piso,pc=None):
        V_=np.full((W_+2,D_+1,H_),-1,np.int16);V_[:,:,0]=N[piso]
        if pc:x,y=np.mgrid[:W_+2,:D_+1];V_[(x+y)%2==0,0]=N[pc]
        V_[0,:,1:]=N['tabla'];V_[-1,:,1:]=N['tabla'];V_[1:-1,-1,1:]=N[par];return ob('cu',bloques(f'cu{i}',V_,(X0-1,-.5,-i*H_),False))
    CU=[('noche','tabla',None),('teja','tabla',None),('cristal','pasto',None),('crema','blanco','menta')];CU=[(a if a!='cristal' else 'hielo',b,c) for a,b,c in CU]
    for i,(a,b,c) in enumerate(CU):cuarto(i,a,b,c)
    ob('te',bloques('te',np.concatenate([np.where((np.abs(np.arange(15)-7)<=7-k)[:,None,None],N['teja'],-1).repeat(7,1).astype(np.int16) for k in range(8)],2),(-7.5,-.8,H_),False));fg=FlorG(.12,10,inc=80);fg.r.location=(0,-.4,H_+7.6);fg.abre(1,0)
    LU=[];
    for i,(c_,f) in enumerate((('#9aa6ff',150),('#ffc27a',190),('#fff4c8',220),('#ffd9b0',210))):LU.append(punto((0,-.6,-i*H_+4.6),f,c_,.5))
    pz=lambda m,x,y,z,r=0,e=1:ob('m',m,None,(x,y,z),(0,0,r),e)
    # libros
    A=cubo(40,4,30);A[:]=-1
    for k in range(4):
        A[:,:,k*7]=0;x=1
        while x<38:w=R.randint(1,4);h=R.randint(3,6);A[x:x+w,1:3,k*7+1:k*7+1+h]=R.randint(1,7);x+=w+(R.rand()<.15)
    A[:,:,28]=0;A[0]=0;A[-1]=0;lib=micro('lib',A,['#8a5a30','#e2603f','#ffc62e','#57cdb6','#8f7be0','#fff1d2','#3a72d8'],.1,(20,2,0))
    # maceta, regadera, tocadiscos, torta, telescopio, sillón
    A=redon(cubo(7,7,6),0);A[1:6,1:6,5]=1;mac=micro('mac',A,['#d9693f','#5a3a22'],.0625,(3.5,3.5,0))
    A=redon(cubo(7,5,6),0);A2=cubo(14,5,9);A2[:7,:,:6]=A;A2[7,2,3]=0;A2[8,2,4]=0;A2[9,2,5]=0;A2[10,2,6]=0;A2[10:12,1:4,7]=1;reg=micro('reg',A2,['#57cdb6','#ffffff'],.05,(3.5,2.5,3))
    A=cubo(16,12,14);A[:,:,:6]=0;A[1:-1,1:-1,5]=1;i,j=np.mgrid[:16,:12];d=np.hypot(i-7.5,j-5.5);A[d<5,6]=2;A[d<1.6,6]=3
    for k in range(7):e=k*.62;m_=(np.abs(i-13)<=e)&(np.abs(j-9)<=e*.8)&~((np.abs(i-13)<e-1.2)&(np.abs(j-9)<e*.8-1.2));A[m_,7+k]=3
    toc=micro('toc',A,['#9b5a2e','#c98c4d','#1d1a26','#ffc62e'],.09,(8,6,0))
    A=redon(cubo(14,14,14),1,2);A[:,:,7:]=-1;q=redon(cubo(14,14,4),0,2);A[:,:,0:4]=np.where(q>=0,1,-1)[:,:,:];i,j=np.mgrid[:14,:14];d=np.hypot(i-6.5,j-6.5);A[:,:,0:4]=np.where((d<7)[:,:,None],0,-1);A[:,:,4]=np.where(d<7,1,-1);A[:,:,3]=np.where((d<7)&(d>5.6)&(i%3<2),1,A[:,:,3]);A[:,:,5:8]=np.where((d<4.6)[:,:,None],2,-1);A[:,:,8]=np.where(d<4.6,1,-1)
    for a,b in((5,5),(8,8),(5,8),(8,5)):A[a,b,9:12]=3;A[a,b,12]=4
    tor=micro('tor_',A,['#f7b6cc','#fff6e6','#ffd45a','#57cdb6','#fff0a0'],.07,(7,7,0),em={4:5.})
    A=cubo(8,8,30);i,j=np.mgrid[:8,:8];d=np.hypot(i-3.5,j-3.5);A[(d<4),:]=0;A[(d<4),::9]=1;A[(d<3),-1]=2;tel=micro('tel',A,['#8f7be0','#ffc62e','#bfe9ff'],.07,(4,4,15),em={2:1.})
    z=0;pz(tel,1.5,1.5,2.3).rotation_euler=(math.radians(38),0,math.radians(-28));ob('pt',bloques('pt',np.full((1,1,4),N['tronco'],np.int16),(-.5,-.5,0),False),None,(1.5,1.6,1),esc=(.35,.35,.3));st=estrella('es2');COL=[]
    for k in range(9):x=-4+k*1.0;o=ob('es',st,None,(x,2.+(k%3)*.7,4.9-.5*(k%2)-.4*(k%3)),esc=.9);COL.append((o,k))
    G1,Q1=gira(1.05),noa(1.05);G1.r.location=(-1.6,.9,1);Q1.r.location=(2.4,.2,1);G1.r.rotation_euler=(0,0,.35);Q1.r.rotation_euler=(0,0,-.5)
    z=-H_;pz(lib,-2.3,3.6,z+1,0,1.02);pz(lib,2.3,3.6,z+1,0,1.02);far=micro('lam',redon(cubo(5,5,6),0),['#ffcf7a'],.1,(2.5,2.5,0),em={0:4.});pz(far,3.7,1.4,z+2.4);ob('p2',bloques('p2',np.full((1,1,1),N['tronco'],np.int16),(-.5,-.5,0),False),None,(3.7,1.4,z+1),esc=(.3,.3,1.4));ob('si',bloques('si',np.array([[[N['menta'],-1],[N['menta'],N['menta']]]]*2,np.int16),(-1,-1,0),False),None,(1.6,1.6,z+1),esc=.8)
    A=cubo(9,6,1);A[:,:,0]=1;A[4,:,0]=2;A[0]=0;A[-1]=0;lb=micro('lb',A,['#e2603f','#fffaf0','#d8cdb8'],.06,(4.5,3,0));G2,Q2=gira(1.05),noa(1.05);Q2.r.location=(1.6,.95,z+1.42);Q2.r.rotation_euler=(0,0,-.25);lbo=ob('lbo',lb,Q2.r,(0,-.62,.75),(math.radians(52),0,0));G2.r.location=(-2.1,1.4,z+1);G2.r.rotation_euler=(0,0,.4);LB=[ob('lv',lb,None,(0,0,0)) for _ in range(5)]
    z=-2*H_;fl=[girasol('s0',14,.0625,5,inc=62),florc('d1','#ff8fb0'),florc('d2','#ffffff','#ffb02e'),mata('m0',s=1)]
    for k in range(9):x=-4+k;y=3.7 if k%2 else 2.9;pz(mac,x,y,z+1,0,1.4);pz(fl[[0,1,0,2,0,1,0,2,0][k]],x,y,z+1.45,.0,1.35 if k%2==0 else 2.)
    G3,Q3=gira(1.05),noa(1.05);G3.r.location=(-1.5,.8,z+1);G3.r.rotation_euler=(0,0,.7);Q3.r.location=(1.9,.6,z+1);Q3.r.rotation_euler=(0,0,-.4);rg=ob('rg',reg,G3.p['bd'],(0,.16,-.5),(math.radians(80),0,math.radians(60)));gt=micro('gt',np.zeros((1,1,1),np.int16),['#8fdcff'],.07,(.5,.5,.5),em={0:.6});GT=[ob('gt',gt) for _ in range(22)];bn=pz(mac,.0,.3,z+1,0,1.6);bf=ob('bf',fl[0],None,(0,.3,z+1.55),(0,0,0),1.)
    z=-3*H_;pz(toc,-3.2,2.6,z+2);ob('me',bloques('me',np.full((2,2,1),N['tabla'],np.int16),(-1,-1,0),False),None,(-3.2,2.6,z+1));ob('me',bloques('me2',np.full((3,2,1),N['tabla'],np.int16),(-1.5,-1,0),False),None,(2.6,2.7,z+1));pz(tor,2.6,2.6,z+2,0,1.15);G4,Q4=gira(1.05),noa(1.05);co=corazon('co4');HC=[(ob('hc',co),R.uniform(-4,4),R.uniform(0,3),R.rand()) for _ in range(12)];gu=micro('gu',np.arange(6,dtype=np.int16).reshape(6,1,1),['#e2603f','#ffc62e','#57cdb6','#8f7be0','#ff8fb0','#3a72d8'],.35,(3,.5,0))
    for k in range(4):ob('gu',gu,None,(-3.4+k*2.25,3.7,z+5.1-.25*(k%2)),(0,math.radians(10*(-1)**k),0))
    es=micro('ez',np.zeros((1,1,1),np.int16),['#ffffff'],1,(.5,.5,.5),em={0:1.4})
    for i in range(12):ob('n',nube(f'n{i}',i),loc=(R.uniform(-40,40),R.uniform(30,60),R.uniform(-34,14)),esc=1.6)
    ob('isl',isla('isl',9,9,'prado','tierra',3),None,(0,2,-3*H_));campo(None,90,(-8,8,-6,0),[fl[0],fl[1],fl[3]],R,lambda X,Y:-3*H_,lambda X,Y:math.hypot(X,Y-2)>9 or Y>-1.8,(.55,.95));c=Cam(30,60,'#fff4e6',3);t0=B(29);zc=[2.9,2.9-H_,2.9-2*H_,2.9-3*H_]
    def up(t):
        l=t-t0;h=.5*P;k=l/h;i=int(min(3,math.floor(k)));u=k-i;pr=zc[max(0,i-1)] if i else zc[0]+9;zz=mix(pr,zc[i],oq(u/.42,3) if u<.42 else 1);q=t*2*math.pi/P
        quieto(G1,t,-30,-16);G1.g('bi',0,-140+10*math.sin(t*9),0);quieto(Q1,t,20,-12);Q1.g('bd',-70,0,0)
        for o,j in COL:o.rotation_euler=(0,.35*math.sin(t*4+j),0)
        sienta(Q2,t,8*math.sin(t*2),20);Q2.g('bi',-58,16,0);Q2.g('bd',-58,-16,0);salta(G2,t,.75+.25*math.sin(q));G2.r.location.z=-H_+1+.5*abs(math.sin(q))
        for j,o in enumerate(LB):a=t*2.2+j*1.257;o.location=(-2.1+1.15*math.cos(a),1.2+.8*math.sin(a),-H_+3.3+.3*math.sin(t*5+j*2));o.rotation_euler=(.4*math.sin(a),.5,a)
        quieto(G3,t,-14,14);G3.g('bd',-82,8,0);quieto(Q3,t,18,10);Q3.g('bi',-30,-60+20*math.sin(t*9),0);Q3.g('bd',-30,60-20*math.sin(t*9),0);bf.scale=(1.5,1.5,.55+.95*re(l-2*h-.02,2.2,5))
        for j,o in enumerate(GT):r=(t*2.4+j/22)%1;o.location=(-.55+.75*r+.05*math.sin(j*3),.25+.1*math.sin(j*5),-2*H_+2.3-1.1*r*r)
        for p,s in((G4,-1),(Q4,1)):corre(p,t,2/P*.5,.75,2);b=math.sin(q+(.4 if s>0 else 0));p.r.location=(s*(1.0+.15*b),.5,-3*H_+1+.45*abs(b));p.r.rotation_euler=(0,.16*b,s*-.5+.7*math.sin(q*.5));p.g('bi',-30,-130+30*b,0);p.g('bd',-30,130+30*b,0)
        for o,x,y,r in HC:g=(t*.8+r)%1;o.location=(x,y+.4,-3*H_+1.6+3.6*g);o.rotation_euler=(0,.4*math.sin(t*5+r*9),0);o.scale=(1.5*math.sin(g*math.pi)+.01,)*3
        c.v((.9*math.sin(k*1.9),-14.2+.5*math.sin(k*3.14),zz+.5),(0,2,zz-.05),2.2*math.sin(k*2.3)+(4*(1-u/.42) if u<.42 and i else 0),33.5,t,1)
    return up
