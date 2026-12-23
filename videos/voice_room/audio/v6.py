"""Mezcla del video 6 (Jackaroo, 55,5 tiempos a 150).  uso: python v6.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = .4; P = lambda n: n * B; m = Mezcla(P(55.5)); n, f = 'aud/v/n6.wav', 'aud/v/f6.wav'
F = lambda z, t, db: m.pon('fx', z, t, db); K = lambda q, t, db, a=0., b=None, sal=.12: m.pon('fx', meme(q, a, b, sal), t, db)
# ── piano de documental (sintetizado aquí) ──
def tecla(nota, d=2.2, g=1.):
    fr = 440 * 2 ** ((nota - 69) / 12); t = t_(d); y = sum(np.sin(2 * np.pi * fr * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .75 * k) * (fr / 330) ** .4) / k ** 1.5 for k in range(1, 8)); y[:200] *= np.linspace(0, 1, 200); return g * est(y + .05 * rng.standard_normal(len(t)) * np.exp(-t * 180), .12 * np.sin(nota))
def piano(acordes, t0, fin, g=.16):
    paso = B; k = 0; T = t0
    while T < fin - .01:
        ac = acordes[int((T - t0) / (4 * B)) % len(acordes)]
        if k % 4 == 0: m.pon('musica', tecla(ac[0] - 12, 2.6, g * 1.1)[:int((fin + .5 - T) * SR)], T)
        for j in range(2): m.pon('musica', tecla(ac[(k * 2 + j) % 4] + (12 if k % 4 == 3 else 0), 1.8, g * (.75 if j else .95))[:int((fin + .4 - T) * SR)], T + j * paso / 2)
        k += 1; T += paso
C, G, Am, Fm = [60, 64, 67, 72], [59, 62, 67, 74], [57, 60, 64, 72], [53, 57, 60, 69]
piano([C, G, Am, Fm], 0, P(13)); piano([Fm, G], P(38), P(44), .18)
# ── música prestada: mambo a todo volumen cuando maneja Rezo, violín de hámster en el entierro, mambo en el cierre ──
j = lee('aud/v/musica5e.wav'); J = lambda k: .181 + k * B; m.pon('musica', corta(j, J(271), J(271) + P(3), .003, .01) * .7, P(21)); m.pon('musica', corta(j, J(311), J(311) + P(9), .003, .4), P(46.5))
m.pon('musica', meme('hamster', 0, 3.25, .25), P(30), -7)
# ── voces ──
m.habla(n, .12, 1.12, .03, -15); m.habla(*rapido(n, 2.42, 5.13, 1.36), P(4) + .02, -15); m.habla(*rapido(n, 6.32, 7.12, 1.15), P(9) + .01, -15); m.habla(n, 8.03, 8.95, P(9) + .90, -15)
m.habla(*rapido(f, .19, 1.90, 1.28), P(13) + .01, -14.5, True, .1); m.habla(*rapido(n, 10.35, 11.0, 1.15), P(16.5) + .02, -14); m.habla(*rapido(f, 3.35, 4.96, 1.34), P(18) + .01, -13.5, True, -.1); m.habla(*rapido(f, 6.24, 7.05, 1.0), P(21) + .44, -11.5, True, .1)
m.habla(*rapido(n, 12.0, 13.84, 1.3), P(24) + .20, -12.5); m.habla(*rapido(n, 14.09, 15.56, 1.4), P(30) + .02, -15); m.habla(*rapido(n, 15.93, 16.90, 1.6), P(30) + 1.06, -15); m.habla(*rapido(f, 8.29, 10.56, 1.5), P(30) + 1.68, -13.5, True, -.15)
m.habla(*rapido(n, 17.79, 19.08, 1.7), P(38) + .02, -15); m.habla(*rapido(n, 20.41, 21.36, 1.25), P(38) + .80, -14.5); m.habla(n, 23.39, 24.01, P(44) + .05, -15)
m.habla(*rapido(n, 24.58, 26.26, 1.32), P(46.5), -15); m.habla(n, 26.95, 28.02, P(46.5) + 1.66, -14)
# ── efectos y memes ──
F(pop(420), .42, -11); F(pasada(.25, 300, 3000), .62, -14); F(pasada(.4, 200, 4000), P(4) + .05, -11); F(acierto(), P(4) + .55, -15); F(brillo(.7), P(6.5) + .1, -13); [F(pop(300 + 90 * k), P(9) + t, -9) for k, t in enumerate((.53, 1.03, 1.17))]; K('xp', P(9) + 1.24, -15, 0, .4)
F(golpe(50, .7), P(13), -6); F(carta(), P(13) + .34, -9); K('boom', P(13) + .50, -2, 0, .95); F(tension(1.3, 70, 160), P(13) + .1, -12); F(tension(.62, 420, 90), P(16.5), -13)
F(pasada(.25), P(18) - .12, -9); F(golpe(60, .5), P(18), -7); K('auh', P(18) + .60, -14, 0, .55); F(.6 * rueda(1.15) * np.linspace(.2, 1, int(1.15 * SR))[:, None], P(21), -8); K('bocina', P(21) + .02, -10, 0, .42, .1); F(tension(P(3), 120, 700), P(21), -13)
F(boom(40, 1.4), P(24), -1); K('cano', P(24) + .01, -3, 0, 1.3, .5); K('golpazo', P(24), -4); F(pasada(.6, 300, 8000), P(24) + .1, -8)
K('rol', P(25) + .55, -5, 0, 1.45, .3); [F(pop(900, .03), P(25) + .95 + k / 26, -22) for k in range(17)]
r = filtra(rng.standard_normal((int(3.2 * SR), 2)), 'highpass', 1400) * np.minimum(1, np.minimum(t_(3.2) * 5, (3.2 - t_(3.2)) * 5))[:, None]; F(r, P(30), -24); F(boom(34, 1.4), P(30) + .02, -14); F(campana(196, 1.8), P(30) + .02, -13); K('oof', P(30) + 1.05, -13, 0, .5)
F(pasada(.3), P(38) - .15, -13); F(carta(), P(38) + .72, -8); F(tension(P(2), 150, 520), P(42), -10); [F(golpe(58, .2, .1), P(42) + t, -5) for t in (0, .16, .42, .58)]
F(carta(), P(44), -6); F(error(.4), P(44) + .05, -14); K('bruh', P(44) + .50, -3, 0, .5)
F(pasada(.4, 300, 7000), P(46.5) - .26, -8); F(golpe(55, .7), P(46.5), -4); F(brillo(1.), P(46.5) + .74, -13); [F(pop(520), P(46.5) + t, -12) for t in (1.62, 1.88, 2.10)]
m.cierra(sys.argv[2])
