"""horno.py guion.py [salida] : resuelve los clips de un guion escrito con puntos.py, los mide, dibuja la tira de cuadros y los exporta.
Deja en la carpeta de salida:
  <clip>.jpg        tira de cuadros (mirarla SIEMPRE antes de entregar)
  <clip>.rbxmx      KeyframeSequence para el Animation Editor de Studio (el largo estirado y los smears no viajan)
  Clips.luau        ModuleScript con todos los clips a 60 por segundo, para scripts/roblox/Clip.luau
  medidas.txt       giros bruscos, pies que patinan, tramos congelados, cuadros con smear, descarga y distancia de cada contacto
El guion define:  CU={nombre: Toma}  ·  GOLPES={nombre:[(cuadro, 'd|i|D|I', (x,y,z))]}  ·  PAREJA={nombre: nombre del otro}  ·  CICLO={nombres que dan la vuelta}"""
import sys,os,math,base64,importlib.util,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor as PP
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from puntos import resuelve,rq
PZ=['Torso','Head','Right Arm','Left Arm','Right Leg','Left Leg']; MI=dict(d=2,i=3,D=4,I=5)
H0=np.array([[1,1,.5],[.6,.6,.6]]+[[.5,1,.5]]*4); NOM=['torso','cabeza','brazo D','brazo I','pierna D','pierna I']
def giro_suave(R,tope=52,fijos=()): # el bloque nunca se da vuelta en un cuadro: el salto se reparte en 9 por el camino corto
    from scipy.spatial.transform import Rotation as RO, Slerp
    for k in range(2,6):
        for _ in range(2):
            g=np.degrees(np.arccos(np.clip(np.einsum('ni,ni->n',R[1:,k,:,1],R[:-1,k,:,1]),-1,1))); fl=np.nonzero(g>tope)[0]
            for j in fl:
                A,B=max([0,j-4]+[f for f in fijos if f<=j]),min([len(R)-1,j+5]+[f for f in fijos if f>j]); u=np.linspace(0,1,B-A+1); u=u*u*(3-2*u)*.6+u*.4; R[A:B+1,k]=Slerp([0,1],RO.from_matrix(R[[A,B],k]))(u).as_matrix()
    return R
def uno(a): n,T,g=a; R,p,l=resuelve(T); return n,giro_suave(R.copy(),fijos=[int(round(x[0])) for x in g]),p,l # el cuadro del contacto no se toca
def punta(R,p,l,k): return p[:,k]-R[:,k,:,1]*l[:,k,None]
UMB=1.45 # studs por cuadro de 60: desde acá el ojo pierde la pieza y hace falta smear (el mismo umbral de scripts/roblox/Smear.luau)
def barrido(q,i): # el MISMO bloque, de su color, pasado por donde estuvo en los últimos 3 cuadros y afinándose hacia la cola
    R,p,l=q; o=[]
    if i<1: return o
    from scipy.spatial.transform import Rotation as RO, Slerp
    for k in range(2,6):
        t=punta(R[max(0,i-3):i+1],p[max(0,i-3):i+1],l[max(0,i-3):i+1],k)
        if np.linalg.norm(t[-1]-t[-2])<UMB: continue
        n=len(t)-1; sl=Slerp(np.arange(n+1),RO.from_matrix(R[i-n:i+1,k]))
        for j in range(1,13): u=n-n*j/12; a=int(min(n-1,math.floor(u))); g=1-j/14; pa=t[a]+(t[a+1]-t[a])*(u-a); M=sl(u).as_matrix(); h=l[i,k]*(.5+.5*g); o.append((k,pa+M[:,1]*h,M,h,.3+.7*g))
    return o
def mide(n,R,p,l,golpes,ciclo):
    o=[]; T=len(R)/60
    for k in range(2,6):
        g=np.degrees(np.arccos(np.clip(np.einsum('ni,ni->n',R[1:,k,:,1],R[:-1,k,:,1]),-1,1))); j=int(g.argmax()); o.append(f'{NOM[k]}: giro mayor {g[j]:.0f}° en el cuadro {j}'+(' ← ALTO' if g[j]>52 else ''))
    for k in(4,5):
        q=punta(R,p,l,k); piso=(q[1:,1]<.14)&(q[:-1,1]<.14); d=np.linalg.norm(np.diff(q[:,[0,2]],axis=0),axis=1)*piso
        if piso.any() and not ciclo: o.append(f'{NOM[k]}: corrimiento mayor con el pie en el piso {d.max():.2f} studs (cuadro {int(d.argmax())})'+(' ← PATINA' if d.max()>.12 else ''))
    V=np.stack([np.convolve(np.linalg.norm(np.diff(x,axis=0),axis=1)*60,np.ones(3)/3,'same') for x in [p[:,0],p[:,1]]+[punta(R,p,l,k) for k in(2,3)]]); tot=V.sum(0)
    pk=[i for i in range(4,len(tot)-4) if tot[i]==tot[i-4:i+5].max() and tot[i]>4]; fr=sum(tot[a:b+1].min()<.25*min(tot[a],tot[b]) for a,b in zip(pk,pk[1:])); q=0; mx=0
    for v in tot: q=q+1 if v<2.2 else 0; mx=max(mx,q)
    o.append(f'bajones de velocidad: {fr} en {T:.1f} s · tramo más largo con TODO el cuerpo quieto: {mx} cuadros'+(' ← CONGELADO' if mx>5 and golpes else ''))
    ve=[np.r_[0,np.linalg.norm(np.diff(punta(R,p,l,k),axis=0),axis=1)] for k in range(2,6)]; k=int(np.argmax([v.max() for v in ve])); sm=sorted({int(i) for v in ve for i in np.nonzero(v>UMB)[0]}); o.append(f'punta más rápida: {NOM[k+2]}, {ve[k].max():.2f} studs por cuadro en el {int(ve[k].argmax())} · cuadros con smear: {sm or "ninguno"}')
    gi=np.degrees(np.arccos(np.clip((np.einsum('nij,nij->n',R[1:,0],R[:-1,0])-1)/2,-1,1)))
    for f,c,q in golpes: # peso: cuánto tarda en cargar y cuánto en soltar (desde que la punta pasa el 20 % de su velocidad mayor)
        i=min(int(round(f)),len(R)-1); v=ve[MI[c]-2][max(0,i-14):i+1]; pi=v.max(); j=len(v)-1
        while j>0 and v[j-1]>.2*pi: j-=1
        o.append(f'descarga {c} del {f}: {len(v)-j} cuadros, punta a {pi*60:.0f} studs/s, torso girando a {gi[max(0,i-8):i+1].max()*60:.0f}°/s')
    for f,c,q in golpes: i=int(round(f)); x=punta(R,p,l,MI[c])[min(i,len(R)-1)]; d=np.linalg.norm(x-np.array(q)); o.append(f'contacto {c} en el cuadro {f}: a {d:.2f} studs del blanco'+(' ← NO LLEGA' if d>.45 else ''))
    return [f'== {n} ({len(R)} cuadros)']+['  '+x for x in o]
# ───── tira de cuadros
FAZ=((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)); NN=((-1,0,0),(1,0,0),(0,-1,0),(0,1,0),(0,0,-1),(0,0,1)); S8=np.array([[a,b,c] for a in(-1,1) for b in(-1,1) for c in(-1,1)],float)
CO=[[(60,150,245),(190,215,240),(70,165,250),(70,165,250),(170,95,50),(170,95,50)],[(110,96,120),(205,205,215),(130,112,140),(130,112,140),(70,66,84),(70,66,84)]]; PU=[[(205,228,250),(60,40,230)],[(210,210,225),(60,60,200)]]
class Cam:
    def __init__(s,o,q,f=38): s.o=np.array(o,float); z=s.o-np.array(q,float); s.z=z/np.linalg.norm(z); x=np.cross((0,1,0),s.z); s.x=x/np.linalg.norm(x); s.y=np.cross(s.z,s.x); s.f=1/math.tan(math.radians(f)/2)
    def pr(s,P,W,H): d=P-s.o; z=-(d@s.z); k=s.f*H/2/np.maximum(z,.05); return np.stack([W/2+(d@s.x)*k,H/2-(d@s.y)*k],1),z
def pinta(im,cam,cuerpos,sil=False,colas=()):
    H,W=im.shape[:2]; L=[]
    for q,(R,p,l) in enumerate(cuerpos):
        for k in range(6):
            h=H0[k]*np.array([l[k]**-.36,l[k],l[k]**-.36]); u=R[k][:,1]; T=[(p[k],h,CO[q%2][k],k==1)] if k<2 else [(p[k]+u*h[1]*.36,h*np.array([1,.64,1]),CO[q%2][k],0),(p[k]-u*h[1]*.64,h*np.array([1.03,.36,1.03]),PU[q%2][0 if k<4 else 1],0)]
            for c,hh,col,ca in T:
                e=c+(S8*hh)@R[k].T; s,z=cam.pr(e,W,H)
                if z.min()<.1: continue
                for f,n in zip(FAZ,NN):
                    v=R[k]@np.array(n,float); me=e[list(f)].mean(0)
                    if (cam.o-me)@v>0: L.append((np.linalg.norm(cam.o-me),s[list(f)],(20,20,20) if sil else np.array(col,float)*(.45+.55*max(0,v@np.array([.35,.8,.5]))),ca and n==(0,0,-1)))
    for q,co in enumerate(colas):
        for k,c,M,h,g in co:
            e=c+(S8*np.array([.5*g,h,.5*g]))@M.T; s,z=cam.pr(e,W,H)
            if z.min()<.1: continue
            for f,n in zip(FAZ,NN):
                v=M@np.array(n,float); me=e[list(f)].mean(0)
                if (cam.o-me)@v>0: L.append((np.linalg.norm(cam.o-me)+.02,s[list(f)],np.array(PU[q%2][0 if k<4 else 1] if g>.62 else CO[q%2][k],float)*(.6+.4*max(0,v@np.array([.35,.8,.5]))),False))
    for z,s,c,ca in sorted(L,key=lambda v:-v[0]):
        q=np.round(np.clip(s,-3e4,3e4)*8).astype(np.int32); c=tuple(map(float,c)); cv2.fillConvexPoly(im,q,c,cv2.LINE_AA,3)
        if not sil: cv2.polylines(im,[q],True,tuple(.55*v for v in c),1,cv2.LINE_AA,3)
        if ca and not sil: a,b,e,d=s; f=lambda u,v:tuple(int(w) for w in (a*(1-u)+d*u)*(1-v)+(b*(1-u)+e*u)*v); r=max(1,int(np.linalg.norm(d-a)*.08)); [cv2.circle(im,f(u,.6),r,(20,20,20),-1,cv2.LINE_AA) for u in(.3,.7)]
def tira(arch,cuerpos,paso,vista=None,W=300,H=230,col=8,cua=None):
    n=len(cuerpos[0][0]); T=[]; vista=vista or (98 if len(cuerpos)>1 else 62) # de a dos, de perfil: si uno tapa al otro no se ve el contacto
    for i in (cua or range(0,n,paso)):
        im=np.full((H,W,3),(196,190,184),np.uint8); C=[tuple(x[min(i,len(x)-1)] for x in c) for c in cuerpos]; ce=np.mean([c[1][0] for c in C],0); ce[1]=2.6; D=11.5+(4 if len(C)>1 else 0); az=math.radians(vista); cam=Cam(ce+D*np.array([math.sin(az)*.98,.17,math.cos(az)*-.98]),ce)
        for g in range(-10,11,2):
            for u,v in(((g,0,-12),(g,0,10)),((-10,0,g),(10,0,g))):
                P=np.linspace(u,v,14).astype(float); s,z=cam.pr(P,W,H)
                for j in range(13):
                    if z[j]>.4 and z[j+1]>.4: cv2.line(im,tuple(int(q) for q in np.clip(s[j],-9e3,9e3)),tuple(int(q) for q in np.clip(s[j+1],-9e3,9e3)),(172,166,160),1,cv2.LINE_AA)
        pinta(im,cam,C,colas=[barrido(c,min(i,len(c[0])-1)) for c in cuerpos]); cv2.putText(im,str(i),(6,18),0,.5,(30,30,30),1,cv2.LINE_AA); T.append(im)
    while len(T)%col: T.append(np.full((H,W,3),40,np.uint8))
    cv2.imwrite(arch,np.vstack([np.hstack(T[i:i+col]) for i in range(0,len(T),col)]),[cv2.IMWRITE_JPEG_QUALITY,90])
# ───── a Roblox
def luau(clips,ciclo):
    o=['-- Hecho por horno.py: clips R6 a 60 cuadros por segundo, para Clip.luau. Medidos desde el punto del piso bajo el personaje, mirando a -Z.','return {']
    for n,(R,p,l) in clips.items():
        D=np.zeros((len(R),6,8),'<i2')
        for k in range(6):
            ant=None
            for i in range(len(R)):
                q=rq(R[i,k]); q=q if ant is None or q@ant>=0 else -q; ant=q; D[i,k]=np.round(np.r_[np.clip(p[i,k]*512,-32767,32767),q[1:]*32767,q[0]*32767,l[i,k]*8192])
        o.append(f'\t["{n}"] = {{ n = {len(R)}, ciclo = {str(n in ciclo).lower()}, d = "{base64.b64encode(D.tobytes()).decode()}" }},')
    return '\n'.join(o+['}',''])
_=lambda *v:np.array(v,float)
C0=dict(root=(_(0,0,0),_([-1,0,0],[0,0,1],[0,1,0])),n=(_(0,1,0),_([-1,0,0],[0,0,1],[0,1,0])),d=(_(1,.5,0),_([0,0,1],[0,1,0],[-1,0,0])),i=(_(-1,.5,0),_([0,0,-1],[0,1,0],[1,0,0])),D=(_(1,-1,0),_([0,0,1],[0,1,0],[-1,0,0])),I=(_(-1,-1,0),_([0,0,-1],[0,1,0],[1,0,0])))
C1=dict(root=_(0,0,0),n=_(0,-.5,0),d=_(-.5,.5,0),i=_(.5,.5,0),D=_(.5,1,0),I=_(-.5,1,0))
def transf(Pa,Pb,j): # Part1 = Part0·C0·T·C1⁻¹  →  T = C0⁻¹·Part0⁻¹·Part1·C1
    (pa,Ra),(pb,Rb)=Pa,Pb; c,Q=C0[j]; r=Ra.T@Rb; t=Ra.T@(pb-pa); return Q.T@(r@C1[j]+t-c),Q.T@r@Q
def rbxmx(arch,n,R,p,l,ciclo,paso=2,fps=60):
    def cf(t,M): v=list(t)+list(M.reshape(-1)); return '<CoordinateFrame name="CFrame">'+''.join(f'<{k}>{x:.5f}</{k}>' for k,x in zip('X Y Z R00 R01 R02 R10 R11 R12 R20 R21 R22'.split(),v))+'</CoordinateFrame>'
    def pose(nom,t,M,h='',w=1): return f'<Item class="Pose"><Properties><string name="Name">{nom}</string><float name="Weight">{w}</float><token name="EasingStyle">0</token><token name="EasingDirection">0</token>{cf(t,M)}</Properties>{h}</Item>'
    I=np.eye(3); o=['<roblox version="4"><Item class="KeyframeSequence"><Properties>',f'<string name="Name">{n}</string><bool name="Loop">{str(ciclo).lower()}</bool><token name="Priority">2</token></Properties>']
    for i in sorted(set(list(range(0,len(R),paso))+[len(R)-1])):
        to=(p[i,0],R[i,0]); h=''
        for k,j in((1,'n'),(2,'d'),(3,'i'),(4,'D'),(5,'I')):
            # el bloque estirado se mide desde su punta de arriba, así el codo queda en su lugar
            c=p[i,k]+R[i,k][:,1]*(l[i,k]-1)*(k>1); h+=pose(PZ[k],*transf(to,(c,R[i,k]),j))
        o.append(f'<Item class="Keyframe"><Properties><string name="Name">Keyframe</string><float name="Time">{i/fps:.5f}</float></Properties>'+pose('HumanoidRootPart',_(0,0,0),I,pose('Torso',*transf((_(0,3,0),I),to,'root'),h),0)+'</Item>')
    open(arch,'w').write(''.join(o)+'</Item></roblox>')
def main():
    g=os.path.abspath(sys.argv[1]); S=sys.argv[2] if len(sys.argv)>2 else 'salida'; os.makedirs(S,exist_ok=True); sp=importlib.util.spec_from_file_location('guion',g); G=importlib.util.module_from_spec(sp); sys.modules['guion']=G; sp.loader.exec_module(G)
    go,pa,ci=[getattr(G,k,v) for k,v in(('GOLPES',{}),('PAREJA',{}),('CICLO',()))]
    with PP(os.cpu_count()) as e: Q={n:(R,p,l) for n,R,p,l in e.map(uno,[(n,T,go.get(n,[])) for n,T in G.CU.items()])}
    M=[]
    for n,(R,p,l) in Q.items():
        M+=mide(n,R,p,l,go.get(n,[]),n in ci); tira(f'{S}/{n}.jpg',[Q[n]]+([Q[pa[n]]] if n in pa else []),max(1,round(len(R)/40))); rbxmx(f'{S}/{n}.rbxmx',n,R,p,l,n in ci)
    open(f'{S}/Clips.luau','w').write(luau(Q,ci)); open(f'{S}/medidas.txt','w').write('\n'.join(M)+'\n'); print('\n'.join(M)); print('→',S,sorted(os.listdir(S)))
if __name__=='__main__': main()
