"""hd.py : los fondos grandes en mosaico de 1024 con 2 px de margen (así se ven nítidos en un teléfono de 2700 px): gj_X_1, gj_X_2 …"""
import sys,cv2,numpy as np; S='/tmp/claude-0/s/948791003206/scratchpad/'; sys.path.insert(0,S+'gojo'); from multiprocessing import Pool
O=S+'o13/dib2/'; HD={'gj_brasas':(2,1),'gj_lava':(2,1),'gj_cosmos':(2,1),'gj_nublado':(2,1),'gj_rama':(2,1),'gj_manchaA':(2,1),'gj_manchaB':(2,1),'gj_manchaC':(2,1),'gj_manchaD':(2,1),'gj_hoyo':(2,2)}
def parte(n,im): # im BGR(A) uint8 del tamaño que sea
    nx,ny=HD[n]; im=cv2.resize(im,(1020*nx,1020*ny),interpolation=cv2.INTER_AREA if im.shape[1]>1020*nx else cv2.INTER_CUBIC); im=cv2.copyMakeBorder(im,2,2,2,2,cv2.BORDER_REPLICATE)
    for j in range(ny):
        for i in range(nx): cv2.imwrite(f'{O}{n}_{j*nx+i+1}.png',im[j*1020:j*1020+1024,i*1020:i*1020+1024])
def uno(k):
    cv2.setNumThreads(1)
    if k in('mA','mB','mC','mD','hoyo'):
        import pinta2 as Q
        def g(n,rgb,a,size=None):
            if n in HD: a=np.clip(a,0,1).astype(np.float32); parte(n,(np.dstack([np.clip(rgb,0,1)[...,::-1],a])*255).round().astype(np.uint8))
        Q.guarda=g; f,*a=Q.TODO[k]; f(*a)
    else:
        import pinta3 as Q
        Q.W,Q.H=2048,1152; Q.Y,Q.X=np.mgrid[0:1152,0:2048].astype(np.float32); Q.U,Q.V=Q.X/2048,Q.Y/1152; R=cv2.resize
        class C: pass
        def res(im,t,**z): return im if t==(1024,1024) else R(im,t,**z)
        def wr(p,im): parte(p.split('/')[-1][:-4],im)
        q=C(); q.__dict__.update({x:getattr(cv2,x) for x in dir(cv2)}); q.resize=res; q.imwrite=wr; Q.cv2=q; Q.T[k]()
if __name__=='__main__':
    with Pool(4) as p: p.map(uno,sys.argv[1:] or ['mA','mB','mC','mD','hoyo','brasas','lava','cosmos','nublado','rama'],1)
