import cv2,numpy as np,json,glob,os
m=cv2.imread('orig/x397.jpg').astype(np.float32);L=m.mean(2);a=np.clip((243-L)/70,0,1)**.8;a[:4]=0;a[-4:]=0
n,lb,st,_=cv2.connectedComponentsWithStats((cv2.dilate(a,np.ones((9,9)))>.08).astype(np.uint8));k=sorted(range(1,n),key=lambda i:-st[i,4])[:3]
c=np.clip(255-(246-L)*.6,110,255)
for j,i in enumerate(k):
    x,y,w,h=st[i,:4];A=a*(lb==i);o=np.dstack([c*.96,c*.985,c,A*255])[y:y+h,x:x+w].astype(np.uint8);cv2.imwrite(f'tex/pl{j}.png',o);print(j,w,h)
# grietas: lo oscuro del huevo partido → máscara de luz
e=cv2.imread('tex/e109.png',-1).astype(np.float32);l=e[...,:3].mean(2);bg=cv2.GaussianBlur(l,(0,0),25);al=(e[...,3]>200)&(cv2.erode(e[...,3],np.ones((25,25)))>200);g=np.clip((bg*.62-l)/30,0,1)*al;g=cv2.GaussianBlur(g,(0,0),1.2);o=np.dstack([np.full_like(g,255)]*3+[g*255]).astype(np.uint8);cv2.imwrite('tex/griet.png',o);print('grieta',(g>.5).mean())
