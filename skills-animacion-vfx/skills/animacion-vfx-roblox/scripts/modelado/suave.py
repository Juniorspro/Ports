#!/usr/bin/env python3
"""suave.py : piel suave a partir de volúmenes simples, con pocos triángulos. python3 suave.py salida.obj [triángulos]
Se suman cápsulas y elipsoides con distancia y se unen con mínimo suave; después: marching cubes → alisado → decimado (cierra agujeros y no deja costuras).
Sirve para animales, criaturas, ropa y cualquier cosa sin cantos. Cambiá la función `forma` y listo. El ejemplo es un perrito parado (1 unidad = 1 stud, mira a −Z).
Necesita: pip install numpy scikit-image fast-simplification"""
import sys,numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
def cap(P,a,b,r0,r1=None): # cápsula de a a b, con radio que cambia
    a,b=np.array(a,float),np.array(b,float); r1=r0 if r1 is None else r1; d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def elip(P,c,r): r=np.array(r,float); q=np.linalg.norm((P-np.array(c,float))/r,axis=-1); return (q-1)*r.min()
def une(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h) # mínimo suave: k es el ancho de la unión
def saca(a,b,k): return -une(-a,b,k)
def forma(P):
    X=P.copy(); X[...,0]=abs(X[...,0]) # simétrico: se modela una sola mitad
    d=cap(P,(0,2.15,-.95),(0,2.1,1.05),.62,.5); d=une(d,cap(P,(0,2.35,-1.1),(0,3.05,-1.75),.42,.36),.3)           # tronco y cuello
    d=une(d,elip(P,(0,3.3,-1.95),(.5,.46,.55)),.22); d=une(d,cap(P,(0,3.17,-2.2),(0,3.08,-2.72),.27,.2),.16)          # cabeza y hocico
    d=une(d,cap(X,(.3,3.62,-1.82),(.44,4.05,-1.72),.17,.06),.1)                                                      # orejas
    for z,zr,zp in((-.85,-.8,-.92),(.95,1.18,1.02)): d=une(d,cap(X,(.36,1.95,z),(.38,1.05,zr),.3,.17),.2); d=une(d,cap(X,(.38,1.05,zr),(.38,.2,zp),.16,.13),.1); d=une(d,elip(X,(.38,.13,zp-.1),(.19,.14,.27)),.08) # patas
    return une(d,cap(P,(0,2.35,1.4),(0,3.1,2.05),.17,.08),.16)                                                       # cola
def malla(forma,mn,mx,paso=.06,tri=3000):
    ej=[np.arange(a,b+paso,paso) for a,b in zip(mn,mx)]; D=forma(np.stack(np.meshgrid(*ej,indexing='ij'),-1)); V,F,_,_=marching_cubes(D,0,spacing=(paso,)*3); V=V+np.array(mn)
    if len(F)>tri: V,F=fs.simplify(V.astype('f4'),F.astype('i4'),1-tri/len(F))
    for _ in range(3): V=V-.8*forma(V)[:,None]*np.stack([(forma(V+h)-forma(V-h))/2e-3 for h in np.eye(3)*1e-3],-1) # cada vértice vuelve a la superficie exacta
    N=np.stack([(forma(V+h)-forma(V-h)) for h in np.eye(3)*1e-3],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (c*N[F[:,0]]).sum()<0: F=F[:,::-1]
    return V,F,N
if __name__=='__main__':
    sal=sys.argv[1] if len(sys.argv)>1 else 'perro.obj'; V,F,N=malla(forma,(-1.1,-.1,-3.2),(1.1,4.4,2.5),tri=int(sys.argv[2]) if len(sys.argv)>2 else 3000)
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); _,n=np.unique(e,axis=0,return_counts=True)
    open(sal,'w').write('\n'.join(['v %.4f %.4f %.4f'%tuple(v) for v in V]+['vn %.3f %.3f %.3f'%tuple(v) for v in N]+['f '+' '.join(f'{i+1}//{i+1}' for i in f) for f in F])+'\n'); print(f'{sal}: {len(F)} triángulos, bordes abiertos {int((n!=2).sum())}, alto {np.ptp(V[:,1]):.2f}')
