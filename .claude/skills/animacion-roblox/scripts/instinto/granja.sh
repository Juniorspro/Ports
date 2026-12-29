#!/bin/bash
# granja.sh : filma las dos escenas en 16 tramos con 4 emuladores; cada tramo queda en ui2/tramos/NN.mkv
cd /tmp/claude-0/s/948791003206/scratchpad; mkdir -p ui2/tramos; : > ui2/granja.log
python3 - > ui2/cola.txt <<'P'
N=2778; B=1650; k=0; L=[]
for e,f0,f1,n in(('despertar',0,1650,9),('ulti',0,1128,7)):
    for i in range(n): a=f0+(f1-f0)*i//n; b=f0+(f1-f0)*(i+1)//n; L.append((f'{k:02d}',e,a,b,0 if e=='despertar' else B)); k+=1
for x in L: print(*x)
P
obrero(){ P=$1; while :; do l=$( { flock 9; head -1 ui2/cola.txt; sed -i 1d ui2/cola.txt; } 9>ui2/cola.lock ); [ -z "$l" ] && break; set -- $l; n=$1; [ -s ui2/tramos/$n.mkv ] && continue
  for v in 1 2; do bash ui2/filma.sh t$n $2 $3 $4 30 $5 $P 700 > ui2/r_t$n.txt 2>&1; q=$(ls ui2/out/t$n | wc -l); [ $q -ge $(($4-$3)) ] && break; echo "$n vuelta $v: $q de $(($4-$3))" >> ui2/granja.log; done
  ffmpeg -v error -y -framerate 30 -start_number $(($5+$3)) -i ui2/out/t$n/%05d.jpg -vf crop=1920:1080:0:60,format=yuv420p -c:v libx264 -preset veryfast -crf 11 ui2/tramos/$n.mkv </dev/null; q=$(ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of csv=p=0 ui2/tramos/$n.mkv)
  echo "$n $2 $3-$4 cuadros $q $(date +%T)" >> ui2/granja.log; [ "$q" = $(($4-$3)) ] && find ui2/out/t$n -maxdepth 1 -name '*.jpg' -delete; done; }
for P in 8891 8892 8893 8894; do obrero $P & sleep 4; done; wait; echo FIN >> ui2/granja.log
