from losas import *; from juntar import *; F=135/np.tan(np.radians(44))
for f in range(84,146):
    im=I[f-1].astype(float); m=(im.min(-1)>228); y,x=np.mgrid[0:H,0:W]; m&=(y<HZ[f-1,0]-40)&(x<400); n,l,s,c=cv2.connectedComponentsWithStats(m.astype(np.uint8)); r=[(s[i][4],c[i],s[i]) for i in range(1,n) if s[i][4]>25 and s[i][1]<60]
    if not r: continue
    a,b,s=max(r,key=lambda t:t[0]); u=b[0]; w=s[2]; v=(s[1]+s[3]-w/2) if s[1]==0 else b[1]
    A=ejes(HZ[f-1],F); d=A@np.array([(u-W/2)/F,-(v-H/2)/F,-1.]); d/=np.linalg.norm(d); print(f,'px %.0f %.0f area %d ancho %d'%(u,v,a,w),'rumbo %.1f elev %.1f'%(np.degrees(np.arctan2(d[0],-d[2])),np.degrees(np.arcsin(d[1]))))
