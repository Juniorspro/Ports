#!/usr/bin/env python3
"""Los sonidos del capítulo 4, sintetizados (sin grabaciones ni IA): el Moldeador (el zap al agarrar, el zumbido del haz,
soltar, lanzar, el campanazo cristalino de congelar), los botones, las puertas, el tubo-ascensor, los golpes de los
objetos, los fulgores, los recuerdos, el Olvido y el final. Salen como los demás: 8 bits μ-law, mono, 11025 Hz
(activos/sonidos/<nombre>.u8). Los lazos (*_lazo) son periódicos: el final empalma con el principio.
uso: sonidos4.py <carpeta_activos>"""
import sys, os
import numpy as np

HZ = 11025
act = sys.argv[1] if len(sys.argv) > 1 else "activos"
rnd = np.random.default_rng(4)

def t_(d): return np.arange(int(d * HZ)) / HZ
def env(n, a=0.005, r=None, curva=3.0):
    """ataque lineal y caída exponencial (r: la parte que cae; None = todo)"""
    x = np.ones(n); na = max(1, int(a * HZ)); x[:na] = np.linspace(0, 1, na)
    k = np.linspace(0, 1, n - na); x[na:] = np.exp(-curva * k) if r is None else x[na:]
    return x
def barrido(f0, f1, d, forma="sin"):
    t = t_(d); f = f0 * (f1 / f0) ** (t / d); fase = 2 * np.pi * np.cumsum(f) / HZ
    return np.sin(fase) if forma == "sin" else np.sign(np.sin(fase)) * 0.6 + 0.4 * np.sin(fase)
def ruido(d): return rnd.uniform(-1, 1, int(d * HZ))
def filtro(x, fc, alto=False):
    """un paso bajo (o alto) de un polo, suficiente para dar color"""
    a = np.exp(-2 * np.pi * fc / HZ); y = np.zeros_like(x); p = 0.0
    for i, v in enumerate(x): p = (1 - a) * v + a * p; y[i] = p
    return x - y if alto else y
def campana(fs, d, decae=4.0):
    t = t_(d); return sum(np.sin(2 * np.pi * f * t) * np.exp(-decae * t * (1 + i * 0.6)) / (1 + i) for i, f in enumerate(fs))
def mezcla(*partes):
    n = max(len(p) for p in partes); y = np.zeros(n)
    for p in partes: y[:len(p)] += p
    return y
def guardar(n, x, pico=0.85):
    x = np.asarray(x, np.float64); m = np.max(np.abs(x)) or 1.0; x = np.tanh(x / m * 1.4) / np.tanh(1.4) * pico
    c = 128 + 127 * np.sign(x) * np.log1p(255 * np.abs(x)) / np.log(256)
    open(os.path.join(act, "sonidos", n + ".u8"), "wb").write(np.clip(np.round(c), 0, 255).astype(np.uint8).tobytes())
    print(f"{n}: {len(x) / HZ:.2f} s")

d = 0.35; n = int(d * HZ)
guardar("moldear", mezcla(barrido(260, 1300, d, "cuadrada") * env(n, 0.003) * 0.5, filtro(ruido(d), 3000, True) * env(n, 0.001, curva=9) * 0.5, barrido(1800, 3600, d) * env(n, 0.01, curva=6) * 0.25))
d = 0.22; n = int(d * HZ)
guardar("moldear_vacio", mezcla(barrido(700, 180, d, "cuadrada") * env(n, 0.002, curva=7) * 0.6, filtro(ruido(d), 1500) * env(n, 0.001, curva=12) * 0.5), 0.6)
d = 0.28; n = int(d * HZ)
guardar("soltar", mezcla(barrido(950, 240, d) * env(n, 0.004, curva=5) * 0.7, filtro(ruido(d), 2000, True) * env(n, 0.001, curva=14) * 0.3), 0.65)
d = 0.9; n = int(d * HZ)
guardar("congelar", mezcla(campana([1760, 2637, 3520, 4186], d, 5.0) * 0.8, filtro(ruido(0.05), 5000, True) * 0.6, barrido(3000, 5200, 0.25) * env(int(0.25 * HZ), 0.002, curva=8) * 0.2))
d = 0.45; n = int(d * HZ)
guardar("descongelar", mezcla(filtro(ruido(d), 4000, True) * env(n, 0.002, curva=6) * 0.7, campana([2637, 1975], d, 7.0) * 0.4))
d = 0.4; n = int(d * HZ)
whoosh = filtro(ruido(d), 900) * np.sin(np.linspace(0, np.pi, n)) ** 2
guardar("lanzar", mezcla(whoosh * 1.2, np.sin(2 * np.pi * 70 * t_(0.12)) * env(int(0.12 * HZ), 0.002, curva=8) * 0.8, barrido(400, 1400, d) * env(n, 0.002, curva=6) * 0.3))
# (el zumbido del haz: 2 s periódicos —todas las frecuencias son múltiplos de 0,5 Hz—)
t = t_(2.0)
hum = (np.sin(2 * np.pi * 110 * t) * 0.5 + np.sin(2 * np.pi * 220.5 * t) * 0.3 + np.sin(2 * np.pi * 331 * t) * 0.12) * (0.8 + 0.2 * np.sin(2 * np.pi * 6 * t))
cr = np.resize(filtro(ruido(0.5), 4000, True), len(t)) * 0.08
guardar("moldear_lazo", hum + cr, 0.6)
d = 0.8; n = int(d * HZ)
guardar("dispensador", mezcla(barrido(130, 55, 0.4) * env(int(0.4 * HZ), 0.002, curva=4) * 0.9, filtro(ruido(d), 2500, True) * env(n, 0.05, curva=5) * 0.35, filtro(ruido(0.03), 3000) * 0.8))
d = 0.32; n = int(d * HZ)
clunk = mezcla(np.sin(2 * np.pi * 95 * t_(0.12)) * env(int(0.12 * HZ), 0.001, curva=10), filtro(ruido(0.04), 1800) * 0.7)
beep = lambda a, b: mezcla(np.sin(2 * np.pi * a * t_(0.1)) * 0.4, np.zeros(int(0.1 * HZ)), )
guardar("boton_on", mezcla(clunk, np.concatenate([np.zeros(int(0.06 * HZ)), np.sin(2 * np.pi * 660 * t_(0.09)) * 0.35, np.sin(2 * np.pi * 990 * t_(0.12)) * 0.35 * env(int(0.12 * HZ), 0.002)])))
guardar("boton_off", mezcla(clunk, np.concatenate([np.zeros(int(0.06 * HZ)), np.sin(2 * np.pi * 880 * t_(0.09)) * 0.3, np.sin(2 * np.pi * 520 * t_(0.12)) * 0.3 * env(int(0.12 * HZ), 0.002)])))
d = 0.9; n = int(d * HZ)
guardar("puerta_corre", mezcla(filtro(ruido(d), 1200) * np.sin(np.linspace(0, np.pi, n)) * 0.9, barrido(380, 460, d) * np.sin(np.linspace(0, np.pi, n)) * 0.2, clunk * 0.6), 0.7)
d = 2.8; n = int(d * HZ)
guardar("tubo_baja", mezcla(barrido(160, 90, d) * 0.4 * np.minimum(1, np.linspace(0, 6, n)), filtro(ruido(d), 300) * 0.8 * np.minimum(1, np.linspace(0, 4, n)), clunk))
d = 0.9
guardar("tubo_llega", mezcla(campana([880], d, 3.0) * 0.6, np.concatenate([np.zeros(int(0.18 * HZ)), campana([1320], d - 0.18, 3.0) * 0.6])))
d = 0.25; n = int(d * HZ)
guardar("golpe_caja", mezcla(np.sin(2 * np.pi * 85 * t_(d)) * env(n, 0.001, curva=12), filtro(ruido(0.05), 1500) * 0.7, np.sin(2 * np.pi * 210 * t_(d)) * env(n, 0.001, curva=18) * 0.4))
# (el fulgor: un acorde cálido que respira, con destellos; 3 s periódicos)
t = t_(3.0)
pad = sum(np.sin(2 * np.pi * f * t) * a for f, a in [(220, 0.4), (330, 0.3), (277.5, 0.25), (440, 0.15), (554.5, 0.1)]) * (0.75 + 0.25 * np.sin(2 * np.pi * t / 3.0))
chis = np.zeros(len(t))
for k in range(9):
    p = int(rnd.uniform(0, len(t) - 2000)); f = rnd.choice([1760, 2217, 2637, 3322]); chis[p:p + 2000] += np.sin(2 * np.pi * f * t_(2000 / HZ)) * np.exp(-np.linspace(0, 6, 2000)) * 0.15
guardar("fulgor_lazo", pad + chis, 0.5)
d = 1.4
arp = np.concatenate([campana([f], 0.16, 6.0) for f in (523, 659, 784, 1047, 1319, 1568)])
guardar("fulgor_toma", mezcla(arp * 0.6, np.concatenate([np.zeros(int(0.9 * HZ)), campana([2093, 3136], 1.2, 2.5) * 0.5]), filtro(ruido(d), 5000, True) * env(int(d * HZ), 0.3, curva=3) * 0.15))
d = 2.0; n = int(d * HZ)
swell = (filtro(ruido(d), 1500) * 0.5 + sum(np.sin(2 * np.pi * f * t_(d)) for f in (196, 247, 294)) * 0.25) * np.linspace(0, 1, n) ** 2.5
guardar("recuerdo_entra", mezcla(swell, np.concatenate([np.zeros(n - 2000), campana([1568, 2349], 2000 / HZ, 1.0) * 0.6])))
d = 1.5; n = int(d * HZ)
guardar("recuerdo_sale", mezcla(barrido(880, 110, d) * env(n, 0.01, curva=2) * 0.5, filtro(ruido(d), 800) * np.exp(-np.linspace(0, 3, n)) * 0.5))
d = 1.2; n = int(d * HZ)
guardar("caida_vacio", mezcla(filtro(ruido(d), 700) * np.sin(np.linspace(0, np.pi, n)) * 0.9, barrido(600, 70, d) * env(n, 0.05, curva=2) * 0.4))
guardar("aterriza", mezcla(np.sin(2 * np.pi * 70 * t_(0.2)) * env(int(0.2 * HZ), 0.001, curva=10) * 0.8, filtro(ruido(0.08), 900) * 0.6), 0.6)
guardar("salto", filtro(ruido(0.16), 1400) * np.sin(np.linspace(0, np.pi, int(0.16 * HZ))) * 0.8, 0.45)
d = 0.55; n = int(d * HZ)
guardar("crear", mezcla(np.sin(2 * np.pi * 160 * t_(0.1)) * env(int(0.1 * HZ), 0.001, curva=8), barrido(600, 2400, d) * env(n, 0.003, curva=5) * 0.4, campana([2637, 3520], d, 6.0) * 0.4))
d = 0.5; n = int(d * HZ)
crush = np.round(filtro(ruido(d), 3000) * 4) / 4
guardar("borrar", mezcla(crush * env(n, 0.002, curva=4) * 0.7, barrido(1400, 120, d, "cuadrada") * env(n, 0.003, curva=4) * 0.35))
# (el Olvido: un zumbido grave que bate y un ruido sucio; 3 s periódicos)
t = t_(3.0)
dron = np.sin(2 * np.pi * 41 * t) * 0.6 + np.sin(2 * np.pi * 41.333 * 3 * t) * 0.25 + np.sin(2 * np.pi * 55 * t) * 0.35
sucio = np.resize(filtro(ruido(1.0), 400), len(t)) * 0.6
guardar("olvido_lazo", np.tanh((dron + sucio) * 1.8), 0.7)
d = 2.6; n = int(d * HZ)
guardar("olvido_ruge", np.tanh(mezcla(barrido(90, 30, d) * 0.9, filtro(ruido(d), 500) * 1.2, barrido(220, 60, d, "cuadrada") * 0.3) * env(n, 0.05, curva=1.5) * 2.2))
d = 0.6; n = int(d * HZ)
guardar("baldosa_cae", mezcla(campana([2800, 3900, 5100], 0.3, 10.0) * 0.5, filtro(ruido(0.06), 4000, True) * 0.7, filtro(ruido(d), 600) * np.sin(np.linspace(0, np.pi, n)) * 0.4), 0.6)
d = 3.0; n = int(d * HZ)
coro = sum(np.sin(2 * np.pi * f * t_(d) + 0.3 * np.sin(2 * np.pi * 5 * t_(d))) for f in (262, 330, 392, 523, 659)) * 0.2 * np.linspace(0, 1, n) ** 1.5
guardar("portal_fin", mezcla(coro, filtro(ruido(d), 3000, True) * np.linspace(0, 1, n) ** 3 * 0.4, campana([1047, 1568, 2093], d, 0.8) * 0.3))
d = 0.7; n = int(d * HZ)
guardar("jaula_cierra", mezcla(np.sin(2 * np.pi * 60 * t_(0.3)) * env(int(0.3 * HZ), 0.001, curva=7), campana([1900, 2700, 3600], d, 4.0) * 0.5, filtro(ruido(0.06), 2500) * 0.8))
# ---- el capítulo 5: soldar, el crayón, el golpe contra el papel y la goma gigante ----
d = 0.5; n = int(d * HZ)
guardar("unir", mezcla(filtro(ruido(0.3), 3000, True) * env(int(0.3 * HZ), 0.002, curva=4) * 0.6, campana([1320, 1760], d, 6.0) * 0.5, np.sin(2 * np.pi * 120 * t_(0.12)) * env(int(0.12 * HZ), 0.001, curva=9) * 0.7))
d = 1.4
guardar("crayon", mezcla(np.concatenate([campana([f], 0.14, 7.0) for f in (659, 784, 988, 1319, 1568)]) * 0.6, np.concatenate([np.zeros(int(0.7 * HZ)), campana([1976, 2637, 3136], 0.9, 2.5) * 0.5]), filtro(ruido(0.4), 2500, True) * env(int(0.4 * HZ), 0.01, curva=5) * 0.3))
d = 0.8; n = int(d * HZ)
guardar("papel_cae", mezcla(np.sin(2 * np.pi * 55 * t_(0.35)) * env(int(0.35 * HZ), 0.002, curva=6) * 0.9, filtro(ruido(d), 2500, True) * env(n, 0.002, curva=5) * 0.7, filtro(ruido(d), 600) * env(n, 0.01, curva=3) * 0.5))
t = t_(2.0)
goma = filtro(np.resize(ruido(0.5), len(t)), 300) * 1.2 + np.sin(2 * np.pi * 47 * t) * 0.4 + np.sin(2 * np.pi * 94.5 * t) * 0.15
guardar("goma_lazo", goma, 0.7)
