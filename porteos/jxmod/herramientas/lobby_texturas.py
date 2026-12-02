"""Texturas del lobby: toma PNG generadas (1024) y las deja repetibles y a 512 en WebP.
uso: python3 herramientas/lobby_texturas.py <carpeta con nombre.png> <salida>"""
import sys, os
import numpy as np
from PIL import Image

def repetible(a):
    h, w, _ = a.shape
    def peso(n):
        t = np.abs(np.arange(n) - (n - 1) / 2) / ((n - 1) / 2)  # 0 en el centro, 1 en el borde
        s = np.clip((t - 0.35) / 0.6, 0, 1); s = s * s * (3 - 2 * s)
        return 1 - s
    wx = peso(w)[None, :, None]; a = a * wx + np.roll(a, w // 2, axis=1) * (1 - wx)
    wy = peso(h)[:, None, None]; a = a * wy + np.roll(a, h // 2, axis=0) * (1 - wy)
    return a

ent, sal = sys.argv[1], sys.argv[2]; os.makedirs(sal, exist_ok=True)
for f in sorted(os.listdir(ent)):
    if not f.endswith('.png'): continue
    im = Image.open(os.path.join(ent, f)).convert('RGB'); s = min(im.size)
    im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2))
    a = repetible(np.asarray(im, dtype=np.float32))
    o = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS)
    o.save(os.path.join(sal, f[:-4] + '.webp'), 'WEBP', quality=84, method=6)
    print(f[:-4], os.path.getsize(os.path.join(sal, f[:-4] + '.webp')))
