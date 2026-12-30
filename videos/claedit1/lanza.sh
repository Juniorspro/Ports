#!/bin/bash
# 4 procesos, cada uno toma el siguiente tramo libre de 60 cuadros
cd "$(dirname "$0")"; mkdir -p fin tur
tr(){ for i in $(seq 0 33); do mkdir tur/$i 2>/dev/null || continue; a=$((i*60)); for v in 1 2 3; do node render.mjs edit.html fin --cuadros $a $((a+60)) >> fin$1.log 2>&1 && break; sleep 2; done; done; }
for w in 0 1 2 3; do tr $w & done; wait; echo HECHO; ls fin/*.jpg | wc -l
