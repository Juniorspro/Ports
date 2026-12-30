# Atlas propio de 16×16 por cara: cada bloque tiene arriba, costado y abajo. Todo pintado acá.
import numpy as np,cv2
P=16;R=np.random.RandomState(7)
def h(s):s=s.lstrip('#');return np.array([int(s[i:i+2],16) for i in(0,2,4)],np.float32)/255
def ruido(k,amp):  # manchas chicas de k px
    n=R.rand(P//k,P//k);return np.kron(n,np.ones((k,k)))[...,None]*amp*2-amp
def base(c,a=.05,b=.035):return (h(c)[None,None]*(1+ruido(2,a)+ruido(4,b))).clip(0,1)
def pasto(c1,c2,c3):  # brotes en «v» repartidos en diagonal, no ruido suelto
    t=base(c1,.05,.05)
    for i in range(4):
        for j in range(4):
            x=(i*4+(j%2)*2+R.randint(0,2))%P;y=(j*4+R.randint(0,2))%P;c=h(c2 if R.rand()<.6 else c3)
            t[y,x]=c;t[(y-1)%P,(x-1)%P]=c*.96;t[(y-1)%P,(x+1)%P]=c*.96
    return t
def costado(tierra,c1,c2,hojas=5):  # festón redondeado que cuelga sobre la tierra
    t=base(tierra,.07,.05)
    for x in range(P):
        k=int(round(hojas-1.6+2.2*abs(np.sin((x+.5)*np.pi/8))));t[:k,x]=h(c1)*(1+.05*R.randn());t[k-1,x]=h(c2)*.86
        if k<P-1:t[k,x]*=.72
    for _ in range(5):
        x,y=R.randint(0,14),R.randint(9,15);t[y,x:x+2]=t[y,x:x+2]*1.22
    return t.clip(0,1)
def arena(c,o):
    t=base(c,.03,.03)
    for j in range(0,P,4):
        for x in range(P):t[(j+int(round(1.2*np.sin(x*np.pi/8))))%P,x]=h(o)
    return t
def piedra(c,o,l):
    t=base(c,.05,.06)
    for(x0,y0,x1,y1)in((0,0,9,6),(9,0,16,8),(0,6,6,16),(6,8,16,16)):
        t[y0,x0:x1]=h(l);t[y1-1,x0:x1]=h(o);t[y0:y1,x1-1]=h(o)*1.03
    return t
def tabla(c,o,l):
    t=base(c,.04,.02)
    for j in range(0,P,4):
        t[j]=h(l);t[j+3]=h(o);x=(j*5+3)%P;t[j:j+4,x]=h(o)
    return t
def tronco(c,o,l):
    t=base(c,.05,.02)
    for x in range(P):
        if x%4==0:t[:,x]=h(o)
        if x%4==2:t[R.randint(0,8):R.randint(9,16),x]=h(l)
    return t
def anillo(c,o):
    y,x=np.mgrid[0:P,0:P]-7.5;d=np.maximum(abs(x),abs(y));t=base(c,.04,.02);t[(d.astype(int)%3)==1]=h(o);return t
def hoja(c,o,l):
    t=base(c,.10,.10)
    for _ in range(16):
        x,y=R.randint(0,15),R.randint(0,15);t[y:y+2,x:x+2]=h(l if R.rand()<.5 else o)
    return t
def liso(c,a=.02):return base(c,a,a)
def cristal(c,l):
    t=base(c,.03,.04)
    for k in(3,4,11):
        for x in range(P):t[(k+P-x)%P,x]=h(l)
    return t
def flor(b,c,m):  # pasto con florcitas
    t=pasto(*b)
    for(x,y)in((3,3),(11,5),(6,11),(13,13)):
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):t[(y+dy)%P,(x+dx)%P]=h(c)
        t[y,x]=h(m)
    return t
VD=('#6fae3a','#8ccb48','#5b9a34');T={}
def pon(n,a,c=None,b=None,em=0):T[n]=(a,a if c is None else c,(a if c is None else c) if b is None else b,em)
tie='#7a4a2e'
pon('pasto',pasto(*VD),costado(tie,VD[0],VD[1]),base(tie,.07,.05))
pon('prado',flor(VD,'#ffd23a','#7b4a1c'),costado(tie,VD[0],VD[1]),base(tie))
pon('tierra',base(tie,.08,.06))
pon('arena',arena('#f2cd86','#e0b266'));pon('duna',arena('#ef9f54','#d97f3e'),base('#d9803f',.05,.05))
pon('nieve',liso('#f4f9ff',.015),costado('#8fa7c4','#f4f9ff','#dfeaf8',6),base('#8fa7c4'))
pon('hielo',cristal('#a6dcf6','#d9f4ff'));pon('piedra',piedra('#8d8f9c','#6d6f7e','#a9abb8'))
pon('noche',pasto('#3f3f86','#6a63c4','#34346f'),costado('#2c2550','#3f3f86','#6a63c4'),base('#2c2550'))
pon('lila',flor(('#8d6bd0','#b892f0','#7757b8'),'#fff0c8','#ffb84a'),costado('#4b3476','#8d6bd0','#b892f0'),base('#4b3476'))
pon('rosa',flor(('#f29bb7','#ffc2d4','#e4809f'),'#fff3d6','#ffb84a'),costado('#a45a63','#f29bb7','#ffc2d4'),base('#a45a63'))
pon('tabla',tabla('#c98c4d','#9b6432','#dba465'));pon('tronco',tronco('#7d5230','#5c3a20','#94663e'),None);T['tronco']=(anillo('#c99a62','#9b6c3c'),T['tronco'][1],anillo('#c99a62','#9b6c3c'),0)
pon('hoja',hoja('#5fa03a','#4a8630','#86c552'));pon('hojaO',hoja('#f2a52c','#d9801f','#ffc64c'));pon('hojaR',hoja('#f58fb2','#de6f97','#ffb9d0'));pon('hojaN',hoja('#4b4aa6','#3a3888','#6f6cd6'))
pon('nube',liso('#ffffff',.01));pon('luna',piedra('#ffe7a0','#f0cb74','#fff4c8'));pon('negro',liso('#15131c',.05));pon('blanco',liso('#f3f0ea',.01))
pon('amar',piedra('#ffc62e','#f0a512','#ffdf6a'));pon('brasa',cristal('#ff7a1e','#ffd04a'),em=2.2);pon('luz',cristal('#ffe9a8','#fffbe6'),em=5);pon('menta',piedra('#57cdb6','#36a893','#8ae6d3'));pon('teja',tabla('#e2603f','#b8432a','#f28460'));pon('carbon',piedra('#3a3550','#282439','#514b6b'));pon('crema',piedra('#f6e3bd','#dfc592','#fff3d8'))
N={n:i for i,n in enumerate(T)}
if __name__=='__main__':
    C=16;F=8;A=np.zeros((F*P,C*P*1,3),np.float32);E=np.zeros_like(A);k=0;UV=[]
    for n,(a,c,b,e)in T.items():
        for t in(a,c,b):
            r,q=divmod(k,C);A[r*P:r*P+P,q*P:q*P+P]=t;E[r*P:r*P+P,q*P:q*P+P]=t*(e>0);k+=1
    assert k<=C*F,k
    cv2.imwrite('tex/atlas.png',(A[...,::-1]*255).clip(0,255).astype(np.uint8));cv2.imwrite('h/atlas.png',cv2.resize((A[...,::-1]*255).clip(0,255).astype(np.uint8),None,fx=6,fy=6,interpolation=0));print(k,len(T))
    ee=np.zeros_like(A);k=0
    for n,(a,c,b,e)in T.items():
        for t in(a,c,b):
            r,q=divmod(k,C);ee[r*P:r*P+P,q*P:q*P+P]=t*min(1,e/5);k+=1
    cv2.imwrite('tex/atlas_e.png',(ee[...,::-1]*255).clip(0,255).astype(np.uint8))
