#!/bin/bash
# arma.sh CARPETA_CUADROS audio.wav salida.mp4   codifica los cuadros ya hechos (falla si falta alguno)
set -e; n=$(ls "$1" | grep -c '^[0-9]*\.jpg$'); u=$(ls "$1" | grep '^[0-9]*\.jpg$' | tail -1); [ "$((10#${u%.jpg} + 1))" = "$n" ] || { echo "faltan cuadros: hay $n y el último es $u"; exit 1; }
ffmpeg -v error -y -framerate 30 -i "$1/%05d.jpg" -i "$2" -map 0:v -map 1:a -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p -c:a aac -b:a 256k -movflags +faststart -t "$(echo "$n/30" | bc -l)" "$3"
echo "$n cuadros"; ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 "$3"
