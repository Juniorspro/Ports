--!optimize 2
-- EL AURA DEL INSTINTO: contorno blanco grueso en todo el cuerpo (también pelo y accesorios), luz blanca que estalla detrás del cuello,
-- velo azul de rayitas que sube por el pecho, gotas de luz verticales por todos lados, humo dibujado que se enrosca y columnas finas de luz.
-- No le dibuja nada encima a la skin: todo lo que brilla está detrás o es luz que pasa. Siempre al mismo ritmo.
local M = {}
local F, G = require(script.Parent:WaitForChild("Fx")), require(script.Parent:WaitForChild("Gente"))
local V, CF, P, A = Vector3.new, CFrame.new, Color3.fromRGB, CFrame.Angles
local sin, cos, floor, clamp, abs, pi, max, min = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min
local BL, AZUL, VIOL, CLARO = P(255, 255, 255), P(52, 74, 255), P(120, 104, 255), P(238, 241, 255)
local LEJOS = CF(0, -400, 0)
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function gota(k, pos, w, a, color, transp, rot, br) F.cartel("gotas", pos, w, a, if k < 8 then { k * 128, 0, 128, 512 } else { (k - 8) * 256, 512, 256, 512 }, color, transp, rot, br) end
M.gota = gota
local function fogon(k, pos, w, a, transp, rot, br, color) F.cartel("fogon", pos, w, a, { k % 2 * 512, k // 2 * 512, 512, 512 }, color, transp, rot, br) end
M.fogon = fogon

-- contorno: una copia blanca apenas más grande, corrida para atrás de la mirada; asoma sólo el borde
local function copia(o, p)
	local q = p:Clone()
	for _, d in q:GetDescendants() do if not d:IsA("SpecialMesh") then d:Destroy() end end
	q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Massless = true
	q.Transparency = 0 q.LocalTransparencyModifier = 0 q.Material = Enum.Material.Neon q.Color = CLARO q.Reflectance = 0 q.Name = "contorno"
	local ma = q:FindFirstChildOfClass("SpecialMesh")
	if ma then ma.TextureId = "" ma.VertexColor = V(1, 1, 1) end
	if q:IsA("MeshPart") then q.TextureID = "" end
	q.CFrame = LEJOS q.Parent = o.m
	return { q = q, de = p, ma = ma, es = ma and ma.Scale }
end
function M.contorno(o, cam, g, color, transp) -- g = nil: lo guarda
	if not g then
		if o.cont and o.cont.on then o.cont.on = false for _, c in o.cont do if type(c) == "table" then c.q.CFrame = LEJOS end end end
		G.borde(o, nil, nil)
		return
	end
	if not o.cont then
		o.cont = { copia(o, o.p[2]) }
		for _, a in o.acc do o.cont[#o.cont + 1] = copia(o, a[1]) end
	end
	local L = o.cont
	L.on = true
	local ojo = cam.Position
	G.borde(o, color or CLARO, transp or 0, g)
	for i, c in ipairs(L) do
		local p = c.de
		if not p.Parent then continue end
		local s = p.Size
		if c.ma then
			local z = if i == 1 then 1.25 else max(.6, (s.X + s.Y + s.Z) / 3)
			c.ma.Scale = c.es * (1 + 2 * g / z)
			if c.q.Size ~= s then c.q.Size = s end
		else c.q.Size = s + V(g, g, g) * 2 end
		c.q.CFrame = p.CFrame + (p.Position - ojo).Unit * (g * 2.1)
		if L.c ~= color then c.q.Color = color or CLARO end
		if c.q.Transparency ~= (transp or 0) then c.q.Transparency = transp or 0 end
	end
	L.c = color
end

-- q = { cf = seis CFrame, o = cuerpo } · k presencia · e tamaño · vel velocidad · n cuántas gotas · sinfrente: nada por delante · g: grosor del contorno
function M.aura(q, cam, t, o)
	o = o or {}
	local e, k = o.e or 1, o.k or 1
	local cf = q.cf
	local tor = cf[1]
	local pos = tor.Position
	local mira = pos - cam.Position
	local d = mira.Magnitude
	if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	mira = mira.Unit
	local der, arr = cam.RightVector, cam.UpVector
	local vel = o.vel or V(0, 0, 0)
	local piso = o.piso or (pos.Y - 3)
	local c12 = floor(t * 12)
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.050 + .0022 * d, .06, .13)) * min(1, k * 1.2)) end
	-- luz de fondo, floja: el azul que tiñe el aire
	F.cartel("gotas", pos + mira * 2.6 + V(0, .6, 0), 9.5 * e, 12 * e, { 512, 512, 256, 512 }, AZUL, 1 - .40 * k, 0, 1.1)
	-- el fogonazo blanco detrás del cuello: fuerte de un lado, apenas del otro
	local cue = tor * V(0, 1.12, .1)
	local y = tor.RightVector
	local s = if y:Dot(der) >= 0 then 1 else -1 -- a la izquierda de la pantalla
	local lat = .78 + .10 * sin(t * 3.1)
	local la = 1 + .16 * (h(c12, 1) - .5) * 2
	local at = mira * (.75 + .25 * abs(y:Dot(mira)))
	fogon(c12 % 4, cue - y * s * lat + at + V(0, .16, 0) - vel * .01, 3.7 * e * la, 3.0 * e * la, 1 - .97 * k, (h(c12, 2) - .5) * 22, 2.4)
	fogon((c12 + 2) % 4, cue + y * s * .95 + at * 1.1 + V(0, .10, 0) - vel * .01, 2.3 * e * la, 1.7 * e * la, 1 - (.42 + .30 * h(floor(t * 9), 3)) * k, 180 + (h(c12, 4) - .5) * 26, 1.7)
	-- velo azul que sube: en el pecho por delante, en los demás bloques apenas
	if not o.sinfrente then
		local f = -mira
		F.velo(pos + f * .92 + V(0, .05, 0), 2.35 * e, 3.3 * e, t * .62, P(128, 146, 255), 1 - .85 * k, 1.25, "lluvia")
		for i = 3, 6 do F.velo(cf[i].Position + f * .86 + V(0, .15, 0), 1.25 * e, 2.9 * e, t * .55 + i * .29, BL, 1 - .30 * k, 1.25, "lluvia") end
	end
	F.velo(pos + mira * 1.5 + V(0, .7, 0), 5.2 * e, 7.4 * e, t * .48 + .4, BL, 1 - .52 * k, 1.2, "lluvia")
	-- gotas de luz: rayitas verticales que suben derecho, delante y detrás
	local n = o.n or 60
	for i = 1, n do
		local L = .75 + .65 * h(i, 11)
		local x = t / L + h(i, 12)
		local c = floor(x)
		local u = x - c
		local j = i + c * 53 % 911
		local x1 = (h(j, 13) - .5) * 2
		local r = 3.1 * e * x1 * (.55 + .45 * abs(x1))
		local z = (h(j, 14) - .42) * 3.0 * e
		if o.sinfrente and z < 0 then z = -z end
		local b = pos + der * r + mira * z
		local y0 = piso - .3 + (h(j, 15) ^ .8) * (pos.Y - piso + 3.6) * e
		local op = min(1, u * 7) * min(1, (1 - u) * 3)
		local ta = (.55 + .75 * h(j, 16)) * e
		gota(i % 4, V(b.X, y0 + u * L * (1.6 + 2.6 * h(j, 17)), b.Z) - vel * (u * L * .55), .30 * ta, .95 * ta, if i % 5 == 0 then BL elseif i % 2 == 0 then P(176, 184, 255) else P(108, 104, 255), 1 - op * k * (.55 + .45 * h(j, 18)), 0, 1.9)
	end
	-- orbes: pocos, más grandes y lentos
	for i = 1, o.orbes or 7 do
		local L = 1.3 + .7 * h(i, 21)
		local x = t / L + h(i, 22)
		local c = floor(x)
		local u = x - c
		local j = i + c * 31 % 977
		local b = pos + der * ((h(j, 23) - .5) * 6 * e) + mira * ((h(j, 24) - .5) * 3 * e * (if o.sinfrente then 0 else 1) + (if o.sinfrente then 1.6 else 0))
		local ta = (.65 + .6 * h(j, 25)) * e
		gota(4 + i % 4, V(b.X, piso + .6 + h(j, 26) * 5.6 * e + u * 1.5, b.Z) - vel * (u * L * .5), .50 * ta, 1.05 * ta, BL, 1 - sin(pi * u) ^ .6 * k * (.82 + .18 * h(floor(t * 20), i)), 0, 2.4)
	end
	-- humo dibujado: se enrosca cerca de la cabeza, cambia de dibujo diez veces por segundo
	local c10 = floor(t * 10)
	for i = 1, 3 do
		local x = t / .62 + i / 3
		local c = floor(x)
		local u = x - c
		local j = i + c * 17 % 853
		local l = if h(j, 31) < .5 then -1 else 1
		local ta = (1.0 + .7 * h(j, 32)) * e
		local b = pos + der * (l * (1.15 + 1.5 * h(j, 33)) * e) + mira * 1.0 + V(0, (.5 + 2.6 * h(j, 34)) * e + u * .9, 0)
		local q8 = (c10 // 2 + i * 3) % 8
		F.cartel("rulo", b - vel * .04 * u, ta * l, ta, { q8 % 4 * 256, q8 // 4 * 256, 256, 256 }, BL, 1 - .8 * k * min(1, u * 5) * min(1, (1 - u) * 2.4), (h(j, 35) - .5) * 40, 1.5)
	end
	-- columnas finas de luz: una cada tanto, de golpe
	for i = 1, 2 do
		local x = t / 1.55 + i * .43
		local c = floor(x)
		local u = (x - c) * 1.55 / .42
		if u < 1 then
			local j = i * 7 + c * 13 % 701
			local l = if h(j, 41) < .5 then -1 else 1
			local ata = if o.sinfrente or h(j, 42) < .5 then 1.6 else -1.3
			local al = 8.5 * e
			gota(8 + i % 2, pos + der * (l * (.9 + 1.7 * h(j, 43)) * e) + mira * ata + V(0, piso - pos.Y + al * .46, 0), .85 * e * (1 - .55 * u), al, BL, 1 - k * (1 - u ^ 2.5), 0, 2.6)
		end
	end
	-- en el piso, luz azul quieta
	if pos.Y - piso < 5 then F.piso("halo", CF(pos.X, piso + .10, pos.Z), 9.5 * e, AZUL, 1 - .5 * k) end
end
return M
