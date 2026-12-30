"""hoja.py carpeta_cuadros salida.jpg columnas ancho cuadros… : hoja de control con el número de cada cuadro. Mirarla SIEMPRE antes de dar algo por bueno."""
import sys, os, cv2, numpy as np
if len(sys.argv) < 6: sys.exit(__doc__)
d, sal, c, w = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); L = []
from reloj import numero,tick,nombre
H=None
if c<1 or w<1: sys.exit('Columnas y ancho deben ser positivos')
for k in map(tick,sys.argv[5:]):
    f=numero(k)
    a = cv2.imread(os.path.join(d,nombre(k)))
    if a is None: sys.exit('Falta el cuadro '+f)
    if H is None:H=max(1,round(w*a.shape[0]/a.shape[1]))
    esc=min(w/a.shape[1], H/a.shape[0])
    h1,w1=max(1,round(a.shape[0]*esc)),max(1,round(a.shape[1]*esc))
    u=cv2.resize(a,(w1,h1),interpolation=cv2.INTER_AREA if esc<1 else cv2.INTER_LINEAR)
    a=np.zeros((H,w,3),np.uint8)
    y=(H-h1)//2; x=(w-w1)//2
    a[y:y+h1,x:x+w1]=u
    cv2.putText(a, str(f), (4, 16), 0, .5, (0, 0, 0), 4, cv2.LINE_AA); cv2.putText(a, str(f), (4, 16), 0, .5, (0, 230, 255), 1, cv2.LINE_AA); L.append(a)
if not L: sys.exit('no encontré esos cuadros en ' + d)
while len(L) % c: L.append(L[0] * 0)
cv2.imwrite(sal, np.vstack([np.hstack(L[i:i + c]) for i in range(0, len(L), c)]), [1, 88]); print('hoja', sal, len(L))
