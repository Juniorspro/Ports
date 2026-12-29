"""actua.py : ayudas para escribir actuaciones con puntos.py en segundos de escena (salen de despierta2.py)"""
import sys; sys.path.insert(0,'/tmp/claude-0/s/948791003206/scratchpad/ui3')
from puntos import *
class Tr(Toma):
    def a(s,t,**q): return s.k((t-s.t0)*60,**q)
    def queda(s,a,b): # aguanta la pose de a hasta b: lo que sigue sale de golpe
        f=(a-s.t0)*60
        for c,L in s.K.items():
            v=[x for g,x in L if abs(g-f)<.01]
            if v: L.append(((b-s.t0)*60,v[-1]))
        return s
    def ya(s,t,w=1.): return s.golpe((t-s.t0)*60,w)
w=lambda *a:('w',)+a
m=lambda g,*k:('m',g)+k
A=lambda o,af=.25,ar=-.2,g=0:('a',)+tuple(o)+(af,ar,g)
