"""a_roblox.py guion.txt letra salida.rbxmx [desde hasta] [--loop] [--fluido] [--paso 2] : pasa la animación de un muñeco a un KeyframeSequence de Roblox (R6).
El .rbxmx se arrastra a Studio (queda un KeyframeSequence) y se carga desde el Animation Editor sobre un rig R6; los pasos están en lecciones/24-pasarlo-a-roblox.md.
Qué viaja: rotación y posición de las seis piezas. Qué NO viaja: el estirado de los antebrazos, los smears, los efectos, la cámara y el sonido (eso se hace aparte en Studio).
Chop: va igual que en el video. Hay una clave por dibujo (30 por segundo, o lo que diga «@ chop») y cada una queda clavada hasta la siguiente (EasingStyle Constant), así Roblox no inventa cuadros en el medio aunque el juego vaya a 60. Con --fluido las une en línea recta.
Cada pose es el «Transform» del Motor6D: Parte1 = Parte0 · C0 · Transform · C1⁻¹, con los C0/C1 estándar del R6.
Al final comprueba la cuenta al revés: rearma las piezas desde el archivo y mide la diferencia con la animación original."""
import sys, xml.etree.ElementTree as ET
from rig import *

A = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)             # Blender (mira a −Y, Z arriba) → Roblox (mira a −Z, Y arriba)
Y90, Y270 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]; RAIZ = [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]


def cf(p, R): m = np.eye(4); m[:3, :3] = R; m[:3, 3] = p; return m


#            nombre Roblox      C0                          C1
R6 = {0: ('Torso',     cf((0, 0, 0), RAIZ),      cf((0, 0, 0), RAIZ)),
      1: ('Head',      cf((0, 1, 0), RAIZ),      cf((0, -.5, 0), RAIZ)),
      2: ('Right Arm', cf((1, .5, 0), Y90),      cf((-.5, .5, 0), Y90)),
      3: ('Left Arm',  cf((-1, .5, 0), Y270),    cf((.5, .5, 0), Y270)),
      4: ('Right Leg', cf((1, -1, 0), Y90),      cf((.5, 1, 0), Y90)),
      5: ('Left Leg',  cf((-1, -1, 0), Y270),    cf((-.5, 1, 0), Y270))}


def item(padre, clase, nombre, **pr):
    i = ET.SubElement(padre, 'Item', {'class': clase}); P = ET.SubElement(i, 'Properties'); ET.SubElement(P, 'string', name='Name').text = nombre
    for k, (t, v) in pr.items(): ET.SubElement(P, t, name=k).text = str(v)
    return i, P


ESTILO = [1]                                                         # Enum.PoseEasingStyle: 0 Linear, 1 Constant


def pose(padre, nombre, T, peso=1):
    i, P = item(padre, 'Pose', nombre, EasingDirection=('token', 0), EasingStyle=('token', ESTILO[0]), Weight=('float', peso)); c = ET.SubElement(P, 'CoordinateFrame', name='CFrame')
    for k, v in zip(('X', 'Y', 'Z'), T[:3, 3]): ET.SubElement(c, k).text = f'{v:.6g}'
    for a in range(3):
        for b in range(3): ET.SubElement(c, f'R{a}{b}').text = f'{T[a, b]:.6g}'
    return i


def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    if len(a) < 3: sys.exit(__doc__)
    from escena import separa
    AJ, poses = separa(open(a[0], encoding='utf8').read()); T = lee(poses); l = a[1]; fin = next(int(x[1]) for x in AJ if x[0] == 'fin'); cortes = tuple(int(x) for j in AJ if j[0] == 'cortes' for x in j[1:]); f0, f1 = (int(a[3]), int(a[4])) if len(a) > 4 else (0, fin); paso = int(sys.argv[sys.argv.index('--paso') + 1]) if '--paso' in sys.argv else 1
    limpia(); aqui = os.path.dirname(os.path.abspath(__file__)); m = Muneco(l, 'Muneco', T, aqui + '/tex', (.6, .6, .6), (.2, .2, .2), fin, cortes, 1.); mundo = lambda i, f: cf(A @ m.W[l, i, f][1], A @ m.W[l, i, f][0] @ A.T)
    base = cf(A @ np.array([*m.W[l, 0, f0][1][:2], 3.]), A @ np.array(Matrix.Rotation(m.yaw[f0], 3, 'Z')) @ A.T)          # HumanoidRootPart: quieto donde empieza el muñeco, a 3 studs del piso
    raiz = ET.Element('roblox', version='4'); S, _ = item(raiz, 'KeyframeSequence', os.path.basename(a[2]).split('.')[0], Loop=('bool', 'true' if '--loop' in sys.argv else 'false'), Priority=('token', 2)); inv = np.linalg.inv; ch = next(([int(x) for x in j[1:]] for j in AJ if j[0] == 'chop'), [1]); flu = '--fluido' in sys.argv or ch[0] == 0; ESTILO[0] = 0 if flu else 1; P = {f: f for f in range(fin + 1)} if flu else saltos(T, fin, cortes, ch[0], ch[-1]); FS = sorted({f0, f1, *(f for f in range(f0, f1 + 1, paso) if P[f] == f)}); n = 0
    for f in FS:
        K, _ = item(S, 'Keyframe', 'Keyframe', Time=('float', f'{(f - f0) / 30:.5f}')); h = pose(K, 'HumanoidRootPart', np.eye(4), 0); to = mundo(0, f); _, c0, c1 = R6[0]; t = pose(h, 'Torso', inv(c0) @ inv(base) @ to @ c1)
        for i in range(1, 6): nom, c0, c1 = R6[i]; pose(t, nom, inv(c0) @ inv(to) @ mundo(i, f) @ c1); n += 1
    ET.indent(raiz); ET.ElementTree(raiz).write(a[2], encoding='utf-8')
    peor = 0.                                                       # comprobación: releer el archivo y rearmar
    def lee_cf(p): c = p.find('Properties/CoordinateFrame'); v = [float(c.find(k).text) for k in ('X', 'Y', 'Z', *(f'R{x}{y}' for x in range(3) for y in range(3)))]; return cf(v[:3], np.array(v[3:]).reshape(3, 3))
    for f, K in zip(FS, [k for k in ET.parse(a[2]).getroot().iter('Item') if k.get('class') == 'Keyframe']):
        t = K.find('Item/Item'); to = base @ R6[0][1] @ lee_cf(t) @ inv(R6[0][2]); peor = max(peor, np.abs(to - mundo(0, f)).max())
        for i, p in enumerate(t.findall('Item'), 1): peor = max(peor, np.abs(to @ R6[i][1] @ lee_cf(p) @ inv(R6[i][2]) - mundo(i, f)).max())
    print(f'{a[2]}: {len(FS)} claves, {(f1 - f0) / 30:.2f} s; error al rearmar {peor:.5f}; {"fluido" if flu else f"chop de {len(FS) / max(.01, (f1 - f0) / 30):.0f} dibujos por segundo"}'); assert peor < .001


if __name__ == '__main__': main()
