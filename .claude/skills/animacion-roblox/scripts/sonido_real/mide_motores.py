# parejo = cuánto se mueve el volumen (dB) en tramos de 0,25 s; f0 = golpes de motor por segundo (autocorrelación); corte = cuánto cambia el timbre del principio al final
import json,subprocess,numpy as np,concurrent.futures as cf,sys
o={}; 
for f in (sys.argv[1:] or ['todos10.json','todos12.json']):
    for k,v in json.load(open(f)).items():
        if k in ('ralenti','motor','moto','charger','ferrari','suv','camion','motos','hotrod'):
            for a in v: o[a[0]]=(k,a[1],a[2])
MAL=('Traffic','Servo','Phone','Printer','Viewliner','Superliner','Train','Drill','Conveyor','Synth','Oil','Submarine','Command','Motor Sounds','Ice','Ups','Force','Record','Flutter','PERC','Jet','Carnival','Negative','Halala','Drone','Pier','Ride','Helicopter','Pod')
def m(i):
    try: x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'lib/{i}.ogg','-ac','1','-ar','11025','-f','f32le','-'],capture_output=True).stdout,'<f4')
    except Exception: return i,None
    if len(x)<11025*3: return i,None
    n=2756; k=len(x)//n; r=20*np.log10(np.sqrt((x[:k*n].reshape(k,n)**2).mean(1))+1e-6); best=None
    L=min(k,24) # mejor ventana de 6 s
    for a in range(0,k-L+1,2):
        s=r[a:a+L].std(); 
        if r[a:a+L].mean()>r.max()-12 and (best is None or s<best[0]): best=(s,a)
    if not best: return i,None
    s,a=best; y=x[a*n:(a+L)*n]; e=np.abs(y); e=e-e.mean(); F=np.fft.rfft(e,2*len(e)); ac=np.fft.irfft(np.abs(F)**2)[:len(e)]; lo,hi=int(11025/160),int(11025/5); j=lo+ac[lo:hi].argmax(); f0=11025/j
    S=np.abs(np.fft.rfft(y*np.hanning(len(y))))**2; f=np.fft.rfftfreq(len(y),1/11025); c=(S*f).sum()/S.sum()
    return i,(round(s,2),round(a*.25,1),round(float(r[a:a+L].mean()),1),round(f0,1),round(float(ac[j]/ac[0]),2),int(c),round(len(x)/11025,1))
I=[i for i,v in o.items() if not any(q in v[1] for q in MAL)]
with cf.ThreadPoolExecutor(3) as ex: R=dict(ex.map(m,I))
for i in sorted([i for i in I if R[i]],key=lambda i:R[i][0])[:60]: print(i,o[i][1][:44].ljust(44),*R[i])
