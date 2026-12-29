cd /tmp/claude-0/s/948791003206/scratchpad
for f in Combos Instinto__Pelea PoderOculto__Pelea; do cp o12/base/ReplicatedStorage__Movimiento__$f.luau o12/juego/; done
python3 o12/toques.py && python3 o12/parche.py && python3 o12/parche2.py | cut -c1-60 && python3 o12/parche3.py && motos/lune/bin/lune run o12/compila.luau </dev/null && motos/lune/bin/lune run o12/arma.luau o12/o.rbxl </dev/null
