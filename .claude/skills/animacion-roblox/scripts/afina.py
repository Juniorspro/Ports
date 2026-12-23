"""Afina cuadros intermedios contra el video, partiendo de la interpolación. afina.py claves.npz carpeta_piso carpeta_cuadros salida.npz cuadros…"""
import sys, cv2
from mezcla import *; from claves import pule, fuego
M = Mezcla(sys.argv[1], sys.argv[2]); G = {}; o = []
for i in map(int, sys.argv[5:]):
    p, q = M.cuadro(i); im = cv2.imread(f'{sys.argv[3]}/{i:04d}.png')[96:445, 2:799]; r, c0, c1 = pule(p, len(q), im, kp=5.); r[:7] = p[:7]; b = c1 < c0 * .93; o.append(f'{i}:{c0:.0f}>{c1:.0f}' + ('' if b else 'x'))
    if b: G[f'{i}{q}'] = r
np.savez(sys.argv[4], **G); print(' '.join(o))
