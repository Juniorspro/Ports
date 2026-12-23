"""ulti_fx.py : efectos de ulti que se escriben en el guion (los usa escena.py). Todo queda como objetos con claves editables.
  @ color rosa                                 el color del aura de esta ulti: es la paleta 6 en todos los efectos (naranja azul plata turquesa lima dorado rosa violeta esmeralda carmesi)
  @ ambiente 0:dia 40:dia 46:noche 90:noche 96:ocaso color .4 .7 1     el cielo y la luz cambian solos; color = contraluz de cuando está oscuro
  @ fx poder A 40:0 46:1 80:1 84:0 9 11        fuego alrededor de todo el cuerpo: cuadro:fuerza…, paleta, alto en studs
  @ fx rayos A0 40 80 2.6 9 3                  rayitos quebrados: lugar, desde, hasta, radio, paleta, cuántos
  @ fx espiral A2 40 52 4 9 6                  hilos que se juntan en un punto: lugar, desde, hasta, radio, paleta, cuántos
  @ fx estrella A2 50 4 9                      brillo de cuatro puntas: lugar, cuadro, tamaño, paleta
  @ fx piedras 40 80 0,0,0 5 20                piedritas que se despegan del piso: desde, hasta, centro, radio, cuántas
  @ fx crater 88 2,0,0 4 9                     piso que se rompe: cuadro, centro, radio, paleta (losas, cascotes, polvo, ondas y rajadura)
  @ fx pilar 88 2,0,0 2 16 9 12                columna de luz: cuadro, centro, radio, alto, paleta (9 cálida, 0 fría), cuánto dura
  @ fx viento 40 60 A0 -1 0 0 14 4             rayas de velocidad: desde, hasta, a quién siguen, dirección, cuántas, paleta
  @ fx tornado 40 70 A0 3 7 0 8                remolino: desde, hasta, centro, radio, alto, paleta, cuántas vueltas
  @ fx garra 60 A0 40 6 6 3                    zarpazo: cuadro, lugar, ángulo en pantalla, largo, paleta, cuántas uñas
  @ fx alas A 60:0 66:1 90:1 94:0 6 5          alas dibujadas pluma por pluma (alas.py): cuadro:apertura…, paleta, largo de cada ala
  @ fx grulla 6 60 112:0,0,2 151:-30,0,80      grulla gigante que pasa por esos lugares: paleta, largo de cada ala, cuadro:x,y,z…
  @ fx meteoro A0 97 107 6 3.4 [0,0,-1]        bola de caída: proa de choque y lenguas que se tuercen para atrás; quién, desde, hasta, paleta, radio, hacia dónde va
  @ fx dragon 6 3.6 34 108:0,2,3 150:30,-28,48  dragón largo escama por escama (dragon.py): paleta, grosor, largo en grosores, cuadro:x,y,z por donde pasa la cabeza
  @ fx lobo 6 3 84:0,14,0,0:quieto 108:0,2,3,180:salta  lobo gigante mechón por mechón (lobo.py): paleta, tamaño, cuadro:x,y,z,rumbo:pose (quieto grune aulla salta muerde galope)
  @ fx plumas 54 3,0,3 24 6 .5                 plumas que saltan y bajan flotando: cuadro, lugar, cuántas, paleta, tamaño
  @ fx fantasma A 40 60 2 255 60 60            copias que quedan atrás: desde, hasta, cada cuántos, color
  @ fx rafaga A R 43 67 3 1.5                 lluvia de puños: quién, a quién, desde, hasta, cuántos por cuadro, qué tan abierta
  @ fx aros 113 3,0,2.6 1 0 0 14 7 9           anillos de aire que se abren por el camino del golpe: cuadro, desde, dirección, radio, cuántos, paleta
  @ fx torbellino 114 150 0,0,0 16 90 6 26     tornado gigante de cintas y escombros: desde, hasta, centro, radio, alto, paleta, cuántas cintas
  @ fx lluvia 150 190 2,0,0 16 150 3           gotas que caen: desde, hasta, centro, radio, cuántas, paleta
  @ fx contorno A 40 60 2 255 200 90           borde de luz del cuerpo
  @ fx luz 88 2,0,2 400 255 200 90 8           fogonazo que ilumina la escena: cuadro, lugar, fuerza, color, cuánto dura
  @ fx sello estrella A2 0 1 40:1,1,0,1 44:3,3,20,0     cualquier dibujo: textura, lugar, paleta, cuánto se acerca a la cámara, cuadro:ancho,alto,ángulo,opacidad[,dibujo]
  @ fx esfera 88 2,0,1 30 9 16                 cúpula de energía gigante que se abre: cuadro, centro, radio, paleta, cuánto dura
  @ fx brasas 90 180 2,0,0 9 60 2              brasas flotando: desde, hasta, centro, radio, cuántas, paleta
  @ fx llamarada 88 2,0,0 14 9 30              columna de fuego enorme: cuadro, centro, alto, paleta, cuánto dura
  @ fx gigante A 40:0 50:1 80:1 86:0 5 6 0 4   guerrero de energía que copia al muñeco: cuadro:fuerza…, escala, paleta, y cuánto se corre (x y)"""
import sys
from eclipse_fx import *
from rig import C1
from alas import alas, grulla, plumas
from dragon import dragon
from lobo import lobo
TINTA = {0: (90, 170, 255), 1: (190, 110, 255), 2: (255, 150, 50), 3: (110, 240, 255), 4: (255, 250, 240), 5: (255, 40, 40), 6: (255, 50, 50), 7: (255, 150, 90), 8: (255, 236, 200), 9: (255, 200, 80)}
LIN = 'LINEAR'; CLIMA = dict(dia=(0, 0, 0, 1., 2.3, 0.), ocaso=(0, .7, 0, .9, 2.0, 0.), noche=(.94, 0, .3, .30, .16, .85), focos=(.94, 0, .3, .62, 1.25, .22), sombra=(.62, 0, .5, .5, .7, .55))      # NOCHE OCASO VIOLETA AMBIENTE sol noche-de-los-objetos

TONOS = {k: [(0, (0, 0, 0)), *zip((.15, .42, .7, 1), v)] for k, v in dict(naranja=((62, 14, 0), (226, 84, 6), (255, 140, 24), (255, 214, 130)), azul=((2, 14, 70), (12, 92, 240), (40, 160, 255), (170, 232, 255)), plata=((34, 38, 60), (150, 164, 204), (226, 236, 255), (255, 255, 255)), turquesa=((0, 40, 44), (0, 170, 168), (44, 238, 214), (200, 255, 244)), lima=((20, 44, 0), (116, 196, 8), (190, 250, 40), (246, 255, 180)), dorado=((58, 34, 0), (214, 142, 10), (255, 200, 50), (255, 244, 190)), rosa=((62, 4, 40), (232, 60, 150), (255, 130, 196), (255, 226, 242)), violeta=((26, 4, 62), (116, 40, 230), (170, 96, 255), (232, 206, 255)), esmeralda=((0, 40, 20), (6, 168, 84), (40, 236, 130), (196, 255, 220)), carmesi=((46, 0, 6), (168, 6, 22), (250, 26, 40), (255, 150, 130))).items()}


def color(nombre):                                                  # «@ color rosa»: la paleta 6 pasa a ser el aura de esta ulti (antes de armar los materiales)
    PAL[6][:] = TONOS[nombre]; TINTA[6] = TONOS[nombre][3][1]


def ambiente(a, E, su, cie, objs, piso_):
    K = {int(x.split(':')[0]): CLIMA[x.split(':')[1]] for x in a if ':' in x}; c = tuple(map(float, a[a.index('color') + 1:][:3])) if 'color' in a else (1, .56, .2)
    for i, n in enumerate(('NOCHE', 'OCASO', 'VIOLETA', 'AMBIENTE')): clave(cie[n].outputs[0], 'default_value', {f: v[i] for f, v in K.items()}, LIN)
    clave(su.data, 'energy', {f: v[4] for f, v in K.items()}, LIN); [clave(o, '["noche"]', {f: v[5] for f, v in K.items()}, LIN) for o in objs + [piso_]]
    clave(piso_, '["hori"]', {f: .3 * v[5] for f, v in K.items()}, LIN)
    for n, d, e in (('Contraluz_D', (-.75, .6, .38), 3.6), ('Contraluz_I', (.8, .45, .30), 2.2), ('Frente', (.2, -.85, .35), .55)):
        l = sol(d, 0.); l.name = n; l.data.color = c if n != 'Frente' else tuple(.5 + .5 * x for x in c); l.data.use_shadow = n != 'Frente'; clave(l.data, 'energy', {f: e * v[5] / .85 for f, v in K.items()}, LIN)


def cinta_quebrada(E, f, hasta, lineas, rgb, d=.5):                 # varias polilíneas en píxeles, sin suavizar, en un solo objeto
    V, F = [], []
    for Q in lineas:
        Q = np.array(Q, float); L = np.array([E.loc(f, x, y, d) for x, y, _ in Q]); A, Fa, _ = E.cinta(L, Q[:, 2] / 2 * d / E.CAM[f][2]); n = len(V); V += [tuple(p) for p in A]; F += [tuple(n + i for i in q) for q in Fa]
    if not V: return
    nm = E.nombre('rayito'); o = sin_sombra(props(obj(nm, malla(nm, V, F, None, mat_color('Fx_%02x%02x%02x' % tuple(rgb), rgb)), 'Efectos'))); o.parent = E.cam; E.ver(o, f, hasta)


def rayos(E, p, f0, f1, r, pal, n, semilla=0):
    G = np.random.default_rng(f0 * 31 + semilla)
    for f in range(f0, min(f1, E.fin), 2):
        c = np.array(p(f), float); L, B = [], []
        for _ in range(int(n)):
            a, b = G.uniform(0, 6.283), G.uniform(-.6, 1.); d = np.array([math.cos(a), math.sin(a) * .6, b]); d /= np.linalg.norm(d); q0 = c + d * r * G.uniform(.15, .5); t = np.cross(d, G.normal(size=3)); t /= np.linalg.norm(t); P = [q0 + (d * .75 + t * .8) * r * u * G.uniform(.6, 1.) + G.normal(size=3) * r * .11 * (0 < u < 1) for u in (0, .22, .45, .7, 1.)]
            X = [E.pix(f, x) for x in P]
            if min(x[2] for x in X) < 1: continue
            w = E.h * .009; g = (.5, 1., .9, .6, .1); L.append([(x[0], x[1], w * k) for x, k in zip(X, g)]); B.append([(x[0], x[1], w * 2.6 * k) for x, k in zip(X, g)])
        cinta_quebrada(E, f, f + 1, B, TINTA[int(pal)], .52); cinta_quebrada(E, f, f + 1, L, (255, 255, 250), .5)


def poder(E, p, K, pal, alto):                                      # tres capas de llama detrás del cuerpo, brillo y brasas que suben
    fs = sorted(K); FR = range(fs[0], min(fs[-1], E.fin) + 1); g = {f: float(np.interp(f, fs, [K[z] for z in fs])) for f in FR}; G = np.random.default_rng(fs[0])
    for k, (e, op, df, dl, an) in enumerate(((1., 1., 0, -.8, 0), (1.22, .6, 11, -1.4, 5), (.8, .75, 17, -.5, -6))):
        E.sello('llama', lambda f, e=e: tuple(np.array(p(f)) + (0, 0, (.40 * alto * e * (.55 + .45 * g[f]) - 3.0))), {f: (alto * e * (.55 + .45 * g[f]), alto * e * .62 * (.7 + .3 * g[f]), 90 + an + 3 * math.sin(f * .5 + k), op * min(1, g[f] * 1.4), (f + df) % 24, .1) for f in FR}, pal, dl, nombre='poder')
    E.sello('punto', p, {f: (alto * .95 * (1 + .05 * math.sin(f * .9)), None, 0, .42 * g[f]) for f in FR}, pal, -2.2, nombre='poder_brillo')
    for k in range(int(len(FR) * .45)):
        f0 = int(G.uniform(fs[0], fs[-1] - 6)); a = G.uniform(0, 6.283); r = G.uniform(.8, 2.4); v = G.uniform(.10, .24); q = np.array(p(f0)); t = G.uniform(.10, .26); f1 = min(f0 + int(G.uniform(10, 22)), E.fin)
        if f1 - f0 > 4: E.sello('punto', lambda f, q=q, a=a, r=r, v=v, f0=f0: tuple(q + (r * math.cos(a) + .15 * math.sin(f * .6 + a), r * math.sin(a), -2.6 + v * (f - f0))), {f0: (.02, None, 0, 0), f0 + 3: (t, None, 0, 1), f1: (.02, None, 0, 0)}, pal, 0., nombre='brasa')


def espiral(E, p, f0, f1, r, pal, n):
    for k in range(int(n)):
        a0, i0 = k * 6.283 / n, f0 + k % 3; E.estela(lambda f, a0=a0, i0=i0: np.array(p(f)) + np.array((math.cos(a0 + f * .38), .3 * math.sin(a0 + f * .5), math.sin(a0 + f * .38))) * max(.12, r * (1 - (f - i0) / max(1, f1 - i0))), i0, f1, .05 + .035 * (k % 2), 6, pal, 1., 2., .5, nombre='espiral')


ROCA = [(.21, .20, .20)]                                             # color de la tierra que salta: cada lugar puede poner el suyo
BRASA = [BL]                                                         # paleta de las rajaduras cuando ya se enfriaron
def roca_(): return mat_plastico('Roca', ROCA[0])
def piedra(E, n, h, R): o = obj(E.nombre(n), bloque(n, h, (0, 0, 0), min(h) * .35), 'Escombros'); o.data.materials.append(roca_()); props(o, res=0., rr=1., rg=0., rb=0., noche=0.); R.append(o); return o


def piedras(E, f0, f1, c, radio, n, R):
    G = np.random.default_rng(f0 + 5)
    for _ in range(int(n)):
        a, r = G.uniform(0, 6.283), G.uniform(.35, 1.) * radio; x, y = c[0] + r * math.cos(a), c[1] + r * math.sin(a); t0 = int(G.uniform(f0, f0 + (f1 - f0) * .6)); v = G.uniform(.05, .15); o = piedra(E, 'Piedrita', tuple(G.uniform(.06, .20, 3)), R); w = G.normal(size=3) * .12; z = .15 + v * (f1 - t0)
        clave(o, 'location', {t0: (x, y, -.2), t0 + 3: (x, y, .15), f1: (x, y, z), f1 + 2: (x + .8 * math.cos(a), y + .8 * math.sin(a), z * .9), f1 + 9: (x + 2. * math.cos(a), y + 2. * math.sin(a), .08)}, LIN); clave(o, 'rotation_euler', {t0: (0, 0, 0), f1 + 9: tuple(w * (f1 + 9 - t0))}, LIN); E.ver(o, t0, min(E.fin, f1 + 40))


def crater(E, f, c, r, pal, R):
    G = np.random.default_rng(f + 9); x0, y0 = c[0], c[1]; e = r / 4.
    E.suelo('grieta', {f: (r * 1.1, 1.), f + 2: (r * 3.6, 1.), f + 16: (r * 3.8, 1.)}, (x0, y0), .02, pal, 1.1); E.suelo('grieta', {f + 17: (r * 3.8, 1.), min(E.fin, f + 60) if E.fin > f + 18 else f + 18: (r * 3.8, .85)}, (x0, y0), .02, BRASA[0], 1.1)
    for k, (q, d, op) in enumerate(((1.3, 0, .9), (2.2, 1, .7), (3.2, 3, .45))): E.onda(min(f + d, E.fin), (x0, y0, .15), 'Z', r * q, 14, (255, 236, 200), op)
    for k in range(int(13 + r)):
        a = k / int(13 + r) * 6.283 + G.uniform(-.12, .12)
        if math.sin(a) < -.45: continue                             # del lado de la cámara queda libre: que no tapen a los muñecos
        d = r * G.uniform(.78, 1.05); atras = math.sin(a) > -.25; h = (e * G.uniform(.6, 1.0) * (1 if atras else .45), e * G.uniform(.5, .95) * (1 if atras else .5), .22 * e if atras else .14 * e); o = piedra(E, 'Losa', h, R); t = math.radians(G.uniform(26, 62)); q0 = Matrix.Rotation(a, 3, 'Z').to_quaternion(); q = (Matrix.Rotation(a, 3, 'Z') @ Matrix.Rotation(-t, 3, 'Y')).to_quaternion(); o.rotation_mode = 'QUATERNION'; x, y = x0 + d * math.cos(a), y0 + d * math.sin(a); z = h[0] * math.sin(t) * .55
        clave(o, 'location', {f: (x, y, -.25), f + 2: (x + .2 * math.cos(a), y + .2 * math.sin(a), z + .4 * e), f + 5: (x + .3 * math.cos(a), y + .3 * math.sin(a), z)}, LIN); clave(o, 'rotation_quaternion', {f: q0, f + 2: q, f + 5: q}, LIN); E.ver(o, f, E.fin)
    for k in range(int(12 + r * 4)):
        a, v, u = G.uniform(0, 6.283), G.uniform(4, 12) * e ** .5, G.uniform(9, 20) * e ** .5; s_ = G.uniform(.07, .28) * e ** .5; o = piedra(E, 'Cascote', (s_, s_ * G.uniform(.6, 1.1), s_ * G.uniform(.5, .9)), R); w = G.normal(size=3) * .28; K, W = {}, {}
        for i in range(f, f + 42):
            t = (i - f) / 30; z = u * t - 17 * t * t; K[i] = (x0 + (r * .3 + v * t) * math.cos(a), y0 + (r * .3 + v * t) * math.sin(a), max(z, s_ * .6)); W[i] = tuple(w * (i - f))
            if i > f + 5 and z <= s_ * .6: break
        clave(o, 'location', K, LIN); clave(o, 'rotation_euler', W, LIN); E.ver(o, f, E.fin)
    for k in range(9): a = k / 9 * 6.283; E.polvo(f + 1, (x0 + r * .65 * math.cos(a), y0 + r * .65 * math.sin(a), 0), 1.5 * e ** .5, 2, 26, .55, -.30, (r * math.cos(a), r * math.sin(a), .2), 100 + k)


def pilar(E, f, c, r, h, pal, d):
    rgb = TINTA[6] if pal == 6 else (255, 214, 110) if pal in (2, 5, 7, 8, 9) else (150, 215, 255); E.aro({f: (c[0], c[1], 0, r * .35, h, .9), f + 2: (c[0], c[1], 0, r, h * 1.5, .95), f + int(d * .5): (c[0], c[1], 0, r * 1.25, h * 1.7, .4), f + int(d): (c[0], c[1], 0, r * 1.4, h * 1.7, 0.)}, 'Z', rgb, 26., base=True)


def viento(E, p, f0, f1, dire, n, pal):
    G = np.random.default_rng(f0 + 3); d = np.array(dire, float); d /= np.linalg.norm(d)
    for _ in range(int(n)):
        a = G.uniform(0, 1, 7); i0 = f0 + int(a[0] * max(1, f1 - f0 - 4)); i1 = min(i0 + 6, f1 + 2, E.fin); v = 2.6 * (1 + .5 * a[3]); L = 5 + 6 * a[4]; an = .10 + .22 * a[5]
        if i1 - i0 < 3: continue
        q = np.array(p(i0)); u = np.array([0, 2.5 + 7 * a[1], -2.6 + 8 * a[2]]) if abs(d[2]) < .7 else np.array([-7 + 14 * a[2], 2 + 5 * a[1], 0])
        E.sello('viento', lambda f, q=q, u=u, v=v, i0=i0: tuple(q + u + d * (-9 + (f - i0) * v)), {i0: (L, an, 0, 0), i0 + 1: (L, an, 0, .75), i1 - 1: (L * 1.1, an, 0, .5), i1: (L, an * .6, 0, 0)}, pal, 0., tuple(d), nombre='fondo_viento')


def tornado(E, p, f0, f1, r, h, pal, n):
    for k in range(int(n)):
        z = h * (k + .5) / n; R_ = r * (.45 + .75 * z / h); a0 = k * 2.4; i0 = f0 + k // 2
        if f1 - i0 > 3: E.estela(lambda f, z=z, R_=R_, a0=a0, i0=i0: np.array((p(f)[0], p(f)[1], 0)) + np.array((math.cos(a0 + f * .62) * R_, math.sin(a0 + f * .62) * R_, z + .25 * math.sin(f * .3 + a0))) * np.array((min(1, (f - i0 + 2) / 6), min(1, (f - i0 + 2) / 6), 1)), i0, f1, .28 + .22 * (k % 3 == 0), 7, pal if k % 3 else BL, .85, 7., .25, nombre='tornado')
    for i in range(f0, f1, 4): q = p(i); a = i * 1.7; E.polvo(i, (q[0] + r * .6 * math.cos(a), q[1] + r * .6 * math.sin(a), 0), 1.0, 2, 14, .5, dire=(1.5 * math.cos(a + 1.4), 1.5 * math.sin(a + 1.4), .5))


def garra(E, f, p, ang, largo, pal, n):
    c = np.array(p(f), float); cam, Rc = E.CAM[f][0], np.array(E.CAM[f][1]); c = c + (np.array(cam) - c) / np.linalg.norm(np.array(cam) - c) * 1.4; a = math.radians(ang); d, s = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0]); n = int(n)
    for k in range(n):
        o = (k - (n - 1) / 2) * largo * .17; m = 1 - .16 * abs(k - (n - 1) / 2)
        E.estela(lambda x, o=o, m=m: c + Rc @ (d * largo * m * ((x - f + 1) / 3 - .5) + s * (o + largo * .11 * (1 - (2 * (x - f + 1) / 3 - 1) ** 2))), f - 1, f + 2, .24 + .05 * largo * .2, 7, pal, 1., 3., .65, nombre='garra')


def fantasma(E, m, pose, l, f0, f1, cada, rgb):
    for f in range(f0, min(f1, E.fin - 2) + 1, max(1, cada)):
        for i, o in enumerate(m.O[:6]):
            R, C = pose(l, i, f); d = o.data.copy(); d.materials.clear(); d.materials.append(mat_color('Fantasma_%02x%02x%02x' % tuple(rgb), rgb)); q = sin_sombra(props(obj(E.nombre('fantasma'), d, 'Efectos'))); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = Matrix(R.tolist()).to_quaternion(); q.location = tuple(np.array(C) - R @ np.array(C1[i])); clave(q, '["op"]', {f + 1: .42, min(f + 8, E.fin): 0.}, LIN); E.ver(q, f + 1, min(f + 8, E.fin))


def rafaga(E, M, pose, a, b, f0, f1, n, ab):                          # puños que se multiplican: cada uno vive 3 cuadros y deja dos copias atrás
    G = np.random.default_rng(f0); m = M[a]
    for f in range(f0, f1 + 1):
        P, Q = np.array(pose(a, 0, f)[1]), np.array(pose(b, 0, f)[1])
        for j in range(n):
            i = 2 + (j + f) % 2; u = (Q - P) / np.linalg.norm(Q - P); s = np.cross(u, (0, 0, 1)); s /= np.linalg.norm(s); an, r = G.uniform(0, 6.283), ab * math.sqrt(G.uniform(.12, 1)); de = s * r * math.cos(an) + np.array((0, 0, 1)) * (r * math.sin(an) + .35); v = u * np.linalg.norm(Q - P) * .62 - de * .45; v /= np.linalg.norm(v); q0 = Vector(v).to_track_quat('-Z', 'X') @ Matrix.Rotation(G.uniform(-1, 1), 3, 'Z').to_quaternion(); L = G.uniform(1.3, 2.05); ro = mat_color('Fantasma_aura', TINTA[6])
            for k in range(3):
                d = m.O[i].data if not k else m.O[i].data.copy(); (d.materials.clear(), d.materials.append(ro)) if k else 0; q = sin_sombra(props(obj(E.nombre('puno'), d, 'Efectos'), op=(1., .34, .16)[k])); q.rotation_mode = 'QUATERNION'; q.rotation_quaternion = q0; c = P + de + v * (L - k * .55) - np.array(q0.to_matrix() @ Vector(C1[i])) * np.array((1., 1., 1.)); q.scale = (1.02 - k * .16, 1.02 - k * .16, .92 + k * .3); clave(q, 'location', {f: tuple(c - v * .5), f + 1: tuple(c + v * .25), min(f + 3, E.fin): tuple(c + v * .4)}, LIN); clave(q, '["op"]', {f + 1: (1., .34, .16)[k], min(f + 3, E.fin): 0.}, LIN); E.ver(q, f, min(f + 3, E.fin))


def aros(E, f, p, d, r, n, pal):
    d = np.array(d, float); d /= np.linalg.norm(d); R = Vector(d).to_track_quat('Z', 'Y'); A = np.linspace(0, 2 * math.pi, 48, endpoint=False); m = mat_color('Aro_%02x%02x%02x' % TINTA[int(pal)], TINTA[int(pal)])
    for k in range(int(n)):
        q = f + int(k * .8); x = 1.5 * 1.9 ** k; R_ = r * (.35 + .22 * k); a = .045 + .02 * (k % 2); V = [(z * math.cos(t), z * math.sin(t), h) for z, h in ((1, 0), (1 - a, .10), (1 - a * .4, .05)) for t in A]; N_ = len(A); F = [(j * N_ + i, j * N_ + (i + 1) % N_, ((j + 1) % 3) * N_ + (i + 1) % N_, ((j + 1) % 3) * N_ + i) for j in range(3) for i in range(N_)]
        o = sin_sombra(props(obj(E.nombre('aro_aire'), malla('aro', V, F, None, m), 'Efectos'))); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = R; o.location = tuple(np.array(p) + d * x); fi = min(q + 13, E.fin); clave(o, 'scale', {q: (R_ * .12,) * 3, q + 2: (R_ * .8,) * 3, q + 6: (R_ * 1.1,) * 3, fi: (R_ * 1.3,) * 3}, LIN); clave(o, '["op"]', {q: .8, q + 4: .45, fi: 0.}, LIN); E.ver(o, q, fi)


def torbellino(E, f0, f1, c, r, h, pal, n):
    G = np.random.default_rng(f0 + 5); T = TINTA[int(pal)]; tonos = (T, tuple(int(x * .34) for x in T), tuple(int(x * .62) for x in T), tuple(int(x * .16) for x in T)); rad = lambda z: r * (.20 + .95 * (max(z, 0.) / h) ** 1.25); f1 = min(f1, E.fin)
    def gira(o, v, op): clave(o, 'rotation_euler', {f0: (0, 0, 0), f1: (0, 0, v * (f1 - f0))}, LIN); clave(o, 'scale', {f0: (.12, .12, .03), f0 + 5: (1.18, 1.18, .9), f0 + 10: (1, 1, 1), f1 - 9: (1.05, 1.05, 1.02), f1: (1.7, 1.7, 1.1)}, LIN); clave(o, '["op"]', {f0: 0., f0 + 2: op, f1 - 9: op, f1: 0.}, LIN); o.location = c; E.ver(o, f0, f1)
    for k in range(int(n)):
        z0, dz, a0, vu, W = h * G.uniform(0, .72), h * G.uniform(.12, .34), G.uniform(0, 6.283), G.uniform(.45, 1.25), h * G.uniform(.010, .042); U = np.linspace(0, 1, 44); V, F = [], []
        for i, q in enumerate(U): z = z0 + dz * q; R_ = rad(z) * (1 + .05 * math.sin(q * 9 + k)); a = a0 + vu * 6.283 * q; w = W * math.sin(math.pi * q) ** .7 * (.6 + .8 * z / h); V += [(R_ * math.cos(a), R_ * math.sin(a), z - w), (R_ * 1.03 * math.cos(a), R_ * 1.03 * math.sin(a), z + w)]
        F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(43)]; t = (255, 255, 255) if k % 6 == 5 else tonos[k % 4]; gira(sin_sombra(props(obj(E.nombre('torbellino'), malla('torbellino', V, F, None, mat_color('Torb_%02x%02x%02x' % t, t)), 'Efectos'), op=0.)), G.uniform(.30, .62), G.uniform(.45, .85))
    for k in range(3):                                              # escombros que giran con él
        V, F = [], []
        for _ in range(16):
            z = h * G.uniform(.04, .8); a = G.uniform(0, 6.283); R_ = rad(z) * G.uniform(.9, 1.25); q = r * G.uniform(.015, .05); M_ = np.array(Quaternion(tuple(G.normal(size=3)), G.uniform(0, 3)).to_matrix()) * q; j = len(V); V += [tuple(np.array((R_ * math.cos(a), R_ * math.sin(a), z)) + M_ @ np.array((x, y, w))) for x in (-1, 1) for y in (-1, 1) for w in (-1, 1)]; F += [tuple(j + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
        gira(sin_sombra(props(obj(E.nombre('escombros'), malla('escombros', V, F, None, mat_color('Escombro', (58, 66, 84))), 'Efectos'), op=0.)), .28 + .1 * k, 1.)


def lluvia(E, f0, f1, c, r, n, pal):
    G = np.random.default_rng(f0 + 11); m = mat_color('Gota_%02x%02x%02x' % TINTA[int(pal)], TINTA[int(pal)]); me = {}
    for k in range(3): w, L_ = (.018, .024, .035)[k], (.5, .8, 1.2)[k]; me[k] = malla(f'gota{k}', [(-w, 0, 0), (0, -w, 0), (w, 0, 0), (0, w, 0), (0, 0, L_), (0, 0, -L_ * .3)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], None, m)
    for _ in range(int(n)):
        x, y = c[0] + r * G.uniform(-1, 1), c[1] + r * G.uniform(-.7, .9); z = G.uniform(9, 17); v = G.uniform(.75, 1.15); i0 = int(G.uniform(f0, max(f0 + 1, f1 - 8))); i1 = min(i0 + int(z / v), f1, E.fin); o = sin_sombra(props(obj(E.nombre('gota'), me[int(G.integers(3))], 'Efectos'), op=.62)); clave(o, 'location', {i0: (x, y, z), i1: (x + .3, y, z - v * (i1 - i0))}, LIN); E.ver(o, i0, i1)


def luz(E, f, p, e, rgb, d):
    l = bpy.data.lights.new(E.nombre('Fogonazo'), 'POINT'); l.color = tuple(x / 255 for x in rgb); l.shadow_soft_size = .6; o = obj(l.name, l, 'Efectos'); o.location = p; clave(l, 'energy', {0: 0., f - 1: 0., f: e, f + max(1, d // 3): e * .5, f + d: 0.}, LIN)


def mat_cascara(pal, lleno=0.):                                               # cáscara translúcida: brilla en el borde, casi nada en el medio
    nm = f'Cascara_{int(pal)}_{lleno:g}'; m = bpy.data.materials.get(nm)
    if m: return m
    m = bpy.data.materials.new(nm); n = N(m); w = n('LayerWeight', .32).outputs[1]; ru = n('TexNoise', n('TexCoord').outputs[3], None, 3.2, 3., .6).outputs[0]; a = n('Clamp', n.m('MULTIPLY', n.m('ADD', lleno, n.m('MULTIPLY', n.m('POWER', w, 2.6), n.m('ADD', .45, ru))), n.prop('op'))).outputs[0]; g = n('Clamp', n.m('ADD', .45, n.m('MULTIPLY', w, .6))).outputs[0]
    e = n('Emission', n.rampa(g, PAL[int(pal)]), 1.); n.sale(n('MixShader', a, n('BsdfTransparent').outputs[0], e.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def esfera(E, f, c, r, pal, d):
    me = bpy.data.meshes.new('esfera'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=1.); b.to_mesh(me); b.free(); [setattr(p, 'use_smooth', True) for p in me.polygons]; me.materials.append(mat_cascara(pal))
    for k, (q, dt, op) in enumerate(((1., 0, 1.), (.72, 2, .7))):
        o = sin_sombra(props(obj(E.nombre('esfera'), me, 'Efectos'))); o.location = c; f0 = f + dt; clave(o, 'scale', {f0 + i: (r * q * (1 - (1 - i / d) ** 3) + .3,) * 3 for i in range(d + 1)}, LIN); clave(o, '["op"]', {f0: 1.4 * op, f0 + d // 3: 1.1 * op, f0 + d: 0.}, LIN); E.ver(o, f0, min(f0 + d, E.fin))


def brasas(E, f0, f1, c, r, n, pal):
    G = np.random.default_rng(f0 + 77)
    for _ in range(int(n)):
        a = G.uniform(0, 1, 8); i0 = int(f0 + a[0] * max(1, f1 - f0 - 12)); i1 = min(i0 + 16 + int(34 * a[1]), f1); q = (c[0] + r * (2 * a[2] - 1), c[1] + r * (1.5 * a[3] - .5), c[2] + .1 + 3.5 * a[4]); t = .05 + .13 * a[5]
        if i1 - i0 > 6: E.sello('punto', lambda f, q=q, a=a, i0=i0: (q[0] + .5 * math.sin(f * .11 + a[6] * 9) + (f - i0) * .02, q[1], q[2] + (f - i0) * (.03 + .08 * a[7])), {i0: (.01, None, 0, 0), i0 + 4: (t, None, 0, 1), (i0 + i1) // 2: (t * .7, None, 0, .8), i1: (.01, None, 0, 0)}, pal, 0., nombre='brasa')


def llamarada(E, f, c, h, pal, d):                                  # abanico de lenguas de fuego altas + núcleo + humo que sube
    G = np.random.default_rng(f + 4); FR = range(f, min(f + d, E.fin) + 1); cr = lambda x: 1 - (1 - min(1, (x - f + 1) / 5)) ** 3; ap = lambda x: max(0., min(1., (f + d - x) / (d * .55)))
    for k in range(9):
        u = (k - 4) / 4; L = h * (1.15 - .5 * abs(u)) * G.uniform(.85, 1.15); df = int(G.integers(24)); y = G.uniform(-.1, .3) * h * .2; q = (c[0] + u * h * .20, c[1] + y, c[2]); an = 90 - u * 16
        E.sello('llama', lambda x, q=q, L=L, u=u: (q[0] + u * L * .10 * cr(x), q[1], q[2] + L * .27 * cr(x) - .3), {x: (L * cr(x), L * .52 * (.6 + .4 * cr(x)), an + 2 * math.sin(x * .6 + k), ap(x), (x + df) % 24, .12) for x in FR}, pal, .2 * (k % 3), nombre='llamarada')
    E.sello('punto', (c[0], c[1], c[2] + h * .25), {f: (h * 1.6, None, 0, 1.), f + 3: (h * 2., None, 0, .8), f + d // 2: (h * 1.7, None, 0, .45), f + d: (h * 1.2, None, 0, 0)}, pal, -1.)
    for k in range(7): a = G.uniform(0, 1, 4); f0 = f + 4 + int(8 * a[0]); x0 = c[0] + h * .5 * (a[1] - .5); v = h * .022 * (1 + a[2]); E.sello('nube', lambda x, x0=x0, v=v, f0=f0: (x0 + (x - f0) * .02 * h * (a[3] - .5), c[1] + h * .1, c[2] + h * .3 + (x - f0) * v), {f0: (h * .2, h * .2, a[3] * 360, 0, 0, -.5), f0 + 6: (h * .45, h * .4, a[3] * 360 + 20, .5, 0, -.55), f0 + 34: (h * .9, h * .8, a[3] * 360 + 60, 0, 0, -.6)}, BL, -1., nombre='humo_alto')


def gigante(E, m, pose, l, K, esc, pal, dx, dy):
    fs = sorted(K); FR = range(fs[0], min(fs[-1], E.fin) + 1)
    for i, o in enumerate(m.O[:6]):
        d = o.data.copy(); d.materials.clear(); d.materials.append(mat_cascara(pal, .30)); q = sin_sombra(props(obj(E.nombre('gigante'), d, 'Efectos'))); q.rotation_mode = 'QUATERNION'; Lc, Q, S = {}, {}, {}; u = None
        for f in FR:
            R, C = pose(l, i, f); T = np.array(pose(l, 0, f)[1]); b = np.array((T[0] + dx, T[1] + dy, 0)); P = np.array(C) - np.array((T[0], T[1], 0)); Lc[f] = tuple(b + (P - R @ np.array(C1[i])) * esc); z = Matrix(R.tolist()).to_quaternion(); z = -z if u and z.dot(u) < 0 else z; u = Q[f] = z
        clave(q, 'location', Lc, LIN); clave(q, 'rotation_quaternion', Q, LIN); clave(q, 'scale', {f: (esc * .98,) * 3 for f in (fs[0], fs[-1])}, LIN); clave(q, '["op"]', {f: 1.5 * v for f, v in K.items()}, LIN); E.ver(q, fs[0], min(fs[-1], E.fin))


def meteoro(E, p, f0, f1, pal, r, dire=(0, 0, -1)):
    """Bola de caída dibujada: proa de choque fina adelante y lenguas de fuego sueltas que se tuercen, se abren y se afinan para atrás, distintas en cada cuadro. Se ve a los de adentro: del lado de la cámara van pocas y finas."""
    d = np.array(dire, float); d /= np.linalg.norm(d); a = np.cross(d, (0, 1., 0)); a = a if np.linalg.norm(a) > .1 else np.cross(d, (1., 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); B = np.stack([a, b, -d], 1); tn = PAL[int(pal)]; col = [(255, 250, 255), tn[4][1], tn[3][1], tn[2][1]]
    for f in range(f0, min(f1, E.fin) + 1):
        G = np.random.default_rng(f * 7 + 1); c = np.array(p(f)); cre = min(1., (f - f0 + 1.5) / 3.); ca = B.T @ (np.array(E.CAM[f][0]) - c); ca = ca / np.linalg.norm(ca); lado = math.atan2(ca[1], ca[0]); pun = abs(ca[2]) > .85
        for k, (n, R0, La, an, ab, op) in enumerate(((7, .92, 2.2, .10, .0, 1.), (9, 1.0, 3.6, .17, .22, .95), (11, 1.08, 5.4, .22, .50, .9), (10, 1.16, 7.4, .24, .85, .75))):
            V, F, U = [], [], []
            for j in range(n):
                t = (j + G.uniform(-.3, .3)) / n * 6.283; fre = math.cos(t - lado) > .25 and not pun; L = La * G.uniform(.5, 1.25); tw = G.uniform(.3, .9); w = an * G.uniform(.7, 1.25) * (.38 if fre else 1.); i0 = len(V); s0 = G.uniform(0, .16)
                if fre and k in (0, 3): continue
                for i in range(13):                                  # nace en la proa, sube pegada y se despega en punta
                    s = i / 12; e = min(1., (s0 + s) * 2.6); q = R0 * math.sin(e * 1.571) * (1 + ab * max(0, s - .35) ** 1.3) * (1 - .30 * (1 - ab) * max(0, s - .4)); z = -R0 * math.cos(e * 1.571) + max(0., s - .33) * L; u = t + tw * s * s + .13 * math.sin(s * 8 + j * 2.1); h = w * (math.sin(min(1., s * 2.2) * 1.571) * (1 - max(0, s - .4) / .6) ** .9 + .02) / max(.45, q)
                    V += [(q * math.cos(u - h), q * math.sin(u - h), z), (q * 1.07 * math.cos(u), q * 1.07 * math.sin(u), z), (q * math.cos(u + h), q * math.sin(u + h), z)]; U += [(0, s), (.5, s), (1, s)]
                F += [q_ for i in range(12) for q_ in ((i0 + 3 * i, i0 + 3 * i + 1, i0 + 3 * i + 4, i0 + 3 * i + 3), (i0 + 3 * i + 1, i0 + 3 * i + 2, i0 + 3 * i + 5, i0 + 3 * i + 4))]
            if V: o = sin_sombra(props(obj(E.nombre('meteoro'), malla('Meteoro', [tuple(c + B @ np.array(v) * r * cre) for v in V], F, U, mat_color(f'Meteoro_{pal}_{k}', col[k], op)), 'Efectos'))); E.ver(o, f, f)
        o = sin_sombra(props(obj(E.nombre('proa'), bpy.data.meshes.new('Proa'), 'Efectos'))); q = bmesh.new(); bmesh.ops.create_icosphere(q, subdivisions=4, radius=1.); bmesh.ops.delete(q, geom=[v for v in q.verts if v.co.z > .30], context='VERTS'); [setattr(v, 'co', Vector((v.co.x * 1.24, v.co.y * 1.24, v.co.z * 1.12))) for v in q.verts]; q.to_mesh(o.data); q.free(); [setattr(x, 'use_smooth', True) for x in o.data.polygons]; o.data.materials.append(mat_cascara(pal)); o.matrix_world = Matrix.Translation(c) @ Matrix((B * r * cre).tolist()).to_4x4(); o['op'] = 1.1; E.ver(o, f, f)


def extra(t, r, E, M, pose, punta, lugar, pares, R):
    """Una línea «@ fx …» que no conoce escena.py. R junta las piedras, para que la noche también les llegue."""
    fijo = lambda w: ',' in w; P = lambda w: (lambda f, w=w: lugar(w, f)); I = int; F = float
    if t == 'poder': n = [F(x) for x in r[1:] if ':' not in x] + [9, 11][len([x for x in r[1:] if ':' not in x]):]; poder(E, lambda f: tuple(pose(r[0], 0, f)[1]), pares(r[1:]), n[0], n[1])
    elif t == 'rayos': rayos(E, P(r[0]), I(r[1]), I(r[2]), F(r[3]), F(r[4]), I(r[5]))
    elif t == 'espiral': espiral(E, P(r[0]), I(r[1]), I(r[2]), F(r[3]), F(r[4]), I(r[5]))
    elif t == 'estrella': f, s = I(r[1]), F(r[2]); E.sello('estrella', P(r[0]), {f - 2: (.2, None, 0, 0), f: (s, None, 14, 1), f + 2: (s * .5, None, 34, .9), min(f + 5, E.fin): (.1, None, 60, 0)}, F(r[3]), 1.3)
    elif t == 'piedras': piedras(E, I(r[0]), I(r[1]), lugar(r[2], I(r[0])), F(r[3]), I(r[4]), R)
    elif t == 'crater': crater(E, I(r[0]), lugar(r[1], I(r[0])), F(r[2]), F(r[3]), R)
    elif t == 'pilar': pilar(E, I(r[0]), lugar(r[1], I(r[0])), F(r[2]), F(r[3]), F(r[4]), I(r[5]))
    elif t == 'viento': viento(E, P(r[2]), I(r[0]), I(r[1]), tuple(map(F, r[3:6])), I(r[6]), F(r[7]) if len(r) > 7 else 4.)
    elif t == 'tornado': tornado(E, P(r[2]), I(r[0]), I(r[1]), F(r[3]), F(r[4]), F(r[5]), I(r[6]))
    elif t == 'garra': garra(E, I(r[0]), P(r[1]), F(r[2]), F(r[3]), F(r[4]), I(r[5]))
    elif t == 'dragon': n = [F(x) for x in r if ':' not in x]; dragon(E, n[0], n[1], n[2], {int(k): tuple(map(float, v.split(','))) for k, v in (x.split(':') for x in r if ':' in x)})
    elif t == 'lobo': n = [F(x) for x in r if ':' not in x]; lobo(E, n[0], n[1], {int(k): (tuple(map(float, v.split(','))), p) for k, v, p in (x.split(':') for x in r if ':' in x)}, *([(int(n[2]), int(n[3]))] if len(n) > 3 else []))
    elif t == 'meteoro': meteoro(E, P(r[0]), I(r[1]), I(r[2]), I(r[3]), F(r[4]), tuple(map(float, r[5].split(','))) if len(r) > 5 else (0, 0, -1))
    elif t == 'grulla': n = [F(x) for x in r if ':' not in x]; grulla(E, n[0], n[1], {int(k): tuple(map(float, v.split(','))) for k, v in (x.split(':') for x in r if ':' in x)}, *n[2:3])
    elif t == 'plumas': n = [F(x) for x in r[2:]]; plumas(E, int(r[0]), lugar(r[1], int(r[0])), *n[:3])
    elif t == 'alas': n = [F(x) for x in r[1:] if ':' not in x]; alas(E, pose, r[0], pares(r[1:]), n[0], n[1])
    elif t == 'fantasma': fantasma(E, M[r[0]], pose, r[0], I(r[1]), I(r[2]), I(r[3]), tuple(map(I, r[4:7])))
    elif t == 'rafaga': rafaga(E, M, pose, r[0], r[1], I(r[2]), I(r[3]), I(r[4]), F(r[5]))
    elif t == 'aros': aros(E, I(r[0]), lugar(r[1], I(r[0])), tuple(map(F, r[2:5])), F(r[5]), I(r[6]), I(r[7]))
    elif t == 'torbellino': torbellino(E, I(r[0]), I(r[1]), lugar(r[2], I(r[0])), F(r[3]), F(r[4]), I(r[5]), I(r[6]))
    elif t == 'lluvia': lluvia(E, I(r[0]), I(r[1]), lugar(r[2], I(r[0])), F(r[3]), I(r[4]), I(r[5]))
    elif t == 'contorno': E.contorno(r[0], range(I(r[1]), I(r[2]) + 1), F(r[3]), tuple(map(I, r[4:7])))
    elif t == 'luz': luz(E, I(r[0]), lugar(r[1], I(r[0])), F(r[2]), tuple(map(I, r[3:6])), I(r[6]))
    elif t == 'esfera': esfera(E, I(r[0]), lugar(r[1], I(r[0])), F(r[2]), F(r[3]), I(r[4]))
    elif t == 'brasas': brasas(E, I(r[0]), I(r[1]), lugar(r[2], I(r[0])), F(r[3]), I(r[4]), F(r[5]))
    elif t == 'llamarada': llamarada(E, I(r[0]), lugar(r[1], I(r[0])), F(r[2]), F(r[3]), I(r[4]))
    elif t == 'gigante': n = [F(x) for x in r[1:] if ':' not in x]; gigante(E, M[r[0]], pose, r[0], pares(r[1:]), *n[:4])
    elif t == 'sello': K = {I(x.split(':')[0]): [F(z) for z in x.split(':')[1].split(',')] for x in r[4:]}; E.sello(r[0], P(r[1]), {f: (v[0], v[1] or None, *v[2:]) for f, v in K.items()}, F(r[2]), F(r[3]))
    else: sys.exit(f'efecto desconocido: {t}')
