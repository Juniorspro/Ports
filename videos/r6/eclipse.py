"""Eclipse: pelea R6 original (coreografía propia). eclipse.py carpeta_texturas salida.blend [fuente.ttf] [--simple]"""
import sys; from rig import *
TEX, SAL = sys.argv[1:3]; SIMPLE = '--simple' in sys.argv; FIN = 295; esc = limpia(); esc.frame_start, esc.frame_end = 0, FIN; esc.render.resolution_x, esc.render.resolution_y = 1920, 1080; FR = range(FIN + 1)
AQUI = os.path.dirname(os.path.abspath(__file__)); T = lee(open(AQUI + '/eclipse_poses.txt', encoding='utf8').read())
CORTES = (13, 25, 47, 78, 104, 136, 144, 169, 192, 212); A = Muneco('A', 'Prota', T, TEX, (.66, .62, .57), (.045, .045, .060), FIN, CORTES, 1.); R = Muneco('R', 'Rival', T, TEX, (.115, .125, .165), (.33, .035, .045), FIN, CORTES, 1.)
GOLPES = {38: 1.1, 49: .5, 52: .5, 54: .5, 56: .6, 59: .7, 61: .8, 73: 1.3, 84: 1.1, 94: .6, 107: .35, 151: 1., 163: .9, 168: 1.3, 194: 1.9, 215: .25, 260: .5}      # cuadro: fuerza del sacudón
def sacudon(fin):
    S = {}
    for f in range(fin + 1):
        x = y = g = 0.
        for k, a in GOLPES.items():
            if 0 <= f - k < 16: e = a * math.exp(-(f - k) / 4.2) * (.09 if k < 169 else .13); s = (f - k); x += e * math.cos(s * 2.6 + k); y += e * math.sin(s * 3.1 + k * 2) * (1 if s else -1.4); g += e * .12 * math.sin(s * 2.2 + k)
        if 113 <= f <= 135: z = (f - 113) / 22; x += .012 * z * math.sin(f * 2.4); y += .012 * z * math.cos(f * 2.9)
        S[f] = (x, y, g)
    return S
cam, CAM = camara(T, FIN, sacudon); BUF = bufanda(A, FIN, viento=lambda f: (-1.5, .5, 0) if f < 104 else (-1.2, 1.0, .2) if f < 144 else (-1.8, .3, 0) if f < 212 else (1.3, .9, 0), cortes=(13, 25, 47, 104, 144, 169, 192, 212)); pi_ = piso(); su = sol((-.45, -.55, .70), 2.3); cie = cielo()
MUN = {**A.W, **R.W}
for v in os.environ.get('VER', '').split(): l, i, f = v[0], int(v[1]), int(v[2:]); r_, c_ = MUN[l, i, f]; print(v, 'centro', np.round(c_, 2), 'punta', np.round(c_ - r_[:, 2], 2))
if os.environ.get('REVISA'):                                       # saltos raros: una pieza que va y vuelve en un cuadro, o que se desarma demasiado
    for l in 'AR':
        for i in range(6):
            for f in range(2, FIN):
                if {f - 1, f, f + 1} & set(CORTES): continue
                a, b = MUN[l, i, f][1] - MUN[l, i, f - 1][1], MUN[l, i, f + 1][1] - MUN[l, i, f][1]; na, nb = np.linalg.norm(a), np.linalg.norm(b); ra = Matrix(MUN[l, i, f - 1][0]).to_quaternion().rotation_difference(Matrix(MUN[l, i, f][0]).to_quaternion()); g_ = math.degrees(min(ra.angle, 2 * math.pi - ra.angle))
                if min(na, nb) > .55 and a @ b < -.35 * na * nb: print('vaivén', l, i, f, round(na, 2), round(nb, 2))
                if g_ > 95: print('giro', l, i, f, round(g_))
                if i > 1 and f % 3 == 0 and np.linalg.norm(MUN[l, i, f][1] - MUN[l, 0, f][1]) > 3.6: print('lejos', l, i, f, round(float(np.linalg.norm(MUN[l, i, f][1] - MUN[l, 0, f][1])), 1))
if not SIMPLE: import eclipse_fx; eclipse_fx.monta(globals())
bpy.ops.wm.save_as_mainfile(filepath=SAL, compress=True); print('listo', len(bpy.data.objects))
