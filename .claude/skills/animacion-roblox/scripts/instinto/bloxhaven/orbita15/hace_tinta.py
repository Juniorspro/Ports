# convierte las manchas de tinta (dibujos propios) en masas de bolas 3D: x, y, radio en milésimos del alto
import json, numpy as np
from PIL import Image
from scipy import ndimage as nd
m = dict(json.load(open('o15/gj_map.json'))); H, W = 180, 320; out = []
yy, xx = np.mgrid[0:H, 0:W]; prev = []
for n in 'ABCD':
    al = np.concatenate([np.array(Image.open(m[f'gj_mancha{n}_{j}']).convert('RGBA'))[..., 3].reshape(1024, 1024) for j in (1, 2)], 1) if Image.open(m[f'gj_mancha{n}_1']).mode == 'RGBA' else None
    mk = np.array(Image.fromarray(al).resize((W, H), Image.BOX)) > 110
    big = np.pad(mk, 24, mode='edge'); dt = nd.distance_transform_edt(big)[24:-24, 24:-24]
    falta = mk.copy(); L = []
    for it in range(190):
        s = np.where(falta, np.minimum(dt, 20), 0)
        if it > 112: s = np.where(falta & (dt < 4.5), dt + np.random.RandomState(it).rand(H, W) * 3, 0)
        k = np.argmax(s); y, x = divmod(int(k), W)
        if s[y, x] < .8: break
        r = min(20, dt[y, x]) * 1.06 + .3; L.append((x, y, r)); falta &= ((xx - x) ** 2 + (yy - y) ** 2) > (r * .78) ** 2
    print(n, len(L), 'falta', round(falta.sum() / mk.sum(), 3))
    out.append('gj_mancha%s = "%s"' % (n, ' '.join('%d %d %d' % (round((x / W - .5) * 1778), round((.5 - y / H) * 1000), round(r / H * 1000)) for x, y, r in L)))
    c = np.zeros((H, W), np.uint8)
    for x, y, r in L: c[((xx - x) ** 2 + (yy - y) ** 2) < r * r] = 255
    prev.append(np.concatenate([mk * 255, c], 0).astype(np.uint8))
open('o15/tinta3.luau', 'w').write('local TINTA3 = { ' + ', '.join(out) + ' }\n')
Image.fromarray(np.concatenate(prev, 1)).save('o15/h_t3.png')
