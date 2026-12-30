#!/bin/bash
# ve.sh PUERTO [cuales]: laboratorio de auras en grande, uno por poder
cd /tmp/claude-0/s/948791003206/scratchpad; cp o19/fuente/Auras.luau o18/mod/Auras.luau; cp o19/fuente/Volumen.luau o18/mod/Volumen.luau
PRE=${PRE:-n}; P=$1; shift; T=""; for k in ${@:-1 2 3 4}; do find po/fotos/$PRE$k -maxdepth 1 -name '*.jpg' -delete 2>/dev/null; (setsid nohup env W=1240 H=1000 bash o19/labe.sh $PRE$k o19/$PRE$k.luau $((P+k)) 2 70 >o19/$PRE$k.log 2>&1 &); T="$T $PRE$k"; done
N=$(( $(echo $T | wc -w) * 2 )); for i in $(seq 1 16); do sleep 3; n=0; for x in $T; do n=$((n+$(ls po/fotos/$x 2>/dev/null | grep -c jpg))); done; [ $n -ge $N ] && break; done; sleep 1
for x in $T; do grep -hoE "(PO ERR|UI FOTO . [a-z]+ f).{0,150}" puesto/vivo_$((P+${x#$PRE})).log | sort -u | head -3 | cut -c1-170; done
PRE=$PRE python3 - $T <<'X'
import sys,os
from PIL import Image
S='/tmp/claude-0/s/948791003206/scratchpad/'; L=[f'{S}po/fotos/{x}/0{i}.jpg' for i in (1,2) for x in sys.argv[1:]]
n=len(sys.argv)-1; z=1000 if n<3 else 640; W=Image.new('RGB',(n*z,2*int(z*.88)))
for i,p in enumerate(L):
    if os.path.exists(p): 
        im=Image.open(p).convert('RGB'); w,h=im.size; im=im.crop((int(w*.10),0,int(w*.72),int(h*.68))); W.paste(im.resize((z,int(z*.88)),Image.LANCZOS),((i%n)*z,(i//n)*int(z*.88)))
W.save(S+'o19/h_'+os.environ.get('PRE','n')+'.jpg',quality=90)
X
