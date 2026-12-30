# hoja: figura armada (look aproximado) + cada capa por separado
import sys,json,numpy as np,cv2
from PIL import Image
def arma(n,H=640,sep=False):
    I=json.load(open(f'capas/{n}/info.json'));w,h=I['w'],I['h'];o=np.full((h,w,3),(.12,.2,.24),np.float32);S=[]
    for c in I['capas']:
        a=np.asarray(Image.open(f"capas/{n}/{c['n']}.png")).astype(np.float32)/255;t,al=a[...,0],a[...,3:4];s=a[...,1];rim=np.clip(1-cv2.GaussianBlur(s,(0,0),3.2),0,1)*1.6;v=np.clip(t+rim*(a[...,3]>.5),0,1)[...,None]*np.array([.86,.95,1.])
        z=o[c['y']:c['y']+c['h'],c['x']:c['x']+c['w']];z[:]=z*(1-al)+v*al
        if sep:q=np.full((h,w,3),(.5,.1,.4),np.float32);z=q[c['y']:c['y']+c['h'],c['x']:c['x']+c['w']];z[:]=z*(1-al)+t[...,None]*al;S.append(q)
    return [cv2.resize((np.clip(x,0,1)*255).astype(np.uint8),(round(w*H/h),H),interpolation=cv2.INTER_AREA) for x in [o]+S]
if __name__=='__main__':
    out,H,sep=sys.argv[1],int(sys.argv[2]),sys.argv[3]=='1';f=[]
    for n in sys.argv[4:]:f+=arma(n,H,sep)
    anc=2300;filas=[[]];x=0
    for i in f:
        if x+i.shape[1]>anc:filas.append([]);x=0
        filas[-1].append(i);x+=i.shape[1]+6
    W=max(sum(i.shape[1]+6 for i in r) for r in filas);o=np.zeros((len(filas)*(H+6),W,3),np.uint8)
    for r,fi in enumerate(filas):
        x=0
        for i in fi:o[r*(H+6):r*(H+6)+H,x:x+i.shape[1]]=i;x+=i.shape[1]+6
    Image.fromarray(o).save(out,quality=90);print(o.shape)
