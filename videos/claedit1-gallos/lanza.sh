#!/bin/bash
cd "$(dirname "$0")"; mkdir -p tur
O="$(seq 14 25) $(seq 0 13) $(seq 26 43)"
tr(){ for i in $O; do mkdir tur/$i 2>/dev/null || continue; a=$((i*24)); for v in 1 2 3; do node render.mjs edit.html f24 --cuadros $a $((a+24)) --fps 24 >> f24_$1.log 2>&1 && break; sleep 2; done; done; }
for w in 0 1 2 3; do tr $w & done; wait; echo HECHO
