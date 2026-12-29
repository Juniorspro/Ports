#!/bin/bash
# par4.sh nombre escena t… : reparte los segundos entre cuatro emuladores (8871-8874) y arma la hoja
cd /tmp/claude-0/s/948791003206/scratchpad; n=$1; e=$2; shift 2; T=($*); K=${K:-4}; m=$(((${#T[@]}+K-1)/K)); rm -f ui3/r_$n.txt
for i in $(seq 0 $((K-1))); do q=${T[@]:$((i*m)):$m}; [ -n "$q" ] && { bash ui3/fotos.sh ${n}$i $e $((8871+i+${D:-0})) $q > ui3/r_$n$i.txt 2>&1 & sleep 1.5; }; done; wait
L=(); for i in $(seq 0 $((K-1))); do [ $((i*m)) -lt ${#T[@]} ] && L+=(ui3/fotos/$n$i/*.jpg); done; python3 po/hoja.py ui3/ref/f_$n.jpg ${COL:-3} ${AN:-640} ${L[@]}; echo FIN > ui3/r_$n.txt
