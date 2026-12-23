"""hoja.py carpeta_cuadros salida.jpg columnas ancho cuadros… : hoja de control con el número de cada cuadro. Mirarla SIEMPRE antes de dar algo por bueno."""
import sys, os, cv2, numpy as np
if len(sys.argv) < 6: sys.exit(__doc__)
d, sal, c, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); L = []
for f in map(int, sys.argv[5:]):
    a = cv2.imread(f'{d}/{f:04d}.png')
    if a is None: continue
    a = cv2.resize(a, (w, w * a.shape[0] // a.shape[1]), interpolation=cv2.INTER_AREA); cv2.putText(a, str(f), (4, 16), 0, .5, (0, 0, 0), 4, cv2.LINE_AA); cv2.putText(a, str(f), (4, 16), 0, .5, (0, 230, 255), 1, cv2.LINE_AA); L.append(a)
if not L: sys.exit('no encontré esos cuadros en ' + d)
while len(L) % c: L.append(L[0] * 0)
cv2.imwrite(sal, np.vstack([np.hstack(L[i:i + c]) for i in range(0, len(L), c)]), [1, 88]); print('hoja', sal, len(L))
