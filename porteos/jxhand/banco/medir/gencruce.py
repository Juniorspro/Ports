# Una mano izquierda y una derecha que se cruzan (en gen.py las dos son la misma mano repetida, que es más difícil que lo real)
import os; from gen import *
L=foto('mediapipe-assets_left_hands'); wid=L.shape[1]; A=L[:,:wid//2][:,::-1].copy(); B=L[:,wid//2:][::-1,::-1].copy(); ma,mb=recorte(A),recorte(B); fo=fondo()
q=np.load(O+'ref_A.npy'); q[:,0]=A.shape[1]-1-q[:,0]; np.save(O+'ref_C.npy',q)
def poner(lz,im,m,c,a,e):
    z=(im.shape[1]/2,im.shape[0]/2); q,M=aff(im,z,c,a,e,cv2.BORDER_CONSTANT); w,_=aff(m,z,c,a,e,cv2.BORDER_CONSTANT); lz[:]=lz*(1-w[...,None])+q*w[...,None]; return [float(x) for x in M.ravel()]
for n,vel in [('cruce2_lento',.45),('cruce2_medio',.75),('cruce2_rapido',1.1)]:
    cs=[];ve=[]
    for k in range(150):
        lz=fo.copy(); s=np.cos(max(0,k/CPS-1)*vel*np.pi); va=poner(lz,A,ma,(240-120*s,355),0.05,.72); vb=poner(lz,B,mb,(240+120*s,305),-0.05,.72); cs.append(ruido(lz)); ve.append([va,vb])
    guarda(n,cs,dict(fotos=['C','B'],M=ve))
