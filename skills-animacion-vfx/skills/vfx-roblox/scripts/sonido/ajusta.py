import numpy as np,glob,itertools,os; from scipy.io import wavfile; from scipy.optimize import nnls
S=44100; N=1<<14; f=np.fft.rfftfreq(N,1/S); C=30*2**(np.arange(0,29)/3); w=np.ones(len(C)); 
def bandas(x): P=np.mean([np.abs(np.fft.rfft(x[i:i+N]*np.hanning(N)))**2 for i in range(0,len(x)-N,N//2)],0); return np.array([P[(f>=c/2**(1/6))&(f<c*2**(1/6))].sum()+1e-9 for c in C])
def lee(p,a=0,b=1e9): s,x=wavfile.read(p); x=x.astype(float)/32768; return x[int(a*s):int(min(b,len(x)/s)*s)]
R={k:bandas(lee(f'{k}.wav',.2,8.8)) for k in('221225','221223')}; R={k:v/v.sum() for k,v in R.items()}
L={}
for p in sorted(glob.glob('lib/*.wav')):
    x=lee(p,1,22); n=os.path.basename(p)[:-4]
    for v in(.75,1,1.3): y=np.interp(np.arange(0,len(x)-1,v),np.arange(len(x)),x); b=bandas(y); L[n,v]=(b/b.sum(),np.sqrt((y**2).mean()))
K=list(L); import multiprocessing as mp
def err(m,r): d=10*np.log10(m+1e-5)-10*np.log10(r+1e-5); return np.sqrt((d**2).mean())
def busca(a):
    k,i=a; r=R[k]; best=[]; W=1/(r+.004)
    for j in range(i+1,len(K)):
        for q in range(j+1,len(K)):
            if len({K[i][0],K[j][0],K[q][0]})<3: continue
            A=np.stack([L[K[z]][0] for z in(i,j,q)],1); s,_=nnls(A*W[:,None],r*W); e=err(A@s,r); best.append((e,(i,j,q),tuple(s)))
    return sorted(best)[:3]
if __name__=='__main__':
    with mp.Pool(4) as p:
        for k in R:
            B=sorted(sum(p.map(busca,[(k,i) for i in range(len(K)-2)],chunksize=1),[]))[:5]
            for e,I,s in B: print(k,'error %.1f dB'%e,[(K[i],round(float(np.sqrt(q)/L[K[i]][1]),2)) for i,q in zip(I,s)])
