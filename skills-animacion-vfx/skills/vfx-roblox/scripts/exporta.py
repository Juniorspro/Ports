"""fx.pkl -> ../src/Fx_1..n.luau (4 bytes por vértice, índices comprimidos, base 64)"""
import pickle,struct,base64,glob,os,sys,numpy as np; SAL=sys.argv[1] if len(sys.argv)>1 else 'salida'; os.makedirs(SAL,exist_ok=True); from fx import FX,CAS
D=pickle.load(open('fx.pkl','rb')); N='viento humo aro remolino tajo lanza salpica lineas estallido agujas puntos chispas piso arcos rajas charco luz corona erizo estrella garra rayo tornado aros tinta esfera canon krackle nova pua cupula vueltas esquirla destello llama'.split(); assert set(N)==set(FX); UNA={'humo','estallido','chispas','agujas'}; out=b''; nt=nv=nm=0
def orden(F): # triángulos en orden de vértice para que los índices ocupen 1 byte
    m={}; r=[]
    F=F[np.argsort(F.min(1))]
    for i in F.reshape(-1):
        if i not in m: m[i]=len(m)
        r.append(m[i])
    v=np.zeros(len(m),int)
    for a,b in m.items(): v[b]=a
    return v,r
for e,n in enumerate(N if __name__=="__main__" else []):
    for k,m in enumerate(D[n]):
        for c,(V,F) in m.items():
            v,I=orden(F); V=V[v]; a,b=V.min(0),V.max(0); s=np.maximum(b-a,.001); ce=(a+b)/2; q=np.clip(np.round((V-ce)/s*1022)+511,0,1022).astype(int); out+=struct.pack('<BBBBHH6f',e,k,c,0 if (c==CAS or n in UNA) else 1,len(V),len(F),*ce,*s)+(q[:,0]|q[:,1]<<10|q[:,2]<<20).astype('<u4').tobytes()
            alto=0; bb=bytearray()
            for i in I:
                d=alto-i; alto=max(alto,i+1)
                while d>127: bb.append(d%128+128); d//=128
                bb.append(d)
            out+=bytes(bb); nt+=len(F); nv+=len(V); nm+=1
if __name__=='__main__':
    out+=b'\0'*(-len(out)%3); t=base64.b64encode(out).decode(); P=[t[i:i+192000] for i in range(0,len(t),192000)]
    for f in glob.glob(SAL+'/Fx_*.luau'): os.remove(f)
    for i,p in enumerate(P): open(f'{SAL}/Fx_{i+1}.luau','w').write('return "'+p+'"')
    open(SAL+'/FxD.luau','w').write('-- cuántas partes de datos hay y qué efecto es cada número (cuadros, bucle)\nreturn { partes = %d, mallas = %d, n = { %s } }\n'%(len(P),nm,', '.join('{ "%s", %d, %s }'%(n,FX[n][1],'true' if FX[n][2] else 'false') for n in N)))
    print('triángulos',nt,'vértices',nv,'mallas',nm,'KB',len(out)//1024,'partes',len(P))
