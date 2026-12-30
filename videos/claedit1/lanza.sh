#!/bin/bash
cd "$(dirname "$0")"; mkdir -p tur24
tr(){ for i in $(seq 0 33); do mkdir tur24/$i 2>/dev/null || continue; a=$((i*24)); for v in 1 2 3; do node render.mjs edit.html f24 --cuadros $a $((a+24)) --fps 24 >> f24_$1.log 2>&1 && break; sleep 2; done; done; }
for w in 0 1 2 3; do tr $w & done; wait; echo HECHO
