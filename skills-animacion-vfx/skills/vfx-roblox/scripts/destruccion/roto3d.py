"""mallas de lo que se rompe: muebles sueltos (enteros y en pedazos), árboles partidos (tocón, tronco, hojas) y el suelo reventado (losas, paredes de tierra, cráter, grietas).
Cada función devuelve (bytes, niveles) como arma2.objeto. Niveles: 1 entero · 3, 4, 5… pedazos"""
import struct,math,random,pickle,numpy as np,empaca2 as E2; from kit import h,osc,G; from hornea import Escena,hemis,base,lin,srgb
d4=lambda a:np.concatenate([a,a[:,2:3]],1)
def junta(L): return struct.pack('<H',len(L))+b''.join(b for b,_ in L),[n for _,n in L]
def sombra(P,N,piso=-.02,rayos=40): # luz de contacto por esquina; P triángulos
    s=80.; su=np.array([[[-s,-s,piso],[s,-s,piso],[s,s,piso]],[[-s,-s,piso],[s,s,piso],[-s,s,piso]]]); esc=Escena(np.concatenate([P,su])); c=P.mean(1,keepdims=True); q=(P+(c-P)*.12+N*.03).reshape(-1,3); nn=N.reshape(-1,3); u,w=base(nn); v=np.zeros(len(q))
    for x,y,z in hemis(rayos): d=x*u+y*w+z*nn; m=esc.tapa(q,d); v+=~m*(.35+.65*np.clip(d[:,2],0,1)**.5)+m*.12
    return np.clip(.42+.85*(v/rayos).reshape(-1,3),.4,1.12)
def tinta(C,f): return np.clip(srgb(lin(np.asarray(C,float))*np.asarray(f)[...,None]),0,1)
def pieza(P,N,C,g,niv): # triángulos -> pieza del motor
    A=dict(Q=d4(P),t=np.ones(len(P),bool),N=d4(N),U=np.zeros((len(P),4,2))); return E2.malla(A,d4(C),np.arange(len(P)),g,0)[0],niv
_M={}
def muebles():
    if not _M: _M.update(pickle.load(open('out/muebles.pkl','rb')))
    return _M
def mueble(n):
    q=muebles()[n]; d=q['d']; Q,t,N,C,g=d['Q'],d['t'].astype(bool),d['N'],d['C'],d['g']; N=N/(np.linalg.norm(N,axis=-1,keepdims=True)+1e-9); i=np.arange(len(Q)); b=i[~t]; de=np.concatenate([i,b]); T=np.concatenate([Q[i][:,[0,1,2]],Q[b][:,[0,2,3]]]); NT=np.concatenate([N[i][:,[0,1,2]],N[b][:,[0,2,3]]]); f=sombra(T,NT)
    F=np.ones((len(Q),4)); F[i,0],F[i,1],F[i,2]=f[:len(i),0],f[:len(i),1],f[:len(i),2]; F[b,3]=f[len(i):,2]; F[t,3]=F[t,2]; Cc=np.where((g==4)[:,None,None],C,tinta(C,F)); A=dict(Q=Q,t=t,N=N,U=d['U'] if d['U'].shape[1:]==(4,2) else np.zeros((len(Q),4,2))); out=[]
    def pon(sel,niv):
        for k in np.unique(g[sel]): out.append((E2.malla(A,Cc,sel[g[sel]==k],int(k),0)[0],niv))
    pon(np.arange(len(Q)),1)
    for j,s in enumerate(q['ped']): pon(s,3+j)
    return junta(out)
DIR=np.array([(x,y,z) for x in(-1,0,1) for y in(-1,0,1) for z in(-1,0,1) if abs(x)+abs(y)+abs(z) in(1,3)],float)
def apoyo(P,c,k=1.): # los puntos que tocan el piso primero al rodar
    I=sorted({int(np.argmax(P@(d/np.linalg.norm(d)+np.array([.01,.007,.003])))) for d in DIR}); return ','.join('%.2f'%v for i in I for v in (P[i]-c)*k)
def cm(P): a=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1); return (P.mean(1)*a[:,None]).sum(0)/max(a.sum(),1e-9)
def trozo(P): c=cm(P); V_=P.reshape(-1,3); e=np.ptp(V_,0); return '{%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,{%s}}'%(*c,*e,apoyo(V_,c))
def info_muebles(): # clase, medidas y, de cada pedazo, centro de peso, tamaño y puntos de apoyo
    import verde; o=[]
    for n,q in sorted(muebles().items()):
        Q=q['d']['Q']; T=lambda I:np.concatenate([Q[I][:,[0,1,2]],Q[I][:,[0,2,3]]]); o.append('%s={c="%s",x=%.2f,y=%.2f,z=%.2f,cx=%.2f,cy=%.2f,cz=%.2f,p={%s}}'%(n,q['cl'],*(q['hi']-q['lo']),*((q['hi']+q['lo'])/2),','.join(trozo(T(p)) for p in q['ped'])))
    for n in sorted(k for k in verde.ES if k[:3] in('arz','arp')):
        P,C,q,H,zc=arbol_caras(n); A=P[~H]; Hh=P[H].reshape(-1,3); tr=A[A[...,2].min(1)>zc*.6]; tr=tr if len(tr) else A; V_=tr.reshape(-1,3); c=np.array([V_[:,0].mean(),V_[:,1].mean(),0]); c=np.array([0,0,zc+(Hh[:,2].max()-zc)*.46]); hc=Hh.mean(0); co=hc+(Hh-hc)*.62; base=np.array([[math.cos(a)*.22,math.sin(a)*.22,zc] for a in np.arange(4)*math.pi/2]); W=np.concatenate([co,base])
        o.append('%s={c="arbol",x=%.2f,y=%.2f,z=%.2f,cx=0,cy=0,cz=0,zc=%.2f,hx=%.2f,hy=%.2f,hz=%.2f,hr=%.2f,p={{%.2f,%.2f,%.2f,%.2f,%.2f,%.2f,{%s}}}}'%(n,*np.ptp(P.reshape(-1,3),0),zc,*hc,float(np.percentile(np.linalg.norm(Hh-hc,axis=1),80)),*c,.6,.6,Hh[:,2].max()-zc,apoyo(W,c)))
    return ',\n'.join(o)
# ─── árboles: el corte astillado
ALB=[h('#d9b27a'),h('#c89a5e'),h('#e6c795')]
def arbol_caras(n):
    import verde; T=verde.arbol_(n,0); tipo=verde.ES[n][3]; tr=dict(palma=[0],pino=[1]).get(tipo,list(range(1,len(T)))); ho=[i for i in range(len(T)) if i not in tr]; zc=1.35 if tipo=='palma' else 1.05
    P=np.concatenate([t for t,_ in T]); C=np.concatenate([np.repeat(np.asarray(c)[:,None],3,1) for _,c in T]); q=np.concatenate([np.full(len(t),i) for i,(t,_) in enumerate(T)]); return P,C,q,np.isin(q,ho),zc
def arbol(n): # -> lista (bytes, nivel) de tocón 3, tronco 4 y hojas 5
    rg=random.Random(n+'x'); P,C,q,H,zc=arbol_caras(n); n_=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); l=np.linalg.norm(n_,axis=1); ok=l>1e-9; P,C,q,H,n_=P[ok],C[ok],q[ok],H[ok],n_[ok]/l[ok][:,None]; N=np.repeat(n_[:,None],3,1); f=sombra(P,N,-.17); f[H]=np.clip(f[H]*1.02,.5,1.12); C=tinta(C,f)
    out=[]; Pt,Ct,Nt=P[~H],C[~H],N[~H]
    def corta(arr): # arr: +1 lo de arriba, -1 lo de abajo
        PP,CC,NN=[],[],[]
        for p,c,nn in zip(Pt,Ct,Nt):
            d=(p[:,2]-zc)*arr; V=[]
            for i in range(3):
                j=(i+1)%3
                if d[i]>=0: V.append((p[i],c[i]))
                if (d[i]>=0)!=(d[j]>=0): k=d[i]/(d[i]-d[j]); V.append((p[i]+(p[j]-p[i])*k,c[i]+(c[j]-c[i])*k))
            for i in range(1,len(V)-1): PP.append([V[0][0],V[i][0],V[i+1][0]]); CC.append([V[0][1],V[i][1],V[i+1][1]]); NN.append(nn[0])
        return PP,CC,NN
    pr=[]
    for p in Pt:
        for i in range(3):
            a,b=p[i],p[(i+1)%3]
            if (a[2]-zc)*(b[2]-zc)<0: pr.append(a+(b-a)*((zc-a[2])/(b[2]-a[2])))
    pr=np.array(pr); cen=pr.mean(0); r=float(np.linalg.norm(pr[:,:2]-cen[:2],axis=1).max())
    def astillas(arr,PP,CC,NN,alto):
        m=11
        for i in range(m): # la corteza desgarrada y la madera clara de adentro
            for rr,al,co in((r*1.02,alto,None),(r*.62,alto*.75,1)):
                if co and i%2: continue
                a0,a1=2*math.pi*(i-.15)/m,2*math.pi*(i+1.15)/m; am=(a0+a1)/2+rg.uniform(-.2,.2); z=arr*al*rg.uniform(.35,1.15); A=cen+np.array([math.cos(a0)*rr,math.sin(a0)*rr,-arr*.06]); B=cen+np.array([math.cos(a1)*rr,math.sin(a1)*rr,-arr*.06]); X=cen+np.array([math.cos(am)*rr*.9,math.sin(am)*rr*.9,z]); w=osc(rg.choice(ALB),rg.uniform(.8,1.05)); cor=osc(h('#6b4c34'),.85); o=np.array([math.cos(am),math.sin(am),.15*arr])
                for tri,c,s in(((A,B,X),cor if co is None else w,1),((B,A,X),w,-1)):
                    if arr<0: tri=(tri[1],tri[0],tri[2])
                    PP.append(list(tri)); CC.append([osc(c,.8),osc(c,.8),osc(c,1.15)]); NN.append(o*s/np.linalg.norm(o))
        for i in range(m): a0,a1=2*math.pi*i/m,2*math.pi*(i+1)/m; A=cen+np.array([math.cos(a0)*r,math.sin(a0)*r,0]); B=cen+np.array([math.cos(a1)*r,math.sin(a1)*r,0]); PP.append([cen,A,B] if arr>0 else [cen,B,A]); CC.append([osc(ALB[1],.7),osc(ALB[0],.95),osc(ALB[0],.95)]); NN.append(np.array([0,0,float(arr)]))
        return PP,CC,NN
    ar=lambda X:(np.array(X[0],float),np.repeat(np.array(X[2],float)[:,None],3,1),np.array(X[1],float))
    p,nn,c=ar(astillas(1,*corta(-1),.42)); out.append(pieza(p,nn,c,2,3)); p,nn,c=ar(astillas(-1,*corta(1),.34)); out.append(pieza(p,nn,c,2,4)); out.append(pieza(P[H],N[H],C[H],2,5)); return out
# ─── suelo reventado
TOP=[h('#54565a'),h('#b3aea3'),h('#69a043'),h('#d8c08a')]; TIE=[h('#7d5c43'),h('#8d6a4b'),h('#9c7857'),h('#6a4c38')]; PIE=[h('#7d7a74'),h('#6a6762'),h('#918c82')]; ARE=[h('#c7a96f'),h('#b8985f'),h('#d6bc84')]
def plano(T,C,luz=True): # triángulos con cara plana y luz propia (cielo arriba, tierra abajo)
    P=np.array(T,float); C=np.array(C,float); n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); l=np.linalg.norm(n,axis=1); ok=l>1e-9; P,C,n=P[ok],C[ok],n[ok]/l[ok][:,None]; f=.62+.30*np.clip(n[:,2],-1,1)+.14*np.clip(n@np.array([-.6,-.6,.5]),0,1); C=np.clip(C*f[:,None,None],0,1) if luz else C; return P,np.repeat(n[:,None],3,1),C
def tierra(rg,t): return osc(rg.choice(ARE if t==3 else TIE if rg.random()<.74 else PIE),rg.uniform(.82,1.18))
def losa(t,v): # pedazo de calle arrancado: arriba el pavimento, abajo la tierra
    rg=random.Random('losa%d%d'%(t,v)); n=rg.choice((6,7,8)); a0=rg.random()*6; A=[a0+2*math.pi*(i+rg.uniform(-.28,.28))/n for i in range(n)]; R=[rg.uniform(.42,.66) for _ in range(n)]; gr=.10 if t<2 else .07
    an=[[(math.cos(a)*r*k+rg.uniform(-e,e),math.sin(a)*r*k*.86+rg.uniform(-e,e),z+rg.uniform(-e,e)) for a,r in zip(A,R)] for k,z,e in((1,0,.0),(1.0,-gr,.012),(1.03,-gr-.13,.05),(.70,-.42,.07))]; T=[];C=[]; top=TOP[t]; ce=(0,0,.015); pu=(rg.uniform(-.1,.1),rg.uniform(-.1,.1),-.60)
    for i in range(n):
        j=(i+1)%n; k=osc(top,rg.uniform(.92,1.08)); T.append((ce,an[0][i],an[0][j])); C.append((k,osc(k,.95),osc(k,.95)))
        for q in range(3):
            a,b,c,d=an[q][i],an[q][j],an[q+1][i],an[q+1][j]; co=osc(top,1.18 if t<2 else .8) if q==0 else tierra(rg,t); c2=osc(co,.8 if q else .92); T+=[(a,c,b),(b,c,d)]; C+=[(co,c2,co),(osc(co,.94),osc(c2,.94),osc(c2,.94))]
        co=osc(tierra(rg,t),.85); T.append((an[3][i],pu,an[3][j])); C.append((co,)*3)
    return plano(T,C)
def muro(t,v): # pared de tierra que se levanta: dientes partidos, capas de tierra y la costra del piso pegada arriba
    rg=random.Random('muro%d%d'%(t,v)); nx,nz=10,6; W=1.35; Hh=[]; di=[rg.uniform(.55,1.) for _ in range(5)]; di[2]=1.
    for i in range(nx+1): u=i/nx; e=u*4; j=min(int(e),3); q=e-j; Hh.append((di[j]*(1-q)+di[j+1]*q)*(.40+.60*math.sin(math.pi*min(max(u,0.03),.97))**.55)*(rg.uniform(.94,1.1) if i%2 else rg.uniform(.62,.82)))
    SO=[(.40,.275,.175),(.47,.335,.215),(.335,.225,.145),(.53,.40,.27)] if t!=3 else [(.72,.60,.40),(.78,.66,.46),(.64,.52,.33)]
    g=lambda s,i,k:np.array([(i/nx-.5)*W*(1-.16*(k/nz)**2)+(rg.uniform(-.03,.03) if 0<i<nx else 0),s*(.15-.105*(k/nz)**1.1)*(1-.7*abs(i/nx*2-1)**3)+rg.uniform(-.028,.028)+.05*math.sin(i*1.3+v),Hh[i]*k/nz+(rg.uniform(-.03,.03) if 0<k<nz else 0)]); F=[[g(-1,i,k) for k in range(nz+1)] for i in range(nx+1)]; B=[[g(1,i,k) for k in range(nz+1)] for i in range(nx+1)]; T=[];C=[]; top=TOP[t]
    def cara(a,b,c,d,k,cos=False):
        capa=SO[min(int(k*.75+rg.random()*.8),len(SO)-1)%len(SO)]
        for tri in((a,b,c),(a,c,d)) if rg.random()<.5 else ((a,b,d),(b,c,d)):
            e=(tri[0][2]+tri[1][2]+tri[2][2])/3; co=osc(capa,rg.uniform(.80,1.18)*(.72+.4*min(e,1))); co=osc(top,rg.uniform(1.0,1.25)) if k>=nz or k==nz-1 and cos and rg.random()<.62 else co; T.append(tri); C.append(tuple(osc(co,.78+.34*min(1,q[2])) for q in tri))
    for i in range(nx):
        for k in range(nz): cara(F[i][k],F[i+1][k],F[i+1][k+1],F[i][k+1],k,True); cara(B[i+1][k],B[i][k],B[i][k+1],B[i+1][k+1],k)
        cara(F[i][nz],F[i+1][nz],B[i+1][nz],B[i][nz],nz)
    for k in range(nz): cara(B[0][k],F[0][k],F[0][k+1],B[0][k+1],k); cara(F[nx][k],B[nx][k],B[nx][k+1],F[nx][k+1],k)
    return plano(T,C)
def crater(t): # tierra removida con el borde levantado; radio 1
    rg=random.Random('crater%d'%t); n=26; an=[]; 
    for r,z,e in((.30,.004,.03),(.58,.012,.05),(.76,.055,.05),(.90,.085,.05),(1.04,.010,.07),(1.13,-.004,.08)): an.append([(math.cos(2*math.pi*i/n)*(r+rg.uniform(-e,e)),math.sin(2*math.pi*i/n)*(r+rg.uniform(-e,e)),max(z*rg.uniform(.6,1.4),-.004)) for i in range(n)])
    K=[osc(TIE[3],.42),osc(TIE[3],.62),osc(TIE[0],.95),TIE[2],mezc(TIE[1],TOP[t],.45),TOP[t]] if t!=3 else [osc(ARE[1],k) for k in(.55,.7,.9,1.1,1.05,1.1)]; T=[];C=[]
    for i in range(n):
        j=(i+1)%n; T.append(((0,0,.004),an[0][i],an[0][j])); C.append((osc(K[0],.8),K[0],K[0]))
        for q in range(5):
            a,b,c,d=an[q][i],an[q][j],an[q+1][i],an[q+1][j]; f=rg.uniform(.82,1.18); k0,k1=osc(K[q],f),osc(K[q+1],f); T+=[(a,c,b),(b,c,d)]; C+=[(k0,k1,k0),(k0,k1,k1)]
    return plano(T,C)
def mezc(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
def grieta(v): # red de grietas; radio 1. v=3: una sola fisura larga
    rg=random.Random('grieta%d'%v); T=[];C=[]; NE=(.035,.03,.028); BO=(.36,.35,.33)
    def cinta(P,W,z=.0): # línea quebrada con ancho, filo claro de un lado
        P=[np.array(p,float) for p in P]
        for i in range(len(P)-1):
            d=P[i+1]-P[i]; l=np.linalg.norm(d)
            if l<1e-6 or (v<3 and max(np.linalg.norm(P[i]),np.linalg.norm(P[i+1]))<.27): continue
            n=np.array([-d[1],d[0]])/l; w0,w1=W[i],W[i+1]; a,b,c,e=P[i]-n*w0,P[i]+n*w0,P[i+1]-n*w1,P[i+1]+n*w1; q=lambda p,z_:(p[0],p[1],z_); T.extend([(q(a,.004),q(c,.004),q(b,.004)),(q(b,.004),q(c,.004),q(e,.004))]); C.extend([(NE,)*3]*2)
            f=b+n*w0*.55; g=e+n*w1*.55; T.extend([(q(b,.010),q(e,.010),q(f,.002)),(q(f,.002),q(e,.010),q(g,.002))]); C.extend([(BO,)*3]*2)
    def rama(p,a,L,w,niv):
        n=max(2,int(L/.09)); P=[np.array(p,float)]; W=[w]; 
        for i in range(n):
            a+=rg.uniform(-.42,.42); P.append(P[-1]+np.array([math.cos(a),math.sin(a)])*L/n*rg.uniform(.7,1.3)); W.append(w*(1-(i+1)/n)**.8*rg.uniform(.75,1.25))
            if niv<2 and rg.random()<(.34 if niv==0 else .2): rama(P[-1],a+rg.choice((-1,1))*rg.uniform(.5,1.1),L*rg.uniform(.22,.45),W[-1]*.7,niv+1)
        W[-1]=0; cinta(P,W); return P
    if v==3:
        for s in(0,math.pi): rama((0,0),s,1.,.035,0)
        return plano(T,C,False)
    m=(9,11,8)[v]; a0=rg.random()*6; R=[rama((0,0),a0+2*math.pi*(i+rg.uniform(-.25,.25))/m,rg.uniform(.62,1.),rg.uniform(.022,.040),0) for i in range(m)]
    for r in(.26,.52): # aros que unen las ramas
        for i in range(m):
            if rg.random()<.62: k=max(1,int(r*len(R[i]))); a,b=R[i][min(k,len(R[i])-1)],R[(i+1)%m][min(max(1,int(r*len(R[(i+1)%m]))),len(R[(i+1)%m])-1)]; mi=(a+b)/2*rg.uniform(1.0,1.14); cinta([a,mi,b],[.012,.016,.010])
    return plano(T,C,False)
def suelo_roto():
    L=[]
    for t in range(4):
        for v in range(4): L.append(pieza(*losa(t,v),1,10*t+1+v))
        for v in range(3): L.append(pieza(*muro(t,v),1,10*t+5+v))
        L.append(pieza(*crater(t),1,10*t+8))
    for v in range(4): L.append(pieza(*grieta(v),2,41+v))
    return junta(L)
if __name__=='__main__':
    import sys,mira,cv2
