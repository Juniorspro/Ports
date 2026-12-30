"""hace_esc.py : arma Pistolero__Escenas.luau con las herramientas chicas de las escenas de Ippo + el guion propio (o21/escenas_p.luau)"""
import re
s=open('o21/pis/Escenas.luau').read().split('\n')
def blo(ini,fin=None): # desde la línea que empieza así hasta su «end» de columna 0 (o una sola línea)
    i=[k for k,x in enumerate(s) if x.startswith(ini)][0]
    if s[i].rstrip().endswith(' end') : return s[i]
    j=i
    while s[j]!='end': j+=1
    return '\n'.join(s[i:j+1])
P=[blo('local function '+n+'(') for n in('h','ss','tr','mez','fuera')]
A=[blo('local function '+n+'(') for n in('piedras','onda','cascotes','flash')]
B=[blo('local function '+n+'(') for n in('mide','largos')]
D=[blo('local function '+n+'(') for n in('sacude','encuadre','razon','pp','franjas','polvillo','rayado','rastro','cola')]
pon='''local TMP, TM2 = {}, {}
local function pon(esc, n, t, si)
	local o = S.act[n] if not o then return nil end
	local v = si ~= false and C.pose(esc, n, t, TMP) if not v or v[2] < -30 then C.mover(o, nil) return nil end
	C.fk(v, S.raiz, o.cf) largos(o, v.s) C.mover(o, o.cf) return o.cf
end'''
t=open('o21/escenas_p.luau').read()
for k,v in(('--@BASE','\n'.join(P)),('--@EFECTOS','\n'.join(A)),('--@CUERPO','\n'.join(B)+'\n'+pon),('--@CAMARA','\n'.join(D[:7])),('--@RASTRO','local POSES, TMQ = {}, {}\n'+'\n'.join(D[7:]))): assert k in t,k; t=t.replace(k,v)
open('o21/nuevo/ReplicatedStorage__Movimiento__Pistolero__Escenas.luau','w').write(t)
