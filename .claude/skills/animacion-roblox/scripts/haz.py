"""haz.py guion.txt carpeta [opciones] : todo en un paso → escena.blend, cuadros, hoja de control y video.
  -e 50            porcentaje de la resolución (25 para probar, 100 para entregar)
  -s 4             muestras de Cycles (1 para probar, 3 a 6 para entregar)
  -c 0-90:3        qué cuadros (por defecto todos); sirve para mirar uno de cada tres antes de gastar tiempo
  -p 4             procesos en paralelo (uno por núcleo)
  --audio s.txt    guion de sonido (ver sonido.py)
  --congela 38:4   hit-stop: el cuadro 38 se repite 4 veces más en el video (el sonido se corre solo)
  --solo-escena    arma el .blend y nada más
Lo que ya está renderizado no se repite: si cambiás el guion, borrá la carpeta «cuadros»."""
import sys, os, subprocess, glob, shutil
AQUI = os.path.dirname(os.path.abspath(__file__))


def opcion(n, d=None): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d


def fin_de(guion):
    for l in open(guion, encoding='utf8'):
        w = l.split('#')[0].split()
        if w[:2] == ['@', 'fin']: return int(w[2])
    sys.exit('al guion le falta la línea «@ fin N»')


def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    guion, d = sys.argv[1:3]; os.makedirs(d, exist_ok=True); bl = f'{d}/escena.blend'; cu = f'{d}/cuadros'; fin = fin_de(guion)
    subprocess.run([sys.executable, f'{AQUI}/escena.py', guion, bl], check=True)
    if '--solo-escena' in sys.argv: return
    r = opcion('-c', f'0-{fin}'); a, b = r.split(':')[0].split('-'); F = list(range(int(a), int(b) + 1, int(r.split(':')[1]) if ':' in r else 1)); n = int(opcion('-p', os.cpu_count() or 1))
    P = [subprocess.Popen([sys.executable, f'{AQUI}/rinde.py', bl, cu, '-e', opcion('-e', '50'), '-s', opcion('-s', '3'), *map(str, F[k::n])], env={**os.environ, 'HILOS': '1'}, stdout=subprocess.DEVNULL) for k in range(n) if F[k::n]]      # repartidos salteados: todos terminan más o menos juntos
    if any([p.wait() for p in P]): sys.exit('falló un render')
    if len(F) == fin + 1: subprocess.run([sys.executable, f'{AQUI}/video.py', cu, f'{d}/video.mp4', *(['--audio', opcion('--audio')] if '--audio' in sys.argv else []), *(['--congela', opcion('--congela')] if '--congela' in sys.argv else [])], check=True)
    subprocess.run([sys.executable, f'{AQUI}/hoja.py', cu, f'{d}/hoja.jpg', '8', '240', *map(str, F if len(F) <= 48 else F[::-(-len(F) // 48)])], check=True); print('listo', d)


if __name__ == '__main__': main()
