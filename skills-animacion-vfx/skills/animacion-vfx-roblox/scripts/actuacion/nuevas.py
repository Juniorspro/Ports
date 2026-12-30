"""nuevas.py [guion…] : cocina animaciones/guiones/nuevas/*.py (60 por segundo, escritas con puntos.py) y deja
  animaciones/clips/<guion>/<clip>.rbxmx y Clips.luau (para scripts/roblox/Clip.luau)
  animaciones/tiras/<guion>.webp   una fila por combo, con el rival de palo a 3,2 studs"""
import sys,os; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQ,AQ+'/../blender']; import importlib.util,numpy as np,cv2,horno as H
from concurrent.futures import ProcessPoolExecutor as PP
SAL=os.path.join(AQ,'..','..','animaciones'); ORD=['g','b1','b2','b3','l1','l2','l3','p']; TIT=dict(g='guardia',b1='brazos 1',b2='brazos 2',b3='brazos 3',l1='piernas 1',l2='piernas 2',l3='piernas 3',p='poder'); MI=dict(D='d',I='i',pD='D',pI='I')
def carga(f): s=importlib.util.spec_from_file_location('g_'+f,f'{SAL}/guiones/nuevas/{f}.py'); G=importlib.util.module_from_spec(s); sys.modules[s.name]=G; s.loader.exec_module(G); return G
def palo(n,R0): # el rival de palo: parado, mirando al que pega
    R=np.repeat(np.diag([-1.,1,-1])[None,None],6,1).repeat(n,0); p=np.array([[0,3,-3.2],[0,4.5,-3.2],[-1.5,2.5,-3.2],[1.5,2.5,-3.2],[-.5,1,-3.2],[.5,1,-3.2]],float); return R,np.repeat(p[None],n,0),np.ones((n,6))
def fila(n,Q,golpes,k=14,w=170,h=170):
    N=len(Q[0]); f=sorted({int(round(x[0])) for x in golpes}); r=[int(x) for x in np.linspace(0,N-1,k)]
    for g in set(f)-set(r): j=min((j for j in range(len(r)) if r[j] not in f),key=lambda j:abs(r[j]-g)); r[j]=g
    I=[]; P=palo(N,Q[0])
    for i in sorted(r):
        im=np.full((h,w,3),(196,190,184),np.uint8); C=[tuple(x[i] for x in q) for q in((Q,P) if len(golpes) else (Q,))]; ce=np.array([0,2.7,-1.6 if len(golpes) else 0]); a=np.radians(104 if len(golpes) else 62); H.pinta(im,H.Cam(ce+10.8*np.array([np.sin(a),.18,-np.cos(a)]),ce),C)
        cv2.putText(im,str(i)+('*' if i in f else ''),(5,14),0,.4,(30,30,30),1,cv2.LINE_AA); I.append(im)
    r=np.hstack(I); b=np.full((20,r.shape[1],3),44,np.uint8); cv2.putText(b,f'{n}   {TIT.get(n,n)}   ({N} cuadros, * = contacto)',(6,14),0,.45,(240,240,240),1,cv2.LINE_AA); return np.vstack([b,r])
if __name__=='__main__':
    for f in sys.argv[1:] or sorted(x[:-3] for x in os.listdir(SAL+'/guiones/nuevas') if x.endswith('.py')):
        G=carga(f); go={n:[(g[0],MI.get(g[1].rstrip('c'),'d'),None) for g in L] for n,L in G.GOLPES.items()}
        with PP(4) as e: Q={n:(R,p,l) for n,R,p,l in e.map(H.uno,[(n,G.CU[n],go.get(n,[])) for n in ORD if n in G.CU])}
        d=f'{SAL}/clips/{f}'; os.makedirs(d,exist_ok=True); os.makedirs(SAL+'/tiras',exist_ok=True)
        for n,q in Q.items(): H.rbxmx(f'{d}/{n}.rbxmx',n,*q,n in G.CICLO)
        open(d+'/Clips.luau','w').write(H.luau(Q,G.CICLO)); cv2.imwrite(f'{SAL}/tiras/{f}.webp',np.vstack([fila(n,q,go.get(n,[])) for n,q in Q.items()]),[64,86])
        v=[(n,float(np.degrees(np.arccos(np.clip(np.einsum('nki,nki->nk',q[0][1:,2:,:,1],q[0][:-1,2:,:,1]),-1,1))).max())) for n,q in Q.items()]; print(f,'clips',len(Q),'giro mayor',max(v,key=lambda x:x[1]),flush=True)
