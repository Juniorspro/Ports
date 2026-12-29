"""exporta.py : hornea las dos escenas a módulos Luau (canales por cuadro). lugar/Datos*.luau"""
import importlib,base64,json,os,sys; from rig import *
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
def piezas(q,t0,t1): # seis piezas: lugar, giro (cuaternión) y largo, a 60 por segundo
    from scipy.spatial.transform import Rotation as RO
    i0,i1=int(np.ceil(t0*60-1e-3)),int(np.floor(t1*60+1e-3)); R,p,l,k=(Z[q+c][i0:i1+1] for c in('_R','_p','_l','_t')); n=len(p); R=R.copy(); R[np.abs(np.linalg.det(R))<.5]=np.eye(3); D=np.zeros((n,6,8),'<i2')
    D[...,:3]=np.clip(np.round(p*512),-32767,32767); D[...,3:7]=np.round(RO.from_matrix(R.reshape(-1,3,3)).as_quat().reshape(n,6,4)*32767); D[...,7]=np.round(l*8192)
    L=pelea.CU[q]; c=sorted({round(x,4) for T in L for x in(T.t0,T.t1) if t0<x<t1}); return i0/60,i1/60,D,c
def camaras2(t1,CA=None):
    CA=CA or globals()['CA']
    n=int(round(t1*60))+1; D=np.zeros((n,8),'<i2')
    for i in range(n): o,l,f,r=CA.en(i/60); D[i]=np.round(np.concatenate([np.array(o)*400,np.array(l)*400,[f*256,r*256]]))
    return D,[a[0][0] for a in CA.TOMAS[1:]]
def tramo(R,p,l):
    from scipy.spatial.transform import Rotation as RO
    n=len(p); D=np.zeros((n,6,8),'<i2'); D[...,:3]=np.clip(np.round(p*512),-32767,32767); D[...,3:7]=np.round(RO.from_matrix(R.reshape(-1,3,3)).as_quat().reshape(n,6,4)*32767); D[...,7]=np.round(l*8192); return D
import despierta2 as N2; ZD=np.load('despierta.npz')
ESC=dict(despertar=dict(P=(0,55,12),N0=(0,1.9,10),E=(32,38,10),N1=(1.7,41.7,15),N2=(1.7,41.7,15),N3=(1.7,41.7,15),N4=(1.7,41.7,15),N5=(1.7,41.7,15),N6=(1.7,41.7,15)))
B=b''; H={}
for e,A in ESC.items():
    m=importlib.import_module(e); h={'fin':m.FIN,'act':{}}
    for k,(a,b,f) in A.items(): q=m.CU['E' if k=='N0' else k]; D,c=hornea(q,m,'E' if k=='N0' else k,a,b,f); h['act'][k]=dict(o=len(B),n=len(D),t0=a,t1=b,fps=f,c=c); B+=D.tobytes()
    for k,TT in (N2.CU.items() if e=='despertar' else ()): # los tramos actuados de nuevo tapan a los viejos
        for j,T in enumerate(TT):
            D=tramo(*(ZD[f'{k}_{j}_{c}'] for c in 'Rpl')); h['act'][k].setdefault('mas',[]).append(dict(o=len(B),n=len(D),t0=round(T.t0,4),t1=round(T.t1,4),fps=60,q=1,c=[])); B+=D.tobytes()
        h['act'][k]['mas'].sort(key=lambda q:q['t0'])
    D,c=camaras(m,m.FIN); h['cam']=dict(o=len(B),n=len(D),c=c); B+=D.tobytes(); H[e]=h
import pelea,camaras as CA; Z=np.load('pelea.npz'); h={'fin':37.6,'act':{}}
for k,(a,b) in dict(P=(0,37.6),E=(0,37.6),N1=(9.64,12.3),N2=(9.64,12.3)).items(): a,b,D,c=piezas(k,a,b); h['act'][k]=dict(o=len(B),n=len(D),t0=round(a,5),t1=round(b,5),fps=60,q=1,c=c); B+=D.tobytes()
D,c=camaras2(37.6); h['cam']=dict(o=len(B),n=len(D),c=c); B+=D.tobytes(); H['ulti']=h
sys.path.insert(0,'../ui4'); import ulti2,cam2; ZU=np.load('../ui4/ulti2.npz'); h={'fin':ulti2.FIN,'act':{}}
for k,TT in ulti2.CU.items():
    q=dict(t0=0,t1=ulti2.FIN,n=1,o=0,fps=60,c=[],solo=1,mas=[]); h['act'][k]=q
    for j,T in enumerate(TT): D=tramo(*(ZU[f'{k}_{j}_{c}'] for c in 'Rpl')); q['mas'].append(dict(o=len(B),n=len(D),t0=round(T.t0,4),t1=round(T.t1,4),fps=60,q=1,c=[])); B+=D.tobytes()
D,c=camaras2(ulti2.FIN,cam2); h['cam']=dict(o=len(B),n=len(D),c=c); B+=D.tobytes(); H['ulti2']=h
z=base64.b64encode(B).decode(); T=150000; n=-(-len(z)//T)
def lu(o): return '{'+','.join(((f'{k}=' if isinstance(k,str) else '')+lu(v)) for k,v in o.items())+'}' if isinstance(o,dict) else '{'+','.join(map(lu,o))+'}' if isinstance(o,(list,tuple)) else repr(o)
for i in range(n): open(f'lugar/Datos{i+1}.luau','w').write('return "'+z[i*T:i*T+T]+'"\n')
open('lugar/Datos.luau','w').write(f'-- cuerpos y cámara horneados desde despertar.py y pelea.npz\nreturn {{partes={n},tam={len(B)},e={lu(H)}}}\n'); print('bytes',len(B),'partes',n)
