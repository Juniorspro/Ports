# recorta un clip cuadro por cuadro (BiRefNet) → mat/nombre/%03d.webp con alfa
import sys,os,subprocess,numpy as np,cv2,onnxruntime as ort,time
n,src,t0,dur,crop,H,fps=sys.argv[1:8];t0=float(t0);dur=float(dur);fps=float(fps)
os.makedirs(f'mat/{n}',exist_ok=True);tmp=f'mat/{n}/r.mkv'
subprocess.run(['ffmpeg','-v','error','-y','-ss',str(t0),'-i',src,'-t',str(dur),'-vf',f'fps={fps},crop={crop},scale=-2:{H}:flags=lanczos','-c:v','ffv1',tmp],check=True)
o=ort.SessionOptions();o.intra_op_num_threads=3;o.enable_mem_pattern=False;s=ort.InferenceSession('../clae/mod/biref.onnx',o,providers=['CPUExecutionProvider'])
def gf(I,p,r,e):
    b=lambda x:cv2.blur(x,(2*r+1,2*r+1));mi,mp=b(I),b(p);a=(b(I*p)-mi*mp)/(b(I*I)-mi*mi+e);return b(a)*I+b(mp-a*mi)
def borde(im,a):
    n=(a>.96).astype(np.float32);c=im*n[...,None];w=n.copy();out=c.copy();W=w.copy()
    for k in(3,7,15,31,61):
        cc=cv2.blur(c,(k,k));ww=cv2.blur(w,(k,k));m=(W<.5)&(ww>.02);out[m]=cc[m]/ww[m][:,None];W[m]=1
    return np.where((a>.96)[...,None],im,out)
v=cv2.VideoCapture(tmp);i=0;ya=None
while 1:
    k,f=v.read()
    if not k:break
    p=f'mat/{n}/{i:03d}.webp'
    if os.path.exists(p):i+=1;continue
    t=time.time();im=f.astype(np.float32)/255;h,w=im.shape[:2]
    x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1];x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
    y=s.run(None,{s.get_inputs()[0].name:x})[-1][0,0];y=1/(1+np.exp(-y));y=cv2.resize(y.astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)
    if ya is not None:y=np.where(np.abs(y-ya)<.35,.7*y+.3*ya,y)
    ya=y;a=gf(im.mean(2),y,3,2e-4);a=np.where((y>.985)|(y<.015),y,a);a=((a-.06)/.88).clip(0,1);c=borde(im,a)
    cv2.imwrite(p,(np.dstack([c,a]).clip(0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92]);print(n,i,round(time.time()-t,1),flush=True);i+=1
