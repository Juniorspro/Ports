# bash arma.sh N NOMBRE
cd /tmp/claude-0/s/229433349297/scratchpad/premios; mkdir -p ../entrega
ffmpeg -v error -y -framerate 30 -i f$1/%05d.jpg -i au/m$1.wav -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 17 -maxrate 18M -bufsize 30M -profile:v high -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -shortest -movflags +faststart ../entrega/$2.mp4
ffprobe -v error -count_packets -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_packets,duration -of csv=p=0 ../entrega/$2.mp4; ls -la ../entrega/$2.mp4 | awk '{print $5/1e6" MB"}'
