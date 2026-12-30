import numpy as np,soundfile as sf,sys
v,s=sf.read('aud/emp.wav');n=int(34*s);v=v[:n].astype(np.float64);t=np.arange(n)/s
# subida suave de la parte tranquila (la la la): hasta +3,5 dB, y del verso inicial +2 dB
g=np.interp(t,[0,5.7,6.2,17.6,18.8,33,34],[2,2,0,0,3.5,3.5,3.5]);v*=10**(g/20)[:,None]
f=np.ones(n);a=int(.012*s);f[:a]=np.linspace(0,1,a);x=np.clip((t-32.5)/1.42,0,1);f*=np.cos(x*np.pi/2)**1.4;v*=f[:,None];v*=float(sys.argv[1])
# limitador simple con anticipación (techo −1,3 dBFS)
T=10**(-1.3/20);p=np.abs(v).max(1);L=int(.004*s);from numpy.lib.stride_tricks import sliding_window_view as W
pk=W(np.pad(p,(L,L)),2*L+1).max(1);r=np.minimum(1,T/np.maximum(pk,1e-9));k=np.hanning(2*L+1);k/=k.sum();r=np.convolve(np.pad(r,(L,L),mode='edge'),k,'valid');v*=r[:,None]
sf.write('aud/mezcla.wav',v,s,subtype='PCM_24');print('reducción máx dB',20*np.log10(r.min()))
