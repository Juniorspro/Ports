# mezcla: arma la canción por compases + efectos → aud/mezcla.wav, aud/niv.json
import numpy as np,soundfile as sf,librosa,json,subprocess
S=48000;v,_=sf.read('ref/a.wav');v=v.astype(np.float64);BP=.627;B0=.142;B=lambda k:B0+k*BP;D=44.0;N=int(D*S);O=np.zeros((N,2))
def pon(dst,x,g=1.):
    i=int(round(dst*S));j=max(0,-i);n=min(len(x)-j,N-max(0,i))
    if n>0:O[max(0,i):max(0,i)+n]+=g*x[j:j+n]
def tr(a,b,fi=.03,fo=.03):
    x=v[int(a*S):int(b*S)].copy();n=len(x);t=np.arange(n)/S;return x*(np.sin(np.clip(t/fi,0,1)*np.pi/2)*np.sin(np.clip((n/S-t)/fo,0,1)*np.pi/2))[:,None]
C=10**(5.0/20)                       # la calma sube 5 dB
SH=10.032*2                          # dos frases
x0=13.06;pon(0,tr(0,x0+.05,.01,.1),C);a=x0-.05+SH;p=tr(a,35.235,.1,.012);pon(x0-.05,p,C*1.05)
# DROP 1: 35.25 → frenada de cinta desde el pulso 38
d1=B(24);s0=35.238;L=B(38)-d1;pon(d1-.012,tr(s0,s0+L+.012,.004,.004))
n=int(1.254*S);u=np.linspace(0,1,n);pos=(s0+L+.012)*S+np.cumsum((1-u)**1.15)-1;ip=pos.astype(int);f=(pos-ip)[:,None];st=v[ip]*(1-f)+v[ip+1]*f;st*=((1-u)**.5)[:,None];pon(B(38),st)
# RESPIRO: 30.24 → «to find your dreams», se corta para el canto
r0=30.24;r=tr(r0,34.42,.12,.35);pon(B(40),r,C*1.05)
# DROP 2: 45.28 → 55.03
d2=B(48);pon(d2-.012,tr(45.268,55.315,.004,.03))
# CIERRE: vuelve al comienzo
c=tr(.0,3.95,.01,1.3);pon(B(64)-.142+.0,c,C*1.05)
def fx(n,t,g,pk=None,a=0,b=None,fi=.005,fo=.05,lp=None,vel=1.,rev=False):
    y,_=librosa.load(f'sfx/{n}.mp3',sr=S,mono=False);y=(np.vstack([y,y]) if y.ndim==1 else y).T.astype(np.float64)
    if vel!=1:y=np.stack([librosa.resample(y[:,k],orig_sr=int(S*vel),target_sr=S) for k in(0,1)],1)
    y=y[int(a*S):int(b*S) if b else None]
    if rev:y=y[::-1]
    y=y/np.abs(y).max();m=len(y);tt=np.arange(m)/S;y=y*(np.clip(tt/fi,0,1)*np.clip((m/S-tt)/fo,0,1))[:,None]
    k=np.abs(y).max(1).argmax()/S if pk is None else pk;pon(t-k,y,10**(g/20))
# --- efectos
fx(498,.10,-14)                                  # latido, ojos
fx(1772,B(4)+.12,-13,pk=.05,b=1.05,fo=.15)       # cloqueo cómico
fx(1772,B(6)+.35,-16,pk=.05,a=1.45,b=2.5,fo=.2)
fx(490,B(8)+.0,-20);fx(490,B(10),-20)            # corazón en el huevo
fx(2182,B(14)-.02,-10);fx(2182,B(14.5),-13,vel=1.25);fx(2182,B(15)-.03,-7,vel=.8);fx(1143,B(15),-15)   # se rompe
fx(1492,B(18)+.1,-20)
fx(784,B(23.8),-9,a=0,b=5.2,rev=True,fi=1.5,fo=.03,pk=5.15)  # subida al revés
fx(788,B(24),-7);fx(1300,B(24)+.03,-9,fo=2)
for k in(26,28,32,36):fx(1490,B(k)-.02,-17)
fx(2908,B(32),-13);fx(2182,B(28),-14);fx(2182,B(29),-14);fx(2182,B(30),-14);fx(2182,B(31),-14)
fx(2697,B(41.2),-17,fo=.6)                        # alas, cae
fx(1772,B(42)+.15,-17,pk=.05,b=1.05,fo=.15)
# el canto: 2,2 s; la última sílaba llega al drop
fx(2470,B(48)-1.78,-8.5,pk=0,a=.12,b=1.84,fo=.10);fx(784,B(47.9),-15,b=4.0,rev=True,fi=1.,fo=.03,pk=3.95)
fx(788,B(48),-5.5);fx(1286,B(48)+.02,-8);fx(1279,B(50),-11,fo=2)
for k in(52,54,56):fx(1490,B(k)-.02,-16)
fx(2182,B(52),-12);fx(2908,B(54),-13)
for k in(56,57,58):fx(2182,B(k),-12)
fx(2918,B(60),-9,a=1.6,b=7,fo=2);fx(2697,B(60)+.1,-12,fo=.6);fx(2697,B(62),-13,fo=.6)
fx(2432,B(65),-24,fo=.8)
# eco del canto en el cierre
fx(2470,B(66.6),-21,pk=0,a=.12,b=2.1,fo=.3)
_i=int((B(48)-.085)*S);_j=int((B(48)-.013)*S);_m=int(.012*S);O[_i:_i+_m]*=np.linspace(1,.03,_m)[:,None];O[_i+_m:_j]*=.03
t=np.arange(N)/S;f=np.clip((D-t)/1.0,0,1);O*=(np.sin(f*np.pi/2)**1.3)[:,None];sf.write('aud/pre.wav',O,S,subtype='FLOAT')
def lufs(p):
    q=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1];import re
    return float(re.search(r'I:\s+(-?[\d.]+)',q)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',q)[1])
from numpy.lib.stride_tricks import sliding_window_view as W
g=1.
for it in range(4):
    z=O*g;T=10**(-1.6/20);p=np.abs(z).max(1);l=int(.004*S);pk=W(np.pad(p,(l,l)),2*l+1).max(1);r=np.minimum(1,T/np.maximum(pk,1e-9));k=np.hanning(2*l+1);k/=k.sum();r=np.convolve(np.pad(r,(l,l),mode='edge'),k,'valid');z*=r[:,None];sf.write('aud/mezcla.wav',z,S,subtype='PCM_24');I,P=lufs('aud/mezcla.wav');print('LUFS',I,'pico',P,'limitador',round(20*np.log10(r.min()),1));g*=10**((-14-I)/20)
    if abs(I+14)<.15:break
m=librosa.resample(np.abs(O).max(1)*0+O.mean(1),orig_sr=S,target_sr=24000);n=400;R=np.array([np.abs(m[i*n:(i+1)*n]).max() if (i+1)*n<=len(m) else 0 for i in range(int(D*60)+120)]);R/=np.percentile(R,99);json.dump([round(float(min(1,x**1.1)),3) for x in R],open('aud/niv.json','w'))
print('rms por pulso',[int(20*np.log10(1e-6+np.sqrt((z[int(B(k)*S):int(B(k+1)*S)]**2).mean()))) for k in range(0,69)])
