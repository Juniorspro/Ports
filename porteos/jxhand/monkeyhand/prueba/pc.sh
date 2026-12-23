#!/bin/bash
# Compila lo del juego para correrlo en la PC. uso: pc.sh CARPETA (con nuevo.jar y viejo.jar: los classes.dex pasados por dex2jar)
set -euo pipefail
R=$(cd "$(dirname "$0")/.." && pwd); D=$1; rm -rf "$D/cls" "$D/pc"; mkdir -p "$D/cls" "$D/pc"
javac -nowarn --release 11 -cp "$JXHAND_SDK/android-35/android.jar" -d "$D/cls" $(find "$R/src" "$R/huecos" "$R/../java" -name '*.java')
rm -f "$D"/cls/games/monkeyhand/nativegame/HandMotion*
javac -nowarn -d "$D/pc" -cp "$D/cls:$D/nuevo.jar" "$R"/prueba/games/monkeyhand/*/*.java
