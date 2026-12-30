import numpy as np; from r6 import arma,PIV,CEN; from scipy.spatial.transform import Rotation as Ro
def eu(R): return Ro.from_matrix(R).as_euler('YXZ')
def cruza(p): # las dos piernas cambian de dueño quedando en el mismo lugar
    P,R=arma(p); T=R[0]; q=p.copy()
    for a,b in((4,5),(5,4)): L=T.T@R[b]; q[6+(a-1)*3:9+(a-1)*3]=eu(L); q[21+(a-1)*3:24+(a-1)*3]=T.T@(P[b]-P[0])-PIV[a]-L@CEN[a]
    return q
def adel(p): # qué tan adelante está cada pie respecto del torso (a lo largo del rumbo)
    P,R=arma(p); g=-2.08; d=np.array([-np.sin(g),0,-np.cos(g)]); return [float((P[k]-R[k][:,1]-P[0])@d) for k in(4,5,2,3)]
if __name__=='__main__':
    T=np.load('p2.npy'); fa=((T[:,0]-2)/(59/3))%1; o=np.argsort(fa)
    for i in o[::2]: a=adel(T[i,1:37]); print('%.2f piD %.1f piI %.1f | manoD %.1f manoI %.1f'%(fa[i],*a))
