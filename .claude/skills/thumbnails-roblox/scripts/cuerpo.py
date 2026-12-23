"""Muñecos R6 para fotos fijas en Blender: bloques redondeados que se doblan, pelo de mechones, accesorios, luces, cámara y render por pasadas.

Mundo: 1 unidad = 1 stud, Z arriba, piso en 0. Con giro 0 el muñeco mira a −Y (hacia la cámara típica) y su derecha es −X.
pose = dict(
  t=(x, y, z, giro, inclina, ladea),            torso; de pie z=3. inclina + = adelante
  h=(giro, inclina, ladea),                     cabeza respecto del torso; inclina + = mira abajo
  d=..., i=..., D=..., I=...)                   brazo derecho / izquierdo, pierna derecha / izquierda. Cada uno: dict con
     p  balanceo: 0 cuelga, 90 adelante, 180 arriba, negativo atrás       a  abrir hacia afuera (negativo cruza)
     r  girar sobre su eje     s f u  separar del cuerpo (afuera, adelante, arriba)     codo  doblar en el medio (grados)
     a_punto=(x,y,z)  en vez de p y a: apunta la mano a ese punto del mundo (para un puño a cámara)     largo  estirar (1 = normal)
"""
import bpy, bmesh, math, os, sys, random, tempfile
import numpy as np
from mathutils import Matrix, Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ropa import rgb, claro, oscuro, mezcla
PIV = {'d': (-1, 0, .5), 'i': (1, 0, .5), 'D': (-1, 0, -1), 'I': (1, 0, -1)}; PIEZA = {'t': 0, 'h': 1, 'd': 2, 'i': 3, 'D': 4, 'I': 5}
R = lambda g, e: Matrix.Rotation(math.radians(g), 3, e)
def lin(c): return tuple(((x / 255 + .055) / 1.055) ** 2.4 if x > 10 else x / 255 / 12.92 for x in rgb(c))

def limpia(ancho=1920, alto=1080, muestras=48):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = muestras; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.transparent_max_bounces = 12; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'Standard'; s.render.resolution_x, s.render.resolution_y = ancho, alto; s.render.film_transparent = True; return s
def pone(nombre, malla, mats=()): o = bpy.data.objects.new(nombre, malla); bpy.context.scene.collection.objects.link(o); [malla.materials.append(m) for m in mats]; return o
def suave(me): me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.update(); return me
def imagen(nombre, a):                                             # matriz RGBA (alfa directo) → imagen de Blender
    h, w = a.shape[:2]; im = bpy.data.images.new(nombre, w, h, alpha=True); im.pixels.foreach_set((a[::-1].astype('f4') / 255).ravel()); im.pack(); return im

# ---------------------------------------------------------------- materiales
def material(nombre, c=None, img=None, rugoso=.5, brilla=0., sub=0., metal=0., atributo=None, capa=.0, alfa=False):
    m = bpy.data.materials.new(nombre); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rugoso; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = .35; b.inputs['Coat Weight'].default_value = capa; b.inputs['Coat Roughness'].default_value = .25
    if sub: b.inputs['Subsurface Weight'].default_value = sub; b.inputs['Subsurface Radius'].default_value = (.5, .18, .1); b.inputs['Subsurface Scale'].default_value = .12
    if c is not None: b.inputs['Base Color'].default_value = (*lin(c), 1)
    s = None
    if img is not None:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = img; n.extension = 'EXTEND'; n.interpolation = 'Cubic'; s = n.outputs[0]; t.links.new(s, b.inputs['Base Color'])
        if alfa: t.links.new(n.outputs[1], b.inputs['Alpha'])
    if atributo: n = t.nodes.new('ShaderNodeVertexColor'); n.layer_name = atributo; s = n.outputs[0]; t.links.new(s, b.inputs['Base Color'])
    if brilla:
        b.inputs['Emission Strength'].default_value = brilla
        if s: t.links.new(s, b.inputs['Emission Color'])
        else: b.inputs['Emission Color'].default_value = (*lin(c), 1)
    return m

# ---------------------------------------------------------------- bloque redondeado con UV de atlas 3×2, que se dobla como una manguera
def bloque(nombre, mx, my, mz, radio=.13, codo=0., largo=1., n=9, nz=26, hinche=0.):
    """mx my mz: medio tamaño. codo dobla hacia adelante (−Y) alrededor del centro. hinche: panza de la tela."""
    def pasos(h, k): u = np.linspace(-1, 1, k); return h * np.sign(u) * (1 - (1 - np.abs(u)) ** 1.35)
    X, Y, Z = pasos(mx, n), pasos(my, n), pasos(mz, nz); V = {}; co = []; F = []; UV = []
    def v(p):
        k = tuple(round(q, 5) for q in p)
        if k not in V: V[k] = len(co); co.append(p)
        return V[k]
    caras = [(0, X, Z, lambda a, b: (a, -my, b), (1, 1)), (1, X, Z, lambda a, b: (a, my, b), (-1, 1)), (2, Y, Z, lambda a, b: (-mx, a, b), (-1, 1)), (3, Y, Z, lambda a, b: (mx, a, b), (1, 1)), (4, X, Y, lambda a, b: (a, b, mz), (1, 1)), (5, X, Y, lambda a, b: (a, b, -mz), (1, -1))]
    for i, A, B, f, (su, sv) in caras:
        ea, eb = A[-1], B[-1]; u = lambda a: (su * a / ea + 1) / 2; w = lambda b: (sv * b / eb + 1) / 2; cx, cy = i % 3, 1 - i // 3; g = lambda a, b: ((cx + .004 + .992 * u(a)) / 3, (cy + .004 + .992 * w(b)) / 2)
        for a0, a1 in zip(A, A[1:]):
            for b0, b1 in zip(B, B[1:]):
                q = [(a0, b0), (a1, b0), (a1, b1), (a0, b1)]
                if {0: 0, 1: 1, 2: 1, 3: 0, 4: 0, 5: 1}[i]: q = q[::-1]
                F.append([v(f(*c)) for c in q]); UV += [g(*c) for c in q]
    P = np.array(co); h = np.array([mx, my, mz]); q = np.clip(P, -(h - radio), h - radio); d = P - q; l = np.linalg.norm(d, axis=1, keepdims=True); P = q + np.where(l > 1e-6, d / np.maximum(l, 1e-6) * np.minimum(radio, l), 0)
    if hinche: k = 1 + hinche * np.cos(P[:, 2:] / mz * math.pi / 2) ** 2; P[:, :2] *= k
    P[:, 2] *= largo
    if codo:                                                       # la línea del medio gira de a poco entre −w y +w
        w = .55 * mz; s = P[:, 2]; S = np.linspace(mz * largo, -mz * largo, 400); T = math.radians(codo) * np.clip((w - S) / (2 * w), 0, 1); T = math.radians(codo) * (lambda x: x * x * (3 - 2 * x))(np.clip((w - S) / (2 * w), 0, 1)); ds = np.abs(np.gradient(S)); cz = mz * largo - np.concatenate([[0], np.cumsum(np.cos(T[:-1]) * ds[:-1])]); cy_ = -np.concatenate([[0], np.cumsum(np.sin(T[:-1]) * ds[:-1])]); th = np.interp(-s, -S, T); C = np.stack([np.interp(-s, -S, cy_), np.interp(-s, -S, cz)], 1); y = P[:, 1] * np.where((P[:, 1] < 0), 1 - .22 * np.sin(np.clip(np.abs(th / math.radians(codo)), 0, 1) * math.pi) * min(1, abs(codo) / 90), 1); P = np.stack([P[:, 0], C[:, 0] + y * np.cos(th), C[:, 1] - y * np.sin(th) * 1.], 1)
    me = bpy.data.meshes.new(nombre); me.from_pydata(P.tolist(), [], F); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.array(UV, 'f4').ravel()); return suave(me)
def cabeza(nombre, r=.60, h=.60, esquina=.24, seg=56):             # cilindro de esquinas redondas, el clásico
    perfil = [(0, h)] + [(r - esquina + esquina * math.sin(a), h - esquina + esquina * math.cos(a)) for a in np.linspace(0, math.pi / 2, 9)] + [(r, z) for z in np.linspace(h - esquina, esquina - h, 7)[1:-1]] + [(r - esquina + esquina * math.cos(a), -h + esquina - esquina * math.sin(a)) for a in np.linspace(0, math.pi / 2, 9)] + [(0, -h)]
    co = [(0, 0, h), (0, 0, -h)]; M = perfil[1:-1]; F = []
    for x, z in M: co += [(x * math.cos(t), x * math.sin(t), z) for t in np.arange(seg) / seg * 2 * math.pi]
    I = lambda i, j: 2 + i * seg + j % seg
    for j in range(seg): F.append((0, I(0, j), I(0, j + 1))); F.append((1, I(len(M) - 1, j + 1), I(len(M) - 1, j))); F += [(I(i, j), I(i + 1, j), I(i + 1, j + 1), I(i, j + 1)) for i in range(len(M) - 1)]
    me = bpy.data.meshes.new(nombre); me.from_pydata(co, [], F); return suave(me)
def parche_cara(nombre, r=.606, alto=.60, abre=66, n=40, zoom=1.17):          # lámina curva pegada al frente de la cabeza, con la cara dibujada
    co = []; F = []; UV = []
    for j in range(n + 1):
        for i in range(n + 1): u, v = i / n, j / n; t = math.radians(-90 + (u - .5) * 2 * abre); z = (v - .5) * 2 * alto - .05; k = max(0, abs(z) - .36); rr = r - (.24 - math.sqrt(max(0, .24 ** 2 - k * k)) if k else 0); co.append((rr * math.cos(t), rr * math.sin(t), z))
    for j in range(n):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1)); UV += [((x / n - .5) / zoom + .5, (y / n - .5) / zoom + .5) for x, y in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
    me = bpy.data.meshes.new(nombre); me.from_pydata(co, [], F); me.uv_layers.new(name='UV').data.foreach_set('uv', np.array(UV, 'f4').ravel()); return suave(me)

# ---------------------------------------------------------------- pelo: un casquete que tapa la cabeza + pocos mechones grandes y filosos
def pelo(nombre, estilo='puntas', c='#16141f', punta=None, semilla=1, tam=1., viento=(0, 0, 0), gorra=False, brillo=.35):
    """estilos: puntas (hacia arriba y atrás), revuelto (tazón despeinado con flequillo de costado), largo (cae sobre los hombros), cresta, rapado.
    te = ángulo alrededor de la cabeza: 0 frente, 90 izquierda del muñeco, 180 nuca. gorra=True deja sólo lo que asoma por abajo de una gorra o casco."""
    z = random.Random(semilla); co, F, col = [], [], []; A = np.array(lin(oscuro(c, .42))); C = np.array(lin(c)); B = np.array(lin(punta or claro(c, .35))); V = Vector(viento); dirh = lambda te: Vector((math.sin(math.radians(te)), -math.cos(math.radians(te)), 0))
    def corte(te): f = abs((te + 180) % 360 - 180); return float(np.interp(f, [0, 38, 58, 78, 100, 140, 180], [.40, .36, .10, -.08, .02, -.34, -.42]))   # hasta dónde baja el pelo en cada ángulo
    m, n = 96, 14
    for i in range(n + 1):                                         # casquete
        for j in range(m):
            te = 360 * j / m; h = corte(te); s = i / n; L = .60 + (.62 - h); q = s * L; e = .22; r = .645
            if q < .60 - e: rr, zz = q * r / .60, .655
            elif q < .60 + e: k = (q - .60 + e) / (2 * e) * math.pi / 2; rr, zz = r - e + e * math.sin(k), .655 - e + e * math.cos(k)
            else: rr, zz = r, .655 - e - (q - .60 - e) * ((.655 - e - h) / max(L - .60 - e, 1e-3))
            o = .012 * math.sin(te * .42) + .010 * math.sin(te * 1.1 + 1); co.append(dirh(te) * (rr + o * s) + Vector((0, 0, zz + o))); u = .5 + .5 * math.sin(te * .9 + 2 * math.sin(te * .23)); col.append(tuple(A + (C - A) * (.35 + .45 * u) * (1 - .3 * s)))
        if i: F.extend([((i - 1) * m + j, (i - 1) * m + (j + 1) % m, i * m + (j + 1) % m, i * m + j)[::-1] for j in range(m)])
    def mechon(raiz, d, largo, ancho, cae=0., plano=.40, rizo=(0, 0, 0), n=11, mm=8, pega=True):
        k = z.uniform(.88, 1.12); p = Vector(raiz); d = Vector(d).normalized(); fuera = Vector((p.x, p.y, max(0, p.z - .5) * 2)); fuera = (fuera if fuera.length > .05 else Vector((0, -.1, 1))).normalized(); base = len(co); tono = z.uniform(.82, 1.16); largo *= k * tam
        for i in range(n):
            u = i / (n - 1); e = d.cross(fuera); e = (e if e.length > 1e-3 else d.orthogonal()).normalized(); nn = e.cross(d).normalized(); w = ancho * min(1, .62 + 1.3 * u) * (1 - u ** 2.4) + .002; luz = brillo * math.exp(-((u - .42) / .11) ** 2)
            for q in range(mm): a = 2 * math.pi * q / mm; s = math.sin(a); s = s if s > 0 else s * .55; co.append(p + e * math.cos(a) * w + nn * s * w * plano); x = A + (C - A) * min(1, .35 + u * 1.5); x = x + (B - x) * np.clip((u - .45) * 1.6, 0, 1); x = x + (np.array([1, 1, 1]) * .85 + B * .15 - x) * luz * max(0, math.sin(a)) * .55; col.append(tuple(np.clip(x * tono * (.72 + .28 * max(0, math.sin(a))), 0, 1)))
            if i: F.extend([(base + (i - 1) * mm + q, base + (i - 1) * mm + (q + 1) % mm, base + i * mm + (q + 1) % mm, base + i * mm + q) for q in range(mm)])
            p = p + d * (largo / (n - 1)); d = (d + (Vector((0, 0, -cae)) + Vector(rizo) + V * (.3 + u)) / n).normalized(); l = math.hypot(p.x, p.y)
            if pega and l < .69 and p.z < .60: p.x *= .69 / max(l, .01); p.y *= .69 / max(l, .01)
            if pega and l < .60 and p.z < .68: p.z = .68
        F.append(tuple(base + (n - 1) * mm + q for q in range(mm)))
    U = z.uniform; en = lambda te, r, h: dirh(te) * r + Vector((0, 0, h)); arriba = Vector((0, 0, 1))
    def flequillo(k, abre, largo, barrido, ancho=.155):            # de costado a costado; corto en el medio, largo en las sienes
        for i in range(k): q = (i / (k - 1)) * 2 - 1; te = q * abre; mechon(en(te, .50, .60), dirh(te) + Vector((barrido, 0, .10)), largo * (.80 + .75 * abs(q) ** 1.7) + U(-.03, .03), ancho, 3.2, .34, (barrido * .8, 0, 0))
    def colgantes(k, desde, hasta, largo, ancho=.17, alto=.42): [mechon(en(te, .62, alto + U(-.06, .06)), dirh(te) * .55 + Vector((U(-.2, .2), 0, -.35)), largo * U(.85, 1.15), ancho, 2.6, .34) for te in np.linspace(desde, hasta, k)]
    if estilo == 'puntas':
        if not gorra:
            for te, h, l, w in [(0, .9, .95, .25), (180, 1.1, 1.15, .27), (-55, 1.0, 1.0, .25), (55, 1.0, 1.0, .25), (118, .9, 1.1, .26), (-118, .9, 1.1, .26)]: mechon(en(te, .20, .60), dirh(te) * .55 + arriba * h + Vector((0, .35, 0)), l, w, .15, .5, pega=False)
            for i in range(10): te = 36 * i + 18 + U(-6, 6); f = math.cos(math.radians(te)); mechon(en(te, .46, .56), dirh(te) * 1.0 + arriba * (.75 - .1 * f) + Vector((0, .2, 0)), .92 - .22 * max(0, f), .22, .5, .46, pega=False)
        for i in range(13): te = 62 + 236 * i / 12; mechon(en(te, .60, .36), dirh(te) * 1.0 + arriba * .16, .62, .19, 1.3, .42, pega=False)
        gorra or flequillo(7, 62, .42, .16, .165)
    if estilo == 'revuelto':
        if not gorra:
            for i in range(9): te = 40 * i + U(-8, 8); mechon(en(te, .10, .66), dirh(te) + arriba * .42 + Vector((.12, 0, 0)), .95, .22, 2.0, .42)
            for i in range(12): te = 30 * i + 15 + U(-6, 6); abs((te + 180) % 360 - 180) > 40 and mechon(en(te, .42, .64), dirh(te) + arriba * .30 + Vector((U(-.2, .2), U(-.1, .2), 0)), .82, .20, 2.4, .42, (U(-.4, .4), 0, 0))
            for te in (150, -165, 100): mechon(en(te, .18, .62), dirh(te) * .5 + arriba * .9, .55, .14, .6, .45, pega=False)
        colgantes(15, 64, 296, .56); gorra or flequillo(8, 72, .44, .34, .165)
    if estilo == 'largo':
        if not gorra: [mechon(en(te, .08, .66), dirh(te) + arriba * .30, 1.0, .24, 2.3, .36) for te in np.linspace(55, 305, 9)]
        colgantes(17, 74, 286, 1.75, .19, .50); [mechon(en(s * 60, .58, .52), dirh(s * 60) * .5 + Vector((0, 0, -.6)), 1.25, .155, 2.2, .36, (s * -.12, 0, 0)) for s in (-1, 1)]; gorra or flequillo(8, 56, .42, .10, .15)
    if estilo == 'cresta':
        for i in range(8): u = i / 7; y = -.46 + .98 * u; mechon((0, y, .60 - max(0, y - .3) * .8), Vector((U(-.10, .10), .25 + .9 * u - .15, 1.25 - .6 * u)), .92 + .30 * math.sin(math.pi * u), .24, .1, .62, pega=False)
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(p) for p in co], [], F); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array([(*x, 1) for x in col], 'f4').ravel()); return suave(me)

# ---------------------------------------------------------------- accesorios (cuelgan de una pieza, en coordenadas de esa pieza)
def revolucion(nombre, perfil, seg=48, arco=360):                  # perfil [(radio, z)…] que gira alrededor de Z
    co = []; F = []; m = len(perfil); k = seg if arco == 360 else seg + 1
    for j in range(k): t = math.radians(arco) * j / seg; co += [(r * math.cos(t), r * math.sin(t), z) for r, z in perfil]
    for j in range(seg):
        for i in range(m - 1): a, b = j * m, (j + 1) % k * m; F.append((a + i, b + i, b + i + 1, a + i + 1))
    me = bpy.data.meshes.new(nombre); me.from_pydata(co, [], F); return suave(me)
def tubo(nombre, P, r, m=12, plano=1., gira=0.):                   # caño por los puntos; r puede ser un número o una lista
    P = [Vector(p) for p in P]; n = len(P); r = [r] * n if not hasattr(r, '__len__') else r; co = []; F = []; e = None
    for i in range(n):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); e = (d.orthogonal() if e is None else e - d * e.dot(d)).normalized(); b = d.cross(e); co += [P[i] + (e * math.cos(a) + b * math.sin(a) * plano) * r[i] for a in (np.arange(m) / m * 2 * math.pi + gira)]
        if i: F += [((i - 1) * m + k, (i - 1) * m + (k + 1) % m, i * m + (k + 1) % m, i * m + k) for k in range(m)]
    F += [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))]; me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(p) for p in co], [], F); return suave(me)
def cinta(nombre, P, ancho, lado=(0, 0, 1), grosor=.05):           # tira de tela por los puntos (bufanda, capa, vincha)
    P = [Vector(p) for p in P]; n = len(P); ancho = [ancho] * n if not hasattr(ancho, '__len__') else ancho; co = []; F = []; L = Vector(lado)
    for i in range(n):
        d = (P[min(n - 1, i + 1)] - P[max(0, i - 1)]).normalized(); l = (L - d * L.dot(d)).normalized(); q = d.cross(l)
        for u in np.linspace(-1, 1, 9): co += [P[i] + l * u * ancho[i] / 2 + q * (.10 * math.sin(u * 5 + i * .5) * ancho[i])]
        if i: F += [((i - 1) * 9 + k, (i - 1) * 9 + k + 1, i * 9 + k + 1, i * 9 + k) for k in range(8)]
    me = bpy.data.meshes.new(nombre); me.from_pydata([tuple(p) for p in co], [], F); suave(me); return me
def accesorio(tipo, n, c='#e0303c', c2='#ffd23a', **k):
    """Devuelve [(objeto, pieza)]. tipos: bufanda, auriculares, gorra, corona, katana, espadon, vincha, mascara, capa, aro (halo)."""
    S = []; P = lambda me, m, z: S.append((pone(f'{n}_{tipo}_{len(S)}', me, [m]), z)); tela = lambda q, r=.75: material(f'{n}_{tipo}_{q}', q, rugoso=r); met = lambda q, r=.22: material(f'{n}_{tipo}_m{q}', q, rugoso=r, metal=.85)
    if tipo == 'bufanda':
        [P(tubo('b', [((.68 - .05 * q) * math.cos(t), (.63 - .04 * q) * math.sin(t) - .02, .98 + .12 * q + .05 * math.sin(2 * t + q * 2) - .10 * max(0, -math.sin(t)) * (1 - q)) for t in np.linspace(0, 2 * math.pi, 61)], [.115 + .022 * math.sin(5 * t + q) for t in np.linspace(0, 2 * math.pi, 61)], plano=1.5), tela(c), 0) for q in range(2)]; v = Vector(k.get('viento', (1.2, 1.2, .5)))
        for q in range(2): o = cinta('bc', [(.42, .5, 1.12) if i == 0 else Vector((.42, .5, 1.12)) + v * (i / 13) * (1.9 - .45 * q) + Vector((0, 0, .26 * math.sin(i * .75 + q * 1.9) * i / 13 - .22 * q * i / 13)) for i in range(14)], [.46 - .012 * i for i in range(14)]); P(o, tela(c), 0); m = S[-1][0].modifiers.new('g', 'SOLIDIFY'); m.thickness = .05
    if tipo == 'auriculares':
        P(tubo('a', [(.80 * math.cos(t), .02, .14 + .76 * math.sin(t)) for t in np.linspace(0, math.pi, 25)], .075, plano=1.6), tela(c, .4), 1)
        for s in (-1, 1): me = revolucion('ac', [(0, .13), (.22, .13), (.27, .08), (.27, -.08), (.22, -.13), (0, -.13)]); me.transform(Matrix.Translation((s * .76, 0, .04)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); P(me, tela(c2, .4), 1)
    if tipo == 'gorra':
        P(revolucion('g', [(0, .86), (.24, .85), (.48, .77), (.65, .58), (.715, .36), (.715, .20), (.68, .20)]), tela(c), 1); v = [(x, -.55 - .58 * math.sqrt(max(0, 1 - (x / .62) ** 2)), .24 - .10 * (x / .62) ** 2) for x in np.linspace(-.6, .6, 21)]; w = [(x, -.70 * math.sqrt(max(0, 1 - (x / .72) ** 2)), .27) for x in np.linspace(-.6, .6, 21)]; me = bpy.data.meshes.new('vis'); me.from_pydata(w + v, [], [(i, i + 1, 22 + i, 21 + i) for i in range(20)]); suave(me); P(me, tela(c2), 1); m = S[-1][0].modifiers.new('g', 'SOLIDIFY'); m.thickness = .06
        if k.get('atras'): [o.data.transform(Matrix.Rotation(math.pi, 4, 'Z')) for o, _ in S]
    if tipo == 'corona':
        co = []; F = []; m = 60
        for j in range(m): t = 2 * math.pi * j / m; alto = .30 + .30 * (1 - abs((j / m * 6 % 1) * 2 - 1)) ** 1.0; co += [(r * math.cos(t), r * math.sin(t), z) for r, z in ((.64, .62), (.76, .62 + alto), (.70, .62 + alto), (.59, .62))]
        for j in range(m): a, b = j * 4, (j + 1) % m * 4; F += [(a + i, b + i, b + (i + 1) % 4, a + (i + 1) % 4) for i in range(4)]
        me = bpy.data.meshes.new('co'); me.from_pydata(co, [], F); me.update(); P(me, met(c2, .28), 1)
        for j in range(6): t = 2 * math.pi * (j + .5) / 6; me = revolucion('gema', [(0, .09), (.09, 0), (0, -.09)], 8); me.transform(Matrix.Translation((.70 * math.cos(t), .70 * math.sin(t), .78))); P(me, material(f'{n}_gema{j}', c, rugoso=.1, brilla=.6), 1)
    if tipo in ('katana', 'espadon'):                              # en la mano derecha (o izquierda con mano=3); la hoja sale hacia adelante
        L, w = (3.7, .15) if tipo == 'katana' else (4.6, .46); z0 = -1.02; q = k.get('mano', 2); co = []; F = []; cu = .34 if tipo == 'katana' else 0; m = 22
        for i in range(m): t = i / (m - 1); y = -.42 - L * t; a = w * (1 if t < .86 else max(.03, (1 - t) / .14) ** .7); zc = z0 + cu * t * t; co += [(0, y, zc + a), (.045, y, zc + a * .15), (0, y, zc - a), (-.045, y, zc + a * .15)]
        F = [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(m - 1) for j in range(4)] + [(0, 1, 2, 3)]; me = bpy.data.meshes.new('hoja'); me.from_pydata(co, [], F); me.update(); hoja = material(f'{n}_hoja', c, rugoso=.18, metal=.75, brilla=k.get('brilla', 0)); P(me, hoja, q)
        P(tubo('mango', [(0, y, z0) for y in np.linspace(-.40, .78, 9)], .085, plano=1.3), tela('#1b1b24', .6), q); g = revolucion('guarda', [(0, .04), (.25, .04), (.25, -.04), (0, -.04)], 24); g.transform(Matrix.Translation((0, -.42, z0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); P(g, met(c2), q)
    if tipo == 'vincha':
        P(revolucion('v', [(.655, .47), (.70, .46), (.70, .29), (.655, .28)]), tela(c), 1); v = Vector(k.get('viento', (.9, 1.3, .3)))
        for q in range(2): P(cinta('vc', [Vector((.1 * q, .68, .36)) + v * (i / 10) * (1.25 - .25 * q) + Vector((0, 0, .16 * math.sin(i * .9 + q * 2) * i / 10)) for i in range(11)], [.17 + .010 * i for i in range(11)]), tela(c), 1); m = S[-1][0].modifiers.new('g', 'SOLIDIFY'); m.thickness = .03
    if tipo == 'mascara': P(revolucion('ma', [(.612, .02), (.645, -.02), (.650, -.36), (.56, -.57), (.42, -.61)], 48, 180), tela(c), 1); S[-1][0].data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
    if tipo == 'capa':
        v = Vector(k.get('viento', (.5, 1.6, .1))); co = []; m = 26; w = 22
        for j in range(m):
            for i in range(w): u = i / (w - 1) * 2 - 1; t = j / (m - 1); on = math.sin(u * 7 + t * 3) * .16 * t + math.sin(u * 3 - t * 6) * .12 * t; p = Vector((u * (.98 + .75 * t), .56 + on * 1.2, .98 - 3.1 * t)) + v * t * t; co.append(tuple(p))
        me = bpy.data.meshes.new('capa'); me.from_pydata(co, [], [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(m - 1) for i in range(w - 1)]); suave(me); P(me, tela(c, .8), 0); q = S[-1][0].modifiers.new('g', 'SOLIDIFY'); q.thickness = .05
    if tipo == 'aro': me = tubo('aro', [(.62 * math.cos(t), .62 * math.sin(t), 1.12) for t in np.linspace(0, 2 * math.pi, 61)], .055); P(me, material(f'{n}_aro', c2, brilla=4.), 1)
    return S

# ---------------------------------------------------------------- el muñeco entero
def personaje(n, pose, ropa, cara=None, piel='#f0b48c', cabello=None, accesorios=(), escala=1., brillo_cara=0.):
    """n: nombre (sirve de máscara después). ropa: lo que devuelve ropa.viste(...). cabello: dict para pelo(). Devuelve {pieza: Matrix del mundo}."""
    x, y, z, g, inc, lad = pose['t']; RT = R(g, 'Z') @ R(inc, 'X') @ R(lad, 'Y'); M = {0: Matrix.LocRotScale(Vector((x, y, z)), RT.to_quaternion(), Vector((escala,) * 3))}; W = {}
    hg, hi, hl = pose.get('h', (0, 0, 0)); M[1] = M[0] @ Matrix.Translation((0, 0, 1)) @ (R(hg, 'Z') @ R(hi, 'X') @ R(hl, 'Y')).to_4x4() @ Matrix.Translation((0, 0, .60))
    for l in 'diDI':
        q = pose.get(l, {}); s = -1 if l in 'dD' else 1; pv = Vector(PIV[l]) + Vector((s * q.get('s', 0), -q.get('f', 0), q.get('u', 0)))
        if 'a_punto' in q: d = (M[0].inverted() @ Vector(q['a_punto']) - pv).normalized(); RL = Vector((0, 0, -1)).rotation_difference(d).to_matrix() @ R(q.get('r', 0), 'Z')
        else: RL = R(-q.get('p', 0), 'X') @ R(-s * q.get('a', 0) * -1 if s < 0 else -q.get('a', 0), 'Y') @ R(s * q.get('r', 0), 'Z')
        M[PIEZA[l]] = M[0] @ Matrix.Translation(pv) @ RL.to_4x4() @ Matrix.Translation((s * .5 if l in 'di' else -s * .5, 0, -.5 if l in 'di' else -1))
    mp = material(f'{n}_piel', piel, rugoso=.48, sub=.18)
    for i in range(6):
        if i == 1: me = cabeza(f'{n}_1'); m = mp
        else: q = pose.get('tdiDI'[0 if i == 0 else i - 1], {}) if i else {}; me = bloque(f'{n}_{i}', *((1, .5, 1) if i == 0 else (.5, .5, 1)), radio=.12 if i else .14, codo=q.get('codo', 0) if i else 0, largo=q.get('largo', 1) if i else 1, n=9 if i else 13, hinche=.03 if i else .015); m = material(f'{n}_ropa{i}', '#888888', img=imagen(f'{n}_ropa{i}', ropa[i]) if i in ropa else None, rugoso=.62)
        o = pone(f'{n}_{i}', me, [m]); o.matrix_world = M[i]
    if cara is not None: o = pone(f'{n}_cara', parche_cara(f'{n}_cara'), [material(f'{n}_cara', img=imagen(f'{n}_cara', cara), rugoso=.4, alfa=True, brilla=brillo_cara)]); o.matrix_world = M[1]
    if cabello: o = pone(f'{n}_pelo', pelo(f'{n}_pelo', **cabello), [material(f'{n}_pelo', atributo='Col', rugoso=.38, capa=.25)]); o.matrix_world = M[1]
    for a in accesorios:
        for o, pz in accesorio(a.pop('tipo'), n, **a): o.matrix_world = M[pz]
    return M
def cuelga(o, M, donde=(0, 0, 0)): o.matrix_world = M @ Matrix.Translation(donde); return o
def ojos(M): return {'ojo_d': M[1] @ Vector((-.264, -.56, .02)), 'ojo_i': M[1] @ Vector((.264, -.56, .02))}   # para dibujarles luz encima
def mano(M, l='d'): return M[PIEZA[l]] @ Vector((0, 0, -1))        # punta de una pieza en el mundo

# ---------------------------------------------------------------- escenario simple, luces, cámara
def caja(n, centro, tam, c, giro=(0, 0, 0), radio=.05, rugoso=.7, img=None): me = bpy.data.meshes.new(n); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); [setattr(v, 'co', Vector(v.co[i] * tam[i] for i in range(3))) for v in b.verts]; b.to_mesh(me); b.free(); o = pone(n, me, [c if hasattr(c, 'node_tree') else material(n, c, rugoso=rugoso)]); o.location = centro; o.rotation_euler = [math.radians(a) for a in giro]; m = o.modifiers.new('b', 'BEVEL'); m.width = radio; m.segments = 3; return o
def piso(c='#8a8fa6', tam=200, z=0., rugoso=.8, baldosa=0., c2=None):
    m = material('piso', c, rugoso=rugoso)
    if baldosa: t = m.node_tree; k = t.nodes.new('ShaderNodeTexBrick'); k.offset = 0; k.inputs['Color1'].default_value = (*lin(c), 1); k.inputs['Color2'].default_value = (*lin(claro(c, .06)), 1); k.inputs['Mortar'].default_value = (*lin(c2 or oscuro(c, .45)), 1); k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = baldosa; k.inputs['Row Height'].default_value = baldosa; k.inputs['Mortar Size'].default_value = .035 * baldosa / 2; g = t.nodes.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], k.inputs['Vector']); t.links.new(k.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color'])
    me = bpy.data.meshes.new('piso'); a = tam / 2; me.from_pydata([(-a, -a, 0), (a, -a, 0), (a, a, 0), (-a, a, 0)], [], [(0, 1, 2, 3)]); o = pone('piso', me, [m]); o.location.z = z; return o
def luz(desde, a, fuerza, c='#ffffff', tam=3., tipo='AREA'):       # apunta sola hacia «a»
    d = bpy.data.lights.new('luz', tipo); d.energy = fuerza; d.color = lin(c)
    if tipo == 'AREA': d.size = tam
    if tipo == 'SUN': d.angle = math.radians(tam)
    o = bpy.data.objects.new('luz', d); bpy.context.scene.collection.objects.link(o); o.location = desde; o.rotation_euler = (Vector(a) - Vector(desde)).to_track_quat('-Z', 'Y').to_euler(); return o
def ambiente(c='#9fb4e8', fuerza=.6): w = bpy.data.worlds.new('m'); bpy.context.scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*lin(c), 1); b.inputs[1].default_value = fuerza
def camara(p, q, f=50, rol=0., foco=None, apertura=1.2):           # p posición, q a dónde mira, f ángulo VERTICAL, rol inclinación
    s = bpy.context.scene; d = bpy.data.cameras.new('cam'); d.sensor_fit = 'VERTICAL'; d.angle = math.radians(f); d.clip_start = .02; o = bpy.data.objects.new('cam', d); s.collection.objects.link(o); s.camera = o; o.location = p; o.rotation_euler = ((Vector(q) - Vector(p)).to_track_quat('-Z', 'Y').to_matrix() @ R(rol, 'Z')).to_euler()
    if foco: d.dof.use_dof = True; d.dof.focus_distance = (Vector(foco) - Vector(p)).length; d.dof.aperture_fstop = apertura
    return o
def a_pixel(p):                                                    # punto del mundo → (x, y) en píxeles del render
    from bpy_extras.object_utils import world_to_camera_view as w; s = bpy.context.scene; bpy.context.view_layer.update(); v = w(s, s.camera, Vector(p)); return (v.x * s.render.resolution_x, (1 - v.y) * s.render.resolution_y)

# ---------------------------------------------------------------- render por pasadas
def rinde(salida, escala=100, muestras=None, puntos=None):
    """Guarda salida.npz con: color (lineal), alfa, albedo, luz (directa + indirecta), ao, normal (hacia la cámara), hondo (distancia), una máscara por objeto (m_<nombre>) y los puntos del mundo pasados a píxeles (p_<nombre>)."""
    import OpenEXR, json
    s = bpy.context.scene; v = s.view_layers[0]; s.render.resolution_percentage = escala
    if muestras: s.cycles.samples = muestras
    v.use_pass_z = v.use_pass_normal = v.use_pass_diffuse_color = v.use_pass_diffuse_direct = v.use_pass_diffuse_indirect = v.use_pass_ambient_occlusion = True; v.use_pass_cryptomatte_object = True; v.pass_cryptomatte_depth = 4
    i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; f = os.path.join(tempfile.mkdtemp(), 'r.exr'); s.render.filepath = f; s.render.use_file_extension = False; bpy.ops.render.render(write_still=True); E = OpenEXR.File(f, separate_channels=True); ch = {k.split('.', 1)[1] if k.split('.', 1)[0] == v.name else k: c.pixels for pt in E.parts for k, c in pt.channels.items()}; g = lambda n, cs: np.stack([ch[f'{n}.{c}'] for c in cs], -1).astype('f4')
    k = 'RGB'; D = dict(color=g('Combined', k), alfa=ch['Combined.A'].astype('f4'), albedo=g('Diffuse Color', k) if 'Diffuse Color.R' in ch else g('DiffCol', k)); q = 'Diffuse Direct' if 'Diffuse Direct.R' in ch else 'DiffDir'; q2 = 'Diffuse Indirect' if 'Diffuse Indirect.R' in ch else 'DiffInd'; D['luz'] = g(q, k) + g(q2, k); a = 'Ambient Occlusion' if 'Ambient Occlusion.R' in ch else 'AO'; D['ao'] = g(a, k).mean(-1)
    N = g('Normal', 'XYZ'); C = np.array(s.camera.matrix_world.to_3x3().normalized()); D['normal'] = N @ C; z = [c for c in ch if c in ('Depth.V', 'Depth.Z', 'Z.V')][0]; D['hondo'] = np.minimum(ch[z].astype('f4'), 1e4)
    man = [val for pt in E.parts for key, val in pt.header.items() if 'cryptomatte' in key and key.endswith('manifest')]; man = json.loads(man[0] if isinstance(man[0], str) else man[0].decode()); capas = sorted({c.split('.')[0] for c in ch if c.startswith('CryptoObject')}); ids = []
    for c in capas: r, gg, b, aa = (ch[f'{c}.{x}'] for x in ('RGBA' if f'{c}.R' in ch else 'rgba')); ids += [(np.ascontiguousarray(r, 'f4').view('u4'), gg), (np.ascontiguousarray(b, 'f4').view('u4'), aa)]
    for n, h in man.items(): h = int(h, 16); mk = sum(np.where(i_ == h, c_, 0) for i_, c_ in ids).astype('f4'); (mk.max() > .02) and D.__setitem__('m_' + n, np.clip(mk, 0, 1).astype('f2'))
    for n, p in (puntos or {}).items(): x, y = a_pixel(p); D['p_' + n] = np.array([x, y], 'f4') * escala / 100
    np.savez(salida, **D); return D
def guarda_blend(ruta): bpy.ops.file.pack_all(); bpy.context.scene.render.filepath = '//render'; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(ruta), compress=True)
def mascara(D, *nombres): return np.clip(sum(D[k].astype('f4') for k in D if k.startswith('m_') and any(k[2:] == n or k[2:].startswith(n + '_') for n in nombres)), 0, 1)
