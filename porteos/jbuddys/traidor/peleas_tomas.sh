#!/bin/bash
# clip2.sh nombre "yo,fy,rival,fr;mio,lugar;fin" → scratchpad/clip/nombre/j0000.jpg …
S=/tmp/claude-0/-home-user-Ports/eeadafdf-53e8-5696-a49a-cc5a848c1abe/scratchpad/clip; D="$S/${1:?}"; mkdir -p "$D"
find "${D:?}" -maxdepth 1 -name "*.jpg" -delete
cd /home/user/Ports/porteos/jxmod/motor/nativo
JXM_LOBBY=1 JXM_JBP_POS="-23.1,9.57,-67" JXM_JBP_CADA=1 JXM_FOTO="$D/f" JXM_JBP="$2" timeout 500 /tmp/claude-0/jxm_target/release/examples/rendimiento 1280 720 >"$D.log" 2>&1
ffmpeg -loglevel error -y -start_number 0 -i "$D/f%d.png" -q:v 2 -start_number 0 "$D/j%04d.jpg" && find "${D:?}" -name "f*.png" -delete
echo "$1 $(ls "$D" | wc -l)"

# las tomas del tráiler (nombre|JXM_JBP):
# a1|hello_kitty,2,steven,2;1,0;1.8
# a2|marshmello,2,morty,2;1,1;1.8
# a3|steve_minecraft,2,no_signal,2;1,2;2.0
# a4|gato_oiia,2,pusheen,2;1,0;1.8
# a5|cinnamoroll,2,my_melody,2;1,1;1.8
# a6|no_signal,2,mr_bean,2;1,2;2.0
# a7|morty,2,rick,2;1,2;2.0
# a8|mr_bean,2,marshmello,2;1,1;1.8
# i1|tung_tung_sahur,2,rick,2;1,intro;3.2
# i2|astronauta_serio,2,astronauta_pelado,2;1,intro;3.2
# i3|messi,2,mrbeast,2;1,intro;3.2
# o1|astronauta_colorado,2,astronauta_lentes,2;1,intro;4.0
# u1|astronauta_serio,2,astronauta_pelado,2;1,3;5.0
# u2|tung_tung_sahur,2,rick,2;1,3;5.0
# u3|messi,2,mrbeast,2;1,3;5.0
# u4|keys,2,astronauta_serio,2;1,3;5.0
# u5|astronauta_sonriente,2,astronauta_colorado,2;1,3;5.0
