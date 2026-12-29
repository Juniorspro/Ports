"""Rezo posado en Blender -> cache de vertices por cuadro para three.js.  python cache.py SALIDA accion[,accion] [--n maxcuadros]"""
import sys, math, json, time, numpy as np
S='/tmp/claude-0/s/229433349297/scratchpad/pool'
sys.path[:0]=[S+'/zip/kit/scripts/voice_room_pool/3d','/home/user/Ports/videos/voice_room/3d','/tmp/claude-0/s/229433349297/scratchpad/premios/rezo']
import bpy
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
import rezo
V=lambda *a:Vector(a)
lerp=lambda a,b,x:a+(b-a)*x
def mano_r(sg,mu,dedos,palma,polo): return {'muneca':V(*mu),'R':rezo._marco(dedos,palma,sg),'polo':V(*polo)}
def pose_rezo(d,cab=(0,0,0),torso=(0,0,0),baja=0.,estira=0.,I=None,D=None,cI=34,cD=34,ojos=1.,mal=0.,ceja=0.,sonrisa=0.,boca=0.,torcida=0.,mira=0.,cola=0.,t=0.,salto=0.,aplasta=1.,lado=0.,ladeo=0.,ojo2=None):
    q=rezo._pose(); rezo._reparte(q,('cuello','cabeza'),cab,(.42,.58)); rezo._reparte(q,('col1','col2','col3'),torso,(.3,.35,.35)); q['mueve']['cabeza']=(0,0,estira); q['mueve']['pelvis']=(lado,0,baja); a=1/math.sqrt(aplasta)
    q['maestro']=Matrix.Translation((0,-rezo._ATRAS,salto))@Matrix.Rotation(ladeo,4,'Y')@Matrix.Diagonal((a,a,aplasta,1))@Matrix.Translation((0,rezo._ATRAS,0))
    L=rezo._LIBRE; esp={'muneca':V(-L['muneca'].x,L['muneca'].y,L['muneca'].z),'R':rezo._marco((.05,-.62,-.70),(.92,.10,-.10),-1),'polo':V(-1,.7,-.2)}
    q['ikI'],q['ikD']=I or L,D or esp; q['cierraI'],q['cierraD']=cI,cD; q['pulgarI']=q['pulgarD']=12; q['giro']['mandibula']=(30*boca,0,0)
    rezo._cola(q,[(2,-30),(8,-20),(13,-8),(18,4),(16,14)],lambda i:(5*math.sin(t*4-i*.5),12*math.sin(t*5-i*.45)+cola)); c=q['cara']; c['sonrisa'],c['labio'],c['torcida']=sonrisa,.6*boca,torcida
    for e,o in ((c['ojoD'],ojos),(c['ojoI'],ojos if ojo2 is None else ojo2)):
        arr=lerp(-22,130-84*mal,o); e.update(parp=arr,bajo=lerp(-24,-130+40*mal,o),adelante=.022+.075*mira,grande=1+.05*(1-mal),ceja=.006-.012*mal+.030*ceja,arco=.012+.012*ceja,ceja_giro=-.016*mal)
    rezo._pon(d,q); return q
import actos
sal=sys.argv[1]; nom=sys.argv[2].split(','); mx=int(sys.argv[sys.argv.index('--n')+1]) if '--n' in sys.argv else 10**6
t0=time.time(); d=rezo.crea(S+'/rz/assets/rezo-g1.glb',taco=False); print('crea',round(time.time()-t0,1))
r=d['raiz']; obs=[o for o in r.children_recursive if o.type=='MESH' and not o.hide_render]
def color(m):
    try:
        b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); return [*b.inputs['Base Color'].default_value][:3]+[b.inputs['Roughness'].default_value]
    except Exception: return [.8,.8,.8,.5]
def junta(base=False):
    dg=bpy.context.evaluated_depsgraph_get(); P=[]; F=[]; M=[]; C=[]; mats=[]; k=0
    for o in obs:
        e=o.evaluated_get(dg); me=e.to_mesh(); n=len(me.vertices); p=np.empty(n*3,np.float32); me.vertices.foreach_get('co',p); p=p.reshape(-1,3); W=np.array(e.matrix_world); P.append(p@W[:3,:3].T+W[:3,3])
        if base:
            me.calc_loop_triangles(); f=np.empty(len(me.loop_triangles)*3,np.int32); me.loop_triangles.foreach_get('vertices',f); mi=np.empty(len(me.loop_triangles),np.int32); me.loop_triangles.foreach_get('material_index',mi)
            F.append(f.reshape(-1,3)+k); M.append(mi+len(mats)); a=me.attributes.get('piel'); c=np.ones((n,3),np.float32)
            if a:
                x=np.empty(n*4,np.float32); a.data.foreach_get('color',x); c=x.reshape(-1,4)[:,:3]
            C.append(c); mats+=[dict(o=o.name,m=s.material.name if s.material else '',c=color(s.material) if s.material else [.8,.8,.8,.5],piel=bool(a) and i==0) for i,s in enumerate(o.material_slots)] or [dict(o=o.name,m='',c=[.8,.8,.8,.5],piel=False)]
        k+=n; e.to_mesh_clear()
    return (np.concatenate(P),)+((np.concatenate(F),np.concatenate(M),np.concatenate(C),mats) if base else ())
for a in nom:
    fn,dur=actos.A[a]; N=min(mx,round(dur*30)); R=[]; H=[]; t0=time.time()
    for i in range(N):
        t=i/30; ex=fn(lambda **k:pose_rezo(d,**k),t,mano_r) or {}; bpy.context.view_layer.update()
        if i==0 and a==nom[0]:
            P,F,M,C,mats=junta(True); o=np.argsort(M,kind='stable'); F,M=F[o],M[o]; g=[[int(x),int((M==x).argmax()),int((M==x).sum())] for x in np.unique(M)]
            F.astype(np.uint32).tofile(sal+'/base.idx'); np.clip(C*255,0,255).astype(np.uint8).tofile(sal+'/base.col'); json.dump(dict(nv=len(P),nf=len(F),grupos=g,mats=mats),open(sal+'/base.json','w')); print('verts',len(P),'caras',len(F),[m['m'] for m in mats])
        else: P,=junta()
        R.append(np.clip(np.round(P*10000),-32767,32767).astype(np.int16))
        # marcos utiles: cabeza y manos (blender world, columna mayor)
        ar=d.get('arma') or next(o for o in r.children_recursive if o.type=='ARMATURE'); H.append({b:[round(v,5) for col in (ar.matrix_world@ar.pose.bones[b].matrix).transposed() for v in col] for b in ('cabeza','mano.D','mano.I','col3')})
    np.stack(R).tofile(f'{sal}/{a}.pos'); json.dump(dict(n=N,huesos=H),open(f'{sal}/{a}.json','w')); print(a,N,'cuadros',round((time.time()-t0)/max(1,N),3),'s/c')
