#!/bin/bash
# rehace todo el pistolero en orden y arma la versión N: bash o21/todo.sh N
cd /tmp/claude-0/s/948791003206/scratchpad || exit 1
python3 o21/ed3.py >/dev/null 2>o21/err.txt || { tail -2 o21/err.txt | cut -c1-300; exit 1; }
python3 o21/ed4.py | tail -1; python3 o21/banco.py >/dev/null 2>&1; python3 o21/ed5.py | tail -1
for f in o21/juego/*.luau $(ls o21/nuevo/*.luau | grep -vE 'Datos|Yegua[0-9]|Banco1|Sombrero1|MovsG|Gojo'); do echo "$f"; done | xargs -P4 -I{} sh -c 'r=$(motos/lune/bin/lune run o15/comp1.luau {} </dev/null 2>&1 | cut -c1-260 | head -2); case "$r" in *bien*) ;; *) echo "MAL {} $r";; esac'
[ -n "$1" ] && bash o21/arma.sh $1 | tail -1
