import sys;sys.path.insert(0,'.')
from comun import *
limpia();cielo('#d9ecff','#a9d4f7','#5fa6ea',1,1);sol((50,0,-28),3.2,'#fff0dd',2);pon_niebla('#bfe3ff',200,400,0)
ob('p',bloques('p',np.full((16,10,1),N['crema'],np.int16),(-8,-5,-1)))
for i,(f,a) in enumerate(((gira,.3),(gira,2.7),(gira,-.9),(noa,-.3),(noa,3.5),(noa,.9))):
    p=f();p.r.location=(-2.7+i*1.08,0,0);quieto(p,i*.4);p.r.rotation_euler=(0,0,a)
c=Cam(60,70,'#ffffff',3);c.v((0,-9,1.5),(0,0,.90),0,56,0,0);s=prepara(2000,760,24,6,False);s.frame_set(1);tira('h/giro.jpg')
