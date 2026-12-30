"""ed2.py : Órbita 21 · afuera Gojo; Ippo y el pistolero son humanos (no vuelan, saltan menos, su despertar y su ulti pegan según lo común que es el poder); tablas del pistolero"""
import os,sys,re; S='/tmp/claude-0/s/948791003206/scratchpad/'; os.chdir(S); sys.path.insert(0,S+'o21'); import glob
CAP=['o18/todo','o16/juego','o16/nuevo','o17/juego','o17/nuevo','o18/juego','o19/juego','o20/juego']
def abre(pat):
    f=None
    for c in CAP:
        for x in glob.glob(S+c+'/*.luau'):
            if x[:-5].endswith(pat): f=x
    global N,s; N=os.path.basename(f); s=open(f).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(N,a[:90],s.count(a)); s=s.replace(a,b)
def lin(ini,b): # cambia la línea entera que empieza así
    global s
    L=s.split('\n'); k=[i for i,x in enumerate(L) if x.startswith(ini)]; assert len(k)==1,(N,ini,len(k)); 
    if b is None: del L[k[0]]
    else: L[k[0]]=b
    s='\n'.join(L)
def cierra(): open(S+'o21/juego/'+N,'w').write(s); print(N)
# ═══ elenco
abre('__JuegoElenco')
lin('	{ id = "gojo"',None)
r('M.L = { -- sólo los poderes que existen de verdad en el juego\n','''M.L = { -- sólo los poderes que existen de verdad en el juego
	-- hum: es una persona, no un dios: no vuela y salta como persona · md: cuánto multiplica su despertar (los demás, lo de JuegoBalance) · rem: cuánta vida saca su ulti a otro jugador (1 = toda)
	{ id = "pistolero", en = 100, r = 2, oc = "pistolero", hum = true, md = 2.5, rem = .45, col = C3(116, 206, 196), n = { "Amos Quill", "Amos Quill", "Amos Quill" }, d = { "Pistolero: revólver, caballo y pulso firme. No vuela", "Gunslinger: revolver, horse and a steady hand. No flying", "Pistoleiro: revólver, cavalo e mão firme. Não voa" } },
''')
r('oc = "ippo", col','oc = "ippo", hum = true, md = 3, rem = .6, col')
r('"Puro boxeo y corazón. Ulti: Dempsey Roll", "Pure boxing and heart. Ultimate: Dempsey Roll", "Puro boxe e coração. Ulti: Dempsey Roll"','"Puro boxeo, sin volar. Ulti: Dempsey Roll", "Pure boxing, no flying. Ultimate: Dempsey Roll", "Puro boxe, sem voar. Ulti: Dempsey Roll"')
r('math.max(1, math.floor(math.log(q.en)','math.max(.7, math.floor(math.log(q.en)')
r('function M.fuerza(id)','''function M.humano(id) local q = id and M.D[id]; return q ~= nil and q.hum == true end
function M.mult(id, x) local q = id and M.D[id]; return q and q.md or x end -- x: el de los poderes que no son de personas
function M.rem(id) local q = id and M.D[id]; return q and q.rem or 1 end
function M.fuerza(id)''')
cierra()
# ═══ balance
abre('__JuegoBalance')
lin('	cineG = 41.8','	cineV = 27.0, pegaV = 25.88, ultiV = 27.0, -- PISTOLERO: el despertar, desde cuándo se lo ve parado y la ulti (segundos)')
r('-- IPPO: lo mismo que Gojo','-- IPPO: el despertar, cuándo estalla y la ulti (segundos)')
cierra()
# ═══ servidor
abre('ServerScriptService__Oculto')
r('local Eco = require(Mov:WaitForChild("JuegoEco"))','local Eco = require(Mov:WaitForChild("JuegoEco")); local El = require(Mov:WaitForChild("JuegoElenco"))')
r('< a.fin and B.mult or 1 end','< a.fin and El.mult(a.pod, B.mult) or 1 end')
r('gojo = true, ippo = true','pistolero = true, ippo = true'); r('gojo = B.cineG','pistolero = B.cineV'); r('gojo = B.pegaG','pistolero = B.pegaV'); r('gojo = { a = B.ultiG }','pistolero = { a = B.ultiV }')
r('las dos del Instinto y el dominio de Gojo','las dos del Instinto, la de Ippo y la del pistolero')
r('U.golpe(p, o, 1, true)','U.golpe(p, o, El.rem(a.pod), true)')
cierra()
abre('ServerScriptService__Personajes')
r('a.rx = ent(d.rx, 1, CADA, CADA)\n','a.rx = ent(d.rx, 1, CADA, CADA)\n	local fue = 0; if type(d.bol) == "table" then for i = 1, El.LUG do if d.bol[i] == "gojo" then fue += 1 end end end; if fue > 0 then a.rol = math.min(TOPE, a.rol + 10 * fue) end -- un poder que ya no existe se devuelve en tiradas\n')
cierra()
# ═══ celular
abre('__JuegoCargaPoder'); r('gojo = "Gojo"','pistolero = "Pistolero"'); cierra()
abre('__JuegoTienda')
i=s.index('gojo = { tor'); j=s.index('tridente = { tor',i); s=s[:i]+'pistolero = { tor = { 2, -14, 1 }, ca = { -6, 16 }, bi = { 8, 9, 0 }, bd = { 62, -4, 0 }, pi_ = { 9, 9 }, pd = { -10, 10 }, y = -.02 }, '+s[j:]
r('E.tri = {}; for','E.som = {}; for _, q in Es.SOMBRERO do local o = Es.piezaDe(q); o.Color = NEG; o.CFrame = CF(0, -90, 0); o.Parent = E.vp; E.som[#E.som + 1] = { o = o, c = q[1], i = 2 } end; for _, q in Es.REVOLVER do local o = Es.piezaDe(q); o.Color = NEG; o.CFrame = CF(0, -90, 0); o.Parent = E.vp; E.som[#E.som + 1] = { o = o, c = q[1], i = 4 } end\n	E.tri = {}; for')
r('local hay = q.oc == "tridente"; if hay','local pis = q.oc == "pistolero"; if pis or E.pis then for _, x in E.som do x.o.CFrame = pis and c[x.i] * x.c or CF(0, -90, 0) end; E.pis = pis end; local hay = q.oc == "tridente"; if hay')
cierra()
abre('Movimiento__Iconos')
r('o_gojo = "rbxassetid://126407208487850", ',''); r('function M.hay(k) return','function M.hay(k) return k == "o_pistolero" or')
r('local function pinta(o, k) if k == "o_ippo" then','local function pinta(o, k) local Es_ = require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo")); if k == "o_pistolero" then esp[o] = nil; Es_.guante(o, false); Es_.sombrero(o, true); return elseif o:FindFirstChild("_som") then o._som.Visible = false end; if k == "o_ippo" then')
cierra()
abre('ReplicatedFirst__Estilo')
r('e_gojo = 103583887254819, s_gojo = 140043151634435, ','')
r('function M.foto(o, k) if','''-- EL SOMBRERO Y EL REVÓLVER del pistolero: la misma lista arma el del cuerpo, el de la tienda y el ícono. { lugar, tamaño, color, forma (e óvalo, c cilindro parado, b bloque), material }
do local CF, A, V, MA = CFrame.new, CFrame.Angles, Vector3.new, Enum.Material
	local HU, HO, SO, TU, TO, PL, CR = C3(228, 211, 178), C3(208, 188, 152), C3(150, 126, 94), C3(46, 164, 158), C3(24, 104, 108), C3(214, 220, 228), C3(244, 236, 218)
	local FI, LI = MA.Fabric, MA.SmoothPlastic local L = {} M.SOMBRERO = L
	local function p(...) L[#L + 1] = { ... } end
	local Y = .56 -- dónde apoya el ala, desde el centro de la cabeza
	p(CF(0, Y, -.02), V(2.72, .13, 3.10), HU, "e", FI) p(CF(0, Y - .035, -.02), V(2.60, .11, 2.98), SO, "e", FI) -- el ala y su sombra de abajo
	for s = -1, 1, 2 do p(CF(s * 1.18, Y + .13, 0) * A(0, 0, s * .62), V(.92, .11, 2.36), HU, "e", FI) p(CF(s * 1.49, Y + .33, 0) * A(0, 0, s * .98), V(.24, .13, 1.86), HO, "e", FI) end -- los costados se levantan
	p(CF(0, Y - .07, -1.34) * A(.20, 0, 0), V(1.56, .10, .62), HU, "e", FI) p(CF(0, Y - .04, 1.32) * A(-.16, 0, 0), V(1.56, .10, .60), HU, "e", FI) -- adelante y atrás bajan apenas
	p(CF(0, Y + .24, 0), V(1.42, .56, 1.60), HU, "c", FI) p(CF(0, Y + .50, 0), V(1.42, .62, 1.60), HU, "e", FI) -- la copa
	for s = -1, 1, 2 do p(CF(s * .33, Y + .66, -.02) * A(0, 0, s * -.22), V(.64, .42, 1.42), HU, "e", FI) p(CF(s * .34, Y + .56, -.56) * A(-.35, s * .4, 0), V(.42, .46, .40), HO, "e", FI) end -- los dos lomos y los pellizcos de adelante
	p(CF(0, Y + .73, .04), V(.20, .22, 1.24), SO, "e", FI) -- el surco del medio
	p(CF(0, Y + .13, 0), V(1.47, .20, 1.65), TO, "c", FI) -- la cinta
	for i = 0, 17 do local a = i / 18 * 6.2832 p(CF(math.cos(a) * .735, Y + .13, math.sin(a) * .825) * A(0, -a, .55), V(.07, .19, .15), i % 3 == 0 and PL or TU, "e", LI) end -- trenzada
	p(CF(.66, Y + .16, -.44) * A(0, -.98, 0) * A(1.5708, 0, 0), V(.27, .07, .27), PL, "c", MA.Metal) for i = 0, 5 do local a = i * 1.0472 p(CF(.66, Y + .16, -.44) * A(0, -.98, 0) * CF(math.cos(a) * .10, math.sin(a) * .10, -.045), V(.075, .075, .04), TU, "e", LI) end -- la roseta de plata
	p(CF(.80, Y + .46, .10) * A(-.62, 0, -.22), V(.05, .92, .20), CR, "e", FI) p(CF(.87, Y + .76, .32) * A(-.62, 0, -.22), V(.055, .34, .17), C3(66, 58, 60), "e", FI) p(CF(.80, Y + .45, .10) * A(-.62, 0, -.22), V(.065, .86, .025), SO, "e", LI) -- la pluma
	L = {} M.REVOLVER = L -- en el brazo derecho: −Y sale por la punta de la mano, −Z es arriba cuando apunta
	local AC, AO, HU2 = C3(74, 84, 98), C3(42, 48, 58), C3(238, 228, 204) local ME = MA.Metal
	p(CF(0, -1.62, -.40), V(.17, 1.02, .17), AC, "c", ME) p(CF(0, -2.12, -.40), V(.20, .08, .20), AO, "c", ME) p(CF(0, -2.135, -.40), V(.10, .09, .10), C3(12, 12, 14), "c", LI) -- el caño y su boca
	p(CF(0, -1.62, -.505), V(.05, .98, .05), AO, "b", ME) p(CF(0, -2.06, -.545), V(.035, .11, .09), PL, "b", ME) p(CF(.03, -1.58, -.275), V(.09, .74, .09), AO, "c", ME) -- costilla, mira y varilla
	p(CF(0, -1.05, -.34), V(.20, .34, .34), AC, "b", ME) p(CF(0, -.86, -.32) * A(.35, 0, 0), V(.19, .26, .30), AC, "b", ME) p(CF(0, -1.06, -.50), V(.19, .42, .06), AC, "b", ME) -- armazón
	p(CF(0, -1.05, -.34), V(.36, .32, .36), AC, "c", ME) for i = 0, 5 do local a = i * 1.0472 p(CF(math.cos(a) * .165, -1.10, -.34 + math.sin(a) * .165), V(.07, .24, .07), AO, "c", LI) end -- el tambor con sus canales
	p(CF(0, -.80, -.52) * A(-.6, 0, 0), V(.06, .10, .20), AO, "b", ME) -- el martillo
	p(CF(0, -.86, -.13) * A(.45, 0, 0), V(.20, .28, .36), HU2, "e", LI) p(CF(0, -.76, .05) * A(.62, 0, 0), V(.21, .26, .42), HU2, "e", LI) p(CF(0, -.70, .22) * A(.45, 0, 0), V(.23, .30, .30), HU2, "e", LI) -- cachas de hueso
	for s = -1, 1, 2 do p(CF(s * .10, -.77, .05), V(.03, .11, .11), TU, "e", LI) end
	for i = 0, 4 do local a = .3 + i * .62 p(CF(0, -1.05 - math.cos(a) * .17, -.13 + math.sin(a) * .15) * A(a, 0, 0), V(.045, .045, .13), AC, "b", ME) end p(CF(0, -1.05, -.10) * A(.3, 0, 0), V(.035, .035, .13), AO, "b", ME) -- guardamonte y gatillo
	for _, q in L do q[1] = CF(0, -.28, .24) * q[1] end -- la empuñadura queda en la mano
end
function M.piezaDe(q) local o = Instance.new("Part") o.Anchored = true o.CanCollide = false o.CanTouch = false o.CanQuery = false o.Massless = true o.TopSurface = Enum.SurfaceType.Smooth o.BottomSurface = Enum.SurfaceType.Smooth o.Size = q[2] o.Color = q[3] o.Material = q[5] or Enum.Material.SmoothPlastic o.CFrame = q[1]
	if q[4] == "e" then local m = Instance.new("SpecialMesh") m.MeshType = Enum.MeshType.Sphere m.Parent = o elseif q[4] == "c" then o.Size = Vector3.new(q[2].Y, q[2].X, q[2].Z) q[6] = q[6] or q[1] * CFrame.Angles(0, 0, math.pi / 2) q[1] = q[6] o.CFrame = q[1] local m = Instance.new("SpecialMesh") m.MeshType = Enum.MeshType.Cylinder m.Parent = o end return o end
function M.sombrero(o, si)
	local v = o:FindFirstChild("_som") if not si then if v then v.Visible = false end return end
	pcall(function() o.ImageContent = Content.none end) o.Image = "" if v then v.Visible = true return end
	v = n("ViewportFrame", { Name = "_som", BackgroundTransparency = 1, Size = U2(1, 0, 1, 0), ZIndex = o.ZIndex, Ambient = C3(150, 146, 160), LightColor = C3(255, 250, 238), LightDirection = Vector3.new(-.5, -1, .7) }, nil)
	local g = CFrame.Angles(-.10, .62, -.12) * CFrame.new(0, -.86, 0) for _, q in M.SOMBRERO do local p = M.piezaDe(q) p.CFrame = g * p.CFrame p.Parent = v end
	local c = n("Camera", { FieldOfView = 22, CFrame = CFrame.lookAt(Vector3.new(0, 1.5, -8.2), Vector3.new(0, .04, 0)) }, v) v.CurrentCamera = c
	local function igual() v.ImageColor3 = o.ImageColor3 v.ImageTransparency = o.ImageTransparency v.ZIndex = o.ZIndex end igual() for _, k in { "ImageColor3", "ImageTransparency", "ZIndex" } do o:GetPropertyChangedSignal(k):Connect(igual) end
	v.Parent = o
end
function M.foto(o, k) if string.sub(k, -10) == "_pistolero" then M.guante(o, false) M.sombrero(o, true) return o end if o:FindFirstChild("_som") then M.sombrero(o, false) end if''')
cierra()
# ═══ la partida: los humanos no vuelan
abre('__JuegoProg')
r('s.fcar = Ba.SUPER[t + 1];','s.fcar = Ba.SUPER[t + 1]; local hu = M.per and El_.humano(M.per) or nil; s.noVuela = hu; s.jinete = M.per == "pistolero" and M.pie_ ~= false or nil; if hu then s.fcar = Ba.SUPER[1]; s.fsal = min(s.fsal, 1.04) end;')
i=s.index('\nlocal M = '); s=s[:i]+'\nlocal El_ = require(script.Parent:WaitForChild("JuegoElenco"))'+s[i:]
cierra()
abre('Movimiento__Cuerpo')
r('	if s.buf > 0 and s.dob2 > 0 and s.aire > .05 and s.sinVuelo <= 0 and s.coyote <= 0 and not s.noVuela','	if s.jinete and s.buf > 0 and s.dob2 > 0 and s.aire > .05 then s.silba = true end -- el pistolero no vuela: con los dos toques rápidos llama a su caballo\n	if s.buf > 0 and s.dob2 > 0 and s.aire > .05 and s.sinVuelo <= 0 and s.coyote <= 0 and not s.noVuela')
cierra()
abre('ReplicatedFirst__Portada')
r('"Tocá SALTAR dos veces muy rápido para volar. Con calma, son tres saltos.", "Tap JUMP twice very fast to fly. Take it easy and you get three jumps.", "Toque PULAR duas vezes bem rápido para voar. Com calma, são três pulos."','"Con Asgore o Goku UI, tocá SALTAR dos veces muy rápido para volar.", "With Asgore or Goku UI, tap JUMP twice very fast to fly.", "Com Asgore ou Goku UI, toque PULAR duas vezes bem rápido para voar."')
cierra()
# ═══ el poder oculto
abre('__JuegoOculto')
import re
r('gojo = require(script.Parent:WaitForChild("Gojo"):WaitForChild("Motor"))','pistolero = require(script.Parent:WaitForChild("Pistolero"):WaitForChild("Motor"))')
r('local D3 = { "instinto", "gojo", "ippo" }; local ES3 = { instinto = true, gojo = true, ippo = true }','local D3 = { "instinto", "ippo", "pistolero" }; local ES3 = { instinto = true, ippo = true, pistolero = true }')
r('gojo = require(script.Parent.Gojo:WaitForChild("Pelea"))','pistolero = require(script.Parent.Pistolero:WaitForChild("Pelea"))')
r('gojo = MO.gojo.CIELO','pistolero = MO.pistolero.CIELO'); r('gojo = "o_gojo"','pistolero = "o_pistolero"'); r('gojo = "ulti"','pistolero = "ulti"')
r('gojo = require(script.Parent.Gojo:WaitForChild("Sonidos")).aura, ',''); r('; if AURA.gojo < 1 then AURA.gojo = AURA.instinto end','')
lin('	oc_cora_g','	oc_cora_v = { "EL AGARRE LISTO", "THE HOLD IS READY", "O AGARRE PRONTO" }, oc_carga_v = { "La ulti se carga pegando", "Land hits to charge the ultimate", "Acerte golpes para carregar a ulti" }, oc_modo_v = { "Amos Quill  ·  pulso firme", "Amos Quill  ·  steady hand", "Amos Quill  ·  mão firme" }, oc_vuelve_v = { "El agarre vuelve en ", "The hold is back in ", "O agarre volta em " },')
r('gojo = "_g"','pistolero = "_v"'); r('gojo = MO.gojo.NOCHE','pistolero = MO.pistolero.NOCHE'); r('MO.gojo.capaPelea()','MO.pistolero.capaPelea()'); r('gojo = { base = .05, des = .15 }, ','')
r('local function zumba(u, pod, v, h, dt)\n','local function zumba(u, pod, v, h, dt)\n	if not AURA[pod] then return end -- el pistolero no tiene aura\n')
r('t < a.fin and B.mult or 1; M.fz','t < a.fin and Elen.mult(a.pod, B.mult) or 1; M.fz')
r('L.sup and max(1, (L.max or 100) * .35)','L.sup and max(1, (L.max or 100) * .35 * Elen.rem(x.q and x.q.pod))')
cierra()
