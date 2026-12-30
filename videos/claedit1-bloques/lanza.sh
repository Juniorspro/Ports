#!/bin/bash
# lanza.sh carpeta ancho alto muestras procesos trozo  → cola de trozos en orden (4 procesos de 1 hilo)
cd "$(dirname "$0")"; mkdir -p $1; while read e a b; do for((i=a;i<b;i+=$6)); do j=$((i+$6)); echo "$e $i:$((j<b?j:b))"; done; done < esc.txt > $1.cola
xargs -P $5 -L 1 bash -c 'v/bin/python tira.py $4 $0 $1 $2 $3 1 $5 2>&1 | grep -E "arma|Error|error" >> $0.log' $1 $2 $3 $4 < $1.cola; echo LISTO >> $1.log
