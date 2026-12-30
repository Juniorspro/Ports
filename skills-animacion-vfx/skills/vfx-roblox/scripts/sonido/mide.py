import numpy as np,sys; from scipy.io import wavfile
B=(20,40,80,160,320,640,1280,2560,5120,10240)
def mide(f,a=.2,b=8.8):
    s,x=wavfile.read(f); x=x.astype(float); x=x.mean(1) if x.ndim>1 else x; x/=32768; X=x[int(a*s):int(min(b,len(x)/s)*s)]
    e=np.sqrt(np.convolve(X**2,np.ones(441)/441,'same'))[::44]; v=e.std()/e.mean(); e=e-e.mean(); F=np.abs(np.fft.rfft(e*np.hanning(len(e)))); fr=np.fft.rfftfreq(len(e),44/s); q=(fr>1)&(fr<60); j=np.argsort(-F[q])[:6]
    n=1<<14; P=np.mean([np.abs(np.fft.rfft(X[i:i+n]*np.hanning(n)))**2 for i in range(0,len(X)-n,n//2)],0); f_=np.fft.rfftfreq(n,1/s)
    print(f,'dur %.1f nivel %.2f variacion %.2f temblor'%(len(x)/s,np.sqrt((X**2).mean()),v),np.round(fr[q][j],1),[round(10*np.log10(P[(f_>=b)&(f_<b*2)].sum()/P.sum()),1) for b in B])
if __name__=='__main__': [mide(f) for f in sys.argv[1:]]
