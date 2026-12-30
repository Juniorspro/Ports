#!/bin/bash
# igual que corre.sh pero sin tocar Roblox: sólo mis dibujos, servidos desde este disco (la llave no se usa)
cd /tmp/claude-0/s/948791003206/scratchpad; export BASE=${BASE:-o15/o.rbxl} ESF=700 TOPE=700 SOLO=$(cat o15/solo.txt)
setsid nohup bash po/foto.sh $1 $2 $3 $4 ${5:-420} > o15/r_$1.txt 2>&1 </dev/null &
