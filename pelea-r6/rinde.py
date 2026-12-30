"""rinde.py escena.blend carpeta parte de_cuantas ancho muestras desde hasta paso : rinde PNG sueltos y saltea lo ya hecho, asi se puede repartir y retomar."""
import sys,os,time,bpy
b,d,i,n,w,m,a,z,p=sys.argv[1:10]; i,n,w,m,a,z,p=map(int,(i,n,w,m,a,z,p)); d=os.path.abspath(d); os.makedirs(d,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(b)); s=bpy.context.scene; s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage=w,w*9//16,100; s.cycles.samples=m; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('HILOS','1')); t=time.time(); k=0
for f in list(range(a,z+1,p))[i::n]:
    q=f'{d}/{f:04d}.png'
    if os.path.exists(q) and os.path.getsize(q)>1000: continue
    s.frame_set(f); s.render.filepath=f'{d}/tmp_{f:04d}.png'; bpy.ops.render.render(write_still=True); os.replace(s.render.filepath,q); k+=1
print('parte',i,k,'cuadros',round((time.time()-t)/max(k,1),2),'s c/u')
