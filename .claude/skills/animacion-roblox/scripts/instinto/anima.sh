#!/bin/bash
# anima.sh : versión rápida en movimiento (8 cuadros por segundo, chica) para revisar la animación
cd /tmp/claude-0/s/948791003206/scratchpad; rm -f ui3/r_anima.txt
v(){ W=1100 H=640 RW=834 RH=512 bash ui3/filma.sh $1 $2 $3 $4 8 $5 $6 260 > ui3/r_a_$1.txt 2>&1; }
(v aa despertar 0 220 0 8891 & sleep 3; v ab despertar 220 440 0 8892 & sleep 3; v ac ulti 0 150 500 8893 & sleep 3; v ad ulti 150 301 500 8894 & wait)
echo FIN > ui3/r_anima.txt
