import cv2, numpy as np, json, sys, os
S=os.environ['JXH_MEDIR']; F=S+'/fotos/'; O=S+'/vid/'; W,H=480,640; CPS=30
rng=np.random.default_rng(1)
def foto(n): return cv2.cvtColor(cv2.imread(F+n+'.png'),cv2.COLOR_BGR2RGB)
def aff(im,c0,c1,ang,esc,borde=cv2.BORDER_REFLECT_101,val=0):
    c,s=np.cos(ang)*esc,np.sin(ang)*esc; M=np.array([[c,-s,c1[0]-(c*c0[0]-s*c0[1])],[s,c,c1[1]-(s*c0[0]+c*c0[1])]]); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_AREA if esc<.7 else cv2.INTER_LINEAR,borderMode=borde,borderValue=val),M
def ruido(x,g=1): 
    x=x.astype(np.float32); s=np.sqrt(np.maximum(x,0)*0.10*g+2.0*g); return np.clip(x+rng.normal(size=x.shape).astype(np.float32)*s,0,255).astype(np.uint8)
def guarda(n,cuadros,verdad):
    with open(O+n+'.raw','wb') as f:
        for c in cuadros: f.write(np.dstack([c,np.full(c.shape[:2],255,np.uint8)]).tobytes())
    json.dump(verdad,open(O+n+'.json','w'))
def tray(v):
    # (centro x, y, giro, tamaño) según el tiempo; v = velocidad de punta en «manos por segundo» aprox
    def f(t):
        m=max(0,t-1.0); a=v*0.55
        return (240+110*np.sin(m*a*2.2)+0*m, 320+90*np.sin(m*a*1.7+.6)-90*np.sin(.6), .45*np.sin(m*a*1.3), 1+.18*np.sin(m*a*.9))
    return f
def barrido(n,im,c0,base,v,expo,dur=4.0,sub=9,g=1):
    f=tray(v); cs=[]; ve=[]
    for k in range(int(dur*CPS)):
        t=k/CPS; ac=0
        ts=np.linspace(-expo/2,expo/2,sub) if expo>0 else [0]
        for d in ts:
            x,y,a,e=f(t+d); q,M=aff(im,c0,(x,y),a,e*base); ac=ac+q.astype(np.float32)
        x,y,a,e=f(t); cs.append(ruido(ac/len(ts),g)); c,s=np.cos(a)*e*base,np.sin(a)*e*base; ve.append([[c,-s,x-(c*c0[0]-s*c0[1]),s,c,y-(s*c0[0]+c*c0[1])]])
    guarda(n,cs,dict(fotos=[im_n[0]],M=ve))
im_n=['']
def recorte(im):
    # manos sobre blanco: la silueta
    g=im.min(2).astype(np.float32); return np.clip((250-g)/18,0,1)
def fondo():
    b=foto('mediapipe-assets_fist')[:, :120]; b=cv2.resize(b,(W,H),interpolation=cv2.INTER_CUBIC); yy=np.linspace(.75,1.05,H)[:,None,None]; return np.clip(b*yy*np.array([.8,.85,.95]),0,255).astype(np.float32)
if __name__=='__main__':
    for n,c0,base in [('mediapipe-assets_fist',(330,330),.85),('mediapipe-assets_victory',(290,330),.85),('mediapipe-assets_pointing_up',(260,300),.85),('mediapipe-assets_thumb_up',(290,310),.85)]:
        im=foto(n); im_n[0]=n; k=n.split('_')[-1] if 'thumb' not in n else 'thumb'
        for v in [1,3,6]: barrido(f'{k}_v{v}',im,c0,base,v,1/60)
    # dos manos que se cruzan (la derecha pasa por delante de la izquierda) y una que se tapa
    L=foto('mediapipe-assets_left_hands'); wid=L.shape[1]; A=L[:,:wid//2]; B=L[:,wid//2:]; ma,mb=recorte(A),recorte(B); fo=fondo()
    B=B[::-1,::-1].copy(); mb=mb[::-1,::-1].copy() # las dos con los dedos para arriba
    def poner(lz,im,m,c,a,e):
        q,M=aff(im,(im.shape[1]/2,im.shape[0]/2),c,a,e,cv2.BORDER_CONSTANT); w,_=aff(m,(im.shape[1]/2,im.shape[0]/2),c,a,e,cv2.BORDER_CONSTANT); lz[:]=lz*(1-w[...,None])+q*w[...,None]; return [float(x) for x in M.ravel()]
    cv2.imwrite(O+'manoA.png',cv2.cvtColor(A,cv2.COLOR_RGB2BGR)); cv2.imwrite(O+'manoB.png',cv2.cvtColor(B,cv2.COLOR_RGB2BGR))
    for n,vel in [('cruce_lento',.45),('cruce_rapido',1.1)]:
        cs=[];ve=[]
        for k in range(150):
            t=k/CPS; lz=fo.copy(); s=np.cos(max(0,t-1)*vel*np.pi); xa,xb=240-120*s,240+120*s; y=330
            va=poner(lz,A,ma,(xa,y+25),0.05,.72); vb=poner(lz,B,mb,(xb,y-25),-0.05,.72); cs.append(ruido(lz)); ve.append([va,vb])
        guarda(n,cs,dict(fotos=['A','B'],M=ve))
    for n,seg in [('tapada_corta',.3),('tapada_larga',.7)]:
        cs=[];ve=[]
        for k in range(120):
            t=k/CPS; lz=fo.copy(); x=240+70*np.sin(t*1.8); va=poner(lz,A,ma,(x,330),0.03,.9)
            if 1.5<=t<1.5+seg or 2.9<=t<2.9+seg: lz[120:560,40:440]=np.array([70,90,60])+20*np.sin(np.arange(400)/9)[None,:,None]
            cs.append(ruido(lz)); ve.append([va])
        guarda(n,cs,dict(fotos=['A'],M=ve))
    # lejos: la mano cada vez más chica (largo de la mano en píxeles) en distintos lugares del cuadro
    for px in [120,90,70,55,45,36,30]:
        cs=[];ve=[]; e=px/300
        for k in range(48):
            q=k//12; c=[(150,200),(330,420),(240,330),(120,470)][q]; lz=fo.copy(); va=poner(lz,A if q%2==0 else B,ma if q%2==0 else mb,(c[0]+k%12*.7,c[1]),.1,e); cs.append(ruido(lz)); ve.append([va])
        guarda(f'lejos_{px}',cs,dict(fotos=['A','B'],M=ve))
    os.system(f'du -sh {O}')
