import pickle,numpy as np,lz4.block,sys; from PIL import Image; from lut import *; from scipy.ndimage import zoom
S=pickle.load(open('sim.pkl','rb')); D=pickle.load(open('dib.pkl','rb'))
def red(q,w,h=None):
    h=h or w; H,W=q.shape[1:]
    if (H,W)==(h,w): return q
    a=np.asarray(Image.fromarray(q[1]).resize((w,h),Image.LANCZOS)); k=np.asarray(Image.fromarray(q[0]*q[1]).resize((w,h),Image.LANCZOS)); k0=np.asarray(Image.fromarray(q[0]).resize((w,h),Image.BOX)); return np.stack([np.where(a>.04,k/np.maximum(a,.04),k0),a]).clip(0,1)
E9=[0,1,2,3,4,5,6,8,9]; HU=[int(x) for x in sys.argv[1:]] or [1,2]
P=dict(ex=[[S['ex',3][i] for i in E9],[red(S['ex',6][i],192) for i in E9],[red(S['ex',1][i],192) for i in E9]],
 im=[D['impacto',(1,)],[red(q,192) for q in D['impacto',(3,)]],[red(q,192) for q in D['impacto',(5,)]]],
 de=[[red(D['glint',(256,0)][0],192)],[red(D['glint',(256,1)][0],192)]],
 tj=[D['tajo',(1,)],[red(q,192) for q in D['tajo',(4,)]]], on=[D['aro',(1,)]],
 pi=[S['pi',1],[red(q,96,192) for q in S['pi',5]],[red(q,96,192) for q in S['pi',6]]],
 ry=[[red(q,96,192) for q in D['rayo',(s,)]] for s in(1,4,5)], vo=[[red(q,192) for q in D['vortice',(1,)][:4]]],
 ch=[D['chorro',(1,)]], ra=[D['raya',(0,)],D['raya',(1,)]], gr=[D['grietas',(1,)]], es=[D['esfera',(1,)]], cr=[[D['cristal',(s,)][0]] for s in(1,2,3)])
L=[(q.shape[1],q.shape[2],t,v,f,q) for t in P for v,F in enumerate(P[t]) for f,q in enumerate(F)]; L.sort(key=lambda z:(-z[0],-z[1]))
W=1024; hoj=[]; pos={}
for h,w,t,v,f,q in L: # estantes por altura
    ok=False
    for i,H in enumerate(hoj):
        for e in H['e']:
            if e[1]==h and e[2]+w<=W: pos[t,v,f]=(i,e[2],e[0],w,h); e[2]+=w; ok=True; break
        if ok: break
        y=H['y']
        if y+h<=W: H['e'].append([y,h,w]); H['y']+=h; pos[t,v,f]=(i,0,y,w,h); ok=True; break
    if not ok: hoj.append(dict(y=h,e=[[0,h,w]])); pos[t,v,f]=(len(hoj)-1,0,0,w,h)
n=len(hoj); H=np.zeros((n,2,W,W),np.uint8); H[:,0]=int(.55*255)
for h,w,t,v,f,q in L:
    i,x,y,_,_=pos[t,v,f]; a=np.where(q[1]<.022,0,q[1]); a=np.round(a*47)/47*255; k=np.round(q[0]*63)/63*255; k=np.where(a>0,k,int(.55*255)); H[i,0,y:y+h,x:x+w]=k; H[i,1,y:y+h,x:x+w]=a
print('hojas',n,'ocupado',[z['y'] for z in hoj]); tot=0
for i in range(n): b=H[i].tobytes(); open(f'ani{i+1}.bin','wb').write(b); z=len(lz4.block.compress(b,mode='high_compression',compression=12)); tot+=z; im=color(H[i,0]/255,AZU); a=H[i,1][...,None]/255; Image.fromarray((im*a+np.array([96,108,120])*(1-a)).astype('uint8')).save(f'ani{i+1}.png')
G=np.zeros((2,512,512),np.uint8); c=0
for s in HU:
    for q in S['hu',s]: y,x=divmod(c,4); G[0,y*128:y*128+128,x*128:x*128+128]=np.round(q[0]*31)/31*255; G[1,y*128:y*128+128,x*128:x*128+128]=np.round(np.where(q[1]<.02,0,q[1])*47)/47*255; c+=1
b=G.tobytes(); open('ani0.bin','wb').write(b); z=len(lz4.block.compress(b,mode='high_compression',compression=12)); tot+=z; a=G[1][...,None]/255; Image.fromarray((G[0][...,None].repeat(3,2)*a+np.array([96,108,120])*(1-a)).astype('uint8')).save('ani0.png'); print('KB',tot//1024)
def lua(t): return '{ '+', '.join('{ '+', '.join('{ %d, %d, %d, %d, %d }'%(pos[t,v,f][0]+1,*pos[t,v,f][1:]) for f in range(len(F)))+' }' for v,F in enumerate(P[t]))+' }'
open('../src/AuraFxD.luau','w').write('-- ANI: dónde está cada cuadro de los dibujos anime: { hoja, x, y, ancho, alto }. Sale de ani/empaca.py\nreturn { n = %d, '%n+', '.join(f'{t} = {lua(t)}' for t in P)+' }\n')
