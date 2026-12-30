import sys;sys.path.insert(0,'.')
import importlib,math,traceback
from comun import *
for a in sys.argv[1:]:
    e,i,j=a.split(':');limpia();up=getattr(importlib.import_module({'A':'esc1','B':'esc2','C':'esc3','D':'esc4'}[e[0]]),e)();c=bpy.context.scene.camera;mal=[];ant=None;sal=[]
    for f in range(int(i),int(j)):
        for d in(-.25,0,.25):
            try:up((f+d)/24)
            except Exception as x:mal.append((f+d,repr(x)[:80]))
        p=tuple(c.location)
        if any(isinstance(v,complex) or math.isnan(v) for v in p):mal.append((f,'nan'))
    print(e,'errores',len(mal),mal[:3],flush=True)
