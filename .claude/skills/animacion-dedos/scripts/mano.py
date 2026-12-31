"""mano.py · mirar y medir la mano sin abrir Roblox ni Blender (sólo numpy y opencv)

  python3 mano.py poses salida.jpg                       todas las poses, palma y dorso
  python3 mano.py tira  salida.jpg "abierta .3 .18; pinza .66 .20; susto 1.2 .05" [hasta] [cuadros]
                                                         una línea de tiempo (pose, instante, cuánto tarda) en cuadros seguidos
  python3 mano.py mide  [pose …]                         rangos, regla 2/3 de la punta, dedos que se pisan, hueco de la pinza
  python3 mano.py pinza grosor                           busca los ángulos con que índice y pulgar tocan algo de ese grosor

Mano derecha: los dedos bajan por -y, la palma mira a -z, el pulgar sale por +x. 25 números por pose (ver SKILL.md)."""
import sys,os,json,numpy as np
AQ=os.path.dirname(os.path.abspath(__file__)); P={k:np.array(v,float) for k,v in json.load(open(AQ+'/poses.json')).items()}
NU=np.array([(.150,-.262,-.012),(.052,-.290,.014),(-.050,-.280,.010),(-.146,-.246,-.014)]); LE=[.94,1.05,.98,.80]; LA,LB,LC=.235,.155,.135; PU=np.array([.085,-.062,-.050]); PL=[.17,.135,.125]; GR=[.034,.031,.026]; NOM='índice medio anular meñique pulgar'.split(); AT=.16
rx=lambda a:np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]); rz=lambda a:np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); un=lambda v:v/np.linalg.norm(v)
def arma(q):
    """25 números → 5 dedos × 4 puntos (nudillo, dos articulaciones y la punta)"""
    R=[]
    for f in range(4):
        M=rz(q[12+f])@rx(q[f*3]); a=NU[f]; b=a+M@[0,-LA*LE[f],0]; M=M@rx(q[f*3+1]); c=b+M@[0,-LB*LE[f],0]; M=M@rx(q[f*3+2]); R.append([a,b,c,c+M@[0,-LC*LE[f],0]])
    c=PU; L=[c]
    for k in range(3): c=c+un(q[16+k*3:19+k*3])*PL[k]; L.append(c)
    return np.array(R+[L])
su=lambda x:(lambda x:x*x*(3-2*x))(np.clip(x,0,1))
def mez(a,b,u):
    """de una pose a otra: al cerrar manda el meñique, al abrir el índice; cada articulación llega un poco después que la anterior"""
    r=a.copy(); ce=b[[1,4,7,10]].sum()>a[[1,4,7,10]].sum()
    for f in range(4):
        o=3-f if ce else f; w=[su(u*(1+AT*3)-AT*o-d) for d in(0,.07,.13)]
        for k in range(3): r[f*3+k]+=(b[f*3+k]-a[f*3+k])*w[k]
        r[12+f]+=(b[12+f]-a[12+f])*w[0]
    r[16:]+=(b[16:]-a[16:])*su(u*1.35-.35 if ce else u*1.35); return r
def lee(l,t,base='floja'):
    k=-1
    for i,x in enumerate(l):
        if t>=x[1]: k=i
    if k<0: return P[base]
    u=(t-l[k][1])/l[k][2]; return P[l[k][0]] if u>=1 else mez(P[l[k-1][0]] if k else P[base],P[l[k][0]],u)
def dibu(q,yaw,w=170,h=210,esc=170,tx=''):
    import cv2; I=np.full((h,w,3),30,np.uint8); c,s=np.cos(yaw),np.sin(yaw); R=np.array([[c,0,s],[0,-1,0],[s,0,-c]]); D=arma(q); G=[]
    pal=np.array([(.16,-.02,0),(.17,-.24,0),(.05,-.28,.01),(-.05,-.27,.01),(-.16,-.23,0),(-.12,-.0,0)]); pr=lambda p:(p@R.T)*[esc,-esc,1]+[w/2,h*.93,0]
    for f in range(5):
        p=pr(D[f]); [G.append((p[k:k+2,2].mean(),f,k,p[k],p[k+1])) for k in range(3)]
    G.append((pr(pal)[:,2].mean(),-1,0,pr(pal),None))
    for z,f,k,a,b in sorted(G,key=lambda g:g[0]):
        if f<0: cv2.fillPoly(I,[a[:,:2].astype(int)],(92,104,116),cv2.LINE_AA); cv2.polylines(I,[a[:,:2].astype(int)],True,(40,46,52),2,cv2.LINE_AA); continue
        g=max(5,int(esc*2*GR[k])); a,b=[tuple(int(v) for v in x[:2]) for x in(a,b)]; co=np.array([(120,176,228),(128,200,190),(190,190,120),(214,150,150),(120,130,236)][f])*(.78+.11*k); cv2.line(I,a,b,(18,20,24),g+4,cv2.LINE_AA); cv2.line(I,a,b,co.tolist(),g,cv2.LINE_AA)
    cv2.putText(I,tx,(4,13),0,.4,(225,225,225),1,cv2.LINE_AA); return I
def junta(sal,L,col):
    import cv2; L+=[np.full_like(L[0],30)]*(-len(L)%col); cv2.imwrite(sal,np.vstack([np.hstack(L[i:i+col]) for i in range(0,len(L),col)])); print(sal,len(L))
def seg(a,b,c,d):
    s=np.linspace(0,1,7)[:,None]; return np.linalg.norm((a+(b-a)*s)[:,None]-(c+(d-c)*s)[None],axis=2).min()
LIM=dict(nudillo=(-45,90),media=(-5,115),punta=(-5,75)) # grados: techo de una mano real, redondeado
def mide(k,q):
    D=arma(q); av=[]
    for f in range(4):
        for j,(n,(a,b)) in enumerate(LIM.items()):
            g=np.degrees(q[f*3+j]); 
            if not a<=g<=b: av.append('%s %s %d°'%(NOM[f],n,g))
        if q[f*3+1]>.5 and not .25<=q[f*3+2]/q[f*3+1]<=.95: av.append('%s: la punta dobla %.2f de la media (natural ≈ .7)'%(NOM[f],q[f*3+2]/q[f*3+1]))
    pi=min((seg(D[f][i],D[f][i+1],D[g][j],D[g][j+1])-GR[i]-GR[j],NOM[f]+'·'+NOM[g]) for f in range(5) for g in range(f+1,5) for i in range(3) for j in range(3))
    if pi[0]<-.035: av.append('se pisan %s %.3f'%(pi[1],pi[0]))
    if np.ptp(q[[0,3,6,9]])<.03 and k not in('plana','puno'): av.append('los cuatro nudillos iguales: parece un tenedor')
    print('%-9s pinza %.3f · hueco menor %.3f %s%s'%(k,np.linalg.norm(D[0][3]-D[4][3]),pi[0],pi[1],''.join('\n          ! '+a for a in av)))
def pinza(gr):
    o=P['pinza']; r=o.copy()
    def e(q): D=arma(q); return abs(np.linalg.norm(D[0][3]-D[4][3])-gr-2*GR[2]*.5)+sum(max(0,.09-np.linalg.norm(D[4][1]-D[0][k])) for k in range(3))+.012*((q-o)**2).sum()
    b=e(r); p=.25
    for _ in range(6):
        for _ in range(3):
            for i in[0,1,2,12]+list(range(16,25)):
                for d in(-p,p):
                    v=r[i]; r[i]=v+d; n=e(r)
                    if n<b: b=n
                    else: r[i]=v
        p*=.55
    D=arma(r); print('distancia entre yemas %.3f'%np.linalg.norm(D[0][3]-D[4][3])); print(json.dumps([round(x,3) for x in r.tolist()])); return r
if __name__=='__main__':
    a=sys.argv[1:] or ['mide']
    if a[0]=='poses': junta(a[1],[dibu(q,y,tx=k+t) for k,q in P.items() for y,t in((.45,' (palma)'),(2.75,' (dorso)'))],8)
    elif a[0]=='tira':
        l=[(x.split()[0],float(x.split()[1]),float(x.split()[2])) for x in a[2].split(';') if x.strip()]; T=float(a[3]) if len(a)>3 else l[-1][1]+l[-1][2]+.2; n=int(a[4]) if len(a)>4 else 16; junta(a[1],[dibu(lee(l,T*i/(n-1)),.45,tx='%.2f s'%(T*i/(n-1))) for i in range(n)],8)
    elif a[0]=='pinza': pinza(float(a[1]))
    else: [mide(k,P[k]) for k in(a[1:] or P)]
