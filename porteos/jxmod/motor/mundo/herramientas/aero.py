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
  - costilla.png, cama.png, luz_domo.png, piso.png: los nervios de vidrio, la tela blanca, la luz celeste en el piso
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

# ---------------------------------------------------------------- el cielo (equirect W x H: u = 0.5 + atan2(z, x) / 2pi)
v = (np.arange(H) + 0.5) / H; lat = (0.5 - v) * math.pi
u = (np.arange(W) + 0.5) / W
if FOTO:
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
borroso = suave(cielo, 30)                                                # ~5 grados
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
piso_c = np.array([0.93, 0.95, 0.97]); bajo = (np.clip(-VE / 0.05, 0, 1) * (VE < 0))[..., None]
vista = vista * (1 - bajo) + (piso_c * 0.85 + horiz * 0.15) * bajo
vista = suave(vista, 6)
vid = vista * np.array([0.74, 0.90, 1.0]) + np.array([0.07, 0.12, 0.17])
y, x = np.mgrid[0:GH, 0:GW] / np.array([GH, GW])[:, None, None]
franjas = np.exp(-((np.sin((x * 8 + y * 1.3) * math.pi) - 0.93) / 0.07) ** 2) * 0.07
brillo = np.exp(-((y - 0.10) / 0.08) ** 2) * 0.18
vid = np.clip(vid + (franjas + brillo)[..., None], 0, 1)
alfa = np.clip(0.88 + franjas * 0.5 + 0.06 * (y > 0.94), 0, 1)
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
c = np.array([0.30, 0.56, 0.72])[None] * (1 - afuera[:, None]) + np.array([0.52, 0.78, 0.92])[None] * afuera[:, None]
c += np.exp(-((cu - 0.12) / 0.035) ** 2)[:, None] * 0.55 + np.exp(-((cu - 0.88) / 0.02) ** 2)[:, None] * 0.25
guardar(np.repeat(np.clip(c, 0, 1)[None], 16, 0), "costilla.png")
# la tela blanca de la cama (apenas una trama)
tr = ruido(128, 128, 32, 3, semilla=5)
guardar(np.dstack([0.90 + 0.05 * tr, 0.905 + 0.05 * tr, 0.915 + 0.05 * tr]), "cama.png")
# la luz celeste que pasa por el vidrio y tiñe el piso de adentro (más fuerte cerca de la pared)
q = (np.arange(128) + 0.5) / 128 * 2 - 1; QX, QY = np.meshgrid(q, q); rr = np.sqrt(QX ** 2 + QY ** 2)
a = np.clip(0.16 + 0.22 * rr ** 3, 0, 1) * np.clip((1.0 - rr) / 0.03, 0, 1)
guardar(np.dstack([0.40 + 0 * rr, 0.72 + 0 * rr, 0.95 + 0 * rr, a]), "luz_domo.png", "RGBA")
# la sombra de contacto de la cama: un rectángulo redondeado muy suave (el quad mide 2,7 x 3,2 m; la cama 1,8 x 2,15)
q = (np.arange(128) + 0.5) / 128 * 2 - 1; QX, QY = np.meshgrid(q, q)
dx = np.maximum(np.abs(QX) - 0.52, 0) / 0.42; dy = np.maximum(np.abs(QY) - 0.55, 0) / 0.40
guardar(np.dstack([0.12 + 0 * QX, 0.2 + 0 * QX, 0.3 + 0 * QX, 0.5 * np.exp(-3.2 * (dx ** 2 + dy ** 2))]), "sombra_cama.png", "RGBA")
# el suelo blanco
p = ruido(128, 128, 64, 3, semilla=3)
guardar(np.dstack([0.94 + 0.03 * p, 0.955 + 0.03 * p, 0.97 + 0.02 * p]), "piso.png")
print("aero:", sorted(os.listdir(out)))
