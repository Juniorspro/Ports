# python3 musica.py original.wav sin_voz.wav 3.335 4.055 12.62 salida.wav
# saca la voz de un tramo y tapa el hueco. original.wav: ffmpeg -i video.mp4 original.wav
# sin_voz.wav: pip install demucs && demucs --two-stems vocals original.wav   (queda en separated/htdemucs/original/no_vocals.wav)
# los números: dónde empieza y termina la voz (que el final caiga justo en un pulso) y dónde termina la música
# volumen final: ffmpeg -i salida.wav -af loudnorm=I=-9:TP=-1:LRA=7 -b:a 320k musica.mp3
import sys,wave,numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt
def L(f):
    w=wave.open(f);return np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,w.getnchannels()).astype(np.float64)/32768,w.getframerate()
A,B_,V0,V1,FIN,SAL=sys.argv[1:7];V0,V1,FIN=float(V0),float(V1),float(FIN);o,s=L(A);nv,_=L(B_);n=min(len(o),len(nv));FIN=min(FIN,n/s);N=int(FIN*s);o=o[:N].copy();nv=nv[:N]
a,b=int(V0*s),int(V1*s);x=np.zeros(N);c=int(.012*s);x[a:b]=1;k=np.hanning(2*c+1);x=np.convolve(x,k/k.sum(),'same')[:,None];o=o*(1-x)+nv*x
# relleno propio: golpe al revés + barrido de ruido + tartamudeo a semicorcheas
g=np.random.default_rng(7);D=b-a;t=np.arange(D)/D;im=b
rev=L(A)[0][im:im+D][::-1]*(t[:,None]**2.4)*.75
r=g.standard_normal((D,2));q=np.zeros((D,2));B=24
for i in range(B):
    i0,i1=i*D//B,(i+1)*D//B;f=500*2**(4.3*(i+.5)/B);so=butter(2,[f*.75,min(f*1.5,18000)],'band',fs=s,output='sos');y=sosfilt(so,r[max(0,i0-1500):i1],axis=0)[-(i1-i0):];w0=np.linspace(0,1,i1-i0)[:,None];q[i0:i1]=y
q=sosfiltfilt(butter(2,200,'high',fs=s,output='sos'),q,axis=0);q/=abs(q).max();q*=(t[:,None]**1.7)*.42
paso=.508/8*s;puerta=np.clip(1.25-((np.arange(D)%paso)/paso)*1.25,0,1)[:,None]**.6;q*=.35+.65*puerta
fz=np.linspace(55,220,D)**1.0;sb=np.sin(2*np.pi*np.cumsum(fz)/s)[:,None]*(t[:,None]**1.5)*.22
z=rev+q+sb;fo=int(.006*s);z[-fo:]*=np.linspace(1,0,fo)[:,None];z[:fo]*=np.linspace(0,1,fo)[:,None];o[a:b]+=z
f0=int((FIN-.18)*s);o[f0:]*=(np.cos(np.linspace(0,np.pi,N-f0))[:,None]*.5+.5)
wave_=np.clip(o,-1.4,1.4);w=wave.open(SAL,'wb');w.setnchannels(2);w.setsampwidth(3);w.setframerate(s)
i=(np.clip(o/1.4,-1,1)*8388607).astype(np.int32);w.writeframes(np.frombuffer(i.astype('<i4').tobytes(),np.uint8).reshape(-1,4)[:,:3].tobytes());w.close()
