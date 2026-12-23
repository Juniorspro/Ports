"""sonido.py guion.txt salida.wav segundos [fps] : efectos de sonido de pelea hechos desde cero (nada grabado ni copiado).
Guion, una línea por evento: cuadro tipo [fuerza 0-1.5] [paneo −1…1] [largo en segundos] [tono]
tipos: golpe tajo aire fuego subida brillo retumbe viento zumbido trueno paso tela silencio"""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR = 48000; G = np.random.default_rng(7)
def t_(d): return np.arange(int(d * SR)) / SR
def fil(x, a, b=None, o=2): return sosfilt(butter(o, (a, b) if b and a else (b or a), 'bandpass' if a and b else 'lowpass' if b else 'highpass', fs=SR, output='sos'), x)
def ruido(d): return G.normal(0, 1, int(d * SR))
def env(t, a, c): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(t - a, 0) / c)
def barrido(t, f0, f1, k): f = f1 + (f0 - f1) * np.exp(-t / k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def paso_var(x, f):                                                 # filtro pasabanda que se mueve: f = frecuencia por muestra (trozos solapados)
    n = 1024; w = np.hanning(n); o = np.zeros(len(x) + n)
    for i in range(0, len(x) - n, n // 2): c = float(f[i]); X = np.fft.rfft(x[i:i + n] * w); fr = np.fft.rfftfreq(n, 1 / SR); o[i:i + n] += np.fft.irfft(X * np.exp(-(np.log2(np.maximum(fr, 20) / c) / .7) ** 2), n)
    return o[:len(x)]
def lomo(u): return np.maximum(0., np.sin(np.pi * np.clip(u, 0, 1)))      # 0→1→0; nunca negativo (una potencia de −1e-16 da NaN y deja muda toda la mezcla)
def satura(x, k): return np.tanh(x * k) / np.tanh(k)
def golpe(f, d, p): t = t_(.55); c = barrido(t, 210 * p, 46 * p, .035) * env(t, .001, .11 + .06 * f); m = fil(ruido(.55), 300, 2400) * env(t, .0005, .028); s = fil(ruido(.55), 2500) * env(t, .0003, .010) * .5; q = fil(ruido(.55), None, 500) * env(t, .002, .09) * 1.2; return satura(c * 1.25 + m * .55 + s * .4 + q * .3, 1.6 + f)
def tajo(f, d, p): t = t_(d or .28); fr = 900 * p * 2 ** (3.2 * lomo((t / t[-1]) ** .7)); return paso_var(ruido(len(t) / SR), fr) * lomo(t / t[-1]) ** 2.2 * 2.2 + fil(ruido(len(t) / SR), 6000) * env(t, .05, .04) * .25
def aire(f, d, p): t = t_(d or .22); return paso_var(ruido(len(t) / SR), 420 * p * 2 ** (1.7 * lomo(t / t[-1]))) * lomo((t / t[-1]) ** 1.6) ** 2 * 1.9
def fuego(f, d, p): t = t_(d or 1.); b = fil(ruido(len(t) / SR), 90 * p, 900 * p); mo = np.interp(t, np.linspace(0, t[-1], int(t[-1] * 24) + 2), G.uniform(.45, 1, int(t[-1] * 24) + 2)); cr = np.zeros(len(t)); k = G.integers(0, len(t), int(26 * t[-1])); cr[k] = G.uniform(.3, 1.6, len(k)) * G.choice([-1, 1], len(k)); return (b * mo * 1.1 + fil(fftconvolve(cr, np.exp(-t_(.012) / .002))[:len(t)], 1200) * .9) * np.minimum(1, t / .05) * np.minimum(1, (t[-1] - t) / .18)
def subida(f, d, p): t = t_(d or 1.); u = t / t[-1]; return (paso_var(ruido(len(t) / SR), 200 * p * 2 ** (4.2 * u)) * .9 + np.sin(2 * np.pi * np.cumsum(70 * p * 2 ** (2.4 * u ** 2)) / SR) * .35 + np.sin(2 * np.pi * np.cumsum(105.6 * p * 2 ** (2.4 * u ** 2)) / SR) * .22) * u ** 2.4 * np.minimum(1, (t[-1] - t) / .012)
def brillo(f, d, p): t = t_(d or .9); return sum(a * np.sin(2 * np.pi * h * p * t) * np.exp(-t / c) for h, a, c in ((2093, .5, .30), (3136, .35, .22), (4699, .28, .16), (6645, .18, .10), (8372, .10, .07))) * np.minimum(1, t / .002) + fil(ruido(len(t) / SR), 7000) * env(t, .001, .03) * .15
def retumbe(f, d, p): t = t_(d or 1.8); return satura(barrido(t, 72 * p, 31 * p, .4) * env(t, .01, t[-1] / 3.2) + fil(ruido(len(t) / SR), None, 140) * env(t, .02, t[-1] / 3.) * 2.2, 1.4)
def viento(f, d, p): t = t_(d or 3.); fr = 340 * p * 2 ** (.9 * np.interp(t, np.linspace(0, t[-1], int(t[-1] * 1.6) + 3), G.uniform(-1, 1, int(t[-1] * 1.6) + 3))); return paso_var(ruido(len(t) / SR), fr) * np.minimum(1, t / .5) * np.minimum(1, (t[-1] - t) / .8) * .7
def zumbido(f, d, p): t = t_(d or .6); x = sum(np.sign(np.sin(2 * np.pi * h * p * t + q)) * a for h, a, q in ((55, .5, 0), (82.6, .4, 1), (110.8, .3, 2))); return fil(x * (.6 + .4 * np.sign(np.sin(2 * np.pi * 31 * t))), 60, 2600) * np.minimum(1, t / .01) * np.minimum(1, (t[-1] - t) / .08) * .6
def trueno(f, d, p):                                                # el estallido grande: corte seco, sub largo, eléctrico y cola
    t = t_(d or 2.6); s = barrido(t, 170 * p, 29 * p, .10) * env(t, .001, .62); g = golpe(1.4, 0, .8 * p); s[:len(g)] += g * .9; r = fil(ruido(len(t) / SR), 200, 5200) * env(t, .001, .16) * .8; el = fil(ruido(len(t) / SR) * (G.random(len(t)) < .012) * 9, 900, 9000) * env(t, .02, .35); return satura(s * 1.5 + r + el * .7 + fil(ruido(len(t) / SR), None, 220) * env(t, .02, .8) * 1.6, 2.2)
def paso(f, d, p): t = t_(.16); return fil(ruido(.16), 80, 1100) * env(t, .002, .03) * 1.2 + barrido(t, 130, 60, .02) * env(t, .001, .04) * .7
def tela(f, d, p): t = t_(d or .16); return fil(ruido(len(t) / SR), 1500, 7000) * lomo(t / t[-1]) ** 2 * .5
def sala(x, c, me): L = t_(c); h = G.normal(0, 1, (2, len(L))) * np.exp(-L * 6.9 / c); h[:, :int(.012 * SR)] = 0; h = np.stack([fil(k, 180, 5200) for k in h]); h /= np.sqrt((h ** 2).sum(1, keepdims=True)); return x + me * np.stack([fftconvolve(x[i], h[i])[:x.shape[1]] for i in (0, 1)])
def mezcla(lineas, dur, fps=30.):
    X = np.zeros((2, int(dur * SR))); corta = []
    for l in lineas:
        w = l.split('//')[0].split()
        if not w: continue
        f, tp = float(w[0]) / fps, w[1]; v, pa, d, tono = [float(w[i]) if len(w) > i else z for i, z in ((2, .8), (3, 0.), (4, 0.), (5, 1.))]
        if tp == 'silencio': corta.append((f, d or .1, v)); continue
        y = globals()[tp](v, d, tono) * v; assert np.isfinite(y).all(), l; i = int(f * SR); m = min(len(y), X.shape[1] - i)
        if m > 0: X[0, i:i + m] += y[:m] * np.cos((pa + 1) * np.pi / 4) * 1.2; X[1, i:i + m] += y[:m] * np.sin((pa + 1) * np.pi / 4) * 1.2
    X = sala(X, 1.1, .20)
    for f, d, v in corta: a, b = int(f * SR), int((f + d) * SR); g = np.ones(X.shape[1]); r = int(.006 * SR); g[a:b] = 1 - v; g = np.convolve(g, np.ones(r) / r, 'same'); X *= g
    X = np.stack([fil(k, 24) for k in X]); X /= np.percentile(np.abs(X), 99.7) + 1e-9; X = np.tanh(X * 1.15) * .88; f = int(.05 * SR); X[:, -f:] *= np.linspace(1, 0, f); return X
if __name__ == '__main__':
    import wave
    X = mezcla(open(sys.argv[1], encoding='utf8').read().split('\n'), float(sys.argv[3]), float(sys.argv[4]) if len(sys.argv) > 4 else 30.); w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((X.T * 32767).astype('<i2').tobytes()); w.close(); print('ok', X.shape[1] / SR)
