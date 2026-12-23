"""Mide una thumbnail y avisa qué mirar. No dice si es linda: dice dónde puede estar el problema.
Uso: python mide.py a.jpg [b.png …]      Los rangos salen de las referencias estudiadas y de los seis ejercicios (lección 21)."""
import os, sys
import cv2, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from retoque import lum, desenfoca
def mide(im):
    im = cv2.resize(np.clip(im, 0, 1).astype('f4'), (960, round(960 * im.shape[0] / im.shape[1])), interpolation=cv2.INTER_AREA); l = lum(im); h = cv2.cvtColor(im, cv2.COLOR_RGB2HSV); s, v = h[..., 1], h[..., 2]; w = s * v; H = np.histogram(h[..., 0], 36, (0, 360), weights=w)[0]; H = H / max(H.sum(), 1e-6); fam = lambda i: sum(H[(i + k) % 36] for k in (-3, -2, -1, 0, 1, 2, 3)); a = max(range(36), key=fam); R = H.copy(); [R.__setitem__((a + k) % 36, 0) for k in range(-3, 4)]; b = max(range(36), key=lambda i: sum(R[(i + k) % 36] for k in (-3, -2, -1, 0, 1, 2, 3)))
    g = desenfoca(l, 24); c = np.abs(l - desenfoca(l, 90)) + .5 * np.abs(s - desenfoca(s, 90)); c = desenfoca(c, 40); y, x = np.unravel_index(c.argmax(), c.shape); p = np.percentile(l, (5, 50, 95)); dif = min(abs(a - b), 36 - abs(a - b)) * 10
    return dict(oscuro=p[0], medio=p[1], claro=p[2], aplastado=(l < .035).mean() * 100, quemado=(im.min(-1) > .97).mean() * 100, saturacion=float(np.average(s, weights=v + 1e-3)), familia=fam(a) * 100, tono=a * 10 + 5, segundo=b * 10 + 5, distancia=dif, foco=(round(x / l.shape[1], 2), round(y / l.shape[0], 2)), tamano=float(g.std()))
def consejos(m):
    A = []
    if m['claro'] - m['oscuro'] < .55: A.append('poco contraste: falta un oscuro de verdad o un claro de verdad (lección 8)')
    if m['aplastado'] > 14: A.append('mucho negro sin información: levantá las sombras (lección 12)')
    if m['quemado'] > 9: A.append('demasiado blanco quemado: guardá el blanco para un solo lugar (lección 10)')
    if m['saturacion'] < .32: A.append('apagada: se pierde entre otras (lección 9)')
    if m['familia'] < 38: A.append('sin color dominante: elegí una familia y un acento (lección 9)')
    if m['tamano'] < .10: A.append('no hay masas grandes: de lejos es todo parejo (lección 3)')
    return A or ['números dentro de lo normal; ahora mirala chica']
if __name__ == '__main__':
    print('| imagen | oscuro–medio–claro | negro % | blanco % | saturación | color dominante | 2.º color a | masas | foco |\n|---|---|---|---|---|---|---|---|---|')
    T = []
    for f in sys.argv[1:]: m = mide(cv2.imread(f)[..., ::-1].astype('f4') / 255); T.append((f, m)); print(f"| {os.path.basename(f)} | {m['oscuro']:.2f}–{m['medio']:.2f}–{m['claro']:.2f} | {m['aplastado']:.0f} | {m['quemado']:.0f} | {m['saturacion']:.2f} | {m['familia']:.0f} % ({m['tono']}°) | {m['distancia']}° | {m['tamano']:.2f} | {m['foco']} |")
    for f, m in T: print('\n' + os.path.basename(f) + ': ' + '; '.join(consejos(m)))
