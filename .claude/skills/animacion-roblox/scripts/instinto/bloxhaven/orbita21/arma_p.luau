-- EL SOMBRERO, EL REVÓLVER, LA CAJA Y EL PADRE. Todo hecho con piezas propias (las listas están en Estilo: las mismas de la tienda y del ícono).
local M = {}
local CF, V, A, P = CFrame.new, Vector3.new, CFrame.Angles, Color3.fromRGB
local max, clamp, abs, sin, cos, pi, rad = math.max, math.clamp, math.abs, math.sin, math.cos, math.pi, math.rad
local Es = require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo"))
local LEJOS = CF(0, -480, 0)
local MA = Enum.Material
local GAT = CF(0, -1.40, .10) -- por dónde gira el revólver en el dedo
M.BOCA = CF(0, -2.42, -.15) -- la punta del caño, desde el brazo derecho
local function pieza(q, e, dy) -- e: cuánto se agranda · dy: cuánto sube
	local o = Es.piezaDe(q) o.CastShadow = q[2].Magnitude > .5 o.Size *= e or 1
	local c = q[1] if e and e ~= 1 or dy and dy ~= 0 then c = CF(c.Position * V(e, 1, e) + V(0, (dy or 0) + (c.Position.Y - .56) * (e - 1), 0)) * c.Rotation end
	return o, c
end
-- el sombrero se adapta al pelo de cada uno: que no lo atraviese
local function medida(ch, cab)
	local an, al = 1.25, .62
	for _, a in ch:GetChildren() do
		local h = a:IsA("Accoutrement") and a:FindFirstChild("Handle")
		if h and h:IsA("BasePart") and h.Size.Magnitude < 5 then
			local ti = nil pcall(function() ti = a.AccessoryType end)
			local r = cab.CFrame:ToObjectSpace(h.CFrame)
			if ti ~= Enum.AccessoryType.Hat and r.Position.Magnitude < 1.3 and h.Size.X < 2.4 then an = max(an, h.Size.X) al = max(al, r.Y + h.Size.Y * .5) end
		end
	end
	return clamp((an - .06) / 1.30, 1, 1.30), clamp(al - .98, 0, .30)
end
local function sombreros(ch) -- los de la tienda de Roblox no se ven mientras lleva el suyo
	local l = {} for _, a in ch:GetChildren() do local h = a:IsA("Accoutrement") and a:FindFirstChild("Handle") if h then local ti = nil pcall(function() ti = a.AccessoryType end) if ti == Enum.AccessoryType.Hat then l[#l + 1] = h end end end return l
end
-- ── en los dobles de las escenas
function M.viste(o, C)
	local e, dy = 1, 0 pcall(function() local an, al = 1.25, .62 for _, a in o.acc do if a[2] == 2 and a[1].Size.X < 2.4 and a[3].Position.Magnitude < 1.3 then local ti = nil pcall(function() ti = a[1].Parent.AccessoryType end) if ti == Enum.AccessoryType.Hat then a[3] = LEJOS else an = max(an, a[1].Size.X) al = max(al, a[3].Y + a[1].Size.Y * .5) end end end e, dy = clamp((an - .06) / 1.30, 1, 1.30), clamp(al - .98, 0, .30) end)
	o.som, o.rev, o.med = {}, {}, { e, dy }
	for _, q in Es.SOMBRERO do local p, c = pieza(q, e, dy) C.extra(o, p, 2, c) o.som[#o.som + 1] = { o.acc[#o.acc], c } end
	for _, q in Es.REVOLVER do local p, c = pieza(q) C.extra(o, p, 3, c) o.rev[#o.rev + 1] = { o.acc[#o.acc], c } end
end
function M.somb(o, si) for _, q in o.som do q[1][3] = (if si then q[2] else LEJOS) end end
function M.revolver(o, si, giro) -- giro: vueltas en el dedo (radianes)
	local g = if giro and giro ~= 0 then GAT * A(giro, 0, 0) * GAT:Inverse() else nil
	for _, q in o.rev do q[1][3] = (if not si then LEJOS elseif g then g * q[2] else q[2]) end
end
-- el sombrero solo, para la caja y las manos
function M.libre(padre, med)
	local q = { m = Instance.new("Model"), p = {}, c = {}, r = {} } q.m.Name = "Sombrero"
	for i, z in Es.SOMBRERO do local p, c = pieza(z, med and med[1], med and med[2]) p.Parent = q.m q.p[i] = p q.c[i] = c q.r[i] = p.Size end
	q.m.Parent = padre return q
end
function M.lleva(q, cf, e) -- cf: donde estaría la cabeza
	e = e or 1 if q.e ~= e then q.e = e for i, p in q.p do p.Size = q.r[i] * e end end
	local t = table.create(#q.p) for i, c in q.c do t[i] = if cf then cf * CF(c.Position * e) * c.Rotation else LEJOS end
	workspace:BulkMoveTo(q.p, t, Enum.BulkMoveMode.FireCFrameChanged)
end
-- ── en los jugadores
local T = {} T.__index = T
function M.puesto(padre) return setmetatable({ m = padre, mira = 0, g = 0 }, T) end
function T:Arma(p)
	if self.mo then self.mo:Destroy() end local ch = p[2].Parent local e, dy = medida(ch, p[2]) self.e, self.dy = e, dy
	local m = Instance.new("Model") m.Name = "Pistolero" self.mo = m self.pz, self.de, self.rel, self.fino, self.rev, self.sac = {}, {}, {}, {}, {}, sombreros(ch)
	local function mete(L, k, a, b) for _, q in L do local o, c = pieza(q, a, b) o.Parent = m local i = #self.pz + 1 self.pz[i] = o self.de[i] = k self.rel[i] = c self.fino[i] = q[2].Magnitude < .42 if k == 3 then self.rev[i] = true o.Transparency = 1 end end end
	mete(Es.SOMBRERO, 2, e, dy) mete(Es.REVOLVER, 3) self.cf = table.create(#self.pz, LEJOS) self.g = 0 m.Parent = self.m
end
function T:Pone(p, saca, dt)
	self.mira -= dt if not self.mo then self:Arma(p) self.mira = 2.5 elseif self.mira <= 0 then self.mira = 4 local e, dy = medida(p[2].Parent, p[2]) if abs(e - self.e) > .02 or abs(dy - self.dy) > .02 then self:Arma(p) end self.sac = sombreros(p[2].Parent) end
	local g0 = self.g self.g = clamp(self.g + (if saca then dt * 9 else -dt * 5), 0, 1)
	local ltm = p[2].LocalTransparencyModifier local le = p[2].Transparency if self.l ~= ltm + le then self.l = ltm + le for i, o in self.pz do o.LocalTransparencyModifier = max(ltm, le) end end
	for _, h in self.sac do if h.LocalTransparencyModifier ~= 1 then h.LocalTransparencyModifier = 1 end end
	if (self.g > 0) ~= (g0 > 0) or self.vis == nil then self.vis = true for i in self.rev do self.pz[i].Transparency = if self.g > 0 then 0 else 1 end end
	local cam = workspace.CurrentCamera.CFrame.Position local lejos = (p[2].Position - cam).Magnitude > 75 if lejos and (p[2].Position - cam).Magnitude > 420 then return end
	local ca, br = p[2].CFrame, p[3].CFrame if self.g < 1 then br *= GAT * A((1 - self.g) * -5.2, 0, 0) * GAT:Inverse() end -- lo saca girándolo en el dedo
	local cf, L = self.cf, {} local n = 0 local pz = {}
	for i, k in self.de do if lejos and self.fino[i] then if self.pf ~= true then n += 1 pz[n] = self.pz[i] L[n] = LEJOS end elseif k == 2 then n += 1 pz[n] = self.pz[i] L[n] = ca * self.rel[i] elseif self.g > 0 then n += 1 pz[n] = self.pz[i] L[n] = br * self.rel[i] end end
	self.pf = lejos workspace:BulkMoveTo(pz, L, Enum.BulkMoveMode.FireCFrameChanged)
end
function T:Boca(p) return p[3].CFrame * M.BOCA end
function T:Destroy() for _, h in self.sac or {} do pcall(function() h.LocalTransparencyModifier = 0 end) end if self.mo then self.mo:Destroy() self.mo = nil end end
-- ── EL PADRE: viejo, sotana negra, cuello blanco, barba y pelo de ceniza
function M.padre(padre, C)
	local PI, NE, NE2, BC, CA, CA2, OR, MAD = P(206, 164, 138), P(30, 30, 38), P(44, 43, 54), P(240, 238, 230), P(196, 194, 190), P(168, 166, 164), P(206, 170, 96), P(104, 68, 42)
	local m = Instance.new("Model") m.Name = "Padre"
	local o = { m = m, p = {}, acc = {}, partes = {}, base = {}, cf = {} }
	local function cuerpo(k, t, c, mt) local p = Instance.new("Part") p.Name = C.NOM[k] p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.Size = t p.Color = c p.Material = mt or MA.Fabric p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth p.Parent = m o.p[k] = p o.partes[#o.partes + 1] = p o.base[#o.base + 1] = { c, p.Material, 0 } return p end
	cuerpo(1, V(1.92, 2, .98), NE) local ca = cuerpo(2, V(1.2, 1.2, 1.2), PI, MA.SmoothPlastic) local me = Instance.new("SpecialMesh") me.MeshType = Enum.MeshType.Head me.Scale = V(1.04, 1.0, 1.0) me.Parent = ca
	for k = 3, 4 do cuerpo(k, V(.98, 2, .98), NE) end for k = 5, 6 do cuerpo(k, V(.94, 2, .94), NE) end
	local function mas(k, c, t, co, f, mt) local p, r = pieza({ c, t, co, f, mt }) C.extra(o, p, k, r) end
	-- cabeza
	mas(2, CF(0, .20, .10), V(1.34, 1.04, 1.24), CA, "e", MA.Fabric) mas(2, CF(0, .06, .34), V(1.40, .96, .84), CA2, "e", MA.Fabric) for s = -1, 1, 2 do mas(2, CF(s * .60, .0, .02), V(.26, .66, .62), CA, "e", MA.Fabric) mas(2, CF(s * .63, -.02, .02) * A(0, 0, s * .1), V(.13, .30, .22), PI, "e") end
	mas(2, CF(0, .30, -.30) * A(.35, 0, 0), V(1.12, .70, .74), PI, "e") -- la frente despejada
	mas(2, CF(0, -.44, -.30), V(1.02, .62, .78), CA, "e", MA.Fabric) mas(2, CF(0, -.70, -.40) * A(-.2, 0, 0), V(.74, .74, .48), CA, "e", MA.Fabric) mas(2, CF(0, -.94, -.42) * A(-.1, 0, 0), V(.42, .52, .32), CA2, "e", MA.Fabric)
	for s = -1, 1, 2 do mas(2, CF(s * .19, -.22, -.62) * A(0, 0, s * -.35), V(.40, .15, .18), BC, "e", MA.Fabric) mas(2, CF(s * .24, .18, -.59) * A(0, 0, s * -.12), V(.32, .11, .15), BC, "e", MA.Fabric) mas(2, CF(s * .23, .02, -.585), V(.10, .13, .07), P(40, 34, 36), "e") mas(2, CF(s * .23, -.07, -.57), V(.24, .06, .08), PI:Lerp(P(150, 96, 84), .35), "e") end
	mas(2, CF(0, -.08, -.66) * A(.25, 0, 0), V(.19, .34, .24), PI:Lerp(P(214, 140, 118), .3), "e")
	-- cuello y botones
	mas(1, CF(0, 1.02, -.03), V(.98, .24, .92), NE2, "c", MA.Fabric) mas(1, CF(0, 1.06, -.03), V(.90, .22, .86), BC, "c", MA.SmoothPlastic) mas(1, CF(0, 1.02, -.47), V(.30, .20, .10), BC, "b", MA.SmoothPlastic)
	for i = 0, 6 do mas(1, CF(0, .72 - i * .27, -.50), V(.10, .10, .08), P(20, 20, 26), "e") end
	mas(1, CF(0, .15, -.51), V(.09, .62, .07), OR, "b", MA.Metal) mas(1, CF(0, .28, -.51), V(.34, .09, .07), OR, "b", MA.Metal) for s = -1, 1, 2 do mas(1, CF(s * .22, .72, -.505) * A(0, 0, s * .32), V(.035, .62, .03), OR, "b", MA.Metal) end
	-- la esclavina y la faja
	for s = -1, 1, 2 do mas(1, CF(s * .66, .78, 0) * A(0, 0, s * -.30), V(1.10, .46, 1.18), NE2, "e", MA.Fabric) mas(s == 1 and 3 or 4, CF(0, .72, 0), V(1.16, .80, 1.14), NE2, "e", MA.Fabric) end
	mas(1, CF(0, -.62, 0), V(1.98, .30, 1.06), P(54, 34, 52), "b", MA.Fabric) mas(1, CF(-.52, -1.20, -.53) * A(0, 0, .04), V(.26, 1.10, .06), P(54, 34, 52), "b", MA.Fabric)
	-- la falda de la sotana: dos paños por pierna y uno del torso
	for k = 5, 6 do mas(k, CF(0, .05, 0), V(1.10, 1.96, 1.16), NE, "b", MA.Fabric) mas(k, CF(0, -.62, 0), V(1.18, .86, 1.28), NE, "b", MA.Fabric) mas(k, CF(0, -.96, -.30), V(.74, .22, 1.10), P(26, 22, 24), "e", MA.SmoothPlastic) end
	mas(1, CF(0, -1.30, .10), V(1.96, 1.30, 1.10), NE, "b", MA.Fabric) mas(1, CF(0, -1.70, .28) * A(-.10, 0, 0), V(1.90, 1.90, .96), NE2, "b", MA.Fabric)
	-- puños y manos
	for k = 3, 4 do mas(k, CF(0, -.74, 0), V(1.06, .14, 1.06), BC, "b", MA.Fabric) mas(k, CF(0, -.62, 0), V(1.12, .30, 1.12), NE2, "b", MA.Fabric) mas(k, CF(0, -.92, 0), V(1.0, .34, 1.0), PI, "b", MA.SmoothPlastic) end
	m.Parent = padre C.mover(o, nil) return o
end
-- ── LA CAJA: redonda, de cartón forrado, con su cinta. La tapa va aparte
function M.caja(padre)
	local q = { m = Instance.new("Model"), b = {}, bc = {}, t = {}, tc = {} } q.m.Name = "Caja"
	local CR, TA, TU, IN = P(222, 202, 164), P(120, 78, 48), P(38, 128, 126), P(120, 42, 46):Lerp(P(60, 30, 34), .4)
	local function pon(L, Lc, c, t, co, f, mt) local p, r = pieza({ c, t, co, f, mt }) p.Parent = q.m L[#L + 1] = p Lc[#Lc + 1] = r end
	local R = 1.10
	for i = 0, 15 do local a = i / 16 * 2 * pi pon(q.b, q.bc, CF(cos(a) * R, 0, sin(a) * R) * A(0, -a, 0), V(.08, .92, .45), if i % 2 == 0 then CR else CR:Lerp(TA, .28), "b", MA.Fabric) pon(q.b, q.bc, CF(cos(a) * (R + .03), -.36, sin(a) * (R + .03)) * A(0, -a, 0), V(.08, .12, .47), TA, "b", MA.Leather) end
	pon(q.b, q.bc, CF(0, -.43, 0), V(R * 2.02, .08, R * 2.02), TA, "c", MA.Leather) pon(q.b, q.bc, CF(0, -.34, 0), V(R * 1.94, .10, R * 1.94), P(196, 188, 176), "c", MA.Fabric)
	for i = 0, 8 do local a = i * 2.4 pon(q.b, q.bc, CF(cos(a) * .55, -.22 + .05 * sin(i * 3), sin(a) * .55) * A(sin(i) * .4, a, cos(i) * .4), V(.95, .20, .62), P(214, 208, 198):Lerp(P(176, 168, 160), (i % 3) * .3), "e", MA.Fabric) end -- papel de seda
	pon(q.t, q.tc, CF(0, .10, 0), V(R * 2.16, .08, R * 2.16), CR, "c", MA.Fabric)
	for i = 0, 15 do local a = i / 16 * 2 * pi pon(q.t, q.tc, CF(cos(a) * R * 1.06, 0, sin(a) * R * 1.06) * A(0, -a, 0), V(.07, .24, .48), TA, "b", MA.Leather) end
	pon(q.t, q.tc, CF(0, .15, 0), V(R * 2.17, .03, .26), TU, "b", MA.Fabric) pon(q.t, q.tc, CF(0, .15, 0), V(.26, .032, R * 2.17), TU, "b", MA.Fabric)
	for s = -1, 1, 2 do pon(q.t, q.tc, CF(s * .26, .24, 0) * A(0, s * .3, s * .35), V(.50, .20, .28), TU, "e", MA.Fabric) pon(q.t, q.tc, CF(s * .16, .19, .30) * A(0, s * -.35, 0), V(.16, .035, .52), TU:Lerp(P(14, 60, 64), .4), "b", MA.Fabric) end pon(q.t, q.tc, CF(0, .24, 0), V(.17, .17, .19), TU:Lerp(P(255, 255, 255), .15), "e", MA.Fabric)
	q.m.Parent = padre return q
end
function M.poneCaja(q, a, b)
	local P_, L = {}, {} for i, p in q.b do P_[#P_ + 1] = p L[#L + 1] = if a then a * q.bc[i] else LEJOS end for i, p in q.t do P_[#P_ + 1] = p L[#L + 1] = if b then b * q.tc[i] else LEJOS end workspace:BulkMoveTo(P_, L, Enum.BulkMoveMode.FireCFrameChanged)
end
return M
