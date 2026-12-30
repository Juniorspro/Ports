"""ed4.py : después de ed3.py. Conecta la yegua, el disparo montado, el botón D, el sombrero nuevo, la puntería a la cabeza y los sonidos con licencia."""
import os,re,shutil,sys
S='/tmp/claude-0/s/948791003206/scratchpad/'; NU=S+'o21/nuevo/ReplicatedStorage__Movimiento__Pistolero__'; JU=S+'o21/juego/ReplicatedStorage__Movimiento__'
s='';N=''
def lee(p): 
    global s,N; N=p; s=open(p).read()
def pone(): open(N,'w').write(s)
def r(a,b,n=1,ya=None):
    global s
    if ya and ya in s: return
    assert s.count(a)==n,(N[-40:],a[:100],s.count(a)); s=s.replace(a,b)
shutil.copy(S+'o21/caballo.luau',NU+'Caballo.luau')
# ═══ SONIDOS: todos de la biblioteca con licencia que Roblox da para cualquier experiencia (Pro Sound Effects y APM)
open(NU+'Sonidos.luau','w').write('''-- LOS SONIDOS DEL PISTOLERO. Estos números son de la biblioteca con licencia de Roblox (Pro Sound Effects y APM Music): sirven en cualquier juego y no hay que subir nada.
-- Si querés poner uno tuyo, cambiá el número. sola = true: la pista es sólo música, así que pasos, disparos y golpes suenan aparte.
return {
	despertar = 1848323355, -- silbido de película del oeste
	ulti = 1848323094, -- trompeta de duelo
	sola = true,
	disparo = { 9118162823, 9118162970, 9118162808 },
	silbido = 9120676133,
	relincho = 9119235894,
	resopla = { 9113630346, 9113630351 },
	casco = { 9114128509, 9114127338, 9114127217, 9114127613 },
	martillo = 9117048600,
	sombrero = 9114785340,
	cae = 9113480915,
	campana = 9113804175,
	dialogo = 0, -- el botón D: si grabás las frases con tu voz, va acá
}
''')
# ═══ MOTOR
lee(NU+'Motor.luau')
r('function M.sonidos() local r = {} for _, id in SON do if type(id) == "number" and id > 0 then r[#r + 1] = id end end return r end','function M.sonidos() local r = {} for _, id in SON do if type(id) == "number" and id > 0 then r[#r + 1] = id elseif type(id) == "table" then for _, x in id do r[#r + 1] = x end end end return r end')
r('dobles = nuevo("Folder", { Name = "PistoleroDobles" }, W)','dobles = nuevo("Folder", { Name = "PistoleroDobles" }, W) M.dobles = dobles')
r('t - a > .4 or (SON[e.esc] or 0) > 0 then return end','t - a > .4 or (SON[e.esc] or 0) > 0 and not SON.sola then return end')
r('for _, q in PULSO[e.esc] do if q[1] > a and q[1] <= t then pcall(D.So.suena, q[2], q[3] * (if e.miron then .5 else 1), q[4]) end end','''for _, q in PULSO[e.esc] do if q[1] > a and q[1] <= t then pcall(D.So.suena, q[2], q[3] * (if e.miron then .5 else 1), q[4]) end end
	for i, q in REAL[e.esc] do if q[1] > a and q[1] <= t then local id = q[2] if type(id) == "table" then id = id[i % #id + 1] end pcall(function() local so = Instance.new("Sound") so.SoundId = "rbxassetid://" .. id so.Volume = q[3] so.PlaybackSpeed = q[4] or 1 so.RollOffMinDistance = 18 so.RollOffMaxDistance = 170 so.Parent = e.oido or D.gui so:Play() game:GetService("Debris"):AddItem(so, 7) end) end end''')
r('local function suelto(e, t)','''local REAL = { -- los sonidos de verdad de cada escena
	despertar = { { .15, SON.campana, .32, .92 }, { 13.7, SON.sombrero, .5, .9 }, { 20.3, SON.sombrero, .6, 1 }, { 25.60, SON.martillo, .7, 1 }, { 25.88, SON.disparo, 1, 1 } },
	ulti = { { 18.85, SON.martillo, .9, .95 }, { 20.2, SON.disparo, 1.1, .94 }, { 21.9, SON.cae, .7, .95 } },
}
local function suelto(e, t)''')
r('s.Volume = .95\n','s.Volume = if SON.sola then .7 else .95\n')
# la pista es más larga que la escena: se va apagando en el último segundo y medio
r('	local s = e.s if not s or not s.IsLoaded then return end\n','	local s = e.s if not s or not s.IsLoaded then return end\n	if SON.sola then s.Volume = (if e.miron then .5 else .7) * clamp((E.FIN[e.esc] - t) / 1.5, 0, 1) end\n')
r('g and (g.n or g.raf or g.guardia) else o and o.po and o.po.n > 0','g and (g.n or g.raf or g.guardia or g.mira) else o and o.po and o.po.n > 0 and o.po.n < 90')
pone()
# ═══ PELEA
lee(NU+'Pelea.luau')
r('M.SON = require(script.Parent:WaitForChild("Sonidos"))','''M.SON = require(script.Parent:WaitForChild("Sonidos"))
local Ca = require(script.Parent:WaitForChild("Caballo"))''')
r('D.So.evento("c_3", .8, 1.5) pcall(D.So.suena, "bum", .8, 1.55) local id = M.SON.disparo if id > 0 then pcall(M.disparo, a, id) end','D.So.evento("c_3", .4, 1.5) local L_ = M.SON.disparo require(script.Parent:WaitForChild("Caballo")).enLugar(L_[M.nb % #L_ + 1], a, .85, .96 + .08 * r())')
r('function M.paso(c, s, e, dt, cerca)\n	c.g = nil if not C or not B then return nil end\n','''-- desde la montura: un tiro por toque, al que tenga adelante o a los costados
local function montado(c, s, e, cerca, dir)
	local L = M.blanco(c, s, e, cerca(s.p, 50), M.LEJOS - 4) g.dir = dir
	if L then local v = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) if v.Magnitude > .6 and v.Unit:Dot(dir) > -.35 then g.dir = v.Unit else L = nil end end
	local h = table.clone(C[M.PODER.clip].imp[1]) h.re = "golpeA" h.dano = 11 g.id = (g.id or 0) + 1
	tira(c, s, h, cerca, false, fuerza(c) * M.PODER.dano, L) return g.dir
end
function M.paso(c, s, e, dt, cerca)
	c.g = nil if not C or not B then return nil end
	do local raf = g.raf local sube = Ca.manda() if raf and sube then g.raf = nil Ca.rafaga() end
		local q = Ca.paso(c, s, e, dt, function(dir) return montado(c, s, e, cerca, dir) end) g.mira = Ca.manda() and Ca.E.ap and Ca.E.ap > 0 or nil
		if q then g.n = nil g.raf = nil g.guardia = nil c.cola = nil return q end if Ca.manda() then c.cola = nil return nil end end
''')
r('	if not C or not Mo.dibujando() then return end\n	local df','	if not G then Ca.nada() end\n	if not C or not Mo.dibujando() then return end\n	if G then Ca.dibuja(dt, D.s(), G) end Ca.barre()\n	local df')
r('	if not Mo.dibujando() then return end\n	if o.pn ~= n','	if not Mo.dibujando() then return end\n	if n >= 90 then Ca.ajeno(o, n, f, G) return end\n	if o.pn ~= n')
r('M.L = D.Ladrones M.blanco = D.X.Combos.blanco end','M.L = D.Ladrones M.blanco = D.X.Combos.blanco Ca.armar(D, Mo, Mo.dobles) end\nfunction M.red_() return Ca.red or { rel = CF(), n = g.raf and g.fn or g.n or 0, f = g.raf and g.f or g.n and g.t or 0, v = false } end\nfunction M.tapa() Ca.tapa() end')
r('		K.vivo.ps_guardia =','		K.vivo.ps_jinete = function() return Ca.vivo() end\n		K.vivo.ps_guardia =')
pone()
# ═══ ARMA: el revólver se quiebra en la muñeca para apuntar a un punto
lee(NU+'Arma.luau')
r('-- el sombrero solo, para la caja y las manos','''function M.apunta(o, punto, k) -- gira el revólver en la mano hasta que el caño mira al punto y la boca queda apoyada (k: cuánto)
	local b = o.cf[3] o.boca = nil if k <= 0 or not b then return end
	local pv = b * GAT.Position local d = punto - pv local n = d.Magnitude if n < .2 then return end local u = d / n local ar = V(0, 1, 0) - u * u.Y if ar.Magnitude < .05 then return end ar = ar.Unit
	local Yy, Zz = -u, -ar local w = CFrame.fromMatrix(pv - u * max(0, 1.72 - n), Yy:Cross(Zz), Yy, Zz) local l = CF(GAT.Position):Lerp(b:Inverse() * w, k) * CF(-GAT.Position)
	for _, q in o.rev do q[1][3] = l * q[2] end o.boca = l * M.BOCA
end
-- el sombrero solo, para la caja y las manos''')
pone()
# ═══ ESTILO: el sombrero nuevo (ala entera con su curva, copa con pliegue; nada de orejas)
# (el sombrero de piezas quedó reemplazado: ahora lo pone ed5)
lee(JU+'JuegoOculto.luau')
r('M.red = { rel = CF(), n = g.raf and g.fn','M.red = Pe.red_ and Pe.red_() or { rel = CF(), n = g.raf and g.fn',ya='Pe.red_ and Pe.red_()')
r('		if not c and not k then if Tr.listo() then PE.tridente.dibuja','		if c or k then for _, n in D3 do if PE[n].tapa then PE[n].tapa() end end end; if not c and not k then if Tr.listo() then PE.tridente.dibuja',ya='PE[n].tapa then')
pone()
# ═══ HUD: el botón D, arriba de la semiulti
H=JU+'Hud.luau'
if not os.path.exists(H): shutil.copy(S+'o18/todo/ReplicatedStorage__Movimiento__Hud.luau',H)
lee(H)
i=s.index('	bot("golpe", -170'); 
if 'bot("dice"' not in s:
    j=s.index('\n',s.index('	do local d = 58; local b, ic = bot("poder"')); k=s.index('\n	end\n',j)
    k=s.index('\n',s.index('bot("ulti", -244')) if False else j
    p0=s.index('	-- poder: el dibujo es el del poder elegido')
    s=s[:p0]+'''	do local b, ic = bot("dice", -62, -232, 50, false, CLA, "candado"); ic.Visible = false; n("TextLabel", { AnchorPoint = Vector2.new(.5, .5), Position = U2(.5, 0, .5, 0), Size = U2(.7, 0, .7, 0), BackgroundTransparency = 1, Text = "D", TextScaled = true, Font = Enum.Font.GothamBlack, TextColor3 = CLA, ZIndex = 5 }, b); M.caja.dice.Visible = false end -- hablar arriba del caballo
'''+s[p0:]
pone()
# ═══ CLIENTE: arriba de la yegua la cámara mira más alto
C=S+'o21/juego/StarterPlayer__StarterPlayerScripts__Cliente.luau'
if not os.path.exists(C): shutil.copy(S+'o17/juego/StarterPlayer__StarterPlayerScripts__Cliente.luau',C)
lee(C); r('a.O + V(0, 3.9 - clamp(s.alt, 0, 2) * .55','a.O + V(0, 3.9 + (s.monta or 0) - clamp(s.alt, 0, 2) * .55',ya='s.monta or 0'); pone()
print('ed4 listo')
