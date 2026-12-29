import librosa,numpy as np,sys
d='/tmp/claude-0/s/229433349297/scratchpad/premios/aud/'
def env(y,sr,h=128):
    S=np.log1p(200*librosa.feature.melspectrogram(y=y,sr=sr,n_fft=1024,hop_length=h,n_mels=48)); o=np.maximum(0,np.diff(S,axis=1)); lo=o[:8].mean(0); return (o.mean(0)+lo)*1., sr/h
def ajusta(n,a,b,lo,hi):
    y,sr=librosa.load(d+n+'.wav',sr=22050,offset=a,duration=b-a); e,f=env(y,sr); e=e-np.median(e); e=np.convolve(e,np.hanning(7),'same'); best=[]
    for bpm in np.arange(lo,hi,.05):
        P=60/bpm; k=np.arange(int((b-a)/P)-1)
        for ph in np.arange(0,P,.006): best.append((e[np.minimum(len(e)-1,((ph+k*P)*f).astype(int))].mean(),bpm,a+ph))
    best.sort(reverse=True); return best[0],[x for x in best if abs(x[1]-best[0][1])>1.5][0]
for n,a,b,lo,hi in (('intro-and-epic-trailer',16,42,115,140),('intro-and-epic-trailer',40,66,115,140),('game-vs-game',14,40,150,175),('game-vs-game',36,60,150,175),('our-street',0,30,120,150),('our-street',74,103,120,150)): print(n,a,b,[tuple(round(float(v),3) for v in x) for x in ajusta(n,a,b,lo,hi)],flush=True)
