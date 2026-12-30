"""pinta3.py : los cinco fondos pintados del Vacío Infinito (brasas, lava, cosmos, nublado, árbol), todo procedural"""
import cv2,numpy as np,sys
from multiprocessing import Pool
O='/tmp/claude-0/s/948791003206/scratchpad/o13/dib2/'; W,H=1820,1024
def ru(h,w,f,rg): a=rg.random((max(2,int(f))+3,max(2,int(f*w/h))+3)).astype(np.float32); b=cv2.resize(a,None,fx=h/f,fy=h/f,interpolation=cv2.INTER_CUBIC); return b[:h,:w]
def fbm(h,w,f,n,rg,g=.5):
    s=0;k=1;t=0
    for i in range(n): s=s+ru(h,w,f*2**i,rg)*k; t+=k; k*=g
    return s/t
def warp(im,dx,dy): y,x=np.mgrid[0:im.shape[0],0:im.shape[1]].astype(np.float32); return cv2.remap(im.astype(np.float32),x+dx.astype(np.float32),y+dy.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def lerp(P,u): # P: [(u,(r,g,b))]
    x=[p[0] for p in P]; return np.dstack([np.interp(u,x,[p[1][k] for p in P]) for k in range(3)])
def sale(n,c,bl=.0):
    c=c.astype(np.float32)
    if bl: b=cv2.GaussianBlur(np.maximum(c-.62,0),(0,0),26)+.6*cv2.GaussianBlur(np.maximum(c-.62,0),(0,0),7); c=1-(1-np.clip(c,0,1))*(1-np.clip(b*bl,0,1))
    c=np.clip(c,0,1); c=c+np.random.default_rng(1).normal(0,.008,c.shape[:2])[...,None]; im=cv2.resize((np.clip(c,0,1)*255).astype(np.uint8),(1024,1024),interpolation=cv2.INTER_AREA); cv2.imwrite(O+n+'.png',im[...,::-1])
Y,X=np.mgrid[0:H,0:W].astype(np.float32); U,V=X/W,Y/H
def rollos(rg,f,n=3,sq=1.): # humo en rollos: bochas de tamaños distintos que se tapan entre sí, con luz de abajo; devuelve altura y normal
    alto=np.zeros((H,W),np.float32)-9; nx=np.zeros_like(alto); ny=np.zeros_like(alto); idn=np.zeros_like(alto)
    return alto,nx,ny,idn
def bochas(rg,N,r0,r1,dens,orden):
    z=np.full((H,W),-1e3,np.float32); nx=np.zeros((H,W),np.float32); ny=nx.copy(); nz=nx.copy(); q=nx.copy(); L=[]
    while len(L)<N:
        x,y=rg.random()*W*1.1-.05*W,rg.random()*H*1.1-.05*H
        if rg.random()<dens(x/W,y/H): L.append((x,y,(r0+(r1-r0)*rg.random()**2.2)*H))
    L.sort(key=lambda p:orden(p[0]/W,p[1]/H)+.25*rg.random())
    for k,(x,y,r) in enumerate(L):
        a,b,c,d=max(0,int(x-r)),min(W,int(x+r)+1),max(0,int(y-r)),min(H,int(y+r)+1)
        if a>=b or c>=d: continue
        dx,dy=(X[c:d,a:b]-x)/r,(Y[c:d,a:b]-y)/r; m=dx*dx+dy*dy<1; h=np.sqrt(np.clip(1-dx*dx-dy*dy,0,1)); 
        for A,v in((z,k+h),(nx,dx),(ny,dy),(nz,h),(q,np.full_like(h,rg.random()))): A[c:d,a:b][m]=v[m]
    return nx,ny,nz,q
def humo(rg,N,r0,r1,dens,orden,am=1.,fi=60):
    nx,ny,nz,q=bochas(rg,N,r0,r1,dens,orden); s=fbm(H,W,5,6,rg)-.5; t=fbm(H,W,5,6,rg)-.5; s2=fbm(H,W,22,5,rg,.62)-.5; t2=fbm(H,W,22,5,rg,.62)-.5
    dx,dy=s*150*am+s2*fi,t*150*am+t2*fi; return [warp(k,dx,dy) for k in(nx,ny,nz,q)]
def brasas():
    rg=np.random.default_rng(31); nx,ny,nz,q=humo(rg,620,.05,.30,lambda u,v:.35+.65*(abs(v-.45-.18*np.sin(u*5))<.42),lambda u,v:-v,1.5,95)
    f=fbm(H,W,3,5,rg); luz=np.clip(ny*.95+nx*.18+.05,0,1)**1.35*(.35+1.1*f); alto=ss(.95,.25,V)*.25+ss(.35,.95,V)*.75
    hueco=ss(.50,.72,fbm(H,W,2.2,5,rg)+.12*np.sin(U*6.3+1)); b=np.clip(luz*(.40+.9*alto)*(1-.86*hueco)+.04*nz,0,1.2); b=b*(.72+.62*fbm(H,W,14,6,rg,.6)); b=cv2.GaussianBlur(b,(0,0),3.4)
    c=lerp([(0,(.018,.008,.014)),(.10,(.085,.030,.044)),(.26,(.27,.085,.095)),(.45,(.62,.23,.18)),(.68,(.94,.52,.36)),(1,(1,.86,.70))],b); c=c*(1-.55*hueco[...,None]); sale('gj_brasas',c,.55)
def lava():
    rg=np.random.default_rng(32); wx,wy=(fbm(H,W,4,5,rg)-.5),(fbm(H,W,4,5,rg)-.5)
    # suelo: grietas entre celdas grandes, en perspectiva
    P=np.array([(rg.random()*1.3-.15,rg.random()*1.3-.15) for _ in range(46)],np.float32); px=U+wx*.10; py=V+wy*.13; pp=(py-.1)*1.55; d=np.sort(np.stack([np.hypot((px-a)*1.7,(pp-b*1.5)) for a,b in P]),0)[:3]; g=d[1]-d[0]; g=g+(fbm(H,W,40,3,rg)-.5)*.016
    anc=.010+.016*ru(H,W,3,rg); gr=np.exp(-np.clip(g,0,1)/anc); hal=np.exp(-np.clip(g,0,1)/.075)
    roca=fbm(H,W,9,7,rg,.58); roca=np.clip((roca-.32)*1.9,0,1); su=lerp([(0,(.10,.055,.012)),(.4,(.36,.21,.05)),(.75,(.66,.42,.10)),(1,(.92,.68,.24))],roca)*(.55+.55*V[...,None]); su=su+hal[...,None]*np.array([.62,.36,.05])*.75; su=su*(1-gr[...,None])+gr[...,None]*np.array([1.25,1.18,.72])
    # nube de fuego
    cx,cy=.50,.20; m=1-ss(.62,1.02,np.hypot((U-cx)/.42,(V-cy)/.50)+(fbm(H,W,5,6,rg)-.5)*.75)
    nx,ny,nz,q=humo(rg,3600,.010,.055,lambda u,v:float(np.hypot((u-cx)/.46,(v-cy)/.56)<1.05),lambda u,v:-np.hypot(u-cx,(v-cy)),.8,120)
    l=np.clip(ny*.62-nx*.22+nz*.30,0,1); f=fbm(H,W,12,7,rg,.62); ri=1-abs(2*warp(fbm(H,W,16,6,rg,.6),(fbm(H,W,8,4,rg)-.5)*160,(fbm(H,W,8,4,rg)-.5)*160)-1); b=np.clip(l*.70+f*.66-.21+.42*ss(.80,1,ri)*l+.20*ss(.75,.1,np.hypot((U-cx)/.4,(V-cy-.10)/.45)),0,1.1)
    fu=lerp([(0,(.16,.02,.02)),(.22,(.46,.075,.05)),(.42,(.86,.24,.12)),(.62,(1,.50,.22)),(.80,(1,.76,.38)),(1,(1,.97,.80))],b)
    s=ss(.0,.36,np.maximum(.38-V,0)+.18*(fbm(H,W,4,6,rg)-.5)*1.6)*np.clip(.35+1.3*abs(U-.5),0,1); nx2,ny2,nz2,_=humo(rg,700,.03,.13,lambda u,v:float(v<.5),lambda u,v:-v); hu=lerp([(0,(.02,.008,.012)),(.4,(.16,.05,.05)),(1,(.62,.24,.16))],np.clip(ny2,0,1)**1.6)
    c=su*(1-m[...,None])+fu*m[...,None]; c=c*(1-s[...,None])+hu*s[...,None]; c=c+np.array([.5,.24,.05])*(np.exp(-((U-cx)/.45)**2-((V-.30)/.36)**2)*.26)[...,None]; sale('gj_lava',c,.75)
def cosmos():
    rg=np.random.default_rng(33); wx,wy=fbm(H,W,3,6,rg)-.5,fbm(H,W,3,6,rg)-.5; ej=.53+.05*np.sin(U*5+.6)+wy*.20; gro=.05+.15*ss(.35,.72,U)*(1-.45*ss(.80,1.05,U)); b=np.exp(-((V-ej)/gro)**2)*ss(.28,.58,U+wx*.2)
    fil=warp(fbm(H,W,7,7,rg,.62),wx*260,wy*140); hil=1-abs(warp(fbm(H,W,6,6,rg,.6),wx*330,wy*120)*2-1); n=b*np.clip((fil-.30)*1.9,0,1)*(.45+1.0*ss(.62,.98,hil)); n2=np.exp(-((V-.5-wx*.3)/.30)**2)*np.clip(fbm(H,W,4,6,rg)-.42,0,1)*.9
    te=b*np.clip(fbm(H,W,16,5,rg)-.52,0,1)*2.6*ss(.6,.85,U); c=np.array([.008,.012,.034])+n2[...,None]*np.array([.10,.20,.52])+n[...,None]*np.array([.70,.82,1.12])*1.15+te[...,None]*np.array([.22,.86,.86]); 
    e=np.zeros((H,W),np.float32); 
    for _ in range(900): e[rg.integers(2,H-2),rg.integers(2,W-2)]=rg.random()**4
    c=c+(cv2.GaussianBlur(e,(0,0),.9)*3.2)[...,None]*np.array([.8,.9,1]); sale('gj_cosmos',c,.5)
def nublado():
    rg=np.random.default_rng(34); wx,wy=fbm(H,W,3,6,rg)-.5,fbm(H,W,3,6,rg)-.5; a=warp(fbm(H,W,4,8,rg,.60),wx*330,wy*330); b=warp(fbm(H,W,9,7,rg,.62),wy*200,wx*200); u=np.clip((a-.40)*2.5,0,1)*(.45+.95*b)
    g=rg.normal(0,1,(H,W)).astype(np.float32); u=np.clip(u*1.08+cv2.GaussianBlur(g,(0,0),1.1)*.05*u,0,1.1); t=ru(H,W,3,rg)[...,None]
    c=lerp([(0,(.006,.010,.028)),(.22,(.018,.055,.17)),(.45,(.05,.22,.46)),(.68,(.16,.54,.78)),(.88,(.42,.82,.95)),(1.05,(.86,.98,1))],u); d=lerp([(0,(.006,.010,.030)),(.22,(.03,.05,.22)),(.45,(.09,.16,.56)),(.68,(.20,.40,.90)),(.88,(.5,.76,1)),(1.05,(.9,.97,1))],u); sale('gj_nublado',c*t+d*(1-t),.45)
def rama():
    rg=np.random.default_rng(35); E=2; w,h=W//2*E//1,H*E; im=np.zeros((h,w),np.float32); im2=im.copy()
    def lin(I,p,q,g,v): cv2.line(I,(int(p[0]*16),int(p[1]*16)),(int(q[0]*16),int(q[1]*16)),float(v),max(1,int(g)),cv2.LINE_AA,4)
    hojas=[]
    def ra(p,a,l,g,n,v,I,cae):
        for i in range(7):
            q=(p[0]+np.cos(a)*l/7,p[1]+np.sin(a)*l/7); lin(I,p,q,g*(1-i*.05),v*(.75+.4*rg.random())); p=q; a+=rg.normal(0,.10)+cae*.045
            if n>0 and rg.random()<(.60 if n>1 else .75): ra(p,a+rg.choice([-1,1])*(.45+.5*rg.random()),l*(.50+.22*rg.random()),g*.56,n-1,v*.93,I,cae)
        if n<=2 and cae<=0: hojas.append((p,a,v))
    # el tronco sube desde el centro hacia la derecha
    p=(0.,h*.655); a=-.10; pts=[]
    for i in range(26):
        q=(p[0]+w*.030,p[1]-h*(.0012*i+.0005)); g=h*(.052-.0014*i)
        
        for k in range(120): o=(k/119-.5)*g*2; s=.30+.66*np.clip(1-(k/119)*1.2,0,1); lin(im,(p[0]-4,p[1]+o),(q[0]+4,q[1]+o*.97),2,s*(.88+.10*np.sin(k*1.7)+.10*np.sin(k*.61+i*.15)))
        for k in range(26): o=(rg.random()-.5)*g*1.9; z=rg.random(); lin(im,(p[0]+(q[0]-p[0])*z,p[1]+o),(p[0]+(q[0]-p[0])*min(1,z+.5),p[1]+o+rg.normal(0,3)),1.5,rg.random()*.9)
        pts.append(q); p=q
    for i in range(6,26,1):
        x,y=pts[i]; ra((x,y+h*.02),1.15+.5*rg.random(),h*(.14+.13*rg.random()),4.5,3,.50,im,.55); 
        if i%2==0: ra((x,y-h*.02),-1.25+.6*rg.random(),h*(.20+.12*rg.random()),6.5,3,.62,im,-.10)
    for i in range(9): ra((w*(.05+.95*rg.random()),h*(.02+.12*rg.random())),1.2+1.*rg.random(),h*.28,5,3,.26,im2,-.2)
    ra((w*.10,h*.12),.75,h*.5,8,3,.30,im2,0)
    def hoja(I,p,a,v,s):
        for k in range(12):
            q=(p[0]+np.cos(a)*s*k/9,p[1]+np.sin(a)*s*k/9)
            for z in(-1,1): b=a+z*(.75-.03*k); r=s*(.40-.028*k)*(1 if k%2==0 else .55); e=(q[0]+np.cos(b)*r,q[1]+np.sin(b)*r); lin(I,q,e,1.6,v*(.5+.6*rg.random()))
    for p,a,v in hojas:
        for _ in range(2): hoja(im if v>.4 else im2,p,a+rg.normal(0,.4),min(1,v*1.45),h*(.020+.020*rg.random()))
    niebla=fbm(h//E,w//E,4,6,rg); f=cv2.GaussianBlur(im2,(0,0),3.2); im=np.maximum(cv2.GaussianBlur(im,(0,0),.8),f*.8); im=cv2.resize(im,(w//E,h//E),interpolation=cv2.INTER_AREA); hh,ww=im.shape; x=np.arange(ww)/ww; im=im*(1-.5*ss(.62,1.0,x))[None,:]*(.55+.8*niebla)
    im=im+cv2.GaussianBlur(im,(0,0),9)*.30; full=np.concatenate([im[:,::-1],im],1); full=cv2.resize(full,(W,H)); sale('gj_rama',np.dstack([full*.98,full,full*1.02])+.006,.35)
T={'brasas':brasas,'lava':lava,'cosmos':cosmos,'nublado':nublado,'rama':rama}
def uno(k): cv2.setNumThreads(1); T[k]()
if __name__=='__main__':
    L=sys.argv[1].split(',') if len(sys.argv)>1 else list(T)
    with Pool(4) as p: p.map(uno,L)
