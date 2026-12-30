#!/bin/bash
# todo.sh : rearma Órbita 13 entera
cd /tmp/claude-0/s/948791003206/scratchpad; export PYTHONPATH=$PWD/gojo
python3 o13/gojo.py && python3 o13/p_tienda.py >/dev/null && python3 o13/p_oculto.py >/dev/null && python3 o13/p_codigos.py && motos/lune/bin/lune run o13/compila.luau </dev/null | tail -3 && motos/lune/bin/lune run o13/arma.luau o13/o.rbxl </dev/null
