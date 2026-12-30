"""rumbo del sol (respecto de la cámara) por cuadro: proyecta la sombra de la pose sobre el piso y la compara con lo oscuro del video"""
import sys; from losas import *; from juntar import *; from esq import partes; from nucleo import mapa,JT,JP,TA; from scipy.ndimage import binary_dilation as bd
F=135/np.tan(np.radians(44)); g=np.linspace(-1,1,7); U=np.array([[a,b,c] for a in g for b in g for c in g]); U=U[(np.abs(U)>.99).any(1)]
def oscuro(f): im=I[f-1].astype(float); y,x=np.mgrid[0:H,0:W]; return (im.mean(-1)<78)&(im[...,2]>im[...,0]+20)&(y>HZ[f-1,0]+HZ[f-1,1]*x+2)
def prueba(f,az,el,h,q=None,ver=False):
    A=ejes(HZ[f-1],F); q=pose(f) if q is None else q; R,C=partes(q); az,el=np.radians(az),np.radians(el); s=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)]); m=np.zeros((H//2,W//2),np.uint8)
    for i in range(6):
        P=(U*TA[i])@R[i].T+C[i]; P=P@A.T; t=(P[:,1]+h)/s[1]; G_=P-t[:,None]*s; c=G_@A; z=-c[:,2]; ok=z>.3; u=(W/2+F*c[ok,0]/z[ok])/2; v=(H/2-F*c[ok,1]/z[ok])/2; p=np.stack([u,v],1)
        if len(p)>3 and np.abs(p).max()<4000: cv2.fillConvexPoly(m,cv2.convexHull(p.astype(np.float32)).astype(np.int32),1)
    return m>0
def busca(f,el=44.,azs=None,hs=None):
    B=bd(mapa(pose(f),W,H,F,JT,JP,TA)>=0,iterations=3)|LG; o=oscuro(f)[::2,::2]; v=~B[::2,::2]; A=ejes(HZ[f-1],F); R,C=partes(pose(f)); lo=min((A@(R[i]@(np.array([sx,sy,sz])*TA[i])+C[i]))[1] for i in(4,5) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)); r=[]
    for az in (azs if azs is not None else range(-180,180,5)):
        for h in (hs or (-lo-.3,-lo,-lo+.3)):
            m=prueba(f,az,el,h); i=(m&o&v).sum(); r.append((i/max(1,((m|o)&v).sum()),az,h))
    r.sort(reverse=True); return r[0],[x for x in r[1:] if abs((x[1]-r[0][1]+180)%360-180)>25][:1]
if __name__=='__main__':
    for f in [int(x) for x in sys.argv[1].split(',')]:
        a,b=busca(f); c=busca(f,azs=np.arange(a[1]-6,a[1]+7,1.5),hs=[a[2]+d for d in(-.15,0,.15)])[0]; print(f,'sol %.0f alto %.2f iou %.2f | otro %.0f iou %.2f'%(c[1],c[2],c[0],b[0][1],b[0][0]),flush=True)
