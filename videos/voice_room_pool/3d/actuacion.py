"""Poses del protagonista en el boliche. Todo en función de t, sin estado."""
import math
from mathutils import Matrix, Vector
import persona, bar
V = lambda *a: Vector(a); Z = V(0, 0, 1)
BLA = V(-.393, -1.068, .8286); D = V(.5662, .8243, 0); IZQ = V(-.8243, .5662, 0)      # blanca, línea de tiro y su izquierda
ELEV = math.radians(11.5); DT = (D * math.cos(ELEV) - Z * math.sin(ELEV)).normalized()  # dirección del taco (baja hacia la bola)
PUNTA0 = BLA + Z * .004 - DT * (.0286 + .010)
def enlinea(s, lat=0, z=0): return BLA - D * s + IZQ * lat + Z * (z - BLA.z)
def eje(s): return PUNTA0 - DT * ((s - .0386) / math.cos(ELEV))                       # punto del eje del taco a distancia horizontal s
def ease(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)
def mezcla(a, b, k):                                                                  # interpola dos poses
    if k <= 0: return a
    if k >= 1: return b
    if isinstance(a, dict): return {q: mezcla(a.get(q, b.get(q)), b.get(q, a.get(q)), k) for q in {**a, **b}}
    if a is None or b is None: return b if k > .5 else a
    if isinstance(a, (int, float)): return a + (b - a) * k
    if isinstance(a, Vector): return a.lerp(b, k)
    return tuple(mezcla(x, y, k) for x, y in zip(a, b))

PUENTE = {'indice': (6, -14, -12, -10), 'medio': (5, -20, -14, -5), 'anular': (3, -22, -16, -5), 'menique': (4, -40, -30, -3), 'pulgar_dir': ((.72, .52, .34), (.86, .28, .40), (.84, .02, .54))}
AGARRE = {'indice': (-50, -92, -50, 0), 'medio': (-62, -96, -56, 0), 'anular': (-66, -98, -58, 0), 'menique': (-66, -98, -58, 0), 'pulgar_dir': ((.70, .55, -.45), (.80, .15, -.58), (.75, -.25, -.60))}
def mano_agarre(c, dt, dor, k=persona.K):                                             # muñeca derecha para que el eje pase por el puño en c
    yh = (-Z - dt * (-Z).dot(dt)).normalized(); dor = (dor - dt * dor.dot(dt)); dor = (dor - yh * dor.dot(yh)).normalized(); return c - yh * .098 * k + dor * .0265 * k, yh, dor
def apuntando(desliz=0., resp=0., mira=None, s_grip=1.00):
    """desliz: cuánto retrocede el taco (m). resp: respiración."""
    yh = (Matrix.Rotation(math.radians(5), 3, 'Z') @ D); dor = (Matrix.Rotation(math.radians(-9), 3, yh) @ Z); xh = yh.cross(dor)            # xh apunta al pulgar
    v = eje(.225); mu = v - (yh * .078 + xh * .0425 + dor * .0142) * persona.K
    g = eje(s_grip) - DT * desliz; mr, yr, dr = mano_agarre(g, DT, -IZQ)
    s = dict(pelvis=enlinea(.94, .315, .835 + resp * .004), frente=Matrix.Rotation(math.radians(-24), 3, 'Z') @ D, inclina=45 + resp, cadera=.42, gira_pecho=-20, ladea=0,
             mira=mira or BLA + D * .9 - Z * .02, cabeza=0, **{
             'mano.L': (mu, yh, dor), 'codo.L': IZQ * 1. - Z * .35, 'dedos.L': PUENTE,
             'mano.R': (mr, yr, dr), 'codo.R': Z * 1. - D * .55 - IZQ * .42, 'dedos.R': AGARRE,
             'pie.L': (enlinea(.74, .47, .105), Matrix.Rotation(math.radians(-6), 3, 'Z') @ D), 'rodilla.L': D + IZQ * .15,
             'pie.R': (enlinea(1.24, .19, .105), Matrix.Rotation(math.radians(-48), 3, 'Z') @ D), 'rodilla.R': D * .8 - IZQ * .5})
    return s
def pon_taco(t, desliz=0.): t.location = PUNTA0 - DT * desliz; t.rotation_euler = DT.to_track_quat('Y', 'Z').to_euler()
