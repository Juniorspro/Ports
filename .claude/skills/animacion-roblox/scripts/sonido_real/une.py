# une.py : dejá los archivos en lib/<número>.ogg y anotalos en C (número, desde qué segundo, cuántos segundos mirar)
# elige el tramo que se repite: busca dos puntos (4 a 8 s) donde la onda de llegada se parece más a la de salida
import subprocess,numpy as np,concurrent.futures as cf,json
C={'comun':(9113005390,9,8),'pickup':(9112988114,18,9),'lujo':(9112734734,9,8),'lujo_r':(9112734732,45,9),'ferrari':(9114406403,12,9),'pesado':(9112938227,11.5,8),'honda':(9114818097,21,9),'honda_r':(9114818582,11,9),'harley':(9114781151,30,9),'harley_r':(9114781163,9,9),'goma':(9120399080,2,9),'goma2':(9126158715,1,9),'chev3':(9112734424,10,8)}
def m(k):
    i,a,d=C[k]; x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(d),'-i',f'lib/{i}.ogg','-ac','1','-ar','11025','-f','f32le','-'],capture_output=True).stdout,'<f4'); w=882; best=(-1,)
    for s in range(0,int(len(x)*.35),441):
        A=x[s:s+w]; na=np.linalg.norm(A)+1e-9; lo=s+int(3.2*11025); B=x[lo:]; 
        if len(B)<w*2: continue
        c=np.correlate(B,A,'valid'); e=np.sqrt(np.convolve(B**2,np.ones(w),'valid'))+1e-9; q=c/(na*e)*np.minimum(na/e,e/na); j=q.argmax()
        if q[j]>best[0]: best=(q[j],s/11025+a,(lo+j)/11025+a)
    s,e=[int((t-a)*11025) for t in best[1:]]; return k,i,round(float(best[0]),2),round(best[1],3),round(best[2],3),round(20*np.log10(np.sqrt((x[s:e]**2).mean())),1)
with cf.ThreadPoolExecutor(3) as ex:
    for r in ex.map(m,C): print(*r)
