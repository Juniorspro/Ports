# fluidez.py cajas.txt [desde:hasta ...] : ¿llega todo junto?, ¿cuántas veces frena el cuerpo entero?, ¿hay contraste?
# cajas.txt, un cuadro cada 1/60 s:  «F cuadro …» y seis líneas «P n x y z r00 … r22 sx sy sz»
# (n: 1 torso, 2 cabeza, 3 brazo derecho, 4 brazo izquierdo, 5 pierna derecha, 6 pierna izquierda; studs, igual que CFrame:GetComponents()).
# Sin tramos mide todo. Los tramos van en cuadros de 60 y separan lo que está cortado por una pantalla negra.
import sys,numpy as np
from collections import defaultdict
F=[];P=defaultdict(list)
for l in open(sys.argv[1]):
    q=l.split()
    if q[0]=='F': F.append(float(q[1]))
    elif q[0]=='P': v=np.array(q[2:],float); P[int(q[1])].append(np.r_[v[:3]-v[3:12].reshape(3,3)[:,1]*v[13]*.5])   # extremo de abajo
    # torso y cabeza: base/centro alcanzan
F=np.array(F); X={k:np.array(v) for k,v in P.items()}
seg=[tuple(map(int,q.split(':'))) for q in sys.argv[2:]] or [(int(F[0]),int(F[-1]))]
nom={1:'torso',2:'cabeza',3:'mano D',4:'mano I',5:'pie D',6:'pie I'}
for a,b in seg:
    i0,i1=np.searchsorted(F,[a,b]); V={k:np.convolve(np.linalg.norm(np.diff(X[k][i0:i1],axis=0),axis=1)*60,np.ones(3)/3,'same') for k in X}
    tot=sum(V[k] for k in (1,2,3,4)); T=(b-a)/60
    # frenadas: mínimo local del total por debajo del 25 % de los picos vecinos
    pk=[i for i in range(4,len(tot)-4) if tot[i]==tot[i-4:i+5].max() and tot[i]>4]; fr=0;cur=[]
    for p,q in zip(pk,pk[1:]):
        m=tot[p:q+1].min()
        if m<.25*min(tot[p],tot[q]): fr+=1; cur.append(a+p+int(tot[p:q+1].argmin()))
    # llegadas juntas: mínimos de velocidad de torso, cabeza y manos en ±1 cuadro
    mi={k:[i for i in range(3,len(V[k])-3) if V[k][i]==V[k][i-3:i+4].min() and V[k][max(0,i-10):i+11].max()>3] for k in (1,2,3,4)}
    j=sum(sum(any(abs(i-m)<=1 for m in mi[k]) for k in (2,3,4))>=2 for i in mi[1])
    print(f"{a}-{b}: frenadas totales {fr} ({fr/T:.2f}/s) · llegadas del torso {len(mi[1])}, acompañadas por 2+ partes en el mismo cuadro {j} ({100*j/max(1,len(mi[1])):.0f} %) · vel p50 {np.median(tot):.1f} p95 {np.percentile(tot,95):.0f} máx {tot.max():.0f} contraste {np.percentile(tot,95)/max(.1,np.median(tot)):.1f}")
    print('   en',cur)
