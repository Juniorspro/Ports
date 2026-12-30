# empalme: c[0..x) + c[x+4 compases..), alineado a la muestra, con fundido corto
import librosa,numpy as np,soundfile as sf,subprocess
subprocess.run('ffmpeg -v error -y -i ref/c.mp4 -vn -ar 48000 -ac 2 aud/c.wav',shell=True)
y,sr=sf.read('aud/c.wav');m=y.mean(1)
x=16.40;n=int(1.2*sr);q=m[int(x*sr)-n//2:int(x*sr)+n//2];b=None
import scipy.signal as S
base=int((x+12.0)*sr)-n//2;r=m[base:base+n+int(.6*sr)];c=S.correlate(r,q,'valid')/np.sqrt(S.fftconvolve(r**2,np.ones(n),'valid')*(q**2).sum());i=int(c.argmax());d=(base+i-(int(x*sr)-n//2))
print('salto',d/sr,'parecido',round(float(c[i]),3),'compás esperado 12.24')
k=int(x*sr);f=int(.04*sr);w=np.linspace(0,1,f)[:,None]
z=np.concatenate([y[:k-f//2],y[k-f//2:k+f//2]*np.cos(w*np.pi/2)+y[k-f//2+d:k+f//2+d]*np.sin(w*np.pi/2),y[k+f//2+d:]])
sf.write('aud/emp.wav',z,sr);print('dur',len(z)/sr);open('aud/salto.txt','w').write(str(d/sr))
v,s2=librosa.load('aud/emp.wav',sr=22050);H=128
o=librosa.onset.onset_strength(y=v,sr=s2,hop_length=H);T=np.arange(len(o))*H/s2
P=np.array([z for z in np.arange(.380,.385,.00005)]);sc=[abs((o*np.exp(-2j*np.pi*T/p)).sum()) for p in P];p=P[int(np.argmax(sc))];ph=(np.angle((o*np.exp(-2j*np.pi*T/p)).sum())/(-2*np.pi)*p)%p;print('pulso',p,'fase',ph)
M=librosa.feature.melspectrogram(y=v,sr=s2,hop_length=H,n_mels=64,fmax=8000);L=librosa.power_to_db(M)
def pk(a,b,u):
    e=np.maximum(0,np.diff(L[a:b],axis=1)).mean(0);j=librosa.util.peak_pick(e,pre_max=12,post_max=12,pre_avg=40,post_avg=40,delta=u,wait=18);return [(round(float(T[i+1]),2),round(float(e[i]),1)) for i in j]
print('graves',pk(0,5,2.2));print('medios',pk(14,40,1.6))
r=librosa.feature.rms(y=v,hop_length=512)[0];print('nivel/s',[int(20*np.log10(r[int(i*s2/512):int((i+1)*s2/512)].mean()+1e-6)) for i in range(int(len(v)/s2))])
