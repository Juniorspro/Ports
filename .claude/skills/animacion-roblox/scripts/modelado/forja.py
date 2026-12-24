"""forja.py : taller de modelado fino en Blender para los objetos de las utopías.
Todo sale con bordes biselados, normales suaves y color por vértice según la forma (canto gastado, hueco sucio, veta, pátina).
Cada pieza junta triángulos: P (n,3,3), N (n,3,3), C (n,3,3) y material g. Frente hacia -y, apoyada en z=0, en metros."""
import bpy,bmesh,math,sys,os,random,numpy as np
from mathutils import Matrix,Vector,Euler,noise
sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PI=math.pi; TAU=2*PI
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)])
mezc=lambda a,b,t:a+(b-a)*t
def limpia():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o,do_unlink=True)
    for k in(bpy.data.meshes,bpy.data.curves): [k.remove(x) for x in list(k) if x.users==0]
def nuevo(V,F,n='o'):
    me=bpy.data.meshes.new(n); me.from_pydata([tuple(map(float,v)) for v in V],[],[tuple(map(int,f)) for f in F]); me.validate(); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
def de_bm(bm,n='o'): me=bpy.data.meshes.new(n); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(n,me); bpy.context.scene.collection.objects.link(o); return o
def mod(o,t,**k):
    m=o.modifiers.new(t,t)
    for a,b in k.items(): setattr(m,a,b)
    return o
def bisel(o,w=.012,s=2,ang=35): return mod(o,'BEVEL',width=w,segments=s,limit_method='ANGLE',angle_limit=math.radians(ang),harden_normals=False,use_clamp_overlap=True)
def subd(o,n=2): return mod(o,'SUBSURF',levels=n,render_levels=n)
def mover(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,e=1.): 
    e=(e,e,e) if np.isscalar(e) else e; o.matrix_world=Matrix.Translation((x,y,z))@Euler([math.radians(q) for q in(rx,ry,rz)]).to_matrix().to_4x4()@Matrix.Diagonal((*e,1))@o.matrix_world; return o
# ── formas
def caja(x0,x1,y0,y1,z0,z1,w=.012,s=2,**k):
    V=[(x,y,z) for z in(z0,z1) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]; o=nuevo(V,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]); return bisel(o,w,s) if w else o
def torno(P,n=32,x=0,y=0,cerr=True): # P=[(r,z)…] de abajo hacia arriba
    V=[]; F=[]; k=len(P)
    for r,z in P: V+=[(x+math.cos(TAU*i/n)*r,y+math.sin(TAU*i/n)*r,z) for i in range(n)]
    for j in range(k-1): F+=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for i in range(n)]
    if cerr: F+=[tuple(range(n))[::-1],tuple((k-1)*n+i for i in range(n))]
    return nuevo(V,F)
def catmull(P,n=6,cerr=False): # curva suave por puntos
    P=[np.array(p,float) for p in P]; k=len(P); O=[]
    for i in range(k if cerr else k-1):
        a,b,c,d=(P[(i-1)%k],P[i%k],P[(i+1)%k],P[(i+2)%k]) if cerr else (P[max(0,i-1)],P[i],P[i+1],P[min(k-1,i+2)])
        for j in range(n): t=j/n; O.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not cerr: O.append(P[-1])
    return O
def tubo(P,R,n=10,suave=0,cerr=False,plano=1.,giro=0,sec=None): # caño por puntos; R radio o lista; sec: forma del corte [(u,v)…]; plano aplasta una dirección
    P=[np.array(p,float) for p in P]; R=[R]*len(P) if np.isscalar(R) else list(R)
    if suave: 
        T=np.linspace(0,len(P)-(0 if cerr else 1),(len(P)-(0 if cerr else 1))*suave+(0 if cerr else 1),endpoint=not cerr); Rr=R+[R[0]] if cerr else R; R=list(np.interp(T,range(len(Rr)),Rr)); P=catmull(P,suave,cerr)
    k=len(P); T=[]
    for i in range(k): a=P[(i+1)%k] if cerr else P[min(k-1,i+1)]; b=P[i-1] if (cerr or i) else P[0]; t=a-b; T.append(t/(np.linalg.norm(t)+1e-9))
    up=np.array((0,0,1.)) if abs(T[0][2])<.9 else np.array((0,1.,0)); u=np.cross(up,T[0]); u/=np.linalg.norm(u); S=sec or [(math.cos(TAU*j/n),math.sin(TAU*j/n)*plano) for j in range(n)]; n=len(S); V=[]; F=[]; gr=math.radians(giro)
    for i in range(k):
        u=u-T[i]*np.dot(u,T[i]); u/=np.linalg.norm(u)+1e-9; v=np.cross(T[i],u); a=gr*(i/(k-1) if giro and k>1 else 0); uu,vv=u*math.cos(a)+v*math.sin(a),v*math.cos(a)-u*math.sin(a); V+=[P[i]+uu*p*R[i]+vv*q*R[i] for p,q in S]
    for i in range(k if cerr else k-1): j=(i+1)%k; F+=[(i*n+q,i*n+(q+1)%n,j*n+(q+1)%n,j*n+q) for q in range(n)]
    if not cerr: F+=[tuple(range(n))[::-1],tuple((k-1)*n+q for q in range(n))]
    return nuevo(V,F)
def silueta(P,y0,y1,w=.01,s=2,eje='y',huecos=()): # contorno dibujado (x,z), con espesor y canto redondeado
    c=bpy.data.curves.new('s','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'
    for Q in(P,*huecos): sp=c.splines.new('POLY'); sp.points.add(len(Q)-1); [setattr(sp.points[i],'co',(q[0],q[1],0,1)) for i,q in enumerate(Q)]; sp.use_cyclic_u=True
    c.extrude=abs(y1-y0)/2-w; c.bevel_depth=w; c.bevel_resolution=s-1; o=bpy.data.objects.new('s',c); bpy.context.scene.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); o=de_bm(bm)
    o.matrix_world=(Matrix.Translation((0,(y0+y1)/2,0))@Matrix.Rotation(PI/2,4,'X')) if eje=='y' else (Matrix.Translation(((y0+y1)/2,0,0))@Matrix.Rotation(PI/2,4,'Z')@Matrix.Rotation(PI/2,4,'X')); return o
def letras(t,al,e,x=0,y=0,z=0,f='/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf',res=1): # letras en relieve mirando a -y
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=bpy.data.fonts.load(f,check_existing=True); c.size=al*1.45; c.extrude=e; c.align_x='CENTER'; c.align_y='CENTER'; c.resolution_u=res; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(o); o.matrix_world=Matrix.Translation((x,y,z))@Matrix.Rotation(PI/2,4,'X'); return o
def almohada(w,d,al,n=12,p=.42,hund=0.,botones=(),arr=.0,sem=0,red=0): # almohadón inflado: puntas afinadas, arrugas y botones hundidos
    X=np.linspace(-1,1,n+1); V=[]; F=[]; m=n+1; rg=np.random.default_rng(sem); ph=rg.random(6)*TAU
    for s in(1,-1):
        for j in range(m):
            for i in range(m):
                u,v=X[i],X[j]; r=(max(0,1-u*u)*max(0,1-v*v))**p; pn=1-.07*(1-v*v)*0; x=u*w/2*(1-.06*(1-abs(v))**.8*(abs(u)**3)); y=v*d/2*(1-.06*(1-abs(u))**.8*(abs(v)**3)); z=s*al/2*r
                if red: k_=math.sqrt(max(1e-9,1-min(1,v*v)*.5)); k2=math.sqrt(max(1e-9,1-min(1,u*u)*.5)); x,y=x*mezc(1,k_,red),y*mezc(1,k2,red); z=s*al/2*max(0,1-(u*u*(1-v*v/2)+v*v*(1-u*u/2)))**p if red>.9 else z
                if hund: z-=(s>0)*hund*al*math.exp(-(u*u+v*v)*2.2)
                for a,b in botones: q=((u-a)*w/2)**2+((v-b)*d/2)**2; z-=s*al*.42*math.exp(-q/(.045**2))+s*al*.10*math.exp(-abs(abs(u-a)*w-abs(v-b)*d)/.03)*math.exp(-q/.02)
                if arr: b_=min(1-abs(u),1-abs(v)); z+=s*arr*math.sin(9*math.atan2(v,u)+ph[0])*math.exp(-b_*5)*r
                V.append((x,y,z))
    for s in range(2):
        for j in range(n):
            for i in range(n): a=s*m*m+j*m+i; q=(a,a+1,a+m+1,a+m); F.append(q if s==0 else q[::-1])
    bm=bmesh.new(); vs=[bm.verts.new(v) for v in V]
    for f in F: bm.faces.new([vs[i] for i in f])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4); return de_bm(bm)
def ico_(r,k=3,x=0,y=0,z=0): bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=k,radius=r); o=de_bm(bm); return mover(o,x,y,z)
def piedra_(rx,ry,rz,n=20,w=.02,sem=0,s=2,aplana=.0): # roca partida: caras planas de verdad, canto gastado
    rg=np.random.default_rng(sem); q=rg.normal(size=(n,3)); q/=np.linalg.norm(q,axis=1,keepdims=True); q=np.sign(q)*np.abs(q)**.72*(1-rg.random((n,1))*.16)*np.array((rx,ry,rz)); 
    if aplana: q[:,2]=np.minimum(q[:,2],rz*(1-aplana))
    bm=bmesh.new(); [bm.verts.new(v) for v in q]; bmesh.ops.convex_hull(bm,input=bm.verts); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bmesh.ops.dissolve_limit(bm,angle_limit=math.radians(16),verts=bm.verts,edges=bm.edges); return bisel(de_bm(bm),w,s,14)
def ruido(o,a,e=1.,oct=3,sem=0,nor=True): # mueve los vértices ya evaluados con ruido
    me=o.data; me.update(); N=[v.normal.copy() for v in me.vertices]
    for v,n in zip(me.vertices,N): q=noise.fractal(Vector(v.co)*e+Vector((sem*7.1,sem*3.3,0)),1.,2.,oct); v.co+=(n if nor else Vector((0,0,1)))*q*a
    return o
def aplica(o): # deja los modificadores hechos malla
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); M=o.matrix_world.copy(); n=bpy.data.objects.new(o.name,me); bpy.context.scene.collection.objects.link(n); n.matrix_world=M; bpy.data.objects.remove(o,do_unlink=True); return n
def menos(o,r): o=aplica(mod(o,'TRIANGULATE')); mod(o,'DECIMATE',ratio=r); return aplica(o)
def une(L): # junta mallas ya aplicadas
    bm=bmesh.new()
    for o in L: o=aplica(o); o.data.transform(o.matrix_world); bm.from_mesh(o.data); bpy.data.objects.remove(o,do_unlink=True)
    return de_bm(bm)
# ── color
def ruid(P,e,sem=0): return np.array([noise.fractal(Vector((p*e).tolist())+Vector((sem*5.3,sem*2.1,sem)),1.,2.,3) for p in P])
def veta(P,e,eje=0,sem=0): s=np.full(3,e*9.); s[eje]=e; return np.array([noise.noise(Vector((p*s).tolist())+Vector((sem*3.7,sem,sem*1.9))) for p in P])
class M: # material: grupo del juego, color y cómo envejece
    def __init__(s,g,c,claro=1.22,hueco=.55,ru=.10,re=2.2,col2=None,tipo=None,eje=0,suelo=.0,fr=.0,fino=.02): s.g=g; s.fino=fino; s.c=hx(c) if isinstance(c,str) else np.array(c,float); s.claro,s.hueco,s.ru,s.re=claro,hueco,ru,re; s.c2=hx(col2) if isinstance(col2,str) else col2; s.tipo=tipo; s.eje=eje; s.suelo=suelo; s.fr=fr
class Pieza:
    def __init__(s): s.P=[];s.N=[];s.C=[];s.G=[];s.I=[];s.cho=[]; s.sem=0
    def pon(s,o,m,ang=38,var=0.,liso=True,col=None): # objeto de Blender → triángulos con normales suaves y color por vértice
        s.sem+=1; o=aplica(o); me=o.data; me.transform(o.matrix_world)
        if o.matrix_world.determinant()<0: me.flip_normals()
        me.polygons.foreach_set('use_smooth',np.full(len(me.polygons),liso)); 
        if liso: me.set_sharp_from_angle(angle=math.radians(ang))
        me.calc_loop_triangles(); nv=len(me.vertices); V=np.empty(nv*3); me.vertices.foreach_get('co',V); V=V.reshape(-1,3); nl=len(me.loops); LN=np.empty(nl*3); me.corner_normals.foreach_get('vector',LN); LN=LN.reshape(-1,3); T=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',T); T=T.reshape(-1,3); LV=np.empty(nl,int); me.loops.foreach_get('vertex_index',LV)
        VN=np.empty(nv*3); me.vertices.foreach_get('normal',VN); VN=VN.reshape(-1,3); E=np.empty(len(me.edges)*2,int); me.edges.foreach_get('vertices',E); E=E.reshape(-1,2)
        # curvatura: canto = +, hueco = -
        d=V[E[:,1]]-V[E[:,0]]; L=np.linalg.norm(d,axis=1)+1e-6; k=np.clip(((VN[E[:,1]]-VN[E[:,0]])*d).sum(1)/L**2*m.fino,-2,2); cu=np.zeros(nv); ct=np.zeros(nv)+1e-6; [ (np.add.at(cu,E[:,j],k),np.add.at(ct,E[:,j],1)) for j in(0,1)]; cu/=ct
        if len(E)<60000: # un pasito de promedio
            c2=np.zeros(nv); np.add.at(c2,E[:,0],cu[E[:,1]]); np.add.at(c2,E[:,1],cu[E[:,0]]); cu=.5*cu+.5*c2/ct
        r=ruid(V,m.re,s.sem) if m.ru or m.c2 is not None else np.zeros(nv); b=m.c*(1+(random.Random(s.sem).random()*2-1)*var); C=np.repeat(b[None],nv,0)
        if m.tipo=='veta': w=veta(V,1.4,m.eje,s.sem); C=C*(1+.26*w[:,None]); 
        if m.tipo=='bronce': # metal viejo: verde en los huecos y chorreado, pulido en lo que sobresale
            x=np.clip(cu*1.5,-1,1); q=np.clip(.24-x*1.25+r*.95-.16*VN[:,2],0,.92)[:,None]; C=C*(1-q)+m.c2*q*(.9+.25*r[:,None]); q=np.clip(x*1.25-.30+r*.35,0,.85)[:,None]; C=C*(1-q)+hx('#b98d4c')*q
        elif m.c2 is not None: q=np.clip(.5+r*1.5,0,1)[:,None]; C=C*(1-q)+m.c2*q
        x=np.clip(cu*1.1,-1,1); f=1+np.where(x>0,x*(m.claro-1),x*(1-m.hueco)); f*=1+m.ru*r
        if m.tipo=='bronce': f=1+.25*np.minimum(x,0)+m.ru*r
        if m.suelo: f*=1-m.suelo*np.exp(-np.maximum(V[:,2],0)/.09)
        C=np.clip(C*f[:,None],0,1)
        if col is not None: C=np.clip(col(V,VN,C),0,1)
        s.P.append(V[LV[T]]); s.N.append(LN[T]); s.C.append(C[LV[T]]); s.G.append(np.full(len(T),m.g)); bpy.data.objects.remove(o,do_unlink=True); return s
    def arr(s): P=np.concatenate(s.P); return P,np.concatenate(s.N),np.concatenate(s.C),np.concatenate(s.G)
    def mete(s,m): # al kit de la ciudad (m.ex: P,N,C,g,i)
        P,N,C,G=s.arr(); w=lambda q:np.asarray(m.w(q.reshape(-1,3))).reshape(q.shape); R=m.m[:3,:3]; N=N@R.T; N/=np.linalg.norm(N,axis=-1,keepdims=True)+1e-9; m.ex.append((w(P),N,C,G,np.zeros(len(P),bool))); [m.choque(*c) for c in s.cho]
    def guarda(s,f): P,N,C,G=s.arr(); np.savez_compressed(f,P=P.astype('f4'),N=N.astype('f4'),C=C.astype('f4'),G=G.astype('u1'),cho=np.array(s.cho,float).reshape(-1,6)); return len(P)
# materiales del juego (números de grupo nuevos: 21 mármol, 22 metal, 23 tela, 24 madera lisa, 25 pizarra, 26 cuero, 27 terracota)
MARMOL,METAL,TELA,MADERA,PIZARRA,CUERO,TERRA=21,22,23,24,25,26,27; LISO,LUZ,HOJA,DOBLE=2,4,11,17
