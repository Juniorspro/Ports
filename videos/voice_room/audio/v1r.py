"""Mezcla del video 1 ágil.  uso: python v1r.py CARPETA salida.wav"""
import sys; from comun import *; import comun
comun.carpeta(sys.argv[1]); B = 60 / 172.265625; P = lambda n: n * B; m = Mezcla(P(57)); n, f = 'aud/v/n1.wav', 'aud/v/f1.wav'
S2, L2, S3, S5, S7, S8, S9, S10, S11, B1, R1, M1, M2, M3, FIN = 5, 8, 11, 13, 14, 16, 19, 22, 24.8, 27, 36, 42, 45, 48, 51
j = lee('rz/jazz.wav'); J0 = .0737
m.pon('musica', corta(j, J0, J0 + P(B1), .002, .06), 0); fr = corta(j, J0 + P(B1), J0 + P(B1) + .4, .002, .01); k = len(fr); idx = np.cumsum(np.linspace(1, .05, k)).astype(int).clip(0, k - 1); m.pon('musica', fr[idx] * np.linspace(1, 0, k)[:, None], P(B1))
m.pon('musica', corta(j, J0 + P(109), J0 + P(124) + .04, .002, .30), P(M1))
m.habla(n, 2.77, 4.45, -.04); m.habla(n, 5.86, 6.62, P(S2) + .02, -15.5); m.habla(f, .10, 2.02, P(L2) + .02, -16, True, .15)
m.habla(f, 4.62, 5.70, P(B1), -17, True, -.15); m.habla(f, 7.72, 8.90, P(B1) + 1.17, -15, True, .15); m.habla(f, 9.57, 11.1, P(B1) + 2.31, -14.5, True)
m.habla(n, 11.41, 12.62, P(R1) + .28, -16.5); m.habla(n, 14.64, 15.48, P(R1) + 1.42, -16); m.habla(f, 15.2, 17.0, P(R1) + 1.75, -23, True, .2)
m.habla(n, 16.96, 18.05, P(M1), -15); m.habla(n, 18.30, 19.32, P(M2) - .02, -15.5); m.habla(n, 19.42, 20.44, P(M3) - .02, -15.5); m.habla(n, 22.48, 23.63, P(FIN) + .30, -16)
v74, v85, v84 = filtra(lee('ref/v74.mp4'), 'highpass', 110), lee('ref/v85.mp4'), lee('aud/v84.wav'); V = lambda a, b, t, db=-3: m.pon('voz', corta(v74, a, b), t, db, True)
V(18.25, 19.25, P(S8)); V(22.05, 23.13, P(S9), -1.5); m.pon('voz', corta(v85, .30, 1.27, .003, .04), P(S10), -1.5, True)
me = dict(violin=(7.25, 9.05), bonk=(13.39, 13.75), nani=(15.02, 16.38)); M = lambda k, d=None: corta(v84, me[k][0], me[k][0] + d if d else me[k][1])
m.pon('voz', M('nani', .76), P(S11), -3, True); m.pon('fx', M('violin'), P(R1) + .05, -11); m.pon('fx', M('bonk'), P(R1) + 1.45, -7)
F = lambda z, t, db: m.pon('fx', z, t, db)
F(golpe(62, .6), 0, -5)
for k in range(6): F(pop(420 + 70 * k), P(.35 + k * .5), -15)
F(pasada(.4, 300, 6000), P(S2) - .12, -8); F(golpe(55, .7), P(S2) + .33, -6); F(tension(.8, 140, 380), P(L2) + .1, -19); F(pasada(.4, 300, 7000), P(S3) - .30, -8)
for p in (L2, S3, S5, S7, S8, S9, S10, S11, B1, R1, M1, M2, M3, FIN): F(pasada(.22), P(p) - .12, -12)
F(brillo(), P(S5) + .02, -13); F(taco_(), P(S7) + .10, -2.5); F(golpe(80, .3), P(S7) + .10, -8); F(bola(), P(S7) + .16, -9); F(rueda(P(2.4)), P(S8), -21); F(tronera(), P(S8) + 6.6 * B - 1.37, -4); F(golpe(50, .8), P(S9), -4)
for q in (.04, .24, .42): F(golpe(90, .16), P(S10) + q, -9)
F(rueda(2.3), P(B1), -20); F(tension(2.3, 70, 520), P(B1), -11); F(pasada(.18, 600, 7000), P(B1) + 1.02, -9)
for k, t in enumerate((0, .55, 1.17, 1.55, 1.83)): F(golpe(48, .3, .05), P(B1) + t, -10 + .6 * k)
F(tronera(), P(B1) + 2.305, -1.5); F(boom(46, 1.), P(B1) + 2.36, -6); F(golpe(45, .9), P(R1) + 1.45, -5); F(golpe(55, .7), P(M1), -4)
for k in range(6): F(golpe(95, .14), P(M2 + k * .26), -12)
for k in range(5): F(pop(380 * 2 ** (k * 2 / 12)), P(M3 + k * .385), -9)
F(golpe(55, .7), P(FIN), -4); F(brillo(1.), P(FIN + 1), -14)
m.cierra(sys.argv[2])
