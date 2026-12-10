#!/usr/bin/env python3
"""Activos de la decoración del Domo Aero, todo por código (sin fotos ni IA):
  - texturas: la cama (acolchado acolchonado, almohada, colchón, base tapizada), la alfombra redonda, plástico blanco y
    gris, el robot (cuerpo con paneles, la cara en dos cuadros: abierta y parpadeando, el brillo cian), la tele (pantalla
    transparente con NO SIGNAL en Inter Display), sombras de contacto, hojas, corteza y la mata de pasto
  - mallas procedurales (formato JXM1, ver `malla_bin`): dos árboles de hoja ancha (corteza + tarjetas de hojas) y un
    arbusto, con la normal de cada tarjeta mirando hacia afuera de la copa
  - de lejos: la imagen de cada árbol y del arbusto (rasterizador propio, sin perspectiva) para los carteles que miran
    al jugador
uso: deco.py <carpeta_salida>"""
import sys, os, math, struct, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
FUENTE = "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
FUENTE_M = "/usr/share/fonts/opentype/inter/InterDisplay-SemiBold.otf"

def guardar(a, nombre):
    a = np.clip(a, 0, 1); modo = "RGBA" if a.shape[2] == 4 else "RGB"
    Image.fromarray((a * 255 + 0.5).astype(np.uint8), modo).save(f"{out}/{nombre}")

def ruido(h, w, escala, oct=4, semilla=0):
    r = np.random.default_rng(semilla); tot = np.zeros((h, w)); amp = 1.0; s = 0
    for o in range(oct):
        gh, gw = max(2, int(h / escala * 2 ** o)), max(2, int(w / escala * 2 ** o))
        g = r.random((gh + 1, gw + 1)); g[:, -1] = g[:, 0]; g[-1, :] = g[0, :]
        img = Image.fromarray((g * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        tot += np.asarray(img, np.float32) / 255 * amp; s += amp; amp *= 0.5
    return tot / s

def malla_bin(nombre, p, n, uv, idx):
    """JXM1: 'JXM1', u32 vértices, u32 índices, f32 pos[3v], f32 normal[3v], f32 uv[2v], u32 índices"""
    p = np.asarray(p, np.float32); n = np.asarray(n, np.float32); uv = np.asarray(uv, np.float32); idx = np.asarray(idx, np.uint32)
    with open(f"{out}/{nombre}", "wb") as f:
        f.write(b"JXM1" + struct.pack("<II", len(p), len(idx)))
        f.write(p.tobytes()); f.write(n.tobytes()); f.write(uv.tobytes()); f.write(idx.tobytes())

# ===================================================================== la cama
T = 256
y, x = np.mgrid[0:T, 0:T] / T
# el acolchado: rombos acolchonados (cada costura un poco hundida y gris celeste, el medio inflado y claro)
d1 = np.abs(((x + y) * 4) % 1 - 0.5); d2 = np.abs(((x - y) * 4) % 1 - 0.5)
costura = np.minimum(0.5 - d1, 0.5 - d2)                                  # 0 sobre la costura, 0.5 en el medio del rombo
inflado = np.clip(costura / 0.5, 0, 1) ** 0.6
puntada = ((((x + y) * 4 * 14) % 1 < 0.55) * (0.5 - d1 < 0.025) + (((x - y) * 4 * 14) % 1 < 0.55) * (0.5 - d2 < 0.025)) > 0
tela = ruido(T, T, 8, 3, 1) * 0.04
base = 0.86 + 0.11 * inflado[..., None] + tela[..., None]
col = base * np.array([0.985, 0.99, 1.0])
col = np.where(puntada[..., None], np.array([0.74, 0.80, 0.86]), col)
guardar(col, "acolchado.png")
# la almohada: algodón con trama fina y un ribete celeste en el borde de la funda (la UV va de -1 a 1 por cara)
trama = (np.sin(x * T * math.pi) * np.sin(y * T * math.pi)) * 0.015 + ruido(T, T, 16, 3, 2) * 0.03
guardar(np.dstack([0.95 + trama, 0.955 + trama, 0.965 + trama]), "almohada.png")
# el colchón: blanco con rayas celestes finas
raya = (np.abs(((x * 8) % 1) - 0.5) < 0.06)[..., None]
guardar(np.where(raya, np.array([0.80, 0.90, 0.96]), np.array([0.95, 0.96, 0.97])) - ruido(T, T, 16, 2, 3)[..., None] * 0.03, "colchon.png")
# la base: tapizado gris celeste (trama de tela)
tw = (np.sin(x * T * 2 * math.pi / 2) > 0) ^ (np.sin(y * T * 2 * math.pi / 2) > 0)
guardar(np.array([0.70, 0.80, 0.85]) * (0.93 + 0.07 * tw[..., None]) + ruido(T, T, 24, 3, 4)[..., None] * 0.05, "base_cama.png")
# la alfombra redonda: anillos blanco, celeste y azul con pelo (la UV va del centro al borde)
q = (np.arange(T) + 0.5) / T * 2 - 1; QX, QY = np.meshgrid(q, q); rr = np.sqrt(QX ** 2 + QY ** 2)
anillos = [(0.0, [0.96, 0.98, 0.99]), (0.70, [0.78, 0.91, 0.97]), (0.76, [0.96, 0.98, 0.99]), (0.86, [0.62, 0.84, 0.95]), (0.93, [0.96, 0.98, 0.99])]
col = np.zeros((T, T, 3))
for r0, c in anillos: col[rr >= r0] = c
pelo = ruido(T, T, 4, 2, 5)[..., None] * 0.08 + ruido(T, T, 1.5, 1, 6)[..., None] * 0.05
guardar(col * (0.92 + pelo), "alfombra.png")

# ===================================================================== plásticos, robot y tele
# plástico blanco brillante y gris de las uniones (la UV de los tubos da la vuelta: el brillo en u ~ 0.1)
u = (np.arange(64) + 0.5) / 64
brillo = np.exp(-((u - 0.12) / 0.05) ** 2) * 0.12
guardar(np.repeat((np.array([0.90, 0.92, 0.94])[None] + brillo[:, None])[None], 16, 0), "plastico.png")
guardar(np.repeat((np.array([0.40, 0.44, 0.48])[None] + brillo[:, None] * 2)[None], 16, 0), "gris.png")
# el cuerpo del robot (u: la vuelta, v: de adelante —el cuello— a atrás —el propulsor—): paneles blancos y celestes,
# una franja naranja atrás, con líneas finas gris oscuro entre paneles (como un dibujo)
CW, CH = 256, 128
y, x = np.mgrid[0:CH, 0:CW] / np.array([CH, CW])[:, None, None]
col = np.ones((CH, CW, 3)) * np.array([0.93, 0.94, 0.96])
celda = (np.floor(x * 6) + np.floor(y * 3)) % 2
col[(celda > 0) & (y > 0.28) & (y < 0.72)] = [0.62, 0.76, 0.90]
col[(y > 0.72) & (y < 0.88)] = [0.93, 0.60, 0.30]
col[(y > 0.72) & (y < 0.88) & ((np.floor(x * 6) % 2) > 0)] = [0.93, 0.94, 0.96]
lineas = (np.abs((x * 6) % 1 - 0.5) > 0.47) & (y > 0.28) | (np.abs(y - 0.28) < 0.012) | (np.abs(y - 0.72) < 0.012) | (np.abs(y - 0.88) < 0.012)
col[lineas] = [0.30, 0.34, 0.40]
guardar(col, "robot_cuerpo.png")
# la cara: pantalla azul noche con líneas; ojos grandes y bajos (dos brillos cada uno), mejillas rosadas y una boquita;
# dos cuadros: abiertos | parpadeo feliz (^ ^)
cara = Image.new("RGBA", (512, 256), (10, 18, 34, 255)); d = ImageDraw.Draw(cara)
for k, abierto in enumerate([True, False]):
    ox = k * 256
    for yy in range(0, 256, 4): d.line([(ox, yy), (ox + 255, yy)], fill=(16, 28, 50, 255))
    for cx in (84, 172):
        if abierto:
            d.ellipse([ox + cx - 30, 86, ox + cx + 30, 160], fill=(90, 236, 250, 255))
            d.ellipse([ox + cx - 20, 98, ox + cx + 4, 126], fill=(235, 255, 255, 255))
            d.ellipse([ox + cx + 8, 136, ox + cx + 18, 148], fill=(210, 255, 255, 255))
        else:
            d.arc([ox + cx - 28, 104, ox + cx + 28, 150], 200, 340, fill=(90, 236, 250, 255), width=9)
        bx_ = cx - 26 if cx < 128 else cx + 26
        d.ellipse([ox + bx_ - 20, 166, ox + bx_ + 20, 186], fill=(255, 140, 185, 170))
    d.arc([ox + 114, 150, ox + 142, 176], 20, 160, fill=(90, 236, 250, 255), width=7)
brillo_c = cara.filter(ImageFilter.GaussianBlur(5))
cara = Image.alpha_composite(Image.blend(cara, brillo_c, 0.3), Image.new("RGBA", cara.size, (0, 0, 0, 0)))
cara.convert("RGB").save(f"{out}/robot_cara.png")
# el brillo cian (propulsor, punta de la antena) y el orbe de la lámpara
g = np.clip(1 - rr, 0, 1)
guardar(np.dstack([0.55 + 0.45 * g, 0.92 + 0.08 * g, 1.0 + 0 * g]), "brillo.png")
guardar(np.dstack([0.85 + 0.15 * g, 0.95 + 0.05 * g, 1.0 + 0 * g]), "orbe.png")
# la burbuja (cartel que mira a la cámara): casi transparente adentro, el borde tornasolado y un brillo arriba a la izquierda
B = 128; q2 = (np.arange(B) + 0.5) / B * 2 - 1; BX, BY = np.meshgrid(q2, q2); br = np.sqrt(BX ** 2 + BY ** 2); ang = np.arctan2(BY, BX)
borde = np.exp(-((br - 0.88) / 0.07) ** 2) * (br < 0.97) + np.clip((br - 0.55) / 0.4, 0, 1) ** 3 * 0.35 * (br < 0.95)
tor = np.dstack([0.75 + 0.25 * np.sin(ang * 2 + 0.0), 0.85 + 0.15 * np.sin(ang * 2 + 2.1), 0.95 + 0.05 * np.sin(ang * 2 + 4.2)])
luz = np.exp(-(((BX + 0.38) / 0.16) ** 2 + ((BY + 0.42) / 0.10) ** 2)) * 0.95 + np.exp(-(((BX - 0.42) / 0.06) ** 2 + ((BY - 0.40) / 0.06) ** 2)) * 0.6
al = np.clip(0.06 * (br < 0.95) + borde * 0.7 + luz, 0, 1)
col = np.clip(tor * (1 - luz[..., None]) + luz[..., None], 0, 1)
guardar(np.dstack([col, al]), "burbuja.png")
# sombras de contacto redondas
guardar(np.dstack([0.12 + 0 * rr, 0.2 + 0 * rr, 0.3 + 0 * rr, 0.55 * np.clip(1 - rr, 0, 1) ** 1.6]), "sombra_redonda.png")

# la pantalla de la tele: borde celeste petróleo, adentro celeste claro, los dos transparentes; NO SIGNAL en blanco
TWW, THH = 512, 288
tele = Image.new("RGBA", (TWW * 2, THH * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(tele)
d.rectangle([0, 0, TWW * 2, THH * 2], fill=(28, 104, 140, 200))
d.rounded_rectangle([44, 40, TWW * 2 - 44, THH * 2 - 40], radius=18, fill=(60, 140, 190, 165))
f1 = ImageFont.truetype(FUENTE, 104); f2 = ImageFont.truetype(FUENTE_M, 30)
texto = "NO SIGNAL"
# (espaciado de letras a mano: Inter Display con aire, más elegante)
ancho = sum(d.textlength(c, font=f1) for c in texto) + 10 * (len(texto) - 1)
glow = Image.new("RGBA", tele.size, (0, 0, 0, 0)); dg = ImageDraw.Draw(glow)
xx = (TWW * 2 - ancho) / 2
for c in texto:
    dg.text((xx, THH - 62), c, font=f1, fill=(200, 245, 255, 255)); xx += d.textlength(c, font=f1) + 10
glow = glow.filter(ImageFilter.GaussianBlur(10))
tele = Image.alpha_composite(tele, glow)
d = ImageDraw.Draw(tele); xx = (TWW * 2 - ancho) / 2
for c in texto:
    d.text((xx, THH - 62), c, font=f1, fill=(255, 255, 255, 245)); xx += d.textlength(c, font=f1) + 10
sub = "HDMI 1"; d.text(((TWW * 2 - d.textlength(sub, font=f2)) / 2, THH + 64), sub, font=f2, fill=(235, 250, 255, 200))
d.rounded_rectangle([TWW - 150, THH + 52, TWW + 150, THH + 108], radius=28, outline=(235, 250, 255, 150), width=3)
tele.resize((TWW, THH), Image.LANCZOS).save(f"{out}/tele.png")

# el fondo de la pantalla de la tele (transparente): degradé petróleo a azul, líneas, viñeta y barras de color pálidas arriba
fondo = np.zeros((288, 512, 4)); fy, fx = np.mgrid[0:288, 0:512] / np.array([288, 512])[:, None, None]
fondo[..., :3] = np.array([0.20, 0.55, 0.72]) * (1 - fy[..., None]) + np.array([0.10, 0.30, 0.55]) * fy[..., None]
fondo[..., :3] *= (0.92 + 0.08 * (np.arange(288) % 4 < 2))[:, None, None]
barras = [[0.95, 0.95, 0.95], [0.95, 0.92, 0.55], [0.55, 0.90, 0.95], [0.55, 0.88, 0.55], [0.92, 0.55, 0.85], [0.92, 0.55, 0.55], [0.55, 0.60, 0.92]]
zona = fy < 0.12
for k, c in enumerate(barras): fondo[zona & (fx >= k / 7) & (fx < (k + 1) / 7), :3] = np.array(c) * 0.9
vin = 1 - ((fx - 0.5) ** 2 + (fy - 0.5) ** 2) * 0.9
fondo[..., 3] = np.clip(0.8 * vin + 0.15 * zona, 0, 1); fondo[..., :3] *= vin[..., None] * 0.15 + 0.85
guardar(fondo, "tele_fondo.png")
# el cartel que rebota (como el logo del DVD): píldora con borde, un ícono de antena y NO SIGNAL
CW2, CH2 = 512, 160; cart = Image.new("RGBA", (CW2, CH2), (0, 0, 0, 0)); d = ImageDraw.Draw(cart)
d.rounded_rectangle([6, 6, CW2 - 6, CH2 - 6], radius=72, fill=(255, 255, 255, 60), outline=(255, 255, 255, 235), width=6)
d.line([(70, 112), (92, 62), (114, 112)], fill=(255, 255, 255, 240), width=7); d.ellipse([84, 48, 100, 64], outline=(255, 255, 255, 240), width=5)
f3 = ImageFont.truetype(FUENTE, 52); anch = sum(d.textlength(c, font=f3) + 4 for c in "NO SIGNAL") - 4; xx = 140 + (CW2 - 40 - 140 - anch) / 2
for c in "NO SIGNAL": d.text((xx, CH2 / 2), c, font=f3, fill=(255, 255, 255, 250), anchor="lm"); xx += d.textlength(c, font=f3) + 4
glow = cart.filter(ImageFilter.GaussianBlur(6)); cart = Image.alpha_composite(glow, cart)
cart.save(f"{out}/tele_cartel.png")
# la cabecera: tapizado celeste pálido acolchonado en rombos con botones (1 vuelta = 0,5 m)
y, x = np.mgrid[0:T, 0:T] / T
d1 = np.abs(((x + y) * 3) % 1 - 0.5); d2 = np.abs(((x - y) * 3) % 1 - 0.5); cst = np.minimum(0.5 - d1, 0.5 - d2)
inf = np.clip(cst / 0.5, 0, 1) ** 0.5
bx = ((x * 3) % 1 - 0.5); by = (((y * 3) + 0.5) % 1 - 0.5); boton = np.exp(-(bx ** 2 + by ** 2) / 0.004)
cab = np.array([0.72, 0.86, 0.92]) * (0.78 + 0.22 * inf[..., None]) - boton[..., None] * 0.25 + ruido(T, T, 10, 3, 12)[..., None] * 0.04
guardar(cab, "cabecera.png")
# la manta tejida celeste: trenzas verticales (punto ochos) y trama
tr = np.abs(np.sin(x * math.pi * 8)) ** 0.5 * (0.8 + 0.2 * np.abs(np.sin((y * 16 + np.floor(x * 8) * 0.5) * math.pi)))
manta = np.array([0.46, 0.80, 0.90]) * (0.75 + 0.25 * tr[..., None]) + ruido(T, T, 6, 3, 13)[..., None] * 0.05
guardar(manta, "manta.png")

# ===================================================================== el campo: hojas, corteza, matas
L = 256
hojas = Image.new("RGBA", (L * 2, L * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(hojas); rng = np.random.default_rng(7)
verdes = np.array([[0.20, 0.42, 0.10], [0.27, 0.52, 0.12], [0.33, 0.60, 0.15], [0.40, 0.66, 0.18], [0.48, 0.72, 0.22]])
hs = []
for _ in range(170):
    r = min(abs(rng.normal(0, 0.5)), 0.95); a = rng.random() * math.tau
    hs.append((L + math.cos(a) * r * L * 0.8, L + math.sin(a) * r * L * 0.8, rng.random() * math.tau, 30 + rng.random() * 24, rng.integers(len(verdes)), r))
hs.sort(key=lambda h: -h[5])                                               # las de afuera primero (abajo), el centro encima
for cx, cy, a, lg, k, r in hs:
    c = verdes[k] * (0.9 + 0.2 * rng.random()); an = lg * 0.42
    pts = [(cx + math.cos(a) * lg * t - math.sin(a) * an * math.sin(math.pi * t) * s, cy + math.sin(a) * lg * t + math.cos(a) * an * math.sin(math.pi * t) * s)
           for s in (1, -1) for t in (np.linspace(0, 1, 9) if s == 1 else np.linspace(1, 0, 9))]
    d.polygon(pts, fill=tuple(int(v * 255) for v in np.clip(c, 0, 1)) + (255,))
    d.line([(cx, cy), (cx + math.cos(a) * lg * 0.9, cy + math.sin(a) * lg * 0.9)], fill=tuple(int(v * 255) for v in np.clip(c * 1.25, 0, 1)) + (255,), width=2)
hojas = hojas.resize((L, L), Image.LANCZOS); hojas.save(f"{out}/hojas.png")
HOJAS = np.asarray(hojas, np.float32) / 255
# corteza: vetas verticales marrón grisáceo (se repite)
n1 = ruido(256, 128, 6, 3, 8); n2 = np.repeat(ruido(16, 128, 2, 2, 9), 16, 0)
cort = np.array([0.36, 0.28, 0.21]) * (0.75 + 0.35 * n1[..., None]) * (0.85 + 0.3 * n2[..., None])
guardar(cort, "corteza.png"); CORTEZA = np.clip(cort, 0, 1)
# la mata de pasto: hojitas finas que salen de abajo al centro, oscuras abajo y claras en la punta
M = 128; mata = Image.new("RGBA", (M * 2, M * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(mata)
for _ in range(34):
    bx = M + rng.normal(0, 22); lg = (0.45 + rng.random() * 0.5) * M * 2 * 0.92; inc = rng.normal(0, 0.35); anc = 3 + rng.random() * 4
    c0 = np.array([0.20, 0.45, 0.08]); c1 = np.array([0.52, 0.80, 0.24]) * (0.85 + 0.25 * rng.random())
    for s in range(10):
        t0, t1 = s / 10, (s + 1) / 10
        p = lambda t: (bx + math.sin(inc) * lg * t + inc * 30 * t * t, M * 2 - lg * t)
        a0, a1 = anc * (1 - t0), anc * (1 - t1)
        (x0, y0), (x1, y1) = p(t0), p(t1)
        c = c0 * (1 - t1) + c1 * t1
        d.polygon([(x0 - a0, y0), (x0 + a0, y0), (x1 + a1, y1), (x1 - a1, y1)], fill=tuple(int(v * 255) for v in np.clip(c, 0, 1)) + (255,))
mata.resize((M, M), Image.LANCZOS).save(f"{out}/mata.png")

# ===================================================================== árboles y arbusto procedurales
def tubo(V, N, U, I, pts, rad, lados=7, v0=0.0):
    """tubo antihorario visto desde afuera (como malla.rs): anillos con marcos por la tangente"""
    pts = np.asarray(pts, np.float32); n = len(pts); k0 = len(V); largo = v0
    ref = np.array([1.0, 0.0, 0.0])
    for i in range(n):
        t = pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]; t /= np.linalg.norm(t) + 1e-9
        if abs(np.dot(ref, t)) > 0.9: ref = np.array([0.0, 0.0, 1.0])
        ax = ref - t * np.dot(ref, t); ax /= np.linalg.norm(ax); bx = np.cross(t, ax); ref = ax
        if i > 0: largo += np.linalg.norm(pts[i] - pts[i - 1])
        for l in range(lados + 1):
            th = l / lados * math.tau; dd = ax * math.cos(th) + bx * math.sin(th)
            V.append(pts[i] + dd * rad[i]); N.append(dd); U.append([l / lados, largo / 1.5])
    fila = lados + 1
    for f in range(n - 1):
        for l in range(lados):
            a = k0 + f * fila + l; b = a + fila
            I.extend([a, a + 1, b, a + 1, b + 1, b])

def tarjeta(V, N, U, I, c, tam, rng, centro):
    """una tarjeta de hojas (dos triángulos) con orientación al azar y la normal de la copa (desde su centro)"""
    nrm = rng.normal(size=3); nrm[1] = abs(nrm[1]) * 0.6; nrm /= np.linalg.norm(nrm)
    a = np.cross(nrm, [0, 1, 0] if abs(nrm[1]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(nrm, a)
    rot = rng.random() * math.tau; a, b = a * math.cos(rot) + b * math.sin(rot), -a * math.sin(rot) + b * math.cos(rot)
    cn = c - centro; cn[1] = cn[1] * 0.7 + 0.8; cn /= np.linalg.norm(cn) + 1e-9
    k = len(V); h = tam / 2
    for (s, t), uv in zip([(-1, -1), (1, -1), (1, 1), (-1, 1)], [(0, 1), (1, 1), (1, 0), (0, 0)]):
        V.append(c + a * s * h + b * t * h); N.append(cn); U.append(uv)
    I.extend([k, k + 1, k + 2, k, k + 2, k + 3])

def arbol(semilla, alto_tronco, ramas, abre, largo, copa_tam):
    rng = np.random.default_rng(semilla)
    CV, CN, CU, CI = [], [], [], []; HV, HN, HU, HI = [], [], [], []
    puntas = []
    def rama(p0, dirc, lg, r0, r1, nivel):
        n = 5; pts = []; rad = []; dd = dirc / np.linalg.norm(dirc); p = np.array(p0, np.float32)
        for i in range(n + 1):
            pts.append(p.copy()); rad.append(r0 + (r1 - r0) * i / n)
            dd = dd + rng.normal(0, 0.12, 3) + np.array([0, 0.05, 0]); dd /= np.linalg.norm(dd); p = p + dd * lg / n
        tubo(CV, CN, CU, CI, pts, rad, 7 if nivel == 0 else 5)
        fin = pts[-1]
        if nivel >= 2:
            puntas.append(fin); return
        hijos = 2 if nivel == 1 else ramas
        for h in range(hijos):
            az = rng.random() * math.tau if nivel == 0 else math.atan2(dd[2], dd[0]) + (h - 0.5) * 1.6 + rng.normal(0, 0.3)
            el = math.radians(abre + rng.normal(0, 8)) if nivel == 0 else math.radians(25 + rng.random() * 30)
            nd = np.array([math.sin(el) * math.cos(az), math.cos(el), math.sin(el) * math.sin(az)])
            q = pts[3] if (nivel == 1 and h == 0) else fin
            rama(q, nd, lg * (0.62 + rng.random() * 0.15), r1 * 0.95, r1 * 0.45, nivel + 1)
            if nivel == 1: puntas.append(np.array(pts[3]))
    rama([0, 0, 0], np.array([0.05, 1, 0.03]), alto_tronco, 0.30, 0.20, -1 + 1) if False else None
    # el tronco y la primera horquilla
    tronco = [np.array([0.0, 0.0, 0.0])]; rad = [0.34]
    dd = np.array([0.0, 1.0, 0.0]); p = np.array([0.0, 0.0, 0.0])
    for i in range(6):
        dd = dd + rng.normal(0, 0.05, 3); dd /= np.linalg.norm(dd); p = p + dd * alto_tronco / 6; tronco.append(p.copy()); rad.append(0.30 - 0.1 * (i + 1) / 6)
    tubo(CV, CN, CU, CI, tronco, rad, 8)
    for h in range(ramas):
        az = h / ramas * math.tau + rng.normal(0, 0.4); el = math.radians(abre + rng.normal(0, 8))
        rama(tronco[-1] - dd * 0.2, np.array([math.sin(el) * math.cos(az), math.cos(el), math.sin(el) * math.sin(az)]), largo, 0.19, 0.11, 0)
    pts = np.array(puntas); centro = pts.mean(0); centro[1] = pts[:, 1].mean() * 0.95
    for c in puntas:
        for _ in range(5):
            tarjeta(HV, HN, HU, HI, np.asarray(c, np.float32) + rng.normal(0, 0.55, 3), copa_tam * (0.9 + 0.4 * rng.random()), rng, centro)
    # relleno de la copa (redonda y tupida, que no se vea el cielo por el medio): un elipsoide alrededor del centro
    ext = np.maximum(np.abs(pts - centro).max(0), 1.0)
    for _ in range(len(puntas) * 3):
        d = rng.normal(size=3); d /= np.linalg.norm(d); c = centro + d * ext * (0.35 + 0.6 * rng.random() ** 0.5) * np.array([1.0, 0.8, 1.0])
        tarjeta(HV, HN, HU, HI, c, copa_tam * 1.15, rng, centro)
    return (CV, CN, CU, CI), (HV, HN, HU, HI)

def arbusto(semilla, radio, n):
    rng = np.random.default_rng(semilla); HV, HN, HU, HI = [], [], [], []
    centro = np.array([0.0, radio * 0.35, 0.0])
    for _ in range(n):
        d = rng.normal(size=3); d[1] = abs(d[1]) * 0.8 + 0.1; d /= np.linalg.norm(d)
        c = centro + d * radio * (0.55 + 0.45 * rng.random())
        tarjeta(HV, HN, HU, HI, c, radio * (0.9 + 0.4 * rng.random()), rng, centro)
    return HV, HN, HU, HI

# ---- el rasterizador de las imágenes de lejos (vista de costado, sin perspectiva, con profundidad y luz suave)
SOL = np.array([-0.45, 0.75, 0.48]); SOL /= np.linalg.norm(SOL)
def imagen_de_lejos(partes, tam, nombre):
    todos = np.concatenate([np.asarray(p[0], np.float32) for p in partes])
    x0, x1 = todos[:, 0].min(), todos[:, 0].max(); y0, y1 = 0.0, todos[:, 1].max()
    lado = max(x1 - x0, y1 - y0) * 1.04; cx = (x0 + x1) / 2
    W = tam; img = np.zeros((W, W, 4), np.float32); zb = np.full((W, W), -1e9, np.float32)
    def px(p): return np.stack([(p[:, 0] - cx) / lado * W + W / 2, (lado - p[:, 1]) / lado * W - (lado - (y1 - y0)) / lado * W * 0.0], 1)
    for V, N, U, I, tex, es_hoja in partes:
        V = np.asarray(V, np.float32); N = np.asarray(N, np.float32); U = np.asarray(U, np.float32); I = np.asarray(I).reshape(-1, 3)
        P = px(V); Z = V[:, 2]
        luz = np.clip(N @ SOL, 0, 1) * 0.55 + 0.45 + 0.12 * N[:, 1]
        for t in I:
            a, b, c = P[t]; minx, maxx = int(max(0, min(a[0], b[0], c[0]))), int(min(W - 1, max(a[0], b[0], c[0]) + 1))
            miny, maxy = int(max(0, min(a[1], b[1], c[1]))), int(min(W - 1, max(a[1], b[1], c[1]) + 1))
            if minx > maxx or miny > maxy: continue
            yy, xx = np.mgrid[miny:maxy + 1, minx:maxx + 1] + 0.5
            den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(den) < 1e-6: continue
            w0 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den
            w1 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den; w2 = 1 - w0 - w1
            m = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
            if not m.any(): continue
            z = w0 * Z[t[0]] + w1 * Z[t[1]] + w2 * Z[t[2]]
            uv = w0[..., None] * U[t[0]] + w1[..., None] * U[t[1]] + w2[..., None] * U[t[2]]
            th, tw = tex.shape[:2]
            tx = np.clip((uv[..., 0] % 1) * tw, 0, tw - 1).astype(int); ty = np.clip((uv[..., 1] % 1) * th, 0, th - 1).astype(int)
            s = tex[ty, tx]; al = s[..., 3] if s.shape[-1] == 4 else np.ones(m.shape)
            m &= (al > 0.5) & (z > zb[miny:maxy + 1, minx:maxx + 1])
            if not m.any(): continue
            l = w0 * luz[t[0]] + w1 * luz[t[1]] + w2 * luz[t[2]]
            col = s[..., :3] * l[..., None]
            zb[miny:maxy + 1, minx:maxx + 1][m] = z[m]
            img[miny:maxy + 1, minx:maxx + 1][m] = np.concatenate([col, np.ones(m.shape + (1,))], -1)[m]
    Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8), "RGBA").save(f"{out}/{nombre}")
    return float(lado), float(cx)

tamanos = {}
for nombre, sem, tr, ra, ab, lg, ct in [("arbol_a", 11, 2.6, 4, 38, 3.0, 1.9), ("arbol_b", 23, 3.2, 3, 26, 3.4, 1.7)]:
    (CV, CN, CU, CI), (HV, HN, HU, HI) = arbol(sem, tr, ra, ab, lg, ct)
    malla_bin(f"{nombre}_corteza.bin", CV, CN, CU, CI); malla_bin(f"{nombre}_hojas.bin", HV, HN, HU, HI)
    lado, cx = imagen_de_lejos([(CV, CN, CU, CI, CORTEZA, False), (HV, HN, HU, HI, HOJAS, True)], 256, f"{nombre}_lejos.png")
    tamanos[nombre] = (lado, cx); print(nombre, "corteza", len(CI) // 3, "hojas", len(HI) // 3, "triángulos; imagen de", round(lado, 2), "m")
HV, HN, HU, HI = arbusto(5, 1.0, 44)
malla_bin("arbusto_hojas.bin", HV, HN, HU, HI)
lado, cx = imagen_de_lejos([(HV, HN, HU, HI, HOJAS, True)], 128, "arbusto_lejos.png"); tamanos["arbusto"] = (lado, cx)
print("arbusto", len(HI) // 3, "triángulos; imagen de", round(lado, 2), "m")
with open(f"{out}/lejos.txt", "w") as f:
    for k, (l, c) in tamanos.items(): f.write(f"{k} {l:.3f} {c:.3f}\n")
print("deco:", sorted(os.listdir(out)))
