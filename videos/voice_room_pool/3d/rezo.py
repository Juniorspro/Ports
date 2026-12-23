"""Rezo, el dino naranja (bpy). Importarlo no hace nada.

    d = crea(glb)                 # d['raiz'] ubica y gira; mira hacia -Y; pies en z=0
    luces(d)                      # principal, relleno y contras; siguen a la raíz
    confundido(d, t)              # plano S11, t de 0 a 1,393
    risa(d, t)                    # festejo en ciclo, un salto cada 0,3483 s
    pos, mira = camara_s11()      # con d['raiz'] en LUGAR_S11 y lente 45

Las funciones de actuación ponen la pose completa para ese t: no guardan estado.
Ejes del cuerpo: -Y adelante, +X su izquierda (derecha de pantalla), Z arriba. Metros y grados.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

ALTO = 1.45
PULSO = 0.3483
LUGAR_S11 = (1.15, -.35, 0)
_ATRAS = .27                     # corre el cuerpo para que el origen quede entre los pies
_CENTRO_BOCA = (0, -.33, 1.14)   # desde acá se ve el surco de la boca una sola vez
_SURCO = (-0.5687, 0.2526, 0.1382, -0.0616)   # tangente de elevación del surco según azimut (par)
_COMISURA = math.radians(68)

V = lambda *a: Vector(a)

# ---------------------------------------------------------------- huesos

# nombre: (padre, cabeza, cola, radio para repartir pesos); lado derecho = -x
_CENTRO = {
    'maestro':   (None, (0, -.25, 0), (0, -.25, .15), 0),
    'pelvis':    ('maestro', (0, -.13, .36), (0, -.16, .50), .29),
    'col1':      ('pelvis', (0, -.16, .50), (0, -.20, .63), .29),
    'col2':      ('col1', (0, -.20, .63), (0, -.25, .76), .24),
    'col3':      ('col2', (0, -.25, .76), (0, -.27, .87), .20),
    'cuello':    ('col3', (0, -.27, .87), (0, -.27, .98), .19),
    'cabeza':    ('cuello', (0, -.27, .98), (0, -.36, 1.30), .25),
    'mandibula': ('cabeza', (0, -.432, 1.105), (0, -.545, 1.0), 0),
    'cola1':     ('pelvis', (-.01, .00, .40), (-.04, .16, .35), .17),
    'cola2':     ('cola1', (-.04, .16, .35), (-.105, .32, .28), .14),
    'cola3':     ('cola2', (-.105, .32, .28), (-.17, .46, .25), .11),
    'cola4':     ('cola3', (-.17, .46, .25), (-.24, .60, .265), .09),
    'cola5':     ('cola4', (-.24, .60, .265), (-.33, .755, .38), .06),
}
_LADO = {
    'clav':   ('col3', (-.06, -.27, .82), (-.20, -.28, .80), .13),
    'brazo':  ('clav', (-.20, -.28, .80), (-.355, -.29, .73), .062),
    'ante':   ('brazo', (-.355, -.29, .73), (-.49, -.305, .69), .056),
    'mano':   ('ante', (-.49, -.305, .69), (-.585, -.305, .685), .062),
    'ind1':   ('mano', (-.600, -.306, .724), (-.640, -.306, .728), .031),
    'ind2':   ('ind1', (-.640, -.306, .728), (-.680, -.306, .731), .030),
    'med1':   ('mano', (-.595, -.306, .656), (-.635, -.306, .652), .031),
    'med2':   ('med1', (-.635, -.306, .652), (-.675, -.306, .650), .030),
    'men1':   ('mano', (-.570, -.306, .612), (-.600, -.306, .597), .029),
    'men2':   ('men1', (-.600, -.306, .597), (-.632, -.306, .583), .028),
    'pul1':   ('mano', (-.545, -.306, .748), (-.562, -.306, .778), .031),
    'pul2':   ('pul1', (-.562, -.306, .778), (-.578, -.306, .805), .028),
    'muslo':  ('pelvis', (-.20, -.16, .37), (-.225, -.205, .235), .15),
    'canilla': ('muslo', (-.225, -.205, .235), (-.255, -.20, .10), .13),
    'pie':    ('canilla', (-.255, -.20, .10), (-.30, -.40, .045), .10),
}


def _huesos():
    h = dict(_CENTRO)
    for n, (p, a, b, r) in _LADO.items():
        for s, sg in (('.D', 1), ('.I', -1)):
            padre = p + s if p in _LADO else p
            h[n + s] = (padre, (a[0] * sg, *a[1:]), (b[0] * sg, *b[1:]), r)
    return h


# ---------------------------------------------------------------- malla

def _suave(x, a=0., b=1.):
    x = np.clip((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)


def _laplace(P, F):
    """Laplaciano por cotangentes (disperso, positivo) y área por vértice."""
    from scipy.sparse import coo_matrix, diags
    n = len(P)
    I, J, W = [], [], []
    area = np.zeros(n)
    for k in range(3):
        i, j, o = F[:, k], F[:, (k + 1) % 3], F[:, (k + 2) % 3]
        u, v = P[i] - P[o], P[j] - P[o]
        cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-12
        c = np.clip((u * v).sum(1) / cr, .05, 6) / 2
        I += [i, j]
        J += [j, i]
        W += [c, c]
        np.add.at(area, i, cr / 6)
    A = coo_matrix((np.concatenate(W), (np.concatenate(I), np.concatenate(J))), (n, n)).tocsr()
    return diags(np.asarray(A.sum(1)).ravel()) - A, area


def _normales(P, F):
    f = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    N = np.zeros_like(P)
    for k in range(3):
        np.add.at(N, F[:, k], f)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def _lee(glb):
    """Malla del glb unida por posición, escalada y mirando a -Y, con color por vértice."""
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    o = next(o for o in nuevos if o.type == 'MESH')
    me = o.data
    n = len(me.vertices)
    P = np.empty(n * 3)
    me.vertices.foreach_get('co', P)
    P = P.reshape(-1, 3)
    m = len(me.loops)
    F, UV = np.empty(m, int), np.empty(m * 2)
    me.loops.foreach_get('vertex_index', F)
    me.uv_layers[0].data.foreach_get('uv', UV)
    F, UV = F.reshape(-1, 3), UV.reshape(-1, 3, 2)
    mt = me.materials[0]
    img = next(q.image for q in mt.node_tree.nodes if q.type == 'TEX_IMAGE'
               and any(l.to_socket.name == 'Base Color' for l in q.outputs[0].links))
    an, al = img.size
    px = np.empty(an * al * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(al, an, 4)
    c = px[(UV[..., 1] * al).astype(int).clip(0, al - 1),
           (UV[..., 0] * an).astype(int).clip(0, an - 1), :3].astype(float)
    del px
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    e = ALTO / (P[:, 2].max() - P[:, 2].min())
    P = np.c_[P[:, 1], -P[:, 0], P[:, 2] - P[:, 2].min()] * e
    _, prim, inv = np.unique(np.round(P, 5), axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    P, F = P[prim], inv[F]
    C = np.zeros_like(P)
    C[F.ravel()] = c.reshape(-1, 3)
    for q in nuevos:
        bpy.data.objects.remove(q)
    return P, F, UV, C, mt


def _tapa_ojos(P, F, C):
    """Alisa la cuenca y saca lo pintado: los ojos van aparte."""
    from scipy.sparse.linalg import spsolve
    L, area = _laplace(P, F)
    from scipy.sparse import diags
    B = L @ diags(1 / area) @ L
    limpio = np.zeros(len(P))
    for sg in (-1, 1):
        dist = np.linalg.norm((P - (sg * .272, -.451, 1.214)) * (1, 1, 1), axis=1)
        q = np.flatnonzero(dist < .089)
        f = np.setdiff1d(np.arange(len(P)), q)
        P[q] = spsolve(B[q][:, q].tocsc(), -(B[q][:, f] @ P[f]))
        C[q] = spsolve(L[q][:, q].tocsc(), -(L[q][:, f] @ C[f]))
        limpio[q] = 1
    return P, C, limpio


def _grafo(n, F):
    """Laplaciano parejo (sin pesos), aguanta mallas plegadas."""
    from scipy.sparse import coo_matrix, diags
    e = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1), axis=0)
    A = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (n, n)).tocsr()
    g = np.asarray(A.sum(1)).ravel()
    return diags(np.ones(n)) - diags(1 / np.maximum(g, 1)) @ A


def _placa(P, F):
    """Matriz de placa delgada: reparte un corrimiento sin arrugas."""
    from scipy.sparse import diags
    L, area = _laplace(P, F)
    return (L @ diags(1 / np.maximum(area, 1e-9)) @ L).tocsr()


def _tapa_surco(P, F, C, limpio):
    """Rellena el pliegue de la boca con una lámina lisa: los labios se hacen después."""
    from scipy.sparse import identity
    from scipy.sparse.linalg import spsolve
    h, a = _sobre(P)
    d = np.linalg.norm(P - np.array(_CENTRO_BOCA), axis=1)
    banda = (np.abs(h) < .032) & (np.abs(a) < math.radians(83)) & (d < .33)
    q = np.flatnonzero(banda)
    f = np.setdiff1d(np.arange(len(P)), q)
    L = _grafo(len(P), F).tocsr()
    B = (L.T @ L).tocsr()
    P[q] = spsolve(B[q][:, q].tocsc(), -(B[q][:, f] @ P[f]))
    C[banda] = np.median(C[(P[:, 2] > 1.0) & (limpio == 0) & (C[:, 0] > .5)], axis=0)
    limpio[banda] = 1
    # bajo los ojos, un planchado: que ningún vértice asome por delante
    A = identity(len(P)) - L                       # promedio de los vecinos
    for sg in (-1, 1):
        z = np.linalg.norm(P - (sg * .272, -.451, 1.214), axis=1)
        w = (1 - _suave(z, .085, .125))[:, None] * .6
        for _ in range(12):
            P = P * (1 - w) + (A @ P) * w
    return P, C, limpio


def _pliegue(P):
    """Marca el pliegue: hocico salido y mentón, con el fondo en el radio que tenía el modelo."""
    h, a = _sobre(P)
    v = P - np.array(_CENTRO_BOCA)
    d = np.linalg.norm(v, axis=1)
    ra = np.interp(np.degrees(np.abs(a)), (0, 20, 40, 56, 64, 70, 83),
                   (.250, .250, .257, .264, .274, .285, .291))
    w = np.where(h > 0, 1 - _suave(h, 0, .026), 1 - _suave(-h, .004, .040))
    w = w * (d < .36) * (1 - _suave(np.degrees(np.abs(a)), 62, 76))
    return P + v / d[:, None] * (np.minimum(ra - d, 0) * w)[:, None]


def _pesos(P, F, hs):
    """Reparto por difusión de calor: cada vértice elige su hueso y se funde con los vecinos."""
    from scipy.sparse import diags
    from scipy.sparse.linalg import splu
    noms = [n for n, h in hs.items() if h[3] > 0]
    D = np.empty((len(P), len(noms)))
    for i, n in enumerate(noms):
        _, a, b, r = hs[n]
        a, b = np.array(a), np.array(b)
        ab = b - a
        t = np.clip((P - a) @ ab / (ab @ ab), 0, 1)
        q = np.linalg.norm(P - a - t[:, None] * ab, axis=1) / r
        lado = -1 if n.endswith('.D') else 1 if n.endswith('.I') else 0
        if lado:                                   # cada lado con lo suyo
            q = q + 50 * (P[:, 0] * lado < .01)
        if n.startswith(('muslo', 'canilla', 'pie')):
            q = q + 50 * (P[:, 2] > .42)
        if n.startswith(('ind', 'med', 'men', 'pul')):
            q = q + 50 * (np.abs(P[:, 0]) < .53)
        if n.startswith('clav'):
            q = q * 1.25
        D[:, i] = q
    cual = D.argmin(1)
    r = np.array([hs[n][3] for n in noms])[cual]
    L, area = _laplace(P, F)
    H = diags(area * 1.6 / r ** 2)                 # fundido proporcional al grosor
    p = np.zeros_like(D)
    p[np.arange(len(P)), cual] = 1
    W = np.clip(splu((L + H).tocsc()).solve(H @ p), 0, None)
    W[W < .01] = 0
    for n, sg in (('pie.D', -1), ('pie.I', 1)):    # la suela va entera con el pie
        w = (1 - _suave(P[:, 2], .06, .12)) * (P[:, 0] * sg > .03) * (P[:, 1] < .0)
        W *= (1 - w)[:, None]
        W[:, noms.index(n)] += w
    return noms, W / W.sum(1, keepdims=True)


def _afina(P, F, UV, dat, k=.7):
    """Un nivel de subdivisión con curvatura (Phong); interpola los datos por vértice."""
    N = _normales(P, F)
    e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), axis=1)
    u, inv = np.unique(e, axis=0, return_inverse=True)
    inv = inv.ravel().reshape(3, -1) + len(P)
    a, b = P[u[:, 0]], P[u[:, 1]]
    na, nb = N[u[:, 0]], N[u[:, 1]]
    m = (a + b) / 2
    pa = m - ((m - a) * na).sum(1, keepdims=True) * na
    pb = m - ((m - b) * nb).sum(1, keepdims=True) * nb
    P2 = np.r_[P, m * (1 - k) + (pa + pb) / 2 * k]
    dat = [np.concatenate([q, (q[u[:, 0]] + q[u[:, 1]]) / 2]) for q in dat]
    A, B_, C_ = F.T
    ab, bc, ca = inv
    F2 = np.concatenate([np.c_[A, ab, ca], np.c_[ab, B_, bc], np.c_[ca, bc, C_], np.c_[ab, bc, ca]])
    ua, ub, uc = UV[:, 0], UV[:, 1], UV[:, 2]
    x, y, z = (ua + ub) / 2, (ub + uc) / 2, (uc + ua) / 2
    UV2 = np.concatenate([np.stack(q, 1) for q in ((ua, x, z), (x, ub, y), (z, y, uc), (x, y, z))])
    return P2, F2, UV2, dat


def _corta_boca(P, F, UV, dat):
    """Corta la malla siguiendo el surco y separa los labios. Devuelve la fila de cada labio."""
    s, azi = _sobre(P)
    zona = (np.abs(azi) < math.radians(80)) & (np.abs(s) < .06)
    s = np.where(zona & (np.abs(s) < .0010), np.where(s < 0, -.0010, .0010), s)   # sin toques justos
    sel = zona[F].all(1)
    P, dat, UV = list(P), [list(q) for q in dat], np.asarray(UV)
    nuevo, S, vec = {}, list(s), {}

    def corte(i, j):
        k = (min(i, j), max(i, j))
        t = S[k[0]] / (S[k[0]] - S[k[1]])
        if k not in nuevo:
            nuevo[k] = len(P)
            P.append(P[k[0]] * (1 - t) + P[k[1]] * t)
            S.append(0.)
            for q in dat:
                q.append(q[k[0]] * (1 - t) + q[k[1]] * t)
        return nuevo[k], (t if i == k[0] else 1 - t)

    F2, U2 = [], []
    for f, uv, z in zip(F, UV, sel):
        a = [S[i] for i in f]
        if not z or min(a) >= 0 or max(a) <= 0:
            F2.append(tuple(f))
            U2.append(uv)
            continue
        poli = {1: [], -1: []}
        for k in range(3):
            i, j = f[k], f[(k + 1) % 3]
            for lado in (1, -1):
                if a[k] * lado >= 0:
                    poli[lado].append((i, uv[k]))
            if a[k] * a[(k + 1) % 3] < 0:
                n, t = corte(i, j)
                q = (n, uv[k] * (1 - t) + uv[(k + 1) % 3] * t)
                poli[1].append(q)
                poli[-1].append(q)
        x, y = sorted({q[0] for q in poli[1]} & {q[0] for q in poli[-1]})
        vec.setdefault(x, []).append(y)
        vec.setdefault(y, []).append(x)
        for q in poli.values():
            for k in range(1, len(q) - 1):
                F2.append((q[0][0], q[k][0], q[k + 1][0]))
                U2.append(np.array([q[0][1], q[k][1], q[k + 1][1]]))
    # triángulos vecinos con un borde partido: se parten también, para que no quede grieta
    F3, U3 = [], []
    for f, uv in zip(F2, U2):
        for k in range(3):
            i, j, o = f[k], f[(k + 1) % 3], f[(k + 2) % 3]
            c = (min(i, j), max(i, j))
            if c in nuevo:
                t = S[i] / (S[i] - S[j])
                m = uv[k] * (1 - t) + uv[(k + 1) % 3] * t
                F3 += [(i, nuevo[c], o), (nuevo[c], j, o)]
                U3 += [np.array([uv[k], m, uv[(k + 2) % 3]]), np.array([m, uv[(k + 1) % 3], uv[(k + 2) % 3]])]
                break
        else:
            F3.append(f)
            U3.append(uv)
    P, F, UV, S = np.array(P), np.array(F3), np.array(U3), np.array(S)
    dat = [np.array(q) for q in dat]
    # labio: la cadena del corte que pasa por el frente, hasta las comisuras
    azi = _sobre(P)[1]
    ini = min(vec, key=lambda i: abs(azi[i]))
    puntas = []
    for j in vec[ini]:
        fila, ant = [j], ini
        while abs(azi[fila[-1]]) < _COMISURA:
            sig = [k for k in vec[fila[-1]] if k != ant]
            if not sig:
                break
            ant = fila[-1]
            fila.append(sig[0])
            if len(fila) > 2000:
                raise RuntimeError('el corte de la boca da vueltas')
        puntas.append(fila)
    if azi[puntas[0][-1]] > 0:
        puntas.reverse()
    en = np.array(puntas[0][::-1] + [ini] + puntas[1])
    medio = en[1:-1]
    copia = np.full(len(P), -1)
    copia[medio] = len(P) + np.arange(len(medio))
    P = np.r_[P, P[medio]]
    S = np.r_[S, S[medio]]
    dat = [np.concatenate([q, q[medio]]) for q in dat]
    cen = S[F].sum(1)
    abajo = cen < 0
    F[abajo] = np.where(copia[F[abajo]] >= 0, copia[F[abajo]], F[abajo])
    labio_a = en
    labio_b = np.r_[en[0], copia[medio], en[-1]]
    return P, F, UV, dat, labio_a, labio_b


def _curva_en(C, s):
    """Punto de la curva C (n×3) en s de -1 a 1 (por largo)."""
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    l = l / l[-1] * 2 - 1
    return np.stack([np.interp(s, l, C[:, k]) for k in range(3)], -1)


def _sobre(P):
    """(altura sobre la línea de la boca, azimut) vistos desde el centro de la boca."""
    x, y, z = (P - np.array(_CENTRO_BOCA)).T
    r = np.hypot(x, y) + 1e-9
    a = np.arctan2(x, -y)
    b = np.minimum(np.abs(a), math.radians(74)) ** 2
    return z - r * (_SURCO[0] + b * (_SURCO[1] + b * (_SURCO[2] + b * _SURCO[3]))), a


def _cerca(P, C):
    """(s, distancia) de cada punto a la curva C."""
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    l = l / l[-1] * 2 - 1
    mejor, s = np.full(len(P), 9.), np.zeros(len(P))
    for a, b, la, lb in zip(C[:-1], C[1:], l[:-1], l[1:]):
        ab = b - a
        t = np.clip((P - a) @ ab / (ab @ ab + 1e-12), 0, 1)
        q = np.linalg.norm(P - a - t[:, None] * ab, axis=1)
        m = q < mejor
        mejor[m], s[m] = q[m], (la + (lb - la) * t)[m]
    return s, mejor


def _bolsa(P, la, lb):
    """Interior de la boca: dos láminas que nacen de los labios y se juntan al fondo."""
    fondo = np.array([0, -.335, 1.085])
    pasos = (0, .05, .22, .45, .72, .92)
    vs, filas = [], []
    for fila, sg in ((la, 1), (lb, -1)):
        q = P[fila]
        anillos = [fila]
        q = _curva_en(q, np.linspace(-.90, .90, len(q)))      # lejos de las comisuras
        for t in pasos[1:]:
            c = q + (fondo + (q - fondo) * (.55, .2, .2) - q) * t
            c = c + np.array([0, 0, .040 if sg > 0 else -.022]) * math.sin(math.pi * min(max(t - .05, 0), .8)) * \
                (1 - np.linspace(-1, 1, len(q))[:, None] ** 2)
            anillos.append(len(P) + sum(map(len, vs)) + np.arange(len(q)))
            vs.append(c)
        filas.append(anillos)
    F, idx = [], []
    for anillos, sg in zip(filas, (1, -1)):
        for k in range(len(anillos) - 1):
            a, b = anillos[k], anillos[k + 1]
            for i in range(len(a) - 1):
                for t in ((a[i], a[i + 1], b[i + 1]), (a[i], b[i + 1], b[i])):
                    if len(set(t)) == 3:
                        F.append(t if sg > 0 else t[::-1])
                        idx.append(1)
    a, b = filas[0][-1], filas[1][-1]
    for i in range(len(a) - 1):                    # cierra el fondo
        F += [(a[i], a[i + 1], b[i + 1]), (a[i], b[i + 1], b[i])]
        idx += [1, 1]
    nv = np.concatenate(vs)
    n = len(la)
    prof = np.concatenate([np.full(n, t) for _ in (0, 1) for t in pasos[1:]])
    baja = np.repeat([0, 1], n * (len(pasos) - 1))
    s = np.tile(np.linspace(-1, 1, n), 2 * (len(pasos) - 1))
    return nv, np.array(F), np.array(idx), prof, baja, s


def _lengua():
    """Lengua: elipsoide chato con surco."""
    n, m = 20, 14
    v, f = [], []
    for i in range(m + 1):
        a = math.pi * i / m
        for j in range(n):
            b = 2 * math.pi * j / n
            x, y, z = math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)
            z -= .30 * math.exp(-(x / .22) ** 2) * max(z, 0)
            v.append((x, y, z))
    for i in range(m):
        for j in range(n):
            a, b = i * n + j, i * n + (j + 1) % n
            f += [(a, a + n, b + n), (a, b + n, b)]
    v = np.array(v) * (.105, .082, .030)
    g = math.atan(.6)
    R = np.array(Matrix.Rotation(g, 3, 'X'))
    return v @ R.T + (0, -.455, 1.058), np.array(f)


def _material(mt):
    """Arcilla mate-satinada; donde 'limpio' vale 1 manda el color por vértice."""
    nt = mt.node_tree
    b = nt.nodes['Principled BSDF']
    for k in ('Metallic', 'Roughness'):
        for l in list(b.inputs[k].links):
            nt.links.remove(l)
    b.inputs['Metallic'].default_value = 0
    b.inputs['Roughness'].default_value = .5
    b.inputs['Specular IOR Level'].default_value = .4
    tex = b.inputs['Base Color'].links[0].from_socket
    limpio = nt.nodes.new('ShaderNodeAttribute')
    limpio.attribute_name = 'limpio'
    piel = nt.nodes.new('ShaderNodeAttribute')
    piel.attribute_name = 'piel'
    mez = nt.nodes.new('ShaderNodeMix')
    mez.data_type = 'RGBA'
    f = next(i for i in mez.inputs if i.name == 'Factor' and i.type == 'VALUE')
    ca, cb = [i for i in mez.inputs if i.type == 'RGBA']
    nt.links.new(limpio.outputs['Fac'], f)
    nt.links.new(tex, ca)
    nt.links.new(piel.outputs['Color'], cb)
    # línea de la boca: nítida, se calcula por píxel con la distancia al labio
    li = nt.nodes.new('ShaderNodeAttribute')
    li.attribute_name = 'linea'
    ran = nt.nodes.new('ShaderNodeMapRange')
    ran.interpolation_type = 'SMOOTHSTEP'
    for k, v in (('From Min', .0042), ('From Max', .0080), ('To Min', 1.), ('To Max', 0.)):
        ran.inputs[k].default_value = v
    nt.links.new(li.outputs['Fac'], ran.inputs['Value'])
    me2 = nt.nodes.new('ShaderNodeMix')
    me2.data_type = 'RGBA'
    f2 = next(i for i in me2.inputs if i.name == 'Factor' and i.type == 'VALUE')
    c2, c3 = [i for i in me2.inputs if i.type == 'RGBA']
    nt.links.new(ran.outputs[0], f2)
    nt.links.new(next(q for q in mez.outputs if q.type == 'RGBA'), c2)
    c3.default_value = (.045, .009, .002, 1)
    nt.links.new(next(q for q in me2.outputs if q.type == 'RGBA'), b.inputs['Base Color'])
    nm = next((q for q in nt.nodes if q.type == 'NORMAL_MAP'), None)
    if nm:
        r = nt.nodes.new('ShaderNodeMath')
        r.operation = 'SUBTRACT'
        r.inputs[0].default_value = 1
        nt.links.new(limpio.outputs['Fac'], r.inputs[1])
        nt.links.new(r.outputs[0], nm.inputs['Strength'])
    mt.name = 'rezo_piel'
    return mt


def _mat(nombre, color, rough, emision=0, coat=0):
    m = bpy.data.materials.get(nombre)
    if m:
        return m
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    c = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Coat Roughness'].default_value = .05
    if emision:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = emision
    return m


def _malla(nombre, P, F, mats, idx=None):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata(P.tolist() if hasattr(P, 'tolist') else P, [], np.asarray(F).tolist())
    for m in mats:
        me.materials.append(m)
    if idx is not None:
        me.polygons.foreach_set('material_index', np.asarray(idx, np.int32))
    me.shade_smooth()
    return me


# ---------------------------------------------------------------- armado

def crea(glb, taco=True):
    """Importa a Rezo, lo escala a 1,45 m y arma esqueleto y cara. Devuelve el dict del personaje."""
    hs = _huesos()
    P, F, UV, C, mt = _lee(glb)
    P, C, limpio = _tapa_ojos(P, F, C)
    P, C, limpio = _tapa_surco(P, F, C, limpio)
    noms, W = _pesos(P, F, hs)
    dat = [W, C, limpio]
    for _ in range(2):
        P, F, UV, dat = _afina(P, F, UV, dat)
    P = _pliegue(P)
    cabeza_f = F[(P[F][:, :, 2] > .97).all(1)]
    piel_cabeza = (P.copy(), cabeza_f, _normales(P, F))
    P, F, UV, dat, la, lb = _corta_boca(P, F, UV, dat)
    W, C, limpio = dat
    boca = P[la].copy()

    # labios: hundidos un poco y con una luz mínima que dibuja la línea
    x = np.linspace(-1, 1, len(la))[:, None]
    luz = .0021 * np.sqrt(np.clip(1 - np.abs(x) ** 6, 0, 1))
    P[la] += luz * (0, 0, 1)
    P[lb[1:-1]] -= (luz * (0, 0, 1))[1:-1]

    nv, bf, bi, prof, baja, bs = _bolsa(P, la, lb)
    lv, lf = _lengua()
    n0, n1 = len(P), len(P) + len(nv)
    F = np.r_[F, bf, lf + n1]
    idx = np.r_[np.zeros(len(UV), int), bi, np.full(len(lf), 2)]
    UV = np.r_[UV, np.zeros((len(bf) + len(lf), 3, 2))]
    P = np.r_[P, nv, lv]
    nT = len(P)

    # pesos: mandíbula alrededor del labio de abajo
    i_cab = noms.index('cabeza')
    W = np.r_[W, np.zeros((nT - n0, W.shape[1]))]
    W[n0:, i_cab] = 1
    s, dist = _cerca(P, boca)
    from scipy.sparse.linalg import splu
    B = _placa(P[:n0], F[(F < n0).all(1)])
    libre = (dist[:n0] < .135) & (P[:n0, 1] < -.25)
    libre[la] = libre[lb] = False
    q = np.flatnonzero(libre)
    mand = np.zeros(nT)
    mand[lb] = 1 - np.linspace(-1, 1, len(lb)) ** 8
    mand[la] = 0
    m1 = splu(B[q][:, q].tocsc()).solve(-(B[q][:, lb] @ mand[lb]))
    mand[q] = np.clip(m1, 0, 1)
    mand[n0:n1] = np.where(baja == 1, 1 - _suave(prof, .35, .95), 0)
    mand[n1:] = 1
    W = np.c_[W * (1 - mand[:, None]), mand]
    noms = noms + ['mandibula']

    C = np.r_[C, np.tile((.62, .15, .004), (nT - n0, 1))]
    limpio = np.r_[limpio, np.ones(nT - n0)]
    cerca = 1 - _suave(dist[:n0], .05, .09)          # cerca de la boca, piel pareja
    sucio = (cerca > 0) & (C[:n0, 0] < .6)
    C[:n0][sucio] = np.median(C[:n0][(cerca > 0) & ~sucio], axis=0)
    limpio[:n0] = np.maximum(limpio[:n0], cerca)
    linea = dist + .010 * np.abs(s) ** 7            # la línea se afina en las comisuras
    linea[n0:] = 1
    mats = [_material(mt), _mat('rezo_boca', '#5E0E14', .55), _mat('rezo_lengua', '#E8566A', .38)]
    me = _malla('rezo', P, F, mats, idx)
    u = me.uv_layers.new(name='UVMap')
    u.data.foreach_set('uv', UV.reshape(-1).astype(np.float32))
    a = me.attributes.new('limpio', 'FLOAT', 'POINT')
    a.data.foreach_set('value', limpio.astype(np.float32))
    a = me.attributes.new('linea', 'FLOAT', 'POINT')
    a.data.foreach_set('value', linea.astype(np.float32))
    a = me.attributes.new('piel', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.c_[C, np.ones(nT)].astype(np.float32).ravel())

    col = bpy.context.scene.collection
    raiz = bpy.data.objects.new('rezo_raiz', None)
    raiz.empty_display_size = .3
    col.objects.link(raiz)
    cuerpo = bpy.data.objects.new('rezo_cuerpo', None)
    cuerpo.location = (0, _ATRAS, 0)
    cuerpo.parent = raiz
    col.objects.link(cuerpo)

    arm = bpy.data.armatures.new('rezo_huesos')
    oa = bpy.data.objects.new('rezo_huesos', arm)
    col.objects.link(oa)
    oa.parent = cuerpo
    oa.hide_render = True
    act = bpy.context.view_layer.objects.active
    bpy.context.view_layer.objects.active = oa
    bpy.ops.object.mode_set(mode='EDIT')
    for n, (p, x, y, r) in hs.items():
        b = arm.edit_bones.new(n)
        b.head, b.tail = x, y
        b.align_roll((0, -1, .001))
        b.parent = arm.edit_bones[p] if p else None
        b.use_deform = r > 0 or n == 'mandibula'
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.context.view_layer.objects.active = act

    o = bpy.data.objects.new('rezo', me)
    col.objects.link(o)
    o.parent = cuerpo
    for i, n in enumerate(noms):
        g = o.vertex_groups.new(name=n)
        for w in np.unique(np.round(W[:, i], 3)):
            if w > 0:
                g.add(np.flatnonzero(np.round(W[:, i], 3) == w).tolist(), float(w), 'REPLACE')
    _formas(o, P, F, boca, la, lb, s, n0, n1, prof)
    q = o.modifiers.new('huesos', 'ARMATURE')
    q.object, q.use_deform_preserve_volume = oa, True
    g = o.vertex_groups.new(name='corrige')
    g.add(np.flatnonzero((P[:n0, 2] < .93) & (P[:n0, 2] > .14)).tolist(), 1, 'REPLACE')
    q = o.modifiers.new('corrige', 'CORRECTIVE_SMOOTH')
    q.factor, q.iterations, q.vertex_group = .5, 6, 'corrige'

    d = {'raiz': raiz, 'cuerpo': cuerpo, 'huesos': oa, 'malla': o, 'hs': hs,
         'reposo': {b.name: b.matrix_local.copy() for b in arm.bones}, 'orden': list(hs)}
    d['piel'] = (BVHTree.FromPolygons([Vector(p) for p in piel_cabeza[0]], piel_cabeza[1].tolist()),
                 piel_cabeza[1], piel_cabeza[0], piel_cabeza[2])
    _piezas_cara(d)
    if taco:
        aqui = os.path.dirname(os.path.abspath(__file__))
        if aqui not in sys.path:
            sys.path.insert(0, aqui)
        import bar
        d['taco'] = bar.taco()
        d['taco'].name = 'taco_rezo'
        d['taco'].parent = cuerpo
        d['taco'].rotation_mode = 'QUATERNION'
    _pon(d, _pose())
    return d


def _formas(o, P, F, boca, la, lb, s, n0, n1, prof):
    """Formas de la boca. Los labios van a su lugar y la piel de alrededor acompaña como lámina elástica."""
    from scipy.sparse.linalg import splu
    _, dist = _cerca(P[:n0], boca)
    B = _placa(P[:n0], F[(F < n0).all(1)])
    libre = (dist < .19) & (P[:n0, 2] > .93) & (P[:n0, 1] < -.20)
    libre[la] = libre[lb] = False
    q = np.flatnonzero(libre)
    lu = splu(B[q][:, q].tocsc())
    Bl = B[q][:, np.r_[la, lb[1:-1]]]
    l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(boca, axis=0), axis=1))]
    l = l / l[-1] * 2 - 1

    def clave(nombre, arriba, abajo=None, recoge=0.):
        """arriba/abajo: corrimiento de cada labio (n×3); recoge: mete la bolsa hacia adentro."""
        abajo = arriba if abajo is None else abajo
        D = np.zeros_like(P)
        D[q] = lu.solve(-(Bl @ np.r_[arriba, abajo[1:-1]]))
        D[la], D[lb] = arriba, abajo
        en = lambda c, w: np.stack([np.interp(w, l, c[:, k]) for k in range(3)], -1)
        m = (n1 - n0) // 2
        for c, z in ((arriba, slice(n0, n0 + m)), (abajo, slice(n0 + m, n1))):
            D[z] = en(c, s[z]) * (1 - .05 * prof[:m])[:, None]
        D[n1:] = abajo.mean(0) * .6
        D[n0:] += (np.array([0, -.36, 1.10]) - P[n0:] - D[n0:]) * recoge
        k = o.shape_key_add(name=nombre)
        k.slider_min, k.slider_max = -1, 2
        k.data.foreach_set('co', (P + D).astype(np.float32).ravel())

    o.shape_key_add(name='Base')
    x = l
    sube = np.array([0, -.35, .94])                # hacia arriba sobre la piel
    # «¿qué?»: boca chica y corrida; ondulada, con una punta más alta
    m = _curva_en(boca, .10 + .67 * x)
    onda = -.006 * x - .028 * x ** 2 + .010 * np.sin(x * math.pi * 1.7) - .002
    fuera = m - np.array(_CENTRO_BOCA)
    fuera /= np.linalg.norm(fuera, axis=1, keepdims=True)
    trompa = (.030 * (1 - x ** 2) + .004)[:, None] * fuera      # sale de abajo del hocico
    clave('torcida', m + onda[:, None] * sube + trompa - boca, recoge=.5)
    # sonrisa más ancha: suben las comisuras
    clave('sonrisa', (np.abs(x) ** 3 * .030)[:, None] * np.array([0, .25, 1]))
    # carcajada: el labio de arriba se levanta
    clave('labio', ((1 - x ** 2) * .026)[:, None] * np.array([0, -.45, 1]), np.zeros((len(x), 3)))


# ---------------------------------------------------------------- cara

_NB, _NA = 17, 13                # lados y arcos del párpado
_NC, _NR = 13, 10                # largo y vuelta de la ceja


def _piezas_cara(d):
    """Ojos, brillos, párpados con su línea y cejas. La forma se calcula en cada cuadro."""
    ma = [_mat('rezo_ojo', '#050506', .16, coat=1), _mat('rezo_brillo', '#FFFFFF', .3, 2.2),
          _mat('rezo_parpado', '#EE7A08', .5), _mat('rezo_linea', '#4A1A04', .6),
          _mat('rezo_ceja', '#9C3F08', .55)]
    # esfera base
    n, m = 28, 18
    a = np.pi * np.arange(m + 1) / m
    b = 2 * np.pi * np.arange(n) / n
    A, B = np.meshgrid(a, b, indexing='ij')
    esf = np.stack([np.sin(A) * np.cos(B), np.sin(A) * np.sin(B), np.cos(A)], -1).reshape(-1, 3)

    def grilla(f, c, cierra=False):
        q = []
        for i in range(f - 1):
            for j in range(c if cierra else c - 1):
                x, y = i * c + j, i * c + (j + 1) % c
                q += [(x, x + c, y + c), (x, y + c, y)]
        return np.array(q)
    fe = grilla(m + 1, n, True)
    fp = grilla(_NA, _NB)
    fl = grilla(_NB, 8, True)
    fc = grilla(_NC, _NR, True)
    d['_esf'] = esf
    partes, idx, base = [], [], 0
    # por lado: ojo, 2 brillos, párpado de arriba y de abajo, sus líneas, ceja
    for f, nv, k in ((fe, len(esf), 0), (fe, len(esf), 1), (fe, len(esf), 1),
                     (fp, _NA * _NB, 2), (fp, _NA * _NB, 2),
                     (fl, _NB * 8, 3), (fl, _NB * 8, 3), (fc, _NC * _NR, 4)):
        partes.append(f + base)
        idx.append(np.full(len(f), k))
        base += nv
    F, idx = np.concatenate(partes), np.concatenate(idx)
    d['ojos'] = {}
    for s in ('D', 'I'):
        o = bpy.data.objects.new('rezo_ojo_' + s, _malla('rezo_ojo_' + s, np.zeros((base, 3)), F, ma, idx))
        bpy.context.scene.collection.objects.link(o)
        o.parent = d['cuerpo']
        g = o.vertex_groups.new(name='cabeza')
        g.add(list(range(base)), 1, 'REPLACE')
        q = o.modifiers.new('huesos', 'ARMATURE')
        q.object = d['huesos']
        d['ojos'][s] = o


def _sup(d, p):
    """Punto y normal suave de la piel de la cabeza más cercanos a p."""
    bvh, F, P, N = d['piel']
    c, _, i, _ = bvh.find_nearest(Vector(p))
    a, b, e = P[F[i]]
    c = np.array(c)
    w = np.array([np.linalg.norm(np.cross(b - c, e - c)), np.linalg.norm(np.cross(e - c, a - c)),
                  np.linalg.norm(np.cross(a - c, b - c))])
    n = (N[F[i]] * w[:, None]).sum(0)
    return c, n / np.linalg.norm(n)


def _tubo(cen, nor, radio, n, chato=1.):
    """Anillos alrededor de una línea."""
    tg = np.gradient(cen, axis=0)
    tg /= np.linalg.norm(tg, axis=1, keepdims=True) + 1e-9
    lat = np.cross(tg, nor)
    lat /= np.linalg.norm(lat, axis=1, keepdims=True) + 1e-9
    a = 2 * np.pi * np.arange(n) / n
    return (cen[:, None] + radio[:, None, None] * (lat[:, None] * np.cos(a)[None, :, None] +
            nor[:, None] * chato * np.sin(a)[None, :, None])).reshape(-1, 3)


def _cara(d, c):
    """Pone ojos, párpados, cejas y boca. c: dict de controles (ver _pose)."""
    esf = d['_esf']
    for s, sg in (('D', -1), ('I', 1)):
        e = c['ojo' + s]
        p0 = np.array([sg * .275, -.452, 1.214])
        # la mirada corre el ojo sobre la piel (adelante, arriba)
        p, nor = _sup(d, p0 + (0, 0, e['sube']))
        for _ in range(4):
            u = np.array([sg * nor[1], -sg * nor[0], 0])        # tangente horizontal hacia el hocico
            p, nor = _sup(d, p + u / np.linalg.norm(u) * e['adelante'] / 4)
        V_ = np.array([0, 0, 1.]) - nor * nor[2]
        V_ /= np.linalg.norm(V_)
        U = np.cross(V_, nor)                       # U apunta hacia el hocico
        U = -U if U[1] > 0 else U
        M = np.stack([U, V_, nor])                  # filas: ejes del ojo
        k = e['grande']
        rad = np.array([.0575 * k, .0655 * k, .034])
        cen = p - nor * (.013 + e['hondo'])
        L = lambda q, r=1.: cen + (q * rad * r) @ M
        partes = [L(esf)]
        # brillos: uno grande arriba y adelante, uno chico abajo
        for (x, y, r) in ((.34, .42, .17), (-.30, -.42, .07)):
            z = math.sqrt(max(0, 1 - x * x - y * y))
            g = math.degrees(math.atan2(y, z))       # se tapa cuando pasa el párpado
            r *= float(_suave(e['parp'] - g, 4, 16) * _suave(g - e['bajo'], 4, 16))
            partes.append(cen + (np.array([x, y, z]) * rad * (.99 if r > .01 else .5) +
                                 esf * (r, r * 1.15, r * .6) * rad.mean()) @ M)
        b = np.linspace(-np.pi / 2, np.pi / 2, _NB)
        lineas = []
        # párpados: casquetes que giran sobre el eje horizontal del ojo
        for borde, fin in ((e['parp'], 165.), (e['bajo'], -165.)):
            a = np.radians(np.linspace(borde, fin, _NA))[:, None]
            tor = np.radians(e['inclina']) * np.sin(b)[None]
            aa = a + tor * np.clip((np.radians(fin) - a) / np.radians(fin - borde), 0, 1)
            q = np.stack([np.sin(b)[None] * np.ones_like(a), np.cos(b)[None] * np.sin(aa),
                          np.cos(b)[None] * np.cos(aa)], -1)
            g = 1.09 - .29 * float(_suave(abs(borde), 108, 126))   # abierto: guardado dentro del ojo
            partes.append(L(q.reshape(-1, 3), g))
            lineas.append((q[0], g))
        for q, g in lineas:
            r = e['linea'] * (1 - .75 * np.abs(np.sin(b)) ** 6)
            partes.append(_tubo(L(q, g + .005), q @ M, r, 8))
        # ceja apoyada sobre la piel
        x = np.linspace(-1, 1, _NC)
        pc, nc = [], []
        for t in x:
            q = p + U * (.064 * t + e['ceja_x']) + V_ * (.092 + e['ceja'] + e['arco'] * (1 - t * t) +
                                                       e['ceja_giro'] * t)
            a_, n_ = _sup(d, q)
            pc.append(a_)
            nc.append(n_)
        pc, nc = np.array(pc), np.array(nc)
        r = .0165 * np.sqrt(np.clip(1 - np.abs(x) ** 3.2, .004, 1)) * (1 - .18 * x)
        partes.append(_tubo(pc + nc * .001, nc, r, _NR, .8))
        o = d['ojos'][s]
        o.data.vertices.foreach_set('co', np.concatenate(partes).astype(np.float32).ravel())
        o.data.update()
    ks = d['malla'].data.shape_keys.key_blocks
    for n in ('torcida', 'sonrisa', 'labio'):
        ks[n].value = c[n]


# ---------------------------------------------------------------- pose

_OJO = dict(hondo=0., linea=.0042, adelante=0., sube=0., grande=1., parp=130., bajo=-130., inclina=0., ceja=0., arco=.012,
            ceja_giro=0., ceja_x=0.)


def _pose():
    """Pose neutra: giros en grados sobre ejes del cuerpo (x cabecea, y ladea, z gira)."""
    return {'giro': {}, 'mueve': {}, 'ikD': None, 'ikI': None, 'cierraD': 0., 'cierraI': 12.,
            'pulgarD': 0., 'pulgarI': 0., 'maestro': None, 'pies': True, 'taco': None,
            'cara': {'ojoD': dict(_OJO), 'ojoI': dict(_OJO), 'torcida': 0., 'sonrisa': 0., 'labio': 0.}}


def _rot(g):
    x, y, z = (math.radians(a) for a in g)
    return Matrix.Rotation(z, 3, 'Z') @ Matrix.Rotation(y, 3, 'Y') @ Matrix.Rotation(x, 3, 'X')


def _marco(f, p, sg):
    """Giro que lleva la mano de reposo a dedos=f y palma=p. sg: -1 derecha, 1 izquierda."""
    f = Vector(f).normalized()
    p = Vector(p)
    p = (p - f * p.dot(f)).normalized()
    t = -f.cross(p) * sg
    A = Matrix((f, p, t)).transposed()
    B = Matrix((V(sg, 0, 0), V(0, -1, 0), V(0, 0, 1))).transposed()
    return A @ B.transposed()


def _hueso_hacia(rep, a, b, polo_rot=None):
    """Matriz de un hueso con cabeza en a y cola en b, con giro mínimo desde 'polo_rot'."""
    R = (polo_rot or Matrix.Identity(3)) @ rep.to_3x3()
    y = R.col[1].normalized()
    q = y.rotation_difference((b - a).normalized())
    M = (q.to_matrix() @ R).to_4x4()
    M.translation = a
    return M


def _dos_huesos(a, c, l1, l2, polo):
    """Codo para ir de a hasta c; estira si no llega. Devuelve (codo, c, estiro)."""
    v = c - a
    D = max(v.length, 1e-6)
    e = max(1., D / ((l1 + l2) * .995))
    l1, l2 = l1 * e, l2 * e
    u = v / D
    D = max(D, abs(l1 - l2) * 1.02 + 1e-4)
    x = (l1 * l1 - l2 * l2 + D * D) / (2 * D)
    y = math.sqrt(max(l1 * l1 - x * x, 0))
    p = polo - u * polo.dot(u)
    return a + u * x + p.normalized() * y, a + u * D, e


def _pon(d, q):
    """Aplica una pose completa (esqueleto, cara y taco)."""
    rep, pb = d['reposo'], d['huesos'].pose.bones
    hs = d['hs']
    M = {'maestro': rep['maestro'].copy()}

    def pega(n, m):
        M[n] = m

    def fk(n):
        p = hs[n][0]
        r = rep[n].to_3x3()
        g = _rot(q['giro'].get(n, (0, 0, 0)))
        loc = (r.transposed() @ g @ r).to_4x4()
        loc.translation = r.transposed() @ Vector(q['mueve'].get(n, (0, 0, 0)))
        M[n] = M[p] @ rep[p].inverted() @ rep[n] @ loc

    lados = {'.D': (-1, q['ikD'], q['cierraD'], q['pulgarD']),
             '.I': (1, q['ikI'], q['cierraI'], q['pulgarI'])}
    for n in d['orden']:
        if n == 'maestro':
            continue
        b, s = n[:-2], n[-2:]
        if s not in lados:
            fk(n)
            continue
        sg, ik, cierra, pul = lados[s]
        if b in ('brazo', 'ante', 'mano') and ik:
            if b == 'brazo':
                p = hs[n][0]
                a = M[p] @ rep[p].inverted() @ rep[n].translation
                R = ik['R']
                muneca = Vector(ik['muneca'])
                l1 = (rep['ante' + s].translation - rep[n].translation).length
                l2 = (rep['mano' + s].translation - rep['ante' + s].translation).length
                codo, fin, est = _dos_huesos(a, muneca, l1, l2, Vector(ik['polo']))
                base = (M[p] @ rep[p].inverted()).to_3x3()
                m1 = _hueso_hacia(rep[n], a, codo, base)
                g1 = m1.to_3x3() @ rep[n].to_3x3().transposed()
                m2 = _hueso_hacia(rep['ante' + s], codo, fin, g1)
                m3 = (R @ rep['mano' + s].to_3x3()).to_4x4()
                m3.translation = fin
                # reparte la torsión de la mano por el antebrazo y el brazo
                eje = (fin - codo).normalized()
                g2 = m2.to_3x3() @ rep['ante' + s].to_3x3().transposed()
                dif = (R @ g2.transposed()).to_quaternion()
                tw = 2 * math.atan2(Vector((dif.x, dif.y, dif.z)).dot(eje), dif.w)
                tw = (tw + math.pi) % (2 * math.pi) - math.pi
                t2 = (Matrix.Rotation(tw * .55, 3, eje) @ m2.to_3x3()).to_4x4()
                t2.translation = codo
                eje1 = (codo - a).normalized()
                t1 = (Matrix.Rotation(tw * .2, 3, eje1) @ m1.to_3x3()).to_4x4()
                t1.translation = a
                E = Matrix.Diagonal((1, est, 1, 1))
                pega('brazo' + s, t1 @ E)
                pega('ante' + s, t2 @ E)
                pega('mano' + s, m3)
            continue
        if b in ('muslo', 'canilla', 'pie') and q['pies']:
            if b == 'muslo':
                p = hs[n][0]
                a = M[p] @ rep[p].inverted() @ rep[n].translation
                paso = Vector(q['mueve'].get('pie' + s, (0, 0, 0)))
                g = _rot(q['giro'].get('pie' + s, (0, 0, 0)))
                tob = rep['pie' + s].translation + paso
                l1 = (rep['canilla' + s].translation - rep[n].translation).length
                l2 = (rep['pie' + s].translation - rep['canilla' + s].translation).length
                rod, fin, est = _dos_huesos(a, tob, l1, l2, V(sg * .25, -1, 0))
                E = Matrix.Diagonal((1, est, 1, 1))
                pega('muslo' + s, _hueso_hacia(rep[n], a, rod) @ E)
                pega('canilla' + s, _hueso_hacia(rep['canilla' + s], rod, fin) @ E)
                m = (g @ rep['pie' + s].to_3x3()).to_4x4()
                m.translation = fin
                pega('pie' + s, m)
            continue
        if b[:3] in ('ind', 'med', 'men'):         # cierre: giran sobre el eje del pulgar
            k = {'ind': 1, 'med': 1.04, 'men': 1.08}[b[:3]]
            q['giro'][n] = (0, 0, -sg * cierra * k * (.84 if b[3] == '1' else 1.16))
        elif b[:3] == 'pul':                       # el pulgar se apoya a lo largo del taco
            q['giro'][n] = (pul, sg * pul * .15, 0) if b[3] == '1' else (pul * .5, sg * pul * .5, 0)
        fk(n)
        if b in ('ind1', 'med1', 'men1') and cierra > 30:   # al cerrar, el dedo se alarga y rodea
            M[n] = M[n] @ Matrix.Diagonal((1, 1 + .25 * _s((cierra - 30) / 50), 1, 1))
    # a los huesos
    mae = q['maestro'] or Matrix.Identity(4)
    for n in d['orden']:
        p = hs[n][0]
        if p is None:
            r = rep[n]
            pb[n].matrix_basis = r.inverted() @ mae @ r
        else:
            pb[n].matrix_basis = (M[p] @ rep[p].inverted() @ rep[n]).inverted() @ M[n]
    d['M'] = {n: mae @ m for n, m in M.items()}
    _cara(d, q['cara'])
    if d.get('taco') and q['taco'] is not None:
        punta, eje = (Vector(x) for x in q['taco'])
        t = d['taco']
        punta, eje = mae @ punta, (mae.to_3x3() @ eje).normalized()
        pie = punta.z - eje.z * 1.45
        if pie < 0:                                # nunca se hunde: resbala en la mano
            punta = punta - eje * (pie / eje.z)
        t.location = punta
        t.rotation_quaternion = eje.to_track_quat('Y', 'X')   # +Y del taco va hacia la punta


# ---------------------------------------------------------------- curvas de tiempo

def _s(x):
    x = min(max(x, 0.), 1.)
    return x * x * x * (x * (6 * x - 15) + 10)


def _claves(t, *ks):
    """Curva por claves (t, valor[, forma]). Formas: s suave, a acelera, f frena, p pasado."""
    if t <= ks[0][0]:
        return ks[0][1]
    for a, b in zip(ks, ks[1:]):
        if t < b[0]:
            x = (t - a[0]) / (b[0] - a[0])
            f = b[2] if len(b) > 2 else 's'
            if f == 'a':
                x = x ** 2.4
            elif f == 'f':
                x = 1 - (1 - x) ** 2.6
            elif f == 'p':                         # llega, se pasa y vuelve
                c = 2.2
                x = 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2
            else:
                x = _s(x)
            return a[1] + (b[1] - a[1]) * x
    return ks[-1][1]


def _pulso(t, c, a, b):
    """Campana entre c-a y c+b con cima en c."""
    if t <= c - a or t >= c + b:
        return 0.
    return _s((t - c + a) / a) if t < c else _s((c + b - t) / b)


# ---------------------------------------------------------------- manos

_AGARRE = V(.586, -.356, .672)                     # punto del taco en la mano de reposo (|x|)


def _mano_taco(punta, eje, alto, f):
    """Muñeca y giro de la mano derecha para que el taco pase por el pliegue de los dedos."""
    punta, eje = Vector(punta), Vector(eje).normalized()
    g = punta - eje * ((punta.z - alto) / eje.z)
    f = Vector(f)
    f = (f - eje * f.dot(eje)).normalized()
    # el eje del taco coincide con el del pulgar
    p = -eje.cross(f) * -1
    R = _marco(f, p, -1)
    if (R @ V(0, 0, 1)).dot(eje) < 0:
        R = _marco(f, -p, -1)
    m = V(-.49, -.305, .69)
    a = V(-_AGARRE.x, _AGARRE.y, _AGARRE.z)
    return {'muneca': g - R @ (a - m), 'R': R}


def camara_s11():
    """(posición, objetivo) del plano S11: lente 45, sensor vertical de 36, 9:16."""
    return (1.165, -2.78, 1.10), (1.165, -.50, .970)


def luces(d):
    """Luces de personaje (principal, relleno y dos contras) que siguen a d['raiz']. Devuelve la lista."""
    sal = []
    for n, p, m, col, w, tam in (
            ('rezo_principal', (-1.0, -2.0, 2.35), (0, -.1, 1.05), (1, .86, .72), 62, .7),
            ('rezo_relleno', (1.5, -2.1, 1.1), (0, -.1, .9), (.86, .62, .92), 30, 1.4),
            ('rezo_contra_a', (1.0, 1.1, 1.9), (0, 0, 1.1), (1, .30, .62), 42, .5),
            ('rezo_contra_b', (-.9, 1.2, 2.1), (0, 0, 1.15), (.35, .72, 1), 34, .5)):
        l = bpy.data.lights.new(n, 'AREA')
        l.color, l.energy, l.shape, l.size = col, w, 'DISK', tam
        o = bpy.data.objects.new(n, l)
        bpy.context.scene.collection.objects.link(o)
        o.parent, o.location = d['raiz'], p
        o.rotation_euler = (Vector(m) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
        o.visible_camera = False
        sal.append(o)
    return sal


# ---------------------------------------------------------------- actuación

def _mezcla(a, b, x):
    """Entre dos manos {'muneca','R','polo'}; x puede pasarse de 1."""
    qa, qb = a['R'].to_quaternion(), b['R'].to_quaternion()
    if qa.dot(qb) < 0:
        qb.negate()
    return {'muneca': Vector(a['muneca']).lerp(Vector(b['muneca']), x),
            'R': qa.slerp(qb, x).to_matrix() if 0 <= x <= 1 else
            (qa.slerp(qb, min(max(x, 0), 1)).to_matrix() if x < 0 else
             (qb @ Quaternion().slerp(qa.inverted() @ qb, x - 1)).to_matrix()),
            'polo': Vector(a['polo']).lerp(Vector(b['polo']), x)}


def _reparte(q, nombres, giro, partes):
    for n, k in zip(nombres, partes):
        g = q['giro'].get(n, (0, 0, 0))
        q['giro'][n] = tuple(a + b * k for a, b in zip(g, giro))


def _cola(q, base, meneo):
    """base: (sube, gira) por hueso; meneo(i) -> (sube, gira) ya retrasado."""
    for i in range(5):
        a, b = meneo(i)
        q['giro']['cola%d' % (i + 1)] = (base[i][0] + a, 0, base[i][1] + b)


# mano libre: colgando al costado / palma arriba
_TERCIO = 10.                      # giro del cuerpo en S11
_LIBRE = {'muneca': V(.318, -.420, .640), 'R': _marco((-.05, -.62, -.70), (-.92, .10, -.10), 1),
          'polo': V(1, .7, -.2)}
_PALMA = {'muneca': V(.318, -.495, .808), 'R': _marco((.60, -.55, .46), (-.22, -.45, .86), 1),
          'polo': V(.35, .35, -1)}


def confundido(d, t, dur=1.393):
    """Mira al que gira, pestañea dos veces, ladea la cabeza y se clava en la cámara."""
    t = t * 1.393 / dur
    q = _pose()
    K = lambda *k: _claves(t, *k)

    # acentos sobre los pulsos del jazz: ladeo en 0,70 y cámara en 1,045
    mira = K((0, -29), (.30, -31), (.52, -30), (.62, -27), (.72, -35), (.86, -33), (.945, -40, 'f'),
             (1.045, -14, 'a'), (1.11, -28, 'f'), (1.19, -23.5), (1.393, -23.5))
    giro = (mira - _TERCIO) / 1.34                 # el cuerpo va un poco girado: 'mira' es contra cámara
    ladeo = K((0, 0), (.50, 0), (.615, 9), (.705, -33, 'a'), (.775, -20), (.85, -25), (.945, -21),
              (1.045, -11), (1.12, -26), (1.20, -21), (1.393, -22.5))
    cabeceo = K((0, 0), (.20, 0), (.25, 3), (.30, 0), (.37, 4), (.44, -1), (.60, 5), (.705, -8), (.80, -4),
                (.945, 8), (1.045, -10), (1.12, -2), (1.22, -5), (1.393, -4))
    estira = K((0, 0), (.52, 0), (.62, -.016), (.70, .022), (.80, .008), (.93, -.014), (1.03, .020),
               (1.12, .002), (1.22, .006), (1.393, .006))
    _reparte(q, ('cuello', 'cabeza'), (cabeceo, ladeo, giro), (.42, .58))
    q['mueve']['cabeza'] = (0, 0, estira)

    q['maestro'] = Matrix.Translation((0, -_ATRAS, 0)) @ Matrix.Rotation(math.radians(_TERCIO), 4, 'Z') @ \
        Matrix.Translation((0, _ATRAS, 0))

    # cuerpo: apoyado en el taco, contrapesa la cabeza
    peso = K((0, -.020), (.50, -.022), (.62, -.028), (.74, -.004), (.90, -.010), (1.05, -.016), (1.393, -.010))
    baja = K((0, -.006), (.52, -.006), (.63, -.020), (.72, -.002), (.90, -.012), (.96, -.020), (1.06, 0),
             (1.16, -.010), (1.393, -.008))
    resp = math.sin(t * 2 * math.pi / 1.6) * .8
    q['mueve']['pelvis'] = (peso, 0, baja)
    q['giro']['pelvis'] = (0, peso * 130, giro * .06)
    _reparte(q, ('col1', 'col2', 'col3'),
             (K((0, 2), (.6, 0), (.72, 5), (.95, 5), (1.06, -3), (1.18, 0), (1.393, 0)) + resp,
              -peso * 60 - ladeo * .26, giro * .28), (.3, .35, .35))

    # taco parado en el piso; la mano derecha lo agarra
    eje = V(-.095 - .008 * _s((t - .55) / .2), -.010, 1).normalized()
    base = V(-.335, -.640, 0)
    q['taco'] = (base + eje * 1.45, eje)
    q['ikD'] = dict(_mano_taco(base + eje * 1.45, eje, .705, (-.62, -.78, 0)), polo=V(-.7, .6, -.8))
    q['cierraD'], q['pulgarD'] = 78, 26

    # mano libre: cuelga, anticipa y sube con la palma para arriba
    x = K((0, 0), (.60, .02), (.72, .10), (.86, .06), (.945, -.10), (1.06, 1.14, 'a'), (1.14, .95), (1.22, 1.0),
          (1.30, 1.05), (1.393, 1.0))
    ik = _mezcla(_LIBRE, _PALMA, x)
    ik['muneca'] = ik['muneca'] + V(.05, -.05, 0) * math.sin(math.pi * min(max(x, 0), 1)) + \
        V(peso * .6, 0, baja * .5)
    q['ikI'] = ik
    q['cierraI'] = K((0, 34), (.93, 44), (1.06, 6), (1.13, 20), (1.393, 14))
    q['pulgarI'] = K((0, 10), (.95, 14), (1.08, -16), (1.393, -10))
    hombro = K((0, 0), (.60, -2), (.72, 4), (.93, -4), (1.055, 20), (1.13, 12), (1.393, 13))
    q['giro']['clav.I'] = (0, -hombro, 0)
    q['giro']['clav.D'] = (0, hombro * .45, 0)

    # cola: levantada hacia la derecha de pantalla, llega tarde a cada acento
    def meneo(i):
        u = t - .055 * (i + 1)
        a = _claves(u, (0, 0), (.50, 2), (.62, -5), (.76, 15), (.88, 5), (.98, 9), (1.10, -9), (1.24, 5), (1.393, 2))
        b = _claves(u, (0, 0), (.50, 0), (.62, 6), (.76, -9), (.92, 7), (1.08, -13), (1.24, 4), (1.393, 0))
        return a * (.6 + .15 * i), b * (.6 + .15 * i)
    _cola(q, [(2, -60), (8, -40), (13, -16), (18, 4), (16, 14)], meneo)

    # cara
    guino = max(_pulso(t, .235, .045, .060), _pulso(t, .375, .045, .070), .9 * _pulso(t, .985, .05, .06))
    duda = K((0, 0), (.36, .10), (.60, .20), (.70, 1.12, 'a'), (.80, 1.0), (1.0, .85), (1.08, 1.12), (1.20, 1.0))
    clava = K((0, 0), (.95, 0), (1.05, 1), (1.393, 1))
    abre = K((0, .4), (.18, .6), (.46, .6), (.60, .1), (.72, 1.), (1.0, .4), (1.08, 1.2), (1.2, .9), (1.393, .9))
    c = q['cara']
    c['torcida'] = 1.05 * duda
    c['sonrisa'] = K((0, .15), (.2, .1), (.6, 0))
    D, I = c['ojoD'], c['ojoI']                     # I (el que se ve): ceja arriba; D: entrecerrado
    I.update(adelante=.022 + .080 * clava, grande=1 + .08 * abre, ceja=.004 + .036 * duda, arco=.012 + .016 * duda,
             ceja_giro=.006 * duda)
    D.update(adelante=.020 + .070 * clava, grande=1 + .03 * abre, ceja=.004 - .014 * duda, arco=.012 - .006 * duda,
             ceja_giro=-.012 * duda)
    for e, p, b in ((I, 130, -130), (D, 130 - 88 * duda, -130 + 45 * duda)):
        e['parp'] = p + (-22 - p) * guino
        e['bajo'] = b + (-24 - b) * guino
        e['ceja'] -= .010 * guino
        e['hondo'], e['linea'] = .009 * guino, .0042 + .0036 * guino
    _pon(d, q)


def risa(d, t):
    """Festejo en ciclo: un salto por pulso; brazo, cola y ladeo cierran cada dos (0,6966 s)."""
    q = _pose()
    f = (t / PULSO) % 1.                           # 0 = toca el piso
    F2 = 2 * math.pi * t / (2 * PULSO)             # ciclo de dos saltos
    C = lambda x, *k: _claves(x % 1., *k)
    u = (f - .24) / .72
    alto = .115 * 4 * u * (1 - u) if 0 < u < 1 else 0.
    aplaste = C(f, (0, 1.03), (.09, .89), (.20, .98), (.30, 1.10), (.58, 1.0), (.90, 1.07), (1, 1.03))
    hunde = C(f, (0, -.012), (.10, -.045), (.24, .004), (.36, .010), (.60, 0), (1, -.012))
    a = 1 / math.sqrt(aplaste)
    q['maestro'] = Matrix.Translation((0, -_ATRAS, alto)) @ Matrix.Rotation(math.radians(8), 4, 'Z') @ \
        Matrix.Diagonal((a, a, aplaste, 1)) @ Matrix.Translation((0, _ATRAS, 0))
    vaiven = math.sin(F2)
    tarde = lambda s: math.sin(F2 - s)

    q['mueve']['pelvis'] = (.016 * vaiven, 0, hunde)
    q['giro']['pelvis'] = (0, 4 * vaiven, 5 * vaiven)
    arco = C(f - .06, (0, 7), (.12, 10), (.34, -7), (.62, -5), (1, 7))
    _reparte(q, ('col1', 'col2', 'col3'), (arco, -5 * vaiven, 0), (.3, .35, .35))
    cab = C(f - .10, (0, -4), (.12, 5), (.36, -13), (.62, -9), (1, -4))
    _reparte(q, ('cuello', 'cabeza'), (cab, 10 * tarde(.45) - 4, -27 + 7 * tarde(.3)), (.42, .58))

    # pies: se despegan, cuelgan y se recogen, uno más que el otro
    aire = _s(u * 3) * _s((1 - u) * 3) if 0 < u < 1 else 0.
    for s, sg in (('.D', 1), ('.I', -1)):
        k = aire * (.6 + .4 * sg * math.cos(F2 / 1))
        q['mueve']['pie' + s] = (-sg * .012 * aire, .02 * k, .045 * k)
        q['giro']['pie' + s] = (24 * k + 8 * aire, 0, 0)

    # brazo libre arriba, saludando
    ola = tarde(.5)
    q['ikI'] = {'muneca': V(.445 + .035 * ola, -.36, .985 + .030 * C(f - .12, (0, -1), (.35, 1), (1, -1))),
                'R': _marco((.42 + .38 * tarde(.95), -.18, .90), (-.10, -1, -.15), 1), 'polo': V(1, .5, -.5)}
    q['cierraI'], q['pulgarI'] = 8 + 10 * tarde(1.3), -12
    q['giro']['clav.I'] = (0, -22, 0)

    # mano derecha con el taco en alto
    eje = V(-.085 + .035 * tarde(.7), -.04, 1).normalized()
    g = V(-.438, -.560, .790 + .022 * C(f - .14, (0, -1), (.35, 1), (1, -1)))
    q['ikD'] = dict(_mano_taco(g + eje * .74, eje, g.z, (-.62, -.78, 0)), polo=V(-.8, .5, -.7))
    q['taco'] = (g + eje * .74, eje)
    q['cierraD'], q['pulgarD'] = 78, 26
    q['giro']['clav.D'] = (0, 10, 0)

    def meneo(i):
        return 6 * math.cos(2 * F2 - .5 * i - .6), 27 * math.sin(F2 - .42 * i) * (.8 + .1 * i)
    _cola(q, [(10, -10), (10, -10), (12, -8), (14, -6), (10, 0)], meneo)

    c = q['cara']
    ja = .5 + .5 * math.cos(2 * F2 - .9)
    q['giro']['mandibula'] = (25 + 11 * ja, 0, 0)
    c['sonrisa'], c['labio'] = 1., .75 + .35 * ja
    for e in (c['ojoD'], c['ojoI']):
        e.update(bajo=52., hondo=.013, linea=.0085, adelante=.075, ceja=.012 + .010 * ja, arco=.020)
    _pon(d, q)
