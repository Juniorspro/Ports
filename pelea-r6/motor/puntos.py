"""puntos.py : motor de actuación R6 por DOS PUNTOS. Pierna = rodilla->pie, brazo = codo->mano (nunca el miembro entero desde la cadera o el hombro).
Mundo: frente -z, derecha +x. En el cuerpo: (afuera, arriba, adelante) desde el centro del torso. Tiempo en cuadros de 60 dentro de cada toma."""
import numpy as np, math
from scipy.interpolate import PchipInterpolator as PC
rad=math.radians; H=1/240
def Rx(a): c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def Ry(a): c,s=math.cos(a),math.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def Rz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def TR(g,i,l): return Ry(rad(g))@Rx(rad(-i))@Rz(rad(-l))
def rq(M):
    t=np.trace(M)
    if t>0: s=math.sqrt(t+1)*2; q=(.25*s,(M[2,1]-M[1,2])/s,(M[0,2]-M[2,0])/s,(M[1,0]-M[0,1])/s)
    else:
        i=int(np.argmax(np.diag(M))); j,k=(i+1)%3,(i+2)%3; s=math.sqrt(max(1e-12,1+M[i,i]-M[j,j]-M[k,k]))*2; q=[0]*4; q[0]=(M[k,j]-M[j,k])/s; q[i+1]=.25*s; q[j+1]=(M[j,i]+M[i,j])/s; q[k+1]=(M[k,i]+M[i,k])/s
    q=np.array(q); return q/np.linalg.norm(q)
def qr(q): w,x,y,z=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def nl(a,b,u):
    if a@b<0: b=-b
    d=min(1,a@b); o=math.acos(d)
    if o<1e-3: q=a+(b-a)*u
    else: q=(math.sin((1-u)*o)*a+math.sin(u*o)*b)/math.sin(o)
    return q/np.linalg.norm(q)
def lleva(a,b): # giro mínimo de a hacia b
    c=max(-1,min(1,a@b)); v=np.cross(a,b); s=np.linalg.norm(v)
    if s<1e-6: return np.eye(3)
    v=v/s; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+s*K+(1-c)*K@K
AB=np.array([0,-1.,0]); U=lambda v:v/(np.linalg.norm(v)+1e-9)
def loc(L,s): return np.array([L[0]*s,L[1],-L[2]],float)
def orienta(d,s,ro): # bloque que baja en la dirección d (en el cuerpo): primero cabecea, después abre; ro = giro sobre su propio eje
    d=U(d); b=math.asin(max(-1,min(1,d[0]))); a=math.atan2(-d[2],-d[1]) if abs(d[0])<.995 else 0.; return Rx(a)@Rz(b)@Ry(rad(ro*s))
# biblioteca de poses: (codo o rodilla) (mano o pie) torsión — la izquierda sale espejada
BR=dict(
 cae=(1.52,.92,-.02,1.56,-1.05,.22,8), suelto=(1.6,.80,.12,1.75,-1.08,.62,-10), guarda=(1.40,-.42,.50,.88,.95,1.95,40), guardaA=(1.52,-.30,.12,.95,.90,1.40,30), bajo_=(1.62,.30,.30,1.35,-1.15,1.60,20),
 carga=(1.62,.42,-1.15,1.42,-.30,.68,70), cargaL=(1.75,.62,-1.75,1.50,-.10,.05,80), recto=(.85,.50,1.22,.30,.55,3.15,200), palma=(.95,.15,1.15,.35,.35,3.0,120), gancho=(1.85,.45,.95,.15,.62,2.0,110), upper=(1.0,-.35,1.35,.45,1.35,2.35,150),
 atras=(1.62,.45,-.35,1.85,-.75,-1.85,-20), abre=(1.62,.70,.05,3.35,1.05,-.55,-40), abreA=(1.55,.95,.10,2.9,2.35,-.35,-60), cruza=(1.15,.10,.95,-.45,.85,1.85,60), codo=(.55,.85,1.75,1.75,.35,.25,90), arriba=(1.45,1.35,.20,1.20,3.2,.55,120),
 recoge=(1.15,-.45,.85,.15,-.05,2.15,50), cubre=(1.05,.0,1.05,.35,1.55,1.95,80), piso=(1.35,-.35,.95,1.45,-1.85,2.1,0), mira=(1.25,-.25,.55,.62,.62,2.05,150), vuela=(1.7,.35,-.6,2.55,.15,-2.2,-30))
PI=dict(cuelga=(.50,-1.0,.10,.55,-2.95,-.12,0), pliega=(.52,-.55,1.05,.55,-2.05,-.18,0), hace=(.50,-.25,1.30,.52,-1.55,-.15,0), atras=(.50,-1.15,-.05,.58,-1.95,-1.80,0), estira=(.50,-1.25,-.35,.55,-2.2,-2.1,0), rodilla=(.42,-.10,1.65,.50,-1.75,.60,0),
 patea=(.35,-.45,1.10,.20,-.05,3.05,0), pateaA=(.38,.05,1.05,.25,1.55,2.4,0), lado=(1.05,-.65,.35,3.0,-.35,.45,-70), hacha=(.32,.55,.85,.25,2.35,1.55,0), talon=(.40,-.60,1.05,.35,-1.55,2.85,0), encoge=(.55,-.35,1.15,.60,-1.75,-.45,0), medio=(.50,-.85,.55,.52,-2.65,-.25,0))
PESO=dict(lug=(36,.62,.55),gir=(30,.52,34),cab=(20,.44,55),mD=(19,.42,1.5),cD=(26,.48,1.0),mI=(17,.40,1.6),cI=(24,.48,1.1),pD=(32,.55,1.1),rD=(30,.55,.9),pI=(29,.53,1.1),rI=(28,.55,.9),tD=(16,.45,90),tI=(15,.45,90))
LAD=dict(d=1,i=-1,D=1,I=-1)
class Toma:
    """t0..t1 = lo que se ve; las claves pueden empezar antes (cuadros negativos) para entrar ya en movimiento"""
    def __init__(s,t0,t1,piso=True,vivo=1.,libre=False): s.t0=t0; s.t1=t1; s.K={}; s.G=[]; s.piso=piso; s.vivo=vivo; s.toques=[]; s.libre=libre; s.alc=[]
    def k(s,f,**q):
        for c,v in q.items():
            if isinstance(v,str): v=(BR if c in'di' else PI)[v]
            if isinstance(v,tuple) and v and isinstance(v[0],str) and v[0] not in('w','a','m'): b=(BR if c in'di' else PI)[v[0]]; v=tuple(a+(v[1+j] if j+1<len(v) else 0) for j,a in enumerate(b)) # ('guarda', +dx, ...)
            s.K.setdefault(c,[]).append((f,v))
        return s
    def golpe(s,f,w=1.): s.G.append((f,w)); return s # la pose escrita se cumple exacta
    def toca(s,f,m,otro,donde,dura=0): s.toques.append((f,m,otro,donde,dura)); s.golpe(f); return s # la punta del miembro m cae en ese punto del cuerpo del otro
def curva(L,F,n):
    L=sorted(L,key=lambda q:q[0]); x=[]; y=[]
    for f,v in L:
        if x and f<=x[-1]+1e-6: y[-1]=v; continue
        x.append(f); y.append(v)
    y=np.array(y,float).reshape(len(x),n)
    if len(x)==1: return np.repeat(y,len(F),0)
    return PC(np.array(x,float),y,axis=0)(np.clip(F,x[0],x[-1]))
def resuelve(T,corr=(),fino=False):
    """-> (t, piezas) a 60 por segundo: R[n,6,3,3], p[n,6,3], largo[n,6]"""
    f0=min([0]+[q[0][0] if False else min(a for a,_ in q) for q in T.K.values()]); f1=(T.t1-T.t0)*60; N=int(round((f1-f0)*4))+1; F=f0+np.arange(N)*.25
    P=curva(T.K['p'],F,3)
    for f,d,du in corr: # el cuerpo entero se arrima al contacto
        u=np.where(F<f,(f-F)/18,np.maximum(0,F-f-du)/22); P=P+np.array(d)[None]*(.5+.5*np.cos(np.pi*np.clip(u,0,1)))[:,None]
    G=curva(T.K['r'],F,3); C=curva(T.K.get('h',[(0,(0,0,0))]),F,3); Z=curva(T.K.get('a',[(0,(1,))]),F,1)[:,0]
    wc=np.zeros(N)
    for g,w in T.G:
        d=F-g; e=np.where(d<=0,np.interp(d,[-6,-4,-2,0],[0,.35,.72,1]),np.interp(d,[0,2,4,6],[1,.45,.12,0])); wc=np.maximum(wc,e*w)
    mi={}
    for c,s in LAD.items():
        L=sorted(T.K.get(c,[(0,BR['cae'] if c in'di' else PI['cuelga'])]),key=lambda q:q[0]); A=[]
        for f,v in L:
            j=int(np.clip(round((f-f0)*4),0,N-1)); M=TR(*G[j]); o=P[j]
            if v[0]=='w': # apoyado en el mundo
                x,z,g=v[1:4]; k=loc(v[4:7],s); e=np.array([x,v[7] if len(v)>7 else 0,z]); q=M@k+o; ax=U(e-q); fr=Ry(rad(g)); qm=lleva(AB,ax)@fr; l=M.T@(e-o); A.append((f,l,k,e,1.,rq(M.T@qm),rq(qm)))
            else:
                if v[0]=='a': # la punta va a un punto del mundo; el codo o la rodilla caen sobre esa línea, corridos (afuera, arriba)
                    br=c in'di'; ob=np.array(v[1:4],float); sh=o+M@np.array([s*(1. if br else .5),.55 if br else -1.,0]); d=ob-sh; L_=np.linalg.norm(d); T.alc.append((f,c,L_)); L_,ob=(3.3,sh+d/L_*3.3) if L_>3.3 else (L_,ob); k=sh+(ob-sh)*max(0,(L_-2)/L_)+(M[:,0]*s*v[4]+np.array([0,v[5],0]))*(.3+max(0,3.2-L_)); l=M.T@(ob-o); k=M.T@(k-o); ro=v[6]
                elif v[0]=='m': Q=Ry(rad(v[1])); k=M.T@(Q@loc(v[2:5],s)); l=M.T@(Q@loc(v[5:8],s)); ro=v[8] # puntos dichos mirando al rival, gire como gire el pecho
                else: k,l,ro=loc(v[:3],s),loc(v[3:6],s),v[6]
                q=orienta(l-k,s,ro); A.append((f,l,k,M@l+o,0.,rq(q),rq(M@q)))
        fs=[a[0] for a in A]; mi[c]=dict(l=curva([(a[0],a[1]) for a in A],F,3),k=curva([(a[0],a[2]) for a in A],F,3),w=curva([(a[0],a[3]) for a in A],F,3),s=curva([(a[0],a[4]) for a in A],F,1)[:,0],fs=fs,A=A)
        mi[c]['u']=curva([(a[0],float(j)) for j,a in enumerate(A)],F,1)[:,0]
    S={}
    def sigue(n,u,fijo):
        r=S.get(n)
        if r is None: S[n]=[u.copy(),np.zeros(len(u)),u.copy()]; return u
        w,z,m=PESO[n]; x,v,u0=r; v=v+((u-x)*(w*w)-v*(2*z*w))*H; x=x+v*H; d=x-u; e=np.linalg.norm(d)
        if e>m: x=u+d/e*m
        if fijo>0: p=1. if fijo>.999 else 1-(1-fijo)**.5; x=x+(u-x)*p; v=v+((u-u0)/H-v)*p*.5
        r[0],r[1],r[2]=x,v,u.copy(); return x
    onda=lambda f,s,k: math.sin(f/60*5.2*.55+s*1.7+k*2.1)*.6+math.sin(f/60*2.1+s*3.1+k)*.5+math.sin(f/60*9.3*.5+s*.9+k*4)*.18
    out=[]; ant={}; gi=dict(d=0.,i=0.)
    for n in range(N):
        f=F[n]; W=wc[n]; vv=T.vivo*(1-W)
        pos=sigue('lug',P[n]+vv*np.array([.03*onda(f,9,0),.028*math.sin(f/60*4.2),.03*onda(f,9,2)]),W); an=sigue('gir',G[n]+vv*np.array([1.2*onda(f,1,0),-1.4*math.sin(f/60*4.2)+1.0*onda(f,1,1),1.0*onda(f,1,2)]),W); M=TR(*an)
        ca=sigue('cab',C[n]+vv*np.array([1.8*onda(f,4,0),1.2*onda(f,4,1),1.4*onda(f,4,2)]),W*.3)
        a=Z[n]; R=[M]; O=[pos]; LA=[a]
        cu=pos+M@np.array([0,a,0]); g=(an[1]+180)%360-180; kk=min(1,max(0,(abs(g)-48)/30)); kk=kk*kk*(3-2*kk) if not T.libre else 1.
        rel=max(-68,min(68,(ca[0]-an[0]+180)%360-180)); Hm=Ry(rad(an[0]+rel))@Rx(rad(-max(-80,min(80,ca[1]))))@Rz(rad(-ca[2]))
        if kk>0: Hr=M@Ry(rad(rel))@Rx(rad(-max(-45,min(45,ca[1]*.6))))@Rz(rad(-ca[2])); Hm=Hr if kk>=1 else qr(nl(rq(Hm),rq(Hr),kk))
        R.append(Hm); O.append(cu+Hm@np.array([0,.6,0])); LA.append(1.)
        for c in 'diDI':
            m=mi[c]; s=m['s'][n]; lado=LAD[c]; br=c in 'di'; nm=('m' if br else 'p')+c.upper(); nk=('c' if br else 'r')+c.upper()
            pl=pos+M@m['l'][n]; e=pl+(m['w'][n]-pl)*s; k=pos+M@m['k'][n]; fj=max(W,s**2 if s<.999 else 1.)
            if br: e=e+vv*(1-s)*.055*np.array([onda(f,3+lado,0),onda(f,3+lado,1),onda(f,3+lado,2)])
            e=sigue(nm,e-pos*.82,fj)+pos*.82; k=sigue(nk,k-pos*.82,max(W,.35*s))+pos*.82
            ax=U(e-k); j=int(min(max(0,math.floor(m['u'][n])),len(m['A'])-1)); j2=min(j+1,len(m['A'])-1); u=m['u'][n]-j; A,B=m['A'][j],m['A'][j2]
            Q=M@qr(nl(A[5],B[5],u)); 
            if s>0: Q=qr(nl(rq(Q),nl(A[6],B[6],u),s)) if s<.999 else qr(nl(A[6],B[6],u))
            Q=lleva(-Q[:,1],ax)@Q
            v=(e-ant[c][0])/(4*H)/60*4 if c in ant else np.zeros(3); vr=v-(pos-ant['pos'])*4 if 'pos' in ant else v # studs por cuadro
            if br: gi[c]=max(-55,min(55,gi[c]*.96+(vr@M[:,0]*4+vr[1]*2.5)*(1-s)*(1-W*.5))); Q=Q@Ry(rad(float(sigue('t'+c.upper(),np.array([gi[c]]),0)[0])))
            est=1+min(.34,max(0,abs(vr@ax)-.55)*.42)*(1-s); la=2*est
            ant[c]=(e.copy(),); R.append(Q); ce=e-ax*(la*.5)
            h=abs(Q[1,0])*.5+abs(Q[1,1])*la*.5+abs(Q[1,2])*.5
            if T.piso and (ce[1]<h or (s>.5 and not br)): ce=ce+np.array([0,(h-ce[1])*(1 if ce[1]<h else max(0,(s-.5)*2)) if abs(m['w'][n][1])<.02 or ce[1]<h else 0,0])
            O.append(ce); LA.append(est)
        ant['pos']=pos.copy()
        if T.piso: # torso y cabeza tampoco cruzan el piso
            for q,(hx,hy,hz) in((0,(1,a,.5)),(1,(.6,.6,.6))):
                h=abs(R[q][1,0])*hx+abs(R[q][1,1])*hy+abs(R[q][1,2])*hz; O[q][1]=max(O[q][1],h)
        out.append((np.array(R),np.array(O),np.array(LA)))
    i0=int(round(-f0*4)); X=out[i0:] if fino else [out[min(N-1,i0+j*4)] for j in range(int(round(f1))+1)] # fino: 240 muestras por segundo, para camara lenta y smears
    return [np.array([x[q] for x in X]) for q in range(3)]

def pto(p,r,l): # punto del mundo pegado a un cuerpo: l=(derecha, arriba, adelante)
    return tuple(np.array(p,float)+TR(*r)@np.array([l[0],l[1],-l[2]],float))
# ───── ayudas para escribir guiones cortos
def w(*a): return ('w',)+a          # pie o mano APOYADOS en el mundo: x, z, giro, rodilla(afuera, arriba, adelante)[, altura]
def m(g,*k): return ('m',g)+k       # puntos dichos mirando al rumbo g, gire como gire el pecho: codo(3), mano(3), torsión
def a(o,af=.25,ar=-.2,giro=0): return ('a',)+tuple(o)+(af,ar,giro)   # la punta va a un punto del mundo; el codo cae sobre esa línea
def queda(T,f0,f1):
    """aguanta la pose de f0 hasta f1: lo que sigue sale de golpe (sin aguante no hay smear)"""
    for c,L in T.K.items():
        v=[x for g,x in L if abs(g-f0)<.01]
        if v: L.append((f1,v[-1]))
    return T
