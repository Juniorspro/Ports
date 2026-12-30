import numpy as np,sys
q=sys.argv[1]; import importlib
N=importlib.import_module({'d':'gojo_d','u':'gojo_u'}[q]); CA=importlib.import_module({'d':'cam_gd','u':'cam_gu'}[q]); Z=np.load(f'gojo/{q}.npz')
W=sys.argv[2]; ts=[float(x) for x in sys.argv[3].split(',')]
tr=N.CU[W]; V=[k for k in vars(tr[0]) if isinstance(getattr(tr[0],k),(int,float))]
print(V[:12],[tuple(round(float(getattr(x,k)),2) for k in V[:3]) for x in tr][:14])
import inspect
ini=[float(getattr(x,'t0',getattr(x,'a0',0))) for x in tr]
for t in ts:
    i=max((j for j,x in enumerate(ini) if x<=t+1e-6),key=lambda j:ini[j]); n=len(Z[f'{W}_{i}_p']); k=min(n-1,int(round((t-ini[i])*60))); p=Z[f'{W}_{i}_p'][k]+np.array([0,float(getattr(tr[i],'sube',0) or 0),0]); R=Z[f'{W}_{i}_R'][k]; c,m,f,g=CA.en(t)
    fw=(m-c)/np.linalg.norm(m-c); up=np.array([0,1.,0]); r=np.cross(fw,up); r/=np.linalg.norm(r); u=np.cross(r,fw); a=np.radians(g); r2=r*np.cos(a)+u*np.sin(a); u2=-r*np.sin(a)+u*np.cos(a); T=np.tan(np.radians(f)/2)
    pr=lambda q:(round(float((q-c)@r2/((q-c)@fw)/T),2),round(float((q-c)@u2/((q-c)@fw)/T),2))
    print(t,'cab',np.round(p[1],2),'ojos',pr(p[1]+R[1]@np.array([0,.12,-.6])),'boca',pr(p[1]+R[1]@np.array([0,-.2,-.6])),'top',pr(p[1]+R[1]@np.array([0,.6,0])),'mD',pr(p[2]),'mI',pr(p[3]),'tor',pr(p[0]),'arr',np.round(R[1][:,1],2))
