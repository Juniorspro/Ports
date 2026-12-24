"""final.py guion.txt carpeta [--audio son.txt] [--congela 46:4] : la entrega en un paso.
Renderiza a 60 (cuadros y medios cuadros) repartido entre los núcleos, arma video.mp4, sonido.mp3 y hoja.jpg.
Se corta solo a los 500 s: si avisa «FALTAN», volver a correr la misma línea (no repite lo hecho)."""
import sys, os, subprocess, glob
AQUI = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 3: sys.exit(__doc__)
guion, d = sys.argv[1:3]; os.makedirs(d, exist_ok=True); bl, cu = d + '/escena.blend', d + '/cuadros'; py = sys.executable
fin = next(int(l.split()[2]) for l in open(guion, encoding='utf8') if l.split()[:2] == ['@', 'fin'])
marca = d + '/guion.usado'; texto = open(guion, encoding='utf8').read()
if os.path.exists(marca) and open(marca, encoding='utf8').read() != texto:
    for f in glob.glob(cu + '/*.png'): os.remove(f)                     # cambió el guion: los cuadros viejos ya no sirven
open(marca, 'w', encoding='utf8').write(texto)
subprocess.run([py, AQUI + '/escena.py', guion, bl], check=True, stdout=subprocess.DEVNULL)
n = os.cpu_count() or 1; F = [f'{i / 2:g}' for i in range(2 * fin + 1)]
P = [subprocess.Popen([py, AQUI + '/rinde.py', bl, cu, '-e', '100', '-s', '4', *F[k::n]], env={**os.environ, 'HILOS': '1', 'TOPE': '500'}, stdout=subprocess.DEVNULL) for k in range(n)]
[p.wait() for p in P]
hay = len(glob.glob(cu + '/*.png'))
if hay < len(F): sys.exit(f'FALTAN {len(F) - hay} cuadros: volvé a correr la misma línea')
extra = [x for k in ('--audio', '--congela') if k in sys.argv for x in (k, sys.argv[sys.argv.index(k) + 1])]
subprocess.run([py, AQUI + '/video.py', cu, d + '/video.mp4', *extra], check=True)
if '--audio' in sys.argv: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/video.mp4', '-vn', '-c:a', 'libmp3lame', '-b:a', '192k', d + '/sonido.mp3'], check=True)
subprocess.run([py, AQUI + '/hoja.py', cu, d + '/hoja.jpg', '6', '320', *map(str, range(0, fin + 1, 4))], check=True)
