#!/bin/bash
# clip.sh nombre "yo,fy,rival,fr;mio,lugar" duracion → scratchpad/clip/nombre/j0001.jpg …
S=/tmp/claude-0/-home-user-Ports/eeadafdf-53e8-5696-a49a-cc5a848c1abe/scratchpad/clip; D="$S/${1:?}"; mkdir -p "$D"
cd /home/user/Ports/porteos/jxmod/motor/nativo
JXM_LOBBY=1 JXM_JBP_POS="-23.1,9.57,-67" JXM_JBP_CADA=1 JXM_FOTO="$D/f" JXM_JBP="$2;$3" timeout 400 /tmp/claude-0/jxm_target/release/examples/rendimiento 1280 720 >"$D.log" 2>&1
ffmpeg -loglevel error -y -start_number 0 -i "$D/f%d.png" -q:v 2 -start_number 0 "$D/j%04d.jpg" && find "${D:?}" -name "f*.png" -delete
echo "$1 $(ls "$D" | wc -l)"
