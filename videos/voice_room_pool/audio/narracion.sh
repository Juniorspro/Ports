#!/bin/sh
# Ajusta la frase al ritmo: «En este Voice Room / todos saben jugar al pool» entra en 6 pulsos y «excepto él» cae en el 6.   uso: narracion.sh entrada.mp3 salida.wav
c="silenceremove=start_periods=1:start_threshold=-42dB"
ffmpeg -v error -y -i "$1" -filter_complex "[0]asplit=3[a][b][c];
[a]atrim=0.05:1.30,asetpts=PTS-STARTPTS,$c,areverse,$c,areverse,atempo=1.25[x];
[b]atrim=1.40:3.05,asetpts=PTS-STARTPTS,$c,areverse,$c,areverse,atempo=1.32,adelay=930:all=1[y];
[c]atrim=3.12:4,asetpts=PTS-STARTPTS,$c,areverse,$c,areverse,atempo=1.08,adelay=2060:all=1[z];
[x][y][z]amix=3:normalize=0,acompressor=threshold=-18dB:ratio=3:makeup=4dB,highpass=f=90" -ar 44100 -ac 2 "$2"
