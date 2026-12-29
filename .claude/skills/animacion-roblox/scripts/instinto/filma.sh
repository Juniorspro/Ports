#!/bin/bash
# filma.sh nombre escena desde hasta fps base puerto segundos : un tramo → ui2/out/nombre/NNNNN.jpg
cd /tmp/claude-0/s/948791003206/scratchpad; n=$1; P=$7; W=${W:-2538}; H=${H:-1713}; RW=${RW:-1920}; RH=${RH:-1180}; O=$PWD/ui2/out/$n; mkdir -p $O; find $O -maxdepth 1 -name '*.jpg' -delete
motos/lune/bin/lune run ui2/graba.luau puesto/uf_$n.rbxl $2 $3 $4 $5 $6 </dev/null || exit 1
S=; trap '[ -n "$S" ] && { pkill -9 -P $S; kill -9 $S; }; exit' TERM INT
cd puesto; : > vivo_$P.log; W=$W H=$H HASTA=120000 PORT=$P node srv_po.js > srv_$P.log 2>&1 & S=$!; sleep 1.5
M=$(($8+150)) PORT=$P timeout $(($8+150)) ./rs abre:$PWD/uf_$n.rbxl espera:1200 play "hasta:CINE LISTO" "filmav:$O,$(($8*1000)),$RW,$RH" para > rs_uf_$n.log 2>&1
pkill -9 -P $S; kill -9 $S 2>/dev/null; rm -f uf_$n.rbxl; echo "fin $n $(ls $O | wc -l)"; grep -a "CINE\|attempt\|rror:" vivo_$P.log | grep -v "isn't avail" | cut -c50-200 | awk '!v[$0]++' | head -6
