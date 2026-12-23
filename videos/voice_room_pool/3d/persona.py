"""El protagonista: malla base + manos propias + lentes propios + esqueleto con pesos por geometría.
crea(glb) -> dict;  posa(d, spec) pone la pose completa (IK analítica, sin estado).  Mira a -Y; su izquierda es +X. Metros."""
import math, bpy, bmesh, numpy as np
from mathutils import Matrix, Vector
import mano

V = lambda *a: Vector(a)
K = 1.20                                                        # escala de la mano
MUN = V(.668, .050, 1.318)                                      # muñeca izquierda en reposo
H = {'pelvis': (V(0, .03, .88), V(0, .03, .98)), 'col1': (V(0, .03, .98), V(0, .03, 1.12)), 'pecho': (V(0, .03, 1.12), V(0, .025, 1.37)),
     'cuello': (V(0, .025, 1.37), V(0, .0, 1.45)), 'cabeza': (V(0, .0, 1.45), V(0, .0, 1.80)),
     'clav': (V(.03, .03, 1.345), V(.165, .055, 1.335)), 'brazo': (V(.165, .055, 1.335), V(.420, .062, 1.325)), 'ante': (V(.420, .062, 1.325), MUN), 'mano': (MUN, MUN + V(.10, 0, 0)),
     'muslo': (V(.092, .035, .85), V(.146, .032, .49)), 'pierna': (V(.146, .032, .49), V(.183, .045, .105)), 'pie': (V(.183, .045, .105), V(.205, -.09, .035))}
PADRE = {'col1': 'pelvis', 'pecho': 'col1', 'cuello': 'pecho', 'cabeza': 'cuello', 'clav': 'pecho', 'brazo': 'clav', 'ante': 'brazo', 'mano': 'ante', 'muslo': 'pelvis', 'pierna': 'muslo', 'pie': 'pierna'}
PAR = ('clav', 'brazo', 'ante', 'mano', 'muslo', 'pierna', 'pie')
esp = lambda v, s: V(v.x * s, v.y, v.z)

def ss(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def marco(y, z):                                                # matriz con Y=dirección del hueso, Z≈z
    y = y.normalized(); x = y.cross(z).normalized(); return Matrix((x, y, x.cross(y))).transposed()

def pesos(P):                                                   # pesos del cuerpo por posición en la pose T
    x, y, z = P.T; ax = abs(x); izq = ss(x, -.02, .02); W = {}
    br = ss(ax, .125, .230) * ss(z, 1.165, 1.235); e = ss(ax, .372, .468); m = ss(ax, MUN.x - .040, MUN.x + .012)
    cla = ss(ax, .055, .15) * ss(z, 1.24, 1.32) * (1 - br) * .7
    zc = 1.425 + .50 * y; cab = ss(z, zc - .030, zc + .022) * (1 - br) * (ax < .2); cu = ss(z, zc - .085, zc - .025) * (1 - cab) * (ax < .10) * (1 - br)
    tor = np.clip(1 - br - cla - cab - cu, 0, 1); pi = 1 - ss(z, .76, .90); pel = (1 - ss(z, .90, 1.02)) * (1 - pi); pe = ss(z, 1.06, 1.20); c1 = np.clip(1 - pi - pel - pe, 0, 1)
    s = tor + 1e-9; W['pelvis'], W['col1'], W['pecho'], W['cuello'], W['cabeza'] = pel * s, c1 * s, pe * s, cu, cab
    r = 1 - ss(z, .435, .545); t = 1 - ss(z, .085, .150)
    for S, l in (('L', izq), ('R', 1 - izq)):
        W['clav.' + S] = cla * l; W['brazo.' + S] = br * (1 - e) * l; W['ante.' + S] = br * e * (1 - m) * l; W['mano.' + S] = br * e * m * l
        W['muslo.' + S] = pi * s * (1 - r) * l; W['pierna.' + S] = pi * s * r * (1 - t) * l; W['pie.' + S] = pi * s * t * l
    return W

def _grupos(o, W):
    tot = sum(W.values()) + 1e-9
    for n, w in W.items():
        g = o.vertex_groups.new(name=n); w = w / tot
        for i in np.nonzero(w > .003)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
def _mat(n, c, r, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def _malla(n, v, c, mats):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in v], [], [tuple(int(i) for i in q) for q in c]); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return o
def _tubo(n, pts, r, m, cerrada=False):
    cu = bpy.data.curves.new(n, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 3; s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    s.use_cyclic_u = cerrada; o = bpy.data.objects.new(n, cu); bpy.context.scene.collection.objects.link(o); cu.materials.append(m); return o

def crea(glb, lentes=True):
    antes = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=glb); o = [x for x in bpy.data.objects if x not in antes and x.type == 'MESH'][0]; o.name = 'persona'; me = o.data
    bm = bmesh.new(); bm.from_mesh(me); bm.transform(o.matrix_world); o.matrix_world = Matrix(); k = 1.80 / .998
    for v in bm.verts: p = v.co * k; v.co = (p.y, -p.x, p.z + .90)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bm.normal_update()
    # afuera los lentes de la malla (dos piezas sueltas) y las manos
    vis, mal = set(), []
    for s in list(bm.verts):
        if s in vis: continue
        st, c = [s], []; vis.add(s)
        while st:
            a = st.pop(); c.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in vis: vis.add(b); st.append(b)
        if len(c) < 300: mal += c
    mal = set(mal) | {v for v in bm.verts if abs(v.co.x) > .690}; bmesh.ops.delete(bm, geom=list(mal), context='VERTS')
    for v in bm.verts:                                          # el antebrazo se afina hacia la muñeca
        f = float(ss(abs(v.co.x), .46, .655))
        q = float(ss(abs(v.co.x), .600, .668))                  # la punta se mete dentro del puño de la mano
        if f > 0: v.co.y = MUN.y + (v.co.y - MUN.y) * (1 - .16 * f - .28 * q); v.co.z = MUN.z + (v.co.z - MUN.z) * (1 - .08 * f - .28 * q)
    bm.to_mesh(me); bm.free()
    if me.has_custom_normals:
        bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.mesh.customdata_custom_splitnormals_clear()
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    sub = o.modifiers.new('s', 'SUBSURF'); sub.levels = sub.render_levels = 1; sub.boundary_smooth = 'PRESERVE_CORNERS'; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s')
    P = np.array([v.co for v in me.vertices]); _grupos(o, pesos(P))
    mt = me.materials[0]; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 0
    for l in list(mt.node_tree.links):
        if l.to_node == b and l.to_socket.name in ('Metallic', 'Roughness'): mt.node_tree.links.remove(l)
    b.inputs['Roughness'].default_value = .55; b.inputs['Specular IOR Level'].default_value = .35
    # color de la piel: se toma de la textura en el antebrazo
    img = max((n.image for n in mt.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB'), key=lambda i: i.size[0]); w, h = img.size; px = np.empty(w * h * 4, 'f4'); img.pixels.foreach_get(px); px = px.reshape(h, w, 4)
    uv = me.uv_layers.active.data; q = [px[int(uv[l].uv.y % 1 * (h - 1)), int(uv[l].uv.x % 1 * (w - 1)), :3] for f in me.polygons for l in f.loop_indices if .52 < abs(me.vertices[me.loops[l].vertex_index].co.x) < .64]
    s = np.median(q, 0); piel = tuple(float(((c + .055) / 1.055) ** 2.4 if c > .04045 else c / 12.92) for c in s)
    d = {'cuerpo': o, 'piel': piel}; mp = _mat('piel', piel, .5); mp.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .35; mu = _mat('unia', tuple(min(1, c * 1.25 + .07) for c in piel), .28)
    v, c, W, un = mano.malla(); hu = mano.huesos(); partes = [o]
    for S, g in (('L', 1), ('R', -1)):
        T = (lambda p, g=g: V(g * (MUN.x + K * p[0]), MUN.y - K * p[1], MUN.z + K * p[2]))
        m = _malla('mano.' + S, [T(p) for p in v], c[:, ::-1] if g > 0 else c, [mp, mu]); m.data.polygons.foreach_set('material_index', [int(un[list(q)].all()) for q in c]); mm = ss(K * v[:, 0], -.040, .012); W2 = {(n + '.' + S): (w * mm if n == 'mano' else w) for n, w in W.items()}; W2['ante.' + S] = W['mano'] * (1 - mm); _grupos(m, W2); partes.append(m)
        for n, (a, b_) in hu.items(): H[f'{n}.{S}'] = (T(a), T(b_)); PADRE[f'{n}.{S}'] = 'mano.' + S if n[-1] == '1' else f'{n[:-1]}{int(n[-1])-1}.{S}'
        for n in PAR: a, b_ = H[n]; H[f'{n}.{S}'] = (esp(a, g), esp(b_, g)); p = PADRE[n]; PADRE[f'{n}.{S}'] = f'{p}.{S}' if p in PAR else p
    # esqueleto
    ar = bpy.data.armatures.new('esq'); ao = bpy.data.objects.new('esqueleto', ar); bpy.context.scene.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
    orden = [n for n in H if n not in PAR]; R = {}
    for n in orden:
        e = ar.edit_bones.new(n); e.head, e.tail = H[n]; raiz = n.split('.')[0]
        z = V(0, -1, 0) if raiz in ('pelvis', 'col1', 'pecho', 'cuello', 'cabeza', 'muslo', 'pierna') else V(0, 0, 1)
        if raiz.startswith('pulgar'): z = V(0, -.45, .9)
        R[n] = Matrix.Translation(e.head) @ marco(e.tail - e.head, z).to_4x4(); e.matrix = R[n]
    for n in orden:
        if n in PADRE: ar.edit_bones[n].parent = ar.edit_bones[PADRE[n]]
    bpy.ops.object.mode_set(mode='OBJECT'); R = {n: ar.bones[n].matrix_local.copy() for n in orden}
    d.update(esq=ao, reposo=R, orden=orden)
    if lentes: d['lentes'] = _lentes(ao, mp)
    d['boca'] = _boca(ao); boca(d, 0)
    for m in partes:
        a = m.modifiers.new('arm', 'ARMATURE'); a.object = ao; a.use_deform_preserve_volume = m is o
        if m is o: c_ = m.modifiers.new('cs', 'CORRECTIVE_SMOOTH'); c_.iterations = 6; c_.factor = .5; c_.use_only_smooth = False; c_.rest_source = 'ORCO'
    for x in ao.pose.bones: x.rotation_mode = 'QUATERNION'
    return d

def _al_hueso(o, ao, n='cabeza'):
    b = ao.data.bones[n]; o.parent = ao; o.parent_type = 'BONE'; o.parent_bone = n; o.matrix_parent_inverse = (b.matrix_local @ Matrix.Translation((0, b.length, 0))).inverted()
def _elip(n, c, r, m, seg=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1); o = bpy.context.object; o.name = n; o.data.transform(Matrix.Diagonal((*r, 1))); o.location = c; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
BOCA = V(0, -.1585, 1.4735)
def _boca(ao):                                                   # boca abierta para gritar: labio, hueco, lengua y dientes
    ps = [_elip('labio', BOCA, (.0275, .0115, .0235), _mat('labio', (.42, .10, .05), .4)), _elip('hueco', BOCA + V(0, -.0035, 0), (.0232, .0098, .0192), _mat('hueco', (.035, .004, .004), .7)),
          _elip('lengua', BOCA + V(0, -.0085, -.0095), (.0150, .0060, .0080), _mat('lengua', (.62, .10, .08), .35)), _elip('dientes', BOCA + V(0, -.0098, .0125), (.0155, .0045, .0042), _mat('diente', (.85, .82, .76), .25))]
    for o in ps: _al_hueso(o, ao); o['c'] = tuple(o.location - BOCA)
    return ps
def boca(d, a, ancho=1.):                                        # a: 0 cerrada … 1 grito
    for o in d['boca']:
        o.hide_render = a < .04; c = V(*o['c']); o.scale = (.75 * ancho + .25 * a, .5 + .5 * a, max(a, .01)); o.location = BOCA + V(c.x, c.y, c.z * a - .006 * a)

LZ, LY = 1.552, -.1685                                            # centro de los lentes
def _lentes(ao, mp):
    """Marco fino dorado rectangular con doble puente, como en la imagen."""
    oro = _mat('oro', (.83, .52, .16), .22, Metallic=1.); ps = []
    def redondo(cx, a, b, r, z0):
        q = []
        for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for k in range(6): t = math.radians(a0 + 18 * k); x = cx + sx * (a - r) + r * math.cos(t); q.append((x, LY + 1.44 * x * x - .10 * (z0 - LZ), z0 + sz * (b - r) + r * math.sin(t)))
        return q
    for g in (1, -1):
        ps.append(_tubo('aro', redondo(g * .0385, .0315, .0225, .010, LZ), .00135, oro, True))
        x = .070; y = LY + 1.44 * x * x; ps.append(_tubo('patilla', [(g * x, y, LZ + .013), (g * .080, y + .012, LZ + .013), (g * .097, y + .06, LZ + .012), (g * .1085, .012, LZ + .008), (g * .1085, .035, LZ - .010)], .0014, oro))
    for z in (.0195, .010): ps.append(_tubo('puente', [(x, LY - .002 * math.cos(x * 200), LZ + z) for x in np.linspace(-.0095 if z < .015 else -.022, .0095 if z < .015 else .022, 9)], .0012, oro))
    for o in ps: _al_hueso(o, ao)
    return ps

# ------------------------------------------------------------------ pose
FALTA = [0.]
def ik2(a, c, l1, l2, polo):                                     # rodilla/codo
    v = c - a; FALTA[0] = max(FALTA[0], v.length - l1 - l2); D = min(v.length, (l1 + l2) * .9995); u = v.normalized(); x = (l1 * l1 - l2 * l2 + D * D) / (2 * D); h = math.sqrt(max(l1 * l1 - x * x, 0)); e = (polo - u * polo.dot(u)).normalized(); return a + u * x + e * h, a + u * D, e
CURVA = dict(abierta=(0, 0, 0), punio=(-72, -98, -58), puente=(4, -20, -16), relax=(-14, -24, -16))
def rx(a): return Matrix.Rotation(math.radians(a), 4, 'X')
def rz(a): return Matrix.Rotation(math.radians(a), 4, 'Z')

def posa(d, s):
    """s: pelvis (pos), frente (vector horizontal), inclina°, ladea°, gira_pecho°, mira (punto o None), cabeza (tilt°), estira,
       mano.L/R: (muñeca, dir dedos, dorso), codo.L/R: polo, dedos.L/R: {dedo: (a1,a2,a3,abre)}, pie.L/R: (tobillo, dir punta), rodilla.L/R: polo."""
    R, A = d['reposo'], {}; Z = V(0, 0, 1); f = V(*s['frente']).normalized(); iz = Z.cross(f) * -1; iz = f.cross(Z) * -1            # iz: su izquierda
    L = lambda n: (H[n][1] - H[n][0]).length
    def pon(n, pos, y, z): A[n] = Matrix.Translation(pos) @ marco(y, z).to_4x4(); return pos + y.normalized() * L(n)
    inc, lad, gp = (math.radians(s.get(k, 0)) for k in ('inclina', 'ladea', 'gira_pecho'))
    def tronco(k, g): fr = Matrix.Rotation(gp * g, 3, 'Z') @ f; up = (Z * math.cos(inc * k) + f * math.sin(inc * k)).normalized(); up = Matrix.Rotation(lad * k, 3, f) @ up; return up, fr
    u0, f0 = tronco(s.get('cadera', .45), 0); p = pon('pelvis', V(*s['pelvis']), u0, f0); u1, f1 = tronco(.8, .5); p = pon('col1', p, u1, f1); u2, f2 = tronco(1.08, 1.); p = pon('pecho', p, u2, f2)
    rel = lambda n, pa: A[pa] @ R[pa].inverted() @ R[n]
    # cabeza: mira a un punto
    base = A['pecho'] @ R['pecho'].inverted() @ H['cuello'][0]
    if s.get('mira') is not None:
        m = (V(*s['mira']) - (base + u2 * .20 + f2 * .04)).normalized(); up = (Z * .75 + u2 * .25); up = (up - m * up.dot(m)).normalized(); up = Matrix.Rotation(math.radians(s.get('cabeza', 0)), 3, m) @ up
    else: m, up = f2, u2
    q = pon('cuello', base, (u2 * .55 + up * .45), (f2 + m)); pon('cabeza', q, up, m)
    for S, g in (('L', 1), ('R', -1)):
        A['clav.' + S] = rel('clav.' + S, 'pecho'); h = s.get('hombro.' + S)
        if h: A['clav.' + S] = A['clav.' + S] @ rx(h[0]) @ rz(g * h[1])
        a = A['clav.' + S] @ R['clav.' + S].inverted() @ H['brazo.' + S][0]; mu, dd, dor = (V(*x) for x in s['mano.' + S])
        co, fin, e = ik2(a, mu, L('brazo.' + S), L('ante.' + S), V(*s['codo.' + S])); u = (fin - a); n = ((-e).cross(u) if g > 0 else u.cross(-e)).normalized()
        A['brazo.' + S] = Matrix.Translation(a) @ marco(co - a, n).to_4x4(); dz = marco(dd, dor).col[2]; n2 = (n * .55 + dz * .45); n2 = n2 if n2.length > .2 else n; A['ante.' + S] = Matrix.Translation(co) @ marco(fin - co, n2).to_4x4()
        A['mano.' + S] = Matrix.Translation(fin) @ marco(dd, dor).to_4x4()
        cu = s.get('dedos.' + S, {})
        for n in mano.DEDOS:
            if n == 'pulgar' and 'pulgar_dir' in cu:            # pulgar por direcciones (dedos, pulgar, dorso) en ejes de la mano
                M = A['mano.' + S]; X, Y_, Z_ = (M.to_3x3().col[i].copy() for i in range(3)); pa = M @ R['mano.' + S].inverted() @ H['pulgar1.' + S][0]
                for i, (a_, b_, c_) in enumerate(cu['pulgar_dir']): y = (Y_ * a_ + X * g * b_ + Z_ * c_).normalized(); A[f'pulgar{i+1}.{S}'] = Matrix.Translation(pa) @ marco(y, X * g * .8 + Z_ * .6 - Y_ * c_).to_4x4(); pa = pa + y * L(f'pulgar{i+1}.{S}')
                continue
            t = cu.get(n, cu.get('*', (-14, -24, -16, 0))); ab = t[3] if len(t) > 3 else 0; pa = 'mano.' + S
            for i in range(3):
                b = f'{n}{i+1}.{S}'; A[b] = rel(b, pa) @ (rz(-g * ab) if i == 0 else Matrix()) @ rx(t[i])
                if n == 'pulgar' and i == 0 and len(t) > 4: A[b] = A[b] @ Matrix.Rotation(math.radians(g * t[4]), 4, 'Y')
                pa = b
        hp = A['pelvis'] @ R['pelvis'].inverted() @ H['muslo.' + S][0]; to, pu = (V(*x) for x in s['pie.' + S]); ro, tf, e = ik2(hp, to, L('muslo.' + S), L('pierna.' + S), V(*s['rodilla.' + S]))
        A['muslo.' + S] = Matrix.Translation(hp) @ marco(ro - hp, e).to_4x4(); A['pierna.' + S] = Matrix.Translation(ro) @ marco(tf - ro, (e + V(*pu)) * .5).to_4x4(); A['pie.' + S] = Matrix.Translation(tf) @ marco(V(*pu) - Z * .48, Z).to_4x4()
    for n in d['orden']:
        pa = PADRE.get(n); r = R[n] if pa is None else R[pa].inverted() @ R[n]; P = A[n] if pa is None else A[pa].inverted() @ A[n]; d['esq'].pose.bones[n].matrix_basis = r.inverted() @ P
    d['A'] = A; return A

def T_():                                                        # pose T, igual a la imagen
    s = dict(pelvis=(0, .03, .88), frente=(0, -1, 0), cadera=1)
    for S, g in (('L', 1), ('R', -1)): s.update({'mano.' + S: ((g * MUN.x, MUN.y, MUN.z), (g, 0, 0), (0, 0, 1)), 'codo.' + S: (0, 1, .05), 'dedos.' + S: {'*': (0, -4, -4, 0)}, 'pie.' + S: ((g * .183, .045, .105), (g * .14, -1, 0)), 'rodilla.' + S: (g * .1, -1, 0)})
    return s
