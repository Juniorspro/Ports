"""Audio de los tres videos: música estirada para que el golpe caiga en el corte, voces niveladas, efectos por evento."""
import sys, json, subprocess, re, numpy as np, soundfile as sf
from pathlib import Path
from scipy.signal import butter, sosfilt, resample_poly
sys.path.insert(0, '/home/user/Ports/videos/voice_room/audio')
import comun as K
from comun import SR, filtra, est, t_, pasada, brillo, tension, carta, norma, corta
B = Path('/tmp/claude-0/s/229433349297/scratchpad/premios'); MEM = B.parent / 'pool/memes'; rng = np.random.default_rng(3)
def lee(p):
    p = Path(p); w = B / 'au/w' / (p.stem + '_44.wav'); w.parent.mkdir(exist_ok=True)
    if not w.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(p), '-ac', '2', '-ar', str(SR), str(w)], check=True)
    return sf.read(w)[0]
F = lambda n: lee(B / f'mat/f/{n}.mp3')
def pitch(z, r): return resample_poly(z, 1000, int(1000 * r), axis=0)       # r>1: más agudo y corto
ruido = lambda n: rng.standard_normal(n)
sen = lambda f, t: np.sin(2 * np.pi * (np.cumsum(f) / SR if np.ndim(f) else f * t))
def capa(*zs): n = max(len(z) for z in zs); o = np.zeros((n, 2)); [o.__setitem__(slice(0, len(z)), o[:len(z)] + z) for z in zs]; return o
def tras(z, s): return np.concatenate([np.zeros((int(s * SR), 2)), z])
def cuarto(z, d=.5, g=.25):                                                    # sala chica: cola de ruido
    n = int(d * SR); h = np.stack([ruido(n), ruido(n)], 1) * np.exp(-np.arange(n) / SR * 7 / d)[:, None]; h = filtra(h, 'lowpass', 6000); h /= np.sqrt((h ** 2).sum(0)); from scipy.signal import fftconvolve
    w = np.stack([fftconvolve(z[:, i], h[:, i]) for i in (0, 1)], 1); w[:len(z)] = w[:len(z)] * g + z; w[len(z):] *= g; return w
def nota(f, d=.6): t = t_(d); return est((sen(f, t) + .5 * sen(f * 3.93, t) * np.exp(-t * 18) + .22 * sen(f * 2, t)) * np.exp(-t * 7) * np.minimum(1, t * 400))
def boing(): t = t_(.5); f = 180 + 260 * np.exp(-t * 5) * (1 + .35 * np.sin(2 * np.pi * 13 * t)); return est(np.tanh(1.8 * sen(f, t)) * np.exp(-t * 6))
def coro(d=1.7):
    t = t_(d); o = 0
    for i, f in enumerate((261.6, 329.6, 392, 523.3, 659.3)):
        for q in (-.4, .3, .9): v = f * (1 + .004 * q + .004 * np.sin(2 * np.pi * (5.1 + q) * t + i)); o = o + sum(sen(v * k, t) / k ** 1.3 * (1.6 if 600 < f * k < 1200 else .8) for k in (1, 2, 3, 4))
    return cuarto(est(filtra(o, 'lowpass', 3600) * np.minimum(1, t * 5) * np.minimum(1, (d - t) * 4)), .9, .5)
def redoble(d=2.62):
    n = int(d * SR); o = np.zeros(n); x = 0.; g = t_(.09); r = 0
    while x < d - .05:
        i = int(x * SR); a = (.35 + .65 * (x / d) ** 1.4) * (.85 + .3 * rng.random()); z = a * (filtra(ruido(len(g)), 'highpass', 1500) * np.exp(-g * 55) + .8 * np.sin(2 * np.pi * 195 * g) * np.exp(-g * 60)); o[i:i + len(z)] += z[:n - i]; x += .034 + .004 * rng.random(); r += 1
    return cuarto(est(o), .4, .3)
def crunch(): d = .2 + .05 * rng.random(); t = t_(d); y = np.zeros(len(t)); [y.__setitem__(slice(i, i + 300), y[i:i + 300] + rng.uniform(.3, 1) * (ruido(300) * np.exp(-np.arange(300) / 60))[:len(y) - i]) for i in rng.integers(0, len(t) - 10, 26)]; return est(filtra(y, 'bandpass', (900, 9500)) * np.sin(np.pi * np.minimum(1, t / d + .15)) + .5 * filtra(ruido(len(t)), 'bandpass', (200, 700)) * np.exp(-t * 25))
def rasguido(): t = t_(.42); f = 900 * np.abs(np.sin(2 * np.pi * 3.1 * t + .4)) ** 1.2 + 120; return est((np.tanh(3 * sen(f, t)) * .5 + filtra(ruido(len(t)), 'bandpass', (700, 6000)) * np.abs(np.sin(2 * np.pi * 3.1 * t + .4))) * np.minimum(1, (.42 - t) * 14))
def trago(): t = t_(.34); f = 320 * np.exp(-t * 7) + 110 + 260 * np.exp(-((t - .2) / .035) ** 2); return est(np.tanh(2 * sen(f, t)) * (np.exp(-((t - .06) / .05) ** 2) + .9 * np.exp(-((t - .21) / .05) ** 2)))
def grillo(d=1.0):
    t = t_(d); e = sum(np.clip(np.sin(2 * np.pi * 31 * (t - a)), 0, 1) * (t > a) * (t < a + .16) for a in (0., .24, .6, .84)); return est(sen(4350, t) * e + .4 * sen(4700, t) * e, .35)
def eructo(d=.85):
    t = t_(d); f = 88 * (1 + .28 * np.sin(2 * np.pi * 1.3 * t + 2)) * (1 + .09 * filtra(ruido(len(t)), 'lowpass', 60) / .05 * .2); p = np.cumsum(f) / SR % 1; y = (np.exp(-p * 9) - .11) * (1 + .5 * filtra(ruido(len(t)), 'lowpass', 90) * 9); y = filtra(y, 'bandpass', (160, 780)) + .6 * filtra(y, 'bandpass', (900, 1500)); return cuarto(est(np.tanh(3 * y) * np.minimum(1, t * 25) * np.minimum(1, (d - t) * 6)), .5, .3)
def confeti():
    t = t_(1.1); y = ruido(len(t)) * np.exp(-t * 55) * 1.3 + .8 * sen(140 * (1 + 2 * np.exp(-t * 60)), t) * np.exp(-t * 22); p = np.zeros(len(t))
    for i in rng.integers(int(.06 * SR), int(.95 * SR), 70): z = np.exp(-np.arange(500) / 70) * np.sin(2 * np.pi * rng.uniform(3000, 8000) * np.arange(500) / SR); p[i:i + 500] += rng.uniform(.03, .16) * z[:len(p) - i]
    return est(y + p)
def tecla(): z = t_(.05); f = rng.uniform(1500, 2100); return est(filtra(ruido(len(z)), 'bandpass', (1200, 7000)) * np.exp(-z * 190) + .5 * sen(f, z) * np.exp(-z * 160) + .6 * sen(210., z) * np.exp(-z * 90), rng.uniform(-.25, .25))
def clic(): t = t_(.16); return est(filtra(ruido(len(t)), 'bandpass', (900, 8000)) * np.exp(-t * 260) + sen(170 * (1 + 1.5 * np.exp(-t * 90)), t) * np.exp(-t * 34) + .5 * np.exp(-np.maximum(0, t - .06) * 300) * (t > .06) * filtra(ruido(len(t)), 'highpass', 2500))
def corneta(): return corta(lee(MEM / 'corneta.mp3'), 0, .42, .003, .08)
def snif(): t = t_(.28); return est(filtra(ruido(len(t)), 'bandpass', (1400, 5200)) * (t / .28) ** 1.4 * np.minimum(1, (.28 - t) * 40))
def metal(): t = t_(.9); return cuarto(est(sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * (6 + 2.2 * i)) / (1 + .4 * i) for i, f in enumerate((523, 811, 1289, 1873, 2660, 3911))) + ruido(len(t)) * np.exp(-t * 300)), .4, .25)
def bajo(): t = t_(1.); return est(np.tanh(2.6 * sen(46 + 60 * np.exp(-t * 9), t)) * np.exp(-t * 3.2))
def division(): return capa(pitch(F('pop'), .8), tras(pitch(F('pop'), 1.25), .06), tras(pitch(F('pop'), 1.6), .12), pasada(.25, 700, 4000) * .5)
def toc(): t = t_(.12); f = rng.uniform(620, 760); return est((sen(f, t) + .5 * sen(f * 2.6, t)) * np.exp(-t * 48) + .3 * ruido(len(t)) * np.exp(-t * 400))
def nieve(): t = t_(.4); return est(filtra(ruido(len(t)), 'bandpass', (500, 5000)) * np.exp(-t * 16) + .9 * sen(120 * (1 + np.exp(-t * 50)), t) * np.exp(-t * 20))
def nave(): t = t_(.45); return est(np.tanh(2 * sen(1500 * np.exp(-t * 7) + 180, t)) * np.exp(-t * 7) + .3 * pasada(.45, 300, 3000)[:len(t), 0])
def burbuja(): return capa(*[tras(est(sen(f * (1 + 1.1 * t_(.12) / .12), t_(.12)) * np.sin(np.pi * t_(.12) / .12)), a) for f, a in ((420, 0), (560, .07), (700, .13), (520, .21), (860, .27))])
def fuego(): t = t_(.6); return est(filtra(ruido(len(t)), 'bandpass', (120, 2600)) * np.minimum(1, t * 14) * np.exp(-t * 5) * (1 + .5 * filtra(ruido(len(t)), 'lowpass', 40) * 12) + .5 * sen(60 + 60 * np.exp(-t * 10), t) * np.exp(-t * 7))
def rebote(): t = t_(.22); return est(np.tanh(1.8 * sen(95 * (1 + 1.6 * np.exp(-t * 55)), t)) * np.exp(-t * 20) + .3 * ruido(len(t)) * np.exp(-t * 200))
def espada(): t = t_(.7); return capa(pasada(.2, 1500, 8000), tras(est(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (7 + i)) for i, f in enumerate((2310, 3470, 5190, 6900))) / 3 + ruido(len(t)) * np.exp(-t * 200)), .10))
def energia(): t = t_(.5); return capa(tension(.45, 180, 1400) * .8, brillo(.6) * .7, pasada(.5, 400, 7000))
def juntar(): z = capa(*[tras(nota(f, .3) * .4, i * .05) for i, f in enumerate((523, 622, 698, 784, 932, 1046, 1245, 1397, 1568, 1865))]); return capa(z, pasada(.6, 300, 5000) * .8)
def salto(): t = t_(.22); return est(np.tanh(1.3 * sen(260 + 520 * (t / .22) ** .7, t)) * np.sin(np.pi * t / .22) ** .6)
def romper():
    o = capa(F('heavy') * .7); 
    for i in range(26): o = capa(o, tras(toc() * rng.uniform(.12, .5), .02 + .55 * rng.random() ** 1.4))
    return capa(o, est(ruido(int(.25 * SR)) * np.exp(-t_(.25) * 30)) * .5)
def error(): t = t_(.24); return est(np.tanh(2.2 * (sen(208., t) + sen(196., t))) * (np.abs(t - .11) > .015) * np.minimum(1, (.24 - t) * 40))
def rebobina(): z = romper()[::-1]; z = z[-int(.55 * SR):]; return capa(z * .8, tension(.42, 200, 900) * .4)
def arreglo(): return capa(nota(1046.5, .5), tras(nota(1568, .8), .09), brillo(.5) * .4)
def ola(): return capa(F('boom'), pasada(.8, 200, 6000, (0, 0)), tras(brillo(1.1) * .6, .05))
def espacio(): t = t_(1.9); return capa(F('boom') * .6, cuarto(est(filtra(ruido(len(t)), 'bandpass', (90, 900)) * np.sin(np.pi * t / 1.9) ** 2), .8, .4) * .5)
def foco(): t = t_(.5); return cuarto(capa(est(sen(82 * (1 + 2 * np.exp(-t * 80)), t) * np.exp(-t * 14) + ruido(len(t)) * np.exp(-t * 260) + .5 * filtra(ruido(len(t)), 'highpass', 3000) * np.exp(-np.maximum(0, t - .05) * 120) * (t > .05)), est(.06 * np.tanh(3 * sen(120., t)) * np.exp(-t * 4))), .8, .45)
FX = dict(boom=(lambda: F('boom'), -5), whoosh=(lambda: F('whoosh'), -11), swish=(lambda: pasada(.26), -13), snif=(snif, -13), pop=(lambda: pitch(F('pop'), rng.uniform(.9, 1.25)), -11), golpe=(lambda: capa(F('slam'), F('heavy')), -6), bajo=(bajo, -7), metal=(metal, -9), corneta=(corneta, -11), thud=(lambda: F('thud'), -8), confeti=(confeti, -9), tecla=(tecla, -14), division=(division, -10), hoja=(lambda: pitch(F('flip'), rng.uniform(.9, 1.2)), -12), brillo=(brillo, -14), toc=(toc, -13), boing=(boing, -12), coro=(coro, -13), redoble=(redoble, -10), crunch=(crunch, -8), rasguido=(rasguido, -9), trago=(trago, -8), grillo=(grillo, -19), eructo=(eructo, -6), heavy=(lambda: F('heavy'), -7), slam=(lambda: F('slam'), -5),
  nieve=(nieve, -8), nave=(nave, -13), burbuja=(burbuja, -12), fuego=(fuego, -9), rebote=(rebote, -9), espada=(espada, -13), carta=(lambda: carta(), -13), clic=(clic, -8), energia=(energia, -12), juntar=(juntar, -12), salto=(salto, -14), romper=(romper, -5), error=(error, -15), rebobina=(rebobina, -11), arreglo=(arreglo, -12), ola=(ola, -6), espacio=(espacio, -8), foco=(foco, -7))
PEN = [523.25, 622.25, 698.46, 783.99, 932.33, 1046.5, 1244.5, 1396.9]
for i in range(8): FX[f'nota{i}'] = ((lambda f: lambda: cuarto(nota(f), .5, .3))(PEN[i]), -13)

def estira(n, a, b, ratio, ini=None):                                          # ratio = duración nueva / vieja (rubberband conserva el tono)
    y = lee(B / f'mat/m/{n}.mp3') if (B / f'mat/m/{n}.mp3').exists() else sf.read(B / f'aud/{n}.wav')[0]; z = y[int(a * SR):int(b * SR)]
    if abs(ratio - 1) < 1e-4: return z
    import os; u = f'{os.getpid()}_{int(a * 1000)}'; p, q = B / f'au/w/_a{u}.wav', B / f'au/w/_b{u}.wav'; sf.write(p, z, SR); subprocess.run(['rubberband', '-q', '-3', '-t', f'{ratio:.6f}', str(p), str(q)], check=True, stderr=subprocess.DEVNULL); z = sf.read(q)[0]; p.unlink(); q.unlink(); return z
def voz(f, vel=1., nivel=-17.):
    p = B / f'voz/{f}.wav'; w = B / f'voz/r/{f}_{int(vel * 100)}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(p), '-af', ('' if vel == 1 else f'rubberband=tempo={vel}:formant=preserved,') + 'highpass=f=85,equalizer=f=3200:t=q:w=1:g=2.5,equalizer=f=250:t=q:w=1:g=-1.5,acompressor=threshold=-22dB:ratio=3:attack=6:release=90:makeup=1', '-ac', '1', '-ar', str(SR), str(w)], check=True)
    z = sf.read(w)[0]; h = int(.02 * SR); r = np.sqrt(np.convolve(z ** 2, np.ones(h) / h, 'same')); z = z * 10 ** (nivel / 20) / np.sqrt((z[r > r.max() * .12] ** 2).mean()); return np.tanh(z * 1.1) / 1.1
def arma(v, sal):
    J = json.load(open(B / f'ev{v}.json')); D = J['DUR']; N = int(round(D * SR)); mus, fx, vo, llave = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2)), np.zeros(N); C = json.load(open(B / 'au/guion.json'))[str(v)]
    def pon(b, z, t):
        i = int(round(t * SR)); z = z[-i:] if i < 0 else z; i = max(0, i); z = z[:max(0, N - i)]; b[i:i + len(z)] += z
    for m in C['musica']:                                                      # [pista, inicio en la pista, video desde, video hasta, razón, dB, entrada, salida]
        n, a, v0, v1, r, db, e, s = m; z = estira(n, a, a + (v1 - v0) / r + .05, r)[:int((v1 - v0 + min(s, .05)) * SR)] * 10 ** (db / 20); i, o = max(1, int(e * SR)), max(1, int(s * SR)); z = z.copy(); z[:i] *= np.linspace(0, 1, i)[:, None] ** .7; z[-o:] *= np.linspace(1, 0, o)[:, None]; pon(mus, z, v0)
    fin = 0
    for f, t, vel in C['voces']:
        z = voz(f, vel); d = len(z) / SR; print(f'   {f} {t:.2f}-{t + d:.2f}' + ('  <-- PISA' if t < fin - .02 else '')); fin = t + d; pon(vo, est(z), t); llave[int(max(0, t - .04) * SR):int((t + d) * SR)] = 1
    for t, n, g in J['EV']:
        if n not in FX: print('FALTA', n); continue
        f, db = FX[n]; z = norma(f(), db) * min(1.1, g); pon(fx, z, t + C.get('corre', {}).get(n, 0))
    a, r = np.exp(-1 / (.03 * 200)), np.exp(-1 / (.22 * 200)); k = llave[::SR // 200]; e = np.zeros(len(k)); x = 0.
    for i, q in enumerate(k): x = q + (x - q) * (a if q > x else r); e[i] = x
    e = np.interp(np.arange(N), np.arange(len(k)) * (SR // 200), e); m = mus * 10 ** ((C['vm'] - C['baja'] * e) / 20)[:, None] + fx * 10 ** ((C['vf'] - 3. * e) / 20)[:, None] + vo * 10 ** (C.get('vv', 0) / 20)
    p = str(sal) + '.cruda.wav'; sf.write(p, m * .5, SR, subtype='FLOAT')
    def mide(q): o = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', str(q), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary')[-1]; return float(re.search(r'I:\s+(-?[\d.]+)', o)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', o)[1]), float(re.search(r'LRA:\s+(-?[\d.]+)', o)[1])
    g = -14 - mide(p)[0]
    for _ in range(4):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', p, '-af', f'volume={g}dB,aresample=192000,alimiter=limit=0.82:attack=2:release=60:level=0,aresample=48000', '-c:a', 'pcm_s24le', str(sal)], check=True); L = mide(sal)
        if abs(L[0] + 14) < .25: break
        g += -14 - L[0]
    Path(p).unlink(); rms = lambda b: 20 * np.log10(np.sqrt((b[llave > .5] ** 2).mean()) + 1e-9); E = 10 ** ((C['vm'] - C['baja'] * e) / 20)[:, None]; print(sal, 'I/pico/LRA', L, 'ganancia', round(g, 1), 'voz vs música+fx al hablar', round(rms(vo * 10 ** (C.get('vv', 0) / 20)) - 10 * np.log10(10 ** (rms(mus * E) / 10) + 10 ** (rms(fx * 10 ** (C['vf'] / 20)) / 10)), 1), 'dB')
if __name__ == '__main__': arma(int(sys.argv[1]), sys.argv[2])
