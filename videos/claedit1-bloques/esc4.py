from comun import *
from esc2 import _luna
from esc3 import solc,estrella,parej
def _estre(R,n,d=260,todo=True):
    es=micro('ez',np.zeros((1,1,1),np.int16),['#fff6d8'],1,(.5,.5,.5),em={0:2.6})
    for i in range(n):
        v=R.normal(size=3);v/=np.linalg.norm(v);v[1]=abs(v[1]);ob('es',es,None,tuple(v*d),tuple(R.uniform(0,3,3)),R.choice([.5,.9,1.6],p=[.6,.32,.08]))
# ---------- D1 · 31–33: un planeta para los dos
def D1():
    R=np.random.RandomState(41);cielo('#3a2f8a','#1f2468','#0a0b2c',.8,1.);pon_niebla('#2a2a7a',60,300,.2);sol((52,0,-36),4.2,'#fff0d8',2);_estre(R,260);r=5;n=2*r+5;c0=n//2;x,y,z=np.mgrid[:n,:n,:n]-c0;d=np.sqrt(x*x+y*y+z*z);an=(np.degrees(np.arctan2(x,z))+360)%360
    TI=['prado','duna','nieve','rosa','lila','menta'];BT=np.array([N[k] for k in TI]);sec=((an+8*np.sin(y*.8))//60).astype(int)%6;V_=np.full((n,)*3,-1,np.int16);m=d<r+.4;V_[m]=BT[sec[m]];V_[d<r-1.2]=N['tierra']
    # cara lateral de pasto → usa la tapa también a los costados: el planeta no tiene «abajo»
    pl=ob('pl',None);PM=bloques('plm',V_,(-c0-.5,)*3,False);uv=PM.uv_layers[0].data;a=np.zeros(len(uv)*2,np.float32);uv.foreach_get('uv',a);a=a.reshape(-1,4,2);C,F=16,8
    cc=np.floor(a.mean(1)[:,0]*C).astype(int);rr=F-1-np.floor(a.mean(1)[:,1]*F).astype(int);i=rr*C+cc;j=(i//3)*3;dx=(j%C-cc)/C;dy=-(j//C-rr)/F;a[...,0]+=dx[:,None];a[...,1]+=dy[:,None];uv.foreach_set('uv',a.reshape(-1));ob('pm',PM,pl)
    MM=[[girasol('s0',16,.0625,5,inc=62),girasol('s1',22,.0625,6,inc=62)],[bloques('ca',np.array([[[N['menta']]*4]],np.int16),(-.5,-.5,0),False),florc('d1','#ffd23a','#e8672c')],[arbol('p1','nieve',h=3,r=2,forma='pino'),arbol('p2','hielo',h=3,r=2,forma='pino')],[arbol('r1','hojaR',h=3,r=2,s=1),florc('r2','#ffffff','#ffb02e')],[arbol('h1','brasa','luna',3,2,forma='hongo'),florc('l1','#ffe27a','#ffffff')],[arbol('t1','hojaO',h=3,r=2,s=1),florc('t2','#ff8fb0')]];PR=[]
    for i in range(130):
        a=R.uniform(0,360);y_=R.choice([R.uniform(1.5,4.4),R.uniform(-4.6,-2.2)],p=[.62,.38])
        b=int(((a+8*math.sin(y_*.8))//60)%6);M_=MM[b][R.randint(2) if y_>0 else 1];M_=florc('d8','#ffd23a','#7b4a1c') if y_<0 and b==0 else MM[2][1] if False else M_;q=math.sqrt(max(0,(r+.3)**2-y_*y_));v=Vector((q*math.sin(math.radians(a)),y_,q*math.cos(math.radians(a))));e=R.uniform(.8,1.25)*(.50 if M_.name[:2] in('p1','p2','r1','h1','t1','ca') else 1.25)*(1 if y_>0 or M_.name[:2]!='p2' else .5);o=ob('q',M_,pl,v*.98,(0,0,0),e);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();PR.append((o,e,a,R.rand()))
    an_=[]
    for i in range(64):a=i/64*6.283;an_.append((ob('an',bloques('anb'+str(i%2),np.full((1,1,1),N[['amar','crema'][i%2]],np.int16),(-.5,-.5,-.5),False)),a,R.uniform(-.6,.6)))
    pv=ob('pv',None,None,(0,0,0),(math.radians(20),math.radians(-24),0))
    for o,a,h in an_:o.parent=pv
    s1=solc('so','#ffb93a',2.2,.34,(0,0,0));m,_=_luna();lu=ob('lu',m,None,(0,0,0),esc=.20);G,Q=parej(1.25);Z=zum(1.1);c=Cam(30,200,'#fff0e0',4);t0=B(31)
    def up(t):
        l=t-t0;w=l/(2*P);g=92*l;pl.rotation_euler=(0,-math.radians(g),0)
        for o,e,a,s in PR:q=(a-g+180)%360-180;k=re((74-q-s*10)/60,1.6,5.5) if q>0 else 1;o.scale=(max(.001,e*k),)*3
        for o,a,h in an_:b=a-l*.9;o.location=((9.4+h)*math.cos(b),(9.4+h)*math.sin(b),h*.6);o.rotation_euler=(b*2,b,a)
        for p,x_,s in((G,.95,0),(Q,-.95,.5)):corre(p,t+s*P*.5,1/P*2,1.05);a=x_/(r+.5);p.r.location=((r+.42)*math.sin(a),-.35+.5*s,(r+.42)*math.cos(a)+.2*abs(math.sin((l+s*.2)*2*6.283/P)));p.r.rotation_euler=(0,a,math.radians(62))
        alas(Z,t);Z.r.location=(-2.6,.5,r+3.2+.3*math.sin(t*4));Z.r.rotation_euler=(0,0,.9);b=2.4-2.0*l;s1.location=(11.5*math.cos(b),9,3+11.5*math.sin(b));lu.location=(-11.5*math.cos(b),9,3-11.5*math.sin(b))
        e=io(w,2);c.v(mz((2.4,-7.4,r+2.2),(-1.,-24,r*1.05),e),mz((0,0,r+1.35),(0,0,2.4),e),mix(7,-9,e),mix(25,31,e),t,1.4)
    return up
# ---------- D2 · 33–35: primeros planos de medio pulso
def D2():
    R=np.random.RandomState(42);cielo('#ffc62e','#ffc62e','#ffc62e',1.,1.);S=sol((40,0,-28),2.6,'#ffffff',2);c=Cam(40,90,'#ffffff',2.5,(-1.2,1.,.4));t0=B(33);F=[round(B(33+.5*i)*24) for i in range(1,4)];es=estrella();G,Q=parej();Z=zum(1.6);pe=FlorG(.075,3);pe.r.location=(0,0,-60);V_=np.full((30,9,1),N['prado'],np.int16);V_[10:20]=N['duna'];V_[20:]=N['lila'];pi=ob('pi',bloques('pi',V_,(-15,-4.5,-1)),loc=(0,0,-50));P1=[(ob('p',pe.pt[i%4][0].data),R.uniform(-3,3),R.uniform(1.2,5),R.uniform(-3,3),R.uniform(-5,5,3)) for i in range(40)];P2=[(ob('p',es),R.uniform(-3,3),R.uniform(1.2,5),R.uniform(-3,3),R.uniform(-5,5,3)) for i in range(40)]
    ray=[]
    for i in range(18):o=ob('ry',bloques('ry',np.full((1,1,1),N['blanco'],np.int16),(-.5,0,0),False));o.data.materials.clear();o.data.materials.append(mat_color('rym','#ffe58a',1.,fog=False));ray.append(o)
    ry2=mat_color('rym2','#b79bff',1.,fog=False);ry3=mat_color('rym3','#7fe8dc',1.,fog=False);lej=lambda L:[o.__setattr__('location',(0,0,-80)) for o in L]
    def rayos(l,y,z,m):
        for i,o in enumerate(ray):a=i/18*6.283+l*1.6;o.location=(0,y,z);o.rotation_euler=(0,a,0);o.scale=(.34,.1,30);o.data.materials[0]=m
    def up(t):
        f=t*24;l=t-t0;i=sum(f>=x-.3 for x in F);h=.5*P;u=(l-i*h)/h;v=l-i*h;pon_cielo(*[['#ffb31a','#7a5ae0','#ff6a4a','#22b8b0'][i]]*3,.95,1.);lej([G.r,Q.r,Z.r,pi]+[p[0] for p in P1+P2]);G.r.scale=Q.r.scale=(1,)*3
        if i==0:
            rayos(l,5,1.4,D.materials['rym']);G.r.location=(0,0,0);G.r.rotation_euler=(0,0,.12);quieto(G,t,mix(-14,6,oq(u,3)),-4);G.g('cab',-4,mix(-14,4,oq(u,3)),mix(-14,6,oq(u,3)))
            for j in range(G.npet):
                a=6.2832*j/G.npet+.12+6*(1-math.exp(-3*v));G.p[f'pe{j}'].location=(math.sin(a)*5.5*U,-3.4*U,(5.6+math.cos(a)*5.3)*U);G.p[f'pe{j}'].rotation_euler=(.12,a,0);a=6.2832*(j+.5)/G.npet+.12-5*(1-math.exp(-3*v));G.p[f'pf{j}'].location=(math.sin(a)*5.7*U,-1.6*U,(5.6+math.cos(a)*5.5)*U);G.p[f'pf{j}'].rotation_euler=(0,a,0)
            G.g('bi',-20,-150+30*re(v*3),0);
            for o,x,y,z,w in P1:o.location=(x*(1+2*v),y*.5,1.3+z*(1+2*v));o.rotation_euler=tuple(w*v+x)
            c.v((.25,mix(-2.9,-3.3,oq(u,2)),1.40),(0,0,1.18),mix(-10,-2,oq(u,3)),mix(41,43,u),t,.8)
        elif i==1:
            rayos(-l,5,1.4,ry2);Q.r.location=(0,0,0);Q.r.rotation_euler=(0,0,-.12);quieto(Q,t);Q.g('cab',-4,mix(14,-4,oq(u,3)),mix(16,-4,oq(u,3)));Q.g('bd',-20,150-30*re(v*3),0);Q.g('lun',0,16*math.exp(-5*v)*math.sin(v*40),0,(0,0,1.6*math.exp(-6*v)))
            for o,x,y,z,w in P2:o.location=(x*(1+2*v),y*.5,1.3+z*(1+2*v));o.rotation_euler=tuple(w*v+x);o.scale=(1.3,)*3
            c.v((-.25,mix(-2.9,-3.3,oq(u,2)),1.45),(0,0,1.24),mix(10,2,oq(u,3)),mix(41,43,u),t,.8)
        elif i==2:
            lej(ray);X=-6+11*v;pi.location=(0,0,0);G.r.location=(X,-.2,.04);G.r.rotation_euler=(0,0,math.pi/2);corre(G,t,1/P*2.,1.15);Q.r.location=(X-1.3,.9,.04);Q.r.rotation_euler=(0,0,math.pi/2);corre(Q,t+.2,1/P*2.,1.15);c.v((X+1.5,-2.0,.28),(X-.25,0,.62),mix(-14,-6,u),mix(26,30,u),t,2.5)
        else:
            rayos(l,6,1.4,ry3);k=oq(v/.16,3);b=.12*math.exp(-8*max(0,v-.12))
            for p,s in((G,-1),(Q,1)):p.r.location=(s*mix(1.7,.66,k),0,.25*math.sin(min(1,v/.3)*math.pi));p.r.rotation_euler=(0,s*.1,-s*.95);salta(p,t,.9);p.g('bi' if s<0 else 'bd',-150,-s*34,0);p.g('bd' if s<0 else 'bi',30,-s*24,0);p.g('cab',-10,0,s*24)
            for o,x,y,z,w in P1[:24]+P2[:24]:d=max(0,v-.13)*9;q=math.hypot(x,z)+.2;o.location=(x/q*d*(.4+abs(y)*.3),-.4+y*.2,1.75+z/q*d*(.4+abs(y)*.3));o.rotation_euler=tuple(w*v*2+x);o.scale=(1.1 if v>.13 else .001,)*3
            c.v((0,-5.3+.6*u,1.1),(0,0,1.25),mix(8,-3,u),mix(33,30,u),t,1.5+6*b)
    return up
# ---------- D3 · 35–37: el salto en cámara lenta contra el sol
def D3():
    R=np.random.RandomState(43);cielo('#ffc05a','#ff7f5c','#5a3f9e',.9,1.,.62);pon_niebla('#ff9a5c',26,190,.9);sol((80,0,176),2.6,'#ffb060',3);n=60;x,y=np.mgrid[:n,:n].astype(float);H=np.where(x<30+1.4*np.sin(y*.9)+np.sin(y*.37),7+np.round(1.6*fbm(x/8,y/8,3)*np.clip((y-14)/6,0,1)),0);H[(y<14)&(H>0)]=7;ob('t',bloques('t',terreno(H,np.where(rv(x,y,5)<.2,N['prado'],N['pasto']),'tierra',7),(-30,-8,-7)));al=lambda X,Y:H[int(X+30),int(Y+8)]-7
    bpy.ops.mesh.primitive_plane_add(size=900,location=(0,420,-7.2));bpy.context.object.data.materials.append(mat_agua('#c0607a',.09,.14,.5));s1=solc('so','#ffd884',2.6,5.6,(3,190,31));m,_=_luna();lu=ob('lu',m,None,(24,150,80),(0,.3,0),1.1);sf=[girasol('s0',16,.0625,5,inc=62),girasol('s1',20,.0625,6,inc=62),mata('m0',s=1)];campo(None,210,(-14,-1.2,-3.4,9),sf,R,lambda X,Y:max(0,al(X,Y)),lambda X,Y:Y<1.3 or al(X,Y)<0,(.9,1.5),.5);campo(None,80,(-14,-1.2,-4.5,1.2),[mata('m1',s=2),florc('d1','#ff8fb0'),florc('d2','#ffffff','#ffb02e')],R,lambda X,Y:max(0,al(X,Y)),lambda X,Y:abs(Y)<.8 or al(X,Y)<0,(.7,1.))
    for i in range(5):ob('is',isla(f'i{i}',5+i,8,'pasto','tierra',i),loc=(-30+22*i,60+12*i,-1+4*(i%2)));ob('ar',arbol(f'a{i}','hojaO',h=4,r=3,s=i),loc=(-30+22*i,60+12*i,-1+4*(i%2)))
    pe=FlorG(.075,3);pe.r.location=(0,0,-60);es=estrella();PT=[(ob('p',(pe.pt[i%4][0].data if i%3 else es)),R.uniform(-3,8),R.uniform(-3,3),R.uniform(-3,6),R.uniform(-3,3,3),R.uniform(.4,1.)) for i in range(70)];nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-90,90),R.uniform(120,180),R.uniform(24,80)),esc=2.4) for i in range(10)];G,Q=parej(1.1);Z=zum(1.);c=Cam(34,190,'#ffd8c8',3.5);t0=B(35);tj=.36
    def pos(l,d):
        l=l-d
        if l<tj:return -4.6+9.6*l/tj*.45,0,l/tj,0
        u=l-tj;s=.30*(1-math.exp(-u/.16))+.52*u;return -.28+5.2*s*1.05,max(-7,7.4*s-5.4*s*s),1,s
    def up(t):
        l=t-t0;w=l/(2*P)
        for p,d,y in((G,0.,-.35),(Q,.05,.55)):
            X,z,k,s=pos(l,d);X-=0 if p is G else mix(1.15,1.45,cl(s*2));z+=0 if p is G or not s else .28*math.sin(t*2.2);p.r.location=(X,y,z)
            if s==0:corre(p,t+d,1/P*2.4,1.1);p.r.rotation_euler=(0,0,math.radians(80))
            else:
                e=cl(s/.16);salta(p,t*.55,e);p.r.rotation_euler=(math.radians(-10*e+16*s),0,math.radians(mix(80,48,e)));p.g('pi',mix(0,-58,e)+8*math.sin(t*3));p.g('pd',mix(0,42,e)-8*math.sin(t*3));p.g('bi' if p is G else 'bd',-160+8*math.sin(t*4),(24 if p is G else -24),0);p.g('bd' if p is G else 'bi',-38,(34 if p is G else -34),0);petalos(p,t*.6,-22*e,9,5);capa(p,t*.6,52*e,12)
        X,z,_,s=pos(l,0)
        for o,x,y,zz,v,e in PT:q=max(0,l-tj);o.location=(x+1.4*q,y,zz+.6*math.sin(t+x)-.3*q);o.rotation_euler=tuple(v*(t*.8)+x);o.scale=(e*min(1,q*6)+.001,)*3
        alas(Z,t);Z.r.location=(X-1.6,.3,z+2.5+.2*math.sin(t*3));Z.r.rotation_euler=(0,0,1.1);lu.location=(mix(27,22,w),150,mix(76,84,w));e=io(li(.1,1,w),2);c.v((mix(X+.4,X-.5,e),mix(-6.4,-7.8,e),mix(z+.4,z-.5,e)),(X-.55,0,z+mix(1.2,1.25,e)),mix(-7,4,e),mix(28,31,e),t,.8)
    return up
# ---------- D4 · 37–fin: la flor gigante sobre las nubes
def D4():
    R=np.random.RandomState(44);cielo('#ffa27e','#ff8a9a','#5a5ad0',1.15,1.,.42);pon_niebla('#ff9f86',80,360,.8);sol((50,0,-34),4.2,'#ffe6be',2);r1,r2,np_=8,23,16;n=2*r2+7;c0=n//2;x,y=np.mgrid[:n,:n]-c0;d=np.hypot(x,y);an=np.arctan2(y,x);V_=np.full((n,n,16),-1,np.int16);co=np.abs(((an/6.2832*np_)%1)-.5)*2;z1=np.round(np.clip(d-r1,0,99)**1.5*.075).astype(int)
    def capa_(co,rr,z0,tp,sb):
        w=np.clip((rr-d)/7.,0,1)**.55;m=(d>r1-1)&(d<rr)&(co>1-w*.84)
        for i,j in np.argwhere(m):
            z=z0+z1[i,j];V_[i,j,z]=N[tp] if (co[i,j]<.93 or d[i,j]>rr-3) else N['luz'] if tp=='xx' else N[tp];V_[i,j,max(0,z-1)]=N[sb]
    co2=np.abs((((an/6.2832*np_)+.5)%1)-.5)*2;capa_(co2,r2-2.4,1,'duna','duna');capa_(co,r2,3,'amar','amar');m=d<r1+.6;V_[m,0:5]=N['tierra'];s=((np.round(d*1.1+an*2.55)%3)==0);V_[m,4]=np.where(s[m],N['tronco'],N['tierra']);V_[(d<r1+.6)&(d>r1-.7),5]=N['tronco'];V_[d<2.4,4]=N['crema'];fl=ob('fl',bloques('fl',V_,(-c0-.5,-c0-.5,-5),False))
    for k in range(16):a=k*.35;ob('ta',bloques('ta',np.full((3,3,5),N['hoja'],np.int16),(-1.5,-1.5,0),False),None,(1.2*math.sin(a),1.2*math.cos(a),-9-k*5))
    for a,z in((.6,-26),(3.6,-38)):
        L=np.full((9,24,1),-1,np.int16);X_,Y_=np.mgrid[:9,:24];L[np.abs(X_-4)<=4.3*np.sin((Y_+.5)/24*np.pi)**.8,0]=N['hoja'];ob('ho',bloques('ho',L,(-4.5,0,0),False),None,(0,0,z),(math.radians(26),0,a),1.2)
    sf=[girasol('s0',14,.0625,5,inc=62),florc('d1','#ff8fb0'),florc('d2','#ffffff','#ffb02e')];campo(None,70,(-6.8,6.8,-6.8,6.8),sf,R,lambda X,Y:0,lambda X,Y:not(3.4<math.hypot(X,Y)<6.8) or(Y<-1.4 and abs(X)<3.4),(1.,1.6),.6)
    nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-110,110),R.uniform(-60,170),R.uniform(-46,-26)),esc=2.8) for i in range(120)];s1=solc('so','#ffd884',2.6,3.2,(-34,150,56));m,_=_luna();lu=ob('lu',m,None,(33,150,58),esc=1.5);_estre(R,60)
    pe=FlorG(.075,3);pe.r.location=(0,0,-90);PT=[(ob('p',pe.pt[i%4][0].data),R.uniform(-9,9),R.uniform(-9,9),R.uniform(0,9),R.uniform(-3,3,3),R.uniform(.7,1.5)) for i in range(90)];hz=corazon('hz',em=1.);HZ=[(ob('h',hz),R.uniform(-.9,.9),R.rand()) for _ in range(8)];G,Q=parej(1.1);Z=zum(1.);c=Cam(34,120,'#fff0dc',3.5);t0=B(37)
    def up(t):
        l=t-t0;w=l/3.4;q=t*2*math.pi/P;fl.rotation_euler=(0,0,.05*l)
        for p,s in((G,-1),(Q,1)):
            quieto(p,t,-s*24*math.exp(-1.2*l)-s*6,-4);b=math.sin(q*.5);p.r.location=(s*.68,-.3,.06*abs(math.sin(q*.5)));p.r.rotation_euler=(0,-s*.06+.05*b,-s*.12);p.g('bd' if s<0 else 'bi',-8,s*-38,0);k=re(l-.1,2,5);p.g('bi' if s<0 else 'bd',-10,s*mix(10,150+16*math.sin(t*9),k),0)
        for o,x,y,z,v,e in PT:o.location=(x+.8*math.sin(t*.9+y),y,(z-1.1*l)%9+.1);o.rotation_euler=tuple(v*t+x);o.scale=(e*cl(((o.location-c.o.location).length-2.6)/1.2)+.001,)*3
        for o,x,r in HZ:g=(l*.55+r)%1;o.location=(x+.2*math.sin(t*3+r*9),-.3,2.+2.2*g);o.scale=(.95*math.sin(g*math.pi)+.01,)*3
        alas(Z,t);Z.r.location=(1.9*math.cos(t*1.5),1.9*math.sin(t*1.5)-.3,2.6);Z.r.rotation_euler=(0,0,t*1.5+3.14);e=io(li(.10,.93,w),2.4);a=mix(-.38,.0,ss(0,1,w));D_=mix(4.6,68,e**1.25);h=mix(1.2,33,e**1.05);c.v((D_*math.sin(a),-D_*math.cos(a),h),mz((0,0,1.25),(0,6,9.5),e),mix(-4,0,e),mix(29,31,e),t,.8*(1-e)+.2)
    return up
