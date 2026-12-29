import cv2,numpy as np,glob,sys
S='/tmp/claude-0/s/948791003206/scratchpad/'; sal=sys.argv[1]; c=[]
for a in sys.argv[2:]:
    n,k=a.split(':'); 
    for f in sorted(glob.glob(S+f'po/fotos/{n}/*.jpg'))[int(k):]:
        im=cv2.imread(f); h,w=im.shape[:2]; c.append(cv2.resize(im[int(h*.05):int(h*.9),int(w*.15):int(w*.85)],(640,350)))
while len(c)%3 or not c: c.append(np.zeros((350,640,3),np.uint8))
cv2.imwrite(S+sal,np.vstack([np.hstack(c[i:i+3]) for i in range(0,len(c),3)]),[1,88])
