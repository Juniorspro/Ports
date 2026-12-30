# uso: tira.py ESCENA carpeta ancho alto muestras hilos cuadros(a:b[:paso] o lista) [--hoja]
import sys,time,os,importlib;AQ=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQ);os.chdir(AQ)
from comun import *
E,out,w,h,m,hi,fs=sys.argv[1:8];MOD={'A':'esc1','B':'esc2','C':'esc3','D':'esc4'}[E[0]];mod=importlib.import_module(MOD)
L=[int(x) for x in fs.split(',')] if ',' in fs or ':' not in fs else list(range(*[int(x) for x in fs.split(':')]));os.makedirs(out,exist_ok=True)
L=[f for f in L if not os.path.exists(f'{out}/{f:05d}.jpg')]
if L:
    limpia();t0=time.time();up=getattr(mod,E)();s=prepara(int(w),int(h),int(m),int(hi),True)
    def fr(sc,dg=None):up(sc.frame_current_final/FPS)
    bpy.app.handlers.frame_change_pre.append(fr);t1=time.time()
    for f in L:
        o=f'{out}/{f:05d}.jpg'
        s.frame_set(f);tira(o+'.p.jpg');os.replace(o+'.p.jpg',o)
    print(E,len(L),'arma',round(t1-t0,1),'s/cuadro',round((time.time()-t1)/len(L),2),flush=True)
