#!/bin/bash
# arma.sh 1080|720 [desde cuantos salida]
cd "$(dirname "$0")"; C="in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709"; T="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv"
if [ $1 = 1080 ]; then S="scale=1080:1920:$C"; R="-crf 15 -maxrate 24M -bufsize 36M"; else S="scale=720:1280:flags=lanczos:$C"; R="-crf 16 -maxrate 12M -bufsize 18M"; fi
A=${2:-0}; N=${3:-900}; O=${4:-sal/ClaEdit1_sunflower_bloques_$1p24.mp4}
nice -n 5 ffmpeg -v error -y -framerate 24 -start_number $A -i g/%05d.jpg -ss $(python3 -c "print($A/24)") -i aud2/mezcla.wav -vf "$S,format=yuv420p" -c:v libx264 -preset medium -profile:v high $R -g 48 $T -c:a aac -b:a 320k -ar 48000 -t $(python3 -c "print($N/24)") -movflags +faststart $O && ls -la $O
