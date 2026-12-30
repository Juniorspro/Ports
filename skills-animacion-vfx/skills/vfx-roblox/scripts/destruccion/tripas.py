"""lo de adentro de los autos: motor, radiador, baúl, vigas, piso y forro (nada queda hueco) y el corte de la carrocería en piezas que se sueltan.
arma(K) -> dict nivel -> [(P,N,C,pintura)]   niveles: 4 resto con forro · 10 capó · 11 baúl o portón · 12 y 13 paragolpes · 14 pintura sin esas piezas · 15 tripas · 16 resto sin paragolpes"""
import numpy as np
from hornea import hemis
ATRAS={'a_gota','a_italiano','a_nocturno','a_toro_amarillo','a_toro_gris','a_redondo'} # motor atrás
g=lambda v,t=(1,1,1.04):tuple(np.clip(v*np.array(t),0,1))
class Arm:
    def __init__(s): s.P=[];s.N=[];s.C=[]
    def tri(s,a,b,c,n,col): s.P.append((a,b,c));s.N.append((n,)*3 if np.ndim(n[0])==0 else n);s.C.append((col,)*3)
    def cara(s,a,b,c,d,col,hacia): # cuadrado que mira hacia un lado
        q=[np.array(v,float) for v in(a,b,c,d)]; n=np.cross(q[1]-q[0],q[2]-q[0]); n/=np.linalg.norm(n)+1e-9
        if n@np.array(hacia,float)<0: q=q[::-1]; n=-n
        s.tri(q[0],q[1],q[2],tuple(n),col); s.tri(q[0],q[2],q[3],tuple(n),col)
    def caja(s,x0,x1,y0,y1,z0,z1,col,ch=0.,ct=None,dentro=False): # ch: bisel de arriba; dentro: se ve por adentro (sin tapa)
        if x1<=x0 or y1<=y0 or z1<=z0: return
        A=np.array([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0)],float); B=np.array([(x0+ch,y0+ch,z1),(x1-ch,y0+ch,z1),(x1-ch,y1-ch,z1),(x0+ch,y1-ch,z1)],float); c=(A.mean(0)+B.mean(0))/2
        F=[(A[i],A[(i+1)%4],B[(i+1)%4],B[i],col) for i in range(4)]+([(A[0],A[1],A[2],A[3],col)] if dentro else [(B[0],B[1],B[2],B[3],ct or col)])
        for a,b,e,d,k in F: m=(a+b+e+d)/4-c; s.cara(a,b,e,d,k,-m if dentro else m)
    def cano(s,L,r,col,k=6,tapas=True):
        an=[]; L=[np.array(p,float) for p in L]
        for i,p in enumerate(L):
            d=L[min(i+1,len(L)-1)]-L[max(i-1,0)]; d/=np.linalg.norm(d)+1e-9; u=np.cross(d,(0,0,1.)); u=u/np.linalg.norm(u) if np.linalg.norm(u)>.1 else np.array([1.,0,0]); w=np.cross(u,d); rr=r[i] if hasattr(r,'__len__') else r; an.append((p,[(p+(u*np.cos(t)+w*np.sin(t))*rr,u*np.cos(t)+w*np.sin(t)) for t in np.arange(k)/k*2*np.pi],d))
        for (_,a,_),(_,b,_) in zip(an,an[1:]):
            for j in range(k):
                q=(a[j],a[(j+1)%k],b[(j+1)%k],b[j]); m=np.mean([v[1] for v in q],0); f=np.cross(q[1][0]-q[0][0],q[2][0]-q[0][0])
                if f@m<0: q=q[::-1]
                for t in((0,1,2),(0,2,3)): s.tri(*[q[i][0] for i in t],tuple(tuple(q[i][1]) for i in t),col)
        if tapas:
            for (p,a,d),sg in((an[0],-1),(an[-1],1)):
                n=d*sg
                for j in range(k):
                    q=(p,a[j][0],a[(j+1)%k][0]); f=np.cross(q[1]-q[0],q[2]-q[0]); q=q if f@n>0 else q[::-1]; s.tri(*q,tuple(n),col)
    def sal(s,pi=False): return np.array(s.P,float).reshape(-1,3,3),np.array(s.N,float).reshape(-1,3,3),np.array(s.C,float).reshape(-1,3,3),np.full(len(s.P),pi)
def corta(D,ejes,zona=None): # parte los triángulos por planos: (eje, valor) -> todos los pedazos
    P,N,C,pi=D
    for e,v in ejes:
        d=P[...,e]-v; a=(d>1e-6).any(1)&(d<-1e-6).any(1)&(zona(P) if zona else True); k=np.flatnonzero(a); nP,nN,nC,nI=[],[],[],[]
        for i in k:
            V=[(P[i,j],N[i,j],C[i,j],d[i,j]) for j in range(3)]
            for sg in(1,-1):
                L=[]
                for j in range(3):
                    A,B=V[j],V[(j+1)%3]
                    if A[3]*sg>=0: L.append(A)
                    if A[3]*B[3]<0: t=A[3]/(A[3]-B[3]); L.append(tuple(A[m]+(B[m]-A[m])*t for m in range(3))+(0.,))
                for j in range(1,len(L)-1): q=(L[0],L[j],L[j+1]); nP.append([x[0] for x in q]); nN.append([x[1] for x in q]); nC.append([x[2] for x in q]); nI.append(pi[i])
        if len(k): P=np.concatenate([P[~a],np.array(nP)]); N=np.concatenate([N[~a],np.array(nN)]); C=np.concatenate([C[~a],np.array(nC)]); pi=np.concatenate([pi[~a],np.array(nI)])
    ok=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)>2e-7; return P[ok],N[ok],C[ok],pi[ok]
def alto(P,x,y): # altura de la chapa vista desde arriba
    from hornea import Escena
    x,y=np.broadcast_arrays(np.atleast_1d(x).astype(float),np.atleast_1d(y).astype(float)); o=np.stack([x,y,np.full(len(x),5.)],1); d=np.tile([0,0,-1.],(len(x),1)); r=Escena(P).r; h,i,_=r.intersects_location(o,d,multiple_hits=False); z=np.full(len(x),np.nan); z[i]=h[:,2]; return z
def medidas(n,K):
    I=K['inf']; V=K['vidrio'][0].reshape(-1,3); ce=V[np.abs(V[:,1])<I['an']*.45]; ce=ce if len(ce) else V; xw=float(ce[:,0].max()); xr=float(ce[:,0].min()); x0,x1=I['x0'],I['x1']; m=dict(xw=xw,xr=xr,x0=x0,x1=x1,an=I['an'],zs=I['zs'],cin=I['cin'],xf=I['xf'],xt=I['xt'],r=I['r'],yr=I['yr'])
    m['pick']=n=='a_hilux'; van=n=='a_van'; m['zv']=2.30 if van else float(ce[ce[:,0]<xr+.35][:,2].min()); P=K['cuerpo'][0]; X=np.linspace(x0+.25,xr-.02,24) if xr>x0+.3 else np.array([x0+.25]); z=np.nanmax(np.stack([alto(P,X,y) for y in(-.25,0.,.25)]),0)
    if not van and not m['pick']: b=np.flatnonzero(z>I['cin']+.17); m['xr']=xr=min(xr,float(X[b[0]])-.03 if len(b) else xr)
    m['sedan']=xr-x0>.42 and not m['pick'] and not van; return m
def bisagras(m,K): # de dónde giran el capó y el baúl
    P=K['cuerpo'][0]; h=lambda x,d:float(np.nan_to_num(alto(P,x,0.),nan=d)[0]); cx=m['xw']+.05
    if m['sedan']: return (cx,h(cx+.04,m['cin']),m['xr']-.04,h(m['xr']-.08,m['cin']))
    return (cx,h(cx+.04,m['cin']),m['x0']+.16,m['zs']+.32 if m['pick'] else m['zv']-.03)
def partes(n,K): # carrocería cortada
    m=medidas(n,K); D=K['cuerpo']; an=m['an']; zp=m['zs']+.30; zt=m['zs']+.40; ca=(m['xw']+.05,m['x1']-.34,an*.80); d1,d2=m['x1']-.46,m['x0']+.46
    X=lambda P,a,b:(P[...,0].max(1)>a)&(P[...,0].min(1)<b); Y=lambda P,y:np.abs(P[...,1]).min(1)<y; ar=lambda P:(P[...,2].max(1)>zt)&(nor(P)[:,2]>.28); fl=lambda P:(P[...,2].min(1)<zp)&(np.abs(nor(P)[:,2])<.92)
    D=corta(D,[(0,ca[0]),(0,ca[1]),(1,ca[2]),(1,-ca[2])],lambda P:ar(P)&X(P,ca[0],ca[1])&Y(P,ca[2])); D=corta(D,[(0,d1),(2,zp)],lambda P:fl(P)&X(P,d1,9)); D=corta(D,[(0,d2),(2,zp)],lambda P:fl(P)&X(P,-9,d2))
    if m['sedan']: xb=(m['x0']+.05,m['xr']-.04); D=corta(D,[(0,xb[0]),(0,xb[1]),(1,an*.76),(1,-an*.76)],lambda P:ar(P)&X(P,*xb)&Y(P,an*.76))
    else: D=corta(D,[(0,m['x0']+.40),(1,an*.76),(1,-an*.76),(2,m['zv']-.03),(2,zp)],lambda P:X(P,-9,m['x0']+.40)&Y(P,an*.76)&(nor(P)[:,0]<-.28)&(P[...,2].max(1)>zp)&(P[...,2].min(1)<m['zv']))
    P,N,C,pi=D; c=P.mean(1); q=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); q/=np.linalg.norm(q,axis=1,keepdims=True)+1e-12; zt=m['zs']+.40; k=np.zeros(len(P),int)
    cap=(c[:,0]>ca[0])&(c[:,0]<ca[1])&(np.abs(c[:,1])<ca[2])&(c[:,2]>zt)&(q[:,2]>.30); 
    if m['sedan']: bau=(c[:,0]>xb[0])&(c[:,0]<xb[1])&(np.abs(c[:,1])<an*.76)&(c[:,2]>zt)&(q[:,2]>.30)
    else: bau=(c[:,0]<m['x0']+.40)&(np.abs(c[:,1])<an*.76)&(c[:,2]>zp)&(c[:,2]<m['zv']-.03)&(q[:,0]<-.30)
    pd=(c[:,0]>m['x1']-.46)&(c[:,2]<zp)&(c[:,2]>m['zs']-.12)&((np.abs(c[:,1])<an*.99)); pt=(c[:,0]<m['x0']+.46)&(c[:,2]<zp)&(c[:,2]>m['zs']-.12); fl=np.abs(q[:,2])<.9; k[pd&fl]=12; k[pt&fl]=13; k[cap]=10; k[bau]=11
    return D,k,m
def tripas(n,K,D,k,m): # lo que aparece cuando falta una pieza
    A=Arm(); an=m['an']; zs=m['zs']; w=an*.74; P=D[0]; xw,x1,x0,xr=m['xw'],m['x1'],m['x0'],m['xr']; NEG_=g(.13); GR=g(.24); AL=g(.58); xs=np.linspace(xw+.12,x1-.5,7); zc=alto(P,np.repeat(xs,3),np.tile([-w*.8,0,w*.8],7)).reshape(7,3); zc=np.nanmin(np.where(np.isnan(zc),9,zc),1); h=lambda x:float(np.interp(x,xs,zc))-.05
    ra=x1-.40; zr=min(h(x1-.55),m['cin'])-.02
    # vano del frente: piso, costados, tabique y frente
    A.caja(xw+.0,ra,-w,w,zs-.02,min(h(xw+.2),h(ra-.1))-.03,NEG_,dentro=True); A.caja(ra-.03,ra+.05,-w*.86,w*.86,zs+.02,zr-.03,g(.18)); [A.caja(ra+.05,ra+.062,-w*.80,w*.80,z,z+.018,g(.42)) for z in np.arange(zs+.07,zr-.09,.055)] # radiador con aletas
    A.caja(x1-.20,x1-.12,-an*.80,an*.80,zs+.06,zs+.20,AL,.0); [A.caja(ra+.02,x1-.19,s*w*.72-.05,s*w*.72+.05,zs+.07,zs+.19,g(.45)) for s in(1,-1)] # viga y largueros
    A.caja(x0+.12,x0+.20,-an*.80,an*.80,zs+.06,zs+.20,AL); [A.caja(x0+.19,x0+.55,s*w*.72-.05,s*w*.72+.05,zs+.07,zs+.19,g(.45)) for s in(1,-1)]
    def motor(xa,xb,H,sg=1): # block, tapa, admisión, correas, batería, depósitos y mangueras
        xm=(xa+xb)/2; l=min(.62,(xb-xa)*.62); t=H(xm)-.05; z0=zs+.02; A.caja(xm-l/2,xm+l/2,-.27,.25,z0,t-.20,g(.33),.02); A.caja(xm-l/2+.03,xm+l/2-.03,-.20,.18,t-.20,t-.07,g(.46),.02); A.caja(xm-l/2+.05,xm+l/2-.05,-.13,.11,t-.07,t,(.62,.13,.10),.025,(.70,.16,.12)); [A.cano([(xm-l/2+.12+i*l/4.6,-.01,t),(xm-l/2+.12+i*l/4.6,-.01,t+.025)],.022,NEG_,6) for i in range(4)]
        [A.cano([(xm-l/2+.10+i*l/4.4,.18,t-.10),(xm-l/2+.10+i*l/4.4,.30,t-.09),(xm-l/2+.10+i*l/4.4,.37,t-.20)],.032,AL,6,False) for i in range(4)]; A.cano([(xm-l/2,.38,t-.20),(xm+l/2,.38,t-.20)],.055,g(.50),8); [A.cano([(xm+l/2*sg+.01*sg,y,z),(xm+l/2*sg+.05*sg,y,z)],r_,GR if j else g(.5),8) for j,(y,z,r_) in enumerate(((-.02,z0+.16,.10),(.15,z0+.30,.06),(-.17,z0+.32,.055)))]
        A.caja(xa+.05,xa+.29,-w+.06,-w+.24,t-.28,t-.08,g(.10),.0,g(.17)); [A.cano([(xa+x,-w+.15,t-.08),(xa+x,-w+.15,t-.05)],.018,c,6) for x,c in((.10,(.7,.12,.1)),(.24,g(.5)))]; A.caja(xa+.06,xa+.26,w-.27,w-.07,t-.24,t-.09,(.80,.80,.74),.02); A.caja(xb-.30,xb-.05,w-.32,w-.08,t-.26,t-.08,GR,.03); A.caja(xb-.24,xb-.06,-w+.07,-w+.22,t-.24,t-.10,(.74,.78,.80),.02)
        A.cano([(xb-.17,w-.30,t-.15),(xm+.12,.32,t-.10),(xm,.20,t-.05)],.045,NEG_,7,False); A.cano([(xm+l/2*.8,-.10,t-.16),(xb-.10,-.22,t-.13),(xb,-.24,t-.20)],.028,g(.11),6,False); A.cano([(xa+.24,-w+.15,t-.05),(xm-.1,-.22,t-.04),(xm,-.12,t-.03)],.011,(.62,.12,.10),5,False)
        [A.cano([(m['xf']-.02 if sg>0 else m['xt']+.02,s*(w-.03),t-.42),(m['xf']-.02 if sg>0 else m['xt']+.02,s*(w-.03),t-.12)],[.085,.075],g(.20),8) for s in(1,-1)]
    def baul(xa,xb,H,z1): # alfombra, rueda de auxilio, bolso y caja de herramientas
        A.caja(xa,xb,-w,w,zs+.10,z1,g(.17),dentro=True); xm=(xa+xb)/2; r=min(.27,(xb-xa)*.42); A.cano([(xm,-.12,zs+.11),(xm,-.12,zs+.25)],r,g(.10),12); A.cano([(xm,-.12,zs+.25),(xm,-.12,zs+.262)],r*.6,AL,10); A.caja(xm-.13,xm+.13,.28,.60,zs+.11,zs+.28,(.62,.14,.10),.02); A.caja(xm-.02,xm+.02,.36,.52,zs+.28,zs+.31,g(.4))
    if m['sedan']:
        X=np.linspace(x0+.12,xr-.08,6); z=alto(P,np.repeat(X,3),np.tile([-w*.8,0,w*.8],6)).reshape(6,3); z=np.nanmin(np.where(np.isnan(z),9,z),1); H=lambda x:float(np.interp(x,X,z))-.05
        if n in ATRAS: motor(x0+.24,xr-.02,H,-1); A.caja(x0+.2,xr,-w,w,zs-.02,min(H(x0+.3),H(xr-.1))-.03,NEG_,dentro=True); baul(xw+.02,ra-.06,h,min(h(xw+.2),h(ra-.1))-.03)
        else: motor(xw+.05,ra-.05,h); baul(x0+.22,xr-.02,H,min(H(x0+.3),H(xr-.1))-.03)
    else:
        if n in ATRAS: baul(xw+.02,ra-.06,h,min(h(xw+.2),h(ra-.1))-.03); motor(x0+.24,x0+1.25,lambda x:m['cin']-.06,-1)
        else: motor(xw+.05,ra-.05,h)
        if not m['pick'] and n not in ATRAS: A.caja(x0+.12,max(x0+.75,min(m['xt']+.1,x0+.95)),-w,w,zs+.12,m['zv']-.06,g(.17),dentro=True); A.caja(x0+.30,x0+.62,.10,.48,zs+.13,zs+.33,(.20,.28,.42),.03); A.caja(x0+.28,x0+.52,-.45,-.12,zs+.13,zs+.29,(.45,.30,.16),.01)
    return A.sal()
def cabina(n,K,m): # piso, tabique, consola, tablero y estante de atrás, siempre puestos
    A=Arm(); I=K['inf']; w=m['an']*.80; zs=m['zs']; xw=m['xw']; xf=min(xw-.02,I['vol'][0]+.55); xb=max(m['xr']+.12 if m['sedan'] else m['x0']+.45,m['x0']+.5)
    if m['pick']: xb=I['as_'][0]-.55
    if xb>xf-.8: xb=xf-.8
    ti=g(.16); A.cara((xb,-w,zs+.045),(xf,-w,zs+.045),(xf,w,zs+.045),(xb,w,zs+.045),ti,(0,0,1)); A.cara((xf,-w,zs),(xf,w,zs),(xf,w,m['cin']-.02),(xf,-w,m['cin']-.02),g(.12),(-1,0,0)); A.cara((xb,-w*.98,zs),(xb,w*.98,zs),(xb,w*.98,m['cin']-.06),(xb,-w*.98,m['cin']-.06),g(.19),(1,0,0))
    vx,vy,vz=I['vol']; ax,ay,az=I['as_']; A.caja(vx+.08,xf-.01,-w*.97,w*.97,vz-.17,vz+.03,g(.13),.045,g(.17)); A.caja(vx+.07,vx+.085,vy-.17,vy+.17,vz-.05,vz+.06,g(.07)); [A.cano([(vx+.069,vy+s*.08,vz+.0),(vx+.064,vy+s*.08,vz+.0)],.05,g(.72),10) for s in(1,-1)]; A.caja(vx+.06,vx+.09,-.12,.12,vz-.08,vz+.06,g(.06)); A.cara((vx+.059,-.10,vz-.06),(vx+.059,.10,vz-.06),(vx+.059,.10,vz+.045),(vx+.059,-.10,vz+.045),(.16,.34,.46),(-1,0,0)); [A.caja(vx+.055,vx+.085,y-.06,y+.06,vz-.10,vz-.05,g(.08)) for y in(-w*.8,w*.8)]
    A.caja(ax-.25,vx+.10,-.10,.10,zs+.045,az+.02,g(.15),.02); A.cano([(ax+.28,0,az),(ax+.31,0,az+.13)],.012,g(.6),6); A.cano([(ax+.31,0,az+.12),(ax+.315,0,az+.17)],[.028,.022],g(.09),8); A.cano([(ax+.02,-.045,az+.02),(ax+.18,-.045,az+.07)],.014,g(.1),6)
    [A.caja(vx+.30,vx+.33,vy+d-.035,vy+d+.035,zs+.09,zs+.19,g(.35)) for d in(-.10,.02,.12)]
    return A.sal()
def ojos(m,rg): # desde dónde se mira un auto: alrededor, de arriba, de abajo y desde adentro
    R=[]; 
    for r in(2.6,4.2,6.5): d=np.concatenate([hemis(90),hemis(90)*[1,1,-1]]); d[:,2]*=.75; R.append(d/np.linalg.norm(d,axis=1,keepdims=True)*r+[0,0,.6])
    return np.concatenate(R),rg.uniform([-.5,-.55,m['cin']-.05],[.5,.55,m['cin']+.28],(70,3))
def forro(P,nn,sel,ocl,E,rg,n=130): # caras (sel) que se ven de atrás con lo que tapa (ocl)
    from hornea import Escena
    S=Escena(P[ocl]); c=P[sel].mean(1); q=nn[sel]; vis=np.zeros(len(sel),int); 
    for j in range(n):
        o=E[rg.integers(0,len(E),len(sel))]; t=rg.dirichlet([1,1,1],len(sel)); p=(P[sel]*t[...,None]).sum(1)-q*.003; d=p-o; L=np.linalg.norm(d,axis=1); k=np.flatnonzero((d*q).sum(1)>.05*L)
        if not len(k): continue
        u=d[k]/L[k][:,None]; h,ir,_=S.r.intersects_location(o[k],u,multiple_hits=False); D=np.full(len(k),1e9); D[ir]=np.linalg.norm(h-o[k][ir],axis=1); vis[k[D>L[k]-.006]]+=1
    return vis
nor=lambda P:(lambda a:a/(np.linalg.norm(a,axis=1,keepdims=True)+1e-12))(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]))
def tapiz(D,m,pick): # de qué se ve la chapa por adentro: 0 oscuro · 1 panel · 2 techo · 3 igual que por afuera (la caja de la pickup)
    P,_,C,pi=D; c=P.mean(1); q=-nor(P); t=np.zeros(len(P),int); t[(c[:,2]<m['cin'])&(np.abs(q[:,1])>.5)]=1; t[q[:,2]<-.6]=2; t[(c[:,0]>m['xw'])|((c[:,0]<m['xr'])&m['sedan'])]=0
    if pick: t[(c[:,0]<m['x0']+1.75)&(c[:,2]>m['zs']+.1)&(q[:,2]>-.6)&pi]=3
    return t
TAP=np.array([.17,.235,.44])
def reves(D,fl,bit): # para mirar acá afuera lo que en el juego se arma solo
    P,N,C,pi=D; s=(fl&bit)>0; t=(fl[s]>>3); K_=np.where((t==3)[:,None,None],C[s],TAP[np.minimum(t,2)][:,None,None]*np.array([1,1,1.03])); return P[s][:,::-1]-nor(P[s])[:,None]*.004,-N[s][:,::-1],K_,np.zeros(int(s.sum()),bool)
cat=lambda L:tuple(np.concatenate(x) for x in zip(*[l for l in L if len(l[0])]))
def van(K): # traía chapas de los costados dadas vuelta (se veían agujeros) y una bandeja en el medio de la caja
    P,N,C,pi=K['cuerpo']; c=P.mean(1); q=nor(P); I=K['inf']; no=(np.abs(q[:,2])>.85)&(c[:,2]>1.02)&(c[:,2]<1.5)&(c[:,0]<.45)&(np.abs(c[:,1])<I['an']*.96); P,N,C,pi,c,q=[x[~no] for x in(P,N,C,pi,c,q)]
    cl=(C.mean((1,2))>.5)&(c[:,2]>1.05); f=cl&(np.abs(c[:,1])>I['an']*.70)&(q[:,1]*np.sign(c[:,1])<-.45)&(c[:,0]<1.25); f|=cl&(c[:,0]<I['x0']+.35)&(q[:,0]>.45); P=np.where(f[:,None,None],P[:,::-1],P); C=np.where(f[:,None,None],C[:,::-1],C); N=np.where(f[:,None,None],-np.abs(N[:,::-1])*-np.sign(nor(P))[:,None],N); return dict(K,cuerpo=(P,N,C,pi))
def arma(n,K): # -> carrocería cortada, pieza de cada cara, banderas (2: se ve de atrás con el auto sano, 4: roto, 8 y 16: tapizado), cabina, tripas y banderas de la puerta
    K=van(K) if n=='a_van' else K
    rg=np.random.default_rng(5); D,k,m=partes(n,K); T=tripas(n,K,D,k,m); Cb=cabina(n,K,m); pu=K['puerta']; pick=m['pick']; E,Ei=ojos(m,rg); ar=lambda P:np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)/2>.00012
    ba=cat([D,Cb]); v=forro(ba[0],nor(ba[0]),np.arange(len(D[0])),np.arange(len(ba[0])),np.concatenate([E,Ei,Ei,Ei]),rg); fl=np.where(v>0,2,0)
    s=np.flatnonzero(k==0); b2=cat([tuple(x[s] for x in D),Cb,T]); v2=forro(b2[0],nor(b2[0]),np.arange(len(s)),np.arange(len(b2[0])),np.concatenate([E,Ei]),rg); fl[s]|=np.where(v2>0,4,0); fl[k>0]|=4; c=D[0].mean(1); mx,mn=D[0].max(1),D[0].min(1); fl[((mx[:,0]>m['x1']-.95)|(mn[:,0]<m['x0']+.95))&(mn[:,2]<m['zs']+.45)]|=4 # lo de abajo de los paragolpes y los guardabarros se ven seguro
    for xr in(m['xf'],m['xt']): fl[(np.abs(c[:,0]-xr)<m['r']+.20)&(mn[:,2]<2*m['r']+.12)&(np.abs(c[:,1])>m['yr']-.38)]|=6
    fl=np.where(ar(D[0]),fl,0)|(tapiz(D,m,pick)<<3)
    q=cat([pu,ba]); vp=forro(q[0],nor(q[0]),np.arange(len(pu[0])),np.arange(len(pu[0])),np.concatenate([E,Ei]),rg,90); fp=np.where((vp>0)&ar(pu[0]),6,0)|(1<<3)
    return dict(D=D,k=k,fl=fl,Cb=Cb,T=T,fp=fp,m=m)
if __name__=='__main__':
    import sys,pickle,time; from rinde import *; V=[]
    for n in sys.argv[1:]:
        t0=time.time(); K=pickle.load(open(f'auto/{n}.pkl','rb')); I=K['inf']; R=arma(n,K); ru=[]
        for x in(I['xf'],I['xt']):
            for sg in(1,-1): q=np.array([sg,sg,1.]); ru.append((K['rueda'][0]*q+np.array([x,sg*I['yr'],I['zr']]),K['rueda'][1]*q,K['rueda'][2],K['rueda'][3]))
        vd=lambda D:(D[0],D[1],np.full(D[2].shape,.30)*np.array([.7,.9,1.1]),D[3]); vd=lambda D:(D[0],D[1],np.full(D[2].shape,.30)*np.array([.7,.9,1.1]),D[3]); D,k=R['D'],R['k']; sin=tuple(x[k==0] for x in D); ent=cat([D,R['Cb'],reves(D,R['fl'],2),K['puerta'],reves(K['puerta'],R['fp'],2),vd(K['vidrio']),vd(K['pvidrio'])]+ru); ro=cat([sin,R['Cb'],R['T'],reves(sin,R['fl'][k==0],4)]+ru); print(n,'cuerpo',len(D[0]),'de',len(K['cuerpo'][0]),'forro',int(((R['fl']&2)>0).sum()),int(((R['fl']&4)>0).sum()),'tripas',len(R['T'][0]),[int((k==j).sum()) for j in(10,11,12,13)],'%.1fs'%(time.time()-t0))
        V+=[rinde(ent[0],ent[2],(1.4,-4.6,1.9),(-.1,0,.75)),rinde(ro[0],ro[2],(3.6,-2.6,2.7),(.3,0,.75)),rinde(ro[0],ro[2],(-4.0,2.2,2.5),(-.4,0,.75))]
    tira(V).save('auto_int.jpg',quality=88)
