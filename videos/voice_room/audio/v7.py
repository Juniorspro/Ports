"""Mezcla del video 7 (la sala entera, 60 tiempos a 160).  uso: python v7.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = .375; P = lambda n: n * B; m = Mezcla(P(60)); n, f = 'aud/v/n7.wav', 'aud/v/f7.wav'
F = lambda z, t, db: m.pon('fx', z, t, db); K = lambda q, t, db, a=0., b=None, sal=.12: m.pon('fx', meme(q, a, b, sal), t, db)
# ── música: el golpe (tiempo 77) cae a las 2 AM; a las 4 AM el disco se frena y sigue en cámara lenta; vuelve (tiempo 173) con «ONE MORE GAME!» ──
j = lee('aud/v/musica7e.wav'); J = lambda k: .147 + k * B
def ritmo(z, v): q = np.cumsum(v); q = q[q < len(z) - 1]; return np.stack([np.interp(q, np.arange(len(z)), z[:, c]) for c in (0, 1)], 1)
m.pon('musica', corta(j, J(62), J(62) + P(24.5), .003, .01), 0); N = int(P(8) * SR)
z = ritmo(corta(j, J(86.5), J(86.5) + P(9), .003, .1), np.concatenate([np.linspace(1, .45, int(.45 * SR)), np.linspace(.45, .30, N - int(.45 * SR))])); z = filtra(z, 'lowpass', 1500); m.pon('musica', z * np.linspace(.95, .35, len(z))[:, None], P(24.5))
m.pon('musica', corta(j, J(173), J(173) + P(12.5), .003, .4), P(47.5))
# ── voces ──
m.habla(*rapido(n, .10, 1.08, 1.12), .03, -15); m.habla(*rapido(n, 1.65, 2.50, 1.08), .93, -14.5); m.habla(*rapido(f, .17, .90, 1.05), P(5) + .22, -14, True, .1)
m.habla(*rapido(n, 3.78, 5.44, 1.30), P(7.5) + .02, -14.5); m.habla(*rapido(f, 1.87, 3.52, 1.13), P(11) + .02, -14, True, -.1); m.habla(*rapido(n, 5.74, 7.54, 1.09), P(15) + .01, -13)
m.habla(*rapido(f, 3.72, 6.30, 1.42), P(19.5) + .02, -13, True); m.habla(f, 6.30, 7.0, P(24.5) - .08, -22, True, .2)
m.habla(*rapido(n, 8.15, 9.30, 1.18), P(24.5) + .05, -14.5); m.habla(*rapido(n, 10.08, 10.98, 1.35), P(24.5) + .95, -15); m.habla(*rapido(n, 11.90, 12.94, 1.55), P(24.5) + 1.58, -15); m.habla(*rapido(n, 13.42, 14.42, 1.35), P(24.5) + 2.24, -15)
m.habla(*rapido(n, 14.88, 15.50, 1.25), P(32.5) + .03, -15); m.habla(*rapido(n, 16.20, 17.02, 1.1), P(32.5) + .52, -13.5); m.habla(n, 17.36, 17.88, P(36) + .02, -14); m.habla(n, 18.45, 19.10, P(36) + .60, -12.5)
m.habla(f, 9.18, 9.76, P(39.5) + .10, -14.5); m.habla(f, 10.56, 11.16, P(39.5) + .62, -14.5); m.habla('aud/v/susurro.wav', .46, 1.24, P(39.5) + 2.12, -14.5); m.habla(*rapido(f, 14.70, 16.14, 1.28), P(47.5) + .01, -12.5, True)
m.habla(*rapido(n, 19.17, 20.34, 1.12), P(50.5), -15); m.habla(*rapido(n, 20.44, 22.82, 1.52), P(50.5) + 1.06, -15); m.habla(n, 23.10, 24.0, P(50.5) + 2.66, -14.5)
# ── efectos y memes ──
tic = lambda t, db=-14: (F(pop(1500, .025), t, db), F(pop(1150, .025), t + P(1), db - 2))
F(golpe(58, .6), 0, -5); tic(P(1)); F(pop(420), .92, -9); F(golpe(60, .4), 1.28, -8)
F(pasada(.22), P(5) - .1, -11); F(taco_(), P(5) + .12, -5); F(bola(), P(5) + .13, -8); F(tronera(), P(5) + .40, -5); K('huh', P(5) + .44, -7)
F(golpe(55, .6), P(7.5), -6); F(campana(330, 1.2), P(7.5), -11); F(campana(330, 1.), P(7.5) + .40, -13); F(pop(420), P(7.5) + .70, -9); F(golpe(60, .4), P(7.5) + 1.05, -8)
F(pasada(.22), P(11) - .1, -11); K('discord', P(11), -9); F(tension(P(4), 110, 520), P(11), -11); F(pasada(.5, 200, 9000), P(15) - .45, -6)
for k, q in enumerate(('bonk', 'golpazo', 'xp', 'huh', 'yeet', 'corneta')): t = P(15 + .75 * k); F(pasada(.12, 700, 8000), t - .06, -8); F(golpe(70 + 6 * k, .22), t, -7); K(q, t + .02, -8 if q != 'corneta' else -11, 0, .27, .04)
F(boom(44, 1.), P(19.5), -4); [F(pop(260 + 80 * k, .12), P(19.5) + .27 * k, -9) for k in range(7)]; K('risa', P(19.5) + .35, -17, 0, 1.3, .2); K('auh', P(19.5) + 1.32, -11, 0, .5)
F(boom(32, 2.), P(24.5) + .1, -7); [F(pop(1500 - 60 * k, .03), P(24.5) + .4 + .62 * k, -15) for k in range(4)]; [F(pop(240 - 20 * k, .16), P(24.5) + .9 + .42 * k, -12) for k in range(5)]
g = est(sum(np.sin(2 * np.pi * h * t_(1.3)) for h in (261.6, 329.6, 392, 523.3)) * np.sin(np.pi * t_(1.3) / 1.3)); F(g, P(32.5), -15); K('emocional', P(32.5) + .02, -8, 0, 1.28, .2); [F(filtra(est(np.sin(2 * np.pi * np.cumsum(3200 + 900 * np.sin(2 * np.pi * 17 * t_(.12))) / SR) * np.sin(np.pi * t_(.12) / .12)), 'highpass', 1500), P(32.5) + t, -16) for t in (.12, .30, .78, 1.0)]
K('llamada', P(36), -7, 0, 1.29, .05); [F(error(.12), P(36) + .30 + k * .07, -16) for k in range(11)]; [K('xp', P(36) + t, -8, 0, .3) for t in (.32, .74)]
F(rasgueo(.25), P(39.5) - .04, -9); F(est(.6 * np.sin(2 * np.pi * 100 * t_(3.)) + filtra(rng.standard_normal(int(3 * SR)), 'lowpass', 400)) * np.minimum(1, (3 - t_(3.)) * 8)[:, None], P(39.5), -28); K('boom', P(39.5) + 1.36, -1, 0, .9); F(pop(700, .05), P(39.5) + 1.64, -15); F(pop(620, .05), P(39.5) + 1.88, -15)
F(boom(46, 1.), P(47.5), -3); K('corneta', P(47.5) + .02, -11, 0, 1.0, .1); F(brillo(.8), P(47.5) + .55, -11)
F(pasada(.4, 300, 7000), P(50.5) - .26, -8); F(golpe(55, .7), P(50.5), -4); F(brillo(1.), P(50.5) + .62, -13); [F(pop(520), P(50.5) + t, -12) for t in (1.02, 2.30, 2.66)]; K('bruh', P(60) - .42, -12, 0, .38)
m.cierra(sys.argv[2])
