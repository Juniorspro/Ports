# tl.py ESCENA carpeta ancho alto muestras a:b[:paso] → capa de palabras (PNG con transparencia y sombra sobre el mundo)
import sys,time,os,importlib;AQ=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,AQ);os.chdir(AQ)
from letras3d import *
E,out,w,h,m,fs=sys.argv[1:7];mod=importlib.import_module({'A':'esc1','B':'esc2','C':'esc3','D':'esc4'}[E[0]]);os.makedirs(out,exist_ok=True)
SO={'C1','C4'}  # escenas donde las palabras apoyan sombra en el piso; en el resto alcanza con que el mundo las tape
FU={'c','q','n','p','o','es','ez','h','hc','gt','ry','f','a','ar','s0','s1'}  # lo chico o lejano no tapa ni recibe sombra: afuera, va mucho más rápido
L=[int(x) for x in fs.split(',')] if ',' in fs or ':' not in fs else list(range(*[int(x) for x in fs.split(':')]))
limpia();t1=time.time();up=getattr(mod,E)();cam=type('C',(),{'o':bpy.context.scene.camera})();P3=palabras(E,up,cam);L=[f for f in L if not os.path.exists(f'{out}/{f:05d}.png') and any(p.t0-.03<=f/FPS<=p.t1+.03 for p in P3)]
if L:
    s=prepara(int(w),int(h),int(m),1,True);r=s.render;r.film_transparent=True;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='8';r.image_settings.compression=30;c=s.cycles;c.max_bounces=2;c.diffuse_bounces=1;c.glossy_bounces=1;c.transparent_max_bounces=3
    for o in D.objects:
        if o.type=='MESH' and not o.get('tx'):
            if E in SO:o.is_shadow_catcher=True
            else:o.is_holdout=True
            if o.name.split('.')[0] in FU or(E=='D2' and o.name[:2]=='pi'):o.hide_render=True
    def fr(sc,dg=None):
        t=sc.frame_current_final/FPS;up(t);C=s.camera.matrix_world.copy()
        for p in P3:p(t,C)
    def caja_(f):  # rectángulo de pantalla con todas las letras, en tres momentos del obturador
        X=[];Y=[];r_=int(w)/int(h)
        for d in(-.25,0,.25):
            t=(f+d)/FPS;up(t);C=s.camera.matrix_world.copy();I=C.inverted();k=s.camera.data.lens/18
            for p in P3:
                p(t,C)
                for o,_,_ in p.L:
                    if o.hide_render or o.scale.x<.002:continue
                    M=I@p.piv.matrix_basis@o.matrix_basis
                    for b in o.bound_box:
                        v=M@Vector(b)
                        if v.z>-.12:return 0,1,0,1
                        X.append(.5+.5*v.x/-v.z*k/r_);Y.append(.5+.5*v.y/-v.z*k)
        if not X:return None
        m=.02;ab=.30 if E in SO else m;q=(max(0,min(X)-m*2),min(1,max(X)+m*2),max(0,min(Y)-ab),min(1,max(Y)+m));return q if q[1]-q[0]>.01 and q[3]-q[2]>.01 else None
    bpy.app.handlers.frame_change_pre.append(fr);t2=time.time();r.use_border=True;r.use_crop_to_border=False
    for f in L:
        o=f'{out}/{f:05d}.png';q=caja_(f)
        if not q:open(f'{out}/{f:05d}.vacio','w').close();continue
        r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=q;s.frame_set(f);tira(o+'.p.png');os.replace(o+'.p.png',o)
    print(E,len(L),'arma',round(t2-t1,1),'s/cuadro',round((time.time()-t2)/len(L),2),flush=True)
else:print(E,'nada')
