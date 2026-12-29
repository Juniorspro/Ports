import cv2, numpy as np, json, sys
def traza(f, sal, eps, minimo, suave=1.2, esc=1.):
    im=cv2.imread(f,cv2.IMREAD_UNCHANGED); a=cv2.GaussianBlur(im[...,3],(0,0),suave); h,w=a.shape; c,j=cv2.findContours((a>127).astype(np.uint8),cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); R=[]
    if c:
        for i,q in enumerate(c):
            if j[0][i][3]>=0 or cv2.contourArea(q)<minimo: continue
            def pol(q): p=cv2.approxPolyDP(q,eps,True)[:,0].astype(float); return [[round((x-w/2)/h*esc,4),round((h/2-y)/h*esc,4)] for x,y in p]
            hs=[]; k=j[0][i][2]
            while k>=0:
                if cv2.contourArea(c[k])>minimo: hs.append(pol(c[k]))
                k=j[0][k][0]
            x,y,ww,hh=cv2.boundingRect(q); col=im[y:y+hh,x:x+ww]; m=col[...,3]>200; bgr=col[m][:,:3].mean(0)
            R.append(dict(p=pol(q),h=hs,c=[int(v) for v in bgr[::-1]],bb=[round((x+ww/2-w/2)/h,4),round((h/2-y-hh/2)/h,4),round(ww/h,4),round(hh/h,4)]))
    json.dump(R,open(sal,'w')); print(sal,len(R),sum(len(r['p']) for r in R),[ (r['c'],r['bb']) for r in R][:40])
traza('mat/marca/l2.png','rezo/marca.json',.9,200); traza('mat/marca/l1.png','rezo/logo.json',.8,60,.9)
