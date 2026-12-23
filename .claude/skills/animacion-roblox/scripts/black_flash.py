"""Recreación en Blender de una pelea R6 (referencia de estudio: clip de @kraftyy1232). black_flash.py claves.npz carpeta_piso carpeta_texturas salida.blend"""
import sys; from mezcla import *; from base import *
CL, PISO, TEX, SAL = sys.argv[1:5]; M = Mezcla(CL, PISO); esc = limpia(); esc.frame_start, esc.frame_end = 0, 537; FR = range(0, 538)
def paso(d): return {f: v for f, v in d.items()}                    # escalones: {cuadro: valor}, se mantiene hasta el próximo
def en(d, f): k = [z for z in d if z <= f]; return d[max(k)] if k else None
# ---------- cámara ----------
cd = bpy.data.cameras.new('Camara'); cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 24; cd.clip_start = .05; cd.clip_end = 20000; cam = obj('Camara', cd, 'Escenario'); esc.camera = cam; cam.rotation_mode = 'QUATERNION'; CAM = {}
for f in FR:
    p = M.cam[f]; th, x = M.W[f]; R = Matrix((rv(0., 0., th) @ rot(p[:3])).tolist()); CAM[f] = (Vector((x[0], x[1], p[5])), R, 174.5 / math.tan(p[6] / 2))
clave(cam, 'location', {f: CAM[f][0] for f in FR}); q0 = None; Qc = {}
for f in FR: q = CAM[f][1].to_quaternion(); q = -q if q0 and q.dot(q0) < 0 else q; Qc[f] = q0 = q
clave(cam, 'rotation_quaternion', Qc); clave(cd, 'lens', {f: 12 / (174.5 / CAM[f][2]) for f in FR})
# ---------- muñecos ----------
PER = {}
def corte(i): a = TOMAS[toma(i)]; return a, (TOMAS + [FIN + 1])[toma(i) + 1] - 1
for m, nom in (('v', 'Victima'), ('b', 'Atacante')):
    O, cara = muneco(nom, TEX); PER[m] = O; K = {}
    for (mm, t), (k, D, fu) in M.C.items():
        if mm == m: a, b = TOMAS[t], min((TOMAS + [FIN + 1])[t + 1] - 1, 537); K.update({f: (f == b) for f in [a, b] + [z for z in (*range(137, 144), 378, 379, 380, 419) if a <= z <= b] + [z for z in k if a <= z <= b]})
    fs = sorted(K); V = {f: M.mundo(m, f).reshape(6, 6) for f in fs}; I = {f: 'CONSTANT' if K[f] else 'BEZIER' for f in fs}
    for i, o in enumerate(O):
        q = {}; u = None
        for f in fs: z = Matrix(rot(V[f][i, :3]).tolist()).to_quaternion(); z = -z if u and z.dot(u) < 0 else z; q[f] = u = z
        clave(o, 'rotation_quaternion', q, I); clave(o, 'location', {f: tuple(V[f][i, 3:] + (np.array(C0[i]) if i else 0)) for f in fs}, I)
    v = {f: M.mundo(m, f) is None or (m == 'v' and f > 490) or (m == 'b' and 30 <= f < 34) or (m == 'v' and 372 <= f <= 377) for f in FR}; v = {f: x for f, x in v.items() if f == 0 or v[f - 1] != x}
    for o in O + [cara]: clave(o, 'hide_render', {f: float(x) for f, x in v.items()}); clave(o, 'hide_viewport', {f: float(x) for f, x in v.items()})
def caja(m, i, f):                                                  # rotación y centro de una pieza en el mundo
    p = np.zeros(NC + NP); p[NC:] = M.mundo(m, min(max(f, 0), 537)); B, C = arma(p, 1, MED_, C0_, C1_); return B[i], C[i]
import ajusta; MED_, C0_, C1_ = ajusta.MED, ajusta.C0, ajusta.C1
def punta(m, i, f, d=-1.): B, C = caja(m, i, f); return Vector(C + B @ np.array([0, 0, d]))
# ---------- escenario y luces por momento ----------
pi_ = piso(); su = sol(); cie = cielo(); W = bpy.context.scene.world.node_tree
SOLES = {0: (-.22, .42, .88), 146: (-.35, .42, .84), 271: (.06, .62, .78), 352: (-.22, .42, .88)}; su.rotation_mode = 'QUATERNION'; clave(su, 'rotation_quaternion', {f: Vector(v).to_track_quat('Z', 'Y') for f, v in SOLES.items()})      # la referencia cambia el sol entre tomas
def val(nombre, d): n = cie[nombre].outputs[0]; clave(n, 'default_value', d, 'LINEAR')
NOC = {0: 0, 377: 0, 378: 1, 379: 1, 380: 0, 381: 1, 537: 1}; NOC = {f: float(np.interp(f, list(NOC), list(NOC.values()))) if f not in (380,) else 0. for f in FR}
val('NOCHE', {f: NOC[f] for f in FR if f < 2 or 375 < f < 384 or f > 535}); val('VIOLETA', {0: 0., 377: 0., 378: .35, 379: 0., 418: 0., 419: .15, 440: .6, 460: 1., 488: 1., 492: .2, 537: .2}); val('OCASO', {0: 0., 489: 0., 494: 1., 537: 1.})
AMB = {0: 1., 377: 1., 378: .12, 379: .14, 380: 1., 381: .10, 395: .10, 396: .16, 418: .16, 419: .3, 424: .35, 432: .20, 441: .06, 490: .05, 496: .10, 537: .10}; val('AMBIENTE', AMB); clave(su.data, 'energy', {f: float(np.interp(f, *zip(*{0: 2.45, 377: 2.45, 378: .03, 379: .05, 380: 2.45, 381: .03, 418: .03, 419: .06, 440: .012, 490: .01, 496: .03, 537: .03}.items()))) for f in FR}, 'LINEAR')
noche = {f: 0. if f < 378 or f == 380 else 1. for f in FR}
for o in [pi_] + PER['v'] + PER['b']: clave(o, '["noche"]', {f: noche[f] for f in FR if f < 2 or 376 < f < 383})
clave(pi_, '["hori"]', {0: 0., 380: 0., 381: 1., 394: 1., 395: 0., 418: 0., 419: .06, 440: .015, 490: .015, 495: .3, 537: .3}, 'LINEAR'); clave(pi_, '["ocaso"]', {0: 0., 489: 0., 494: 1.}, 'LINEAR')
# ---------- aura de los antebrazos ----------
PALF = {f: float(np.interp(f, [0, 380, 381, 383, 385, 537], [0, 0, .75, 1.1, 2, 2])) for f in FR}
for i, l, f0 in ((2, 'D', 134), (3, 'I', 138)):
    a, b, lu = llamas(f'Llama_{l}', PER['b'][i], l, TEX, cam); L, F2, E, S, PA, PB, SB = {}, {}, {}, {}, {}, {}, {}
    for f in FR:
        if M.mundo('b', f) is None or f < f0 or f > 520: L[f] = F2[f] = E[f] = 0.; S[f] = SB[f] = (1, 1, 1); PA[f] = PB[f] = tuple(a.location); continue
        B, C = caja('b', i, f); vis = np.array(CAM[f][0]) - C; vis /= np.linalg.norm(vis); ej = B[:, 2]; k = float(-(ej @ vis)); fr = float(np.clip((k - .62) / .25, 0, 1)); g = min(1., (f - f0 + 1) / 5) * float(np.clip((520 - f) / 12, 0, 1)); g *= .15 if l == 'D' and 244 <= f <= 246 else .2 if l == 'I' and 378 <= f <= 380 else .35 if f == 419 else 1.; L[f] = (1 - fr) * g; F2[f] = fr * g; E[f] = g * (95. if f < 381 else 260. if f < 419 else 90. if f < 490 else 50.)
        y = np.cross(vis, ej); sg = 1. if y @ np.array(CAM[f][1].col[1]) >= 0 else -1.; cp = np.array(CAM[f][0])
        for off, P, SS, g2 in ((-1., PA, S, sg), (-.85, PB, SB, 1.)): O_ = C + ej * off; dd = float((O_ - cp) @ -np.array(CAM[f][1].col[2])); q = max(.35, 1 - (.72 if 360 <= f < 370 else .3 if 378 <= f <= 380 else .62 if 380 < f < 392 else 1.15) / max(dd, 1.2)); w = B.T @ (cp + (O_ - cp) * q - C) + C1_[i]; P[f] = tuple(map(float, w)); SS[f] = (q, q * g2, q)      # la carta va adelante del brazo, corrida por el rayo de cámara para que en pantalla no cambie de tamaño
    for o, d in ((a, L), (b, F2)): clave(o, '["op"]', d); clave(o, '["cel"]', {f: (f + (7 if l == 'I' else 0)) % (24 if o is a else 12) for f in FR}); clave(o, '["pal"]', PALF); h = {f: float(d[f] < .01) for f in FR}; clave(o, 'hide_render', {f: h[f] for f in FR if f == 0 or h[f] != h[f - 1]})
    clave(a, 'scale', S); clave(b, 'scale', SB); clave(a, 'location', PA); clave(b, 'location', PB); clave(lu.data, 'energy', E); clave(lu.data, 'color', {0: (.02, .25, 1.), 380: (.02, .25, 1.), 381: (.35, .08, 1.), 383: (.8, .06, .5), 385: (1., .03, .02)}, 'LINEAR')
import efectos; efectos.monta(globals())
bpy.ops.wm.save_as_mainfile(filepath=SAL, compress=True); print('listo', len(bpy.data.objects))
