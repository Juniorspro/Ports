# genera el guion del laboratorio: python3 o16/pa1.py out poder1,poder2 ángulos
import sys
out,ps,vs=sys.argv[1:4]
cab=open('o15/v5.luau').read().split("task.wait(1.2); local q =")[0].split("local F2 =")[0]
VI={'f':'V(1.5, 6, 15), V(0, 6.6, 0)','l':'V(11, 5, 7), V(0, 3.2, 0)','a':'V(2, 11.5, 6.5), V(0, 2, 0)','c':'V(-3, 5.4, 7.5), V(0, 3.6, 0)','t':'V(-9, 5, -12), V(0, 6.2, 0)','x':'V(.5, 19, 2), V(0, 2, 0)'}
cab=cab.replace('task.wait(1.1); quieto = false','task.wait(2.3); quieto = false').replace('task.wait(1.7); quieto = false','task.wait(2.3); quieto = false')
s=cab+'local AU = require(MO:WaitForChild("Auras"))\ntask.wait(1.2); local q = { cf = cuerpo, o = { p = {} } }; for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do q.o.p[i] = yo[n] end\n'
for p in ps.split(','):
    n,op=(p.split(':')+[''])[:2]
    s+=f'pinta = function(t, c) AU.{n}(F, q, c, t, {{ piso = 0, n = 56{", "+op if op else ""} }}) end\n'
    for v in vs: s+=f'mira({VI[v]}); task.wait(.6); saca("{n} {v}")\n'
s+='warn("PO fin")\n'
open(out,'w').write(s)
