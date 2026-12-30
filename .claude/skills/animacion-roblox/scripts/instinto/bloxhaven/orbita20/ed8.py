# va después de ed7: cuero menos encendido, piernas del bote y tope del blanco de Gojo (se puede correr dos veces)
D='/tmp/claude-0/s/948791003206/scratchpad/o20/juego/ReplicatedStorage__Movimiento__'
def ed(f,L,marca=None):
    s=open(D+f).read()
    if marca and marca in s: print(f,'ya estaba'); return
    for a,b in L: print(f[:18],s.count(a),end=' | '); s=s.replace(a,b)
    open(D+f,'w').write(s); print()
ed('Ippo__Aura.luau',[('P(122, 26, 30), P(142, 38, 40), P(62, 10, 14)','P(128, 48, 48), P(150, 62, 60), P(66, 20, 22)')],'P(128, 48, 48), P(150, 62, 60)')
ed('Ippo__Platos.luau',[('cuero3','cuero3 cuero4'),('P(124, 30, 34)','P(128, 48, 48)'),('P(132, 38, 40)','P(134, 54, 54)'),('P(134, 32, 38)','P(136, 48, 50)'),('P(130, 34, 38)','P(132, 50, 50)'),('P(136, 38, 40)','P(138, 54, 54)'),('P(158, 36, 38), P(116, 22, 26)','P(134, 52, 50), P(98, 34, 34)')],'cuero4')
ed('Ippo__Escenas.luau',[('if pie.Y < .5 then','if pie.Y < .66 then'),('clamp((.5 - top.Y) / L, -.96, .96)','clamp((.66 - top.Y) / L, -.96, .96)'),('max(0, -2.35 - fin.Z)','max(0, -2.1 - fin.Z)')],'pie.Y < .66')
# tope: capa finita azul noche sobre la imagen; el remate de la ulti (44,47 a 46) es blanco entero y lleva un poco más
T='local function cierraToma(cam)'
ed('Gojo__Escenas.luau',[('\n'+T,'\nlocal function tope(x) if not S.miron then F.pantalla("", 1, P(16, 14, 34), x or .93) end end\n'+T)],'local function tope(x)')
s=open(D+'Gojo__Escenas.luau').read()
if 'tope() F.fin()' not in s:
    i=s.index('function M.ulti(t)'); a,b=s[:i],s[i:]
    a=a.replace('\n\tcierraToma(cam) F.fin()\nend','\n\tcierraToma(cam) tope() F.fin()\nend'); b=b.replace('\n\tcierraToma(cam) F.fin()\nend','\n\tcierraToma(cam) tope(if t > 44.4 and t < 46 then .87 else .93) F.fin()\nend',1)
    s=a+b; open(D+'Gojo__Escenas.luau','w').write(s)
print('topes',s.count(' tope('))
