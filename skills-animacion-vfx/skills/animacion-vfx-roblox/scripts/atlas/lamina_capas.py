"""lamina_capas.py carpeta_de_hojas juego salida.jpg : la pila de un golpe con el reloj de cada capa (lección 64). Usa las hojas de golpes.py.
Cada fila es una capa sola; cada columna, un instante desde el contacto; abajo, todo junto. Es una guía dibujada: en el juego la arma scripts/roblox/Impacto.luau."""
import sys,os,numpy as np,cv2
D,J,O=sys.argv[1:4]; T=[0,30,60,100,150,220,300,400,600]; W=190
#      nombre a la vista        hoja   cuadros nace muere tamaño giro
C=[('HUMO en anillo','humo',8,70,700,.92,0),('MASA de color','masa',8,0,380,.95,0),('SEGUNDA MASA, girada','masa',8,35,400,.7,38),('AIRE: aro roto','onda',8,15,340,1.,0),('PISO: rajaduras','suelo',4,20,1300,.9,0),
   ('DESCARGA, cambia cada 2','rayo',4,30,330,.85,0),('CHISPAS con peso','brillos',4,20,700,.8,0),('TINTA con filo claro','tinta',4,0,115,.9,0),('NUCLEO blanco','nucleo',8,0,115,.62,0)]
H={}
def cuadro(n,i):
    k=(n,i//4)
    if k not in H: H[k]=cv2.imread(f'{D}/{J}_{n}_{i//4+1}.png',-1)
    m=H[k]; h=m.shape[0]//2; a,b=divmod(i%4,2); return m[a*h:(a+1)*h,b*h:(b+1)*h].astype(np.float32)/255
def chispas(im,ms,a,z): # la hoja «brillos» trae piezas sueltas (destello, halo, aguja, punto), no una secuencia: acá vuelan agujas con peso y quedan destellos chicos
    r=np.random.default_rng(7); u=(ms-a)/1000
    for j in range(15):
        an=r.normal(-.12,.62)+(np.pi if j%5==4 else 0); v=r.uniform(170,430); vi=r.uniform(.28,.68); la=r.uniform(.2,.4)*W; k=u/vi
        if k>=1: continue
        fr=(1-np.exp(-5*u))/5; x=W*.5+np.cos(an)*v*fr; y=W*.5+np.sin(an)*v*fr+260*u*u; vx=np.cos(an)*v*np.exp(-5*u); vy=np.sin(an)*v*np.exp(-5*u)+520*u; dest=k>.62 and j%3==0
        w=max(5,int(la*(1-k)**.7*(.6 if dest else 1))); q=cv2.resize(cuadro('brillos',0 if dest else 2),(w,w),interpolation=cv2.INTER_AREA)
        if not dest: q=cv2.warpAffine(q,cv2.getRotationMatrix2D((w/2,w/2),-np.degrees(np.arctan2(vy,vx)),1),(w,w))
        x0,y0=int(x-w/2),int(y-w/2); X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+w),min(W,y0+w)
        if X1<=X0 or Y1<=Y0: continue
        q=q[Y0-y0:Y1-y0,X0-x0:X1-x0]; al=q[...,3:]; im[Y0:Y1,X0:X1]=im[Y0:Y1,X0:X1]*(1-al)+q[...,:3]*al
    return True
def pega(im,c,ms):
    _,n,N,a,z,t,g=c
    if not a<=ms<z: return False
    if n=='brillos': return chispas(im,ms,a,z)
    u=(ms-a)/(z-a); i=int(ms//33)%N if n=='rayo' else min(N-1,int(u*N)); q=cuadro(n,i); w=int(W*t); q=cv2.resize(q,(w,w),interpolation=cv2.INTER_AREA)
    if g: q=cv2.warpAffine(q,cv2.getRotationMatrix2D((w/2,w/2),g,1),(w,w))
    y=(W-w)//2; al=q[...,3:]; al=al*(1-max(0,u-.6)/.4*.7) if n=='suelo' else al; im[y:y+w,y:y+w]=im[y:y+w,y:y+w]*(1-al)+q[...,:3]*al; return True
def rotulo(t,alto,c,x=8): b=np.full((alto,W*len(T),3),(28,24,22),np.uint8); cv2.putText(b,t,(x,alto-8),0,.52,c,1,cv2.LINE_AA); return b.astype(np.float32)/255
def fila(t,cs,fondo,alto=26,c=(120,220,255)):
    cel=[]
    for ms in T:
        im=np.full((W,W,3),fondo,np.float32); v=[pega(im,x,ms) for x in cs]; cel.append(im if any(v) else np.full((W,W,3),(.13,.115,.105),np.float32)); cv2.rectangle(cel[-1],(0,0),(W-1,W-1),(.2,.18,.17),1)
    return np.vstack([rotulo(t,alto,c),np.hstack(cel)])
cab=np.full((30,W*len(T),3),(12,12,12),np.uint8)
for i,ms in enumerate(T): cv2.putText(cab,f'{ms} ms',(i*W+8,21),0,.6,(255,255,255),1,cv2.LINE_AA)
F=[cab.astype(np.float32)/255]+[fila(f'{c[0]}    nace {c[3]} ms, muere {c[4]} ms',[c],(.45,.42,.40)) for c in reversed(C)]+[fila('TODO JUNTO: nada nace ni muere a la vez',C,(.45,.42,.40),c=(110,220,130)),fila('TODO JUNTO sobre claro',C,(.86,.84,.80),c=(110,220,130))]
cv2.imwrite(O,np.clip(np.vstack(F)*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,86]); print(O)
