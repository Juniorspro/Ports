#!/bin/bash
# corre.sh nombre plan puerto fotos [segundos]
cd /tmp/claude-0/s/948791003206/scratchpad; export BASE=o13/o.rbxl ESF=1000 TOPE=700
setsid nohup bash po/foto.sh $1 $2 $3 $4 ${5:-420} > o13/r_$1.txt 2>&1 </dev/null &
