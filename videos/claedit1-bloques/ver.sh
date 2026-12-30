#!/bin/bash
# ver.sh nombre ESC:cuadros ESC:cuadros … → h/nombre.jpg
cd "$(dirname "$0")"; n=$1; shift; rm -rf h/_$n; mkdir -p h/_$n; i=0
for a in "$@"; do e=${a%%:*}; f=${a#*:}; (v/bin/python tira.py $e h/_$n/$i 270 480 5 1 $f 2>&1 | grep -v "WARN" | tail -5) & i=$((i+1)); done; wait
ls h/_$n/*/*.jpg | sort -t/ -k4 -V > h/_$n/l; python3 - $n <<'P'
import cv2,numpy as np,sys,os
n=sys.argv[1];L=[l.strip() for l in open(f'h/_{n}/l')];A=[]
for f in L:
    m=cv2.imread(f);cv2.putText(m,os.path.basename(f)[:5],(4,14),0,.42,(255,255,255),1);A.append(m)
c=8;A+= [np.zeros_like(A[0])]*((-len(A))%c);cv2.imwrite(f'h/{n}.jpg',np.vstack([np.hstack(A[i:i+c]) for i in range(0,len(A),c)]),[1,88])
P
