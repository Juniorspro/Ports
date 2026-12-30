#!/bin/bash
cd /tmp/claude-0/s/948791003206/scratchpad; python3 o15/parche.py | tail -1; python3 o15/gojo.py | cut -c1-60; python3 o15/deriva.py; motos/lune/bin/lune run o15/comp1.luau o15/juego/*.luau o15/nuevo/*.luau </dev/null | grep -v bien; motos/lune/bin/lune run o15/arma.luau o15/o.rbxl </dev/null | tail -1
