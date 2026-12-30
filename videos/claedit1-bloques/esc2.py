from comun import *
# ---------- islas flotantes: cielo de tarde
def _islas(R,n,ej,sep):
    T=[isla(f'is{i}',r,h,t,ti,i) for i,(r,h,t,ti) in enumerate(((5,7,'prado','tierra'),(4,6,'pasto','tierra'),(6,8,'rosa','tierra'),(3,5,'pasto','piedra'),(7,9,'prado','tierra')))];ar=[arbol('a0','hoja',h=4,r=2,s=1),arbol('a1','hojaR',h=4,r=3,s=2),arbol('a2','hojaO',h=3,r=2,s=3)];sf=girasol('sf',16,.0625,5,inc=62);ag=mat_color('casc','#bdeaff',.35,.2);O=[]
    for i in range(n):
        s=(1 if i%2 else -1);o=ob('isla',None,None,(s*R.uniform(ej[0],ej[1]),i*sep+R.uniform(-2,2),R.uniform(-7,8)),(0,0,R.uniform(0,6)));k=i%5;q=ob('i',T[k],o);r=(5,4,6,3,7)[k]
        for j in range(3):a=R.uniform(0,6.28);d=R.uniform(0,r*.55);ob('a',ar[(i+j)%3],o,(d*math.cos(a),d*math.sin(a),0),esc=.8)
        for j in range(7):a=R.uniform(0,6.28);d=R.uniform(r*.3,r*.9);ob('f',sf,o,(d*math.cos(a),d*math.sin(a),0),(0,0,R.uniform(0,6)),1.5)
        if i%3==0:
            m=D.meshes.new('c');v=[(-.8,0,.1),(.8,0,.1),(.8,0,-26),(-.8,0,-26)];m.from_pydata(v,[],[(0,1,2,3)]);m.materials.append(ag);ob('c',m,o,(0,-(r+.45),0));ob('c',m,o,(.5,-(r+.35),0),(0,0,.05),(.5,1,1))
        O.append((o,o.location.copy(),R.uniform(0,6)))
    return O
def B0():
    R=np.random.RandomState(11);O=_islas(R,15,(6,15),7.);cielo('#ffd7a0','#7fc0f2','#3a72d8',1.2,1.,.6);sol((52,0,24),4.2,'#ffe3b8',2);pon_niebla('#ffd9ae',18,120,.85);G=gira();Z=zum(2.3);nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-40,40),R.uniform(0,120),R.uniform(-22,-12)),esc=2.) for i in range(26)];c=Cam(30,190,'#fff0dc',3.5);t0=B(13)
    def up(t):
        l=t-t0;w=l/(2*P);y=34-13*l;x=1.6*math.sin(l*1.7);z=.5*math.sin(l*2.6);
        for o,p,f in O:o.location.z=p.z+.35*math.sin(t*1.3+f)
        G.r.location=(x,y,z);ro=.35*math.cos(l*1.7);G.r.rotation_euler=(.0,-ro*.6,ro*.5);monta(G,t,0,ss(.35,.6,w));Z.r.location=(x,y+.1,z-.32);Z.r.rotation_euler=(0,-ro*.4,ro*.4);alas(Z,t)
        a=mix(-.55,.75,io(w,2));d=mix(4.3,6.4,w);c.v((x*.7+d*math.sin(a),y-d*math.cos(a),z+mix(-.9,1.6,w)),(x*.9,y,z+.85),mix(-11,9,w),mix(26,29,w),t,2.4)
    return up
def B1():
    R=np.random.RandomState(12);O=_islas(R,17,(7,17),7.5);cielo('#ffb060','#ff7a62','#6a4fb0',1.0,1.,.55);S=sol((74,0,180),3.6,'#ff9c52',3);pon_niebla('#ff9a62',18,130,.9);so=ob('so',bloques('so',np.full((9,1,9),N['luz'],np.int16),(-4.5,0,-4.5),False),loc=(0,300,16),esc=4.);so.data.materials.clear();so.data.materials.append(mat_color('solm','#ffe08a',6,fog=False))
    G=gira();Z=zum(2.3);nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-60,60),R.uniform(0,220),R.uniform(-26,-14)),esc=2.6) for i in range(34)];c=Cam(30,90,'#ffd0b0',3.5);t0=B(15)
    def up(t):
        l=t-t0;w=l/(2*P);y=14*l;x=-1.8*math.sin(l*1.9);z=.6*math.sin(l*2.2)-1.2*ei(w,2);am=ss(.35,1,w);pon_cielo(mc('#ffb060','#7a4a9a',am),mc('#ff7a62','#3f3590',am),mc('#6a4fb0','#141545',am),mix(1,.55,am),1);pon_niebla(mc('#ff9a62','#5a3f8a',am),18,130,.9);S.data.energy=mix(3.6,.4,am);so.location.z=mix(22,-26,io(w,2))
        for o,p,f in O:o.location.z=p.z+.35*math.sin(t*1.3+f)
        G.r.location=(x,y,z);ro=-.4*math.cos(l*1.9);G.r.rotation_euler=(0,ro*.6,math.pi+ro*.4);monta(G,t,0,0);Z.r.location=(x,y-.1,z-.32);Z.r.rotation_euler=(0,ro*.4,math.pi+ro*.3);alas(Z,t);c.v((x*.55+.5,y-mix(4.2,6.6,w),z+mix(1.9,.9,w)),(x*.8,y+4,z+mix(1.3,2.2,w)),mix(10,-7,w),mix(24,29,w),t,2.)
    return up
# ---------- noche
def _luna(r=9,g=3):
    n=2*r+1;x,z=np.mgrid[:n,:n]-r;V_=np.full((n,g,n),-1,np.int16);m=(x*x+z*z<=(r+.3)**2)&((x-3.4)**2+(z-3.6)**2>(r*.80)**2);V_[np.repeat(m[:,None],g,1)]=N['luna'];M_=bloques('luna',V_,(-r-.5,-g/2,-r-.5),False);M_.materials.clear();M_.materials.append(mat_brillo('lunam',.62));f=lambda X:next(k for k in range(n) if m[int(round(X))+r,k:].any() and m[int(round(X))+r,k] and (k+1>=n or not m[int(round(X))+r,k+1]))-r+.5;return M_,f
def _noche(R,agua=True):
    cielo('#5a4aa8','#2a2f7e','#0b0d33',.55,1.,.6);pon_niebla('#4a45a0',30,190,.9);sol((40,0,-30),.9,'#a9b4ff',2);es=micro('es',np.zeros((1,1,1),np.int16),['#fff6d8'],1,(.5,.5,.5),em={0:3.});E=[]
    for i in range(230):
        a=R.uniform(-1.1,1.1);h=R.uniform(.04,1.15);d=320;E.append((ob('es',es,None,(d*math.sin(a)*math.cos(h),d*math.cos(a)*math.cos(h),d*math.sin(h)),(0,0,a),R.choice([.7,1.,1.9],p=[.55,.35,.1])),R.rand()*6))
    if agua:bpy.ops.mesh.primitive_plane_add(size=900,location=(0,300,0));bpy.context.object.data.materials.append(mat_agua('#20245e',.06,.10,.6))
    return E
def _faroles(R,n,ar,es=(.5,.9)):
    A=redon(cubo(5,5,6),0);A[(A>=0)]=0;A[:,:,0]=np.where(A[:,:,0]>=0,1,-1);A[:,:,5]=np.where(A[:,:,5]>=0,1,-1);m=micro('far',A,['#ffb14a','#e8672c'],.12,(2.5,2.5,3),em={0:4.5,1:.6});return [(ob('fa',m,None,(R.uniform(*ar[:2]),R.uniform(*ar[2:4]),R.uniform(*ar[4:6])),esc=R.uniform(*es)),R.uniform(0,6),R.uniform(.5,1.2)) for _ in range(n)]
def B2():
    R=np.random.RandomState(21);E=_noche(R);m,f_=_luna();L=ob('lu',None,None,(0,0,9));ob('l',m,L);sz=9+f_(3);lz=[punto((-.5,-4.5,sz+1.5),300,'#fff0c8',1.5),punto((6.5,-3.5,sz+4),240,'#cfd4ff',2)];Q=noa();Q.r.location=(3.,-1.05,sz-.24);F=_faroles(R,34,(-16,16,2,46,1,22));nb=[ob('n',nube(f'n{i}',i),loc=(R.uniform(-50,50),R.uniform(40,120),R.uniform(4,40)),esc=2.) for i in range(9)];c=Cam(34,60,'#cdd2ff',3);t0=B(17)
    for q in nb:q.data.materials.clear();q.data.materials.append(mat_color('nun','#6a62c0',0,.9))
    def up(t):
        l=t-t0;w=l/(2*P);L.rotation_euler=(0,math.radians(1.2*math.sin(t*1.1)),0)
        for o,f,v in F:o.location.z+=0;o.rotation_euler=(0,.12*math.sin(t*1.5+f),t*.3+f)
        for o,f in E:o.scale=(o.scale.x,)*3
        k=ss(.42,.75,w);sienta(Q,t,mix(-28,14,k),mix(-12,8,k));Q.r.rotation_euler=(0,0,mix(-.35,.1,k));e=io(w,2);c.v(mz((7.0,-11.5,sz+3.2),(3.7,-4.6,sz+.95),e),mz((1.6,0,sz+2.4),(3.0,-.6,sz+.95),e),mix(6,-2,e),mix(25,31,e),t,1.)
    return up
def B3():
    R=np.random.RandomState(22);E=_noche(R);m,f_=_luna();L=ob('lu',None,None,(1.5,34,13.5));ob('l',m,L);Q=noa(1.5);Q.r.location=(4.5,33.0,13.5+f_(3)-.36);punto((4,29.5,14.5),800,'#ffe9c0',1)
    V_=np.full((4,16,1),N['tabla'],np.int16);ob('mu',bloques('mu',V_,(-2,-12,0),False),loc=(0,0,.45))
    for y in(-9,-4,1,3.4):
        for x in(-2.3,2.3):ob('po',bloques('po',np.full((1,1,4),N['tronco'],np.int16),(-.5,-.5,0),False),loc=(x,y,-2.0),esc=(.6,.6,1.))
    A=_faroles(R,2,(0,0,0,0,0,0),(1,1));A[0][0].location=(-2.3,3.4,2.35);A[1][0].location=(2.3,3.4,2.35)
    for x in(-2.3,2.3):punto((x,3.1,2.6),60,'#ffb14a',.3)
    F=_faroles(R,60,(-26,26,8,60,1,24),(.5,1.1));G=gira();G.r.location=(-.35,2.1,1.45);Z=zum(.9);c=Cam(30,70,'#b9b6ff',3);t0=B(19);base=[o.location.z for o,_,_ in F]
    an=micro('ani',np.zeros((1,1,1),np.int16),['#6fe8d0'],1,(.5,.5,0));an.materials.clear();an.materials.append(mat_aurora());AU=[ob('au',an,None,(x,300+40*math.sin(x*.03),60),(0,0,0),(7.2,1,40)) for x in range(-150,151,7)]
    def up(t):
        l=t-t0;w=l/(2*P)
        for (o,f,v),z in zip(F,base):o.location.z=z+v*l*1.5;o.rotation_euler=(0,.12*math.sin(t*1.5+f),t*.3+f)
        for i,o in enumerate(AU):h=95+34*math.sin(i*.35+t*.9)+18*math.sin(i*.9-t*1.6);o.scale=(7.2,1,max(20,h));o.location.z=88+16*math.sin(i*.27+t*.7)
        quieto(G,t,0,-14);k=ss(.55,.9,w);G.g('bd',mix(0,-150,k),mix(4,-10,k),0);G.r.rotation_euler=(0,0,math.pi+.1*math.sin(t));sienta(Q,t,4,14);Q.r.rotation_euler=(0,0,.1);Q.g('bi',0,-120*k-20*math.sin(t*9)*k,0);alas(Z,t);Z.r.location=(-1.5+.1*math.sin(t*3),2.4,3.1+.2*math.sin(t*3.3));Z.r.rotation_euler=(0,0,math.pi-.3)
        e=io(w,2);c.v(mz((-.9,-7.0,2.3),(-.35,-2.9,3.0),e),mz((.6,20,6.6),(1.5,30,10.6),e),mix(-3,2,e),mix(26,30,e),t,1.)
    return up
def B4():
    R=np.random.RandomState(23);E=_noche(R);m,f_=_luna();L=ob('lu',None,None,(0,52,24));ob('l',m,L,esc=1.25);Q=noa(1.4);Q.r.location=(3.75,50.8,24+1.25*f_(3)-.34);punto((3.5,47,24),950,'#ffe9c0',1)
    F=_faroles(R,60,(-22,22,4,60,1,30),(.5,1.1));nt=46;pa=[]
    for i in range(nt):
        y=i*1.0;z=.4+(i/nt)**1.25*14.6;x=1.5*math.sin(i*.21);b=['amar','crema','menta','rosa'][i%4];pa.append((ob('pa',bloques('pa'+b,np.full((3,1,1),N[b],np.int16),(-1.5,-.5,-1),False),None,(x,y,z),(0,0,-.18*math.cos(i*.21))),x,y,z))
    G=gira();Z=zum(.9);c=Cam(28,120,'#ffe6c0',3);t0=B(21);pl=punto((0,0,0),60,'#ffcf6a',.4)
    def up(t):
        l=max(0,t-t0);w=l/(2*P);s=2+34*w**1.15;i=s;y=i;z=.4+(max(0,i)/nt)**1.25*14.6;x=1.5*math.sin(i*.21)
        for j,(o,X,Y,Z_) in enumerate(pa):q=re((s+5.5-j)/9,1.9,6);o.location.z=Z_-6*(1-q)+.0;o.scale=(max(.001,q),)*3
        corre(G,t,1/P*2.,1.05,20);G.r.location=(x,y,z+.08+.3*abs(math.sin(l*2*6.2832/P)));G.r.rotation_euler=(0,0,math.pi-.3*math.cos(i*.21));alas(Z,t);Z.r.location=(x-1.3,y+1.6,z+2.3);Z.r.rotation_euler=(0,0,math.pi);pl.location=(x,y+1.5,z+.6);e=io(w,2);c.v((x+mix(1.9,-1.1,e),y-mix(4.4,5.4,e),z+mix(.6,2.1,e)),(x*.7+mix(-.2,.7,e),y+mix(5,9,e),z+mix(3.0,3.6,e)),mix(-9,7,e),mix(27,25,e),t,2.2)
    return up
