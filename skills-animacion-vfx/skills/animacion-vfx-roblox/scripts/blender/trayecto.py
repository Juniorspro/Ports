"""Trasladar el muñeco en los medios cuadros de vuelo sin interpolar el gesto.
Los extremos son dos dibujos del guion. En 14-18 se desplaza en 14.5, 15.5,
16.5 y 17.5. La rotación sigue a 30 y el dibujo de ambos extremos queda intacto."""
import re
from base import curvas,clave

def tramos(palabras,fin,cortes):
    usar=set()
    if not palabras:raise ValueError('@ trayecto requiere un intervalo a-b de vuelo')
    for par in palabras:
        if not re.fullmatch('[0-9]+-[0-9]+',par):raise ValueError('Intervalo a-b inválido: '+par)
        a,b=map(int,par.split('-'))
        if not 0<=a<b<=fin:raise ValueError('Trayecto fuera del guion: '+par)
        usar.update(f for f in range(a,b) if f+1 not in cortes)
    return usar

def marca(objeto,tramo,rutas=('location',)):
    n=0
    for curva in curvas(objeto):
        if curva.data_path not in rutas:continue
        for p in curva.keyframe_points:
            if p.co.x in tramo:
                p.interpolation='LINEAR'
                n+=1
        curva.update()
    return n

def arrastra(objeto,delta):
    """Para una malla independiente reservada a un solo dibujo del viaje."""
    if objeto.parent:raise ValueError('La malla ya sigue a un padre: '+objeto.name)
    if any(c.data_path=='delta_location' for c in curvas(objeto)):
        raise ValueError('La malla ya tiene delta_location propio: '+objeto.name)
    f,d=delta
    clave(objeto,'delta_location',{f:(0.,0.,0.),f+1:tuple(d)},'LINEAR')

def resuelve(ajustes,M,esc,cortes,fluido):
    tray={l:set() for l in M}
    for a in ajustes:
        if a[0]!='trayecto':continue
        if fluido:raise ValueError('Con chop 0 el movimiento ya es continuo. Quitá trayecto.')
        if len(a)<3 or a[1] not in M:raise ValueError('Uso: @ trayecto LETRA 14-18 [24-30 ...]')
        tray[a[1]]|=tramos(a[2:],esc.frame_end,cortes)
    for l,m in M.items():
        m.trayecto=tray[l]
        if not m.trayecto:continue
        n=marca(m.O[0],m.trayecto)
        if n!=3*len(m.trayecto):raise ValueError('Falta una clave de posición en el tramo de '+l)
        for o in esc.objects:
            cap=re.match(r'^(?:desgarre|pincel|barrido)_'+re.escape(l)+r'[0-5]_([0-9]+)(?:_|$)',o.name)
            if cap:
                f=int(cap.group(1))
                if f in m.trayecto:arrastra(o,(f,m.pos[f+1]-m.pos[f]))
