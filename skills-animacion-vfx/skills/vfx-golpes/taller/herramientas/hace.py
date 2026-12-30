"""Hace todo el camino: dibuja en Blender, junta los dibujos en una hoja y los deja listos para Roblox.
  python3 hace.py DIBUJOS.py SALIDA --nombre nova [--receta receta.luau] [--solo a,b]
DIBUJOS.py trae dos listas:  HOJA = {nombre: (función(k), [(x, y, ancho, alto), ...])}   y   MALLA = {nombre: función(s) -> {tono: (puntos, caras, tono)}}
Deja en SALIDA:  P_nova_h.luau (la hoja) y P_nova_m.luau (las mallas), que Carga.luau arma en el teléfono sin subir nada
y hoja.jpg, para mirar cómo quedaron las láminas (así, en azul y sobre negro)
  --solo    vuelve a dibujar sólo esos y usa lo ya dibujado para el resto
  --receta  escribe solo los recortes (dónde está cada dibujo en la hoja) adentro de la receta, entre las dos marcas RECORTES"""
import sys, os, glob, struct, lzma, base64, re, argparse, subprocess, importlib.util, numpy as np, cv2; AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ)
# por cada opacidad, qué tan claro es el color y cuánto se ve el centro casi blanco. Es la tabla de las hojas que ya están en el juego
_x = np.arange(0, 256, 15)
GR = np.interp(np.arange(256), _x, [140, 157, 175, 189, 203, 215, 226, 237, 247, 252, 255, 255, 255, 255, 255, 255, 255, 255]).round()
NU = np.interp(np.arange(256), [*_x[:17], 248, 251, 253, 254, 255], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 19, 36, 60, 85, 114, 164, 200, 208, 217, 226, 245]).round()
def opacidad(I): return np.clip((1 - np.exp(-1.7 * np.maximum(I - .014, 0))) * 255 + .5, 0, 255).astype('u1')       # luz sin tope -> 0..255 sin quemar el dibujo
def aprieta(b): return base64.b64encode(lzma.compress(b, format=lzma.FORMAT_RAW, filters=[dict(id=lzma.FILTER_LZMA1, preset=9 | lzma.PRESET_EXTREME, lc=2, lp=0, pb=0, dict_size=1 << 22)])).decode()
def modulo(ruta, b):
    c = aprieta(b); T = [c[i:i + 190000] for i in range(0, len(c), 190000)]; n = os.path.basename(ruta)                 # un script de Roblox no pasa de 200.000 letras
    if len(T) == 1: open(ruta + '.luau', 'w').write('return { n = %d, t = 0, d = { "%s" } }' % (len(b), c))
    else:
        for i, t in enumerate(T): open('%s_%d.luau' % (ruta, i + 1), 'w').write('return "%s"' % t)
        open(ruta + '.luau', 'w').write('local p = script.Parent; local d = {}; for i = 1, %d do d[i] = require(p:WaitForChild("%s_" .. i)) end; return { n = %d, t = 0, d = d }' % (len(T), n, len(b)))
    print('%s: %d KB en %d parte(s)' % (n, len(c) // 1024, len(T)))
def planos(x): x = x.astype('<u2'); return (x & 255).astype('u1').tobytes() + (x >> 8).astype('u1').tobytes()

def hoja(D, HOJA, nom, W=1024):
    S = np.zeros((W, W), 'u1'); uso = np.zeros((W, W), bool); R = []
    for n, (_, C) in HOJA.items():
        for k, (x, y, w, h) in enumerate(C):
            I = np.load(f'{D}/lam_{n}_{k}.npy'); assert I.shape == (h, w), f'{n}: dibujó {I.shape[::-1]} y el lugar en la hoja mide {(w, h)}'; assert x + w <= W and y + h <= W and not uso[y:y + h, x:x + w].any(), n + ': se sale de la hoja o pisa a otro'
            uso[y:y + h, x:x + w] = True; S[y:y + h, x:x + w] = opacidad(I); b = max(S[y, x:x + w].max(), S[y + h - 1, x:x + w].max(), S[y:y + h, x].max(), S[y:y + h, x + w - 1].max()); assert b < 6, n + ': toca el borde del cuadro, se va a ver cortado'
        R.append('%s %s %s' % (n, nom, ' '.join('%d,%d,%d,%d' % c for c in C)))
    return S, '\n'.join(R)
def mallas(D):
    M = {}
    for f in sorted(glob.glob(D + '/mal_*.npz')):
        z = np.load(f); n = os.path.basename(f)[4:-4]; v, F, a = z['v'], z['f'], z['a']; assert len(F) <= 20000, n + ': pasa el tope de 20.000 caras de Roblox'
        i, inv = np.unique(F.ravel(), return_index=True)[1], np.unique(F.ravel(), return_inverse=True)[1]; us = np.unique(F.ravel()); o = np.argsort(i); ra = np.empty(len(us), int); ra[o] = np.arange(len(us)); M[n] = (v[us][o].astype('f4'), ra[inv].reshape(-1, 3), a[us][o])
    return M
def binario(M):
    b = struct.pack('<H', len(M))
    for n, (v, f, a) in M.items():
        lo, hi = v.min(0), v.max(0); q = np.round((v - lo) / np.maximum(hi - lo, 1e-9) * 4095).astype(int); d = np.diff(q, axis=0, prepend=0) % 65536; g = np.round((a - a.min()) / max(np.ptp(a), 1e-6) * 255).astype('u1') if np.ptp(a) > .03 else np.full(len(a), 255, 'u1')
        b += struct.pack('<B', len(n)) + n.encode() + struct.pack('<HH6f', len(v), len(f), *lo, *hi) + b''.join(planos(d[:, i]) for i in range(3)) + g.tobytes() + planos(np.diff(f.ravel(), prepend=0) % 65536)
    return b
def png(S, ruta): g = GR[S].astype('u1'); cv2.imwrite(ruta + '-color.png', np.dstack([g, g, g, S])); cv2.imwrite(ruta + '-centro.png', np.dstack([np.full_like(S, 255)] * 3 + [NU[S].astype('u1')]))
def fbx(M, ruta):
    import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
    for n, (v, f, a) in M.items():                                                          # Roblox usa Y para arriba y Blender Z: acá se gira y el exportador lo deja igual que en el juego
        me = bpy.data.meshes.new(n); me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], f.tolist()); g = .45 + .55 * ((a - a.min()) / max(np.ptp(a), 1e-6) if np.ptp(a) > .03 else np.ones(len(a)))
        c = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); c.data.foreach_set('color_srgb', np.stack([g, g, g, np.ones(len(g))], 1).astype('f4').ravel()); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
    bpy.ops.export_scene.fbx(filepath=ruta, object_types={'MESH'}, axis_forward='-Z', axis_up='Y', colors_type='SRGB', mesh_smooth_type='OFF', use_mesh_modifiers=False, bake_anim=False)

MARCAS = r'(-- RECORTES[ \t]*\n).*?([ \t]*-- FIN RECORTES)'
LAM = 'niebla alta rayas grieta media0 media1 media2 aro salpica lazo rayo destello halo veta chorro corte rotura escudo onda pique polvo filo'.split(); MAL = 'cono estrella motas rayom arco helice corona astillas'.split()
def revisa(mod, a):                                                                         # antes de dibujar nada
    if a.nombre != 'golpes':
        if not re.fullmatch(r'[a-z][a-z0-9]*', a.nombre) or a.nombre in ('uno', 'dos'): sys.exit('--nombre: sólo minúsculas y números, y ni uno, ni dos, ni golpes')
        r = [n for n in mod.HOJA if n in LAM] + [n for n in mod.MALLA if n in MAL]
        if r: sys.exit('ya existen en la biblioteca, ponerles otro nombre: ' + ', '.join(r))
    if a.receta and not re.search(MARCAS, open(a.receta).read(), re.S): sys.exit('a la receta le faltan los renglones  -- RECORTES  y  -- FIN RECORTES')
def dibuja(mod, D, n):
    if n in mod.HOJA:
        for k in range(len(mod.HOJA[n][1])): np.save(f'{D}/lam_{n}_{k}.npy', mod.HOJA[n][0](k))
        print('lámina', n, len(mod.HOJA[n][1]), 'cuadro(s)')
    else:
        import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); u = getattr(mod, 'UNA', ())                     # UNA: mallas de un solo dibujo
        for s in ((1,) if n in u else (1, 2)):
            for t, (v, f, a) in mod.MALLA[n](s).items(): np.savez(f'{D}/mal_{n}_{t}_{s}.npz', v=v, f=f, a=a); print('malla', n, t, s, len(f), 'caras, de', v.min(0).round(1), 'a', v.max(0).round(1))
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('dibujos'); p.add_argument('salida'); p.add_argument('--nombre', required=True); p.add_argument('--receta'); p.add_argument('--solo'); p.add_argument('--uno'); a = p.parse_args()
    sp = importlib.util.spec_from_file_location('dibujos', a.dibujos); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod); D = a.salida + '/dibujos'; os.makedirs(D, exist_ok=True); mod.MALLA = getattr(mod, 'MALLA', {}); mod.HOJA = getattr(mod, 'HOJA', {})
    if a.uno: dibuja(mod, D, a.uno); sys.exit()
    revisa(mod, a)
    q = a.solo.split(',') if a.solo is not None else [*mod.HOJA, *mod.MALLA]; q = [x for x in q if x]; N = max(1, (os.cpu_count() or 2)); mal = 0
    while q:                                                                                # varios Blender a la vez, uno por dibujo
        P = [subprocess.Popen([sys.executable, __file__, a.dibujos, a.salida, '--nombre', a.nombre, '--uno', n], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for n in q[:N]]; q = q[N:]
        for x in P: o = x.communicate()[0]; mal += x.returncode != 0; print('\n'.join(l for l in o.strip().split('\n') if 'color_management' not in l)[-1500:])
    if mal: sys.exit('hay dibujos con error: arreglarlos antes de seguir')
    if mod.HOJA:
        S, r = hoja(D, mod.HOJA, a.nombre); c = (GR[S][..., None] / 255 * (255, 140, 60)) * (1 - NU[S][..., None] / 255) + NU[S][..., None]; cv2.imwrite(a.salida + '/hoja.jpg', c * (S[..., None] / 255.)); modulo(f'{a.salida}/P_{a.nombre}_h', (S.astype(int) - np.concatenate([np.zeros((1024, 1), int), S[:, :-1].astype(int)], 1)).astype('u1').tobytes())
        if a.receta: t = open(a.receta).read(); open(a.receta, 'w').write(re.sub(MARCAS, lambda m: m[1] + '\tE.COR_ = [[' + r + ']]\n' + m[2], t, flags=re.S))
        else: print(r)
    M = mallas(D) if mod.MALLA else {}
    if M: modulo(f'{a.salida}/P_{a.nombre}_m', binario(M))
    print(len(mod.HOJA), 'láminas,', len(M), 'mallas,', sum(len(m[1]) for m in M.values()), 'caras')
