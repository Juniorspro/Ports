"""post.py guion.txt cuadros salida : pase final tipo anime, sobre los cuadros ya rendidos (en Roblox son Bloom, ColorCorrection y Blur). Ajustes en el guion:
  @ brillo .9                  cuánto resplandece lo muy claro o muy saturado
  @ radial 94:1 98:.3 102:0    desenfoque que sale del centro (o de «centro x y» en 0-1) en los golpes
  @ lente 96:0 98:.5 104:0     ojo de pez: el centro se infla y los bordes se alargan (negativo = al revés)
  @ estiron 98:.18 101:0       la imagen entera se estira de costado (negativo: hacia arriba) en el golpe
  @ croma 94:6 99:0            separación de colores en los bordes, en píxeles a 960
  @ destello 104:1 109:0       pantalla que se va a blanco (o «color r g b»)
  @ tono 1.05 1 .95 1.08 1.1   rojo verde azul contraste saturación
  @ barras 0:.0 10:.11         franjas negras de cine (parte de la altura que tapa cada una)
  @ negro 0:1 6:0              fundido
  @ vineta .35"""
import sys, os, glob, numpy as np, cv2
from multiprocessing import Pool


def lee_ajustes(g):
    A = {}
    for l in open(g, encoding='utf8'):
        l = l.split('#')[0].split()
        if l[:1] == ['@'] and l[1] in ('brillo', 'lente', 'estiron', 'radial', 'croma', 'destello', 'tono', 'barras', 'negro', 'vineta'): A[l[1]] = l[2:]
    return A


def val(A, n, f):
    K = {int(x.split(':')[0]): float(x.split(':')[1]) for x in A.get(n, []) if ':' in x}
    return float(np.interp(f, sorted(K), [K[z] for z in sorted(K)])) if K and f >= min(K) else 0.      # antes de la primera clave, nada


def uno(t):
    ruta, sal, A = t; f = float(os.path.basename(ruta)[:-4].replace('_', '.')); im = cv2.imread(ruta)[..., :3].astype(np.float32) / 255; h, w = im.shape[:2]; k = w / 960
    le, es = val(A, 'lente', f), val(A, 'estiron', f)
    if abs(le) > .01 or abs(es) > .005:
        Y, X = np.mgrid[0:h, 0:w].astype(np.float32); x, y = (X / w - .5) * 2, (Y / h - .5) * 2; r2 = (x * x + y * y) / 2; m = (1 + le * r2) / (1 + le); x, y = x * m / (1 + max(es, 0)), y * m / (1 + max(-es, 0)); im = cv2.remap(im, (x / 2 + .5) * w, (y / 2 + .5) * h, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    q = val(A, 'radial', f)
    if q > .01:                                                     # cuatro ampliaciones promediadas, dos veces: queda liso
        c = A['radial']; c = [float(x) for x in c[c.index('centro') + 1:][:2]] if 'centro' in c else (.5, .5); c = (c[0] * w, c[1] * h)
        for p in (.055, .016): im = sum(cv2.warpAffine(im, cv2.getRotationMatrix2D(c, 0, 1 + p * q * j), (w, h), borderMode=cv2.BORDER_REFLECT) for j in range(4)) / 4
    b = float(A.get('brillo', [.6])[0])
    if b > 0:
        s = cv2.resize(im, (w // 2, h // 2), interpolation=cv2.INTER_AREA); mx, mn = s.max(2), s.min(2); g = np.clip((mx - .80) / .20, 0, 1) * np.clip(.30 + 1.1 * (mx - mn) + 1.2 * np.clip((mn - .86) / .14, 0, 1), 0, 1); z = s * g[..., None]
        G = sum(p * cv2.GaussianBlur(z, (0, 0), r * k) for r, p in ((3, .55), (10, .50), (34, .55))); im = 1 - (1 - np.clip(im, 0, 1)) * (1 - np.clip(cv2.resize(G, (w, h)) * b, 0, 1))
    x = val(A, 'croma', f) * k
    if x > .3:
        for ch, d in ((0, -1), (2, 1)): e = 1 + d * 2 * x / w; im[..., ch] = cv2.warpAffine(im[..., ch], cv2.getRotationMatrix2D((w / 2, h / 2), 0, e), (w, h), borderMode=cv2.BORDER_REFLECT)
    if 'tono' in A: r, g, a, c, s = (list(map(float, A['tono'])) + [1, 1, 1, 1, 1][len(A['tono']):])[:5]; im = im * np.array([a, g, r], np.float32); im = (im - .5) * c + .5; l = im @ np.array([.114, .587, .299], np.float32); im = l[..., None] + (im - l[..., None]) * s
    v = float(A.get('vineta', [0])[0])
    if v: Y, X = np.mgrid[0:h, 0:w]; d = np.hypot((X / w - .5) * 1.15, Y / h - .5) / .7; im = im * (1 - v * np.clip(d - .35, 0, 1) ** 1.6)[..., None].astype(np.float32)
    d = val(A, 'destello', f)
    if d > 0: c = A['destello']; c = np.array([float(x) for x in c[c.index('color') + 1:][:3]][::-1], np.float32) / 255 if 'color' in c else np.ones(3, np.float32); im = 1 - (1 - np.clip(im, 0, 1)) * (1 - c * min(1, d))
    im = im * (1 - val(A, 'negro', f)); z = int(val(A, 'barras', f) * h)
    if z > 0: im[:z] = 0; im[h - z:] = 0
    cv2.imwrite(f'{sal}/{os.path.basename(ruta)}', (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])


if __name__ == '__main__':
    g, d, s = sys.argv[1:4]; os.makedirs(s, exist_ok=True); A = lee_ajustes(g); cv2.setNumThreads(1)
    with Pool(4) as P: P.map(uno, [(r, s, A) for r in sorted(glob.glob(d + '/*.png'))], 8)
    print('listo', s)
