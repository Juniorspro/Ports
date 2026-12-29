# letras y dibujos de LUCKY POWER → o12/dib
import os
src=open('/tmp/claude-0/s/948791003206/scratchpad/o12/arte/corta.py').read(); L=src.split('\n'); ini='\n'.join(x for x in L if not x.startswith(('for ','    for ','m=cv2')))
exec(ini)
for f,n in (('desp_es','w_desp_es'),('desp_en','w_desp_en'),('desp_en2','w_desp_en'),('tirar_es','w_tirar_es'),('lucky','w_lucky'),('lucky2','w_lucky')):
    if os.path.exists('rz/'+f+'.png'): palabra(f+'.png',n); print(n,cv2.imread(S+n+'.png',-1).shape)
for n,q in zip('mochila cerrado lucky reloj tacho vueltas'.split(),celdas(lim('ico_lucky.png'),3,2)): g('i_'+n,encaja(q,256,.05))
