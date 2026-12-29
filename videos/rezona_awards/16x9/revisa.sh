f=../entrega/$1.mp4; cd /tmp/claude-0/s/229433349297/scratchpad/premios
echo "== $1"; ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv=p=0 $f
(ffmpeg -hide_banner -nostats -i $f -vf "scale=270:-1,blackdetect=d=0.1:pix_th=0.08,freezedetect=n=0.0008:d=0.5" -an -f null - 2>&1 | grep -E "black_start|freeze_(start|dur)" | sed 's/.*\] //' ; echo "negro/congelado: fin") &
(ffmpeg -hide_banner -nostats -i $f -vn -af "ebur128=peak=true" -f null - 2>&1 | grep -E "^\s+(I:|Peak:)" | tr '\n' ' '; echo) &
wait
