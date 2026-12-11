#!/usr/bin/env python3
"""Las texturas del otro lado de la puerta negra (capítulo 3), hechas con código en pixel art, y la pistola recortada
de la imagen que pasó el dueño.

uso: capitulo3.py <pistola.png> <carpeta_activos>

- neuronas.png: el domo oscuro del otro lado, con rayas cian como una central de neuronas (los nervios y los somas);
  el juego le sube el brillo de a poco.
- particulas.png: el atlas de 2×2 de las partículas del motor (id fijo −1000): la chispa en cruz, el punto de polvo, la
  baldosa de vidrio (el camino) y una lengua de fuego.
- metal.png, piso_portal.png, pared_sala.png, luz_techo.png, triangulo.png: la puerta de metal, la sala, sus luces y la
  luz en triángulo de arriba de la puerta.
- arma.png (el objeto tirado, que gira) y arma_icono.png (el cuadro de la barra): la pistola sin el fondo, pixelada.
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, act = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7)

def guardar(a, n):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA" if a.shape[2] == 4 else "RGB").save(os.path.join(act, n)); print(n, a.shape[1], "x", a.shape[0])

# --- el domo de neuronas: fondo casi negro azulado; nervios que se ramifican (caminatas con curva) y somas -------------
W, H = 512, 256
neu = np.zeros((H, W, 3), np.float32); neu[:] = (5, 9, 18)
img = Image.fromarray(neu.astype(np.uint8)); d = ImageDraw.Draw(img)
def rama(x, y, ang, largo, ancho, brillo, nivel):
    for _ in range(largo):
        ang += rng.normal(0, 0.18); nx, ny = x + np.cos(ang) * 3, y + np.sin(ang) * 3
        c = tuple(int(v * brillo) for v in (60, 200, 255))
        for k in (-W, 0, W):                                   # (se repite de lado a lado: la costura no se ve)
            d.line([(x + k, y), (nx + k, ny)], fill=c, width=ancho)
        x, y = nx, ny
        if nivel < 3 and rng.random() < 0.045: rama(x, y, ang + rng.choice([-1, 1]) * rng.uniform(0.5, 1.1), int(largo * 0.55), 1, brillo * 0.8, nivel + 1)
        if y < 2 or y > H - 3: break
    return x % W, y
somas = [(rng.uniform(0, W), rng.uniform(12, H - 12)) for _ in range(26)]
for sx, sy in somas:
    for _ in range(rng.integers(3, 6)): rama(sx, sy, rng.uniform(0, 2 * np.pi), int(rng.integers(18, 46)), 1, rng.uniform(0.55, 1.0), 0)
for sx, sy in somas:
    r = rng.uniform(2.0, 3.5)
    for k in (-W, 0, W): d.ellipse([sx - r + k, sy - r, sx + r + k, sy + r], fill=(170, 240, 255))
# (un poco de brillo alrededor de los nervios, en dos pasos de pixel art: no un desenfoque suave)
a = np.asarray(img, np.float32)
halo = np.asarray(img.filter(ImageFilter.MaxFilter(3)), np.float32) * 0.25
a = np.maximum(a, halo)
a = (np.round(a / 16) * 16)                                    # (pocos tonos)
guardar(a, "neuronas.png")

# --- el atlas de partículas: 2×2 de 32 px --------------------------------------------------------------------------
T = 32; at = np.zeros((T * 2, T * 2, 4), np.float32)
def celda(i): return at[(i // 2) * T:(i // 2 + 1) * T, (i % 2) * T:(i % 2 + 1) * T]
yy, xx = np.mgrid[0:T, 0:T] + 0.5; cx = cy = T / 2
# 0: la chispa (cruz de cuatro puntas con centro blanco, en escalones)
c0 = celda(0); r = np.hypot(xx - cx, yy - cy); brazo = np.minimum(np.abs(xx - cx), np.abs(yy - cy))
v = np.clip(1.0 - brazo / 1.6, 0, 1) * np.clip(1 - r / 15, 0, 1) + np.clip(1 - r / 5, 0, 1)
v = np.round(np.clip(v, 0, 1) * 4) / 4
c0[..., :3] = 255; c0[..., 3] = v * 255
# 1: el polvo (un punto redondo de pixel art, borde en dos escalones)
c1 = celda(1); v = np.where(r < 9, 1.0, np.where(r < 12, 0.55, np.where(r < 14, 0.2, 0.0)))
c1[..., :3] = 255; c1[..., 3] = v * 255
# 2: la baldosa de vidrio: transparente, con el borde de luz y una cruz fina adentro (el patrón que se prende)
c2 = celda(2); b = np.minimum(np.minimum(xx, T - xx), np.minimum(yy, T - yy))
v = np.where(b < 2, 1.0, np.where(b < 3, 0.55, 0.16))
v = np.where((np.abs(xx - cx) < 1) | (np.abs(yy - cy) < 1), np.maximum(v, 0.45), v)
v = np.where((np.abs(np.abs(xx - cx) - 8) < 1) & (np.abs(yy - cy) < 9) | (np.abs(np.abs(yy - cy) - 8) < 1) & (np.abs(xx - cx) < 9), np.maximum(v, 0.32), v)
c2[..., :3] = 255; c2[..., 3] = v * 255
# 3: la lengua de fuego: una gota que sube, blanca adentro (el color lo pone la partícula)
c3 = celda(3); u = (xx - cx) / 9; w_ = (yy - 4) / 26
forma = (u ** 2) / np.maximum(0.05, (w_ * (1.25 - w_)) * 1.6) + 0.0
v = np.where((w_ > 0) & (w_ < 1) & (forma < 1), 1.0 - forma * 0.6, 0)
v = np.round(np.clip(v, 0, 1) * 4) / 4
c3[..., :3] = 255; c3[..., 3] = v * 255
guardar(at, "particulas.png")

# --- metal de la puerta: paneles gastados con remaches ---------------------------------------------------------------
M = 64; m = np.zeros((M, M, 3), np.float32) + (104, 108, 116)
m += rng.normal(0, 6, (M, M, 1))
for k in (0, 31, 32, 63): m[k, :] = (52, 55, 60); m[:, k] = (52, 55, 60)
for py in (4, 27, 36, 59):
    for px in (4, 27, 36, 59): m[py:py + 2, px:px + 2] = (160, 166, 172)
for _ in range(40):                                            # (rayones y manchas de óxido)
    x, y = rng.integers(0, M, 2); l = rng.integers(3, 9); m[y, x:x + l] += 18
for _ in range(12):
    x, y = rng.integers(0, M - 3, 2); m[y:y + 2, x:x + 3] = (96, 62, 40)
guardar(np.round(m / 6) * 6, "metal.png")

# --- el piso de la sala, estilo Portal: paneles claros con juntas, uno de cada cuatro con una línea cian --------------
P = 128; p = np.zeros((P, P, 3), np.float32) + (206, 210, 214)
p += rng.normal(0, 3, (P, P, 1))
for k in range(0, P, 32):
    p[k:k + 2, :] = (120, 126, 132); p[:, k:k + 2] = (120, 126, 132)
for q in range(4):
    x0, y0 = (q % 2) * 64 + 8, (q // 2) * 64 + 8
    p[y0 + 4:y0 + 6, x0 + 4:x0 + 44] = (170, 176, 182)
p[60:68, :] = (150, 156, 162); p[:, 60:68] = (150, 156, 162)
p[62:66, :] = (70, 210, 240); p[:, 62:66] = (70, 210, 240)
guardar(np.round(p / 4) * 4, "piso_portal.png")

# --- la pared de la sala: concreto oscuro en paneles -----------------------------------------------------------------
q = np.zeros((M, M, 3), np.float32) + (54, 58, 64); q += rng.normal(0, 5, (M, M, 1))
for k in (0, 63): q[k, :] = (30, 32, 36); q[:, k] = (30, 32, 36)
q[31:33, :] = (40, 42, 46)
guardar(np.round(q / 6) * 6, "pared_sala.png")

# --- la luz del techo (panel blanco con marco) y la luz en triángulo ------------------------------------------------
l = np.zeros((16, 32, 3), np.float32) + (250, 252, 255); l[:2, :] = l[-2:, :] = (90, 94, 100); l[:, :2] = l[:, -2:] = (90, 94, 100)
l[2:-2, 15:17] = (220, 228, 236)
guardar(l, "luz_techo.png")
t = np.zeros((32, 32, 4), np.float32); ti = Image.fromarray(t.astype(np.uint8), "RGBA"); dt = ImageDraw.Draw(ti)
dt.polygon([(16, 2), (30, 29), (2, 29)], fill=(60, 64, 70, 255)); dt.polygon([(16, 7), (26, 26), (6, 26)], fill=(255, 255, 255, 255))
dt.line([(16, 12), (16, 19)], fill=(60, 64, 70, 255), width=2); dt.point([(16, 22), (15, 22)], fill=(60, 64, 70, 255))
guardar(np.asarray(ti, np.float32), "triangulo.png")

# --- la pistola: sin el fondo gris oscuro (lo que se aparta del fondo estimado en las orillas) y pixelada ------------
im = np.asarray(Image.open(src).convert("RGB"), np.float32); h, w = im.shape[:2]
# (el fondo: un degradé suave; se estima con los bordes de la imagen y se interpola)
bx = np.concatenate([im[:12].reshape(-1, 3), im[-12:].reshape(-1, 3), im[:, :12].reshape(-1, 3), im[:, -12:].reshape(-1, 3)])
fondo = np.median(bx, 0)
dif = np.abs(im - fondo).max(2)
sat = im.max(2) - im.min(2)
masc = (dif > 16) | (sat > 22)
mi = Image.fromarray((masc * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
# (los agujeros chicos adentro de la pistola se rellenan: lo que no toca el borde y es poco)
inv = Image.fromarray(255 - np.asarray(mi)).copy(); ImageDraw.floodfill(inv, (0, 0), 128)   # (copy: la de numpy es de sólo lectura y el relleno no hacía nada)
inv = np.asarray(inv); huecos = inv == 255
masc = np.asarray(mi) > 127
masc = masc | huecos
ys, xs = np.where(masc); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
pad = 6; x0, y0 = max(0, x0 - pad), max(0, y0 - pad); x1, y1 = min(w, x1 + pad), min(h, y1 + pad)
rgba = np.dstack([im, masc * 255.0])[y0:y1, x0:x1]
def pixelar(a, ancho, colores):
    hh = int(round(a.shape[0] * ancho / a.shape[1]))
    pm = np.dstack([a[..., :3] * (a[..., 3:4] / 255), a[..., 3]])
    q_ = np.asarray(Image.fromarray(pm.astype(np.uint8), "RGBA").resize((ancho, hh), Image.BOX), np.float32)
    q_[..., :3] /= np.maximum(q_[..., 3:4] / 255, 1e-3)
    c = Image.fromarray(np.clip(q_[..., :3], 0, 255).astype(np.uint8)).quantize(colores, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    c.putalpha(Image.fromarray((q_[..., 3] >= 128).astype(np.uint8) * 255)); return np.asarray(c, np.float32)
guardar(pixelar(rgba, 256, 64), "arma.png")
guardar(pixelar(rgba, 112, 48), "arma_icono.png")
