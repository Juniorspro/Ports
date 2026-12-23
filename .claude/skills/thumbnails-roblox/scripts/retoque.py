"""El «Photoshop» de la skill: ajustes, modos de fusión, luz de borde, línea, pintura y acabados. Todo con numpy y OpenCV.

Una imagen es una matriz float32 de alto×ancho×3, de 0 a 1, tal como se ve en pantalla (sRGB). Una máscara es alto×ancho, de 0 a 1.
Ninguna función cambia lo que recibe: devuelven una imagen nueva, así se puede comparar el antes y el después.
"""
import cv2, numpy as np
f4 = np.float32
def srgb(l): l = np.clip(l, 0, None); return np.where(l <= .0031308, l * 12.92, 1.055 * np.power(np.maximum(l, 1e-8), 1 / 2.4) - .055).astype(f4)
def lineal(s): s = np.clip(s, 0, None); return np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4).astype(f4)
def rgb(c): c = c.lstrip('#') if isinstance(c, str) else c; return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)] if isinstance(c, str) else c, f4) / 255
def lum(im): return im @ np.array([.2126, .7152, .0722], f4)
def abre(npz): D = np.load(npz if npz.endswith('.npz') else npz + '.npz'); return {k: D[k] for k in D.files}
def lee(p): a = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(f4) / 255; return a[..., [2, 1, 0] + ([3] if a.shape[2] == 4 else [])]
def guarda(p, im, calidad=95): cv2.imwrite(p, (np.clip(im[..., ::-1], 0, 1) * 255 + .5).astype('uint8'), [cv2.IMWRITE_JPEG_QUALITY, calidad]); return p
def suma_mascaras(D, *n): return np.clip(sum([D[k].astype(f4) for k in D if k.startswith('m_') and any(k[2:] == x or k[2:].startswith(x + '_') for x in n)] or [np.zeros(D['alfa'].shape, f4)]), 0, 1)
def desenfoca(a, r): return cv2.GaussianBlur(np.asarray(a, f4), (0, 0), max(r, .01)) if r > 0 else a
def _m(m): return None if m is None else (m[..., None] if getattr(m, 'ndim', 0) == 2 else m)
def mezcla(a, b, m): return (a + (b - a) * _m(np.asarray(m, f4) if np.ndim(m) else f4(m))).astype(f4)
def suavepaso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- modos de fusión (a = lo de abajo, b = lo de arriba)
MODOS = dict(normal=lambda a, b: b, multiplicar=lambda a, b: a * b, trama=lambda a, b: 1 - (1 - a) * (1 - np.clip(b, 0, 1)), superponer=lambda a, b: np.where(a < .5, 2 * a * b, 1 - 2 * (1 - a) * (1 - b)), luz_suave=lambda a, b: np.where(b < .5, a - (1 - 2 * b) * a * (1 - a), a + (2 * b - 1) * (np.sqrt(np.clip(a, 0, 1)) - a)), sumar=lambda a, b: a + b, sobreexponer=lambda a, b: np.clip(a / np.maximum(1 - b, .02), 0, 1), color=lambda a, b: _con_lum(b, lum(a)))
def _con_lum(c, l): d = c + (l - lum(c))[..., None]; L = lum(d)[..., None]; n, x = d.min(-1, keepdims=True), d.max(-1, keepdims=True); d = np.where(n < 0, L + (d - L) * L / np.maximum(L - n, 1e-5), d); return np.where(x > 1, L + (d - L) * (1 - L) / np.maximum(x - L, 1e-5), d)
def capa(a, b, modo='normal', op=1., m=None):                      # b puede ser un color '#rrggbb', una imagen RGB o una RGBA (su alfa sirve de máscara)
    if isinstance(b, (str, tuple)): b = np.broadcast_to(rgb(b), a.shape)
    if b.shape[-1] == 4: k = b[..., 3]; m = k if m is None else m * k; b = b[..., :3]
    r = MODOS[modo](a, b); return mezcla(a, np.clip(r, 0, 1.6), op if m is None else np.asarray(m, f4) * op)

# ---------------------------------------------------------------- ajustes
def niveles(im, negro=0., blanco=1., gama=1.): return np.power(np.clip((im - negro) / (blanco - negro), 0, 1), 1 / gama).astype(f4)
def curva(im, pts):                                                # pts [(entrada, salida)…]; una S = más contraste
    from scipy.interpolate import PchipInterpolator
    x, y = zip(*sorted(pts)); T = PchipInterpolator(x, y)(np.linspace(0, 1, 1024)).astype(f4); return np.interp(np.clip(im, 0, 1), np.linspace(0, 1, 1024), T).astype(f4)
def satura(im, k=1.2, viveza=0.): l = lum(im)[..., None]; s = im.max(-1, keepdims=True) - im.min(-1, keepdims=True); return np.clip(l + (im - l) * (k + viveza * (1 - s)), 0, 1).astype(f4)
def tono(im, grados=0., sat=1., brillo=1.): h = cv2.cvtColor(np.clip(im, 0, 1).astype(f4), cv2.COLOR_RGB2HSV); h[..., 0] = (h[..., 0] + grados) % 360; h[..., 1] = np.clip(h[..., 1] * sat, 0, 1); h[..., 2] = np.clip(h[..., 2] * brillo, 0, 1); return cv2.cvtColor(h, cv2.COLOR_HSV2RGB)
def balance(im, sombras=None, medios=None, luces=None, k=.35):     # tiñe sombras, medios y luces por separado (sombras frías + luces cálidas)
    l = lum(im)[..., None]; r = im.copy()
    for c, w in ((sombras, (1 - l) ** 2), (medios, 4 * l * (1 - l)), (luces, l ** 2)):
        if c: q = rgb(c); r = r + w * k * (q - q.mean()) * (.35 + l)
    return np.clip(r, 0, 1).astype(f4)
def mapa_degradado(im, colores, op=1., l=None): L = lum(im) if l is None else l; x = np.linspace(0, 1, len(colores)); C = np.stack([rgb(c) for c in colores]); return mezcla(im, np.stack([np.interp(L, x, C[:, i]) for i in range(3)], -1), op)
def claridad(im, r=28, k=.5): l = lum(im); d = l - desenfoca(l, r); return np.clip(im + (d * k * (1 - np.abs(2 * l - 1) ** 3))[..., None], 0, 1).astype(f4)
def nitidez(im, r=1.4, k=.7): return np.clip(im + (im - desenfoca(im, r)) * k, 0, 1).astype(f4)

# ---------------------------------------------------------------- de las pasadas del render a una base
def limpia_pasada(a, guia, r=5, e=.02): g = lum(guia) if guia.ndim == 3 else guia; b = lambda x: cv2.boxFilter(x.astype(f4), -1, (2 * r + 1,) * 2); mg, ma = b(g), b(a); v = b(g * g) - mg * mg; c = b(g * a) - mg * ma; A = c / (v + e * e); B = ma - A * mg; return b(A) * g + b(B)
def base(D, fondo=None, ao=.6, exposicion=1.):                     # render + oclusión multiplicada (la pasada AO de Blender), encima de un fondo
    c = srgb(D['color'] * exposicion); a = D['alfa'][..., None]
    if ao: o = limpia_pasada(D['ao'], D['normal'][..., 2] * .5 + D['normal'][..., 0] * .25); c = c * (1 - ao * (1 - np.clip(o * 1.15, 0, 1)))[..., None]
    return np.clip(c + (1 - a) * (0 if fondo is None else fondo), 0, 1).astype(f4)
def niebla(im, D, c, cerca, lejos, k=.8, m=None): t = suavepaso(cerca, lejos, D['hondo']) * k; t = t if m is None else t * m; return mezcla(im, np.broadcast_to(rgb(c), im.shape), t * D['alfa'])
def borde_luz(im, D, m, desde, c, px=9, k=1., suave=1.2, normal=.5):
    """Luz de borde pintada. desde=(x,y) es de dónde viene: (1,-1) arriba a la derecha. Combina la silueta corrida con las normales del modelo."""
    d = np.array(desde, float); d /= np.linalg.norm(d); h, w = m.shape; s = lambda q: cv2.warpAffine(m, np.float32([[1, 0, -d[0] * q], [0, 1, -d[1] * q]]), (w, h), borderMode=cv2.BORDER_REPLICATE)
    b = np.clip(m - s(px), 0, 1); N = D['normal']; n = np.clip(N[..., 0] * d[0] - N[..., 1] * d[1], 0, 1); t = desenfoca(np.clip(b * (.45 + n) + normal * suavepaso(.55, .95, n) * suavepaso(.75, .25, N[..., 2]) * m, 0, 1), suave); return np.clip(im + (1 - im * .35) * rgb(c) * (t * k)[..., None], 0, 1.2).astype(f4)
def contorno(m, px): r = int(np.ceil(px)); return desenfoca(cv2.dilate(m.astype(f4), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)), .7) * (1 - m)
def linea(D, px=2.2, tiembla=0., semilla=1, interior=1.):
    """Tinta: bordes donde cambia el objeto, la distancia o la normal. Más gruesa por afuera y con ancho desparejo, como a mano."""
    N = D['normal'] * D['alfa'][..., None]; z = np.log(np.maximum(D['hondo'], .1)); g = lambda a: np.hypot(cv2.Sobel(a.astype(f4), -1, 1, 0) / 8, cv2.Sobel(a.astype(f4), -1, 0, 1) / 8); e = suavepaso(.10, .28, sum(g(N[..., i]) for i in range(3))) * .8 * interior; e = np.maximum(e, suavepaso(.008, .03, g(z) * np.clip(N[..., 2] * 1.6 - .1, 0, 1)));   # el piso visto de canto no es un borde
    ids = sum(g(D[k].astype(f4)) for k in D if k.startswith('m_')); e = np.maximum(e, suavepaso(.12, .5, ids)); h, w = e.shape; z = np.random.default_rng(semilla); q = cv2.resize(z.random((h // 60 + 2, w // 60 + 2)).astype(f4), (w, h), interpolation=cv2.INTER_CUBIC)
    gr = cv2.dilate(e, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(1, int(px * 2)) | 1,) * 2)); fi = cv2.dilate(e, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (max(1, int(px)) | 1,) * 2)); r = mezcla(fi[..., None], gr[..., None], suavepaso(.3, .8, q))[..., 0]
    if tiembla: r = ondula(r, tiembla, 40, semilla)
    return np.clip(desenfoca(r, .8) * 1.15, 0, 1)
def ondula(a, px=2., escala=40, semilla=1): h, w = a.shape[:2]; z = np.random.default_rng(semilla); q = lambda: cv2.resize((z.random((h // escala + 2, w // escala + 2)) - .5).astype(f4) * 2 * px, (w, h), interpolation=cv2.INTER_CUBIC); X, Y = np.meshgrid(np.arange(w, dtype=f4), np.arange(h, dtype=f4)); return cv2.remap(a.astype(f4), X + q(), Y + q(), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

# ---------------------------------------------------------------- pintura
def tinta_plana(D, sombra='#4b3f8f', cortes=(.30, .62), suave=.05, pincel=.14, brillo=.55, semilla=2, albedo=None):
    """Sombreado de dibujo: el color plano + una sombra con borde duro que vira de color + una luz. El borde se rompe con ruido estirado para que parezca pincelada."""
    A = srgb(D['albedo']) if albedo is None else albedo; L = limpia_pasada(np.power(np.clip(lum(D['luz']), 0, 4) / max(1e-3, np.percentile(lum(D['luz'])[D['alfa'] > .5], 92)), .6), D['normal'][..., 2] * .5 + D['normal'][..., 0] * .25, 7, .05); h, w = L.shape; z = np.random.default_rng(semilla); n = cv2.resize(z.random((h // 26 + 2, w // 7 + 2)).astype(f4), (w, h), interpolation=cv2.INTER_CUBIC); n = cv2.warpAffine(n, cv2.getRotationMatrix2D((w / 2, h / 2), 38, 1.5), (w, h), borderMode=cv2.BORDER_REFLECT) - .5; L = L + n * pincel
    s1 = suavepaso(cortes[0] - suave, cortes[0] + suave, L)[..., None]; s2 = suavepaso(cortes[1] - suave, cortes[1] + suave, L)[..., None]; osc = A * (rgb(sombra) * .75 + .12); med = A * (rgb(sombra) * .45 + .62); r = osc + (med - osc) * s1; r = r + (np.clip(A * 1.06, 0, 1) - r) * s2; s3 = suavepaso(.98, 1.08, L)[..., None]; return np.clip(r + s3 * brillo * (1 - r) * np.array([1, .96, .86], f4), 0, 1).astype(f4), L
def oleo(im, tam=5, vueltas=3, k=1., borde=.6):
    """Pintura que sigue la forma: alisa a lo largo de cada borde y lo endurece a lo ancho. Es lo que hace que un render parezca pintado con pincel."""
    r = np.clip(im, 0, 1).astype(f4)
    for _ in range(vueltas):
        g = lum(r); gx, gy = cv2.Sobel(g, -1, 1, 0, ksize=3), cv2.Sobel(g, -1, 0, 1, ksize=3); a, b, c = (desenfoca(q, tam * .8) for q in (gx * gx, gx * gy, gy * gy)); t = .5 * np.arctan2(2 * b, a - c) + np.pi / 2; dx, dy = np.cos(t), np.sin(t); h, w = g.shape; X, Y = np.meshgrid(np.arange(w, dtype=f4), np.arange(h, dtype=f4)); ac = r.copy(); pe = 1.
        for s in (-1, 1):
            x, y, ux, uy = X.copy(), Y.copy(), dx * s, dy * s
            for i in range(1, tam + 1): x += ux; y += uy; q = np.exp(-(i / tam) ** 2 * 1.5); ac += cv2.remap(r, x, y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) * f4(q); pe += q; nx = cv2.remap(dx, x, y, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE); ny = cv2.remap(dy, x, y, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE); si = np.where(nx * ux + ny * uy < 0, -1, 1).astype(f4); ux, uy = nx * si, ny * si
        r = ac / f4(pe)
        if borde: d = r - desenfoca(r, tam * .45); r = np.clip(r + d * borde, 0, 1)
    return mezcla(np.clip(im, 0, 1), r, k)
def esquiva_quema(im, k=1., r=14):                                 # aclara lo claro y oscurece lo oscuro de cada zona: el «brillo de pintura» de los GFX
    l = lum(im); d = l - desenfoca(l, r); c = np.clip(im, 0, 1); q = np.clip(.5 + d * 2.6 * k, 0, 1)[..., None]; return np.clip(MODOS['superponer'](c, q) + np.clip(d - .10, 0, 1)[..., None] * 1.4 * k, 0, 1).astype(f4)
# ---------------------------------------------------------------- acabado
def resplandor(im, umbral=.75, r=22, k=.6, c=None): b = np.clip(im - umbral, 0, 1) / (1 - umbral); g = desenfoca(b, r) * .6 + desenfoca(b, r * 3) * .5; g = g * (rgb(c) if c else 1); return MODOS['trama'](np.clip(im, 0, 1), np.clip(g * k, 0, 1)).astype(f4)
def vineta(im, centro=(.5, .5), k=.55, r=.75, c='#05030f'): h, w = im.shape[:2]; X, Y = np.meshgrid(np.linspace(0, 1, w, dtype=f4) - centro[0], np.linspace(0, 1, h, dtype=f4) - centro[1]); d = np.hypot(X * 1.15, Y); return mezcla(im, im * rgb(c) * 1.2, suavepaso(r * .45, r * 1.25, d) * k)
def foco(im, centro, r=.35, c='#ffffff', k=.4, modo='superponer'): h, w = im.shape[:2]; X, Y = np.meshgrid(np.arange(w, dtype=f4), np.arange(h, dtype=f4)); d = np.hypot(X - centro[0], Y - centro[1]) / (r * w); return capa(im, c, modo, k, np.exp(-d * d * 2.2))   # degradé radial claro en el punto de interés
def aberracion(im, px=2.): h, w = im.shape[:2]; r = im.copy(); [r.__setitem__((..., i), cv2.warpAffine(im[..., i], cv2.getRotationMatrix2D((w / 2, h / 2), 0, 1 + s * px / w * 2), (w, h), borderMode=cv2.BORDER_REPLICATE)) for i, s in ((0, 1), (2, -1))]; return r
def grano(im, k=.02, semilla=0): n = desenfoca(np.random.default_rng(semilla).normal(0, 1, im.shape[:2]).astype(f4), .7); return np.clip(im + (n * k)[..., None], 0, 1).astype(f4)
