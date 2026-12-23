"""Ejercicio 1 · Escena completa en Blender y retoque encima (método de @anahalter).
Idea: un pibe corre hacia vos y estira la mano; atrás viene un coloso. Género: escape / obby.
Uso:  python 01-escena-completa.py escena | retoque | todo   [carpeta de salida]"""
import os, sys; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(A, '..', 'scripts'))
import numpy as np; import ropa as R
que = sys.argv[1] if len(sys.argv) > 1 else 'todo'; SAL = sys.argv[2] if len(sys.argv) > 2 else 'salida'; N = os.path.join(SAL, '01'); os.makedirs(SAL, exist_ok=True); CAL = int(os.environ.get('CALIDAD', 100))

def escena():
    import cuerpo as K; from mathutils import Vector
    K.limpia(1920, 1080, 28); K.ambiente('#8fb6ff', .7); cam = (0, -6.3, 1.75)
    # héroe: la mano se estira a propósito (largo=1.75) para que llegue casi a la lente; eso es el escorzo
    K.personaje('heroe', dict(t=(1.35, 0, 3.0, 10, 20, -13), h=(-12, -20, 10), d=dict(a_punto=(-1.5, -7.2, 1.75), largo=1.75, r=12, f=.2), i=dict(p=-70, a=30, codo=70), D=dict(p=66, a=6, codo=-80), I=dict(p=-38, a=5, codo=-62)),
        R.viste(R.buzo('#ff7a1f', '#fff1d8', remera='#2b2f45', logo=R.rayo('#fff1d8'), piel='#e59a68'), R.pantalon('#27304f', zapato='#f4f4f8', suela='#ff7a1f', franja='#ff7a1f')), R.cara('miedo', iris='#1f8f6a'), piel='#e8a070', cabello=dict(estilo='revuelto', c='#4a2114', punta='#c8652e', viento=(0, .5, .15)), accesorios=[dict(tipo='auriculares', c='#23242f', c2='#fff1d8')])
    # coloso: el mismo muñeco a escala 3.4, inclinado sobre el héroe, con las manos abiertas a los costados
    K.personaje('coloso', dict(t=(-3.6, 13.5, 7.5, -12, 18, 5), h=(10, 12, -10), d=dict(a_punto=(-14.5, 3, 10.5), codo=34, r=14), i=dict(a_punto=(8.8, 3, 12.6), codo=30, r=-14), D=dict(p=34, a=8, codo=-40), I=dict(p=-26, a=10, codo=-30)), R.viste(R.buzo('#2c1f52', '#b14cff', piel='#8a5ad0'), R.pantalon('#1d1738', franja='#b14cff')), R.cara('furia', iris='#ffd23a', brillo='#ff2d6a'), piel='#8a5ad0', cabello=dict(estilo='puntas', c='#1a1036', punta='#8a3cff'), accesorios=[dict(tipo='corona', c='#ff2d6a', c2='#ffb52a')], escala=3.4, brillo_cara=.5)
    K.piso('#8fa4dc', baldosa=4, c2='#5b6fb4'); z = __import__('random').Random(4)
    for i in range(18): a = 1 if i % 2 else -1; K.caja(f'col{i}', (a * (12.5 + z.uniform(0, 3)), 3 + i * 3.2, 3), (2.6, 2.6, 6 + z.uniform(0, 6)), '#a3b2e2', (z.uniform(-5, 5), z.uniform(-9, 9), z.uniform(0, 40)), .12)
    for i in range(34): s = z.uniform(.15, .95); x = z.uniform(-9, 9); K.caja(f'roca{i}', (x, z.uniform(1.5, 9), z.uniform(.2, 8) if x > 5 or x < -7.5 else z.uniform(.1, 2.6)),   # ninguna tapa una cara
            (s, s * z.uniform(.6, 1.2), s), '#9aaade', [z.uniform(0, 90) for _ in range(3)], .05)
    K.luz((-5, -9, 8), (1.3, 0, 3.8), 1150, '#ffe9cc', 3.5); K.luz((6, 4.5, 6), (1.3, 0, 3.6), 1300, '#58c4ff', 2); K.luz((-4, 4.5, 6), (1.3, 0, 3.2), 800, '#ff5ac8', 2); K.luz((-10, -4, 16), (-3.4, 12, 13), 7000, '#ffd0f0', 5); K.luz((9, 20, 20), (-3.4, 12, 13), 12000, '#4cc4ff', 6); K.luz((-15, 20, 16), (-3.4, 12, 12), 9000, '#ff4c9a', 6)
    K.camara(cam, (.05, 4, 4.15), 61, rol=-6); K.guarda_blend(N + '.blend'); K.rinde(N, CAL)

def retoque():
    import retoque as T, pincel as P; from taller import Pasos, control
    D = T.abre(N); h, w = D['alfa'].shape; e = w / 1920; p = Pasos(N); H, C = T.suma_mascaras(D, 'heroe'), T.suma_mascaras(D, 'coloso'); M = np.maximum(H, C)
    cielo = P.degrade(w, h, ['#1557d6', '#3f9bff', '#a6dcff', '#f2fbff']); cielo = T.capa(cielo, P.nubes(w, h, .52 * h, 90 * e, ('#ffffff', '#d3ecff', '#8cc8ff'), 5, bultos=13, op=.9))
    im = p('render tal cual', T.base(D, ao=0)); im = p('oclusión + cielo dibujado', T.base(D, cielo, ao=.75))
    im = p('niveles y curva', T.curva(T.niveles(im, .02, .93, 1.12), [(0, 0), (.25, .20), (.6, .68), (1, 1)]))
    im = p('niebla azul atrás', T.niebla(im, D, '#7fc0ff', 12, 60, .9, 1 - C * .82)); im = T.niebla(im, D, '#3a7cff', 12, 24, .22, C * np.clip((np.arange(h)[:, None] / h - .30) * 2.2, 0, 1).astype('f4'))
    im = p('luces de borde', T.borde_luz(T.borde_luz(T.borde_luz(im, D, H, (1, -.55), '#7fd0ff', 7 * e, .85), D, H, (-1, -.35), '#ff8ad8', 5 * e, .6), D, C, (.4, -1), '#ff7ac0', 12 * e, .8))
    im = p('pintura y claridad', T.mezcla(T.claridad(im, 30 * e, .35), T.oleo(T.claridad(im, 30 * e, .55), max(2, round(4 * e)), 2), M))
    im = T.capa(im, '#1a0f2e', 'multiplicar', .75, T.contorno(H, 3.5 * e)); im = T.capa(im, '#120a24', 'normal', .55, T.linea(D, 1.6 * e) * M)
    f = T.suma_mascaras(D, 'heroe_2'); im = T.capa(im, '#ffd9b8', 'luz_suave', .35, f)
    im = T.balance(T.satura(im, 1.10, .22), '#2a2cff', None, '#ffd9a0', .22)
    vel = P.velocidad(w, h, (.56 * w, .42 * h), 90, .80, '#ffffff', (2, 9), 3, .6); vel[..., 3] *= 1 - H * .97 - C * .3 * (1 - H); im = T.capa(im, vel)
    im = T.capa(im, P.chispas(w, h, 60, desde=(.45 * w, .45 * h), c='#4fd8ff', tam=(2 * e, 9 * e), semilla=8), 'trama', .95, 1 - H); im = p('líneas, chispas y foco', T.foco(im, (.60 * w, .38 * h), .40, k=.25))
    im = T.resplandor(im, .82, 16 * e, .35); im = T.vineta(im, (.55, .45), .42); im = p('acabado', T.nitidez(T.aberracion(im, 1.2 * e), 1.2, .5)); T.guarda(N + '.jpg', im); p.hoja(3); control(im, N + '-control.jpg')
if que in ('escena', 'todo'): escena()
if que in ('retoque', 'todo'): retoque()
