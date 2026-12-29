#!/bin/bash
# fotos.sh nombre escena puerto t1 t2 ... : abre el lugar, va a cada segundo de la escena y saca una foto → ui3/fotos/nombre
cd /tmp/claude-0/s/948791003206/scratchpad; n=$1; e=$2; P=$3; shift 3; O=$PWD/ui3/fotos/$n; mkdir -p $O; find $O -maxdepth 1 -name '*.jpg' -delete; W=${W:-1100}; H=${H:-640}; RW=$((W-266)); RH=$((H-270))
motos/lune/bin/lune run ${PRU:-ui3/prueba.luau} puesto/ui_$n.rbxl $e "$*" </dev/null || exit 1
S=; trap '[ -n "$S" ] && { pkill -9 -P $S; kill -9 $S; }; exit' TERM INT
cd puesto; : > vivo_$P.log; W=$W H=$H HASTA=${HASTA:-120000} PORT=$P node srv_po.js > srv_$P.log 2>&1 & S=$!; sleep 1.5
A=(); i=0; for t in $*; do i=$((i+1)); A+=("hasta:UI FOTO $i " dib:1 espera:${ESF:-1500} "toma:$O/$(printf %02d $i).jpg,$RW,$RH" dib:0); done
M=${M:-420} PORT=$P timeout ${M:-420} ./rs abre:$PWD/ui_$n.rbxl espera:1200 play espera:3000 dib:0 "${A[@]}" nd para > rs_ui_$n.log 2>&1
pkill -9 -P $S; kill -9 $S 2>/dev/null; rm -f ui_$n.rbxl; echo "== $n: $(ls $O | wc -l) fotos"; grep -av "available: not in" vivo_$P.log | grep -a "ERROR\|attempt\|UI \|rror:\|Instinto" | sed 's/.*Client\] //' | cut -c1-230 | awk '!v[$0]++' | head -${LIN:-22}
