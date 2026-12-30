"""ed5.py (después de ed4): accesorios de verdad del catálogo (sombrero, revólver, pelo, barba y anteojos del padre), el padre R6 armado por el servidor,
la escena en Bloxhaven (sin capilla ni caja), el banco y la yegua modelada, y la tabla de volumen del aura."""
import os,re,shutil,sys
S='/tmp/claude-0/s/948791003206/scratchpad/'; NU=S+'o21/nuevo/ReplicatedStorage__Movimiento__Pistolero__'; JU=S+'o21/juego/ReplicatedStorage__Movimiento__'
s=N=None
def lee(p):
    global s,N; N=p; s=open(p).read()
def pone(): open(N,'w').write(s)
def r(a,b,n=1,ya=None):
    global s
    if ya and ya in s: return
    assert s.count(a)>=1,(N[-30:],a[:90]); s=s.replace(a,b) if n==0 else s.replace(a,b,n)
def tramo(a,b,x):
    global s; i=s.index(a); j=s.index(b,i); s=s[:i]+x+s[j:]
shutil.copy(S+'o21/mallas.luau',NU+'Mallas.luau')
if os.path.exists(NU+'Capilla.luau'): os.remove(NU+'Capilla.luau')
# ── Estilo: el sombrero y el revólver son del catálogo de Roblox
lee(S+'o21/juego/ReplicatedFirst__Estilo.luau')
if 'CATALOGO' not in s:
    i=s.index('-- EL SOMBRERO Y EL REVÓLVER del pistolero'); j=s.index('function M.piezaDe(q)')
    s=s[:i]+'''-- EL SOMBRERO Y EL REVÓLVER del pistolero: artículos del CATALOGO de Roblox (125861813 «Classic Cowboy» y 49052686). La misma lista arma el del cuerpo, el de la tienda y el ícono.
-- { lugar, tamaño, color, "m", material, { malla, textura, escala } }
M.SOMBRERO = { { CFrame.new(0, .72, .05), Vector3.new(1.9, 1.07, 2.22), C3(228, 211, 178), "m", Enum.Material.SmoothPlastic, { "rbxassetid://125755667", "rbxassetid://125755711", 1.06 } } }
M.REVOLVER = { { CFrame.new(0, -1.66, 0) * CFrame.Angles(math.pi, 0, 0), Vector3.new(.27, 1.47, .80), C3(150, 154, 164), "m", Enum.Material.SmoothPlastic, { "rbxassetid://48880278", "rbxassetid://48880321", 1.2 } } } -- en el brazo derecho: −Y sale por la punta de la mano, −Z es arriba cuando apunta
function M.negra(o) o.Color = C3(12, 13, 20) local m = o:FindFirstChildOfClass("SpecialMesh") if m and m.MeshType == Enum.MeshType.FileMesh then m.TextureId = "" end end
'''+s[j:]
    r('if q[4] == "e" then local m = Instance.new("SpecialMesh")','if q[4] == "m" then local m = Instance.new("SpecialMesh") m.MeshType = Enum.MeshType.FileMesh m.MeshId = q[6][1] m.TextureId = q[6][2] or "" m.Scale = Vector3.new(1, 1, 1) * q[6][3] m.Parent = o elseif q[4] == "e" then local m = Instance.new("SpecialMesh")')
    r('* CFrame.new(0, -.86, 0) for _, q in M.SOMBRERO','* CFrame.new(0, -.74, 0) for _, q in M.SOMBRERO')
pone()
lee(JU+'JuegoTienda.luau')
r('local o = Es.piezaDe(q); o.Color = NEG;','local o = Es.piezaDe(q); Es.negra(o);',0,ya='Es.negra(o)'); pone()
# el sombrero propio (modelado en Blender) reemplaza al del catálogo apenas está armado
lee(S+'o21/juego/ReplicatedFirst__Estilo.luau')
r('{ "rbxassetid://125755667", "rbxassetid://125755711", 1.06 } } }','{ "rbxassetid://125755667", "rbxassetid://125755711", 1.06 }, "Sombrero" } }',ya='1.06 }, "Sombrero"')
r('function M.piezaDe(q) local o = Instance.new("Part")','''function M.propia(n) local ok, l = pcall(function() local x = game:GetService("ReplicatedStorage").Movimiento.Pistolero:FindFirstChild("Mallas") return x and require(x).pide(n) end) return ok and l and l[1] or nil end
function M.piezaDe(q) if q[7] then local l = M.propia(q[7]) if l then q[1] = l[3] q[2] = l[2].Size local o = l[2]:Clone() o.Massless = true o.CFrame = l[3] return o end end local o = Instance.new("Part")''',ya='function M.propia(n)')
pone()
lee(S+'o21/juego/ReplicatedFirst__Estilo.luau')
r('{ "rbxassetid://48880278", "rbxassetid://48880321", 1.2 } } }','{ "rbxassetid://48880278", "rbxassetid://48880321", 1.2 }, "Revolver" } }',ya='1.2 }, "Revolver"'); pone()
# ── Arma: talla con malla, el padre R6 y sin caja
lee(NU+'Arma.luau')
r('-- EL SOMBRERO, EL REVÓLVER, LA CAJA Y EL PADRE. Todo hecho con piezas propias (las listas están en Estilo: las mismas de la tienda y del ícono).','-- EL SOMBRERO, EL REVÓLVER Y EL PADRE, con accesorios del catálogo de Roblox (las listas están en Estilo: las mismas de la tienda y del ícono).',ya='con accesorios del catálogo')
r('M.BOCA = CF(0, -2.42, -.15)','M.BOCA = CF(0, -2.41, -.22)',ya='-2.41, -.22')
r('	local o = Es.piezaDe(q) o.CastShadow = q[2].Magnitude > .5 o.Size *= e or 1\n','	local o = Es.piezaDe(q) o.CastShadow = q[2].Magnitude > .5 o.Size *= e or 1 if e and q[4] == "m" then local x_ = o:FindFirstChildOfClass("SpecialMesh") if x_ then x_.Scale *= e end end\n',ya='x_.Scale *= e')
r('(c.Position.Y - .56) * (e - 1)','(c.Position.Y - .60) * (e - 1)',ya='- .60) * (e - 1)')
r('if q.e ~= e then q.e = e for i, p in q.p do p.Size = q.r[i] * e end end','if q.e ~= e then for i, p in q.p do p.Size = q.r[i] * e local m = p:FindFirstChildOfClass("SpecialMesh") if m and m.MeshType == Enum.MeshType.FileMesh then m.Scale *= e / (q.e or 1) end end q.e = e end',ya='m.Scale *= e / (q.e or 1)')
i=s.index('function M.padre('); k=s.rfind('\n--',0,i); j=s.rindex('return M')
s=s[:k]+'''
-- ── EL PADRE: un R6 de Roblox (lo viste el servidor con su camisa y su pantalón) con pelo, barba y anteojos del catálogo. { lugar en la cabeza, malla, textura, escala, color }
local CARA = {
	{ CF(-.01, .40, 0), "12259089", nil, V(1.04, 1.07, 1.07), P(206, 204, 202) }, -- pelo (12270145), encanecido
	{ CF(0, -.42, -.32), "157959108", nil, V(.57, .57, .57), P(214, 212, 208) }, -- barba (158066137), encanecida
	{ CF(0, .25, -.20), "22053998", "22053986", V(1, 1, 1), P(255, 255, 255) }, -- anteojos redondos (22070802)
}
function M.padre(padre, C, otro)
	local f = game:GetService("ReplicatedStorage"):FindFirstChild("Avatares") local m = f and f:FindFirstChild("padre") local o = m and C.doble(m, padre, "Padre") or otro and otro("Padre") if not o then return nil end
	for _, q in CARA do local p = Instance.new("Part") p.Name = "Pelo" p.Size = V(1, 1, 1) p.Color = q[5] p.Material = MA.SmoothPlastic local e = Instance.new("SpecialMesh") e.MeshType = Enum.MeshType.FileMesh e.MeshId = "rbxassetid://" .. q[2] e.TextureId = if q[3] then "rbxassetid://" .. q[3] else "" e.Scale = q[4] e.Parent = p C.extra(o, p, 2, q[1]) end
	return o
end
'''+s[j:]
pone()
open(NU+'PadreA.luau','w').write('''-- cómo se viste el padre: ids del catálogo de Roblox. Para cambiarle la pinta alcanza con cambiar los números
return { { n = "padre", tela = { { 30, 30, 36 }, { 26, 26, 32 } }, esc = 1, piel = { 224, 184, 156 }, camisa = 13039616200, pantalon = 13388335668, cara = 0 } }
''')
# ── el servidor lo arma junto con los demás avatares
V=S+'o21/juego/ServerScriptService__Servidor.luau'
if not os.path.exists(V): shutil.copy(S+'o18/todo/ServerScriptService__Servidor.luau',V)
lee(V); r('local lista = require(R:WaitForChild("LadronesA")); local falta = #lista','local lista = table.clone(require(R:WaitForChild("LadronesA"))); pcall(function() for _, q in require(R:WaitForChild("Pistolero"):WaitForChild("PadreA")) do lista[#lista + 1] = q end end); local falta = #lista',ya='PadreA'); pone()
# ── Motor
lee(NU+'Motor.luau')
r('	require(script.Parent:WaitForChild("Capilla")).arma(F.raiz, "pistolero") -- los decorados quedan armados desde la carga\n','	local Ma = require(script.Parent:WaitForChild("Mallas")) Ma.pide("Sombrero") Ma.pide("Revolver") Ma.pide("Banco") Ma.pide("Yegua") -- las mallas quedan armadas desde la carga\n',ya='Ma.pide("Sombrero")')
r('S.act.E = Ar.padre(dobles, C) end','S.act.E = Ar.padre(dobles, C, function(n) return G.hace("n0", dobles, n) end) end',ya='Ar.padre(dobles, C, function')
pone()
# ── Escenas
lee(NU+'Escenas.luau')
r('local Pl = require(script.Parent:WaitForChild("Capilla"))','local Ma = require(script.Parent:WaitForChild("Mallas"))',ya='local Ma =')
r('local ALTO = { despertar = { { 0, 27.1 } }, ulti = {} } -- la capilla se filma muy arriba de la ciudad: nada se cuela en el cuadro','local ALTO = { despertar = {}, ulti = {} } -- todo pasa en el lugar, en Bloxhaven',ya='todo pasa en el lugar, en Bloxhaven')
r('local clima\nlocal function cierraToma() Pl.barre("pistolero") if not S.miron then Pl.clima(clima, S.raiz, S.Cielo, "pistolero") end clima = nil end','local function cierraToma() end',ya='local function cierraToma() end')
r('	F.nada() Pl.fuera("pistolero") clima = nil ult = nil','	F.nada() ult = nil',ya='	F.nada() ult = nil')
if 'local function cielo(' in s: tramo('-----------------------------------------------------------------' ' cielo pintado' if False else '----------------------------------------------------------------- cielo pintado','local function aves(','')
r('	clima = "capilla" Pl.usa("capilla", S.raiz) cielo("despertar", t, cam)\n','	banco(t < 27.2)\n',ya='	banco(t < 27.2)')
r('F.ini() S.t = t sube("despertar", t) S.alta = true','F.ini() S.t = t sube("despertar", t) S.alta = false',ya='sube("despertar", t) S.alta = false')
tramo('----------------------------------------------------------------- el sombrero suelto y su caja','----------------------------------------------------------------- DESPERTAR','''----------------------------------------------------------------- el sombrero suelto y el banco
local sombrero, bco
local LEJ = CF(0, -600, 0)
local function utileria() local o = S.act.P if not o then return end if sombrero and sombrero.m.Parent == nil then sombrero = nil end if not sombrero then sombrero = Ar.libre(o.m.Parent, o.med) end end
local function banco(si) -- el banco de plaza donde se sienta, apoyado en el piso de verdad
	local o = S.act.P if not o then return end if bco and bco.m.Parent == nil then bco = nil end
	if not bco then local b = { m = Instance.new("Model"), p = {}, r = {}, b = {} } b.m.Name = "Banco" if not Ma.copia("Banco", b.m, b) then b.m:Destroy() return end b.m.Parent = o.m.Parent bco = b end
	for i, p in bco.p do p.CFrame = if si then S.raiz * bco.r[i] else LEJ end
end
local function guarda_() if sombrero then sombrero.m:Destroy() sombrero = nil end if bco then bco.m:Destroy() bco = nil end end
local function mano(o, k) return (o.cf[k] * CF(0, -1.02, 0)).Position end
local function historiaSombrero(t, p, e)
	utileria()
	Ar.somb(p, t >= 20.36) Ar.revolver(p, t >= 24.6, 6 * pi * (1 - (1 - clamp((t - 24.75) / .70, 0, 1)) ^ 2))
	if t >= 20.36 then Ar.lleva(sombrero, nil, 1) return end
	if t < 17.2 then if e and e.cf[1] then local T = e.cf[1] local m = (mano(e, 3) + mano(e, 4)) * .5 if t > 12.6 and t < 15 then m = mano(e, 4) + T.RightVector * .55 end -- entre las dos manos, con la copa para arriba
		local l = T:PointToObjectSpace(m) local q = ss(12.7, 13.2, t) * (1 - ss(14.5, 14.9, t)) Ar.lleva(sombrero, T * CF(l.X, l.Y - .40, l.Z - .62) * A(-.16 - .22 * q + .03 * sin(t * 1.3), pi, .05 * sin(t * .8)), 1)
		for i, x in { 13.52, 13.80, 14.06 } do if F.nace("polvoS" .. i, t - x) then F.suelta("pluma", CF(T * V(l.X + .3, l.Y + .5, l.Z - .6)), V(1.0, .15, .8), 7, TIERRA, .34, .6) end end end return end
	local T = p.cf[1] local l = T:PointToObjectSpace(mano(p, 4)) local c = T * CF(0, l.Y - .42, l.Z - .10) * A(-.30 + .04 * sin(t * 1.1), 0, .03 * sin(t * .9))
	Ar.lleva(sombrero, c:Lerp(p.cf[2], ss(19.95, 20.36, t)), 1)
end
''')
r('clima = nil','',0) if 'clima = nil' in s else None
pone()
# ── la yegua modelada
lee(NU+'Caballo.luau')
r('local Es = require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo"))\n','local Ma = require(script.Parent:WaitForChild("Mallas"))\n',ya='local Ma =')
if 'local PI = {}' in s: tramo('-- 1 cuerpo · 2-4 cuello','local ALTO = 3.45','-- 1 cuerpo · 2-4 cuello · 5 cabeza · 6-7 orejas · 8-12 cola · 13-15 mano izq · 16-18 mano der · 19-22 pata izq · 23-26 pata der (la malla de cada hueso está en Yegua: se modeló sobre este mismo esqueleto)\n')
r('w = table.create(#PI)','w = {}',ya='w = {}, fase')
i=s.index('	for i, q in PI do local p, c = Es.piezaDe') if '	for i, q in PI do' in s else -1
if i>=0: j=s.index('\n',i); s=s[:i]+'	o.llena = function() if Ma.copia("Yegua", o.m, o) then o.llena = nil end end o.llena()'+s[j:]
r('	q = q or {} o.t += dt local t = o.t','	q = q or {} if o.llena then o.llena() end o.t += dt local t = o.t',ya='if o.llena then o.llena() end')
r('local PASO = { { 3.5, { .25, .75, 0, .5 }, .62, 2.0, .42 }, { 17, { .5, 0, 0, .5 }, .42, 2.5, .72 }, { 34, { .52, .36, .0, .13 }, .24, 3.3, 1.15 } }','local PASO = { { 3.5, { .25, .75, 0, .5 }, .62, 2.3, .42 }, { 17, { .5, 0, 0, .5 }, .42, 2.9, .72 }, { 34, { .52, .36, .0, .13 }, .24, 3.7, 1.15 } }',ya='.24, 3.7, 1.15')
pone()
# si el sombrero propio terminó de armarse después, se cambia solo
lee(NU+'Arma.luau')
r('if abs(e - self.e) > .02 or abs(dy - self.dy) > .02 then','if abs(e - self.e) > .02 or abs(dy - self.dy) > .02 or self.pz[1] and self.pz[1]:IsA("Part") and Es.propia("Sombrero") and Es.propia("Revolver") then',ya='Es.propia("Sombrero")'); pone()
# ── el volumen del aura: no tiene
lee(JU+'JuegoOculto.luau')
r('ippo = { base = .045, des = .12 } }','ippo = { base = .045, des = .12 }, pistolero = { base = 0, des = 0 } }',ya='pistolero = { base = 0, des = 0 }'); pone()
print('ed5 listo')

# ── correcciones vistas en las fotos (p3)
lee(NU+'Caballo.luau') # un tirón del teléfono no baja al jinete: se cuentan cuadros sin mando, no segundos de reloj
r('M.s_ = s E.vivo = os.clock() E.t += dt','M.s_ = s E.sin = 0 E.t += dt',ya='E.sin = 0')
r('if E.st ~= "nada" and os.clock() - (E.vivo or 0) > .8 and E.st ~= "espera" then','E.sin = (E.sin or 0) + min(dt, .05) if E.st ~= "nada" and E.sin > .5 and E.st ~= "espera" then',ya='E.sin or 0'); pone()
lee(NU+'Arma.luau'); r('M.BOCA = CF(0, -2.41, -.22)','M.BOCA = CF(0, -2.42, -.215)',ya='-2.42, -.215'); pone()
lee(NU+'Arma.luau') # canas sin quemar
r('P(206, 204, 202)','P(150, 147, 143)',ya='P(150, 147, 143)'); r('P(214, 212, 208)','P(162, 159, 154)',ya='P(162, 159, 154)')
r('if not o then return nil end','if not o then return nil end if m and not m:FindFirstChildOfClass("Shirt") then for _, h in o.m:GetDescendants() do if h:IsA("BasePart") and h.Name ~= "Head" and h.Name ~= "HumanoidRootPart" then h.Color = P(34, 34, 40) end end end',ya='h.Color = P(34, 34, 40)'); pone()
lee(NU+'PadreA.luau') # el cuerpo va oscuro debajo de la ropa: si la ropa tarda en bajar, igual se lo ve vestido
r('esc = 1,','esc = 1, base = { 34, 34, 40 },',ya='base = {'); pone()
lee(S+'o21/juego/ServerScriptService__Servidor.luau')
r('do d[k] = c end','do d[k] = if q.base and k ~= "HeadColor" then Color3.fromRGB(q.base[1], q.base[2], q.base[3]) else c end',ya='if q.base and k'); pone()
lee(S+'o21/juego/StarterPlayer__StarterPlayerScripts__Cliente.luau') # el pistolero pega sin contorno de color: es a mano limpia
r('local on = cb.golpes > 0 and cb.tg < .42','local on = cb.golpes > 0 and cb.tg < .42 and not (X.JuegoOculto and X.JuegoOculto.seco)',ya='X.JuegoOculto.seco'); pone()
lee(JU+'JuegoOculto.luau')
r('local lu = a ~= nil and ES3[a.pod]','M.seco = a ~= nil and a.pod == "pistolero" local lu = a ~= nil and ES3[a.pod]',ya='M.seco ='); pone()
sys.path.insert(0,S+'o21'); from vig import vigente; q=vigente()['ReplicatedStorage__Movimiento__Ladrones.luau']
if '/o21/' not in q: shutil.copy(q,JU+'Ladrones.luau')
lee(JU+'Ladrones.luau') # sin números de daño adentro de una cinemática
r('if #NU == 0 or D.Vfx.nivel < 1 then return end; local kn','if #NU == 0 or D.Vfx.nivel < 1 or M.cine then return end; local kn',ya="or M.cine then return end; local kn"); pone()
lee(NU+'Motor.luau') # tarde dorada, no anaranjada: la piel sigue siendo piel
r('ac = P(196, 128, 84), ad = P(150, 84, 56)','ac = P(206, 178, 152), ad = P(158, 124, 104)',ya='ac = P(206, 178, 152)'); r('s = P(86, 40, 6)','s = P(42, 37, 32)',ya='s = P(42, 37, 32)'); r('a = P(132, 108, 98), o = P(140, 112, 96)','a = P(128, 118, 114), o = P(136, 122, 114)',ya='a = P(128, 118, 114)'); r('tin = P(255, 242, 222) }','tin = P(255, 248, 238) }',ya='tin = P(255, 248, 238) }'); pone()
lee(S+'o21/juego/StarterPlayer__StarterPlayerScripts__Cliente.luau') # a caballo el salto levanta tierra (lo hace la yegua), no aros de luz
r('efecto(Vfx.evento, x, s','efecto(if s.monta then function() end else Vfx.evento, x, s',ya='if s.monta then function() end'); pone()
lee(NU+'Motor.luau')
r('cu = P(150, 78, 58), a = P(112, 94, 94), o = P(116, 96, 92), b = .62, s = P(92, 40, 10), e = 0, ac = P(150, 90, 66), ad = P(110, 58, 46)','cu = P(150, 96, 78), a = P(110, 102, 104), o = P(114, 104, 104), b = .62, s = P(42, 36, 30), e = 0, ac = P(160, 132, 112), ad = P(120, 92, 80)',ya='s = P(42, 36, 30)'); r('tin = P(255, 238, 216) }','tin = P(255, 246, 234) }',ya='tin = P(255, 246, 234) }'); pone()
# ── luz y sombras volumétricas con los gráficos al máximo
shutil.copy(S+'o21/haz.luau',S+'o21/nuevo/ReplicatedStorage__Movimiento__JuegoHaz.luau')
lee(S+'o21/juego/StarterPlayer__StarterPlayerScripts__Cliente.luau')
if '"JuegoHaz"' not in s:
    assert s.count('"JuegoClima", "JuegoDona"')>=2; s=s.replace('"JuegoClima", "JuegoDona"','"JuegoClima", "JuegoHaz", "JuegoDona"')
    r('usa("JuegoClima", "paso", dt, s, cam) end','usa("JuegoClima", "paso", dt, s, cam); usa("JuegoHaz", "paso", dt, s, cam) end')
pone()
lee(NU+'Escenas.luau') # luces de la escena: cálidas, no naranjas
for a_,b_ in (('P(255, 176, 104)','P(255, 216, 180)'),('P(255, 216, 168)','P(255, 236, 214)'),('P(255, 214, 164)','P(255, 234, 212)')): s=s.replace(a_,b_)
pone()
print("ed5 fotos")
