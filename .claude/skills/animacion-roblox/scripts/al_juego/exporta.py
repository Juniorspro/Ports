"""exporta.py : poses R6 por cuadro (esperas de los estilos + golpes) → módulos de Luau (R6D_*.luau) y tiempos de los golpes.
Cada cuadro son 6 piezas (torso, cabeza, brazo izq., brazo der., pierna izq., pierna der.) × (posición + cuaternión) en enteros de 16 bits, en base64."""
import sys,os,pickle,base64,re; AQ=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQ)
import numpy as np, golpes as G, poses_estilos as PE
SRC=os.environ.get('JUEGO_SRC',AQ+'/src')+'/'; os.makedirs(SRC,exist_ok=True); A=np.array([[-1,0,0],[0,0,1],[0,1,0]],float); ORD=[0,1,3,2,5,4]
def cuat(R):                                                       # (…,3,3) → x y z w con w ≥ 0
    m=R; K=np.empty(m.shape[:-2]+(4,4)); t=m[...,0,0]+m[...,1,1]+m[...,2,2]
    K[...,0,0]=m[...,0,0]-m[...,1,1]-m[...,2,2]; K[...,1,1]=m[...,1,1]-m[...,0,0]-m[...,2,2]; K[...,2,2]=m[...,2,2]-m[...,0,0]-m[...,1,1]; K[...,3,3]=t
    K[...,0,1]=K[...,1,0]=m[...,0,1]+m[...,1,0]; K[...,0,2]=K[...,2,0]=m[...,0,2]+m[...,2,0]; K[...,1,2]=K[...,2,1]=m[...,1,2]+m[...,2,1]
    K[...,0,3]=K[...,3,0]=m[...,2,1]-m[...,1,2]; K[...,1,3]=K[...,3,1]=m[...,0,2]-m[...,2,0]; K[...,2,3]=K[...,3,2]=m[...,1,0]-m[...,0,1]
    q=np.linalg.eigh(K)[1][...,:,3]; return q*np.where(q[...,3:]<0,-1,1)
def paq(W):                                                        # W [cuadro][6][pos+R9] en ejes de Blender → texto «cuadros escala base64»
    W=np.asarray(W)[:,ORD]; P=W[...,:3]@A.T; R=A@W[...,3:].reshape(W.shape[:2]+(3,3))@A.T; Q=cuat(R)[...,:3]; e=max(1e-3,np.abs(P).max())/32000
    B=np.concatenate([np.round(P/e),np.round(Q*32767)],-1).astype('<i2').tobytes(); return f'{len(W)} {e:.8g} {base64.b64encode(B).decode()}'
def escribe(D,pref,tope=185000):                                   # reparte en módulos de menos de 190 mil letras
    for f in os.listdir(SRC):
        if re.fullmatch(pref+r'\d+\.luau',f): os.remove(SRC+f)
    G_,n=[[]],0
    for k,v in D.items():
        if n+len(v)>tope and G_[-1]: G_.append([]); n=0
        G_[-1].append((k,v)); n+=len(v)+20
    for i,L in enumerate(G_): open(f'{SRC}{pref}{i+1}.luau','w').write('-- poses R6 por cuadro (las escribe exporta.py)\nreturn {\n'+''.join(f'\t{k} = "{v}",\n' for k,v in L)+'}\n')
    I={m[0]:m[1] for m in re.findall(r'(\w+) = (\d+)',open(SRC+'R6I.luau').read())} if os.path.exists(SRC+'R6I.luau') else {}; I[pref]=len(G_)
    open(SRC+'R6I.luau','w').write('-- cuántos módulos de poses hay de cada clase\nreturn { '+', '.join(f'{k} = {v}' for k,v in I.items())+' }\n'); return len(G_)
if __name__=='__main__':
    D={}; T={}
    for k in PE.ORDEN:
        S=PE.E[k]; n=S['n']; W,m=G.cocina('\n'.join(PE.linea('A',0,0,0,S)),3*n,solt=0)
        D['g_guardia' if k=='calle' else k+'_gua']=paq(W[n:2*n])
    for k in PE.ORDEN:
        Z=pickle.load(open(f'{AQ}/sal/{k}.pkl','rb')); L={x['n']:x for x in G.lee_golpes(k)}
        for n,z in Z.items(): D[n]=paq(z['W']); T[n]=(z['h'],z['fin'],L[n]['al'],k)
    print('módulos',escribe(D,'R6D'),'clips',len(D),'letras',sum(map(len,D.values())))
    pickle.dump(T,open(AQ+'/tiempos.pkl','wb'))
    for f in('EstilosD','CombosD'):                                # cuándo pega y cuánto dura cada uno
        s=open(SRC+f+'.luau').read(); c=0
        for n,(h,fin,al,k) in T.items():
            s,j=re.subn(r'(?<![\w])'+n+r' = \{ h = \{[^}]*\}, d = [\d.]+ \}',f"{n} = {{ h = {{ {', '.join(f'{x/30:.3f}' for x in h)} }}, d = {fin/30:.3f} }}",s); c+=j
        for k in PE.ORDEN:
            n='g_guardia' if k=='calle' else k+'_gua'; s=re.sub(r'(?<![\w])'+n+r' = \{ h = \{\s*\}, d = [\d.]+ \}',f"{n} = {{ h = {{  }}, d = {int(D[n].split()[0])/30:.3f} }}",s)
        open(SRC+f+'.luau','w').write(s); print(f,'cambiados',c)
