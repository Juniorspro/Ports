--!optimize 2
--[[ INSTINTO · R6 · v1
  G o el botón DESPERTAR: la cinemática entera (55 s). Después el aura queda prendida siempre.
  T o el botón ULTI: una de las dos peleas finales, al azar (37 s o 27 s). Mata al rival y el héroe se mira las manos.
  K o SALTAR: corta la escena.
  Audio: pegá los ID de tus audios en los atributos «AudioDespertar», «AudioUlti», «AudioUltiB» y «AudioAura» de este script. Sin ID suena con la biblioteca de Roblox.
]]
local RS, UIS, Pl = game:GetService("RunService"), game:GetService("UserInputService"), game:GetService("Players")
local yo = Pl.LocalPlayer
local pg = yo:WaitForChild("PlayerGui")
local C, F, E, Son = require(script:WaitForChild("Cuerpos")), require(script:WaitForChild("Fx")), require(script:WaitForChild("Escenas")), require(script:WaitForChild("Sonidos"))
local S = E.S
local Au = require(script:WaitForChild("Aura"))
local V, V2, CF, U2, P = Vector3.new, Vector2.new, CFrame.new, UDim2.fromScale, Color3.fromRGB
local Li = game:GetService("Lighting")
local function nuevo(c, q, padre) local o = Instance.new(c) for k, v in q do o[k] = v end o.Parent = padre return o end

------------------------------------------------------------ pantalla
local gui = nuevo("ScreenGui", { Name = "Instinto", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 5, ZIndexBehavior = Enum.ZIndexBehavior.Global }, pg)
local lienzo = nuevo("Frame", { Name = "Lienzo", Size = U2(1, 1), BackgroundTransparency = 1, ClipsDescendants = true }, gui)
local franja = {}
for k = 0, 1 do franja[k + 1] = nuevo("Frame", { Name = "Franja", BackgroundColor3 = P(4, 4, 10), BorderSizePixel = 0, ZIndex = 40, AnchorPoint = V2(0, k), Position = U2(0, k), Size = U2(1, 0) }, gui) end
local SUAVE = Font.new("rbxasset://fonts/families/Montserrat.json", Enum.FontWeight.Bold)
-- en el celular suben para no pisar el botón de saltar de Roblox
local TOCA = UIS.TouchEnabled
local ABAJO = if TOCA then (if workspace.CurrentCamera.ViewportSize.Y <= 500 then -112 else -236) else -26
local TAM = if TOCA then 78 else 92
-- botón redondo suave: degradado, brillo que gira alrededor y texto chico
local function boton(nombre, x, tam, c1, c2, fn)
	local b = nuevo("ImageButton", { Name = nombre, AnchorPoint = V2(1, 1), Position = UDim2.new(1, x, 1, ABAJO), Size = UDim2.fromOffset(tam, tam), BackgroundColor3 = P(255, 255, 255), AutoButtonColor = false, BorderSizePixel = 0, ZIndex = 30 }, gui)
	nuevo("UICorner", { CornerRadius = UDim.new(1, 0) }, b)
	nuevo("UIGradient", { Color = ColorSequence.new(c1, c2), Rotation = 60 }, b)
	local s = nuevo("UIStroke", { Thickness = 2, Color = P(255, 255, 255), Transparency = .1 }, b)
	local g = nuevo("UIGradient", { Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(.45, 1), NumberSequenceKeypoint.new(1, 1) }) }, s)
	local t = nuevo("TextLabel", { BackgroundTransparency = 1, Size = U2(1, 1), Text = nombre, FontFace = SUAVE, TextSize = tam * .155, TextColor3 = P(255, 255, 255), ZIndex = 31 }, b)
	local e = nuevo("UIScale", {}, b)
	b.InputBegan:Connect(function(i) if i.UserInputType == Enum.UserInputType.Touch or i.UserInputType == Enum.UserInputType.MouseButton1 then e.Scale = .92 end end)
	b.InputEnded:Connect(function() e.Scale = 1 end)
	b.Activated:Connect(fn)
	return { b = b, g = g, t = t, e = e }
end
local lanza, corta
local bD = boton("DESPERTAR", -24, TAM, P(70, 96, 255), P(150, 90, 255), function() lanza("despertar") end)
local bU = boton("ULTI", -24, TAM, P(120, 220, 255), P(96, 110, 255), function() lanza("ulti") end)
local bS = nuevo("TextButton", { Name = "Saltar", AnchorPoint = V2(1, 0), Position = UDim2.new(1, -22, 0, 18), Size = UDim2.fromOffset(92, 30), BackgroundColor3 = P(20, 22, 44), BackgroundTransparency = .45, BorderSizePixel = 0, Text = "SALTAR", FontFace = SUAVE, TextSize = 13, TextColor3 = P(226, 234, 255), ZIndex = 50, Visible = false }, gui)
nuevo("UICorner", { CornerRadius = UDim.new(1, 0) }, bS)
local aviso = nuevo("TextLabel", { Name = "Aviso", AnchorPoint = V2(.5, 1), Position = UDim2.new(.5, 0, 1, -30), Size = UDim2.fromOffset(420, 26), BackgroundTransparency = 1, Text = "Cargando el instinto…", FontFace = SUAVE, TextSize = 15, TextColor3 = P(214, 226, 255), TextStrokeTransparency = .8, ZIndex = 30 }, gui)
bD.b.Visible = false bU.b.Visible = false

------------------------------------------------------------ mundo
F.iniciar(lienzo)
S.cam = workspace.CurrentCamera
S.raiz = CF(0, 0, 0)
local mundo = workspace:WaitForChild("Canon")
S.canon = { mundo:WaitForChild("suelo1"), mundo:WaitForChild("suelo2"), mundo:WaitForChild("suelo3"), mundo:WaitForChild("muro1"), mundo:WaitForChild("muro2"), mundo:WaitForChild("fondo"), mundo:WaitForChild("agujas") }
do -- las agujas y peñascos son varias piezas
	local l = {} for i = 1, 6 do l[i] = S.canon[i] end
	for _, p in S.canon[7]:GetChildren() do l[#l + 1] = p end
	S.canon = l
end
S.cielo = {}
local cielo = workspace:WaitForChild("Cielo")
for i = 1, 4 do S.cielo[i] = cielo:WaitForChild("domo" .. i) end
S.burbuja = cielo:WaitForChild("burbuja")
S.crater = mundo:WaitForChild("crater")
S.mCrater = game:GetService("ReplicatedStorage"):WaitForChild("Mallas"):WaitForChild("crater")
S.cc = nuevo("ColorCorrectionEffect", {}, Li)
S.bloom = nuevo("BloomEffect", { Intensity = .5, Size = 26, Threshold = 1.2 }, Li)
S.luces = {}
for i = 1, 3 do
	local p = nuevo("Part", { Name = "Luz", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, Transparency = 1, Size = V(.2, .2, .2), CFrame = CF(0, -200, 0) }, F.raiz)
	S.luces[i] = { p, nuevo("PointLight", { Range = 1, Brightness = 0, Shadows = false }, p) }
end
E.ambiente("canon")
local dobles = nuevo("Folder", { Name = "Dobles" }, workspace)

------------------------------------------------------------ el rival y los civiles
local G = require(script:WaitForChild("Gente"))
local rival = {}
local function pose(o, t, guardia) -- espera del rival fuera de la escena
	local r = math.sin(t * 2.1)
	return C.fk({ 0, 3 - .04 + .02 * r, 0, 0, 5 + r, 0, 0, 2, 0, 20 + 2 * r, 16, 0, 0, -8 - 2 * r, 18, 0, 0, 12, 11, 0, 0, -12, 11, 0, 0 }, rival.cf, o.cf)
end
for i = 0, 6 do S.act["N" .. i] = G.hace("n" .. i, dobles, "N" .. i) G.cara(S.act["N" .. i], if i == 0 then "cerrado" else "serio") end
S.act.E = G.hace("rival", dobles, "Rival") G.cara(S.act.E, "serio") S.act.E.listo = true

------------------------------------------------------------ mi doble
local mio
local function preparar()
	local ch = yo.Character
	if not ch or not ch:FindFirstChild("Torso") or mio == ch then return S.act.P ~= nil and mio == ch end
	if S.act.P then S.act.P.m:Destroy() S.act.P = nil for _, g in S.fant do g.m:Destroy() end S.fant = {} end
	-- siempre la skin del jugador, tal cual: su pelo, su cara y su ropa. No se le dibuja nada encima
	local function copia(n) return C.doble(ch, dobles, n) end
	local o = copia("Doble")
	if not o then return false end
	S.act.P = o
	for i = 1, 3 do S.fant[i] = copia("Fantasma" .. i) end
	mio = ch
	return true
end

------------------------------------------------------------ escena
local esc, t0, despierto, vivo, vuelve, muerte = nil, 0, false, true, 0, "ulti"
local cargado = false
local function verMio(si)
	local ch = yo.Character
	if not ch then return end
	for _, d in ch:GetDescendants() do if d:IsA("BasePart") or d:IsA("Decal") then d.LocalTransparencyModifier = if si then 0 else 1 end end
	local h = ch:FindFirstChild("HumanoidRootPart") if h then h.Anchored = not si end
end
local function ahora() return if script:GetAttribute("Ensayo") then script:GetAttribute("Ensayo") else os.clock() - t0 end
-- dos ultis: sale una u otra al azar, sin repetir hasta que salieron las dos
local bolsa, ultima = {}, nil
local function sorteo()
	if #bolsa == 0 then bolsa = if math.random() < .5 then { "ulti", "ulti2" } else { "ulti2", "ulti" } if bolsa[2] == ultima then bolsa[1], bolsa[2] = bolsa[2], bolsa[1] end end
	ultima = table.remove(bolsa)
	return ultima
end
function lanza(n)
	if esc or not cargado or (n ~= "despertar" and not (despierto and vivo)) or not preparar() then return end
	if n == "ulti" then n = script:GetAttribute("Fija") or sorteo() end
	if n ~= "despertar" then
		local ch = yo.Character local r = ch and ch:FindFirstChild("HumanoidRootPart")
		if not r or (r.Position - rival.cf.Position).Magnitude > 60 then return end
	end
	C.transp(S.act.P, 0)
	esc = n t0 = os.clock()
	verMio(false) bS.Visible = true bD.b.Visible = false bU.b.Visible = false aviso.Visible = false
	pcall(function() game:GetService("StarterGui"):SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
	Son.escena(n)
end
function corta()
	if not esc then return end
	local n = esc esc = nil
	Son.calla()
	E.termina()
	verMio(true) bS.Visible = false
	local ch = yo.Character local r = ch and ch:FindFirstChild("HumanoidRootPart")
	if n == "despertar" then despierto = true if r then r.CFrame = CF(0, 3.05, 0) end
	else
		vivo = false vuelve = os.clock() + 7 muerte = n
		if r then r.CFrame = if n == "ulti2" then CF(0, 3.05, -9) * CFrame.Angles(0, math.pi, 0) else CF(-4.65, 3.05, 27) * CFrame.Angles(0, math.rad(174), 0) end
	end
	S.cam.CameraType = Enum.CameraType.Custom S.cam.FieldOfView = 70
	if ch then S.cam.CameraSubject = ch:FindFirstChildOfClass("Humanoid") end
	pcall(function() game:GetService("StarterGui"):SetCoreGuiEnabled(Enum.CoreGuiType.All, true) end)
end
bS.Activated:Connect(function() corta() end)
UIS.InputBegan:Connect(function(i, u)
	if u then return end
	if i.KeyCode == Enum.KeyCode.G then lanza("despertar") elseif i.KeyCode == Enum.KeyCode.T then lanza("ulti") elseif i.KeyCode == Enum.KeyCode.K then corta() end
end)

-- pose suelta del instinto cuando está quieto: brazos caídos, hombros flojos, el cuerpo respira
local peso = 0
local function suelto(ch, t, dt)
	local tor = ch:FindFirstChild("Torso") local r = ch:FindFirstChild("HumanoidRootPart")
	if not tor or not r then return end
	local quieto = despierto and r.AssemblyLinearVelocity.Magnitude < 1
	peso += ((if quieto then 1 else 0) - peso) * math.min(1, dt * 9)
	if peso < .01 then return end
	local s = math.sin(t * 1.9)
	for n, a in { ["Right Shoulder"] = -.05 - .03 * s, ["Left Shoulder"] = .05 + .03 * s, ["Right Hip"] = 0, ["Left Hip"] = 0 } do
		local m = tor:FindFirstChild(n)
		if m and m:IsA("Motor6D") then m.Transform = m.Transform:Lerp(CFrame.Angles(0, 0, a) * CFrame.Angles(.17 * (if n:find("Shoulder") then 1 else .5), 0, 0), peso) end
	end
end
RS.Stepped:Connect(function(_, dt) if not esc and yo.Character then suelto(yo.Character, os.clock(), dt) end end)

local giro, mis = 0, nil
local function cab_(ch) return ch.Head end
local function mirada(ch) -- despierto: ojos plateados también fuera de la escena
	local cab = ch and ch:FindFirstChild("Head")
	if not cab then return end
	if not mis or mis.p[2] ~= cab then
		if mis and mis.placa then mis.placa:Destroy() end
		if mis and mis.cont then for _, c in ipairs(mis.cont) do c.q:Destroy() end end
		mis = { m = dobles, p = { [2] = cab }, acc = {}, cara = cab:FindFirstChildOfClass("Decal") }
		for _, a in ch:GetChildren() do local h = a:IsA("Accoutrement") and a:FindFirstChild("Handle") if h then mis.acc[#mis.acc + 1] = { h, 2 } end end
	end
	if mis.placa then mis.placa.CFrame = if esc then CF(0, -900, 0) else cab.CFrame * CF(0, 0, -.626) end
end
RS.RenderStepped:Connect(function(dt)
	local t = os.clock()
	giro += dt * (if esc == "despertar" and t - t0 > 2.93 then .16 else .035)
	for i = 1, 4 do S.cielo[i].CFrame = CF(0, -30, 0) * CFrame.Angles(0, giro, 0) * S.cielo[i]:GetAttribute("rel") end
	bD.g.Rotation = t * 120 % 360 bU.g.Rotation = t * 160 % 360
	local fr = if esc then .055 else 0
	for _, f in franja do local a = f.Size.Y.Scale f.Size = U2(1, a + (fr - a) * math.min(1, dt * 5)) end
	mirada(yo.Character)
	Son.aura(despierto and not esc, dt)
	if esc then
		if mis and mis.p[1] then Au.contorno(mis, nil, nil) end
		local q = ahora()
		if q >= E.FIN[esc] and not script:GetAttribute("Ensayo") then corta() return end
		E[esc](math.min(q, E.FIN[esc] - .001))
		Son.paso(q)
		return
	end
	if not cargado then return end
	local ch = yo.Character
	F.ini()
	if mis and not despierto then Au.contorno(mis, nil, nil) end
	E.ambiente(if despierto then "modo" else "canon")
	local tor = ch and ch:FindFirstChild("Torso")
	if despierto and tor then
		local pz = {} for i, n in C.NOM do pz[i] = ch:FindFirstChild(n) and ch[n].CFrame or tor.CFrame end
		mis.p = { ch.Torso, cab_(ch), ch["Right Arm"], ch["Left Arm"], ch["Right Leg"], ch["Left Leg"] }
		E.aura({ cf = pz, o = mis }, S.cam.CFrame, t, { piso = tor.Position.Y - 3, k = .92, vel = tor.AssemblyLinearVelocity })
		local c = S.cam.CFrame.Position
		S.luces[1][1].CFrame = CF(tor.Position + V(0, 1, 0)) S.luces[1][2].Range = 16 S.luces[1][2].Brightness = .8 S.luces[1][2].Color = P(120, 176, 255)
	end
	-- el rival espera; muerto, queda tirado y después vuelve
	local o = S.act.E
	if o and o.listo then
		if not vivo and t > vuelve then vivo = true end
		if vivo then
			if tor then local d = (tor.Position - rival.cf.Position) * V(1, 0, 1) if d.Magnitude > 3 then rival.cf = CFrame.lookAt(rival.cf.Position, rival.cf.Position + d) end end
			C.transp(o, 0) C.mover(o, pose(o, t)) G.telas(o, o.cf, t, V(1.2, 0, .5), V(0, 0, 0))
		else
			C.fk(C.pose(muerte, "E", if muerte == "ulti2" then 27 else 37), S.raiz, o.cf) C.transp(o, math.clamp((t - vuelve + 1.2) / 1.2, 0, 1)) C.mover(o, o.cf)
		end
	end
	S.crater.CFrame = if vivo then CF(0, -300, 0) elseif muerte == "ulti2" then CF(.1, .06, -16.2) else CF(3.8, .06, 19)
	F.fin()
	bD.b.Visible = true bD.t.Text = if despierto then "REPETIR" else "DESPERTAR"
	if TOCA then ABAJO = if math.min(S.cam.ViewportSize.X, S.cam.ViewportSize.Y) <= 500 then -112 else -236 end
	bU.b.Position = UDim2.new(1, -24, 1, ABAJO)
	bD.b.Position = UDim2.new(1, if despierto then -36 - TAM else -24, 1, ABAJO)
	bU.b.Visible = despierto and vivo
end)
rival.cf = CF(0, 0, -24) * CFrame.Angles(0, math.pi, 0)

------------------------------------------------------------ carga: todo antes de dejar tocar
task.spawn(function()
	C.abre()
	local L = {}
	for n in require(script:WaitForChild("Ids")) do L[#L + 1] = nuevo("ImageLabel", { Image = F.id(n), Size = UDim2.fromOffset(2, 2), Position = U2(0, 0), BackgroundTransparency = 1, ImageTransparency = .98, ZIndex = 1 }, lienzo) end
	Son.iniciar(script)
	pcall(function() game:GetService("ContentProvider"):PreloadAsync(L) end)
	pcall(function() game:GetService("ContentProvider"):PreloadAsync({ mundo, game:GetService("ReplicatedStorage"):WaitForChild("Mallas") }) end)
	local lim = os.clock() + 20
	while not (S.act.E and S.act.E.listo) and os.clock() < lim do task.wait(.1) end
	while not preparar() do task.wait(.2) end
	-- piezas de efecto listas de antemano: así el primer estallido no da un tirón
	F.ini()
	local lejos = V(0, -700, 0)
	for i = 1, 120 do F.cartel("estallido", lejos, 1, 1, nil, nil, .99) if i % 20 == 0 then task.wait() end end
	for _ = 1, 4 do F.telon("columna", lejos, 1, 1, 1, 1, 0, nil, .99) end
	for i = 1, 45 do F.malla("roca" .. (i % 3 + 1), CF(lejos), V(1, 1, 1), P(90, 80, 80), 0) end
	for i = 1, 6 do F.lamina(if i > 4 then "falda" else "tubo", CF(lejos), 1, 1, nil, .99) end
	for i = 1, 38 do F.cinta(lejos, V(1, 0, 0), lejos + V(2, 0, 0), V(1, 0, 0), .1, .1, nil, .95) if i % 12 == 0 then task.wait() end end
	for i = 1, 18 do F.velo(lejos, 1, 1, 0, nil, .99) end
	F.fin()
	task.wait(.5)
	for _, i in L do i.Visible = false end
	cargado = true aviso.Text = "Tocá DESPERTAR" task.delay(6, function() if not esc then aviso.Visible = false end end)
	script:SetAttribute("Listo", true)
end)
