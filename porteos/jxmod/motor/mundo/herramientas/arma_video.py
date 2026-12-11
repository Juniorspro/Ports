#!/usr/bin/env python3
"""Un video de IA de la mano con la pistola (fondo verde, empieza y termina en la pose de sostenerla) → animación por
cuadros: activos/<nombre>.png (un atlas de cuadros en grilla) y activos/<nombre>.txt (cuántos cuadros, columnas, y la caja
de los cuadros respecto de la pose de sostener).

uso: arma_video.py <video.mp4> <nombre> [cps=12] [ancho=176] [desde=0] [hasta=fin] [quieta=0]
(quieta=1: además guarda el primer cuadro —la pose de sostener— como activos/arma_mano.png, con la misma densidad de píxeles)

- se sacan los cuadros a `cps` por segundo (12: el paso de animación de la PS1) y se quedan sólo los que se mueven: los
  del principio y del final iguales a la pose quieta se recortan (dejando uno);
- el verde de croma se saca como en verde.py; todos los cuadros se recortan con la MISMA caja (la unión de lo que ocupa la
  mano en todo el video), así no saltan;
- la caja se guarda relativa a la caja de la mano en el primer cuadro (la pose de sostener): el juego pone esa pose donde
  va la mano quieta y el resto en su lugar.
"""
import sys, os, subprocess, tempfile, glob
import numpy as np
from PIL import Image, ImageFilter

src, nombre = sys.argv[1], sys.argv[2]
cps = float(sys.argv[3]) if len(sys.argv) > 3 else 12.0
ancho = int(sys.argv[4]) if len(sys.argv) > 4 else 176
desde = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0
hasta = float(sys.argv[6]) if len(sys.argv) > 6 else 1e9
quieta = len(sys.argv) > 7 and sys.argv[7] == '1'
act = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "activos")

with tempfile.TemporaryDirectory() as d:
    subprocess.run(["ffmpeg", "-loglevel", "error", "-i", src, "-vf", f"fps={cps}", f"{d}/%04d.png"], check=True)
    fs = sorted(glob.glob(f"{d}/*.png"))
    ims = [np.asarray(Image.open(f).convert("RGB"), np.float32) / 255 for f in fs]
# (la pose quieta de referencia: siempre el cuadro 0 del video, aunque la animación empiece después)
im0 = ims[0]
ims = [im for k, im in enumerate(ims) if desde <= k / cps <= hasta]

def clave(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    al = np.clip(1 - (g - np.maximum(r, b) - 0.1) / 0.2, 0, 1)
    al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)), np.float32) / 255
    return np.dstack([r, np.minimum(g, np.maximum(r, b) * 0.98), b]), al

claves = [clave(a) for a in ims]
# (los cuadros quietos del principio y del final: casi iguales al primero / al último)
def dif(a, b): return float(np.abs(a[1] - b[1]).mean())
i0 = 0
while i0 + 1 < len(claves) and dif(claves[i0 + 1], claves[0]) < 0.004: i0 += 1
i1 = len(claves) - 1
while i1 - 1 > i0 and dif(claves[i1 - 1], claves[-1]) < 0.004: i1 -= 1
claves = claves[max(0, i0 - 1):i1 + 1] if i0 > 0 else claves[:i1 + 1]
H, W = claves[0][1].shape
def caja(al):
    ys, xs = np.where(al > 0.5)
    return (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1) if len(xs) else (0, 0, W, H)
b0 = caja(clave(im0)[1])
u = [caja(al) for _, al in claves]
U = (min(c[0] for c in u), min(c[1] for c in u), max(c[2] for c in u), max(c[3] for c in u))
fw = ancho; fh = int(round((U[3] - U[1]) * ancho / (U[2] - U[0])))
cols = min(len(claves), max(1, int(2048 // fw))); filas = (len(claves) + cols - 1) // cols
atlas = Image.new("RGBA", (cols * fw, filas * fh))
for k, (rgb, al) in enumerate(claves):
    rgb, al = rgb[U[1]:U[3], U[0]:U[2]], al[U[1]:U[3], U[0]:U[2]]
    p = np.dstack([rgb * al[..., None], al])
    q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((fw, fh), Image.BOX), np.float32) / 255
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
    c = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    c.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
    atlas.paste(c, ((k % cols) * fw, (k // cols) * fh))
atlas.save(os.path.join(act, f"{nombre}.png"))
if quieta:
    rgb, al = claves[0][0][b0[1]:b0[3], b0[0]:b0[2]], claves[0][1][b0[1]:b0[3], b0[0]:b0[2]]
    qw = int(round((b0[2] - b0[0]) * fw / (U[2] - U[0]))); qh = int(round((b0[3] - b0[1]) * fw / (U[2] - U[0])))
    p = np.dstack([rgb * al[..., None], al])
    q = np.asarray(Image.fromarray((p * 255).astype(np.uint8), "RGBA").resize((qw, qh), Image.BOX), np.float32) / 255
    q[..., :3] /= np.maximum(q[..., 3:4], 1e-4)
    c = Image.fromarray((np.clip(q[..., :3], 0, 1) * 255).astype(np.uint8)).quantize(40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    c.putalpha(Image.fromarray((q[..., 3] * 255).astype(np.uint8)).point(lambda v: 255 if v >= 128 else 0))
    c.save(os.path.join(act, "arma_mano.png")); print("arma_mano.png", qw, "x", qh)
bw, bh = b0[2] - b0[0], b0[3] - b0[1]
rel = ((U[0] - b0[0]) / bw, (U[1] - b0[1]) / bh, (U[2] - b0[0]) / bw, (U[3] - b0[1]) / bh)
open(os.path.join(act, f"{nombre}.txt"), "w").write(f"[{len(claves)}.0, {cols}.0, {filas}.0, {rel[0]:.4f}, {rel[1]:.4f}, {rel[2]:.4f}, {rel[3]:.4f}]\n")
print(f"{nombre}: {len(claves)} cuadros ({cols}×{filas}, {fw}×{fh} c/u); caja respecto de la pose quieta {tuple(round(x, 3) for x in rel)}")
