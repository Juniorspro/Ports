"""Smear de exposición única. Malla tridimensional, con anchos en studs y color plano.
@ pincel A2 en 17 19 largo 1.6 ancho .37 punta .7 arco .24 camara .3 paleta 131D42 165987 43D0DE CCF9FF
El tiempo se lee hacia atrás. Nunca arrastra una pose anterior al último corte.
"""
from math import sin,pi
from mathutils import Vector as V
import bpy,math
from base import clave,sin_sombra,obj,C1,malla,lin,N

def opaco(c):
    x=bpy.data.materials.get('Pincel · '+c)
    if x:return x
    m=bpy.data.materials.new('Pincel · '+c)
    n=N(m);m.diffuse_color=(*lin(bytes.fromhex(c)),1.)
    n.sale(n('Emission',m.diffuse_color[:],1.33).outputs[0])
    m.cycles.emission_sampling='NONE'
    return m

def parametros(a):
    k=2
    if len(a)<4 or len(a[1])!=2 or a[1][-1] not in '012345' or a[2]!='en':
        raise ValueError('Uso: @ pincel A2 en 12 14 [largo 1.5] [ancho .41] [...]')
    p={'largo':1.68,'ancho':.39,'arco':0.,'punta':.67,'camara':.35,'giro':0.,'hacia':0.}
    pal=['091B33','184276','32B2D1','D6FAFD']
    k=3;f=[]
    while k<len(a) and a[k].isdigit():f.append(int(a[k]));k+=1
    if not f:raise ValueError('Indicá los cuadros después de en')
    while k<len(a):
        key=a[k];k+=1
        if key=='paleta':
            pal=a[k:k+4];k+=4
            if len(pal)!=4 or any(len(c)!=6 or len(bytes.fromhex(c))!=3 for c in pal):raise ValueError('paleta necesita cuatro RGB de seis dígitos')
        elif key in p and k<len(a):p[key]=float(a[k]);k+=1
        else:raise ValueError('Opción de pincel desconocida o incompleta: '+key)
    if not all(math.isfinite(x) for x in p.values()) or not(.05<=p['largo']<=8 and .001<=p['ancho']<=6 and 0<=p['camara']<=1 and -1.3<=p['punta']<=1.3):
        raise ValueError('Pincel fuera de rango. largo .05–8, ancho .001–6, camara 0–1, punta −1.3–1.3')
    return a[1],sorted(set(f)),p,pal

def pincel(P,cam,ancho,arco,giro=0.,hacia=0.):
    # Parametrización por longitud de cuerda aproximada. Evita pilas de anillos
    # si la mano se detuvo antes de disparar el arco.
    puntos=[P[0]]
    for u in P[1:]:
        if (u-puntos[-1]).length>.004:puntos.append(u)
    if len(puntos)<2:return [],[],[]
    D=[0.]
    for a,b in zip(puntos,puntos[1:]):D.append(D[-1]+(a-b).length)
    if D[-1]<.25*ancho:return [],[],[]
    def tang(k):
        if k==0:return (puntos[1]-puntos[0]).normalized()
        if k==len(puntos)-1:return (puntos[-1]-puntos[-2]).normalized()
        a=(puntos[k]-puntos[k-1]).normalized()
        b=(puntos[k+1]-puntos[k]).normalized()
        return .5*(a+b)
    def sonda(u):
        t=u*D[-1];k=max(j for j in range(len(D)-1) if D[j]<=t)
        L=D[k+1]-D[k];t=(t-D[k])/L
        p=puntos[k].lerp(puntos[k+1],t*t*(3-2*t))
        return p+(tang(k)*(1-t)-tang(k+1)*t)*(L*t*(1-t))
    v=(cam-P[0]).normalized()
    b=(P[-1]-P[0]).cross(v)
    if b.length<.0001:return [],[],[]
    b.normalize()
    def eje(u):
        return sonda(u)+4*u*(1-u)*arco*b+v*hacia*(1-u)
    def tramo(u):
        c=eje(u);t=(eje(min(1.,u+.005))-eje(max(0.,u-.005))).normalized()
        q=(cam-c).normalized()
        lat=t.cross(q)
        if lat.length<.01:lat=b
        lat=lat.normalized()
        if lat.dot(b)<0:lat=-lat
        return c,lat,q
    verts=[];caras=[];indices=[]
    # Una mancha grande, dos cortes interiores, tres cerdas de contorno.
    def tira(k0,k1,desp,vuelo,r,depth,m,irregular=0.,n=18):
        z=len(verts)
        for j in range(n+1):
            a=j/n;u=k0+(k1-k0)*a
            c,lat,h=tramo(u)
            perfil=(1-a)**.74*(.79+.31*sin(3.8*a+.25))
            centro=c+ancho*lat*(giro*(a-a*a)+desp*(1-a)+vuelo*a+.074*irregular*sin(a*10))
            eje=centro+h*(depth*ancho*(1-a*.4)+.012)
            w=ancho*r*max(.0002,perfil)
            if k0>0:w*=min(1.,a*5.3)
            # No billboards: lomo y cuatro flancos en perspectiva.
            verts.extend([eje+lat*w,eje+h*w*.18,eje-lat*w,eje-h*w*.18])
        for j in range(n):
            for l in range(4):
                i=z+4*j+l;t=z+4*j+(l+1)%4
                caras.append((i,t,t+4,i+4));indices.append(m)
    tira(0.,.926,0.,-.05,1.11,-.02,0)
    tira(0.,.958,.031,-.014,.914,.117,1)
    tira(.024,.979,.72,.54,.23,.25,2)
    tira(.014,.73,.87,.61,.058,.312,3)
    tira(.05,.76,-.51,-.21,.214,.255,0,.31)
    tira(.02,.56,.04,.28,.16,.305,2,.27)
    tira(.114,1.,-1.009,-.74,.081,.11,1,-.36)
    tira(.235,.907,-1.33,-.91,.035,.21,2)
    tira(.122,.73,1.24,1.119,.057,.23,3,.167)
    return verts,caras,indices

def dibuja(AJ,E,M,esc,cortes,fin):
    T=[];imp={int(a[2]) for a in AJ if a[:2]==['fx','impacto']}
    reset=esc.frame_current
    for a in AJ:
        if a[0]!='pincel':continue
        pieza,fs,p,pal=parametros(a);l=pieza[0];i=int(pieza[1])
        if l not in M:raise ValueError('Personaje inexistente: '+l)
        mats=[opaco(t) for t in pal]
        for f in fs:
            if f>fin:raise ValueError(f'Pincel fuera de guion: {f}')
            if f in imp or f in cortes or f==0:continue
            poco=max([k for k in cortes if k<=f]+[0])
            atr=min(f-poco,p['largo'])
            fs2=[f-k for k in range(math.ceil(atr)+1)]
            c,R,g=E.CAM[f];path=[]
            for j in fs2:
                esc.frame_set(j)
                punto=M[l].O[i].matrix_world@(V(C1[i])+V((0,0,-p['punta'] if i>1 else 0.)))
                if j!=f and p['camara']:
                    a0,R0,g0=E.CAM[j];d=R0.transposed()@(punto-a0)
                    d.x*=g0/g;d.y*=g0/g
                    punto=punto.lerp(c+R@d,p['camara'])
                path.append(punto)
            if atr%1>1e-6:path[-1]=path[-2].lerp(path[-1],atr%1)
            v,caras,ind=pincel(path,c,p['ancho'],p['arco'],p['giro'],p['hacia'])
            if not v:continue
            nombre=E.nombre(f'pincel_{pieza}_{f}')
            mesh=malla(nombre,v,caras)
            for m in mats:mesh.materials.append(m)
            mesh.polygons.foreach_set('material_index',ind)
            o=sin_sombra(obj(nombre,mesh,'Pincel'))
            E.ver(o,f,f);T.append(o)
    esc.frame_set(reset)
    return T
