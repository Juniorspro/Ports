# hj.py carpeta salida cuantos columnas [desde hasta] : hoja de contactos con el número de cuadro
import sys,glob,os
from PIL import Image,ImageDraw
d,sal,n,c=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); F=sorted(glob.glob(d+'/*.jpg')); a=int(sys.argv[5]) if len(sys.argv)>5 else 0; b=int(sys.argv[6]) if len(sys.argv)>6 else 10**6
F=[f for f in F if a<=int(os.path.basename(f)[:-4])<=b]; n=min(n,len(F)); F=[F[round(i*(len(F)-1)/max(1,n-1))] for i in range(n)]; W=1500//c; H=int(W*425/964); S=Image.new('RGB',(W*c,H*((n+c-1)//c)))
for i,f in enumerate(F):
    im=Image.open(f).resize((W,H)); ImageDraw.Draw(im).text((6,H-24),os.path.basename(f)[:-4],fill='yellow'); S.paste(im,(i%c*W,i//c*H))
S.save(sal,quality=88)
