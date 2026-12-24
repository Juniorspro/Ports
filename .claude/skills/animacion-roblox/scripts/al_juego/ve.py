"""ve.py datos.json salida.jpg [cada] : hoja del recorrido completo en el juego (2 cámaras) + saltos entre cuadros"""
import json,os,sys,numpy as np,cv2; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import golpes as G
J=json.load(open(sys.argv[1])); A=np.array([[-1,0,0],[0,0,1],[0,1,0]],float); O=[0,1,3,2,5,4]
def W(fr): 
    o=[None]*6
    for i,c in enumerate(fr): o[O[i]]=np.r_[A.T@np.array(c[:3]),(A.T@np.array(c[3:]).reshape(3,3)@A).ravel()]
    return np.array(o)
F=J['f']; Ws=[W(f['c']) for f in F]; P=np.array(Ws)[:,:,:3]; TA=G.TAM
E=np.array([[w[i,:3]+(G.ESQ*TA[i])@w[i,3:].reshape(3,3).T for i in range(6)] for w in Ws]); d=np.linalg.norm(np.diff(E,axis=0),axis=-1).max(-1).max(-1)
cl=[f['clip'] for f in F]; cam=[i for i in range(1,len(F)) if cl[i]!=cl[i-1]]; print(J['est'],'salto máx',round(d.max(),2),'en',d.argmax()+1,F[d.argmax()+1]['clip'],round(F[d.argmax()+1]['k'],1),'| en los cambios:',[(cl[i][-6:] or '-',round(max(d[max(0,i-1):i+2]),2)) for i in cam],'| piso',round(E[...,2].min(),2))
if len(sys.argv)>2:
    ini=max(0,(cam[1] if len(cam)>1 else 0)-2); n=int(sys.argv[3]) if len(sys.argv)>3 else 3; im=[]
    for i in range(ini,min(len(F),ini+60*n),n):
        t=np.full((190,215,3),44,np.uint8); c=P[i,0]; G.pinta(t,[(Ws[i],None)],(-10.5,c[1]+1.2,4.2),(0,c[1]-.8,2.6),32); cv2.putText(t,f"{i} {cl[i][-7:]} {F[i]['k']:.0f}",(4,13),0,.4,(240,240,240),1,cv2.LINE_AA); im.append(t)
    while len(im)%10: im.append(np.zeros_like(im[0]))
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(im[j:j+10]) for j in range(0,len(im),10)]),[1,86])
