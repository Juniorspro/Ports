"""rinde.py escena.blend carpeta [-e 100] [-s 6] 12 12.5 15-43:.5
Guarda sólo PNG completos. La numeración siempre tiene base 30."""
import argparse, os, time
from pathlib import Path
from reloj import rango, nombre

def entero(s):
    n=int(s)
    if n<=0: raise argparse.ArgumentTypeError('se necesita un entero positivo')
    return n

def render(bl,d,e,mu,F):
    import bpy
    bpy.ops.wm.open_mainfile(filepath=str(Path(bl).resolve()),load_ui=False,use_scripts=False)
    s=bpy.context.scene
    s.render.resolution_percentage=e
    s.cycles.samples=mu
    s.cycles.denoising_quality='FAST' if mu<4 else 'HIGH'
    s.cycles.denoising_prefilter='FAST' if mu<4 else 'ACCURATE'
    s.render.use_persistent_data=True
    s.render.image_settings.file_format='PNG'
    d=Path(d).resolve()
    d.mkdir(parents=True,exist_ok=True)
    fin=time.monotonic()+float(os.environ.get('TOPE',1e9))
    if 'HILOS' in os.environ:
        s.render.threads_mode='FIXED'
        s.render.threads=entero(os.environ['HILOS'])
    for k in F:
        p=d/nombre(k)
        if p.is_file() and p.stat().st_size>24:
            with p.open('rb') as data:
                data.seek(-12,2)
                if b'IEND' in data.read(): continue
        if time.monotonic()>fin:raise SystemExit('Se alcanzó TOPE. Repetí el comando para reanudar.')
        s.frame_set(k//2,subframe=.5*(k%2))
        tmp=p.with_name(f'.{os.getpid()}-{p.stem}-parcial.png')
        s.render.filepath=str(tmp)
        bpy.ops.render.render(write_still=True)
        tmp.replace(p)

def main():
    q=argparse.ArgumentParser(description=__doc__)
    q.add_argument('blend')
    q.add_argument('destino')
    q.add_argument('-e',type=entero,default=100)
    q.add_argument('-s',type=entero,default=6)
    q.add_argument('cuadros',nargs='+')
    args=q.parse_args()
    F=sorted(set(k for s in args.cuadros for k in rango(s)))
    render(args.blend,args.destino,args.e,args.s,F)
if __name__=='__main__':main()
