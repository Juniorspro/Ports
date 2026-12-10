#!/usr/bin/env python3
"""Tom acostado en la cama, de cuerpo entero y sacado de la foto (igualito: la misma cara, la musculosa, el short y las
ojotas), para la cinemática del principio. Escribe activos/tom_cama.png: un atlas de 4x4 cuadros de 512x160.
  - recorta del fondo blanco (y la barrita gris de abajo de la captura), sin halo blanco
  - lo acuesta de costado sobre el lado derecho: la cabeza a la izquierda (en la almohada), mirando a la cámara
  - cierra los ojos pintando los párpados con la piel de alrededor y la línea de pestañas (detrás de los anteojos)
  - 0..11: la respiración dormido en loop, deformando la imagen como Live2D (los cuadros no tiemblan): el hombro, el
    pecho, la panza y el brazo de arriba suben al inspirar (entrada y salida suaves; inspirar más corto que soltar), la
    cabeza apenas acompaña y lo que apoya en la cama no se mueve
  - 12: ojos entreabiertos, 13: abiertos, 14: un parpadeo, 15: abiertos
  - debajo, la sombra de contacto con la cama (difusa: la lámina se dibuja con transparencia)
uso: tom_cama.py <foto.jpg> <carpeta_activos>"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

foto, act = sys.argv[1:3]
CW, CH = 512, 160
LARGO = 455                                   # lo que mide el cuerpo (de la cabeza a los pies) en el cuadro, en píxeles
CORTE = (185, 40, 1025, 2705)                 # el cuerpo entero en la foto (sin la barrita gris de abajo)
OJOS = ((548, 305), (659, 303))               # los centros de los ojos en la foto

im = Image.open(foto).convert("RGB")
a = np.asarray(im).astype(np.float32)
x0, y0, x1, y1 = CORTE

# ---------- recorte del fondo blanco ----------
casi = a.min(axis=2) >= 226
m = Image.fromarray((casi * 255).astype(np.uint8))
for p in [(0, 0), (m.width - 1, 0), (0, m.height - 1), (m.width - 1, m.height - 1), (5, 1400), (m.width - 5, 1400)]:
    if m.getpixel(p) == 255: ImageDraw.floodfill(m, p, 128)
m = np.asarray(m)
fondo = (m == 128) | (a.min(axis=2) >= 244)
cerca = np.asarray(Image.fromarray((fondo * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 127
fondo = fondo | (cerca & (a.min(axis=2) >= 188) & (a.max(axis=2) - a.min(axis=2) < 60))
solido = ~fondo
solido[y1:] = False                           # (la barrita de la captura)
solido = np.asarray(Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))) > 127

# colores sin halo: lo que está cerca del borde toma el color de adentro (se derrama hacia afuera)
nuc = np.asarray(Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(11))) > 127
col = a.copy(); ok = nuc.copy(); col[~ok] = 0
for _ in range(60):
    if ok.all(): break
    acc = np.zeros_like(col); cnt = np.zeros(ok.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx == 0 and dy == 0: continue
            acc += np.roll(np.roll(col * ok[..., None], dy, 0), dx, 1); cnt += np.roll(np.roll(ok, dy, 0), dx, 1)
    nuevo = (~ok) & (cnt > 0); col[nuevo] = acc[nuevo] / cnt[nuevo][:, None]; ok = ok | nuevo
alfa = np.asarray(Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.3))).astype(np.float32) / 255

# ---------- los ojos: cerrados (k = 1) o entreabiertos (k ~ 0.5); el párpado baja hasta el borde con las pestañas ----------
def ojos(rgb, k):
    A = rgb.copy()
    for cx, cy in OJOS:
        ref = A[cy + 20:cy + 30, cx - 18:cx + 18].reshape(-1, 3); top = A[cy - 34:cy - 26, cx - 16:cx + 16].reshape(-1, 3)
        piel = ref.mean(0) * 0.7 + np.median(top, axis=0) * 0.3
        # (el borde del párpado: con k = 1 la curva cerrada hacia abajo; con menos, más arriba y más recto)
        borde = lambda i: (cx - 25 + i * 50 / 24, cy - 13 + 14 * k + 9 * k * math.sin(math.pi * i / 24) ** 1.2 - 1.5 * (1 - i / 24))
        pts = [borde(i) for i in range(25)]
        mk = Image.new("L", (A.shape[1], A.shape[0]), 0); d = ImageDraw.Draw(mk)
        d.polygon([(cx - 34, cy - 20)] + [(x, y + 1) for x, y in pts] + [(cx + 34, cy - 20)], fill=255)
        el = Image.new("L", mk.size, 0); ImageDraw.Draw(el).ellipse((cx - 33, cy - 18, cx + 33, cy + 16), fill=255)
        mk = np.minimum(np.asarray(mk), np.asarray(el)).astype(np.uint8)
        mk = np.asarray(Image.fromarray(mk).filter(ImageFilter.GaussianBlur(3 + 3 * k))).astype(np.float32)[..., None] / 255
        yy = (np.arange(A.shape[0])[:, None, None] - cy) / 18.0
        tono = piel[None, None, :] * (1 - 0.10 * np.clip(-yy, 0, 1) + 0.03 * np.clip(yy, 0, 1))
        A = A * (1 - mk) + tono * mk
        # el pliegue (sombra suave), la línea de pestañas y tres pestañitas
        cap = Image.new("L", mk.shape[1::-1], 0); ImageDraw.Draw(cap).line(pts, fill=255, width=3)
        c = np.asarray(cap.filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)[..., None] / 255
        so = Image.new("L", cap.size, 0); ImageDraw.Draw(so).line([(x, y - 6) for x, y in pts], fill=70, width=5)
        s = np.asarray(so.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)[..., None] / 255
        A = A * (1 - 0.22 * s) + np.array([90, 60, 50], np.float32) * 0.22 * s
        A = A * (1 - 0.92 * c) + np.array([32, 20, 18], np.float32) * 0.92 * c
        pl = Image.new("L", cap.size, 0); d = ImageDraw.Draw(pl)
        for fx, g in ((0.12, -3), (0.5, 2), (0.88, 3)):
            x, y = pts[int(fx * 24)]; d.line([(x, y), (x + g * 0.8, y + 5)], fill=200, width=1)
        p = np.asarray(pl.filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)[..., None] / 255
        A = A * (1 - 0.6 * p) + np.array([32, 20, 18], np.float32) * 0.6 * p
    return A

# ---------- acostarlo: gira 90 grados (la cabeza a la izquierda), achica (alfa premultiplicado) y lo centra ----------
ESC = LARGO / (y1 - y0)
def acostar(rgb):
    c = np.dstack([rgb[y0:y1, x0:x1] / 255 * alfa[y0:y1, x0:x1, None], alfa[y0:y1, x0:x1]])
    imr = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8), "RGBA").rotate(90, expand=True, resample=Image.BICUBIC)
    imr = imr.resize((int(imr.width * ESC), int(imr.height * ESC)), Image.LANCZOS)
    q = np.zeros((CH, CW, 4), np.float32); r = np.asarray(imr, np.float32) / 255
    ox, oy = (CW - r.shape[1]) // 2, CH - r.shape[0] - 2               # apoyado abajo (el lado que toca la cama)
    q[oy:oy + r.shape[0], ox:ox + r.shape[1]] = r
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)                         # (vuelve de premultiplicado)
    return np.clip(q, 0, 1)

def muestrear(a, xs, ys):
    h, w = a.shape[:2]
    x0_ = np.clip(np.floor(xs).astype(int), 0, w - 2); y0_ = np.clip(np.floor(ys).astype(int), 0, h - 2)
    fx = np.clip(xs - x0_, 0, 1)[..., None]; fy = np.clip(ys - y0_, 0, 1)[..., None]
    p = a.copy(); p[..., :3] *= p[..., 3:4]
    v = p[y0_, x0_] * (1 - fx) * (1 - fy) + p[y0_, x0_ + 1] * fx * (1 - fy) + p[y0_ + 1, x0_] * (1 - fx) * fy + p[y0_ + 1, x0_ + 1] * fx * fy
    v[..., :3] /= np.maximum(v[..., 3:4], 1e-4)
    return v

def suave(u):
    u = np.clip(u, 0, 1); return u * u * (3 - 2 * u)

def respiro(f):
    """0 → 1 al inspirar (40% del ciclo) y de vuelta a 0 al soltar (más lento)"""
    return float(suave(f / 0.4)) if f < 0.4 else float(1 - suave((f - 0.4) / 0.6))

def respirar(q, b):
    h, w = q.shape[:2]; ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    al = q[..., 3]; cols = np.where(al.max(0) > 0.5)[0]; c0, c1 = cols.min(), cols.max()
    u = (xs - c0) / max(c1 - c0, 1); v = ys / h
    # del hombro a la panza (lo que más sube: el pecho), la cabeza acompaña un poquito, las piernas quietas
    torso = suave((u - 0.12) / 0.07) * (1 - suave((u - 0.4) / 0.12))
    pecho = np.exp(-((u - 0.27) / 0.1) ** 2)
    cuerpo = torso * (0.6 + 0.4 * pecho) + 0.22 * (1 - suave((u - 0.1) / 0.06))
    apoyo = suave((0.97 - v) / 0.75)
    return muestrear(q, xs, ys + 5.0 * cuerpo * apoyo * b)

def sombra(q):
    """la sombra de contacto con la cama: una franja oscura y difusa pegada al borde de abajo del cuerpo, por debajo de él"""
    al = q[..., 3]; h, w = al.shape; m = np.zeros((h, w), np.float32)
    for x in range(w):
        f = np.where(al[:, x] > 0.5)[0]
        if len(f): b = f.max(); m[max(b - 6, 0):min(b + 3, h), x] = 1.0
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.5)), np.float32) / 255 * 0.55
    out = q.copy(); a2 = q[..., 3] + m * (1 - q[..., 3])
    out[..., :3] = (q[..., :3] * q[..., 3:4] + np.array([0.12, 0.13, 0.2]) * (m * (1 - q[..., 3]))[..., None]) / np.maximum(a2, 1e-4)[..., None]
    out[..., 3] = a2
    return out

dormido = acostar(ojos(col, 1.0)); medio = acostar(ojos(col, 0.45)); abierto = acostar(col)
cuadros = [sombra(c) for c in [respirar(dormido, respiro(k / 12)) for k in range(12)] + [medio, abierto, dormido, abierto]]
atlas = np.zeros((CH * 4, CW * 4, 4), np.float32)
for i, c in enumerate(cuadros): atlas[(i // 4) * CH:(i // 4 + 1) * CH, (i % 4) * CW:(i % 4 + 1) * CW] = c
Image.fromarray((np.clip(atlas, 0, 1) * 255).astype(np.uint8), "RGBA").save(f"{act}/tom_cama.png", optimize=True)
cols = np.where(dormido[..., 3].max(0) > 0.5)[0]; filas = np.where(dormido[..., 3].max(1) > 0.5)[0]
print(f"tom_cama.png: 16 cuadros de {CW}x{CH}; el cuerpo de x {cols.min()} a {cols.max()}, y {filas.min()} a {filas.max()}")
