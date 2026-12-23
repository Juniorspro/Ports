"""Ejercicio 2 · Render simple → pintura extrema (método de @tweinxuri.designer).
Idea: una espadachina de noche, todo en verdes, con un solo acento magenta. Género: juego de espadas / RPG.
Uso:  python 02-antes-y-despues.py escena | retoque | todo   [carpeta de salida]"""
import os, sys; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(A, '..', 'scripts'))
import numpy as np; import ropa as R
que = sys.argv[1] if len(sys.argv) > 1 else 'todo'; SAL = sys.argv[2] if len(sys.argv) > 2 else 'salida'; N = os.path.join(SAL, '02'); os.makedirs(SAL, exist_ok=True); CAL = int(os.environ.get('CALIDAD', 100))
PAL = ['#02100f', '#053a36', '#0a7a5e', '#35d58e', '#b6ffcf', '#ffffff']          # una sola familia de color, de negro verdoso a blanco

def escena():
    import cuerpo as K
    K.limpia(1920, 1080, 24); K.ambiente('#c9c6da', .8)
    M = K.personaje('ella', dict(t=(1.0, 0, 3.6, 18, 18, 14), h=(-16, -8, -12), d=dict(a_punto=(-2.3, -4.2, 3.5), codo=10, r=-150, largo=1.18, f=.2), i=dict(p=-60, a=62, codo=58, r=20), D=dict(p=88, a=16, codo=-92, f=.15), I=dict(p=-22, a=22, codo=-58)),
        R.viste(R.kimono('#3f9f88', '#effff6', '#e0286e', pecho='#1d3a36', piel='#f0b48c'), R.pantalon('#2a6a5f', zapato='#eafff4', suela='#123230', franja=None)), R.cara('furia', iris='#ff2d7a', marca=R.cicatriz), cabello=dict(estilo='largo', c='#123a38', punta='#4fd0a4', viento=(1.6, .9, .7)), accesorios=[dict(tipo='bufanda', c='#e0286e', viento=(1.6, 1.0, .9)), dict(tipo='katana', c='#e9fff4', c2='#ffd98a')])
    K.piso('#b9b4c9'); K.luz((-4, -7, 8), (0, 0, 2.6), 900, '#ffffff', 4); K.luz((5, 4, 5), (0, 0, 3), 700, '#ffffff', 2); K.luz((-6, 4, 5), (0, 0, 3), 500, '#ffffff', 2)
    K.camara((-1.0, -7.4, 2.0), (-.25, 0, 3.75), 46, rol=9); K.guarda_blend(N + '.blend'); K.rinde(N, CAL, puntos={**K.ojos(M), 'mano': K.mano(M, 'd'), 'filo': M[2] @ __import__('mathutils').Vector((0, -4.05, -.72))})

def retoque():
    import retoque as T, pincel as P; from taller import Pasos, control, antes_despues; from ropa import pinta, trazo
    D = T.abre(N); h, w = D['alfa'].shape; e = w / 1920; p = Pasos(N); H = T.suma_mascaras(D, 'ella'); O, I = D['p_ojo_d'], D['p_ojo_i']; hoja = T.suma_mascaras(D, 'ella_katana_0'); buf = T.suma_mascaras(D, 'ella_bufanda'); pelo = T.suma_mascaras(D, 'ella_pelo')
    antes = p('render simple, fondo gris', T.base(D, T.capa(np.full((h, w, 3), .72, 'f4'), '#8f8aa3', 'normal', .5), ao=.35)); per = T.base(D, np.zeros((h, w, 3), 'f4'), ao=.8)
    # fondo pintado de atrás para adelante: cielo → luna → ciudad → humo
    f = P.degrade(w, h, ['#021a1c', '#06483f', '#1fae7c', '#c8ffd9']); c = (.66 * w, .33 * h); f = T.capa(f, P.luna(w, h, c, 300 * e, '#f2ffe9', '#bff5cf', '#3bf0a0', 3)); f = T.capa(f, P.vortice(w, h, c, 620 * e, ['#02100f', '#053a36', '#0f8f68', '#6bf0b0', '#eafff2'], 4, 1.6, 4), 'trama', .28)
    for i, (y, k, col) in enumerate([(.80, .62, '#0e7a5c'), (.90, .8, '#075244'), (1.0, 1., '#03302b')]): f = T.capa(f, P.ciudad(w, h, y * h, col, 5 + i, (140 * e * k, 470 * e * k), (60 * e, 170 * e), '#eaffb0', None))
    f = T.capa(f, P.humo(w, h, [(-50, .86 * h), (.4 * w, .78 * h), (w + 50, .88 * h)], 150 * e, ('#0b5f4c', '#43d69a', '#d6ffe6'), 3, .8)); f = p('fondo pintado por capas', T.oleo(f, max(2, round(5 * e)), 2))
    im = p('personaje encima, sin tratar', f * (1 - H[..., None]) + per * H[..., None])
    g = T.curva(per, [(0, .02), (.18, .13), (.5, .58), (.8, .95), (1, 1)]); m = T.mapa_degradado(g, PAL, .74); m = T.mezcla(m, T.mapa_degradado(g, ['#1c0010', '#8a0f46', '#ff2d7a', '#ffc0d6', '#ffffff']), np.clip(buf + D['m_ella_cara'].astype('f4') * 0, 0, 1) * .85); piel = np.clip(D['m_ella_1'].astype('f4') + D['m_ella_cara'].astype('f4'), 0, 1); m = T.mezcla(m, T.balance(g, '#0a7a5e', '#ffd0b0', '#ffffff', .3), piel * .5)
    im = f * (1 - H[..., None]) + m * H[..., None]; im = p('todo a una sola familia de color', im)
    im = p('pincel: planos y brillos quemados', T.mezcla(im, T.esquiva_quema(T.oleo(T.claridad(im, 26 * e, .8), max(2, round(5 * e)), 2, borde=.5), .42, 14 * e), H))
    im = T.borde_luz(im, D, H, (1, -.45), '#d9ffe6', 12 * e, 1.15); im = T.borde_luz(im, D, H, (-1, .1), '#24e39a', 8 * e, .7); im = p('luz de borde fuerte', im)
    t = T.linea(D, 2.6 * e, 1.2 * e, 3) * H; im = T.capa(im, '#010b0c', 'normal', .92, t); im = T.capa(im, '#010b0c', 'normal', .9, T.contorno(H, 4 * e)); l = P.Lienzo(w, h); z = __import__('random').Random(6)   # mechones sueltos dibujados a mano
    orilla = pelo * (T.desenfoca(H, 14 * e) < .72); ys, xs = np.nonzero(orilla > .5); cen = (O + I) / 2   # nacen en la orilla del pelo y siguen el viento, nunca sobre la cara
    for _ in range(46):
        i = z.randrange(len(xs)); x, y = xs[i], ys[i]; q = z.uniform(26, 90) * e
        if x < cen[0] - 60 * e: continue
        l.c.drawPath(trazo([(x, y), (x + q * .7, y - q * .10), (x + q * 1.5, y - q * z.uniform(-.1, .5))], z.uniform(2, 7) * e, (.5, 1)), pinta(z.choice(('#021514', '#0a7a5e', '#7dffc0', '#eafff2')), .9))
    im = p('tinta y mechones a mano', T.capa(im, l.capa()))
    l = P.Lienzo(w, h)                                             # ojos: núcleo blanco, halo magenta y estela
    for q in (O, I): x, y = q; l.c.drawPath(trazo([(x, y), (x + 90 * e, y - 26 * e), (x + 230 * e, y - 12 * e)], 26 * e, (.1, 1)), pinta('#ff2d7a', .75, borroso=7 * e)); l.c.drawPath(trazo([(x - 6 * e, y), (x + 60 * e, y - 16 * e), (x + 150 * e, y - 8 * e)], 9 * e, (.1, 1)), pinta('#ffd9e8')); l.c.drawCircle(x, y, 15 * e, pinta('#ff2d7a', .9, borroso=8 * e)); l.c.drawOval(__import__('skia').Rect.MakeXYWH(x - 11 * e, y - 6 * e, 22 * e, 12 * e), pinta('#ffffff'))
    im = T.capa(im, l.capa(), 'normal'); im = T.capa(im, '#ffffff', 'normal', .85, T.desenfoca(np.clip(hoja - .2, 0, 1), 1.5 * e)); im = T.capa(im, '#35ff9e', 'trama', .8, T.desenfoca(hoja, 26 * e))
    mx, my = D['p_mano']; fx, fy = D['p_filo']; pal = ['#03241f', '#0c8a62', '#35e39a', '#b6ffcf', '#ffffff']; delante = [P.rayo(w, h, (fx, fy), (fx - .10 * w, .98 * h), 9 * e, pal, 3, brillo=20 * e), P.rayo(w, h, (mx, my), (.40 * w, .02 * h), 8 * e, pal, 8, brillo=20 * e), P.destello(w, h, (fx, fy), 150 * e, '#8dffc6', giro=.3)]
    for c_ in delante: im = T.capa(im, c_)
    im = T.capa(im, P.chispas(w, h, 90, desde=(mx, my), c='#6bffb4', tam=(2 * e, 10 * e), semilla=4), 'trama'); im = T.capa(im, P.chispas(w, h, 16, c='#ff2d7a', tam=(3 * e, 8 * e), semilla=9), 'trama'); im = p('tajo, rayos y chispas', im)
    im = T.capa(im, P.velocidad(w, h, (.5 * w, .42 * h), 40, .92, '#02100f', (3, 16), 2, .85)); im = T.resplandor(im, .80, 18 * e, .5); im = T.curva(im, [(0, 0), (.25, .19), (.7, .78), (1, 1)]); im = T.vineta(im, (.5, .42), .6, c='#010a0c'); arco = P.tajo(w, h, [(fx, fy), (.015 * w, .45 * h), (.09 * w, .80 * h), (.36 * w, .99 * h), (.74 * w, .95 * h), (1.0 * w, .66 * h)], 92 * e, pal, 5, 30 * e); im = T.capa(im, arco); im = p('acabado', T.nitidez(T.aberracion(im, 1.6 * e), 1.2, .5)); T.guarda(N + '.jpg', im); antes_despues(antes, im, N + '-antes-despues.jpg', .46); p.hoja(3); control(im, N + '-control.jpg')
if que in ('escena', 'todo'): escena()
if que in ('retoque', 'todo'): retoque()
