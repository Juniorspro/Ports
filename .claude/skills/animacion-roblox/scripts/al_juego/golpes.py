"""golpes.py estilo|todos [--hoja] : guiones cortos de golpes (ejercicios/golpes/<estilo>.txt) → poses R6 por cuadro (sal/<estilo>.pkl), con control de alcance y hoja de revisión rápida (sin Blender render).
Formato:  = nombre fin contacto[,contacto…] [alcance alto]     y debajo líneas  cuadro [curva] | canal números | …
Coordenadas del personaje: t derecha frente alto giro inclina ladea · D/I derecha frente alto giro [s f u] (pie plantado en el piso) · D^ I^ d i como en el motor. El cuadro 0 es la guardia del estilo (se pone solo) y al final vuelve a ella (salvo «sinvuelta»)."""
import sys,os,pickle,re; AQ=os.path.dirname(os.path.abspath(__file__)); K=os.path.dirname(AQ); EJ=os.path.join(os.path.dirname(K),'ejercicios'); sys.path.insert(0,K)
import numpy as np, cv2, warnings; warnings.filterwarnings('ignore')
from rig import *
import poses_estilos as PE
def neg(l):                                                         # derecha/frente → coordenadas del motor
    P=l.split('|'); o=[P[0]]
    for c in P[1:]:
        a=c.split(); m=a[0]
        if m[0]=='t' or m[0] in 'DI' and '^' not in m:
            a[1]=str(-float(a[1])); a[2]=str(-float(a[2]))
            if m[0] in 'DI': a[0]=m.replace('@','')+'@'
        o.append(' '+' '.join(a)+' ')
    if any(x.split()[0][0]=='t' for x in P[1:]) and not any(x.split()[0][0]=='h' for x in P[1:]):  # la cabeza queda clavada en el rival: compensa lo que gira el torso
        a=next(x for x in P[1:] if x.split()[0][0]=='t').split(); en=lambda v:(v+180)%360-180; g=max(-85,min(85,-en(float(a[4])))); o.append(f' h {g:.0f} {max(-60,min(60,6-.75*en(float(a[5])))):.0f} {-.6*en(float(a[6])):.0f} ')
    return '|'.join(o)
def guardia(k):
    k='calle' if k=='nv' else k
    l=PE.linea('A',0,0,0,PE.E[k],1)[0]; return l.split(' | ',1)[1]
def texto(k):                                                      # «> nuevo = estilo.golpe» copia el guion de otro estilo (se cocina con la guardia de éste)
    o=[]
    for l in open(f'{EJ}/golpes/{k}.txt',encoding='utf8'):
        if l[0]!='>': o.append(l); continue
        nu,vi=[x.strip() for x in l[1:].split('#')[0].split('=')]; e,vi=vi.split('.'); en=False
        for x in open(f'{EJ}/golpes/{e}.txt',encoding='utf8'):
            if x[0]=='=': en=x.split()[1]==vi; x=x.replace(vi,nu,1) if en else x
            if en: o.append(x)
    return o
def lee_golpes(k):
    L=[]; g=guardia(k)
    for l in texto(k):
        l=l.split('#')[0].strip()
        if not l: continue
        if l[0]=='=':
            a=l[1:].split(); L.append(dict(n=a[0],fin=int(a[1]),h=[int(x) for x in a[2].split(',')],al=[float(x) for x in a[3:5]] if len(a)>4 and a[3][0].isdigit() else None,sv='sinvuelta' in a,t=[])); continue
        a=l.split('|',1); q=a[0].split(); L[-1]['t'].append((int(q[0]),q[1] if len(q)>1 else 's',a[1]))
    for G in L:
        o=[f'0 A s | {g}']+[neg(f'{f} A {c} |{r}') for f,c,r in G['t']]
        for h in G['h']: o=[re.sub(r'\| *t ',' | t! ',x) if x.split()[0]==str(h) else x for x in o]      # en el contacto el torso también se clava exacto
        if not G['sv']:                                              # la guardia del final se alcanza por el lado más corto (sin desenroscar los giros)
            def ult(c,i,v0):
                u=v0
                for x in o[1:]:
                    for q in x.split('|')[1:]:
                        a=q.split()
                        if a[0][0]==c and '^' not in a[0] and len(a)>i: u=float(a[i])
                return v0+360*round((u-v0)/360)
            g2=[]
            for q in g.split('|'):
                a=q.split()
                if a[0][0] in 'tDI': a[4]=f"{ult(a[0][0],4,float(a[4])):.2f}"
                if a[0][0]=='t': a[5]=f"{ult('t',5,float(a[5])):.2f}"
                g2.append(' '.join(a))
            o.append(f"{G['fin']} A s | {' | '.join(g2)}")
        G['txt']='\n'.join(o)
    return L
def cocina(txt,fin,l='A',cortes=(),solt=.55):
    limpia(); T=lee(txt); m=Muneco(l,'M',T,K+'/tex',(.6,.6,.6),(.2,.2,.2),fin,cortes,solt); return np.array([[np.r_[m.W[l,i,f][1],np.asarray(m.W[l,i,f][0]).ravel()] for i in range(6)] for f in range(fin+1)]),m
TAM=np.array([(2,1,2),(1.2,1.2,1.2),(1,1,2),(1,1,2),(1,1,2),(1,1,2)],float)*.5; COLS=[(60,90,230),(150,190,225),(120,170,240),(90,130,190),(90,60,40),(60,40,30)]
ESQ=np.array([(x,y,z) for x in(-1,1) for y in(-1,1) for z in(-1,1)],float); CAR=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
def pinta(im,cuerpos,p,q,fov,rol=0,rv=None):
    H,Wd=im.shape[:2]; p=np.array(p,float); q=np.array(q,float); z=(q-p)/np.linalg.norm(q-p); x=np.cross(z,(0,0,1)); x/=np.linalg.norm(x); y=np.cross(x,z); a=np.radians(rol); x,y=x*np.cos(a)+y*np.sin(a),y*np.cos(a)-x*np.sin(a); fo=H/2/np.tan(np.radians(fov)/2)
    def pr(P): d=P-p; w=np.maximum(d@z,.05); return np.stack([Wd/2+d@x/w*fo,H/2-d@y/w*fo],-1),d@z
    g=np.array([(-6,-6,0),(6,-6,0),(6,6,0),(-6,6,0)],float)
    for k in range(-8,9,2):
        for A in(((k,-10,0),(k,8,0)),((-8,k,0),(8,k,0))):
            s=np.linspace(0,1,14)[:,None]; P=np.array(A[0])*(1-s)+np.array(A[1])*s; u,w=pr(P)
            for i in range(13):
                if min(w[i],w[i+1])>.3: cv2.line(im,tuple(int(v) for v in np.clip(u[i],-4e3,4e3)),tuple(int(v) for v in np.clip(u[i+1],-4e3,4e3)),(70,72,78),1)
    if rv is not None:
        b=im.copy(); pinta(b,[(rv,(120,120,128))],p,q,fov,rol); im[:]=(im*.62+b*.38).astype(np.uint8)
    F=[]
    for W,tono in cuerpos:
        for i in range(6):
            C=W[i,:3]; R=W[i,3:].reshape(3,3); E=C+(ESQ*TAM[i])@R.T; u,w=pr(E)
            if w.min()<.1: continue
            for j,c in enumerate(CAR):
                n=np.cross(E[c[1]]-E[c[0]],E[c[2]]-E[c[0]]); ce=E[list(c)].mean(0)
                if n@(ce-C)<0: n=-n
                n/=np.linalg.norm(n)
                if n@(p-ce)<=0: continue
                l=.55+.45*max(0,n@np.array((.35,-.5,.79))); col=np.array(COLS[i] if tono is None else tono)*l; F.append((np.linalg.norm(ce-p)+.0,u[list(c)],col,i==1 and n@R[:,1]<-.9))
    for d,u,col,cara in sorted(F,key=lambda x:-x[0]):
        U=np.int32(np.clip(u,-9e3,9e3)*16); cv2.fillConvexPoly(im,U,tuple(float(v) for v in col),cv2.LINE_AA,4); cv2.polylines(im,[U],True,(20,18,24),1,cv2.LINE_AA,4)
        if cara: c=u.mean(0); cv2.circle(im,(int(c[0]),int(c[1])),3,(20,18,24),-1)
    return im
def rival(d,al=1.):                                                 # parado, de frente, a distancia d
    W=[]; I=np.eye(3)
    for x,z in((0,3),(0,4.6),(1.5,3),(-1.5,3),(.5,1),(-.5,1)): W.append(np.r_[x,-d,z,I.ravel()])
    return np.array(W)
def puntas(W):                                                      # extremos: manos y pies
    return {n:W[i,:3]-W[i,3:].reshape(3,3)[:,2]*1. for i,n in((2,'d'),(3,'i'),(4,'D'),(5,'I'))}|{'h':W[1,:3]-W[1,3:].reshape(3,3)[:,1]*.6,'t':W[0,:3]-W[0,3:].reshape(3,3)[:,1]*.5}
if __name__=='__main__':
    ks=PE.ORDEN if sys.argv[1]=='todos' else sys.argv[1].split(','); os.makedirs(AQ+'/sal',exist_ok=True)
    for k in ks:
        S={}; filas=[]
        for G in lee_golpes(k):
            W,m=cocina(G['txt'],G['fin']); S[G['n']]=dict(W=W,h=G['h'],fin=G['fin']); d,al=G['al'] or (3.,4.); av=[]
            for h in G['h']:
                P=puntas(W[h]); b=(re.findall(r'\| *([diDI])[@^>]*!',next((x for x in G['txt'].split(chr(10)) if x.split()[0]==str(h)),''))+[min(P,key=lambda n:np.hypot(-P[n][1]-(d-.6),(P[n][2]-al)*.8)+abs(P[n][0])*.5)])[0]; av.append(f"{h}:{b} frente {-P[b][1]:.1f} alto {P[b][2]:.1f} der {-P[b][0]:.1f}")
            fh=G['h'][-1]; hun=min((W[f][i][2]-abs(W[f][i][3:].reshape(3,3)[2])@TAM[i] for f in range(G['fin']+1) for i in range(6))); print(G['n'],'fin',G['fin'],'quiere',d,al,'|',' · '.join(av),'| hunde %.2f'%hun)
            if '--hoja' in sys.argv:
                hs=G['h']; pre=[max(1,hs[0]-3),hs[0]-1] if hs[0]>3 else [0,max(1,hs[0]-1)]; cu=pre+hs[:1]+([hs[1],hs[len(hs)//2],hs[-1]-1,hs[-1]] if len(hs)>2 else [hs[0]+1,hs[0]+3]+hs[1:]); cu=(cu+[fh+6,G['fin']-3,G['fin']-1])[:8]; fi=[]
                for f in cu:
                    im=np.full((200,235,3),44,np.uint8); pinta(im,[(W[min(f,G['fin'])],None)],(-10.8,.9,4.3),(0,-1.25,2.75),32,rv=rival(d)); cv2.putText(im,f"{G['n']} {f}{'*' if f in hs else ''}",(5,14),0,.42,(240,240,240) if f not in hs else (80,230,255),1,cv2.LINE_AA); fi.append(im)
                filas.append(np.hstack(fi))
        pickle.dump(S,open(f'{AQ}/sal/{k}.pkl','wb'))
        if filas: cv2.imwrite(f'{AQ}/h_{k}.jpg',np.vstack(filas),[1,88])
