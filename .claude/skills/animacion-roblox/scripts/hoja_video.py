"""hoja_video.py video.mp4 salida.jpg desde hasta paso columnas ancho [x0,y0,x1,y1] : hoja de contactos con el número de cada cuadro.
Es la herramienta principal para estudiar: se miran cuadros seguidos, no el video corriendo. El recorte va en píxeles del original."""
import sys, cv2, numpy as np
v, o = sys.argv[1:3]; a, b, p, co, w = map(int, sys.argv[3:8]); r = tuple(map(int, sys.argv[8].split(','))) if len(sys.argv) > 8 else None
c = cv2.VideoCapture(v); L = []; f = 0
while f < b:
    ok, i = c.read()
    if not ok: break
    if f >= a and (f - a) % p == 0:
        if r: i = i[r[1]:r[3], r[0]:r[2]]
        i = cv2.resize(i, (w, w * i.shape[0] // i.shape[1]), interpolation=cv2.INTER_AREA); cv2.rectangle(i, (0, 0), (10 + 9 * len(str(f)), 17), (0, 0, 0), -1); cv2.putText(i, str(f), (4, 13), 0, .45, (0, 255, 255), 1, cv2.LINE_AA); L.append(i)
    f += 1
while len(L) % co: L.append(L[0] * 0)
cv2.imwrite(o, np.vstack([np.hstack(L[i:i + co]) for i in range(0, len(L), co)]), [1, 88]); print(o, len(L))
