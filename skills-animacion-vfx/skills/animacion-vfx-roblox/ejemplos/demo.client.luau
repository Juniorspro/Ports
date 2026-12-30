-- demo.client.luau · dos muñecos R6, el combo de práctica con todas las capas, aura y luz. Va en StarterPlayerScripts con ReplicatedStorage.VFX al lado (ver arma_demo.luau).
-- Todo sale de t: se puede frenar, repetir o mirar un cuadro. En vez de esperar eventos, cada golpe pregunta «¿cuánto pasó desde mi contacto?».
local RS, Run = game:GetService("ReplicatedStorage"), game:GetService("RunService")
local X = RS:WaitForChild("VFX") local function q(n) return require(X:WaitForChild(n)) end
local F, Im, Au, Sm, Ca, Lu, Po, R6, Ids = q("Dibujo"), q("Impacto"), q("Aura"), q("Smear"), q("Camara"), q("Luz"), q("Polvo"), q("R6"), q("Ids")
local Clip = q("Clip")(q("Clips"))
local V, CF = Vector3.new, CFrame.new
F.iniciar(Ids, game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui"))
local L = {} for _, id in Ids do L[#L + 1] = "rbxassetid://" .. id end task.spawn(q("Precarga").todo, L)
Lu.iniciar() Lu.dia("tarde")
local function muneco(n, piel, ropa, pant)
	local m = Instance.new("Model") m.Name = n
	for i, z in R6.PIEZAS do local p = Instance.new("Part") p.Name = z p.Size = if i == 1 then V(2, 2, 1) elseif i == 2 then V(1.2, 1.2, 1.2) else V(1, 2, 1) p.Color = if i == 1 then ropa elseif i > 4 then pant else piel p.Material = Enum.Material.SmoothPlastic p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth p.Anchored = true p.CanCollide = false p.Parent = m end
	m.Parent = workspace return { ch = m, p = (function() local t = {} for i, z in R6.PIEZAS do t[i] = m:FindFirstChild(z) end return t end)(), m = {} }
end
local P = Color3.fromRGB
local A, B = muneco("Pega", P(236, 188, 150), P(44, 78, 170), P(30, 34, 52)), muneco("Recibe", P(150, 150, 160), P(96, 84, 110), P(58, 54, 66))
local pie, ciclo = CF(0, 0, 0), 2.35
-- cuadro del contacto, pieza que pega, para dónde sale, fuerza, tipo
local GOLPES = { { 16, 4, V(.15, .1, -1), .85, "recto" }, { 38, 3, V(-.25, .1, -1), 1.05, "recto" }, { 58, 5, V(0, .2, -1), 1.4, "recto" } }
local barrido = Sm.nuevo(F.raiz)
local cam = workspace.CurrentCamera
local t0, hecho = os.clock(), {}
_G.DEMO = _G.DEMO or {}
Run.RenderStepped:Connect(function(dt)
	local T = _G.DEMO.t or (os.clock() - t0) local t = T % ciclo if t < .1 then table.clear(hecho) end
	local ca, la = Clip.en("combo", t, pie) local cb = Clip.en("recibe", t, pie)
	if t > 1.55 then local g = Clip.en("guardia", t, pie * CF(0, 0, -.95)) ca = Clip.funde(ca, g, (t - 1.55) / .5) end
	R6.pone(A, ca) R6.pone(B, cb)
	for k = 3, 6 do local l = la[k] A.p[k].Size = V(l ^ -.36, l * 2, l ^ -.36) barrido:paso(k, ca[k], l, A.p[k].Color, dt) end
	local juego = _G.DEMO.juego or "azul"
	local base = _G.DEMO.cam or CFrame.lookAt(V(16, 4.8, 3.2), V(0, 3, -2.2))
	F.ini()
	local pico = 0
	for i, g in GOLPES do
		local tc = g[1] / 60 local u = t - tc
		local punto = R6.punta((Clip.en("combo", tc, pie))[g[2]], select(2, Clip.en("combo", tc, pie))[g[2]])
		if u >= -.05 and u < .15 then local antes = R6.punta((Clip.en("combo", tc - .1, pie))[g[2]], 1) Im.recto(antes, punto, u + .05, base, g[4], juego) end
		Im.golpe({ p = punto, d = g[3].Unit * 20, fz = g[4], z = i * 7, piso = pie.Y, juego = juego }, u, base)
		if u >= 0 and not hecho[i] then hecho[i] = true Ca.golpe(g[4] * .7, g[3]) end
		if u >= 0 and u < .12 then pico = math.max(pico, 1 - u / .12) end
	end
	Po.golpe(V(0, pie.Y, -5), t - 63 / 60, 1.1, base, P(168, 152, 132), 3, "gris")
	Au.dibuja({ p = ca[1].Position * V(1, 0, 1) + V(0, pie.Y, 0), t = T, cam = base, estilo = Au.ESTILOS[juego], k = _G.DEMO.aura or 1, dt = dt })
	F.fin()
	Lu.escena(if pico > .05 then { oscuro = .35 * pico } else nil) Lu.paso(dt)
	cam.CameraType = Enum.CameraType.Scriptable cam.CFrame, cam.FieldOfView = Ca.paso(base, 46, nil, dt)
end)
