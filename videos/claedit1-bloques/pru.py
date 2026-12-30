import sys;sys.path.insert(0,'.')
from comun import *
limpia();cielo('#d9ecff','#a9d4f7','#5fa6ea',1,1);sol((50,0,-28),3.2,'#fff0dd',2);pon_niebla('#bfe3ff',200,400,0)
ob('p',bloques('p',np.full((16,10,1),N['crema'],np.int16),(-8,-5,-1)))
L=[gira(),noa(),gira(),noa(),gira(),noa()];X=[-3.0,-1.75,-.35,1.1,2.45,3.6]
for p,x in zip(L,X):p.r.location=(x,0,0)
quieto(L[0],.3);L[0].r.rotation_euler=(0,0,.35);quieto(L[1],.6);L[1].r.rotation_euler=(0,0,-.35);corre(L[2],.5);L[2].r.rotation_euler=(0,0,1.0);corre(L[3],.31);L[3].r.rotation_euler=(0,0,-1.0);quieto(L[4],1);L[4].r.rotation_euler=(0,0,3.5);quieto(L[5],1);L[5].r.rotation_euler=(0,0,2.8)
c=Cam(60,70,'#ffffff',3);c.v((.3,-11,2.0),(.3,0,.98),0,50,0,0);s=prepara(1600,620,24,4,False);s.frame_set(1);tira('h/pj3.jpg')
for q,(p,nn) in enumerate(((L[0],'g'),(L[1],'n'))):
    p.r.rotation_euler=(0,0,0);p.g('cab',0,0,0);c.v((p.r.location.x-.7,-3.2,1.75),(p.r.location.x,0,1.25),0,50,0,0);s.render.resolution_x=620;s.render.resolution_y=620;s.frame_set(2+q);tira(f'h/pj3{nn}.jpg')
