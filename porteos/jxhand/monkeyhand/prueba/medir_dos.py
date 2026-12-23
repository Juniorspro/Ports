# Manos que se cruzan, que se tapan, lejos y falsas, adentro del juego. Uso: medir_dos.py SALIDAS CLIPS SUFIJO [SUFIJO …]
import sys, json, numpy as np; from medir import lee, a_imagen, P
D,V,*SUF=sys.argv[1:]
def verdad(c,k,quien): j=json.load(open(f'{V}/{c}.json')); n='AB'.index(quien); M=np.array(j['M'][k]).reshape(-1,2,3); q=np.load(f'{V}/ref_{j["fotos"][n]}.npy'); return M[n,:,:2]@q.T+M[n,:,2:]
for suf in SUF:
    for c in ('cruce2_lento','cruce2_medio','cruce2_rapido','cruce_lento','cruce_rapido'):
        t,m=lee(f'{D}/{c}.{suf}.bin'); r={}
        for w in 'AB':
            s=[]
            for i in range(30,len(t)):
                g=verdad(c,min(149,int(t[i]*30)),w).T; l=np.linalg.norm(g[9]-g[0]); e=[np.linalg.norm(a_imagen(m[i,h,1:].reshape(21,3))[0]-g,axis=1).mean()/l if m[i,h,0]>0 else 9 for h in (0,1)]; s.append(int(np.argmin(e)) if min(e)<.35 else -1)
            v=[x for x in s if x>=0]; r[w]=(f'{np.mean(np.array(s)<0)*100:.0f}% sin mano',sum(a!=b for a,b in zip(v,v[1:])))
        z=m[60:,:,0]>0; o=m[60:,:,1:].reshape(-1,2,21,3)[:,:,9]; paso=np.linalg.norm(np.diff(o,axis=0),axis=-1)[z[1:]&z[:-1]]; pega=0 # (dos manos del juego sobre la misma de la cámara: centros a menos de 0,1 de mano)
        for i in range(60,len(t)):
            if m[i,0,0]>0 and m[i,1,0]>0: x=a_imagen(m[i,:,1:].reshape(2,21,3))[0]; pega+=np.linalg.norm(x[0]-x[1],axis=1).mean()<.1*np.linalg.norm(x[0,9]-x[0,0])
        print(suf,c,'· por mano (cuánto falta o está lejos de la verdad, veces que cambió de lugar):',r,f'· el juego tiene las dos {z.all(1).mean()*100:.0f}% del tiempo, encimadas en la misma {pega/len(z)*100:.0f}% · salto más grande en un paso {paso.max():.2f}')
    for c,seg in (('tapada_corta',.3),('tapada_larga',.7)):
        t,m=lee(f'{D}/{c}.{suf}.bin'); a=m[:,:,0]>0; o=[]
        for ini in (1.5,2.9):
            antes=int(np.argmax(a[int((ini-.05)*60)])); w=[i for i in range(int((ini+seg)*60),len(t)) if a[i].any()]; o.append((round((t[w[0]]-ini-seg)*1e3),bool(a[w[0],antes])) if w else None)
        print(suf,c,'(ms hasta volver, en el mismo lugar)',o,'pasos con mano de más:',int((a.sum(1)>1).sum()))
    print(suf,'lejos, pasos con mano:',{p:f'{(lee(f"{D}/lejos_{p}.{suf}.bin")[1][:,:,0]>0).any(1).mean()*100:.0f}%' for p in (120,90,70,55,45,36,30)},'· sin manos, pasos con una falsa:',f'{(lee(f"{D}/sin_manos.{suf}.bin")[1][:,:,0]>0).any(1).mean()*100:.1f}%')
