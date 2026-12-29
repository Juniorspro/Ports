# bash arma169.sh N slug : cuadros de rN + au/hN.wav → 1080p, 720p y 480p a 60 fps
cd /tmp/claude-0/s/229433349297/scratchpad/premios; N=$1; O=../pagina/v; T="-pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -profile:v high -preset medium -g 60 -c:a aac -movflags +faststart"
nice -n 5 ffmpeg -v error -y -framerate 60 -i r$N/%05d.jpg -i au/h$N.wav -filter_complex "[0:v]scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,split=3[a][b0][c0];[b0]scale=1280:720:flags=lanczos[b];[c0]scale=854:480:flags=lanczos,setsar=1[c]" \
 -map "[a]" -map 1:a -c:v libx264 -crf 17 -maxrate 24M -bufsize 40M $T -b:a 256k -shortest $O/$2-1080p60.mp4 \
 -map "[b]" -map 1:a -c:v libx264 -crf 19 -maxrate 10M -bufsize 18M $T -b:a 192k -shortest $O/$2-720p60.mp4 \
 -map "[c]" -map 1:a -c:v libx264 -crf 20 -maxrate 5M -bufsize 9M $T -b:a 160k -shortest $O/$2-480p60.mp4
for q in 1080 720 480; do echo "$q $(ffprobe -v error -count_packets -select_streams v -show_entries stream=width,height,r_frame_rate,nb_read_packets,duration -of csv=p=0 $O/$2-${q}p60.mp4) $(stat -c %s $O/$2-${q}p60.mp4 | awk '{printf "%.1f MB",$1/1e6}')"; done; echo HECHO
