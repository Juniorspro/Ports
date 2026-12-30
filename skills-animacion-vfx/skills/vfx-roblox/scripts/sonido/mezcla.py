import numpy as np,itertools; from ajusta import *; from mide import mide
NV={'221225':.28,'221223':.24}; T=['9119379079','9125566545','9125566550','9112906396','9112906577','9112823552','9113843881','9125636146']; K2=[k for k in K if k[0] in T]
def cap(n,v,s=24): x=lee(f'lib/{n}.wav',0,24); return np.interp((np.arange(int(s*S))*v)%(len(x)-1),np.arange(len(x)),x)
for k,(hz,pr) in {'221225':(7.1,.55),'221223':(8.3,.30)}.items():
    r=R[k]; W=1/(r+.004); B=[]
    for c in itertools.combinations(K2,3):
        if len({q[0] for q in c})<3 or '9119379079' not in [q[0] for q in c]: continue
        A=np.stack([L[q][0] for q in c],1); s,_=nnls(A*W[:,None],r*W)
        if (s>.004).all(): B.append((err(A@s,r),c,s))
    B.sort(key=lambda b:b[0]); e,c,s=B[0]; g=[float(np.sqrt(a)/L[q][1]*NV[k]) for q,a in zip(c,s)]; print(k,'%.1f dB'%e,c,np.round(g,2))
    t=np.arange(8*S)/S; m=sum(cap(*q,8)*a for q,a in zip(c,g)); m*=1-pr*(.5+.5*np.sin(2*np.pi*hz*t)); m*=NV[k]/np.sqrt((m**2).mean()); wavfile.write(f'mez_{k}.wav',S,(np.tanh(m)*32767).astype('int16')); mide(f'mez_{k}.wav',.1,7.9); mide(f'{k}.wav')
    # los audios del usuario, sin el cierre de TikTok y en bucle sin corte (para que los suba si quiere)
    x=lee(f'{k}.wav',.25,8.9); n=int(.6*S); a=np.linspace(0,1,n); y=x[n:].copy(); y[-n:]=y[-n:]*np.cos(a*np.pi/2)+x[:n]*np.sin(a*np.pi/2); wavfile.write(f'bucle_{k}.wav',S,(y/np.abs(y).max()*.9*32767).astype('int16'))
