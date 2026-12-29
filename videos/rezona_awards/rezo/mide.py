import numpy as np, json
d='rezo/'; j=json.load(open(d+'base.json')); P=np.fromfile(d+'reposo.pos',np.int16).reshape(-1,3)/1e4; F=np.fromfile(d+'base.idx',np.uint32).reshape(-1,3)
P=np.c_[P[:,0],P[:,2],-P[:,1]]   # three: x, y arriba, z al frente
for m,a,n in j['grupos']:
    v=P[np.unique(F[a:a+n])]; print(j['mats'][m]['m'],v.min(0).round(3),v.max(0).round(3),v.mean(0).round(3))
a,n=[(a,n) for m,a,n in j['grupos'] if m==0][0]; v=P[np.unique(F[a:a+n])]
for y in np.arange(.05,1.5,.1):
    q=v[abs(v[:,1]-y)<.03]; q=q[abs(q[:,0])<.34]
    if len(q): print(round(y,2),'x',q[:,0].min().round(3),q[:,0].max().round(3),'z',q[:,2].min().round(3),q[:,2].max().round(3))
for x in('sobre','come','viejo','explora','meme'):
    k=json.load(open(d+x+'.json')); h=k['huesos']; i=len(h)//2; print(x,h[i].keys() if isinstance(h[i],dict) else '')
    for b in('mano.D','mano.I','cabeza'): M=np.array(h[i][b]).reshape(4,4).T; p=M[:3,3]; print('  ',b,(p[0].round(3),p[2].round(3),(-p[1]).round(3)))
