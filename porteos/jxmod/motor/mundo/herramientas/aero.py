#!/usr/bin/env python3
"""Activos del Domo Aero (Frutiger Aero) para jxmotor:
  - cielo_0..5.png: el cubemap (+X -X +Y -Y +Z -Z, Y arriba). Con <foto>: el panorama sale de esa foto de cielo
    (la mitad del mundo es la foto y la otra mitad la foto en espejo, sin costuras, con el sol borrado en la copia);
    sin foto: un cielo hecho por código (degradé, sol y cúmulos de ruido)
  - vidrio_adentro.png: lo de afuera visto desde el centro del domo (el cielo y el suelo blanco) MUY desenfocado,
    teñido de celeste, con burbujas y reflejos: el vidrio esmerilado (desde adentro se ve el exterior difuminado).
    u = la vuelta (azimut del plano / 360), v = de la punta (0) a la base (1), igual que la malla del domo
  - vidrio_afuera.png: el vidrio visto desde afuera (celeste claro casi transparente, brillos y burbujas; se repite 4
    veces en la vuelta)
  - costilla.png, cama.png, piso.png, pasto.png: los nervios de vidrio, la tela blanca, el piso blanco de adentro y el
    pasto de afuera (5 m por vuelta de textura: así encaja con las celdas de 20 m del suelo)
uso: aero.py <carpeta_activos> [foto_de_cielo] [lado_cubo]
El domo tiene que coincidir con juego.rs: R, FALDA (la pared recta de abajo) y el ojo a 1,7 m."""
import sys, os, math, numpy as np
from PIL import Image, ImageFilter, ImageDraw
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
FOTO = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None
LADO = int(sys.argv[3]) if len(sys.argv) > 3 else 512
R, FALDA, OJO = 10.0, 0.8, 1.7
LARGO = FALDA + R * math.pi / 2                                            # de la base a la punta por la superficie
W, H = 2048, 1024

def ruido(h, w, escala, oct=5, semilla=0):
    r = np.random.default_rng(semilla); tot = np.zeros((h, w)); amp = 1.0; s = 0
    for o in range(oct):
        gh, gw = max(2, int(h / escala * 2 ** o)), max(2, int(w / escala * 2 ** o))
        g = r.random((gh + 1, gw + 1)); g[:, -1] = g[:, 0]
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        tot += np.asarray(img, np.float32) / 255 * amp; s += amp; amp *= 0.5
    return tot / s

def guardar(a, nombre, modo="RGB"):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8), modo).save(f"{out}/{nombre}")

def suave(a, sigma):
    """desenfoque gaussiano (float, por FFT): la vuelta horizontal envuelta, arriba y abajo con el borde repetido"""
    pad = int(sigma * 3); b = np.concatenate([np.repeat(a[:1], pad, 0), a, np.repeat(a[-1:], pad, 0)], 0)
    for eje in (0, 1):
        n = b.shape[eje]; fq = np.fft.rfftfreq(n)
        g = np.exp(-2 * (math.pi * sigma * fq) ** 2)
        g = g[:, None, None] if eje == 0 else g[None, :, None]
        b = np.fft.irfft(np.fft.rfft(b, axis=eje) * g, n=n, axis=eje)
    return b[pad:-pad]

def collage(f, base, abajo, sy0, sx0):
    """un cielo de 360 grados SIN espejo: el degradé limpio de la foto (por altura), cada nube de la foto recortada y
    repartida alrededor a una altura parecida a la que tenía (sin repetirse al lado), el sol una sola vez; cerca del
    horizonte (menos de 10 grados) queda la franja de antes (las nubitas chicas no delatan la repetición)"""
    fh, fw = f.shape[:2]; E_AR = math.radians(84)
    el_f = (1 - np.arange(fh) / (fh - 1)) * E_AR                         # la altura de cada fila de la foto
    fondo_f = base[:, 0, :]
    for _ in range(3): fondo_f = (np.roll(fondo_f, 1, 0) + fondo_f + np.roll(fondo_f, -1, 0)) / 3   # suave en altura
    el_eq = np.clip(lat, 0, None)
    idx = np.clip(((1 - el_eq / E_AR) * (fh - 1)).astype(int), 0, fh - 1)
    fondo = fondo_f[idx][:, None, :] * np.ones((1, W, 1))
    cen = fondo_f[:12].mean(0); tz = np.clip((el_eq - math.radians(72)) / math.radians(18), 0, 1)[:, None, None]
    fondo = fondo * (1 - tz) + (cen * 0.92) * tz
    # las nubes: lo claro y poco saturado sobre el fondo de su fila (alfa suave); afuera el sol de la foto
    lum = f.mean(2); lum_b = fondo_f.mean(1)[:, None]
    satf = (f.max(2) - f.min(2)) / np.maximum(f.max(2), 1e-3)
    alfa = np.clip((lum - lum_b - 0.07) / 0.22, 0, 1) * np.clip((0.42 - satf) / 0.2, 0, 1)
    yy, xx = np.mgrid[0:fh, 0:fw]
    alfa *= 1 - np.exp(-(((xx - sx0) / 260.0) ** 2 + ((yy - sy0) / 230.0) ** 2))
    alfa[:70] = 0; alfa[int(fh * (1 - 10 / 84)):] = 0
    # componentes conexas (a un cuarto, recorrido a lo ancho)
    q = 4; m = alfa[::q, ::q] > 0.18; hq, wq = m.shape; etiq = -np.ones((hq, wq), int); nubes = []
    for y0 in range(hq):
        for x0 in range(wq):
            if not m[y0, x0] or etiq[y0, x0] >= 0: continue
            pila = [(y0, x0)]; etiq[y0, x0] = len(nubes); pts = []
            while pila:
                y, x = pila.pop(); pts.append((y, x))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    a_, b_ = y + dy, x + dx
                    if 0 <= a_ < hq and 0 <= b_ < wq and m[a_, b_] and etiq[a_, b_] < 0: etiq[a_, b_] = len(nubes); pila.append((a_, b_))
            if len(pts) >= 6: nubes.append((np.array(pts), len(nubes)))
    rng = np.random.default_rng(3); cielo = fondo.copy(); cubre = np.zeros((H, W))
    recortes = []
    for pts, n in nubes:
        y0, x0 = pts.min(0) * q - 6; y1, x1 = pts.max(0) * q + q + 6
        y0, x0 = max(y0, 0), max(x0, 0); y1, x1 = min(y1, fh), min(x1, fw)
        if el_f[(y0 + y1) // 2] > math.radians(58): continue              # las de muy arriba están deformadas
        # (el alfa sólo dentro de la silueta de esta nube, agrandada y suave: sin rectángulos del fondo)
        sil = np.kron((etiq == n).astype(np.float32), np.ones((q, q)))[:fh, :fw][y0:y1, x0:x1]
        sil = np.asarray(Image.fromarray((sil * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
        al = alfa[y0:y1, x0:x1] * sil
        if al.max() < 0.75 or al[sil > 0.5].mean() < 0.35: continue          # tenues (el brillo del sol): no son nubes
        recortes.append((f[y0:y1, x0:x1], al, el_f[(y0 + y1) // 2]))
    recortes.sort(key=lambda r: r[2])                                      # las de abajo primero
    for rgb, al, el in recortes * 2:
        for _ in range(12):
            e = float(np.clip(el + rng.normal(0, math.radians(3)), math.radians(13), math.radians(62)))
            k = 0.81 * (0.88 + rng.random() * 0.24); kx = k * math.cos(min(el, 1.2)) / max(math.cos(e), 0.2)
            hh, ww = max(2, int(rgb.shape[0] * k)), max(2, int(rgb.shape[1] * kx))
            cy = int((0.5 - e / math.pi) * H); cx = int(rng.random() * W)
            ys = slice(max(cy - hh // 2, 0), min(cy - hh // 2 + hh, H))
            cols = (np.arange(cx - ww // 2, cx - ww // 2 + ww)) % W
            if cubre[ys][:, cols].mean() > 0.12: continue
            espejo = rng.random() < 0.5
            r_ = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).resize((ww, hh), Image.LANCZOS), np.float32) / 255
            a_ = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).resize((ww, hh), Image.LANCZOS), np.float32) / 255
            if espejo: r_, a_ = r_[:, ::-1], a_[:, ::-1]
            r_ = r_[: ys.stop - ys.start]; a_ = a_[: ys.stop - ys.start, :, None]
            dst = cielo[ys][:, cols]
            cielo[ys.start:ys.stop, cols] = dst * (1 - a_) + r_ * a_
            cubre[ys.start:ys.stop, cols] = np.maximum(cubre[ys.start:ys.stop, cols], a_[..., 0])
            break
    # el sol (una sola vez) con su halo, como en la foto
    su, se = 0.62, math.radians(58)
    LON = (u[None, :] - 0.5) * 2 * math.pi; LAT = lat[:, None]; az = (su - 0.5) * 2 * math.pi
    d = np.sin(LAT) * math.sin(se) + np.cos(LAT) * math.cos(se) * np.cos(LON - az); ang = np.arccos(np.clip(d, -1, 1))
    cielo = cielo + (np.exp(-(ang / 0.04) ** 2) * 1.0 + np.exp(-(ang / 0.22) ** 2) * 0.32 + np.exp(-(ang / 0.7) ** 2) * 0.12)[..., None] * np.array([1.0, 0.98, 0.92])
    # abajo de 10 grados, la franja de antes (fundida entre 8 y 12)
    t = np.clip((np.clip(lat, 0, None) - math.radians(6)) / math.radians(9), 0, 1)[:, None, None]
    return np.clip(abajo * (1 - t) + cielo * t, 0, 1), su, se

# ---------------------------------------------------------------- el cielo (equirect W x H: u = 0.5 + atan2(z, x) / 2pi)
v = (np.arange(H) + 0.5) / H; lat = (0.5 - v) * math.pi
u = (np.arange(W) + 0.5) / W
EQ = os.environ.get("EQUIRECT") == "1"
if FOTO and EQ:
    # un panorama de 360 grados ya hecho (2:1): sólo se empareja la unión de los costados y se rehace abajo del horizonte
    f = np.asarray(Image.open(FOTO).convert("RGB").resize((W, H), Image.LANCZOS), np.float32) / 255
    k = W // 32; mezcla = np.linspace(0, 1, k)[None, :, None]
    izq, der = f[:, :k].copy(), f[:, -k:].copy()
    f[:, :k] = izq * mezcla + der * (1 - mezcla); f[:, -k:] = der * (1 - mezcla) + izq * mezcla
    cielo = f; horiz = f[H // 2 - 6:H // 2].reshape(-1, 3).mean(0)
    # el sol: lo más brillante de arriba
    sy, sx = np.unravel_index(np.argmax(f[:H // 2].sum(2)), (H // 2, W)); su = sx / W; se = (0.5 - sy / H) * math.pi
    print(f"panorama: sol en ({sx}, {sy})")
elif FOTO:
    f = np.asarray(Image.open(FOTO).convert("RGB"), np.float32) / 255
    # (sin el borde negro ni la franja de mar de abajo: la fila 598 es el horizonte, la bruma más clara)
    f = f[6:598, 3:-3]; fh, fw = f.shape[:2]
    # el sol de la foto: el brillo blanco que suma sobre el azul. Se estima en el cielo limpio (lo saturado) y se resta
    # en la copia espejada; las nubes pierden menos (sino quedan grises)
    sat = (f[..., 2] - f[..., 0]) / np.maximum(f[..., 2], 1e-3)
    limpio = (sat > 0.42).astype(np.float32)[..., None]
    num = suave(np.concatenate([f * limpio, limpio], 2), 70)
    campo = num[..., :3] / np.maximum(num[..., 3:], 1e-3)
    bordes = np.concatenate([campo[:, :90], campo[:, -90:]], 1)
    base = np.percentile(bordes, 30, axis=1)[:, None, :]
    brillo = np.clip(campo - base, 0, 1) * (num[..., 3:] > 0.02)
    nube = np.clip((0.42 - sat[..., None]) / 0.3, 0, 1)
    sin_sol = f - brillo * (1.0 - 0.65 * nube)
    # el disco y la corona: a un azul liso de su fila, con una máscara redonda suave
    yy, xx = np.mgrid[0:fh, 0:fw]; sy, sx = np.unravel_index(np.argmax(brillo.sum(2)[:300]), (300, fw))
    m = np.exp(-(((xx - sx) / 270.0) ** 2 + ((yy - sy) / 240.0) ** 2))[..., None]
    sin_sol = sin_sol * (1 - m) + base * m
    print(f"sol de la foto en ({sx}, {sy})")
    # la mitad: la foto (180 grados); la otra: la foto sin sol en espejo (así las dos uniones no tienen costura)
    mundo = np.concatenate([f, sin_sol[:, ::-1]], 1)
    ew = mundo.shape[1]
    # (en las dos uniones del espejo una nube saldría doble y simétrica, como una mariposa: ahí el cielo queda limpio,
    # salvo cerca del horizonte, donde las nubes son chicas y no se nota)
    xs = np.arange(ew); dist = np.minimum.reduce([np.abs(xs - fw), xs, ew - xs])
    franja = np.exp(-(dist / 90.0) ** 2)[None, :, None]
    filas = np.clip(((fh - 1 - np.arange(fh)) / (fh - 1) * 84 - 2) / 5, 0, 1)[:, None, None]
    limpio_b = np.concatenate([base[:, :1].repeat(fw, 1), base[:, :1].repeat(fw, 1)], 1)
    mundo = mundo * (1 - franja * filas) + limpio_b * franja * filas
    E_ARRIBA = math.radians(84)                                            # la fila de arriba de la foto
    elev = np.clip(lat, 0, None)
    fy = np.clip((1 - elev / E_ARRIBA) * (fh - 1), 0, fh - 1)
    fx = (u * ew) % ew
    FY, FX = np.meshgrid(fy, fx, indexing="ij")
    y0 = np.floor(FY).astype(int); y1 = np.minimum(y0 + 1, fh - 1); ty = (FY - y0)[..., None]
    x0 = np.floor(FX).astype(int) % ew; x1 = (x0 + 1) % ew; tx = (FX - np.floor(FX))[..., None]
    cielo = (mundo[y0, x0] * (1 - tx) + mundo[y0, x1] * tx) * (1 - ty) + (mundo[y1, x0] * (1 - tx) + mundo[y1, x1] * tx) * ty
    # el cenit: la foto no llega; se funde a su azul de arriba
    cenit = base[0, 0] * 0.85 + mundo[:16].reshape(-1, 3).mean(0) * 0.15
    t = (np.clip((elev - math.radians(70)) / math.radians(13), 0, 1) ** 0.7)[:, None, None] * np.ones((1, W, 1))
    cielo = cielo * (1 - t) + cenit * t
    horiz = f[-6:].reshape(-1, 3).mean(0)
    # dónde quedó el sol en el panorama (para la luz del juego)
    su = sx / ew; se = (1 - sy / (fh - 1)) * E_ARRIBA
    if os.environ.get("COLLAGE") == "1":
        cielo, su, se = collage(f, base, cielo, sy, sx)
else:
    alto = np.clip(np.sin(lat), 0, 1)[:, None] * np.ones((1, W))
    arriba = np.array([0.10, 0.42, 0.90]); medio = np.array([0.36, 0.70, 0.98]); horiz = np.array([0.80, 0.93, 1.0])
    t1 = np.clip(alto / 0.35, 0, 1)[..., None]; t2 = np.clip((alto - 0.35) / 0.65, 0, 1)[..., None]
    cielo = horiz * (1 - t1) + medio * t1; cielo = cielo * (1 - t2) + arriba * t2
    n = ruido(H, W, 380, 6, semilla=7); banda = np.exp(-((alto - 0.3) / 0.32) ** 2) * 0.85 + 0.3
    cob = (np.clip((n * banda - 0.36) / 0.14, 0, 1) ** 0.8)[..., None]
    cielo = cielo * (1 - cob * 0.92) + 0.97 * cob * 0.92
    su, se = 0.6, math.radians(55)
LAT2 = lat[:, None] * np.ones((1, W))
cielo[LAT2 < 0] = horiz                                                    # abajo del horizonte: lo tapa el suelo
guardar(cielo, "cielo_aero.png")
# el sol para juego.rs (coordenadas del motor: Y arriba)
az = (su - 0.5) * 2 * math.pi
print("SOL = [%.3f, %.3f, %.3f]; HORIZONTE = [%.3f, %.3f, %.3f]" % (math.cos(se) * math.cos(az), math.sin(se), math.cos(se) * math.sin(az), *horiz))

# el cubemap
t = (np.arange(LADO) + 0.5) / LADO * 2 - 1; sc, tc = np.meshgrid(t, t)
for i, (x, y, z) in enumerate([(1 + 0 * sc, -tc, -sc), (-1 + 0 * sc, -tc, sc), (sc, 1 + 0 * sc, tc), (sc, -1 + 0 * sc, -tc), (sc, -tc, 1 + 0 * sc), (-sc, -tc, -1 + 0 * sc)]):
    nn = np.sqrt(x * x + y * y + z * z); x, y, z = x / nn, y / nn, z / nn
    cu = (0.5 + np.arctan2(z, x) / (2 * math.pi)) % 1.0 * W - 0.5; cv = np.arccos(np.clip(y, -1, 1)) / math.pi * H - 0.5
    x0 = np.floor(cu).astype(int); tx = (cu - x0)[..., None]; y0 = np.clip(np.floor(cv).astype(int), 0, H - 2); ty = np.clip(cv - y0, 0, 1)[..., None]
    a0 = cielo[y0, x0 % W] * (1 - tx) + cielo[y0, (x0 + 1) % W] * tx; a1 = cielo[y0 + 1, x0 % W] * (1 - tx) + cielo[y0 + 1, (x0 + 1) % W] * tx
    guardar(a0 * (1 - ty) + a1 * ty, f"cielo_{i}.png")

# ---------------------------------------------------------------- el vidrio desde adentro (esmerilado)
# lo que se ve desde el centro: con PANO=<carpeta> (examples/foto.rs con PANO=1: 4 vistas de 90 grados sólo de lo de
# afuera, a la altura del ojo) el campo de verdad —pasto, árboles, caminos— hasta 44 grados; arriba, el cielo
afuera = cielo.copy(); PANO = os.environ.get("PANO")
if PANO:
    caras = {y: np.asarray(Image.open(f"{PANO}/pano_{y}.png").convert("RGB"), np.float32) / 255 for y in (0, 90, 180, 270)}
    N = caras[0].shape[0]
    filas = np.nonzero(np.abs(lat) < math.radians(46))[0]
    LT = lat[filas][:, None] * np.ones((1, W)); AZ = np.ones((len(filas), 1)) * ((0.5 - u) * 2 * math.pi)[None, :]   # azimut del plano
    res = np.zeros(LT.shape + (3,))
    for y, img in caras.items():
        dl = (AZ - math.radians(y) + math.pi) % (2 * math.pi) - math.pi
        m = np.abs(dl) <= math.pi / 4 + 1e-6
        xs = -np.tan(dl); ys = np.tan(LT) / np.cos(dl)
        px = np.clip(((0.5 + 0.5 * xs) * N).astype(int), 0, N - 1); py = np.clip(((0.5 - 0.5 * ys) * N).astype(int), 0, N - 1)
        res[m] = img[py[m], px[m]]
    peso = np.clip((math.radians(46) - np.abs(LT)) / math.radians(6), 0, 1)[..., None]
    afuera[filas] = res * peso + afuera[filas] * (1 - peso)
    guardar(afuera, "afuera_360.png")
borroso = suave(afuera, 30)                                                # ~5 grados
GW, GH = 1024, 512
gu = (np.arange(GW) + 0.5) / GW; gv = (np.arange(GH) + 0.5) / GH
s = (1 - gv) * LARGO                                                      # de la base por la superficie
e = np.clip((s - FALDA) / R, 0, None)
ph = np.where(s < FALDA, s, FALDA + R * np.sin(e)); rh = np.where(s < FALDA, R, R * np.cos(e))
ve = np.arctan2(ph - OJO, rh)                                             # la elevación vista desde el ojo en el centro
phi = gu * 2 * math.pi                                                    # azimut del plano (x, y); el motor tiene z = -y
eu = (0.5 - phi / (2 * math.pi)) % 1.0
VE, EU = np.meshgrid(ve, eu, indexing="ij")
vista = borroso[np.clip(((0.5 - VE / math.pi) * H).astype(int), 0, H - 1), (EU * W).astype(int) % W]
# abajo del horizonte: el pasto (afuera del domo el suelo es verde), cada vez más metido en la bruma
PASTO_VISTO = np.array([0.50, 0.78, 0.30])
dist = OJO / np.tan(np.clip(-VE, 1e-3, None)); bruma = np.clip((dist - 60) / 540, 0, 1)[..., None]
suelo = PASTO_VISTO * (1 - bruma) + horiz * bruma
bajo = (np.clip(-VE / 0.02, 0, 1) * (VE < 0))[..., None] * (0.0 if PANO else 1.0)
vista = vista * (1 - bajo) + suelo * bajo
vista = suave(vista, 6)
vid = vista * np.array([0.74, 0.90, 1.0]) + np.array([0.07, 0.12, 0.17])
y, x = np.mgrid[0:GH, 0:GW] / np.array([GH, GW])[:, None, None]
franjas = np.exp(-((np.sin((x * 8 + y * 1.3) * math.pi) - 0.93) / 0.07) ** 2) * 0.07
brillo = np.exp(-((y - 0.10) / 0.08) ** 2) * 0.18
vid = np.clip(vid + (franjas + brillo)[..., None], 0, 1)
alfa = np.clip(0.5 + franjas * 0.5 + 0.12 * (y > 0.94), 0, 1)       # (afuera se ve, suave: igual que desde afuera)
img = Image.fromarray((np.dstack([vid, alfa]) * 255).astype(np.uint8), "RGBA")

def burbujas(img, n, rmin, rmax, alfa_borde, semilla, px_m_u, px_m_v, de_v=0.05, a_v=0.97):
    """burbujas del vidrio: un aro claro, el lado de abajo más oscuro y un puntito de brillo (redondas en metros)"""
    r = np.random.default_rng(semilla); capa = Image.new("RGBA", (img.width * 4, img.height * 4), (0, 0, 0, 0)); d = ImageDraw.Draw(capa)
    for _ in range(n):
        bu, bv = r.random(), de_v + r.random() * (a_v - de_v); rm = rmin + (rmax - rmin) * r.random() ** 2.5
        rx, ry = rm * px_m_u(bv) * 4, rm * px_m_v * 4; cx, cy = bu * capa.width, bv * capa.height
        for dx in (-capa.width, 0, capa.width):
            X = cx + dx
            d.ellipse([X - rx, cy - ry, X + rx, cy + ry], fill=(220, 240, 255, int(alfa_borde * 70)), outline=(255, 255, 255, int(alfa_borde * 255)), width=max(2, int(rx * 0.18)))
            d.arc([X - rx * 0.8, cy - ry * 0.8, X + rx * 0.8, cy + ry * 0.8], 20, 160, fill=(40, 90, 130, int(alfa_borde * 150)), width=max(2, int(rx * 0.12)))
            d.ellipse([X - rx * 0.55, cy - ry * 0.62, X - rx * 0.15, cy - ry * 0.22], fill=(255, 255, 255, int(alfa_borde * 255)))
    return Image.alpha_composite(img, capa.resize(img.size, Image.LANCZOS))

def px_m(ancho, vueltas):
    def f(bv):
        ee = max(0.0, ((1 - bv) * LARGO - FALDA) / R)
        return ancho / (2 * math.pi * R / vueltas * max(math.cos(ee), 0.25))
    return f
img = burbujas(img, 260, 0.05, 0.22, 0.75, 11, px_m(GW, 1), GH / LARGO, 0.08, 0.98)
img.save(f"{out}/vidrio_adentro.png")

# ---------------------------------------------------------------- el vidrio desde afuera (casi transparente, se repite 4 veces)
AW, AH = 512, 512
y, x = np.mgrid[0:AH, 0:AW] / np.array([AH, AW])[:, None, None]
col = np.array([0.46, 0.74, 0.92]) * (1 - 0.25 * y[..., None]) + np.array([0.28, 0.52, 0.70]) * 0.25 * y[..., None]
fr = np.exp(-((np.sin((x * 2 + y * 0.9) * math.pi) - 0.95) / 0.05) ** 2) * 0.38   # franjas de brillo
fr2 = np.exp(-((np.sin((x * 2 + y * 0.9 + 0.06) * math.pi) - 0.97) / 0.03) ** 2) * 0.3
arriba = np.exp(-((y - 0.16) / 0.10) ** 2) * 0.35
col = np.clip(col + (fr + fr2 + arriba)[..., None], 0, 1)
alfa = np.clip(0.42 + 0.14 * y + fr * 0.8 + fr2 * 0.8 + arriba * 0.5, 0, 0.95)
img = Image.fromarray((np.dstack([col, alfa]) * 255).astype(np.uint8), "RGBA")
img = burbujas(img, 70, 0.05, 0.24, 0.85, 12, px_m(AW, 4), AH / LARGO, 0.08, 0.98)
img.save(f"{out}/vidrio_afuera.png")

# ---------------------------------------------------------------- los nervios: vidrio grueso celeste (u = la vuelta del tubo, 0 = afuera)
cu = (np.arange(64) + 0.5) / 64
afuera = 0.5 + 0.5 * np.cos(cu * 2 * math.pi)
c = np.array([0.46, 0.71, 0.87])[None] * (1 - afuera[:, None]) + np.array([0.58, 0.83, 0.95])[None] * afuera[:, None]
c += np.exp(-((cu - 0.12) / 0.035) ** 2)[:, None] * 0.55 + np.exp(-((cu - 0.88) / 0.02) ** 2)[:, None] * 0.25
guardar(np.repeat(np.clip(c, 0, 1)[None], 16, 0), "costilla.png")
# la tela blanca de la cama (apenas una trama)
tr = ruido(128, 128, 32, 3, semilla=5)
guardar(np.dstack([0.90 + 0.05 * tr, 0.905 + 0.05 * tr, 0.915 + 0.05 * tr]), "cama.png")
# la sombra de contacto de la cama: un rectángulo redondeado muy suave (el quad mide 2,7 x 3,2 m; la cama 1,8 x 2,15)
q = (np.arange(128) + 0.5) / 128 * 2 - 1; QX, QY = np.meshgrid(q, q)
dx = np.maximum(np.abs(QX) - 0.52, 0) / 0.42; dy = np.maximum(np.abs(QY) - 0.55, 0) / 0.40
guardar(np.dstack([0.12 + 0 * QX, 0.2 + 0 * QX, 0.3 + 0 * QX, 0.5 * np.exp(-3.2 * (dx ** 2 + dy ** 2))]), "sombra_cama.png", "RGBA")
# el pasto de afuera: verde vivo (como un fondo de pantalla de los 2000), manchas suaves y miles de hojitas
# (se dibuja al doble y se achica, y cada hoja también del otro lado del borde: la textura se repite sin costura)
PW = 512; rp = np.random.default_rng(21)
m = ruido(PW, PW, 160, 5, semilla=31); m2 = ruido(PW, PW, 40, 3, semilla=32)
oscuro = np.array([0.15, 0.40, 0.07]); claro = np.array([0.38, 0.68, 0.16])
k = np.clip((m - 0.5) * 2.2 + 0.5 + (m2 - 0.5) * 0.6, 0, 1)[..., None]
base_p = oscuro * (1 - k) + claro * k
lienzo = Image.fromarray((base_p * 255).astype(np.uint8)).resize((PW * 2, PW * 2), Image.BICUBIC).convert("RGBA")
d = ImageDraw.Draw(lienzo); L2 = PW * 2
verdes = np.array([[0.20, 0.48, 0.08], [0.28, 0.58, 0.11], [0.36, 0.66, 0.14], [0.44, 0.74, 0.18], [0.52, 0.78, 0.22], [0.60, 0.80, 0.30], [0.16, 0.38, 0.07]])
for _ in range(36000):
    x0, y0 = rp.random() * L2, rp.random() * L2; ang = rp.random() * math.tau; lg = 8 + rp.random() * 22
    c = verdes[rp.integers(len(verdes))] * (0.85 + 0.3 * rp.random()); col = tuple(int(v * 255) for v in np.clip(c, 0, 1)) + (int(150 + rp.random() * 105),)
    x1, y1 = x0 + math.cos(ang) * lg, y0 + math.sin(ang) * lg
    for ox in (-L2, 0, L2):
        for oy in (-L2, 0, L2):
            if -40 < x0 + ox < L2 + 40 and -40 < y0 + oy < L2 + 40:
                d.line([(x0 + ox, y0 + oy), (x1 + ox, y1 + oy)], fill=col, width=int(1 + rp.random() * 2.5))
pasto = np.asarray(lienzo.convert("RGB").resize((PW, PW), Image.LANCZOS), np.float32) / 255
guardar(pasto, "pasto.png")
print("pasto: color medio", pasto.reshape(-1, 3).mean(0).round(3))
# el suelo blanco
p = ruido(128, 128, 64, 3, semilla=3)
guardar(np.dstack([0.94 + 0.03 * p, 0.955 + 0.03 * p, 0.97 + 0.02 * p]), "piso.png")
print("aero:", sorted(os.listdir(out)))
