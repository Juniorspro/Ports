--!optimize 2
-- Los cuerpos: lee los movimientos horneados, arma el muñeco R6 de cada uno y lo dibuja en cualquier instante.
local M = {}
local D = require(script.Parent:WaitForChild("Datos"))
local V, CF, A, YXZ = Vector3.new, CFrame.new, CFrame.Angles, CFrame.fromEulerAnglesYXZ
local rad, floor, clamp = math.rad, math.floor, math.clamp
M.D = D

-- los datos vienen en base 64, partidos en varios módulos
local B
function M.abre()
	if B then return end
	local L = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	local T = table.create(256, 0)
	for i = 1, 64 do T[string.byte(L, i) + 1] = i - 1 end
	local b = buffer.create(D.tam + 4)
	local o, t0 = 0, os.clock()
	local by, w8 = string.byte, buffer.writeu8
	for p = 1, D.partes do
		local s = require(script.Parent:WaitForChild("Datos" .. p))
		for i = 1, #s, 4 do
			local a, c, d, e = by(s, i, i + 3)
			local n = T[a + 1] * 262144 + T[c + 1] * 4096 + T[d + 1] * 64 + T[e + 1]
			w8(b, o, n // 65536) w8(b, o + 1, n // 256 % 256) w8(b, o + 2, n % 256)
			o += 3
			if i % 4096 == 1 and os.clock() - t0 > .006 then task.wait() t0 = os.clock() end
		end
	end
	B = b
end

-- canales de un cuerpo en el instante t, sin mezclar a través de un corte
local ri = buffer.readi16
local function muestra(h, nc, f, t, cortes)
	local x = clamp(t * f, 0, h.n - 1)
	local i = floor(x)
	local u = x - i
	local j = math.min(i + 1, h.n - 1)
	if u > 0 then
		for _, c in cortes do
			local k = c * f
			if k > i and k <= j then if x < k then u = 0 else i = j u = 0 end break end
		end
	end
	return h.o + i * nc * 2, h.o + j * nc * 2, u
end
-- los tramos actuados pieza por pieza mandan sobre la pista de fondo
local function tramo(h, t)
	if h.mas then for _, g in h.mas do if t >= g.t0 - 1e-4 and t < g.t1 - 1e-4 then return g end end if t >= M.D.e.despertar.fin - 1e-3 or (h.solo and t >= h.t1 - 1e-3) then return h.mas[#h.mas] end if h.solo then return nil end end
	return h
end
function M.pose(esc, quien, t, sal)
	local h = D.e[esc].act[quien]
	if not h or t < h.t0 - 1e-4 or t > h.t1 + 1e-4 then return nil end
	h = tramo(h, t)
	if not h then return nil end
	local cc = h.cc
	if not cc then cc = {} for i, c in h.c do cc[i] = c - h.t0 end h.cc = cc end
	if h.q then return M.piezas(h, t, sal, cc) end
	local a, b, u = muestra(h, 25, h.fps, t - h.t0, cc)
	sal = sal or table.create(25)
	sal.c = nil sal.s = nil
	for k = 0, 24 do local p = ri(B, a + k * 2) sal[k + 1] = p + (ri(B, b + k * 2) - p) * u end
	for k = 1, 3 do sal[k] /= 512 end
	for k = 4, 25 do sal[k] = if k >= 13 and (k - 13) % 4 == 0 then sal[k] / 4096 else sal[k] / 64 end
	return sal
end
-- cuerpos de seis piezas sueltas: cada una con su lugar, su giro propio y su largo (el bloque es antebrazo y mano, canilla y pie)
local function pieza(p) return CF(ri(B, p) / 512, ri(B, p + 2) / 512, ri(B, p + 4) / 512, ri(B, p + 6) / 32767, ri(B, p + 8) / 32767, ri(B, p + 10) / 32767, ri(B, p + 12) / 32767) end
function M.piezas(h, t, sal, cc)
	local a, b, u = muestra(h, 48, h.fps, t - h.t0, cc)
	sal = sal or table.create(25)
	local c, s = sal.cg or {}, sal.sg or {}
	sal.cg = c sal.sg = s sal.c = c sal.s = s
	for k = 1, 6 do
		local o = (k - 1) * 16
		local q, l = pieza(a + o), ri(B, a + o + 14)
		if u > 0 then q = q:Lerp(pieza(b + o), u) l += (ri(B, b + o + 14) - l) * u end
		c[k] = q s[k] = l / 8192
	end
	local p = c[1].Position
	local x, y = c[1]:ToObjectSpace(c[2]):ToEulerAnglesYXZ()
	sal[1] = p.X sal[2] = p.Y sal[3] = p.Z
	for k = 4, 25 do sal[k] = 0 end
	sal[7] = math.deg(y) sal[8] = -math.deg(x)
	return sal
end
-- último corte antes de t: nada que mire para atrás lo cruza
function M.corte(esc, quien, t)
	local h = tramo(D.e[esc].act[quien], t)
	if not h then return t end
	local z = h.t0
	for _, c in h.c do if c <= t then z = c else break end end
	return z
end
-- canales -> los seis CFrame (torso, cabeza, brazo derecho, brazo izquierdo, pierna derecha, pierna izquierda)
local J = { { V(1, .5, 0), V(.5, -.5, 0), 1 }, { V(-1, .5, 0), V(-.5, -.5, 0), -1 }, { V(.5, -1, 0), V(0, -1, 0), 1 }, { V(-.5, -1, 0), V(0, -1, 0), -1 } }
function M.fk(v, raiz, sal)
	sal = sal or {}
	if v.c then for k = 1, 6 do sal[k] = raiz * v.c[k] end return sal end
	local T = raiz * CF(v[1], v[2], v[3]) * YXZ(rad(-v[5]), rad(v[4]), rad(-v[6]))
	sal[1] = T
	sal[2] = T * CF(0, 1, 0) * YXZ(rad(-v[8]), rad(v[7]), rad(-v[9])) * CF(0, .5, 0)
	for k = 1, 4 do
		local j, o = J[k], 10 + (k - 1) * 4
		sal[k + 2] = T * CF(j[1]) * A(rad(v[o]), 0, 0) * A(0, 0, j[3] * rad(v[o + 1])) * A(0, j[3] * rad(v[o + 2]), 0) * CF(j[2] - V(0, v[o + 3], 0))
	end
	return sal
end
function M.camara(esc, t)
	local h = D.e[esc].cam
	local a, b, u = muestra(h, 8, 60, t, h.c)
	local q = {}
	for k = 0, 7 do local p = ri(B, a + k * 2) q[k + 1] = p + (ri(B, b + k * 2) - p) * u end
	return V(q[1], q[2], q[3]) / 400, V(q[4], q[5], q[6]) / 400, q[7] / 256, q[8] / 256
end

-- El muñeco: una copia quieta del avatar; cada accesorio queda pegado a su pieza.
local NOM = { "Torso", "Head", "Right Arm", "Left Arm", "Right Leg", "Left Leg" }
M.NOM = NOM
local LEJOS = CF(0, -400, 0)
function M.doble(modelo, padre, nombre)
	local era = modelo.Archivable
	modelo.Archivable = true
	local m = modelo:Clone()
	modelo.Archivable = era
	m.Name = nombre
	local o = { m = m, p = {}, acc = {}, partes = {}, base = {} }
	local pose0 = {}
	for k, n in NOM do local p = m:FindFirstChild(n) if not p then return nil end o.p[k] = p pose0[k] = p.CFrame end
	local hum = m:FindFirstChildOfClass("Humanoid")
	if hum then
		hum.PlatformStand = true hum.EvaluateStateMachine = false
		hum.DisplayDistanceType = Enum.HumanoidDisplayDistanceType.None
		hum.HealthDisplayType = Enum.HumanoidHealthDisplayType.AlwaysOff
	end
	-- dónde va cada accesorio respecto de su pieza (con su soldadura de verdad)
	for _, a in m:GetChildren() do
		local h = a:IsA("Accoutrement") and a:FindFirstChild("Handle")
		if h then
			local k, rel = 2, nil
			local w = h:FindFirstChild("AccessoryWeld") or h:FindFirstChildOfClass("Weld")
			if w and w.Part0 and w.Part1 then
				local otro = if w.Part0 == h then w.Part1 else w.Part0
				k = table.find(o.p, otro) or 2
				rel = if w.Part0 == h then w.C1 * w.C0:Inverse() else w.C0 * w.C1:Inverse()
			else
				local at = h:FindFirstChildOfClass("Attachment")
				for i, p in o.p do local b = at and p:FindFirstChild(at.Name) if b then k = i rel = b.CFrame * at.CFrame:Inverse() break end end
				rel = rel or pose0[2]:ToObjectSpace(h.CFrame)
			end
			o.acc[#o.acc + 1] = { h, k, rel }
		end
	end
	for _, d in m:GetDescendants() do
		if d:IsA("LuaSourceContainer") or d:IsA("JointInstance") or d:IsA("Constraint") or d:IsA("Sound") or d:IsA("BodyMover") or d:IsA("ForceField") or d:IsA("BillboardGui") then d:Destroy()
		elseif d:IsA("BasePart") then
			d.Anchored = true d.CanCollide = false d.CanTouch = false d.CanQuery = false d.Massless = true
			if d.Name ~= "HumanoidRootPart" then o.partes[#o.partes + 1] = d else d.Transparency = 1 end
		end
	end
	o.raiz = m:FindFirstChild("HumanoidRootPart")
	for i, p in o.partes do o.base[i] = { p.Color, p.Material, p.Transparency } end
	o.cara = o.p[2]:FindFirstChildOfClass("Decal")
	o.cf = {}
	m.Parent = padre
	M.mover(o, nil)
	return o
end
function M.extra(o, parte, k, rel) -- suma una pieza propia (hombreras, guantes…)
	parte.Anchored = true parte.CanCollide = false parte.CanTouch = false parte.CanQuery = false
	parte.Parent = o.m
	o.acc[#o.acc + 1] = { parte, k, rel }
	o.partes[#o.partes + 1] = parte
	o.base[#o.base + 1] = { parte.Color, parte.Material, parte.Transparency }
end
function M.mover(o, cfs)
	if not cfs then
		if o.fuera then return end
		o.fuera = true
		for _, p in o.partes do p.CFrame = LEJOS end
		for _, a in o.acc do a[1].CFrame = LEJOS end
		if o.casc and o.casc.on then o.casc.on = false for k = 1, 6 do o.casc[k].CFrame = LEJOS end end
		if o.cont and o.cont.on then o.cont.on = false for _, q in ipairs(o.cont) do q.q.CFrame = LEJOS end end
		if o.raiz then o.raiz.CFrame = LEJOS end
		return
	end
	o.fuera = false
	for k = 1, 6 do o.p[k].CFrame = cfs[k] end
	local L = o.largo
	for _, a in o.acc do
		local l = if L then L[a[2]] or 1 else 1
		a[1].CFrame = if a[4] then cfs[a[2]] * o.mec * a[3] elseif l ~= 1 then cfs[a[2]] * CF(0, a[3].Y * (l - 1), 0) * a[3] else cfs[a[2]] * a[3]
	end
	if o.raiz then o.raiz.CFrame = cfs[1] end
end
-- Silueta: todo negro puro, ropa y caras afuera. Vuelve igual que antes.
local NEGRO = Color3.fromRGB(6, 7, 14)
function M.silueta(o, si) -- si = un color: todo de ese color (blanco: queda sólo el contorno de tinta)
	if o.sil == si then return end
	o.sil = si
	if not o.telas then
		o.telas = {}
		for _, d in o.m:GetDescendants() do
			if d:IsA("Shirt") or d:IsA("Pants") or d:IsA("ShirtGraphic") or d:IsA("SurfaceAppearance") then o.telas[#o.telas + 1] = { d, d.Parent }
			elseif d:IsA("SpecialMesh") then o.telas[#o.telas + 1] = { d, nil, d.TextureId, d.VertexColor }
			elseif d:IsA("MeshPart") then o.telas[#o.telas + 1] = { d, nil, d.TextureID }
			elseif d:IsA("Decal") then o.telas[#o.telas + 1] = { d, nil, nil, nil, d.Transparency } end
		end
	end
	for _, t in o.telas do
		if t[2] then t[1].Parent = if si then nil else t[2]
		elseif t[5] then t[1].Transparency = if si then 1 else t[5]
		elseif t[1]:IsA("SpecialMesh") then t[1].TextureId = if si then "" else t[3] t[1].VertexColor = if si then V(0, 0, 0) else t[4]
		else pcall(function() t[1].TextureID = if si then "" else t[3] end) end
	end
	for i, p in o.partes do local b = o.base[i] p.Color = if si == true then NEGRO elseif si then si else b[1] p.Material = if si then Enum.Material.Neon else b[2] end
end
function M.transp(o, t)
	if o.tr == t then return end
	o.tr = t
	for i, p in o.partes do p.Transparency = 1 - (1 - o.base[i][3]) * (1 - t) end
	if o.cara and not o.sil then o.cara.Transparency = if o.ojos then 1 else t end
end
return M
