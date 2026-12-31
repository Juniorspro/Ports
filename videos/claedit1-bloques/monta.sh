#!/bin/bash
# monta.sh desde hasta procesos: efectos y transiciones sobre r/ → g/ (saltea lo hecho)
cd "$(dirname "$0")"; mkdir -p g; for((i=$1;i<$2;i+=20)); do j=$((i+20)); echo "$i $((j<$2?j:$2))"; done | xargs -P $3 -L 1 bash -c 'for v in 1 2 3; do CU=${CU:-r} nice -n ${NI:-0} node render.mjs edit.html g --cuadros $0 $1 --fps 24 >> g.log 2>&1 && break; sleep 2; done'
