# ruido y saltos entre cuadros seguidos: diferencia media cuadro a cuadro (busca parpadeos)
import sys, numpy as np; from PIL import Image
d, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); p = None; L = []
for i in range(a, b):
    x = np.asarray(Image.open(f'{d}/{i:05d}.jpg').convert('L').resize((480, 270)), float); L.append(0 if p is None else abs(x - p).mean()); p = x
L = np.array(L); m = np.array([np.median(L[max(0, i - 6):i + 7]) for i in range(len(L))]); s = [(a + i, round(L[i], 1), round(m[i], 1)) for i in range(1, len(L)) if L[i] > 3 * m[i] + 3]; print('mediana', np.median(L).round(2), 'saltos', s[:40])
