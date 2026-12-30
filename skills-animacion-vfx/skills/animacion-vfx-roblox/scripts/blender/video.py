"""video.py cuadros salida.mp4 [--fps 30|60] [--fin N] [--audio cues.txt | mezcla.wav] [--congela 38:4,60:2]
Lee el PNG exacto de cada exposición. Un WAV ya debe incluir el tiempo de las pausas."""
import argparse, os, subprocess, sys, tempfile
from pathlib import Path
from reloj import secuencia, paradas, corre, montaje, escribe_mapa

PRESETS=("ultrafast","superfast","veryfast","faster","fast","medium","slow","slower","veryslow")

def audio_guion(au,duracion,pausas,temp):
    cues=[]
    for l in au.read_text(encoding='utf-8-sig').splitlines():
        w=l.split('//')[0].split('#')[0].split()
        if w: cues.append(' '.join([str(corre(float(w[0]),pausas)),*w[1:]]))
    s=temp/'mezcla.txt'
    s.write_text('\n'.join(cues), encoding='utf-8')
    wav=temp/'mezcla.wav'
    subprocess.run([sys.executable,str(Path(__file__).with_name('sonido.py')),str(s),str(wav),str(duracion),'30'],check=True)
    return wav

def exporta(carpeta,sal,fps=None,fin=None,congela=None,audio=None,crf=16,normaliza=True,
            mapa=None,preset='medium',animacion=False,hilos=None):
    if preset not in PRESETS or not 0<=crf<=51:raise ValueError('Preset o calidad de video inválidos')
    if hilos is not None and hilos<1:raise ValueError('Los hilos deben ser positivos')
    if mapa and Path(mapa).suffix.lower()!='.csv':raise ValueError('El mapa de tiempos debe llevar extensión .csv')
    fps,cuadros=secuencia(carpeta,fps,fin)
    par=paradas(congela,cuadros[-1][0]//2)
    fotos=montaje(cuadros,fps,par)
    dur=len(fotos)/fps
    sal=Path(sal)
    sal.parent.mkdir(parents=True,exist_ok=True)
    # image2pipe con -framerate evita la base 1/25 del concat de imágenes.
    # Reemplazo atómico sólo después de verificar el conteo decodificado.
    with tempfile.TemporaryDirectory() as sub, tempfile.TemporaryDirectory(dir=sal.parent) as out:
        mp4=Path(out)/'video.mp4'
        args=['ffmpeg','-y','-nostdin','-loglevel','error','-xerror','-f','image2pipe','-framerate',str(fps),'-vcodec','png','-i','pipe:0']
        if audio:
            au=Path(audio).resolve()
            if au.suffix.lower()=='.txt':au=audio_guion(au,dur,par,Path(sub))
            af=('loudnorm=I=-14:TP=-1.5:LRA=11,' if normaliza else '')+'aresample=48000,apad,atrim=end_sample='+str(round(dur*48000))+',asetpts=N/SR/TB'
            args+=['-i',str(au),'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','192k','-af',af,'-ar','48000']
        args+=['-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=out_color_matrix=bt709,format=yuv420p,setsar=1','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-c:v','libx264','-crf',str(crf),'-preset',preset]
        if animacion: args+=['-tune','animation','-bf','4']
        if hilos is not None:args+=['-threads:v',str(hilos)]
        args+=['-fps_mode','passthrough','-movflags','+faststart',str(mp4)]
        with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
            ant=None
            try:
                for ruta in fotos:
                    if ruta!=ant:
                        data=ruta.read_bytes()
                        if not data.startswith(b'\x89PNG\r\n\x1a\n') or b'IEND' not in data[-12:]:
                            raise ValueError(f'PNG incompleto: {ruta}')
                        if ant is None: size=data[16:24]
                        if size!=data[16:24]:raise ValueError(f'Tamaño desigual en {ruta}')
                        ant=ruta
                    proc.stdin.write(data)
            finally:
                proc.stdin.close()
                code=proc.wait()
            if code:raise subprocess.CalledProcessError(code,args)
        n=subprocess.check_output(['ffprobe','-loglevel','error','-select_streams','v:0','-count_frames','-show_entries','stream=nb_read_frames','-of','csv=p=0',str(mp4)])
        if int(n)!=len(fotos): raise RuntimeError(f'Se esperaban {len(fotos)} cuadros, quedaron {n!r}')
        os.replace(mp4,sal)
    if mapa:escribe_mapa(mapa,cuadros,fps,par)
    print(f'Video {sal} · {len(fotos)} cuadros a {fps} fps · {dur:.3f} s')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('carpeta')
    p.add_argument('sal')
    p.add_argument('--fps',type=int,choices=(30,60))
    p.add_argument('--fin',type=int)
    p.add_argument('--audio')
    p.add_argument('--congela')
    p.add_argument('--crf',type=int,default=16,choices=range(52),metavar='0..51')
    p.add_argument('--mapa',help='Archivo .csv con el dibujo original de cada exposición')
    p.add_argument('--preset',choices=PRESETS,default='medium')
    p.add_argument('--animacion',action='store_true',help='Perfil de compresión para color plano')
    p.add_argument('--hilos',type=int)
    p.add_argument('--sin-normalizar',dest='normaliza',action='store_false')
    args=p.parse_args()
    try:exporta(**vars(args))
    except ValueError as e: p.error(str(e))
if __name__=='__main__':main()
