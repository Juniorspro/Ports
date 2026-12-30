"""revolver.py : el revólver de Amos Quill, diseño propio: acero azulado, tambor acanalado, puente y arco de bronce, cachas de nogal con un rombo turquesa.
f = hacia adelante (caño), u = hacia arriba; en el brazo derecho: y = -f, z = -u. Deja o21/revolver.npz"""
import sys; sys.argv=['x']; exec(open('o21/yegua.py').read().split("if __name__=='__main__':")[0])
O[0]=0; M[0]=np.eye(3)
AZ,AC,BR,NO,NQ,TQ=hx(74,82,98),hx(150,158,172),hx(190,146,74),hx(112,66,38),hx(66,36,20),hx(58,170,166)
L=lambda X:(X[...,0],-X[...,2],-X[...,1]) # x, u, f
def cil(x,u,f,cu,r,f0,f1,k=.008): return smax(np.hypot(x,u-cu)-r,np.maximum(f0-f,f-f1),k)
def pon(F,lo,hi,h,n,co): # lo, hi en (x,u,f)
    a=P(lo[0],-hi[2],-hi[1]); b=P(hi[0],-lo[2],-lo[1]); v,fa,no=saca(lambda X:F(*L(X)),(a,b),h,n); x,u,f=L(v); guarda(1,'pelo',v,fa,no,co(v,no,x,u,f))
liso=lambda c,b=.16:(lambda v,n,x,u,f:np.repeat(c[None],len(v),0)*(1+b*(-n[:,2:3])+.03*ru(v,22)[:,None]))
# caño con punta más clara, costilla de arriba y vaina de abajo
def cano(x,u,f):
    a=np.arctan2(u-.215,x); r=.062*(1+.035*np.cos(8*a)); d=smax(np.hypot(x,u-.215)-r,np.maximum(1.66-f,f-2.40),.008); d=smin(d,cil(x,u,f,.215,.071,2.30,2.385),.006); d=smin(d,cil(x,u,f,.125,.030,1.66,2.20),.012); d=np.maximum(d,-(np.maximum(np.hypot(x,u-.215)-.032,2.30-f)))
    m=np.maximum(np.abs(x)-.012,np.maximum(np.abs(f-2.32)-.055,np.abs(u-.30)-.045+.5*np.maximum(2.32-f,0))); return smin(d,m,.01)
pon(cano,(-.1,.06,1.6),(.1,.38,2.45),.012,900,lambda v,n,x,u,f:mz(liso(AZ)(v,n,x,u,f),AC,.8*np.clip((f-2.29)/.02,0,1)*(f<2.39)+.35*np.clip(-n[:,2],0,1)**3))
def tambor(x,u,f):
    a=np.arctan2(u-.155,x); r=np.hypot(x,u-.155); d=smax(r-.142,np.abs(f-1.53)-.150,.016)
    for k in range(6): b=k*np.pi/3+.52; d=smax(d,-np.maximum(np.hypot(x-np.cos(b)*.158,u-.155-np.sin(b)*.158)-.036,1.50-f),.008)
    for k in range(6): b=k*np.pi/3; d=np.maximum(d,-np.maximum(np.hypot(x-np.cos(b)*.092,u-.155-np.sin(b)*.092)-.030,1.60-f))
    return d
pon(tambor,(-.18,-.03,1.34),(.18,.34,1.72),.013,1100,lambda v,n,x,u,f:mz(liso(AC)(v,n,x,u,f),AZ*.7,.9*(np.hypot(x,u-.155)<.120)))
def marco(x,u,f):
    q=lambda cu,cf,tu,tf,tx=.052:np.maximum(np.maximum(np.abs(x)-tx,np.abs(u-cu)-tu),np.abs(f-cf)-tf)-.012
    d=smin(q(.325,1.50,.014,.20,.034),q(.17,1.315,.155,.040,.060),.03); d=smin(d,q(-.012,1.50,.018,.20),.02); return smin(d,q(.17,1.700,.150,.020,.056),.02)
pon(marco,(-.12,-.09,1.2),(.12,.38,1.8),.013,700,liso(AZ))
# arco guardamonte y gatillo de bronce, martillo con cresta
def arco(x,u,f): return smax(np.hypot(np.hypot((f-1.42)/1.15,u+.055)-.098,x*.75)-.019,u+.03,.01)
pon(arco,(-.06,-.2,1.25),(.06,.02,1.6),.012,300,liso(BR,.2)); pon(lambda x,u,f:np.hypot(np.hypot(f-1.50+.0,u+.04)-.085,x)*1.-.014+np.maximum(0,np.maximum(f-1.45,u+.0))*2,(-.05,-.15,1.38),(.05,.02,1.5),.010,120,liso(AC))
def mart(x,u,f): t=np.clip((u-.20)/.20,0,1); return np.maximum(np.abs(x)-.026,np.maximum(np.abs(f-(1.262-.085*t**1.6))-.030*(1-.35*t),np.abs(u-.30)-.105))*.8-.006
pon(mart,(-.06,.15,1.1),(.06,.44,1.34),.011,220,liso(AC))
# cachas: curva que baja y se abre, lomo de bronce, rombo turquesa a cada lado y tornillo
def eje(u): t=np.clip((.20-u)/.62,0,1.1); return 1.235-.02*t-.235*t**1.7,t
def cacha(x,u,f): c,t=eje(u); a=.066+.012*np.sin(t*3)+.018*t**3; b=.088-.020*np.sin(np.pi*np.clip(t*1.2,0,1))+.042*t**3; d=((np.abs(x/a)**2.3+np.abs((f-c)/b)**2.3)**(1/2.3)-1)*np.minimum(a,b)*.9; return smax(d,np.maximum(u-.17,-.40-u-.10*(f-1.0)),.022)
def cc(v,n,x,u,f):
    c0,t=eje(u); k=np.sin(f*60+3*np.sin(u*13)+x*20); c=mz(np.repeat(NO[None],len(v),0),NQ,.28+.28*k); c=mz(c,BR,((np.abs(x)<.024)*1.)); q=np.abs(f-c0-.004)/.040+np.abs(u+.095)/.075; s=np.abs(x)>.045; c=mz(c,BR,(q<1.35)*s*1.); return mz(c,TQ,(q<.95)*s*1.)*(1+.12*np.clip(n[:,0:1]*0-n[:,2:3],-1,1))
pon(cacha,(-.13,-.46,.86),(.13,.22,1.36),.0125,2200,cc)
q=lambda i:np.concatenate([x[i] for x in PZ]); k=0; Fz=[]
for x in PZ: Fz.append(x[3]+k); k+=len(x[2])
V,F,N,C=q(2),np.concatenate(Fz),q(4),np.clip(q(5),0,255); np.savez('o21/revolver.npz',v=V,f=F,n=N,c=C); print('revolver',len(V),'vért',len(F),'caras',V.min(0).round(2),V.max(0).round(2))
