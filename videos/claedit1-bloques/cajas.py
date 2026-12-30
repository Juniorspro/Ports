# Plano estándar de una skin de 64×64: qué rectángulo del PNG va en cada cara. CA = capa base, CB = segunda capa.
import numpy as np
def planos(fino):
    b=3 if fino else 4
    return({'cab':(0,0,8,8,8),'tor':(16,16,8,4,12),'bd':(40,16,b,4,12),'pd':(0,16,4,4,12),'pi':(16,48,4,4,12),'bi':(32,48,b,4,12)},
           {'cab':(32,0,8,8,8),'tor':(16,32,8,4,12),'bd':(40,32,b,4,12),'pd':(0,32,4,4,12),'pi':(0,48,4,4,12),'bi':(48,48,b,4,12)})
def zona(k,c,C):
    u,v,w,d,h=C[k];return{'ar':(u+d,v,w,d),'ab':(u+d+w,v,w,d),'de':(u,v+d,d,h),'fr':(u+d,v+d,w,h),'iz':(u+d+w,v+d,d,h),'at':(u+2*d+w,v+d,w,h)}[c]
def fina(op):  # op: 64×64 booleano (fila 0 arriba). Brazo de 3 px si la última columna del brazo está vacía
    return not op[20:32,54:56].any()
