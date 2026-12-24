"""exporta_ultis.py : ultis y semiultis → datos del juego. Cuerpos en R6U*.luau; cámara, efectos, estirones y telones en R6E_<nombre>.luau
  python3 exporta_ultis.py ulti|semi [nombres…]      (guarda en sal/esc_*.pkl)      python3 exporta_ultis.py junta      (escribe los módulos)"""
import sys, os, json, base64, pickle, glob, re
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
import numpy as np, exporta as X; A = X.A
NOM = dict(naranja='ucalle', azul='ubx', plata='uka', turquesa='utk', lima='ucp', dorado='umt', rosa='ugr', violeta='ulu', esmeralda='ubo', carmesi='ube')
V = lambda p, d=2: '{' + ','.join(('%.*f' % (d, x + 0.)).rstrip('0').rstrip('.') or '0' for x in p) + '}'; g3 = lambda p: A @ np.array(p, float); num = lambda x: ('%.3f' % x).rstrip('0').rstrip('.') or '0'
FIJOS = {'golpe', 'toque', 'onda', 'polvo', 'estrella', 'garra', 'luz', 'plumas', 'aros', 'crater', 'pilar', 'esfera', 'llamarada', 'brasas', 'lluvia', 'piedras'}
def escena(nom, p):
    import guion as GU; from desgarre import exagera, pares2; g = GU.abre(p); fin, AJ, W = g.fin, g.AJ, g.W; clips = {}
    for l in 'AR':
        if l in g.M: clips[l] = X.paq(np.array([[np.concatenate([np.asarray(W[l, i, f][1], float), np.asarray(W[l, i, f][0], float).ravel()]) for i in range(6)] for f in range(fin + 1)]))
    par = lambda k: {int(a): float(b) for a, b in (x.split(':') for x in (g.uno(k) or []) if ':' in x)}; pis = lambda k: (lambda K: (lambda f: float(np.interp(f, sorted(K), [K[z] for z in sorted(K)])) if K else 0.))(par(k)); de, ne, ba = pis('destello'), pis('negro'), pis('barras')
    R = np.array([A @ np.array(g.CAM[f][1]) for f in range(fin + 1)]); Q = X.cuat(R); C = np.array([[*g3(g.CAM[f][0]), *Q[f], 360 / g.CAM[f][2], de(f), ne(f), ba(f), 0] for f in range(fin + 1)], '<f4')
    DF = {}
    for a in AJ:
        if a[0] == 'exagera': [DF.setdefault((a[1], i), {}).update(K) for i, K in exagera(g.T, a[1], float((a[2:] or [1.3])[0])).items()]
        if a[0] == 'deforma': DF.setdefault((a[1][0], int(a[1][1])), {}).update(pares2(a[2:]))
    E = []
    for (l, i), K in DF.items():
        fs = sorted(K); S = [(float(np.interp(f, fs, [K[z][0] for z in fs])), float(np.interp(f, fs, [K[z][1] for z in fs]))) if fs[0] <= f <= fs[-1] else (1, 1) for f in range(fin + 1)]; f = 0
        while f <= fin:
            if abs(S[f][0] - 1) + abs(S[f][1] - 1) < .02: f += 1; continue
            j = f
            while j < fin and abs(S[j + 1][0] - 1) + abs(S[j + 1][1] - 1) >= .02: j += 1
            E.append((l, i, f, [num(round(x, 2)) for s in S[f:j + 1] for x in s])); f = j + 1
    lug = lambda t, f: V(g3([float(x) for x in t.split(',')])) if ',' in t else V(g3(g.punta(t[0], int(t[1]), min(f, fin)))); seg = lambda t: lug(t, 0) if ',' in t else '"%s"' % t
    def rum(t, f):
        if ',' in t: return '{0,1,0}'
        v = g.punta(t[0], int(t[1]), f) - g.punta(t[0], int(t[1]), f - 2); n = np.linalg.norm(v); return V(g3(v / n)) if n > .05 else '{0,1,0}'
    ps = lambda r: '{' + ','.join(f'{{{int(a)},{num(float(b))}}}' for a, b in (x.split(':') for x in r if ':' in x)) + '}'
    ev = []
    for a in AJ:
        if a[0] != 'fx': continue
        k, r = a[1], a[2:]; n = [float(x) for x in r if re.fullmatch(r'-?[\d.]+', x)]; F = lambda i: int(float(r[i]))
        if k in ('golpe', 'toque', 'onda', 'polvo'): z = [float(x) for x in r[2:]]; L = (F(0), k, lug(r[1], F(0)), *(num(x) for x in (z + [0, 9])[:2]), rum(r[1], F(0)))
        elif k == 'estela': L = (F(1), k, seg(r[0]), F(2), num(float(r[3]) if len(r) > 3 else .45), num(float(r[4]) if len(r) > 4 else 4))
        elif k == 'estrella': L = (F(1), k, lug(r[0], F(1)), *r[2:4])
        elif k == 'luz': L = (F(0), k, lug(r[1], F(0)), *r[2:7])
        elif k == 'viento': L = (F(0), k, seg(r[2]), F(1), V(g3([float(x) for x in r[3:6]])), *r[6:8])
        elif k == 'impacto': L = (F(0), k, *(r[1:] + ['255'] * 6)[:6])
        elif k in ('rayos', 'espiral'): L = (F(1), k, seg(r[0]), F(2), *r[3:6])
        elif k in ('poder', 'gigante', 'alas'): f = min(int(x.split(':')[0]) for x in r if ':' in x); L = (f, k, '"%s"' % r[0], ps(r), *[x for x in r[1:] if ':' not in x])
        elif k == 'aura': f = min(int(x.split(':')[0]) for x in r if ':' in x); L = (f, k, '"%s"' % r[0], ps(r), *[x for x in r[1:] if ':' not in x])
        elif k in ('brasas', 'lluvia', 'piedras', 'torbellino', 'tornado'): L = (F(0), k, seg(r[2]), F(1), *r[3:])
        elif k in ('crater', 'pilar', 'esfera', 'llamarada'): L = (F(0), k, lug(r[1], F(0)), *r[2:])
        elif k == 'plumas': L = (F(0), k, lug(r[1], F(0)), *r[2:])
        elif k == 'garra': L = (F(0), k, lug(r[1], F(0)), *r[2:])
        elif k == 'aros': L = (F(0), k, lug(r[1], F(0)), V(g3([float(x) for x in r[2:5]])), *r[5:])
        elif k == 'fantasma': L = (F(1), k, '"%s"' % r[0], F(2), *r[3:])
        elif k == 'rafaga': L = (F(2), k, '"%s"' % r[0], '"%s"' % r[1], F(3), *r[4:])
        elif k == 'meteoro': L = (F(1), k, seg(r[0]), F(2), *r[3:5])
        else: continue                                             # dragón, lobo, grulla y sello: ya están pintados en el telón
        ev.append(L)
    ev.sort(key=lambda L: L[0]); num_ = lambda x: x if isinstance(x, str) and not re.fullmatch(r'-?\.?\d[\d.]*|-?\d[\d.]*', x) else num(float(x))
    son = []; sp = p[:-4] + '.sonido.txt'
    if os.path.exists(sp):
        for l in open(sp, encoding='utf8'):
            w = l.split()
            if len(w) >= 3 and w[0].isdigit(): son.append((int(w[0]), w[1], float(w[2]), float(w[6]) if len(w) > 6 else 1.))
    co = re.search(r'^# congela (.+)$', g.tx, re.M); cg = [x.split(':') for x in co[1].split(',')] if co else []; col = g.uno('color')[0]; am = g.uno('ambiente') or ['0:dia']; dc = g.uno('destello') or []; dc = dc[dc.index('color') + 1:][:3] if 'color' in dc else ['255'] * 3
    T = [f'fin = {fin}', f'clase = "{NOM[col]}"', f'cortes = {{ {", ".join(map(str, g.cortes))} }}', f'congela = {{ {", ".join(f"[{a}] = {b}" for a, b in cg)} }}', 'luz = {' + ', '.join(f'{{{int(x.split(":")[0])}, "{x.split(":")[1]}"}}' for x in am if ':' in x) + '}', f'rim = {V([float(x) for x in am[am.index("color") + 1:][:3]]) if "color" in am else "{1,1,1}"}', f'fl = {{{",".join(dc)}}}', f'cam = "{base64.b64encode(C.tobytes()).decode()}"',
         'esc = {' + ', '.join(f'{{"{l}{i}", {f}, {", ".join(s)}}}' for l, i, f, s in E) + '}', 'ev = {\n' + ''.join('\t\t{' + ', '.join([str(L[0]), f'"{L[1]}"', *(num_(x) for x in L[2:])]) + '},\n' for L in ev) + '\t}', 'son = {' + ', '.join(f'{{{f}, "{k}", {num(v)}, {num(t)}}}' for f, k, v, t in son) + '}']
    return dict(clips=clips, T=T, fin=fin)
def telones(k):                                                      # telones ya pintados → un solo paquete de JPEG con tablas compartidas (ver jota.py) y su índice
    import cv2, jota; G = 'tel2' if os.path.exists(f'{AQ}/tel2/{k}.json') and all(os.path.exists(f'{AQ}/tel2/{k}/{f:04d}.png') for p in json.load(open(f'{AQ}/tel2/{k}.json')) for f in p['claves']) else 'tel'; P = json.load(open(f'{AQ}/{G}/{k}.json')); print(k, G); import guion as GU; tx = open(GU.ruta(k), encoding='utf8').read(); m = re.search(r'^@ tono (.+)$', tx, re.M); z = (list(map(float, m[1].split())) + [1] * 5)[:5] if m else [1] * 5
    B, im, L = b'', [], []
    for p in P:
        q = []
        for f, wh in zip(p['claves'], p.get('wh') or [(p['w'], p['h'])] * len(p['claves'])):
            I = cv2.imread(f'{AQ}/{G}/{k}/{f:04d}.png')
            if I is None: raise SystemExit(f'falta {k} {f}')
            I = I.astype(np.float32) / 255 * np.array([z[2], z[1], z[0]], np.float32); I = (I - .5) * z[3] + .5; l = I @ np.array([.114, .587, .299], np.float32); I = np.clip(l[..., None] + (I - l[..., None]) * z[4], 0, 1); w, h = min(2016, max(32, round(wh[0] / 32) * 32)), max(32, round(wh[1] / 32) * 32); I = cv2.resize((I * 255 + .5).astype(np.uint8), (w, h), interpolation=cv2.INTER_AREA); b = jota.cierra(I); bg = np.concatenate([I[:6].reshape(-1, 3), I[-6:].reshape(-1, 3), I[:, :6].reshape(-1, 3), I[:, -6:].reshape(-1, 3)]).mean(0) if not q else bg; im.append((len(B), w, h)); B += b; q.append(len(im))
        c, r = np.array(p['cam'][0]), np.array(p['cam'][1]); L.append(f"{{{p['f0']}, {p['f1']}, {V([*(A @ c), *X.cuat((A @ r)[None])[0]], 4)}, {num(p['d'])}, {num(p['tx'])}, {num(p['ty'])}, {{{','.join(map(str, p['claves']))}}}, {{{','.join(map(str, q))}}}, {'true' if p['lejos'] else 'false'}, {{{int(bg[2])},{int(bg[1])},{int(bg[0])}}}}}")
    os.makedirs(AQ + '/tel', exist_ok=True); open(f'{AQ}/tel/{k}.bin', 'wb').write(B); return ['tel = {\n' + ''.join('\t\t' + x + ',\n' for x in L) + '\t}', 'im = {' + ', '.join(f'{{{o}, {w}, {h}}}' for o, w, h in im) + '}'], len(B), len(im)
if __name__ == '__main__':
    m = sys.argv[1]; import guion as GU
    if m in ('ulti', 'semi'):
        for k in sys.argv[2:] or GU.ULTIS:
            n = ('u_' if m == 'ulti' else 's_') + k; e = escena(n, GU.ruta(k) if m == 'ulti' else f'{AQ}/semis/{k}.txt'); pickle.dump(e, open(f'{AQ}/sal/esc_{n}.pkl', 'wb')); print(n, 'cuadros', e['fin'] + 1, 'letras', sum(map(len, e['clips'].values())), 'datos', sum(map(len, e['T'])))
    if m == 'junta':
        D = {}; tot = 0
        for f in os.listdir(X.SRC):
            if f.startswith('R6E_'): os.remove(X.SRC + f)
        for f in sorted(glob.glob(AQ + '/sal/esc_*.pkl')):
            n = os.path.basename(f)[4:-4]; e = pickle.load(open(f, 'rb')); T = list(e['T'])
            for l, c in e['clips'].items(): D[f'{n}_{l}'] = c
            if n[0] == 'u':
                try: t, b, c = telones(n[2:]); T += t; tot += b; print(n, c, 'telones', b // 1024, 'KB')
                except SystemExit as x: print(n, 'SIN telones:', x)
            open(f'{X.SRC}R6E_{n}.luau', 'w').write('-- escena exportada de Blender (r6k/exporta_ultis.py)\nreturn {\n' + ''.join(f'\t{x},\n' for x in T) + '}\n')
        print('módulos de cuerpos', X.escribe(D, 'R6U'), 'telones', tot // 1024, 'KB')
