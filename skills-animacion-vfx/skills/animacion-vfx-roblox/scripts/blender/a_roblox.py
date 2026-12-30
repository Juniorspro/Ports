"""Exporta las poses de un actor R6 y reconstruye sus matrices desde el XML.
Para controlar la posición entre dibujos de un vuelo usa claves intermedias
de traslación. La escala de los miembros, los efectos y el montaje quedan en el video.
Ver lecciones/24 para importar y comprobar el resultado en Studio.
"""
import argparse,os,tempfile,subprocess
from pathlib import Path
import sys, xml.etree.ElementTree as ET
from rig import *

A = np.array([[-1, 0, 0], [0, 0, 1], [0, 1, 0]], float)             # Blender (mira a −Y, Z arriba) → Roblox (mira a −Z, Y arriba)
Y90, Y270 = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]; RAIZ = [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]


def cf(p, R): m = np.eye(4); m[:3, :3] = R; m[:3, 3] = p; return m


#            nombre Roblox      C0                          C1
R6 = {0: ('Torso',     cf((0, 0, 0), RAIZ),      cf((0, 0, 0), RAIZ)),
      1: ('Head',      cf((0, 1, 0), RAIZ),      cf((0, -.5, 0), RAIZ)),
      2: ('Right Arm', cf((1, .5, 0), Y90),      cf((-.5, .5, 0), Y90)),
      3: ('Left Arm',  cf((-1, .5, 0), Y270),    cf((.5, .5, 0), Y270)),
      4: ('Right Leg', cf((1, -1, 0), Y90),      cf((.5, 1, 0), Y90)),
      5: ('Left Leg',  cf((-1, -1, 0), Y270),    cf((-.5, 1, 0), Y270))}


def item(padre, clase, nombre, **pr):
    i = ET.SubElement(padre, 'Item', {'class': clase}); P = ET.SubElement(i, 'Properties'); ET.SubElement(P, 'string', name='Name').text = nombre
    for k, (t, v) in pr.items(): ET.SubElement(P, t, name=k).text = str(v)
    return i, P


ESTILO = [1]                                                         # Enum.PoseEasingStyle: 0 Linear, 1 Constant


def pose(padre, nombre, T, peso=1):
    i, P = item(padre, 'Pose', nombre, EasingDirection=('token', 0), EasingStyle=('token', ESTILO[0]), Weight=('float', peso)); c = ET.SubElement(P, 'CoordinateFrame', name='CFrame')
    for k, v in zip(('X', 'Y', 'Z'), T[:3, 3]): ET.SubElement(c, k).text = f'{v:.9g}'
    for a in range(3):
        for b in range(3): ET.SubElement(c, f'R{a}{b}').text = f'{T[a, b]:.9g}'
    return i



def lee_cf(p):
    c=p.find('Properties/CoordinateFrame')
    vals=[float(c.find(k).text) for k in ('X','Y','Z',*(f'R{x}{y}' for x in range(3) for y in range(3)))]
    return cf(vals[:3],np.array(vals[3:]).reshape(3,3))

def verifica(ruta,FS,mundo,base):
    claves=[k for k in ET.parse(ruta).getroot().iter('Item') if k.get('class')=='Keyframe']
    if len(claves)!=len(FS):raise ValueError('Faltan claves en el XML.')
    peor=0.
    inv=np.linalg.inv
    for tick,K in zip(FS,claves):
        tiempo=float(K.find("Properties/float[@name='Time']").text)
        if abs(tiempo-(tick-FS[0])/60)>1e-6:raise ValueError('Tiempo incoherente tras releer el XML.')
        t=K.find('Item/Item')
        to=base@R6[0][1]@lee_cf(t)@inv(R6[0][2])
        if len(t.findall('Item'))!=5:raise ValueError('Faltan partes del R6.')
        mats=[to]+[to@R6[i][1]@lee_cf(p)@inv(R6[i][2]) for i,p in enumerate(t.findall('Item'),1)]
        for i,m in enumerate(mats):
            error=np.max(np.abs(m-mundo(i,tick)))
            if not np.isfinite(error):raise ValueError('Matriz no finita.')
            peor=max(peor,error)
    if peor>=.001:raise ValueError(f'El error al rearmar el rig es {peor:.5f}.')
    return float(peor)

def exporta(guion,letra,salida,desde=0,hasta=None,paso=1,loop=False,fluido=False,cerrar=False):
    import escena, trayecto
    ruta=Path(salida)
    if ruta.suffix.lower()!='.rbxmx' or ruta.resolve()==Path(guion).resolve():raise ValueError('Elegí un archivo de salida .rbxmx nuevo.')
    AJ,poses=escena.separa(Path(guion).read_text(encoding='utf-8-sig'))
    T=lee(poses)
    if (letra,'t') not in T:raise ValueError('No hay torso de '+letra)
    fin=next((int(a[1]) for a in AJ if a[0]=='fin'),max(max(v) for v in T.values()))
    cortes=escena.cortes_cuerpo(AJ,fin)
    cc={int(x) for a in AJ if a[0]=='cortes_camara' for x in a[1:]}
    if any(not 0<k<=fin for k in cc):raise ValueError('cortes_camara fuera del guion')
    f0,f1=desde,fin if hasta is None else hasta
    if paso<1 or not 0<=f0<=f1<=fin:raise ValueError('Revisá el paso y los límites de exportación.')
    CORTES.clear();CORTES.update(cortes)
    ch=escena.pulso_cuerpo(AJ)
    flu=fluido or ch[0]==0
    P={f:f for f in range(fin+1)} if flu else saltos(T,fin,cortes,ch[0],ch[-1])
    viajando=set()
    for a in AJ:
        if a[:2]==['trayecto',letra]:
            if ch==[0]:raise ValueError('Quitá trayecto con chop 0.')
            if not flu:viajando.update(trayecto.tramos(a[2:],fin,set(cortes)|cc))
    tex=Path(__file__).resolve().parent/'tex'
    if not (tex/'carita.png').is_file():
        tex.mkdir(exist_ok=True)
        subprocess.run([sys.executable,str(tex.parent/'texturas.py'),str(tex)],check=True)
    limpia()
    m=Muneco(letra,'Muneco',T,str(tex),(.6,)*3,(.2,)*3,fin,cortes,paso=P,fluido=flu,**escena.opciones_actor(AJ,letra))
    # Con un paso grueso se conservan los dos lados de un corte, apoyos y viajes.
    FI={f0,f1,*(f for f in range(f0,f1+1,paso) if P[f]==f)}
    FI.update(f for (q,_),tr in T.items() if q==letra for f,v in tr.items() if '!' in v[0])
    FI.update(t for c in cortes for t in (c-1,c))
    FI.update(t for f in viajando for t in (f,f+1))
    FS=sorted({2*f for f in FI if f0<=f<=f1}|{2*f+1 for f in viajando if f0<=f<f1})
    if cerrar:FS.append(2*(f1+1))
    def mundo(i,tick):
        f=min(tick//2,f1)
        r,x=m.W[letra,i,f]
        if tick%2:
            x=x+(m.W[letra,0,f+1][1]-m.W[letra,0,f][1])*.5
        return cf(A@x,A@r@A.T)
    # Pivote quieto de referencia. La transformación de raíz se expresa en el Torso.
    base=cf(A@np.array([*m.W[letra,0,f0][1][:2],3.]),A@np.array(Matrix.Rotation(m.yaw[P[f0]],3,'Z'))@A.T)
    raiz=ET.Element('roblox',version='4')
    S,_=item(raiz,'KeyframeSequence',ruta.stem,Loop=('bool','true' if loop else 'false'),Priority=('token',2))
    inv=np.linalg.inv
    for tick in FS:
        bloqueo=(tick//2+1 in cortes) or (cerrar and tick>=2*f1)
        ESTILO[0]=0 if flu and not bloqueo else 1
        K,_=item(S,'Keyframe','Keyframe',Time=('float',f'{(tick-2*f0)/60:.8f}'))
        h=pose(K,'HumanoidRootPart',np.eye(4),0)
        to=mundo(0,tick)
        _,c0,c1=R6[0]
        t=pose(h,'Torso',inv(c0)@inv(base)@to@c1)
        for i in range(1,6):
            nom,c0,c1=R6[i]
            pose(t,nom,inv(c0)@inv(to)@mundo(i,tick)@c1)
    ruta.parent.mkdir(parents=True,exist_ok=True)
    ET.indent(raiz)
    with tempfile.TemporaryDirectory(dir=ruta.parent) as temp:
        prueba=Path(temp)/'poses.rbxmx'
        ET.ElementTree(raiz).write(prueba,encoding='utf-8')
        peor=verifica(prueba,FS,mundo,base)
        os.replace(prueba,ruta)
    resumen=dict(claves=len(FS),medios=sum(t%2 for t in FS),segundos=(FS[-1]-FS[0])/60,error=peor)
    print(f"{ruta} · {len(FS)} claves · {resumen['medios']} medios de vuelo · {resumen['segundos']:.4f} s · error máximo {peor:.7f}")
    return resumen

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('guion',type=Path);ap.add_argument('letra');ap.add_argument('salida',type=Path)
    ap.add_argument('desde',type=int,nargs='?',default=0);ap.add_argument('hasta',type=int,nargs='?')
    ap.add_argument('--paso',type=int,default=1)
    ap.add_argument('--fluido',action='store_true');ap.add_argument('--loop',action='store_true')
    ap.add_argument('--cerrar',action='store_true',help='Añadir la duración del último dibujo de 1/30 s.')
    a=ap.parse_args()
    try:exporta(**vars(a))
    except (OSError,ValueError,IndexError) as e:ap.error(str(e))
if __name__=='__main__':main()
