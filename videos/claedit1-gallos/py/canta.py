# recorta el gallo que canta: un cuadro por salida, ya sincronizado → mat/can/%03d.webp
import sys,json,os,time,numpy as np,cv2,onnxruntime as ort
exec(open('recvid.py').read().split("def gf")[1].join(['def gf','']).split('v=cv2.VideoCapture')[0])
F=json.load(open('clip/map.json'));U=sorted(set(F));a,b=int(sys.argv[1]),int(sys.argv[2]);cv2.setNumThreads(1)
o=ort.SessionOptions();o.intra_op_num_threads=4;o.enable_mem_pattern=False;s=ort.InferenceSession('../clae/mod/biref.onnx',o,providers=['CPUExecutionProvider'])
for q in sorted(set(U[int(round(x))] for x in np.linspace(0,len(U)-1,b)),key=lambda v:-(v%7)):
    p=f'clip/m{q:04d}.webp'
    if os.path.exists(p):continue
    t=time.time();im=cv2.imread(f'clip/f/{q+1:04d}.png').astype(np.float32)/255;h,w=im.shape[:2]
    x=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1];x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32).transpose(2,0,1)[None]
    y=s.run(None,{s.get_inputs()[0].name:x})[-1][0,0];y=1/(1+np.exp(-y));y=cv2.resize(y.astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC).clip(0,1)
    A=gf(im.mean(2),y,4,3e-4);A=np.where((y>.985)|(y<.015),y,A);A=((A-.08)/.86).clip(0,1);c=borde(im,A)
    cv2.imwrite(p,(np.dstack([c,A]).clip(0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92]);print(q,round(time.time()-t,1),flush=True)
