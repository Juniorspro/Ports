--!optimize 2
-- Dibujo inmediato: en cada cuadro se pide lo que hace falta y lo que no se pidió se guarda. Nada nace ni muere durante la escena.
local M = {}
local V, V2, CF, U2 = Vector3.new, Vector2.new, CFrame.new, UDim2.fromScale
local W = Color3.new(1, 1, 1)
local LEJOS = CF(0, -500, 0)
local IDS = require(script.Parent:WaitForChild("Ids"))
local function id(n) return "rbxassetid://" .. IDS[n] end
M.id = id
local raiz, pant, mallas
local PO = {} -- pozos: nombre -> {n=usados, [i]=objeto}
local function pozo(n) local p = PO[n] if not p then p = { n = 0 } PO[n] = p end return p end
function M.iniciar(gui)
	raiz = Instance.new("Folder") raiz.Name = "Efectos" raiz.Parent = workspace
	pant = gui
	mallas = game:GetService("ReplicatedStorage"):WaitForChild("Mallas")
	M.raiz = raiz
end
function M.ini() for _, p in PO do p.n = 0 end end
function M.fin()
	for _, p in PO do
		for i = p.n + 1, #p do local o = p[i] if o.vivo then o.vivo = false o.apaga(o) end end
	end
end
function M.nada() M.ini() M.fin() end
local function pide(nombre, crea)
	local p = pozo(nombre)
	p.n += 1
	local o = p[p.n]
	if not o then o = crea() p[p.n] = o end
	return o
end
local function ancla()
	local p = Instance.new("Part")
	p.Name = "a" p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = raiz
	return p
end
-- Cartel: dibujo 2D que siempre mira a la cámara. r = {x, y, w, h} recorte en píxeles.
function M.cartel(img, pos, w, h, r, color, transp, rot, brillo)
	local o = pide("c", function()
		local p = ancla()
		local g = Instance.new("BillboardGui") g.LightInfluence = 0 g.ClipsDescendants = false g.Adornee = p g.Parent = p
		local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.Size = U2(1, 1) i.Parent = g
		return { p = p, g = g, i = i, apaga = function(q) q.g.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.g.Enabled = true end
	o.p.CFrame = CF(pos)
	if w < 0 then w = -w r = { r[1] + r[3], r[2], -r[3], r[4] } end -- espejado
	o.g.Size = U2(w, h)
	if o.img ~= img then o.img = img o.i.Image = id(img) end
	if r then o.i.ImageRectOffset = V2(r[1], r[2]) o.i.ImageRectSize = V2(r[3], r[4]) else o.i.ImageRectSize = V2(0, 0) end
	o.i.ImageColor3 = color or W o.i.ImageTransparency = transp or 0 o.i.Rotation = rot or 0
	local b = brillo or 1
	if o.b ~= b then o.b = b o.g.Brightness = b end
	return o
end
-- Telón en el mundo: una tela de fuego que sube sin parar, recortada en un rectángulo que mira a la cámara.
local function tela(f, img) -- dos copias apiladas que se corren
	local a = {}
	for k = 1, 2 do local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.ScaleType = Enum.ScaleType.Tile i.Image = id(img) i.BorderSizePixel = 0 i.Parent = f a[k] = i end
	return a
end
function M.telon(img, pos, w, h, tx, ty, sube, color, transp, brillo)
	local o = pide("t" .. img, function()
		local p = ancla()
		local g = Instance.new("BillboardGui") g.LightInfluence = 0 g.ClipsDescendants = true g.Adornee = p g.Parent = p
		return { p = p, g = g, t = tela(g, img), apaga = function(q) q.g.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.g.Enabled = true end
	o.p.CFrame = CF(pos) o.g.Size = U2(w, h) o.g.Brightness = brillo or 1
	local s = sube % ty
	local i = o.t[1]
	i.TileSize = U2(tx, ty / (1 + ty)) i.Size = U2(1, 1 + ty) i.Position = U2(0, -s) i.ImageColor3 = color or W i.ImageTransparency = transp or 0
	o.t[2].Visible = false
end
-- Pantalla completa
function M.pantalla(img, z, color, transp, o2)
	local o = pide("p", function()
		local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.Parent = pant
		return { i = i, apaga = function(q) q.i.Visible = false end }
	end)
	local i = o.i
	if not o.vivo then o.vivo = true i.Visible = true end
	o2 = o2 or {}
	if o.img ~= img then o.img = img i.Image = if img == "" then "" else id(img) end
	i.BackgroundTransparency = if img == "" then transp or 0 else 1
	i.BackgroundColor3 = color or W i.ImageColor3 = color or W i.ImageTransparency = transp or 0 i.ZIndex = z
	i.ScaleType = if o2.tx then Enum.ScaleType.Tile elseif o2.r then Enum.ScaleType.Stretch else Enum.ScaleType.Crop
	if o2.tx then
		local s = (o2.sube or 0) % o2.ty
		i.AnchorPoint = V2(0, 0) i.Rotation = 0 i.TileSize = U2(o2.tx, o2.ty / (1 + o2.ty)) i.Size = U2(1, 1 + o2.ty) i.Position = U2(0, -s)
	else
		i.AnchorPoint = V2(.5, .5) i.Rotation = o2.rot or 0
		i.Size = o2.tam or U2(o2.w or 1, o2.h or 1) i.Position = U2(o2.x or .5, o2.y or .5)
	end
	if o2.r then i.ImageRectOffset = V2(o2.r[1], o2.r[2]) i.ImageRectSize = V2(o2.r[3], o2.r[4]) else i.ImageRectSize = V2(0, 0) i.ImageRectOffset = V2(0, 0) end
	return i
end
-- Mallas propias (piedras, ondas) y formas simples
function M.malla(n, cf, tam, color, transp, mat)
	local o = pide("m" .. n, function()
		local p
		if n == "bloque" or n == "cilindro" or n == "bola" then
			p = Instance.new("Part") p.Shape = if n == "bloque" then Enum.PartType.Block elseif n == "cilindro" then Enum.PartType.Cylinder else Enum.PartType.Ball
			p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth
		else p = mallas:WaitForChild(n):Clone() end
		p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = raiz
		return { p = p, apaga = function(q) q.p.CFrame = LEJOS end }
	end)
	o.vivo = true
	local p = o.p
	p.Size = tam p.CFrame = cf p.Color = color or W p.Transparency = transp or 0 p.Material = mat or Enum.Material.SmoothPlastic
	return p
end
-- Dibujo acostado en el piso (halos, anillos, espiral)
function M.piso(img, cf, w, color, transp)
	local o = pide("d", function()
		local p = Instance.new("Part") p.Name = "piso" p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = raiz
		local d = Instance.new("Decal") d.Face = Enum.NormalId.Front d.Parent = p
		return { p = p, d = d, apaga = function(q) q.p.CFrame = LEJOS end }
	end)
	o.vivo = true
	o.p.Size = V(w, w, .05) o.p.CFrame = cf * CFrame.Angles(math.pi / 2, 0, 0) -- de frente se sabe siempre dónde queda el arriba del dibujo
	if o.img ~= img then o.img = img o.d.Texture = id(img) end
	o.d.Color3 = color or W o.d.Transparency = transp or 0
	return o
end
-- Lámina: dibujo sobre un plano del mundo (tiene perspectiva). Mira hacia el -Z de cf.
function M.lamina(img, cf, w, h, color, transp, brillo)
	local o = pide("l", function()
		local p = ancla()
		local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(512, 512) g.Face = Enum.NormalId.Front g.LightInfluence = 0 g.MaxDistance = 4096 g.Adornee = p g.Parent = p
		local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.Size = U2(1, 1) i.Parent = g
		return { p = p, g = g, i = i, apaga = function(q) q.g.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.g.Enabled = true end
	o.p.Size = V(w, h, .05) o.p.CFrame = cf
	if o.img ~= img then o.img = img o.i.Image = id(img) end
	o.i.ImageColor3 = color or W o.i.ImageTransparency = transp or 0
	local b = brillo or 1
	if o.b ~= b then o.b = b o.g.Brightness = b end
	return o
end
-- Cinta de luz: curva de a a b; da y db son las tangentes (con su fuerza). Se afina y se apaga en las puntas.
local PUNTAS = {}
for k = 0, 20 do local v = k / 20 PUNTAS[k] = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.22, v), NumberSequenceKeypoint.new(.72, v), NumberSequenceKeypoint.new(1, 1) }) end
local function eje(p, d) local x = d.Unit local r = if math.abs(x.Y) > .98 then Vector3.xAxis else Vector3.yAxis local z = x:Cross(r).Unit return CFrame.fromMatrix(p, x, z:Cross(x), z) end
function M.cinta(a, da, b, db, w0, w1, color, transp, luz)
	local o = pide("b", function()
		local p = ancla()
		local u, v = Instance.new("Attachment"), Instance.new("Attachment") u.Parent = p v.Parent = p
		local h = Instance.new("Beam") h.Attachment0 = u h.Attachment1 = v h.FaceCamera = true h.Segments = 18 h.LightInfluence = 0 h.LightEmission = .85 h.Texture = id("cintal") h.TextureMode = Enum.TextureMode.Stretch h.TextureLength = 1 h.TextureSpeed = 0 h.Parent = p
		return { p = p, u = u, v = v, h = h, apaga = function(q) q.h.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.h.Enabled = true end
	o.p.CFrame = CF(a) -- cerca de lo que se ve
	o.u.CFrame = o.p.CFrame:ToObjectSpace(eje(a, da)) o.v.CFrame = o.p.CFrame:ToObjectSpace(eje(b, db))
	local h = o.h
	h.CurveSize0 = da.Magnitude h.CurveSize1 = db.Magnitude h.Width0 = w0 h.Width1 = w1
	local k = math.clamp(math.floor((transp or 0) * 20 + .5), 0, 20)
	if o.k ~= k then o.k = k h.Transparency = PUNTAS[k] end
	local le = if luz == 0 then 0 else .85 if o.le ~= le then o.le = le h.LightEmission = le end
	if o.c ~= color then o.c = color h.Color = ColorSequence.new(color or W) end
	h.Brightness = luz or 2
end
-- Velo: luz que abraza una pieza del cuerpo, con hebras que suben siempre al mismo ritmo.
local VELO = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.30, .25), NumberSequenceKeypoint.new(.46, 0), NumberSequenceKeypoint.new(.70, 0), NumberSequenceKeypoint.new(1, 1) })
function M.velo(pos, w, h, sube, color, transp, brillo, img)
	img = img or "velo"
	local o = pide("v" .. img, function()
		local p = ancla()
		local g = Instance.new("BillboardGui") g.LightInfluence = 0 g.ClipsDescendants = false g.Adornee = p g.Parent = p
		local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.Size = U2(1, 1) i.Image = id(img) i.ImageRectSize = V2(512, 512) i.Parent = g
		local d = Instance.new("UIGradient") d.Rotation = 90 d.Transparency = VELO d.Parent = i
		return { p = p, g = g, i = i, apaga = function(q) q.g.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.g.Enabled = true end
	o.p.CFrame = CF(pos) o.g.Size = U2(w, h)
	o.i.ImageRectOffset = V2(0, sube % 1 * 512) o.i.ImageColor3 = color or W o.i.ImageTransparency = transp or 0
	local b = brillo or 1
	if o.b ~= b then o.b = b o.g.Brightness = b end
end
-- Haz de luz de a a b (parte fina de neón, siempre barata)
function M.haz(a, b, ancho, color, transp)
	local d = b - a
	local L = d.Magnitude
	if L < .05 then return end
	return M.malla("bloque", CFrame.lookAt((a + b) / 2, b, if math.abs(d.Unit.Y) > .99 then Vector3.xAxis else Vector3.yAxis), V(ancho, ancho, L), color, transp, Enum.Material.Neon)
end
-- Plano: un cuadro de la hoja parado en el mundo, con su reverso (de atrás se ve el mismo dibujo, no espejado). La derecha del dibujo es +X y el arriba es +Y.
function M.plano(img, cf, w, h, r, color, transp, brillo)
	local o = pide("q", function()
		local p = ancla() local G, I = {}, {}
		for k = 1, 2 do
			local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(512, 512) g.Face = if k == 1 then Enum.NormalId.Back else Enum.NormalId.Front g.LightInfluence = 0 g.MaxDistance = 4096 g.Adornee = p g.Parent = p
			local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.Size = U2(1, 1) i.Parent = g
			G[k] = g I[k] = i
		end
		return { p = p, G = G, I = I, apaga = function(q) q.G[1].Enabled = false q.G[2].Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.G[1].Enabled = true o.G[2].Enabled = true end
	o.p.Size = V(w, h, .05) o.p.CFrame = cf
	for k, i in o.I do
		if o.img ~= img then i.Image = id(img) end
		if k == 1 then i.ImageRectOffset = V2(r[1], r[2]) i.ImageRectSize = V2(r[3], r[4]) else i.ImageRectOffset = V2(r[1] + r[3], r[2]) i.ImageRectSize = V2(-r[3], r[4]) end
		i.ImageColor3 = color or W i.ImageTransparency = transp or 0
	end
	o.img = img
	local b = brillo or 1 if o.b ~= b then o.b = b o.G[1].Brightness = b o.G[2].Brightness = b end
end
-- un fogonazo que ilumina los cuerpos de verdad
function M.fogonazo(pos, color, fuerza, alcance)
	local o = pide("f", function() local p = ancla() local l = Instance.new("PointLight") l.Shadows = false l.Parent = p return { p = p, l = l, apaga = function(q) q.l.Enabled = false end } end)
	if not o.vivo then o.vivo = true o.l.Enabled = true end
	o.p.CFrame = CF(pos) o.l.Color = color o.l.Brightness = fuerza o.l.Range = alcance
end
return M
