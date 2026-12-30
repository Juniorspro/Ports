import librosa,numpy as np,json
v,s=librosa.load('aud/emp.wav',sr=22050);n=int(s/60);r=np.array([np.abs(v[i*n:(i+1)*n]).max() if (i+1)*n<=len(v) else 0 for i in range(int(36*60))]);r=r/np.percentile(r,99);json.dump([round(float(min(1,x**1.15)),3) for x in r],open('aud/niv.json','w'))
