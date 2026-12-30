# quema.py fotos… : qué parte del cuadro quedó blanca del todo (sin el panel del editor)
import sys
from PIL import Image
import numpy as np
for f in sys.argv[1:]:
    a=np.asarray(Image.open(f).convert('RGB')); h,w,_=a.shape; a=a[int(h*.12):int(h*.9),int(w*.17):int(w*.76)]
    print(f.split('/')[-2]+'/'+f.split('/')[-1][:2], '%2d%%'%round(100*(a.min(2)>=244).mean()), end='  ')
print()
