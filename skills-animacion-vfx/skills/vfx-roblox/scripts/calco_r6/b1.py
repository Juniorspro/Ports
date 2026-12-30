import sys; from a5 import *; import colorsys,cv2
X0b,Y0b,Pb,Wb,Hb=160,320,4,70,78; Fb=548.; PIT=-np.arctan(232/Fb); Db=rayos(Wb,Hb,X0b,Y0b,Pb,Fb,288,384,PIT); PEb=np.ones(len(Db))
REF=np.array([[66,185,96],[176,150,52],[70,165,215],[190,115,50],[32,92,178],[160,25,55]],float); REF2=REF*.55
def cuadroB(i):
    im=np.asarray(Image.open(f'../b/{i:04d}.jpg').convert('RGB'),np.float32)[Y0b:Y0b+Hb*Pb,X0b:X0b+Wb*Pb]; h=cv2.cvtColor(im/255,cv2.COLOR_RGB2HSV); H_,S_,V_=h[...,0],h[...,1],h[...,2]; o=np.full(H_.shape,-1)
    v=(V_>.25)&(S_>.42); o[v&(H_>80)&(H_<165)]=0; o[v&(H_>=40)&(H_<=80)&(V_>.3)]=1; o[v&(H_>=17)&(H_<40)]=3; o[(V_>.55)&(S_>.45)&(H_>188)&(H_<206)]=2; o[(S_>.62)&(V_>.36)&(H_>=204)&(H_<235)]=4; o[v&((H_>325)|(H_<12))]=5; o[(S_<.24)&(V_>.38)&(V_<.8)]=6; o[(S_<.3)&(V_>=.8)]=7
    oo=o.reshape(Hb,Pb,Wb,Pb).transpose(0,2,1,3).reshape(Hb*Wb,-1); r=np.array([np.bincount(q+1,minlength=9).argmax()-1 for q in oo]); return im,r
if __name__=='__main__':
    c=[];
    for i in(1,5,8,12):
        im,r=cuadroB(i); COL=np.array([[60,190,90],[200,170,40],[60,170,220],[200,120,40],[30,100,190],[180,30,60],[150,150,160],[255,255,255],[0,0,0]]); a=COL[r].reshape(Hb,Wb,3).astype('uint8'); c.append(np.vstack([np.asarray(Image.fromarray(im.astype('uint8')).resize((Wb*6,Hb*6))),np.asarray(Image.fromarray(a).resize((Wb*6,Hb*6),0))]))
    Image.fromarray(np.hstack(c)).save('mb.png')
