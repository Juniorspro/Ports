"""busca los ángulos con que cada dedo envuelve un mango de verdad: python3 py/agarre.py radio inclinación"""
import numpy as np,sys
R=float(sys.argv[1]) if len(sys.argv)>1 else .07; TI=np.radians(float(sys.argv[2]) if len(sys.argv)>2 else 16)
NUD=np.array([(.150,-.262,-.012),(.052,-.290,.014),(-.050,-.280,.010),(-.146,-.246,-.014)]); LA=np.array([.235,.155,.135]); LE=[.94,1.05,.98,.80]; EJ=np.array([np.cos(TI),-np.sin(TI),0]); P0=np.array([0,-.245,-.055-R])
rx=lambda a:np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
def di(p): q=p-P0; return np.linalg.norm(q-np.outer(q@EJ,EJ),axis=1)
for i in range(4):
    mj=(9,)
    for m in np.radians(np.arange(20,96,3)):
        for p in np.radians(np.arange(20,112,3)):
            for d in np.radians(np.arange(10,80,5)):
                M=rx(m); a=NUD[i]; b=a+M@[0,-LA[0]*LE[i],0]; M2=M@rx(p); c=b+M2@[0,-LA[1]*LE[i],0]; M3=M2@rx(d); e=c+M3@[0,-LA[2]*LE[i],0]; S=np.linspace(0,1,5)[:,None]; D=[di(a+(b-a)*S)-R-.034,di(b+(c-b)*S)-R-.031,di(c+(e-c)*S)-R-.026]
                w=sum((np.minimum(x,0)**2).sum()*9 for x in D)+(D[0][3]**2)*.6+(D[1][2]**2)+(D[2][2:]**2).mean()+.0006*(d-.68*p)**2
                if w<mj[0]: mj=(w,m,p,d,min(x.min() for x in D))
    print(i,'mcp %.2f pip %.2f dip %.2f'%mj[1:4],'se mete %.3f'%mj[4],'error %.5f'%mj[0])
