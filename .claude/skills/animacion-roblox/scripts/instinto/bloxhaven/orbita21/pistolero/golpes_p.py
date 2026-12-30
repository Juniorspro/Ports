"""golpes_lu.py : los 6 combos y la guardia a un módulo Luau para el juego. El cuerpo sale con brazos y piernas del largo de verdad (la mano y el pie quedan donde pegan),
el avance va aparte (rec) y cada golpe lleva su alcance medido en el dibujo."""
import sys; sys.path[:0]=["/tmp/claude-0/s/948791003206/scratchpad/"+k for k in ("ui4","ui3","pist")]
import numpy as np, base64
from scipy.ndimage import gaussian_filter1d as gau
from scipy.spatial.transform import Rotation as RO
import combos_p as K
Z=np.load('/tmp/claude-0/s/948791003206/scratchpad/pist/c.npz'); ORD=[0,1,3,2,5,4]; NOM=['b1','b2','b3','l1','l2','l3','p']; IX=dict(D=2,I=3,pD=4,pI=5,rD=4,rI=5); R180=np.diag([-1.,1,-1])
B=b''; out=[]; 
for k in ['g']+NOM:
    R,p,l=(Z[f'{k}_0_{c}'].copy() for c in 'Rpl'); n=len(p); R[np.abs(np.linalg.det(R))<.5]=np.eye(3)
    rec=np.zeros(n)
    if k!='g':
        z=-p[:,0,2]; z=z-z[0]; rec=gau(z,3.2,mode='nearest'); u=np.clip(np.arange(n)/8,0,1); rec=rec*u*u*(3-2*u); rec=np.maximum(rec,0)
        p[:,:,2]+=rec[:,None]
    for j in range(2,6): # largo de verdad: se conserva la punta
        y=R[:,j,:,1]; p[:,j]+=y*(1-l[:,j])[:,None]
    o=len(B); D=np.zeros((n,6,6),'<i2')
    for a in range(6):
        i=ORD[a]; M=R[:,i]@R180 if a>=4 else R[:,i]; q=RO.from_matrix(M).as_quat(); q*=np.where(q[:,3:]<0,-1,1)
        D[:,a,:3]=np.round(np.clip(p[:,i]*1024,-32767,32767)); D[:,a,3:]=np.round(q[:,:3]*32767)
    B+=D.tobytes(); imp=[]
    for g in K.GOLPES.get(k,[]):
        f,m,dano,al,re,fu,ti=g; f=int(f); j=IX[m[:2] if m[0] in 'pr' else m[0]]; s=1 if m.endswith('c') or m[0]=='r' else -1; c=p[f,j]+R[f,j,:,1]*s; a=-c[2]
        al_=(a+.35)/.92
        if ti=='culata': al_+=.75
        if ti=='tiro': al_=al; c=p[f,j]-R[f,j,:,1]*2.15 # la boca del caño
        imp.append('{f=%d,m=%d,dano=%g,al=%.2f,re="%s",fu=%g,q="%s",p=V(%.2f,%.2f,%.2f)}'%(f,j+1,dano,al_,re,fu,ti,*c))
        print(k,f,m,'alcance',round(a,2),'alto',round(c[1],2),'lado',round(c[0],2),'pedido',al)
    if k=='g': out.append('	g={o=%d,n=%d}'%(o,n))
    else: out.append('	{o=%d,n=%d,rec={%s},imp={%s}}'%(o,n,','.join('%.2f'%v for v in rec[::2]),','.join(imp)))
z=base64.b64encode(B).decode()
open('/tmp/claude-0/s/948791003206/scratchpad/pist/Golpes.luau','w').write('-- Los combos del pistolero ya calculados (ver pist/combos_p.py): 60 cuadros por segundo, seis piezas en el orden de BloxHaven, mirando a -Z.\nlocal V=Vector3.new\nreturn {\n'+',\n'.join(out)+',\n	b="'+z+'"}\n'); print('bytes',len(B),len(z))
