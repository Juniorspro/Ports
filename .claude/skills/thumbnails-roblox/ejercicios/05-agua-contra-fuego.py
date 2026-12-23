"""Ejercicio 5 · Dos elementos que chocan, con control de valores en grises (método de @solicel, «thumbnail for a game»).
Idea: maestra del agua en escorzo a la izquierda, peleador de fuego que cae desde la derecha. Género: poderes / PvP.
Uso:  python 05-agua-contra-fuego.py escena | retoque | todo   [carpeta de salida]"""
import os, sys, random; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(A, '..', 'scripts'))
import numpy as np; import ropa as R
que = sys.argv[1] if len(sys.argv) > 1 else 'todo'; SAL = sys.argv[2] if len(sys.argv) > 2 else 'salida'; N = os.path.join(SAL, '05'); os.makedirs(SAL, exist_ok=True); CAL = int(os.environ.get('CALIDAD', 100))

def escena():
    import cuerpo as K; CH = (.15, -2.2, 3.35)                      # CH: el punto donde chocan los poderes
    K.limpia(1920, 1080, 20); K.ambiente('#a9a6e0', .7)
    A_ = K.personaje('agua', dict(t=(-2.75, -1.2, 2.75, 34, 16, 12), h=(16, -8, -8), d=dict(p=-66, a=50, codo=70), i=dict(a_punto=CH, largo=1.12, f=.35, s=.1, r=10), D=dict(p=-46, a=20, codo=-30), I=dict(p=86, a=6, codo=-96, f=.2)),
        R.viste(R.kimono('#2f6fe0', '#ffffff', '#ffd23a', pecho='#1c2f66', piel='#e9b48e'), R.pantalon('#e9f1ff', zapato='#1c2f66', suela='#ffd23a', franja=None)), R.cara('furia', iris='#18c0ff'), piel='#e9b48e', cabello=dict(estilo='largo', c='#e4f4ff', punta='#5ac8ff', viento=(-1.5, 1.2, .8)), accesorios=[dict(tipo='vincha', c='#ffd23a', viento=(-1.3, 1.2, .5))])
    F_ = K.personaje('fuego', dict(t=(4.75, 1.2, 5.7, -44, 24, -16), h=(-14, -18, 8), d=dict(a_punto=CH, largo=1.1, f=.4, r=-10), i=dict(p=-62, a=56, codo=84), D=dict(p=74, a=8, codo=-100), I=dict(p=-30, a=16, codo=-56)),
        R.viste(R.campera('#a01a24', '#16161e', '#ffb52a', dibujo=R.rayo('#ff7a1f'), piel='#a8683f'), R.pantalon('#23202c', zapato='#ff7a1f', suela='#ffe9c8', franja='#ff7a1f')), R.cara('grito', iris='#ff8a1f'), piel='#a8683f', cabello=dict(estilo='puntas', c='#3a0c10', punta='#ff6a1f', viento=(.8, .8, .8)), accesorios=[dict(tipo='bufanda', c='#ff7a1f', viento=(1.5, 1.2, 1.1))])
    z = random.Random(6); K.piso('#7f7aa8', z=0); pi = K.material('piedra', '#8b86b4', rugoso=.85)
    for x, y, a, i in ((-6.6, 4, 9, 9), (-9.5, 9, 13, -6), (7.8, 6.5, 12, -12), (11.5, 12, 15, 7), (2.4, 15, 11, 5)):
        for k in range(int(a / 1.5)): K.caja(f'pilar{x}{k}', (x + i * .03 * k, y, .8 + 1.55 * k), (1.7, 1.7, 1.5), pi, (0, i, z.uniform(-14, 14)), .12)
    for i in range(34): s = z.uniform(.2, 1.); K.caja(f'cascote{i}', (z.uniform(-8, 8), z.uniform(-3.4, 8), z.uniform(0, 7) if i % 3 == 0 else .1), (s, s * z.uniform(.5, 1), s * z.uniform(.5, 1)), pi, [z.uniform(0, 90) for _ in range(3)], .06)
    K.luz((-7, -8, 9), (-2, 0, 3), 1300, '#ffffff', 4); K.luz((1, -1.5, 5.5), (-2.6, -1, 3), 260, '#54d4ff', 1.5); K.luz((1.4, -1, 3.2), (4.4, 2.6, 5.2), 700, '#ff7a1f', 1.5); K.luz((9, 8, 9), (4, 2, 5), 1600, '#ff5a1f', 3); K.luz((-9, 5, 6), (-2.7, -1, 3), 1200, '#3a8cff', 3)
    K.camara((-1.1, -8.6, 1.15), (.45, 0, 3.75), 55, rol=6); K.guarda_blend(N + '.blend'); K.rinde(N, CAL, puntos={'choque': CH, 'mano_a': K.mano(A_, 'i'), 'mano_f': K.mano(F_, 'd'), 'pie_f': K.mano(F_, 'D'), 'torso_f': A_[0].translation * 0 + F_[0].translation, 'torso_a': A_[0].translation, **{'a_' + k: v for k, v in K.ojos(A_).items()}, **{'f_' + k: v for k, v in K.ojos(F_).items()}})

def retoque():
    import retoque as T, pincel as P; from taller import Pasos, control
    D = T.abre(N); h, w = D['alfa'].shape; e = w / 1920; p = Pasos(N); HA, HF = T.suma_mascaras(D, 'agua'), T.suma_mascaras(D, 'fuego'); H = np.maximum(HA, HF); S = D['alfa'] * 1.; q = lambda n: np.array(D['p_' + n], float); c, tf, ta = q('choque'), q('torso_f'), q('torso_a'); papel = np.full((h, w, 3), .96, 'f4'); az = '#3a5bd6'
    fina = T.linea(D, 1.2 * e, 5 * e, 2, .5); bo = T.capa(T.capa(papel, az, 'normal', .55, T.ondula(fina, 5 * e, 60, 5) * S), az, 'normal', .7, fina * S); l = P.Lienzo(w, h); from ropa import pinta
    for i in range(18): a = i * .349; l.c.drawLine(c[0], c[1], c[0] + np.cos(a) * w, c[1] + np.sin(a) * w, pinta('#ff6a5a', .35, 2 * e))
    p('boceto: todo apunta al choque', T.capa(bo, l.capa())); PE = T.suma_mascaras(D, 'agua_pelo', 'fuego_pelo'); tinta = T.linea(D, 2.4 * e, 1.2 * e, 4) * (1 - .8 * PE); p('línea limpia', T.capa(papel, '#150c28', 'normal', 1., tinta * S)); plano = T.srgb(D['albedo'])
    f = P.degrade(w, h, ['#1d3fae', '#6a5ad0', '#ff8a5a', '#ffd98a'], (0, .1), (1, .75)); f = T.capa(f, P.nubes(w, h, .60 * h, 90 * e, ('#fff0e0', '#f0a6b0', '#8a6ad0'), 8, None, 14, .8)); f = T.capa(f, P.ciudad(w, h, .80 * h, '#4a3f8e', 14, (120 * e, 330 * e), (70 * e, 170 * e), None, '#c07ab0'), 'normal', .7)
    im = p('color plano y fondo', T.capa(f * (1 - S[..., None]) + plano * S[..., None], '#150c28', 'normal', .9, tinta * S)); s, L = T.tinta_plana(D, '#3f2f96', (.28, .60), .05, .16); s = T.niebla(s, D, '#ffab86', 12, 46, .75, 1 - H)
    im = f * (1 - S[..., None]) + s * S[..., None]; g = np.repeat(T.lum(T.capa(im, '#150c28', 'normal', .9, tinta * S))[..., None], 3, -1); p('control en grises: ¿se separan?', g); im = p('sombra pintada con pliegues', im)
    im = T.borde_luz(im, D, HA, (.8, -.6), '#7fe9ff', 9 * e, 1.1); im = T.borde_luz(im, D, HA, (-1, -.2), '#7a8cff', 5 * e, .6); im = T.borde_luz(im, D, HF, (1, -.5), '#ffc04a', 9 * e, 1.15); im = T.borde_luz(im, D, HF, (-1, .3), '#ff5a2a', 7 * e, .8); im = T.mezcla(im, T.esquiva_quema(T.oleo(im, max(2, round(4 * e)), 2, borde=.5), .35, 16 * e), S * .9); im = T.capa(im, '#150c28', 'normal', .92, tinta * S); im = T.capa(im, '#150c28', 'normal', .85, T.contorno(H, 4 * e)); im = p('luz de cada elemento en su dueño', im)
    # fuego: un anillo por atrás del peleador y otro por delante; agua: una cinta que rodea a la maestra y va al choque
    R1 = 330 * e; ani = lambda ce, r, a0, a1, ap=.42, n=9, gi=-.35: [(ce[0] + r * np.cos(a) * np.cos(gi) - r * ap * np.sin(a) * np.sin(gi), ce[1] + r * np.cos(a) * np.sin(gi) + r * ap * np.sin(a) * np.cos(gi)) for a in np.linspace(a0, a1, n)]
    fa = P.corriente(w, h, ani(tf - (0, 40 * e), R1 * 1.45, 3.4, 6.5), [30 * e, 95 * e, 80 * e], 'fuego', 3, .85); fd = P.corriente(w, h, [tuple(tf + np.array(v) * e) for v in ((430, -150), (470, 90), (330, 330), (60, 420), (-190, 330))] + [tuple(c + (70 * e, 150 * e)), tuple(c)], [40 * e, 80 * e, 84 * e, 70 * e], 'fuego', 8, .8, punta=(.12, .12)); aa = P.corriente(w, h, ani(ta, R1 * 1.35, 3.0, 6.0, .40, 9, .25), [24 * e, 74 * e, 66 * e], 'agua', 4, .7); ad = P.corriente(w, h, ani(ta + (0, 60 * e), R1 * 1.35, .5 + 2.7, .55, .42, 9, .25) + [tuple(c - (190 * e, -46 * e)), tuple(c)], [40 * e, 80 * e, 70 * e, 86 * e], 'agua', 6, .75, punta=(.12, .10))
    im = T.capa(im, aa, 'normal', 1., 1 - HA); im = p('agua: cinta por detrás y por delante', T.capa(im, ad)); im = T.capa(im, fa, 'normal', 1., 1 - H); im = p('fuego: el color opuesto', T.capa(im, fd))
    for k, r_, col in ((.7, 330, '#ff4fc4'), (.9, 170, '#ffd0ff')): im = T.foco(im, tuple(c), r_ * e / w, col, k, 'trama')
    l = P.Lienzo(w, h); [P.estallido(l.c, *c, r_ * e, n_, co, s_) for r_, n_, co, s_ in ((190, 13, '#ff7ae0', 3), (140, 12, '#ffd6ff', 8), (92, 11, '#ffffff', 5))]; im = T.capa(im, l.capa()); im = T.capa(im, P.rayo(w, h, tuple(c), tuple(c + (30 * e, -430 * e)), 9 * e, 'rosa', 4, brillo=18 * e)); im = T.capa(im, P.rayo(w, h, tuple(c), tuple(c + (-60 * e, 400 * e)), 8 * e, 'rosa', 9, brillo=18 * e))
    im = T.capa(im, P.chispas(w, h, 70, (0, 0, .55 * w, h), tuple(c), '#5ad8ff', (2 * e, 9 * e), semilla=4), 'trama', 1., 1 - H * .8); im = T.capa(im, P.chispas(w, h, 80, (.5 * w, 0, w, h), tuple(c), '#ff9a2a', (2 * e, 9 * e), semilla=7), 'trama', 1., 1 - H * .8); im = p('el choque: rosa y blanco', im)
    im = T.capa(im, P.velocidad(w, h, tuple(c), 64, .98, '#ffffff', (2, 10), 5, .45), 'normal', 1., 1 - H); im = T.resplandor(im, .84, 18 * e, .42); im = T.satura(im, 1.06, .12); im = T.vineta(im, (.52, .45), .5, c='#0c0420'); im = p('brillo y viñeta', T.nitidez(T.aberracion(im, 1.4 * e), 1.2, .45)); T.guarda(N + '.jpg', im); p.hoja(3); control(im, N + '-control.jpg')
if que in ('escena', 'todo'): escena()
if que in ('retoque', 'todo'): retoque()
