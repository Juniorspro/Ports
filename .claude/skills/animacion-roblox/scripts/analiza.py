"""analiza.py video.mp4 [salida.csv] : cortes, bucle, cuadros repetidos y energía de movimiento por cuadro de un clip.
Imprime un resumen y (si se pide) guarda cuadro,energia,brillo. Energía = cuánto cambió la imagen contra el cuadro anterior (0–255)."""
import sys, cv2, numpy as np
def lee(ruta, w=96):
    c = cv2.VideoCapture(ruta); fps = c.get(cv2.CAP_PROP_FPS); L = []; W = H = 0
    while True:
        ok, i = c.read()
        if not ok: break
        H, W = i.shape[:2]; L.append(cv2.resize(i, (w, int(w * H / W) // 2 * 2), interpolation=cv2.INTER_AREA))
    return np.array(L), fps, W, H
def analiza(z, fps):
    z = z.astype(np.float32); N = len(z); d = np.r_[0, np.abs(z[1:] - z[:-1]).mean((1, 2, 3))]; br = z.mean((1, 2, 3)); fin = N
    while fin > 1 and br[fin - 1] < 40 and z[fin - 1, :z.shape[1] // 4].std() < 8: fin -= 1                      # cola negra de TikTok
    cor = [i for i in range(2, fin - 1) if d[i] > 14 and d[i] > 2.2 * max(d[i - 1], d[i + 1], 1)]
    f = np.stack([cv2.resize(x, (20, 16), interpolation=cv2.INTER_AREA) for x in z[:fin]]).reshape(fin, -1); f = f - f.mean(1, keepdims=True); s = sorted((float(np.abs(f[L:] - f[:-L]).mean()), L) for L in range(max(12, int(fps * .8)), fin // 2 + 1))
    ref = float(np.abs(f[7:] - f[:-7]).mean()); buc = s[0][1] if s and s[0][0] < ref * .55 else None
    return dict(N=N, fin=fin, d=d, brillo=br, cortes=cor, repetidos=int((d[1:fin] < .25).sum()), bucle=buc, bucle_error=round(s[0][0], 1) if s else None, ref=round(ref, 1))
if __name__ == '__main__':
    z, fps, W, H = lee(sys.argv[1]); a = analiza(z, fps); d = a['d'][:a['fin']]; p = np.percentile(d, 85)
    print(f"{sys.argv[1].split('/')[-1]}: {W}x{H} @{fps:g}, {a['N']} cuadros, contenido hasta {a['fin']}, repetidos {a['repetidos']}, bucle {a['bucle']} (error {a['bucle_error']} contra {a['ref']})"); print('  cortes', a['cortes'])
    pic = [i for i in range(2, len(d) - 2) if d[i] == d[i - 2:i + 3].max() and d[i] > p]; print('  picos de energía', [(i, round(float(d[i]))) for i in pic][:60]); q = d < np.percentile(d, 30); L = []; i = 0
    while i < len(q):
        j = i
        while j < len(q) and q[j]: j += 1
        if j - i >= 8: L.append((i, j - 1))
        i = max(j, i + 1)
    print('  tramos quietos', L[:40])
    if len(sys.argv) > 2: open(sys.argv[2], 'w').write('cuadro,energia,brillo\n' + '\n'.join(f'{i},{x:.2f},{y:.1f}' for i, (x, y) in enumerate(zip(a['d'], a['brillo']))))
