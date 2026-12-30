"""Arma un .rbxmx para arrastrar a Studio: carpeta VfxGolpes con el código, la biblioteca y la demo.
  python3 modelo.py SALIDA.rbxmx [--extra CARPETA] [--receta receta.luau] [--sin-demo]
Con --subir CARPETA deja además las imágenes y mallas de TODA la biblioteca para subir a mano."""
import sys, os, re, argparse; AQ = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQ); sys.path.insert(0, AQ)
from mira import hoja, mallas; from hace import png, fbx
p = argparse.ArgumentParser(); p.add_argument('salida'); p.add_argument('--extra'); p.add_argument('--receta'); p.add_argument('--sin-demo', action='store_true'); p.add_argument('--subir'); a = p.parse_args(); B = RAIZ + '/biblioteca'; n = 0
F = [(b, f[:-5]) for b in (B, a.extra) if b for f in sorted(os.listdir(b)) if re.fullmatch(r'P_\w+\.luau', f)]
M = {}; H = {}
for b, f in F:
    if re.fullmatch(r'P_(\w+_m|enm|enr)', f): M.update(mallas(b, f))
    elif re.fullmatch(r'P_(\w+_h|enu|end)', f): H[dict(P_enu='uno', P_end='dos').get(f, f[2:-2])] = (b, f)
MED = ('-- tamaño (3) y centro (3) de cada malla, en studs. Lo escribe modelo.py\nreturn {\n' + ''.join('\t["%s"] = { %s },\n' % (k, ', '.join('%.4f' % x for x in [*m[3], *m[4]])) for k, m in M.items()) + '}\n')
if a.subir:
    os.makedirs(a.subir, exist_ok=True)
    for k, (b, f) in H.items(): png(hoja(b, f), f'{a.subir}/{k}')
    fbx({k: (m[0] + m[4], m[1], m[2]) for k, m in M.items()}, a.subir + '/mallas.fbx')
def it(cl, nom, src=None, hijos='', mas=''):
    global n; n += 1; assert src is None or (len(src) < 200000 and ']]>' not in src), nom
    return f'<Item class="{cl}" referent="R{n}"><Properties><string name="Name">{nom}</string>{mas}' + (f'<ProtectedString name="Source"><![CDATA[{src}]]></ProtectedString>' if src is not None else '') + f'</Properties>{hijos}</Item>\n'
lee = lambda r: open(r).read(); C = ''.join(it('ModuleScript', k, lee(f'{RAIZ}/codigo/{k}.luau')) for k in ('Energia', 'EnergiaR', 'GolpesR', 'Carga', 'Lz')) + it('ModuleScript', 'Medidas', MED)
if a.receta: C += it('ModuleScript', 'Receta', lee(a.receta))
C += it('Folder', 'Biblioteca', hijos=''.join(it('ModuleScript', f, lee(f'{b}/{f}.luau')) for b, f in F))
if not a.sin_demo: C += it('Script', 'Demo', lee(RAIZ + '/codigo/Demo.luau'), mas='<token name="RunContext">2</token>')
open(a.salida, 'w').write('<roblox version="4">\n' + it('Folder', 'VfxGolpes', hijos=C) + '</roblox>\n'); print(a.salida, os.path.getsize(a.salida) // 1024, 'KB,', n, 'objetos,', len(M), 'mallas')
