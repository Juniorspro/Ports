#!/bin/bash
# letras.sh procesos trozo → capa de palabras lt/, unión con r/ en rt/ (saltea lo hecho)
cd "$(dirname "$0")"; mkdir -p lt rt; while read e a b; do for((i=a;i<b;i+=$2)); do j=$((i+$2)); echo "$e $i:$((j<b?j:b))"; done; done < esc.txt | shuf --random-source=<(yes) > lt.cola
xargs -P $1 -L 1 bash -c 'v/bin/python tl.py $0 lt 810 1440 8 $1 2>&1 | grep -E "arma|nada|Error|line [0-9]" | grep -v CUEW >> lt.log' < lt.cola
for i in 0 1 2 3; do python3 une.py r lt rt $((i*225)) $((i*225+225)) & done; wait; echo LISTO >> lt.log
