"""Mezcla del video 1 largo.  uso: python v1.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = 60 / 172.265625; P = lambda n: n * B; m = Mezcla(P(122)); n, f = 'aud/v/n1.wav', 'aud/v/f1.wav'
j = lee('rz/jazz.wav'); J0 = .0737
m.pon('musica', corta(j, J0, J0 + P(63), .002, .06), 0); fr = corta(j, J0 + P(63), J0 + P(63) + .5, .002, .01); k = len(fr); idx = np.cumsum(np.linspace(1, .05, k)).astype(int).clip(0, k - 1); m.pon('musica', fr[idx] * np.linspace(1, 0, k)[:, None], P(63))
m.pon('musica', corta(j, J0 + P(108), J0 + P(131) + .04, .002, .30), P(99))
# narración actuada
m.habla(n, .70, 1.95, -.04); m.habla(n, 2.77, 4.45, 1.28); m.habla(n, 5.86, 6.62, P(9) + .02, -15.5); m.habla(n, 7.44, 8.74, P(12) + .07); m.habla(n, 9.13, 10.44, P(12) + 1.74, -15.5)
m.habla(n, 11.41, 12.62, P(85.2)); m.habla(n, 14.64, 15.48, P(90) - .05, -17); m.habla(n, 16.96, 20.44, P(99), -15.2); m.habla(n, 20.45, 22.08, P(110) - .03, -16); m.habla(n, 22.48, 23.63, P(114) + .45, -16)
# el chat de voz
m.habla(f, .10, 2.02, P(21) + .13, -16, True, .15); m.habla(f, 2.47, 3.05, P(64), -17.5, True, -.15); m.habla(f, 3.38, 4.0, P(65.6), -17, True, -.15); m.habla(f, 4.62, 5.70, P(67.3), -17, True, -.15)
m.habla(f, 6.38, 8.90, P(70.3), -15.5, True, .15); m.habla(f, 9.57, 12.6, P(77.4) + .03, -14.5, True); m.habla(f, 14.80, 17.60, P(94) - .10, -16.5, True)
# audio del meme
v74, v85, v84 = filtra(lee('ref/v74.mp4'), 'highpass', 110), lee('ref/v85.mp4'), lee('aud/v84.wav'); V = lambda a, b, t, db=-3: m.pon('voz', corta(v74, a, b), t, db, True)
V(10.10, 11.145, P(33)); V(13.25, 14.64, P(36)); V(16.85, 19.25, P(42)); V(22.05, 23.13, P(49), -1.5)
m.pon('voz', corta(v85, .30, 1.92, .003, .04), P(52), -1.5, True); m.pon('voz', corta(v85, 1.26, 1.92, .003, .04), P(61), -1.5, True)
me = dict(fahh=(2.66, 4.0), violin=(7.25, 9.05), bonk=(13.39, 13.75), nani=(15.02, 16.38), yeet=(31.18, 31.75)); M = lambda k, d=None: corta(v84, me[k][0], me[k][0] + d if d else me[k][1])
m.pon('voz', M('nani'), P(57), -3, True); m.pon('fx', M('violin'), P(84) + .10, -9); m.pon('fx', M('bonk'), P(90), -7)
for k, p, d in (('fahh', 95.2, .5), ('bonk', 97.6, None)): m.pon('fx', M(k, d), P(p), -8)
# efectos
F = lambda z, t, db: m.pon('fx', z, t, db)
F(golpe(62, .6), 0, -5)
for k in range(6): F(pop(420 + 70 * k), P(3.6 + k * .5), -15)
F(pasada(.5, 300, 6000), P(9) - .12, -8); F(golpe(55, .7), P(9) + .33, -7); F(pasada(.3), P(12) - .15, -9); F(pasada(.4, 300, 3000), P(12) + .95, -15); F(golpe(60, .5), P(12) + 1.77, -6); F(golpe(48, .7), P(12) + 2.08, -4); F(brillo(), P(12) + 2.1, -13)
F(pop(700), P(12) + 2.72, -8); F(acierto(), P(12) + 2.78, -13); F(pasada(.24), P(21) - .13, -11); F(tension(1.0, 120, 340), P(21) + .5, -20); F(pasada(.4, 300, 7000), P(27) - .34, -8)
for p in (27, 29, 31, 33, 40, 42, 49, 52, 57, 61, 63, 84, 94, 99, 103, 106, 110, 114): F(pasada(.24), P(p) - .13, -12)
F(rasgueo(), P(29) + .05, -17); F(brillo(), P(31) + .16, -13); F(tension(P(3)), P(37), -17); F(taco_(), P(40) + .10, -3); F(golpe(80, .3), P(40) + .10, -9); F(bola(), P(42) + .10, -5); F(rueda(P(6)), P(42.4), -22); F(tronera(), P(48.6), -4); F(golpe(50, .8), P(49), -4)
for q in (.04, .24, .42, 1., 1.2, 1.4): F(golpe(90, .16), P(52) + q, -9)
for q in (.04, .24, .42): F(golpe(90, .16), P(61) + q, -8)
F(rueda(P(14)), P(63), -21); F(tension(P(14.2), 60, 460), P(63), -12)
for k, p in enumerate((64, 65.6, 67.3, 68.9, 70.4, 72.9, 74.2, 75.4, 76.2)): F(golpe(48, .35, .05), P(p), -11 + .5 * k)
F(tronera(), P(77.4), -1.5); F(boom(46, 1.2), P(77.4) + .06, -6); F(acierto(), P(80.2), -10); F(pop(600), P(80.9), -10); F(golpe(45, .9), P(90), -5)
F(golpe(55, .7), P(99), -4)
for k in range(6): F(pasada(.16), P(103 + k * .3) - .08, -16); F(golpe(95, .14), P(103 + k * .3), -12)
for k in range(5): F(pop(380 * 2 ** (k * 2 / 12)), P(106 + k * .5), -9)
for k in range(8): F(golpe(120, .1, .8), P(110 + k * .5), -12)
F(golpe(55, .7), P(114), -4); F(brillo(1.), P(115), -14)
m.cierra(sys.argv[2])
