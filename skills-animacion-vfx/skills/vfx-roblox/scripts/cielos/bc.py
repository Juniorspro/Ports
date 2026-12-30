import numpy as np; from numba import njit
@njit(cache=True)
def bc(im): # bloques 4x4: dos colores 565 + 2 bits por píxel (como la compresión de los juegos)
    h,w,_=im.shape; out=np.zeros((h//4*(w//4),8),np.uint8); k=0
    for by in range(0,h,4):
        for bx in range(0,w,4):
            P=np.zeros((16,3),np.float32)
            for i in range(16):
                for c in range(3): P[i,c]=im[by+i//4,bx+i%4,c]
            m=np.zeros(3,np.float32)
            for c in range(3): m[c]=P[:,c].mean()
            Q=P-m; C=Q.T@Q; v=np.array([.6,1.,.5],np.float32)
            for _ in range(6):
                v=C@v; n=np.float32(np.sqrt((v*v).sum())+1e-9); v=v/n
            t=Q@v; a,b=t.min(),t.max(); r=(b-a)*.06; a+=r; b-=r; e=np.zeros((2,3),np.int32)
            for c in range(3):
                mx=63 if c==1 else 31
                e[0,c]=min(mx,max(0,int((m[c]+v[c]*b)/255*mx+.5))); e[1,c]=min(mx,max(0,int((m[c]+v[c]*a)/255*mx+.5)))
            E=np.zeros((4,3),np.float32)
            for c in range(3):
                mx=63 if c==1 else 31; E[0,c]=e[0,c]*255/mx; E[1,c]=e[1,c]*255/mx; E[2,c]=(2*E[0,c]+E[1,c])/3; E[3,c]=(E[0,c]+2*E[1,c])/3
            bits=0
            for i in range(16):
                bd=1e18; bi=0
                for j in range(4):
                    d=0.
                    for c in range(3): d+=(P[i,c]-E[j,c])**2
                    if d<bd: bd=d; bi=j
                bits|=bi<<(2*i)
            c0=(e[0,0]<<11)|(e[0,1]<<5)|e[0,2]; c1=(e[1,0]<<11)|(e[1,1]<<5)|e[1,2]
            out[k,0]=c0&255; out[k,1]=c0>>8; out[k,2]=c1&255; out[k,3]=c1>>8
            for j in range(4): out[k,4+j]=(bits>>(8*j))&255
            k+=1
    return out
