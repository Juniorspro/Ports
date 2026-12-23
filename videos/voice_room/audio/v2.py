"""Mezcla del video 2 (One Card, 48 tiempos a 140).  uso: python v2.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = 60 / 140; P = lambda n: n * B; m = Mezcla(P(48)); n, f = 'aud/v/n2.wav', 'aud/v/f2.wav'
def rapido(arch, a, b, v):                            # misma voz, más ligera: estira el tiempo sin cambiar el tono
    s = f'aud/v/e_{Path(arch).stem}_{int(a * 1000)}_{int(b * 1000)}_{int(v * 100)}.wav'
    if not (comun.S / s).exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(comun.S / arch), '-af', f'atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={v}', '-ar', '48000', str(comun.S / s)], check=True)
    return s, 0, (b - a) / v
# ── música: entra ya cargada, suelta el bajo cuando empieza la partida y se calla de golpe con el +4 ──
j = lee('aud/v/musica2.wav'); J = lambda bar: .151 + bar * 4 * B
m.pon('musica', corta(j, J(12), J(12) + P(22), .003, .012), 0)
m.pon('musica', corta(j, J(28), J(28) + P(7), .002, .02), P(28)); m.pon('musica', corta(j, J(22), J(22) + P(10) + .04, .002, .30), P(38))
# ── voces ──
m.habla(*rapido(n, .13, 1.62, 1.2), 0, -15.5); m.habla(n, 2.36, 2.52, P(3) - .05, -16.5); m.habla(*rapido(n, 2.96, 4.05, 1.25), P(3) + .09, -14.5)
m.habla(f, .07, 1.21, P(5) + .11, -16, True, .15)
m.habla(f, 4.21, 4.80, P(12) - .01, -14.5, True); m.habla(f, 6.33, 7.42, P(13.8), -14.5, True); m.habla(f, 8.28, 9.26, P(16) + .16, -14.5, True, .15)
m.habla(f, 10.96, 11.86, P(20) - .02, -14.5, True); m.habla(f, 12.75, 13.60, P(24) + .03, -14.5, True); m.habla(f, 14.35, 15.0, P(26) + .22, -14.5, True)
z = corta(lee(f), 15.46, 17.22, .006, .30); m.pon('voz', filtra(z, 'highpass', 150), P(28) - .02, -1.2, True); m.habla(f, 18.83, 20.18, P(32) - .02, -15, True, .12)
m.habla(*rapido(n, 8.26, 9.50, 1.1), P(35) + .06, -15.5); m.habla(*rapido(n, 9.90, 11.78, 1.25), P(38), -15); m.habla(*rapido(n, 12.08, 13.80, 1.2), P(38) + 1.50, -16); m.habla(*rapido(n, 14.70, 16.22, 1.2), P(38) + 2.96, -15.5)
# ── efectos ──
F = lambda z, t, db: m.pon('fx', z, t, db)
F(campana(220, 2.), 0, -9); F(golpe(52, .7), 0, -6); F(rasgueo(.8), P(1), -17); F(pasada(.3, 300, 6000), P(2) - .15, -11); F(golpe(58, .5), P(2), -7); F(pasada(.3, 300, 6000), P(3) - .15, -11); F(golpe(58, .5), P(3), -7); F(brillo(.5), P(3) + .5, -15); F(rasgueo(.6), P(4), -17); F(pasada(.4, 300, 7000), P(5) - .25, -8)
for k in range(4): F(pop(480 + 90 * k), P(5 + .3 + .4 * k), -12)
F(pasada(.3, 400, 7000), P(8) - .18, -9)
for k in range(9): t = P(8 + (k + 1) * .42); F(pasada(.12, 800, 6000, (.6 * (-1) ** k, 0)), t - .02, -17); F(carta(), t + .06, -8)
for k, q in enumerate((0, 3, 5, 7)): F(pop(420 * 2 ** (k * 3 / 12)), P(8 + (q + 1) * .42), -10)
F(golpe(58, .7), P(12), -4); F(brillo(), P(12) + .03, -14); F(pasada(.35, 300, 5000), P(13), -12); F(golpe(70, .3), P(14), -8); F(golpe(70, .3), P(15), -8); F(pasada(.3), P(16) - .15, -11); F(rasgueo(.7), P(16.4), -18); F(pasada(.22), P(18) - .1, -11)
F(latigazo(), P(18) + .16, -5); F(golpe(62, .5), P(18) + .24, -6)
for k in range(3): F(carta(), P(18) + .62 + .05 * k, -5)
F(golpe(50, .8), P(18) + .68, -4); F(tension(P(2), 110, 620), P(20), -10)
for k, q in enumerate((0, .26, .46, .66)): F(golpe(60, .2), P(20) + q, -10 + 1.5 * k)
for p, c in ((22, 4), (26, 4)):
    F(latigazo(), P(p) - .12, -5); F(boom(44, 1.1), P(p), -1.5); F(golpe(70, .4, 1.), P(p), -3); F(error(.4), P(p) + .26, -15)
    for k in range(c): F(carta(), P(p) + .25 + .075 * k, -7)
F(pasada(.16, 600, 7000), P(24), -10); F(latigazo(), P(24) + .06, -7); F(golpe(130, .2, 1.), P(24) + .18, -4); F(tension(P(1.9), 90, 300), P(24), -17)
F(boom(40, 1.4), P(28), -4)
for k in range(26): F(carta(), P(28) + .05 + k * .064 + .02 * rng.random(), -17 + 4 * rng.random())
F(pasada(.3), P(32) - .15, -11); F(brillo(), P(32) + .03, -15)
for q in (32, 33, 34): F(pop(300), P(q), -13)
F(golpe(48, .8), P(35), -3); F(campana(165, 1.6), P(35), -7); F(golpe(55, .4), P(35) + .44, -8); F(pasada(.4, 300, 7000), P(38) - .28, -8); F(golpe(55, .7), P(38), -4); F(brillo(1.), P(38) + .74, -13)
for t in (1.5, 2.0, 2.96): F(pop(520), P(38) + t, -13)
m.cierra(sys.argv[2])
