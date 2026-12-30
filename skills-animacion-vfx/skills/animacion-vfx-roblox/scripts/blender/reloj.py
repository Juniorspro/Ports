"""El guion y sus sonidos tienen base 30. La unidad interna es un tick de 1/60 s."""
from decimal import Decimal, InvalidOperation
import re
from pathlib import Path

def tick(s):
    try: x=Decimal(str(s))*2
    except InvalidOperation as e: raise ValueError(f'cuadro no válido: {s}') from e
    if not x.is_finite() or x<0 or x!=int(x):
        raise ValueError(f'Usá cuadros enteros o medios, sin negativos: {s}')
    return int(x)

def nombre(k):
    return f'{k//2:04d}' + ('_5' if k%2 else '') + '.png'

def numero(k):
    return str(k//2) + ('.5' if k%2 else '')

def rango(s):
    ab,sep,p=s.partition(':')
    if '-' not in ab and not sep: return [tick(ab)]
    if ab.count('-')!=1:raise ValueError('Usá un número de cuadro o a-b:paso')
    a,b=map(tick, ab.split('-'))
    step=tick(p) if sep else 2
    if not step or b<a: raise ValueError('Rango inverso o paso cero')
    return list(range(a,b+1,step))

def archivos(d):
    fotos={}
    for p in Path(d).glob('*.png'):
        if not re.fullmatch(r'[0-9]+(?:_5)?',p.stem): continue
        k=tick(p.stem.replace('_','.'))
        if k in fotos: raise ValueError(f'Dos PNG para el mismo cuadro {numero(k)}')
        fotos[k]=p
    return fotos

def secuencia(d,fps=None,ultimo=None):
    if ultimo is not None and (not isinstance(ultimo,int) or ultimo<0):raise ValueError("El último dibujo debe ser un entero mayor o igual que cero")
    fotos=archivos(d)
    if not fotos: raise ValueError(f'No hay PNG numerados en {d}')
    medios=any(k%2 for k in fotos)
    if fps is None: fps=60 if medios else 30
    if fps not in (30,60): raise ValueError('Los FPS válidos son 30 o 60')
    if fps==60 and not medios:
        raise ValueError('Faltan medios cuadros para 60 fps. Usá haz.py --fps 60.')
    step=60//fps
    limite=max(fotos) if ultimo is None else 2*ultimo+2-step
    if ultimo is None and fps==60 and not limite%2:
        # Compatibilidad con el rango histórico 0-fin:.5. El último dibujo dura 1/30.
        fotos[limite+1]=fotos[limite]
        limite+=1
    for k in range(0,limite+1,step):
        if k not in fotos:raise ValueError(f'Falta {nombre(k)}. El montaje se detuvo para no correr el audio.')
    return fps, [(k,fotos[k]) for k in range(0,limite+1,step)]

def paradas(cadena,fin):
    out={}
    for s in (cadena or '').split(','):
        if not s:continue
        if not re.fullmatch(r'[0-9]+:[0-9]+',s):
            raise ValueError('Pausa inválida. Usá cuadro:duración, por ejemplo 40:4')
        f,n=map(int,s.split(':'))
        if not 0<=f<=fin or n<0 or f in out:raise ValueError(f'Pausa inválida o repetida: {s}')
        out[f]=n
    return out

def corre(f,pausas):
    return f+sum(n for k,n in pausas.items() if f>k)

def registro(lista,fps,pausas):
    """(tick en el guion, archivo, es repetición). Nunca corre el ataque de un impacto."""
    if fps not in (30,60):raise ValueError('Elegí 30 o 60 fps')
    for k,p in lista:
        yield k,p,False
        if k%2==0:
            for _ in range(pausas.get(k//2,0)*(fps//30)):
                yield k,p,True

def montaje(lista,fps,pausas):
    return [p for k,p,repetido in registro(lista,fps,pausas)]

def escribe_mapa(ruta,lista,fps,pausas,etiquetas=None):
    """Escribe desde la misma cadena de exposiciones que alimenta FFmpeg.
    Acepta una etiqueta opcional por índice del video para los cortes de tinta."""
    import csv,tempfile,os
    ruta=Path(ruta)
    ruta.parent.mkdir(parents=True,exist_ok=True)
    archivo=None
    try:
        with tempfile.NamedTemporaryFile(mode='w',dir=ruta.parent,newline='',delete=False,encoding='utf-8') as h:
            archivo=Path(h.name)
            w=csv.writer(h,lineterminator='\n')
            w.writerow(['cuadro_video','segundo_inicio','muestra_48000','cuadro_guion','pausa_agregada','capa'])
            for i,(k,p,repetido) in enumerate(registro(lista,fps,pausas)):
                w.writerow([i,f'{i/fps:.6f}',i*48000//fps,numero(k),int(repetido),(etiquetas or {}).get(i,'escena')])
        os.replace(archivo,ruta)
    finally:
        if archivo is not None:archivo.unlink(missing_ok=True)
