"""escenario.py : cañón, piedras y formas en studs (y arriba). Salida malla/*.npz = p,n,u,i"""
import numpy as np, os; os.makedirs('malla',exist_ok=True); from arte import suma
def ss(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def guarda(n,P,U,I,suave=False,dentro=False):
    P=np.asarray(P,float); I=np.asarray(I,int).reshape(-1,3); U=np.asarray(U,float); 
    if dentro: I=I[:,::-1]
    f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); k=np.linalg.norm(f,axis=1)>1e-7; I=I[k]; f=f[k]
    if suave: N=np.zeros_like(P); [np.add.at(N,I[:,j],f) for j in range(3)]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9; Pn,Un,Nn,In=P,U,N,I
    else: Pn=P[I].reshape(-1,3); Un=U[I].reshape(-1,2); Nn=np.repeat(f/np.linalg.norm(f,axis=1,keepdims=True),3,0); In=np.arange(len(Pn)).reshape(-1,3)
    np.savez_compressed(f'malla/{n}.npz',p=Pn.astype('f4'),n=Nn.astype('f4'),u=Un.astype('f4'),i=In.astype('u4')); print(n,'vértices',len(Pn),'caras',len(In),'tamaño',(Pn.max(0)-Pn.min(0)).round(1),'centro',((Pn.max(0)+Pn.min(0))/2).round(2))
def tira(A,B,cierra=False): # malla entre filas de puntos (índices)
    I=[]; n=len(A)
    for k in range(n if cierra else n-1): a,b,c,d=A[k],A[(k+1)%n],B[(k+1)%n],B[k]; I+=[(a,b,c),(a,c,d)]
    return I
r=np.random.default_rng(5); NN=suma(512,512,8,8,900,5); no=lambda x,z,e=.012:NN[(np.asarray(z)*e*512).astype(int)%512,(np.asarray(x)*e*512).astype(int)%512]-.5
# piso: plano hasta 46 (ahí se pelea), después lajas levantadas y pendiente hacia las paredes
R=[0,6,12,18,24,30,36,42,46,50,55,61,68,76,85,95,106,118,130]; K=72; P=[];U=[];F=[]
for j,q in enumerate(R):
    f=[]
    for k in range(K):
        a=2*np.pi*(k+.5*(j%2))/K; x,z=q*np.cos(a),q*np.sin(a); w=ss(46,62,q); y=(no(x,z)*13+3.2*ss(60,125,q)**1.5*4)*w+(r.uniform(-1,1)*1.5*w); x+=r.uniform(-1.4,1.4)*w; z+=r.uniform(-1.4,1.4)*w; f.append(len(P)); P.append((x,y,z)); U.append((x/34,z/34))
    F.append(f)
I=[]; [I.extend(tira(F[j],F[j+1],True)) for j in range(len(F)-1)]; P=np.array(P); T=np.array(I); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); T[f[:,1]<0]=T[f[:,1]<0][:,::-1]; guarda('piso',P,U,T)
# paredes: columnas de piedra quebradas, con cornisas; dos anillos
def pared(n,R0,H0,K,sem,hueco=()):
    r=np.random.default_rng(sem); P=[];U=[];I=[]; A=np.linspace(0,2*np.pi,K,endpoint=False); esc=r.uniform(-1,1,K); al=np.array([H0*(.62+.75*NN[int(k*3.1+sem*7)%512,sem*13%512]+.16*r.uniform(-1,1)) for k in range(K)]); al=al*(1+.38*np.sin(A*3+sem)*.6)
    for g,p in hueco: d=np.abs((A-g+np.pi)%(2*np.pi)-np.pi); al*=1-.62*np.exp(-(d/p)**2)
    niv=[0,.12,.27,.45,.62,.8,.93,1.0,1.0]; ret=[0,2.2,3.4,6.4,7.6,10.5,11.5,15,44]; Fi=[]
    for j,(v,b) in enumerate(zip(niv,ret)):
        f=[]
        for k in range(K): q=R0+esc[k]*6+b+r.uniform(-1.6,1.6)+(3.0 if k%2 else 0); y=al[k]*v-4+(r.uniform(-1.5,1.5) if 0<j<7 else 0); f.append(len(P)); P.append((q*np.cos(A[k]),y,q*np.sin(A[k]))); U.append((A[k]*R0/46*1.0,-y/62+b/70))
        Fi.append(f)
    P=np.array(P); U=np.array(U)
    for j in range(len(Fi)-1):
        for k in range(K):
            a,b,c,d=Fi[j][k],Fi[j][(k+1)%K],Fi[j+1][(k+1)%K],Fi[j+1][k]
            if k==K-1: # costura del dibujo
                e=[]; 
                for s in(b,c): e.append(len(P)); P=np.vstack([P,P[s]]); U=np.vstack([U,U[s]+[2*np.pi*R0/46,0]])
                b,c=e
            I+=[(a,c,b),(a,d,c)] if (j+k)%2 else [(a,d,b),(b,d,c)]
    guarda(n,P,U,I)
pared('pared1',112,58,84,3,hueco=((-np.pi/2,.36),(1.9,.3))); pared('pared2',168,104,70,8,hueco=((-np.pi/2,.30),))
def piedra(n,sem,s=(1,1,1),q=1.0,cortes=9): # roca facetada: cubo-esfera cortado por planos
    r=np.random.default_rng(sem); t=(1+5**.5)/2; V=np.array([(-1,t,0),(1,t,0),(-1,-t,0),(1,-t,0),(0,-1,t),(0,1,t),(0,-1,-t),(0,1,-t),(t,0,-1),(t,0,1),(-t,0,-1),(-t,0,1)],float); F=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]; V/=np.linalg.norm(V,axis=1,keepdims=True)
    for _ in range(2):
        M={}; G=[]; V=list(V)
        def m(a,b):
            k=(min(a,b),max(a,b))
            if k not in M: v=(np.array(V[a])+V[b]); V.append(v/np.linalg.norm(v)); M[k]=len(V)-1
            return M[k]
        for a,b,c in F: x,y,z=m(a,b),m(b,c),m(c,a); G+=[(a,x,z),(b,y,x),(c,z,y),(x,y,z)]
        F=G; V=np.array(V)
    for _ in range(cortes): d=r.normal(size=3); d/=np.linalg.norm(d); h=r.uniform(.52,.86); e=V@d; k=e>h; V[k]-=np.outer(e[k]-h,d)
    V=V*np.array(s)*(1+0*q)+r.normal(0,.018,V.shape); V/=np.abs(V).max(); U=np.stack([V[:,0]*.35+V[:,2]*.2,V[:,1]*.35],1); guarda(n,V,U,F)
piedra('roca1',21,(1,.8,.9)); piedra('roca2',22,(.7,1.25,.6)); piedra('roca3',23,(1.3,.45,.95)); piedra('aguja',24,(.5,1.7,.5),cortes=12)
# cúpula y disco del remolino (se miran desde adentro), esfera blanca y anillo
def esfera(n,K,J,y0,y1,rep):
    P=[];U=[];I=[]
    for j in range(J+1):
        v=y0+(y1-y0)*j/J
        for k in range(K+1): a=2*np.pi*k/K; P.append((np.cos(a)*np.cos(v),np.sin(v),np.sin(a)*np.cos(v))); U.append((k/K*rep,1-(j/J)*.98-.01))
    for j in range(J):
        for k in range(K): a=j*(K+1)+k; I+=[(a,a+1,a+K+2),(a,a+K+2,a+K+1)]
    I=np.array(I); P=np.array(P); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); s=(f*P[I].mean(1)).sum(1)>0; I[s]=I[s][:,::-1]; guarda(n,P,U,I,True)
esfera('cupula',48,14,-.12,np.pi/2,3); esfera('burbuja',32,16,-np.pi/2,np.pi/2,1)
P=[(0,0,0)];U=[(.5,.5)];I=[]
for j in range(1,9):
    for k in range(48): a=2*np.pi*k/48; q=j/8; P.append((q*np.cos(a),-.42*q**2.2,q*np.sin(a))); U.append((.5+.495*q*np.cos(a),.5+.495*q*np.sin(a)))
for k in range(48): I.append((0,1+k,1+(k+1)%48))
for j in range(7):
    for k in range(48): a,b=1+j*48+k,1+j*48+(k+1)%48; I+=[(a,a+48,b+48),(a,b+48,b)]
guarda('disco',P,U,I,True)
P=[];U=[];I=[] # onda: corona plana con dibujo a lo largo
for j,(q,y) in enumerate(((.62,0),(.86,.05),(1.0,0))):
    for k in range(65): a=2*np.pi*k/64; P.append((q*np.cos(a),y,q*np.sin(a))); U.append((k/8,j/2))
for j in range(2):
    for k in range(64): a=j*65+k; I+=[(a,a+1,a+66),(a,a+66,a+65)]
guarda('onda',P,U,I,True)

# techo de cielo en cuatro cuartos (se mira desde adentro)
for q in range(4):
    P=[];U=[];I=[]; J,K=12,16
    for j in range(J+1):
        for k in range(K+1): r_=j/J; a=k/K*np.pi/2+{3:0,2:np.pi/2,0:np.pi,1:3*np.pi/2}[q]; e=(1-r_)*np.pi/2-.06*r_; x,z=r_*np.cos(a),r_*np.sin(a); P.append((np.cos(e)*np.cos(a),np.sin(e),np.cos(e)*np.sin(a))); U.append((np.clip((x+1)-(q%2),.001,.999),np.clip((z+1)-(q//2),.001,.999)))
    for j in range(J):
        for k in range(K): a=j*(K+1)+k; I+=[(a,a+K+2,a+1),(a,a+K+1,a+K+2)]
    P=np.array(P); T=np.array(I); f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); c=P[T].mean(1); s_=(f*c).sum(1)>0; T[s_]=T[s_][:,::-1]; guarda('domo%d'%(q+1),P,U,T,True)
