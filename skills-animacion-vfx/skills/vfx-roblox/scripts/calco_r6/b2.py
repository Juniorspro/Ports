"""sprint del muñeco rotulado: 1) por cuadro prueba 24 fases del ciclo lila y afina; 2) se guarda ini_b.npy"""
import sys,cv2; from b1 import *; from a6 import simetrico; from scipy import ndimage as nd
import multiprocessing as mp
def etiq(i):
    im,r=cuadroB(i); h=cv2.cvtColor(im/255,cv2.COLOR_RGB2HSV); g=((h[...,1]<.30)&(h[...,2]>.40)).reshape(Hb,Pb,Wb,Pb).mean((1,3)); r=r.reshape(Hb,Wb).copy()
    k=g>.5; k[int(.36*Hb):]=False; l,n=nd.label(k); 
    if n: s=nd.sum(k,l,range(1,n+1)); r[(l==1+int(np.argmax(s)))]=6
    r[(r==7)]=-1; m=r>=0; l,n=nd.label(m,np.ones((3,3))); s=nd.sum(m,l,range(1,n+1)); m=np.isin(l,1+np.where(s>=14)[0]); r[~m]=-1; f=nd.binary_fill_holes(nd.binary_closing(np.pad(m,3),iterations=2))[3:-3,3:-3]; r[f&(r==-1)]=7
    return im,r.reshape(-1).astype(np.int64)
PERB=13.95; CEN0=np.array([.2,-6.0,-9.7])
def regB(X): return 3*(X[:,6:9]**2).sum(1)+3*(X[:,21:]**2).sum(1)+20*(X[:,21:24]**2).sum(1)
sgB=np.array([.12,.12,.4,.12,.12,.12,.15,.15,.15]+[.2,.2,.2]*4+[.05]*3+[.2]*12)
def ini(i):
    _,r=etiq(i); z=np.load('corre_A.npz'); L=[]
    for q in range(0,120,5):
        P=z['P'][q].copy(); R=z['R'][q]; P[0]+=CEN0; p=param(P,R); g=lambda Y,p=p:np.c_[p[0]+Y[:,0],p[1]+Y[:,1],p[2]+Y[:,2],p[3]+Y[:,3],p[4]+Y[:,4],np.repeat(p[None,5:],len(Y),0)]
        y,e=cma(lambda Y:loteB(g(Y),Db,r,PEb),np.zeros(5),np.array([.4,.5,1,.15,.2]),ite=30,pop=14,sem=q); L.append((e,q,g(y[None])[0]))
    L.sort(key=lambda a:a[0]); B=None
    for e,q,p in L[:4]:
        x,e2=cma(lambda X:loteB(X,Db,r,PEb),p,sgB,ite=110,pop=26,sem=i,reg=regB)
        if B is None or e2<B[1]: B=(x,e2,q)
    return np.r_[i,B[0],B[1],B[2]]
def ver(T,sal):
    c=8; T=T[:16]; O=Image.new('RGB',(c*Wb*3,2*3*Hb*3))
    COL=np.array([[60,190,90],[200,170,40],[60,170,220],[200,120,40],[30,100,190],[180,30,60],[150,150,160],[90,90,90],[0,0,0]])
    for j,t in enumerate(T):
        im,r=etiq(int(t[0])); a,_=pinta(t[1:37],Db,Wb,Hb); 
        for k,z in enumerate((im,COL[r].reshape(Hb,Wb,3),a*255)): O.paste(Image.fromarray(z.clip(0,255).astype('uint8')).resize((Wb*3,Hb*3),0),(j%c*Wb*3,(j//c*3+k)*Hb*3))
    O.save(sal,quality=85)
if __name__=='__main__':
    fr=list(range(int(sys.argv[1]),int(sys.argv[2])))
    with mp.Pool(4) as p: T=np.array(p.map(ini,fr,chunksize=1))
    np.save('ini_b.npy',T); print([(int(t[0]),int(t[37]),int(t[38])) for t in T]); ver(T,'vb.jpg')
