--!optimize 2
-- La gente dibujada: cuerpos R6 redondeados con ropa pintada a mano, pelo, hombreras, caras que cambian y telas que se mueven.
local M = {}
local C = require(script.Parent:WaitForChild("Cuerpos"))
local IDS = require(script.Parent:WaitForChild("Ids"))
local V, CF, A = Vector3.new, CFrame.new, CFrame.Angles
local sin, cos, rad = math.sin, math.cos, math.rad
local mallas = game:GetService("ReplicatedStorage"):WaitForChild("Mallas")
local function id(n) return "rbxassetid://" .. IDS[n] end
local QUE = {
	heroe = { pelo = 0, piel = { 246, 206, 170 }, faja = "capa_buf" },
	rival = { pelo = 7, piel = { 206, 196, 226 }, hombro = 1, capa = "capa_rival" },
	n0 = { piel = { 150, 120, 186 } },
	n1 = { pelo = 1, piel = { 178, 122, 84 }, bufanda = "capa_buf" },
	n2 = { pelo = 2, piel = { 240, 196, 166 }, faja = "capa_n6" },
	n3 = { pelo = 3, piel = { 206, 152, 112 }, capa = "capa_n3" },
	n4 = { pelo = 4, piel = { 250, 214, 184 } },
	n5 = { pelo = 5, piel = { 226, 176, 134 }, faja = "capa_buf" },
	n6 = { pelo = 6, piel = { 120, 80, 60 }, capa = "capa_n6" },
}
local CU = { { "hd_torso", V(2, 2, 1), "t" }, { "hd_cabeza", V(1.2, 1.2, 1.2), "c" }, { "hd_brazoD", V(1, 2, 1), "m" }, { "hd_brazoI", V(1, 2, 1), "m" }, { "hd_piernaD", V(1, 2, 1), "m" }, { "hd_piernaI", V(1, 2, 1), "m" } }
local function pieza(malla, tam, img, padre, nombre)
	local p = mallas:WaitForChild(malla):Clone()
	p.Name = nombre or malla p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false
	if tam then p.Size = tam end
	p.TextureID = if img then id(img) else "" p.Material = Enum.Material.SmoothPlastic p.CastShadow = true p.Parent = padre
	return p
end
M.pieza = pieza
function M.hace(quien, padre, nombre)
	local q = QUE[quien]
	local m = Instance.new("Model") m.Name = nombre or quien
	local o = { m = m, p = {}, acc = {}, partes = {}, base = {}, cf = {}, hd = quien, mec = CF(), telas_ = {} }
	local function suma(p) o.partes[#o.partes + 1] = p o.base[#o.base + 1] = { p.Color, p.Material, p.Transparency } return p end
	for k, c in CU do
		local p = suma(pieza(c[1], c[2], "hd_" .. c[3] .. "_" .. quien, m, C.NOM[k])) p.Color = Color3.fromRGB(q.piel[1], q.piel[2], q.piel[3])
		o.base[#o.base][1] = p.Color o.p[k] = p
	end
	if q.pelo then local n = "pelo" .. q.pelo local z = mallas:WaitForChild(n) o.acc[1] = { suma(pieza(n, z.Size, "pelos", m)), 2, CF(z:GetAttribute("centro")), true } end
	if q.hombro then for s = -1, 1, 2 do local z = mallas:WaitForChild("hombrera") local c = z:GetAttribute("centro") local g = if s == 1 then CF() else A(0, math.pi, 0)
		o.acc[#o.acc + 1] = { suma(pieza("hombrera", z.Size, "hombro", m)), if s == 1 then 3 else 4, CF(s * .06, .82, 0) * g * CF(c) } end end
	local function tela(img, k, rel, ancho, largo, caida)
		local T = { k = k, rel = rel, w = ancho, l = largo / 6, p = {}, caida = caida or 1, s = #o.telas_ * 1.7 }
		for i = 1, 6 do T.p[i] = suma(pieza("tela" .. i, V(ancho, largo / 6 * 1.06, math.min(.24, ancho * .13)), img, m)) end
		o.telas_[#o.telas_ + 1] = T
	end
	if q.capa then tela(q.capa, 1, CF(0, .94, .60), 2.05, 3.9) end
	if q.faja then tela(q.faja, 1, CF(.42, -.72, -.55), .34, 1.35, .6) tela(q.faja, 1, CF(.60, -.74, -.53), .30, 1.05, .6) end
	if q.bufanda then tela(q.bufanda, 1, CF(.30, .98, .56), .56, 2.5, .5) tela(q.bufanda, 1, CF(-.22, .96, .56), .50, 2.0, .5) end
	m.Parent = padre
	C.mover(o, nil)
	return o
end
-- telas: cada tramo cuelga del anterior; el viento las empuja y la onda baja por la tela. vel = velocidad del cuerpo
local AB = V(0, -1, 0)
function M.telas(o, cfs, t, viento, vel)
	for _, T in o.telas_ do
		local c = cfs[T.k] * T.rel
		local atras = -c.LookVector * (if T.rel.Z > 0 then 1 else -1)
		local lado, p = c.RightVector, c.Position
		local fu = viento.Magnitude
		for i = 1, 6 do
			local q = i / 6
			local on = sin(t * (5.5 + fu * .35) - i * .95 + T.s) * (.10 + .05 * fu) * q + sin(t * 8.7 - i * 1.6 + T.s * 2) * .05 * fu * q
			local d = AB * T.caida + atras * (.16 + on) + viento * (.10 + .16 * q) - vel * (.018 + .05 * q) + lado * sin(t * 4.1 - i * .7 + T.s) * .05 * (1 + fu) * q
			local f = d:Dot(atras) if f < .06 then d += atras * (.06 - f) end
			d = d.Unit
			local up = -d
			local r = (lado - up * lado:Dot(up)).Unit
			T.p[i].CFrame = CFrame.fromMatrix(p + d * T.l * .5, r, up)
			p += d * T.l
		end
	end
end
-- caras: la placa va delante de la cabeza y cambia de dibujo
local CELDA = { serio = { 0, 0 }, choque = { 512, 0 }, fuerza = { 0, 512 }, cerrado = { 512, 512 } }
function M.cara(o, ex, brillo, color)
	local quien = o.hd or "heroe"
	if not o.placa then
		if not ex then return end
		local p = Instance.new("Part")
		p.Name = "Cara" p.Size = V(1.2, 1.2, .02) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.CastShadow = false p.Parent = o.m
		local g = Instance.new("SurfaceGui")
		g.Face = Enum.NormalId.Front g.CanvasSize = Vector2.new(1024, 1024) g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.LightInfluence = .4 g.Adornee = p g.Parent = p
		if not o.hd and not o.cara then -- cabeza con cara propia: un parche del color de la piel la tapa
			local f = Instance.new("Frame") f.Size = UDim2.fromScale(.9, .66) f.Position = UDim2.fromScale(.05, .28) f.BorderSizePixel = 0 f.BackgroundColor3 = o.p[2].Color f.Parent = g
			local c = Instance.new("UICorner") c.CornerRadius = UDim.new(.3, 0) c.Parent = f
		end
		o.lams = {}
		local todas = if quien == "heroe" then { "serio", "fuerza", "cerrado", "baja" } elseif quien == "rival" then { "serio", "fuerza", "choque", "cerrado" } elseif quien == "n0" then { "cerrado", "baja", "quieto", "choque" } else { "serio", "choque", "fuerza", "cerrado" }
		for _, e in todas do -- todas quedan cargadas: cambiar de cara no parpadea
			local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.Size = UDim2.fromScale(1, 1) i.Visible = false
			if quien == "heroe" or quien == "rival" or quien == "n0" then i.Image = id("cara_" .. quien .. "_" .. e) else i.Image = id("cara_" .. quien) i.ImageRectSize = Vector2.new(512, 512) i.ImageRectOffset = Vector2.new(CELDA[e][1], CELDA[e][2]) end
			i.Parent = g o.lams[e] = i
		end
		o.placa = p o.gui = g
		o.acc[#o.acc + 1] = { p, 2, CF(0, 0, -.626) }
	end
	if o.ojos ~= ex then
		o.ojos = ex
		o.gui.Enabled = ex ~= nil
		for e, i in o.lams do i.Visible = e == ex end
		if o.cara then o.cara.Transparency = if ex then 1 else 0 end
	end
	if ex and color and o.colc ~= color then o.colc = color for _, i in o.lams do i.ImageColor3 = color end end
	if ex then local b = brillo or 1 if o.brc ~= b then o.brc = b o.gui.LightInfluence = if b > 1 then .1 else .45 o.gui.Brightness = b end end
end
-- cáscara de luz: borde brillante pegado al cuerpo, pieza por pieza
local LU = { "luz_torso", "luz_cabeza", "luz_miembro", "luz_miembro", "luz_miembro", "luz_miembro" }
function M.borde(o, color, transp, g)
	if not o.casc then
		if transp == nil then return end
		o.casc = {}
		for k, n in LU do local p = mallas:WaitForChild(n):Clone() p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.TextureID = "" p.Material = Enum.Material.Neon p.Parent = o.m o.casc[k] = p end
	end
	if transp == nil then if o.casc.on then o.casc.on = false for k = 1, 6 do o.casc[k].CFrame = CF(0, -400, 0) end end return end
	o.casc.on = true
	for k = 1, 6 do local p = o.casc[k] p.Size = o.p[k].Size + V(g, g, g) * 2 p.Color = color p.Transparency = transp p.CFrame = o.p[k].CFrame end
end
return M
