# Personajes y plantas propios, hechos con vóxeles chicos. Miran hacia −Y.
import numpy as np,math
from vox import *
from vox import _mat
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
# --- cualquier skin de 64×64 (tex/skin_<nombre>.png) sobre seis cajas: segunda capa inflada y brazos de 3 o 4 px según el PNG
from cajas import zona,planos,fina
def mat_piel(n):
    if D.materials.get('piel_'+n):return D.materials['piel_'+n]
    m,t,p=_mat('piel_'+n);i=t.nodes.new('ShaderNodeTexImage');i.image=D.images.load(AQ+f'/tex/skin_{n}.png');i.interpolation='Closest';t.links.new(i.outputs[0],p.inputs['Base Color']);t.links.new(i.outputs[1],p.inputs['Alpha']);p.inputs['Roughness'].default_value=.75;return m
PX={}
def opaco(piel):
    if piel not in PX:im=D.images.load(AQ+f'/tex/skin_{piel}.png',check_existing=True);PX[piel]=np.array(im.pixels[:]).reshape(64,64,4)[::-1,:,3]>.5
    return PX[piel]
def caja(nom,piel,k,cen,m=.02):
    CA,CB=planos(fina(opaco(piel)));w,d,h=CA[k][2:];co=[];uv=[];e=.03
    for C,q in((CA,-m),(CB,.5 if k=='cab' else .27)):
        x0,y0,z0=[-c-q for c in cen];x1,y1,z1=x0+w+2*q,y0+d+2*q,z0+h+2*q
        if C is CB and k=='pi':x0=-cen[0]+m
        if C is CB and k=='pd':x1=w-cen[0]-m
        F={'fr':((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1)),'at':((x1,y1,z0),(x0,y1,z0),(x0,y1,z1),(x1,y1,z1)),'de':((x0,y1,z0),(x0,y0,z0),(x0,y0,z1),(x0,y1,z1)),'iz':((x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1)),'ar':((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)),'ab':((x0,y1,z0),(x1,y1,z0),(x1,y0,z0),(x0,y0,z0))}
        for c,f in F.items():
            u,v,a,b=zona(k,c,C)
            if C is CB and (not PX[piel][v:v+b,u:u+a].any() or (k,c) in(('pi','de'),('pd','iz'))):continue
            co.append(f);uv+=[(u+e,v+b-e),(u+a-e,v+b-e),(u+a-e,v+e),(u+e,v+e)]
    M=malla(nom,np.array(co,np.float32)*U);l=M.uv_layers.new(name='uv');l.data.foreach_set('uv',np.array([(a/64,1-b/64) for a,b in uv],np.float32).reshape(-1));M.materials.append(mat_piel(piel));return M
def cuerpo(n,e=1):
    P=Pj(n,e);P.npet=0;b_=3 if fina(opaco(n)) else 4;f=lambda k,c,pa,loc:P.pon(k,caja(n+k,n,k,c),pa,loc);f('tor',(4,2,0),None,(0,0,12));f('cab',(4,4,0),'tor',(0,0,12))
    for q,b,p in((1,'bi','pi'),(-1,'bd','pd')):f(b,(b_/2,2,10),'tor',((4+b_/2)*q,0,10));f(p,(2,2,12),None,(2*q,0,12))
    return P
def gira(e=1):return cuerpo('gira',e)
def noa(e=1):return cuerpo('noa',e)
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
