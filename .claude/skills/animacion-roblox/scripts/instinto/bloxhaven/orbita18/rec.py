# rec.py salida columnas fotos… : recorta la vista del juego (saca el panel del editor) y arma la hoja
import sys
from PIL import Image
o,c=sys.argv[1],int(sys.argv[2]); L=sys.argv[3:]; ims=[]
for f in L:
    im=Image.open(f); w,h=im.size; ims.append(im.crop((int(w*.17),0,int(w*.76),h)).resize((640,int(640*h/(w*.59)))))
w,h=ims[0].size; W=Image.new('RGB',(w*c,h*((len(ims)+c-1)//c)))
for i,m in enumerate(ims): W.paste(m,((i%c)*w,(i//c)*h))
W.save(o,quality=88)
