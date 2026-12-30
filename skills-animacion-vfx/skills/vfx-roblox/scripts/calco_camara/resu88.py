import sys,esq,os; from esq import *; from marcas import MA
F=135/np.tan(np.radians(44)); k=np.tan(np.radians(30))/np.tan(np.radians(44))
for z in sys.argv[1:]:
    f,s=z.split(':'); f=int(f); sem=[]
    for x in s.split('+'):
        import os
        if os.path.exists('e88/%s.npy'%x): sem.append(np.load('e88/%s.npy'%x))
        else: q=np.load('e%s.npy'%x); q[5]*=k; sem.append(q)
    if f>=106 and os.path.exists('e88/104.npy'):
        b=np.load('e88/104.npy')
        for s_ in sem: s_[12:18]=b[12:18]
    srv=np.array([12. if len(MA[f].get(n_,{}))>2 else 1.6 if n_ in MA[f] else .35 for n_ in('C','BI','BD','PI','PD')]); q,c,cs,e=resuelve(MA[f],F,sem,n=int(os.environ.get('NN','7')),seed=f,sr=srv,so=np.array([.2 if len(MA[f].get(n_,{}))>2 else .05 for n_ in('C','BI','BD','PI','PD')])); np.save('e88/%03d.npy'%f,q); print(f,[round(float(x)) for x in cs],'med %.1f p90 %.1f max %.1f'%(np.median(e),np.percentile(e,90),e.max()),'corr',np.abs(q[6:].reshape(5,6)[:,3:]).max(1).round(2).tolist(),flush=True)
