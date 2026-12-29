#!/bin/bash
# granja.sh : filma las dos escenas en 16 tramos con 4 emuladores; cada tramo queda en ui3/tramos/NN.mkv
cd /tmp/claude-0/s/948791003206/scratchpad; mkdir -p ui3/tramos; : > ui3/granja.log
python3 - > ui3/cola.txt <<'P'
N=2778; B=1650; k=0; L=[]
for e,f0,f1,n in(('despertar',0,1650,9),('ulti',0,1128,7)):
    for i in range(n): a=f0+(f1-f0)*i//n; b=f0+(f1-f0)*(i+1)//n; L.append((f'{k:02d}',e,a,b,0 if e=='despertar' else B)); k+=1
for x in L: print(*x)
P
obrero(){ P=$1; while :; do l=$( { flock 9; head -1 ui3/cola.txt; sed -i 1d ui3/cola.txt; } 9>ui3/cola.lock ); [ -z "$l" ] && break; set -- $l; n=$1; [ -s ui3/tramos/$n.mkv ] && continue
  for v in 1 2; do bash ui3/filma.sh t$n $2 $3 $4 30 $5 $P 700 > ui3/r_t$n.txt 2>&1; q=$(ls ui3/out/t$n | wc -l); [ $q -ge $(($4-$3)) ] && break; echo "$n vuelta $v: $q de $(($4-$3))" >> ui3/granja.log; done
  ffmpeg -v error -y -framerate 30 -start_number $(($5+$3)) -i ui3/out/t$n/%05d.jpg -vf crop=1920:1080:0:60,format=yuv420p -c:v libx264 -preset veryfast -crf 11 ui3/tramos/$n.mkv </dev/null; q=$(ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of csv=p=0 ui3/tramos/$n.mkv)
  echo "$n $2 $3-$4 cuadros $q $(date +%T)" >> ui3/granja.log; [ "$q" = $(($4-$3)) ] && find ui3/out/t$n -maxdepth 1 -name '*.jpg' -delete; done; }
for P in 8891 8892 8893 8894; do obrero $P & sleep 4; done; wait; echo FIN >> ui3/granja.log
