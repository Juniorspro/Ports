import numpy as np, json
d='rezo/'; j=json.load(open(d+'base.json')); P=np.fromfile(d+'reposo.pos',np.int16).reshape(-1,3)/1e4; F=np.fromfile(d+'base.idx',np.uint32).reshape(-1,3)
for m,a,n in j['grupos']:
    f=F[a:a+n]; c=P[np.unique(f)].mean(0); A,B,C=P[f[:,0]]-c,P[f[:,1]]-c,P[f[:,2]]-c; v=(np.cross(A,B)*C).sum()/6
    if m>0 and v<0: F[a:a+n]=f[:,::-1]; print('volteado',m,j['mats'][m]['m'],v)
F.tofile(d+'base.idx')
