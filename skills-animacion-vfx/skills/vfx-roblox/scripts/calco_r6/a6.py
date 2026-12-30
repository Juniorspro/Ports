import sys; from a5 import *
PAR=[0,1,3,2,5,4]
def simetrico(T,g,K,n,cer=(1,1,1,.35,1,.35)): # datos + sus espejos a media vuelta. cer: confianza por pieza (lo del lado de la cámara se ve mejor)
    fa=((T[:,0]-2)/PER)%1; G=Ro.from_euler('y',-g).as_matrix(); PR=[piezas(r[1:37]) for r in T]; P=np.array([a for a,_ in PR]); R=np.array([b for _,b in PR]); c0=P[:,0].mean(0); P[:,0]=(P[:,0]-c0)@G.T; R[:,0]=np.einsum('ab,nbc->nac',G,R[:,0]); P[:,0,0]-=P[:,0,0].mean()
    P2=P[:,PAR]*[-1,1,1]; R2=np.einsum('ab,nkbc,cd->nkad',M,R[:,PAR],M); w=np.repeat((100/T[:,37:38])**2,6,1)*np.array(cer); return ciclo(np.r_[P,P2],np.r_[R,R2],np.r_[fa,(fa+.5)%1],np.r_[w,w[:,PAR]],K,n)+(c0,G)
if __name__=='__main__':
    T=np.load('p5.npy'); 
    for g in(-2.0,-2.1,-2.2): print(g,simetrico(T,g,6,40)[2])
    g=-2.1; oP,oR,er,c0,G=simetrico(T,g,6,120); np.savez('corre_A.npz',P=oP,R=oR); E=[]; ims=[]
    for r in T[::3][:20]:
        i=int(r[0]); q=int(round(((i-2)/PER%1)*120))%120; P=oP[q].copy(); R=oR[q].copy(); P[0]=G.T@P[0]+c0; R[0]=G.T@R[0]; p=param(P,R); IM,MA=cuadro(i); e=loteA(p[None],D,IM,MA,PE,S)[0]; E.append(e); im,_=pinta(p,D,W,H,S); ims.append((IM.reshape(H,W,3)*MA.reshape(H,W,1),im))
    print('error con el ciclo simétrico',np.round(E).astype(int).tolist()); c=7; O=Image.new('RGB',(c*W*3,6*H*3))
    for j,(a,b) in enumerate(ims):
        for q,z in((0,a),(1,b)): O.paste(Image.fromarray((z.clip(0,1)*255).astype('uint8')).resize((W*3,H*3)),(j%c*W*3,(j//c*2+q)*H*3))
    O.save('ve.jpg',quality=88)
    lo=[]
    for q in range(0,120,6):
        P,R=arma(param(oP[q],oR[q])); lo.append([min((P[k]+R[k]@(np.array([a,b,c])*[.5,1,.5]))[1] for a in(-1,1) for b in(-1,1) for c in(-1,1)) for k in(4,5)])
    print('pie más bajo D/I',np.round(lo,2).T.tolist())
