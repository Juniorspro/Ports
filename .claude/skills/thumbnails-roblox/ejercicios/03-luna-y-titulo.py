"""Ejercicio 3 · Gráfica: luna gigante, silueta chica y título (método de @systemisrtx).
Idea: un caballero solo sobre una roca que flota. Género: aventura. Todo se dibuja; Blender sólo da la silueta.
Uso:  python 03-luna-y-titulo.py escena | retoque | todo   [carpeta de salida]"""
import os, sys, math, random; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(A, '..', 'scripts'))
import numpy as np; import ropa as R
que = sys.argv[1] if len(sys.argv) > 1 else 'todo'; SAL = sys.argv[2] if len(sys.argv) > 2 else 'salida'; N = os.path.join(SAL, '03'); os.makedirs(SAL, exist_ok=True); CAL = int(os.environ.get('CALIDAD', 100))

def escena():
    import cuerpo as K
    K.limpia(1920, 1080, 12); K.ambiente('#6b4a9a', .5)
    M = K.personaje('el', dict(t=(0, 0, 3, 158, -4, 0), h=(24, -6, 8), d=dict(p=4, a=34, codo=6, r=96), i=dict(p=-8, a=14, codo=16), D=dict(p=8, a=9), I=dict(p=-10, a=8)), R.viste(R.buzo('#2a1a44', '#ff7a59'), R.pantalon('#22163a')), cabello=dict(estilo='puntas', c='#1b1030', punta='#4a2a70', viento=(-1.0, 0, .2)), accesorios=[dict(tipo='capa', c='#4a1746', viento=(4.4, .6, 1.5)), dict(tipo='espadon', c='#5a3f86', c2='#ff9a6a')])
    K.luz((-6, 9, 7), (0, 0, 3), 1600, '#ffb48a', 5); K.luz((6, 7, 4), (0, 0, 3), 700, '#3be0d0', 2)
    K.camara((0, -19, 2.2), (0, 0, 3.4), 30); K.guarda_blend(N + '.blend'); K.rinde(N, CAL)

def retoque():
    import skia, cv2; import retoque as T, pincel as P; from taller import Pasos, control; from ropa import pinta, poli, trazo
    D = T.abre(N); h, w = D['alfa'].shape; e = w / 1920; p = Pasos(N); z = random.Random(5); H = T.suma_mascaras(D, 'el'); LC = (.60 * w, .43 * h); LR = 395 * e
    im = P.degrade(w, h, ['#140726', '#2a0d47', '#6b1f63', '#d9485f', '#ff9a6a']); im = T.capa(im, P.estrellas(w, h, 220, 3, '#ffe9d0', .7)); im = p('degradé y estrellas', im)
    im = T.capa(im, P.luna(w, h, LC, LR, '#fff3d6', '#ffc99a', '#ff7a59', 4, .9)); im = p('la luna: la mancha más clara', im)
    im = T.capa(im, P.nubes(w, h, .80 * h, 110 * e, ('#ff9a7a', '#c84a78', '#5a1c66'), 7, '#ffd0a8', 15)); im = p('banco de nubes', im)
    l = P.Lienzo(w, h); k = l.c                                    # órbitas: arcos finos, anillo con marcas de reloj y runas
    for r, g, a0, a1, c in ((1.16, 3, 200, 250, '#fff3d6'), (1.24, 9, 0, 360, '#ffb48a'), (1.30, 2, 0, 360, '#ffd9b0'), (1.46, 3, 150, 200, '#3be0d0'), (1.60, 2, 0, 360, '#ff9a7a'), (1.78, 5, -60, 130, '#3be0d0')): q = LR * r; k.drawArc(skia.Rect.MakeXYWH(LC[0] - q, LC[1] - q, 2 * q, 2 * q), a0, a1, False, pinta(c, .85, g * e))
    for i in range(72): t = math.radians(5 * i); a, b = (1.315, 1.40 if i % 6 == 0 else 1.345); k.drawLine(LC[0] + math.cos(t) * LR * a, LC[1] + math.sin(t) * LR * a, LC[0] + math.cos(t) * LR * b, LC[1] + math.sin(t) * LR * b, pinta('#ffd9b0', .9, (5 if i % 6 == 0 else 2) * e))
    for i in range(12):
        t = math.radians(30 * i + 15); x, y = LC[0] + math.cos(t) * LR * 1.24, LC[1] + math.sin(t) * LR * 1.24; k.save(); k.translate(x, y); k.rotate(30 * i + 105); s = 26 * e; k.drawPath(poli([(0, -s), (s * .5, 0), (0, s), (-s * .5, 0)]), pinta('#2a0d47')); k.drawPath(poli([(0, -s), (s * .5, 0), (0, s), (-s * .5, 0)]), pinta('#ffd9b0', 1, 3 * e)); k.restore()
    an = l.capa(); im = T.capa(im, an, 'trama', .85); im = T.capa(im, np.dstack([an[..., :3], T.desenfoca(an[..., 3], 10 * e)]), 'trama', .6); im = p('órbitas y marcas de reloj', im)
    l = P.Lienzo(w, h); k = l.c; bx, by = LC[0], .765 * h; B = [(bx - 330 * e, by - 6 * e), (bx - 180 * e, by - 22 * e), (bx + 40 * e, by - 14 * e), (bx + 260 * e, by - 26 * e), (bx + 350 * e, by + 4 * e), (bx + 250 * e, by + 60 * e), (bx + 170 * e, by + 150 * e), (bx + 90 * e, by + 130 * e), (bx + 20 * e, by + 260 * e), (bx - 60 * e, by + 140 * e), (bx - 150 * e, by + 170 * e), (bx - 240 * e, by + 70 * e)]; roca = poli(B)
    k.drawPath(roca, pinta(degrade=((0, by - 30 * e), (0, by + 260 * e), ['#3a1a52', '#160a2a']))); k.save(); k.clipPath(roca, True); [k.drawPath(poli([(x, by - 40 * e), (x + s_ * e, by - 40 * e), (x + (s_ * .8 + z.uniform(-20, 20)) * e, by + z.uniform(30, 110) * e), (x + z.uniform(20, 60) * e, by + z.uniform(120, 230) * e), (x + z.uniform(-30, 10) * e, by + z.uniform(40, 90) * e)]), pinta(c_, .8)) for x, s_, c_ in ((bx - 330 * e, 120, '#6a2a68'), (bx - 190 * e, 90, '#241038'), (bx - 70 * e, 170, '#54205e'), (bx + 60 * e, 60, '#1c0a33'), (bx + 130 * e, 150, '#451a56'), (bx + 270 * e, 80, '#241038'))]; [k.drawPath(trazo([(x, by - 10 * e), (x + q * .3, by + 40 * e), (x + q, by + 110 * e)], 5 * e, (0, 1)), pinta('#140726', .8)) for x, q in ((bx - 250 * e, 40 * e), (bx - 40 * e, -30 * e), (bx + 190 * e, 26 * e))]; k.restore(); k.drawPath(poli([(x, y) for x, y in B[:5]], cierra=False), pinta('#ffcf9a', 1, 6 * e))
    for _ in range(26): x = bx + z.uniform(-560, 560) * e; y = by + z.uniform(-60, 230) * e; s = z.uniform(5, 26) * e; q = [(x + math.cos(a) * s * z.uniform(.6, 1.1), y + math.sin(a) * s * z.uniform(.6, 1.1)) for a in np.arange(5) * 1.2566]; k.drawPath(poli(q), pinta('#241038')); k.drawPath(poli(q[3:] + q[:1], cierra=False), pinta('#ff9a7a', .9, 2.5 * e))
    ESC = .92; pie = np.nonzero(D['m_el_4'] + D['m_el_5'] > .5)[0].max(); cx = .5 * w; Mx = np.float32([[ESC, 0, bx - 20 * e - cx * ESC], [0, ESC, by - 16 * e - pie * ESC]]); mueve = lambda a: cv2.warpAffine(a.astype('f4'), Mx, (w, h), flags=cv2.INTER_AREA); m = mueve(H)
    im = T.capa(im, l.capa()); g = P.degrade(w, h, ['#140726', '#1c0a33', '#5a1c66'], (0, .35), (0, .78)); s = mueve(T.base(D, ao=.5)); s = T.mezcla(g, np.clip(s * 1.1, 0, 1), .55); im = p('silueta contra la luna', im * (1 - m[..., None]) + g * m[..., None])
    im = im * (1 - m[..., None]) + s * m[..., None]; E = {q: mueve(D[q]) for q in ('normal',)}; im = T.borde_luz(im, E, m, (-1, -.8), '#ffe2b0', 6 * e, 1.1); im = T.borde_luz(im, E, m, (1, -.2), '#3be0d0', 5 * e, .9); im = p('volumen apenas y luz de borde', im)
    im = T.capa(im, P.nubes(w, h, .955 * h, 80 * e, ('#c84a78', '#5a1c66', '#1c0a33'), 12, '#ff9a7a', 19)); l = P.Lienzo(w, h)
    for _ in range(9): x, y, q = z.choice((z.uniform(.02, .34), z.uniform(.82, .97))) * w, z.uniform(.02, .20) * h, z.uniform(90, 260) * e; l.c.drawPath(trazo([(x, y), (x + q, y - q * .42)], z.uniform(3, 7) * e, (.0, 1)), pinta('#fff3d6', .9)); l.c.drawCircle(x, y, 5 * e, pinta('#ffffff'))
    im = T.capa(im, l.capa(), 'trama'); im = T.capa(im, P.chispas(w, h, 70, (0, .3 * h, w, h), c='#ffb48a', tam=(2 * e, 6 * e), largo=(1, 2), semilla=5), 'trama', .8); im = p('nubes de adelante y estrellas fugaces', im)
    t = P.titulo(w, h, 'MOON', .045 * w, .36 * h, 250 * e, 'NewRocker', ('#ffffff', '#ffe2b0', '#ff9a6a'), '#1c0a33', 13 * e, None, fondo3d='#7a2f6a', hondo=(0, 12 * e), giro=-3, inclina=-.06, brillo=.25, ancla='izq', resplandece='#ff5a7a'); t2 = P.titulo(w, h, 'BOUND', .05 * w, .56 * h, 205 * e, 'NewRocker', ('#d6fffa', '#3be0d0', '#1a8fa8'), '#1c0a33', 13 * e, None, fondo3d='#0f4a66', hondo=(0, 12 * e), giro=-3, inclina=-.06, brillo=.25, ancla='izq', resplandece='#1a8fa8')
    im = p('título', T.capa(T.capa(im, t2), t)); im = T.resplandor(im, .82, 20 * e, .45); im = T.vineta(im, (.58, .45), .5, c='#0d0420'); im = p('resplandor y viñeta', T.grano(im, .012)); T.guarda(N + '.jpg', im); p.hoja(3); control(im, N + '-control.jpg')
if que in ('escena', 'todo'): escena()
if que in ('retoque', 'todo'): retoque()
