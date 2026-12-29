"""tira2.py salida cols ancho t1 t2 … (o a:b:paso) [lib=az] : cuadros de despierta.npz con las cámaras del despertar"""
import sys; sys.path.insert(0,'ui3'); from tira import *; import despierta2 as N, math
Z=np.load('ui3/despierta.npz'); H1=lambda l:np.array([h*np.array([x**-.36,x,x**-.36]) if k>1 else h for k,(h,x) in enumerate(zip(H0,l))])
def en(t):
    L=[]
    for k in N.CU:
        for j,T in enumerate(N.CU[k]):
            if T.t0-1e-6<=t<T.t1 or (t==55 and T.t1==55): i=min(int(round((t-T.t0)*60)),len(Z[f'{k}_{j}_R'])-1); L.append((Z[f'{k}_{j}_R'][i],Z[f'{k}_{j}_p'][i],D.COL[k if k in 'PE' else 'N'],H1(Z[f'{k}_{j}_l'][i])))
    return L
if __name__=='__main__':
    o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); T=[]; lib=None
    for a in sys.argv[4:]:
        if a.startswith('lib='): lib=math.radians(float(a[4:])); continue
        if ':' in a: x,y,s=map(float,a.split(':')); T+=list(np.arange(x,y+1e-6,s))
        else: T.append(float(a))
    I=[]
    for t in T:
        L=en(t)
        if lib is None: I.append(foto(t,L,w,int(w*.5625)))
        else:
            c0=np.mean([p[0] for _,p,_,_ in L],0); im=np.full((int(w*.75),w,3),205,np.uint8); dr=np.array([math.sin(lib),.2,math.cos(lib)]); cam=Cam(c0+dr*(9 if len(L)<2 else 11),c0,40,0); dib(im,cam,L,False); cv2.putText(im,f'{t:.2f}',(5,16),0,.48,(30,30,30),1,cv2.LINE_AA); I.append(im)
    while len(I)%c: I.append(np.zeros_like(I[0]))
    cv2.imwrite(o,np.vstack([np.hstack(I[i:i+c]) for i in range(0,len(I),c)]),[1,86])
