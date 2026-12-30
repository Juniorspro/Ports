#!/bin/bash
# hj.sh nombre "f1,f2,…|f1,…" [k] [col] [carpeta]: hoja del montaje por cuadros (0-899), un proceso por grupo
cd "$(dirname "$0")"; i=0; for g in ${2//|/ }; do t=$(python3 -c "print(','.join(str(int(x)/24) for x in '$g'.split(',')))"); node render.mjs edit.html h/$1_$i.jpg --hoja $t --k ${3:-.28} --n 3 --col ${4:-12} 2>&1 | grep -v favicon | sed "s/^/$1_$i /" & i=$((i+1)); done; wait
