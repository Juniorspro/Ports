# Compara las manos de MonkeyHand antes (MediaPipe) y ahora (JX Hand) en el espacio del juego, contra la verdad de los clips
# (los de banco/medir/gen.py). Uso: medir.py SALIDAS SUFIJO [SUFIJO …] [--pantalla ms]   SALIDAS: lo que dejó PruebaJuego
import sys, os, numpy as np
A=sys.argv[1:]; D=0.028
if '--pantalla' in A: i=A.index('--pantalla'); D=float(A[i+1])/1e3; del A[i:i+2]
P=[0,5,9,13,17]; TH=np.tan(np.radians(50)); ASP=.75; W,H=480,640
def tray(v,t):
    m=np.maximum(0,t-1.0); a=v*0.55; return 240+110*np.sin(m*a*2.2), 320+90*np.sin(m*a*1.7+.6)-90*np.sin(.6), .45*np.sin(m*a*1.3), 1+.18*np.sin(m*a*.9)
def lee(f): x=np.fromfile(f,'<f4').reshape(-1,129); return x[:,0]/1e3, x[:,1:].reshape(len(x),2,64)
def a_imagen(o): r=np.linalg.norm(o,axis=-1); return np.stack([(o[...,0]/-o[...,2]/TH/ASP+1)/2*W,(1-o[...,1]/-o[...,2]/TH)/2*H],-1), r
def al_juego(p,r): v=np.stack([(p[...,0]/W*2-1)*TH*ASP,(1-p[...,1]/H*2)*TH,-np.ones(p.shape[:-1])],-1); return v/np.linalg.norm(v,axis=-1,keepdims=True)*r[...,None]
def verdad(p0,r0,v,t):
    x0,y0,a0,e0=tray(v,np.zeros(1)); x,y,a,e=tray(v,t); q=(p0-np.array([x0[0],y0[0]])); c,s=np.cos(a-a0)*e/e0,np.sin(a-a0)*e/e0
    p=np.stack([c[:,None]*q[:,0]-s[:,None]*q[:,1]+x[:,None],s[:,None]*q[:,0]+c[:,None]*q[:,1]+y[:,None]],-1); return al_juego(p,r0[None]/(e/e0)[:,None])
def una(d,clip,suf,v):
    t,m=lee(f'{d}/{clip}.{suf}.bin'); q=(t>.6)&(t<.95); act=m[:,:,0]>0; o=m[:,:,1:].reshape(len(m),2,21,3); h=np.argmax(act[q].sum(0)); o0=o[q,h].mean(0); p0,r0=a_imagen(o0); L=np.linalg.norm(o0[9]-o0[0])
    g=verdad(p0,r0,v,t+D); # la mano que esté más cerca (por si cambió de lugar)
    e=np.where(act[:,:,None],np.linalg.norm(o-g[:,None],axis=-1),np.nan); k=np.nanargmin(np.where(np.isnan(e),9e9,e).mean(-1),1); n=np.arange(len(t)); eb=e[n,k]; b=o[n,k]; mv=(t>1.4)&(t<3.8)
    ep=np.linalg.norm(b[:,P].mean(1)-g[:,P].mean(1),axis=-1); vis=~np.isnan(eb[:,0]); d2=lambda z:np.linalg.norm(np.diff(z,2,axis=0),axis=-1); s=d2(b)[mv[1:-1]]; s=s[np.isfinite(s).all(1)]
    return np.array([np.nanmean(eb[mv]),np.nanpercentile(eb[mv].mean(1),95),np.nanmean(ep[mv]),d2(o[:,h])[q[1:-1]].mean(),np.median(s),d2(g)[mv[1:-1]].mean(),1-vis[mv].mean()])/np.array([L]*6+[1])*100
if __name__=='__main__':
    for v in (1,3,6):
        for suf in A[1:]:
            R=np.array([una(A[0],f'{n}_v{v}',suf,v) for n in ('fist','victory','up','thumb')]).mean(0)
            print(f'vel {v} {suf:10s} error {R[0]:5.1f}% (95 %: {R[1]:5.1f}) palma {R[2]:5.1f}% | quieta tiembla {R[3]:.3f} | saltos {R[4]:.2f} (de verdad {R[5]:.2f}) | perdida {R[6]:.1f}%',flush=True)
