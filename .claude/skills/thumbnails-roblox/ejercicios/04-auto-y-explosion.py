"""Ejercicio 4 · Ilustración de acción: cajas → línea → color plano → luz → explosión (método del encargo de @solicel).
Idea: dos amigos escapan en un descapotable de una explosión. Género: autos / robos / escape.
Uso:  python 04-auto-y-explosion.py escena | retoque | todo   [carpeta de salida]"""
import os, sys, random; A = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(A, '..', 'scripts'))
import numpy as np; import ropa as R
que = sys.argv[1] if len(sys.argv) > 1 else 'todo'; SAL = sys.argv[2] if len(sys.argv) > 2 else 'salida'; N = os.path.join(SAL, '04'); os.makedirs(SAL, exist_ok=True); CAL = int(os.environ.get('CALIDAD', 100))

def escena():
    import cuerpo as K, objetos as O; from mathutils import Vector, Matrix
    K.limpia(1920, 1080, 20); K.ambiente('#8f86d8', .55); L = O.auto(); MA = O.ubica(L, (.2, 0, 1.55), (-9, -10, g := 22)); p = lambda *v: tuple(MA @ Vector(v))
    M1 = K.personaje('piloto', dict(t=(*p(.95, .5, 3.45), g - 16, 4, -8), h=(-10, 0, -6), d=dict(p=48, a=-8, codo=30), i=dict(p=52, a=-4, codo=26), D=dict(p=80, a=4), I=dict(p=80, a=4)), R.viste(R.campera('#ffb52a', '#ffffff', '#2b2f45', dibujo=R.estrella('#ff4055')), R.pantalon('#2b2f45')), R.cara('grito', iris='#2f7bff'), cabello=dict(estilo='puntas', c='#2a1a3a', punta='#7a4ad0', viento=(.4, 1.6, .2)), accesorios=[dict(tipo='vincha', c='#ff4055', viento=(.6, 1.6, .4))])
    M2 = K.personaje('amiga', dict(t=(*p(-1.15, 2.5, 4.75), g - 40, -6, 8), h=(14, 2, 6), d=dict(p=165, a=34, codo=16), i=dict(p=40, a=58, codo=40), D=dict(p=46, a=10, codo=-60), I=dict(p=-6, a=14, codo=-20)), R.viste(R.buzo('#e0286e', '#ffffff', logo=R.calavera('#ffffff')), R.pantalon('#1f2236', franja='#e0286e')), R.cara('sonrisa', iris='#22b07a'), piel='#c98a5e', cabello=dict(estilo='largo', c='#ff8ac0', punta='#ffd0e6', viento=(.8, 2.2, .7)))
    z = random.Random(8); K.piso('#8d7fb8', z=-.6); asf = K.material('asfalto', '#54506e', rugoso=.85)
    for i in range(9): K.caja(f'ruta{i}', (z.uniform(-.6, .6), 6.4 + i * 3.1, -.1 - .15 * (i < 2)), (9.5, 2.9, .9), asf, (z.uniform(-5, 5) * (i < 3), z.uniform(-4, 4) * (i < 3), g * .0 + z.uniform(-3, 3)), .12)
    for i in range(30): s = z.uniform(.2, 1.1); x = z.uniform(-8, 9); K.caja(f'cascote{i}', (x, z.uniform(-3.5, 9), (z.uniform(-.3, 6.5) if abs(x) > 4.4 else z.uniform(-.3, .9)) if i % 2 else -.3), (s, s * z.uniform(.5, 1.1), s * z.uniform(.5, 1)), asf, [z.uniform(0, 90) for _ in range(3)], .06)
    K.luz((-8, -10, 9), (0, 0, 3), 1700, '#dfe6ff', 5); K.luz((3, 13, 7), (0, 0, 3), 5200, '#ff6a1f', 6); K.luz((10, 3, 3), (0, 0, 2), 1800, '#ff3a2a', 4)
    K.camara((-2.5, -10.2, .95), (.15, 0, 3.6), 53, rol=-7); K.guarda_blend(N + '.blend'); K.rinde(N, CAL, puntos=dict(foco=p(0, -4.6, 1.3), faro_d=p(-1.68, -4.7, 1.3), faro_i=p(1.68, -4.7, 1.3), cola=p(0, 5, 2)))

def retoque():
    import retoque as T, pincel as P; from taller import Pasos, control
    D = T.abre(N); h, w = D['alfa'].shape; e = w / 1920; p = Pasos(N); AU = T.suma_mascaras(D, 'auto'); GE = T.suma_mascaras(D, 'piloto', 'amiga'); H = np.maximum(AU, GE); S = D['alfa'] * 1.; suelo = np.clip(S - H, 0, 1); cx, cy = D['p_cola']; EC = (.60 * w, .30 * h); blanco = np.ones((h, w, 3), 'f4')
    gris = T.srgb(np.repeat(np.clip(T.lum(D['luz']) * .22, 0, 1)[..., None], 3, -1)); p('cajas: volumen y perspectiva', gris * S[..., None] + .93 * (1 - S[..., None])); tinta = T.linea(D, 2.4 * e, 1.5 * e, 4) * (1 - .6 * T.suma_mascaras(D, 'piloto_pelo', 'amiga_pelo')); p('línea', T.capa(blanco, '#1a1030', 'normal', 1., tinta * S)); plano = T.srgb(D['albedo']); p('color plano', T.capa(plano * S[..., None] + .93 * (1 - S[..., None]), '#1a1030', 'normal', .9, tinta * S))
    f = P.degrade(w, h, ['#5a5fd8', '#a79bf0', '#f2bfe0', '#ffd9b8']); f = T.capa(f, P.nubes(w, h, .56 * h, 80 * e, ('#ffeaf4', '#e6bff0', '#b49af0'), 4, None, 14, .9)); f = p('cielo', T.capa(f, P.montanas(w, h, .70 * h, 200 * e, '#8a78d8', 6, 5, luz='#ffc6d8'), 'normal', .75))
    ex = [P.explosion(w, h, EC, 560 * e, 11, picos=0), P.explosion(w, h, (EC[0] - .30 * w, EC[1] + .16 * h), 330 * e, 5, picos=0), P.explosion(w, h, (EC[0] + .24 * w, EC[1] + .20 * h), 330 * e, 9, picos=0)]
    for q in (ex[1], ex[2], ex[0]): f = T.capa(f, q)
    l = P.Lienzo(w, h); z = random.Random(3); [P.estallido(l.c, EC[0] + z.uniform(-.34, .32) * w, EC[1] + z.uniform(-.24, .22) * h, z.uniform(30, 105) * e, z.randint(7, 11), '#fffdf0', i, '#ffd63a') for i in range(9)]; f = p('explosión: de oscuro a blanco', T.capa(f, l.capa()))
    im, L = T.tinta_plana(D, '#4a2f8a', (.26, .60), .06, .16); im = p('luz y sombra pintadas', f * (1 - S[..., None]) + im * S[..., None])
    c = np.clip(T.desenfoca(D['normal'][..., 0], 1), 0, 1); im = T.capa(im, '#ff5a1a', 'sobreexponer', .55, np.clip(T.lum(np.clip(D['color'] * np.array([1, -.35, -.55], 'f4'), 0, 1)) * 3.2, 0, 1) * S); im = T.capa(im, '#ff4a1a', 'luz_suave', .8, suelo); im = T.borde_luz(im, D, H, (1, -.75), '#ffd05a', 9 * e, 1.15); im = T.borde_luz(im, D, GE, (-1, -.3), '#b9c4ff', 5 * e, .6); im = p('rebote rojo y borde de fuego', im)
    im = T.mezcla(im, T.esquiva_quema(T.oleo(im, max(2, round(4 * e)), 2, borde=.5), .35, 16 * e), S * .9); im = T.capa(im, '#1a0c26', 'normal', .92, tinta * S); im = T.capa(im, '#1a0c26', 'normal', .85, T.contorno(H, 4 * e))
    for P_, a, s in (([(-60, .97 * h), (.22 * w, .90 * h), (.45 * w, .93 * h)], 90, 3), ([(.52 * w, .95 * h), (.78 * w, .86 * h), (w + 80, .95 * h)], 120, 6)): im = T.capa(im, P.humo(w, h, P_, a * e, ('#5a2a4a', '#ff9a6a', '#ffe9c8'), s, .85))
    for q in ('p_faro_d', 'p_faro_i'): im = T.capa(im, P.destello(w, h, tuple(D[q]), (190 if q.endswith('d') else 130) * e, '#ffe9a0', giro=.12, fino=.05), 'trama', .95)
    im = T.capa(im, P.chispas(w, h, 120, desde=EC, c='#ff9a2a', tam=(2 * e, 9 * e), semilla=4), 'trama', 1., 1 - GE); im = p('línea, polvo, faros y chispas', im)
    im = T.capa(im, P.velocidad(w, h, tuple(D['p_foco']), 60, .95, '#fff3d6', (2, 10), 5, .5), 'normal', 1., 1 - H); im = T.foco(im, tuple(D['p_foco']), .34, '#fff0d0', .22); im = T.resplandor(im, .84, 18 * e, .42, '#ffd9a0'); im = T.balance(T.satura(im, 1.06, .12), '#3a1a8a', None, '#ffe0a0', .22); im = T.vineta(im, (.45, .5), .48, c='#1a0618'); im = p('foco, brillo y viñeta', T.nitidez(im, 1.2, .45)); T.guarda(N + '.jpg', im); p.hoja(3); control(im, N + '-control.jpg')
if que in ('escena', 'todo'): escena()
if que in ('retoque', 'todo'): retoque()
