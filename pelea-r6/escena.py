"""escena.py salida.blend : arma la pelea en Blender. Cada bloque es un objeto editable cuyo ORIGEN esta en el codo o en la rodilla y crece hasta la mano o el pie.
Mundo de Blender: Y = largo de la pelea, X = hacia la camara, Z = arriba. 60 cuadros por segundo."""
import sys,os,math,random
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQ,os.path.join(AQ,'motor')]
import numpy as np, bpy, bmesh
from mathutils import Matrix,Vector,Quaternion
from base import N as Nodos,mat_carta,mat_color,props,sin_sombra,plano,malla,clave,obj,col,lin,cabeza,curvas,imagen,PAL
import base, maqueta, toma
import coreografia as C
TEX=os.path.join(AQ,'motor','tex'); CB=np.array([[1,0,0],[0,0,-1],[0,1,0]],float); T=toma.T; NV=len(T); V=toma.video
def P(X,y,u=0): return np.array([u,X,y],float)
def b3(p): return CB@np.asarray(p,float)
# ───────── datos: 240 muestras por segundo -> cuadros de video
Q=maqueta.todo()
def muestra(n,t): # pose en un instante cualquiera de la coreografia
    R,p,l=Q[n]; x=min(max(t*4,0),len(p)-1.001); i=int(x); u=x-i; Rm=[]
    for k in range(6):
        a,b=Matrix(R[i,k].tolist()).to_quaternion(),Matrix(R[i+1,k].tolist()).to_quaternion(); Rm.append(np.array(a.slerp(b,u).to_matrix()))
    return np.array(Rm),p[i]*(1-u)+p[i+1]*u,l[i]*(1-u)+l[i+1]*u
POSE={n:[muestra(n,t) for t in T] for n in 'AB'}
def cp(n,k,t,s=1.): # punto del bloque k: s=0 codo o rodilla, s=1 mano o pie
    R,p,l=muestra(n,t); return b3(p[k]+R[k][:,1]*l[k]*(1-2*s))
MI=dict(d=2,i=3,D=4,I=5)
CAMA=[toma.camara(v) for v in range(NV)]; CAM=[(b3(o),CB@M) for o,M,_ in CAMA]
def caras_a_camara(n,tope=27.): # truco de encuadre: la cabeza se abre un poco hacia la camara para que la cara se lea; nunca pasa de 66 grados del pecho
    D=np.zeros(NV); LIM=np.zeros((NV,2))
    for v in range(NV):
        R,p,l=POSE[n][v]; H=R[1]; o=CAMA[v][0]-p[1]; x,y,z=(float(H[:,i]@o) for i in range(3)); a=math.degrees(math.atan2(-x,-z))   # 0 = la cara apunta a la camara; + = la camara queda a la izquierda
        w=np.clip((abs(a)-28)/30,0,1)*np.clip((165-abs(a))/35,0,1); D[v]=math.copysign(tope*w,a); t=R[0].T@H; g=math.degrees(math.atan2(-t[0,2],t[2,2])) if abs(t[2,2])+abs(t[0,2])>1e-6 else 0; g=math.degrees(math.atan2(t[0,2],t[2,2])); LIM[v]=(-66-g,66-g)
    b=[0]+toma.CORTES+[NV]; k=np.exp(-.5*(np.arange(-15,16)/5.)**2); k/=k.sum()
    for i,j in zip(b,b[1:]): D[i:j]=np.convolve(np.pad(D[i:j],15,'edge'),k,'valid')
    for v in range(NV):
        lo,hi=min(LIM[v,0],0),max(LIM[v,1],0); d=math.radians(float(np.clip(D[v],lo,hi))); R,p,l=POSE[n][v]; c_,s_=math.cos(d),math.sin(d); R=R.copy(); up=R[1][:,1]; ba=p[1]-up*l[1]; R[1]=R[1]@np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]]); POSE[n][v]=(R,p,l)
    return D
ABRE={n:caras_a_camara(n) for n in 'AB'}
# ───────── escena
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles
c.device='CPU'; c.samples=4; c.use_adaptive_sampling=False; c.min_transparent_bounces=24; c.use_denoising=False; c.max_bounces=c.diffuse_bounces=c.glossy_bounces=c.transmission_bounces=0; c.transparent_max_bounces=24; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=2; c.use_light_tree=False;
S.view_settings.view_transform='Standard'; S.render.fps=60; S.frame_start,S.frame_end=0,NV-1; S.render.resolution_x,S.render.resolution_y=1920,1080; S.render.use_persistent_data=True; S.render.image_settings.file_format='PNG'
NIEB=(236,170,132)
def ruido(): # ruido que se repite sin costura, horneado una vez: el ruido calculado en cada rayo costaba un tercio del render
    im=bpy.data.images.get('Ruido')
    if im: return im
    N_=512; g=np.random.default_rng(3); f=np.fft.fftfreq(N_)*N_; k=np.hypot(*np.meshgrid(f,f)); a=np.where(k>=5,np.maximum(k,1.)**-1.75,0); z=np.fft.ifft2(a*np.exp(2j*np.pi*g.random((N_,N_)))).real; z=np.clip(.5+.135*(z-z.mean())/z.std(),0,1)
    im=bpy.data.images.new('Ruido',N_,N_,float_buffer=False,is_data=True); im.pixels.foreach_set(np.repeat(z.astype(np.float32).reshape(-1,1),4,1).ravel()); im.update(); im.pack(); return im
def tex_ruido(n,x,y,esc): t=n('TexImage',n('CombineXYZ',n.m('MULTIPLY',x,esc/6.5),n.m('MULTIPLY',y,esc/6.5)).outputs[0],image=ruido()); return n('SeparateColor',t.outputs[0]).outputs[0]
def niebla(n,sh,a=30.,d=150.,rgb=NIEB,tope=.93):
    ds=n('CameraData').outputs[2]; f=n.m('MULTIPLY',n.m('SUBTRACT',1.,n.m('EXPONENT',n.m('DIVIDE',n.m('MAXIMUM',n.m('SUBTRACT',ds,a),0.),-d))),tope); return n('MixShader',f,sh,n('Emission',(*lin(rgb),1),1.).outputs[0]).outputs[0]
PRIN=Vector((.55,-.42,.72)).normalized(); AMB_A,AMB_B,LUZ_P=(.29,.25,.40),(.17,.115,.12),tuple(x*2.1/math.pi for x in lin((255,236,218)))
def ilumina(n,c_,mas=(0,0,0)): # un solo sol real con sombras; la luz de frente y el cielo van calculados aca: imagen limpia sin sortear luces ni rebotes
    N_=n('NewGeometry').outputs[1]; nz=n('SeparateXYZ',N_).outputs[2]; am=n.mezcla(n.m('MULTIPLY',n.m('ADD',nz,1.),.5),(*[a+b for a,b in zip(AMB_B,mas)],1),(*[a+b for a,b in zip(AMB_A,mas)],1)); kd=n.m('MAXIMUM',n('VectorMath',N_,tuple(PRIN),operation='DOT_PRODUCT').outputs[1],0.); ke=n('VectorMath',LUZ_P,None,None,kd,operation='SCALE').outputs[0]
    return n('AddShader',n('BsdfDiffuse',c_).outputs[0],n('Emission',n('VectorMath',c_ if hasattr(c_,'is_output') else tuple(c_[:3]),n('VectorMath',am,ke,operation='ADD').outputs[0],operation='MULTIPLY').outputs[0],1.).outputs[0]).outputs[0]
def mat(nombre,rgb,lejos=None,rug=None,emi=0.):
    m=bpy.data.materials.get(nombre)
    if m: return m
    m=bpy.data.materials.new(nombre); n=Nodos(m); c_=(*lin(rgb),1)
    if rug: s=n('SeparateXYZ',n('NewGeometry').outputs[0]); r=tex_ruido(n,n.m('ADD',s.outputs[0],n.m('MULTIPLY',s.outputs[2],.41)),n.m('ADD',s.outputs[1],n.m('MULTIPLY',s.outputs[2],.73)),rug); c_=n('VectorMath',c_[:3],None,None,n.m('ADD',.72,n.m('MULTIPLY',r,.56)),operation='SCALE').outputs[0]
    sh=n('Emission',c_,emi).outputs[0] if emi else ilumina(n,c_); n.sale(niebla(n,sh,*(lejos or ())) if lejos is not None else sh); m.cycles.emission_sampling='NONE'; return m
def mat_cuerpo(nombre,rgb,amb=(.30,.30,.44)): # mate, con relleno de cielo y un filo de contraluz; res/rr/rg/rb = silueta de color para el cuadro de impacto
    m=bpy.data.materials.get(nombre)
    if m: return m
    m=bpy.data.materials.new(nombre); n=Nodos(m); a=lin(rgb); fr=n.m('POWER',n('LayerWeight',.35).outputs[1],3.); g=n('Emission',(*lin((255,178,120)),1),n.m('MULTIPLY',fr,.16)).outputs[0]
    s1=n('AddShader',ilumina(n,(*a,1),tuple(x*.42 for x in amb)),g).outputs[0]; cc=n('CombineColor',n.prop('rr'),n.prop('rg'),n.prop('rb')); n.sale(n('MixShader',n.prop('res'),s1,n('Emission',cc.outputs[0],1.).outputs[0]).outputs[0]); m.cycles.emission_sampling='NONE'; return m
def mat_borde():
    m=bpy.data.materials.get('Borde')
    if m: return m
    m=bpy.data.materials.new('Borde'); n=Nodos(m); n.sale(n('MixShader',n('NewGeometry').outputs[6],n('Emission',(*lin((24,18,30)),1),1.).outputs[0],n('BsdfTransparent').outputs[0]).outputs[0]); m.cycles.emission_sampling='NONE'; return m
# ───────── cuerpos
def caja(nombre,h,c0,mats,cortes=(),bis=.075): # caja con cantos redondeados; cortes = [(z, material de ahi para abajo)]
    b=bmesh.new(); bmesh.ops.create_cube(b,size=2)
    for v in b.verts: v.co=Vector((v.co.x*h[0]+c0[0],v.co.y*h[1]+c0[1],v.co.z*h[2]+c0[2]))
    bmesh.ops.bevel(b,geom=b.edges[:],offset=bis,segments=3,profile=.5,affect='EDGES')
    for z,_ in cortes: bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,z),plane_no=(0,0,1))
    for f in b.faces:
        z=f.calc_center_median().z; f.smooth=False; f.material_index=0
        for i,(q,k) in enumerate(cortes):
            if z<q: f.material_index=k
    me=bpy.data.meshes.new(nombre); b.to_mesh(me); b.free(); [me.materials.append(x) for x in mats]; return me
def cascara(o,g=.038): # contorno: la misma malla inflada, con las caras al reves
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts[:],dist=1e-4); b.normal_update(); nn=[v.normal.copy() for v in b.verts]
    for v,q in zip(b.verts,nn): v.co+=q*g
    bmesh.ops.reverse_faces(b,faces=b.faces[:]); me=bpy.data.meshes.new(o.name+'_borde'); b.to_mesh(me); b.free(); me.materials.clear(); me.materials.append(mat_borde())
    for p in me.polygons: p.material_index=0
    e=sin_sombra(obj(o.name+'_borde',me,'Bordes')); e.parent=o; return e
NOM=['torso','cabeza','antebrazo_D','antebrazo_I','canilla_D','canilla_I']
ROPA=dict(A=dict(piel=(238,196,160),torso=(236,240,246),torso2=(40,110,214),manga=(236,240,246),guante=(36,104,212),pierna=(34,58,120),pie=(240,242,248),nom='Claro'),
          B=dict(piel=(196,146,116),torso=(44,40,54),torso2=(196,34,40),manga=(62,54,72),guante=(200,36,42),pierna=(30,28,38),pie=(172,30,38),nom='Oscuro'))
CUER={}; BORD=[]; TELA=[]
for n in 'AB':
    r=ROPA[n]; M={k:mat_cuerpo(f"{r['nom']}_{k}",v) for k,v in r.items() if k!='nom'}; O=[]
    for k,nm in enumerate(NOM):
        nom=f"{r['nom']}_{nm}"
        if k==0: me=caja(nom,(1,.5,1),(0,0,0),[M['torso'],M['torso2'],M['pierna']],[(-.62,1),(-.84,2)])
        elif k==1: me=cabeza(nom,.62,.6,(0,0,0)); me.materials.append(M['piel'])
        elif k<4: me=caja(nom,(.5,.5,1),(0,0,-1),[M['manga'],M['guante'],M['torso2']],[(-1.18,2),(-1.3,1)])
        else: me=caja(nom,(.5,.5,1),(0,0,-1),[M['pierna'],M['pie'],M['torso2']],[(-1.32,2),(-1.42,1)])
        o=obj(nom,me,r['nom']); o.rotation_mode='QUATERNION'; props(o,res=0.,rr=.02,rg=.015,rb=.03); O.append(o); BORD.append(cascara(o))
        L,G,E={}, {}, {}; ant=None
        for v in range(NV):
            R,p,l=POSE[n][v]; Rb=CB@R[k]@CB.T; q=Matrix(Rb.tolist()).to_quaternion(); q=-q if ant and ant.dot(q)<0 else q; ant=q; G[v]=q; e=l[k]; f=e**-.36
            L[v]=Vector(b3(p[k]+(R[k][:,1]*e if k>1 else 0))); E[v]=(f,f,e) if k>1 else (1,1,1)
        clave(o,'location',L,'LINEAR'); clave(o,'rotation_quaternion',G,'LINEAR'); clave(o,'scale',E,'LINEAR')
    CUER[n]=O
    # cara: atlas de doce expresiones
    m=bpy.data.materials.new(r['nom']+'_caras'); nn=Nodos(m); im=imagen(TEX+'/caras.png'); s=nn('SeparateXYZ',nn('UVMap').outputs[0]); ce=nn.m('FLOOR',nn.prop('cel')); cx=nn.m('MODULO',ce,4.); fy=nn.m('FLOOR',nn.m('DIVIDE',ce,4.)); t=nn('TexImage',nn('CombineXYZ',nn.m('DIVIDE',nn.m('ADD',s.outputs[0],cx),4.),nn.m('SUBTRACT',1.,nn.m('DIVIDE',nn.m('ADD',nn.m('SUBTRACT',1.,s.outputs[1]),fy),3.))).outputs[0],image=im,extension='CLIP')
    g=nn('SeparateColor',t.outputs[0]).outputs[0]; g=nn.m('ABSOLUTE',nn.m('SUBTRACT',nn.prop('inv'),g)); g=nn.m('MULTIPLY',g,nn.m('SUBTRACT',1.,nn.prop('res'))); nn.sale(nn('MixShader',t.outputs[1],nn('BsdfTransparent').outputs[0],nn('Emission',nn('CombineColor',g,g,g).outputs[0],.85).outputs[0]).outputs[0]); m.cycles.emission_sampling='NONE'
    xs=np.linspace(-.58,.58,25); ra=.628; VV=[(x,math.sqrt(ra**2-x*x),z) for z in(-.52,.52) for x in xs]; F=[(k,k+1,k+26,k+25) for k in range(24)]; UV=[(.5+x/1.16,z) for z in(0,1) for x in -xs*-1]
    ca=sin_sombra(props(obj(r['nom']+'_cara',malla(r['nom']+'_cara',VV,F,[(1-u,w) for u,w in UV],m),r['nom']),inv=0.,res=0.)); ca.parent=O[1]
    K=dict(A=[(0,8),(30,10),(57,1),(74,2),(90,1),(97,6),(104,5),(123,3),(140,6),(142,5),(165,10),(190,9),(219,11),(236,1),(247,10),(262,11),(288,1),(306,10),(326,5),(345,10),(380,9),(424,8)],
           B=[(0,2),(44,6),(55,10),(67,5),(73,5),(84,3),(93,10),(102,1),(118,2),(137,1),(150,2),(186,8),(212,1),(228,6),(240,5),(262,7)])[n]
    clave(ca,'["cel"]',{V(f):e for f,e in K}); clave(ca,'["inv"]',{V(f):float(4<=e<=7) for f,e in K}); CUER[n+'c']=ca
def pieza(n,k,v): R,p,l=POSE[n][v]; return CB@R[k]@CB.T,b3(p[k])
def cinta(nombre,n,k,ancla,color,largo,ancho=.17,pts=8,rho=(0,0,0),semi=0): # tela: cadena con masa colgada de una pieza; llega tarde y sigue de largo
    seg=largo/(pts-1); X=None; H={}; sub=6
    for v in range(-20,NV):
        w=max(v,0); w0=max(v-1,0); Ra,pa=pieza(n,k,w0); Rb_,pb=pieza(n,k,w)
        if X is None: X=np.array([pb+Rb_@np.array(ancla)+np.array([0,-.02*i,-seg*i]) for i in range(pts)]); Xa=X.copy()
        for j in range(sub):
            u=(j+1)/sub; a=(pa+Ra@np.array(ancla))*(1-u)+(pb+Rb_@np.array(ancla))*u; at=Rb_@np.array(rho,float); vi=np.array([.05*math.sin(v*.11+semi),-.55+.35*math.sin(v*.07+semi*2),.12*math.sin(v*.17+semi)])
            nX=X+(X-Xa)*.965+(np.array([0,0,-34.])+vi*9)*(1/(60*sub))**2; Xa=X; X=nX; X[0]=a; X[1]+=at*.02
            for _ in range(10):
                X[0]=a; d=X[1:]-X[:-1]; ln=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; co=d*(1-seg/ln)*.5; X[1:]-=co; X[:-1]+=co
                for q,ra in((0,.72),(1,.66)): # no se mete en el torso ni en la cabeza
                    Rq,pq=pieza(n,q,w); e=X[1:]-pq; ln=np.linalg.norm(e,axis=1,keepdims=True)+1e-9; X[1:]+=np.where(ln<ra,e/ln*(ra-ln),0)
            X[:,2]=np.maximum(X[:,2],.03)
        if v>=0: H[v]=X.copy()
    cu=bpy.data.curves.new(nombre,'CURVE'); cu.dimensions='3D'; cu.extrude=ancho; cu.resolution_u=3; sp=cu.splines.new('POLY'); sp.points.add(pts-1); cu.materials.append(mat_cuerpo(nombre+'_tela',color)); o=props(obj(nombre,cu,ROPA[n]['nom']),res=0.,rr=.02,rg=.015,rb=.03)
    for i in range(pts): clave(sp.points[i],'co',{v:(*H[v][i],1.) for v in range(NV)},'LINEAR'); sp.points[i].tilt=0
    TELA.append(o); return o
def vincha(n,color,z,h,r): # aro de tela alrededor de la cabeza (o del cuello)
    a=np.linspace(0,2*math.pi,40,endpoint=False); VV=[(r*math.cos(x),r*math.sin(x),z+s*h) for s in(-1,1) for x in a]; F=[(i,(i+1)%40,40+(i+1)%40,40+i) for i in range(40)]
    o=props(obj(ROPA[n]['nom']+'_aro',malla(ROPA[n]['nom']+'_aro',VV,F,None,mat_cuerpo(ROPA[n]['nom']+'_aro_tela',color)),ROPA[n]['nom']),res=0.,rr=.02,rg=.015,rb=.03); o.parent=CUER[n][1]; TELA.append(o)
vincha('A',(36,104,212),.33,.085,.632); cinta('Claro_vincha_1','A',1,(.08,-.62,.33),(36,104,212),2.0,.085,semi=.4,rho=(0,-1,0)); cinta('Claro_vincha_2','A',1,(-.08,-.62,.31),(52,124,232),1.6,.085,semi=2.1,rho=(0,-1,-.3))
vincha('B',(200,36,42),-.56,.17,.66); cinta('Oscuro_bufanda_1','B',1,(.2,-.62,-.55),(200,36,42),2.9,.2,9,semi=1.2,rho=(0,-1,0)); cinta('Oscuro_bufanda_2','B',1,(-.2,-.6,-.6),(164,26,34),2.2,.2,semi=3.3,rho=(0,-1,-.2))
# ───────── smears: franjas solidas del color del bloque sobre el recorrido REAL (solo si la punta corrio mas de 1.05 studs en el cuadro, nunca en el contacto)
GOLPES={('A',2):[(53,58),(69,73),(235,247)],('A',3):[(61,67),(88,97)],('A',4):[(288,298)],('B',3):[(99.5,104)],('B',2):[(108.5,112),(223,231.5)],('B',4):[(137.5,142)]}
CV={V(f)+j for f in toma.PARA for j in range(toma.PARA[f]+1)}; NSM=0
def ver(o,a,b): clave(o,'hide_render',{0:1.,a:0.,b+1:1.} if a>0 else {0:0.,b+1:1.}); clave(o,'hide_viewport',{0:1.,a:0.,b+1:1.} if a>0 else {0:0.,b+1:1.}); return o
rnd=random.Random(5)
for n in 'AB':
    for k in range(2,6):
        for v in range(1,NV):
            if v in CV or v in toma.CORTES or not any(a<=T[v]<=b for a,b in GOLPES.get((n,k),())): continue
            a=cp(n,k,T[v]); d=np.linalg.norm(a-cp(n,k,T[v-1]))
            if d<1.05: continue
            t1=T[v]; t0=max(0,T[v-1]-.9*(t1-T[v-1])); M=9; VV,F,MA=[],[],[]
            for j,s in enumerate((.34,.52,.70,.86,.985)):
                q=rnd.uniform(.5,1.) if j<4 else 1.; ts=np.linspace(t1,t1-(t1-t0)*q,M); pp=np.array([cp(n,k,t,s) for t in ts]); R,p,l=POSE[n][v]; ax=b3(R[k][:,1]); tg=pp[0]-pp[1]; tg/=np.linalg.norm(tg)+1e-9; la=np.cross(tg,ax); ln=np.linalg.norm(la)
                if ln<.2: continue
                la/=ln; b0=len(VV); wa=.115*2*l[k]*rnd.uniform(.7,1.05); wb=.46*rnd.uniform(.8,1.)
                for i in range(M):
                    z=(1-i/(M-1))**.85; VV+=[pp[i]+ax*wa*z*e+la*wb*z*g for e,g in((-1,-1),(-1,1),(1,1),(1,-1))]
                F+=[(b0,b0+1,b0+2,b0+3)]+[(b0+4*i+e,b0+4*i+(e+1)%4,b0+4*i+4+(e+1)%4,b0+4*i+4+e) for i in range(M-1) for e in range(4)]; MA+=[int(s>.62)]*(1+4*(M-1))
            if not F: continue
            r=ROPA[n]; o=props(obj(f"Smear_{r['nom']}_{NOM[k]}_{v}",malla('Smear',VV,F),'Smears'),res=0.,rr=.02,rg=.015,rb=.03)
            for x in(('manga','guante') if k<4 else ('pierna','pie')): o.data.materials.append(bpy.data.materials[f"{r['nom']}_{x}"])
            o.data.polygons.foreach_set('material_index',MA); o.visible_shadow=False; ver(o,v,v); NSM+=1
# ───────── efectos
CEL=dict(golpe=(4,1),soplo=(4,1),chispazo=(4,1),humo=(3,2),nube=(1,1),grieta=(1,1),punto=(1,1)); AZ,RO,BL,OR=3.,2.,4.,9.
def mat_polvo():
    m=bpy.data.materials.get('Fx_polvo')
    if m: return m
    m=bpy.data.materials.new('Fx_polvo'); n=Nodos(m); t=n('TexImage',n('UVMap').outputs[0],image=imagen(TEX+'/nube.png'),extension='CLIP'); g=n('SeparateColor',t.outputs[0]).outputs[0]; c_=n.rampa(g,[(0,(150,116,120)),(.55,(206,170,162)),(1,(248,220,204))]); n.sale(n('MixShader',n.m('MULTIPLY',t.outputs[1],n.prop('op')),n('BsdfTransparent').outputs[0],n('Emission',c_,1.).outputs[0]).outputs[0]); m.cycles.emission_sampling='NONE'; return m
def carta(tex,p,K,pal=BL,delante=0.,nombre=None,fr=None): # tarjeta en el mundo mirando a camara. K {cuadro desde v0: (ancho, alto, angulo, opacidad, celda, brillo)}
    v0,K=K; fs=sorted(K); a,b=v0+fs[0],min(v0+fs[-1],NV-1)
    for x in toma.CORTES: b=min(b,x-1) if a<x and tex!='nube' else b
    if a>b: return
    o=sin_sombra(props(obj(nombre or 'Fx_'+tex,plano('Fx_'+tex,-.5,.5,-.5,.5,0,mat_polvo() if tex=='nube' else mat_carta('Fx_'+tex,f'{TEX}/{tex}.png',*CEL[tex])),'Efectos'),pal=pal)); o.rotation_mode='QUATERNION'; L,E,G,OP,CE,BR={}, {}, {}, {}, {}, {}; ant=None
    for v in range(a,b+1):
        x=v-v0; I=lambda i:float(np.interp(x,fs,[K[z][i] for z in fs])); q=np.array(p(v) if callable(p) else p); c_,R=CAM[v]; d=c_-q; k=1-delante/max(np.linalg.norm(d),delante*1.4+.01); L[v]=c_-d*k; E[v]=(I(0)*k+1e-4,I(1)*k+1e-4,1); w=(Matrix(R.tolist())@Matrix.Rotation(math.radians(I(2)),3,'Z')).to_quaternion(); w=-w if ant and ant.dot(w)<0 else w; ant=w; G[v]=w; OP[v]=I(3); BR[v]=I(5); CE[v]=K[max(z for z in fs if z<=x)][4]
    clave(o,'location',L,'LINEAR'); clave(o,'scale',E,'LINEAR'); clave(o,'rotation_quaternion',G,'LINEAR'); clave(o,'["op"]',OP,'LINEAR'); clave(o,'["bri"]',BR,'LINEAR'); clave(o,'["cel"]',CE); ver(o,a,b); return o
def luzc(nombre,rgb,op=1.): return mat_color(nombre,rgb,op)
COL=dict(A=((96,196,255),(226,246,255)),B=((255,86,40),(255,226,170)))
def agujas(v0,p,d,t,quien,n=9,dur=6,semi=0): # masa que sale hacia donde va la fuerza: conos finos, desparejos, con el lado de atras casi vacio
    g=random.Random(semi); d=np.array(d,float); d/=np.linalg.norm(d); VV,F=[],[]
    for i in range(n):
        q=np.array([g.gauss(0,1) for _ in range(3)]); q/=np.linalg.norm(q); e=d*(1.35 if i<n*.7 else -.5)+q*.85; e/=np.linalg.norm(e); la=t*g.uniform(.55,1.25); w=.075*t**.5*g.uniform(.6,1.2); x=np.cross(e,(.3,.5,.8)); x/=np.linalg.norm(x); y=np.cross(e,x); b0=len(VV); s0=.28*t*g.uniform(.6,1.1)
        VV+=[e*(s0+la*.35)+(x*math.cos(a)+y*math.sin(a))*w for a in np.linspace(0,2*math.pi,5,endpoint=False)]+[e*s0,e*(s0+la)]; F+=[(b0+j,b0+(j+1)%5,b0+6) for j in range(5)]+[(b0+(j+1)%5,b0+j,b0+5) for j in range(5)]
    for c_,k,nm in((COL[quien][0],1.,'col'),(COL[quien][1],.6,'nuc')):
        o=sin_sombra(props(obj('Fx_agujas',malla('Fx_agujas',VV,F,None,luzc(f'Luz_{quien}_{nm}',c_)),'Efectos'))); o.location=p; e={0:.35*k,1:.8*k,2:1.02*k,dur:1.22*k}; clave(o,'scale',{v0+j:(float(np.interp(j,list(e),list(e.values()))),)*3 for j in range(dur+1)},'LINEAR'); clave(o,'["op"]',{v0:1.,v0+dur//2:.95,v0+dur:0.},'LINEAR'); ver(o,v0,v0+dur-1)
def chispas(v0,p,d,n,quien,vel=.34,semi=0,rgb=None,tam=1.,g_=.0125,dur=(16,34)): # pedacitos con gravedad, estirados en su direccion
    g=random.Random(semi*7+1); d=np.array(d,float); d/=np.linalg.norm(d)
    for i in range(n):
        q=np.array([g.gauss(0,1) for _ in range(3)]); w=(d*g.uniform(.5,1.6)+q*.55)*vel*g.uniform(.6,1.25); du=g.randint(*dur); L,G,E={}, {}, {}; x=np.array(p,float); ant=None; s=tam*g.uniform(.6,1.2)
        for j in range(du+1):
            if v0+j>=NV: break
            ve=np.linalg.norm(w); qq=Vector(w).to_track_quat('Y','Z'); L[v0+j]=tuple(x); G[v0+j]=qq; k=1-(j/du)**1.4; E[v0+j]=(.034*s*k+1e-4,(.045+ve*.8)*s*k+1e-4,.034*s*k+1e-4); x=x+w; w=w*np.array([.955,.955,.985])-np.array([0,0,g_])
            if x[2]<.04: x[2]=.04; w=w*np.array([.6,.6,-.35])
        o=sin_sombra(props(obj('Fx_chispa',CUBO[rgb or quien],'Efectos'))); o.rotation_mode='QUATERNION'; clave(o,'location',L,'LINEAR'); clave(o,'rotation_quaternion',G,'LINEAR'); clave(o,'scale',E,'LINEAR'); ver(o,v0,max(L)-1)
def cubo(nm,m): me=caja(nm,(1,1,1),(0,0,0),[m],bis=.12); return me
CUBO=dict(A=cubo('Chispa_A',luzc('Luz_A_nuc',COL['A'][1])),B=cubo('Chispa_B',luzc('Luz_B_nuc',COL['B'][1])))
def nubes(v0,p,t,n=4,dur=34,op=.62,semi=0,dire=(0,0,0),pal=8.,abre=1.): # polvo pintado: se abre rapido, se frena y se deshace
    g=random.Random(semi*3+11)
    for i in range(n):
        a=g.uniform(0,6.28); w=np.array([math.cos(a),math.sin(a),0])*t*abre*g.uniform(.5,1.15)+np.array(dire,float); e=t*g.uniform(.75,1.2); r=g.uniform(-25,25)+180*g.randint(0,1); du=int(dur*g.uniform(.75,1.15)); q=np.array(p,float)
        fn=lambda v,w=w,e=e,du=du: q+w*(1-math.exp(-(v-v0)/(du*.26)))+np.array([0,0,e*.34+.012*(v-v0)*t]); carta('nube',fn,(v0,{0:(e*.6,e*.45,r,op*.6,0,-.1),4:(e*1.5,e*1.0,r+5,op,0,-.1),du//2:(e*2.2,e*1.35,r+12,op*.5,0,-.15),du:(e*2.8,e*1.6,r+18,0,0,-.2)}),pal,.25,'Fx_polvo')
def golpe(f,quien,p,d,t,fuerte=0,semi=0):
    v=V(f); pal=AZ if quien=='A' else RO; an=(f*47)%360; p=np.array(p,float)
    carta('punto',p,(v,{0:(t*1.5,t*1.5,0,.55,0,.2),4:(t*2.1,t*2.1,0,.28,0,0),12:(t*2.5,t*2.5,0,0,0,0)}),pal,1.0)
    carta('golpe',p,(v,{0:(t*.8,t*.8,an,1,0,.4),2:(t*1.0,t*1.0,an+8,1,0,.3),3:(t*1.08,t*1.08,an+12,.85,1,.2),5:(t*1.2,t*1.2,an+18,.6,2,0),8:(t*1.32,t*1.32,an+24,.3,3,0),12:(t*1.45,t*1.45,an+30,0,3,0)}),pal,1.3)
    agujas(v,p,d,t*.62,quien,9+4*fuerte,6+3*fuerte,semi+f); carta('soplo',p,(v,{2:(t*.9,t*.9,40,.0,0,0),4:(t*1.2,t*1.2,46,.42,1,0),9:(t*1.8,t*1.8,56,.3,2,0),18:(t*2.5,t*2.5,70,0,3,0)}),BL,.6)
    chispas(v+1,p,d,9+7*fuerte,quien,.30+.10*fuerte,semi+f)
    if fuerte: carta('humo',p,(v,{4:(t*.8,t*.8,an,.0,0,0),6:(t*1.1,t*1.1,an+5,.55,1,0),11:(t*1.5,t*1.5,an+12,.45,2,0),18:(t*1.9,t*1.9,an+20,.3,3,0),26:(t*2.2,t*2.2,an+26,.15,4,0),34:(t*2.4,t*2.4,an+30,0,5,0)}),BL,.2)
PT={(f,n):b3(o) for f,n,_,o in C.CONT}
golpe(58,'A',PT[58,'A']+np.array([.85,-.35,.35]),(.2,-.5,.6),2.3); golpe(67,'A',PT[67,'A']+np.array([.25,0,0]),(.6,.8,.1),2.3,semi=1); golpe(73,'A',PT[73,'A']+np.array([.2,0,0]),(-.3,1,.35),2.7,semi=2)
golpe(104,'B',PT[104,'B']+np.array([.35,0,0]),(-.2,-1,.35),2.9,semi=3); golpe(112,'B',PT[112,'B'],(.7,-.8,.1),2.8,semi=4); golpe(142,'B',PT[142,'B']+np.array([.3,0,0]),(0,-1,.05),3.9,1,5)
golpe(240,'A',PT[240,'A'],(0,.35,1),4.3,1,6); golpe(293,'A',PT[293,'A']+np.array([.3,0,0]),(0,.25,-1),4.6,1,7)
def estela(n,k,f0,f1,vida,ancho,quien,s0=.62): # cinta de luz fina que sigue a la punta: otra capa, aparte del smear
    for v in range(V(f0),V(f1)+int(vida)):
        t1=min(T[v],f1); t0=max(f0,T[v]-vida)
        if t1-t0<.4 or v in toma.CORTES: continue
        ts=np.linspace(t1,t0,18); VV=[]
        for i,t in enumerate(ts): z=(1-i/17)**.8; a,b=cp(n,k,t,1.02),cp(n,k,t,s0); m=(a*.72+b*.28); VV+=[m+(a-m)*z*ancho,m+(b-m)*z*ancho]
        for c_,o_,e in((0,.55,1.),(1,.9,.45)):
            W_=[(VV[2*i]+VV[2*i+1])/2+((VV[2*i+j]-(VV[2*i]+VV[2*i+1])/2)*e) for i in range(18) for j in(0,1)]; o=sin_sombra(props(obj(f'Fx_estela_{quien}',malla('Fx_estela',W_,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(17)],None,luzc(f"Luz_{quien}_{'nuc' if c_ else 'col'}",COL[quien][c_])),'Efectos'),op=o_*max(0,1-(T[v]-f1)/vida if T[v]>f1 else 1))); ver(o,v,v)
estela('A',2,53.6,60,5,1.,'A'); estela('A',3,86,97,6,1.1,'A'); estela('B',4,137.5,144,5,1.1,'B'); estela('B',2,223.5,231,5,1.1,'B'); estela('A',2,239.4,247,6,1.25,'A'); estela('A',4,289,298,8,1.35,'A'); estela('B',3,99.5,105,4,1.,'B'); estela('B',2,109,114,4,1.,'B')
# polvo de los pies
def pie(n,k,f): p=cp(n,k,f); p[2]=0; return p
for i,(n,k,f,t) in enumerate([('A',4,40,.8),('A',4,52,.75),('A',5,56,.8),('B',4,62,.6),('B',4,80,.55),('A',5,93,.6),('B',5,92,.55),('A',4,114,.5),('B',4,156,.9),('B',5,190,.8),('B',4,197.5,.75),('B',5,204,.75),('B',4,212,1.0),('B',5,234.5,1.0),('B',4,236,.9),('A',4,237,.8),('A',5,246,.8),('A',5,264,1.2),('A',4,264,1.2),('A',4,321,1.5),('A',5,322,1.4),('A',4,367,.4)]): nubes(V(f),pie(n,k,f),t,3 if t<1 else 5,semi=i,op=.5)
for i,f in enumerate(np.arange(144,180,1.6)):
    e=max(.25,1-(f-144)/38)
    for k in(4,5): nubes(V(f),pie('A',k,f)+np.array([0,.3,0]),.85*e+.2,2,int(24+20*e),.55*e+.1,semi=60+i*2+k,dire=(0,1.4*e,0),abre=.7)
    if i%2==0 and f<172: chispas(V(f),pie('A',4 if i%4 else 5,f)+np.array([.2,0,.08]),(0,.5,.8),3,'B',.16*e+.05,semi=80+i,tam=.8)
for i,f in enumerate((315,320.5,326)): q=b3(muestra('B',f)[1][0]); q[2]=0; nubes(V(f),q,(1.7,1.0,.7)[i],5,semi=200+i,op=.55)
# rayas de la patinada: quedan dibujadas en el piso
mr=mat('Raya_piso',(58,46,48))
for k in(4,5):
    fs=np.arange(143.5,183,1.5)
    for a,b in zip(fs,fs[1:]):
        p,q=pie('A',k,a),pie('A',k,b)
        if np.linalg.norm(q-p)<.02: continue
        w=.34*(1-.6*(a-143)/40); o=sin_sombra(obj('Raya',malla('Raya',[(p[0]-w,p[1],.012),(p[0]+w,p[1],.012),(q[0]+w,q[1]-.02,.012),(q[0]-w,q[1]-.02,.012)],[(0,1,2,3)],None,mr),'Efectos')); clave(o,'hide_render',{0:1.,V(b):0.})
# sombra de contacto: pega los pies al piso y dice a que altura esta cada cuerpo
def mat_sombra():
    m=bpy.data.materials.new('Sombra'); n=Nodos(m); t=n('TexImage',n('UVMap').outputs[0],image=imagen(TEX+'/punto.png'),extension='CLIP'); n.sale(n('MixShader',n.m('MULTIPLY',t.outputs[1],n.prop('op')),n('BsdfTransparent').outputs[0],n('Emission',(*lin((40,26,44)),1),1.).outputs[0]).outputs[0]); m.cycles.emission_sampling='NONE'; return m
ms=mat_sombra()
for n in 'AB':
    for k,t in((0,4.6),(4,2.5),(5,2.5),(2,1.9),(3,1.9)):
        o=sin_sombra(props(obj(f"Sombra_{ROPA[n]['nom']}_{NOM[k]}",plano('Sombra',-.5,.5,-.5,.5,0,ms),'Sombras'))); L,E,OP={}, {}, {}
        for v in range(NV):
            R,p,l=POSE[n][v]; h=max(0,float(min(p[k][1]-R[k][1,1]*l[k],p[k][1]+R[k][1,1]*l[k])) if k else p[0][1]-1.); q=b3(p[k]-(R[k][:,1]*l[k] if k else 0)); L[v]=(q[0],q[1],.014+.001*k); s=t*(1+.10*h); E[v]=(s,s,1); OP[v]=(.62 if k else .55)*math.exp(-h/(1.1 if k else 3.2))
        clave(o,'location',L,'LINEAR'); clave(o,'scale',E,'LINEAR'); clave(o,'["op"]',OP,'LINEAR')
# ───────── el piso se rompe
vc=V(301); cc=b3(muestra('B',301)[1][0]); cc[2]=0
gr=sin_sombra(props(obj('Fx_grieta',plano('Fx_grieta',-.5,.5,-.5,.5,0,mat_carta('Fx_grieta',TEX+'/grieta.png',1,1)),'Efectos'),pal=7.)); gr.location=(cc[0],cc[1],.02); clave(gr,'scale',{vc+j:(e,e,1) for j,e in((0,5.),(2,10.),(4,11.5))},'LINEAR'); clave(gr,'hide_render',{0:1.,vc:0.}); gr['bri']=-.72
gl=sin_sombra(props(obj('Fx_grieta_luz',plano('Fx_grieta_luz',-.5,.5,-.5,.5,0,mat_carta('Fx_grieta',TEX+'/grieta.png',1,1)),'Efectos'),pal=3.)); gl.location=(cc[0],cc[1],.026); gl.scale=(11.5,11.5,1); clave(gl,'["op"]',{0:0.,vc-1:0.,vc:1.,vc+10:.7,vc+48:0.},'LINEAR'); ver(gl,vc,vc+48)
g=random.Random(9)
for i in range(30): # losas que se levantan alrededor
    a=i/30*6.283*1+g.uniform(-.1,.1); r=g.uniform(2.1,2.9) if i%2 else g.uniform(3.1,4.4); s=g.uniform(.34,.72)*(1.15 if i%2 else .8); me=caja('Losa',(s,s*g.uniform(.6,1.),g.uniform(.12,.22)),(0,0,0),[mat('Losa',(150,132,128),(),3.)],bis=.03); o=obj('Losa',me,'Escenario'); z=g.uniform(.02,.22)*s*2; p=(cc[0]+math.cos(a)*r,cc[1]+math.sin(a)*r)
    ti=g.uniform(16,42); R=Matrix.Rotation(a,3,'Z')@Matrix.Rotation(math.radians(-ti),3,'Y')@Matrix.Rotation(g.uniform(-.3,.3),3,'X'); o.rotation_mode='QUATERNION'; o.rotation_quaternion=R.to_quaternion(); d0=int(r*.9); clave(o,'location',{vc+d0-1:(*p,-.8),vc+d0+2:(*p,z+.28),vc+d0+6:(*p,z)},'LINEAR'); clave(o,'hide_render',{0:1.,vc+d0-1:0.})
mc=mat('Losa',(150,132,128),(),3.)
def tiro(s): # tiro con gravedad y rebotes; devuelve lugares y giros
    a=g.uniform(0,6.283); w=np.array([math.cos(a)*g.uniform(.06,.2),math.sin(a)*g.uniform(.06,.2),g.uniform(.2,.46)]); x=np.array([cc[0]+math.cos(a)*1.4,cc[1]+math.sin(a)*1.4,.1]); L,E={}, {}; ro=np.array([g.uniform(-.3,.3) for _ in range(3)]); an=np.zeros(3); re=0
    for j in range(95):
        if vc+j>=NV: break
        L[vc+j]=tuple(x); E[vc+j]=tuple(an); x=x+w; an=an+ro; w[2]-=.0135
        if x[2]<s*.6: x[2]=s*.6; w=w*np.array([.5,.5,-.32]); ro=ro*.45; re+=1
        if re>3: ro=ro*0; w=w*0
    return L,E
def estorba(L): # tapa al ganador o pasa pegado a la camara
    for v in range(vc+8,NV,3):
        x=np.array(L.get(v,L[max(L)])); o=CAM[v][0]; b=b3(POSE['A'][v][1][0]); d=b-o; t=float(np.clip((x-o)@d/(d@d),0,.97)); 
        if np.linalg.norm(x-o)<3.2 or np.linalg.norm(x-(o+d*t))<.6+1.3*t: return True
    return False
for i in range(34):
    s=g.uniform(.07,.24); L,E=tiro(s)
    for _ in range(60):
        if not estorba(L): break
        L,E=tiro(s)
    else: continue
    o=obj('Cascote',caja('Cascote',(s,s*.8,s*.7),(0,0,0),[mc],bis=.02),'Escenario'); clave(o,'location',L,'LINEAR'); clave(o,'rotation_euler',E,'LINEAR'); clave(o,'hide_render',{0:1.,vc:0.})
nubes(vc,cc,3.0,9,62,.72,301,abre=1.25); nubes(vc+3,cc,1.9,6,80,.6,302,abre=2.0); chispas(vc,cc+np.array([0,0,.4]),(0,0,1),22,'A',.42,301,dur=(24,46)); agujas(vc,cc+np.array([0,0,.2]),(0,0,1),4.2,'A',18,9,77)
for r0,al,d0 in((1.6,.34,0),(1.2,.2,3)): # onda baja que corre por el piso
    a=np.linspace(0,2*math.pi,64,endpoint=False); VV=[(math.cos(x)*(1+.10*s),math.sin(x)*(1+.10*s),s) for s in(0,1) for x in a]; o=sin_sombra(props(obj('Fx_onda',malla('Fx_onda',VV,[(i,(i+1)%64,64+(i+1)%64,64+i) for i in range(64)],None,luzc('Luz_onda',(255,232,214),.8)),'Efectos'))); o.location=(cc[0],cc[1],.03); D=20
    clave(o,'scale',{vc+d0+j:((r0+9*(1-math.exp(-j/6))),(r0+9*(1-math.exp(-j/6))),al*(1-j/D)+.01) for j in range(D+1)},'LINEAR'); clave(o,'["op"]',{vc+d0:.5,vc+d0+6:.3,vc+d0+D:0.},'LINEAR'); ver(o,vc+d0,vc+d0+D-1)
# ───────── escenario: patio de piedra al atardecer
def piso():
    m=bpy.data.materials.new('Patio'); n=Nodos(m); p=n('NewGeometry').outputs[0]; s=n('SeparateXYZ',p); x,y=s.outputs[0],s.outputs[1]; Lx,Ly=3.2,4.8; fy=n.m('FLOOR',n.m('DIVIDE',x,Lx)); yy=n.m('ADD',n.m('DIVIDE',y,Ly),n.m('MULTIPLY',n.m('MODULO',n.m('ABSOLUTE',fy),2.),.5)); xx=n.m('DIVIDE',x,Lx); bo=lambda v,L_,g_: n.m('GREATER_THAN',n.m('ABSOLUTE',n.m('SUBTRACT',n.m('FRACT',v),.5)),.5-g_/L_); ju=n.m('MAXIMUM',bo(xx,Lx,.045),bo(yy,Ly,.045)); az=n('TexWhiteNoise',n('CombineXYZ',fy,n.m('FLOOR',yy)).outputs[0]).outputs[0]; r1=tex_ruido(n,x,y,.55); r2=tex_ruido(n,x,y,2.6)
    k=n.m('MULTIPLY',n.m('SUBTRACT',1.,n.m('MULTIPLY',ju,.52)),n.m('ADD',.60,n.m('ADD',n.m('MULTIPLY',az,.16),n.m('ADD',n.m('MULTIPLY',r1,.42),n.m('MULTIPLY',r2,.16))))); c_=n('VectorMath',tuple(lin((176,156,150))),None,None,k,operation='SCALE').outputs[0]; n.sale(niebla(n,ilumina(n,c_),22.,60.,NIEB,.55)); m.cycles.emission_sampling='NONE'; return m
def disco(nombre,r,z,m,seg=96): o=obj(nombre,malla(nombre,[(0,0,z)]+[(r*math.cos(a),r*math.sin(a),z) for a in np.linspace(0,2*math.pi,seg,endpoint=False)],[(0,1+i,1+(i+1)%seg) for i in range(seg)],None,m),'Escenario'); return o
ENT=[disco('Patio',27,0,piso()),disco('Campo',900,-1.3,mat('Campo',(92,84,76),(16.,70.),.12))]
def junta(nombre,L,m): # muchas cajas (x y z  medio-x medio-y medio-z  giro) en una sola malla
    VV,F=[],[]
    for x,y,z,a,b,c_,*g_ in L:
        g0=math.radians(g_[0]) if g_ else 0; b0=len(VV); VV+=[(x+math.cos(g0)*i*a-math.sin(g0)*j*b,y+math.sin(g0)*i*a+math.cos(g0)*j*b,z+k*c_) for i in(-1,1) for j in(-1,1) for k in(-1,1)]; F+=[tuple(b0+q for q in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))]
    o=obj(nombre,malla(nombre,VV,F,None,m),'Escenario'); ENT.append(o); return o
pied=mat('Piedra',(138,120,120),(20.,70.),1.2); made=mat('Madera',(150,44,40),(18.,75.),.8); osc=mat('Techo',(48,40,56),(18.,75.))
junta('Cordon',[(27*math.cos(a),27*math.sin(a),-.25,.55,1.42,.5,math.degrees(a)) for a in np.linspace(0,2*math.pi,60,endpoint=False)],pied)
def portal(x,y,h,g0,e=1.): # torii
    c_,s_=math.cos(math.radians(g0)),math.sin(math.radians(g0)); q=lambda a,z,hx,hz,hy: (x-s_*a,y+c_*a,z,hy,hx,hz,g0); w=h*.42
    junta('Portal',[q(-w,h*.46,.55*e,h*.46,.55*e),q(w,h*.46,.55*e,h*.46,.55*e),q(0,h*.74,w*1.18,.36*e,.34*e),q(0,h*.84,.5*e,h*.08,.3*e),q(0,h*.94,w*1.42,.42*e,.5*e)],made); junta('Portal_techo',[q(0,h*.94+.62*e,w*1.55,.24*e,.72*e),q(-w,.3,.8*e,.45,.8*e),q(w,.3,.8*e,.45,.8*e)],osc)
portal(-31,-1.5,17,0); portal(6,58,19,90); portal(-6,-60,18,90)
FA=[(-18,-13),(-18,9),(-13,19.5),(-14,-20),(-4,23.5),(-5,-23.5),(6,23),(5,-23)]
junta('Farol_piedra',[c_ for x,y in FA for c_ in((x,y,.25,.75,.75,.25),(x,y,1.35,.3,.3,.9),(x,y,2.4,.68,.68,.16),(x,y,3.45,.98,.98,.16),(x,y,3.75,.6,.6,.16),(x,y,4.02,.2,.2,.2),(x-.42,y-.42,2.92,.1,.1,.4),(x+.42,y-.42,2.92,.1,.1,.4),(x-.42,y+.42,2.92,.1,.1,.4),(x+.42,y+.42,2.92,.1,.1,.4))],pied); junta('Farol_luz',[(x,y,2.92,.36,.36,.36) for x,y in FA],mat('Farol_luz',(255,190,104),None,None,1.6))
g=random.Random(4); TR,CO=[],[]
for i in range(120): # pinos: por dentro del campo quedan afuera del patio y nunca delante de la camara
    a=g.uniform(0,6.283); r=g.uniform(33,85); x,y=r*math.cos(a),r*math.sin(a)
    if x>3 and abs(y)<26: continue
    if abs(y+1.5)<12 and x<0 and r<60: continue
    h=g.uniform(8,17); TR.append((x,y,h*.25-1.3,.32,.32,h*.25)); CO.append((x,y,h))
junta('Troncos',TR,mat('Tronco',(70,48,50),(18.,60.))); VV,F=[],[]
for x,y,h in CO:
    for j in range(4):
        z0=h*(.24+.18*j)-1.3; z1=z0+h*.34; r=h*(.27-.05*j); b0=len(VV); of=g.uniform(0,1); VV+=[(x+r*math.cos(a+of)*g.uniform(.85,1.1),y+r*math.sin(a+of)*g.uniform(.85,1.1),z0) for a in np.linspace(0,6.283,8,endpoint=False)]+[(x,y,z1),(x,y,z0+h*.03)]; F+=[(b0+q,b0+(q+1)%8,b0+8) for q in range(8)]+[(b0+(q+1)%8,b0+q,b0+9) for q in range(8)]
ENT.append(sin_sombra(obj('Pinos',malla('Pinos',VV,F,None,mat('Pino',(46,68,76),(24.,85.),.6)),'Escenario')))
for i,(r,h,rgb) in enumerate(((190,34,(150,104,122)),(290,62,(186,128,128)),(420,104,(214,152,136)))): # tres filas de montanas, cada una mas clara
    g=np.random.default_rng(i+3); n=220; a=np.linspace(0,2*math.pi,n,endpoint=False); z=sum(g.uniform(.5,1)*np.abs(np.sin(a*k*.5+g.uniform(0,6)))/k**.75 for k in(3,5,9,17,31)); z=(z-z.min())/(z.max()-z.min()); z=h*(.25+.75*z); VV=[(r*math.cos(x),r*math.sin(x),-8) for x in a]+[(r*math.cos(x),r*math.sin(x),q) for x,q in zip(a,z)]; ENT.append(sin_sombra(obj(f'Montanas_{i}',malla('Montanas',VV,[(j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n)],None,mat(f'Montana_{i}',rgb,None,None,.9)),'Escenario')))
def mundo():
    w=bpy.data.worlds.new('Atardecer'); S.world=w; w.use_nodes=True; n=Nodos.__new__(Nodos); n.t=w.node_tree; n.t.nodes.clear(); n.y=0; g_=n('TexCoord').outputs[0]; z=n('SeparateXYZ',g_).outputs[2]; h=n('Clamp',n.m('DIVIDE',z,.75)).outputs[0]
    c_=n.rampa(h,[(0,(255,196,138)),(.10,(250,170,128)),(.28,(206,132,140)),(.55,(120,100,152)),(1,(58,66,122))]); d=Vector((-.955,.17,.245)).normalized(); dt=n('VectorMath',g_,tuple(d),operation='DOT_PRODUCT').outputs[1]; hal=n.m('POWER',n('Clamp',dt).outputs[0],26.); c_=n.mezcla(n.m('MULTIPLY',hal,.6),c_,(*lin((255,214,150)),1)); di=n('Clamp',n.m('MULTIPLY',n.m('SUBTRACT',dt,.9925),900.)).outputs[0]; c_=n.mezcla(di,c_,(*lin((255,244,214)),1))
    sg=n('SeparateXYZ',g_); nu=tex_ruido(n,n.m('MULTIPLY',n.m('ARCTAN2',sg.outputs[1],sg.outputs[0]),3/(2*math.pi)),n.m('MULTIPLY',z,2.6),6.5); nu=n('Clamp',n.m('MULTIPLY',n.m('SUBTRACT',nu,.55),5.)).outputs[0]; c_=n.mezcla(n.m('MULTIPLY',nu,.38),c_,(*lin((255,206,170)),1)); vi=n('Background',c_,1.); am=n('Background',(*lin((176,164,206)),1),.62); mx=n('MixShader',n('LightPath').outputs[0],am.outputs[0],vi.outputs[0]); n.t.links.new(mx.outputs[0],n('OutputWorld').inputs[0]); w.cycles.sampling_method='NONE'
mundo()
def sol(nombre,d,e,rgb,ang): l=bpy.data.lights.new(nombre,'SUN'); l.energy=e; l.angle=math.radians(ang); l.color=lin(rgb); o=obj(nombre,l,'Luces'); o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); return o
sol('Contraluz',(-.86,.22,.40),3.4,(255,176,112),.35)
g=random.Random(12); mp=mat('Petalo',(250,150,170),None,None,.95)  # petalos: el aire tambien se mueve
for i in range(46):
    s=g.uniform(.07,.13); me=malla('Petalo',[(-s,0,0),(0,-s*.55,s*.25),(s,0,0),(0,s*.55,s*.25)],[(0,1,2),(0,2,3)],None,mp); o=sin_sombra(obj('Petalo',me,'Escenario')); x,y,z=g.uniform(-16,5.5),g.uniform(-14,18),g.uniform(.4,9); w=np.array([g.uniform(-.01,.012),-g.uniform(.02,.05),-g.uniform(.004,.012)]); f1,f2=g.uniform(.02,.05),g.uniform(0,6); clave(o,'location',{v:(x+w[0]*v+.35*math.sin(v*f1+f2),y+w[1]*v,max(.02,z+w[2]*v+.2*math.sin(v*f1*1.7))) for v in range(0,NV,6)},'BEZIER'); clave(o,'rotation_euler',{v:(v*f1*1.3+f2,v*f1,v*f1*.7) for v in range(0,NV,12)},'LINEAR')
# ───────── camara
cd=bpy.data.cameras.new('Camara'); cam=obj('Camara',cd,'Camara'); S.camera=cam; cd.sensor_fit='VERTICAL'; cd.sensor_height=24; cd.clip_end=2000; cam.rotation_mode='QUATERNION'; L,G,E={}, {}, {}; ant=None
for v in range(NV): p,R=CAM[v]; q=Matrix(R.tolist()).to_quaternion(); q=-q if ant and ant.dot(q)<0 else q; ant=q; L[v]=tuple(p); G[v]=q; E[v]=12/math.tan(math.radians(CAMA[v][2])/2)
clave(cam,'location',L,'LINEAR'); clave(cam,'rotation_quaternion',G,'LINEAR'); clave(cd,'lens',E,'LINEAR')
# ───────── cuadros de impacto: dos veces en toda la pelea, dos cuadros cada una (nada de parpadeo)
IMP=[V(240)+1,V(240)+2,V(293)+1,V(293)+2]; K={0:0.}
for v in IMP: K[v]=1.; K.setdefault(v+1,0.) if v+1 not in IMP else None
for o in CUER['A']+CUER['B']+TELA+[CUER['Ac'],CUER['Bc']]: clave(o,'["res"]',K)
for o in list(col('Escenario').objects)+list(col('Sombras').objects)+BORD+[o for o in col('Efectos').objects if o.name.startswith(('Fx_punto','Fx_polvo','Raya'))]:
    d=o.animation_data
    if not(d and d.action and any(q.data_path=='hide_render' for q in curvas(o))): clave(o,'hide_render',{f:x for f,x in K.items()})
te=sin_sombra(props(obj('Telon_impacto',plano('Telon',-60,60,-40,40,0,mat_color('Telon',(250,244,232))),'Efectos'))); te.parent=cam; te.location=(0,0,-60); clave(te,'hide_render',{f:1.-x for f,x in K.items()})
for i,(f,nm) in enumerate(((58,'recto (bloqueado)'),(67,'gancho'),(73,'cruzado'),(93,'reves al aire'),(104,'higado'),(112,'cruzado'),(142,'patada'),(227,'pina voladora al aire'),(240,'uppercut'),(293,'hachazo'),(301,'piso'))): S.timeline_markers.new(nm,frame=V(f))
bpy.ops.file.pack_all(); out=os.path.abspath(sys.argv[1]); bpy.ops.wm.save_as_mainfile(filepath=out,compress=True); print('listo',out,round(os.path.getsize(out)/1e6,1),'MB · objetos',len(bpy.data.objects),'· cuadros',NV,'· smears',NSM)
