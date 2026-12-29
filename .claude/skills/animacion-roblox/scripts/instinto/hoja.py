"""hoja.py modulo t0 t1 paso col [ancho] : hoja de cuadros de la escena en cajas"""
import sys,importlib; from rig import *
m=importlib.import_module(sys.argv[1]); t0,t1,dt=map(float,sys.argv[2:5]); nc=int(sys.argv[5]); W=int(sys.argv[6]) if len(sys.argv)>6 else 250; H=W*9//16; T=np.arange(t0,t1+1e-6,dt); I=[]
O={k:simula(q,0,m.FIN,60,m.DUROS.get(k,()),vida=m.VIDA.get(k)) for k,q in m.CU.items()}
for t in T:
    o,l,f,r=m.camara(t); c=Cam(o,l,f,r); im=np.full((H,W,3),(228,224,220),np.uint8); piso(im,c,4,16); C=[]
    for k,q in O.items(): R,Q=cuerpo(q[min(len(q)-1,int(round(t*60)))],m.APOYA.get(k,lambda t:True)(t)); C.append((R,Q,m.COL.get(k,m.COL['N'])))
    dibuja(im,c,C); cv2.putText(im,'%.2f'%t,(4,13),0,.42,(0,0,200),1,cv2.LINE_AA); I.append(im)
n=-(-len(I)//nc); G=np.full((n*H,nc*W,3),30,np.uint8)
for i,im in enumerate(I): G[i//nc*H:i//nc*H+H,i%nc*W:i%nc*W+W]=im
SAL=sys.argv[7] if len(sys.argv)>7 else 'h_'+sys.argv[1]
cv2.imwrite(f'ref/{SAL}.jpg',G,[1,82])
