#!/bin/bash
# bash render.sh goku.html salida.mp4 [musica.wav] [procesos=4] [k=1] [submuestras=14]
# saca todos los cuadros en tandas (se puede cortar y seguir), y los une a 60 fps con la música
set -e;H=$1;O=$2;A=$3;P=${4:-4};K=${5:-1};N=${6:-14};D=cuadros_$(basename "${O%.*}");T=$(node render.mjs "$H" - --total);mkdir -p "$D";echo "$T cuadros en $D"
export H D K N;seq 0 24 $((T-1))|xargs -P "$P" -I{} bash -c 'node render.mjs "$H" "$D" --cuadros {} $(( {} + 24 )) --k "$K" --n "$N"'
[ "$(ls "$D"/*.jpg|wc -l)" = "$T" ]||{ echo "faltan cuadros: volvé a correr el mismo comando";exit 1;}
S=();[ -n "$A" ]&&S=(-i "$A" -c:a aac -b:a 320k -shortest)
ffmpeg -v error -y -framerate 60 -i "$D/%05d.jpg" "${S[@]}" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 15 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$O";ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration -of csv=p=0 "$O"
