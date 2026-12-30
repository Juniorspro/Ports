"""Vista previa: corre la receta de verdad y dibuja cuadros quietos.  python3 mira.py GOLPE SALIDA.jpg [opciones]
  --t .05,.11,.18,.27        qué instantes dibujar, en segundos
  --cam costado | atras | ox,oy,oz,px,py,pz     (sin esto: de tres cuartos)
  --fuerza 1|2|3             con 3 el primer cuadro puede salir en blanco y negro: es el destello del remate, no un error
  --color 255,40,62   --nivel 2|1|0   --fondo oscuro|dia   --pose g_palma,l_panza   --tam 960x540   --cols 2   --sin-gente
La escena es siempre la misma: el que pega en (0, 0, 0) mirando a -Z, el contacto en (0, 3.6, -4.2), d = (0, 0, -1) y el piso en y = 0
  --receta otra.luau (por defecto codigo/GolpesR.luau)   --extra CARPETA (la SALIDA de hace.py, con tus P_*_h y P_*_m)
Necesita: pip install moderngl numpy opencv-python-headless, y EGL (apt-get install libegl1 libegl-mesa0). Es una SIMULACIÓN: la intensidad del brillo la supone, en Roblox puede cambiar."""
import sys, os, re, math, lzma, base64, json, struct, subprocess, tempfile, argparse, numpy as np, cv2, moderngl
AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQ); sys.path.insert(0, AQ)
lin = lambda c: np.where(np.asarray(c, float) <= .04045, np.asarray(c, float) / 12.92, ((np.maximum(np.asarray(c, float), 0) + .055) / 1.055) ** 2.4); unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) + 1e-9)
from hace import GR, NU

# ───── biblioteca: abre los mismos módulos que lee el juego
def abre(b, nom):
    t = open(f'{b}/{nom}.luau').read(); n = int(re.search(r'n = (\d+)', t)[1]); p = re.search(r'for i = 1, (\d+)', t); c = ''.join(re.search(r'"([^"]+)"', open(f'{b}/{nom}_{i + 1}.luau').read())[1] for i in range(int(p[1]))) if p else re.search(r'd = \{ "([^"]+)"', t)[1]
    r = lzma.LZMADecompressor(lzma.FORMAT_RAW, filters=[dict(id=lzma.FILTER_LZMA1, lc=2, lp=0, pb=0, dict_size=1 << 22)]).decompress(base64.b64decode(c), n); assert len(r) == n, nom; return r
def hoja(b, nom): return np.cumsum(np.frombuffer(abre(b, nom), 'u1').reshape(1024, 1024), axis=1).astype('u1')
def mallas(b, nom):
    B = abre(b, nom); o = 2; M = {}; pl = lambda k, n: np.frombuffer(B, 'u1', n, k).astype(int) + np.frombuffer(B, 'u1', n, k + n).astype(int) * 256
    for _ in range(struct.unpack_from('<H', B)[0]):
        l = B[o]; n = B[o + 1:o + 1 + l].decode(); o += 1 + l; nv, nf = struct.unpack_from('<HH', B, o); lo, hi = np.array(struct.unpack_from('<6f', B, o + 4)).reshape(2, 3); o += 28
        v = np.stack([np.cumsum(pl(o + i * nv * 2, nv)) % 65536 for i in range(3)], 1) / 4095. - .5; g = np.frombuffer(B, 'u1', nv, o + nv * 6) / 255.; f = np.cumsum(pl(o + nv * 7, nf * 3)) % 65536; o += nv * 7 + nf * 6; M[n] = (v * (hi - lo), f.reshape(-1, 3), .45 + .55 * g, hi - lo, (lo + hi) / 2)
    return M

# ───── dibujo
H = '#version 330\n'
VS = H + 'in vec3 p; in vec3 n; uniform mat4 M,VP; out vec3 w,q; void main(){ vec4 a=M*vec4(p,1.); w=a.xyz; q=mat3(M)*n; gl_Position=VP*a; }'
FS = H + '''in vec3 w,q; uniform vec3 ojo,col,sol,am,nie; uniform int mat,nl; uniform vec4 lp[12]; uniform vec3 lc[12]; out vec4 o;
void main(){ vec3 n=normalize(q); if(dot(n,ojo-w)<0.) n=-n; vec3 a=col; if(mat==1){ vec2 g=abs(fract(w.xz/4.)-.5); float f=max(fwidth(w.x),fwidth(w.z))/4.; a*=1.-.45*smoothstep(.487-f,.498,max(g.x,g.y)); } if(mat==2){ vec2 g=abs(fract(vec2(w.x/3.+.5*mod(floor(w.y/1.5),2.),w.y/1.5))-.5); a*=1.-.35*smoothstep(.45,.49,max(g.x-.02,g.y)); }
 vec3 L=am*(.75+.25*n.y)+sol*max(dot(n,normalize(vec3(.45,.8,.4))),0.); for(int i=0;i<nl;i++){ vec3 d=lp[i].xyz-w; float r=length(d); float k=max(1.-r/lp[i].w,0.); L+=lc[i]*k*k*max(dot(n,d/r),0.); } o=vec4(mix(a*L,nie,1.-exp(-pow(length(ojo-w)*.008,1.6))),1.); }'''
VN = H + 'in vec3 p; in float g; uniform mat4 M,VP; out float t; void main(){ t=g; gl_Position=VP*M*vec4(p,1.); }'; FN = H + 'in float t; uniform vec3 col; uniform float al; out vec4 o; void main(){ o=vec4(pow(max(t*col,0.),vec3(2.2))*1.35*al,al); }'
VG = H + 'in vec3 p; in vec2 uv; in vec4 c; in float m; uniform mat4 VP; out vec2 q; out vec4 k; flat out float s; void main(){ q=uv; k=c; s=m; gl_Position=VP*vec4(p,1.); }'
FG = H + 'in vec2 q; in vec4 k; flat in float s; uniform sampler2D t; out vec4 o; void main(){ vec4 x=s>.5?vec4(1.,1.,1.,exp(-dot(q-.5,q-.5)*26.)):texture(t,q); float a=x.a*k.a; if(a<.002) discard; o=vec4(x.rgb*k.rgb*a,s>.5?0.:a); }'
VQ = H + 'out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }'
FB = H + 'in vec2 uv; uniform sampler2D t; uniform float um; out vec4 o; void main(){ vec2 h=1./vec2(textureSize(t,0)); vec3 c=vec3(0.); for(int i=0;i<16;i++) c+=min(texture(t,uv+(vec2(i%4,i/4)-1.5)*h).rgb,vec3(12.)); c/=16.; if(um>0.){ float l=max(c.r,max(c.g,c.b)); c*=max(l-um,0.)/max(l,1e-4); } o=vec4(c,1.); }'
FU = H + 'in vec2 uv; uniform sampler2D t; out vec4 o; void main(){ vec2 h=1./vec2(textureSize(t,0)); vec3 c=vec3(0.); for(int y=-1;y<2;y++)for(int x=-1;x<2;x++) c+=texture(t,uv+vec2(x,y)*h).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(c/16.*.8,1.); }'
FF = H + 'in vec2 uv; uniform sampler2D t,b; uniform int bn; out vec4 o; void main(){ vec3 c=texture(t,uv).rgb+texture(b,uv).rgb*.30; c=c*.85; c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.); c=pow(c,vec3(1./2.2)); if(bn!=0){ float g=dot(c,vec3(.3,.59,.11)); c=vec3(clamp((g-.5)*2.9+.5+.24*float(bn),0.,1.)); } o=vec4(c,1.); }'
CAJA = np.array([[*(np.roll([s, u * s, v], k)), *(np.roll([s, 0, 0], k))] for k in range(3) for s in (-1, 1) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, -1), (1, 1), (-1, 1))], 'f4') * [.5, .5, .5, 1, 1, 1]
FONDO = dict(oscuro=dict(sol=(.24, .25, .28), am=(.15, .16, .18), nie=(.024, .026, .032), piso=(.055, .058, .066)), dia=dict(sol=(.95, .9, .8), am=(.42, .47, .55), nie=(.45, .58, .75), piso=(.24, .25, .26)))
class Vista:
    def __init__(s, W, Hh):
        try: c = moderngl.create_standalone_context(backend='egl')
        except Exception: c = moderngl.create_standalone_context(backend='egl', libgl='libGL.so.1', libegl='libEGL.so.1')
        s.c = c; s.W, s.H = W, Hh; P = lambda a, b: c.program(vertex_shader=a, fragment_shader=b); s.ps, s.pn, s.pg, s.pb, s.pu, s.pf = P(VS, FS), P(VN, FN), P(VG, FG), P(VQ, FB), P(VQ, FU), P(VQ, FF)
        s.ms = c.framebuffer([c.renderbuffer((W, Hh), 4, samples=4, dtype='f2')], c.depth_renderbuffer((W, Hh), samples=4)); T = lambda w, h: c.texture((w, h), 4, dtype='f2'); s.t0 = T(W, Hh); s.f0 = c.framebuffer([s.t0]); s.bl = []; w, h = W // 2, Hh // 2
        for _ in range(6): t = T(w, h); t.repeat_x = t.repeat_y = False; s.bl.append((t, c.framebuffer([t]))); w, h = max(w // 2, 2), max(h // 2, 2)
        s.out = c.framebuffer([c.texture((W, Hh), 3)]); s.caja = c.vertex_array(s.ps, [(c.buffer(CAJA.astype('f4').tobytes()), '3f 3f', 'p', 'n')]); s.va = {p: c.vertex_array(p, []) for p in (s.pb, s.pu, s.pf)}; s.tx, s.me = {}, {}
    def hoja(s, n, A):
        for q, rgb, al in (('c', lin(GR[A] / 255.), A / 255.), ('n', np.ones(A.shape), NU[A] / 255.)): t = s.c.texture((1024, 1024), 4, np.dstack([rgb, rgb, rgb, al]).astype('f2').tobytes(), dtype='f2'); t.build_mipmaps(); t.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); t.anisotropy = 4.; s.tx[n + q] = t
    def malla(s, n, m): s.me[n] = (s.c.vertex_array(s.pn, [(s.c.buffer(np.concatenate([m[0], m[2][:, None]], 1).astype('f4').tobytes()), '3f 1f', 'p', 'g')], s.c.buffer(m[1].astype('i4').tobytes())), m[3])
    def dibuja(s, F, cam, fo, sol):
        c = s.c; o, p = np.array(cam[:3], float), np.array(cam[3:], float); f = unit(p - o); r = unit(np.cross(f, (0, 1, 0))); u = np.cross(r, f); V = np.eye(4); V[0, :3], V[1, :3], V[2, :3] = r, u, -f; V[:3, 3] = -V[:3, :3] @ o; k = 1 / math.tan(math.radians(54) / 2); VP = np.array([[k * s.H / s.W, 0, 0, 0], [0, k, 0, 0], [0, 0, -1.001, -.4], [0, 0, -1, 0]]) @ V; b = lambda M: np.asarray(M).T.astype('f4').tobytes()
        s.ms.use(); s.ms.clear(*fo['nie'], 1, depth=1.); c.enable(moderngl.DEPTH_TEST); c.disable(moderngl.BLEND); q = s.ps; q['VP'].write(b(VP)); q['ojo'].value = tuple(o); L = F['L'][:12]; q['nl'].value = len(L); lp, lc = np.zeros((12, 4), 'f4'), np.zeros((12, 3), 'f4')
        for i, l in enumerate(L): lp[i] = [*l[:3], l[6]]; lc[i] = lin(l[3:6]) * l[7] * .9
        q['lp'].write(lp.tobytes()); q['lc'].write(lc.tobytes()); q['sol'].value = fo['sol']; q['am'].value = fo['am']; q['nie'].value = fo['nie']
        for M, col, mat in sol: q['M'].write(b(M)); q['col'].value = tuple(col); q['mat'].value = mat; s.caja.render()
        tr = []; s.pn['VP'].write(b(VP))
        for m in F['M']:
            if m[2] > .995: s.pn['M'].write(b(m[1])); s.pn['col'].value = m[3]; s.pn['al'].value = 1.; s.me[m[0]][0].render()
            else: tr.append((-(m[1][:3, 3] - o) @ f, 0, m))
        for g in F['G']: tr.append((-(g[0].mean(0) - o) @ f + g[5], 1, g))
        for g in F['X'](r, u, f): tr.append((-(g[0].mean(0) - o) @ f, 1, g))
        tr.sort(key=lambda x: x[0]); c.enable(moderngl.BLEND); c.blend_func = (moderngl.ONE, moderngl.ONE_MINUS_SRC_ALPHA); s.ms.depth_mask = False; s.pg['VP'].write(b(VP)); s.pg['t'].value = 0
        for _, e, g in tr:
            if e == 0: s.pn['M'].write(b(g[1])); s.pn['col'].value = g[3]; s.pn['al'].value = g[2]; s.me[g[0]][0].render(); continue
            Q = np.zeros((4, 10), 'f4'); Q[:, :3] = g[0]; Q[:, 3:5] = g[1]
            for t, col, al in g[4]:
                if al < .003: continue
                Q[:, 5:8] = col; Q[:, 8] = al; Q[:, 9] = t is None
                if t: s.tx[t].use(0)
                vb = c.buffer(Q[[0, 1, 2, 0, 2, 3]].tobytes()); va = c.vertex_array(s.pg, [(vb, '3f 2f 4f 1f', 'p', 'uv', 'c', 'm')]); va.render(); va.release(); vb.release()
        s.ms.depth_mask = True; c.disable(moderngl.BLEND | moderngl.DEPTH_TEST); c.copy_framebuffer(s.f0, s.ms); src = s.t0; T = lambda p: s.va[p].render(moderngl.TRIANGLES, 3)
        for i, (t, fb) in enumerate(s.bl): fb.use(); src.use(0); s.pb['um'].value = .8 if i == 0 else 0.; T(s.pb); src = t
        c.enable(moderngl.BLEND); c.blend_func = (moderngl.ONE, moderngl.ONE)
        for i in range(len(s.bl) - 1, 0, -1): s.bl[i - 1][1].use(); s.bl[i][0].use(0); T(s.pu)
        c.disable(moderngl.BLEND); s.out.use(); s.t0.use(0); s.bl[0][0].use(1); s.pf['t'].value = 0; s.pf['b'].value = 1; s.pf['bn'].value = F['bn']; T(s.pf); return np.frombuffer(s.out.read(components=3), 'u1').reshape(s.H, s.W, 3)[::-1, :, ::-1]

# ───── lo que anotó sim.luau
def mat(q): M = np.eye(4); M[:3, 3] = q[:3]; M[:3, :3] = np.reshape(q[3:12], (3, 3)); return M
def lee(ruta, me):
    S = []; F = None
    def cuad(p, a, d, w, h, L, b, z):
        n, x, y, cw, ch = L[0], *map(float, L[1:5]); v = [float(k) for k in L[5:]]; ro = math.radians(v[8]); e, g = a * math.cos(ro) - d * math.sin(ro), d * math.cos(ro) + a * math.sin(ro); P = np.array([p - e * w / 2 + g * h / 2, p + e * w / 2 + g * h / 2, p + e * w / 2 - g * h / 2, p - e * w / 2 - g * h / 2]); m = .75 / 1024; X0, X1, Y0, Y1 = x / 1024, (x + cw) / 1024, y / 1024 + m, (y + ch) / 1024 - m; sg = math.copysign(m, cw)
        F['G'].append((P, np.array([(X0 + sg, Y0), (X1 - sg, Y0), (X1 - sg, Y1), (X0 + sg, Y1)]), 0, 0, [(n + 'c', lin(v[:3]) * b, v[3]), (n + 'n', lin(v[4:7]) * b, v[7])], z))
    for l in open(ruta):
        q = l.split(); k = q[0]
        if k == 'F': F = dict(t=float(q[1]), bn=int(q[2]), M=[], G=[], L=[], X=None, xs=[]); S.append(F); F['X'] = lambda r, u, f, F=F: chispas(F['xs'], r, u, f); F['B'] = []
        elif k == 'M': M = mat(list(map(float, q[2:14]))); t = np.array(list(map(float, q[14:17]))); M[:3, :3] = M[:3, :3] * (t / me[q[1]][3]); F['M'].append((q[1], M, float(q[20]), tuple(map(float, q[17:20]))))
        elif k == 'B': v = list(map(float, q[1:8])); F['B'].append((v, q[8:]))
        elif k == 'P': M = mat(list(map(float, q[1:13]))); w, h, b, z = map(float, q[13:17]); cuad(M[:3, 3], M[:3, 0], M[:3, 1], w, h, q[17:], b, z * .02)
        elif k == 'L': F['L'].append(list(map(float, q[1:])))
        elif k == 'X': F['xs'].append(q[1:])
    for F in S:                                                                             # los carteles miran a la cámara
        for v, L in F['B']: p = np.array(v[:3]) - CAM['f'] * v[5]; cuad(p, CAM['r'], CAM['u'], v[3], v[4], L, v[6], 0)
    return S
def chispas(X, r, u, f):
    for q in X:
        i, t, n = int(q[0]), float(q[1]), int(q[2]); M = mat(list(map(float, q[3:15]))); vel = q[15] == 'vel'; z0, z1, v0, v1, s0, s1, ab, dr, ax, ay, az, *co = map(float, q[16:]); R = np.random.default_rng(i); ac = np.array([ax, ay, az])
        for _ in range(n):
            T = R.uniform(v0, v1); s = R.uniform(s0, s1); a, b = np.radians(R.uniform(-ab, ab, 2)); d = M[:3, :3] @ np.array([math.sin(a), math.cos(a) * math.cos(b), math.cos(a) * math.sin(b)]) * s
            if t > T: continue
            k = max(dr * .69, .01); p = M[:3, 3] + d * (1 - math.exp(-k * t)) / k + ac * t * t / 2; z = (z0 + (z1 - z0) * t / T) * .5; e, g = r, u
            if vel: w = d * math.exp(-k * t) + ac * t; w = w - f * (w @ f); m = np.linalg.norm(w); g = w / m if m > 1e-3 else u; e = np.cross(g, f); e, g = e * .4, g * 2.6
            yield np.array([p - e * z + g * z, p + e * z + g * z, p + e * z - g * z, p - e * z - g * z]), np.array([(0, 0), (1, 0), (1, 1), (0, 1)]), 0, 0, [(None, lin(co) * 3.5, 1 - (t / T) ** 3)]
CAM = {}
# ───── gente de prueba (R6): torso, cabeza, brazos, piernas
def gente(pose, x, z, yaw, col, y=0.):
    P = np.array(json.load(open(AQ + '/poses.json'))[pose]).reshape(6, 12); c, s = math.cos(yaw), math.sin(yaw); G = np.array([[c, 0, s, x], [0, 1, 0, y], [-s, 0, c, z], [0, 0, 0, 1.]]); L = []
    for i, t in enumerate([(2, 2, 1), (1.2, 1.2, 1.2), (1, 2, 1), (1, 2, 1), (1, 2, 1), (1, 2, 1)]): M = G @ mat([*P[i][:3], *P[i][3:]]); M[:3, :3] = M[:3, :3] * np.array(t); L.append((M, (.46, .29, .19) if i == 1 else np.array(col) * (.55 if i > 3 else 1), 0))
    return L
def bloque(p, t, col, m): M = np.diag([*t, 1.]).astype(float); M[:3, 3] = p; return (M, col, m)
HE, LA = (.05, .09, .24), (.22, .05, .05)
ESC = dict(gancho=[('g_upper', 'l_vuela', -5.6, 2.2)], barrida=[('g_media', 'l_lado', -5.6, .3)], clavada=[('g_cometa', 'l_tirado', -5., 0)], rafaga=[('g_rafaga', 'l_cara', -5.6, 0)], taladro=[('g_palma', 'l_panza', -8.5, .6)], corte=[('g_gancho', 'l_cara', -5.4, 0)], choque=[(None, 'l_panza', -4.9, 1.0)], bloqueo=[('g_guardia', 'l_guardia', -5.2, 0)])
CAMS = dict(gancho=(10.5, 4.6, 5.5, 0, 6.2, -4), barrida=(8.5, 7.5, 10.5, 0, 2.6, -.8), clavada=(9.5, 6.4, 6.5, 0, 2.6, -4.6), rafaga=(9.2, 4.8, 2.6, 0, 3.4, -4.6), taladro=(13.5, 6., 3.5, 0, 3.2, -9), corte=(7.2, 4.6, 6.4, 0, 3.7, -4.6), choque=(8., 5.6, 7.5, 0, 4., -5.4), bloqueo=(8.4, 4.8, 5.8, 0, 3.5, -2.8))
VISTAS = dict(costado=(13.5, 4.8, -4.4, 0, 3.8, -4.8), atras=(2.2, 6.6, 10.5, 0, 3.4, -7))
def escena(g, fo, sin, pose=None):
    L = [bloque((0, -.5, 0), (400, 1, 400), fo['piso'], 1)]
    for a, l, z, y in ([] if sin else [(*pose.split(','), -5.4, 0)] if pose else ESC.get(g, [('g_cruz', 'l_cara', -5.4, 0)])):
        if a: L += gente(a, 0, 0, 0, HE)
        L += gente(l, 0, z, math.pi, LA, y)
    if g == 'choque': L.append(bloque((0, 7, -7.05), (26, 14, 2), (.30, .27, .24) if fo['sol'][0] > .5 else (.12, .105, .10), 2))
    return L
def corre(g, a, me, d):
    open(d + '/mallas.txt', 'w').write('\n'.join('%s %s' % (n, ' '.join('%.5f' % x for x in [*m[3], *m[4]])) for n, m in me.items()))
    lc = os.environ.get('LUNE') or 'lune'
    r = subprocess.run([lc, 'run', AQ + '/sim.luau', AQ, RAIZ + '/codigo/Energia.luau', a.receta, g, a.color, str(a.nivel), ','.join(map(str, a.cam)), ','.join(a.hojas), d + '/mallas.txt', '-' if a.salida == '-' else d + '/v.txt', str(a.fuerza), *map(str, a.t)], capture_output=True, text=True, timeout=180)
    print((r.stdout + r.stderr).strip()[-1200:])
    r.check_returncode()
    return d + '/v.txt'
def carga(a):
    a.hojas, me = {}, {}; B = RAIZ + '/biblioteca'
    for b, f in [(B, f) for f in sorted(os.listdir(B))] + [(a.extra, f) for f in sorted(os.listdir(a.extra))] if a.extra else [(B, f) for f in sorted(os.listdir(B))]:
        h, m = re.fullmatch(r'P_(\w+)_h\.luau', f), re.fullmatch(r'P_(\w+_m|enm|enr)\.luau', f)
        if f in ('P_enu.luau', 'P_end.luau'): a.hojas[dict(P_enu='uno', P_end='dos')[f[:-5]]] = hoja(b, f[:-5])
        elif h: a.hojas[h[1]] = hoja(b, f[:-5])
        elif m: me.update(mallas(b, f[:-5]))
    return me
def main(ar=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('golpe'); p.add_argument('salida', help='archivo .jpg, o - para probar todas las recetas sin dibujar'); p.add_argument('--color', default='255,40,62'); p.add_argument('--t', default='.05,.11,.18,.27'); p.add_argument('--cam'); p.add_argument('--fondo', default='oscuro'); p.add_argument('--nivel', type=int, default=2); p.add_argument('--tam', default='960x540'); p.add_argument('--cols', type=int, default=2); p.add_argument('--sin-gente', action='store_true'); p.add_argument('--fuerza', type=int, default=2); p.add_argument('--pose'); p.add_argument('--receta', default=RAIZ + '/codigo/GolpesR.luau'); p.add_argument('--extra')
    a = p.parse_args(ar); a.t = [float(x) for x in a.t.split(',')]; a.cam = VISTAS[a.cam] if a.cam in VISTAS else [float(x) for x in a.cam.split(',')] if a.cam else CAMS.get(a.golpe, (8.4, 4.8, 6, 0, 3.6, -4))
    o, q = np.array(a.cam[:3], float), np.array(a.cam[3:], float); CAM['f'] = unit(q - o); CAM['r'] = unit(np.cross(CAM['f'], (0, 1, 0))); CAM['u'] = np.cross(CAM['r'], CAM['f'])
    me = carga(a)
    with tempfile.TemporaryDirectory(prefix='vfx-') as d:
        v = corre(a.golpe, a, me, d)
        if a.salida == '-': return
        cuadros = list(lee(v, me))
    W, Hh = map(int, a.tam.split('x')); s = Vista(W, Hh)
    for n, A in a.hojas.items(): s.hoja(n, A)
    for n, m in me.items(): s.malla(n, m)
    fo = FONDO[a.fondo]; so = escena(a.golpe, fo, a.sin_gente, a.pose); I = [s.dibuja(F, a.cam, fo, so).copy() for F in cuadros]
    while len(I) % a.cols: I.append(np.zeros_like(I[0]))
    if not cv2.imwrite(a.salida, np.vstack([np.hstack(I[i:i + a.cols]) for i in range(0, len(I), a.cols)]), [1, 90]): raise OSError(a.salida)
if __name__ == '__main__': main()
