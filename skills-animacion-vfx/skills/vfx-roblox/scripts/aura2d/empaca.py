# elige los mejores dibujos y arma 3 hojas de 1024 (8x8 celdas de 128). Un byte de color (0 negro … 255 blanco) y uno de transparencia
import numpy as np, lz4.block; from PIL import Image; from lut import *
A={k:np.load(k+'.npy') for k in('llamas','manchas','cintas','rayos','gotas')}
FR=dict(llamas=[0,1,2,3,4,5,6,8,10,12,14],manchas=[1,2,3,4,5,6,7,8,10],cintas=[1,2,3,4,5,6,8,9,11],rayos=[0,1,3,4,5],gotas=[0])
def nota(v): a=v[:,1]; return float(a.sum())
EL=dict(llamas=[int(i) for i in np.argsort([-nota(v) for v in A['llamas']])[:8]],manchas=[2,5,8,9,13],cintas=[1,4],rayos=[3,4,7,9,15,24],gotas=[0,1,2,4,5,6,7])
C=[];D={}
for k in('llamas','manchas','cintas','rayos','gotas'):
    D[k]=[]
    for v in EL[k]: D[k].append((len(C),len(FR[k]))); C+=[A[k][v][f] for f in FR[k]]
print(len(C),EL); assert len(C)<=192
H=np.zeros((3,2,1024,1024),np.uint8)
for i,(k,a) in enumerate(C):
    h,c=divmod(i,64); y,x=divmod(c,8); a=np.where(a<.02,0,a); a=np.round(a*63)/63*255; k=np.round(np.where(a>0,k,np.nan if 0 else k)*63)/63*255; H[h,0,y*128:y*128+128,x*128:x*128+128]=k; H[h,1,y*128:y*128+128,x*128:x*128+128]=a
for h in range(3):
    # donde no se ve nada el color se rellena con el del fondo de ese dibujo (comprime mejor y no ensucia el borde)
    for c in range(64):
        y,x=divmod(c,8); s=np.s_[y*128:y*128+128,x*128:x*128+128]; k,a=H[h,0][s],H[h,1][s]; b=0 if h*64+c<88 else int(.555*255); k[a==0]=b
    open(f'hoja{h+1}.bin','wb').write(H[h].tobytes()); z=len(lz4.block.compress(H[h].tobytes(),mode='high_compression',compression=12)); print('hoja',h+1,z//1024,'KB')
    im=color(H[h,0]/255,AZU); a=H[h,1][...,None]/255; Image.fromarray((im*a+np.array([150,170,185])*(1-a)).astype('uint8')).save(f'hoja{h+1}.png')
q=lambda k:'{ '+', '.join('{ %d, %d }'%t for t in D[k])+' }'
open('AuraD.luau','w').write('-- AURA: en qué celda empieza cada dibujo y cuántos cuadros tiene (hojas de 8x8, sale de empaca.py)\nreturn { ll = %s, ma = %s, ci = %s, ra = %s, go = %s, br = %s, ha = %s }\n'%(*[q(k) for k in('llamas','manchas','cintas','rayos')],'{ { %d, 1 }, { %d, 1 } }'%(D['gotas'][0][0],D['gotas'][1][0]),'{ '+', '.join('{ %d, 1 }'%D['gotas'][i][0] for i in(3,4,5,6))+' }','{ { %d, 1 } }'%D['gotas'][2][0]))
