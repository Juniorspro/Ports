"""Mezcla del video: jazz + voz + audio de «tirazo papi» + huss + memes + efectos sintetizados.
uso: python mezcla.py CARPETA_DE_TRABAJO salida.wav     (la carpeta trae ref/, rz/ y aud/)"""
import sys, subprocess, numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, fftconvolve

S, SAL = Path(sys.argv[1]), sys.argv[2]
SR = 44100; B = 60 / 172.265625; DUR = 83 * B
P = lambda n: n * B                                   # pulso -> segundos
N = int((DUR + .05) * SR); rng = np.random.default_rng(7)

def lee(f):
    f = S / f; w = S / 'aud' / (f.stem + '_44.wav')
    if not w.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-vn', '-ac', '2', '-ar', str(SR), str(w)], check=True)
    return sf.read(w, dtype='float32')[0]
def corta(y, a, b, ent=.004, sal=.03):
    z = y[int(a * SR):int(b * SR)].copy(); e, s = int(ent * SR), int(sal * SR)
    z[:e] *= np.linspace(0, 1, e)[:, None]; z[-s:] *= np.linspace(1, 0, s)[:, None]; return z
def norma(z, db): return z * (10 ** (db / 20) / (np.abs(z).max() + 1e-9))
def filtra(z, tipo, f): return sosfilt(butter(4, f, tipo, fs=SR, output='sos'), z, axis=0)
def est(m, pan=0.): return np.stack([m * np.sqrt((1 - pan) / 2) * 1.414, m * np.sqrt((1 + pan) / 2) * 1.414], 1).astype('float32')
t_ = lambda d: np.arange(int(d * SR)) / SR

# ---------- efectos propios ----------
def pasada(d=.28, a=400, b=5000, pan=(-.7, .7)):      # whoosh
    t = t_(d); r = rng.standard_normal(len(t)); fr = a * (b / a) ** np.sin(np.pi * t / d); y = np.zeros_like(r); lp = bp = 0.
    for i in range(len(r)):
        f = 2 * np.sin(np.pi * min(fr[i], 9000) / SR); hp = r[i] - lp - .7 * bp; bp += f * hp; lp += f * bp; y[i] = bp
    y *= np.sin(np.pi * t / d) ** 2; p = np.linspace(*pan, len(t)); return np.stack([y * np.sqrt((1 - p) / 2), y * np.sqrt((1 + p) / 2)], 1)
def golpe(f=70, d=.5, clic=.3):                       # bombo con clic
    t = t_(d); y = np.sin(2 * np.pi * np.cumsum(f * (1 + 3 * np.exp(-t * 40))) / SR) * np.exp(-t * 8); y += clic * rng.standard_normal(len(t)) * np.exp(-t * 300); return est(np.tanh(y * 1.6))
def bola(f=2100, d=.09):                              # choque de bolas
    t = t_(d); return est((np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.53 * t) + .35 * np.sin(2 * np.pi * f * 2.71 * t)) * np.exp(-t * 75) + .5 * rng.standard_normal(len(t)) * np.exp(-t * 700))
def taco_(d=.12): t = t_(d); return est(np.sin(2 * np.pi * 620 * t) * np.exp(-t * 55) + .9 * rng.standard_normal(len(t)) * np.exp(-t * 260) + .7 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 40))
def tronera(d=.75):                                   # cae y rueda por el carril
    y = np.zeros((int(d * SR), 2)); 
    for k, (q, g) in enumerate(((0, 1), (.085, .55), (.15, .4), (.2, .28))): z = golpe(150 - 12 * k, .16, .5) * g; i = int(q * SR); y[i:i + len(z)] += z[:len(y) - i]
    t = t_(d); r = filtra(rng.standard_normal(len(t)), 'bandpass', (180, 900)) * np.clip((t - .18) * 6, 0, 1) * np.exp(-(t - .18).clip(0) * 6); return y + est(r * 1.4)
def rueda(d):                                         # rodando sobre el paño
    t = t_(d); r = filtra(rng.standard_normal(len(t)), 'bandpass', (90, 520)); return est(r * (.75 + .25 * np.sin(2 * np.pi * 9 * t)) * np.minimum(1, t * 8) * np.minimum(1, (d - t) * 8))
def pop(f=520, d=.09): t = t_(d); return est(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * t / d)) / SR) * np.exp(-t * 32))
def brillo(d=.7): t = t_(d); return est(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (6 + i)) * (t > i * .035) for i, f in enumerate((2637, 3520, 4699, 5588))) / 4)
def tension(d, a=90, b=260):                          # nota que sube: suspenso
    t = t_(d); f = a * (b / a) ** (t / d) ; ph = 2 * np.pi * np.cumsum(f) / SR; y = np.tanh(1.5 * np.sin(ph) + .8 * np.sin(1.007 * ph) + .5 * np.sin(2.01 * ph)); return est(filtra(y, 'lowpass', 1400) * (t / d) ** 1.6)
def rasgueo(d=.35): t = t_(d); r = filtra(rng.standard_normal(len(t)), 'highpass', 2500); return est(r * np.abs(np.sin(2 * np.pi * 4.3 * t)) ** 2 * np.sin(np.pi * t / d))

musica = np.zeros((N, 2)); fx = np.zeros((N, 2)); voz = np.zeros((N, 2)); llave = np.zeros(N)
def pon(bus, z, t, db=None, agacha=False):
    if db is not None: z = norma(z, db)
    i = int(t * SR)
    if i < 0: z, i = z[-i:], 0
    z = z[:N - i]; bus[i:i + len(z)] += z
    if agacha: llave[i:i + len(z)] = 1

# ---------- música: suena hasta el pulso 45, calla en el suspenso y vuelve en el cierre ----------
j = lee('rz/jazz.wav'); J0 = .0737
pon(musica, corta(j, J0, J0 + P(45), .002, .06), 0); fr = corta(j, J0 + P(45), J0 + P(45) + .5, .002, .01)
n = len(fr); idx = np.cumsum(np.linspace(1, .05, n)).astype(int).clip(0, n - 1); pon(musica, fr[idx] * np.linspace(1, 0, n)[:, None], P(45))      # frenada de disco
J1 = J0 + P(108); pon(musica, corta(j, J1, J1 + P(24) + .04, .002, .30), P(59))

# ---------- voces ----------
v74, v85, v84 = lee('ref/v74.mp4'), lee('ref/v85.mp4'), lee('aud/v84.wav')
v74 = filtra(v74, 'highpass', 110)
nar = S / 'rz/assets/voz_en.wav'
if nar.exists(): pon(voz, corta(lee(nar), 0, 3.1, .004, .05), .06, -3, True)
pon(voz, corta(v74, 10.10, 11.145), P(15), -3, True); pon(voz, corta(v74, 13.25, 14.64), P(18), -3, True)
pon(voz, corta(v74, 16.85, 19.25), P(24), -3, True)
pon(voz, corta(v74, 22.05, 23.13), P(31), -1.5, True)
hs = corta(v85, .30, 1.92, .003, .04); pon(voz, hs, P(34), -1.5, True); pon(voz, corta(v85, 1.26, 1.92, .003, .04), P(43), -1.5, True)

# ---------- memes ----------
meme = dict(fahh=(2.66, 4.0), latigo=(4.84, 5.6), violin=(7.25, 9.05), golpe=(12.29, 12.75), bonk=(13.39, 13.75), nani=(15.02, 16.38), auuugh=(20.68, 22.45), yeet=(31.18, 31.75))
M = lambda k, d=None: corta(v84, meme[k][0], meme[k][0] + d if d else meme[k][1])
pon(voz, M('nani'), P(39), -3, True)
pon(voz, M('auuugh', 1.05), P(51) + .10, -3); pon(fx, M('violin'), P(53) + .05, -7); pon(fx, M('bonk'), P(56), -5)
for k, p, d in (('latigo', 60, .35), ('golpe', 62, None), ('yeet', 64, .5)): pon(fx, M(k, d), P(p), -9)
for k, p, d in (('fahh', 71, .55), ('bonk', 72, None), ('nani', 73, .36), ('auuugh', 74, .36)): pon(fx, M(k, d), P(p), -5)

# ---------- efectos ----------
pon(fx, golpe(62, .6), 0, -5)
for k in range(6): pon(fx, pop(420 + 70 * k), P(2 + k * .5), -14)
pon(fx, pasada(.5, 300, 6000), P(6) - .12, -8); pon(fx, golpe(55, .7), P(7.5), -7)
for p in (9, 11, 13, 15, 22, 24, 31, 34, 39, 43, 45, 59): pon(fx, pasada(.24), P(p) - .13, -12)
pon(fx, rasgueo(), P(11) + .05, -17); pon(fx, brillo(), P(13) + .16, -13)
pon(fx, tension(P(3)), P(19), -17); pon(fx, taco_(), P(22) + .10, -3); pon(fx, golpe(80, .3), P(22) + .10, -9)
pon(fx, bola(), P(24) + .10, -5); pon(fx, rueda(P(6)), P(24.4), -22); pon(fx, tronera(), P(30.6), -4)
pon(fx, golpe(50, .8), P(31), -4)
for q in (.04, .24, .42, 1., 1.2, 1.4): pon(fx, golpe(90, .16), P(34) + q, -9)
for q in (.04, .24, .42): pon(fx, golpe(90, .16), P(43) + q, -8)
pon(fx, rueda(P(6)), P(45), -19); pon(fx, tension(P(6) - .02, 70, 420), P(45), -11)
for p in (47, 49, 50): pon(fx, golpe(48, .35, .05), P(p), -9)
pon(fx, tronera(), P(51), -1.5); pon(fx, golpe(45, .9), P(56), -5)
for k in range(6): pon(fx, pop(380 * 2 ** (k * 2 / 12)), P(59 + k), -10)
for k in range(6): pon(fx, pasada(.16), P(65 + k) - .08, -14); pon(fx, golpe(85, .14), P(65 + k), -13)
for k in range(8): pon(fx, golpe(130, .08, .8), P(71 + k * .5), -13)
pon(fx, golpe(55, .7), P(75), -4); pon(fx, brillo(1.), P(76), -14)

# ---------- la música se agacha cuando hay voz ----------
a = int(.03 * SR); s = int(.18 * SR); env = np.zeros(N); v = 0.
k = np.exp(-1 / a); k2 = np.exp(-1 / s)
for i in range(N): v = llave[i] + (v - llave[i]) * (k if llave[i] > v else k2); env[i] = v
g = 10 ** (-(9.5 * env) / 20)
mez = musica * .50 * g[:, None] + fx * .62 + voz * .95
mez = np.tanh(mez * 1.05) / 1.05
sf.write(SAL, mez[:int(DUR * SR)], SR)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SAL, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', '48000', SAL + '.tmp.wav'], check=True); Path(SAL + '.tmp.wav').replace(SAL)
print('dur', round(DUR, 3))
