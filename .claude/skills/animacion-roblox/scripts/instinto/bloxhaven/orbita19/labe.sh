#!/bin/bash
# lab.sh nombre guion.luau puerto N [segundos] : corre el laboratorio y deja las fotos en po/fotos/nombre
cd /tmp/claude-0/s/948791003206/scratchpad; n=$1; P=$3; N=$4; M=${5:-100}; W=${W:-900}; H=${H:-900}; O=$PWD/po/fotos/$n; mkdir -p $O; find $O -maxdepth 1 -name '*.jpg' -delete; export SOLO=$(cat o19/solo.txt)
motos/lune/bin/lune run o18/labe.luau $2 puesto/lab_$n.rbxl </dev/null || exit 1
S=; trap '[ -n "$S" ] && { pkill -9 -P $S; kill -9 $S; }; exit' TERM INT
cd puesto; : > vivo_$P.log; W=$W H=$H HASTA=$((M*1000)) PORT=$P node srv_po.js > srv_$P.log 2>&1 & S=$!; sleep 1.5
A=(); for i in $(seq $N); do A+=("hasta:UI FOTO $i " dib:1 espera:500 "toma:$O/$(printf %02d $i).jpg,${W},${H}" dib:0); done
M=$M PORT=$P timeout $M ./rs abre:$PWD/lab_$n.rbxl espera:800 play espera:1500 dib:0 "${A[@]}" nd para > rs_lab_$n.log 2>&1
pkill -9 -P $S; kill -9 $S 2>/dev/null; rm -f lab_$n.rbxl; echo "$n: $(ls $O | wc -l) fotos"
