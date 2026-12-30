"""vista rápida (sin Blender) para afinar: python3 vista.py salida.png efecto[:az:el:zoom] ..."""
import pickle,sys,numpy as np; from PIL import Image,ImageDraw,ImageFilter,ImageChops; from fx import COL,INK,GRI,GRO,CAS
D=pickle.load(open('fx.pkl','rb')); W=300; S=2
def dib(m,az,el,zo):
    a,e=np.radians(az),np.radians(el); f=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]); r=np.cross([0,1,0],f); r/=np.linalg.norm(r); u=np.cross(f,r); T=[];C=[];I=[]
    for c,(V,F) in m.items(): T.append(V[F]); C+= [c]*len(F)
    im=Image.new('RGB',(W*S,W*S)); q=ImageDraw.Draw(im)
    for y in range(W*S): k=y/(W*S); q.line((0,y,W*S,y),fill=(int(30+20*k),int(120-70*k),int(215-110*k)) if k<.45 else (int(44-14*k),int(58-10*k),int(110-20*k)))
    gl=Image.new('RGB',im.size); g=ImageDraw.Draw(gl)
    if T:
        T=np.concatenate(T); d=T@f; dep=1/(1-.18*d); X=(T@r)*dep; Y=(T@u)*dep; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0])@f; o=np.argsort(d.mean(1)); k=W*S*.40*zo
        for i in o:
            p=[(W*S/2+X[i,j]*k,W*S*.56-Y[i,j]*k) for j in range(3)]; c=C[i]
            if c==CAS and n[i]<=0: continue
            q.polygon(p,fill=COL[c]); g.polygon(p,fill=(0,0,0) if c in(INK,GRI,GRO,CAS) else COL[c])
    b=gl.resize((W,W)); b1=b.filter(ImageFilter.GaussianBlur(5)); b2=b.filter(ImageFilter.GaussianBlur(16)); im=im.resize((W,W),Image.LANCZOS); im=ImageChops.screen(im,b1.point(lambda v:int(v*.55))); return ImageChops.screen(im,b2.point(lambda v:int(v*.6)))
L=[]
for a in sys.argv[2:]:
    p=a.split(':'); n=p[0]; az,el,zo=[float(x) for x in p[1:4]] if len(p)>3 else (35,28,1); L.append([dib(m,az,el,zo) for m in D[n]])
O=Image.new('RGB',(W*max(map(len,L)),W*len(L)))
for j,l in enumerate(L):
    for i,x in enumerate(l): O.paste(x,(i*W,j*W))
O.save(sys.argv[1]); print(O.size)
