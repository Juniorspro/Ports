"""cuerpos_malla.py : cuerpos R6 redondeados con lugar propio para el dibujo, cáscara de luz, pelos y hombreras → malla/*.npz"""
import numpy as np, sys
def nor(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
def guarda(n,P,N,U,I): np.savez_compressed(f'malla/{n}.npz',p=np.asarray(P,'f4'),n=np.asarray(N,'f4'),u=np.asarray(U,'f4'),i=np.asarray(I,'u4')); print(n,len(P),len(I),np.ptp(np.asarray(P),0).round(2))
# caras: normal, hacia dónde crece u (visto de afuera), hacia dónde crece v (abajo)
CA=dict(fr=((0,0,-1),(-1,0,0),(0,-1,0)),es=((0,0,1),(1,0,0),(0,-1,0)),de=((1,0,0),(0,0,-1),(0,-1,0)),iz=((-1,0,0),(0,0,1),(0,-1,0)),ar=((0,1,0),(-1,0,0),(0,0,-1)),ab=((0,-1,0),(-1,0,0),(0,0,1)))
def caja(t,b,pan,seg=3,dentro=False,by=None):
    """t tamaño, b redondeo, pan: cara→(x,y,w,h) en píxeles de 1024"""
    t=np.array(t,float)/2; bv=np.array([b,by or b,b]); P=[];N=[];U=[];I=[]
    for c,(n,u,v) in CA.items():
        n,u,v=map(lambda q:np.array(q,float),(n,u,v)); hu,hv,hn=abs(u)@t,abs(v)@t,abs(n)@t; bu,bw=abs(u)@bv,abs(v)@bv
        S=lambda h,q:np.r_[-h+q*np.array([0,.12,.32,.62,1.]),0,h-q*np.array([1.,.62,.32,.12,0])]; su,sv=S(hu,bu),S(hv,bw); o=len(P); X,Y,W,H=pan[c] if pan else (0,0,1024,1024)
        for q in sv:
            for p in su:
                s=n*hn+u*p+v*q; k=np.clip(s,-(t-bv),t-bv); d=nor((s-k)/bv); P.append(k+d*bv); N.append(nor(d/bv)); U.append(((X+(p+hu)/(2*hu)*W)/1024,(Y+(q+hv)/(2*hv)*H)/1024))
        m=len(su)
        for a in range(len(sv)-1):
            for e in range(m-1): i=o+a*m+e; I+=[(i,i+m,i+1),(i+1,i+m,i+m+1)]
    P=np.array(P);N=np.array(N);I=np.array(I); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); s=(f*N[I].mean(1)).sum(1)<0; I[s]=I[s][:,::-1]; f=np.linalg.norm(f,axis=1)>1e-8; I=I[f]
    if dentro: I=I[:,::-1]
    return P,N,np.array(U),I
PT=dict(fr=(8,8,460,460),es=(476,8,460,460),de=(8,476,230,460),iz=(246,476,230,460),ar=(484,476,460,230),ab=(484,714,460,230))
def PM(y,x0,izq):
    p=dict(fr=(8,y,230,460),de=(246,y,230,460),es=(484,y,230,460),iz=(722,y,230,460),ar=(x0,944,230,72),ab=(x0+238,944,230,72))
    if izq: # espejo: afuera sigue siendo afuera
        e=lambda q:(q[0]+q[2],q[1],-q[2],q[3]); p=dict(fr=e(p['fr']),es=e(p['es']),iz=e(p['de']),de=e(p['iz']),ar=e(p['ar']),ab=e(p['ab']))
    return p
PC=dict(fr=(8,8,400,400),es=(416,8,400,400),de=(8,416,400,400),iz=(416,416,400,400),ar=(8,824,400,192),ab=(416,824,400,192))
if __name__=='__main__':
    guarda('hd_torso',*caja((2,2,1),.13,PT)); guarda('hd_brazoD',*caja((1,2,1),.15,PM(8,8,False))); guarda('hd_brazoI',*caja((1,2,1),.15,PM(8,8,True))); guarda('hd_piernaD',*caja((1,2,1),.13,PM(476,484,False))); guarda('hd_piernaI',*caja((1,2,1),.13,PM(476,484,True))); guarda('hd_cabeza',*caja((1.2,1.2,1.2),.36,PC,by=.24))
    guarda('luz_torso',*caja((2,2,1),.16,None,dentro=True)); guarda('luz_miembro',*caja((1,2,1),.18,None,dentro=True)); _c=caja((1.2,1.2,1.2),.38,None,dentro=True,by=.26); _i=_c[3]; _i=_i[_c[0][:,1][_i].max(1)<-.16]; guarda('luz_cabeza',_c[0],_c[1],_c[2],_i) # sólo la mandíbula: arriba está el pelo
    # ── pelos: mechones curvos (base, dirección, largo, ancho, curva, achatado)
    def mechones(n,L,col,casco=None):
        P=[];N=[];U=[];I=[]; u0,u1=(col+.06)/10,(col+.94)/10
        for (b,d,l,w,cu,ap) in L:
            b,d,cu=np.array(b,float),nor(np.array(d,float)),np.array(cu,float); K,J=7,8; o=len(P); lado=nor(np.cross(d,(0.01,1,.02) if abs(d[1])<.9 else (1,0,.02))); al=nor(np.cross(lado,d))
            for j in range(J+1):
                s=j/J; c=b+d*l*s+cu*l*s*s; r=w*(1-s**1.7)*(1+.25*np.sin(np.pi*s))+.002; tg=nor(d+cu*2*s); la=nor(lado-tg*(lado@tg)); up=np.cross(la,tg)
                for k in range(K+1): a=2*np.pi*k/K; q=la*np.cos(a)*r+up*np.sin(a)*r*ap; P.append(c+q); N.append(nor(la*np.cos(a)*ap+up*np.sin(a))); U.append((u0+(u1-u0)*(.5+.5*np.sin(a)),.98-.96*s))
            for j in range(J):
                for k in range(K): i=o+j*(K+1)+k; I+=[(i,i+1,i+K+2),(i,i+K+2,i+K+1)]
        if casco: # gorro de pelo pegado a la cabeza
            p,nn,_,ii=caja(casco[0],.38,None); p=p+np.array(casco[1]); y0=casco[2]; k=p[:,1][ii].min(1)>y0; k|=(p[:,2][ii].mean(1)>casco[3])&(p[:,1][ii].min(1)>-.42); ii=ii[k]; o=len(P); P+=list(p); N+=list(nn); U+=[(u0+(u1-u0)*(.3+.4*((x*3)%1)),.92) for x,_,_ in p]; I=[*I,*(ii+o)]
        P=np.array(P);N=np.array(N);I=np.array(I); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); s=(f*N[I].mean(1)).sum(1)<0; I[s]=I[s][:,::-1]; q=np.unique(I); m=-np.ones(len(P),int); m[q]=np.arange(len(q)); guarda(n,P[q],N[q],np.array(U)[q],m[I])
    r=np.random.default_rng(3); C=((1.3,1.3,1.3),(0,.05,.04),.20,-.02)
    # héroe: puntas hacia arriba y atrás, un mechón que cae
    L=[((x*.42,.42,-.36),(x*.7,.62+.2*abs(x),-.62),.62-.1*abs(x),.17,(x*.25,-.55,-.05),.55) for x in(-1,-.45,.1,.6,1.)]
    L+=[((x*.45,.5,z),(x*.85,1.0-.25*abs(x),z*.5+.25),.95-.18*abs(x)+.1*r.random(),.25,(x*.10,.10,.35),.7) for x,z in((-.9,0),(-.45,-.18),(0,-.05),(.5,-.15),(.95,.05),(-.6,.3),(0,.35),(.62,.32))]
    L+=[((x*.5,y,.42),(x*.9,.15+y*.4,1.),.62,.22,(x*.1,.25,0),.7) for x,y in((-1,.25),(-.4,.35),(.35,.32),(1,.25),(-.6,-.1),(0,0),(.65,-.1))]+[((x*.56,.12,.06),(x*1.,-.1,.35),.45,.16,(0,.4,.2),.6) for x in(-1,1)]
    # flequillo: mechones que caen sobre la frente, uno largo entre los ojos
    L+=[((x,.60,-.58),(dx,-.62,-.34),l,w,(cx,-.10,.24),.42) for x,dx,l,w,cx in((-.52,-.22,.62,.15,.04),(-.33,-.02,.50,.14,.10),(-.13,.16,.80,.13,-.10),(.10,.05,.46,.14,.12),(.31,.16,.60,.14,.02),(.53,.28,.68,.15,-.02))]
    L+=[((x*.62,.34,-.34),(x*.10,-1,-.10),.78,.13,(x*.06,.0,-.05),.5) for x in(-1,1)]
    mechones('pelo0',L,0,C)
    # 1 corto en puntas · 2 cola alta · 3 mohicano ancho · 4 melena corta despeinada · 5 vincha con mechones largos · 6 rulos en picos
    mechones('pelo1',[((x*.45,.46,z),(x*.6,1,z*.7+.1),.42+.12*r.random(),.2,(0,.1,.2),.75) for x in(-.9,-.3,.3,.9) for z in(-.4,0,.4)]+[((x*.4,.45,-.4),(x*.3,.5,-.7),.36,.15,(0,-.5,0),.6) for x in(-.8,0,.8)],1,C)
    mechones('pelo2',[((x*.42,.46,-.4),(x*.8,.15,-.8),.55,.16,(x*.1,-.8,.1),.5) for x in(-1,-.5,.5,1)]+[((x*.56,.2,-.2),(x*.35,-1,-.25),.85,.13,(x*-.12,0,-.05),.5) for x in(-1,1)]+[((x*.1,.62,.36),(x*.35,.8,1.),1.5+.2*r.random(),.2,(x*.05,-1.0,.1),.7) for x in(-1.2,-.4,.4,1.2)]+[((0,.55,.4),(0,.7,1),1.75,.24,(0,-.95,.1),.8)],2,C)
    mechones('pelo3',[((0,.5-.06*k,-.42+.2*k),(0,1.,-.35+.25*k),.55+.12*np.sin(k),.2,(0,0,.35),.95) for k in range(6)]+[((x*.14,.5-.05*k,-.3+.2*k),(x*.4,1.,-.2+.2*k),.42,.17,(0,0,.3),.9) for k in range(5) for x in(-1,1)],3,((1.24,1.24,1.24),(0,.02,.02),.34,.5))
    mechones('pelo4',[((x*.5,.44,-.34),(x*.8,-.2,-.6),.6,.18,(x*-.1,-.4,.1),.5) for x in(-1,-.6,-.15,.3,.75,1.05)]+[((x*.56,.2,z),(x*.7,-1,z*.5),.8,.2,(x*.25,.1,0),.55) for x in(-1,1) for z in(-.1,.2,.45)]+[((x*.45,.2,.5),(x*.25,-1,.45),.8,.22,(0,.1,.2),.6) for x in(-1,-.35,.35,1)]+[((x*.3,.6,0),(x*.8,.7,.2),.35,.18,(0,-.3,0),.7) for x in(-1,0,1)],4,C)
    mechones('pelo5',[((x*.45,.5,z),(x*.8,.8,z+.3),.55,.2,(0,-.5,.4),.7) for x in(-1,-.3,.4,1) for z in(-.25,.25)]+[((x*.35,.3,.56),(x*.2,-.7,.7),1.1,.18,(x*.15,-.1,.25),.6) for x in(-1,0,1)],5,C)
    mechones('pelo6',[((x*.5,.42,z),(x*1.,.8,z*1.4),.4,.24,(0,-.3,0),.95) for x in(-1,-.33,.33,1) for z in(-.42,0,.42)]+[((x*.58,.05,z),(x*1.,.1,z),.34,.22,(0,-.2,0),.95) for x in(-1,1) for z in(-.1,.35)],6,C)
    # rival: cresta de cuernos hacia atrás
    L7=[((0,y,z),(0,dy,dz),l,w,(0,cy,cz),.6) for y,z,dy,dz,l,w,cy,cz in((.50,-.50,1,-.35,.60,.17,.05,.55),(.56,-.28,1,.05,.92,.23,0,.6),(.56,0,1,.45,1.05,.25,-.1,.55),(.50,.28,.85,.8,1.05,.25,-.3,.4),(.34,.52,.5,1,1.0,.24,-.5,.2),(.08,.58,.1,1,.9,.22,-.6,.1),(-.2,.56,-.2,1,.75,.19,-.5,0))]
    L7+=[((x*.17,y,z),(x*.35,dy,dz),l,.16,(x*.05,-.1,.4),.7) for x in(-1,1) for y,z,dy,dz,l in((.52,-.38,1,-.1,.55),(.54,-.1,.9,.4,.70),(.48,.22,.7,.8,.72),(.26,.52,.3,1,.68),(-.04,.56,-.1,1,.6))]
    L7+=[((x*.44,.42,-.30),(x*.75,.75,-.1),.66,.13,(x*-.05,.35,.35),.9) for x in(-1,1)]
    mechones('pelo7',L7,7)
    # hombrera: tres lajas curvas encimadas que salen del hombro
    P=[];N=[];U=[];I=[]
    for q,(e,y,l) in enumerate(((.74,.30,1.35),(.66,.02,1.15),(.60,-.24,.95))):
        J,K=8,6; o=len(P)
        for s in(0,1):
            for j in range(J+1):
                a=np.radians(-12+124*j/J); 
                for k in range(K+1): z=(k/K-.5)*l*(1-.18*(j/J)); R=e+(.07 if s==0 else 0)+(.10*(j/J)**3); P.append((np.sin(a)*R*1.05-.12,np.cos(a)*R*.8+y-.36,z)); N.append(np.array((np.sin(a),np.cos(a),z*.3))*(1 if s==0 else -1)); U.append((k/K,(q+(.03+.94*j/J))/3))
        for s in(0,1):
            for j in range(J):
                for k in range(K): i=o+s*(J+1)*(K+1)+j*(K+1)+k; I+=[(i,i+1,i+K+2),(i,i+K+2,i+K+1)]
        for k in range(K): i=o+J*(K+1)+k; g=(J+1)*(K+1); I+=[(i,i+1,i+g+1),(i,i+g+1,i+g)]
        for k,nz in((0,-1),(K,1)): # tapas de adelante y atrás: la laja es maciza, de frente no queda un alambre
            c=len(P)
            for j in range(J+1): x,y_,z=P[o+j*(K+1)+k]; cx,cy=-.12,y-.36; P+= [(x,y_,z),(cx+(x-cx)*.30,cy+(y_-cy)*.30-.05,z*.96)]; N+=[np.array((0,.15,nz))]*2; v=(q+(.03+.94*j/J))/3; U+=[(.04,v),(.10,(q+.45+.2*j/J)/3)]
            for j in range(J): i=c+2*j; I+=[(i,i+1,i+3),(i,i+3,i+2)]
    P=np.array(P);N=nor(np.array(N));I=np.array(I); f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); s=(f*N[I].mean(1)).sum(1)<0; I[s]=I[s][:,::-1]; guarda('hombrera',P,N,U,I)
    # tela: 12 tablitas unidas; se dobla moviendo 6 tramos (cada tramo una malla con su parte del dibujo)
    for q in range(6):
        P=[];N=[];U=[];I=[]; W=10
        for s in(1,-1):
            for j in(0,1):
                for k in range(W+1): x=k/W-.5; y=(j-.5)*1.06; z=.12*np.cos(x*np.pi*5+q*.4)*(.35+.65*(q+1-j)/6); P.append((x,y,z+s*.012)); N.append((.0,0,s)); U.append((.02+.96*(k/W),(q+1-j)/6*.97+.015))
        for s in(0,1):
            for k in range(W): i=s*2*(W+1)+k; I+=[(i,i+1,i+W+2),(i,i+W+2,i+W+1)]
        P=np.array(P);N=np.array(N,float);I=np.array(I)
        for k in range(len(P)): x=P[k,0]; dz=-.12*np.pi*5*np.sin(x*np.pi*5+q*.4)*.6; N[k]=nor(np.array((-dz*.5,0,1.)))*(1 if N[k,2]>0 else -1)
        f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); s=(f*N[I].mean(1)).sum(1)<0; I[s]=I[s][:,::-1]; guarda('tela%d'%(q+1),P,N,U,I)
