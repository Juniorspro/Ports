#!/bin/bash
# arma.sh N : junta todo en o21/pN.rbxl
cd /tmp/claude-0/s/948791003206/scratchpad; motos/lune/bin/lune run o21/arma.luau o21/p$1.rbxl "o16/juego/,o16/nuevo/,o17/juego/,o17/nuevo/,o18/juego/,o19/juego/,o20/juego/,o21/juego/,o21/nuevo/" </dev/null | tail -3
