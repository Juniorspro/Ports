# python3 grilla.py nombre salida.jpg   -> el recorte con una grilla en % y, si existen, los lazos dibujados encima
import sys,json,os
from PIL import Image,ImageDraw,ImageFont
n,out=sys.argv[1:3];m=Image.open(f'rec/{n}.png').convert('RGBA');k=1400/max(m.size);m=m.resize((round(m.width*k),round(m.height*k)),Image.LANCZOS);f=Image.new('RGBA',m.size,(70,90,110,255));f.alpha_composite(m);d=ImageDraw.Draw(f,'RGBA');w,h=m.size;t=ImageFont.load_default(17)
for i in range(0,100,5):
    c=(255,40,90,210) if i%10==0 else (255,255,255,70)
    d.line([(w*i/100,0),(w*i/100,h)],c,1);d.line([(0,h*i/100),(w,h*i/100)],c,1)
    if i%10==0:
        for q in((w*i/100+3,2),(w*i/100+3,h/2)):d.text(q,str(i),(255,255,0),t,stroke_width=2,stroke_fill=(0,0,0))
        for q in((3,h*i/100+2),(w/2,h*i/100+2)):d.text(q,str(i),(0,255,255),t,stroke_width=2,stroke_fill=(0,0,0))
C=[(80,255,120),(255,170,40),(120,170,255),(255,110,230),(240,240,80)]
if os.path.exists(f'lazos/{n}.json'):
    for i,c in enumerate(json.load(open(f'lazos/{n}.json'))['capas']):
        p=[(x*w/100,y*h/100) for x,y in c['lazo']];d.line(p+p[:1],C[i%5]+(255,),4);x,y=c['pivote'];x,y=x*w/100,y*h/100;d.ellipse([x-9,y-9,x+9,y+9],C[i%5]+(255,),(0,0,0));d.text((x+12,y-9),c['nombre'],C[i%5],t,stroke_width=3,stroke_fill=(0,0,0))
f.convert('RGB').save(out,quality=90);print(out,f.size)
