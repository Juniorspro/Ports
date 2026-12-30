#!/bin/bash
# ve.sh PUERTO SALIDA guiones… : fotos de los decorados en el laboratorio, todos a la vez
cd /tmp/claude-0/s/948791003206/scratchpad; cp o20/juego/ReplicatedStorage__Movimiento__Ippo__Platos.luau o18/mod/Ippo__Platos.luau; cp o20/juego/ReplicatedStorage__Movimiento__Gojo__Prado.luau o18/mod/Gojo__Prado.luau; P=$1; O=$2; shift 2; i=0; N=0
for k in "$@"; do i=$((i+1)); n=$(grep -o 'saca("' o20/$k.luau | wc -l); N=$((N+n)); mkdir -p po/fotos/$k; find po/fotos/$k -maxdepth 1 -name '*.jpg' -delete; (setsid nohup env W=1280 H=720 bash o19/labe.sh $k o20/$k.luau $((P+i)) $n 90 >o20/r_$k.log 2>&1 &); done
for j in $(seq 1 26); do sleep 3; n=0; for k in "$@"; do n=$((n+$(ls po/fotos/$k | grep -c jpg))); done; [ $n -ge $N ] && break; done; sleep 1
i=0; L=""; for k in "$@"; do i=$((i+1)); grep -hoE "(PO ERR|PO armado|PO sol|PLATOS|attempt|UI FOTO . [a-z]+ f|Infinite|error).{0,170}" puesto/vivo_$((P+i)).log | sort -u | head -5 | cut -c1-200; L="$L $(ls po/fotos/$k/*.jpg)"; done; python3 o18/rec.py $O ${COL:-3} $L | tail -1
