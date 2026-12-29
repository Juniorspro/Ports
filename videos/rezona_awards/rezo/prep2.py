import cv2, numpy as np, os, json, subprocess, glob
from concurrent.futures import ThreadPoolExecutor
os.makedirs('mat/xs',exist_ok=True); os.makedirs('mat/cs',exist_ok=True); os.makedirs('mat/gs',exist_ok=True)
def pega(n):
    im=cv2.imread(f'mat/x/{n}.png',cv2.IMREAD_UNCHANGED); k=900/max(im.shape[:2]); im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC); im=cv2.copyMakeBorder(im,34,34,34,34,cv2.BORDER_CONSTANT,value=(0,0,0,0)); a=im[...,3]
    d0=cv2.distanceTransform((a<110).astype(np.uint8),cv2.DIST_L2,5); al=np.clip(15.5-d0,0,1); al=cv2.GaussianBlur(al,(0,0),2.2); al=np.clip((al-.35)/.3,0,1); A=(a/255.)[...,None]; rgb=im[...,:3]*A+255*(1-A); o=np.dstack([rgb,al*255]).astype(np.uint8); cv2.imwrite(f'mat/xs/{n}.png',o)
    m=(al>.5).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); d=cv2.distanceTransform(m,cv2.DIST_L2,5); h=1-np.exp(-d/70); h=cv2.GaussianBlur(h.astype(np.float32),(0,0),9)*m; cv2.imwrite(f'mat/xs/{n}_h.png',(h/h.max()*255).astype(np.uint8)); return n,o.shape[:2]
def tapa(f):
    n=os.path.basename(f).rsplit('.',1)[0]; im=cv2.imread(f); h,w=im.shape[:2]; q=4/7
    if w/h>q: nw=int(h*q); x=(w-nw)//2; im=im[:,x:x+nw]
    else: nh=int(w/q); y=int((h-nh)*.3); im=im[y:y+nh]
    cv2.imwrite(f'mat/cs/{n}.jpg',cv2.resize(im,(400,700),interpolation=cv2.INTER_AREA),[1,90])
def clip(a):
    n,ss,f=a; d=f'mat/gs/{n}'; os.makedirs(d,exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-ss',str(ss),'-t','2.6','-i',f'mat/g/{f}','-vf','fps=15,scale=440:-2','-q:v','4',f'{d}/%02d.jpg']); return n,len(os.listdir(d))
with ThreadPoolExecutor(3) as e:
    print(list(e.map(pega,['frost-bros','scream-park','abyss-fall','azure-academy','space-scrapper','rezonaquarium','garuda','earth-empires','knights-idle','nebula-leap','shadow-deal'])))
    list(e.map(tapa,glob.glob('mat/c/*'))); print(len(os.listdir('mat/cs')))
    print(list(e.map(clip,[('frost-bros',2,'frost-bros_forgex.mp4'),('space-scrapper',1,'space-scrapper_forgex.mp4'),('earth-empires',6,'earth-empires.mp4'),('school-basketball',5.5,'school-basketball.mp4'),('knights-idle',2,'knights-idle.mp4')])))
