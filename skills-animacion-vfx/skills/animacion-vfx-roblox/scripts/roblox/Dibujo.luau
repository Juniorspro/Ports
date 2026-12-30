--!optimize 2
-- Dibujo.luau · dibujo inmediato: en cada cuadro se pide lo que hace falta y lo que no se pidió se guarda solo. Nada nace ni muere durante la escena,
-- no queda nada colgado si se corta a la mitad, y toda la escena puede ser una función del segundo: escena(t).
--   Dibujo.iniciar(require(Ids), PlayerGui)      Ids = { nucleo_1 = 123…, llama1_1 = … } (los da scripts/nube/nube.py)
--   Dibujo.ini()  … cartel / plano / cinta / forma / luz / pantalla …  Dibujo.fin()
local D = { brilloMax = 2.2 } -- techo del brillo: con los gráficos al máximo todo lo que se pasa explota en blanco. El color sale del dibujo, no del brillo.
local V, V2, CF, U2 = Vector3.new, Vector2.new, CFrame.new, UDim2.fromScale
local W, LEJOS = Color3.new(1, 1, 1), CF(0, -500, 0)
local IDS, raiz, pant, falta = {}, nil, nil, {}
local function id(n) local x = IDS[n] if not x then if not falta[n] then falta[n] = true warn("Dibujo: falta el recurso «" .. tostring(n) .. "» en Ids") end return "" end return if type(x) == "number" then "rbxassetid://" .. x else x end
function D.iniciar(ids, gui: Instance?)
	IDS = ids or IDS
	if not raiz then raiz = Instance.new("Folder") raiz.Name = "Efectos" raiz.Parent = workspace end
	if gui and not pant then
		pant = Instance.new("ScreenGui") pant.Name = "EfectosPantalla" pant.ResetOnSpawn = false pant.DisplayOrder = 50
		pant.ScreenInsets = Enum.ScreenInsets.None -- con IgnoreGuiInset solo, los costados del celular con recorte quedan afuera
		pant.Parent = gui
	end
	D.raiz = raiz
end
local PO, vivos = {}, 0
local function pide(n, crea) local p = PO[n] if not p then p = { n = 0 } PO[n] = p end p.n += 1 vivos += 1 local o = p[p.n] if not o then o = crea() p[p.n] = o end return o end
function D.ini() for _, p in PO do p.n = 0 end vivos = 0 end
function D.fin() for _, p in PO do for i = p.n + 1, #p do local o = p[i] if o.vivo then o.vivo = false o.apaga(o) end end end D.vivos = vivos end -- D.vivos: cuántas piezas hay este cuadro. Mirarlo SIEMPRE antes de entregar
function D.limpia() D.ini() D.fin() end
local function ancla() local p = Instance.new("Part") p.Name = "a" p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.CFrame = LEJOS p.Parent = raiz return p end
local function viste(i, o, img, r, color, transp)
	if o.img ~= img then o.img = img i.Image = id(img) end
	if r then i.ImageRectOffset = V2(r[1], r[2]) i.ImageRectSize = V2(r[3], r[4]) else i.ImageRectSize = V2(0, 0) i.ImageRectOffset = V2(0, 0) end
	i.ImageColor3 = color or W i.ImageTransparency = transp or 0
end
-- Cartel: siempre mira a la cámara. Sólo para cosas chicas, cortas o de fondo: solo, NO es un efecto. r = { x, y, ancho, alto } en píxeles de la hoja
function D.cartel(img, pos: Vector3, w: number, h: number, r, color: Color3?, transp: number?, giro: number?, brillo: number?)
	local o = pide("c", function() local p = ancla() local g = Instance.new("BillboardGui") g.LightInfluence = 0 g.ClipsDescendants = false g.Adornee = p g.Parent = p local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.Size = U2(1, 1) i.Parent = g return { p = p, g = g, i = i, apaga = function(q) q.g.Enabled = false end } end)
	if not o.vivo then o.vivo = true o.g.Enabled = true end
	o.p.CFrame = CF(pos) o.g.Size = U2(w, h) viste(o.i, o, img, r, color, transp) o.i.Rotation = giro or 0 o.g.Brightness = math.min(brillo or 1, D.brilloMax)
end
-- Plano: dibujo parado en el mundo, con perspectiva y visible de los dos lados. cf mira hacia su -Z.
function D.plano(img, cf: CFrame, w: number, h: number, r, color: Color3?, transp: number?, brillo: number?, unLado: boolean?)
	local o = pide(if unLado then "p1" else "p2", function()
		local p = ancla() local q = { p = p, g = {}, i = {}, apaga = function(s) for _, g in s.g do g.Enabled = false end end }
		for k = 1, if unLado then 1 else 2 do
			local g = Instance.new("SurfaceGui") g.Face = if k == 1 then Enum.NormalId.Front else Enum.NormalId.Back g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(512, 512) g.LightInfluence = 0 g.MaxDistance = 4096 g.Adornee = p g.Parent = p
			local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.Size = U2(1, 1) i.Parent = g q.g[k] = g q.i[k] = i
		end
		return q
	end)
	if not o.vivo then o.vivo = true for _, g in o.g do g.Enabled = true end end
	o.p.Size = V(w, h, .05) o.p.CFrame = cf
	local b = math.min(brillo or 1, D.brilloMax)
	for k, i in o.i do
		local q = r if k == 2 then local e = r or { 0, 0, 1024, 1024 } q = { e[1] + e[3], e[2], -e[3], e[4] } end -- de atrás se ve espejado, como una tela de verdad
		if o.img ~= img then i.Image = id(img) end
		if q then i.ImageRectOffset = V2(q[1], q[2]) i.ImageRectSize = V2(q[3], q[4]) end
		i.ImageColor3 = color or W i.ImageTransparency = transp or 0 o.g[k].Brightness = b
	end
	o.img = img
end
-- Cinta de luz curva de a a b (da, db: tangentes con su fuerza). Se afina en las puntas. Para chispas, corrientes, estelas y filos.
local PUNTAS = {} for k = 0, 20 do local v = k / 20 PUNTAS[k] = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.22, v), NumberSequenceKeypoint.new(.72, v), NumberSequenceKeypoint.new(1, 1) }) end
local function eje(p, d) local x = if d.Magnitude > 1e-4 then d.Unit else Vector3.xAxis local r = if math.abs(x.Y) > .98 then Vector3.xAxis else Vector3.yAxis local z = x:Cross(r).Unit return CFrame.fromMatrix(p, x, z:Cross(x), z) end
function D.cinta(a: Vector3, da: Vector3, b: Vector3, db: Vector3, w0: number, w1: number, color: Color3?, transp: number?, suma: number?)
	local o = pide("b", function()
		local p = ancla() local u, v = Instance.new("Attachment"), Instance.new("Attachment") u.Parent = p v.Parent = p
		local h = Instance.new("Beam") h.Attachment0 = u h.Attachment1 = v h.FaceCamera = true h.Segments = 14 h.LightInfluence = 0 h.TextureMode = Enum.TextureMode.Stretch h.TextureLength = 1 h.TextureSpeed = 0 if IDS.cinta then h.Texture = id("cinta") end h.Parent = p
		return { p = p, u = u, v = v, h = h, apaga = function(q) q.h.Enabled = false end }
	end)
	if not o.vivo then o.vivo = true o.h.Enabled = true end
	o.p.CFrame = CF(a) o.u.CFrame = o.p.CFrame:ToObjectSpace(eje(a, da)) o.v.CFrame = o.p.CFrame:ToObjectSpace(eje(b, db))
	local h = o.h h.CurveSize0 = da.Magnitude h.CurveSize1 = db.Magnitude h.Width0 = w0 h.Width1 = w1
	local k = math.clamp(math.floor((transp or 0) * 20 + .5), 0, 20) if o.k ~= k then o.k = k h.Transparency = PUNTAS[k] end
	if o.c ~= color then o.c = color h.Color = ColorSequence.new(color or W) end h.LightEmission = suma or .7
end
-- Forma maciza: "bloque", "cilindro", "bola" o el nombre de una malla guardada en ReplicatedStorage.Mallas
function D.forma(n: string, cf: CFrame, tam: Vector3, color: Color3?, transp: number?, mat: Enum.Material?)
	local o = pide("f" .. n, function()
		local p if n == "bloque" or n == "cilindro" or n == "bola" then p = Instance.new("Part") p.Shape = if n == "bloque" then Enum.PartType.Block elseif n == "cilindro" then Enum.PartType.Cylinder else Enum.PartType.Ball p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth
		else p = game:GetService("ReplicatedStorage").Mallas:WaitForChild(n):Clone() end
		p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.CFrame = LEJOS p.Parent = raiz
		return { p = p, apaga = function(q) q.p.CFrame = LEJOS end }
	end)
	o.vivo = true local p = o.p p.Size = tam p.CFrame = cf p.Color = color or W p.Transparency = transp or 0 p.Material = mat or Enum.Material.SmoothPlastic
end
-- Luz corta. Va DETRÁS de los cuerpos y baja: a menos de 5 studs quema la piel
function D.luz(pos: Vector3, color: Color3, fuerza: number, alcance: number)
	local o = pide("l", function() local p = ancla() local l = Instance.new("PointLight") l.Shadows = false l.Parent = p return { p = p, l = l, apaga = function(q) q.l.Enabled = false end } end)
	if not o.vivo then o.vivo = true o.l.Enabled = true end o.p.CFrame = CF(pos) o.l.Color = color o.l.Brightness = fuerza o.l.Range = alcance
end
-- Capa de pantalla completa. img = "" → color liso. rot: agranda sola la placa para que girada siga tapando
function D.pantalla(img, z: number, color: Color3?, transp: number?, rot: number?)
	if not pant then return end
	local o = pide("s", function() local i = Instance.new("ImageLabel") i.BorderSizePixel = 0 i.AnchorPoint = V2(.5, .5) i.Position = U2(.5, .5) i.ScaleType = Enum.ScaleType.Crop i.Parent = pant return { i = i, apaga = function(q) q.i.Visible = false end } end)
	local i = o.i if not o.vivo then o.vivo = true i.Visible = true end
	local s = pant.AbsoluteSize local a = math.rad(rot or 0) local c, n = math.abs(math.cos(a)), math.abs(math.sin(a))
	i.Size = UDim2.fromOffset(s.X * c + s.Y * n + 2, s.X * n + s.Y * c + 2) i.Rotation = rot or 0 i.ZIndex = z
	if img == "" then i.Image = "" o.img = "" i.BackgroundTransparency = transp or 0 i.BackgroundColor3 = color or W else i.BackgroundTransparency = 1 viste(i, o, img, nil, color, transp) end
end
return D
