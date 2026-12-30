# python3 recorta.py foto.png nombre [auto|alfa|liso|red] [tolerancia]
# saca el fondo y deja rec/<nombre>.png. alfa: la imagen ya es transparente. liso: fondo de un solo color.
# red: cualquier fondo, con la red anime-seg (bajarla una vez: ver INSTRUCCIONES.md, paso 2)
import sys,os,numpy as np,cv2
from PIL import Image
S=None
def red(rgb):
    global S
    if not os.path.exists('mod/anime.onnx'):sys.exit('falta mod/anime.onnx: bajalo con el comando del paso 2 de INSTRUCCIONES.md')
    if S is None:
        import onnxruntime as ort;so=ort.SessionOptions();so.intra_op_num_threads=4;S=ort.InferenceSession('mod/anime.onnx',so)
    h,w=rgb.shape[:2];k=1024/max(h,w);nh,nw=int(h*k),int(w*k);p=np.zeros((1024,1024,3),np.float32);y,x=(1024-nh)//2,(1024-nw)//2
    p[y:y+nh,x:x+nw]=cv2.resize(rgb,(nw,nh),interpolation=cv2.INTER_AREA)/255.
    m=S.run(None,{'img':p.transpose(2,0,1)[None]})[0][0,0][y:y+nh,x:x+nw]
    return np.clip(cv2.resize(m,(w,h),interpolation=cv2.INTER_CUBIC),0,1)
def bordes(rgb,tol,lado='tlr'):                       # fondo liso: inundar desde los bordes
    h,w=rgb.shape[:2];f=np.zeros((h+2,w+2),np.uint8);im=rgb.copy()
    P=[]
    if 't' in lado:P+=[(x,0) for x in range(0,w,15)]
    if 'l' in lado:P+=[(0,y) for y in range(0,h,15)]
    if 'r' in lado:P+=[(w-1,y) for y in range(0,h,15)]
    if 'b' in lado:P+=[(x,h-1) for x in range(0,w,15)]
    ref=np.median(np.array([rgb[y,x] for x,y in P]),0)
    for q in P:
        if f[q[1]+1,q[0]+1]==0 and np.abs(rgb[q[1],q[0]].astype(int)-ref).max()<tol+12: cv2.floodFill(im,f,q,0,(tol,)*3,(tol,)*3,4|(255<<8)|cv2.FLOODFILL_MASK_ONLY|cv2.FLOODFILL_FIXED_RANGE)
    return (f[1:-1,1:-1]==0).astype(np.float32)
foto,n=sys.argv[1:3];modo=sys.argv[3] if len(sys.argv)>3 else 'auto';tol=int(sys.argv[4]) if len(sys.argv)>4 else 14
m=Image.open(foto);k=min(1,2400/max(m.size))
if k<1:m=m.convert('RGBA').resize((round(m.width*k),round(m.height*k)),Image.LANCZOS)
a=np.asarray(m.convert('RGBA')).copy();rgb=a[...,:3]
if modo=='auto':
    e=np.concatenate([rgb[0],rgb[:,0],rgb[:,-1]]).astype(int);liso=(np.abs(e-np.median(e,0)).max(1)<12).mean()
    modo='alfa' if (a[...,3]<20).mean()>.03 else 'liso' if liso>.55 else 'red'
if modo=='alfa':al=a[...,3]/255.
elif modo=='liso':al=cv2.GaussianBlur(cv2.erode(bordes(rgb,tol),np.ones((3,3))),(0,0),.8)
else:                                                # red + filtro guiado para pegar el borde a la línea
    al=red(rgb).astype(np.float32);g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32)/255;r=max(4,round(max(al.shape)/250));K=(2*r+1,)*2
    mI,mp=cv2.blur(g,K),cv2.blur(al,K);co=cv2.blur(g*al,K)-mI*mp;va=cv2.blur(g*g,K)-mI*mI;A=co/(va+1e-4);B=mp-A*mI;al=np.clip((cv2.blur(A,K)*g+cv2.blur(B,K)-.35)/.35,0,1)
b=(al>.5).astype(np.uint8);q,L,st,_=cv2.connectedComponentsWithStats(b);big=st[1:,4].max();ok=np.isin(L,[i for i in range(1,q) if st[i,4]>big*.004]);al=al*cv2.dilate(ok.astype(np.uint8),np.ones((5,5)))
ys,xs=np.where(al>.3);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
o=np.dstack([rgb,(al*255).astype(np.uint8)])[y0:y1,x0:x1];o=cv2.copyMakeBorder(o,40,40,40,40,cv2.BORDER_CONSTANT,value=(0,0,0,0));os.makedirs('rec',exist_ok=True);Image.fromarray(o).save(f'rec/{n}.png');print(n,modo,o.shape)
