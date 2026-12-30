# Personajes y plantas propios, hechos con vóxeles chicos. Miran hacia −Y.
import numpy as np,math
from vox import *
def cubo(w,d,h):return np.full((w,d,h),-1,np.int16)
def redon(A,i,r=1):  # saca las esquinas
    w,d,h=A.shape;x,y,z=np.mgrid[:w,:d,:h];q=lambda a,n:np.minimum(a,n-1-a);s=(q(x,w)<r).astype(int)+(q(y,d)<r)+(q(z,h)<r);A[(s<2)]=np.where(A[s<2]<0,i,A[s<2]);A[s>=2]=-1;return A
U=.055
class Pj:
    def __init__(s,nom,e=1):s.r=ob(nom,None,esc=e);s.p={};s.base={};s.n=nom
    def pon(s,k,m,pa=None,loc=(0,0,0),rot=(0,0,0)):
        o=ob(s.n+k,m,s.p[pa] if pa else s.r,[c*U for c in loc],rot);s.p[k]=o;s.base[k]=(o.location.copy(),Euler(rot));return o
    def g(s,k,x=0,y=0,z=0,d=(0,0,0),e=None):  # giro en grados y corrimiento en vóxeles
        o=s.p[k];l,r=s.base[k];o.rotation_euler=(r.x+math.radians(x),r.y+math.radians(y),r.z+math.radians(z));o.location=(l.x+d[0]*U,l.y+d[1]*U,l.z+d[2]*U)
        if e is not None:o.scale=(e,)*3 if np.isscalar(e) else e
def cara(A,piel,ojo,br,rub,bo,y=0,ox=(4,10),oz=5,neg=None):
    for x in ox:
        A[x:x+2,y,oz:oz+4]=ojo;A[x+1 if x<8 else x+1,y,oz+2:oz+4]=br
    A[ox[0]-2:ox[0],y,oz-2]=rub;A[ox[1]+2:ox[1]+4,y,oz-2]=rub;A[7:9,y,oz-2]=bo
# --- skins propias: cuerpo de bloques con codos y rodillas, pintado píxel por píxel (cinco tonos por color)
import colorsys
def rampa(c,s=1.):  # oscuro → claro, con corrimiento de matiz (sombra fría, luz cálida)
    r=[int(c[k:k+2],16)/255 for k in(1,3,5)];h,l,q=colorsys.rgb_to_hls(*r);o=[]
    for k,(dl,dh,ds) in enumerate(((-.17,.035,.06),(-.085,.017,.03),(0,0,0),(.065,-.012,0),(.125,-.022,-.02))):
        q0=q;q=q*(.62 if l>.8 else 1);L=min(.985,max(.02,l+dl*s*(.55+l*(.7 if l<.8 else .35))));g=colorsys.hls_to_rgb((h+dh*(1 if .15<h<.7 else -1))%1,L,min(1,max(0,q+ds)));q=q0;o.append('#'+''.join('%02x'%int(255*min(1,max(0,v))) for v in g))
    return o
def az3(x,y,z,s):return np.abs(np.sin(x*12.9898+y*78.233+z*37.719+s*4.1)*43758.5453)%1
def pinta(P,k,A,L,cen,pa,loc,rot=(0,0,0),modo='tela',s=0,liso=(),em={},T=None):  # A: región por vóxel → color de rampa
    pal=sum([rampa(c) for c in L],[]);x,y,z=np.indices(A.shape);w,d,h=A.shape;r=az3(x,y,z,s)
    if T is None:
        if modo=='pelo':T=2+1.25*np.sin(x*1.9+y*1.3+s)+.8*np.sin(x*.8-y*1.1+z*.35+s*2)+(z-h*.55)*.20+(r-.5)*1.0
        else:T=2.1+(z/max(1,h-1)-.5)*1.2+(r-.5)*.85-.9*((x==0)|(x==w-1))*(r<.55)-.6*(z==0)+.35*np.sin(x*1.3+z*.9+s)
    t=np.clip(np.round(T),0,4).astype(int);t[np.isin(A,liso)]=2;B=np.where(A>=0,A*5+t,-1).astype(np.int16);return P.pon(k,micro(P.n+k,B,pal,U,cen,em={c*5+i:v for c,v in em.items() for i in range(5)}),pa,loc,rot)
class Sk(Pj):  # codos y rodillas se doblan solos según el ángulo del hombro o la cadera
    def g(s,k,x=0,y=0,z=0,d=(0,0,0),e=None):
        Pj.g(s,k,x,y,z,d,e)
        if k in('pi','pd') and k+'2' in s.p:Pj.g(s,k+'2',(.95*-x if x<-58 else -x*.38+4) if x<0 else x*.95+3)
        if k in('bi','bd') and k+'2' in s.p:Pj.g(s,k+'2',-(8+.22*abs(x)) if abs(x)<80 and abs(y)<60 else -9)
def miembros(P,L,brazo,antebrazo,muslo,pierna,s=0,liso=(),em={}):
    for q,b,p in((1,'bi','pi'),(-1,'bd','pd')):
        pinta(P,b,brazo[::q],L,(2,2.5,5.2),'tor',(q*5.55,0,10.2),(0,math.radians(-4*q),0),s=s+q,liso=liso,em=em);pinta(P,b+'2',antebrazo[::q],L,(2,2.5,5.6),b,(0,.2,-5.),s=s+q+5,liso=liso,em=em)
        pinta(P,p,muslo[::q],L,(2.5,2.5,6.),None,(q*2.05,0,12.),s=s+q*3,liso=liso,em=em);pinta(P,p+'2',pierna[::q],L,(2.5,3.5,6.4),p,(0,.1,-5.8),s=s+q*3+7,liso=liso,em=em)
def cabeza(P,piel,iris,osc,pelo,fle,lados,nuca,cols,s=0,alto=9,extra=None,tuf=()):
    # 10×11×(8+3): la cara va en y=2 y el pelo un píxel (o dos) por delante. colores: 0 piel 1 iris 2 oscuro 3 blanco 4 rubor 5 boca 6 pelo 7 sombra de piel
    H=np.full((12,12,12),-1,np.int16);H[2:10,2:10,0:8]=0;x,y,z=np.indices(H.shape);H[2:10,2:10,0]=7;f=lambda a,b:(a+2,2,b)
    for a in(1,2,5,6):H[f(a,4)]=2;H[f(a,3)]=1
    H[f(1,3)]=3;H[f(6,3)]=3;H[f(0,2)]=4;H[f(7,2)]=4;H[f(1,2)]=4;H[f(6,2)]=4;H[f(2,4)]=1;H[f(5,4)]=1;H[f(1,5)]=2;H[f(2,5)]=2;H[f(5,5)]=2;H[f(6,5)]=2;H[f(1,4)]=2;H[f(6,4)]=2;H[f(3,1)]=5;H[f(4,1)]=5
    p=np.zeros(H.shape,bool);p[1:11,1:11,8:10]=1;p[2:10,2:10,10]=1
    for i,n in enumerate(fle):p[1+i,1,8-n:9]=1
    for j,n in enumerate(lados):p[1,1+j,8-n:9]=1;p[10,1+j,8-n:9]=1
    for i,n in enumerate(nuca):p[1+i,10,max(0,8-n):9]=1
    for a,b,c in tuf:p[a,b,c]=1
    p[1,1,9]=p[10,1,9]=p[1,10,9]=p[10,10,9]=0;H[p]=6
    for i,n in enumerate(fle):
        if 1<=i<=8 and 8-n-1>=5:H[1+i,2,8-n-1]=7
    if extra:extra(H)
    r=az3(x,y,z,s);T=np.where(H==6,2+1.3*np.sin(x*2.1+y*1.4+s)+.7*np.sin(x*.7-y*1.2+z*.3+s*2)+(z-6)*.22+(r-.5)*.9,2.2+(z-3)*.12+(r-.5)*.5);T=np.where((H==6)&(y<=1)&(z<=6),T-.5,T);return H,T
def gira(e=1):  # buzo crema con girasol estampado, pelo castaño desmechado, auriculares, cargo oscuro
    P=Sk('gira',e);L=['#fff0cf','#ffc400','#6e3a14','#34384f','#ffffff','#f6c39a','#ff8a1f','#d8c39a','#22253a'];# 0 buzo 1 amarillo 2 centro 3 pantalón 4 blanco 5 piel 6 naranja 7 sombra buzo 8 detalle
    t=cubo(10,6,12);t[0,:,:]=-1;t[-1,:,:]=-1;t[1:9]=0;t[1:9,:,0]=7;t[1:9,[0,-1],11]=-1;t[1:9,0,:]=np.where(t[1:9,0,:]>=0,0,-1);t[2:8,0,1]=7
    for i,l in enumerate(['..1..1..','.1.11.1.','.112211.','11222211','.122221.','11222211','.112211.','.1.11.1.','..1..1..'][::-1]):
        for a,c in enumerate(l):
            if c in'12':t[1+a,0,2+i]=int(c)
    t[3,0,11]=8;t[6,0,11]=8;t[1:9,5,8:11]=7;t[2:8,5,9:12]=0
    pinta(P,'tor',t,L,(5,3,0),None,(0,0,12),s=1,liso=(1,2,8))
    b=cubo(4,5,6);b[:]=0;b[:,:,1]=1;a=cubo(4,5,6);a[:]=0;a[:,:,3]=1;a[:,:,1]=7;a[:,:,0]=5;a[[0,-1],:,0]=-1;a[:,[0,-1],0]=-1
    m=cubo(5,5,7);m[:]=-1;m[:4+1]=3;m[4,1:4,1:4]=8;m[:,:,6]=3;l=cubo(5,7,7);l[:,2:]=3;l[:,2:,3]=8;l[:,1:,0:3]=4;l[:,0,0:2]=4;l[:,:,0]=6;l[:,0,1]=1;l[:,1:,2]=np.where(l[:,1:,2]>=0,1,-1);l[1:4,1,2]=4;l[:,1,3]=-1
    miembros(P,L,b,a,m,l,11,(1,));C=['#f8c8a0','#4fb548','#2a170f','#ffffff','#ffb09a','#c65f4a','#7d4a22','#dc9f78']
    H,T=cabeza(P,0,1,2,6,[5,3,2,2,3,3,2,2,4,5],[5,5,6,7,7,7,8,8,8,8],[8,8,9,9,8,9,9,8,8,8],C,3,tuf=((4,1,9),(5,3,11),(6,4,11),(4,5,11),(7,6,11),(3,7,11),(6,8,11),(8,3,11),(1,0,5),(3,0,6),(6,0,6),(10,0,5),(4,0,7),(7,0,7),(0,4,5),(11,5,4),(0,7,3),(11,8,3),(5,2,11)))
    pinta(P,'cab',H,C,(6,6,0),'tor',(0,0,11.6),liso=(1,2,3,4,5),T=T)
    A=cubo(16,5,14);x,z=np.mgrid[:16,:14];d=np.hypot((x-7.5)*1.0,(z-4)*1.05);q=(d<8.1)&(d>6.9)&(z>4);A[:,2][q]=0;A[:,1][q]=1
    for u in(0,1,14,15):A[u,0:5,1:7]=1 if u in(0,15) else 2
    A[[0,15],2,3:5]=3;A[:,[0,4],1]=-1;A[:,[0,4],6]=-1;pinta(P,'aur',A,['#ff8a1f','#ffb52e','#2b2230','#fff3d0'],(8,2.5,0),'cab',(0,.2,-.2),liso=(3,))
    P.npet=0;return P
def noa(e=1):  # buzo lavanda con luna, pelo plateado largo que se mueve, medias mangas a rayas, borcegos claros
    P=Sk('noa',e);L=['#9d87f0','#241c48','#fff4c0','#2a2547','#f4f0ff','#f6d2c4','#c9bcff','#6d57c8','#ff8fb8'];# 0 buzo 1 oscuro 2 luna 3 pantalón 4 blanco 5 piel 6 lila claro 7 sombra 8 rosa
    t=cubo(10,6,12);t[0]=-1;t[-1]=-1;t[1:9]=0;t[1:9,:,0]=7;t[1:9,[0,-1],11]=-1;t[2:8,0,1:3]=7
    for i,l in enumerate(['..222..','.22....','22...2.','22.....','22.....','.22..2.','..222..'][::-1]):
        for a,c in enumerate(l):
            if c=='2':t[1+a,0,4+i]=2
    t[3,0,10:12]=1;t[6,0,10:12]=1;t[1:9,5,8:11]=7;t[2:8,5,9:12]=0;pinta(P,'tor',t,L,(5,3,0),None,(0,0,12),s=4,liso=(1,2),em={2:.55})
    b=cubo(4,5,6);b[:]=0;b[:,:,0]=7;a=cubo(4,5,6);a[:]=1;a[:,:,2]=4;a[:,:,4]=4;a[:,:,0]=5;a[[0,-1],:,0]=-1;a[:,[0,-1],0]=-1
    m=cubo(5,5,7);m[:]=3;m[:,0,4]=7;m[:,:,0]=1;l=cubo(5,7,7);l[:,2:]=1;l[:,2:,5]=4;l[:,1:,0:4]=4;l[:,0,0:2]=4;l[:,:,0]=6;l[:,1,3]=-1;l[1:4,1,2]=8;l[:,2:,4]=6
    miembros(P,L,b,a,m,l,21,(2,8));C=['#f8d6c8','#9a6bff','#2b1b5e','#ffffff','#ffb4c8','#c2607e','#dfe4fb','#e2aca6']
    H,T=cabeza(P,0,1,2,6,[7,5,4,3,3,2,2,2,4,7],[8,8,8,8,8,8,8,8,8,8],[8]*10,C,6,tuf=((5,3,11),(6,5,11),(4,6,11),(2,0,4),(3,0,5),(1,0,6),(4,0,6),(8,0,6),(10,0,6),(0,4,6),(11,4,6),(0,6,3),(11,6,3),(5,0,7)))
    pinta(P,'cab',H,C,(6,6,0),'tor',(0,0,11.6),liso=(1,2,3,4,5),T=T)
    def mecha(w,d,h,cs):
        A=cubo(w,d,h)
        for i in range(w):n=cs[i%len(cs)];A[i,:,h-n:]=0
        return A
    for k,q in(('ci',1),('cd',-1)):pinta(P,k,mecha(2,3,13,[13,10]),[C[6]],(1,1.5,13),'cab',(q*4.7,-2.6,3.5),(0,math.radians(-3*q),0),modo='pelo',s=7+q)
    pinta(P,'capa',mecha(10,2,16,[13,15,16,14,16,15,16,14,15,13]),[C[6]],(5,1,16),'cab',(0,4.8,6.),(math.radians(5),0,0),modo='pelo',s=9)
    A=cubo(9,2,9);i,j=np.mgrid[:9,:9]-4;c=(i**2+j**2<=18)&((i-2.2)**2+(j-1.4)**2>10);A[np.repeat(c[:,None],2,1)]=0;P.pon('lun',micro('nlun',A,['#ffe58a'],U*.52,(4.5,1,4.5),em={0:1.4}),'cab',(3.6,-5.3,7.6),(0,math.radians(10),0));P.npet=0;return P
'''fin'''
def zum(e=1):  # bichito farol
    P=Pj('zum',e);b=redon(cubo(9,8,8),0,2);x,y,z=np.mgrid[:9,:8,:8];b[(b>=0)&(z<4)]=1;b[(b>=0)&(z==4)]=2;b[2,0,4:6]=3;b[6,0,4:6]=3;b[1,0,4]=5;b[7,0,4]=5;b[2,0,6]=0;b[6,0,6]=0
    P.pon('cu',micro('zcu',b,['#45b89a','#ffe27a','#2f8f78','#1d2b2a','#ffffff','#ff9d86'],U,(4.5,4,4),em={1:5.}),None)
    w=cubo(7,1,5)
    for k in range(5):n=[3,5,7,6,3][k];w[0:n,0,k]=0;w[0:n:2,0,k]=1
    P.pon('ai',micro('zai',w,['#d8fff0','#a6f0d6'],U,(0,.5,1)),'cu',(2,1,4));P.pon('ad',micro('zad',w[::-1],['#d8fff0','#a6f0d6'],U,(7,.5,1)),'cu',(-2,1,4))
    a=cubo(1,1,4);a[0,0,:3]=0;a[0,0,3]=1
    for k,s in(('t1',1),('t2',-1)):P.pon(k,micro('z'+k,a,['#2f8f78','#ffe27a'],U,(.5,.5,0),em={1:4.}),'cu',(s*2,-2,4),(math.radians(20),math.radians(18*s),0))
    return P
# --- plantas
def girasol(nom='sf',alto=16,u=.0625,r=5,det=2,inc=62,cara_=False):
    c=cubo(2*r+9,2*r+9,alto+2*r+9);m=(2*r+9)//2;return _gs(nom,alto,u,r,inc,cara_)
def _gs(nom,alto,u,r,inc,cara_):
    # tallo + dos hojas + cabeza girada; se une en una sola malla
    import bmesh
    t=cubo(1,1,alto);t[:]=0;t[0,0,::3]=1;ms=[(micro('x',t,['#4f9a34','#6fbf45'],u,(.5,.5,0)),Matrix())]
    L=cubo(6,3,1);L[0:2,1,0]=0;L[1:5,:,0]=0;L[1:6,1,0]=1
    for k,a in((.35,20),(.55,200)):ms.append((micro('x',L,['#4f9a34','#7cc74e'],u,(0,1.5,0)),Matrix.Translation((0,0,alto*k*u))@Matrix.Rotation(math.radians(a),4,'Z')@Matrix.Rotation(math.radians(-28),4,'Y')))
    n=2*r+7;c=n//2;i,j=np.mgrid[:n,:n]-c;d=np.hypot(i,j);an=np.arctan2(j,i);H=cubo(n,n,3);pe=r+2.0+1.3*np.cos(an*11);H[:,:,0][d<=pe]=0;H[:,:,0][(d<=pe)&(d>r+1.4)]=1;H[:,:,1][d<=r*.72+.2]=2;H[:,:,1][(d<=r*.72+.2)&((i+j)%2==0)]=3;H[:,:,2][d<=r*.4]=4
    if cara_:
        q=max(1,r//4);H[c-r//2:c-r//2+q,c-q:c+q,2]=5;H[c+r//2-q+1:c+r//2+1,c-q:c+q,2]=5
    ms.append((micro('x',H,['#ffc21a','#ffdc55','#7a4519','#8f5524','#5c3212','#24140a'],u,(n/2,n/2,0)),Matrix.Translation((0,0,alto*u))@Matrix.Rotation(math.radians(inc),4,'X')))
    b=bmesh.new()
    for m,M in ms:m.transform(M);b.from_mesh(m)
    o=D.meshes.new(nom);b.to_mesh(o);b.free();o.materials.append(mat_micro());return o
def mata(nom,cs=('#7cc24a','#5fa03a'),u=.0625,s=1):
    R=np.random.RandomState(s);A=cubo(9,9,9)
    for _ in range(11):
        x,y=R.randint(1,8,2);h=R.randint(3,9);A[x,y,:h]=0;A[x,y,h-1]=1
    return micro(nom,A,[cs[1],cs[0]],u,(4.5,4.5,0))
def florc(nom,c='#ff7fa6',m='#fff0a0',u=.0625):
    A=cubo(5,5,8);A[2,2,:6]=0;A[1:4,2,6]=1;A[2,1:4,6]=1;A[2,2,6]=2;A[2,2,7]=2;A[1,2,2]=0;A[3,2,3]=0;return micro(nom,A,['#4f9a34',c,m],u,(2.5,2.5,0))
def arbol(nom,hoja='hoja',tr='tronco',h=5,r=3,s=0,forma='bola'):
    n=2*r+3;V=np.full((n,n,h+2*r+2),-1,np.int16);c=n//2;x,y,z=np.mgrid[:n,:n,:V.shape[2]]
    if forma=='bola':d=np.sqrt((x-c)**2+(y-c)**2+((z-h-r*.6)*1.15)**2);V[d<r+.25+.5*rv(x,y,z+s)]=N[hoja]
    elif forma=='pino':
        a=np.maximum(0,(r+.6)*(1-(z-2)/(h+r*1.4)));a=a*(1-.35*((z%3)==0));V[(np.hypot(x-c,y-c)<a)&(z>=2)]=N[hoja]
    elif forma=='hongo':V[(np.hypot(x-c,y-c)<r+.6)&(z>=h)&(z<h+2)]=N[hoja];V[(np.hypot(x-c,y-c)<r-.6)&(z==h+2)]=N[hoja]
    V[c,c,:h]=N[tr];return bloques(nom,V,(-c-.5,-c-.5,0),False)
def nube(nom,s=0,n=(14,8)):
    R=np.random.RandomState(s);V=np.full((n[0],n[1],3),-1,np.int16);x,y=np.mgrid[:n[0],:n[1]]
    for _ in range(4):
        a,b=R.uniform(3,n[0]-3),R.uniform(2.5,n[1]-2.5);r=R.uniform(2,3.6);d=np.hypot((x-a)*.8,y-b);V[d<r,0]=N['nube'];V[d<r*.7,1]=N['nube'];V[d<r*.35,2]=N['nube']
    return bloques(nom,V,(-n[0]/2,-n[1]/2,0),False)
def corazon(nom,c=('#ff4d6d','#ff8fa3','#d42a4e'),u=.0625,em=.6):
    f=['0110110','1111111','1111111','0111110','0011100','0001000'];A=cubo(7,2,6)
    for k,l in enumerate(f):
        for i,q in enumerate(l):
            if q=='1':A[i,:,5-k]=0
    A[1:3,0,4]=1;A[4:6,0,1:3]=2;A[A==-9]=-1;A[5,0,1]=-1 if f[4][5]=='0' else 2;return micro(nom,A,list(c),u,(3.5,1,3),em={0:em,1:em*1.4,2:em*.7})
