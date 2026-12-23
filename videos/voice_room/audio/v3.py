"""Mezcla del video 3 (Draw & Guess, 52 tiempos a 150).  uso: python v3.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = .4; P = lambda n: n * B; m = Mezcla(P(52)); n, f = 'aud/v/n3.wav', 'aud/v/f3.wav'
def rapido(arch, a, b, v):                            # misma voz, más ligera: estira el tiempo sin cambiar el tono
    s = f'aud/v/e_{Path(arch).stem}_{int(a * 1000)}_{int(b * 1000)}_{int(v * 100)}.wav'
    if not (comun.S / s).exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(comun.S / arch), '-af', f'atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={v}', '-ar', '48000', str(comun.S / s)], check=True)
    return s, 0, (b - a) / v
# ── música: corre hasta que grita «IT'S A CAT!» (la pista frena sola ahí), silencio cuando mira, y explota ──
j = lee('aud/v/musica3.wav'); J = lambda bar: .05 + bar * 4 * B
m.pon('musica', corta(j, J(4), J(4) + P(30), .003, .10), 0); m.pon('musica', corta(j, J(37), J(37) + P(4), .002, .02), P(32.5)); m.pon('musica', corta(j, J(35), J(35) + P(6.9), .01, .10) * .8, P(36.5)); m.pon('musica', corta(j, J(38), J(38) + P(8.5) + .04, .002, .35), P(43.5))
# ── voces ──
m.habla(*rapido(n, .18, 1.36, 1.1), .02, -15.5); m.habla(*rapido(n, 2.60, 3.60, 1.15), P(3) - .06, -15.5); m.habla(*rapido(n, 4.60, 6.18, 1.25), P(5) + .02, -15.5); m.habla(n, 7.74, 8.40, P(8) + .03, -15); m.habla(*rapido(n, 10.20, 11.72, 1.55), P(10) + .04, -15)
C = lambda a, b, t, v=1., db=-15, pan=.1: m.habla(*rapido(f, a, b, v), t, db, True, pan)
C(.10, .75, P(12), 1., -14.5); C(2.88, 3.76, P(14) - .10, 1.6); C(5.24, 6.06, P(14) + .42, 1.25, -14.5); C(6.46, 6.88, P(16) + .02, 1.1); C(7.28, 8.14, P(16) + .42, 1.15); C(10.10, 11.80, P(18.5), 1.42, -14.5, -.1); C(12.55, 13.06, P(21.5), 1.1); C(13.90, 14.52, P(21.5) + .47, 1.15)
C(15.60, 16.80, P(24), 1.05, -13.5, 0); C(17.60, 19.12, P(27), 1.3, -14); C(23.93, 24.94, P(30) + .06, 1.05, -17, -.1); z = corta(lee(f), 21.62, 23.32, .006, .20); m.pon('voz', filtra(z, 'highpass', 150), P(32.5) - .01, -1.2, True)
m.habla(*rapido(n, 13.42, 14.62, 1.35), P(36.5) + .02, -15.5); m.habla(*rapido(n, 17.05, 17.92, 1.2), P(36.5) + .92, -15.5); m.habla(*rapido(n, 18.30, 19.84, 1.35), P(40.5) + .02, -15.5)
m.habla(*rapido(n, 21.15, 22.94, 1.28), P(43.5), -15); m.habla(*rapido(n, 23.27, 24.36, 1.2), P(43.5) + 1.46, -15.5); m.habla(*rapido(n, 25.30, 26.10, 1.05), P(43.5) + 2.38, -15)
# ── efectos ──
F = lambda z, t, db: m.pon('fx', z, t, db)
F(golpe(60, .6), 0, -5); F(brillo(.6), .10, -13); F(golpe(62, .4), .42, -8); F(pasada(.3, 300, 6000), P(3) - .16, -10); F(acierto(), P(3) + .34, -13); F(latigazo(), P(5) - .10, -9)
for k in range(7): F(lapiz(.24), P(5) + .06 + k * .17, -11 + 2 * rng.random())
F(golpe(60, .4), P(8), -7)
for k in range(5): F(lapiz(.18), P(8) + k * .16, -8)
for k in range(2): F(lapiz(.2), P(10) + k * .16, -10)
F(tension(.7, 300, 120), P(10) + .1, -15); F(error(.5), P(11), -15)
for k, t in enumerate((12, 14, 16, 18.5, 21.5)): F(pasada(.2, 500, 7000), P(t) - .11, -11); F(pop(360 + 60 * k), P(t) + .02, -7); F(golpe(80, .25), P(t), -9); F(error(.35), P(t) + (.62 if k < 2 else .85), -19)
F(golpe(55, .8), P(24), -4); F(tension(1.1, 160, 480), P(24), -15); F(pasada(.3), P(27) - .15, -10); F(golpe(70, .4), P(27), -6); F(pop(300), P(27) + .3, -11)
F(tension(P(2.5), 60, 190), P(30), -13)
for k in range(4): F(golpe(46, .22, .05), P(30) + .10 + k * .24, -7 + k)
F(rasgueo(.3), P(30) + .34, -14); F(boom(42, 1.4), P(32.5), -2); F(pasada(.5, 300, 7000), P(32.5) - .02, -8)
for k in range(14): F(carta(), P(32.5) + .04 + k * .09, -15 + 4 * rng.random())
F(golpe(50, .7), P(36.5), -5); F(campana(185, 1.5), P(36.5), -9); F(golpe(60, .5), P(36.5) + .92, -6); F(pasada(.3), P(40.5) - .15, -12); F(golpe(66, .4), P(40.5) + .62, -8); F(pop(260), P(40.5) + .32, -14)
F(pasada(.4, 300, 7000), P(43.5) - .28, -8); F(golpe(55, .7), P(43.5), -4); F(brillo(1.), P(43.5) + .74, -13)
for t in (1.46, 1.9, 2.36): F(pop(520), P(43.5) + t, -13)
m.cierra(sys.argv[2])
