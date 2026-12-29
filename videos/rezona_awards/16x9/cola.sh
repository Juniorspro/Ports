# espera a que termine el video 1 y hace el 2 y el 3, uno detrás del otro (saltea los cuadros ya hechos)
cd /tmp/claude-0/s/229433349297/scratchpad/premios
F=(0 1914 1668 1572)
corre() { V=$1; mkdir -p r$V; for vuelta in 1 2 3; do [ $(ls r$V/*.jpg 2>/dev/null | wc -l) -ge ${F[$V]} ] && break; P=(); for i in 0 1 2 3; do (cd h$V; exec nice -n 10 node render.mjs v$V.html ../r$V --cuadros $i ${F[$V]} --paso 4 --n 8 >> ../r$V.$i.log 2>&1) & P+=($!); done; wait "${P[@]}"; done; echo "$(date -u +%T) video $V: $(ls r$V/*.jpg | wc -l) de ${F[$V]}" >> cola.log; }
while pgrep -f "render.mjs v1.html ../r1" > /dev/null; do sleep 5; done
corre 1; corre 2; corre 3; echo fin >> cola.log
