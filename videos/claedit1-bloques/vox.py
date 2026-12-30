# Mundo de bloques en Blender: mallas desde matrices, materiales con niebla, cielo, instancias y render
import bpy,numpy as np,math,os,sys
from mathutils import Matrix,Vector,Euler
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import tex
AQ=os.path.dirname(os.path.abspath(__file__));N=tex.N;EM={N[k]:v[3] for k,v in tex.T.items()}
D=bpy.data
def hx(s):s=s.lstrip('#');c=[int(s[i:i+2],16)/255 for i in(0,2,4)];return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in c)
def limpia():
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.world=D.worlds.new('w');return s
# --- mallas
CARAS=(((1,0,0),((1,0,0),(1,1,0),(1,1,1),(1,0,1)),1),((-1,0,0),((0,1,0),(0,0,0),(0,0,1),(0,1,1)),1),((0,1,0),((1,1,0),(0,1,0),(0,1,1),(1,1,1)),1),((0,-1,0),((0,0,0),(1,0,0),(1,0,1),(0,0,1)),1),((0,0,1),((0,0,1),(1,0,1),(1,1,1),(0,1,1)),0),((0,0,-1),((0,1,0),(1,1,0),(1,0,0),(0,0,0)),2))
UVq=np.array([(0,0),(1,0),(1,1),(0,1)],np.float32)
def quads(V):
    p=np.pad(V,1,constant_values=-1);o=[]
    for d,q,k in CARAS:
        v=np.roll(p,(-d[0],-d[1],-d[2]),(0,1,2))[1:-1,1:-1,1:-1];m=(V>=0)&(v<0);x=np.argwhere(m)
        if len(x):o.append((x[:,None]+np.array(q)[None],V[m],np.full(len(x),k),np.full(len(x),{0:0,1:1,2:1,3:0}.get(0,0))))
    return np.concatenate([a[0] for a in o]).astype(np.float32),np.concatenate([a[1] for a in o]),np.concatenate([a[2] for a in o])
def malla(nom,co):
    n=len(co);m=D.meshes.new(nom);m.vertices.add(n*4);m.vertices.foreach_set('co',co.reshape(-1).astype(np.float32));m.loops.add(n*4);m.loops.foreach_set('vertex_index',np.arange(n*4,dtype=np.int32));m.polygons.add(n);m.polygons.foreach_set('loop_start',np.arange(0,n*4,4,dtype=np.int32));m.update(calc_edges=True);return m
def bloques(nom,V,org=(0,0,0),sin_piso=True,s=1.):
    co,b,k=quads(V)
    if sin_piso:q=~((k==2)&(co[:,:,2].max(1)==0));co,b,k=co[q],b[q],k[q]
    m=malla(nom,co*s+np.array(org,np.float32));i=b*3+k;C,F=16,8;r=i//C;c=i%C
    e=.02;u=UVq[None]*(1-2*e)+e;uv=np.stack([(c[:,None]+u[...,0])/C,1-(r[:,None]+1-u[...,1])/F],-1)
    l=m.uv_layers.new(name='uv');l.data.foreach_set('uv',uv.reshape(-1).astype(np.float32));m.materials.append(mat_atlas());return m
def micro(nom,A,pal,u=.0625,cen=(0,0,0),em=(),bri={}):  # A: matriz de letras→índices; pal: lista de colores
    co,b,k=quads(A);m=malla(nom,(co-np.array(cen,np.float32))*u);c=np.array([hx(p)+(1,) for p in pal],np.float32)[b]
    a=m.color_attributes.new('col','FLOAT_COLOR','CORNER');a.data.foreach_set('color',np.repeat(c,4,0).reshape(-1))
    if em:
        w=np.zeros(len(b),np.float32)
        for i,v in dict(em).items():w[b==i]=v
        z=m.attributes.new('em','FLOAT','FACE');z.data.foreach_set('value',w)
    m.materials.append(mat_micro());return m
def ob(nom,m=None,pa=None,loc=(0,0,0),rot=(0,0,0),esc=1,col=None):
    o=D.objects.new(nom,m);(col or bpy.context.scene.collection).objects.link(o);o.parent=pa;o.location=loc;o.rotation_euler=rot;o.scale=(esc,)*3 if np.isscalar(esc) else esc;return o
# --- materiales (la niebla vive en un grupo con valores que se animan)
def niebla():
    g=D.node_groups.get('niebla')
    if g:return g
    g=D.node_groups.new('niebla','ShaderNodeTree');I=g.interface;I.new_socket('S',in_out='INPUT',socket_type='NodeSocketShader');I.new_socket('S',in_out='OUTPUT',socket_type='NodeSocketShader')
    n=g.nodes;l=g.links;a=n.new('NodeGroupInput');z=n.new('NodeGroupOutput');cd=n.new('ShaderNodeCameraData');mr=n.new('ShaderNodeMapRange');mr.name='mr';mr.interpolation_type='SMOOTHSTEP';mr.inputs['From Min'].default_value=20;mr.inputs['From Max'].default_value=120;mr.inputs['To Max'].default_value=.9
    lp=n.new('ShaderNodeLightPath');mu=n.new('ShaderNodeMath');mu.operation='MULTIPLY';e=n.new('ShaderNodeEmission');e.name='e';mx=n.new('ShaderNodeMixShader')
    l.new(cd.outputs['View Distance'],mr.inputs['Value']);l.new(mr.outputs[0],mu.inputs[0]);l.new(lp.outputs['Is Camera Ray'],mu.inputs[1]);l.new(mu.outputs[0],mx.inputs[0]);l.new(a.outputs[0],mx.inputs[1]);l.new(e.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],z.inputs[0]);return g
def pon_niebla(c,a=20,b=120,mx=.9,f=1):
    n=niebla().nodes;n['mr'].inputs['From Min'].default_value=a;n['mr'].inputs['From Max'].default_value=b;n['mr'].inputs['To Max'].default_value=mx;n['e'].inputs[0].default_value=(*hx(c),1) if isinstance(c,str) else(*c,1);n['e'].inputs[1].default_value=f
def _mat(nom):
    m=D.materials.new(nom);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');g=t.nodes.new('ShaderNodeGroup');g.node_tree=niebla();t.links.new(g.outputs[0],o.inputs[0]);p=t.nodes.new('ShaderNodeBsdfPrincipled');t.links.new(p.outputs[0],g.inputs[0]);p.inputs['Roughness'].default_value=.8;p.inputs['Specular IOR Level'].default_value=.25;return m,t,p
def mat_atlas():
    if D.materials.get('atlas'):return D.materials['atlas']
    m,t,p=_mat('atlas');i=t.nodes.new('ShaderNodeTexImage');i.image=D.images.load(AQ+'/tex/atlas.png');i.interpolation='Closest';t.links.new(i.outputs[0],p.inputs['Base Color'])
    j=t.nodes.new('ShaderNodeTexImage');j.image=D.images.load(AQ+'/tex/atlas_e.png');j.interpolation='Closest';t.links.new(j.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=4;p.name='p';return m
def mat_micro():
    if D.materials.get('micro'):return D.materials['micro']
    m,t,p=_mat('micro');a=t.nodes.new('ShaderNodeAttribute');a.attribute_name='col';e=t.nodes.new('ShaderNodeAttribute');e.attribute_name='em';oi=t.nodes.new('ShaderNodeObjectInfo');mu=t.nodes.new('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1
    t.links.new(a.outputs['Color'],mu.inputs[6]);t.links.new(oi.outputs['Color'],mu.inputs[7]);t.links.new(mu.outputs[2],p.inputs['Base Color']);t.links.new(mu.outputs[2],p.inputs['Emission Color']);t.links.new(e.outputs['Fac'],p.inputs['Emission Strength']);p.inputs['Roughness'].default_value=.7;return m
def mat_color(nom,c,em=0,rug=.8,fog=True,metal=0):
    if D.materials.get(nom):return D.materials[nom]
    m,t,p=_mat(nom);p.inputs['Base Color'].default_value=(*hx(c),1);p.inputs['Roughness'].default_value=rug;p.inputs['Metallic'].default_value=metal
    if em:p.inputs['Emission Color'].default_value=(*hx(c),1);p.inputs['Emission Strength'].default_value=em;p.name='p'
    if not fog:t.links.new(p.outputs[0],t.nodes['Material Output'].inputs[0])
    return m
def mat_brillo(nom,f=.8):  # el mismo atlas, con luz propia pareja
    if D.materials.get(nom):return D.materials[nom]
    m,t,p=_mat(nom);i=t.nodes.new('ShaderNodeTexImage');i.image=mat_atlas().node_tree.nodes['Image Texture'].image;i.interpolation='Closest';t.links.new(i.outputs[0],p.inputs['Base Color']);t.links.new(i.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=f;p.name='p';return m
def mat_aurora():
    m=D.materials.new('aur');m.use_nodes=True;t=m.node_tree;t.nodes.clear();n=t.nodes;o=n.new('ShaderNodeOutputMaterial');g=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');e=n.new('ShaderNodeEmission');tr=n.new('ShaderNodeBsdfTransparent');mx=n.new('ShaderNodeMixShader');q=n.new('ShaderNodeMath');q.operation='SUBTRACT';q.inputs[0].default_value=1;w=n.new('ShaderNodeMath');w.operation='POWER';w.inputs[1].default_value=1.7;u=n.new('ShaderNodeMath');u.operation='MULTIPLY';u.inputs[1].default_value=.62
    c=r.color_ramp.elements;c[0].color=(*hx('#5ff0c0'),1);c[1].color=(*hx('#a86bff'),1);c[1].position=.75;L=t.links;L.new(g.outputs['Generated'],s.inputs[0]);L.new(s.outputs[2],r.inputs[0]);L.new(r.outputs[0],e.inputs[0]);e.inputs[1].default_value=1.5;L.new(s.outputs[2],q.inputs[1]);L.new(q.outputs[0],w.inputs[0]);L.new(w.outputs[0],u.inputs[0]);L.new(u.outputs[0],mx.inputs[0]);L.new(tr.outputs[0],mx.inputs[1]);L.new(e.outputs[0],mx.inputs[2]);L.new(mx.outputs[0],o.inputs[0]);return m
def mat_agua(c='#3f7fc0',rug=.12,onda=.12,esc=.55):
    m,t,p=_mat('agua');p.inputs['Base Color'].default_value=(*hx(c),1);p.inputs['Roughness'].default_value=rug;p.inputs['Specular IOR Level'].default_value=.7;p.name='p'
    g=t.nodes.new('ShaderNodeNewGeometry');v=t.nodes.new('ShaderNodeTexNoise');v.name='n';v.noise_dimensions='4D';v.inputs['Scale'].default_value=esc;sx=t.nodes.new('ShaderNodeVectorMath');sx.operation='SNAP';sx.inputs[1].default_value=(.5,.5,.5);b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=onda;b.inputs['Distance'].default_value=.6
    t.links.new(g.outputs['Position'],sx.inputs[0]);t.links.new(sx.outputs[0],v.inputs['Vector']);t.links.new(v.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],p.inputs['Normal']);return m
# --- cielo: tres colores por altura; lo que ilumina puede ser más fuerte que lo que se ve
def cielo(c0,c1,c2,luz=1.,ver=1.,m=.5,piso=None):
    w=bpy.context.scene.world;w.use_nodes=True;t=w.node_tree;t.nodes.clear();n=t.nodes;l=t.links;o=n.new('ShaderNodeOutputWorld');b=n.new('ShaderNodeBackground');b.name='b';l.new(b.outputs[0],o.inputs[0]);g=n.new('ShaderNodeTexCoord');s=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');r.name='r';l.new(g.outputs['Generated'],s.inputs[0]);l.new(s.outputs[2],r.inputs[0]);l.new(r.outputs[0],b.inputs[0])
    e=r.color_ramp.elements;e[0].position=0;e[1].position=1;x=e.new(m*.5);y=e.new(m)
    lp=n.new('ShaderNodeLightPath');mx=n.new('ShaderNodeMix');mx.name='mx';l.new(lp.outputs['Is Camera Ray'],mx.inputs[0]);l.new(mx.outputs[0],b.inputs[1]);pon_cielo(c0,c1,c2,luz,ver)
def pon_cielo(c0,c1,c2,luz=1.,ver=1.):
    n=bpy.context.scene.world.node_tree.nodes;e=n['r'].color_ramp.elements;f=lambda c:(*hx(c),1) if isinstance(c,str) else(*c,1)
    e[0].color=f(c0);e[1].color=f(c1);e[2].color=f(c2);e[3].color=f(c2);n['mx'].inputs[2].default_value=luz;n['mx'].inputs[3].default_value=ver
def sol(rot,f=4,c='#ffe2b0',ang=2.):
    l=D.lights.new('sol','SUN');l.energy=f;l.color=hx(c);l.angle=math.radians(ang);o=ob('sol',l);o.rotation_euler=[math.radians(a) for a in rot];return o
def punto(loc,f,c,r=.3,pa=None):
    l=D.lights.new('p','POINT');l.energy=f;l.color=hx(c);l.shadow_soft_size=r;return ob('p',l,pa,loc)
def camara(lente=35):
    c=D.cameras.new('c');c.lens=lente;c.sensor_fit='VERTICAL';c.sensor_height=36;c.clip_end=2000;c.clip_start=.05;o=ob('cam',c);bpy.context.scene.camera=o;return o
def mira(o,p,q,giro=0):
    p,q=Vector(p),Vector(q);r=(q-p).to_track_quat('-Z','Y').to_matrix().to_4x4();o.matrix_world=Matrix.Translation(p)@r@Matrix.Rotation(math.radians(giro),4,'Z')
# --- ruido suave para terrenos
def rv(x,y,s):return np.modf(np.abs(np.sin(x*127.1+y*311.7+s*74.7)*43758.5453))[0]
def rs(x,y,s=0):
    i,j=np.floor(x),np.floor(y);u,v=x-i,y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (rv(i,j,s)*(1-u)+rv(i+1,j,s)*u)*(1-v)+(rv(i,j+1,s)*(1-u)+rv(i+1,j+1,s)*u)*v
def fbm(x,y,s=0,o=4):return sum(rs(x*2**k,y*2**k,s+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
def terreno(H,arr,tie,hondo=4,alt=None):  # H: alturas enteras; arr: tipo de la tapa (matriz o nombre)
    H=H.astype(int);z=alt or H.max()+1;V=np.full((*H.shape,z),-1,np.int16);k=np.arange(z)[None,None];A=np.full(H.shape,N[arr]) if isinstance(arr,str) else arr
    V[(k<H[...,None])&(k>=H[...,None]-hondo)]=N[tie];x,y=np.mgrid[:H.shape[0],:H.shape[1]];ok=H>0;V[x[ok],y[ok],H[ok]-1]=A[ok];return V
# --- render
def prepara(w=1080,h=1920,m=12,hilos=2,blur=False):
    s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=m;c.use_adaptive_sampling=False;c.max_bounces=4;c.diffuse_bounces=2;c.glossy_bounces=2;c.transmission_bounces=2;c.transparent_max_bounces=6;c.caustics_reflective=False;c.caustics_refractive=False;c.use_light_tree=False;c.sample_clamp_indirect=4
    c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.denoising_input_passes='RGB_ALBEDO_NORMAL';c.denoising_prefilter='FAST';c.denoising_quality='BALANCED';c.pixel_filter_type='BLACKMAN_HARRIS';c.filter_width=1.3
    r=s.render;r.resolution_x=w;r.resolution_y=h;r.resolution_percentage=100;r.threads_mode='FIXED';r.threads=hilos;r.use_persistent_data=True;r.use_motion_blur=blur;r.motion_blur_shutter=.5;r.image_settings.file_format='JPEG';r.image_settings.quality=96
    s.view_settings.view_transform='Khronos PBR Neutral';s.render.film_transparent=False;return s
def tira(ruta):
    s=bpy.context.scene;s.render.filepath=ruta;so=os.dup(1);dn=os.open(os.devnull,1);os.dup2(dn,1)
    try:bpy.ops.render.render(write_still=True)
    finally:os.dup2(so,1);os.close(so);os.close(dn)
