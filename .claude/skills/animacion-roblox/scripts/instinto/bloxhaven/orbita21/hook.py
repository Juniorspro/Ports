import sys,re,glob; sys.path.insert(0,'o21')
from vig import vigente
d=vigente()
for k,f in sorted(d.items()):
    if re.search(r'Movimiento__Gojo__|Datos|Golpes\.luau|MovsG|/Movs|Gente_|PlatoM|R6|Ciudad__Mapa|Apretado',f): continue
    try: t=open(f).read()
    except: continue
    for i,l in enumerate(t.split('\n'),1):
        for m in re.finditer(r'(?i)gojo',l):
            print(k.replace('ReplicatedStorage__Movimiento__','').replace('.luau','')+':'+str(i)+': '+l[max(0,m.start()-60):m.start()+90].strip())
