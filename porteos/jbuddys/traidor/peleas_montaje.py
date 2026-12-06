# El tráiler 9:16 de las peleas de JBuddys en JXMod: los cuadros de cada toma (renderizados por el juego en Rust)
# montados al ritmo de «El Traidor» (46,2 s, 30 fps), con el fondo desenfocado, textos que entran con rebote,
# destellos en los cortes, impact frames y el cierre con el logo. Uso: python3 montaje.py SALIDA [desde hasta]
import os, sys, math, random
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance, ImageChops

R = os.path.dirname(os.path.abspath(__file__))
CL = os.path.join(R, 'clip'); FU = os.path.join(R, 'fuentes')
W, H, FPS, DUR = 1080, 1920, 30, 46.2
F_LIL = os.path.join(FU, 'xLilitaOne.ttf'); F_ANT = os.path.join(FU, 'xAntonSC.ttf'); F_BEB = os.path.join(FU, 'xBebasNeue.ttf')

# ---------- las tomas: (desde, hasta, toma, seg. de la toma al empezar, al terminar, modo) ----------
# modo: 'ancho' (el cuadro entero al medio), 'zoom' (más cerca, recortado) o 'lleno' (toda la pantalla)
T = [
    (1.2, 3.875, 'i2', 0.3, 3.0, 'ancho'),
    (3.875, 5.625, 'i1', 0.25, 2.0, 'ancho'),
    (5.625, 7.0, 'i3', 0.3, 1.7, 'ancho'),
    (7.0, 8.25, 'a2', 0.3, 1.55, 'zoom'),
    (8.25, 9.0, 'a1', 0.5, 1.25, 'zoom'),
    (9.0, 11.0, 'a3', 0.25, 2.0, 'ancho'),
    (11.0, 12.875, 'a4', 0.25, 1.8, 'zoom'),
    (12.875, 14.0, 'a7', 0.75, 1.9, 'zoom'),
    (14.0, 15.0, 'a5', 0.35, 1.35, 'zoom'),
    (15.0, 16.5, 'a6', 0.45, 1.95, 'ancho'),
    (16.5, 17.45, 'a8', 0.45, 1.4, 'zoom'),
    (17.78, 19.3, 'u1', 0.0, 1.5, 'lleno'),
    (19.3, 23.75, 'u1', 1.6, 5.0, 'ancho'),
    (24.0, 25.4, 'u2', 0.0, 1.4, 'lleno'),
    (25.4, 28.6, 'u2', 2.0, 5.0, 'ancho'),
    (28.6, 29.9, 'u3', 0.1, 1.4, 'lleno'),
    (29.9, 31.9, 'u3', 2.6, 5.0, 'ancho'),
    # (el montaje rápido después del tercer golpe)
    (32.15, 32.6, 'u4', 0.5, 1.2, 'lleno'),
    (32.6, 33.05, 'u5', 0.5, 1.2, 'lleno'),
    (33.05, 33.5, 'u4', 4.45, 5.0, 'zoom'),
    (33.5, 33.95, 'u5', 4.35, 5.0, 'zoom'),
    (33.95, 34.3, 'a6', 1.45, 1.8, 'zoom'),
    (34.3, 34.6, 'u1', 4.6, 5.0, 'zoom'),
    # (el cierre: la presentación de Joe y KreekCraft, despacio y cada vez más desenfocada)
    (35.4, 46.2, 'o1', 0.0, 3.9, 'ancho'),
]
# los golpes de la canción: impact frames (desde, hasta, toma, seg. de la toma, texto)
IMPACTOS = [(17.45, 17.78, 'u1', 5.0, 'ULTIS'), (23.75, 24.0, 'u1', 4.9, 'FASE 3'), (31.9, 32.15, 'u3', 4.95, 'SIN FRENO')]
# los textos: (desde, hasta, texto, lugar, tamaño, color, fuente, giro)
AMA, ROJO, ROSA, CEL, BL = (255, 212, 40), (255, 70, 60), (255, 150, 205), (150, 220, 255), (255, 255, 255)
TX = [
    (0.25, 1.15, 'JXMOD PRESENTA', 'centro', 70, BL, F_BEB, 0),
    (1.3, 3.875, 'PELEAS DE', 'arriba1', 92, BL, F_ANT, -2),
    (1.45, 3.875, 'JBUDDYS', 'arriba2', 190, BL, F_ANT, -3),
    (3.95, 5.625, 'POR TURNOS', 'arriba', 150, BL, F_ANT, -3),
    (5.7, 7.0, '21 JBUDDYS', 'arriba', 160, BL, F_ANT, 2),
    (7.05, 8.25, '¡CRÍTICO!', 'arriba', 170, ROJO, F_ANT, -4),
    (9.05, 11.0, '3 FASES', 'arriba', 180, CEL, F_ANT, 3),
    (11.05, 12.875, '4 ATAQUES', 'arriba1', 150, BL, F_ANT, -2),
    (11.2, 12.875, 'POR FASE', 'arriba2', 120, BL, F_ANT, -2),
    (15.05, 17.45, 'Y CUANDO SE LLENA', 'abajo1', 92, BL, F_ANT, -1),
    (15.4, 17.45, 'LA ENERGÍA…', 'abajo2', 110, BL, F_ANT, -1),
    (17.85, 23.75, 'EL TRAIDOR', 'arriba', 170, ROJO, F_ANT, -3),
    (18.0, 19.3, 'DOMINIO EN JÚPITER', 'abajo2', 96, BL, F_ANT, -2),
    (24.15, 25.4, 'SAHUR DORADO', 'abajo2', 110, BL, F_ANT, 2),
    (28.75, 29.9, 'OCHO BALONES DE ORO', 'abajo2', 92, BL, F_ANT, -2),
    (24.05, 28.6, 'TUNG TUNG SAHUR', 'arriba', 120, BL, F_ANT, 2),
    (28.65, 31.9, 'MESSI', 'arriba', 200, CEL, F_ANT, -3),
    (34.62, 35.4, '¿QUIÉN GANA?', 'centro', 130, BL, F_ANT, 0),
    (35.6, 46.2, 'JBUDDYS', 'logo1', 240, BL, F_ANT, -3),
    (36.1, 46.2, 'BATALLAS', 'logo2', 150, BL, F_ANT, -3),
    (36.9, 46.2, 'EN JXMOD 4.0', 'logo3', 96, ROSA, F_ANT, 0),
    (38.0, 46.2, 'GRATIS EN ANDROID', 'pie1', 76, BL, F_BEB, 0),
    (38.4, 46.2, 'LINK EN EL PERFIL', 'pie2', 64, CEL, F_BEB, 0),
]
# los carteles de quién pelea (abajo, en una píldora): (desde, hasta, izquierda, derecha)
VS = [(1.4, 3.875, 'EL TRAIDOR', 'MATEO'), (3.95, 5.625, 'TUNG TUNG SAHUR', 'RICK'), (5.7, 7.0, 'MESSI', 'MRBEAST'), (19.4, 23.7, 'EL TRAIDOR', 'MATEO'), (25.5, 28.55, 'TUNG TUNG SAHUR', 'RICK'), (30.0, 31.85, 'MESSI', 'MRBEAST')]
LUGAR = {'centro': 960, 'arriba': 330, 'arriba1': 250, 'arriba2': 400, 'abajo1': 1540, 'abajo2': 1660, 'logo1': 760, 'logo2': 960, 'logo3': 1110, 'pie1': 1430, 'pie2': 1520}
# temblores: (desde, hasta, fuerza)
TIEMBLA = [(9.9, 10.4, 14), (15.7, 16.3, 18), (16.85, 17.3, 12), (17.45, 18.0, 26), (23.3, 24.2, 24), (28.2, 28.6, 16), (31.5, 32.4, 26), (33.05, 34.6, 18)]

def ss(a, b, x): x = max(0.0, min(1.0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
_cache = {}
def cuadro_toma(c, s):
    n = len([f for f in os.listdir(os.path.join(CL, c)) if f.endswith('.jpg')]) if (c, -1) not in _cache else _cache[(c, -1)]
    _cache[(c, -1)] = n
    i = max(0, min(n - 1, int(round(s * FPS))))
    k = (c, i)
    if k not in _cache:
        if len(_cache) > 90: _cache.clear(); _cache[(c, -1)] = n
        _cache[k] = Image.open(os.path.join(CL, c, 'j%04d.jpg' % i)).convert('RGB')
    return _cache[k]
_fuentes = {}
def fuente(f, t):
    if (f, t) not in _fuentes: _fuentes[(f, t)] = ImageFont.truetype(f, t)
    return _fuentes[(f, t)]

def fondo_de(fr, oscuro=0.45, blur=5):
    w, h = fr.size; cw = int(h * 9 / 16); x0 = (w - cw) // 2
    b = fr.crop((x0, 0, x0 + cw, h)).resize((108, 192), Image.BILINEAR).filter(ImageFilter.GaussianBlur(blur)).resize((W, H), Image.BILINEAR)
    return ImageEnhance.Brightness(b).enhance(oscuro)

def poner_toma(lienzo, fr, modo, esc=1.0, dx=0, dy=0):
    w, h = fr.size
    if modo == 'ancho': tw = int(W * esc); th = int(tw * h / w)
    elif modo == 'zoom': th = int(1180 * esc); tw = int(th * w / h)
    else: th = int(H * esc); tw = int(th * w / h)
    im = fr.resize((tw, th), Image.BICUBIC)
    x, y = (W - tw) // 2 + dx, (H - th) // 2 + dy
    # (lleno: sólo la franja de la toma entre la barra de cine de arriba y el cartel de la ulti del juego, bien grande,
    #  con los bordes fundidos con el fondo)
    if modo == 'lleno':
        fr2 = fr.crop((0, int(h * 0.10), w, int(h * 0.615))); th = int(1250 * esc); tw = int(th * fr2.width / fr2.height)
        im = fr2.resize((tw, th), Image.BICUBIC); x0 = (tw - W) // 2 - dx; im = im.crop((x0, 0, x0 + W, th))
        m = Image.new('L', (W, th), 255); dm = ImageDraw.Draw(m)
        for k in range(110): a = int(255 * k / 110); dm.line((0, th - 1 - k, W, th - 1 - k), fill=a); dm.line((0, k // 2, W, k // 2), fill=min(255, a * 2))
        lienzo.paste(im, (0, 380 + dy - (th - 1250) // 2), m); return
    if modo == 'ancho':
        # (la sombra suave y el borde fino blanco del recuadro)
        sm = Image.new('L', (W, H), 0); ImageDraw.Draw(sm).rectangle((x + 10, y + 22, x + tw + 10, y + th + 22), fill=150)
        sm = sm.filter(ImageFilter.GaussianBlur(18)); lienzo.paste((0, 0, 0), (0, 0), sm)
        ImageDraw.Draw(lienzo).rectangle((x - 4, y - 4, x + tw + 3, y + th + 3), outline=(255, 255, 255))
    lienzo.paste(im, (x, y))

def texto_capa(txt, tam, col, f, borde=None):
    # (letra limpia: sin borde grueso; una sombra suave y difusa abajo para que se lea sobre cualquier toma)
    ft = fuente(f, tam); m = tam // 3
    x0, y0, x1, y1 = ft.getbbox(txt)
    w, h = x1 - x0 + 2 * m, y1 - y0 + 2 * m
    som = Image.new('L', (w, h), 0); ImageDraw.Draw(som).text((m - x0, m - y0 + tam // 22), txt, font=ft, fill=200)
    som = som.filter(ImageFilter.GaussianBlur(max(3, tam // 12)))
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0)); im.putalpha(som)
    d = ImageDraw.Draw(im)
    d.text((m - x0, m - y0), txt, font=ft, fill=(0, 0, 0, 70), stroke_width=max(1, tam // 60), stroke_fill=(0, 0, 0, 70))
    d.text((m - x0, m - y0), txt, font=ft, fill=col + (255,))
    return im

def pegar(lienzo, capa, cx, cy, esc=1.0, giro=0.0, alfa=1.0):
    if esc <= 0.01 or alfa <= 0.01: return
    c = capa.resize((max(1, int(capa.width * esc)), max(1, int(capa.height * esc))), Image.BICUBIC)
    if giro: c = c.rotate(giro, Image.BICUBIC, expand=True)
    if alfa < 1: a = c.getchannel('A').point(lambda v: int(v * alfa)); c.putalpha(a)
    lienzo.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)

def rebote(x):
    # (entra chico, se pasa un poco y se acomoda)
    if x <= 0: return 0.0
    if x >= 1: return 1.0
    return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2

def impacto(fr, txt, k):
    g = ImageOps.grayscale(fr); g = ImageOps.autocontrast(g, cutoff=8)
    g = g.point(lambda v: 255 if v > 118 else 0)
    if k % 2: g = ImageOps.invert(g)
    w, h = g.size; cw = int(h * 9 / 16); x0 = (w - cw) // 2
    im = g.crop((x0, 0, x0 + cw, h)).resize((W, H), Image.NEAREST).convert('RGB')
    rojo = Image.new('RGB', (W, H), (230, 30, 40)); im = ImageChops.multiply(im, rojo) if k % 2 == 0 else ImageChops.screen(ImageChops.multiply(im, Image.new('RGB', (W, H), (40, 0, 0))), Image.new('RGB', (W, H), (0, 0, 0)))
    if txt: pegar(im, texto_capa(txt, 250, (255, 255, 255), F_ANT), W / 2, H / 2, 1.0 + 0.05 * (k % 3), -4)
    return im

def cuadro(n):
    t = n / FPS; rnd = random.Random(n * 7919)
    lienzo = Image.new('RGB', (W, H), (0, 0, 0))
    imp = next((x for x in IMPACTOS if x[0] <= t < x[1]), None)
    tm = next((x for x in T if x[0] <= t < x[1]), None)
    if imp:
        lienzo = impacto(cuadro_toma(imp[2], imp[3]), imp[4], int((t - imp[0]) * FPS) // 2)
    elif tm:
        t0, t1, c, c0, c1, modo = tm; s = c0 + (c1 - c0) * (t - t0) / (t1 - t0); fr = cuadro_toma(c, s)
        cierre = c == 'o1'
        if cierre: lienzo = fondo_de(fr, 0.42 - 0.12 * ss(36, 38, t), 5 + 6 * ss(35.6, 37.5, t))
        else: lienzo = fondo_de(fr)
        # (el golpe de zoom al entrar a cada toma y el temblor)
        esc = 1.0 + 0.07 * (1 - ss(0, 0.28, t - t0)) if not cierre else 1.0 + 0.03 * ss(35.4, 46.2, t)
        dx = dy = 0
        for a, b, f in TIEMBLA:
            if a <= t < b: k = (1 - (t - a) / (b - a)) * f; dx, dy = int(rnd.uniform(-k, k)), int(rnd.uniform(-k, k))
        if cierre:
            # (el cierre: la toma chiquita y transparente que se apaga detrás del logo)
            a = 1 - ss(35.9, 37.2, t)
            if a > 0.01:
                tmp = lienzo.copy(); poner_toma(tmp, fr, 'ancho', esc); lienzo = Image.blend(lienzo, tmp, a)
        else: poner_toma(lienzo, fr, modo, esc, dx, dy)
        # (el destello blanco del corte)
        fl = 1 - ss(0, 0.13, t - t0)
        if fl > 0.02 and not cierre and t0 > 1.3: lienzo = Image.blend(lienzo, Image.new('RGB', (W, H), (255, 255, 255)), 0.55 * fl)
    # (la entrada del principio y la oscuridad antes del cierre: negro)
    d = ImageDraw.Draw(lienzo)
    if t < 1.2: pass
    # (las rayas de velocidad en el montaje rápido)
    if 32.15 <= t < 34.6:
        for i in range(26):
            a = rnd.uniform(0, math.tau); r0 = rnd.uniform(420, 700); r1 = r0 + rnd.uniform(300, 700)
            d.line((W / 2 + math.cos(a) * r0, H / 2 + math.sin(a) * r0 * 1.6, W / 2 + math.cos(a) * r1, H / 2 + math.sin(a) * r1 * 1.6), fill=(255, 255, 255), width=rnd.randint(3, 9))
    # (los carteles de quién pelea)
    for a, b, iz, de in VS:
        if a <= t < b:
            k = rebote((t - a) / 0.22) * (1 - ss(b - 0.12, b, t))
            capa = Image.new('RGBA', (980, 150), (0, 0, 0, 0)); dc = ImageDraw.Draw(capa)
            dc.rounded_rectangle((0, 0, 979, 149), 75, fill=(12, 14, 30, 225), outline=(255, 255, 255, 230), width=4)
            fv = fuente(F_ANT, 70)
            # (cada nombre en su mitad: si no entra, la letra se achica)
            for nom, cx in ((iz, 245), (de, 735)):
                tam = 82
                while tam > 40 and fuente(F_BEB, tam).getlength(nom) > 380: tam -= 4
                dc.text((cx, 78), nom, font=fuente(F_BEB, tam), fill=(255, 255, 255, 255), anchor='mm')
            dc.text((490, 76), 'VS', font=fv, fill=(255, 255, 255, 255), anchor='mm')
            pegar(lienzo, capa, W / 2, 1600, max(0.01, k), 0, min(1, k * 1.5))
    # (los textos)
    for a, b, txt, lu, tam, col, f, giro in TX:
        if a <= t < b:
            k = rebote((t - a) / 0.2); sale = 1 - ss(b - 0.1, b, t) if b < DUR else 1.0
            flota = math.sin((t - a) * 2.4) * 6 if lu.startswith('logo') else 0
            latido = 1 + (0.03 * math.sin(t * 7.0) if lu == 'logo1' else 0)
            pegar(lienzo, texto_capa(txt, tam, col, f), W / 2, LUGAR[lu] + flota, max(0.01, k) * latido, giro, min(1.0, k * 2) * sale)
    # (la marca, chiquita arriba a la izquierda, salvo en el cierre)
    if 1.2 <= t < 35.4 and not imp:
        pegar(lienzo, texto_capa('JXMOD', 46, (255, 255, 255), F_ANT), 150, 200, 1, 0, 0.75)
    # (el fundido final)
    if t > DUR - 0.6: lienzo = Image.blend(lienzo, Image.new('RGB', (W, H), (0, 0, 0)), ss(DUR - 0.6, DUR, t))
    return lienzo

def hacer(rango):
    sal, a, b = rango
    for n in range(a, b): cuadro(n).save(os.path.join(sal, 'm%04d.jpg' % n), quality=90)
    return b - a

if __name__ == '__main__':
    sal = sys.argv[1]; os.makedirs(sal, exist_ok=True)
    a = int(float(sys.argv[2]) * FPS) if len(sys.argv) > 2 else 0; b = int(float(sys.argv[3]) * FPS) if len(sys.argv) > 3 else int(DUR * FPS)
    partes = [(sal, x, min(b, x + 30)) for x in range(a, b, 30)]
    with Pool(4) as p: print(sum(p.map(hacer, partes)), 'cuadros')
