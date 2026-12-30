"""malla_id.py id… : baja la malla pública y dice versión, vértices, caja; deja un .npz"""
import sys,struct,urllib.request as u,os,numpy as np,re
def lee(b):
    v=b[:12].decode('latin1').strip()
    if v.startswith('version 1'):
        t=b.decode('latin1').split('\n',2); q=np.array(re.findall(r'\[([^\]]*)\]',t[2])); q=np.array([[float(x) for x in z.split(',')] for z in q]); n=len(q)//3; q=q.reshape(n,3,3); p=q[:,0]*(.5 if v.endswith('1.00') else 1); return v,p,np.arange(n).reshape(-1,3),q[:,1],q[:,2][:,:2]
    o=b.index(b'\n')+1
    if v.startswith('version 2'): hs,vs,fs,nv,nf=struct.unpack_from('<HBBII',b,o)
    elif v.startswith('version 3'): hs,vs,fs,ls,nl,nv,nf=struct.unpack_from('<HBBHHII',b,o)
    elif v[8] in '45': hs,lt,nv,nf,nl,nb,nz,ns,_,_=struct.unpack_from('<HHIIHHIHBB',b,o); vs,fs=40,12
    else: raise Exception('versión '+v)
    o+=hs; a=np.frombuffer(b,np.uint8,nv*vs,o).reshape(nv,vs); f=a[:,:32].copy().view('<f4'); o+=nv*vs
    if v[8] in '45' and nb: o+=nv*8
    t=np.frombuffer(b,'<u4',nf*3,o).reshape(-1,3)
    if v[8] in '345':
        o+=nf*12; L=np.frombuffer(b,'<u4',nl,o) if nl else [0,nf]
        if len(L)>1 and L[1]>0: t=t[L[0]:L[1]]
    return v,f[:,:3],t,f[:,3:6],f[:,6:8]
for a in sys.argv[1:]:
    p=f'o21/cat/m{a}.bin'
    try:
        if not os.path.exists(p): open(p,'wb').write(u.urlopen(u.Request(f'https://assetdelivery.roblox.com/v1/asset/?id={a}',headers={'User-Agent':'Roblox/WinInet'}),timeout=25).read())
        b=open(p,'rb').read(); b=__import__('gzip').decompress(b) if b[:2]==b'\x1f\x8b' else b
        v,P,T,N,U=lee(b); np.savez(f'o21/cat/m{a}.npz',P=P,T=T,U=U); print(a,v,len(P),len(T),P.min(0).round(2),P.max(0).round(2))
    except Exception as e: print(a,'ERR',str(e)[:90],open(p,'rb').read()[:20] if os.path.exists(p) else '')
