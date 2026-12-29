"""mira.py t0 t1 paso salida [columnas] [camara] : tira de cuadros de ui3/pelea.npz con mano y pie marcados.
camara: lado | otro | tres | arriba | frente | juego (la de camaras.py) · el paso va en cuadros de 60"""
import sys,math,numpy as np,cv2; sys.path.insert(0,'ui3'); from rig import Cam,FAZ
Z=np.load('ui3/pelea.npz'); QU=[q for q in('N2','N1','E','P')]
COL=dict(P=[(60,150,245),(190,215,240),(70,165,250),(70,165,250),(170,95,50),(170,95,50)],E=[(52,44,60),(205,205,215),(70,58,78),(70,58,78),(62,60,72),(62,60,72)],N1=[(90,150,90),(170,200,225)]+[(100,165,100)]*2+[(90,90,110)]*2,N2=[(160,120,90),(170,200,225)]+[(175,135,100)]*2+[(80,80,110)]*2)
PUN=dict(P=[(200,225,250),(60,40,230)],E=[(210,210,225),(60,60,200)],N1=[(170,200,225),(50,50,60)],N2=[(170,200,225),(50,50,60)])
H0=np.array([[1,1,.5],[.6,.6,.6]]+[[.5,1,.5]]*4)
def cajas(q,i):
    R,p,l=Z[q+'_R'][i],Z[q+'_p'][i],Z[q+'_l'][i]; o=[]
    for k in range(6):
        h=H0[k].copy(); L=l[k]; h=h*np.array([L**-.36,L,L**-.36])
        if k<2: o.append((R[k],p[k],h,COL[q][k],k==1)); continue
        c=p[k]; u=R[k][:,1]; a=.36 # punta (mano o pie) de otro color
        o.append((R[k],c+u*h[1]*a,h*np.array([1,1-a,1]),COL[q][k],False)); o.append((R[k],c-u*h[1]*(1-a),h*np.array([1.03,a,1.03]),PUN[q][0 if k<4 else 1],False))
    return o
S8=np.array([[a,b,c] for a in(-1,1) for b in(-1,1) for c in(-1,1)],float); NN=((-1,0,0),(1,0,0),(0,-1,0),(0,1,0),(0,0,-1),(0,0,1))
def pinta(im,cam,i,qs=QU,sil=False):
    H,W=im.shape[:2]; L=[]
    for q in qs:
        if not Z[q+'_si'][i]: continue
        for R,c,h,col,ca in cajas(q,i):
            e=c+(S8*h)@R.T; s,z=cam.pr(e,W,H)
            if z.min()<.1: continue
            for f,n in zip(FAZ,NN):
                v=R@np.array(n,float); m=e[list(f)].mean(0)
                if (cam.o-m)@v>0: L.append((np.linalg.norm(cam.o-m),s[list(f)],(20,20,20) if sil else np.array(col,float)*(.45+.55*max(0,v@np.array([.35,.8,.5]))),ca and n==(0,0,-1)))
    for z,s,c,ca in sorted(L,key=lambda v:-v[0]):
        p=np.round(np.clip(s,-3e4,3e4)*8).astype(np.int32); c=tuple(map(float,c)); cv2.fillConvexPoly(im,p,c,cv2.LINE_AA,3)
        if not sil: cv2.polylines(im,[p],True,tuple(.55*v for v in c),1,cv2.LINE_AA,3)
        if ca and not sil:
            a,b,e,d=s; f=lambda u,v:tuple(int(w) for w in (a*(1-u)+d*u)*(1-v)+(b*(1-u)+e*u)*v); r=max(1,int(np.linalg.norm(d-a)*.08)); [cv2.circle(im,f(u,.6),r,(20,20,20),-1,cv2.LINE_AA) for u in(.3,.7)]
def camara(modo,i,W,H,fij=None):
    if modo=='juego':
        import camaras; o,m,f,r=camaras.en(i/60); return Cam(o,m,f,r)
    v=[Z[q+'_p'][i,0] for q in 'PE' if Z[q+'_si'][i]]; v=[p for p in v if np.linalg.norm(p-v[0])<14]; c=np.mean(v,0); d=max(3.6,max(np.linalg.norm(p-c) for p in v)*1.25+3.2)
    if len(v)>1 and fij is None: e=v[1]-v[0]; az=math.atan2(e[0],e[2])
    else: f=-Z['P_R'][i,0][:,2] if Z['P_si'][i] else -Z['E_R'][i,0][:,2]; az=math.atan2(f[0],f[2])
    az=fij if fij is not None else az; az+=dict(lado=90,otro=-90,tres=48,frente=180-15,arriba=90)[modo]*math.pi/180; el=.16 if modo!='arriba' else 1.1; D=d/math.tan(math.radians(19)); return Cam(c+D*np.array([math.sin(az)*math.cos(el),math.sin(el),math.cos(az)*math.cos(el)]),c,38)
def suelo(im,cam,c):
    H,W=im.shape[:2]; im[:]=(196,190,184); a,b=round(c[0]/2)*2,round(c[2]/2)*2
    for g in range(-10,11,2):
        for u,v in(((a+g,0,b-10),(a+g,0,b+10)),((a-10,0,b+g),(a+10,0,b+g))):
            P=np.linspace(u,v,12); s,z=cam.pr(P,W,H)
            for j in range(11):
                if z[j]>.3 and z[j+1]>.3: cv2.line(im,tuple(int(q) for q in np.clip(s[j],-9e3,9e3)),tuple(int(q) for q in np.clip(s[j+1],-9e3,9e3)),(172,166,160),1,cv2.LINE_AA)
def main():
    t0,t1,pa=float(sys.argv[1]),float(sys.argv[2]),float(sys.argv[3]); col=int(sys.argv[5]) if len(sys.argv)>5 else 6; modo=sys.argv[6] if len(sys.argv)>6 else 'lado'; W,H=(330,250) if modo!='juego' else (400,225); T=[]
    fij=math.radians(float(sys.argv[7])) if len(sys.argv)>7 else None
    for f in np.arange(round(t0*60),t1*60+.01,pa):
        i=int(round(f)); im=np.zeros((H,W,3),np.uint8); cam=camara(modo,i,W,H,fij); q='P' if Z['P_si'][i] else 'E'; suelo(im,cam,Z[q+'_p'][i,0]); pinta(im,cam,i); cv2.putText(im,f'{i/60:.2f}',(5,16),0,.48,(30,30,30),1,cv2.LINE_AA); im[:, -1]=im[-1]=120; T.append(im)
    while len(T)%col: T.append(np.zeros((H,W,3),np.uint8))
    cv2.imwrite(sys.argv[4],np.vstack([np.hstack(T[i:i+col]) for i in range(0,len(T),col)]),[1,88]); print(len(T))
if __name__=='__main__': main()
