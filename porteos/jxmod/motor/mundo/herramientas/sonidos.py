#!/usr/bin/env python3
"""Los sonidos del Domo Aero con el tono retro: de los WAV generados en Rezona Lab (voces con seed-audio-1.0 y efectos
con noiz) a activos/sonidos/<nombre>.u8 (8 bits sin signo, mono, 11025 Hz: lo que mezcla src/audio.rs).
  - voces (voz_<idioma>_<línea>): sin los silencios de las puntas y con el volumen parejo; cada personaje con su color:
      Tom: el tono llevado a ~110 Hz (la voz de cada idioma sale distinta: así suena siempre el mismo), formantes iguales
      Dippy: más agudo (~240 Hz) y robótico: modulación en anillo, un flanger chico y un poco de bitcrush
      narración: eco suave, como un recuerdo
  - todo: banda de radio vieja (180 Hz a 4,2 kHz), 11025 Hz y 8 bits (con un tramado chiquito): el tono retro
  - los lazos (ambientes, el zumbido de Dippy): el final se funde con el principio, sin corte
uso: sonidos.py <carpeta_wav> <guion3.json> <carpeta_activos>"""
import sys, os, json, glob, subprocess, wave, tempfile
import numpy as np

crudo, guion_p, act = sys.argv[1:4]
salida = os.path.join(act, "sonidos"); os.makedirs(salida, exist_ok=True)
guion = json.load(open(guion_p))
SR = 11025
LAZOS = {"amb_afuera", "amb_adentro", "dippy_flota"}
# volumen final (pico) de cada tipo: la interfaz suave, los ambientes bajos
PICO = {"ui_": 0.55, "amb_": 0.5, "obj_": 0.6, "paso_": 0.45, "dippy_flota": 0.4}

def leer(p):
    w = wave.open(p); sr, ch, sw, n = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
    x = np.frombuffer(w.readframes(n), {1: np.uint8, 2: np.int16, 4: np.int32}[sw]).astype(np.float32)
    if sw == 1: x = (x - 128) / 128
    else: x /= float(2 ** (8 * sw - 1))
    return x.reshape(-1, ch).mean(1), sr

def ffmpeg(x, sr, filtro, sr_out):
    with tempfile.TemporaryDirectory() as d:
        a, b = f"{d}/a.wav", f"{d}/b.wav"
        w = wave.open(a, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", a, "-af", filtro, "-ar", str(sr_out), "-ac", "1", b], check=True)
        return leer(b)[0]

def tono(x, sr):
    """el tono medio de una voz (Hz), por autocorrelación en los tramos con voz"""
    f0 = []
    for i in range(0, len(x) - 2048, 1024):
        s = x[i:i + 2048]
        if np.sqrt((s ** 2).mean()) < 0.04: continue
        c = np.correlate(s, s, "full")[2047:]; lo, hi = int(sr / 400), int(sr / 70); k = lo + np.argmax(c[lo:hi])
        if c[k] > 0.3 * c[0]: f0.append(sr / k)
    return float(np.median(f0)) if f0 else 140.0

def recortar(x, umbral=0.02, margen=0.06):
    e = np.abs(x); i = np.where(e > umbral * e.max())[0]
    if not len(i): return x
    m = int(margen * SR); return x[max(i[0] - m, 0):min(i[-1] + m, len(x))]

def a_u8(x, pico):
    x = x / max(np.abs(x).max(), 1e-4) * pico
    x = x + (np.random.default_rng(1).random(len(x)) - 0.5) / 255          # (tramado chiquito: sin zumbido de 8 bits)
    return np.clip(np.round(x * 127 + 128), 0, 255).astype(np.uint8)

quien = {}
for i, g in enumerate(guion):
    if g:
        for idi in ("es", "en", "pt"): quien[f"voz_{idi}_{i:02d}"] = g[0]

for p in sorted(glob.glob(os.path.join(crudo, "*.wav"))):
    n = os.path.splitext(os.path.basename(p))[0]
    if n.startswith("prueba"): continue
    x, sr = leer(p)
    radio = "highpass=f=180,lowpass=f=4200"
    if n in quien:
        f0 = tono(x, sr); q = quien[n]
        x = x / max(np.abs(x).max(), 1e-4) * 0.9                             # (primero el volumen parejo)
        if q == "tom":
            # (si la voz de base salió aguda, se bajan también los formantes: así suena a un muchacho)
            r = float(np.clip(110.0 / f0, 0.6, 1.5)); fm = ":formant=preserved" if f0 < 160 else ""
            y = ffmpeg(x, sr, f"rubberband=pitch={r:.4f}{fm},{radio}", SR)
        elif q == "dippy":
            r = float(np.clip(240.0 / f0, 1.2, 3.0))
            y = ffmpeg(x, sr, f"rubberband=pitch={r:.4f},flanger=delay=2:depth=2:speed=0.6,{radio}", SR)
            y = y / max(np.abs(y).max(), 1e-4) * 0.9; t = np.arange(len(y)) / SR
            y = y * (0.62 + 0.38 * np.sin(2 * np.pi * 55 * t))                  # (modulación en anillo: robot)
            y = np.round(y * 40) / 40                                          # (un poco de bitcrush, ya con el volumen arriba)
        else:
            r = float(np.clip(125.0 / f0, 0.7, 1.4))
            y = ffmpeg(x, sr, f"rubberband=pitch={r:.4f}:formant=preserved,aecho=0.8:0.5:90|180:0.25|0.12,{radio}", SR)
        y = recortar(y); pico = 0.92
    else:
        y = ffmpeg(x, sr, "highpass=f=60,lowpass=f=5000", SR)
        if n not in LAZOS: y = recortar(y, 0.01, 0.03)
        pico = next((v for k, v in PICO.items() if n.startswith(k)), 0.8)
        if n in LAZOS:
            # el final se funde con el principio (1 s): al volver a empezar no hay corte
            f = min(SR, len(y) // 3); ini, fin = y[:f].copy(), y[-f:]
            k = np.linspace(0, 1, f); y = y[f:].copy(); y[-f:] = fin * (1 - k) + ini * k
    a_u8(y, pico).tofile(os.path.join(salida, f"{n}.u8"))
    print(f"{n}: {len(y) / SR:.2f} s" + (f" ({quien[n]}, tono {tono(x, sr):.0f} Hz)" if n in quien else ""))
