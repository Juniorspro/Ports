# recorte con BiRefNet + filtro guiado + limpieza del color del borde → rec/nombre.png
import sys,time,numpy as np,cv2,onnxruntime as ort,glob
o=ort.SessionOptions();o.intra_op_num_threads=4;o.enable_mem_pattern=False;s=ort.InferenceSession('mod/biref.onnx',o,providers=['CPUExecutionProvider'])
def gf(I,p,r,e):
    b=lambda x:cv2.blur(x,(2*r+1,2*r+1));mi,mp=b(I),b(p);a=(b(I*p)-mi*mp)/(b(I*I)-mi*mi+e);return b(a)*I+b(mp-a*mi)
def borde(im,a):
    # color de adentro empujado hacia afuera, para que no quede halo del fondo
    n=(a>.96).astype(np.float32);c=im*n[...,None];w=n.copy();out=c.copy();W=w.copy()
    for k in(3,7,15,31,61):
        cc=cv2.blur(c,(k,k));ww=cv2.blur(w,(k,k));m=(W<.5)&(ww>.02);out[m]=cc[m]/ww[m][:,None];W[m]=1
    return np.where((a>.96)[...,None],im,out)
for n in sys.argv[1:]:
    t=time.time();f=glob.glob(f'orig/{n}.*')[0];im=cv2.imread(f)[...,:3].astype(np.float32)/255;h,w=im.shape[:2];k=min(1,2200/max(h,w))
    if k<1:im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);h,w=im.shape[:2]
    x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1];x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
    y=s.run(None,{s.get_inputs()[0].name:x})[-1][0,0];y=1/(1+np.exp(-y));y=cv2.resize(y.astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)
    g=im.mean(2);r=max(3,int(max(h,w)/1024*2.2));a=gf(g,y,r,2e-4);a=np.where((y>.985)|(y<.015),y,a);a=((a-.06)/.88).clip(0,1)
    c=borde(im,a);cv2.imwrite(f'rec/{n}.png',(np.dstack([c,a]).clip(0,1)*255).round().astype(np.uint8));print(n,w,h,round(time.time()-t,1),flush=True)
