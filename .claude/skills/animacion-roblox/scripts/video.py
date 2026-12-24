"""video.py carpeta_cuadros salida.mp4 [--fps 60] [--audio guion_sonido.txt | mezcla.wav] [--congela 38:4,60:2]
Une los cuadros en un MP4. --congela repite un cuadro (hit-stop) y corre los sonidos que vienen después. Si hay medios cuadros (0012_5.png) el video va a 60; los números del guion y de los sonidos siguen siendo de 30."""
import sys, os, glob, subprocess, tempfile
AQUI = os.path.dirname(os.path.abspath(__file__))


def opcion(n, d=None): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d


def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    d, sal = sys.argv[1:3]; F = sorted(glob.glob(d + '/*.png')); num = lambda f: float(os.path.basename(f)[:-4].replace('_', '.')); med = any(num(f) % 1 for f in F); fps = float(opcion('--fps', 60 if med else 30)); base = fps / 2 if med else fps; C = {int(a): int(b) for a, b in (x.split(':') for x in (opcion('--congela') or '').split(',') if x)}
    if not F: sys.exit('no hay cuadros en ' + d)
    L = [f for f in F for _ in range(1 + C.get(num(f), 0) * (2 if med else 1))]; corre = lambda f: f + sum(n for k, n in C.items() if f > k)
    with tempfile.TemporaryDirectory() as t:
        with open(t + '/lista.txt', 'w') as o: o.writelines(f"file '{os.path.abspath(f)}'\nduration {1 / fps:.6f}\n" for f in L)
        au = opcion('--audio')
        if au and au.endswith('.txt'):
            G = []
            for l in open(au, encoding='utf8'):
                w = l.split('//')[0].split('#')[0].split()
                if w: G.append(' '.join([f'{corre(float(w[0])):g}', *w[1:]]))
            open(t + '/s.txt', 'w', encoding='utf8').write('\n'.join(G)); subprocess.run([sys.executable, AQUI + '/sonido.py', t + '/s.txt', t + '/s.wav', f'{len(L) / fps:.3f}', f'{base:g}'], check=True, stdout=subprocess.DEVNULL); au = t + '/s.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', t + '/lista.txt', *(['-i', au] if au else []), '-vf', f'fps={fps:g},pad=ceil(iw/2)*2:ceil(ih/2)*2,format=yuv420p', '-frames:v', str(len(L)), '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-movflags', '+faststart', *(['-c:a', 'aac', '-b:a', '192k', '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-ar', '48000'] if au else []), sal], check=True)
    print('video', sal, len(L), 'cuadros', round(len(L) / fps, 2), 's')


if __name__ == '__main__': main()
