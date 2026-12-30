import cv2,numpy as np,json,os
os.makedirs('tex',exist_ok=True);I={}
def rd(f):
    m=cv2.imread(f,cv2.IMREAD_UNCHANGED);
    if m.shape[2]==3:m=np.dstack([m,np.full(m.shape[:2],255,np.uint8)])
    return m
def caja(m,pad=6):
    a=m[...,3]>10;y=np.where(a.any(1))[0];x=np.where(a.any(0))[0];return max(0,x[0]-pad),max(0,y[0]-pad),min(m.shape[1],x[-1]+pad),min(m.shape[0],y[-1]+pad)
def res(m,k):
    if abs(k-1)<.01:return m
    f=m.astype(np.float32);a=f[...,3:]/255;f[...,:3]*=a;f=cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).clip(0,255);a=f[...,3:]/255;f[...,:3]=np.where(a>.003,f[...,:3]/np.maximum(a,.003),0);return f.clip(0,255).round().astype(np.uint8)
def pon(n,m,alto=None,ancho=None,pts=None,bb=None,ajuste=None):
    h0,w0=m.shape[:2];b=bb or caja(m);c=m[b[1]:b[3],b[0]:b[2]];k=(alto/c.shape[0]) if alto else (ancho/c.shape[1]);k=min(k,1.6);c=res(c,k)
    if ajuste is not None:c[...,:3]=ajuste(c[...,:3].astype(np.float32)/255).clip(0,1)*255
    cv2.imwrite(f'tex/{n}.png',c);I[n]=dict(w=c.shape[1],h=c.shape[0]);
    if pts:I[n]['p']={q:[round((x/100*w0-b[0])/(b[2]-b[0]),4),round((y/100*h0-b[1])/(b[3]-b[1]),4)] for q,(x,y) in pts.items()}
    print(n,c.shape[1],c.shape[0])
def pol(m,P):
    k=np.zeros(m.shape[:2],np.uint8);h,w=k.shape;cv2.fillPoly(k,[np.array([[x/100*w,y/100*h] for x,y in P],np.int32)],255,cv2.LINE_AA);return cv2.GaussianBlur(k,(0,0),1.2).astype(np.float32)/255
gam=lambda g,s=1.,b=1.:lambda c:(lambda d:d.mean(2,keepdims=True)*(1-s)+d*s)((c**g)*b)
def come(m,r=3):
    f=m.astype(np.float32);a=cv2.erode(f[...,3],np.ones((r,r)));a=((cv2.GaussianBlur(a,(0,0),.9)/255-.12)/.8).clip(0,1);n=(a>.97).astype(np.float32);n=cv2.erode(n,np.ones((5,5)));c=f[...,:3]*n[...,None];out=f[...,:3].copy();W=n.copy()
    for k in(3,5,9,17,33):
        cc=cv2.blur(c,(k,k));ww=cv2.blur(n,(k,k));q=(W<.5)&(ww>.02);out[q]=cc[q]/ww[q][:,None];W[q]=1
    return np.dstack([out,a*255]).clip(0,255).astype(np.uint8)
pon('busto',come(rd('orig/cab3.png'),3),1500,pts=dict(oi=(37.2,37.5),od=(49.5,36.2),boca=(46,52.3),fr=(45,30)))
pon('busto2',rd('rec/bus3.png'),1400);pon('beso2',rd('rec/bes2.png'),ancho=1500)
m=rd('rec/bes1.png');pon('beso',m,1500,bb=(0,int(.09*m.shape[0]),m.shape[1],int(.86*m.shape[0])))
m=rd('rec/man2.png');h,w=m.shape[:2];y,x=np.mgrid[0:h,0:w];m[(y>.80*h)&(x<.14*w)]=0;m[(y/h>.70+.35*(x/w)*3)&(x<.10*w)]=0
a=m.copy();a[:,int(.516*w):]=0;b=m.copy();b[:,:int(.516*w)]=0;pon('manoI',a,ancho=1250,ajuste=gam(.8,1,1.02));pon('manoD',b,ancho=1250,ajuste=gam(.85,1,1.02))
pon('mano',rd('rec/hand2.png'),1800,ajuste=gam(.62,1.12,1.08))
m=rd('rec/gris.png');pon('girB',m,1500)
h,w=m.shape[:2];y,x=np.mgrid[0:h,0:w];cx,cy=.432*w,.563*h;f=m.astype(np.float32);hs=cv2.cvtColor(m[...,:3],cv2.COLOR_BGR2HSV);verde=(hs[...,0]>32)&(hs[...,0]<95)&(np.hypot(x-cx,y-cy)>.12*w);v=cv2.GaussianBlur(verde.astype(np.float32),(0,0),1.5);f[...,3]*=(1-v).clip(0,1);f[...,3]*=(np.hypot(x-cx,y-cy)<.335*w);n=(f[...,3]>128).astype(np.uint8);q,l,s,_=cv2.connectedComponentsWithStats(n);g=1+s[1:,4].argmax();f[...,3]*=cv2.GaussianBlur((l==g).astype(np.float32),(0,0),1.5).clip(0,1);pon('girA',f.clip(0,255).astype(np.uint8),1000,pts=dict(c=(43.2,56.3)))
pon('girF',rd('orig/gi1.png'),1000,pts=dict(c=(48,49)));pon('girD',rd('orig/gi8.png'),1300);pon('girE',rd('orig/gi7.png'),1500);pon('petalos',rd('rec/peta1.png'),ancho=1800)
# abeja: cuerpo y dos alas
m=rd('rec/ab1.png');A2=pol(m,[(10,5),(40,5),(53.5,31.5),(50,35),(44,34.4),(31,31),(23.4,29.6),(12,26)]);A1=pol(m,[(3,28),(16,28.2),(23.4,29.7),(31,31.2),(42,34.2),(50,36.6),(56,40),(56.5,43),(52,43.4),(44,43.2),(38,44.8),(31,46.8),(26,47.6),(19,48),(3,40)])
def cap(M):f=m.astype(np.float32).copy();f[...,3]*=M;return f.round().astype(np.uint8)
B=(1-np.maximum.reduce([A1,A2,pol(m,[(3,5),(40,5),(52.6,31.6),(50.5,37),(3,41)])])).clip(0,1);b=caja(m);w,h=b[2]-b[0],b[3]-b[1];I['abeja']=dict(w=w,h=h)
for n,M in(('ab_c',B),('ab_1',A1),('ab_2',A2)):
    c=cap(M);q=caja(c);cv2.imwrite(f'tex/{n}.png',c[q[1]:q[3],q[0]:q[2]]);I[n]=dict(w=q[2]-q[0],h=q[3]-q[1],x=(q[0]-b[0])/w,y=(q[1]-b[1])/h,fw=(q[2]-q[0])/w,fh=(q[3]-q[1])/h)
H,W=m.shape[:2];I['abeja']['r1']=[(.545*W-b[0])/w,(.415*H-b[1])/h];I['abeja']['r2']=[(.515*W-b[0])/w,(.325*H-b[1])/h]
pon('ab2',rd('orig/ab2.png'),1100)
pon('col',rd('orig/col4.png'),1800);pon('hie3',rd('orig/hie3.png'),ancho=1600);pon('hie6',rd('orig/hie6.png'),1000);pon('hie4',rd('orig/hie4.png'),ancho=1700);pon('n7',rd('orig/nub8.png'),ancho=1400)
# hoja suelta de la hiedra
m=rd('orig/hie4.png');n=(m[...,3]>120).astype(np.uint8);n=cv2.erode(n,np.ones((7,7)));q,l,s,_=cv2.connectedComponentsWithStats(n);j=[i for i in range(1,q) if s[i,4]>2500 and .75<s[i,2]/s[i,3]<1.4 and s[i,4]/(s[i,2]*s[i,3])>.5 and s[i,1]>200];j.sort(key=lambda i:-s[i,4]);print('hojas',[(int(s[i,2]),int(s[i,3])) for i in j[:5]])
for k,i in enumerate(j[:2]):
    M=cv2.GaussianBlur(cv2.dilate((l==i).astype(np.uint8),np.ones((8,8))).astype(np.float32),(0,0),1);f=m.astype(np.float32);f[...,3]*=M;pon(f'hoja{k}',f.round().astype(np.uint8),alto=180)
pon('ojo',rd('orig/oj2.png'),1150)
# fondos
def fon(o,s,W,bb=(0,0,1,1),aj=None,q=93):
    m=cv2.imread(f'orig/{o}.jpg');h,w=m.shape[:2];m=m[int(bb[1]*h):int(bb[3]*h),int(bb[0]*w):int(bb[2]*w)];k=W/m.shape[1];m=cv2.resize(m,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
    if aj:m=(aj(m.astype(np.float32)/255).clip(0,1)*255).astype(np.uint8)
    cv2.imwrite(f'tex/{s}.jpg',m,[1,q]);I[s]=dict(w=m.shape[1],h=m.shape[0],jpg=1);print(s,m.shape[1],m.shape[0])
fon('ata1','ata',1800);fon('cen1','cen',1800,(.05,0,.98,1))
fon('ros1','ros1',1300);fon('ros2','ros2',1700)
# campos con el cielo quitado
def campo(o,s,W,f,y0,y1):
    m=cv2.imread(f'orig/{o}.jpg');h,w=m.shape[:2];m=m[int(y0*h):int(y1*h)];k=W/w;m=cv2.resize(m,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);x=m.astype(np.float32)/255;a=f(x).astype(np.uint8);a=cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9)));q,l,st,_=cv2.connectedComponentsWithStats(a);a=(l==1+st[1:,4].argmax()).astype(np.uint8);n=1-a;q,l,st,_=cv2.connectedComponentsWithStats(n);up=np.isin(l,np.unique(l[0]))&(n>0);a=cv2.GaussianBlur((~up).astype(np.float32),(0,0),1.3);a=((a-.35)/.6).clip(0,1);cv2.imwrite(f'tex/{s}.png',np.dstack([m,(a*255).astype(np.uint8)]));I[s]=dict(w=m.shape[1],h=m.shape[0]);print(s,m.shape)
campo('campo1','cam1',2000,lambda x:(x.max(2)<.62)|(x[...,0]<.33*x[...,2]),.24,1);campo('campo3','cam3',2200,lambda x:(x[...,0]<.70*np.maximum(x[...,2],x[...,1]))|(x.max(2)<.30),.34,1)
for i in range(1,7):
    m=cv2.imread(f'tex/n{i}.png',-1);I[f'n{i}']=dict(w=m.shape[1],h=m.shape[0])
json.dump(I,open('tex/info.json','w'),default=float)
