"""yegua_ve.py salida pose,yaw,pitch,dist[,cx,cy,cz] … : mira la yegua en una pose de los aires (Cycles, pocas muestras)"""
import bpy,json,numpy as np,sys,math
from mathutils import Matrix,Vector
S=json.load(open('o21/yegua_h.json')); Z=np.load('o21/yegua.npz'); sc=bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
RU=dict(pelo=.55,crin=.6,tela=.95,cuero=.5,metal=.25,ojo=.05); MA={}
for k,r in RU.items():
    m=bpy.data.materials.new(k); m.use_nodes=True; n=m.node_tree; b=n.nodes['Principled BSDF']; a=n.nodes.new('ShaderNodeVertexColor'); a.layer_name='c'; n.links.new(a.outputs[0],b.inputs['Base Color']); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=.8 if k=='metal' else 0; MA[k]=m
def MI(v): x=Vector((0,1,0)).cross(v).normalized(); y=v.cross(x); return Matrix([[x[0],y[0],v[0],0],[x[1],y[1],v[1],0],[x[2],y[2],v[2],0],[0,0,0,1]])
OB=[]
for i in range(int(Z['n'])):
    v,f,n,c=(Z[f'{i}_{k}'] for k in 'vfnc'); me=bpy.data.meshes.new('m'); me.from_pydata(v.tolist(),[],f.tolist()); at=me.color_attributes.new('c','FLOAT_COLOR','POINT'); l=(np.clip(c,0,255)/255)**2.2; at.data.foreach_set('color',np.c_[l,np.ones(len(l))].ravel().astype('f4')); me.shade_smooth(); me.normals_split_custom_set_from_vertices(n.tolist()); o=bpy.data.objects.new('m',me); me.materials.append(MA[str(Z[f'{i}_m'])]); bpy.context.collection.objects.link(o); OB.append((o,int(Z[f'{i}_b'])))
pl=bpy.data.meshes.new('s'); pl.from_pydata([(-60,0,-60),(60,0,-60),(60,0,60),(-60,0,60)],[],[(0,3,2,1)]); po=bpy.data.objects.new('s',pl); bpy.context.collection.objects.link(po); g=bpy.data.materials.new('g'); g.use_nodes=True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.42,.40,.36,1); pl.materials.append(g)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.68,.9,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
s=bpy.data.lights.new('l','SUN'); s.energy=3.2; s.angle=.05; so=bpy.data.objects.new('l',s); so.matrix_world=Vector((.5,.9,-.55)).to_track_quat('Z','Y').to_matrix().to_4x4(); bpy.context.collection.objects.link(so)
ca=bpy.data.cameras.new('c'); ca.lens=50; co=bpy.data.objects.new('c',ca); bpy.context.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=14; sc.cycles.use_denoising=False; sc.cycles.max_bounces=2; sc.render.resolution_x,sc.render.resolution_y=560,420; sc.view_settings.view_transform='Standard'
from PIL import Image
I=[]
for j,a in enumerate(sys.argv[2:]):
    q=a.split(','); H=np.array(S[q[0]]); y,p,d=map(float,q[1:4]); c=Vector([float(x) for x in q[4:7]] if len(q)>6 else (0,3.2,-.4))
    for o,b in OB: r=H[b-1]; o.matrix_world=Matrix([[*r[3:6],r[0]],[*r[6:9],r[1]],[*r[9:12],r[2]],[0,0,0,1]])
    v=Vector((math.sin(math.radians(y))*math.cos(math.radians(p)),math.sin(math.radians(p)),-math.cos(math.radians(y))*math.cos(math.radians(p)))); co.matrix_world=Matrix.Translation(c+v*d)@MI(v)
    sc.render.filepath=f'/tmp/claude-0/s/948791003206/scratchpad/o21/h_yegua/v{j}.png'; bpy.ops.render.render(write_still=True); I.append(Image.open(sc.render.filepath).convert('RGB'))
W=min(3,len(I)); T=Image.new('RGB',(W*560,-(-len(I)//W)*420))
for j,x in enumerate(I): T.paste(x,(j%W*560,j//W*420))
T.save(sys.argv[1],quality=90)
