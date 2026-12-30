import sys,os,base64,numpy as np; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path[:0]=[S+k for k in('gojo','ui4','ui3')]; os.chdir(S)
src=open('ui3/exporta.py').read(); a=src.index('def camaras2'); b=src.index('import despierta2'); exec(src[a:b]); i=src.index('def lu('); exec(src[i:src.index('\n',i)])
import gojo_u,gojo_d,cam_gu,cam_gd; B=b''; H={}
for e,m,ca,z in(('despertar',gojo_d,cam_gd,'d'),('ulti',gojo_u,cam_gu,'u')):
    Z=np.load(f'gojo/{z}.npz'); h={'fin':m.FIN,'act':{}}
    for k,TT in m.CU.items():
        q=dict(t0=0,t1=m.FIN,n=1,o=0,fps=60,c=[],solo=1,mas=[]); h['act'][k]=q
        for j,T in enumerate(TT):
            R=Z[f'{k}_{j}_R'].copy(); R[np.abs(np.linalg.det(R))<.5]=np.eye(3); P_=Z[f'{k}_{j}_p'].copy(); P_[...,1]+=getattr(T,'sube',0); D=tramo(R,P_,Z[f'{k}_{j}_l']); q['mas'].append(dict(o=len(B),n=len(D),t0=round(T.t0,4),t1=round(T.t1,4),fps=60,q=1,c=[])); B+=D.tobytes()
        if e=='despertar': # el recuerdo de la pelea sale de sus propios combos
            K=np.load('gojo/c.npz')
            for n_,f0,f1,t0,z in(('l1',7,67,14.0,.6),('b3',58,100,15.0,.4)):
                R=K[n_+'_0_R'][f0:f1+1].copy(); R[np.abs(np.linalg.det(R))<.5]=np.eye(3); P_=K[n_+'_0_p'][f0:f1+1].copy(); P_[...,1]+=m.Y1; P_[...,2]+=z; D=tramo(R,P_,K[n_+'_0_l'][f0:f1+1]); q['mas'].append(dict(o=len(B),n=len(D),t0=t0,t1=round(t0+(f1-f0)/60,4),fps=60,q=1,c=[])); B+=D.tobytes()
        q['mas'].sort(key=lambda v:v['t0'])
    D,c=camaras2(m.FIN,ca); h['cam']=dict(o=len(B),n=len(D),c=c); B+=D.tobytes(); H[e]=h
z=base64.b64encode(B).decode(); T=150000; n=-(-len(z)//T)
for i in range(n): open(f'o13/gojo/Datos{i+1}.luau','w').write('return "'+z[i*T:i*T+T]+'"\n')
open('o13/gojo/Datos.luau','w').write(f'-- cuerpos y cámaras de GOJO, horneados desde gojo/gojo_d.py y gojo/gojo_u.py\nreturn {{partes={n},tam={len(B)},e={lu(H)}}}\n'); print('bytes',len(B),'partes',n)
