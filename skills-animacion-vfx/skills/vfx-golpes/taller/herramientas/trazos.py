"""Ayudas para dibujar efectos en Blender (bpy). Dos familias:
  HILOS  -> láminas: cientos de hilos finos que suman luz. Salen como imagen de intensidad (numpy).
  TRAZOS -> mallas: pinceladas rotas con volumen de verdad. Salen como (puntos, caras, tono).
Se usa importándolo desde otro .py; no hace falta abrir la ventana de Blender."""
import bpy, numpy as np, math, os, cv2
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

# ───────── cuentas cortas
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)      # sube suave de 0 a 1 entre a y b
def unit(v): v = np.asarray(v, float); return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-9)
def panza(u, p=.8): return np.sin(np.pi * np.clip(u, 0, 1)) ** p                        # 0 en las puntas, 1 en el medio

# ───────── HILOS (láminas)
def escena(W=256, H=256, muestras=20):
    """cuadro de 2 x 2*H/W unidades visto de frente; x hacia la derecha, y hacia arriba"""
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles
    c.device = 'CPU'; c.samples = muestras; c.use_denoising = False; c.max_bounces = 0; c.transparent_max_bounces = 128; c.use_adaptive_sampling = False
    s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100; s.view_settings.view_transform = 'Raw'
    w = bpy.data.worlds.new('m'); s.world = w; w.use_nodes = True
    if 'Background' in w.node_tree.nodes: w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    d = bpy.data.cameras.new('cam'); d.type = 'ORTHO'; d.ortho_scale = 2. * max(1, H / W); o = bpy.data.objects.new('cam', d); o.location = (0, -10, 0); o.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(o); s.camera = o
    return s

def _suma():
    """material que suma luz sobre lo de atrás; la fuerza viene del atributo 'f' de la malla"""
    m = bpy.data.materials.new('suma'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = t.nodes.new; k = t.links.new
    o, e, r, a, q = n('ShaderNodeOutputMaterial'), n('ShaderNodeEmission'), n('ShaderNodeBsdfTransparent'), n('ShaderNodeAddShader'), n('ShaderNodeAttribute')
    q.attribute_name = 'f'; k(q.outputs['Fac'], e.inputs[1]); k(e.outputs[0], a.inputs[0]); k(r.outputs[0], a.inputs[1]); k(a.outputs[0], o.inputs[0]); return m

def _objeto(nombre, V, F, f, mat=None):
    me = bpy.data.meshes.new(nombre); me.from_pydata(np.asarray(V, float).tolist(), [], np.asarray(F).tolist()); me.attributes.new('f', 'FLOAT', 'POINT').data.foreach_set('value', np.asarray(f, 'f4').ravel())
    if mat: me.materials.append(mat)
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); return o

def hilos(L):
    """L = lista de (puntos (n,2), medio ancho, fuerza). Ancho y fuerza pueden ser un número o uno por punto"""
    V, F, A, b = [], [], [], 0
    for i, (p, w, f) in enumerate(L):
        p = np.asarray(p, float); n = len(p); t = np.gradient(p, axis=0); no = unit(np.stack([-t[:, 1], t[:, 0]], 1)); w = np.broadcast_to(w, n)[:, None]; f = np.broadcast_to(f, n)
        for q in (p - no * w, p, p + no * w): V.append(np.stack([q[:, 0], np.full(n, -.001 * i), q[:, 1]], 1))
        a = np.arange(n - 1)
        for k in (0, 1): F.append(np.stack([b + k * n + a, b + k * n + a + 1, b + (k + 1) * n + a + 1, b + (k + 1) * n + a], 1))
        A += [f * 0, f, f * 0]; b += 3 * n                                              # borde en 0 y centro lleno: el hilo ya sale suave
    return _objeto('hilos', np.concatenate(V), np.concatenate(F), np.concatenate(A), _suma())

def rinde():
    """rinde la escena y devuelve la intensidad (alto, ancho) con la fila 0 arriba. No tiene tope: 5 es cinco veces blanco"""
    s = bpy.context.scene; r = '/tmp/_vfx_%d.exr' % os.getpid(); im = s.render.image_settings; im.file_format = 'OPEN_EXR'; im.color_mode = 'RGBA'; im.color_depth = '32'; s.render.filepath = r
    f, n = os.dup(1), os.open(os.devnull, os.O_WRONLY); os.dup2(n, 1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(f, 1); os.close(n); os.close(f)
    q = bpy.data.images.load(r); a = np.empty(q.size[0] * q.size[1] * 4, 'f4'); q.pixels.foreach_get(a); a = a.reshape(q.size[1], q.size[0], 4)[::-1, :, 0].copy(); bpy.data.images.remove(q); os.remove(r); return a

def halo(I, fuerza=(.34, .22, .13), radio=(.012, .035, .09)):
    """luz alrededor de lo encendido. Va horneada en la lámina: Roblox no la agrega solo"""
    n = max(I.shape); J = np.minimum(I, 6); o = I.copy()
    for a, r in zip(fuerza, radio): o += a * cv2.GaussianBlur(J, (0, 0), r * n, borderType=cv2.BORDER_CONSTANT)
    return o

def borde(I, m=.05):
    """apaga todo antes del borde del cuadro: sin esto se ve el recuadro cortado en el juego"""
    H, W = I.shape; f = lambda n: ss(0, m, np.minimum(np.arange(n), np.arange(n)[::-1]) / n); return I * f(H)[:, None] * f(W)[None]

def quebrado(a, b, R, q=.16, vueltas=5, cae=.56):
    """línea de rayo entre a y b: parte por la mitad y corre el punto al azar, varias veces"""
    P = [np.array(a, float), np.array(b, float)]; d = np.linalg.norm(P[1] - P[0]) * q
    for _ in range(vueltas):
        N = []
        for x, y in zip(P, P[1:]): t = unit(y - x); n = np.array([-t[1], t[0]]); N += [x, (x + y) / 2 + n * R.uniform(-1, 1) * d + t * R.uniform(-.25, .25) * d]
        P = N + [P[-1]]; d *= cae
    return np.array(P)

def viento(P, semilla, f=1., n=5):
    """empujón con remolinos para que los hilos no salgan rectos"""
    R = np.random.default_rng(semilla); o = np.zeros_like(P)
    for i in range(n): k = R.normal(size=2) * f * (1 + i * .6); q = np.cos(P @ k + R.random() * 6.28) / (1 + i * .5); o += np.stack([k[1] * q, -k[0] * q], -1) / np.linalg.norm(k)
    return o / n ** .5

# ───────── TRAZOS (mallas)
def ruido(H, W, fv, fu, semilla, octavas=4, gan=.5):
    """manchas suaves estiradas: fv celdas a lo largo, fu a lo ancho"""
    R = np.random.default_rng(semilla); o = np.zeros((H, W)); a = 1.; s = 0.
    for k in range(octavas):
        gv, gu = int(fv * 2 ** k) + 3, int(fu * 2 ** k) + 3; g = R.random((gv, gu)); y = np.minimum(np.linspace(0, fv * 2 ** k, H), gv - 1.001); x = np.minimum(np.linspace(0, fu * 2 ** k, W), gu - 1.001)
        i, j = y.astype(int), x.astype(int); fy, fx = y - i, x - j; fy = (fy * fy * (3 - 2 * fy))[:, None]; fx = fx * fx * (3 - 2 * fx)
        o += a * ((g[i][:, j] * (1 - fx) + g[i][:, j + 1] * fx) * (1 - fy) + (g[i + 1][:, j] * (1 - fx) + g[i + 1][:, j + 1] * fx) * fy); s += a; a *= gan
    return o / s

def _recorta(F, U, X):
    """se queda con la parte de la grilla donde F > 0, cortando los triángulos justo en el borde"""
    H, W = F.shape; ix = np.arange(H * W).reshape(H, W); a, b, c, d = ix[:-1, :-1].ravel(), ix[:-1, 1:].ravel(), ix[1:, 1:].ravel(), ix[1:, :-1].ravel()
    T = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); f = F.ravel(); P = np.concatenate([U.reshape(H * W, -1), X.reshape(H * W, -1)], 1); m = f[T] > 0; n = m.sum(1); S = [P[T[n == 3]].reshape(-1, 3, P.shape[1])]
    def corte(p, q): t = (f[p] / (f[p] - f[q]))[:, None]; return P[p] * (1 - t) + P[q] * t
    for k in (1, 2):
        t, mm = T[n == k], m[n == k]
        if not len(t): continue
        j = np.argmax(mm if k == 1 else ~mm, 1); r = np.arange(len(t)); x, y, z = t[r, j], t[r, (j + 1) % 3], t[r, (j + 2) % 3]
        if k == 1: S.append(np.stack([P[x], corte(x, y), corte(x, z)], 1))
        else: p, q = corte(y, x), corte(z, x); S += [np.stack([p, P[y], P[z]], 1), np.stack([p, P[z], q], 1)]
    Q = np.concatenate(S).reshape(-1, P.shape[1]); _, i, inv = np.unique(np.round(Q[:, :2] * 1e5).astype('i8'), axis=0, return_index=True, return_inverse=True); V, T = Q[i], inv.reshape(-1, 3)
    return V, T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]

def _simplifica(V, T, f, meta):
    """Decimate de Blender, guardando el tono de cada punto"""
    o = _objeto('t', V, T, f)
    if len(T) > meta: o.modifiers.new('d', 'DECIMATE').ratio = meta / len(T)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = e.to_mesh(); n = len(me.vertices); v = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', v); me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('vertices', t); q = np.empty(n, 'f4'); me.attributes['f'].data.foreach_get('value', q); e.to_mesh_clear()
    d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d); return v.reshape(-1, 3), t.reshape(-1, 3), q

def trazo(dobla, semilla, caras=900, tono=.55, roto=.8, surcos=.6, flecos=.6, punta=(.35, .2), H=300, W=56, largo=3., minimo=.001):
    """una pincelada rota.  dobla(u, v) -> puntos xyz; u va de -1 a 1 a lo ancho y v de 0 a 1 a lo largo.
    roto: cuánto se come el borde. surcos: rayas de pincel seco. flecos: dientes y pedacitos sueltos.
    punta: qué parte del largo tarda en engordar y en afinarse. tono: 0 sombra, .55 color, 1 blanco (número o función(u, v, ruido))"""
    v = np.linspace(0, 1, H)[:, None]; u = np.linspace(-1.02, 1.02, W)[None]; U, Vv = np.broadcast_arrays(u, v); N = lambda fv, fu, k, o=4: ruido(H, W, fv, fu, semilla * 10 + k, o, .55)
    w = np.clip(v / punta[0], 0, 1) ** .8 * np.clip((1 - v) / punta[1], 0, 1) ** .6; d = w - np.abs(U); re = np.abs(U) / np.maximum(w, .02); r1 = N(largo, 5, 0)
    F = d - roto * np.clip((r1 - .42) * 2.2, -.1, 1) * (.35 + .9 * np.abs(U)) - .18 * roto * (N(largo * 3, 15, 1, 3) - .5)                              # borde mordido
    q = .62 * N(largo * .8, 13, 2, 2) + .38 * N(largo * 1.7, 27, 3, 2); F = np.minimum(F, (.665 - surcos * (.07 + .16 * ss(.35, 1, re) + .16 * ss(.72, 1, Vv) + .14 * ss(.16, 0, Vv) + .10 * ss(.45, .72, N(8, 3, 4, 3))) - q) * 1.6)  # surcos
    if flecos > 0:
        z = N(largo * 7, 20, 5, 2); F = F - flecos * (.16 + .30 * re) * ss(.42, .70, z); F = np.maximum(F, np.where((d < .03) & (Vv > .06), (d + .17 * flecos) * 1.2 - 1.35 * np.clip(.70 - z, 0, 1), -1))
    F = F.copy(); F[0] = F[-1] = -1e-3; F[:, 0] = F[:, -1] = -1e-3; to = np.clip(tono(U, Vv, r1) if callable(tono) else np.full(U.shape, tono + 0.) + .12 * (r1 - .5), 0, 1); X = dobla(U, Vv)
    P, T = _recorta(F, np.stack([U, Vv * 4], 2), np.concatenate([X, to[..., None]], 2)); n = len(P)
    _, l = connected_components(coo_matrix((np.ones(len(T) * 3), (T.ravel(), np.roll(T, 1, 1).ravel())), (n, n)), False); p = P[T][:, :, :2]; a, b = p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]; ar = np.bincount(l[T[:, 0]], np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]) / 2); T = T[ar[l[T[:, 0]]] > minimo]   # saca la mugre
    if len(T) < 3: return np.zeros((0, 3)), np.zeros((0, 3), int), np.zeros(0)
    us, T = np.unique(T, return_inverse=True); return _simplifica(P[us][:, 2:5], T.reshape(-1, 3), P[us][:, 5], caras)

def junta(L):
    """varias mallas en una"""
    V, T, A, b = [], [], [], 0
    for v, t, a in L:
        if len(v): V.append(v); T.append(np.asarray(t) + b); A.append(a); b += len(v)
    return np.concatenate(V), np.concatenate(T), np.concatenate(A)
