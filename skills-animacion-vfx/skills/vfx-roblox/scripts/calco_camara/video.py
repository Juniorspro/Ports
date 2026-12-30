# video.py carpeta desde hasta salida : cuadros numerados (rellena los que falten) -> mp4 30 fps, sin la franja del código de barras
import sys,glob,os,subprocess
from PIL import Image
d,a,b,o=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; H={int(os.path.basename(f)[:-4]):f for f in glob.glob(d+'/*.jpg')}; os.makedirs('vid/t',exist_ok=True); [os.unlink(q) for q in glob.glob('vid/t/*.jpg')]; u=None; falta=0
for i,n in enumerate(range(a,b+1)):
    if n in H: u=H[n]
    elif u is None: u=H[min(k for k in H if k>n)]
    else: falta+=1
    os.symlink(os.path.abspath(u),'vid/t/%05d.jpg'%i)
subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i','vid/t/%05d.jpg','-vf','crop=964:410:0:0,scale=1928:820:flags=lanczos','-c:v','libx264','-crf','20','-preset','fast','-pix_fmt','yuv420p',o],check=True); print(o,os.path.getsize(o)//1024,'KB faltaban',falta)
