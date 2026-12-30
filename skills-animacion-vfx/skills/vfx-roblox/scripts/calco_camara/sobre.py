import sys; from dibu import *; Z=np.load('inicio.npz'); F=135/np.tan(np.radians(44)); O=[]
for f in [int(x) for x in sys.argv[2:]]:
    v=cv2.imread('../ref6/fb/%03d.png'%f)[:,::-1].copy(); R,C,c,A=Z['R'][f-1],Z['C'][f-1],Z['cp'][f-1],Z['cR'][f-1]; v=pinta(R,C,c,A,F,fondo=v,linea=1); cv2.putText(v,str(f),(4,20),0,.6,(0,255,255),1); O.append(v)
n=5
while len(O)%n: O.append(O[-1]*0)
cv2.imwrite(sys.argv[1],cv2.resize(np.vstack([np.hstack(O[i:i+n]) for i in range(0,len(O),n)]),None,fx=.8,fy=.8,interpolation=cv2.INTER_AREA),[1,88])
