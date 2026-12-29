"""exporta.py : hornea las dos escenas a módulos Luau (canales por cuadro). lugar/Datos*.luau"""
import importlib,base64,json,os; from rig import *
os.makedirs('lugar',exist_ok=True); PO=512; AN=64
def hornea(q,m,k,t0,t1,fps):
    O=simula(q,0,m.FIN,60,m.DUROS.get(k,()),vida=m.VIDA.get(k)); ap=m.APOYA.get(k,lambda t:True); n=int(round((t1-t0)*fps))+1; D=np.zeros((n,25),'<i2'); 
    for i in range(n):
        t=t0+i/fps; v=O[min(len(O)-1,int(round(t*60)))].copy()
        if ap(t): R,P=cuerpo(v); v[IX['y']]-=bajo(R,P)
        e=v.copy(); e[:3]*=PO; e[3:]*=AN; 
        for c in 'ABPQ': e[IX[c+'d']]=v[IX[c+'d']]*4096
        D[i]=np.clip(np.round(e),-32767,32767)
    return D,[round(c,3) for c in q.cortes() if t0<c<t1]
def camaras(m,t1):
    n=int(round(t1*60))+1; D=np.zeros((n,8),'<i2')
    for i in range(n): o,l,f,r=m.camara(i/60); D[i]=np.round(np.concatenate([np.array(o)*400,np.array(l)*400,[f*256,r*256]]))
    return D,[c[0] for c in m.CAMS[1:]]
ESC=dict(despertar=dict(P=(0,55,60),N0=(0,1.9,30),E=(32,38,60),N1=(1.7,41.7,15),N2=(1.7,41.7,15),N3=(1.7,41.7,15),N4=(1.7,41.7,15),N5=(1.7,41.7,15),N6=(1.7,41.7,15)),ulti=dict(P=(0,37.6,60),E=(0,37.6,60),N1=(5,24,15),N2=(5,24,15)))
B=b''; H={}
for e,A in ESC.items():
    m=importlib.import_module(e); h={'fin':m.FIN,'act':{}}
    for k,(a,b,f) in A.items(): q=m.CU['E' if k=='N0' else k]; D,c=hornea(q,m,'E' if k=='N0' else k,a,b,f); h['act'][k]=dict(o=len(B),n=len(D),t0=a,t1=b,fps=f,c=c); B+=D.tobytes()
    D,c=camaras(m,m.FIN); h['cam']=dict(o=len(B),n=len(D),c=c); B+=D.tobytes(); H[e]=h
z=base64.b64encode(B).decode(); T=150000; n=-(-len(z)//T)
def lu(o): return '{'+','.join(((f'{k}=' if isinstance(k,str) else '')+lu(v)) for k,v in o.items())+'}' if isinstance(o,dict) else '{'+','.join(map(lu,o))+'}' if isinstance(o,(list,tuple)) else repr(o)
for i in range(n): open(f'lugar/Datos{i+1}.luau','w').write('return "'+z[i*T:i*T+T]+'"\n')
open('lugar/Datos.luau','w').write(f'-- cuerpos y cámara horneados desde despertar.py y ulti.py\nreturn {{partes={n},tam={len(B)},e={lu(H)}}}\n'); print('bytes',len(B),'partes',n)
