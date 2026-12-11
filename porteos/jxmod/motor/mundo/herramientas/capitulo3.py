#!/usr/bin/env python3
"""Las texturas del otro lado de la puerta negra (capítulo 3), hechas con código en pixel art, y la pistola recortada
de la imagen que pasó el dueño.

uso: capitulo3.py <pistola.png> <carpeta_activos>

- neuronas.png: el domo oscuro del otro lado, con rayas cian como una central de neuronas (los nervios y los somas);
  el juego le sube el brillo de a poco.
- particulas.png: el atlas de 2×2 de las partículas del motor (id fijo −1000): la chispa en cruz, el punto de polvo, la
  baldosa de vidrio (el camino) y una lengua de fuego.
- metal.png, luz_techo.png, triangulo.png: la puerta de metal, las luces y la luz en triángulo de arriba de la puerta;
  panel_a/b/c, piso_sala, franja, techo, vidrio_obs, cartel_03 y linea: la sala grande y las líneas de las neuronas.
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

# --- la luz del techo (panel blanco con marco) y la luz en triángulo ------------------------------------------------
l = np.zeros((16, 32, 3), np.float32) + (250, 252, 255); l[:2, :] = l[-2:, :] = (90, 94, 100); l[:, :2] = l[:, -2:] = (90, 94, 100)
l[2:-2, 15:17] = (220, 228, 236)
guardar(l, "luz_techo.png")
t = np.zeros((32, 32, 4), np.float32); ti = Image.fromarray(t.astype(np.uint8), "RGBA"); dt = ImageDraw.Draw(ti)
dt.polygon([(16, 2), (30, 29), (2, 29)], fill=(60, 64, 70, 255)); dt.polygon([(16, 7), (26, 26), (6, 26)], fill=(255, 255, 255, 255))
dt.line([(16, 12), (16, 19)], fill=(60, 64, 70, 255), width=2); dt.point([(16, 22), (15, 22)], fill=(60, 64, 70, 255))
guardar(np.asarray(ti, np.float32), "triangulo.png")

# --- la sala grande (v2): paneles blancos variados, piso grande sin repetirse a la vista, franja oscura con rejillas,
# techo de vigas, el vidrio de observación y el cartel con el número de la sala -------------------------------------
def panel(n, divs, semilla):
    r_ = np.random.default_rng(semilla); a_ = np.zeros((n, n, 3), np.float32) + (214, 218, 222)
    a_ += r_.normal(0, 2.2, (n, n, 1))
    for (x0, y0, x1, y1) in divs:
        tono = r_.uniform(-10, 6); a_[y0:y1, x0:x1] += tono
        a_[y0:y0 + 2, x0:x1] = (150, 156, 162); a_[y0:y1, x0:x0 + 2] = (150, 156, 162)          # (juntas)
        a_[y0 + 2:y0 + 3, x0 + 2:x1] += 14; a_[y0 + 2:y1, x0 + 2:x0 + 3] += 10                     # (bisel con luz)
        for _ in range(int(r_.integers(0, 3))):                                                  # (manchitas de uso)
            cx_, cy_ = r_.integers(x0 + 6, max(x0 + 7, x1 - 6)), r_.integers(y0 + 6, max(y0 + 7, y1 - 6)); a_[cy_:cy_ + 3, cx_:cx_ + 5] -= 14
    return np.round(a_ / 3) * 3
guardar(panel(128, [(0, 0, 128, 64), (0, 64, 64, 128), (64, 64, 128, 128)], 11), "panel_a.png")
guardar(panel(128, [(0, 0, 64, 128), (64, 0, 128, 40), (64, 40, 128, 128)], 12), "panel_b.png")
guardar(panel(128, [(0, 0, 128, 128)], 13), "panel_c.png")
# el piso: 256 px = 8 m; losas de 2×2, 1×1 y 2×1 m mezcladas, alguna más gastada, y dos franjas cian de guía
r_ = np.random.default_rng(21); F = 256; fl = np.zeros((F, F, 3), np.float32) + (196, 200, 205); fl += r_.normal(0, 2.5, (F, F, 1))
ocupado = np.zeros((8, 8), bool)
for gy in range(8):
    for gx in range(8):
        if ocupado[gy, gx]: continue
        w_, h_ = [(2, 2), (1, 1), (2, 1), (1, 2), (1, 1)][int(r_.integers(0, 5))]
        w_ = min(w_, 8 - gx); h_ = min(h_, 8 - gy)
        if ocupado[gy:gy + h_, gx:gx + w_].any(): w_, h_ = 1, 1
        ocupado[gy:gy + h_, gx:gx + w_] = True
        x0, y0, x1, y1 = gx * 32, gy * 32, (gx + w_) * 32, (gy + h_) * 32
        fl[y0:y1, x0:x1] += r_.uniform(-12, 8)
        fl[y0:y0 + 2, x0:x1] = (118, 124, 130); fl[y0:y1, x0:x0 + 2] = (118, 124, 130)
        fl[y0 + 2, x0 + 2:x1] += 10
        if r_.random() < 0.25: fl[y0 + 6:y1 - 6, x0 + 6:x1 - 6] -= 8
fl[126:130, :] = (70, 205, 236); fl[:, 126:130] = (70, 205, 236)
guardar(np.round(fl / 3) * 3, "piso_sala.png")
fr = np.zeros((64, 64, 3), np.float32) + (46, 50, 56); fr += rng.normal(0, 3, (64, 64, 1))
for y in range(10, 54, 8): fr[y:y + 3, 6:58] = (22, 24, 28); fr[y + 3, 6:58] = (70, 74, 80)
fr[0:2, :] = (90, 96, 104)
guardar(np.round(fr / 4) * 4, "franja.png")
te = np.zeros((64, 64, 3), np.float32) + (40, 43, 48); te += rng.normal(0, 3, (64, 64, 1))
te[0:4, :] = (24, 26, 30); te[:, 0:4] = (24, 26, 30); te[30:34, :] = (30, 32, 36)
guardar(np.round(te / 4) * 4, "techo.png")
vi = np.zeros((32, 64, 3), np.float32) + (12, 22, 34)
for k in range(-32, 64, 22): 
    for y in range(32): x = k + y // 2
    for y in range(32):
        for dx in range(5): xx = k + y // 2 + dx
        if 0 <= k + y // 2 < 64: vi[y, max(0, k + y // 2):min(64, k + y // 2 + 6)] += 18
vi[:2, :] = vi[-2:, :] = (80, 86, 92); vi[:, :2] = vi[:, -2:] = (80, 86, 92)
guardar(vi, "vidrio_obs.png")
# el cartel: panel blanco con el número de la sala en esténcil y un pictograma propio (una mano que alcanza algo)
from PIL import ImageFont
ca = Image.new("RGB", (128, 128), (226, 228, 230)); dc = ImageDraw.Draw(ca)
dc.rectangle([3, 3, 124, 124], outline=(150, 154, 160), width=2)
def cifra(d, x, y, c, k=1.0):
    segs = {"0": "abcdef", "3": "abcdg"}
    for sg in segs[c]:
        r0 = {"a": (x, y, x + 26 * k, y + 6 * k), "b": (x + 20 * k, y, x + 26 * k, y + 26 * k), "c": (x + 20 * k, y + 24 * k, x + 26 * k, y + 50 * k),
              "d": (x, y + 44 * k, x + 26 * k, y + 50 * k), "e": (x, y + 24 * k, x + 6 * k, y + 50 * k), "f": (x, y, x + 6 * k, y + 26 * k), "g": (x + 4 * k, y + 22 * k, x + 26 * k, y + 28 * k)}[sg]
        d.rectangle(r0, fill=(52, 56, 62))
cifra(dc, 18, 14, "0"); cifra(dc, 54, 14, "3")
dc.rectangle([14, 76, 114, 78], fill=(52, 56, 62))
dc.ellipse([24, 90, 40, 106], outline=(52, 56, 62), width=3); dc.line([(40, 98), (70, 98)], fill=(52, 56, 62), width=3)
dc.rectangle([76, 92, 104, 102], fill=(52, 56, 62)); dc.rectangle([80, 102, 86, 112], fill=(52, 56, 62))
guardar(np.asarray(ca, np.float32), "cartel_03.png")
# la línea de las neuronas: un núcleo blanco que se apaga hacia los bordes (se suma: negro = nada)
li = np.zeros((16, 16, 3), np.float32); v_ = np.abs(np.arange(16) - 7.5) / 8.0
li[:] = (np.clip(1.0 - v_ * 1.25, 0, 1) ** 1.6 * 255)[None, :, None]
guardar(li, "linea.png")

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
