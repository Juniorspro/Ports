import sys;sys.path.insert(0,'.')
from comun import *
limpia();cielo('#ffe3b0','#ffb98a','#8f7bea',1,1);sol((52,0,-30),3.2,'#fff0dd',2);pon_niebla('#ffd9b0',200,400,0)
ob('p',bloques('p',np.full((16,10,1),N['crema'],np.int16),(-8,-5,-1)))
a,b=gira(),noa();a.r.location=(-.62,0,0);b.r.location=(.62,0,0)
quieto(a,.3);a.r.rotation_euler=(0,0,.22);a.g('bi',-20,-150,0);quieto(b,.6);b.r.rotation_euler=(0,0,-.22)
c=Cam(60,70,'#ffffff',3);c.v((0,-4.6,1.35),(0,0,.92),0,36,0,0);s=prepara(1400,1400,24,10,False);s.frame_set(1);tira('h/skins.jpg')
