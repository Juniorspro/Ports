# lado.py carpeta salida ini cuadros... : el video (chico, arriba a la izquierda) contra el juego. ini = cuadro del juego donde empieza el video
import sys,glob; from PIL import Image,ImageOps,ImageDraw
d,sal,ini=sys.argv[1],sys.argv[2],int(sys.argv[3]); N=[int(x) for x in sys.argv[4].split(',')]; ref=sys.argv[5] if len(sys.argv)>5 else 'fb'; c=4
S=Image.new('RGB',(1500,((len(N)+c-1)//c)*282))
for k,n in enumerate(N):
    v=ImageOps.mirror(Image.open('../ref6/%s/%03d.png'%(ref,n)).convert('RGB')).resize((375,212)); g=Image.open(d+'/%05d.jpg'%(ini+n)); W,H=g.size; g=g.crop((0,int(H*.095),W,int(H*.905))); a=Image.new('RGB',(375,282)); g=g.resize((375,int(375*g.size[1]/W))); a.paste(g,(0,282-g.size[1])); a.paste(v.resize((187,106)),(0,0)); ImageDraw.Draw(a).text((200,10),str(n),fill='yellow'); S.paste(a,((k%c)*375,(k//c)*282))
S.save(sal,quality=88)
