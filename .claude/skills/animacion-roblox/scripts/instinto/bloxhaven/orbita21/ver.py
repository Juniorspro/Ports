import sys,os
from PIL import Image
S='/tmp/claude-0/s/948791003206/scratchpad/'; out=sys.argv[1]; ks=sys.argv[2:]
z=1500//len(ks); W=Image.new('RGB',(z*len(ks),2*int(z*.86)))
for i,k in enumerate(ks):
    for j in (1,2):
        p=f'{S}po/fotos/{k}/0{j}.jpg'
        if os.path.exists(p):
            im=Image.open(p).convert('RGB'); w,h=im.size; im=im.crop((int(w*.06),0,int(w*.74),int(h*.74))); W.paste(im.resize((z,int(z*.86)),Image.LANCZOS),(i*z,(j-1)*int(z*.86)))
W.save(S+'o21/'+out,quality=90)
