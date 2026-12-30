# mezcla: la canción de corrido (45,99 s → 83,49 s) + efectos cortitos en los golpes → aud2/mezcla.wav, aud2/niv.json
import numpy as np,soundfile as sf,librosa,json,subprocess,re
from numpy.lib.stride_tricks import sliding_window_view as W
S=48000;P=60/65;B=lambda k:k*P;D=900/24;N=int(D*S);T0=45.99;v,_=sf.read('aud/full.wav');O=v[int(T0*S):int(T0*S)+N].astype(np.float64).copy();mus=np.sqrt((O**2).mean());O*=.16/mus;M_=O.copy()
def pon(dst,x,g=1.):
    i=int(round(dst*S));j=max(0,-i);n=min(len(x)-j,N-max(0,i))
    if n>0:O[max(0,i):max(0,i)+n]+=g*x[j:j+n]
def fx(n,t,g,pk=None,a=0,b=None,fi=.005,fo=.05,vel=1.,rev=False):
    y,_=librosa.load(f'../gallo/sfx/{n}.mp3',sr=S,mono=False);y=(np.vstack([y,y]) if y.ndim==1 else y).T.astype(np.float64)
    if vel!=1:y=np.stack([librosa.resample(y[:,k],orig_sr=int(S*vel),target_sr=S) for k in(0,1)],1)
    y=y[int(a*S):int(b*S) if b else None]
    if rev:y=y[::-1]
    y=y/np.abs(y).max();m=len(y);t_=np.arange(m)/S;y=y*(np.clip(t_/fi,0,1)*np.clip((m/S-t_)/fo,0,1))[:,None];k=np.abs(y).max(1).argmax()/S if pk is None else pk;pon(t-k,y,10**(g/20))
R=np.random.RandomState(7)
def nota(f,d,a=9,det=1.003):t=np.arange(int(d*S))/S;return np.stack([(np.sin(6.2832*f*t)+.35*np.sin(12.566*f*t+.3)+.12*np.sin(18.85*f*t))*np.exp(-a*t)*np.clip(t/.003,0,1),(np.sin(6.2832*f*det*t)+.35*np.sin(12.566*f*t))*np.exp(-a*t)*np.clip(t/.003,0,1)],1)
def bloque(t,g,f=190,s=0):                          # golpecito de bloque de madera/tierra, hecho acá
    d=.13;x=np.arange(int(d*S))/S;r=R.randn(len(x));r=np.convolve(r,np.ones(9)/9,'same');y=(np.sin(6.2832*(f*x+f*.9*.03*(1-np.exp(-x/.03))))*np.exp(-x*38)+r*1.3*np.exp(-x*60))*np.clip(x/.001,0,1);p=.5+.35*np.sin(s*2.1);pon(t,np.stack([y*(1-p),y*p],1)*1.4,10**(g/20))
def brillo(t,g,fs,paso=.055):
    for i,f in enumerate(fs):pon(t+i*paso,nota(f,.9,7),10**(g/20))
def aire(t,g,d=.36,lo=300,hi=5200,pico=.55):          # barrido de aire, hecho acá
    n=int(d*S);r=R.randn(n,2);X=np.fft.rfft(r,axis=0);y=np.zeros((n,2));u=np.arange(n)/n
    for k in range(9):c=lo*(hi/lo)**(k/8);f=np.fft.rfftfreq(n,1/S);y+=np.fft.irfft(X*np.exp(-((np.log(f+1)-np.log(c))/.22)**2)[:,None],n,axis=0)*np.exp(-((u-pico*(.55+.5*k/8))/.17)**2)[:,None]
    y/=np.abs(y).max();pon(t-pico*d,y,10**(g/20))
la=[1046.5,1318.5,1568,2093]
fx(784,B(4.98),-17,b=2.6,rev=True,fi=1.2,fo=.03,pk=2.55);fx(788,B(5),-13);fx(1286,B(5)+.02,-19);brillo(B(5)+.12,-31,la)
for i in range(10):bloque(B(5)+.10+i*.075,-22-i*.4,150+14*i,i)
for k in(7,13,21,33):aire(B(k),-17)
for k in(11,29,33.5,34):aire(B(k),-17,.30)
for k in(15,25):aire(B(k),-15,.46,200,4200)
for k in(8,9,10):[bloque(B(k)+j*.05,-19,170+30*j,j) for j in range(3)]
for k0 in(17,31):[bloque(B(k0)-.10+j*.026,-24,240+22*j,j) for j in range(15)]
brillo(B(19)-.05,-29,[784,1046.5,1318.5,1568,2093]);[bloque(B(21)+j*P/4,-27,300+20*j,j) for j in range(8)]
fx(784,B(22.98),-16,b=2.6,rev=True,fi=1.,fo=.03,pk=2.55);fx(788,B(23),-11.5);fx(1286,B(23)+.02,-17);brillo(B(23)+.14,-30,la)
fx(788,B(28),-17);[bloque(B(28)+.05+j*.045,-20,130+R.randint(120),j) for j in range(18)]
bloque(B(27),-15,120);bloque(B(27.5),-15,95)
for j,k in enumerate((29,29.5,30,30.5)):bloque(B(k)+.05,-17,150+20*j,j)
bloque(B(34.5)+.17,-12,330,0);brillo(B(34.5)+.17,-28,[1318.5,2093],.03);aire(B(35)+.05,-19,.8,150,3000,.3);brillo(B(37)+.05,-31,[784,1046.5,1318.5,1568])
for i in range(9):bloque(B(38.35)+i*.055,-22,260+26*i,i)
t=np.arange(N)/S;f=np.clip((D-t)/1.5,0,1);O*=(np.sin(f*np.pi/2)**1.4*np.clip(t/.012,0,1))[:,None]
def lufs(p):q=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr.split('Summary')[-1];return float(re.search(r'I:\s+(-?[\d.]+)',q)[1]),float(re.search(r'Peak:\s+(-?[\d.]+)',q)[1])
g=1.
for it in range(5):
    z=O*g;T=10**(-1.6/20);p=np.abs(z).max(1);l=int(.004*S);pk=W(np.pad(p,(l,l)),2*l+1).max(1);r=np.minimum(1,T/np.maximum(pk,1e-9));k=np.hanning(2*l+1);k/=k.sum();r=np.convolve(np.pad(r,(l,l),mode='edge'),k,'valid');z*=r[:,None];sf.write('aud2/mezcla.wav',z,S,subtype='PCM_24');I,Pk=lufs('aud2/mezcla.wav');print('LUFS',I,'pico',Pk,'limitador',round(20*np.log10(r.min()),1));g*=10**((-14-I)/20)
    if abs(I+14)<.15:break
e=O-M_*(np.sin(f*np.pi/2)**1.4)[:,None]
print('efectos contra música (dB) en golpes',{k:round(20*np.log10(1e-6+np.sqrt((e[int(B(k)*S):int((B(k)+.3)*S)]**2).mean())/np.sqrt((M_[int(B(k)*S):int((B(k)+.3)*S)]**2).mean())),1) for k in(5,7,15,17,21,23,28,34.5)})
m=librosa.resample(M_.mean(1),orig_sr=S,target_sr=24000);n=400;L=np.array([np.abs(m[i*n:(i+1)*n]).max() if (i+1)*n<=len(m) else 0 for i in range(int(D*60)+120)]);L/=np.percentile(L,99);json.dump([round(float(min(1,x**1.1)),3) for x in L],open('aud2/niv.json','w'))
