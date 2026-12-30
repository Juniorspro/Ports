import cv2,numpy as np,json
exec(open('recvid.py').read().split("def borde")[1].join(['def borde','']).split('v=cv2.VideoCapture')[0])
F=json.load(open('clip/map.json'));C={};H=[]
for i,q in enumerate(F):
    if q not in C:
        im=cv2.imread(f'clip/f/{q+1:04d}.png').astype(np.float32)/255;A=cv2.imread(f'clip/a{q:04d}.png',0).astype(np.float32)/255
        h=A.shape[0];_,l,st,_=cv2.connectedComponentsWithStats((A>.3).astype(np.uint8));A=A*cv2.dilate((l==1+st[1:,4].argmax()).astype(np.uint8),np.ones((9,9)));C={q:np.dstack([borde(im,A),A])}
    cv2.imwrite(f'mat/can/{i:03d}.webp',(C[q].clip(0,1)*255).round().astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
    if i%10==4:
        x=C[q];H.append((x[...,:3]*x[...,3:]+(1-x[...,3:])*np.array([.75,.45,.2]))*255)
cv2.imwrite('h/can.jpg',cv2.resize(np.vstack([np.hstack(H[:5]),np.hstack(H[5:10])]),None,fx=.42,fy=.42,interpolation=3));print(len(F),len(H))
