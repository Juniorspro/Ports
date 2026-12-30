#!/bin/bash
# arma.sh 1080|720 [inicio cuantos salida]
cd "$(dirname "$0")"; mkdir -p sal
C="in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709"; T="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv"
if [ $1 = 1080 ]; then S="scale=1080:1920:$C"; R="-crf 15 -maxrate 24M -bufsize 36M"; else S="scale=720:1280:flags=lanczos:$C"; R="-crf 16 -maxrate 12M -bufsize 18M"; fi
A=${2:-0}; N=${3:-1056}; O=${4:-sal/ClaEdit1_find_your_dreams_$1p24.mp4}; SS=$(python3 -c "print($A/24)"); D=$(python3 -c "print($N/24)")
nice -n 5 ffmpeg -v error -y -framerate 24 -start_number $A -i f24/%05d.jpg -ss $SS -i aud/mezcla.wav -vf "$S,format=yuv420p" -c:v libx264 -preset medium -profile:v high $R -g 48 $T -c:a aac -b:a 320k -ar 48000 -t $D -movflags +faststart $O && ls -la $O
