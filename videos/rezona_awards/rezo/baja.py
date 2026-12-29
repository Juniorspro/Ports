import bpy, numpy as np, json, sys
bpy.ops.wm.read_factory_settings(use_empty=True); d='rezo/'; j=json.load(open(d+'base.json')); P=np.fromfile(d+'estatua.pos',np.int16).reshape(-1,3)/10000.; F=np.fromfile(d+'base.idx',np.uint32).reshape(-1,3).astype(int)
g={m:(a,n) for m,a,n in j['grupos']}; idx=np.zeros(len(F),int)
for m,(a,n) in g.items(): idx[a:a+n]=1 if j['mats'][m]['m']=='rezo_ojo' else 0
keep=np.ones(len(F),bool)
for m,(a,n) in g.items():
    if j['mats'][m]['m'] in('rezo_brillo',): keep[a:a+n]=False
F,idx=F[keep],idx[keep]; me=bpy.data.meshes.new('e'); me.from_pydata(P.tolist(),[],F.tolist()); me.polygons.foreach_set('material_index',idx); me.materials.append(bpy.data.materials.new('a')); me.materials.append(bpy.data.materials.new('b'))
o=bpy.data.objects.new('e',me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=.14; e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=e.to_mesh(); q.calc_loop_triangles(); f=np.array([t.vertices[:] for t in q.loop_triangles]); mi=np.array([t.material_index for t in q.loop_triangles]); v=np.array([x.co[:] for x in q.vertices]); r=np.argsort(mi,kind='stable'); f,mi=f[r],mi[r]
json.dump(dict(p=[round(float(x),4) for y in np.c_[v[:,0],v[:,2],-v[:,1]] for x in y],i=f.ravel().tolist(),n0=int((mi==0).sum())),open(d+'estatua_lo.json','w')); print('lo',len(v),len(f))
