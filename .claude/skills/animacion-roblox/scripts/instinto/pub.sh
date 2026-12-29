#!/bin/bash
# sube lo que cambió, regenera Ids y arma ui3/i.rbxl
cd /tmp/claude-0/s/948791003206/scratchpad/nube; python3 ../ui3/sube.py 2>&1 | tail -1 | cut -c1-120; cd ../ui3; python3 -c "
import json; I=json.load(open('ids.json')); open('lugar/Ids.luau','w').write('-- dibujos (los pintó JXStudios para este poder)\nreturn {\n'+''.join(f'\t{k} = {v[0]},\n' for k,v in sorted(I.items()) if not k.startswith('m_') and 'heroe' not in k and k not in('cielo','remolino'))+'}\n')"
python3 exporta.py | tail -1 | cut -c1-200; cd ..; motos/lune/bin/lune run ui3/comp.luau </dev/null; motos/lune/bin/lune run ui3/arma.luau ui3/i.rbxl </dev/null; echo PUB
