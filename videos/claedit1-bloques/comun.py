from pj import *
P=60/65;B=lambda k:k*P;FPS=24
cl=lambda x,a=0.,b=1.:min(b,max(a,x));mix=lambda a,b,k:a+(b-a)*k;li=lambda a,b,x:cl((x-a)/(b-a))
ss=lambda a,b,x:(lambda k:k*k*(3-2*k))(li(a,b,x));oq=lambda x,p=4:1-(1-cl(x))**p;ei=lambda x,p=3:cl(x)**p
def io(x,p=3):x=cl(x);return .5*(2*x)**p if x<.5 else 1-.5*(2-2*x)**p
def bk(x,s=1.7):x=cl(x);return 1+(s+1)*(x-1)**3+s*(x-1)**2
def re(x,f=2.4,a=5.):return 0. if x<=0 else 1-math.exp(-a*x)*(math.cos(6.2832*f*x)+a/(6.2832*f)*math.sin(6.2832*f*x))
gol=lambda t,t0,k=9:0. if t<t0 else math.exp(-(t-t0)*k)
mz=lambda a,b,k:tuple(mix(x,y,k) for x,y in zip(a,b))
mc=lambda a,b,k:mz(hx(a) if isinstance(a,str) else a,hx(b) if isinstance(b,str) else b,k)
def mano(t,a=1.):return(a*.03*(math.sin(t*2.1)+.5*math.sin(t*5.3+1)),a*.02*math.sin(t*3.1+2),a*.025*(math.sin(t*2.6+.7)+.4*math.sin(t*6.1)))
def V3(a,b):return tuple(x+y for x,y in zip(a,b))
class Cam:
    def __init__(s,lente=35,rel=0,crel='#ffffff',tam=3,pos=(-1.6,1.4,.6)):
        s.o=camara(lente);s.l=None
        if rel:
            l=D.lights.new('rel','AREA');l.energy=rel;l.size=tam;l.color=hx(crel);s.l=ob('rel',l,s.o,pos);s.lp=pos;s.lk=l
    def v(s,p,q,giro=0,lente=None,t=0,m=0):
        if m:p=V3(p,mano(t,m));q=V3(q,mano(t+9,m*.6))
        mira(s.o,p,q,giro)
        if lente:s.o.data.lens=lente
# --- poses
def petalos(p,t,ab=0,am=5,f=3.):
    for i in range(getattr(p,'npet',0)):p.g(f'pe{i}',ab+am*math.sin(t*f*2+i*1.3),0,0);p.g(f'pf{i}',ab*.9-4+am*math.sin(t*f*2+i*1.7+2),0,0)
def capa(p,t,x=0,am=4):
    for k in('ci','cd','capa'):
        if k in p.p:p.g(k,x*(1.15 if k=='capa' else .30)+am*(1 if k=='capa' else .7)*math.sin(t*7+len(k)+(k=='cd')*.6),0,2*math.sin(t*5) if k=='capa' else 0)
def reset(p):
    for k in('tor','cab','bi','bd','pi','pd'):p.g(k)
def quieto(p,t,mir=0,inc=0):
    reset(p);r=math.sin(t*2.6);p.g('tor',1.5*r,0,0,(0,0,.12*r));p.g('cab',inc+2*math.sin(t*2.6-.6),1.5*math.sin(t*1.3),mir);p.g('bi',3*r,-4-2*r,0);p.g('bd',-3*r,4+2*r,0);petalos(p,t,0,3,1.);capa(p,t,0,3)
def corre(p,t,f=2.6,a=1.,inc=14):
    w=t*f*6.2832;s,c=math.sin(w),math.cos(w);p.g('tor',inc*a,0,6*s*a,(0,0,1.6*abs(c)*a));p.g('cab',-inc*.75*a+4*math.sin(2*w)*a,3*s*a,-5*s*a);p.g('pi',54*s*a);p.g('pd',-54*s*a);ba=lambda v:v*(.70 if v<0 else 1);p.g('bi',ba(-54*s*a),-16,0);p.g('bd',ba(54*s*a),16,0);petalos(p,t,-16*a,8,5);capa(p,t,42*a,12)
def sienta(p,t,mir=0,inc=0):
    reset(p);p.g('tor',-6,0,0,(0,0,-6));p.g('cab',4+inc+2*math.sin(t*2.4),2*math.sin(t*1.2),mir);p.g('pi',-84+10*math.sin(t*2.2),0,4,(0,0,-6));p.g('pd',-84-10*math.sin(t*2.2),0,-4,(0,0,-6));p.g('bi',14,-14,0);p.g('bd',14,14,0);petalos(p,t,0,3,1.);capa(p,t,0,2)
def salta(p,t,k,ab=1):  # k: 0 agachado → 1 estirado
    p.g('tor',mix(26,-10,k),0,0,(0,0,mix(-2.6,0,k)));p.g('cab',mix(-14,-10,k));s=mix(-74,22,k);p.g('pi',s,0,6);p.g('pd',mix(-74,-34,k),0,-6);y=mix(30,-168,k);v=mix(-18,20,k);p.g('bi',y*ab,v,0);p.g('bd',y*ab,-v,0);petalos(p,t,mix(16,-24,k),9,6);capa(p,t,mix(-6,48,k),12)
def colgado(p,t,b=0):
    p.g('tor',14+6*math.sin(t*3),0,5*math.sin(t*2.2));p.g('cab',-22,0,6*math.sin(t*1.7)+b);p.g('bi',-172,-10,0);p.g('bd',-172,10,0);p.g('pi',24+14*math.sin(t*4));p.g('pd',30-14*math.sin(t*4));petalos(p,t,-12,8,5);capa(p,t,34,12)
def monta(p,t,giro=0,arr=0):  # sentado arriba de Zum, con un brazo en alto si arr>0
    sienta(p,t,giro,2);p.g('tor',10,3*math.sin(t*2.2),0,(0,0,-6));p.g('pi',-62,0,22,(0,0,-6));p.g('pd',-62,0,-22,(0,0,-6));p.g('bi',mix(-52,-165,arr),mix(-12,26+14*math.sin(t*11),arr),0);p.g('bd',-52,12,0);petalos(p,t,-14,8,5);capa(p,t,34,12)
def alas(z,t,f=11):
    a=38*math.sin(t*f*6.2832);z.g('ai',-14,-a-8,-24);z.g('ad',-14,a+8,24);z.g('cu',6,3*math.sin(t*3),0,(0,0,1.2*math.sin(t*5)))
    for k,s in(('t1',1),('t2',-1)):z.g(k,8*math.sin(t*6+s))
# --- letras de bloques (dibujo propio 5×7)
LE={'S':'01111 10000 10000 01110 00001 00001 11110','U':'10001 10001 10001 10001 10001 10001 01110','N':'10001 11001 11101 10111 10011 10001 10001','F':'11111 10000 10000 11110 10000 10000 10000','L':'10000 10000 10000 10000 10000 10000 11111','O':'01110 10001 10001 10001 10001 10001 01110','W':'10001 10001 10001 10101 10101 11111 01010','E':'11111 10000 10000 11110 10000 10000 11111','R':'11110 10001 10001 11110 10100 10010 10001','D':'11110 10001 10001 10001 10001 10001 11110','A':'01110 10001 10001 11111 10001 10001 10001','Y':'10001 10001 01010 00100 00100 00100 00100','I':'111 010 010 010 010 010 111','G':'01111 10000 10000 10111 10001 10001 01110','H':'10001 10001 10001 11111 10001 10001 10001','T':'11111 00100 00100 00100 00100 00100 00100'}
def letra(c,blo,fondo,g=2,s=1.):
    f=LE[c].split();w=len(f[0]);V_=np.full((w,g,7),-1,np.int16)
    for k,l in enumerate(f):
        for i,q in enumerate(l):
            if q=='1':V_[i,0,6-k]=N[blo];V_[i,1:,6-k]=N[fondo]
    return bloques('le'+c,V_,(-w/2*s,-g/2*s,0),False,s),w*s
def palabra(txt,blo,fondo,y=0,z=0,s=1.,g=2,x0=0,pa=None):
    ms=[letra(c,blo,fondo,g,s) for c in txt];T=sum(w for _,w in ms)+(len(txt)-1)*s;x=x0-T/2;o=[]
    for m,w in ms:o.append(ob('L',m,pa,(x+w/2,y,z)));x+=w+s
    return o
class FlorG:  # girasol grande con pétalos que abren
    def __init__(s,u=.09,alto=30,np_=15,inc=70,cara_=False):
        s.r=ob('fg');t=cubo(3,3,alto);t[:]=0;t[:,:,::4]=1;t[0,0]=-1;t[2,2]=-1;s.t=ob('t',micro('fgt',t,['#4f9a34','#66b542'],u,(1.5,1.5,0)),s.r)
        L=cubo(5,12,1);y=np.arange(12)
        for j in y:w=[1,3,3,5,5,5,5,5,3,3,1,1][j];L[(5-w)//2:(5-w)//2+w,j,0]=0;L[2,j,0]=1
        lm=micro('fgl',L,['#4f9a34','#7cc74e'],u,(2.5,0,0));s.h=[ob('h',lm,s.r,(0,0,alto*u*k),(math.radians(24),0,math.radians(a))) for k,a in((.3,60),(.42,215),(.6,320))]
        s.c=ob('c',None,s.r,(0,0,alto*u),(math.radians(inc),0,0));d=cubo(15,15,4);i,j=np.mgrid[:15,:15]-7;q=np.hypot(i,j)
        for k,(r,a,b) in enumerate(((7.4,0,1),(6.7,0,1),(5.4,2,3),(3.2,4,2))):d[:,:,k][q<r]=np.where((i+j)%2==0,a,b)[q<r]
        s.d=ob('d',micro('fgd',d,['#6b3b14','#5a2f0f','#8a5122','#7a4519','#4a270d'],u,(7.5,7.5,0)),s.c);s.pt=[]
        def pm(l,w,cs,n):
            A=cubo(w,l,1)
            for i in range(l):
                r=i/(l-1);an=max(1,round(w*(.5+.5*math.sin(min(1,r*1.6)*1.5708))*(1 if r<.6 else 1-(r-.6)/.5)));a=(w-an)//2;A[a:a+an,i,0]=0 if i>1 else 1
            A[w//2,1:l-2,0]=2;return micro(n,A,cs,u,(w/2,0,0))
        m1=pm(13,7,['#ffc21a','#ef9a10','#ffdd5c'],'fp1');m2=pm(14,7,['#f7ad12','#d9820c','#ffcb3a'],'fp2')
        for i in range(np_):
            for m,o,z in((m1,0,1.6),(m2,.5,.4)):
                a=6.2832*(i+o)/np_;e=ob('e',None,s.c,(math.sin(a)*6.4*u,math.cos(a)*6.4*u,z*u),(0,0,-a));s.pt.append((ob('p',m,e),i+o,o))
    def abre(s,k,t=0,am=3):
        for p,i,o in s.pt:p.rotation_euler=(math.radians(mix(119-7*o,10+o*8,k)+am*k*math.sin(t*5+i*1.7)),0,math.radians(mix(12,0,cl(k))))
def isla(nom,r=5,h=7,tapa='pasto',tie='tierra',s=0):
    n=2*r+5;c=n//2;x,y,z=np.mgrid[:n,:n,:h+1];d=np.hypot(x-c,y-c)+1.6*(fbm(x/3.,y/3.,s)-.5);V_=np.full(x.shape,-1,np.int16);k=(h-z)/h;V_[(d<r*(1-k**1.5)+.3)&(z<h)]=N[tie];V_[(d<r+.3)&(z==h)]=N[tapa]
    V_[(V_==N[tie])&(rv(x,y,z+s)<.22)]=N['piedra'];return bloques(nom,V_,(-c-.5,-c-.5,-h-1),False)
CICLO={}
def campo(o,n,ar,mm,R,alt=lambda x,y:0.,ev=lambda x,y:False,es=(.8,1.3),giro=.6,cara=0):
    r=[]
    for i in range(n):
        for _ in range(20):
            x,y=R.uniform(ar[0],ar[1]),R.uniform(ar[2],ar[3])
            if not ev(x,y):break
        e=R.uniform(*es);q=ob('c',mm[i%len(mm)],o,(x,y,alt(x,y)),(0,0,cara+R.uniform(-giro,giro)),e);r.append((q,e,x,y,R.rand()))
    return r
