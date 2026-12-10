#!/usr/bin/env python3
"""Mide el 'look' de imagenes (referencias de un video vs. nuestro render) para igualar un filtro con numeros:
saturacion, curva de luz (percentiles), tinte, nitidez, arrastre horizontal (bordes horizontales vs verticales),
resolucion efectiva (energia de detalle por escala) y grano. Todo a 360 px de ancho para comparar parejo.
uso: comparar_look.py ref1.png ref2.png ... -- nuestro1.png nuestro2.png ..."""
import sys, numpy as np
from PIL import Image

def medir(path):
    im = Image.open(path).convert('RGB'); w, h = im.size
    im = im.resize((360, max(1, int(h * 360 / w))), Image.BILINEAR)
    a = np.asarray(im).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(2), a.min(2); sat = np.where(mx > 1e-3, (mx - mn) / np.maximum(mx, 1e-3), 0)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    gx = np.abs(np.diff(lum, axis=1)).mean(); gy = np.abs(np.diff(lum, axis=0)).mean()
    # detalle por escala: cuanto se pierde al bajar a 1/2, 1/3 y 1/4 (si casi nada, la imagen ya era de esa resolucion)
    L = Image.fromarray((lum * 255).astype(np.uint8))
    def perdida(k):
        s = L.resize((360 // k, L.size[1] // k), Image.BILINEAR).resize(L.size, Image.BILINEAR)
        return float(np.abs(np.asarray(L, np.float32) - np.asarray(s, np.float32)).mean() / 255)
    # grano: residuo de alta frecuencia en zonas planas
    lap = np.abs(lum[1:-1, 1:-1] * 4 - lum[:-2, 1:-1] - lum[2:, 1:-1] - lum[1:-1, :-2] - lum[1:-1, 2:])
    plano = lap < np.percentile(lap, 40)
    return dict(sat=float(sat.mean()), l05=float(np.percentile(lum, 5)), l50=float(np.percentile(lum, 50)), l95=float(np.percentile(lum, 95)),
                rg=float((r - g).mean()), bg=float((b - g).mean()), nitidez=float(gx + gy), arrastre=float(gx / max(gy, 1e-6)),
                p2=perdida(2), p3=perdida(3), p4=perdida(4), grano=float(lap[plano].mean()))

def tabla(nombre, ps):
    ms = [medir(p) for p in ps]; k = ms[0].keys()
    prom = {x: float(np.mean([m[x] for m in ms])) for x in k}
    print(f"{nombre:8s} " + "  ".join(f"{x}={prom[x]:.3f}" for x in k)); return prom

a = sys.argv[1:]; i = a.index('--') if '--' in a else len(a)
r = tabla('REF', a[:i])
if i < len(a):
    n = tabla('NUESTRO', a[i + 1:])
    print('dif      ' + '  '.join(f"{x}={n[x] - r[x]:+.3f}" for x in r))
