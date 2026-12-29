--!optimize 2
-- INSTINTO, el motor dentro de BloxHaven: prepara las piezas de a poco, pasa el despertar y las dos ultis EN EL LUGAR DONDE SE ESTÁ PELEANDO
-- (no cambia el fondo: sólo oscurece, igual para todos), y mantiene el aura y los sonidos de cada uno que lo tiene.
-- Todo depende del reloj del servidor: cada teléfono dibuja el mismo cuadro en el mismo momento.
local M = {}
local C, F, E, G, Au = require(script.Parent:WaitForChild("Cuerpos")), require(script.Parent:WaitForChild("Fx")), require(script.Parent:WaitForChild("Escenas")), require(script.Parent:WaitForChild("Gente")), require(script.Parent:WaitForChild("Aura"))
local S = E.S
local V, V2, CF, A, P, U2 = Vector3.new, Vector2.new, CFrame.new, CFrame.Angles, Color3.fromRGB, UDim2.fromScale
local min, max, clamp, floor, abs, pi, sin, cos, rad = math.min, math.max, math.clamp, math.floor, math.abs, math.pi, math.sin, math.cos, math.rad
local Li, W = game:GetService("Lighting"), workspace
local Pl = game:GetService("Players") local yo = Pl.LocalPlayer
local D, B
M.CINE = 55 -- cuánto dura el despertar
M.PEGA = 2.93 -- cuándo estalla: ahí sale despedido el rival y desde ahí se ve el aura
M.CIELO = 2.1 -- cuándo se hace de noche
M.DUR = { a = 37.6, b = 27.6 }
local ESC = { a = "ulti", b = "ulti2" }
local SON = { despertar = 104048891460504, ulti = 115733785096786, ulti2 = 72792278325784 }
M.col = P(116, 158, 255)
-- la noche del Instinto, igual para todos mientras alguien esté despierto (los mismos campos que la brasa del tridente) y la más honda, la de las escenas
M.NOCHE = { col = M.col, cu = P(16, 22, 72), a = P(94, 102, 138), o = P(92, 100, 138), b = .5, s = P(8, 16, 78), e = 0, ac = P(24, 34, 92), ad = P(14, 22, 88), den = .16, haz = 1.3, sat = .04, con = .15, tin = P(228, 238, 255) }
M.HONDA = { col = M.col, cu = P(7, 10, 36), a = P(80, 86, 122), o = P(78, 84, 118), b = .32, s = P(6, 12, 60), e = 0, ac = P(12, 17, 52), ad = P(8, 12, 48), den = .18, haz = 1.4, sat = .02, con = .16, tin = P(220, 232, 255) }
local function hora() return if M.reloj then M.reloj() else W:GetServerTimeNow() end
local function nuevo(c, q, padre) local o = Instance.new(c) for k, v in q do o[k] = v end o.Parent = padre return o end

----------------------------------------------------------------- preparar
local estado, gui, lienzo, dobles
function M.listo() return estado == "listo" end
function M.preparando() return estado == "va" end
local GU = {} -- guion de cámara de cada escena, muestreado: { t, cámara, mira, plano, actor }
local function guion(esc)
	local fin = E.FIN[esc]
	local L, cor = {}, C.D.e[esc].cam.c
	local pl, ult = 1, {}
	for i = 0, floor(fin * 10) - 1 do
		local t = i / 10 + .001
		while cor[pl] and t >= cor[pl] do pl += 1 end
		local o, m = C.camara(esc, t)
		local mira = (m - o).Unit
		local mejor, mq = nil, .72
		for _, n in { "P", "E" } do
			local v = C.pose(esc, n, t, {})
			if v and v[2] > -30 then
				local a = V(v[1], v[2] + .6, v[3]) - o
				local q = a.Magnitude > .1 and a.Unit:Dot(mira) or 0
				if n == "E" then q -= .03 end
				if q > mq then mq = q mejor = V(v[1], v[2] + .6, v[3]) end
			end
		end
		if not mejor then local d = (m - o).Magnitude mejor = o + mira * min(d, 12) end
		L[i + 1] = { t = t, c = o, m = m, p = pl, o = mejor }
		if i % 40 == 39 then task.wait() end
	end
	-- por dónde pasan los cuerpos: puntos separados
	local Q = {}
	for i = 0, floor(fin * 4) do
		for _, n in { "P", "E" } do
			local v = C.pose(esc, n, i / 4, {})
			if v and v[2] > -30 then
				local p = V(v[1], clamp(v[2], 2.4, 16), v[3])
				local ya = false for _, q in Q do if (q - p).Magnitude < 6 then ya = true break end end
				if not ya then Q[#Q + 1] = p end
			end
		end
		if i % 60 == 59 then task.wait() end
	end
	GU[esc] = { L = L, Q = Q }
end
local function preparar()
	gui = nuevo("ScreenGui", { Name = "Instinto", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 22, ZIndexBehavior = Enum.ZIndexBehavior.Global }, yo:WaitForChild("PlayerGui"))
	lienzo = nuevo("Frame", { Name = "Lienzo", Size = U2(1, 1), BackgroundTransparency = 1, ClipsDescendants = true }, gui)
	F.iniciar(lienzo) F.raiz.Name = "InstintoFx"
	dobles = nuevo("Folder", { Name = "InstintoDobles" }, W)
	S.ciudad = true S.raiz = CF() S.canon = {} S.cielo = {} S.noche = 1
	S.cam = { ViewportSize = W.CurrentCamera.ViewportSize, CFrame = W.CurrentCamera.CFrame, FieldOfView = 70 }
	S.cc = { TintColor = P(255, 255, 255), Contrast = 0, Saturation = 0, Brightness = 0 } -- lo aplica el cielo del juego, en su única corrección de color
	S.bloom = nuevo("BloomEffect", { Name = "InstintoLuz", Intensity = .5, Size = 26, Threshold = 1.2, Enabled = false }, Li)
	S.luces = {}
	for i = 1, 3 do local p = nuevo("Part", { Name = "Luz", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, Transparency = 1, Size = V(.2, .2, .2), CFrame = CF(0, -200, 0) }, F.raiz) S.luces[i] = { p, nuevo("PointLight", { Range = 1, Brightness = 0, Shadows = false }, p) } end
	S.mCrater = F.mallas:WaitForChild("crater")
	S.crater = S.mCrater:Clone() S.crater.Size *= .62 S.crater.Anchored = true S.crater.CanCollide = false S.crater.CanQuery = false S.crater.CFrame = CF(0, -300, 0) S.crater.Parent = F.raiz
	S.ajusta = M.ajusta
	C.abre()
	for _, e in { "despertar", "ulti", "ulti2" } do guion(e) task.wait() end
	local L = {}
	for n in require(script.Parent.Ids) do L[#L + 1] = nuevo("ImageLabel", { Image = F.id(n), Size = UDim2.fromOffset(2, 2), BackgroundTransparency = 1, ImageTransparency = .98, ZIndex = 1 }, lienzo) if #L % 12 == 0 then task.wait() end end
	for i = 0, 6 do S.act["N" .. i] = G.hace("n" .. i, dobles, "N" .. i) G.cara(S.act["N" .. i], if i == 0 then "cerrado" else "serio") task.wait() end
	task.spawn(function() pcall(function() game:GetService("ContentProvider"):PreloadAsync({ F.mallas, dobles }) end) M.cuerpos = true end) -- las mallas y la ropa de la gente dibujada
	task.spawn(function() pcall(function() game:GetService("ContentProvider"):PreloadAsync(L) end) task.wait(1) for _, i in L do i:Destroy() end end)
	-- piezas de efecto listas de antemano: así el primer estallido no da un tirón
	F.ini()
	local lejos = V(0, -700, 0)
	for i = 1, 110 do F.cartel("estallido", lejos, 1, 1, nil, nil, .99) if i % 12 == 0 then task.wait() end end
	for _ = 1, 4 do F.telon("columna", lejos, 1, 1, 1, 1, 0, nil, .99) end
	for i = 1, 40 do F.malla("roca" .. (i % 3 + 1), CF(lejos), V(1, 1, 1), P(90, 80, 80), 0) if i % 12 == 0 then task.wait() end end
	for i = 1, 6 do F.lamina(if i > 4 then "falda" else "tubo", CF(lejos), 1, 1, nil, .99) end
	for i = 1, 36 do F.cinta(lejos, V(1, 0, 0), lejos + V(2, 0, 0), V(1, 0, 0), .1, .1, nil, .95) if i % 9 == 0 then task.wait() end end
	for i = 1, 18 do F.velo(lejos, 1, 1, 0, nil, .99) end
	F.fin()
	E.ambiente("canon") S.noche = nil
	estado = "listo"
	warn("INSTINTO listo")
end
function M.prepara()
	if estado or not D then return end
	estado = "va"
	task.spawn(function()
		local ok, e = xpcall(preparar, debug.traceback)
		if not ok then M.intentos = (M.intentos or 0) + 1 M.falla = tostring(e) warn("INSTINTO preparar " .. tostring(e)) estado = "roto" end
	end)
end
function M.precargaSonido() if M.ps then return end M.ps = true for _, id in SON do task.spawn(function() local s = Instance.new("Sound") s.SoundId = "rbxassetid://" .. id pcall(function() game:GetService("ContentProvider"):PreloadAsync({ s }) end) s:Destroy() end) end end

----------------------------------------------------------------- el lugar
-- El piso puede tener pendiente: la escena entera (cuerpos, efectos y cámara) se apoya en el plano que mejor le calza.
local function sueloDe(L, p, hasta) local ok, y = pcall(function() return D.Cu.suelo(L, p + V(0, 1.2, 0), .5, hasta) end) return ok and y or nil end
local PU = { { 0, 0 }, { -9, 0 }, { 9, 0 }, { 0, -14 }, { 0, 14 }, { -9, -18 }, { 9, -18 }, { -9, 16 }, { 9, 16 }, { 0, -28 }, { 0, 26 } }
local function plano(L, o, yaw) -- devuelve el lugar (con su inclinación) y cuánto se aparta el piso de ser plano
	local g = CF(o) * A(0, yaw, 0)
	local n, sx, sz, sy, xx, zz, xz, xy, zy = 0, 0, 0, 0, 0, 0, 0, 0, 0
	local H = {}
	for i, q in PU do
		local w = g * V(q[1], 0, q[2])
		local y = sueloDe(L, V(w.X, o.Y + 3.4, w.Z), 9)
		if y then y -= o.Y H[#H + 1] = { q[1], q[2], y } n += 1 sx += q[1] sz += q[2] sy += y xx += q[1] ^ 2 zz += q[2] ^ 2 xz += q[1] * q[2] xy += q[1] * y zy += q[2] * y end
	end
	if n < 4 then return CF(o + V(0, .04, 0)) * A(0, yaw, 0), 6 end
	local a11, a12, a22, b1, b2 = xx - sx * sx / n, xz - sx * sz / n, zz - sz * sz / n, xy - sx * sy / n, zy - sz * sy / n
	local de = a11 * a22 - a12 * a12
	local a, b = 0, 0
	if abs(de) > 1 then a = clamp((b1 * a22 - b2 * a12) / de, -.3, .3) b = clamp((a11 * b2 - a12 * b1) / de, -.3, .3) end
	local c = (sy - a * sx - b * sz) / n
	local mal, alto = 0, 0
	for _, h in H do local e = h[3] - (a * h[1] + b * h[2] + c) mal = max(mal, abs(e)) alto = max(alto, e) end
	mal += (#PU - n) * .7
	if abs(a) < .004 and abs(b) < .004 then a = 0 b = 0 end
	local x, z = V(1, a, 0).Unit, V(0, b, 1).Unit
	local y = z:Cross(x).Unit
	local q = CFrame.fromMatrix(V(0, c + min(alto, .25) + .04, 0), x, y, x:Cross(y))
	return CF(o) * A(0, yaw, 0) * q, mal
end
M.plano = plano
-- Prueba lugares y rumbos cerca de la pelea y se queda con el que tiene lugar para los cuerpos y para la cámara. d: hacia dónde está el rival.
function M.elige(P0, d, cuales)
	local L = D.Ch.cerca(D.w, P0, 120)
	local _, _, _, alto = D.Ch.rayo(L, P0 + V(0, 4, 0), V(0, 130, 0))
	local y0 = if d and d.Magnitude > .2 then math.atan2(-d.X, -d.Z) else 0
	local mejor, mo, mp = y0, P0, -1e9
	local pru = 0
	local function prueba(o, yaw, castigo)
		pru += 1 if pru % 2 == 0 then task.wait() end
		local g, mal = plano(L, o, yaw)
		local s, w = 0, 0
		local cen = g * V(0, 3.2, 0)
		for _, e in cuales do
			local q = GU[e]
			for i = 1, #q.Q do local _, _, _, k = D.Ch.rayo(L, cen, g * q.Q[i] - cen) s += 1.6 * min(1, k or 1) w += 1.6 end
			for i = 5, #q.L, 14 do local z = q.L[i] local a = g * z.o local _, _, _, k = D.Ch.rayo(L, a, g * z.c - a) s += min(1, k or 1) w += 1 end
		end
		local n = s / w - .035 * max(0, mal - .4) - castigo
		if n > mp then mp = n mejor = yaw mo = o end
		return n
	end
	-- primero ahí mismo, mirando al rival; si no entra, otros rumbos y después otros lugares a unos pasos
	for i = 0, 7 do local y = y0 + (i // 2 + i % 2) * (i % 2 * 2 - 1) * pi / 4 if prueba(P0, y, .04 * (1 - cos(y - y0))) > .94 then break end end
	if mp < .86 then
		for r = 1, 2 do
			for k = 0, 5 do
				local a = k * pi / 3 + r * .5
				local o = P0 + V(cos(a), 0, sin(a)) * (10 * r + 1)
				local y = sueloDe(L, o + V(0, 2, 0), 70)
				if y then o = V(o.X, y, o.Z) for j = 0, 3 do prueba(o, y0 + j * pi / 2, .02 * r + clamp((P0.Y - y) / 400, 0, .1)) end end
				if mp > .9 then break end
			end
			if mp > .86 then break end
		end
	end
	return mejor, mp, alto or 1, mo
end

----------------------------------------------------------------- los cuerpos
local OTRO = { 1, 2, 4, 3, 6, 5 }
local function limpio(o) for _, d in o.m:GetDescendants() do if d:IsA("ParticleEmitter") or d:IsA("Beam") or d:IsA("Trail") or d:IsA("Light") or d:IsA("Highlight") or d:IsA("Fire") or d:IsA("Smoke") then d:Destroy() elseif d:IsA("BasePart") or d:IsA("Decal") then d.LocalTransparencyModifier = 0 end end return o end
local function doble(char, nombre) local o = C.doble(char, dobles, nombre) return o and limpio(o) end
-- un enemigo del mundo: su propio cuerpo, al tamaño del héroe para que los golpes toquen donde se ven
local function dobleL(L, nombre)
	local o
	if L.mo and L.mo:FindFirstChild("Torso") and L.mo:FindFirstChild("Head") then
		o = C.doble(L.mo, dobles, nombre)
		if o then for i = #o.partes, 1, -1 do local p = o.partes[i] if table.find(o.p, p) == nil then local es = false for _, a in o.acc do if a[1] == p then es = true end end if not es then p:Destroy() table.remove(o.partes, i) table.remove(o.base, i) end end end end
	end
	if not o then
		local m = Instance.new("Model") m.Name = nombre
		o = { m = m, p = {}, acc = {}, partes = {}, base = {}, cf = {} }
		for i, q in L.piezas do
			if not q:IsA("BasePart") or q.Name == "HumanoidRootPart" then continue end
			local c = q:Clone()
			for _, z in c:GetDescendants() do if z:IsA("LuaSourceContainer") or z:IsA("JointInstance") or z:IsA("BillboardGui") then z:Destroy() end end
			c.Anchored = true c.CanCollide = false c.CanTouch = false c.CanQuery = false c.Parent = m
			o.partes[#o.partes + 1] = c o.base[#o.base + 1] = { c.Color, c.Material, c.Transparency }
			if i <= 6 then o.p[OTRO[i]] = c elseif L.de[i] and L.off[i] then o.acc[#o.acc + 1] = { c, OTRO[L.de[i]], L.off[i] } else c:Destroy() end
		end
		o.cara = o.p[2] and o.p[2]:FindFirstChildOfClass("Decal")
		m.Parent = dobles
	end
	limpio(o)
	local e = L.esc or 1
	if abs(e - 1) > .02 then
		for _, p in o.partes do p.Size /= e end
		for _, a in o.acc do a[3] = CF(a[3].Position / e) * a[3].Rotation local ma = a[1]:FindFirstChildOfClass("SpecialMesh") if ma and ma.MeshType == Enum.MeshType.FileMesh then ma.Scale /= e end end
	end
	C.mover(o, nil)
	return o
end
local function borra(o) if o and o.m then o.m:Destroy() if o.casc then for k = 1, 6 do if o.casc[k] then o.casc[k]:Destroy() end end end end end
-- lo que estorba cerca de la escena no se ve mientras dura
local function tapa(e)
	local R = S.raiz.Position
	local v = {}
	local lejos = if e.miron then 0 else 60
	local function mete(k, l) v[k] = true if not e.tap[k] then e.tap[k] = l end for _, z in e.tap[k] do if z.Parent and z.LocalTransparencyModifier ~= 1 then z.LocalTransparencyModifier = 1 end end end
	local function partes(m) local l = {} for _, z in m:GetDescendants() do if z:IsA("BasePart") or z:IsA("Decal") then l[#l + 1] = z end end return l end
	for _, p in Pl:GetPlayers() do local ch = p.Character local h = ch and ch:FindFirstChild("HumanoidRootPart") if h and (ch == e.ch1 or ch == e.ch2 or (h.Position - R).Magnitude < lejos) then mete(ch, e.tap[ch] or partes(ch)) end end
	local La = D.Ladrones
	if La then for _, L in La.T do if L.piezas and L.est ~= "fuera" and (L == e.L or (L.p - R).Magnitude < lejos) then mete(L, L.piezas) end end end
	local AuJ = D.X.JuegoAutos
	if AuJ and AuJ.T and not e.miron then for _, q in AuJ.T do if q.p and q.set and (q.p - R).Magnitude < 52 then if not e.tap[q] then local l = {} for _, z in q.set do for _, y in z do l[#l + 1] = y[1] end end e.tap[q] = l end mete(q, e.tap[q]) end end end
	for k, l in e.tap do if not v[k] then e.tap[k] = nil for _, z in l do z.LocalTransparencyModifier = 0 end end end
end
local function destapa(e) for k, l in e.tap do for _, z in l do pcall(function() z.LocalTransparencyModifier = 0 end) end end table.clear(e.tap) end

----------------------------------------------------------------- la cámara de la escena, sin meterse en las paredes
local va -- la escena que está pasando
local nada = function() end
local function avanza(e, n)
	local q = GU[e.esc].L
	while e.i < #q and n > 0 do
		e.i += 1 n -= 1
		local z = q[e.i]
		local a = e.raiz * z.o local v = e.raiz * z.c - a
		local _, _, _, k = D.Ch.rayo(e.lug, a, v * 1.05)
		e.k[e.i] = if k and k < 1 then max(.05, k - .9 / max(1, v.Magnitude)) else 1
	end
end
function M.ajusta(esc, t, c, fov)
	local e = va if not e or e.esc ~= esc then return c, fov end
	if e.miron then local w = W.CurrentCamera return w.CFrame, w.FieldOfView end
	local q = GU[esc].L
	local i = clamp(floor(t * 10) + 1, 1, #q)
	local pl = q[i].p
	local function chico(j) local k = 1 for z = j - 2, j + 2 do local w = q[z] if w and w.p == pl then k = min(k, e.k[z] or 1) end end return k end
	local s, w = 0, 0
	for z = -4, 4 do local n = q[i + z] if n and n.p == pl then local p = max(0, 1 - abs(n.t + .05 - t) / .42) s += p * chico(i + z) w += p end end
	local k = if w > 0 then s / w else 1
	if k > .995 then return c, fov end
	-- se acerca por la misma línea y abre un poco el lente para que entre lo mismo
	local a, b = q[i], q[min(i + 1, #q)]
	local o = a.o if b.p == pl then o = o:Lerp(b.o, clamp((t - a.t) * 10, 0, 1)) end
	o = S.raiz * o
	local p = o + (c.Position - o) * max(k, .22)
	local z = max(.3, (p - o).Magnitude / max(.1, (c.Position - o).Magnitude))
	return CF(p) * c.Rotation, min(88, math.deg(2 * math.atan(math.tan(rad(fov * .5)) * min(1 / z, 1.7))))
end
local function arranca(esc, q, x) -- x = { ch1, ch2, L, miron }: miron = lo ve otro jugador, desde su propia cámara
	M.termina()
	local o = q.o
	local pos = V(o[1], o[2], o[3])
	local L = D.Ch.cerca(D.w, pos, 125)
	S.raiz = plano(L, pos, o[4])
	local e = { esc = esc, t0 = q.t0, raiz = S.raiz, lug = L, i = 0, k = {}, tap = {}, ch1 = x.ch1, ch2 = x.ch2, L = x.L, q = q, miron = x.miron }
	S.act.P = doble(x.ch1, "Heroe")
	S.fant = {} for i = 1, 3 do S.fant[i] = doble(x.ch1, "Eco" .. i) end
	local function rival(n) if x.L and x.L.piezas then return dobleL(x.L, n) elseif x.ch2 then return doble(x.ch2, n) end return G.hace("n0", dobles, n) end
	S.act.E = rival("Rival")
	if esc == "despertar" then e.n0 = S.act.N0 S.act.N0 = rival("Caido") end
	if not S.act.P then error("sin cuerpo") end
	C.transp(S.act.P, 0)
	va = e
	S.miron = x.miron gui.Enabled = not x.miron
	if not x.miron then avanza(e, 60) S.bloom.Enabled = true end
	-- el sonido de la escena
	local s = Instance.new("Sound") s.Name = "Instinto" s.SoundId = "rbxassetid://" .. SON[esc] s.Volume = .95
	if x.miron then local p = nuevo("Part", { Name = "Oido", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, Transparency = 1, Size = V(1, 1, 1), CFrame = S.raiz * CF(0, 4, 0) }, dobles) e.oido = p s.Volume = .6 s.RollOffMinDistance = 18 s.RollOffMaxDistance = 170 s.RollOffMode = Enum.RollOffMode.InverseTapered s.Parent = p else s.Parent = D.gui end
	e.s = s
	warn("INSTINTO " .. esc)
	return e
end
function M.termina()
	local e = va if not e then return end
	va = nil
	pcall(E.termina)
	S.noche = nil S.bloom.Enabled = false
	destapa(e)
	borra(S.act.P) borra(S.act.E) for _, g in S.fant do borra(g) end S.act.P = nil S.act.E = nil S.fant = {}
	if e.n0 then borra(S.act.N0) S.act.N0 = e.n0 end
	S.crater.CFrame = CF(0, -300, 0)
	if e.s then e.s:Destroy() end
	if e.oido then e.oido:Destroy() end
	S.miron = nil gui.Enabled = true
end
function M.enCine() return va and not va.miron and va or nil end
function M.sombra() return S.noche or 1 end -- cuánta noche pide el momento de la escena
local seca = 0 local SECA = { TintColor = P(236, 242, 255), Contrast = .75, Saturation = -1, Brightness = .06 }
function M.seco(d) seca = os.clock() + d end -- dos o tres cuadros de contraste en un remate
function M.capaPelea() return if os.clock() < seca then SECA else nil end
function M.capa() return S.cc end
M.S = S
M.va = M.enCine
local function suena(e, t)
	local s = e.s if not s or not s.IsLoaded then return end
	if t < 0 or t >= s.TimeLength - .06 then return end
	if not s.IsPlaying and not e.sono then s:Play() s.TimePosition = t e.sono = os.clock() elseif s.IsPlaying and abs(s.TimePosition - t) > .22 and os.clock() - (e.sono or 0) > 1.2 then s.TimePosition = t e.sono = os.clock() end
end
local function cuadro(e)
	local t = clamp(hora() - e.t0, 0, E.FIN[e.esc] - .002)
	e.t = t
	S.cam.ViewportSize = W.CurrentCamera.ViewportSize
	if not e.miron then avanza(e, 16) if e.i < floor(t * 10) + 12 then avanza(e, 40) end end
	tapa(e)
	local ok, er = pcall(E[e.esc], t)
	if not ok and not e.mal then e.mal = true warn("INSTINTO ERROR " .. e.esc .. " " .. tostring(er)) end
	e.c = S.cam.CFrame e.fov = S.cam.FieldOfView
	suena(e, t)
	return t
end
----------------------------------------------------------------- el despertar (la misma interfaz que el motor del tridente)
function M.empieza(q, char, propio, otro, x) x = x or {} local ok, e = pcall(arranca, "despertar", q, { ch1 = char, ch2 = x.ch2, L = x.L }) if not ok then warn("INSTINTO " .. tostring(e)) M.termina() end end
function M.cuadro(dt) if va and not va.miron then return nil, cuadro(va) end end
function M.camara(cam)
	local e = va if not e or not e.c or e.miron then return false end
	cam.CameraType = Enum.CameraType.Scriptable cam.CFrame = e.c cam.FieldOfView = e.fov cam.Focus = e.c * CF(0, 0, -10)
	return true
end
----------------------------------------------------------------- las dos ultis
M.escena3D = true
local bolsa, ultima = {}, nil
function M.sortea() -- una u otra al azar, sin repetir hasta que salieron las dos
	if M.fija then return M.fija end
	if #bolsa == 0 then bolsa = if math.random() < .5 then { "a", "b" } else { "b", "a" } if bolsa[2] == ultima then bolsa[1], bolsa[2] = bolsa[2], bolsa[1] end end
	ultima = table.remove(bolsa) return ultima
end
M.ESC = ESC
function M.puedeSemi() return estado == "listo" end
function M.ropa() end
function M.lanzaSemi(q, d, fin)
	local ok, e = pcall(arranca, ESC[q.v] or "ulti", q, { ch1 = d.ch1, ch2 = d.ch2, L = d.L })
	if not ok then warn("INSTINTO ulti " .. tostring(e)) M.termina() fin() return end
	M.semi = { e = e, fin = fin, dur = q.dur }
end
function M.pasoSemi(dt) end
function M.cuadroSemi() -- lo dibuja donde se arma la pose, antes de la cámara
	local z = M.semi if not z or not va or va.miron then return end
	cuadro(va)
	if hora() - va.t0 >= z.dur - .03 then M.final_ = M.final() M.semi = nil local f = z.fin M.termina() f() end
end
function M.vaSemi() return M.semi ~= nil and va ~= nil and not va.miron end
function M.cortaSemi() if M.semi then M.semi = nil M.termina() end end
-- dónde quedan los dos cuando termina: { héroe, rumbo, rival }
function M.final()
	local e = va if not e or e.miron or e.esc == "despertar" then return end
	local a, b = C.pose(e.esc, "P", E.FIN[e.esc] - .05, {}), C.pose(e.esc, "E", E.FIN[e.esc] - .05, {})
	if not a or not b then return end
	local h, r = S.raiz * V(a[1], 0, a[3]), S.raiz * V(b[1], 0, b[3])
	local l = S.raiz:VectorToWorldSpace((a.c and a.c[1] or CF()).LookVector)
	return { h = h, yaw = math.atan2(-l.X, -l.Z), r = r }
end
----------------------------------------------------------------- el modo: el aura de cada uno
local VIVOS = {} M.VIVOS = VIVOS
local function liviano() return (D.Vfx.nivel or 2) < 2 end
local dibujando = false
-- Los demás ven la pelea de verdad en el lugar, desde donde estén parados: mismos cuerpos y efectos, sin tocarles la cámara ni la pantalla.
function M.mira(q, esc, x)
	if estado ~= "listo" or va and not va.miron or not x.ch1 or not q.o then return end
	if hora() > q.t0 + E.FIN[esc] - 1 or (W.CurrentCamera.CFrame.Position - V(q.o[1], q.o[2], q.o[3])).Magnitude > 260 then return end
	x.miron = true
	local ok, e = pcall(arranca, esc, q, x) if not ok then warn("INSTINTO mira " .. tostring(e)) M.termina() end
end
function M.miron() return va and va.miron and va.q.u or nil end
function M.dejaDeMirar() if va and va.miron then M.termina() end end
function M.abre() if estado ~= "listo" or va and not va.miron then return end dibujando = true F.ini() S.cam.CFrame = W.CurrentCamera.CFrame S.cam.ViewportSize = W.CurrentCamera.ViewportSize S.luces[1][2].Brightness = 0
	if va then local i, f = F.ini, F.fin F.ini = nada F.fin = nada pcall(cuadro, va) F.ini = i F.fin = f if hora() > va.t0 + E.FIN[va.esc] - .05 then M.termina() end end
end
function M.cierra() if dibujando then dibujando = false F.fin() end end
function M.dibujando() return dibujando end
local function ficha(u, ch)
	local q = VIVOS[u]
	local cab = ch:FindFirstChild("Head")
	if q and q.p[2] == cab then return q end
	if q then M.olvida(u) end
	if not cab then return end
	q = { m = dobles, p = {}, acc = {}, partes = {} }
	for i, n in C.NOM do local p = ch:FindFirstChild(n) if not p then return end q.p[i] = p end
	for _, a in ch:GetChildren() do local h = a:IsA("Accoutrement") and a:FindFirstChild("Handle") if h then q.acc[#q.acc + 1] = { h, 2 } end end
	VIVOS[u] = q
	return q
end
function M.olvida(u) local q = VIVOS[u] if not q then return end VIVOS[u] = nil Au.contorno(q, nil, nil) if q.cont then for _, c in ipairs(q.cont) do c.q:Destroy() end end if q.casc then for k = 1, 6 do if q.casc[k] then q.casc[k]:Destroy() end end end end
function M.aura(u, pies, mano, rel, fz, dt, propio, ver, base)
	if not dibujando then return end
	local p = if u == yo.UserId then yo else Pl:GetPlayerByUserId(u)
	local ch = p and p.Character if not ch then return end
	if not propio and not VIVOS[u] then local n = 0 for k in VIVOS do if k ~= yo.UserId then n += 1 end end if n >= (if liviano() then 2 else 4) then return end end
	local q = ficha(u, ch) if not q then return end
	q.toco = true
	local cf = {} for i = 1, 6 do cf[i] = q.p[i].CFrame end
	local cam = W.CurrentCamera.CFrame
	local h = ch:FindFirstChild("HumanoidRootPart")
	local d = (cf[1].Position - cam.Position).Magnitude
	local li = liviano()
	local n = if propio then (if base then 26 else 56) else (if d > 70 then 6 elseif base then 12 else 22)
	if li then n = n // 2 end
	E.aura({ cf = cf, o = q }, cam, os.clock() + u % 97, { piso = pies.Y, k = (if base then .66 else .95) * (fz or 1), vel = if h then h.AssemblyLinearVelocity else nil, n = n, orbes = if base then 3 else 7, g = nil })
	if propio and not va then S.luces[1][1].CFrame = CF(cf[1].Position + V(0, 1, 0)) S.luces[1][2].Range = 15 S.luces[1][2].Brightness = (if base then .35 else .8) * (fz or 1) S.luces[1][2].Color = P(120, 176, 255) end
end
function M.barre() for u, q in VIVOS do if q.toco then q.toco = nil else M.olvida(u) end end end
function M.armar(d, b) D = d B = b end
return M
