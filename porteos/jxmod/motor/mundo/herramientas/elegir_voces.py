#!/usr/bin/env python3
"""Elegir las voces de la charla para que cada personaje suene siempre igual. La voz de Rezona Lab (seed-audio) sale
distinta en cada pedido (a veces de hombre, a veces de mujer, aunque se le pida una con nombre), así que de cada línea se
piden varias tomas y acá se elige, por idioma, la que más se parece a la voz del personaje:
  - de cada toma: el tono (YIN, sin errores de octava) y el timbre (el espectro promedio en 24 bandas mel, normalizado)
  - la voz de referencia de cada personaje: entre todas sus tomas del idioma en su rango de tono (Tom: un muchacho,
    85-150 Hz; Dippy: más aguda, 165-320 Hz; la narración: grave y calma), la que más se parece a las demás (la mediana)
  - para cada línea: la toma más cercana a esa referencia (timbre + tono)
uso: elegir_voces.py <guion3.json> <carpeta_salida> <carpeta_wav> [<carpeta_wav> ...]   (toma: voz_<idi>_<nn>[_tK].wav)"""
import sys, os, json, glob, shutil, wave
import numpy as np
guion = json.load(open(sys.argv[1])); dest = sys.argv[2]; carpetas = sys.argv[3:]; os.makedirs(dest, exist_ok=True)
RANGO = {"tom": (85, 150), "dippy": (165, 320), "narra": (85, 150)}

def leer(p):
    w = wave.open(p); sr = w.getframerate(); ch = w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32).reshape(-1, ch).mean(1) / 32768
    n = int(len(x) * 16000 / sr); x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    return x / max(np.abs(x).max(), 1e-4) * 0.9

def yin(x, sr=16000, fmin=70, fmax=420, th=0.15):
    W = 800; f0 = []
    for i in range(0, len(x) - 2 * W, 400):
        s = x[i:i + 2 * W]
        if np.sqrt((s[:W] ** 2).mean()) < 0.03: continue
        tmax = int(sr / fmin); d = np.array([np.sum((s[:W] - s[t:t + W]) ** 2) for t in range(1, tmax)])
        c = d * np.arange(1, tmax) / np.maximum(np.cumsum(d), 1e-9); lo = int(sr / fmax)
        k = np.where(c[lo:] < th)[0]
        if not len(k): continue
        t = lo + k[0]
        while t + 1 < len(c) and c[t + 1] < c[t]: t += 1
        f0.append(sr / (t + 1))
    return float(np.median(f0)) if f0 else 0.0

def timbre(x):
    F = 512; v = [x[i:i + F] * np.hanning(F) for i in range(0, len(x) - F, 256) if np.sqrt((x[i:i + F] ** 2).mean()) > 0.03]
    if not v: return np.zeros(24)
    S = np.mean([np.abs(np.fft.rfft(q)) ** 2 for q in v], axis=0); f = np.linspace(0, 8000, len(S))
    mel = lambda h: 2595 * np.log10(1 + h / 700); e = np.interp(np.linspace(mel(80), mel(7000), 26), mel(f), f)
    b = np.log(np.array([S[(f >= e[i]) & (f < e[i + 2])].mean() for i in range(24)]) + 1e-9); return (b - b.mean()) / b.std()

tomas = {}
for c in carpetas:
    for p in glob.glob(os.path.join(c, "voz_*.wav")):
        n = os.path.basename(p)[:-4]; base = n.split("_t")[0] if "_t" in n else n
        tomas.setdefault(base, []).append(p)
for idi in ("es", "en", "pt"):
    for q in ("tom", "dippy", "narra"):
        lineas = [i for i, g in enumerate(guion) if g and g[0] == q]
        med = {}
        for i in lineas:
            for p in tomas.get(f"voz_{idi}_{i:02d}", []): x = leer(p); med[p] = (yin(x), timbre(x))
        if not med: continue
        lo, hi = RANGO[q]; en_rango = [p for p, (f, _) in med.items() if lo <= f <= hi] or list(med)
        ref = min(en_rango, key=lambda p: sum(np.linalg.norm(med[p][1] - med[o][1]) for o in en_rango))
        fr, tr = med[ref]
        for i in lineas:
            cand = tomas.get(f"voz_{idi}_{i:02d}", [])
            if not cand: continue
            pena = lambda p: np.linalg.norm(med[p][1] - tr) + 2.5 * abs(np.log2(max(med[p][0], 1) / max(fr, 1))) + (0 if lo <= med[p][0] <= hi else 3)
            mejor = min(cand, key=pena)
            shutil.copy(mejor, os.path.join(dest, f"voz_{idi}_{i:02d}.wav"))
            print(f"{idi} {q:5} {i:02d}: {os.path.basename(mejor):18} tono {med[mejor][0]:5.0f} Hz  dif {pena(mejor):.2f}  ({len(cand)} tomas)")
