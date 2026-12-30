import json,subprocess,wave,numpy as np
from guion import *
HZ=44100
def carga(p,af='anull'):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-af',af,'-ac','1','-ar',str(HZ),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).copy()
def env(x):
    n=int(.02*HZ); return np.sqrt(np.convolve(x*x,np.ones(n)/n,'same'))
def trozos(x,T):
    e=env(x); um=10**(-42/20); R=[]
    for i,(a,b) in enumerate(T):
        lo=(T[i-1][1]+a)/2 if i else max(0,a-.6); hi=(b+T[i+1][0])/2 if i+1<len(T) else min(len(x)/HZ,b+.8)
        s=np.where(e[int(lo*HZ):int(hi*HZ)]>um)[0]; p,q=int(lo*HZ)+s[0],int(lo*HZ)+s[-1]
        R.append(x[max(0,p-int(.03*HZ)):q+int(.08*HZ)].copy())
    return R
def pausas(y,mx):
    e=env(y)<10**(-40/20); out=[]; i=0; n=len(y)
    while i<n:
        j=i
        while j<n and e[j]==e[i]: j+=1
        s=y[i:j]; m=int(mx*HZ)
        if e[i] and len(s)>m: 
            h=m//2; f=np.linspace(1,0,h); out.append(s[:h]*f+s[-h:]*(1-f)) ; out.append(np.zeros(m-h,np.float32))
        else: out.append(s)
        i=j
    return np.concatenate(out)
def tempo(y,k):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-af',f'atempo={k:.4f}','-f','f32le','-'],input=y.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).copy()
def borde(y):
    y=y.copy(); a,b=int(.012*HZ),int(.05*HZ); y[:a]*=np.linspace(0,1,a); y[-b:]*=np.linspace(1,0,b); return y
def nivel(y): 
    v=y[env(y)>.01]; return y*(.11/max(1e-4,float(np.sqrt(np.mean(v*v)))))
def saca(y,p,af):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(HZ),'-ac','1','-i','-','-af',af,'-c:a','libvorbis','-q:a','6',p],input=y.astype(np.float32).tobytes(),check=True)
VOZ='highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,alimiter=limit=0.89:level=disabled'
tab={}
for k,idi in enumerate(IDI):
    T=lambda c: json.load(open(f'crudo/{c}_{idi}.json'))
    R=trozos(carga(f'crudo/escena_{idi}.wav'),T('escena')); y=np.zeros(int(27.1*HZ),np.float32); inf=[]
    R=[pausas(r,.28) for r in R]; D=[len(r)/HZ for r in R]; fin=0; tr=[]
    for i,r in enumerate(R):
        a=DIA[i][0]; sig=DIA[i+1][0] if i+1<len(DIA) else 25.4
        if D[i]>sig-.12-a: a=max(a-.55,fin+.2)
        a=max(a,fin+.16); z=sig-.12
        if D[i]>(z-a)*1.12 and i+2<len(DIA) and D[i+1]<DIA[i+2][0]-sig-.5: z+=.3
        f=max(1,D[i]/(z-a)); r=tempo(r,f) if f>1.005 else r
        r=borde(nivel(r)); p=int(a*HZ); y[p:p+len(r)]+=r[:len(y)-p]; fin=a+len(r)/HZ; tr.append((round(a,2),round(fin,2))); inf.append((round(a,2),round(fin,2),round(f,2)))
    tab[f'despertar_{idi}']=tr
    saca(y,f'final/1_despertar_{idi}.ogg',VOZ+',aecho=0.9:0.5:43|71|113:0.16|0.11|0.07,volume=6.5dB,alimiter=limit=0.89:level=disabled'); print(idi,'despertar dur/acelera',inf)
    for c,gap,mx,num in (('frases',1.0,.45,2),('charla',.75,.7,3)):
        R=trozos(carga(f'crudo/{c}_{idi}.wav'),T(c)); L=[np.zeros(int(.15*HZ),np.float32)]; t=.15; tr=[]
        for r in R:
            r=borde(nivel(pausas(r,mx))); tr.append((round(t,2),round(t+len(r)/HZ,2))); L+= [r,np.zeros(int(gap*HZ),np.float32)]; t+=len(r)/HZ+gap
        saca(np.concatenate(L),f'final/{num}_{c}_{idi}.ogg',VOZ); tab[f'{c}_{idi}']=tr; print(idi,c,round(t,1),'s',tr)
json.dump(tab,open('final_tiempos.json','w'))
