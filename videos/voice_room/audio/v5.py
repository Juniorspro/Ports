"""Mezcla del video 5 (Dominoes, 50 tiempos a 150).  uso: python v5.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = .4; P = lambda n: n * B; m = Mezcla(P(50)); n, f = 'aud/v/n5.wav', 'aud/v/f5.wav'
# ── música: radio vieja con el abuelo, saturada con «SLAM IT», normal en la partida, muerta con el golpe, vuelve con la risa y el cierre ──
j = lee('aud/v/musica5e.wav'); J = lambda k: .181 + k * B; K0 = 271
def M(k, d, t, g=1., modo=None, sal=.015):
    z = corta(j, J(k), J(k) + P(d), .003, sal)
    if modo == 'radio': z = np.tanh(3 * filtra(filtra(z, 'highpass', 500), 'lowpass', 2600)) * .5 + .012 * rng.standard_normal(z.shape)
    if modo == 'frita': z = np.tanh(9 * (z + 1.6 * filtra(z, 'lowpass', 130))) * .55
    m.pon('musica', z * g, P(t))
M(K0, 4, 0, .9, 'radio'); M(K0 + 4, 2.5, 4, 1.2, 'frita'); M(K0 + 6.5, 3.5, 6.5, .6); M(K0 + 10, 3.8, 10, .9); M(K0 + 24, 10.5, 25); M(K0 + 40, 9, 41, 1, None, .4)
# ── voces ──
m.habla(*rapido(n, .14, 2.16, 1.28), .02, -15); m.habla(*rapido(n, 3.27, 4.12, 1.65), P(4) + .02, -13.5); m.habla(n, 4.75, 5.24, P(4) + .52, -13)
m.habla(*rapido(n, 6.0, 6.58, 1.7), P(6.5) + .01, -14.5); m.habla(*rapido(n, 7.54, 8.12, 1.6), P(6.5) + .33, -14.5); m.habla(*rapido(n, 9.15, 9.80, 1.5), P(6.5) + .66, -13.5); m.habla(*rapido(f, .09, 1.60, 1.42), P(6.5) + 1.02, -13, True, .15)
m.habla(*rapido(f, 3.15, 4.46, 1.22), P(10) + .46, -12.5, True, -.1); m.habla(f, 2.24, 2.76, P(15.5) + .56, -16, True); m.habla(f, 6.82, 7.54, P(21) + .72, -16, True, -.1)
m.habla(*rapido(f, 8.20, 9.52, 1.08), P(25) + .01, -14, True, .1); m.habla(f, 9.52, 10.55, P(25) + 1.18, -21, True, .2)
m.habla(*rapido(n, 10.17, 11.56, 1.78), P(29) + .01, -15); m.habla(*rapido(n, 12.77, 13.66, 1.2), P(31) + .01, -14.5); m.habla(n, 14.24, 15.12, P(33) + .01, -13.5); m.habla(*rapido(f, 11.74, 12.56, 1.2), P(35.5) + .10, -14.5, True)
m.habla(*rapido(n, 16.54, 17.52, 1.36), P(37.5) + .02, -15); m.habla(n, 18.29, 18.84, P(37.5) + .76, -15); m.habla(n, 19.55, 20.52, P(41), -15); m.habla(n, 21.79, 22.54, P(41) + 1.60, -15); m.habla(n, 23.32, 24.06, P(41) + 2.30, -15)
# ── efectos y memes ──
F = lambda z, t, db: m.pon('fx', z, t, db); K = lambda q, t, db, a=0., b=None, sal=.12: m.pon('fx', meme(q, a, b, sal), t, db)
F(golpe(60, .5), 0, -7); F(pop(300), .46, -12); F(golpe(60, .4), .99, -9); K('boom', P(4), -1, 0, 1.0); K('golpazo', P(4) + .50, -5); F(tension(1., 60, 90), P(4), -10)
F(pasada(.25), P(6.5) - .1, -10); [F(pop(380 + 90 * k), P(6.5) + t, -10) for k, t in enumerate((0, .33, .66))]; K('discord', P(6.5) + .92, -12)
F(tension(P(3.5), 90, 620), P(10), -7); F(pasada(.5, 200, 5000), P(10), -8); K('emocional', P(10) + .1, -16, 0, 1.2, .3)
for t in (.32, .74, 1.10): F(filtra(rng.standard_normal((int(.35 * SR), 2)), 'highpass', 900) * np.exp(-t_(.35) * 14)[:, None], P(10) + t, -8)
F(pasada(.2, 300, 9000), P(13.5) - .06, -5); s = P(13.5) + .13; F(boom(38, 1.6), s, 0); K('cano', s + .01, -2, 0, 2.2, .6); K('golpazo', s, -4)
for k in range(18): F(carta(.07), s + .08 + k * .045 + .03 * rng.random(), -13 + 5 * rng.random())
F(boom(30, 1.8), P(15.5) + .05, -3); F(filtra(rng.standard_normal((int(1. * SR), 2)), 'lowpass', 240) * np.sin(np.pi * t_(1.))[:, None], P(15.5), -8)
K('auh', P(18) - .02, -9, 0, .42); [F(bola(1800 + 130 * k), P(18) + .02 + k * .05, -8) for k in range(7)]
K('xp', P(19), -5, 0, .8); [F(error(.12), P(19) + k * .045, -17 + .5 * k) for k in range(16)]; [K('xp', P(19) + t, -9, 0, .25) for t in (.36, .60)]
w = filtra(rng.standard_normal((int(1.7 * SR), 2)), 'bandpass', (240, 700)) * (.5 + .5 * np.sin(2 * np.pi * .7 * t_(1.7)))[:, None]; F(w, P(21), -21); F(carta(.1), P(21) + .30, -11); F(carta(.08), P(21) + .42, -15); K('bruh', P(21) + 1.22, -10, 0, .38)
F(error(.4), P(25) + .06, -13); F(golpe(60, .5), P(25), -5); K('risa', P(25) + .62, -13, 0, .95, .15)
for k, t in enumerate((.3, .5)): F(pop(420 + 60 * k), P(29) + t, -8); F(carta(), P(29) + t, -9)
for k in range(6): F(pop(500 + 55 * k), P(31) + .1 + k * .11, -9); F(carta(), P(31) + .1 + k * .11, -10)
for k in range(11): F(pop(700 + 60 * k), P(33) + k * .085, -9); F(carta(), P(33) + k * .085, -9)
F(tension(1., 200, 900), P(33), -11); K('corneta', P(33) + .5, -14, 0, .45); F(rasgueo(.25), P(35.5) - .05, -9); F(pop(700, .06), P(35.5) + .06, -9); K('campana', P(35.5) + .42, -7, 0, .75, .4)
F(golpe(55, .6), P(37.5), -5); K('triste', P(37.5) + .05, -8, 0, 1.33, .15)
F(pasada(.4, 300, 7000), P(41) - .26, -8); F(golpe(55, .7), P(41), -4); F(brillo(1.), P(41) + .74, -13); [F(pop(520), P(41) + t, -12) for t in (1.62, 1.95)]; F(golpe(46, .5), P(41) + 1.64, -5); K('cano', P(41) + 1.66, -15, 0, .6, .4)
m.cierra(sys.argv[2])
