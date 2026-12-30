"""cruces.py : busca bloques metidos dentro de otros del mismo cuerpo (o del rival) mas de 0.3 studs, cuadro por cuadro."""
import sys,os,numpy as np
AQ=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQ,os.path.join(AQ,'motor')]
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): import maqueta; Q=maqueta.todo()
NO=['torso','cabeza','bD','bI','pD','pI']; H=lambda k,l:np.array([1,1,.5]) if k==0 else np.array([.6]*3) if k==1 else np.array([.5*l**-.36,l,.5*l**-.36])
def hondo(a,b,j): # cuanto entra la linea central del bloque a en el bloque b
    (Ra,pa,la),(Rb,pb,lb)=[(Q[n][0][j,k],Q[n][1][j,k],Q[n][2][j,k]) for n,k in(a,b)]; ha=H(a[1],la); s=np.linspace(-1,1,13)[:,None]; P=pa+s*Ra[:,1]*ha[1]; d=H(b[1],lb)-np.abs((P-pb)@Rb); return max(0,d.min(1).max())
pares=[((n,a),(n,b)) for n in 'AB' for a in range(2,6) for b in(0,1,2,3,4,5) if a!=b and not(b in(2,3) and a in(4,5)) and not(b>1 and b<a)]
pares=[p for p in pares if not(p[0][1]>3 and p[1][1]==0)]+[((n,a),(m,b)) for n,m in('AB','BA') for a in range(2,6) for b in range(6)]
for a,b in pares:
    T=[(f,hondo(a,b,f*4)) for f in range(0,452,2)]; m=[(f,d) for f,d in T if d>.3]
    if m:
        g=[[m[0]]]; [g[-1].append(x) if x[0]-g[-1][-1][0]<=4 else g.append([x]) for x in m[1:]]
        for q in g:
            if len(q)>=2: print(f"{a[0]}.{NO[a[1]]} dentro de {b[0]}.{NO[b[1]]}: c{q[0][0]}-{q[-1][0]} max {max(d for _,d in q):.2f}")
