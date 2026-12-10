#!/usr/bin/env python3
"""Sprites de Tom acostado en la cama (vista de costado, cabeza a la izquierda sobre la almohada).
Sale de la foto de cuerpo entero: recorta del fondo blanco (relleno desde los bordes + huecos blancos entre el pelo),
saca el halo blanco "chorreando" el color de adentro hacia afuera, se queda con cabeza-a-pecho, gira 90 grados antihorario,
inclina un poco la cabeza hacia la almohada y desvanece el cuerpo hacia abajo/derecha (el acolchado 3D lo tapa).
  tom_cama_0.png  dormido (ojos cerrados: parpado pintado con la piel de alrededor + linea de pestanas)
  tom_cama_1.png  respirando (hombro y pecho 2-3% mas arriba, la cabeza quieta)
  tom_cama_2.png  ojos abiertos (la foto)
uso: tom.py <foto.jpg> <carpeta_salida>      PNG RGBA 512x256"""
import sys, os, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter

foto, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
W, H = 512, 256
ESC = 0.25                       # escala final de la foto (cabeza con pelo ~ 45% del alto)
CORTE = (190, 60, 1030, 1260)    # cabeza a cintura, en pixeles de la foto

im = Image.open(foto).convert("RGB").crop(CORTE)
a = np.asarray(im).astype(np.float32)

# ---------- recorte del fondo blanco ----------
casi = (a.min(axis=2) >= 226)
m = Image.fromarray((casi * 255).astype(np.uint8))
ImageDraw.floodfill(m, (0, 0), 128)                     # lo blanco conectado con el borde
for p in [(m.width - 1, 0), (0, m.height - 1), (m.width - 1, m.height - 1)]:
    if m.getpixel(p) == 255: ImageDraw.floodfill(m, p, 128)
m = np.asarray(m)
fondo = (m == 128) | (a.min(axis=2) >= 244)             # + huecos bien blancos entre mechones
# lo clarito pegado al fondo (restos de halo en el pelo) tambien es fondo
cerca = np.asarray(Image.fromarray((fondo * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 127
fondo = fondo | (cerca & (a.min(axis=2) >= 188) & (a.max(axis=2) - a.min(axis=2) < 60))
solido = ~fondo
# sacamos pelusa suelta (islas de 1-2 px) y alisamos el borde
s_img = Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
solido = np.asarray(s_img) > 127

# colores sin halo: lo que esta a 3 px del borde se rellena con el color de adentro (relleno hacia afuera)
nuc = np.asarray(Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(11))) > 127
col = a.copy(); ok = nuc.copy()
col[~ok] = 0
for _ in range(90):                                       # dilatacion iterativa de color (promedio de vecinos validos)
    if ok.all(): break
    acc = np.zeros_like(col); cnt = np.zeros(ok.shape, np.float32)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dx == 0 and dy == 0: continue
            acc += np.roll(np.roll(col * ok[..., None], dy, 0), dx, 1)
            cnt += np.roll(np.roll(ok, dy, 0), dx, 1)
    nuevo = (~ok) & (cnt > 0)
    col[nuevo] = acc[nuevo] / cnt[nuevo][:, None]
    ok = ok | nuevo
# alfa suave: borde de ~1.2 px, un pelito erosionado para comerse el ultimo resto de blanco
al = Image.fromarray((solido * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.3))

# ---------- ojos cerrados (sobre la foto derecha, antes de girar) ----------
def cerrar_ojos(rgb):
    img = Image.fromarray(rgb.astype(np.uint8)); A = np.asarray(img).astype(np.float32)
    ox, oy = CORTE[0], CORTE[1]
    for cx, cy in ((548, 305), (659, 303)):
        cx -= ox; cy -= oy
        # piel de referencia: promedio justo abajo del ojo (dentro de los anteojos, sobre la ojera suave)
        ref = A[cy + 20:cy + 30, cx - 18:cx + 18].reshape(-1, 3)
        top = A[cy - 34:cy - 26, cx - 16:cx + 16].reshape(-1, 3)    # la frente/ceja queda lejos: usamos mezcla
        piel = ref.mean(0) * 0.7 + np.median(top, axis=0) * 0.3
        mk = Image.new("L", img.size, 0); d = ImageDraw.Draw(mk)
        d.ellipse((cx - 33, cy - 18, cx + 33, cy + 16), fill=255)
        mk = np.asarray(mk.filter(ImageFilter.GaussianBlur(6))).astype(np.float32)[..., None] / 255
        # degrade vertical leve: el parpado es un poco mas oscuro arriba (cuenca) y claro abajo
        yy = (np.arange(A.shape[0])[:, None, None] - cy) / 18.0
        tono = piel[None, None, :] * (1 - 0.10 * np.clip(-yy, 0, 1) + 0.03 * np.clip(yy, 0, 1))
        A = A * (1 - mk) + tono * mk
        img = Image.fromarray(A.clip(0, 255).astype(np.uint8))
        # pliegue del parpado (sombra suave) y linea de pestanas (curva hacia abajo, fina, con puntitas)
        cap = Image.new("L", img.size, 0); d = ImageDraw.Draw(cap)
        pts = [(cx - 25 + i * 50 / 24, cy + 1 + 9 * math.sin(math.pi * i / 24) ** 1.2 - 1.5 * (1 - i / 24)) for i in range(25)]
        d.line(pts, fill=255, width=3)
        cap = cap.filter(ImageFilter.GaussianBlur(1.0))
        sombra = Image.new("L", img.size, 0); d = ImageDraw.Draw(sombra)
        d.line([(x, y - 6) for x, y in pts], fill=70, width=5)
        sombra = sombra.filter(ImageFilter.GaussianBlur(3))
        A = np.asarray(img).astype(np.float32)
        s = np.asarray(sombra).astype(np.float32)[..., None] / 255
        A = A * (1 - 0.22 * s) + np.array([90, 60, 50], np.float32) * 0.22 * s
        c = np.asarray(cap).astype(np.float32)[..., None] / 255
        A = A * (1 - 0.92 * c) + np.array([32, 20, 18], np.float32) * 0.92 * c
        # pestanitas: tres lineas cortitas hacia abajo en el borde externo
        pl = Image.new("L", img.size, 0); d = ImageDraw.Draw(pl)
        for i, (fx, g) in enumerate(((0.12, -3), (0.5, 2), (0.88, 3))):
            x, y = pts[int(fx * 24)]
            d.line([(x, y), (x + g * 0.8, y + 5)], fill=200, width=1)
        pl = np.asarray(pl.filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32)[..., None] / 255
        A = A * (1 - 0.6 * pl) + np.array([32, 20, 18], np.float32) * 0.6 * pl
        img = Image.fromarray(A.clip(0, 255).astype(np.uint8))
    return np.asarray(img)

def montar(rgb, alfa, respira=0.0):
    """gira, escala y acomoda en el cuadro; respira = fraccion de la altura que sube el hombro/pecho."""
    rgba = Image.fromarray(rgb.astype(np.uint8)).convert("RGBA"); rgba.putalpha(alfa)
    # color y alfa se reducen por separado (el color ya viene sin halo) => sin bordes blancos
    c = Image.fromarray(rgb.astype(np.uint8)); al_ = alfa
    c = c.rotate(90, expand=True, resample=Image.BICUBIC); al_ = al_.rotate(90, expand=True, resample=Image.BICUBIC)
    # el pelo cae hacia abajo: el cuerpo se tiende un poquito (inclinacion de la cabeza hacia la almohada)
    ang = -7
    c = c.rotate(ang, expand=True, resample=Image.BICUBIC); al_ = al_.rotate(ang, expand=True, resample=Image.BICUBIC)
    nw, nh = int(c.width * ESC), int(c.height * ESC)
    c = c.resize((nw, nh), Image.LANCZOS); al_ = al_.resize((nw, nh), Image.LANCZOS)
    C = np.asarray(c).astype(np.float32); AL = np.asarray(al_).astype(np.float32) / 255
    h, w = AL.shape
    # desvanecer el cuerpo hacia la derecha (y un poco hacia abajo): borde suave, sin cortes duros
    xs = np.arange(w)[None, :] / w; ys = np.arange(h)[:, None] / h
    f = np.clip((0.97 - xs) / 0.30, 0, 1); f = f * f * (3 - 2 * f)
    g = np.clip((0.99 - ys) / 0.12, 0, 1); g = g * g * (3 - 2 * g)
    AL = AL * f * g
    # solo queda el brazo de arriba: el de abajo se desvanece (empieza despues del cuello/pelo)
    yb = np.nonzero(AL.max(axis=1) > 0.3)[0]; b0, b1 = yb.min(), yb.max()
    caida = np.clip((ys * h - (b0 + 0.62 * (b1 - b0))) / (0.20 * (b1 - b0)), 0, 1); caida = caida * caida * (3 - 2 * caida)
    solo_cuerpo = np.clip((xs - 0.27) / 0.06, 0, 1)
    AL = AL * (1 - caida * solo_cuerpo)
    if respira:
        # el torso (desde el cuello hacia la derecha) se levanta y se hincha un poco; la cabeza no se toca
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        t = np.clip((xx - w * 0.30) / (w * 0.22), 0, 1); t = t * t * (3 - 2 * t)
        sube = respira * 256 * t * (0.55 + 0.45 * np.clip((xx - w * 0.30) / (w * 0.4), 0, 1))
        # el hombro (parte alta del torso) sube mas que lo de abajo: se hincha el pecho
        pecho = np.exp(-((yy - h * 0.42) / (h * 0.30)) ** 2)
        d = sube * (0.45 + 0.55 * pecho)
        sy = yy + d
        y0 = np.clip(np.floor(sy).astype(int), 0, h - 2); fy = (sy - y0)[..., None]; x0 = xx.astype(int)
        C = C[y0, x0] * (1 - fy) + C[y0 + 1, x0] * fy
        AL = AL[y0, x0] * (1 - fy[..., 0]) + AL[y0 + 1, x0] * fy[..., 0]
    # al lienzo: la cabeza a la izquierda, centrada en vertical
    ys_, xs_ = np.nonzero(AL > 0.3)
    ox = 34 - xs_.min(); oy = int(H * 0.5 - (ys_.min() + ys_.max()) / 2)
    L = np.zeros((H, W, 4), np.float32)
    for yy in range(h):
        Y = yy + oy
        if not 0 <= Y < H: continue
        x1 = max(0, -ox); x2 = min(w, W - ox)
        L[Y, x1 + ox:x2 + ox, :3] = C[yy, x1:x2]; L[Y, x1 + ox:x2 + ox, 3] = AL[yy, x1:x2] * 255
    return Image.fromarray(L.clip(0, 255).astype(np.uint8), "RGBA")

alfa = al
abiertos = col
cerrados = cerrar_ojos(col)
# el color de los ojos cerrados tiene que seguir "chorreado" afuera: ya viene de col, que lo esta
montar(cerrados, alfa).save(os.path.join(out, "tom_cama_0.png"))
montar(cerrados, alfa, 0.025).save(os.path.join(out, "tom_cama_1.png"))
montar(abiertos, alfa).save(os.path.join(out, "tom_cama_2.png"))
print("listo")
