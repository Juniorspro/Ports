import sys; from golpe import *; from dibu import *; O=[]
for f in [int(x) for x in sys.argv[2:]]:
    q=np.load('g/%03d.npy'%f); R,C=partes(q); R=np.array(R); C=np.array(C); z=6; v=cv2.imread('../ref6/fa/%03d.png'%f)[:,::-1].copy(); v=cv2.resize(v[134:196,200:274],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC); W_,H_=74*z,62*z
    def P(R,C,c,A,Ff,cx,cy,bg,ln=None):
        im=bg.copy(); s=np.array([-.7,.6,.4]); s/=np.linalg.norm(s); Q=[]
        for p,n,i in caras(R,C):
            if (p.mean(0)-c)@n>=0: continue
            o=(p-c)@A; uv=np.stack([cx-Ff*o[:,0]/o[:,2],cy+Ff*o[:,1]/o[:,2]],1); Q.append((np.linalg.norm(p.mean(0)-c),uv,n,i))
        for d,uv,n,i in sorted(Q,key=lambda t:-t[0]):
            l=.55+.45*max(0,n@s)+.1*n[1]
            if ln is None: cv2.fillConvexPoly(im,(uv*16).astype(np.int32),tuple(float(min(255,k*l)) for k in CO[i]),cv2.LINE_AA,4)
            cv2.polylines(im,[(uv*16).astype(np.int32)],True,(40,40,235) if ln else tuple(float(k*l*.7) for k in CO[i]),1,cv2.LINE_AA,4)
        return im
    I_=np.eye(3); cx,cy=(239-200)*z,(134-134)*z; bg=np.full((H_,W_,3),120,np.uint8); a=P(R,C,np.zeros(3),I_,F*z,cx,cy,v,1); b=P(R,C,np.zeros(3),I_,F*z,cx,cy,bg)
    o=C[0]; cc=o+np.array([-7,3,0.]); d=P(R,C,cc,mira(cc,o+[0,-.5,0]),330,W_/2,H_/2,bg); cv2.putText(v,str(f),(6,30),0,1,(0,255,255),2); O.append(np.vstack([v,a,b,d]))
cv2.imwrite(sys.argv[1],np.hstack(O),[1,88])
