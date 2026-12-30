--!optimize 2
-- VOLUMEN: efectos con cuerpo de verdad. Nada de cartones que miran a la cámara: polvo de partículas que toma la luz del lugar, se frena y se asienta;
-- aros, lenguas y arcos de luz que tienen profundidad (pasan por delante y por detrás del cuerpo); esferas de energía con el borde encendido.
-- Se le suma a cualquier dibujante (Fx): se pide en cada cuadro y lo que no se pidió se apaga solo.
local Vol = {}
local V, V2, CF, A, P = Vector3.new, Vector2.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, floor, clamp, abs, pi, max, min, sqrt, tan = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min, math.sqrt, math.tan
local NS, NK, NR = NumberSequence.new, NumberSequenceKeypoint.new, NumberRange.new
local NEON, FUERZA, LISO = Enum.Material.Neon, Enum.Material.ForceField, Enum.Material.SmoothPlastic
local BL, TIERRA = P(255, 255, 255), P(176, 164, 146)
local HUMO, SUAVE = "rbxassetid://120025453569409", "rbxasset://textures/particles/smoke_main.dds"
Vol.HUMO = HUMO
local TEX = { hoguera1 = 95046971776267, hoguera2 = 110556146061697, hoguera3 = 75105673701418, hoguera4 = 126737865637653, hoguera5 = 71014650821043, hoguera6 = 84338180241331, fuego1 = 116846025916011, fuego2 = 127163214741071, fuego3 = 87195220161552, fuego4 = 78043688322760, puas = 122592490416588, fogon = 80115733476533, halo = 118593821617495, cintal = 82118716882747, i_rayo1 = 118442169928636, i_brillos1 = 76930668449842, i_humo1 = 138858513621977, i_humo2 = 70628794550579, i_onda1 = 76133385813661, i_onda2 = 117192713401388, gj_azul = 125190076493043, gj_rojo = 112871786430625, gj_morado = 96708992020591 }
local LEJOS = CF(0, -500, 0)
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function fre(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end
Vol.h = h
-- cada clase de polvo: textura, si trae cuatro dibujos, vida, velocidad, freno, tamaño y transparencia a lo largo de la vida, abertura, empuje del aire
local CLASE = {
	falda = { t = HUMO, q = true, vida = { .8, 1.7 }, vel = { 13, 26 }, freno = 4.4, tam = { 0, .8, .18, 2.5, 1, 5.4 }, tr = { 0, .2, .12, .34, .5, .68, 1, 1 }, abre = 7, ac = V(0, .9, 0), disco = true, giro = 60 },
	pluma = { t = HUMO, q = true, vida = { 1.0, 2.3 }, vel = { 4, 13 }, freno = 2.5, tam = { 0, .7, .2, 2.4, 1, 6.2 }, tr = { 0, .15, .1, .30, .5, .66, 1, 1 }, abre = 42, ac = V(0, -1.6, 0), giro = 46 },
	velo = { t = SUAVE, vida = { 1.6, 3.2 }, vel = { 2, 7 }, freno = 2, tam = { 0, 2.4, .3, 5, 1, 10 }, tr = { 0, 1, .10, .66, .5, .82, 1, 1 }, abre = 70, ac = V(0, .3, 0), giro = 24 },
	chorro = { t = HUMO, q = true, vida = { .45, 1.0 }, vel = { 12, 26 }, freno = 4, tam = { 0, .5, .3, 1.7, 1, 3.6 }, tr = { 0, .2, .2, .42, 1, 1 }, abre = 20, ac = V(0, .5, 0), giro = 80 },
	bruma = { t = HUMO, q = true, vida = { 3, 5 }, vel = { .5, 1.7 }, freno = .3, tam = { 0, 3, .4, 5.2, 1, 7 }, tr = { 0, 1, .25, .62, .7, .72, 1, 1 }, abre = 80, ac = V(0, .15, 0), giro = 12, disco = true, lleno = true },
	arrastre = { t = HUMO, q = true, vida = { .6, 1.3 }, vel = { 4, 10 }, freno = 3, tam = { 0, .5, .3, 1.5, 1, 3.4 }, tr = { 0, .55, .2, .55, 1, 1 }, abre = 10, ac = V(0, 1.2, 0), giro = 70, disco = true },
	soplo = { t = HUMO, q = true, vida = { .6, 1.2 }, vel = { .2, 1.1 }, freno = 1, tam = { 0, .55, .3, .95, 1, 1.35 }, tr = { 0, 1, .12, .30, .6, .55, 1, 1 }, abre = 60, ac = V(0, .5, 0), giro = 26, lleno = true, quieto = true },
	hongo = { t = HUMO, q = true, vida = { 2.6, 4.6 }, vel = { 2, 9 }, freno = 1.5, tam = { 0, 1.2, .12, 3.4, 1, 7.4 }, tr = { 0, .1, .08, .16, .5, .5, 1, 1 }, abre = 60, ac = V(0, 1.3, 0), giro = 22 },
	nube = { t = HUMO, q = true, vida = { 7, 11 }, vel = { .2, .9 }, freno = 0, tam = { 0, 13, .5, 16, 1, 18 }, tr = { 0, 1, .05, .26, .82, .32, 1, 1 }, abre = 180, giro = 4, lleno = true },
	nubecita = { t = HUMO, q = true, vida = { 4, 7 }, vel = { .2, .8 }, freno = 0, tam = { 0, 5, .5, 7, 1, 8.5 }, tr = { 0, 1, .08, .46, .8, .54, 1, 1 }, abre = 180, giro = 8, lleno = true },

	-- niebla que corre pegada al piso: mitad luz propia, mitad del lugar · y humo negro que se levanta
	nieblal = { t = HUMO, q = true, vida = { .8, 1.6 }, vel = { 2, 6 }, freno = 2.6, tam = { 0, .8, .25, 2.2, 1, 3.8 }, tr = { 0, 1, .12, .42, .5, .62, 1, 1 }, abre = 8, ac = V(0, .7, 0), giro = 40, disco = true, luz = .35, br = 1.5 },
	humareda = { t = HUMO, q = true, vida = { 1.0, 1.9 }, vel = { 1.5, 4 }, freno = 1.2, tam = { 0, .8, .3, 2.0, 1, 3.6 }, tr = { 0, 1, .18, .46, .55, .66, 1, 1 }, abre = 30, ac = V(0, 3.2, 0), giro = 40, disco = true, lleno = true, luz = 0 },

	-- energía: brilla sola, no toma la luz del lugar
	hoguera = { ts = { "hoguera1", "hoguera3", "hoguera5" }, vida = { .15, .24 }, vel = { 0, .4 }, tam = { 0, 5.6, .5, 7.2, 1, 7.6 }, tr = { 0, .55, .2, .12, .7, .28, 1, 1 }, abre = 0, giro = 0, luz = .32, derecho = true, pegado = true, lleno = true, br = 1.25 },
	tinta = { ts = { "hoguera2", "hoguera4", "hoguera6" }, vida = { .15, .24 }, vel = { 0, .4 }, tam = { 0, 5.6, .5, 7.2, 1, 7.6 }, tr = { 0, .5, .2, .06, .7, .16, 1, 1 }, abre = 0, giro = 0, luz = 0, br = 1, derecho = true, pegado = true, lleno = true },
	llama = { ts = { "hoguera1", "hoguera2", "hoguera3", "hoguera4", "hoguera5", "hoguera6" }, vida = { .30, .58 }, vel = { 5, 11 }, freno = 1.2, tam = { 0, 1.3, .25, 2.9, .7, 2.4, 1, .6 }, tr = { 0, 1, .14, .22, .6, .40, 1, 1 }, abre = 12, giro = 0, luz = .40, derecho = true, br = 1.3, ac = V(0, 6, 0), lleno = true, quieto = true },
	-- las mismas llamas para escenas oscuras con mucho contraste: casi no suman luz, así se les ve el dibujo adentro y no se queman en blanco
	hogueraN = { ts = { "hoguera1", "hoguera3", "hoguera5" }, vida = { .15, .24 }, vel = { 0, .4 }, tam = { 0, 5.6, .5, 7.2, 1, 7.6 }, tr = { 0, .6, .2, .22, .7, .38, 1, 1 }, abre = 0, giro = 0, luz = .04, derecho = true, pegado = true, lleno = true, br = .82 },
	llamaN = { ts = { "hoguera1", "hoguera2", "hoguera3", "hoguera4", "hoguera5", "hoguera6" }, vida = { .30, .58 }, vel = { 5, 11 }, freno = 1.2, tam = { 0, 1.3, .25, 2.9, .7, 2.4, 1, .6 }, tr = { 0, 1, .14, .30, .6, .48, 1, 1 }, abre = 12, giro = 0, luz = .08, derecho = true, br = .9, ac = V(0, 6, 0), lleno = true, quieto = true },
	vapor = { t = "halo", vida = { .5, 1.0 }, vel = { 3, 8 }, freno = 1, tam = { 0, 1.0, .4, 2.6, 1, 3.4 }, tr = { 0, 1, .2, .70, .6, .82, 1, 1 }, abre = 16, giro = 0, luz = 1, br = 1.2, lleno = true },
	raya = { t = "halo", vida = { .28, .6 }, vel = { 13, 30 }, freno = .6, tam = { 0, .10, .2, .22, 1, .03 }, tr = { 0, .2, .7, .2, 1, 1 }, abre = 3, giro = 0, luz = 1, br = 3, estira = 2.6, lleno = true },
	brasa = { t = "halo", vida = { .7, 1.7 }, vel = { 2, 8 }, freno = 1.1, tam = { 0, .06, .15, .26, .6, .17, .75, .27, 1, .02 }, tr = { 0, .1, .8, .1, 1, 1 }, abre = 50, giro = 0, luz = 1, br = 3.2, ac = V(0, 4.5, 0), lleno = true },
	chupa = { t = "halo", vida = { .32, .55 }, vel = { 9, 16 }, freno = -.8, tam = { 0, .02, .5, .20, 1, .09 }, tr = { 0, 1, .3, .1, 1, .2 }, abre = 0, giro = 0, luz = 1, br = 3, estira = 2.4, esfera = "adentro" },
	escupe = { t = "halo", vida = { .25, .6 }, vel = { 11, 26 }, freno = 3, tam = { 0, .24, .4, .17, 1, .02 }, tr = { 0, 0, .6, .15, 1, 1 }, abre = 0, giro = 0, luz = 1, br = 3, estira = 2.4, esfera = "afuera" },
	chispazo = { t = "halo", vida = { .3, .8 }, vel = { 18, 46 }, freno = 2.2, tam = { 0, .34, .5, .20, 1, .02 }, tr = { 0, 0, .7, .1, 1, 1 }, abre = 70, giro = 0, luz = 1, br = 3.4, estira = 2.8, ac = V(0, -34, 0) },
	remolino = { t = "gj_azul", vida = { .22, .34 }, vel = { 0, 0 }, tam = { 0, 2.3, 1, 2.7 }, tr = { 0, 1, .25, .15, .75, .15, 1, 1 }, abre = 0, giro = 620, luz = .9, br = 1.7, pegado = true, quieto = true },
	remolinoR = { t = "gj_rojo", vida = { .22, .34 }, vel = { 0, 0 }, tam = { 0, 2.3, 1, 2.7 }, tr = { 0, 1, .25, .15, .75, .15, 1, 1 }, abre = 0, giro = 620, luz = .9, br = 1.7, pegado = true, quieto = true },
	remolinoM = { t = "gj_morado", vida = { .22, .34 }, vel = { 0, 0 }, tam = { 0, 2.3, 1, 2.7 }, tr = { 0, 1, .25, .15, .75, .15, 1, 1 }, abre = 0, giro = 620, luz = .9, br = 1.7, pegado = true, quieto = true },
	electro = { t = "i_rayo1", q = true, vida = { .05, .11 }, vel = { 0, .3 }, tam = { 0, 3.4, 1, 3.8 }, tr = { 0, .05, .7, .2, 1, 1 }, abre = 180, giro = 0, luz = 1, br = 2.6, pegado = true, quieto = true },
	fulgor = { ts = { "puas", "fogon" }, q = "azar", vida = { .06, .12 }, vel = { 0, .5 }, tam = { 0, 3.0, 1, 4.2 }, tr = { 0, .1, .6, .3, 1, 1 }, abre = 180, giro = 0, luz = 1, br = 2.6, pegado = true, quieto = true },
}
Vol.CLASE = CLASE
-- nada quema: con los gráficos al máximo todo lo que pasa de 1 explota en brillo (Órbita 18)
for _, c in CLASE do if c.br then c.br = min(c.br, 1.1) end if c.luz then c.luz = min(c.luz, .55) end end
local function sec(L, k) local r = {} for i = 1, #L, 2 do r[#r + 1] = NK(L[i], L[i + 1] * (k or 1)) end return NS(r) end
local function pon(e, k, v) pcall(function() e[k] = v end) end
local TR = {} for n, c in CLASE do TR[n] = sec(c.tr) end
local LLANO, PUNTA = {}, { {}, {}, {} } -- transparencias listas: pareja, se apaga al empezar, al terminar, en las dos
for k = 0, 20 do local v = k / 20 LLANO[k] = NS(v) PUNTA[1][k] = NS({ NK(0, 1), NK(.35, v), NK(1, v) }) PUNTA[2][k] = NS({ NK(0, v), NK(.65, v), NK(1, 1) }) PUNTA[3][k] = NS({ NK(0, 1), NK(.25, v), NK(.75, v), NK(1, 1) }) end
local function eje(p, d) local x = d.Unit local r = if abs(x.Y) > .98 then Vector3.xAxis else Vector3.yAxis local z = x:Cross(r).Unit return CFrame.fromMatrix(p, x, z:Cross(x), z) end
local function hacia(p, d) -- el arriba de la pieza apunta a d
	local y = d.Unit local r = if abs(y.Y) > .98 then Vector3.xAxis else Vector3.yAxis local x = y:Cross(r).Unit return CFrame.fromMatrix(p, x, y, x:Cross(y)) end
Vol.hacia = hacia

function Vol.pone(F)
	local CON, RAF, MEM, ini, fin = {}, {}, setmetatable({}, { __mode = "k" }), F.ini, F.fin
	local cu = 0 F.sueltas_ = {}
	local function tex(n) return if TEX[n] then "rbxassetid://" .. TEX[n] else n end
	local function emisor(n, k)
		local c = CLASE[n]
		local p = Instance.new("Part") p.Name = "polvo" p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Transparency = 1 p.Size = V(1, .2, 1) p.CFrame = LEJOS p.Parent = F.raiz
		local e = Instance.new("ParticleEmitter") e.Enabled = false e.Texture = tex(if c.ts then c.ts[(k or 0) % #c.ts + 1] else c.t) e.Lifetime = NR(c.vida[1], c.vida[2]) e.Speed = NR(c.vel[1], c.vel[2]) e.Drag = c.freno or 0 e.Size = sec(c.tam) e.Transparency = TR[n] e.SpreadAngle = V2(c.abre, c.abre) e.Rotation = NR(0, 360) e.RotSpeed = NR(-c.giro, c.giro) e.Acceleration = c.ac or V() e.EmissionDirection = Enum.NormalId.Top
		pon(e, "LightInfluence", if c.luz then 0 else 1) pon(e, "LightEmission", c.luz or 0) pon(e, "ZOffset", if c.t == HUMO then -2 else 0) --[[ el humo va detrás del cuerpo: si se cruzaba con el torso parecía una mancha gris ]] if c.br then pon(e, "Brightness", c.br) end
		if c.q and c.ts and c.ts[(k or 0) % #c.ts + 1] ~= "puas" or c.q == true then pon(e, "FlipbookLayout", Enum.ParticleFlipbookLayout.Grid2x2) pon(e, "FlipbookMode", if c.q == "una" then Enum.ParticleFlipbookMode.OneShot else Enum.ParticleFlipbookMode.Loop) pon(e, "FlipbookFramerate", NR(0, 0)) pon(e, "FlipbookStartRandom", c.q ~= "una") end
		if c.derecho then pon(e, "Orientation", Enum.ParticleOrientation.FacingCameraWorldUp) e.Rotation = NR(0, 0) elseif c.estira then pon(e, "Orientation", Enum.ParticleOrientation.VelocityParallel) pon(e, "Squash", NS(c.estira)) e.Rotation = NR(0, 0) end
		if c.pegado then pon(e, "LockedToPart", true) end
		if c.esfera then pon(e, "Shape", Enum.ParticleEmitterShape.Sphere) pon(e, "ShapeStyle", Enum.ParticleEmitterShapeStyle.Surface) pon(e, "ShapeInOut", if c.esfera == "adentro" then Enum.ParticleEmitterShapeInOut.Inward else Enum.ParticleEmitterShapeInOut.Outward) end
		if c.disco then pon(e, "Shape", Enum.ParticleEmitterShape.Disc) pon(e, "ShapeStyle", if c.lleno then Enum.ParticleEmitterShapeStyle.Volume else Enum.ParticleEmitterShapeStyle.Surface) pon(e, "ShapeInOut", Enum.ParticleEmitterShapeInOut.Outward) elseif c.lleno then pon(e, "ShapeStyle", Enum.ParticleEmitterShapeStyle.Volume) end
		e.Parent = p
		return { p = p, e = e, esc = 1 }
	end
	local function viste(o, n, cf, tam, esc, color, op)
		local c = CLASE[n] esc = max(.05, esc or 1) o.p.CFrame = cf if o.tam ~= tam then o.tam = tam o.p.Size = tam end
		if abs(o.esc - esc) > .04 * esc then o.esc = esc local r = sqrt(esc) o.e.Size = sec(c.tam, esc) o.e.Speed = NR(c.vel[1] * r, c.vel[2] * r) end
		if o.c ~= color then o.c = color o.e.Color = if typeof(color) == "ColorSequence" then color else ColorSequence.new(color) end
		op = floor(clamp(op or 1, 0, 1) * 10 + .5) if (o.op or 10) ~= op then o.op = op local L = table.clone(c.tr) for i = 2, #L, 2 do L[i] = 1 - (1 - L[i]) * op / 10 end o.e.Transparency = sec(L) end
	end
	local cta, ant = {}, os.clock()
	function F.ini() ini() cu += 1 table.clear(cta) local a = os.clock() F.dt = clamp(a - ant, 0, .1) ant = a end
	function F.clave(n) local k = (cta[n] or 0) + 1 cta[n] = k return n .. k end -- un nombre por pedido y por cuadro
	function F.fin() fin() for _, o in F.sueltas_ do if o.cu ~= cu and o.on then o.on = false o.p.CFrame = LEJOS end end for _, o in CON do if o.cu ~= cu and o.on then o.on = false o.e.Enabled = false end end end
	-- polvo que sale todo el tiempo mientras se lo pida (clave: cualquier nombre fijo)
	function F.emite(clave, n, cf, tam, ritmo, color, esc, op)
		local o = CON[clave] if not o then o = emisor(n, #clave + (tonumber(string.sub(clave, -1)) or 0)) CON[clave] = o end
		viste(o, n, cf, tam, esc, color or TIERRA, op) o.cu = cu
		ritmo = floor(ritmo + .5) if o.ri ~= ritmo then o.ri = ritmo o.e.Rate = ritmo end
		if not o.on then o.on = true o.e.Enabled = true if CLASE[n].lleno and not CLASE[n].luz then o.e:Emit(floor(ritmo * CLASE[n].vida[1] * .55)) end end
		return o.e
	end
	-- la misma clase con todos sus dibujos mezclados: así el fuego nunca se repite
	function F.emites(clave, n, cf, tam, ritmo, color, esc, op) local k = #CLASE[n].ts for i = 1, k do F.emite(clave .. i, n, cf, tam, ritmo / k, color, esc, op) end end
	-- una bocanada de n partículas, de una vez
	function F.suelta(n, cf, tam, cuantas, color, esc, op)
		local L = RAF[n] if not L then L = { i = 0 } RAF[n] = L end
		L.i = L.i % 7 + 1 local o = L[L.i] if not o then o = emisor(n, L.i) L[L.i] = o end
		viste(o, n, cf, tam, esc, color or TIERRA, op) o.e:Emit(max(1, floor(cuantas + .5)))
	end
	local SUEL = F.sueltas_
	function F.pieza(clave, forma, cf, tam, color, transp, mat, refl)
		local o = SUEL[clave] if not o then
			local p if forma == "bloque" or forma == "cilindro" or forma == "bola" then p = Instance.new("Part") p.Shape = if forma == "bloque" then Enum.PartType.Block elseif forma == "cilindro" then Enum.PartType.Cylinder else Enum.PartType.Ball p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth else p = F.mallas:WaitForChild(forma):Clone() end
			p.Name = clave p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = F.raiz o = { p = p } SUEL[clave] = o end
		local p = o.p o.cu = cu o.on = true p.Size = tam p.CFrame = cf p.Color = color p.Transparency = transp or 0 p.Material = mat or LISO p.Reflectance = refl or 0 return p
	end
	-- ¿este momento acaba de pasar? sirve igual en la pelea y en una escena que se adelanta o se atrasa
	function F.nace(clave, u, en)
		en = en or 0 local a = MEM[clave] MEM[clave] = u
		return u >= en and u < en + .3 and (a == nil or a < en or a > u + .25)
	end
	-- una bocanada chica que acompaña a algo que se mueve: se pide todos los cuadros y larga unas pocas por segundo
	function F.soplo(p, w, color, op) if op > .06 and w > .1 and math.random() < (F.dt or .016) * 8 then F.suelta("soplo", CF(p), V(w, w, w) * .35, 1, color, w, op) end end
	-- el color de la tierra de donde se levanta: pasto, asfalto, vereda
	function F.suelo(p) local ok, r = pcall(function() return workspace:Raycast(p + V(0, 2, 0), V(0, -9, 0)) end) if ok and r and r.Instance and r.Instance:IsA("BasePart") and not r.Instance:IsA("Terrain") and r.Instance.Transparency < .5 then return r.Instance.Color:Lerp(BL, .25) end return nil end
	function F.tinte(c) return if c then TIERRA:Lerp(c, .45) else TIERRA end
	-- POLVAREDA: el aire empuja la tierra a ras del piso, una columna sube y se cae, y queda un velo que tarda en irse. fz: .3 un paso · 1 un golpe · 3 un cráter
	function F.polvareda(clave, u, p, fz, color, d, op)
		if not F.nace(clave, u, 0) then return end
		local c, r = F.tinte(color or F.suelo(p)), sqrt(fz) local arr = if d then (V(0, 1, 0) + d * V(1, .2, 1) * .9).Unit else V(0, 1, 0)
		F.suelta("falda", CF(p + V(0, .25 * r, 0)), V(1.6 * r, .2, 1.6 * r), 9 + 9 * r, c, fz ^ .62, op)
		F.suelta("pluma", hacia(p + V(0, .2, 0), arr), V(1.4 * r, .2, 1.4 * r), 5 + 8 * r, c, fz ^ .55, op)
		if fz > .5 then F.suelta("velo", CF(p + V(0, .5, 0)), V(4 * r, .4, 4 * r), 3 + 3 * r, c, fz ^ .6, op) end
	end
	-- estallido de energía: chispas que saltan y caen, destello, descargas y vapor de color. Se dispara una vez
	function F.chispas(clave, u, p, d, fz, c1, c2)
		if not F.nace(clave, u, 0) then return end
		F.suelta("chispazo", hacia(p, d + V(0, .25, 0)), V(.5, .2, .5) * fz, 10 + 12 * fz, c1, .8 + .4 * fz) F.suelta("escupe", CF(p), V(1, 1, 1) * fz, 10 + 9 * fz, BL, .9 + .4 * fz) F.suelta("vapor", hacia(p, d), V(1, .3, 1) * fz, 6 + 4 * fz, c2 or c1, 1.1 * fz, .9) F.suelta("electro", CF(p), V(.6, .6, .6) * fz, 2 + fz, c1:Lerp(BL, .5), 1.1 * fz) F.suelta("fulgor", CF(p), V(.1, .1, .1), 1 + fz, c1:Lerp(BL, .6), 1.0 * fz)
		F.suelta("brasa", CF(p), V(2, 1, 2) * fz, 6 + 6 * fz, c2 or c1, .9)
	end
	-- tramo de luz con volumen (siempre se ve de frente, pero vive en su lugar del mundo). pu: 0 parejo · 1 nace suave · 2 muere suave · 3 las dos
	local pozo = {}
	local norb = 0
	local usados = 0
	local OJO = V(0, 0, 0)
	local viejo = F.ini function F.ini() viejo() usados = 0 norb = 0 local c = workspace.CurrentCamera if c then OJO = c.CFrame.Position end end
	local cierra = F.fin function F.fin() cierra() for i = usados + 1, #pozo do local o = pozo[i] if o.vivo then o.vivo = false o.h.Enabled = false end end end
	local LISTON = nil
	function F.tramo(a, da, b, db, w0, w1, color, transp, luz, pu, solido, z)
		if (transp or 0) >= .985 then return end
		local gr = if w0 > w1 then w0 else w1 if gr > .5 then -- ancho y pegado a la cámara taparía todo: se apaga
			local x, y, m = (a - OJO).Magnitude, (b - OJO).Magnitude, ((a + b) * .5 - OJO).Magnitude local k = (if x < y then (if x < m then x else m) else (if y < m then y else m)) / (gr * 3.4 + 1.5)
			if k < 1 then k = clamp(k * 1.6 - .6, 0, 1) transp = 1 - (1 - (transp or 0)) * k if transp >= .985 then return end end
		end
		usados += 1 local o = pozo[usados]
		if not o then
			LISTON = LISTON or "rbxassetid://106007393804060"
			local p = Instance.new("Part") p.Name = "l" p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = F.raiz
			local x, y = Instance.new("Attachment"), Instance.new("Attachment") x.Parent = p y.Parent = p
			local b_ = Instance.new("Beam") b_.Attachment0 = x b_.Attachment1 = y b_.FaceCamera = true b_.Segments = 12 b_.LightInfluence = 0 b_.TextureMode = Enum.TextureMode.Stretch b_.TextureLength = 1 b_.TextureSpeed = 0 b_.Texture = LISTON b_.Parent = p
			o = { p = p, u = x, v = y, h = b_, so = false, z = 0 } pozo[usados] = o
		end
		if not o.vivo then o.vivo = true o.h.Enabled = true end
		local q = o.h o.p.CFrame = CF(a) o.u.CFrame = o.p.CFrame:ToObjectSpace(eje(a, da)) o.v.CFrame = o.p.CFrame:ToObjectSpace(eje(b, db))
		q.CurveSize0 = da.Magnitude q.CurveSize1 = db.Magnitude q.Width0 = w0 q.Width1 = w1
		solido = solido or false if o.so ~= solido then o.so = solido q.Texture = if solido then "" else LISTON end
		local k = clamp(floor((transp or 0) * 20 + .5), 0, 20) + (pu or 0) * 100 if o.k ~= k then o.k = k q.Transparency = if (pu or 0) == 0 then LLANO[k % 100] else PUNTA[pu][k % 100] end
		local le = if luz == 0 then 0 else .4 if o.le ~= le then o.le = le q.LightEmission = le end
		if o.c ~= color then o.c = color q.Color = ColorSequence.new(color or BL) end
		z = z or 0 if o.z ~= z then o.z = z q.ZOffset = z end
		q.Brightness = if luz == 0 then 1 else min(luz or 1, 1.15)
	end
	-- aro o arco parado en el mundo: se ve redondo desde cualquier lado. falta: cuánto le falta para cerrar (0 a 1) · giro: desde dónde arranca
	function F.aro3(cf, r, g, color, transp, luz, falta, giro, solido)
		if r < .05 or (transp or 0) >= .985 then return end
		local n = if (falta or 0) > .55 then 3 else 5 local pa = 2 * pi * (1 - (falta or 0)) / n local kk = 4 / 3 * tan(pa / 4) * r giro = giro or 0
		local function en(a) return cf * V(cos(a) * r, 0, sin(a) * r), cf:VectorToWorldSpace(V(-sin(a), 0, cos(a))) * kk end
		local p, t = en(giro) local abierto = (falta or 0) > .02
		for i = 1, n do local q, s = en(giro + pa * i) local w0, w1 = g, g if abierto then w0 = g * sin(pi * (i - 1) / n) ^ .7 w1 = g * max(0, sin(pi * i / n)) ^ .7 end F.tramo(p, t, q, s, w0, w1, color, transp, luz, if not abierto then 0 elseif i == 1 then 1 elseif i == n then 2 else 0, solido) p, t = q, s end
	end
	-- lengua de fuego de energía: nace fina, se hincha, se curva y termina en punta. dir: para dónde sube · lado: para dónde se tuerce
	function F.lengua(p, dir, l, w, lado, color, transp, luz, solido, z)
		if l < .1 or (transp or 0) >= .985 then return end
		local m = p + dir * (l * .36) + lado * .55 local e = p + dir * l - lado * .35
		local d1 = dir * (l * .15) - lado * .2 local dm = dir * (l * .15) + lado * .10 local d2 = dir * (l * .20) + (e - m) * .10 - lado * .55
		F.tramo(p, d1, m, dm, w * (if solido then .06 else .30), w, color, transp, luz, if solido then 0 else 1, solido, z) F.tramo(m, dm * 1.6, e, d2, w, .02, color, transp, luz, 0, solido, z)
	end
	-- rayo quebrado entre dos puntos, con ramas. Cambia de forma n veces por segundo
	function F.rayo3(a, b, n, am, t, w, color, op, sem, ramas)
		local c = floor(t * 20) local e = b - a local l = e.Magnitude if l < .05 or op < .03 then return end
		local x = e / l local y = x:Cross(V(.3, 1, .2)).Unit local z = x:Cross(y) local an = a
		for i = 1, n do
			local s = if i == n then 0 else 1 local q = a + e * ((i + (h(i + c, sem + 2) - .5) * .5 * s) / n) + (y * (h(i + c, sem) - .5) + z * (h(i + c, sem + 1) - .5)) * am * s local d = (q - an) * .33 local k = 1 - .6 * i / n
			F.tramo(an, d, q, d, w * 2.2 * k, w * 2.0 * k, color, 1 - .55 * op, 2, 0) F.tramo(an, d, q, d, w * .7 * k, w * .6 * k, BL, 1 - op, 3, 0, true)
			if ramas and h(i + c, sem + 3) < .4 and i < n then local r = q + (y * (h(i + c, sem + 4) - .5) + z * (h(i + c, sem + 5) - .5) + x * .4).Unit * am * 1.2 local f = (r - q) * .33 F.tramo(q, f, r, f, w * .9, .01, color, 1 - .8 * op, 2.4, 2) end
			an = q
		end
	end
	function F.esf(p, r, color, transp, mat) if r > .02 then return F.malla("bola", CF(p), V(r, r, r) * 2, color, transp, mat or NEON) end end
	-- mota: un punto de luz con cuerpo (bolita encendida)
	function F.mota(p, r, color) if r > .012 then F.malla("bola", CF(p), V(r, r, r) * 2, color, 0, NEON) end end
	-- astilla de luz: filosa, se ve distinta de cada lado
	function F.astilla(p, d, l, w, color, transp) if l > .03 then F.malla("aguja", hacia(p, d), V(w, l, w * .8), color, transp or 0, NEON) end end
	-- golpe de aire: dos burbujas que se expanden, con el borde encendido (de vidrio no: el vidrio de Roblox esconde lo transparente que queda atrás)
	function F.burbuja3(p, r, color, op) if op > .02 and r > .05 then F.esf(p, r, color, 1 - .75 * op, FUERZA) F.esf(p, r * .86, color:Lerp(BL, .5), 1 - (if r > 2.5 then .16 else .4) * op, FUERZA) end end
	-- ORBE: corazón encendido, cáscaras de luz, borde de energía, tres órbitas que giran en planos distintos, astillas y corrientes que entran o salen. dir > 0 atrae, < 0 empuja
	function F.orbe3(p, r, t, op, color, dir, claro)
		if r < .03 or op < .03 then return end
		dir = dir or 1 claro = claro or color:Lerp(BL, .55) local la = 1 + .06 * sin(t * 37) + .04 * sin(t * 23)
		F.esf(p, r * .50 * la, BL, 1 - op) F.esf(p, r * .72 * la, claro, 1 - .55 * op) F.esf(p, r * 1.0, color, 1 - .42 * op) F.esf(p, r * 1.27 * (2 - la), color, 1 - op, FUERZA) F.esf(p, r * 1.55, claro, 1 - .45 * op, FUERZA)
		F.fogonazo(p, color, 2.6 * op * la, 9 + 6 * r)
		if r > .3 then
			norb += 1 local k = "orb" .. norb local col = color:Lerp(BL, .25) local rem = if color.R > .8 and color.B < .6 then "remolinoR" elseif color.R > .45 then "remolinoM" else "remolino"
			F.emite(k .. "r", rem, CF(p), V(.1, .1, .1), 14, BL, r * 1.12, op) F.emite(k .. "e", "electro", CF(p), V(r, r, r) * .7, 13, claro, r * .85, op)
			F.emite(k .. "c", if dir > 0 then "chupa" else "escupe", CF(p), if dir > 0 then V(r, r, r) * 7 else V(r, r, r) * 1.6, 34 + 10 * r, col, .75 + .35 * r, op) F.emite(k .. "v", "vapor", CF(p), V(r, r, r) * 1.6, 12, color, .7 * r, op * .9)
		end
		for i = 1, 3 do
			local s = if i % 2 == 0 then -1 else 1 local cf = CF(p) * A(i * 1.1 + t * .9 * s, i * 2.1 + t * .6, .5 * i) local q = r * (1.42 + .20 * i) local g = t * (7 + 1.7 * i) * s * dir
			F.aro3(cf, q, r * .26, color, 1 - .85 * op, 2, .34, g) F.aro3(cf, q, r * .08, BL, 1 - op, 3, .46, g + .35 * s)
		end
		for i = 1, 7 do -- corrientes en espiral, cada una con su plano
			local x = t * (1.5 + .8 * h(i, 31)) + h(i, 32) local c = floor(x) local u = x - c local j = i + c * 13 % 611 if dir > 0 then u = 1 - u end
			local cf = CF(p) * A(h(j, 33) * 6.283, h(j, 34) * 6.283, 0) local a = h(j, 35) * 6.283 + 2.6 * u * dir local r0, r1 = r * (1.3 + 3.0 * u), r * (1.3 + 3.0 * min(1, u + .22))
			local q0, q1 = cf * V(cos(a) * r0, 0, sin(a) * r0), cf * V(cos(a + .5 * dir) * r1, 0, sin(a + .5 * dir) * r1) local k = sin(pi * u)
			F.tramo(q0, (q1 - q0) * .33, q1, (q1 - q0) * .33, r * .13 * k, .01, if i % 3 == 0 then BL else color, 1 - op * k, 2.4, 0) if i % 2 == 0 then F.astilla(q0, (q1 - q0), r * .34 * k, r * .09, claro) end
		end
	end
	-- MANDALA en capas: aros a distinta altura que giran al revés, marcas encendidas, rayos y puntos. No es un dibujo: se le puede caminar por adentro
	function F.mandala3(cf, r, t, k, c1, c2, fino)
		if k < .02 then return end
		local op = min(1, k * 1.4) r *= k
		F.aro3(cf, r, .30, c1, 1 - .9 * op, 2.2) F.aro3(cf * CF(0, .05, 0), r * .955, .09, BL, 1 - op, 3) F.aro3(cf * CF(0, .35, 0), r * .72, .16, c2, 1 - .85 * op, 2.2) F.aro3(cf * CF(0, .8, 0), r * .44, .20, c1, 1 - .9 * op, 2.4) F.aro3(cf * CF(0, 1.2, 0), r * .22, .12, BL, 1 - op, 3)
		for i = 1, 3 do F.aro3(cf * CF(0, .15 + .3 * i, 0), r * (.86 - .17 * i), .42, if i % 2 == 0 then c1 else c2, 1 - .55 * op, 2, .72, t * (1.1 + .3 * i) * (if i % 2 == 0 then 1 else -1) + i * 2) end
		local n = if fino then 12 else 24
		for i = 1, n do local a = i / n * 6.283 + t * .35 local g = i % 3 == 0 F.malla("bloque", cf * A(0, -a, 0) * CF(r * .88, .05, 0), V(r * (if g then .13 else .06), .07, .10), if g then BL else c1, 1 - op, NEON) end
		for i = 1, 8 do local a = i / 8 * 6.283 - t * .5 local p, q = cf * V(cos(a) * r * .24, 1.1, sin(a) * r * .24), cf * V(cos(a + .9) * r * .70, .36, sin(a + .9) * r * .70) local d = cf:VectorToWorldSpace(V(cos(a + .2), 0, sin(a + .2))) * r * .22 F.tramo(p, d, q, d, .05, .16, if i % 2 == 0 then c2 else c1, 1 - .85 * op, 2.2, 0) end
		for i = 1, 6 do local a = i / 6 * 6.283 + t * .8 local p = cf * V(cos(a) * r * .58, .6 + .25 * sin(t * 2 + i), sin(a) * r * .58) F.malla("bloque", CF(p) * A(t * 2 + i, t * 1.4, i), V(.26, .26, .26), BL, 1 - op, NEON) F.aro3(CF(p) * A(t + i, 0, t), .42, .06, c1, 1 - op, 2.4) end
	end
	-- haz que baja o sube: columna de luz hueca hecha de cintas que giran, con polvo iluminado adentro
	function F.columna3(p, r, alto, t, op, color, claro)
		if op < .02 then return end
		for i = 1, 9 do local a = i / 9 * 6.283 + t * (.25 + .1 * (i % 3)) local q = r * (.45 + .55 * h(i, 5)) local b = p + V(cos(a) * q, 0, sin(a) * q) local e = b + V(0, alto * (.6 + .4 * h(i, 6)), 0) F.tramo(b, V(0, alto * .3, 0), e, V(0, alto * .3, 0), r * (.35 + .5 * h(i, 7)), r * (.5 + .7 * h(i, 8)), if i % 3 == 0 then claro or BL else color, 1 - op * (.16 + .16 * sin(t * (2 + h(i, 9) * 3) + i) ^ 2), 1.6, 2) end
	end
end
-- el polvo del resto del juego (pasos, caídas, choques): el mismo, sin pasar por una escena
local mundo
function Vol.mundo()
	if mundo then return mundo end
	local f = Instance.new("Folder") f.Name = "Polvo" f.Parent = workspace mundo = { raiz = f, ini = function() end, fin = function() end } Vol.pone(mundo) return mundo
end
function Vol.humo(p, m, r, vel, tam, T, col, o) -- m bocanadas · r radio · vel · tamaño · o: anillo, sube, dir, al
	local W = Vol.mundo() o = o or {} local op = clamp(1.05 - (o.al or .12) * 1.4, .3, 1) local e = max(.15, tam / 3.6) local gris = not col or abs(col.R - col.B) < .07 and col.R > .6 local c = if gris then W.tinte(W.suelo(p)) else col
	if o.dir and o.dir.Magnitude > .05 then W.suelta("chorro", hacia(p, o.dir), V(r, .2, r), m * 1.3, c, e, op)
	elseif o.anillo then W.suelta("falda", CF(p), V(r * 1.6, .2, r * 1.6), m * 1.5, c, e, op) if m > 3 then W.suelta("pluma", CF(p), V(r, .2, r), m * .7, c, e * .8, op) end
	else W.suelta(if tam > 6 then "hongo" else "pluma", CF(p), V(r * 1.4, .3, r * 1.4), m * 1.4, c, e, op) end
end
return Vol
