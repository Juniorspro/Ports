"""Sonido común de los videos de Voice Room: cortes, voces, efectos sintetizados y mezcla con la música que se agacha."""
import os
import sys, subprocess, numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, resample_poly
SR = 44100; rng = np.random.default_rng(7); S = Path('.')
def carpeta(p): global S; S = Path(p)
def lee(f):
    f = S / f; w = S / 'aud' / (f.stem + '_44.wav')
    if not w.exists() or w.stat().st_mtime < f.stat().st_mtime: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-vn', '-ac', '2', '-ar', str(SR), str(w)], check=True)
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
def latigazo(d=.22): t = t_(d); return est(filtra(rng.standard_normal(len(t)), 'highpass', 1800) * np.exp(-np.abs(t - .11) * 60) + 1.4 * rng.standard_normal(len(t)) * np.exp(-np.maximum(t - .12, 0) * 160) * (t > .12))
def carta(d=.11): t = t_(d); return est(filtra(rng.standard_normal(len(t)), 'bandpass', (1200, 7500)) * np.exp(-t * 45) + .8 * np.sin(2 * np.pi * 240 * t) * np.exp(-t * 60))
def boom(f=42, d=1.5): t = t_(d); y = np.sin(2 * np.pi * np.cumsum(f * (1 + 2.4 * np.exp(-t * 22))) / SR) * np.exp(-t * 2.6); return est(np.tanh(2.2 * y + .5 * rng.standard_normal(len(t)) * np.exp(-t * 90)))
def lapiz(d=.3): t = t_(d); return est(filtra(rng.standard_normal(len(t)), 'bandpass', (2200, 6500)) * (.35 + .65 * np.abs(np.sin(2 * np.pi * 7.5 * t))) * np.sin(np.pi * t / d) ** .5)
def campana(f=330, d=1.6): t = t_(d); return est(sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2 + 2 * i)) / (i + 1) for i, k in enumerate((1, 2.01, 2.76, 5.4))))
def error(d=.5): t = t_(d); return est(np.tanh(3 * np.sin(2 * np.pi * 155 * t) * (np.sin(2 * np.pi * 4 * t) > -.2)) * np.exp(-t * 3))
def acierto(): t = t_(.5); return est(sum(np.sin(2 * np.pi * f * t) * (t > i * .09) * np.exp(-np.maximum(t - i * .09, 0) * 9) for i, f in enumerate((880, 1318))))

def rapido(arch, a, b, v):                            # misma voz, más ligera: estira el tiempo sin cambiar el tono
    s = f'aud/v/e_{Path(arch).stem}_{int(a * 1000)}_{int(b * 1000)}_{int(v * 100)}.wav'
    if not (S / s).exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(S / arch), '-af', f'atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={v}', '-ar', '48000', str(S / s)], check=True)
    return s, 0, (b - a) / v
V84 = dict(fahh=(2.66, 4.0), latigo=(4.84, 5.6), triste=(7.25, 9.05), golpazo=(12.29, 12.75), bonk=(13.39, 13.75), nani=(15.02, 16.38), auh=(20.68, 22.45), yeet=(31.18, 31.75))
def meme(n, a=0., b=None, sal=.12):                   # sonido de meme conocido, recortado: nombre de memes/ o del compilado v84
    if n in V84: p, q = V84[n]; return corta(lee('aud/v84.wav'), p + a, p + b if b else q, .003, sal)
    y = lee(f'memes/{n}.wav'); i = np.argmax(np.abs(y).max(1) > .04 * np.abs(y).max()) / SR; a += i; return corta(y, a, min(a + b, len(y) / SR) if b else len(y) / SR, .003, sal)

class Mezcla:
    def __init__(s, dur): s.dur, s.N = dur, int((dur + .05) * SR); s.musica, s.fx, s.voz, s.llave = np.zeros((s.N, 2)), np.zeros((s.N, 2)), np.zeros((s.N, 2)), np.zeros(s.N)
    def pon(s, bus, z, t, db=None, agacha=False):
        if db is not None: z = norma(z, db)
        i = int(t * SR)
        if i < 0: z, i = z[-i:], 0
        z = z[:max(s.N - i, 0)]; getattr(s, bus)[i:i + len(z)] += z
        if agacha: s.llave[i:i + len(z)] = 1
    def habla(s, f, a, b, t, nivel=-17.5, chat=False, pan=0., vel=1.):   # una línea actuada: la nivela por energía para que el susurro también se entienda
        z = corta(lee(f), a, b, .006, .05).mean(1); z = sosfilt(butter(3, 95, 'highpass', fs=SR, output='sos'), z)
        if vel != 1: n = int(100 * vel); z = resample_poly(z, 100, n)
        h = int(.02 * SR); r = np.sqrt(np.convolve(z ** 2, np.ones(h) / h, 'same')) + 1e-6; act = r > r.max() * .12; med = np.sqrt((z[act] ** 2).mean())
        g = (med / np.maximum(r, med * .18)) ** .38; g = np.convolve(g, np.ones(h * 2) / (h * 2), 'same'); z = z * g
        if chat: z = z + .35 * sosfilt(butter(2, (1500, 5200), 'bandpass', fs=SR, output='sos'), z); z = sosfilt(butter(3, 190, 'highpass', fs=SR, output='sos'), z)
        r = np.sqrt((z[act] ** 2).mean()); z = z * 10 ** (nivel / 20) / r; z = np.tanh(z * 1.15) / 1.15; s.pon('voz', est(z, pan), t, None, True); return t + len(z) / SR
    def cierra(s, sal, vm=.50, vf=.62, vv=.95, baja=10., lufs=-14):
        a, r = np.exp(-1 / (.03 * SR)), np.exp(-1 / (.18 * SR)); env = np.zeros(s.N); v = 0.
        for i in range(s.N): v = s.llave[i] + (v - s.llave[i]) * (a if s.llave[i] > v else r); env[i] = v
        g = 10 ** (-(baja * env) / 20); m = s.musica * vm * g[:, None] + s.fx * vf + s.voz * vv; m = np.tanh(m * 1.05) / 1.05; sf.write(sal, m[:int(s.dur * SR)], SR)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', sal, '-af', f'loudnorm=I={lufs}:TP=-1.2:LRA=9', '-ar', '48000', sal + '.tmp.wav'], check=True); Path(sal + '.tmp.wav').replace(sal); print('dur', round(s.dur, 3))
        d = os.environ.get('PISTAS')                              # PISTAS=carpeta/prefijo: además guarda voces, música y efectos por separado, ya sincronizados
        if d:
            L = int(s.dur * SR); k = np.sqrt((sf.read(sal)[0] ** 2).mean()) / np.sqrt((m[:L] ** 2).mean())
            for n, z in (('voices', s.voz * vv), ('music', s.musica * vm * g[:, None]), ('sfx', s.fx * vf)): sf.write(f'{d}_{n}.wav', np.clip(z[:L] * k, -1, 1), SR)
