# mezcla.py registro.log T0 entrada.mp4 salida.mp4 [desde_cuadro] [amb_id vol] : pone en el video los sonidos que el juego dijo que tocó (MOV SON t id inicio volumen velocidad duración)
import sys,re,os,subprocess,json
import numpy as np
SR=44100; LIB='lib/'
def lee(i):
    f=LIB+f'{i}.ogg'
    if not os.path.exists(f) or os.path.getsize(f)<500:
        subprocess.run(['curl','-sL','-A','curl/8','-o',f,f'https://assetdelivery.roblox.com/v1/asset/?id={i}'])
    p=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(p,np.float32).reshape(-1,2)
def main():
    log,T0,ent,sal=sys.argv[1],float(sys.argv[2]),sys.argv[3],sys.argv[4]; d0=int(sys.argv[5]) if len(sys.argv)>5 else 0; amb=sys.argv[6:8]
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',ent],capture_output=True,text=True).stdout); n=int((dur+.1)*SR); mix=np.zeros((n,2),np.float32); C={}; k=0
    for m in re.finditer(r'MOV SON ([-\d.]+) (\d+) ([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+)',open(log,errors='ignore').read()):
        t,i,ini,vo,sp,du=float(m[1])-T0-d0/30,m[2],float(m[3]),float(m[4]),float(m[5]),float(m[6])
        if t<-.05 or t>dur: continue
        if i not in C:
            try: C[i]=lee(i)
            except Exception as e: print('falla',i,e); C[i]=np.zeros((10,2),np.float32)
        a=C[i][int(ini*SR):]; L=int(len(a)/sp) if du<=0 else min(int(len(a)/sp),int(du*SR))
        if L<20: continue
        x=np.arange(L)*sp; j=np.minimum(x.astype(int),len(a)-2); f=(x-j)[:,None]; b=a[j]*(1-f)+a[j+1]*f
        if du>0: q=min(int(.16*SR),L//2); b[-q:]*=np.linspace(1,0,q)[:,None]
        p=max(0,int(t*SR)); L=min(L,n-p); mix[p:p+L]+=b[:L]*vo; k+=1
    if amb:
        a=lee(amb[0]); L=min(n,len(a)); mix[:L]+=a[:L]*float(amb[1])
    # compresor parecido al del juego (umbral -15 dB, 4:1, 4 ms / 140 ms, +2 dB)
    env=0.; e=np.abs(mix).max(1); g=np.ones(n,np.float32); at,re_=np.exp(-1/(.004*SR)),np.exp(-1/(.14*SR)); B=32; ee=e[:n//B*B].reshape(-1,B).max(1); at,re_=at**B,re_**B
    for q,v in enumerate(ee):
        env=v+(env-v)*(at if v>env else re_); db=20*np.log10(env+1e-6); g[q*B:(q+1)*B]=10**((min(0,-15+(db+15)/4-db) if db>-15 else 0)/20)
    mix=mix*g[:,None]*1.26; pico=np.abs(mix).max(); print('sonidos',k,'pico sin limitar %.2f'%pico,'rms %.3f'%np.sqrt((mix**2).mean())); mix=np.tanh(mix*.9)
    subprocess.run(['ffmpeg','-v','error','-y','-i',ent,'-f','f32le','-ar',str(SR),'-ac','2','-i','-','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','160k','-shortest',sal],input=mix.astype(np.float32).tobytes())
main()
