import pickle,sys,numpy as np; from PIL import Image; from lut import *
def hoja(F,out,P=AZU,fondo=(96,108,120),esc=1.0):
    h=max(q.shape[1] for f in F for q in f); w=max(q.shape[2] for f in F for q in f); n=max(len(f) for f in F); S=np.zeros((h*len(F),w*n,3))+np.array(fondo)
    for i,f in enumerate(F):
        for j,q in enumerate(f): k,a=q; hh,ww=k.shape; s=np.s_[i*h:i*h+hh,j*w:j*w+ww]; S[s]=color(k,P)*a[...,None]+S[s]*(1-a[...,None])
    im=Image.fromarray(S.astype('uint8')); im=im.resize((int(im.width*esc),int(im.height*esc)),Image.LANCZOS); im.save(out,quality=88)
if __name__=='__main__':
    D=pickle.load(open('sim.pkl','rb')); hoja([D[k] for k in D if k[0]=='ex'],'v_ex.jpg',esc=.5); hoja([D[k] for k in D if k[0]=='pi'],'v_pi.jpg',esc=.6)
