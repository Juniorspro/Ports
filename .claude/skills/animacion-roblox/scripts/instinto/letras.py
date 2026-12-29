"""letras.py : palabras de la segunda ulti → ui3/arte_n/letra1 (4 renglones) y letra2 (2 renglones)"""
import numpy as np; from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy.ndimage import gaussian_filter as gf
F='/mnt/skills/examples/canvas-design/canvas-fonts/'; S=3; W,H=1024,256
def ren(t,f,tr,ta,sucio=True,sem=0):
    im=Image.new('L',(W*S,H*S)); d=ImageDraw.Draw(im); fo=ImageFont.truetype(F+f,int(ta*S)); an=[d.textlength(c,font=fo) for c in t]; tot=sum(an)+tr*S*(len(t)-1); e=min(1,(W-90)*S/tot)
    if e<1: return ren(t,f,tr*e,ta*e,sucio,sem)
    x=(W*S-tot)/2; b=d.textbbox((0,0),t,font=fo); y=(H*S-(b[3]-b[1]))/2-b[1]
    for c,a in zip(t,an): d.text((x,y),c,font=fo,fill=255); x+=a+tr*S
    I=np.asarray(im.resize((W,H),Image.LANCZOS),float)/255
    if sucio: # tinta seca: rayitas horizontales y borde comido
        r=np.random.default_rng(sem); n=gf(r.normal(size=(H,W)),(1.0,26)); n/=n.std(); m=gf(r.normal(size=(H,W)),(5,60)); m/=m.std(); I*=1-np.clip((n+m*.9-2.05)*2.2,0,1)*.9
    return np.clip(I+gf(I,7)*.34+gf(I,22)*.22,0,1)
def guarda(n,L): a=(np.vstack(L)*255).astype('uint8'); Image.fromarray(np.dstack([np.full_like(a,255)]*3+[a]),'RGBA').save(f'../ui3/arte_n/{n}.png'); return a
a=guarda('letra1',[ren(t,'Gloock-Regular.ttf',tr,190,sem=i) for i,(t,tr) in enumerate([('SOY EL',22),('GUERRERO',8),('QUE VINO',14),('DESDE',26)])])
b=guarda('letra2',[ren('LA TIERRA',"Gloock-Regular.ttf",10,200,sem=9),ren('¿Todavía no te diste cuenta?','Lora-Italic.ttf',1.5,78,False)])
Image.fromarray(np.vstack([a,b])).resize((512,768)).save('v/letras.jpg')
