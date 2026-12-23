"""Mezcla del video 4 (Knife Challenge, 49 tiempos a 140).  uso: python v4.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = 60 / 140; P = lambda n: n * B; m = Mezcla(P(49)); n, f = 'aud/v/n4.wav', 'aud/v/f4.wav'
# ── música: entra en el golpe (tiempo 51), se ahoga antes del 360 y antes del clavado, se calla con «taken» y revienta (tiempo 83) con el WHAAAT ──
j = lee('aud/v/musica4e.wav'); J = lambda k: .352 + k * B; M = lambda k, d, t, g=1., low=0: m.pon('musica', (filtra(corta(j, J(k), J(k) + P(d), .003, .02), 'lowpass', low) if low else corta(j, J(k), J(k) + P(d), .003, .02)) * g, P(t))
M(51, 4.5, 0); M(55.5, 1, 4.5, 1.2, 500); M(56.5, 14, 5.5); M(70.5, 2.5, 20.5, 1.2, 600); M(73, 2.9, 23); M(79.5, 17, 32)
# ── voces ──
m.habla(*rapido(n, .27, 1.86, 1.2), .02, -15); m.habla(f, .43, .86, P(3) + .02, -15, True); m.habla(*rapido(f, 1.44, 2.20, 1.15), P(3) + .40, -14.5, True)
m.habla(*rapido(n, 3.19, 4.10, 1.35), P(5.5) + .01, -14.5); m.habla(*rapido(n, 4.90, 5.76, 1.25), P(5.5) + .62, -14); m.habla(*rapido(n, 7.44, 8.58, 1.1), P(8.5) + .06, -15)
m.habla(*rapido(f, 3.95, 5.42, 1.42), P(11) + .02, -14.5, True, .1); m.habla(*rapido(n, 9.20, 11.26, 1.2), P(13.5) + .01, -14); m.habla(f, 5.93, 7.18, P(17.5) + .01, -12.5, True)
m.habla(*rapido(n, 12.08, 13.78, 1.55), P(20.5) + .01, -14); m.habla(n, 14.60, 15.82, P(23) + .15, -13.5); m.habla(f, 7.55, 8.72, P(26) + .14, -15, True); m.habla(n, 16.62, 17.72, P(29) + .04, -15.5)
m.habla(*rapido(f, 9.63, 10.57, 1.2), P(32) + .05, -14.5, True); m.habla(f, 11.74, 12.16, P(32) + .88, -14.5, True); m.habla(*rapido(f, 13.17, 13.76, 1.3), P(32) + 1.12, -14, True); m.habla(f, 14.46, 15.32, P(35.5) + .01, -13, True)
m.habla(*rapido(n, 18.0, 19.63, 1.25), P(40), -15); m.habla(n, 20.07, 20.56, P(40) + 1.62, -15.5); m.habla(n, 21.11, 21.88, P(40) + 2.30, -14.5)
# ── efectos y memes ──
F = lambda z, t, db: m.pon('fx', z, t, db); K = lambda q, t, db, a=0., b=None, sal=.12: m.pon('fx', meme(q, a, b, sal), t, db)
F(golpe(58, .6), 0, -4); F(latigazo(), .02, -8); F(brillo(.6), .42, -11); F(pasada(.25), P(3) - .13, -10); F(pop(420), P(3) + .12, -9); F(pop(560), P(3) + .20, -9); F(tension(.8, 120, 380), P(4) - .1, -13)
F(pasada(.8, 200, 7000), P(5.5) + .03, -4); K('corneta', P(5.5) + .84, -6, 0, .5); K('corneta', P(8.5) - .06, -13, .5, 1.1, .4); K('golpazo', P(5.5) + .84, -8)
K('latigo', P(8.5) + .05, -6); F(pasada(.5, 300, 6000), P(8.5) + .10, -6); F(tension(.9, 200, 700), P(8.5) + .1, -15)
F(pasada(.35, 400, 8000), P(11), -5); K('oof', P(11) + .26, -5, 0, .6)
for k in range(9): F(carta(), P(11) + .27 + k * .05, -10 + 3 * rng.random())
F(pasada(.35, 400, 8000), P(13.5), -5); K('huh', P(13.5) + .20, -4); K('auh', P(13.5) + .36, -13, 0, .5); F(pasada(.35, 400, 8000), P(15.5), -5); K('bonk', P(15.5) + .24, -3); K('cano', P(15.5) + .26, -9, 0, 1.2, .5)
for k in range(5): F(bola(1900 + 160 * k), P(15.5) + .26 + k * .06, -9)
F(boom(40, 1.0), P(17.5), -9); K('emocional', P(17.5) + .75, -15, 0, .55, .2); F(pasada(.6, 200, 3000), P(17.5) + .3, -11); K('nani', P(17.5) + .62, -10, 0, .9)
F(tension(P(2.5), 80, 640), P(20.5), -8); K('auh', P(20.5) + .45, -14, 0, .6); F(pasada(.45, 200, 9000), P(23) - .40, -4)
F(boom(46, 1.3), P(23) + .14, -2); K('golpazo', P(23) + .14, -5); F(acierto(), P(23) + .20, -8); K('corneta', P(23) + .30, -13, 0, .95, .2); F(brillo(.8), P(23) + .52, -10)
F(rasgueo(.3), P(26) - .04, -7); F(error(.4), P(26) + .10, -13); K('bruh', P(26) + 1.16, -5)
K('wasted', P(29) + .36, -4, 0, 1.35, .35); F(tension(1.1, 240, 60), P(29) + .05, -14)
F(pasada(.22), P(32) - .1, -11); K('yeet', P(32) + .80, -9); F(golpe(90, .3, 1.), P(32) + 1.12, -6); F(acierto(), P(32) + 1.16, -9)
F(boom(44, 1.2), P(35.5), -3); K('fahh', P(35.5) + .02, -11, 0, 1.0); F(pasada(.25), P(38) - .12, -9); K('risa', P(38) + .02, -7, 0, .84, .1)
F(pasada(.4, 300, 7000), P(40) - .26, -8); F(golpe(55, .7), P(40), -4); F(brillo(1.), P(40) + .74, -13); [F(pop(520), P(40) + t, -12) for t in (1.62, 1.95, 2.30)]; F(error(.3), P(40) + 1.66, -16); K('golpazo', P(40) + 1.95, -13)
m.cierra(sys.argv[2])
