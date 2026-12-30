# GOJO: prado de verdad, espuma del vacío con luz y volumen, blancos sin quemar
D='o20/juego/ReplicatedStorage__Movimiento__'; O='o18/juego/ReplicatedStorage__Movimiento__'
s=open(O+'Gojo__Escenas.luau').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]); s=s.replace(a,b)
r('local G = require(script.Parent:WaitForChild("Gente"))\n','''local G = require(script.Parent:WaitForChild("Gente"))
local Pl = require(script.Parent:WaitForChild("Prado")) -- los decorados armados con piezas de verdad
local clima, toma, mira -- la luz general que pide la toma; nil = la de la ciudad. mira: hacia dónde apunta (la cámara al empezar la toma)
''')
r('----------------------------------------------------------------- ambiente\n','''local TOMAS = { 23.70, 27.15, 28.82, 29.98, 31.19, 32.86, 35.34, 36.58, 37.97, 39.25, 41.21, 42.67, 44.47, 44.95 }
local function cierraToma(cam)
	Pl.barre("gojo") if S.miron then clima = nil return end
	if clima == "tinta" then local n = 0 for i, q in TOMAS do if S.t >= q then n = i end end if n ~= toma then toma = n local v = cam.LookVector * Vector3.new(1, 0, 1) mira = CFrame.lookAt(Vector3.zero, if v.Magnitude > .05 then v.Unit else Vector3.new(0, 0, -1)) end Pl.clima("tinta", mira, S.Cielo, "gojo", n)
	else toma = nil Pl.clima(clima, S.raiz, S.Cielo, "gojo") end clima = nil
end
----------------------------------------------------------------- ambiente
''')
# destellos: el blanco no llega a quemar
r('local function flash(z, op, color) if op > .003 then F.pantalla("", z or 20, color or BL, 1 - min(op, 1) ^ 1.6) end end','local function flash(z, op, color) if op > .003 then color = color or BL if color.R + color.G + color.B > 2.4 then color = color:Lerp(P(196, 190, 214), .28) end F.pantalla("", z or 20, color, 1 - .94 * min(op, 1) ^ 1.6) end end')
# espuma del vacío: cuerpo con luz
r('F.malla("bola", CF(p), V(r, r, r) * 2 * a, color:Lerp(osc, .62 * (1 - f) ^ 1.6), 0, NEON)','F.malla("bola", CF(p), V(r, r, r) * 2 * a, color:Lerp(osc, .40 * (1 - f) ^ 1.6), 0, LISO)')
r('op = op or 1 color = color or P(250, 248, 255) k = cubre','op = op or 1 clima = "tinta" color = color or P(222, 220, 236) k = cubre')
r('local bla = P(255, 253, 246)','local bla = P(232, 226, 214)'); r('liso(cam, 80, P(253, 248, 253))','liso(cam, 80, P(226, 219, 232)) do local p, a = pp(cam, 79, -.1, .1) F.cartel("halo", p, a * 1.9, a * 1.7, nil, P(240, 234, 246), .25, 0, 1) end'); r('liso(cam, 100, P(253, 248, 253))','liso(cam, 100, P(226, 219, 232))')
s=s.replace('liso(cam, 110, P(248, 248, 252))','liso(cam, 110, P(228, 226, 238))').replace('liso(cam, 110, P(250, 250, 252))','liso(cam, 110, P(228, 226, 240))')
# el prado
a=s.index('F.pieza("campo", "bloque"'); b=s.index('Q.pastito(W(2, 20, -1)',a); s=s[:a]+'clima = "prado" Pl.usa("prado", S.raiz)\n\t\t'+s[b:]
r('ambiente("dorado") local u = t - 22.5','ambiente("dorado", -.02) local u = t - 22.5')
# cierre de cada cuadro
assert s.count('\n	F.fin()\nend')==2; s=s.replace('\n	F.fin()\nend','\n	cierraToma(cam) F.fin()\nend')
r('F.pantalla = fs F.fin() if not ok','F.pantalla = fs cierraToma(cam) F.fin() if not ok')
r('	F.nada() ult = nil if S.base','	F.nada() Pl.fuera("gojo") clima = nil toma = nil ult = nil if S.base')
open(D+'Gojo__Escenas.luau','w').write(s)
s=open(O+'Gojo__Motor.luau').read()
r('	F.fin()\n	E.ambiente("canon")','	F.fin()\n	require(script.Parent:WaitForChild("Prado")).arma(F.raiz, "gojo") -- los decorados quedan armados desde la carga\n	E.ambiente("canon")')
r('	M.termina()\n	local o = q.o','	M.termina() S.Cielo = D.X.JuegoCielo\n	local o = q.o')
open(D+'Gojo__Motor.luau','w').write(s)
# dos poderes armando a la vez no se pisan; si una toma pide un decorado a medio armar, espera su turno sin ceder
f=D+'Ippo__Platos.luau'; s=open(f).read()
if 'OCU' not in s:
    r('	donde = raiz or workspace marca = os.clock()\n','	while OCU do task.wait() end OCU = true donde = raiz or workspace marca = os.clock()\n')
    r('function M.arma(raiz, du)','local OCU = false\nfunction M.arma(raiz, du)')
    r('HE[q[1]] = L L = nil end end\nend','HE[q[1]] = L L = nil end end\n	OCU = false\nend')
    r('local m = Instance.new("Model") m.Name = cual L = {','local antes, ma = L, marca marca = math.huge local m = Instance.new("Model") m.Name = cual L = {')
    r('HE[cual] = L L = nil end end return HE[cual] end','HE[cual] = L L = antes marca = ma end end return HE[cual] end')
    open(f,'w').write(s)
f=D+'Gojo__Prado.luau'; s=open(f).read()
import re
s=re.sub(r'Pl\.CL\.tinta = \{.*?\}( --[^\n]*)?\n','Pl.CL.tinta = { a = Color3.new(.42, .40, .60), o = Color3.new(.42, .40, .60), b = 1.5, s = Color3.new(.06, .05, .04), e = 0, sol = V(-.55, .72, .42), den = 0, haz = 0 } -- el vacío: la espuma blanca recibe luz de arriba y se le ve el volumen\n',s)
open(f,'w').write(s)
