"""sombrero.py : el sombrero de Amos Quill, diseño propio: fieltro arena, copa pellizcada adelante con canaleta, ala que sube a los costados y baja adelante, ribete, cinta tejida turquesa, concho y pluma.
Medidas desde el centro de la cabeza (la cabeza mide 1,2). Deja o21/sombrero.npz"""
import sys; sys.argv=['x']; exec(open('o21/yegua.py').read().split("if __name__=='__main__':")[0])
O[0]=0; M[0]=np.eye(3)
FA,FB,FC,RI=hx(222,196,152),hx(238,218,180),hx(176,146,104),hx(120,82,50); Y0=.50
def ala_y(x,z): a=np.arctan2(z,x); r=np.hypot(x/1.02,z/1.12); k=np.clip((r-.62)/.72,0,1.2); c,s=np.cos(a),np.sin(a); return Y0+k**1.7*(.44*np.abs(c)**3.2-.17*np.where(s<0,1,.75)*np.abs(s)**2.4)+.012*np.sin(a*5+1)*k
def R_(a): return 1.30+.10*np.abs(np.sin(a))**2+.012*np.sin(3*a+.6)
def ala(X):
    x,y,z=X[...,0],X[...,1],X[...,2]; r=np.hypot(x/1.02,z/1.12); d=(np.abs(y-ala_y(x,z))-.026)*.80; e=(r-R_(np.arctan2(z,x)))*.95; ri=np.hypot(np.maximum(e+.03,0)*1.,y-ala_y(x,z))*.85-.046
    return smax(smax(d,e+.02,.02),.55-r,.03)
def copa(X):
    x,y,z=X[...,0],X[...,1],X[...,2]; h=np.clip((y-Y0)/.92,0,1); w=.695-.085*h-.03*np.sin(np.pi*h); p=.80-.10*h
    for s in (-1,1): x_=(x-s*.44)/.26; z_=(z+.60)/.34; w=w-0; 
    pe=.17*np.clip(h*1.5,0,1)*np.exp(-((z+.56)/.30)**2); w=w-pe; q=(np.abs(x/w)**2.3+np.abs(z/p)**2.3)**(1/2.3)-1; al=Y0+.90+.05*np.cos(z*2.2+.35)-.10*np.clip(z,0,1)+.05*(np.abs(x)/.5)**2*0-.21*np.exp(-(x/.15)**2)*np.clip(1.15-(z/.72)**2*.5,0,1)
    d=smax(q*np.minimum(w,p)*.86,(y-al)*.86,.13); return smax(d,Y0-.03-y,.02)
def fieltro(X): a=copa(X); b=smax(ala(X),-1.0-0*X[...,0],.01); d=smin(a,b,.09); h=elip(X,(0,.30,0),(.60,.62,.70)); return smax(d,-h,.03) # hueco por debajo para la cabeza
v,f,n=saca(fieltro,(P(-1.6,.15,-1.75),P(1.6,1.75,1.75)),.036,2300); a=np.arctan2(v[:,2],v[:,0]); r=np.hypot(v[:,0]/1.02,v[:,2]/1.12)
c=mz(np.repeat(FA[None],len(v),0),FB,.55*np.clip(n[:,1],0,1)+.22*ru(v,5)); c=mz(c,FC,.70*np.clip(1-np.abs(v[:,1]-Y0-.05)/.20,0,1)*(r<.95)+.55*np.clip(-n[:,1]-.1,0,1)); c=mz(c,FC*.92,.8*np.exp(-(v[:,0]/.10)**2)*(v[:,1]>Y0+.55)); guarda(1,'pelo',v,f,n,c)
# el ribete: un cordón de cuero parejo todo alrededor
def ribete(na=64,nb=8):
    A=np.linspace(0,2*np.pi,na,endpoint=False); r=R_(A)-.015; p=np.stack([np.cos(A)*r*1.02,0*A,np.sin(A)*r*1.12],-1); p[:,1]=ala_y(p[:,0],p[:,2]); d=np.roll(p,-1,0)-np.roll(p,1,0); d/=np.linalg.norm(d,axis=1,keepdims=True); ou=np.stack([np.cos(A),0*A,np.sin(A)],-1); ou-=d*(ou*d).sum(1,keepdims=True); ou/=np.linalg.norm(ou,axis=1,keepdims=True); up=np.cross(d,ou); V,N,C,F=[],[],[],[]
    for i in range(na):
        for j in range(nb): b=2*np.pi*j/nb; m=ou[i]*np.cos(b)+up[i]*np.sin(b); V.append(p[i]+ou[i]*np.cos(b)*.050+up[i]*np.sin(b)*.040); N.append(m); C.append(RI*(1.10 if i%2 else .92))
    for i in range(na):
        for j in range(nb): a_,b_,c_,d_=i*nb+j,i*nb+(j+1)%nb,(i+1)%na*nb+(j+1)%nb,(i+1)%na*nb+j; F+=[(a_,b_,c_),(a_,c_,d_)]
    V,N,C,F=map(np.array,(V,N,C,F)); g=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=(g*N[F].mean(1)).sum(1)<0; F[m]=F[m][:,::-1]; PZ.append((1,'pelo',V,F,N,C))
ribete()
# la cinta: tira tejida que abraza la copa (dibujo propio en cuadritos)
def tira(y0,y1,na,nh,col,g=.025):
    A=np.linspace(0,2*np.pi,na+1); H=np.linspace(y0,y1,nh+1); V=np.zeros((nh+1,na+1,3))
    for i,yy in enumerate(H):
        lo,hi=np.full(na+1,.2),np.full(na+1,1.3)
        for _ in range(16): r=(lo+hi)/2; q=np.stack([np.cos(A)*r,np.full(na+1,yy),np.sin(A)*r],-1); d=copa(q)-g; lo,hi=np.where(d<0,r,lo),np.where(d<0,hi,r)
        V[i]=np.stack([np.cos(A)*r,np.full(na+1,yy),np.sin(A)*r],-1)
    v,f,n,c=[],[],[],[]; N=V.copy(); N[...,1]=0; N/=np.linalg.norm(N,axis=-1,keepdims=True)
    for i in range(nh):
        for j in range(na): k=len(v); v+=[V[i,j],V[i,j+1],V[i+1,j+1],V[i+1,j]]; n+=[N[i,j],N[i,j+1],N[i+1,j+1],N[i+1,j]]; c+=[col(i,j)]*4; f+=[(k,k+2,k+1),(k,k+3,k+2)]
    for i,sg in ((0,-1),(nh,1)):
        for j in range(na): k=len(v); b=V[i][[j,j+1]]*np.array([.94,1,.94]); v+=[V[i,j],V[i,j+1],b[1],b[0]]; n+=[(0,sg,0)]*4; c+=[MO3]*4; f+=[(k,k+1,k+2),(k,k+2,k+3)]
    v,f,n,c=np.array(v),np.array(f),np.array(n,float),np.array(c); g_=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); m=(g_*n[f].mean(1)).sum(1)<0; f[m]=f[m][:,::-1]; PZ.append((1,'pelo',v,f,n,c))
def dib(i,j):
    k=j%8; q=abs(k-4)
    if i in (0,5): return MO3
    return CR if q==i-1 or q==i-2 and i>2 and k%2==0 else TE if q+i<=3 else TU*.86 if (i+j)%2 else TU
tira(Y0+.075,Y0+.275,72,6,dib)
# concho de plata, sus dos tientos y la pluma, del lado izquierdo
cx=P(-.70,Y0+.175,.06); F=lambda X:suma([elip(X,cx+P(-.03,0,0),(.045,.115,.115)),elip(X,cx+P(-.07,0,0),(.03,.05,.05))],.01); v,f,n=saca(F,(cx-.2,cx+.2),.022,260); guarda(1,'pelo',v,f,n,mz(np.repeat(HIE[None]*.96,len(v),0),TU*1.05,(np.hypot(v[:,1]-cx[1],v[:,2]-cx[2])<.052)*1.))
def pluma(b0,b1,b2,w,ca,cb):
    t=np.linspace(0,1,15); p=((1-t)**2)[:,None]*P(*b0)+(2*t*(1-t))[:,None]*P(*b1)+(t**2)[:,None]*P(*b2); d=np.gradient(p,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True); up=np.cross(d,P(1,0,0)); up/=np.linalg.norm(up,axis=1,keepdims=True); V,F,N,C=[],[],[],[]
    k=w*np.sin(np.pi*np.clip(t*.93+.05,0,1))**.65*(1+.10*np.sin(t*31)); no=np.cross(d,up)
    for s in (1,-1):
        o=len(V)
        for i in range(15): V+=[p[i]+up[i]*k[i]+no[i]*0,p[i]+no[i]*.022*s,p[i]-up[i]*k[i]*.8]; N+=[no[i]*s+up[i]*.35,no[i]*s,no[i]*s-up[i]*.35]; q=ca*(1-t[i])+cb*t[i]; C+=[q*(.86 if i%2 else 1),hx(250,244,230),q*(1 if i%2 else .88)]
        for i in range(14):
            for j in (0,1): a_=o+i*3+j; F+=[(a_,a_+3,a_+4),(a_,a_+4,a_+1)] if s>0 else [(a_,a_+4,a_+3),(a_,a_+1,a_+4)]
    V,F,N,C=map(np.array,(V,F,N,C)); N=N/np.linalg.norm(N,axis=1,keepdims=True); g=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); m=(g*N[F].mean(1)).sum(1)<0; F[m]=F[m][:,::-1]; PZ.append((1,'pelo',V,F,N,C))
pluma((-.74,Y0+.13,-.02),(-.86,Y0+.52,.34),(-.80,Y0+.86,.98),.105,hx(236,228,210),hx(60,72,92)); pluma((-.75,Y0+.12,.02),(-.90,Y0+.34,.40),(-.92,Y0+.48,.86),.075,TU*.9,hx(28,84,92))
q=lambda i:np.concatenate([x[i] for x in PZ]); k=0; Fz=[]
for x in PZ: Fz.append(x[3]+k); k+=len(x[2])
V,F,N,C=q(2),np.concatenate(Fz),q(4),np.clip(q(5),0,255); np.savez('o21/sombrero.npz',v=V,f=F,n=N,c=C); print('sombrero',len(V),'vért',len(F),'caras',V.min(0).round(2),V.max(0).round(2))
