#!/bin/bash
# plan.sh NOMBRE POD MODU "{...},{...}" [CAMY CAMP CAMD] : arma o21/pl_NOMBRE.luau
cd /tmp/claude-0/s/948791003206/scratchpad; { echo "local CAMY, CAMP, CAMD = ${5:-0.9},${6:--.16},${7:-12}; local LISTA, LUG, POD, MODU = {$4}, Vector3.new(690 * 3, 6, -1040 * 3), \"$2\", \"$3\""; cat o21/plan_cuerpo.txt; } > o21/pl_$1.luau
