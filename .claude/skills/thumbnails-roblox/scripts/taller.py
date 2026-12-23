"""Ayudas para trabajar mirando: guardar cada paso, hacer la hoja del proceso, la hoja de control y el antes/después."""
import os, sys
import cv2, numpy as np
from retoque import f4, guarda, lum, lee
def achica(im, ancho): h, w = im.shape[:2]; return cv2.resize(im, (ancho, round(h * ancho / w)), interpolation=cv2.INTER_AREA)
def _rotulo(im, s, alto=34):                                       # cartelito con el nombre del paso (con acentos: por eso skia y no OpenCV)
    import skia; from ropa import pinta
    b = np.ascontiguousarray(np.dstack([(np.clip(im, 0, 1) * 255).astype('uint8'), np.full(im.shape[:2], 255, 'uint8')])); k = skia.Canvas(b); f = skia.Font(skia.Typeface.MakeFromFile(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fuentes', 'RussoOne.ttf')), alto * .6); k.drawRect(skia.Rect(0, 0, f.measureText(s) + 22, alto), pinta('#120f1a')); k.drawString(s, 11, alto * .72, f, pinta('#ffd94d')); return b[..., :3].astype(f4) / 255
def grilla(ims, cols, sep=8):
    h, w = ims[0].shape[:2]; f = -(-len(ims) // cols); T = np.full((f * h + (f - 1) * sep, cols * w + (cols - 1) * sep, 3), .10, f4)
    for i, a in enumerate(ims): y, x = i // cols * (h + sep), i % cols * (w + sep); T[y:y + h, x:x + w] = a[:h, :w]
    return T
class Pasos:
    """p = Pasos('salida/01'); p('base', im); … ; p.hoja()   guarda una miniatura de cada paso y arma la hoja del proceso."""
    def __init__(s, ruta, ancho=640): s.ruta, s.ancho, s.L = ruta, ancho, []; os.makedirs(os.path.dirname(os.path.abspath(ruta)), exist_ok=True)
    def __call__(s, nombre, im): s.L.append(_rotulo(np.clip(achica(np.asarray(im, f4), s.ancho), 0, 1), f'{len(s.L) + 1}. {nombre}')); return im
    def hoja(s, cols=3): return guarda(s.ruta + '-proceso.jpg', grilla(s.L, cols), 90)
def control(im, salida, icono=False):
    """Hoja de control: cómo se ve de verdad (chica), en grises (¿se separan los planos?) y desenfocada (¿qué se lee primero?)."""
    g = np.repeat(lum(np.clip(im, 0, 1))[..., None], 3, -1); W = 960 if not icono else 540; a = achica(im, W); H = a.shape[0]; b = lambda x, w: achica(x, w); W2 = 480 if not icono else 270; T = np.full((H, W + 8 + 2 * W2 + 8, 3), .13, f4); T[:, :W] = a; h2 = b(g, W2).shape[0]; T[:h2, W + 8:W + 8 + W2] = b(g, W2); d = cv2.GaussianBlur(achica(im, W2), (0, 0), W2 / 48); T[:h2, W + 16 + W2:W + 16 + 2 * W2] = d; y = h2 + 12; x = W + 8
    for w in ((256, 168, 96) if not icono else (150, 96, 48)):
        q = b(im, w); T[y:y + q.shape[0], x:x + w] = q; x += w + 12
    return guarda(salida, np.clip(T, 0, 1), 92)
def antes_despues(a, b, salida, corte=.5, inclina=.12):
    h, w = a.shape[:2]; X = np.arange(w)[None] - (w * corte + (h / 2 - np.arange(h)[:, None]) * inclina); m = np.clip(X + .5, 0, 1)[..., None].astype(f4); r = a * (1 - m) + b * m; r = np.where(np.abs(X)[..., None] < 4, 1, r).astype(f4); return guarda(salida, r)
if __name__ == '__main__': [print(control(lee(p)[..., :3], os.path.splitext(p)[0] + '-control.jpg', abs(lee(p).shape[0] - lee(p).shape[1]) < 9)) for p in sys.argv[1:]]
