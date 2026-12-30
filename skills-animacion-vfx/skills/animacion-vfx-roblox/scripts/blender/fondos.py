"""fondos.py : escenarios de bloques para las ultis. En el guion: @ fondo callejon [opciones]
Cada lugar cambia cielo, piso, decorado y luces propias. Todo es geometría simple unida por material (rinde rápido y se puede pasar a Roblox).
  callejon [rompe cuadro x z radio]     callejón de ladrillo de noche, farol, charcos y ciudad encendida atrás; la pared se rompe en ese cuadro
  mar [parte cuadro]                    espejo de agua con sol rojo gigante, portal, sierras y nubes; en ese cuadro el mar, el cielo y la montaña se parten hacia +X
  azotea                                helipuerto arriba de un rascacielos, de día: la ciudad y las nubes quedan abajo
  playa [rompe cuadro]                  isla de arena de noche: ronda de antorchas, palmeras, orilla que brilla y Vía Láctea; en ese cuadro sale un anillo de agua gigante y chorros hacia +X
  templo [rompe cuadro]                 sala de columnas con guardián gigante de piedra y rayos de sol; en ese cuadro vuela el techo y se caen columnas (y se ve la selva desde afuera)
  estanque [abre cuadro]                lago con bruma al amanecer: plataforma de piedra, cerezos, puente rojo, grullas y pétalos; en ese cuadro se abre una flor de agua gigante y la bruma se corre
  canon [salta f] [rompe f] [altura a-b-c]   cañón al atardecer con un ring de piedra; en «rompe» el suelo sube en anillos, las mesetas se acuestan, se abren las nubes y salen dos manos de roca; «altura» = cuadros en el espacio (planeta, estrellas) y desde c la caída con nubes que suben
  faroles [suelta f]                    calle de pueblo de noche: casas de papel y madera, faroles colgados, charcos, portal y luna enorme; en «suelta» se van los faroles al cielo desde todo el pueblo y vuelan tejas
  bosque [corta f]                      bosque viejo de noche con luna carmesí; en «corta» tres surcos cruzan el suelo, los árboles se cortan y caen en abanico y la luna queda rajada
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
    [L.cajas('Publico', C[i], t) for i, t in enumerate(tonos) if C[i]]; L.cajas('Publico_cabezas', H, (196, 178, 172))


def estadio(L, op):
    G = L.G; L.cielo([(40, 34, 74), (22, 24, 60), (8, 10, 30)]); L.sin_piso = True; f = int(op[op.index('rompe') + 1]) if 'rompe' in op else None
    L.cajas('Lona', [(0, 0, -.25, 10, 10, .25)], (150, 164, 190)); L.cajas('Lona_centro', [(0, 0, .003, 3.2, 3.2, .003, 45)], (176, 40, 44)); L.cajas('Lona_borde', [(0, s * 9.6, .004, 10, .4, .004) for s in (-1, 1)] + [(s * 9.6, 0, .004, .4, 10, .004) for s in (-1, 1)], (40, 48, 88)); L.cajas('Faldon', [(0, 0, -1.8, 10.1, 10.1, 1.5)], (30, 34, 66))
    for z, c in ((1.5, (190, 36, 40)), (2.7, (214, 216, 226)), (3.9, (52, 84, 196))): L.cajas('Sogas', [(0, s * 9.2, z, 9.2, .07, .07) for s in (-1, 1)] + [(s * 9.2, 0, z, .07, 9.2, .07) for s in (-1, 1)], c)
    L.cajas('Postes', [(a * 9.5, b * 9.5, 2.2, .2, .2, 2.6) for a in (-1, 1) for b in (-1, 1)], (58, 60, 72)); [L.cajas('Esquineros', [(a * 9.15, b * 9.15, 2.7, .42, .22, 1.5, 45 if a * b < 0 else -45)], c) for a, b, c in ((-1, -1, (180, 36, 40)), (1, 1, (48, 78, 190)), (-1, 1, (206, 208, 218)), (1, -1, (206, 208, 218)))]
    L.cil('Fondo_tribuna', [(0, 0, -3.4, -3.3, 60, 60)], (26, 26, 36), 40); P, T = [], []
    for k in range(9):
        r = 17 + k * 3.6; z = -3.2 + k * 1.9; n = 48; T += [(r * math.cos(a), r * math.sin(a), z - 1.2, 1.9, r * math.pi / n * 1.05, 1.2, math.degrees(a)) for a in np.arange(n) * 6.283 / n]; m = int(r * 6.283 / 2.1)
        P += [(r * math.cos(a), r * math.sin(a), z, math.degrees(a) - 90) for a in (np.arange(m) + G.uniform(0, 1)) * 6.283 / m if G.random() < .86]
    L.cajas('Gradas', T, (58, 58, 82)); gente(L, P, ((112, 100, 150), (168, 92, 104), (86, 118, 168)))
    for a in range(6): L.punto((27 * math.cos(a * 1.0472), 27 * math.sin(a * 1.0472), 13), 2600, (255, 170, 150) if a % 2 else (150, 170, 255), 2.)
    L.cil('Pared', [(0, 0, -3.4, 33, 52, 52)], (24, 24, 38), 48).data.flip_normals(); L.cajas('Techo_vigas', [(0, 0, 32.5, 52, .4, .5, k * 30) for k in range(6)], (44, 46, 60))
    FO = [(a * 8, b * 8, 17) for a in (-1, 1) for b in (-1, 1)]; L.cajas('Parrilla', [(0, s * 8, 17.4, 8.4, .18, .18) for s in (-1, 1)] + [(s * 8, 0, 17.4, .18, 8.4, .18) for s in (-1, 1)] + [(a * 8, b * 8, 25, .06, .06, 7.5) for a in (-1, 1) for b in (-1, 1)], (60, 62, 76))
    L.cajas('Focos', [(x + dx, y, 17.0, .55, .55, .12) for x, y, _ in FO for dx in (-1.6, 0, 1.6)] + [(k * 3.2, s * 8, 17.0, .5, .5, .12) for k in (-1, 0, 1) for s in (-1, 1)], (236, 242, 255), True)
    for x, y, z in FO: L.foco((x, y, 16.6), (x * .12, y * .12, 0), 5200, (225, 234, 255), 60, .7); L.cil('Haz', [(x * .72, y * .72, 0, 16.8, 5.2, .7)], (190, 206, 255), 28, True, .004)
    PA = [(0, 29.5, 0), (29.5, 0, 90), (-29.5, 0, 90)]; L.cajas('Pantallas', [(x * 1.012, y * 1.012, 20, 9, .3, 5, g) for x, y, g in PA], (46, 8, 24), True)
    for c, B in (((214, 34, 40), [(-7.2, 1.1), (6.4, 1.6)]), ((255, 92, 56), [(-4.9, .5), (4.0, .45)]), ((255, 224, 190), [(-3.9, .16), (2.9, .16)])): L.cajas('Pantallas_barras', [(x + u * math.cos(math.radians(g)), y + u * math.sin(math.radians(g)), 20, w, .12, 5.4, g, 24) for x, y, g in PA for u, w in B], c, True)
    L.cajas('Pantallas_puntos', [(x + u * math.cos(math.radians(g)), y + u * math.sin(math.radians(g)), z, .34, .14, .34, g, 45) for x, y, g in PA for u in (-1.1, 0, 1.1) for z in (18.6, 20, 21.4)], (255, 224, 190), True)
    L.cajas('Pantallas_marco', [(x * 1.03 + u * math.cos(math.radians(g)), y * 1.03 + u * math.sin(math.radians(g)), 20 + z, a, .9, h, g) for x, y, g in PA for u, z, a, h in ((0, 5.7, 11.4, .7), (0, -5.7, 11.4, .7), (10.3, 0, 1.1, 6.4), (-10.3, 0, 1.1, 6.4))], (18, 18, 28))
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


def mat_agua(nombre, hondo, claro, k=.32, ola=.16, borde=.5):                  # agua: color propio + reflejo que crece hacia el horizonte, con olitas que caminan
    m = bpy.data.materials.new(nombre); n = N(m); mp = n('Mapping', n('TexCoord').outputs[3]); mp.inputs[3].default_value = (.55, .20, 1); [(setattr(mp.inputs[1], 'default_value', (f * .01, f * .02, 0)), mp.inputs[1].keyframe_insert('default_value', frame=f)) for f in (0, 400)]
    r = n('TexNoise', mp.outputs[0], None, 1.3, 3., .55).outputs[0]; b = n('Bump'); b.inputs['Strength'].default_value = ola; b.inputs['Distance'].default_value = .4; m.node_tree.links.new(r, b.inputs['Height']); g = n('BsdfAnisotropic', (1., 1., 1., 1), .03); m.node_tree.links.new(b.outputs[0], g.inputs['Normal'])
    w = n('LayerWeight', .5).outputs[1]; e = n('Emission', n.rampa(n.m('ADD', n.m('MULTIPLY', w, .75), n.m('MULTIPLY', r, .25)), [(0, hondo), (1, claro)]), 1.); n.sale(n('MixShader', n('Clamp', n.m('ADD', k, n.m('MULTIPLY', w, borde))).outputs[0], e.outputs[0], g.outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def mat_degrade(nombre, puntos, eje='z', z0=0., z1=1., ruido=0., esc=.3, op=False):   # emisión plana con degradé por altura (z) o por hacia dónde mira la cara (n)
    m = bpy.data.materials.get(nombre)
    if m: return m
    m = bpy.data.materials.new(nombre); n = N(m); v = n('SeparateXYZ', n('NewGeometry').outputs[1] if eje == 'n' else n('TexCoord').outputs[3]).outputs[2]; v = n.m('MULTIPLY', n.m('SUBTRACT', v, z0), 1 / (z1 - z0))
    if ruido: v = n.m('ADD', v, n.m('MULTIPLY', n.m('SUBTRACT', n('TexNoise', n('TexCoord').outputs[3], None, esc, 3., .6).outputs[0], .5), ruido))
    n.sale(n('Emission', n.rampa(v, puntos), 1.).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def nubes(L, P, mat, seg=2):                                         # P = [(x y z radio)]: racimos de bolas aplastadas; devuelve los objetos
    G = L.G; O = []
    for x, y, z, r in P:
        b = bmesh.new()
        for _ in range(int(G.integers(6, 10))): q = r * G.uniform(.35, .8); bmesh.ops.create_icosphere(b, subdivisions=seg, radius=1, matrix=Matrix.Translation((G.uniform(-1.5, 1.5) * r, G.uniform(-.9, .9) * r, G.uniform(-.06, .24) * r)) @ Matrix.Diagonal((q, q, q * .55, 1)))
        me = bpy.data.meshes.new('Nube'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Nube', me, mat, False); o.location = (x, y, z); O.append(o)
    return O


def disco(L, n, c, r, mat, eje='y', seg=64):                          # círculo parado (sol, luna)
    A = np.linspace(0, 2 * math.pi, seg, endpoint=False); me = bpy.data.meshes.new(n); me.from_pydata([(r * math.cos(a), 0, r * math.sin(a)) if eje == 'y' else (0, r * math.cos(a), r * math.sin(a)) for a in A], [], [tuple(range(seg))]); o = L.pon(n, me, mat, False); o.location = c; return o


def sierra(L, n, x0, x1, y, alto, mat, semilla, paso=6., eje='x'):     # silueta de montañas, como recorte de papel
    G = np.random.default_rng(semilla); X = np.arange(x0, x1 + paso, paso); h = sum(a * np.sin(X * w + G.uniform(0, 6.28)) for a, w in ((.5, .011), (.28, .031), (.14, .083), (.07, .19))) + G.normal(0, .035, len(X)); h = alto * (.62 + .5 * h).clip(.05); V = [(x, y, -1) if eje == 'x' else (y, x, -1) for x in X] + [(x, y, z) if eje == 'x' else (y, x, z) for x, z in zip(X, h)]; k = len(X); me = bpy.data.meshes.new(n); me.from_pydata(V, [], [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)]); return L.pon(n, me, mat, False)


def portal(L, x, y, a, h, rgb, g=0.):                                 # torii: dos columnas, dos travesaños
    r = math.radians(g); C = lambda u, z, w, d, k: (x + u * math.cos(r), y + u * math.sin(r), z, w, d, k, g); L.cajas('Portal', [C(-a, h * .46, .055 * h, .055 * h, h * .5), C(a, h * .46, .055 * h, .055 * h, h * .5), C(0, h * .76, a * 1.12, .035 * h, .035 * h)], rgb); L.cajas('Portal_techo', [C(0, h * .955, a * 1.42, .075 * h, .045 * h), C(0, h * 1.02, a * 1.5, .09 * h, .025 * h)], (44, 26, 34)); L.cajas('Portal_cartel', [C(0, h * .86, .05 * h, .045 * h, .07 * h)], (44, 26, 34))


def mar(L, op):
    G = L.G; f = int(op[op.index('parte') + 1]) if 'parte' in op else None; L.sin_piso = True
    L.cielo([(255, 176, 120), (232, 104, 110), (126, 66, 130), (44, 34, 92)], 'OCASO'); L.pon('Agua', plano('Agua', -900, 900, -900, 900, 0.), mat_agua('Agua', (22, 30, 72), (196, 92, 112)), False)
    sol_ = mat_degrade('Sol_rojo', [(0, (255, 120, 70)), (.45, (250, 58, 46)), (1, (226, 24, 40))], 'z', -60, 60); disco(L, 'Sol', (0, 520, 44), 62, sol_); disco(L, 'Sol_halo', (0, 526, 44), 92, mat_color('Halo_sol', (255, 120, 90), .10))
    sierra(L, 'Sierra_lejos', -900, 900, 505, 34, mat_color('Sierra_1', (176, 74, 110)), 4); sierra(L, 'Sierra_medio', -900, 900, 440, 20, mat_color('Sierra_2', (112, 48, 96)), 9); sierra(L, 'Sierra_atras', -900, 900, -470, 40, mat_color('Sierra_3', (92, 50, 104)), 12); sierra(L, 'Sierra_izq', -900, 900, -500, 46, mat_color('Sierra_3', (92, 50, 104)), 15, eje='y')
    portal(L, 0, 86, 13.5, 25, (190, 30, 36)); portal(L, -34, 170, 9, 16, (150, 28, 44)); portal(L, 40, 210, 9, 16, (150, 28, 44)); nu = mat_degrade('Nube_ocaso', [(0, (120, 52, 104)), (.4, (210, 92, 112)), (.75, (246, 152, 122)), (1, (255, 196, 158))], 'n', -1, 1)
    nubes(L, [(x, 480 + G.uniform(0, 20), 88 + G.uniform(-14, 40), G.uniform(16, 34)) for x in np.linspace(-420, 420, 13)], nu); CX = [(x + G.uniform(-14, 14), y + G.uniform(-10, 10), 104 + G.uniform(-8, 16), G.uniform(20, 32)) for x in np.arange(-40, 560, 62) for y in np.arange(-168, 170, 48)]; ON = nubes(L, CX, nu)
    H = 150; R_ = 170; MX = 560; ro = mat_degrade('Montana', [(0, (70, 34, 84)), (.55, (104, 52, 110)), (.66, (150, 84, 132)), (.70, (255, 214, 206)), (1, (255, 244, 236))], 'z', 0, H, .12, .05); lava = mat_degrade('Montana_corte', [(0, (255, 236, 180)), (.4, (255, 120, 60)), (1, (150, 24, 44))], 'z', 0, H, .3, .06); MIT = []
    for lado in (-1, 1):
        A = np.linspace(0, math.pi, 25) + (0 if lado > 0 else math.pi); Z = np.linspace(0, 1, 12); V = [(max(.09, (1 - z) ** 1.55) * R_ * (1 + .035 * math.sin(a * 11 + z * 9)) * math.cos(a), max(.09, (1 - z) ** 1.55) * R_ * (1 + .035 * math.sin(a * 11 + z * 9)) * math.sin(a), z * H) for z in Z for a in A]; k = len(A); F = [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(len(Z) - 1) for i in range(k - 1)]; me = bpy.data.meshes.new('Montana'); me.from_pydata(V, [], F + [tuple((len(Z) - 1) * k + i for i in range(k))]); o = L.pon('Montana', me, ro, False); o.location = (MX, 0, -1)
        cv = [(V[j * k + e][0], 0, V[j * k + e][2]) for j in range(len(Z)) for e in (0, k - 1)]; mc = bpy.data.meshes.new('Corte'); mc.from_pydata(cv, [], [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(len(Z) - 1)]); c = L.pon('Corte', mc, lava, False); c.parent = o; MIT.append((o, lado))
    if f is None: return
    fin = L.fin; de = lambda x: f + int(round(max(0., x) ** .5 * .36)); cae = min(fin, f + 58)
    for o, (x, y, z, r) in zip(ON, CX):
        q = de(x) + 2; s_ = 1 if y >= 0 else -1; a = 70 * math.exp(-abs(y) / 90); clave(o, 'location', {q: (x, y, z), q + 4: (x, y + s_ * a * .8, z + 5), q + 14: (x, y + s_ * a, z + 7), min(fin, q + 60): (x, y + s_ * a * 1.08, z + 7)}, 'BEZIER')
    for o, s_ in MIT: q = de(MX); clave(o, 'location', {q: (MX, 0, -1), q + 3: (MX, s_ * 26, -1), q + 14: (MX, s_ * 40, -3), min(fin, q + 60): (MX, s_ * 44, -4)}, 'BEZIER'); clave(o, 'rotation_euler', {q: (0, 0, 0), q + 4: (-s_ * .07, 0, 0), q + 16: (-s_ * .12, 0, 0)}, 'BEZIER')
    X = [2.6]
    while X[-1] < MX - 60: X.append(X[-1] * 1.17 + .8)
    pared = mat_degrade('Agua_pared', [(0, (14, 44, 92)), (.30, (30, 104, 150)), (.55, (92, 178, 200)), (.74, (214, 244, 250)), (1, (255, 255, 255))], 'z', 0, 1, .55, 2.2); fondo_ = mat_color('Lecho', (26, 22, 52)); W0 = lambda x: 1.5 + .030 * x; H0 = lambda x: 3.4 + .062 * x; PF = [(0, .0), (-.16, .42), (-.05, .80), (.45, 1.), (1.0, .93), (1.35, .55), (2.6, .0)]
    for a, b in zip(X, X[1:]):
        q = de(a); B = np.linspace(a, b * 1.012, 7); J = {}
        for s_ in (-1, 1):
            V = []
            for x in B:
                an = x * 1.7 + s_; j = 1 + .22 * math.sin(an) + .14 * math.sin(x * 4.1 + s_ * 2); V += [(x, s_ * (W0(x) + u * H0(x) * .55), z * j) for u, z in PF]
            k = len(PF); me = bpy.data.meshes.new('Pared_agua'); me.from_pydata(V, [], [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(6) for j in range(k - 1)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Pared_agua', me, pared, False); h = H0(a); o['propio'] = 1.; clave(o, 'hide_render', {0: True, q: False, cae: True}); clave(o, 'scale', {q: (1, 1, h * .25), q + 2: (1, 1, h * 1.3), q + 6: (1, 1, h * 1.0), q + 22: (1, 1, h * .92), cae - 2: (1, 1.0, h * .02)}, 'BEZIER')
        me = bpy.data.meshes.new('Lecho'); me.from_pydata([(a, -W0(a), .02), (b, -W0(b), .02), (b, W0(b), .02), (a, W0(a), .02)], [], [(0, 1, 2, 3)]); o = L.pon('Lecho', me, fondo_, False); o['propio'] = 1.; clave(o, 'hide_render', {0: True, q: False, cae - 8: True})
        if len(X) and (X.index(a) % 2 == 0): [L.E.polvo(q + 1, (a, s_ * W0(a) * 1.3, H0(a) * .4), 1.2 + .034 * a, 2, 16, .8) for s_ in (-1, 1)]


def torres(L, zona, paso, lib, cima, base, tonos, ven, cada=7., alto_ven=90):   # torres de día con bandas de vidrio; cima = (mín, máx) del techo
    G = L.G; B = {i: [] for i in range(len(tonos))}; W, T = [], []; x0, x1, y0, y1 = zona
    for x in np.arange(x0, x1, paso):
        for y in np.arange(y0, y1, paso):
            if not lib(x, y): continue
            a, b = paso * G.uniform(.24, .40), paso * G.uniform(.24, .40); z = G.uniform(*cima) + (G.uniform(20, 60) if G.random() < .12 and math.hypot(x, y) > 130 else 0); B[int(G.integers(len(tonos)))].append((x, y, (z + base) / 2, a, b, (z - base) / 2)); T += [(x + a * .3, y, z + 1.4, a * .3, b * .3, 1.4)]; W += [(x, y, q, a * 1.012, b * 1.012, cada * .26) for q in np.arange(z - 4, max(base, z - alto_ven), -cada)]
    [L.cajas('Torres', B[i], t) for i, t in enumerate(tonos) if B[i]]; L.cajas('Torres_vidrio', W, ven); L.cajas('Torres_techo', T, tonos[0])


def azotea(L, op):
    G = L.G; L.sin_piso = True; L.cielo([(206, 240, 250), (120, 206, 240), (52, 140, 222), (26, 84, 184)], 'DIA')
    L.cajas('Edificio', [(0, 0, -100.5, 17, 17, 100)], (186, 198, 220)); L.cajas('Edificio_vidrio', [(0, 0, z, 17.15, 17.15, 1.9) for z in np.arange(-5, -190, -6.5)], (58, 108, 168)); L.cajas('Losa', [(0, 0, -.25, 17.5, 17.5, .25)], (150, 158, 178))
    L.cil('Heli_azul', [(0, 0, -.1, .012, 10.5, 10.5)], (44, 78, 136), 56); L.cil('Heli_aro', [(0, 0, -.1, .02, 9.6, 9.6)], (236, 240, 248), 56); L.cil('Heli_adentro', [(0, 0, -.1, .028, 8.7, 8.7)], (52, 92, 156), 56); L.cajas('Heli_H', [(-2.4, 0, .03, .7, 4.2, .008), (2.4, 0, .03, .7, 4.2, .008), (0, 0, .03, 2.0, .7, .008)], (240, 244, 250))
    L.cajas('Baranda', [(0, s * 17, .9, 17.5, .5, .9) for s in (-1, 1)] + [(s * 17, 0, .9, .5, 17.5, .9) for s in (-1, 1)], (206, 214, 230)); L.cajas('Balizas', [(a * 17, b * 17, 2.1, .3, .3, .3) for a in (-1, 1) for b in (-1, 1)], (255, 70, 60), True)
    L.cajas('Aires', [(x, 13, 1.5, 1.6, 1.4, 1.5) for x in (-12, -8, 6)] + [(-13.5, y, 1.2, 1.2, 1.8, 1.2) for y in (-8, 0)], (214, 220, 230)); L.cil('Aires_rueda', [(x, 13, 3.0, 3.12, 1.1, 1.1) for x in (-12, -8, 6)], (72, 80, 100)); L.cajas('Conducto', [(-1, 14.4, .9, 8, .6, .6)], (170, 180, 200))
    L.cil('Tanque', [(12.5, 12, 3.4, 8.2, 2.9, 2.9), (12.5, 12, 8.2, 10.0, 3.1, .3)], (196, 122, 84), 18); L.cajas('Tanque_patas', [(12.5 + a * 1.9, 12 + b * 1.9, 1.7, .18, .18, 1.7) for a in (-1, 1) for b in (-1, 1)], (96, 66, 60)); L.cajas('Antena', [(-14, 14, 8, .16, .16, 8), (-14, 14, 11, 1.4, .08, .08), (-14, 14, 13, .9, .08, .08)], (230, 90, 80))
    torres(L, (-520, 521, -520, 521), 52, lambda x, y: math.hypot(x, y) > 46, (-120, -26), -230, ((214, 224, 238), (188, 204, 230), (232, 216, 206)), (104, 150, 198)); L.pon('Suelo_lejos', plano('Suelo_lejos', -900, 900, -900, 900, -230), mat_color('Bruma', (168, 208, 236)), False)
    nu = mat_degrade('Nube_dia', [(0, (142, 184, 226)), (.45, (206, 230, 248)), (.75, (250, 252, 255)), (1, (255, 255, 255))], 'n', -1, 1); P = [(r * math.cos(a), r * math.sin(a), G.uniform(-78, -48), G.uniform(16, 34)) for r, a in zip(G.uniform(70, 460, 44), G.uniform(0, 6.283, 44))] + [(r * math.cos(a), r * math.sin(a), G.uniform(30, 120), G.uniform(18, 40)) for r, a in zip(G.uniform(260, 480, 26), G.uniform(0, 6.283, 26))]
    nubes(L, P, nu); disco(L, 'Sol', (150, 640, 230), 36, mat_color('Sol_dia', (255, 252, 236))); disco(L, 'Sol_halo', (150, 646, 230), 62, mat_color('Halo_dia', (255, 246, 214), .16))


def estrellas(L, n, r=640, via=True, rgb=(214, 236, 255)):            # cielo estrellado: cubitos que brillan en media esfera, y una franja más tupida
    G = L.G; P = {0: [], 1: []}
    for k in range(n):
        a, z = G.uniform(0, 6.283), G.uniform(.02, 1.) ** 1.2 * 1.4; q = np.array((math.cos(a) * math.cos(z), math.sin(a) * math.cos(z), math.sin(z)))
        if via and k % 3: t = G.uniform(-1.5, 1.5); w = G.normal() * .10; q = np.array((math.sin(t), .62 * math.cos(t) + w, .78 * math.cos(t) - w * .8)); q /= np.linalg.norm(q)
        if q[2] < .02: continue
        e = G.uniform(.5, 1.5) * (1.9 if G.random() < .05 else 1); P[int(G.random() < .3)].append((*(q * r), e, e, e, 45, 45))
    [L.cajas('Estrellas', P[i], c, True) for i, c in enumerate((rgb, (255, 226, 196))) if P[i]]


def palmera(L, x, y, h, g, f=None):                                  # tronco curvo de tramos y hojas que caen; con f, el viento la dobla para afuera
    G = L.G; V, F, V2, F2 = [], [], [], []; dx, dy = math.cos(g), math.sin(g); P = [(dx * h * .34 * q ** 2, dy * h * .34 * q ** 2, h * q) for q in np.linspace(0, 1, 8)]; seg = 7
    for i, p in enumerate(P):
        r = .42 - .22 * i / 7 + (.07 if i % 2 else 0); V += [(p[0] + r * math.cos(a), p[1] + r * math.sin(a), p[2]) for a in np.arange(seg) * 6.283 / seg]
        if i: F += [((i - 1) * seg + k, (i - 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg, i * seg + k) for k in range(seg)]
    c = np.array(P[-1])
    for k in range(11):
        a = k * 6.283 / 11 + G.uniform(-.2, .2); l = h * G.uniform(.42, .56); u = np.array((math.cos(a), math.sin(a), 0)); v = np.array((-u[1], u[0], 0)); ca = G.uniform(.55, .95); j = len(V2)
        for q in np.linspace(0, 1, 7): m = c + u * l * q + np.array((0, 0, l * (.42 * q - ca * q ** 2))); w = l * .13 * math.sin(math.pi * min(1, q * .9 + .1)) ** .7 + .02; V2 += [tuple(m - v * w - (0, 0, w * .55)), tuple(m), tuple(m + v * w - (0, 0, w * .55))]
        F2 += [t for i in range(6) for t in ((j + 3 * i, j + 3 * i + 1, j + 3 * i + 4, j + 3 * i + 3), (j + 3 * i + 1, j + 3 * i + 2, j + 3 * i + 5, j + 3 * i + 4))]
    for n, v_, f_, col in (('Palmera_tronco', V, F, (122, 88, 66)), ('Palmera_hojas', V2, F2, (40, 118, 84) if G.random() < .5 else (62, 142, 78))):
        me = bpy.data.meshes.new(n); me.from_pydata(v_, [], f_); o = L.pon(n, me, L.mat(col)); o.location = (x, y, -.1); ph = G.uniform(0, 6)
        K = {q: (.03 * math.sin(q * .13 + ph), .03 * math.cos(q * .11 + ph), 0) for q in range(0, L.fin + 1, 6)}
        if f is not None:
            d = math.hypot(x, y); e = np.array((-y, x, 0)) / d
            for q in list(K):
                if f - 2 < q < f + 60: del K[q]
            K.update({f: tuple(e * -.08), f + 3: tuple(e * .62), f + 9: tuple(e * .46), f + 14: tuple(e * .60), f + 22: tuple(e * .38), f + 40: tuple(e * -.10), f + 50: (0, 0, 0)}); K = {q: v for q, v in sorted(K.items()) if q <= L.fin}
        clave(o, 'rotation_euler', K, 'BEZIER')


def playa(L, op):
    G = L.G; f = int(op[op.index('rompe') + 1]) if 'rompe' in op else None; L.sin_piso = True
    L.cielo([(46, 112, 132), (18, 48, 104), (8, 16, 52)]); L.pon('Agua', plano('Agua', -900, 900, -900, 900, -.45), mat_agua('Agua_noche', (6, 18, 52), (44, 128, 140), .30, .2), False); estrellas(L, 1500)
    L.cil('Arena', [(0, 0, -1.4, -.02, 40, 27)], (214, 182, 138), 48); L.cil('Arena_mojada', [(0, 0, -1.5, -.30, 42, 31.5)], (120, 104, 96), 48)
    for k, (r, w, c) in enumerate(((31.8, .55, (190, 255, 210)), (33.6, .30, (90, 240, 190)), (36.4, .22, (50, 180, 170)))):    # espuma que brilla en la orilla
        A = np.linspace(0, 6.2832, 97); R_ = [r + .7 * math.sin(a * 7 + k * 2) + .4 * math.sin(a * 17 + k) for a in A]; V = [((q + s_ * w) * math.cos(a), (q + s_ * w) * math.sin(a), -.36 + .01 * k) for a, q in zip(A, R_) for s_ in (-1, 1)]; me = bpy.data.meshes.new('Orilla'); me.from_pydata(V, [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(96)]); o = L.pon('Orilla', me, mat_color('Orilla_%d' % k, c), False); clave(o, 'scale', {q: (1 + .02 * math.sin(q * .09 + k), 1 + .02 * math.sin(q * .09 + k), 1) for q in range(0, L.fin + 1, 5)}, 'BEZIER')
    L.cil('Ronda', [(0, 0, -.02, .006, 10.4, 10.4)], (178, 146, 108), 48); L.cil('Ronda_adentro', [(0, 0, -.02, .012, 9.7, 9.7)], (222, 192, 148), 48)
    AN = [k * 6.283 / 10 + .314 for k in range(10)]; L.cil('Antorchas', [(12 * math.cos(a), 12 * math.sin(a), 0, 3.3, .11, .15) for a in AN] + [(12 * math.cos(a), 12 * math.sin(a), 3.1, 3.6, .16, .34) for a in AN], (96, 62, 44), 9)
    for j, a in enumerate(AN):
        x, y = 12 * math.cos(a), 12 * math.sin(a)
        for r, h, c in ((.46, 1.9, (255, 120, 30)), (.27, 1.2, (255, 226, 120))):
            V = [(r * w * math.cos(q), r * w * math.sin(q), h * z) for z, w in ((0, .55), (.22, 1.), (.55, .6), (.8, .24)) for q in np.arange(7) * 6.283 / 7] + [(0, 0, h)]; F = [(i * 7 + q, i * 7 + (q + 1) % 7, i * 7 + 7 + (q + 1) % 7, i * 7 + 7 + q) for i in range(3) for q in range(7)] + [(21 + q, 21 + (q + 1) % 7, 28) for q in range(7)]
            me = bpy.data.meshes.new('Llama'); me.from_pydata(V, [], F); o = L.pon('Llama', me, mat_color('Llama_%d' % c[1], c), False); o.location = (x, y, 3.5); K = {q: (G.uniform(.85, 1.15), G.uniform(.85, 1.15), G.uniform(.75, 1.3)) for q in range(0, L.fin + 1, 3)}
            if f is not None: K = {q: v if q < f - 3 or q > f + 44 else (.3, .3, .12) if q > f + 2 else (1.3, 1.3, 2.2) for q, v in K.items()}
            clave(o, 'scale', K, 'CONSTANT'); clave(o, 'rotation_euler', {q: (G.uniform(-.14, .14), G.uniform(-.14, .14), G.uniform(0, 6)) for q in range(0, L.fin + 1, 3)}, 'CONSTANT')
        if j % 2 == 0: L.punto((x * .97, y * .97, 4.6), 420, (255, 150, 70), .5)
    for k in range(13):
        a = k * 6.283 / 13 + G.uniform(-.14, .14); r = G.uniform(18, 25); palmera(L, r * math.cos(a), r * math.sin(a), G.uniform(9, 14), a + G.uniform(-.5, .5), f)
    L.cajas('Rocas', [(r * math.cos(a), r * math.sin(a), .1, G.uniform(.6, 1.8), G.uniform(.6, 1.6), G.uniform(.4, 1.3), G.uniform(0, 90), G.uniform(-20, 20)) for r, a in zip(G.uniform(27, 33, 22), G.uniform(0, 6.283, 22))], (70, 78, 96)); sierra(L, 'Islas', -900, 900, 560, 16, mat_color('Islas_1', (16, 44, 74)), 31); sierra(L, 'Islas_b', -900, 900, -560, 16, mat_color('Islas_1', (16, 44, 74)), 33); sierra(L, 'Islas_c', -900, 900, -600, 18, mat_color('Islas_1', (16, 44, 74)), 35, eje='y')
    L.cil('Tambores', [(-2.6, 13.6, 0, 2.3, .5, .62), (0, 14.0, 0, 2.7, .55, .7), (2.7, 13.7, 0, 1.9, .5, .6)], (150, 78, 44), 16); L.cil('Tambores_cuero', [(-2.6, 13.6, 2.3, 2.36, .64, .64), (0, 14.0, 2.7, 2.76, .72, .72), (2.7, 13.7, 1.9, 1.96, .62, .62)], (236, 220, 190), 16)
    disco(L, 'Luna', (-150, 600, 150), 26, mat_color('Luna_playa', (240, 250, 236))); disco(L, 'Luna_halo', (-150, 606, 150), 46, mat_color('Halo_playa', (170, 230, 220), .10))
    if f is None: return
    agua = mat_degrade('Agua_anillo', [(0, (8, 40, 74)), (.28, (18, 124, 130)), (.52, (120, 214, 110)), (.74, (226, 255, 170)), (1, (255, 255, 255))], 'z', 0, 1, .7, 9.); PF = [(1.10, .0), (1.03, .5), (1.05, .84), (.985, 1.), (.94, .84), (.90, .4), (.82, .0)]; N_ = 120
    for q0, h0, v0 in ((0, 1., 1.), (7, .55, .78)):                   # dos anillos de agua que se abren hasta el horizonte
        V = []
        for i in range(N_):
            a = i * 6.2832 / N_; j = 1 + .16 * math.sin(a * 13 + q0) + .12 * math.sin(a * 29) + .07 * math.sin(a * 53); V += [(r * math.cos(a), r * math.sin(a), z * j) for r, z in PF]
        k = len(PF); me = bpy.data.meshes.new('Anillo_agua'); me.from_pydata(V, [], [(i * k + j, i * k + j + 1, (i + 1) % N_ * k + j + 1, (i + 1) % N_ * k + j) for i in range(N_) for j in range(k - 1)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Anillo_agua', me, agua, False); o['propio'] = 1.; o.location = (0, 0, -.6); g = f + 2 + q0
        clave(o, 'hide_render', {0: True, g: False, min(L.fin, g + 52): True}); clave(o, 'scale', {g: (26, 26, 2), g + 3: (40 * v0 + 6, 40 * v0 + 6, 26 * h0), g + 12: (120 * v0, 120 * v0, 34 * h0), g + 28: (250 * v0, 250 * v0, 24 * h0), g + 50: (400 * v0, 400 * v0, 3)}, LIN)
    for k, x in enumerate((38, 64, 98, 142, 200, 276, 370)):          # el rival rebota en el mar: un chorro por rebote
        g = f + 3 + int(k * 2.6); r = 2.2 + x * .022; h = 23 + x * .15
        for r1, h1, m in ((1., 1., agua), (1.9, .42, agua)):
            V = [(r * r1 * w * math.cos(q) * (1 + .16 * math.sin(q * 5 + i)), r * r1 * w * math.sin(q) * (1 + .16 * math.sin(q * 5 + i)), z) for i, (z, w) in enumerate(((0, 1.2), (.2, .62), (.55, .52), (.82, .8), (1., 1.1))) for q in np.arange(18) * 6.2832 / 18]; me = bpy.data.meshes.new('Chorro'); me.from_pydata(V, [], [(i * 18 + q, i * 18 + (q + 1) % 18, i * 18 + 18 + (q + 1) % 18, i * 18 + 18 + q) for i in range(4) for q in range(18)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Chorro', me, m, False); o['propio'] = 1.; o.location = (x, 0, -.5); clave(o, 'hide_render', {0: True, g: False, min(L.fin, g + 26): True}); clave(o, 'scale', {g: (.5, .5, h * h1 * .2), g + 2: (.9, .9, h * h1), g + 8: (1.15, 1.15, h * h1 * 1.15), g + 25: (1.9, 1.9, .3)}, LIN)


def templo(L, op):
    G = L.G; f = int(op[op.index('rompe') + 1]) if 'rompe' in op else None; L.sin_piso = True; GR, OR, PI, PO = (150, 40, 46), (240, 184, 72), (112, 74, 78), (92, 72, 74)
    for q in ('NOCHE', 'VIOLETA'): L.cielo([(214, 128, 70), (120, 70, 84), (44, 34, 66)], q)
    L.cielo([(255, 204, 120), (250, 146, 88), (150, 92, 120), (58, 62, 116)], 'OCASO')
    LO = {0: [], 1: []}
    for i in range(-7, 8):
        for j in range(-8, 13): LO[(i + j) % 2].append((i * 4, j * 4, -.25 + G.uniform(-.015, .015), 1.96, 1.96, .25))
    [L.cajas('Losas', LO[k], c) for k, c in enumerate(((136, 108, 94), (118, 92, 84)))]; L.cajas('Base', [(0, 8, -1.2, 32, 44, .92)], PO)
    L.cil('Emblema', [(0, 0, -.1, .012, 9.4, 9.4)], OR, 48); L.cil('Emblema_a', [(0, 0, -.1, .02, 8.9, 8.9)], (122, 40, 44), 48); L.cil('Emblema_b', [(0, 0, -.1, .028, 5.2, 5.2)], OR, 8); L.cil('Emblema_c', [(0, 0, -.1, .036, 4.8, 4.8)], (142, 54, 50), 8)
    col = [(x, y) for x in (-14, 14) for y in range(-24, 40, 9)] + [(x, y) for x in (-23, 23) for y in range(-24, 40, 9)]; suelta = [(x, y) for x, y in col if abs(x) == 14 and -7 < y < 32] if f is not None else []
    P = lambda x, y: ([(x, y, 0, 25, 1.35, 1.15)], [(x, y, .0, 1.2, 1.9, 1.6), (x, y, 23.6, 25, 1.4, 2.1), (x, y, 7.6, 8.3, 1.42, 1.42), (x, y, 17.6, 18.3, 1.34, 1.34)]); q = [P(x, y) for x, y in col if (x, y) not in suelta]
    L.cil('Columnas', [c for a, _ in q for c in a], GR, 16); L.cil('Columnas_oro', [c for _, b in q for c in b], OR, 16)
    for x, y in suelta:                                              # las de adentro se caen para afuera
        g = f + 1 + int(math.hypot(x, y) * .16); s_ = 1 if x > 0 else -1
        for L_, c in zip(P(0, 0), (GR, OR)): o = L.cil('Columna_suelta', L_, c, 16); o.location = (x, y, 0); a = G.uniform(.25, .5) * (1 if y > 8 else -1); clave(o, 'rotation_euler', {q_: v for q_, v in {0: (0, 0, 0), g: (0, 0, 0), g + 5: (0, s_ * .16, 0), g + 12: (-a * .3, s_ * .62, 0), g + 19: (-a, s_ * 1.42, 0), g + 21: (-a, s_ * 1.34, 0), g + 24: (-a, s_ * 1.42, 0)}.items() if q_ <= L.fin}, 'BEZIER')
        L.E.polvo(min(L.fin, g + 19), (x + s_ * 12, y, .5), 3.2, 3, 26, .8)
    L.cajas('Muros', [(-29, 8, 12.5, 1, 44, 13.5), (29, 8, 12.5, 1, 44, 13.5), (0, 52, 12.5, 30, 1, 13.5), (0, -36, 12.5, 30, 1, 13.5)], PI); L.cajas('Muros_banda', [(s_ * 27.9, 8, z, .15, 44, .5) for s_ in (-1, 1) for z in (3, 21)] + [(0, 50.9, z, 30, .15, .5) for z in (3, 21)], OR)
    L.cajas('Ventanas_sol', [(-27.95, y, 12.5, .1, 1.5, 6.5) for y in range(-19, 40, 9)], (255, 214, 140), True); L.cajas('Ventanas_reja', [(-27.8, y + d, 12.5, .1, .12, 6.5) for y in range(-19, 40, 9) for d in (-.7, 0, .7)], (70, 34, 34))
    r = L.cajas('Rayos_sol', [(-13.5, y, 7.6, 17.5, 1.4, 2.2, 0, 0) for y in range(-19, 40, 9)], (255, 214, 140), True); me = r.data; ca, sa = math.cos(-.46), math.sin(-.46)
    for v in me.vertices: x, z = v.co.x + 27.9, v.co.z - 13.; v.co.x, v.co.z = -27.9 + x * ca - z * sa * .2, 13. + x * sa + z
    me.materials.clear(); me.materials.append(mat_color('Rayo_sol', (255, 206, 128), .11))
    L.cajas('Estandartes', [(x, y, 15.5, .06, 1.5, 5.6) for x in (-14, 14) for y in np.arange(-19.5, 34, 9)], (170, 30, 40)); L.cajas('Estandartes_oro', [(x + s_ * .08, y, 15.5, .04, .4, 5.2) for x in (-14, 14) for y in np.arange(-19.5, 34, 9) for s_ in (-1, 1)] + [(x, y, 10.0, .1, 1.6, .25) for x in (-14, 14) for y in np.arange(-19.5, 34, 9)], OR)
    y = 42; ST = (190, 160, 140); disco(L, 'Halo_guardian', (0, 50.4, 19), 9.5, mat_color('Halo_guardian', (255, 196, 88))); disco(L, 'Halo_guardian_b', (0, 50.2, 19), 8.0, mat_color('Halo_guardian_b', (150, 44, 44))); L.foco((0, 14, 24), (0, 42, 12), 9000, (255, 206, 140), 60, .8); L.cajas('Guardian', [(0, y, 2.5, 9, 6, 2.5), (0, y + 1, 11.6, 4.2, 2.6, 4.6), (-2.6, y - 2.2, 6.6, 1.8, 4.2, 1.7), (2.6, y - 2.2, 6.6, 1.8, 4.2, 1.7), (0, y + .6, 18.4, 2.0, 2.0, 2.2), (-6.0, y - .2, 11.8, 1.7, 1.9, 4.4, 0, 14), (6.0, y - .2, 11.8, 1.7, 1.9, 4.4, 0, 14)], ST); L.cajas('Guardian_oro', [(0, y + .6, 20.9, 2.5, 2.4, .5), (0, y + .6, 21.9, 1.7, 1.7, .6), (0, y + .6, 23.2, .8, .8, 1.0), (0, y - 1.7, 12.6, 4.4, .2, .5), (0, y - 1.7, 9.2, 4.4, .2, .4), (-6, y - .2, 15.6, 2.1, 2.3, .5), (6, y - .2, 15.6, 2.1, 2.3, .5), (0, y - 6.1, 2.5, 9.2, .2, .5)], OR); L.cajas('Guardian_espada', [(0, y - 6.4, 8.4, .5, .25, 7.6)], (190, 176, 160)); L.cajas('Guardian_puño', [(0, y - 6.4, 14.4, 2.0, .5, .4), (0, y - 6.4, 16.2, .35, .35, 1.6)], OR)
    oj = L.cajas('Guardian_ojos', [(s_ * .85, y - 1.45, 18.6, .45, .1, .18) for s_ in (-1, 1)], (255, 224, 120), True)
    if f is not None: oj['propio'] = 1.; clave(oj, 'hide_render', {0: True, f - 28: False})
    for x, y_ in ((-9.5, 9), (9.5, 9), (-9.5, 26), (9.5, 26)):
        L.cil('Brasero', [(x, y_, 0, 2.0, .35, .5), (x, y_, 2.0, 2.8, .7, 1.25)], (64, 46, 48), 10); L.punto((x, y_, 4.4), 520, (255, 160, 70), .6)
        for w, h, c in ((1.0, 2.6, (255, 128, 30)), (.6, 1.7, (255, 230, 130))):
            V = [(w * k * math.cos(t), w * k * math.sin(t), h * z) for z, k in ((0, .6), (.22, 1.), (.55, .6), (.8, .24)) for t in np.arange(7) * 6.283 / 7] + [(0, 0, h)]; me = bpy.data.meshes.new('Fuego'); me.from_pydata(V, [], [(i * 7 + t, i * 7 + (t + 1) % 7, i * 7 + 7 + (t + 1) % 7, i * 7 + 7 + t) for i in range(3) for t in range(7)] + [(21 + t, 21 + (t + 1) % 7, 28) for t in range(7)]); o = L.pon('Fuego', me, mat_color('Fuego_%d' % c[1], c), False); o.location = (x, y_, 2.7); clave(o, 'scale', {t: (G.uniform(.85, 1.15), G.uniform(.85, 1.15), G.uniform(.7, 1.3)) for t in range(0, L.fin + 1, 3)}, 'CONSTANT')
    L.foco((-3, -3, 25), (1.5, 0, 0), 5200, (255, 214, 150), 52, .8); L.cil('Haz', [(1.4, 0, 0, 26, 7.0, 3.6)], (255, 220, 150), 32, True, .02); L.foco((-24, -12, 17), (2, 0, 3), 3600, (255, 196, 120), 50, .7)
    TE = [(x, y_, 26, 2.9, 2.9, .5) for x in np.arange(-27, 28, 6) for y_ in np.arange(-33, 52, 6) if math.hypot(x, y_) > 6]; VI = [(x, 8, 25.2, .5, 44, .5) for x in (-14, 14, -23, 23)] + [(s_ * 7, 0, 25.2, .4, 7, .4) for s_ in (-1, 1)] + [(0, s_ * 7, 25.2, 7, .4, .4) for s_ in (-1, 1)]
    te = [L.cajas('Techo', TE, (84, 42, 44)), L.cajas('Vigas', VI, OR)] + [L.cajas('Techo_escalon', [(0, 8 + s_ * (44 - k * 8), 28 + k * 3.4, 30 - k * 5, 4.6, 1.9) for s_ in (-1, 1)] + [(s_ * (28 - k * 5), 8, 28 + k * 3.4, 4.6, 44 - k * 8, 1.9) for s_ in (-1, 1)], (156, 70, 58) if k % 2 else (182, 88, 62)) for k in range(4)]
    if f is not None:
        for o in te: o['propio'] = 1.; clave(o, 'hide_render', {0: False, f + 1: True})
        for k in range(70):
            a, b, c = G.uniform(-26, 26), G.uniform(-30, 44), G.uniform(27, 38); h = (G.uniform(1.2, 3.4), G.uniform(1.2, 3.2), G.uniform(.4, 1.0)); o = L.cajas('Escombro', [(0, 0, 0, *h)], [(84, 42, 44), (182, 88, 62), OR][int(G.integers(3))]); L.vuela(o, f + 1, (a, b, c), (a * G.uniform(.8, 2.), (b - 4) * G.uniform(.8, 1.8), G.uniform(20, 58)), G.normal(size=3) * .14, 24, h[2] if abs(a) > 9 or b > 9 else -9, 74); o['propio'] = 1.; clave(o, 'hide_render', {0: True, f + 1: False})
    ve = mat_degrade('Selva', [(0, (14, 36, 44)), (.45, (28, 72, 58)), (.78, (84, 128, 62)), (1, (206, 176, 92))], 'n', -1, 1); PS = [(r_ * math.cos(t), r_ * math.sin(t) + 8, G.uniform(-3, 9), G.uniform(9, 15)) for r_, t in zip(np.sqrt(G.uniform(62 ** 2, 330 ** 2, 620)), G.uniform(0, 6.283, 620))]; nubes(L, PS, ve, 1)
    L.pon('Selva_piso', plano('Selva_piso', -900, 900, -900, 900, -2.2), mat_color('Selva_piso', (26, 52, 50)), False); [L.cil('Torreones', [(a * 33, b, -2, 14, 6.5, 6.0), (a * 33, b, 14, 26, 5.2, 4.8), (a * 33, b, 26, 36, 4.0, 3.2), (a * 33, b, 36, 48, 2.6, .5)], (178, 92, 70), 8) and L.cil('Torreones_oro', [(a * 33, b, z, z + 1.4, r_, r_) for z, r_ in ((13, 7.0), (25, 5.7), (35, 4.5))] + [(a * 33, b, 48, 54, .5, .1)], OR, 8) for a in (-1, 1) for b in (-40, 56)]; L.cajas('Almenas', [(s_ * 30, y_, 26.6, 1.6, 1.4, 1.2) for s_ in (-1, 1) for y_ in range(-30, 50, 5)] + [(x, s_, 26.6, 1.4, 1.6, 1.2) for s_ in (-37, 53) for x in range(-25, 28, 5)], OR); L.cajas('Escalinata', [(0, -44 - k * 1.6, -.3 - k * .3, 9, .8, .3) for k in range(6)] + [(0, 8, -1.6, 40, 52, .5)], PI)
    sierra(L, 'Cerros', -900, 900, 420, 52, mat_color('Cerros_1', (120, 82, 104)), 41); sierra(L, 'Cerros_b', -900, 900, 360, 30, mat_color('Cerros_2', (74, 78, 96)), 43); disco(L, 'Sol_templo', (-170, 470, 62), 34, mat_color('Sol_templo', (255, 236, 176))); disco(L, 'Sol_templo_halo', (-170, 476, 62), 60, mat_color('Sol_templo_halo', (255, 210, 130), .16))


def hoja_curva(largo, ancho, curva, n=8):                            # pétalo: malla que sale del origen para +X, combada; devuelve V, F
    V = []
    for q in np.linspace(0, 1, n): w = ancho * math.sin(math.pi * min(1., .06 + q * .94)) ** .75 * (1 - .25 * q); x, z = largo * q * (1 - .12 * curva * q), largo * curva * q ** 2 * .55; V += [(x, -w, z + w * .38), (x, 0, z), (x, w, z + w * .38)]
    return V, [t for i in range(n - 1) for t in ((3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4))]


def estanque(L, op):
    G = L.G; f = int(op[op.index('abre') + 1]) if 'abre' in op else None; L.sin_piso = True
    L.cielo([(255, 232, 226), (252, 200, 206), (204, 176, 222), (138, 146, 212)], 'DIA'); L.pon('Agua', plano('Agua', -900, 900, -900, 900, -.8), mat_agua('Agua_alba', (128, 160, 240), (255, 200, 218), .16, .07, .42), False)
    disco(L, 'Sol_alba', (30, 560, 96), 96, mat_color('Sol_alba', (255, 250, 238))); disco(L, 'Sol_alba_halo', (30, 566, 96), 130, mat_color('Sol_alba_halo', (255, 226, 214), .25))
    for k, (y, h, c) in enumerate(((520, 86, (232, 190, 212)), (450, 62, (206, 164, 204)), (380, 40, (166, 138, 190)), (300, 22, (120, 112, 172)))):
        m = mat_color(f'Cerro_alba_{k}', c); sierra(L, f'Cerro_{k}', -900, 900, y, h, m, 50 + k)
        if k in (1, 3): sierra(L, f'Cerro_t{k}', -900, 900, -y, h, m, 60 + k); sierra(L, f'Cerro_d{k}', -900, 900, y + 140, h, m, 70 + k, eje='y'); sierra(L, f'Cerro_i{k}', -900, 900, -y - 140, h, m, 80 + k, eje='y')
    for n, z0, z1, r0, r1, c in (('', -1.6, -.05, 10.6, 10.2, (164, 156, 176)), ('a', -.06, .0, 9.8, 9.8, (196, 188, 204)), ('b', -.06, .008, 7.2, 7.2, (170, 160, 186)), ('c', -.06, .016, 6.7, 6.7, (208, 200, 214)), ('d', -.06, .024, 2.6, 2.6, (196, 130, 160)), ('e', -.06, .032, 2.2, 2.2, (214, 206, 220))): L.cil('Plataforma' + n, [(0, 0, z0, z1, r0, r1)], c, 40)
    L.cil('Postes', [(r * math.cos(t), r * math.sin(t), -3, h, .42, .40) for r, t, h in zip(G.uniform(12.5, 19, 26), np.arange(26) * 6.283 / 26 + G.uniform(-.1, .1, 26), G.uniform(.2, 3.6, 26)) if not -2.5 < math.atan2(math.sin(t), math.cos(t)) < -.6], (126, 92, 92), 10)
    FA = [(-7.4, 6.2), (7.4, 6.2)]; L.cajas('Farol_piedra', [q for x, y in FA for q in ((x, y, .25, .75, .75, .25), (x, y, 1.3, .28, .28, .9), (x, y, 2.35, .8, .8, .15), (x, y, 3.5, .95, .95, .16), (x, y, 3.8, .6, .6, .2))], (150, 144, 166)); L.cajas('Farol_piedra_luz', [(x, y, 2.9, .5, .5, .42) for x, y in FA], (255, 214, 170), True)
    pi = [mat_degrade(f'Cerezo_{k}', [(0, a_), (.4, b_), (.75, c_), (1, (255, 246, 244))], 'n', -1, 1) for k, (a_, b_, c_) in enumerate((((178, 74, 130), (236, 126, 168), (255, 188, 208)), ((160, 70, 140), (222, 118, 176), (250, 180, 214))))]; AR = [(-21, 17, 9), (22, 20, 10), (-37, 34, 13), (39, 40, 14), (-15, 46, 11), (-52, 12, 13), (56, 14, 12), (30, -34, 11), (-34, -30, 12), (8, 62, 14)]
    for j, (x, y, h) in enumerate(AR):
        L.cil('Islote', [(x, y, -2, -.35, h * .62, h * .46)], (120, 128, 132), 16); L.cil('Islote_pasto', [(x, y, -.4, -.25, h * .47, h * .40)], (142, 168, 130), 16); d = 1 if j % 2 else -1
        L.cajas('Cerezo_tronco', [(x + d * h * .11 * math.sin(k * .42), y, h * (.04 + .075 * k), .62 - .05 * k, .62 - .05 * k, h * .05, 9 * k, d * 9 * math.cos(k * .42)) for k in range(10)] + [(x - d * h * .16, y, h * .62, .24, .24, h * .18, 0, 0), (x + d * h * .26, y - .5, h * .66, .22, .22, h * .16, 0, 0)], (92, 62, 84)); nubes(L, [(x, y, h * .86, h * .27), (x - d * h * .30, y - .6, h * .74, h * .20), (x + d * h * .34, y - .4, h * .78, h * .19)], pi[j % 2], 2)
    PX = np.linspace(-30, 30, 26); AZ = lambda x: 4.6 * (1 - (x / 30) ** 2) - .2; L.cajas('Puente', [(x + 16, 58, AZ(x), 1.25, 2.2, .18, 0, 0) for x in PX], (176, 60, 74)); L.cajas('Puente_baranda', [(x + 16, 58 + s_ * 2.1, AZ(x) + 1.0, .14, .14, 1.0) for x in PX[::2] for s_ in (-1, 1)] + [(x + 16, 58 + s_ * 2.1, AZ(x) + 2.0, 1.3, .14, .12) for x in PX for s_ in (-1, 1)] + [(x + 16, 58, AZ(x) / 2 - 1, .3, 1.8, AZ(x) / 2 + 1) for x in PX[4::6]], (150, 40, 60))
    br = mat_degrade('Bruma_alba', [(0, (214, 190, 220)), (.5, (248, 224, 232)), (1, (255, 250, 248))], 'n', -1, 1); BR = [(r * math.cos(t), r * math.sin(t), -2.6, G.uniform(9, 19)) for r, t in zip(G.uniform(74, 270, 90), G.uniform(0, 6.283, 90))]; OB = nubes(L, BR, br, 1)
    for o, (x, y, z, r) in zip(OB, BR):
        d = math.hypot(x, y); K = {0: (x, y, z), L.fin: (x + 5, y, z)}
        if f is not None: q = f + int(d / 16); u = 1 + 130 / d; K = {0: (x, y, z), q: (x + 2.5, y, z), min(L.fin, q + 8): (x * (1 + (u - 1) * .7), y * (1 + (u - 1) * .7), z), min(L.fin, q + 34): (x * u, y * u, z - 1)}
        clave(o, 'location', K, 'BEZIER')
    for k in range(4):                                               # pétalos que caen: cuatro mallas de muchos papelitos que bajan juntas
        V, F = [], []
        for _ in range(130):
            c = np.array((G.uniform(-26, 26), G.uniform(-16, 34), G.uniform(0, 40))); R_ = np.array(Quaternion(tuple(G.normal(size=3)), G.uniform(0, 6)).to_matrix()) * G.uniform(.10, .20); j = len(V); V += [tuple(c + R_ @ np.array(p)) for p in ((-1, -.55, 0), (0, -.8, .3), (1, 0, 0), (0, .8, .3), (-1, .55, 0))]; F.append(tuple(range(j, j + 5)))
        me = bpy.data.meshes.new('Petalos'); me.from_pydata(V, [], F); o = L.pon('Petalos', me, mat_color('Petalo_%d' % k, ((255, 176, 204), (255, 214, 226), (240, 140, 184), (255, 236, 240))[k]), False); v = np.array((-.05 - .02 * k, .0, -.075 - .012 * k)); K = {q: tuple(v * q + np.array((.7 * math.sin(q * .07 + k), .5 * math.sin(q * .05 + k), 0))) for q in range(0, L.fin + 1, 8)}
        if f is not None: K = {q: p for q, p in K.items() if q <= f}; b = np.array(K[max(K)]); K.update({q: tuple(b + np.array((0, 0, 26 * (1 - math.exp(-(q - f) / 5)))) + v * 1.4 * max(0, q - f - 14)) for q in range(f + 2, L.fin + 1, 3)}); clave(o, 'scale', {0: (1, 1, 1), f: (1, 1, 1), f + 12: (2.0, 2.0, 1.1), min(L.fin, f + 50): (1.5, 1.5, 1.2)}, 'BEZIER')
        clave(o, 'location', K, 'BEZIER')
    from alas import bandada; bandada(L, 7, [(-120 + 26 * abs(k - 3), 300 + k * 6, 96 + 13 * (k - 3) + G.uniform(-4, 4)) for k in range(7)], 13., 6, (.75, 0, .09), G)      # grullas que cruzan el sol
    if f is None: return
    lo = mat_degrade('Loto', [(0, (150, 40, 130)), (.18, (232, 76, 160)), (.45, (255, 140, 196)), (.72, (255, 214, 232)), (1, (255, 255, 255))], 'z', 0, 26, .25, .12)
    for capa, (m, la, an, z1, d0) in enumerate(((14, 62, 11., 14, 0), (12, 48, 9.5, 34, 3), (9, 34, 8., 56, 6))):    # flor gigante: tres vueltas de pétalos que nacen parados y se abren
        V, F = hoja_curva(la, an, .55)
        for k in range(m):
            me = bpy.data.meshes.new('Petalo_gigante'); me.from_pydata(V, [], F); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Petalo_gigante', me, lo, False); o['propio'] = 1.; t = k * 6.2832 / m + capa * .22; o.rotation_mode = 'XYZ'; g = f + d0 + (k % 3); fi = min(L.fin, f + 60); e = lambda deg: (0, -math.radians(deg), t); rr = 11 - capa * .4; o.location = (rr * math.cos(t), rr * math.sin(t), -1.2)
            clave(o, 'hide_render', {0: True, g: False, fi: True}); clave(o, 'rotation_euler', {g: e(88), g + 4: e(z1 + 30), g + 10: e(z1 - 5), g + 22: e(z1), fi: e(z1 - 8)}, 'BEZIER'); clave(o, 'scale', {g: (.08, .08, .08), g + 4: (.85, .8, 1.1), g + 9: (1.08, 1.08, 1.), g + 20: (1, 1, 1), fi - 10: (1.02, 1.02, 1), fi: (1.1, .05, 1)}, 'BEZIER')


def roca(medidas, G, irr=.10, corte=2):                                # bloque de piedra tallada: caja con las caras partidas y los vértices corridos (devuelve V, F)
    b = bmesh.new(); bmesh.ops.create_cube(b, size=2.); bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=corte, use_grid_fill=True); m = np.array(medidas, float); V = []
    for v in b.verts: q = np.array(v.co); r = np.abs(q).max() / max(1e-6, np.linalg.norm(q)); q = q * (.80 + .20 * r) * (1 + G.normal(0, irr * .5, 3)); V.append(tuple(q * m))
    b.verts.ensure_lookup_table(); F = [tuple(v.index for v in f.verts) for f in b.faces]; b.free(); return V, F


def mesa(L, x, y, r, h, G, cols):                                    # meseta de cañón: capas de roca con el borde comido, cada una de un color
    n = 22; an = np.arange(n) * 2 * math.pi / n; q = 1 + .16 * np.sin(an * 2 + G.uniform(0, 6)) + .09 * np.sin(an * 5 + G.uniform(0, 6)) + G.normal(0, .035, n); V, F, M = [], [], []; z = -3.; k = 0; an_ = r * 1.35
    while z < h:
        d = min(h - z, h * G.uniform(.07, .16)) + 1e-3; sale = G.uniform(.93, 1.05); t = max(0., z / h); an_ = r * (1.30 - .30 * min(1., t * 2.2)) * sale; w = q * (1 + G.normal(0, .02, n)); j = len(V)
        V += [(an_ * a * math.cos(u), an_ * a * math.sin(u), z) for a, u in zip(w, an)] + [(an_ * .97 * a * math.cos(u), an_ * .97 * a * math.sin(u), z + d) for a, u in zip(w, an)]; F += [(j + i, j + (i + 1) % n, j + n + (i + 1) % n, j + n + i) for i in range(n)] + [tuple(j + n + i for i in range(n)), tuple(j + n - 1 - i for i in range(n))]; M += [k % len(cols)] * (n + 2); z += d; k += 1
    me = bpy.data.meshes.new('Mesa'); me.from_pydata(V, [], F); o = L.pon('Mesa', me, L.mat(cols[0])); [me.materials.append(L.mat(c)) for c in cols[1:]]; me.polygons.foreach_set('material_index', M); o.location = (x, y, 0); return o


def mano_piedra(L, c, s, lado, f, rot):
    """Mano colosal de roca que sale del suelo en f y se abre como si fuera a agarrar. c = muñeca en el piso; s = tamaño (la palma mide 2 s); lado −1 izquierda, 1 derecha; rot = hacia dónde mira la palma (grados)."""
    G = np.random.default_rng(90 + lado); a = math.radians(rot); N_ = np.array((math.cos(a), math.sin(a), 0)); Z = np.array((0, 0, 1.)); W = np.cross(Z, N_) * lado; base = np.stack([W, N_, Z], 1); luz = mat_cascara_(6); pi = [L.mat(q) for q in ((206, 116, 82), (184, 94, 74), (226, 142, 96))]
    DE = [(-.80, (1.02, .74, .58), .205, -13), (-.27, (1.18, .84, .62), .22, -4), (.27, (1.10, .80, .60), .215, 5), (.80, (.84, .60, .48), .185, 15)]
    def pose(g, f_):                                                # g = apertura 0 (puño) … 1 (abierta): matriz de cada piedra en el mundo
        O = [(np.eye(3), np.array((0, 0, 1.16)), (1.04, .46, 1.16)), (np.eye(3), np.array((0, -.02, -1.9)), (.80, .56, 2.1))]
        for k, (x, la, w, ab) in enumerate(DE):
            c1 = math.radians(78 * (1 - g) + (7 + 2 * k) * g + 3 * math.sin(f_ * .09 + k)); y_ = math.radians(ab * g); R = np.array([[math.cos(y_), 0, math.sin(y_)], [0, 1, 0], [-math.sin(y_), 0, math.cos(y_)]]); q = np.array((x, 0, 2.30))
            for j, l in enumerate(la): t = c1 * (1., 1.12, .9)[j]; R = R @ np.array([[1, 0, 0], [0, math.cos(t), math.sin(t)], [0, -math.sin(t), math.cos(t)]]); O.append((R, q + R @ np.array((0, 0, l / 2)), (w * (1 - .08 * j), w * (1.05 - .08 * j), l / 2 * .94))); q = q + R @ np.array((0, 0, l))
        t0 = math.radians(20 * (1 - g) + 52 * g); R = np.array([[math.cos(t0), 0, -math.sin(t0)], [0, 1, 0], [math.sin(t0), 0, math.cos(t0)]]); q = np.array((-1.0, .10, .75))
        for j, l in enumerate((.95, .75)): t = math.radians((62, 48)[j] * (1 - g) + (20, 16)[j] * g); R = R @ np.array([[1, 0, 0], [0, math.cos(t), math.sin(t)], [0, -math.sin(t), math.cos(t)]]); O.append((R, q + R @ np.array((0, 0, l / 2)), (.27 - .03 * j, .29 - .03 * j, l / 2 * .95))); q = q + R @ np.array((0, 0, l))
        return O
    FR = [0, f] + list(range(f + 1, L.fin + 1)); ap = {0: 0., f: 0., f + 12: .12, f + 20: 1.12, f + 26: .96, f + 34: 1., L.fin: .86}; su = {0: -7.6, f: -7.6, f + 10: -.6, f + 14: .5, f + 20: .10, L.fin: 0.}; g = lambda K, q: float(np.interp(q, sorted(K), [K[z] for z in sorted(K)])); n = len(pose(0, 0)); B = Matrix(base.tolist())
    for i in range(n):
        md = pose(0, 0)[i][2]; V, F = roca(md, G, .13 if i < 2 else .11, 3 if i < 2 else 2); me = bpy.data.meshes.new('Mano'); me.from_pydata(V, [], F); o = L.pon('Mano_piedra', me, pi[int(G.integers(3))]); u = None; me.materials.append(luz); PG = [o]
        if i > 1: V2, F2 = roca((md[0] * .74, md[1] * .74, md[2] * 1.16), G, .02, 1); m2 = bpy.data.meshes.new('Mano_luz'); m2.from_pydata(V2, [], F2); PG.append(L.pon('Mano_luz', m2, luz, False))
        Lc, Q, S = {}, {}, {}
        for q_ in FR: R, C, _ = pose(g(ap, q_), q_)[i]; T = base @ R; T = T if np.linalg.det(T) > 0 else T @ np.diag((-1., 1, 1)); z = Matrix(T.tolist()).to_quaternion(); z = -z if u and z.dot(u) < 0 else z; u = z; Q[q_] = tuple(z); Lc[q_] = tuple(np.array(c, float) + base @ (C + np.array((0, 0, g(su, q_)))) * s)
        for o in PG: o['propio'] = 1.; o.rotation_mode = 'QUATERNION'; o.scale = (s,) * 3; clave(o, 'location', Lc, LIN); clave(o, 'rotation_quaternion', Q, LIN); clave(o, 'hide_render', {0: True, f: False})


def mat_cascara_(pal):                                               # luz pareja del color del aura (grietas y junturas encendidas)
    nm = f'Brasa_{pal}'; m = bpy.data.materials.get(nm)
    if m: return m
    m = bpy.data.materials.new(nm); n = N(m); r = n('TexNoise', n('TexCoord').outputs[3], None, 3., 2., .5).outputs[0]; n.sale(n('Emission', n.rampa(n.m('ADD', .30, n.m('MULTIPLY', r, .75)), PAL[pal]), 1.3).outputs[0]); m.cycles.emission_sampling = 'NONE'; return m


def canon(L, op):
    """Cañón al atardecer con un cuadrilátero de piedra. salta f: se parte la losa; rompe f: la onda levanta el suelo en anillos, las mesetas se acuestan para afuera, las nubes se abren y salen dos manos de roca."""
    import ulti_fx; ulti_fx.ROCA[0] = lin((206, 122, 88)); ulti_fx.BRASA[0] = 6; G = L.G; f = int(op[op.index('rompe') + 1]) if 'rompe' in op else None; fs = int(op[op.index('salta') + 1]) if 'salta' in op else None; al = [int(v) for v in op[op.index('altura') + 1].split('-')] if 'altura' in op else (0, 0); L.sin_piso = True
    for q in ('OCASO', 'DIA'): L.cielo([(255, 190, 112), (244, 122, 108), (142, 74, 142), (54, 40, 108)], q)      # el violeta del aura también está en el cielo
    L.cielo([(196, 110, 190), (74, 42, 128), (22, 14, 58), (6, 5, 22)], 'NOCHE'); CO = [(206, 112, 76), (178, 84, 72), (232, 150, 98), (150, 66, 74), (216, 126, 84)]; LU = [(232, 152, 104), (214, 128, 90), (196, 110, 84)]
    L.pon('Arena', plano('Arena', -1400, 1400, -1400, 1400, -.62), L.mat((222, 138, 96)), False); disco(L, 'Sol_canon', (-46, 620, 62), 66, mat_color('Sol_canon', (255, 236, 184))); disco(L, 'Sol_canon_halo', (-46, 628, 62), 104, mat_color('Sol_canon_halo', (255, 190, 120), .28))
    for k, (y, h, c) in enumerate(((590, 104, (214, 116, 124)), (520, 66, (176, 86, 116)), (460, 38, (128, 60, 98)))): m = mat_color(f'Cerro_canon_{k}', c); sierra(L, f'Cerro_{k}', -1300, 1300, y, h, m, 20 + k); sierra(L, f'Cerro_t{k}', -1300, 1300, -y, h, m, 30 + k); sierra(L, f'Cerro_d{k}', -1300, 1300, y + 160, h, m, 40 + k, eje='y'); sierra(L, f'Cerro_i{k}', -1300, 1300, -y - 160, h, m, 44 + k, eje='y')
    # el cuadrilátero
    los = [(i * 3.05, j * 3.05, -.31 + G.uniform(-.02, .02), 1.49, 1.49, .30) for i in range(-3, 4) for j in range(-3, 4)]; O = [L.cajas('Losa_ring', los[k::3], c) for k, c in enumerate(((214, 176, 150), (202, 160, 138), (190, 148, 132)))]
    O += [L.cajas('Base_ring', [(0, 0, -.62, 11.2, 11.2, .30)], (150, 84, 80)), L.cajas('Guarda_ring', [(0, s_ * 10.95, -.18, 11.2, .26, .20) for s_ in (-1, 1)] + [(s_ * 10.95, 0, -.18, .26, 11.2, .20) for s_ in (-1, 1)], (104, 58, 116))]
    PO = [(a * 10.4, b * 10.4) for a in (-1, 1) for b in (-1, 1)]; O += [L.cil('Poste', [q for x, y in PO for q in ((x, y, -.1, 5.4, .62, .52),)], (150, 72, 74), 8), L.cil('Poste_aro', [q for x, y in PO for z in (1.4, 2.8, 4.2) for q in ((x, y, z - .22, z + .22, .74, .74),)] + [(x, y, 5.4, 5.9, .74, .5) for x, y in PO], (232, 176, 96), 8)]
    so = [(0, 10.4, z, 10.2, .09, .09, 0, 0) for z in (1.4, 2.8, 4.2)] + [(s_ * 10.4, 0, z, .09, 10.2, .09, 0, 0) for z in (1.4, 2.8, 4.2) for s_ in (-1, 1)]; O.append(L.cajas('Sogas', so, (168, 96, 214)))
    if f is not None:
        for o in O: o['propio'] = 1.; clave(o, 'hide_render', {0: False, f + 1: True})
        for x, y, z, a, b, h in los:
            r = math.hypot(x, y); t = math.atan2(y - 2, x + 1e-3); o = L.cajas('Losa_suelta', [(0, 0, 0, a * G.uniform(.6, .98), b * G.uniform(.6, .98), .34)], ((214, 176, 150), (202, 160, 138), (190, 148, 132))[int(G.integers(3))]); o['propio'] = 1.; clave(o, 'hide_render', {0: True, f: False, **({f + 2: True} if -2.75 < t < -.4 else {})}); v = G.uniform(8, 26); v = v * (.25 if -2.5 < t < -.6 else 1); L.vuela(o, f, (x, y, .2), (v * math.cos(t), v * math.sin(t), G.uniform(22, 54) * (.3 if -2.5 < t < -.6 else 1)), G.normal(size=3) * .16, 34, .1, 80)
    # mesetas, arco, cactus y piedras
    lib = lambda x, y, r: math.hypot(x, y) > 62 + r and not (abs(x + 46 * y / 620) < 34 + r * .5 and y > 0); ME = []
    for _ in range(400):
        if len(ME) >= 30: break
        d, t = G.uniform(80, 390), G.uniform(0, 6.283); x, y, r = d * math.cos(t), d * math.sin(t), G.uniform(12, 30)
        if lib(x, y, r) and all(math.hypot(x - a, y - b) > r + c + 8 for a, b, c, _ in ME): ME.append((x, y, r, G.uniform(26, 78) * (1.25 if d > 200 else .85)))
    for x, y, r, h in ME:
        o = mesa(L, x, y, r, h, G, CO); d = math.hypot(x, y)
        if f is not None: g = f + 1 + int(d / 15); a = math.atan2(y, x); k = G.uniform(.14, .34) * (1 - d / 700); ej = Vector((-math.sin(a), math.cos(a), 0)); o.rotation_mode = 'QUATERNION'; q = lambda v: tuple(Quaternion(ej, v)); clave(o, 'rotation_quaternion', {z: v for z, v in {0: q(0), g: q(0), g + 3: q(-.04), g + 14: q(k * .9), g + 22: q(k * 1.08), g + 30: q(k)}.items() if z <= L.fin}, 'BEZIER'); clave(o, 'location', {z: v for z, v in {0: (x, y, 0), g: (x, y, 0), g + 5: (x * 1.01, y * 1.01, 9 * (1 - d / 480)), g + 14: (x * 1.03, y * 1.03, -r * k * .3), min(L.fin, g + 40): (x * 1.03, y * 1.03, -r * k * .3)}.items() if z <= L.fin}, 'BEZIER')
        if f is not None and d < 260: L.E.polvo(min(L.fin, f + 2 + int(d / 15)), (x * .86, y * .86, 1), r * .55, 2, 40, .7)
    ar = []; [ar.append((150 + 34 * math.cos(t), 190, 34 * math.sin(t) * 1.35 + 3, 7.5 + 3 * abs(math.cos(t)), 8, 5.2, 0, 0)) for t in np.linspace(0, math.pi, 13)]; L.cajas('Arco', ar[::2], CO[0]); L.cajas('Arco_b', ar[1::2], CO[1])
    CA = [(d * math.cos(t), d * math.sin(t), G.uniform(5, 9)) for d, t in zip(G.uniform(26, 110, 34), G.uniform(0, 6.283, 34))]; CA = [q for q in CA if not (q[1] < 0 and abs(q[0]) < 20)]; ve, hu = (92, 116, 92), []
    L.cil('Cactus', [q for x, y, h in CA for q in ((x, y, -.7, h, .62, .55), (x, y, h, h + .5, .55, .18), (x - 1.7, y, h * .52, h * .82, .40, .36), (x + 1.7, y, h * .38, h * .70, .40, .36))], ve, 9); L.cajas('Cactus_brazo', [q for x, y, h in CA for q in ((x - .95, y, h * .52, .95, .34, .34), (x + .95, y, h * .38, .95, .34, .34))], ve)
    PI = [(d * math.cos(t), d * math.sin(t), -.4, *G.uniform(.4, 2.2, 3), G.uniform(0, 90), G.uniform(-20, 20)) for d, t in zip(G.uniform(17, 130, 120), G.uniform(0, 6.283, 120))]; [L.cajas('Piedras', PI[k::3], CO[k]) for k in range(3)]
    # nubes a z 235 con un claro en el medio, y otras que pasan volando cuando se cae
    nu = mat_degrade('Nube_canon', [(0, (120, 62, 136)), (.4, (226, 116, 134)), (.72, (255, 184, 140)), (1, (255, 226, 190))], 'n', -1, 1); NU = [(r * math.cos(t), r * math.sin(t), 235 + G.uniform(-12, 14), G.uniform(20, 44)) for r, t in zip(np.sqrt(G.uniform(46 ** 2, 620 ** 2, 120)), G.uniform(0, 6.283, 120))]
    if fs is not None:                                               # el claro lo abren ellos al pasar
        CE = [(G.uniform(8, 40) * math.cos(t), G.uniform(8, 40) * math.sin(t), 235 + G.uniform(-5, 6), G.uniform(13, 21)) for t in np.arange(14) * 6.283 / 14]; g = fs + 9
        for o, (x, y, z, r) in zip(nubes(L, CE, nu, 2), CE): d = math.hypot(x, y); u = 1 + 62 / d; o['propio'] = 1.; clave(o, 'location', {0: (x, y, z), g - 1: (x, y, z), g + 2: (x * (1 + (u - 1) * .6), y * (1 + (u - 1) * .6), z + 15), g + 8: (x * u, y * u, z + 8), g + 30: (x * u * 1.05, y * u * 1.05, z)}, 'BEZIER'); clave(o, 'scale', {g - 1: (1, 1, 1), g + 3: (1.25, 1.25, 1.5), g + 12: (1, 1, 1)}, 'BEZIER'); clave(o, 'hide_render', {0: False, (f or L.fin) + 6: True})
    for o, (x, y, z, r) in zip(nubes(L, NU, nu, 2), NU):
        if f is None: continue
        d = math.hypot(x, y); g = f + 1 + int(d / 22); u = 1 + 210 / d; clave(o, 'location', {q: v for q, v in {0: (x, y, z), g: (x, y, z), g + 8: (x * (1 + (u - 1) * .7), y * (1 + (u - 1) * .7), z + 6), g + 30: (x * u, y * u, z + 9)}.items() if q <= L.fin}, 'BEZIER')
    if al[1]:
        a, c, z0 = al[0], al[1], 560
        n0 = len(L.O); estrellas(L, 900, 1500, True, (224, 208, 255)); pl = mat_degrade('Planeta', [(0, (70, 34, 120)), (.5, (150, 88, 196)), (.8, (240, 170, 214)), (1, (255, 236, 226))], 'n', -1, 1, .3, .012); me = bpy.data.meshes.new('Planeta'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=5, radius=150); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = L.pon('Planeta', me, pl, False); o.location = (170, 900, 690); o.rotation_euler = (.9, .5, 0)
        an = L.cil('Planeta_anillo', [(0, 0, -.4, .4, 270, 270)], (255, 206, 222), 80, True, .30); an.location = (170, 900, 690); an.rotation_euler = (1.25, .32, 0); V = [(r * math.cos(t), r * math.sin(t), 0) for r in (196, 276) for t in np.arange(90) * 6.2832 / 90]; an.data.clear_geometry(); an.data.from_pydata(V, [], [(i, (i + 1) % 90, 90 + (i + 1) % 90, 90 + i) for i in range(90)])
        for o in L.O[n0:]: o['propio'] = 1.; clave(o, 'hide_render', {0: True, a: False, c + 1: True})
        for k in range(46):                                         # caída trucada: ellos giran en el lugar y las nubes suben
            t, d = G.uniform(0, 6.283), G.uniform(26, 130); o = nubes(L, [(0, 0, 0, G.uniform(8, 20))], nu, 1)[0]; g = al[2] + G.uniform(-1, c - al[2]); o['propio'] = 1.; P = (d * math.cos(t), abs(d * math.sin(t)) * .9 + 14, z0); clave(o, 'location', {int(g) - 3: (P[0], P[1], z0 - 190), int(g) + 4: (P[0], P[1], z0 + 210)}, LIN); clave(o, 'hide_render', {0: True, al[2]: False, c + 1: True}); clave(o, 'scale', {0: (.8, .8, 3.4)})
    if f is None: return
    for k, r in enumerate((13, 18, 25, 34, 45, 60, 79, 103)):   # el suelo se levanta en anillos, como una ola de piedra
        n = 15 + k; g = f + 1 + int(r / 10); e = r * .20
        for j in range(n):
            t = (j + .5 * (k % 2)) / n * 6.283 + G.uniform(-.05, .05); fre = -2.7 < math.atan2(math.sin(t), math.cos(t)) < -.45
            if fre and r < 60: G.uniform(0, 1, 4); continue          # el lado de la cámara queda libre
            V, F = roca((e * G.uniform(.6, .9), e * G.uniform(.9, 1.15), e * .26), G, .10, 1); me = bpy.data.meshes.new('Ola'); me.from_pydata(V, [], F); o = L.pon('Ola_piedra', me, L.mat(LU[int(G.integers(3))])); o['propio'] = 1.; o.rotation_mode = 'QUATERNION'; az = Quaternion((0, 0, 1), t); q = lambda v: tuple(az @ Quaternion((0, 1, 0), -math.radians(v))); T = G.uniform(34, 58) * (.4 if fre else 1.); x, y = r * math.cos(t), r * math.sin(t); h = e * math.sin(math.radians(T)) * .62
            K = {g: (x, y, -e * .5), g + 3: (x * 1.03, y * 1.03, h + e * .75), g + 7: (x * 1.06, y * 1.06, h * .8), g + 10: (x * 1.06, y * 1.06, h)}; Q = {g: q(4), g + 3: q(T * .8), g + 7: q(T * 1.12), g + 10: q(T)}; clave(o, 'hide_render', {0: True, g: False}); clave(o, 'location', {z: v for z, v in K.items() if z <= L.fin}, 'BEZIER'); clave(o, 'rotation_quaternion', {z: v for z, v in Q.items() if z <= L.fin}, 'BEZIER')
    L.E.suelo('grieta', {f: (24, 1.), f + 5: (110, 1.), f + 14: (250, 1.), L.fin: (256, .9)}, (0, 0), -.55, 6, 1.2); [mano_piedra(L, (s_ * 46, 70, -4), 16., s_, f + 9 + (4 if s_ > 0 else 0), -90 - s_ * 38) for s_ in (-1, 1)]


def farol(V, F, M, x, y, z, r, g=0):                                 # farol de papel: panza de ocho gajos, tapas y borla (agrega a las listas; materiales 0 papel, 1 tapa)
    n = 10
    for m, L_ in ((0, [(-.95, .55), (-.6, .92), (0, 1.06), (.6, .92), (.95, .55)]), (1, [(.93, .58), (1.12, .58)]), (1, [(-1.12, .58), (-.93, .58)]), (1, [(-1.95, .10), (-1.12, .06)])):
        k = len(V); V += [(x + r * q * math.cos(a), y + r * q * math.sin(a), z + r * h) for h, q in L_ for a in np.arange(n) * 6.2832 / n]; c = len(L_); f = [(k + i * n + j, k + i * n + (j + 1) % n, k + (i + 1) * n + (j + 1) % n, k + (i + 1) * n + j) for i in range(c - 1) for j in range(n)] + [tuple(k + j for j in range(n))[::-1], tuple(k + (c - 1) * n + j for j in range(n))]; F += f; M += [m] * len(f)


def faroles(L, op):
    """Calle de pueblo de noche con faroles de papel y luna enorme al fondo. suelta f: los faroles se cortan y suben al cielo, desde toda la calle y desde los techos; vuelan tejas y losas por donde pasa el golpe."""
    import ulti_fx; ulti_fx.ROCA[0] = lin((92, 112, 122)); ulti_fx.BRASA[0] = 6
    G = L.G; f = int(op[op.index('suelta') + 1]) if 'suelta' in op else None; L.sin_piso = True; MA, MO, TE, PA = (92, 58, 52), (62, 40, 44), (34, 62, 74), (206, 190, 164)
    for q in ('NOCHE', 'VIOLETA', 'OCASO'): L.cielo([(58, 150, 128), (24, 84, 98), (12, 40, 70), (6, 16, 38)], q)
    estrellas(L, 700, 900, True, (206, 255, 232)); disco(L, 'Luna_jade', (0, 640, 128), 92, mat_color('Luna_jade', (232, 255, 240))); disco(L, 'Luna_jade_halo', (0, 648, 128), 134, mat_color('Luna_jade_halo', (110, 230, 184), .22)); [disco(L, 'Luna_mar', (x, 636, z), r, mat_color('Luna_mar', (196, 236, 214))) for x, z, r in ((-34, 150, 20), (26, 112, 28), (-8, 92, 13), (40, 164, 11), (-52, 104, 9))]
    for k, (y, h, c) in enumerate(((600, 96, (36, 98, 100)), (520, 64, (24, 70, 82)), (450, 40, (16, 48, 64)))): m = mat_color(f'Cerro_jade_{k}', c); sierra(L, f'Cerro_{k}', -1300, 1300, y, h, m, 60 + k); sierra(L, f'Cerro_t{k}', -1300, 1300, -y, h, m, 70 + k); sierra(L, f'Cerro_d{k}', -1300, 1300, y + 160, h, m, 80 + k, eje='y'); sierra(L, f'Cerro_i{k}', -1300, 1300, -y - 160, h, m, 84 + k, eje='y')
    L.pon('Valle', plano('Valle', -1400, 1400, -1400, 1400, -.8), L.mat((44, 72, 78)), False)
    # calle de losas con charcos
    LO = {0: [], 1: [], 2: []}
    for j in range(-34, 74):
        for i in range(-4, 5): LO[int(G.integers(3))].append((i * 2.5 + (j % 2) * 1.25, j * 1.55, -.20 + G.uniform(-.02, .02), 1.21, .74, .20))
    [L.cajas('Losa_calle', LO[k], c) for k, c in enumerate(((112, 128, 138), (98, 114, 126), (124, 138, 144)))]; L.espejo('Charcos', [(-4.6, 2.2, 1.9, .9), (4.4, -1.6, 1.6, .8), (2.0, 7.5, 2.2, 1.0), (-2.4, 15, 2.6, 1.2), (3.6, 24, 2.4, 1.1), (-5.4, -5.6, 1.5, .8), (0, 38, 3, 1.4)], (16, 40, 46), .42)
    # casas a los dos lados: planta baja con puertas de papel, piso de arriba más angosto, techo con aleros levantados
    PO, VE, TJ, OS, BA = [], [], [], [], []; Y = [-44, -32, -20, -8, 4, 16, 28, 40, 52, 64, 76]
    for s_ in (-1, 1):
        for y in Y:
            w = G.uniform(4.9, 5.6); h1, h2 = G.uniform(4.6, 5.4), G.uniform(3.8, 5.0); x0 = 12.2 + G.uniform(-.3, .5); X = lambda d: s_ * (x0 + d)
            PO += [(X(4), y, h1 / 2, 4, w, h1 / 2), (X(4.8), y, h1 + .6 + h2 / 2, 3.6, w * .88, h2 / 2)]; OS += [(X(-.10), y + a * w, h1 / 2, .22, .24, h1 / 2) for a in (-1, -.34, .34, 1)] + [(X(-.10), y, h1 - .3, .22, w, .26), (X(-.10), y, .35, .22, w, .35)] + [(X(1.1), y + a * w * .86, h1 + .6 + h2 / 2, .16, .20, h2 / 2) for a in (-1, 0, 1)]
            for a in (-.67, 0, .67): VE.append((X(-.04), y + a * w, h1 * .50, .06, w * .27, h1 * .34)); OS += [(X(-.12), y + a * w + b * w * .13, h1 * .50, .05, .05, h1 * .34) for b in (-1, 0, 1)] + [(X(-.12), y + a * w, h1 * .50 + b * h1 * .16, .05, w * .27, .05) for b in (-1, 0, 1)]
            if G.random() < .8: VE += [(X(1.16), y + a * w * .43, h1 + .6 + h2 * .52, .06, w * .30, h2 * .30) for a in (-1, 1)]; OS += [(X(1.08), y + a * w * .43 + b * w * .15, h1 + .6 + h2 * .52, .05, .05, h2 * .30) for a in (-1, 1) for b in (-1, 0, 1)]
            z2 = h1 + .6 + h2
            for zz, d0, an, W_ in ((h1 + .35, .2, 2.0, w + .8), (z2 + .55, 2.6, 3.3, w + .6), (z2 + 2.0, 4.8, 1.7, w)): TJ += [(X(d0 + k * an * .62 - an * .9), y, zz + k * .46 - .30 + (.24 if k == 0 else 0), an * .40, W_ - k * .10, .16) for k in range(4)] + [(X(d0 - an * .9 + .1), y + a * W_, zz + .16, an * .42, .34, .16) for a in (-1, 1)]
            if G.random() < .6: BA.append((X(-1.0), y + G.uniform(-2, 2), h1 * .62, .06, .72, 1.7))
    L.cajas('Casas', PO, MA); L.cajas('Casas_madera', OS, MO); L.cajas('Casas_papel', VE, (255, 196, 116), True); L.cajas('Tejados', TJ, TE); L.cajas('Estandarte', BA, (30, 132, 96)); L.cajas('Estandarte_franja', [(x, y, z + 1.2, .08, .74, .16) for x, y, z, *_ in BA] + [(x, y, z - 1.2, .08, .74, .16) for x, y, z, *_ in BA], (226, 214, 150)); L.cil('Barriles', [(s_ * (10.7 + a), y, 0, 1.5, .62, .62) for s_, y in ((-1, -3), (1, 9.5), (-1, 21), (1, -14)) for a in (0, -.2)][::2] + [(s_ * 10.9, y + 1.35, 0, 1.3, .55, .55) for s_, y in ((-1, -3), (1, 9.5), (1, -14))], (128, 82, 60), 12)
    portal(L, 0, 96, 13, 34, (30, 128, 98)); L.cajas('Escalones', [(0, 90 + 2.4 * k, .25 + .5 * k, 15, 9 - 1.2 * k, .25) for k in range(5)], (106, 122, 132))
    for x, y, e in ((-46, 190, 1.), (58, 240, 1.25)):                # pagodas
        L.cajas('Pagoda', [(x, y, 6 * e + 11 * e * k, (9 - 1.3 * k) * e, (9 - 1.3 * k) * e, 5.5 * e) for k in range(5)], (92, 48, 50)); L.cajas('Pagoda_techo', [(x, y, 12.2 * e + 11 * e * k, (13 - 1.5 * k) * e, (13 - 1.5 * k) * e, .7 * e) for k in range(5)] + [(x, y, 13.4 * e + 11 * e * k, (10.6 - 1.5 * k) * e, (10.6 - 1.5 * k) * e, .6 * e) for k in range(5)] + [(x, y, 62 * e, .5 * e, .5 * e, 7 * e)], TE); L.cajas('Pagoda_luz', [(x + a * (7 - 1.0 * k) * e * .5, y - (9.06 - 1.3 * k) * e, 6 * e + 11 * e * k, 1.4 * e, .1, 2.4 * e) for k in range(5) for a in (-1, 1)], (255, 206, 130), True)
    PU = [(x + G.uniform(-3, 3), y + G.uniform(-3, 3), G.uniform(4, 8)) for x in range(-300, 301, 19) for y in range(-150, 400, 21) if abs(x) > 27 and math.hypot(x + 46, y - 190) > 26 and math.hypot(x - 58, y - 240) > 32 and G.random() < .72]
    L.cajas('Pueblo', [(x, y, h / 2, 6.4, 5.6, h / 2 + .6) for x, y, h in PU], (74, 52, 56)); L.cajas('Pueblo_techo', [(x, y, h + .5 + k * .9, 8.2 - k * 2.0, 7.2 - k * 1.3, .5) for x, y, h in PU for k in range(4)], TE); L.cajas('Pueblo_luz', [(x + a * 3, y - 5.7, h * .5, 1.5, .1, h * .24) for x, y, h in PU for a in (-1, 1) if G.random() < .7] + [(x - math.copysign(6.5, x), y + a * 2.6, h * .5, .1, 1.3, h * .24) for x, y, h in PU for a in (-1, 1) if G.random() < .6], (255, 190, 108), True)
    # faroles colgados: cinco por soga, y postes con luz de verdad
    pap = [mat_degrade(f'Papel_{k}', [(0, c0), (.5, c1), (1, c0)], 'z', -1.1, 1.1) for k, (c0, c1) in enumerate((((255, 120, 50), (255, 214, 140)), ((60, 196, 140), (206, 255, 224))))]; tap = L.mat((52, 40, 44)); SO, FA = [], []
    for j, y in enumerate((-26, -14, -5.5, 5.5, 13, 21, 30, 40, 51, 63, 76)):
        z0 = 12.6 + .5 * (j % 2); X_ = np.linspace(-13, 13, 27); zc = lambda x: z0 - 3.0 * (1 - (x / 13) ** 2); SO += [(x, y, zc(x), .05, .54, .05, 90, -math.degrees(math.atan(6. * x / 169))) for x in X_]; FA += [(x, y, zc(x) - 1.35, G.uniform(.62, .80), int((j + k) % 4 == 1)) for k, x in enumerate((-10.4, -5.4, 0, 5.4, 10.4))]
    L.cajas('Sogas', SO, (40, 34, 40)); fl = []
    for x, y, z, r, c in FA: V, F, M = [], [], []; farol(V, F, M, 0, 0, 0, 1.); me = bpy.data.meshes.new('Farol'); me.from_pydata(V, [], F); o = L.pon('Farol', me, pap[c], False); me.materials.append(tap); me.polygons.foreach_set('material_index', M); o.location = (x, y, z); o.scale = (r,) * 3; fl.append((o, x, y, z, r))
    for o, x, y, z, r in fl:
        w, p = G.uniform(.10, .16), G.uniform(0, 6.28); gf = (f + 1 + int(abs(y) * .16)) if f is not None else L.fin; clave(o, 'rotation_euler', {q: (.10 * math.sin(q * w + p), .07 * math.sin(q * w * .8 + p), 0) for q in range(0, gf, 5)} | {gf: (.5, .1, 0), min(L.fin, gf + 8): (-.3, .2, .4), L.fin: (.1, -.1, 1.)} if f is not None else {q: (.10 * math.sin(q * w + p), 0, 0) for q in range(0, L.fin, 5)}, 'BEZIER')
        if f is not None: v = G.uniform(.10, .22); clave(o, 'location', {0: (x, y, z), gf: (x, y, z), **{q: (x + G.uniform(-.5, .5) + (q - gf) * .02 * math.copysign(1, x), y + G.uniform(-.5, .5) + .04 * (q - gf), z + 5 * (1 - math.exp(-(q - gf) / 6)) + v * (q - gf)) for q in range(gf + 6, L.fin + 12, 12)}}, 'BEZIER')
    if f is not None:                                                # y cientos más que suben desde todo el pueblo, en mallas de a muchos
        for k in range(14):
            V, F, M = [], [], []; [farol(V, F, M, G.uniform(-230, 230), G.uniform(-60, 330), G.uniform(-46, 10), G.uniform(.9, 1.7)) for _ in range(34)]; me = bpy.data.meshes.new('Faroles_cielo'); me.from_pydata(V, [], F); o = L.pon('Faroles_cielo', me, mat_color(f'Papel_lejos_{int(k % 4 == 3)}', ((255, 168, 84), (150, 255, 200))[int(k % 4 == 3)]), False); me.materials.append(tap); me.polygons.foreach_set('material_index', M); o['propio'] = 1.; g = f + 3 + k; v = G.uniform(.55, .95); p = G.uniform(0, 6.28); clave(o, 'hide_render', {0: True, g: False}); clave(o, 'location', {q: (3 * math.sin(q * .03 + p), 2 * math.sin(q * .025 + p), 34 * (1 - math.exp(-(q - g) / 14)) + v * (q - g)) for q in range(g, L.fin + 8, 8)}, 'BEZIER')
        for k in range(60):                                          # tejas y losas que levanta el golpe calle abajo
            y = G.uniform(3, 84); s_ = G.choice((-1, 1)); te = G.random() < .5; o = L.cajas('Teja', [(0, 0, 0, *((.7, .5, .12) if te else (1.0, .7, .2)))], TE if te else (112, 128, 138)); L.vuela(o, f + 1 + int(y / 9), (s_ * 12 if te else G.uniform(-4, 4), y, 7 if te else .1), (s_ * G.uniform(-6, 12), G.uniform(4, 26), G.uniform(14, 40)), G.normal(size=3) * .2, 34, .12, 70)
    for x, y in ((-7.6, 3.4), (7.6, 3.4), (-7.6, 27), (7.6, 27), (-7.6, -19), (7.6, -19)):
        L.cil('Poste', [(x, y, 0, 5.4, .16, .14), (x, y, 0, .5, .42, .34)], MO, 8); L.cajas('Poste_techo', [(x, y, 7.3, .95, .95, .14), (x, y, 7.55, .55, .55, .14)], TE); L.cajas('Poste_luz', [(x, y, 6.35, .55, .55, .85)], (255, 206, 130), True); L.punto((x * .93, y, 6.4), 620 if y == 3.4 else 420, (255, 178, 96), .5)
    L.foco((-6, -12, 17), (0, 0, 2.6), 2600, (170, 255, 214), 58, .8); L.foco((9, -9, 12), (0, 0, 3), 1500, (255, 196, 130), 62, .8); L.foco((0, 34, 24), (0, 0, 3), 5200, (150, 255, 206), 40, .7)


def rama(P, r, n=7):                                                 # tronco o rama torcida por una línea de puntos (la sección siempre queda perpendicular)
    P = np.array(P, float); T = np.gradient(P, axis=0); V, F = [], []
    for p, t, q in zip(P, T, r):
        t = t / (np.linalg.norm(t) + 1e-9); u = np.cross(t, (.31, .17, .02) if abs(t[2]) > .8 else (0, 0, 1.)); u /= np.linalg.norm(u); w = np.cross(t, u); V += [tuple(p + (u * math.cos(a) + w * math.sin(a)) * q) for a in np.arange(n) * 6.2832 / n]
    return V, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(P) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple((len(P) - 1) * n + k for k in range(n))]


def arbol(G, h, r, corte):
    """Árbol viejo y torcido de alto h: devuelve (pie hasta el corte con raíces, copa con ramas desde el corte, hojas, centro del corte)."""
    fa, fb = G.uniform(0, 6.28, 2); eje = lambda z: np.array((math.sin(z / h * 4.2 + fa) * h * .045 - math.sin(fa) * h * .045, math.sin(z / h * 3.4 + fb) * h * .045 - math.sin(fb) * h * .045, z)); rad = lambda z: r * (1.0 - .72 * z / h) * (1 + .55 * math.exp(-z / (r * 1.4))); A, B, H = [], [], []; Z = np.linspace(-.4, corte, 6); A.append(rama([eje(z) for z in Z], [rad(max(z, 0)) for z in Z], 9)); Z = np.linspace(corte, h, 8); B.append(rama([eje(z) for z in Z], [rad(z) for z in Z], 9))
    for k in range(6): a = k * 1.047 + G.uniform(-.3, .3); L_ = r * G.uniform(2.2, 3.6); d = np.array((math.cos(a), math.sin(a), 0)); s = np.array((-d[1], d[0], 0)) * G.uniform(-.5, .5); A.append(rama([d * r * .5 + (0, 0, r * 1.25), d * r * 1.2 + (0, 0, r * .62), d * L_ * .65 + s * r + (0, 0, r * .20), d * L_ + s * r * 2 + (0, 0, -.25)], (r * .50, r * .40, r * .24, r * .05), 6))
    for k in range(8):
        z = h * (.40 + .56 * (k + G.uniform(0, .6)) / 8); a = k * 2.4 + G.uniform(-.4, .4); d = np.array((math.cos(a), math.sin(a), 0)); s = np.array((-d[1], d[0], 0)); L_ = h * G.uniform(.20, .34) * (1.15 - .5 * z / h); q = [eje(z), eje(z) + d * L_ * .35 + (0, 0, L_ * .10), eje(z) + d * L_ * .7 + s * L_ * .16 + (0, 0, L_ * .34), eje(z) + d * L_ + s * L_ * .05 + (0, 0, L_ * .66)]; e = rad(z) * .62; B.append(rama(q, (e, e * .72, e * .45, e * .10), 6))
        for j in (1, 2): b = q[j]; dd = d * G.uniform(.1, .6) + s * G.choice((-1, 1)) * G.uniform(.5, 1) + (0, 0, G.uniform(.2, .9)); B.append(rama([b, b + dd * L_ * .22, b + dd * L_ * .42 + (0, 0, L_ * .10)], (e * .40, e * .25, e * .04), 5))
        for c in (q[2], q[3]):
            for _ in range(34): p = c + G.normal(size=3) * L_ * (.26, .26, .15); u = G.normal(size=3); u /= np.linalg.norm(u); w = np.cross(u, G.normal(size=3)); w /= np.linalg.norm(w); g = h * G.uniform(.016, .030); H.append(([tuple(p - u * g), tuple(p + w * g * .55), tuple(p + u * g), tuple(p - w * g * .55)], [(0, 1, 2, 3)]))
    return A, B, H, eje(corte)


def bosque(L, op):
    """Bosque viejo de noche con luna carmesí gigante. corta f: el zarpazo cruza el bosque (tres surcos en el suelo), los árboles se cortan y caen en abanico, y la luna queda rajada."""
    import ulti_fx; ulti_fx.ROCA[0] = lin((88, 44, 54)); ulti_fx.BRASA[0] = 6; G = L.G; f = int(op[op.index('corta') + 1]) if 'corta' in op else None; L.sin_piso = True
    for q in ('NOCHE', 'VIOLETA', 'OCASO'): L.cielo([(226, 66, 62), (138, 22, 42), (58, 10, 32), (16, 4, 18)], q)
    estrellas(L, 380, 900, False, (255, 190, 180)); disco(L, 'Luna_roja', (0, 640, 150), 118, mat_color('Luna_roja', (255, 150, 126))); disco(L, 'Luna_roja_halo', (0, 648, 150), 168, mat_color('Luna_roja_halo', (255, 90, 80), .20)); [disco(L, 'Luna_mancha', (x, 636, z), r, mat_color('Luna_mancha', (240, 116, 100))) for x, z, r in ((-46, 186, 25), (34, 122, 36), (-14, 92, 17), (54, 196, 14), (-68, 128, 12), (10, 214, 10))]
    for k, (y, h, c) in enumerate(((600, 70, (150, 30, 44)), (500, 44, (112, 20, 38)))): m = mat_color(f'Loma_roja_{k}', c); sierra(L, f'Loma_{k}', -1300, 1300, y, h, m, 90 + k); sierra(L, f'Loma_t{k}', -1300, 1300, -y, h, m, 92 + k); sierra(L, f'Loma_d{k}', -1300, 1300, y + 160, h, m, 94 + k, eje='y'); sierra(L, f'Loma_i{k}', -1300, 1300, -y - 160, h, m, 96 + k, eje='y')
    L.pon('Tierra', plano('Tierra', -1400, 1400, -1400, 1400, .0), L.mat((74, 34, 44)), False)
    une = lambda LL: (lambda V, F: ([V.extend(v) or F.extend(tuple(len(V) - len(v) + i for i in c) for c in f_) for v, f_ in LL], (V, F))[1])([], [])
    def me_(n, LL): V, F = une(LL); me = bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in V], [], F); return me
    def otra(n, me, sombra=True): o = obj(L.E.nombre(n), me, 'Escenario'); props(o, res=0., rr=1., rg=0., rb=0., noche=0., op=1.); o.visible_shadow = sombra; L.O.append(o); return o
    VA = [(h, r, c, arbol(G, h, r, c)) for h, r, c in ((34, 1.35, 6.5), (40, 1.7, 8.), (30, 1.1, 5.6), (46, 2.0, 9.), (37, 1.5, 7.2))]; BA = dict(cerca=(L.mat((58, 34, 42)), L.mat((176, 30, 42))), medio=(mat_color('Bosque_medio', (52, 8, 24)), mat_color('Bosque_medio_h', (96, 14, 32))), lejos=(mat_color('Bosque_lejos', (92, 16, 34)), mat_color('Bosque_lejos_h', (128, 24, 40))), fondo=(mat_color('Bosque_fondo', (134, 28, 44)), mat_color('Bosque_fondo_h', (160, 36, 48)))); ME = {}
    for b, (mt, mh) in BA.items():
        for i, (h, r, c, (A, B, H, C)) in enumerate(VA):
            for n, LL, m in (('pie', A, mt), ('copa', [([tuple(np.array(p) - C) for p in v], fa) for v, fa in B], mt), ('hojas', [([tuple(np.array(p) - C) for p in v], fa) for v, fa in H], mh)): me = me_(f'Arbol_{n}', LL); me.materials.append(m); ME[b, i, n] = me
    lib = lambda x, y, d: d > 15 and not (y > 0 and abs(x) < 9 + y * .20) and not (y < 0 and abs(x) < 12 + min(9, -y * .22) and y > -70); PT = []
    for d0, d1, n, b, sep in ((17, 62, 46, 'cerca', 6.5), (62, 125, 95, 'medio', 7.), (125, 230, 190, 'lejos', 7.5), (230, 420, 260, 'fondo', 9.)):
        for _ in range(n * 6):
            if sum(1 for p in PT if p[3] == b) >= n: break
            d, t = G.uniform(d0, d1), G.uniform(0, 6.2832); x, y = d * math.cos(t), d * math.sin(t)
            if lib(x, y, d) and all((x - p[0]) ** 2 + (y - p[1]) ** 2 > sep ** 2 for p in PT[-160:]): PT.append((x, y, d, b))
    br = ulti_fx.PAL[6][3][1]; bri = mat_color('Corte_arbol', tuple(int(255 - (255 - c) * .45) for c in br))
    for x, y, d, b in PT:
        i = int(G.integers(5)); h, r, c, (_, _, _, C) = VA[i]; e = G.uniform(.8, 1.2); g = G.uniform(0, 6.28); som = b == 'cerca'; o = otra('Arbol', ME[b, i, 'pie'], som); o.location = (x, y, 0); o.scale = (e,) * 3; o.rotation_euler = (0, 0, g); R = Matrix.Rotation(g, 3, 'Z'); p0 = Vector((x, y, 0)) + R @ Vector(C) * e; CO = [otra('Arbol_copa', ME[b, i, 'copa'], som), otra('Arbol_hojas', ME[b, i, 'hojas'], False)]; q0 = Quaternion((0, 0, 1), g)
        for o in CO: o.scale = (e,) * 3; o.rotation_mode = 'QUATERNION'; o.location = p0; o.rotation_quaternion = q0
        if f is None or y < -14 or b == 'fondo' or abs(math.atan2(x, y)) > (1.35 if b == 'cerca' else .85): continue
        t0 = f + 1 + int(d / 9); s_ = 1 if x > 0 else -1; di = Vector((s_ * G.uniform(.55, 1.), G.uniform(.2, .8), 0)).normalized(); ej = Vector((0, 0, 1)).cross(di); T = int(G.uniform(16, 26)); K, Q = {0: tuple(p0), t0: tuple(p0)}, {0: tuple(q0), t0: tuple(q0)}; sp = di * G.uniform(2, 6) * e
        for k in range(1, 9): u = k / 8; an = math.radians(94) * u ** 2.2; z = p0.z * (1 - u ** 3) + (r * e * .8) * u ** 3 + math.sin(u * 3.14) * 1.4; q = Vector((p0.x, p0.y, 0)) + sp * u; K[t0 + int(T * u)] = (q.x, q.y, z); Q[t0 + int(T * u)] = tuple(Quaternion(ej, an) @ q0)
        for o in CO: clave(o, 'location', {k: v for k, v in K.items() if k <= L.fin}, 'BEZIER'); clave(o, 'rotation_quaternion', {k: v for k, v in Q.items() if k <= L.fin}, 'BEZIER')
        co = L.pon('Corte', (lambda m_: (m_.from_pydata([(r * .92 * (1 - .72 * c / h) * math.cos(a), r * .92 * (1 - .72 * c / h) * math.sin(a), 0) for a in np.arange(10) * .6283], [], [tuple(range(10))]), m_)[1])(bpy.data.meshes.new('Corte')), bri, False); co.location = p0 + Vector((0, 0, .06)); co.scale = (e,) * 3; co['propio'] = 1.; clave(co, 'hide_render', {0: True, t0: False})
        if d < 125 and t0 + T <= L.fin: L.E.polvo(t0 + T, (x + sp.x + di.x * h * .5, y + sp.y + di.y * h * .5, 1), 6 * e, 2, 34, .8)
    # pasto, hojas caídas, piedras y neblina
    for k, (n, c) in enumerate(((1500, (112, 22, 36)), (900, (170, 38, 46)))):
        V, F = [], []
        for _ in range(n): d, t = 6 + 62 * G.random() ** .7, G.uniform(0, 6.283); x, y = d * math.cos(t), d * math.sin(t); a = G.uniform(0, 6.28); h = G.uniform(.35, 1.15) * (.6 if d < 13 else 1); i = len(V); u = np.array((math.cos(a), math.sin(a), 0)) * .07; b = np.array((G.uniform(-.4, .4), G.uniform(-.4, .4), 0)) * h; p = np.array((x, y, 0)); V += [tuple(p - u), tuple(p + u), tuple(p + b * .4 + (0, 0, h * .6) + u * .6), tuple(p + b + (0, 0, h)), tuple(p + b * .4 + (0, 0, h * .6) - u * .6)]; F.append(tuple(i + j for j in range(5)))
        me = bpy.data.meshes.new('Pasto'); me.from_pydata(V, [], F); L.pon('Pasto_rojo', me, L.mat(c), False)
    V, F = [], []
    for _ in range(1300): d, t = 60 * G.random() ** .55, G.uniform(0, 6.283); a = G.uniform(0, 6.28); g = G.uniform(.14, .28); u, w = np.array((math.cos(a), math.sin(a), G.uniform(-.1, .1))) * g, np.array((-math.sin(a), math.cos(a), G.uniform(-.1, .1))) * g * .5; p = np.array((d * math.cos(t), d * math.sin(t), .05)); i = len(V); V += [tuple(p - u), tuple(p + w), tuple(p + u), tuple(p - w)]; F.append((i, i + 1, i + 2, i + 3))
    me = bpy.data.meshes.new('Hojas_piso'); me.from_pydata(V, [], F); L.pon('Hojas_piso', me, L.mat((186, 44, 50)), False)
    PI = []; [PI.append(roca(tuple(G.uniform(.3, 1.5, 3)), G, .18, 1) + ((d * math.cos(t), d * math.sin(t), .05),)) for d, t in zip(G.uniform(16, 60, 40), G.uniform(0, 6.283, 40)) if not (d * math.sin(t) < 0 and abs(d * math.cos(t)) < 11)]; L.pon('Piedras_bosque', me_('Piedras_bosque', [([tuple(np.array(v) + p) for v in V_], F_) for V_, F_, p in PI]), L.mat((84, 46, 56)))
    m = bpy.data.materials.new('Neblina_roja'); n = N(m); z = n('SeparateXYZ', n('TexCoord').outputs[3]).outputs[2]; a = n('Clamp', n.m('SUBTRACT', 1., n.m('DIVIDE', z, 26.))).outputs[0]; n.sale(n('MixShader', n.m('MULTIPLY', n.m('POWER', a, 1.7), .52), n('BsdfTransparent').outputs[0], n('Emission', (*lin((214, 58, 62)), 1), 1.).outputs[0]).outputs[0]); m.cycles.emission_sampling = 'NONE'
    for r in (64, 126, 232): A = np.arange(48) * 6.2832 / 48; me = bpy.data.meshes.new('Neblina'); me.from_pydata([(r * math.cos(t), r * math.sin(t), zz) for zz in (-1, 26) for t in A], [], [(i, (i + 1) % 48, 48 + (i + 1) % 48, 48 + i) for i in range(48)]); L.pon('Neblina', me, m, False)
    L.foco((0, 60, 46), (0, 0, 3), 72000, (255, 120, 104), 40, .8); L.foco((-14, -16, 16), (0, 0, 3), 2300, (255, 176, 160), 54, .9); L.foco((22, 6, 14), (0, 0, 3), 2600, (255, 64, 70), 60, .9)
    if f is None: return
    # la luna rajada y los tres surcos
    ti = np.linspace(-1, 1, 25); lente = lambda l, w, cu=0.: ([(l * t, w * (1 - t * t) + cu * (1 - t * t)) for t in ti], [(l * t, -w * (1 - t * t) + cu * (1 - t * t)) for t in ti])
    for k, dx in enumerate((-46, 0, 46)):
        for w, y, c, nm in ((8.6, 615, (255, 232, 214), 'filo'), (6.2, 612, (52, 8, 26), 'hueco')):
            a, b = lente(158 - 14 * abs(k - 1), w, 9); me = bpy.data.meshes.new('Raja'); me.from_pydata([(x, 0, z) for x, z in a + b], [], [(i, i + 1, 26 + i, 25 + i) for i in range(24)]); o = L.pon('Raja_luna', me, mat_color('Raja_' + nm, c), False); o.location = (dx, y, 150 - dx * .10); g = f + 15 + 3 * k; o.rotation_euler = (0, math.radians(-57 - 4 * (k - 1)), 0); o['propio'] = 1.; clave(o, 'hide_render', {0: True, g: False}); clave(o, 'scale', {g: (.15, 1, 1.9), g + 2: (.9, 1, 1.5), g + 5: (1, 1, 1)}, 'BEZIER')
    lz = mat_cascara_(6)
    for k, a0 in enumerate((-.20, 0, .20)):
        l = 104 - 14 * abs(k - 1); a, b = lente(l, 1.7, 5 * (k - 1)); me = bpy.data.meshes.new('Surco'); me.from_pydata([(x + l, y, 0) for x, y in a + b], [], [(25 + i, 26 + i, i + 1, i) for i in range(24)]); o = L.pon('Surco', me, lz, False); o.location = (3.2 * (k - 1), 4, .05 + .01 * k); o.rotation_euler = (0, 0, math.pi / 2 - a0); o['propio'] = 1.; clave(o, 'hide_render', {0: True, f: False}); clave(o, 'scale', {f: (.05, 1.6, 1), f + 5: (.7, 1.3, 1), f + 9: (1, 1, 1)}, 'BEZIER'); RO = []
        for u in np.linspace(.03, .92, 34):
            for s_ in (-1, 1): e = 2.4 * (1 - (2 * u - 1) ** 2) ** .5 + .3; p = np.array((2 * l * u, s_ * (e + .3) + 5 * (k - 1) * (1 - (2 * u - 1) ** 2), .1)); V_, F_ = roca((e * G.uniform(.4, .8), e * G.uniform(.3, .5), e * G.uniform(.4, .9)), G, .16, 1); q = giro_(G.uniform(-30, 30), s_ * G.uniform(-40, -10)); RO.append(([tuple(p + q @ np.array(v)) for v in V_], F_, u))
        for j in range(4):
            PZ = [(v, f_) for v, f_, u in RO if j / 4 <= u < (j + 1) / 4]
            if PZ: o = L.pon('Surco_borde', me_('Surco_borde', PZ), L.mat(((92, 46, 56), (106, 54, 62))[j % 2])); o.location = (3.2 * (k - 1), 4, 0); o.rotation_euler = (0, 0, math.pi / 2 - a0); o['propio'] = 1.; g = f + 1 + 2 * j; clave(o, 'hide_render', {0: True, g: False}); clave(o, 'location', {g: (3.2 * (k - 1), 4, -2.5), g + 2: (3.2 * (k - 1), 4, 1.0), g + 5: (3.2 * (k - 1), 4, 0)}, 'BEZIER')


def arma_fondo(nombre, op, E, cie, piso_, fin):
    L = Lugar(E, cie, piso_, fin); globals()[nombre](L, op); return L
