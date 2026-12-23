"""fondos.py : escenarios de bloques para las ultis. En el guion: @ fondo callejon [opciones]
Cada lugar cambia cielo, piso, decorado y luces propias. Todo es geometría simple unida por material (rinde rápido y se puede pasar a Roblox).
  callejon [rompe cuadro x z radio]     callejón de ladrillo de noche, farol, charcos y ciudad encendida atrás; la pared se rompe en ese cuadro
  estadio [rompe cuadro]                ring con sogas, tribunas llenas, focos y flashes; el techo salta en ese cuadro (y se ve la ciudad desde afuera)"""
from base import *
LIN = 'LINEAR'


class Lugar:
    def __init__(s, E, cie, piso_, fin): s.E, s.cie, s.piso, s.fin, s.O, s.luces = E, cie, piso_, fin, [], []; s.G = np.random.default_rng(21); s.sin_piso = False
    def mat(s, rgb): return mat_plastico('Lugar_%02x%02x%02x' % tuple(int(c) for c in rgb), lin(rgb))
    def pon(s, n, me, mat, sombra=True):
        me.materials.append(mat); o = obj(s.E.nombre(n), me, 'Escenario'); props(o, res=0., rr=1., rg=0., rb=0., noche=0., op=1.); o.visible_shadow = sombra; s.O.append(o); return o
    def cajas(s, n, L, rgb, brilla=False):                          # muchas cajas (x y z  medio-ancho medio-fondo medio-alto [giro] [inclina]) en una sola malla
        V, F = [], []; q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        for c in L:
            x, y, z, a, b, h = c[:6]; R = giro_(*(list(c[6:]) + [0, 0])[:2]); k = len(V); V += [tuple(np.array((x, y, z)) + R @ np.array((i * a, j * b, l * h))) for i in (-1, 1) for j in (-1, 1) for l in (-1, 1)]; F += [tuple(k + i for i in f) for f in q]
        me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); b.to_mesh(me); b.free(); return s.pon(n, me, mat_color('Luz_%02x%02x%02x' % tuple(int(c) for c in rgb), rgb) if brilla else s.mat(rgb), not brilla)
    def cil(s, n, L, rgb, seg=14, brilla=False, op=1.):             # cilindros o conos verticales (x y z0 z1 radio0 radio1)
        V, F = [], []; A = np.linspace(0, 2 * math.pi, seg, endpoint=False)
        for x, y, z0, z1, r0, r1 in L:
            k = len(V); V += [(x + r0 * math.cos(a), y + r0 * math.sin(a), z0) for a in A] + [(x + r1 * math.cos(a), y + r1 * math.sin(a), z1) for a in A]; F += [(k + i, k + (i + 1) % seg, k + seg + (i + 1) % seg, k + seg + i) for i in range(seg)] + [tuple(k + seg + i for i in range(seg)), tuple(k + seg - 1 - i for i in range(seg))]
        me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); return s.pon(n, me, mat_color('Luz_%02x%02x%02x_%g' % (*[int(c) for c in rgb], op), rgb, op) if brilla else s.mat(rgb), not brilla)
    def suelo(s, rgb, tam=400, z=.004): s.piso_o = s.pon('Suelo', plano('Suelo', -tam, tam, -tam, tam, z), s.mat(rgb)); return s.piso_o
    def espejo(s, n, L, rgb=(20, 22, 30), k=.55):                   # charcos o agua: (x y rx ry) sobre el piso, reflejan de verdad
        m = bpy.data.materials.get('Charco')
        if not m: m = bpy.data.materials.new('Charco'); q = N(m); q.sale(q('MixShader', k, q('Emission', (*lin(rgb), 1), 1.).outputs[0], q('BsdfAnisotropic', (.9, .93, 1., 1), 0.).outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'
        V, F = [], []
        for x, y, a, b in L:
            k_ = len(V); w = s.G.uniform(.78, 1.12, 22); w = (w + np.roll(w, 1) + np.roll(w, -1)) / 3; V += [(x + a * w[i] * math.cos(i / 22 * 6.283), y + b * w[i] * math.sin(i / 22 * 6.283), .012) for i in range(22)]; F.append(tuple(k_ + i for i in range(22)))
        me = bpy.data.meshes.new(n); me.from_pydata(V, [], F); return s.pon(n, me, m, False)
    def punto(s, p, e, rgb, r=.3): l = bpy.data.lights.new(s.E.nombre('Lampara'), 'POINT'); l.energy = e; l.color = tuple(c / 255 for c in rgb); l.shadow_soft_size = r; o = obj(l.name, l, 'Escenario'); o.location = p; s.luces.append(o); return o
    def foco(s, p, a, e, rgb, ang=60, bl=.5): l = bpy.data.lights.new(s.E.nombre('Foco'), 'SPOT'); l.energy = e; l.color = tuple(c / 255 for c in rgb); l.spot_size = math.radians(ang); l.spot_blend = bl; l.shadow_soft_size = .3; o = obj(l.name, l, 'Escenario'); o.location = p; o.rotation_euler = (Vector(p) - Vector(a)).to_track_quat('Z', 'Y').to_euler(); s.luces.append(o); return o
    def cielo(s, cols, cuando='NOCHE'):                              # cuatro colores del horizonte para arriba, en el clima que se use
        i = dict(NOCHE=1, VIOLETA=2, DIA=0, OCASO=3)[cuando]; R = [n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'VALTORGB'][i]
        for e, c in zip(R.color_ramp.elements, cols): e.color = (*lin(c), 1)
    def vuela(s, o, f, P, v, w, g=30., piso_=.1, dur=60, desde=0):   # cuerpo suelto con tiro parabólico a partir del cuadro f
        K, W = {0: tuple(P)}, {0: (0, 0, 0)}
        for i in range(f, min(f + dur, s.fin) + 1):
            t = (i - f) / 30; z = P[2] + v[2] * t - g * t * t / 2; K[i] = (P[0] + v[0] * t, P[1] + v[1] * t, max(z, piso_)); W[i] = tuple(np.array(w) * (i - f))
            if z <= piso_ and i > f + 2: break
        clave(o, 'location', K, LIN); clave(o, 'rotation_euler', W, LIN)


def giro_(yaw, pit=0): a, b = math.radians(yaw), math.radians(pit); return np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])


def ciudad(L, zonas, lib, alto=(18, 52), ven=((255, 214, 140), (150, 200, 255), (255, 170, 90))):   # manzanas de edificios con ventanas prendidas; lib(x, y) = lugar libre
    G = L.G; B, T, W = {0: [], 1: [], 2: []}, [], {0: [], 1: [], 2: []}
    for x0, x1, y0, y1, p in zonas:
        for x in np.arange(x0, x1, p):
            for y in np.arange(y0, y1, p):
                if not lib(x, y): continue
                a, b, h = p * G.uniform(.30, .42), p * G.uniform(.30, .42), G.uniform(*alto) / 2 * (1.5 if G.random() < .15 else 1); B[int(G.integers(3))].append((x, y, h, a, b, h)); T.append((x + a * .3, y, 2 * h + 1, a * .25, b * .25, 1.))
                paso = 2.6
                for z in np.arange(3, 2 * h - 1.5, 2.8):
                    for u in np.arange(-a + 1, a - .6, paso):
                        if G.random() < .42: W[int(G.choice(3, p=(.6, .2, .2)))].append((x + u, y - b - .03, z, .55, .03, .75))
                    for u in np.arange(-b + 1, b - .6, paso):
                        if G.random() < .34: sx = -1 if x > 0 else 1; W[int(G.choice(3, p=(.6, .2, .2)))].append((x + sx * (a + .03), y + u, z, .03, .55, .75))
    for i, c in enumerate(((34, 36, 50), (42, 38, 48), (28, 32, 44))): B[i] and L.cajas('Edificios', B[i], c); W[i] and L.cajas('Ventanas', W[i], ven[i], True)
    T and L.cajas('Tanques', T, (30, 30, 38))


def callejon(L, op):
    G = L.G; L.cielo([(58, 34, 66), (30, 24, 58), (10, 12, 34), (4, 5, 16)][:3]); L.suelo((52, 54, 62)); rom = (int(op[op.index('rompe') + 1]), *map(float, op[op.index('rompe') + 2:op.index('rompe') + 5])) if 'rompe' in op else None
    Y, B, S_ = 5.2, {0: [], 1: [], 2: []}, []
    for j in range(30):                                              # pared de ladrillo grande, cada uno apenas distinto
        for i in range(-19, 20):
            x, z = i * 1.62 + (.81 if j % 2 else 0), .30 + j * .56
            if abs(x + 7) < 1.3 and z < 4.4 or any(abs(x - q) < 1.5 and abs(z - 10.2) < 1.7 for q in (-13, -1.5, 5, 13)): continue
            c = (x, Y + G.uniform(-.05, .05), z, .77, .3, .25)
            if rom and math.hypot((x - rom[1]) * .8, z - rom[2]) < rom[3] * G.uniform(.8, 1.05): S_.append((c, int(G.integers(3))))
            else: B[int(G.integers(3))].append(c)
    cols = ((104, 58, 50), (88, 50, 48), (118, 70, 56)); [L.cajas('Ladrillos', B[i], cols[i]) for i in range(3)]; L.cajas('Junta', [(-20 - 32 + (rom[1] if rom else 0) - (rom[3] if rom else 0), Y + .5, 8.4, 52, .22, 8.4), (52 + (rom[1] + rom[3] if rom else 0), Y + .5, 8.4, 52, .22, 8.4)] + ([(rom[1], Y + .5, 8.4 + rom[2] / 2 + rom[3] * .55, rom[3] + 34, .22, 8.4 - rom[2] / 2 - rom[3] * .55)] if rom else []), (44, 38, 42))
    for c, k in S_:                                                  # los del agujero vuelan hacia adentro y hacia la calle
        me = bpy.data.meshes.new('Suelto'); b = bmesh.new(); bmesh.ops.create_cube(b, size=2); [setattr(v, 'co', Vector((v.co.x * .77, v.co.y * .3, v.co.z * .25))) for v in b.verts]; b.to_mesh(me); b.free(); o = L.pon('Suelto', me, L.mat(cols[k])); d = np.array([c[0] - rom[1], 0, c[2] - rom[2] + 1.]); d /= np.linalg.norm(d) + .3; s = -1 if G.random() < .35 else 1; L.vuela(o, rom[0] + int(np.linalg.norm([c[0] - rom[1], c[2] - rom[2]]) * .5), c[:3], (d[0] * G.uniform(5, 13), s * G.uniform(7, 18), 5 + d[2] * G.uniform(5, 14)), G.normal(size=3) * .3)
    L.cajas('Vereda', [(0, Y - .8, .09, 40, .75, .09)], (74, 76, 84)); L.cajas('Puerta', [(-7, Y + .1, 2.1, 1.05, .12, 2.1)], (46, 66, 74)); L.cajas('Marcos', [(-7, Y - .05, 4.35, 1.4, .3, .14), (-8.2, Y - .05, 2.1, .14, .3, 2.2), (-5.8, Y - .05, 2.1, .14, .3, 2.2)] + [(q + k, Y - .06, 10.2, w, .2, h) for q in (-13, -1.5, 5, 13) for k, w, h in ((-1.35, .12, 1.65), (1.35, .12, 1.65), (0, .07, 1.6))] + [(q, Y - .1, z, 1.55, .32, .12) for q in (-13, -1.5, 5, 13) for z in (8.6, 11.8, 10.2)], (30, 32, 40))
    L.cajas('Vidrio_prendido', [(q, Y + .12, 10.2, 1.4, .05, 1.6) for q in (-1.5, 13)], (255, 190, 104), True); L.cajas('Vidrio_apagado', [(q, Y + .12, 10.2, 1.4, .05, 1.6) for q in (-13, 5)], (26, 34, 54), True); L.cajas('Lampara_puerta', [(-7, Y - .35, 4.75, .5, .2, .1)], (255, 120, 90), True); L.punto((-7, Y - 1., 4.3), 130, (255, 110, 80))
    esc = [(-13, Y - 1.1, 7.6, 3.2, .9, .07), (-13, Y - 1.1, 13.4, 3.2, .9, .07)] + [(-16.1 + k * .78, Y - 1.95, 8.2 + q, .05, .05, .6) for k in range(9) for q in (0, 5.8)] + [(-13, Y - 1.95, 8.8 + q, 3.2, .05, .05) for q in (0, 5.8)] + [(-14.6 + k * .34, Y - 1.2, 7.9 + k * .52, .22, .5, .05) for k in range(11)]; L.cajas('Escalera', esc, (40, 42, 50))
    L.cil('Canos', [(-9.7, Y - .4, 0, 16, .16, .16), (9.6, Y - .4, 0, 16, .2, .2), (10.2, Y - .4, 0, 9, .12, .12)], (70, 58, 52)); L.cajas('Aire', [(8, Y - .8, 6.1, 1.1, .7, .8)], (120, 122, 128)); L.cajas('Aire_rejilla', [(8, Y - 1.52, 5.6 + k * .26, .9, .03, .06) for k in range(5)], (54, 56, 62))
    L.cajas('Contenedor', [(14.4, Y - 1.9, 1.35, 2.2, 1.1, 1.0), (14.4, Y - 1.9, 2.45, 2.3, 1.2, .12, 0, 0)], (34, 78, 62)); L.cajas('Contenedor_rayas', [(12.4 + k * .8, Y - 3.03, 1.35, .08, .05, .9) for k in range(6)], (26, 58, 48)); L.cajas('Bolsas', [(11.2, Y - 1.7, .55, .7, .6, .55, 20, 6), (10.4, Y - 2.4, .4, .5, .5, .42, 50, -8), (17.6, Y - 1.8, .6, .75, .65, .6, -15, 5)], (24, 24, 30))
    L.cajas('Cajones', [(-11.6, Y - 1.9, .8, .8, .8, .8, 12), (-10.0, Y - 1.7, .65, .65, .65, .65, -20), (-11.3, Y - 1.8, 2.2, .6, .6, .6, 30)], (112, 78, 48))
    L.cil('Farol', [(1.6, Y - .5, 0, 11.4, .16, .12)], (36, 38, 46)); L.cajas('Farol_brazo', [(1.6, Y - 1.9, 11.4, .09, 1.5, .09), (1.6, Y - 3.4, 11.3, .5, .8, .12)], (36, 38, 46)); L.cajas('Farol_luz', [(1.6, Y - 3.4, 11.14, .4, .65, .05)], (255, 226, 170), True); L.foco((1.6, Y - 3.4, 11.0), (1.4, 0, 0), 2600, (255, 206, 140), 96, .8); L.cil('Haz', [(1.6, Y - 3.6, 0, 11.1, 5.4, .5)], (255, 206, 140), 28, True, .009)
    L.espejo('Charcos', [(-3.6, -1.6, 2.6, 1.1), (5.6, -2.3, 3.3, 1.3), (.6, 2.6, 2.0, .7), (-9, .4, 2.2, .9), (11, .9, 2.4, .8), (2.0, -5.4, 3.0, 1.0), (-6, -4.8, 2.4, 1.)])
    ciudad(L, [(-150, 151, 14, 150, 17)], lambda x, y: y > 13); ciudad(L, [(-150, -40, -40, 14, 17), (46, 150, -40, 14, 17)], lambda x, y: True); ciudad(L, [(22, 46, -44, 6, 15), (-62, -46, -30, 6, 15)], lambda x, y: True, (9, 17))
    L.cajas('Calle_rayas', [(k * 5 - 60, -14, .012, 1.4, .12, .004) for k in range(28)], (170, 160, 120)); L.cajas('Cordon', [(0, -9.4, .08, 60, .2, .08), (0, -19, .08, 60, .2, .08)], (88, 90, 98))


def gente(L, P, tonos, brazos=.25):                                # público: torso y cabeza de bloque, en tres tonos; P = lista de (x y z giro)
    G = L.G; C = {i: [] for i in range(len(tonos))}; H = []
    for x, y, z, g in P:
        k = int(G.integers(len(tonos))); a = G.uniform(-.15, .15); C[k].append((x, y, z + 1.0, .62, .34, .85, g, 0)); H.append((x + a, y, z + 2.3, .36, .36, .40, g, 0))
        if G.random() < brazos: r = math.radians(g); [C[k].append((x + s_ * .85 * math.cos(r), y + s_ * .85 * math.sin(r), z + 2.3, .2, .2, .75, g, G.uniform(-20, 20))) for s_ in (-1, 1)]
    [L.cajas('Publico', C[i], t) for i, t in enumerate(tonos) if C[i]]; L.cajas('Publico_cabezas', H, (92, 84, 88))


def estadio(L, op):
    G = L.G; L.cielo([(40, 34, 74), (22, 24, 60), (8, 10, 30)]); L.sin_piso = True; f = int(op[op.index('rompe') + 1]) if 'rompe' in op else None
    L.cajas('Lona', [(0, 0, -.25, 10, 10, .25)], (150, 164, 190)); L.cajas('Lona_centro', [(0, 0, .003, 3.2, 3.2, .003, 45)], (176, 40, 44)); L.cajas('Lona_borde', [(0, s * 9.6, .004, 10, .4, .004) for s in (-1, 1)] + [(s * 9.6, 0, .004, .4, 10, .004) for s in (-1, 1)], (40, 48, 88)); L.cajas('Faldon', [(0, 0, -1.8, 10.1, 10.1, 1.5)], (30, 34, 66))
    for z, c in ((1.5, (190, 36, 40)), (2.7, (214, 216, 226)), (3.9, (52, 84, 196))): L.cajas('Sogas', [(0, s * 9.2, z, 9.2, .07, .07) for s in (-1, 1)] + [(s * 9.2, 0, z, .07, 9.2, .07) for s in (-1, 1)], c)
    L.cajas('Postes', [(a * 9.5, b * 9.5, 2.2, .2, .2, 2.6) for a in (-1, 1) for b in (-1, 1)], (58, 60, 72)); [L.cajas('Esquineros', [(a * 9.15, b * 9.15, 2.7, .42, .22, 1.5, 45 if a * b < 0 else -45)], c) for a, b, c in ((-1, -1, (180, 36, 40)), (1, 1, (48, 78, 190)), (-1, 1, (206, 208, 218)), (1, -1, (206, 208, 218)))]
    L.cil('Fondo_tribuna', [(0, 0, -3.4, -3.3, 60, 60)], (26, 26, 36), 40); P, T = [], []
    for k in range(9):
        r = 17 + k * 3.6; z = -3.2 + k * 1.9; n = 48; T += [(r * math.cos(a), r * math.sin(a), z - 1.2, 1.9, r * math.pi / n * 1.05, 1.2, math.degrees(a)) for a in np.arange(n) * 6.283 / n]; m = int(r * 6.283 / 2.1)
        P += [(r * math.cos(a), r * math.sin(a), z, math.degrees(a) - 90) for a in (np.arange(m) + G.uniform(0, 1)) * 6.283 / m if G.random() < .86]
    L.cajas('Gradas', T, (40, 40, 56)); gente(L, P, ((50, 46, 66), (66, 48, 60), (40, 52, 74)))
    L.cil('Pared', [(0, 0, -3.4, 33, 52, 52)], (24, 24, 38), 48).data.flip_normals(); L.cajas('Techo_vigas', [(0, 0, 32.5, 52, .4, .5, k * 30) for k in range(6)], (44, 46, 60))
    FO = [(a * 8, b * 8, 17) for a in (-1, 1) for b in (-1, 1)]; L.cajas('Parrilla', [(0, s * 8, 17.4, 8.4, .18, .18) for s in (-1, 1)] + [(s * 8, 0, 17.4, .18, 8.4, .18) for s in (-1, 1)] + [(a * 8, b * 8, 25, .06, .06, 7.5) for a in (-1, 1) for b in (-1, 1)], (60, 62, 76))
    L.cajas('Focos', [(x + dx, y, 17.0, .55, .55, .12) for x, y, _ in FO for dx in (-1.6, 0, 1.6)] + [(k * 3.2, s * 8, 17.0, .5, .5, .12) for k in (-1, 0, 1) for s in (-1, 1)], (236, 242, 255), True)
    for x, y, z in FO: L.foco((x, y, 16.6), (x * .12, y * .12, 0), 2300, (225, 234, 255), 60, .7); L.cil('Haz', [(x * .72, y * .72, 0, 16.8, 5.2, .7)], (190, 206, 255), 28, True, .004)
    L.cajas('Pantallas', [(0, 30 * s, 20, 9, .4, 5) for s in (1,)] + [(30 * s, 0, 20, .4, 9, 5) for s in (-1, 1)], (170, 26, 30), True); L.cajas('Pantallas_marco', [(0, 30.6, 20, 9.6, .3, 5.6), (30.6, 0, 20, .3, 9.6, 5.6), (-30.6, 0, 20, .3, 9.6, 5.6)], (18, 18, 28))
    L.cajas('Carteles_led', [(15.2 * math.cos(a), 15.2 * math.sin(a), -2.2, .12, 1.45, .5, math.degrees(a)) for a in np.arange(32) * 6.283 / 32], (230, 60, 44), True)
    for k in range(70):                                              # flashes de cámara en la tribuna
        i = P[int(G.integers(len(P)))]; f0 = int(G.uniform(0, L.fin - 4)); L.E.sello('estrella', (i[0] * .97, i[1] * .97, i[2] + 2.2), {f0: (3.5, None, 0, 1), f0 + 1: (2.4, None, 0, .7), f0 + 3: (.4, None, 0, 0)}, 4., 0., nombre='flash')
    R_ = 54; tr = [L.cil('Techo', [(0, 0, 33, 40, R_, 20)], (70, 76, 100), 48), L.cil('Pared_afuera', [(0, 0, -3.4, 33, R_, R_)], (64, 70, 96), 48), L.cil('Techo_centro', [(0, 0, 40, 40.6, 20, 18)], (84, 90, 116), 32)]
    L.cajas('Luces_afuera', [((R_ + .1) * math.cos(a), (R_ + .1) * math.sin(a), z, .1, 1.6, .35, math.degrees(a)) for a in np.arange(48) * 6.283 / 48 for z in (8, 20)], (255, 96, 70), True)
    if f is not None:
        for o in tr[:1] + tr[2:]: clave(o, 'hide_render', {0: True, f: False}); o['propio'] = 1.
        clave(tr[2], 'hide_render', {0: True, f: True})
        for k in range(46): a, r = G.uniform(0, 6.283), G.uniform(2, 19); me = bpy.data.meshes.new('Panel'); b = bmesh.new(); bmesh.ops.create_cube(b, size=2); h = (G.uniform(1, 2.6), G.uniform(1, 2.6), .2); [setattr(v, 'co', Vector((v.co.x * h[0], v.co.y * h[1], v.co.z * h[2]))) for v in b.verts]; b.to_mesh(me); b.free(); o = L.pon('Panel', me, L.mat((84, 90, 116))); L.vuela(o, f, (r * math.cos(a), r * math.sin(a), 40.5), (r * math.cos(a) * 1.6, r * math.sin(a) * 1.6, G.uniform(26, 62)), G.normal(size=3) * .15, 26, 38, 60); clave(o, 'hide_render', {0: True, f: False}); o['propio'] = 1.
    ciudad(L, [(-230, 231, -120, 300, 20)], lambda x, y: math.hypot(x, y) > 80, (14, 44)); L.cil('Suelo_afuera', [(0, 0, -3.6, -3.5, 500, 500)], (38, 40, 52), 40)


def arma_fondo(nombre, op, E, cie, piso_, fin):
    L = Lugar(E, cie, piso_, fin); globals()[nombre](L, op); return L
