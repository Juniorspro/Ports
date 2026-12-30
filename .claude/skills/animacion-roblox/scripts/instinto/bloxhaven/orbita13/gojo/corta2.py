"""ulti calcada: bloques del original (117 s) unidos donde la música pega mejor · escribe el mapa de tiempos"""
import wave,numpy as np,json,sys
def r(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,2).astype(float)/32768
def g(f,x): w=wave.open(f,'w'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes()); w.close()
S=44100; X=r('gojo/au/u_inst.wav'); mo=X.mean(1)
B=[[1.5,17.1],[18.15,31.6],[40.35,42.9],[44.55,46.3],[54.9,58.7],[66.9,68.75],[82.3,91.13],[92.4,98.7]]; C=.30
from numpy.fft import rfft
def esp(a,n=8192,h=1024,k=14): # huella de lo que suena alrededor de a
    q=[np.abs(rfft(mo[int(a*S)+i*h:int(a*S)+i*h+n]*np.hanning(n))) for i in range(k)]; M=np.array([[np.log1p(40*f[int(e*n/S):int(e*1.19*n/S)+1].mean()) for e in 55*2**(np.arange(30)/4)] for f in q]); return (M-M.mean())/M.std()
for i in range(1,len(B)):
    ref=esp(B[i-1][1]-C); best=max(((ref*esp(B[i][0]+d)).mean(),d) for d in np.arange(-.22,.23,.02)); B[i][0]=round(B[i][0]+best[1],2); print(i,'une en',B[i][0],'parecido %.2f'%best[0])
Y=np.zeros((int(70*S),2)); p=0; MAPA=[]
for i,(a,b) in enumerate(B):
    q=X[int(a*S):int(b*S)].copy(); n=int(C*S); u=np.linspace(0,1,n)[:,None]
    if p: e0=np.sqrt((Y[p-n:p]**2).mean())+1e-4; e1=np.sqrt((q[:n]**2).mean())+1e-4; Y[p-n:p]*=np.cos(u*np.pi/2); q[:n]*=np.sin(u*np.pi/2); j=p-n
    else: q[:int(.05*S)]*=np.linspace(0,1,int(.05*S))[:,None]; j=0
    Y[j:j+len(q)]+=q; p=j+len(q); MAPA.append((round(j/S,3),a,b))
n=int(1.5*S); Y[p-n:p]*=np.linspace(1,0,n)[:,None]**1.4; Y=Y[:p]; Y*=.93/np.abs(Y).max(); g('gojo/au/ulti_larga.wav',Y)
# corte de imagen: a mitad del cruce
M=[(0 if i==0 else round(s+C/2,3),round(a+(0 if i==0 else C/2),3)) for i,(s,a,b) in enumerate(MAPA)]; json.dump(dict(m=M,fin=round(p/S,3)),open('gojo/mapa.json','w')); print('fin',p/S,M)
