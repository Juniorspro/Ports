from comun import *
# ---------- A0 · pulsos 0–5: antes del amanecer
def A0():
    n=100;x,y=np.mgrid[:n,:n].astype(float);H=np.clip(4+np.round(2.4*fbm(x/16,y/16,3)-1),3,5);bo=16+1.6*np.sin(x*.5)+1.2*np.sin(x*.23+1);H=np.where(y>bo,0,H);H[(y<14)&(abs(x-50)<5)]=4;A=np.where(rv(x,y,5)<.14,N['prado'],N['pasto'])
    ob('t',bloques('t',terreno(H,A,'tierra',6),(-50,-14,-4)));al=lambda X,Y:H[int(X+50),int(Y+14)]-4
    for i,(a,b,r)in enumerate(((-34,46,7),(30,60,9),(-62,80,12),(58,95,13),(4,120,16))):
        o=ob('is',isla(f'i{i}',r,4,'pasto','tierra',i),loc=(a,b,.4-3+2.4))
        for j in range(4):q=ob('ar',arbol(f'a{i}{j}','hoja',h=4,r=2,s=j),loc=(a+(j-1.5)*r*.42,b+(j%2)*2-1,.0))
    bpy.ops.mesh.primitive_plane_add(size=900,location=(0,430,-3.1));w=mat_agua('#5b3f8c',.1,.16,.5);bpy.context.object.data.materials.append(w)
    cielo('#ff9d6a','#8a4f9e','#1d1f55',.7,1.,.55);S=sol((74,0,176),.1,'#ff9a5a',3);so=ob('so',bloques('so',np.full((9,1,9),N['luz'],np.int16),(-4.5,0,-4.5),False),loc=(2,190,-9),esc=3.);so.data.materials.clear();so.data.materials.append(mat_color('solm','#ffcf7a',5,fog=False));sm=so.data.materials[0].node_tree.nodes['p']
    R=np.random.RandomState(4);g=[mata(f'g{i}',s=i) for i in range(3)]+[florc('f1','#ff8fb0'),florc('f2','#fff3d6','#ffb02e'),florc('f3','#c79bff')];C=campo(None,330,(-13,13,-6,2.2),g,R,al,lambda X,Y:abs(X)<1.5 and Y<.6,(.7,1.2))
    G=gira();G.r.location=(-.95,-.62,.27);G.r.rotation_euler=(0,0,.35);ob('ban',bloques('ban',np.full((2,1,1),N['tronco'],np.int16),(-1,-.5,-.5),False),loc=(-1.0,-.35,0),esc=(1.,1.,1.))
    F=FlorG(.05,24,inc=58);F.r.location=(.75,-.9,0);F.r.rotation_euler=(0,0,-.2);pl=punto((.75,-1.5,1.6),0,'#ffc850',.2);nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-80,80),R.uniform(90,170),R.uniform(24,80)),esc=2.2) for i in range(9)]
    Z=zum(.8);c=Cam(38,60,'#b9a8ff',3)
    def up(t):
        k=ss(0,B(5),t);am=ss(0,B(5),t);pon_cielo(mc('#ff8f62','#ffb45e',am),mc('#8a4a94','#ff8a66',am),mc('#20205a','#5b58b0',am),mix(.55,1.05,am),1);pon_niebla(mc('#a55a86','#ff9c68',am),16,190,.93)
        S.data.energy=mix(.2,3.6,am**1.5);so.location.z=mix(-15,13,k);sm.inputs['Emission Strength'].default_value=mix(3,7,k);S.rotation_euler.x=math.radians(mix(84,68,k));w.node_tree.nodes['n'].inputs['W'].default_value=t*.35
        q=ss(B(2)-.2,B(3)+.2,t);sienta(G,t,mix(8*math.sin(t*1.1),42,q),10*q);G.g('bi',mix(14,-38,q),mix(-14,-30,q),0)
        la=.05*gol(t,B(2),5)+.10*gol(t,B(3),4)+.18*gol(t,B(4),3)+.03*math.sin(t*40)*ss(B(4),B(5),t)+.34*ei(li(B(4.3),B(5),t),2);F.abre(.02+la,t);F.t.rotation_euler=(0,.04*math.sin(t*1.7),0);F.c.scale=(1+la*.8,)*3;pl.data.energy=4*ss(B(2),B(3),t)+22*gol(t,B(3),3)+42*gol(t,B(4),2.6)+90*ss(B(4.4),B(5),t)
        alas(Z,t);Z.r.location=(1.9-2.2*ss(0,B(3),t),-.2-1.2*ss(0,B(2),t),2.5+.2*math.sin(t*2)-.25*k);Z.r.rotation_euler=(0,0,-.5+.9*k)
        for i,o in enumerate(nb):o.location.x+=0
        d=io(li(-.3,B(2.2),t),2);e=ei(li(B(3.4),B(5),t),2.2);p=mz((.4,-9.6,8.4),(.0,-6.1,1.35),d);l=mz((0,6,9.6),(0,0,1.45),d);p=mz(p,(.66,-3.1,1.62),e);l=mz(l,(.74,-1.,1.32),e);c.v(p,l,mix(0,3,e),mix(34,44,e),t,1)
    return up
# ---------- A1 · 5–7: la flor explota y crece el campo
def A1():
    n=110;x,y=np.mgrid[:n,:n].astype(float);d=np.hypot(x-55,y-40);H=3+np.round(np.clip(d-9,0,30)*.12+2.*fbm(x/14,y/14,2)*np.clip((d-7)/12,0,1));H[y>66]+=np.round((y[y>66]-66)*.30);ob('t',bloques('t',terreno(H,np.where(rv(x,y,5)<.2,N['prado'],N['pasto']),'tierra',5),(-55,-40,-3)));al=lambda X,Y:H[int(X+55),int(Y+40)]-3
    cielo('#cfeaff','#7cc4ff','#2f7fe0',1.25,1.);S=sol((48,0,-28),4.6,'#fff0d0',1.5);pon_niebla('#cfe9ff',26,150,.75);R=np.random.RandomState(2)
    sf=[girasol(f's{i}',a,.0625,r,inc=62) for i,(a,r) in enumerate(((16,5),(20,6),(12,4)))];g=[mata(f'g{i}',s=i) for i in range(3)]
    C=campo(None,620,(-20,20,-13,24),sf,R,al,lambda X,Y:abs(X)<1.6 and abs(Y)<1.2 or(Y<-1.2 and abs(X)<2.5-.05*Y),(1.,1.7),.4)+campo(None,260,(-13,13,-8,10),g,R,al,lambda X,Y:np.hypot(X,Y)<.8,(.8,1.3))
    F=FlorG(.075,26,inc=70);F.r.location=(0,0,0);G=gira();Z=zum(.9);L1=palabra('SUN','amar','teja',11,0,.58);L2=palabra('FLOWER','blanco','teja',11,0,.285);nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-60,60),R.uniform(60,120),R.uniform(24,60)),esc=1.8) for i in range(9)]
    pe=[(ob('p',F.pt[i%2][0].data),R.normal(size=3),R.uniform(4,12),R.uniform(-9,9,3)) for i in range(32)];c=Cam(30,110,'#fff2dc',4,(-2,2,1));t0=B(5)
    def up(t):
        l=t-t0;F.abre(bk(l/.42,2.6),t,4);F.c.scale=(mix(.8,1.35,re(l,2.6,5)),)*3
        for o,e,X,Y,r in C:q=l-.10-np.hypot(X,Y)*.030-r*.07;o.scale=(max(.001,e*re(q,2.2,6)),)*2+(max(.001,e*re(q,1.9,4.6)),)
        for i,o in enumerate(L1):q=l-P*.42-i*.09;o.location.z=mix(-9,7.9,re(q,1.7,5));o.rotation_euler=(0,math.radians(18*math.exp(-3*max(q,0))*math.sin(q*13)),0)
        for i,o in enumerate(L2):q=l-P*.92-i*.055;o.location.z=mix(-9,5.1,re(q,1.7,5));o.rotation_euler=(math.radians(-6),math.radians(14*math.exp(-3*max(q,0))*math.sin(q*13)),0)
        for o,v,s,w in pe:
            u=v/np.linalg.norm(v);r=s*(1-math.exp(-2.6*l))/1.6;o.location=(u[0]*r,-abs(u[1])*r*.9-.4,2.1+u[2]*r*.8-1.1*l*l);o.rotation_euler=tuple(w*l);o.scale=(1.15,)*3
        j=l-.42;h=max(0.,4.2*j-5.4*j*j) if 0<j<.78 else 0;h2=l-1.22;h+=max(0.,3.8*h2-5.4*h2*h2) if 0<h2<.7 else 0;k=cl(h/.55);G.r.location=(mix(0,.0,0),-1.9,h);G.r.scale=(1.,)*3 if l>.36 else(.001,)*3;salta(G,t,k);G.r.rotation_euler=(0,0,.12*math.sin(l*5))
        alas(Z,t);Z.r.location=(1.35+.2*math.sin(t*3),-1.6,2.6+.3*math.sin(t*4));Z.r.scale=(max(.001,.9*re(l-.6)),)*3
        e=oq(li(.02,1.1,l),3);f=li(.9,1.85,l);p=mz((0,-2.6,2.3),(-1.6,-10.8,2.5),e);p=mz(p,(1.8,-12.2,3.4),io(f,2));q=mz((0,0,1.98),(0,2,4.3),e);c.v(p,q,mix(9,-2,e)+3*f,mix(24,33,e),t,1)
    return up
# ---------- A2 · 7–11: corre y el mundo se arma a su paso
BIO=[('prado','tierra','#d6efff','#7cc4ff','#2f7fe0','#fff0d0','#d6efff'),('duna','duna','#ffe2a6','#ffb56a','#e0785a','#ffd9a0','#ffd49a'),('nieve','piedra','#e9f5ff','#a9d4f7','#5f9be0','#eaf4ff','#dff0ff'),('rosa','tierra','#ffe1ea','#ffa9c6','#a885e6','#ffe6ee','#ffd3e0'),('lila','noche','#ffc4a0','#c86fc0','#4a3aa8','#ffd0e8','#e0a0d8')]
def A2():
    LB=10.;R=np.random.RandomState(3);bi=lambda X:int(cl(math.floor((X+5)/LB),0,4));ny=34;cols=[]
    for X in range(-12,62):
        b=bi(X+rv(X*1.,3.,1)*2-1);y=np.arange(ny).astype(float);h=2+np.round(np.clip(y-9,0,30)*.34*(.35+1.1*fbm(X/7.+0*y,y/7.,b+3)));h[(y>8)&(rv(X*1.+y*0,y,2)<.12)]+=1;h=h[None];V_=terreno(h,BIO[b][0],BIO[b][1],7)
        if b==0:V_[V_==N['prado']]=N['pasto'];
        cols.append((ob('co',bloques('co',V_,(0,-6,-2)),loc=(X,0,0)),X,h[0]))
    al=lambda X,Y:cols[int(cl(X+12,0,73))][2][int(cl(Y+6,0,ny-1))]-2;pr=[]
    cac=lambda n,s:(lambda V_:(V_.__setitem__((slice(1,2),slice(1,2),slice(0,5)),N['menta']),V_.__setitem__((slice(0,3),slice(1,2),2),N['menta']),V_.__setitem__((0,1,3),N['menta']),V_.__setitem__((1,1,5),N['rosa']),bloques(n,V_,(-1.5,-1.5,0),False))[-1])(np.full((3,3,6),-1,np.int16))
    sf=[girasol(f's{i}',a,.0625,r,inc=62) for i,(a,r) in enumerate(((16,5),(22,6)))];MM=[sf+[mata('m0',s=1),sf[0]],[cac('ca',0),florc('d1','#ffd23a','#e8672c'),mata('m1',('#d9c25a','#b89a3c'),s=3)],[arbol('p1','nieve',h=4,r=3,forma='pino'),arbol('p2','hielo',h=3,r=2,forma='pino'),mata('m2',('#eaf6ff','#b9dcf5'),s=4)],[arbol('r1','hojaR',h=4,r=3,s=1),florc('r2','#ffffff','#ffb02e'),mata('m3',('#ffb0c8','#e87fa2'),s=5),arbol('r3','hojaR',h=3,r=2,s=2)],[arbol('h1','brasa','luna',4,2,forma='hongo'),arbol('h2','hojaN','luna',6,3,forma='hongo'),florc('l1','#ffe27a','#ffffff'),mata('m4',('#a98bf0','#6a50c0'),s=6)]]
    for X in np.arange(-9,57,.16):
        b=bi(X);Y=R.choice([R.uniform(1.6,4),R.uniform(3,15),R.uniform(-4.6,-2.2)],p=[.4,.42,.18]);m=MM[b][R.randint(len(MM[b]))];gr=m.name[:2] in('p1','p2','r1','r3','h1','h2','ca')
        if gr and Y<9:Y=R.uniform(9.5,20)
        if gr and R.rand()<.45:m=MM[b][-1 if b!=3 else 2];gr=False
        if Y<-1 and m.name[:1]=='s':m=MM[b][-1] if b else MM[0][2]
        e=R.uniform(.8,1.35)*(1 if not gr else .85);pr.append((ob('q',m,None,(X,Y,al(X,Y)),(0,0,R.uniform(-.5,.5)),e),e,X,Y,al(X,Y),R.rand()))
    G=gira();Z=zum(.9);cielo(*BIO[0][2:5],1.2,1.);S=sol((46,0,40),4.4,'#fff0d0',2);c=Cam(32,170,'#ffead2',3.5,(-2,1.6,1));nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-30,100),R.uniform(60,110),R.uniform(16,44)),esc=1.6) for i in range(12)];t0=B(7)
    def up(t):
        l=t-t0;X=LB*l/P;j=(X+5+2.2)/LB;b=int(cl(math.floor(j),0,4));k=ss(.0,.16,j-b);a=max(0,b-1);m=lambda i:mc(BIO[a][i],BIO[b][i],k);pon_cielo(m(2),m(3),m(4),1.2,1);pon_niebla(m(6),16,95,.86);S.data.color=m(5)
        for o,x,h in cols:
            d=x-X;q=re((6.4-d)/6.5,1.5,5.5);f=ei(li(-7.5,-13,d),2);q=q if q<1 else 1+(q-1)*.10;o.location.z=-9*(1-q)-9*f+.35*math.exp(-abs(d)*.7);
        for o,e,x,y,z,r in pr:
            d=x-X;q=re((5.4-d-r*1.4)/7.5,1.7,6);f=ei(li(-7,-12.5,d),2);o.scale=(max(.001,e*q),)*3;o.location.z=z-9*f
        corre(G,t,1/P*2.,1.05);G.r.location=(X,-.2,.10+.16*abs(math.sin((t-t0)*2*6.2832/P)));G.r.rotation_euler=(0,0,math.radians(74))
        alas(Z,t);Z.r.location=(X-1.7+.3*math.sin(t*3),.8,2.35+.3*math.sin(t*4.4));Z.r.rotation_euler=(0,0,math.radians(60))
        w=l/(4*P);p=(X+mix(4.4,2.0,io(w,2)),mix(-5.0,-6.0,w),mix(.95,1.9,w));q=(X+mix(.35,.8,w),1.,mix(1.75,1.8,w));c.v(p,q,2.5*math.sin(l*2.2),mix(30,27,w),t,2)
    return up
# ---------- A3 · 11–13: trampolín de girasol y al cielo
def A3():
    n=70;x,y=np.mgrid[:n,:n].astype(float);d=np.hypot(x-35,y-30);H=3+np.round(3*fbm(x/11,y/11,8)*np.clip((d-5)/8,0,1)+np.clip(y-46,0,30)*.3);ob('t',bloques('t',terreno(H,'lila','noche',5),(-35,-30,-3)));al=lambda X,Y:H[int(X+35),int(Y+30)]-3;R=np.random.RandomState(6)
    cielo('#ffc4a0','#c86fc0','#4a3aa8',1.15,1.);S=sol((46,0,-34),4.4,'#ffe0c8',2);pon_niebla('#e0a0d8',16,95,.8);mm=[arbol('h1','brasa','luna',4,2,forma='hongo'),arbol('h2','hojaN','luna',6,3,forma='hongo'),mata('m4',('#a98bf0','#6a50c0'),s=6),florc('l1','#ffe27a','#ffffff')]
    campo(None,46,(-22,22,4,30),mm[:2],R,al,es=(.8,1.2));campo(None,210,(-12,12,-8,8),mm[2:],R,al,lambda X,Y:np.hypot(X,Y)<2.6,(.9,1.5));F=FlorG(.15,9,17,inc=0);F.r.location=(0,0,0);F.abre(1,0);G=gira();nb=[ob('n',nube(f'n{i}',i),loc=((lambda v:v+math.copysign(5.5,v))(R.uniform(-10,10)),R.uniform(-2,16),R.uniform(15,44)),esc=1.1) for i in range(22)];nb+=[ob('n',nube(f'w{i}',i+50),loc=(R.uniform(-70,70),R.uniform(50,100),R.uniform(20,90)),esc=2.4) for i in range(16)]
    c=Cam(28,120,'#fff0f4',3.5,(-2,1.6,1));t0=B(11);tl=P*.5;ts=P*.72;z0=1.98
    def up(t):
        l=t-t0;k=li(0,tl,l)
        if l<tl:z=mix(0,1,k);Z_=z0+5.2*(1-z*z);x=mix(-5.,0,k);sq=0;q=mix(1,.55,ei(k,3))
        elif l<ts:u=(l-tl)/(ts-tl);sq=math.sin(u*math.pi*.5);sq=sq if u<.7 else sq*(1-(u-.7)/.3*.5);Z_=z0-.95*sq;x=0;q=mix(.35,0,sq)
        else:u=l-ts;sq=-.55*math.exp(-u*7)*math.cos(u*26);Z_=z0+25*(1-math.exp(-1.25*u))*1.25;x=0;q=cl(u/.12)
        F.c.location.z=1.35-.75*sq;F.t.scale=(1,1,max(.2,1-.5*sq))
        for p_,i,o in F.pt:p_.rotation_euler=(math.radians(10+o*8+34*sq),0,0)
        salta(G,t,q);G.r.location=(x,0,Z_);G.r.rotation_euler=(0,0,.25+(7.2*oq((l-ts)/1.1,2) if l>ts else 0));G.r.scale=(1+.18*max(sq,0),1+.18*max(sq,0),1-.24*max(sq,0)+.10*cl((l-ts)*9)*math.exp(-3*max(0,l-ts)))
        s=ss(ts-.04,ts+.5,l);p=mz((2.1,-7.0,1.35),(.9,-5.6,Z_-3.4),s);q_=(x*.5*(1-s),0,mix(2.5,Z_+1.9,s)) if l>=ts else(x*.45,0,mix(3.6,2.4,k));c.v(p,q_,mix(-4,10,s),mix(27,24,s),t,1.5)
    return up
