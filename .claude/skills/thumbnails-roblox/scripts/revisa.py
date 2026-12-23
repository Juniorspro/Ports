"""Revisa una thumbnail o un ícono y lo exporta. Sólo necesita: pip install pillow numpy
  python revisa.py hoja SALIDA.jpg a.png [b.png …]         cada imagen grande, a los tamaños reales, en grises y borrosa
  python revisa.py mide a.png [b.png …]                    números: contraste, blanco y negro perdidos, color dominante
  python revisa.py exporta a.png SALIDA.jpg [1920x1080] [0..1]   recorta lo justo, lleva a medida y entra en 3 MB; 0 conserva el borde de arriba, 1 el de abajo
No dice si una imagen es linda: dice dónde mirar. Un número raro puede ser una decisión (la ficha 2 quema la luna a propósito)."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
def abre(f):  # algunas imágenes vuelven con esquinas transparentes: se rellenan con el color de fondo más cercano. Una transparencia leve en todo el dibujo (208 a 250) no es un hueco: se ignora
    im = Image.open(f)
    if im.mode != 'RGBA' or im.getchannel('A').getextrema()[0] >= 128: return im.convert('RGB')
    a = im.getchannel('A'); base = Image.new('RGB', im.size); base.paste(im.convert('RGB'), mask=a.point(lambda v: 255 if v >= 128 else 0)); m = a.point(lambda v: 255 if v >= 128 else 0); R, M = base, m
    for r in (4, 12, 32, 80, 200):
        b, w = (np.asarray(base.filter(ImageFilter.GaussianBlur(r)), 'f4'), np.asarray(m.filter(ImageFilter.GaussianBlur(r)), 'f4')[..., None] / 255); ll = Image.fromarray(np.clip(b / np.maximum(w, 1e-3), 0, 255).astype('u1')); nuevo = Image.fromarray(((w[..., 0] > .02) * 255).astype('u1')); hueco = Image.composite(Image.new('L', im.size), nuevo, M); R = Image.composite(ll, R, hueco); M = Image.fromarray(np.maximum(np.asarray(M), np.asarray(nuevo)))
    return R
def encaja(im, w, h, alto=.5):
    e = max(w / im.width, h / im.height); im = im.resize((max(w, round(im.width * e)), max(h, round(im.height * e))), Image.LANCZOS); x, y = (im.width - w) // 2, round((im.height - h) * alto); return im.crop((x, y, x + w, y + h))
def hoja(sal, fs):
    A = []
    for f in fs:
        im = abre(f); cuad = abs(im.width / im.height - 1) < .1; g = (520, 520) if cuad else (924, 520); ch = ((150, 150), (100, 100), (50, 50)) if cuad else ((336, 189), (168, 94), (120, 68)); H = Image.new('RGB', (1420, 590), (24, 24, 28)); d = ImageDraw.Draw(H); d.text((12, 10), os.path.basename(f), fill=(230, 230, 230)); H.paste(encaja(im, *g), (12, 40)); x = g[0] + 32; y = 40
        for t in ch: H.paste(encaja(im, *t), (x, y)); d.text((x, y + t[1] + 2), f'{t[0]} px', fill=(160, 160, 160)); y += t[1] + 22
        m = ch[0]; gris = encaja(im, *m).convert('L').convert('RGB'); H.paste(gris, (x, y)) if cuad else H.paste(gris.resize((168, 94)), (x + 188, 251)); b = encaja(im, *m).filter(ImageFilter.GaussianBlur(9)); H.paste(b, (x + 170, y)) if cuad else H.paste(b.resize((168, 94)), (x + 188, 367)); A.append(H)
    R = Image.new('RGB', (1420, 590 * len(A))); [R.paste(h, (0, 590 * i)) for i, h in enumerate(A)]; R.save(sal, quality=92); print(sal, R.size)
def mide(f):
    im = np.asarray(encaja(abre(f), 960, round(960 * Image.open(f).height / Image.open(f).width)), 'f4') / 255; l = im @ np.array([.2126, .7152, .0722], 'f4'); mx, mn = im.max(-1), im.min(-1); c = mx - mn; s = c / np.maximum(mx, 1e-4); r, g, b = im[..., 0], im[..., 1], im[..., 2]; cc = np.maximum(c, 1e-5); h = np.where(mx == r, ((g - b) / cc) % 6, np.where(mx == g, (b - r) / cc + 2, (r - g) / cc + 4)) * 60
    H = np.histogram(h, 36, (0, 360), weights=c)[0]; H = H / max(H.sum(), 1e-6); fam = lambda P, i: sum(P[(i + k) % 36] for k in range(-3, 4)); a = max(range(36), key=lambda i: fam(H, i)); R = H.copy(); R[[(a + k) % 36 for k in range(-3, 4)]] = 0; o = max(range(36), key=lambda i: fam(R, i)); p = np.percentile(l, (5, 50, 95)); q = np.asarray(Image.fromarray((l * 255).astype('u1')).filter(ImageFilter.GaussianBlur(24)), 'f4') / 255
    m = dict(claros=f'{p[0]:.2f}–{p[1]:.2f}–{p[2]:.2f}', negro=(l < .035).mean() * 100, blanco=(mn > .97).mean() * 100, sat=float(np.average(s, weights=mx + 1e-3)), familia=fam(H, a) * 100, tono=a * 10 + 5, otro=o * 10 + 5, masas=float(q.std())); A = []
    if p[2] - p[0] < .55: A.append('poco contraste')
    if m['negro'] > 14: A.append('mucho negro sin información')
    if m['blanco'] > 9: A.append('mucho blanco quemado')
    if m['sat'] < .32: A.append('apagada')
    if m['familia'] < 38: A.append('ningún color manda')
    if m['masas'] < .10: A.append('de lejos es todo parejo')
    return m, A
if __name__ == '__main__':
    q, *r = sys.argv[1:] or ['']
    if q == 'hoja': hoja(r[0], r[1:])
    elif q == 'mide':
        print('| imagen | oscuro–medio–claro | negro % | blanco % | saturación | manda | segundo | masas | mirar |\n|---|---|---|---|---|---|---|---|---|')
        for f in r: m, A = mide(f); print(f"| {os.path.basename(f)} | {m['claros']} | {m['negro']:.0f} | {m['blanco']:.0f} | {m['sat']:.2f} | {m['familia']:.0f} % ({m['tono']}°) | {m['otro']}° | {m['masas']:.2f} | {', '.join(A) or 'nada raro'} |")
    elif q == 'exporta':
        w, h = map(int, (r[2] if len(r) > 2 else '1920x1080').split('x')); im = encaja(abre(r[0]), w, h, float(r[3]) if len(r) > 3 else .5)
        for c in (96, 93, 90, 86, 82, 76, 70):
            im.save(r[1], quality=c, subsampling=0, optimize=True) if r[1].lower().endswith(('.jpg', '.jpeg')) else im.save(r[1], optimize=True)
            if os.path.getsize(r[1]) < 3e6 or not r[1].lower().endswith(('.jpg', '.jpeg')): break
        print(r[1], im.size, f'{os.path.getsize(r[1]) / 1e6:.2f} MB', '' if os.path.getsize(r[1]) < 3e6 else 'PASA LOS 3 MB: exportar como .jpg')
    else: print(__doc__)
