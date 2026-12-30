--!optimize 2
-- cuero2 cuero3 cuero4
-- LOS DECORADOS de las escenas: piezas de verdad, armadas una sola vez al cargar, con su material, su sombra y sus lámparas.
-- Se guardan sin poner; la toma que los pide los trae a su lugar y al cambiar de toma se van. No chocan con nadie.
local M = {}
local V, CF, A, P = Vector3.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, pi, min, max, abs, floor, clamp, rad = math.sin, math.cos, math.pi, math.min, math.max, math.abs, math.floor, math.clamp, math.rad
local MT = Enum.Material
local LIS, MAD, TAB, LAD, HOR, MET, TEL, CUE, GOM, NEO, VID, YES, PIE, PAS, DIA = MT.SmoothPlastic, MT.Wood, MT.WoodPlanks, MT.Brick, MT.Concrete, MT.Metal, MT.Fabric, MT.Leather, MT.Rubber, MT.Neon, MT.Glass, MT.Plaster, MT.Rock, MT.Grass, MT.DiamondPlate
local Li, W = game:GetService("Lighting"), workspace
local BL = P(255, 255, 255)
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function mez(a, b, u) return a + (b - a) * u end
local donde
local HE, L = {}, nil
local marca = os.clock()
local function aire() if os.clock() - marca > .004 then task.wait() marca = os.clock() end end
M.HE = HE
local SINS = { estadio = true, costa = true }

----------------------------------------------------------------- herramientas para modelar
local PARA = A(0, 0, pi / 2) -- el cilindro de Roblox viene acostado: así queda parado
local function pon(o, cf)
	o.Anchored = true o.CanCollide = false o.CanQuery = false o.CanTouch = false o.Parent = L.m
	local n = #L.p + 1 L.p[n] = o L.c[n] = cf if L.g then local g = L.gr[L.g] or {} L.gr[L.g] = g g[#g + 1] = o L.gi[L.g] = L.gi[L.g] or {} table.insert(L.gi[L.g], n) end
	if n % 12 == 0 then aire() end
	return o
end
local function pieza(cf, t, c, m, tr, re, som) -- bloque
	local o = Instance.new("Part") o.Size = t o.Color = c o.Material = m or LIS o.TopSurface = Enum.SurfaceType.Smooth o.BottomSurface = Enum.SurfaceType.Smooth
	if tr then o.Transparency = tr end if re then o.Reflectance = re end if som == false then o.CastShadow = false end
	return pon(o, cf)
end
local function cuna(cf, t, c, m) local o = Instance.new("WedgePart") o.Size = t o.Color = c o.Material = m or LIS o.TopSurface = Enum.SurfaceType.Smooth o.BottomSurface = Enum.SurfaceType.Smooth return pon(o, cf) end
local function cil(cf, alto, d, c, m, tr, re, som) local o = pieza(cf * PARA, V(alto, d, d), c, m, tr, re, som) o.Shape = Enum.PartType.Cylinder return o end -- parado
local function bola(cf, d, c, m, tr, re) local o = pieza(cf, V(d, d, d), c, m, tr, re) o.Shape = Enum.PartType.Ball return o end
local function ovalo(cf, t, c, m, tr, re) local o = pieza(cf, t, c, m, tr, re) local s = Instance.new("SpecialMesh") s.MeshType = Enum.MeshType.Sphere s.Parent = o return o end
local function tubo(a, b, d, c, m, som) local v = b - a local o = pieza(CF():Lerp(CF(), 0), V(max(.05, v.Magnitude), d, d), c, m or MET, nil, nil, som) o.Shape = Enum.PartType.Cylinder L.c[#L.c] = CFrame.lookAt((a + b) / 2, b, if abs(v.Unit.Y) > .98 then V(1, 0, 0) else V(0, 1, 0)) * A(0, pi / 2, 0) return o end
local function viga(a, b, w, t, c, m, giro) local v = b - a return pieza(CFrame.lookAt((a + b) / 2, b, if abs(v.Unit.Y) > .98 then V(1, 0, 0) else V(0, 1, 0)) * A(0, 0, giro or 0), V(w, t, v.Magnitude), c, m) end
local function aro(cf, r, g, n, c, m, c2) for i = 0, n - 1 do local a, b = i / n * 2 * pi, (i + 1) / n * 2 * pi tubo(cf * V(cos(a) * r, sin(a) * r, 0), cf * V(cos(b) * r, sin(b) * r, 0), g, if c2 and i % 4 < 2 then c2 else c, m) end end
local function soga(a, b, d, c, n, comba, m) local u0 = a for i = 1, n do local u = i / n local q = a:Lerp(b, u) - V(0, comba * 4 * u * (1 - u), 0) tubo(u0, q, d, c, m or TEL, false) u0 = q end end
local function caja(x0, x1, y0, y1, z0, z1, c, m, tr, re, som) return pieza(CF((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), V(x1 - x0, y1 - y0, z1 - z0), c, m, tr, re, som) end
local function estrella(cf, R, g, c, m) -- cinco puntas, en el plano XY de cf
	local ri = R * .40 local d, b = ri * cos(pi / 5), ri * sin(pi / 5) local H = R - d
	for i = 0, 4 do local q = cf * A(0, 0, i * 2 * pi / 5) for s = -1, 1, 2 do cuna(q * CF(s * b / 2, d + H / 2, 0) * A(0, s * -pi / 2, 0), V(g, H, b), c, m).CastShadow = false end end
	cil(cf * A(pi / 2, 0, 0), g * 1.04, ri * 1.90, c, m, 0, 0, false)
end
local function vario(c, i, k, cuanto) local q = 1 + (h(i, k) - .5) * (cuanto or .25) return Color3.new(min(1, c.R * q), min(1, c.G * q), min(1, c.B * q)) end
local function foco(nom, a, b, c, alc, fz, ang, som) -- una lámpara de verdad: alumbra desde a hacia b y hace sombra
	local o = pieza(CFrame.lookAt(a, b, if abs((b - a).Unit.Y) > .98 then V(1, 0, 0) else V(0, 1, 0)), V(.2, .2, .2), BL, LIS, 1, 0, false) local s = Instance.new("SpotLight") s.Face = Enum.NormalId.Front s.Color = c s.Range = alc s.Brightness = fz s.Angle = ang s.Shadows = som ~= false s.Parent = o local g = L.lz[nom] or {} L.lz[nom] = g g[#g + 1] = { s, fz } return o
end
local function punto(nom, p, c, alc, fz) local o = pieza(CF(p), V(.2, .2, .2), BL, LIS, 1, 0, false) local s = Instance.new("PointLight") s.Color = c s.Range = alc s.Brightness = fz s.Shadows = false s.Parent = o local g = L.lz[nom] or {} L.lz[nom] = g g[#g + 1] = { s, fz } end
local function dentroDe(base, f) local n = #L.c f() for i = n + 1, #L.c do L.c[i] = base * L.c[i] end end

----------------------------------------------------------------- piezas que se repiten
local MA1, MA2, MA3 = P(150, 98, 56), P(122, 76, 42), P(88, 54, 32)
local CU, CUO, CR = P(152, 34, 36), P(104, 20, 24), P(226, 216, 196)
local AC, ACO, NG = P(168, 174, 186), P(92, 98, 110), P(34, 36, 42)
local function guanteQuieto(cf, c, e) ovalo(cf, V(1.05, 1.25, 1.15) * e, c, CUE) ovalo(cf * CF(.42 * e, .05 * e, -.32 * e), V(.45, .85, .5) * e, c, CUE) cil(cf * CF(0, .72 * e, 0), .55 * e, .82 * e, c, CUE) cil(cf * CF(0, .98 * e, 0), .16 * e, .88 * e, CR, TEL) ovalo(cf, V(1.08, .06, 1.18) * e, CR, CUE) end
local function bolsa(cf, c, largo, d) -- cuelga del origen
	for i = 0, 3 do local a = i * pi / 2 + .6 local p, q = cf * V(0, 0, 0), cf * V(cos(a) * d * .42, -1.45, sin(a) * d * .42) for k = 0, 5 do local x = p:Lerp(q, (k + .5) / 6) ovalo(CFrame.lookAt(x, q) * A(0, 0, k % 2 * pi / 2), V(.05, .13, .30), AC, MET, 0, .1) end bola(CF(q), .16, AC, MET) end
	bola(cf, .26, AC, MET) cil(cf * CF(0, -1.62 - largo / 2, 0), largo, d, c, CUE) ovalo(cf * CF(0, -1.62 - largo, 0), V(d, .5, d), vario(c, 1, 2, .3), CUE) ovalo(cf * CF(0, -1.62, 0), V(d * .98, .30, d * .98), P(40, 24, 24), CUE)
	for i = 0, 5 do local a = i / 6 * 2 * pi + .2 pieza(cf * A(0, a, 0) * CF(0, -1.62 - largo / 2, d / 2 - .005), V(.05, largo, .04), P(70, 10, 16), CUE) end
	for i, y in { -1.82, -1.62 - largo * .34, -1.62 - largo * .66, -1.42 - largo } do cil(cf * CF(0, y, 0), if i == 1 or i == 4 then .30 else .24, d * 1.03, if i == 1 or i == 4 then P(38, 28, 30) else CR, if i == 1 or i == 4 then CUE else TEL) end
	for i = 1, 7 do pieza(cf * A(0, pi + .02 * i, 0) * CF(0, -2.2 - .19 * i * largo / 2, d / 2 + .01), V(.22, .045, .04), P(236, 222, 196), TEL) end
end
local function mancuerna(cf, e, c) tubo(cf * V(-.42 * e, 0, 0), cf * V(.42 * e, 0, 0), .10, AC, MET) for s = -1, 1, 2 do tubo(cf * V(s * .24 * e, 0, 0), cf * V(s * .46 * e, 0, 0), .42 * e, c, GOM) tubo(cf * V(s * .46 * e, 0, 0), cf * V(s * .52 * e, 0, 0), .20 * e, AC, MET) end end
local function lampara(x, y, z, techo) tubo(V(x, y + .5, z), V(x, techo, z), .05, NG, MET, false) cil(CF(x, y + .42, z), .34, .42, NG, MET) for i = 0, 3 do cil(CF(x, y + .22 - i * .12, z), .13, .62 + i * .36, P(38, 74, 66), MET) end bola(CF(x, y - .16, z), .42, P(255, 232, 178), NEO) end

local MAL
local function malla(n, cf, t, c, m, tr) MAL = MAL or game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Instinto"):WaitForChild("Mallas") local o = MAL:FindFirstChild(n) if not o then return nil end o = o:Clone() o.Size = t o.Color = c o.Material = m or LIS o.Transparency = tr or 0 return pon(o, cf) end
M.h, M.pieza, M.cuna, M.cil, M.bola, M.ovalo, M.tubo, M.viga, M.soga, M.caja, M.vario, M.foco, M.punto, M.malla, M.estrella = h, pieza, cuna, cil, bola, ovalo, tubo, viga, soga, caja, vario, foco, punto, malla, estrella
----------------------------------------------------------------- 1 · EL GIMNASIO: barrio, ladrillo, madera gastada y sol de la tarde por los ventanales
local function gimnasio()
	local Z, T = 13, 14.6
	caja(-20, 20, -.6, -.12, -12, 13, P(60, 40, 28), LIS)
	for i = 0, 31 do local x = -20 + (i + .5) * 1.25 local z = -12 - 5 * h(i, 11) local k = 0 while z < 13 do k += 1 local l = 6 + 5 * h(i * 7 + k, 12) local a, b = max(z, -12), min(z + l, 13) if b > a + .1 then pieza(CF(x, -.06 - .012 * h(i * 7 + k, 14), (a + b) / 2), V(1.23, .12, b - a - .03), vario(MA1:Lerp(MA2, h(i * 7 + k, 13)), i * 7 + k, 15, .22), MAD, 0, .04) end z += l end end
	-- ventanales: la pared tiene los huecos de verdad, así el sol entra y dibuja el piso
	local XV, w, y0, y1 = { -7.2, 2, 11.2 }, 2.9, 4.3, 11.6
	caja(-20, 20, 0, 3.1, Z - .1, Z + .7, P(52, 82, 74), TAB) caja(-20, 20, 3.1, 3.34, Z - .42, Z + .7, MA1, MAD) caja(-20, 20, 0, .42, Z - .24, Z, MA3, MAD) for i = 0, 26 do caja(-20 + i * 1.5, -19.94 + i * 1.5, .42, 3.1, Z - .15, Z, P(34, 56, 50), LIS) end
	local LA = P(158, 92, 66) caja(-20, 20, 3.34, y0, Z, Z + .7, LA, LAD) caja(-20, 20, y1, T + 1, Z, Z + .7, LA, LAD) local x0 = -20 for i = 1, 4 do local x1 = if XV[i] then XV[i] - w else 20 caja(x0, x1, y0, y1, Z, Z + .7, LA, LAD) x0 = if XV[i] then XV[i] + w else 20 end
	for _, x in { -11.7, -2.6, 6.6, 15.6 } do caja(x - .75, x + .75, 3.34, T, Z - .45, Z, vario(LA, x, 3, .2), LAD) caja(x - .95, x + .95, T - .7, T, Z - .62, Z, P(206, 190, 164), YES) caja(x - .9, x + .9, 3.34, 3.75, Z - .56, Z, P(206, 190, 164), YES) end
	for i, x in XV do
		caja(x - w - .35, x + w + .35, y0 - .34, y0, Z - .5, Z + .75, P(196, 184, 164), HOR) caja(x - w - .35, x + w + .35, y1, y1 + .5, Z - .16, Z + .75, P(196, 184, 164), HOR)
		local FE = P(44, 52, 54) for s = -1, 1, 2 do caja(x + s * w - .13, x + s * w + .13, y0, y1, Z + .15, Z + .45, FE, MET) end caja(x - w, x + w, y0, y0 + .22, Z + .15, Z + .45, FE, MET) caja(x - w, x + w, y1 - .22, y1, Z + .15, Z + .45, FE, MET)
		for q = 1, 3 do local a = x - w + q * w * 2 / 4 caja(a - .06, a + .06, y0, y1, Z + .2, Z + .4, FE, MET) end for q = 1, 4 do local a = y0 + q * (y1 - y0) / 5 caja(x - w, x + w, a - .05, a + .05, Z + .2, Z + .4, FE, MET) end
		for a = 0, 3 do for b = 0, 4 do local n = i * 31 + a * 5 + b caja(x - w + a * w / 2, x - w + (a + 1) * w / 2, y0 + b * (y1 - y0) / 5, y0 + (b + 1) * (y1 - y0) / 5, Z + .28, Z + .32, P(232, 216, 184):Lerp(P(196, 168, 128), h(n, 21)), VID, .35 + .40 * h(n, 22), 0, false) end end
	end
	caja(-40, 40, -4, 26, Z + 9, Z + 9.4, P(172, 146, 112), NEO, 0, 0, false) for i = 0, 11 do local x, a = -34 + i * 6.2, 3 + 5 * h(i, 31) caja(x - 2.6, x + 2.6, -4, a + 2, Z + 7.6, Z + 8, P(138, 108, 80), NEO, 0, 0, false) end -- la calle, a contraluz
	-- costados y fondo
	for s = -1, 1, 2 do caja(s * 20 - .4, s * 20 + .4, 3.1, T + 1, -12, Z, LA, LAD) caja(s * 20 - .55, s * 20 + .55, 0, 3.1, -12, Z, P(52, 82, 74), TAB) caja(s * 20 - .75, s * 20 + .75, 3.1, 3.34, -12, Z, MA1, MAD) end caja(-20, 20, 0, T + 1, -12.8, -12, P(120, 84, 66), LAD)
	-- techo: tablas y cerchas de hierro
	caja(-20, 20, T + .6, T + 1, -12, Z + .7, P(84, 58, 40), TAB) for i = 0, 3 do local z = -8 + i * 6 for _, y in { T - 1.5, T + .4 } do caja(-20, 20, y - .12, y + .12, z - .16, z + .16, P(54, 60, 64), MET) end for k = 0, 15 do local a = -20 + k * 2.5 tubo(V(a, if k % 2 == 0 then T - 1.5 else T + .4, z), V(a + 2.5, if k % 2 == 0 then T + .4 else T - 1.5, z), .14, P(54, 60, 64), MET) end end
	tubo(V(-20, 12.4, 9.6), V(20, 12.4, 9.6), .9, P(150, 150, 146), MET) for i = 0, 7 do cil(CF(-17.5 + i * 5, 12.4, 9.6) * A(0, 0, pi / 2), .16, 1.0, P(120, 122, 120), MET) end
	for _, q in { { -9, 9.6, 2 }, { 0, 10.4, 7.5 }, { 9, 9.6, 2 }, { 8, 10.4, 10 }, { -13, 10.2, 8 } } do lampara(q[1], q[2], q[3], T) end
	-- el ring del rincón (sale a la derecha del cuadro)
	caja(-20, -6.2, 0, 1.3, 3.6, 12.4, P(36, 52, 96), TEL) caja(-20, -6.0, 1.3, 1.5, 3.4, 12.4, P(196, 204, 214), TEL) caja(-20, -6.12, 1.02, 1.3, 3.52, 12.4, P(134, 54, 54), TEL) for i = 0, 9 do caja(-19.4 + i * 1.4, -19.3 + i * 1.4, 0, 1.02, 3.52, 3.6, P(24, 36, 72), TEL) end
	for _, q in { { -6.7, 4.1, P(164, 38, 42) }, { -6.7, 11.8, P(232, 232, 228) } } do cil(CF(q[1], 3.6, q[2]), 6.0, .42, AC, MET, 0, .08) for a = -1, 1 do cil(CF(q[1], 4.1, q[2]) * A(0, rad(if q[2] < 8 then -45 else 45), 0) * CF(a * .26, 0, if q[2] < 8 then .34 else -.34), 3.6, .46, q[3], CUE) end bola(CF(q[1], 6.7, q[2]), .62, P(210, 172, 84), MET, 0, .15) end
	for j = 0, 3 do local y = 2.6 + j * 1.05 local c = if j % 2 == 0 then P(134, 54, 54) else P(236, 232, 224) soga(V(-6.7, y, 4.1), V(-20, y, 4.1), .17, c, 4, .06) soga(V(-6.7, y, 4.1), V(-6.7, y, 11.8), .17, c, 3, .05) soga(V(-6.7, y, 11.8), V(-20, y, 11.8), .17, c, 3, .05) end for _, x in { -11, -15.4 } do tubo(V(x, 2.6, 4.1), V(x, 5.75, 4.1), .09, CR, TEL) end
	pieza(CF(-9.2, 5.35, 4.1) * A(0, .02, .03), V(1.7, 1.5, .24), P(232, 240, 244), TEL) pieza(CF(-9.2, 4.86, 3.97), V(1.7, .16, .06), P(58, 112, 196), TEL) -- una toalla en la soga
	-- bolsas colgadas en fila
	caja(5.6, 19, 11.0, 11.3, 7.2, 7.6, ACO, MET) for _, x in { 6.4, 12.4, 18.4 } do tubo(V(x, 11.2, 7.4), V(x, T, 7.4), .2, ACO, MET) end bolsa(CF(7.4, 11, 7.4) * A(.03, .4, .02), P(48, 52, 60), 4.4, 1.7) bolsa(CF(11, 11, 7.4) * A(0, 1.1, -.03), CU, 4.0, 1.6) bolsa(CF(14.8, 11, 7.4) * A(.02, 2, 0), P(156, 104, 60), 4.6, 1.75)
	-- mancuernero, pelotas, banco y soga
	for _, y in { .75, 1.75 } do caja(3.2, 9.6, y - .08, y + .08, 11.4, 12.5, NG, MET) for i = 0, 5 do mancuerna(CF(3.9 + i * 1.02, y + .30, 11.95) * A(0, pi / 2, 0), 1.0 + .10 * (i % 3), if y > 1 then P(150, 44, 46) else NG) end end for _, x in { 3.2, 9.6 } do for _, z in { 11.4, 12.5 } do caja(x - .08, x + .08, 0, 2.2, z - .08, z + .08, NG, MET) end end
	for i, q in { { 1.4, .72, 11.6, 1.44, P(134, 82, 46) }, { -.4, .62, 11.9, 1.24, P(120, 34, 34) }, { .5, 1.62, 11.8, 1.0, P(84, 92, 84) } } do bola(CF(q[1], q[2], q[3]), q[4], q[5], CUE) for a = 0, 2 do ovalo(CF(q[1], q[2], q[3]) * A(.3 * i, a * pi / 3, .4), V(.05, q[4] * 1.012, q[4] * 1.012), P(30, 22, 20), CUE) end end
	caja(-4.9, -1.5, 1.05, 1.24, 10.6, 11.8, MA1, MAD) for _, x in { -4.6, -1.8 } do caja(x - .1, x + .1, 0, 1.05, 10.7, 11.7, MA3, MAD) end pieza(CF(-3.9, 1.33, 11.2) * A(0, .3, 0), V(1.0, .18, .7), P(238, 238, 232), TEL) pieza(CF(-3.86, 1.49, 11.2) * A(0, .22, 0), V(.96, .16, .66), P(74, 130, 206), TEL) cil(CF(-2.3, 1.62, 11.3), .76, .32, P(120, 186, 232), VID, .25) cil(CF(-2.3, 2.06, 11.3), .14, .18, P(240, 240, 240), LIS) guanteQuieto(CF(-3.0, 1.62, 11.1) * A(1.3, .4, .3), P(52, 96, 190), .62)
	-- estante de copas
	caja(-1.0, 5.0, 3.34, 3.46, 12.1, 12.7, MA2, MAD) for i = 0, 4 do local x, e = -.4 + i * 1.2, .8 + .35 * h(i, 41) local c = if i == 2 then P(236, 196, 96) elseif i % 2 == 0 then P(214, 170, 78) else P(196, 202, 214) caja(x - .22, x + .22, 3.46, 3.68, 12.22, 12.62, P(48, 32, 26), MAD) cil(CF(x, 3.68 + .22 * e, 12.42), .44 * e, .12, c, MET, 0, .2) ovalo(CF(x, 3.70 + .66 * e, 12.42), V(.52, .62, .52) * e, c, MET, 0, .2) cil(CF(x, 3.70 + .96 * e, 12.42), .06, .56 * e, c, MET, 0, .2) for s = -1, 1, 2 do ovalo(CF(x + s * .30 * e, 3.72 + .70 * e, 12.42), V(.10, .34, .08) * e, c, MET, 0, .2) end end
	-- pared: guantes colgados, cuadros, reloj, sogas de saltar
	for _, q in { { -2.6, 7.2, P(128, 48, 48) }, { 6.6, 6.6, P(48, 96, 196) }, { 15.6, 7, P(196, 150, 60) } } do cil(CF(q[1], q[2] + 1.2, 12.42) * A(pi / 2, 0, 0), .3, .16, AC, MET) for s = -1, 1, 2 do guanteQuieto(CF(q[1] + s * .42, q[2], 12.0) * A(0, .4 * s, .16 * s), q[3], .84) tubo(V(q[1], q[2] + 1.2, 12.3), V(q[1] + s * .34, q[2] + .8, 12.05), .05, CR, TEL, false) end end
	cil(CF(-11.7, 9.6, 12.42) * A(pi / 2, 0, 0), .24, 1.7, NG, MET) cil(CF(-11.7, 9.6, 12.34) * A(pi / 2, 0, 0), .24, 1.46, P(240, 232, 212), LIS) pieza(CF(-11.7, 9.86, 12.2) * A(0, 0, .2), V(.07, .56, .03), NG) pieza(CF(-11.5, 9.6, 12.2) * A(0, 0, 1.3), V(.05, .7, .03), NG)
	for i, q in { { -2.6, 5.0, 1.15, 1.45 }, { 6.6, 9.6, 1.2, 1.6 }, { -2.6, 10.2, 1.2, 1.5 }, { 15.6, 10, 1.2, 1.6 }, { -11.7, 6.3, 1.2, 1.7 } } do caja(q[1] - q[3] / 2 - .1, q[1] + q[3] / 2 + .1, q[2] - q[4] / 2 - .1, q[2] + q[4] / 2 + .1, 12.38, 12.5, P(46, 30, 22), MAD) caja(q[1] - q[3] / 2, q[1] + q[3] / 2, q[2] - q[4] / 2, q[2] + q[4] / 2, 12.34, 12.4, P(224, 196, 146), LIS)
		local c = P(94, 60, 44) ovalo(CF(q[1], q[2] + .32, 12.34), V(.24, .28, .04), c) ovalo(CF(q[1], q[2] - .10, 12.34), V(.44, .62, .04), c) for s = -1, 1, 2 do ovalo(CF(q[1] + s * .27, q[2] + .10 - .1 * (i % 2) * s, 12.33) * A(0, 0, s * .5), V(.22, .22, .05), P(150, 40, 36)) ovalo(CF(q[1] + s * .14, q[2] - .5, 12.34) * A(0, 0, s * .2), V(.15, .5, .04), c) end end
	for i = 0, 2 do local x = 14.4 + i * .5 soga(V(x, 5.6, 12.2), V(x + .22, 5.6, 12.2), .06, if i == 1 then CU else NG, 8, 1.4, GOM) end caja(14.1, 16.1, 5.6, 5.8, 12.1, 12.45, MA2, MAD)
	-- casilleros, espejo y colchoneta
	for i = 0, 4 do local z = -9 + i * 2.05 caja(19, 20, 0, 7.4, z, z + 1.95, if i % 2 == 0 then P(62, 104, 122) else P(54, 92, 110), MET) for k = 0, 2 do caja(18.94, 19, 6.2 + k * .22, 6.3 + k * .22, z + .5, z + 1.45, P(30, 52, 62), LIS) end caja(18.9, 19, 3.6, 4.1, z + 1.6, z + 1.72, AC, MET) end
	caja(18.9, 19.3, 3.6, 10.6, 3, 11.6, P(180, 196, 204), VID, .15, .35) for _, z in { 3, 7.3, 11.6 } do caja(18.8, 19.4, 3.4, 10.8, z - .12, z + .12, MA3, MAD) end
	caja(9.2, 15.6, 0, .30, 2.0, 5.6, P(44, 80, 150), CUE) caja(9.2, 15.6, .30, .33, 3.7, 3.9, P(232, 232, 226), LIS) caja(-20, -14, 0, 6.8, -4, -3.4, P(62, 104, 122), MET)
	-- luz: el sol raso, el rebote cálido y una lámpara de frente
	for i, x in XV do foco("sol", V(x + 1, 11, Z + 2.6), V(x - 3, 0, -1), P(255, 206, 134), 40, 1.5, 62) end foco("cara", V(5.5, 8.6, -9), V(0, 3, 2), P(255, 226, 188), 30, 1.15, 74) punto("bajo", V(-5, 3, -5), P(255, 176, 118), 22, .35) for _, q in { { -9, 9, 2 }, { 9, 9, 2 }, { 0, 9.6, 7.5 } } do punto("lamp", V(q[1], q[2], q[3]), P(255, 208, 140), 15, .5) end
end
-- el protector de cabeza, de cuero acolchado sobre su pie de madera
local function casco()
	local R1, R2 = P(134, 52, 50), P(98, 34, 34)
	ovalo(CF(0, -.16, -.34), V(1.60, 1.76, 1.78), P(26, 14, 16), TEL) ovalo(CF(0, .1, .45), V(2.24, 2.12, 1.9), R2, CUE)
	for i = -2, 2 do ovalo(A(0, 0, -i * .40) * CF(0, .20, .10), V(.60, 2.02, 2.34), vario(R1, i, 51, .12), CUE) end -- la corona, en gajos
	for i = -3, 3 do ovalo(A(0, i * .36, 0) * CF(0, .60, -.98), V(.86, .60, .46), vario(R1, i, 52, .10), CUE) ovalo(A(0, i * .36, 0) * CF(0, .72, -1.18), V(.30, .04, .05), P(236, 150, 140), CUE, .35) end
	for i = -3, 3 do tubo(A(0, (i - .5) * .36, 0) * V(0, .28, -1.12), A(0, (i + .5) * .36, 0) * V(0, .28, -1.12), .07, CR, CUE) end
	for s = -1, 1, 2 do
		ovalo(CF(s * .92, -.18, -.62) * A(.12, s * .5, s * .10), V(.50, 1.25, .74), R1, CUE) ovalo(CF(s * .74, -.62, -.86) * A(.3, s * .4, -s * .32), V(.48, .74, .56), vario(R1, s, 53, .1), CUE) ovalo(CF(s * .99, -.30, -.90) * A(.12, s * .5, s * .10), V(.07, .62, .12), P(230, 140, 130), CUE, .5)
		local g = CF(s * 1.12, .04, .18) * A(0, pi / 2, 0) aro(g, .34, .16, 12, R2, CUE) cil(g * A(pi / 2, 0, 0), .10, .56, P(24, 14, 16), TEL) for k = 0, 2 do bola(g * CF(.14 * cos(k * 2.1), .14 * sin(k * 2.1), s * .06), .09, P(90, 60, 58), MET) end bola(CF(s * 1.06, -.58, -.24), .16, P(214, 190, 120), MET, 0, .2)
		pieza(CF(s * .56, -1.10, -.42) * A(.1, 0, s * .68), V(.96, .30, .09), P(36, 28, 30), CUE)
	end
	pieza(CF(0, -1.38, -.42) * A(.1, 0, 0), V(.62, .34, .12), P(36, 28, 30), CUE) aro(CF(.22, -1.38, -.52), .17, .05, 8, P(214, 190, 120), MET) for i = 0, 4 do for s = -1, 1, 2 do tubo(V(-s * .16, 1.20 - .02 * i * i, .42 - .26 * i), V(s * .16, 1.21 - .02 * i * i, .30 - .26 * i), .05, CR, TEL) end end
	cil(CF(0, -1.7, .15), 1.3, .30, MA1, MAD) cil(CF(0, -1.12, .15), .20, .95, MA2, MAD) cil(CF(0, -2.42, .15), .16, .70, MA2, MAD) cil(CF(0, -2.9, .15), 1.1, .36, MA1, MAD)
	for i, o in L.p do o.Size *= .74 L.c[i] = CF(L.c[i].Position * .74) * L.c[i].Rotation end
end
local function pie() cil(CF(0, .16, .15), .32, 2.0, MA2, MAD) cil(CF(0, .36, .15), .12, 1.7, MA1, MAD) for i = 0, 2 do local a = i * 2.094 cuna(CF(0, .64, .15) * A(0, a, 0) * CF(0, 0, .46), V(.14, .5, .7), MA3, MAD) end end
local function pesada() bolsa(CF(), CU, 4.1, 1.95) for i = 0, 2 do cil(CF(0, -3.55 - .27 * i, 0) * A(.02 * (i - 1), 0, .015), .24, 1.985, P(150, 152, 156), TEL) end ovalo(CF(.42, -3.1, -.86), V(.16, 2.4, .10), P(255, 140, 132), CUE, .45) end
local function plataforma() -- la tarima de la pera
	for i = -3, 3 do local w = 2 * (2.65 ^ 2 - (i * .72) ^ 2) ^ .5 pieza(CF(i * .72, 5.62, 0), V(.70, .30, w), vario(MA1, i, 61, .2), MAD) end aro(CF(0, 5.60, 0) * A(pi / 2, 0, 0), 2.66, .26, 22, MA3, MAD) for i = 0, 10 do local a = i / 11 * 2 * pi cil(CF(cos(a) * 2.35, 5.45, sin(a) * 2.35), .06, .14, AC, MET) end
	for s = -1, 1, 2 do viga(V(s * 1.3, 5.95, -2.2), V(s * 1.3, 5.95, 12.8), .24, .24, ACO, MET) viga(V(s * 1.3, 5.9, .5), V(s * 1.3, 9.4, 12.6), .16, .16, ACO, MET) end viga(V(-1.5, 5.92, 0), V(1.5, 5.92, 0), .30, .22, ACO, MET)
	cil(CF(0, 5.36, 0), .22, .80, AC, MET, 0, .1) cil(CF(0, 5.20, 0), .22, .30, ACO, MET, 0, .1) bola(CF(0, 5.08, 0), .24, AC, MET, 0, .1)
end
local function pera() ovalo(CF(0, -1.28, 0), V(1.36, 1.72, 1.36), P(146, 44, 38), CUE) ovalo(CF(0, -.62, 0), V(.78, 1.22, .78), P(146, 44, 38), CUE) for i = 0, 3 do ovalo(CF(0, -1.28, 0) * A(0, i * pi / 4, 0), V(.045, 1.74, 1.385), P(74, 14, 16), CUE) end cil(CF(0, -.12, 0), .16, .20, NG, CUE) ovalo(CF(.30, -1.44, -.52), V(.22, .62, .12), P(255, 176, 160), CUE, .4) end

----------------------------------------------------------------- 2 · EL RING: tarima, faldón, lona con sus roces, esquineros y sogas. El mismo en el estadio y en la calle
local RZ, RR, ALTO = -3.4, 9.6, 2.4
M.ALTO = ALTO
local function ring()
	local K = 11.4 local AZ, AZO, RJ = P(44, 92, 178), P(24, 44, 98), P(128, 48, 48)
	caja(-K, K, -.62, -.10, RZ - K, RZ + K, P(70, 58, 48), TAB) caja(-K + .5, K - .5, -ALTO, -.6, RZ - K + .5, RZ + K - .5, P(12, 14, 22), LIS)
	caja(-K, K, -.10, -.03, RZ - K, RZ + K, AZO, TEL) caja(-RR + .5, RR - .5, -.05, 0, RZ - RR + .5, RZ + RR - .5, AZ, TEL)
	for s = -1, 1, 2 do local q = RR - .5 caja(s * q - .13, s * q + .13, -.05, .012, RZ - q, RZ + q, CR, TEL) caja(-q, q, -.05, .012, RZ + s * q - .13, RZ + s * q + .13, CR, TEL) caja(-q, q, -.05, .006, RZ + s * 3.2 - .03, RZ + s * 3.2 + .03, P(30, 66, 136), TEL) end
	-- el dibujo del centro: anillo, disco y estrella
	cil(CF(0, -.02, RZ), .062, 7.4, CR, TEL, 0, 0, false) cil(CF(0, -.018, RZ), .068, 6.9, P(32, 70, 146), TEL, 0, 0, false) cil(CF(0, -.016, RZ), .072, 5.9, P(214, 60, 56), TEL, 0, 0, false) cil(CF(0, -.014, RZ), .076, 5.6, P(32, 70, 146), TEL, 0, 0, false)
	estrella(CF(0, .022, RZ) * A(-pi / 2, 0, 0), 2.45, .03, P(240, 232, 210), TEL)
	for i = 1, 46 do local x, z, l = (h(i, 901) - .5) * 1.75 * RR, (h(i, 902) - .5) * 1.75 * RR, .5 + 2.6 * h(i, 903) ^ 2 pieza(CF(x, .006, RZ + z) * A(0, h(i, 904) * 6, 0), V(.04 + .08 * h(i, 905), .02, l), if i % 3 == 0 then P(26, 56, 120) else P(120, 156, 214), TEL, .35 + .3 * h(i, 906), 0, false) end
	for i = 1, 12 do cil(CF((h(i, 911) - .5) * 14, -.004, RZ + (h(i, 912) - .5) * 14), .03, .5 + 1.5 * h(i, 913), P(26, 58, 124), TEL, .55, .06, false) end
	for i = 1, 6 do pieza(CF((h(i, 921) - .5) * 15, .008, RZ + (h(i, 922) - .5) * 15) * A(0, h(i, 923) * 3, 0), V(.5, .02, 1.7), P(150, 156, 166), TEL, 0, 0, false) end
	-- faldón con pliegues
	for q = 0, 3 do dentroDe(CF(0, 0, RZ) * A(0, q * pi / 2, 0), function()
		L.g = "lado" .. q for i = 0, 18 do local x = -K + (i + .5) * 2 * K / 19 local d = if i % 2 == 0 then .07 else -.03 pieza(CF(x, -1.36, K + d) * A(-.02, 0, 0), V(2 * K / 19 + .06, 2.06, .12), if i % 2 == 0 then P(28, 50, 112) else P(20, 38, 90), TEL) end
		caja(-K - .1, K + .1, -.40, .0, K - .1, K + .16, RJ, TEL) caja(-K - .12, K + .12, -.24, -.16, K + .1, K + .20, CR, TEL) caja(-K - .05, K + .05, -2.34, -2.22, K, K + .18, P(212, 170, 84), TEL)
		for _, x in { -5.6, 0, 5.6 } do cil(CF(x, -1.30, K + .15) * A(pi / 2, 0, 0), .06, 1.36, CR, TEL) cil(CF(x, -1.30, K + .17) * A(pi / 2, 0, 0), .06, 1.18, RJ, TEL) estrella(CF(x, -1.30, K + .21), .50, .05, CR, TEL) end
		-- sogas de este lado, forradas, con sus dos ataduras
		for j = 0, 3 do local y = 1.25 + 1.12 * j L.g = "soga" .. q soga(V(-RR + .35, y, RR), V(RR - .35, y, RR), .19, if j == 0 then P(48, 100, 214) elseif j == 1 or j == 3 then P(238, 236, 228) else P(138, 54, 54), 6, .10) for s = -1, 1, 2 do tubo(V(s * (RR - .35), y, RR), V(s * (RR - 1.15), y - .02, RR), .27, P(28, 32, 44), CUE) tubo(V(s * (RR - .1), y, RR), V(s * (RR - .42), y, RR), .12, AC, MET) end end
		for _, x in { -3.4, 3.4 } do tubo(V(x, 1.2, RR), V(x, 4.62, RR), .10, P(228, 226, 218), TEL, false) end
	end) end
	for a = -1, 1, 2 do for b = -1, 1, 2 do L.g = "esq" .. a .. b
		local col = if a == b then (if a > 0 then P(136, 48, 50) else P(38, 88, 208)) else P(234, 234, 238) local x, z = a * RR, RZ + b * RR
		cil(CF(x, 1.55, z), 7.9, .56, P(176, 182, 194), MET, 0, .08) cil(CF(x, .10, z), .3, 1.1, ACO, MET) cil(CF(x, 5.54, z), .16, .78, P(214, 176, 92), MET, 0, .15) ovalo(CF(x, 5.78, z), V(.62, .56, .62), P(226, 188, 104), MET, 0, .15)
		local g = CF(x, 0, z) * A(0, math.atan2(a, b), 0) for q = -1, 1 do cil(g * CF(q * .34, 2.98, -.42 + .08 * abs(q)), 3.9, .52, col, CUE) end for _, y in { 1.35, 2.45, 3.55, 4.65 } do pieza(g * CF(0, y, -.42), V(1.14, .09, .62), vario(col, y, 3, .5), CUE) end cil(g * CF(0, 4.98, -.42), .14, .8, vario(col, 2, 3, .4), CUE)
	end end L.g = nil
	-- escalera, banquitos, balde y botella en las esquinas de cada uno
	for s = -1, 1, 2 do dentroDe(CF(s * 6.9, 0, RZ + s * (K + .2)) * A(0, if s > 0 then 0 else pi, 0), function()
		L.g = if s > 0 then "lado0" else "lado2" for i = 0, 3 do caja(-1.3, 1.3, -ALTO + .1 + i * .56, -ALTO + .22 + i * .56, 2.3 - i * .62, 3.0 - i * .62, P(140, 146, 158), DIA) end for e = -1, 1, 2 do viga(V(e * 1.3, -ALTO, 2.9), V(e * 1.3, -.2, .2), .10, .34, ACO, MET) tubo(V(e * 1.3, -ALTO + .3, 2.7), V(e * 1.3, -ALTO + 3.2, 2.7), .11, AC, MET) tubo(V(e * 1.3, 0, .4), V(e * 1.3, 2.9, .4), .11, AC, MET) tubo(V(e * 1.3, -ALTO + 3.2, 2.7), V(e * 1.3, 2.9, .4), .11, AC, MET) end
	end) local c = if s > 0 then P(132, 50, 50) else P(40, 88, 200) local x, z = s * (K - .85), RZ + s * (K - 2.6) L.g = if s > 0 then "lado1" else "lado3" cil(CF(x, 1.0, z), .20, 1.15, c, CUE) cil(CF(x, .86, z), .10, 1.2, AC, MET) for i = 0, 3 do local a = i * pi / 2 + .7 tubo(V(x + cos(a) * .4, .85, z + sin(a) * .4), V(x + cos(a) * .55, 0, z + sin(a) * .55), .08, AC, MET) end cil(CF(x, .36, z - s * 1.5), .72, .66, P(206, 210, 216), MET, 0, .1) cil(CF(x, .66, z - s * 1.5), .06, .60, P(120, 190, 226), VID, .2) pieza(CF(x, .70, z - s * 1.2) * A(.5, .2, 0), V(.66, .05, .7), CR, TEL) cil(CF(x + .1, .36, z - s * 2.3), .60, .26, P(110, 180, 230), VID, .3) cil(CF(x + .1, .70, z - s * 2.3), .12, .15, c, LIS) end
	L.g = nil
	-- la estructura de arriba con sus tachos de luz
	L.g = "techo" local Y, Q = 16.4, 13.6 local FE = P(120, 126, 138)
	local function tira(a, b, n) local d = (b - a) local u = d.Unit local x = if abs(u.Y) > .9 then V(1, 0, 0) else V(0, 1, 0) local y = u:Cross(x).Unit local E = { x * .42 + y * .42, x * .42 - y * .42, -x * .42 - y * .42, -x * .42 + y * .42 } for k = 1, 4 do tubo(a + E[k], b + E[k], .15, FE, MET) end for i = 0, n - 1 do local p, q = a + d * (i / n), a + d * ((i + 1) / n) for k = 1, 3, 2 do local e, f = E[k], E[k % 4 + 1] if i % 2 == 1 then e, f = f, e end tubo(p + e, q + f, .09, FE, MET) end end end
	for s = -1, 1, 2 do tira(V(-Q, Y, RZ + s * Q), V(Q, Y, RZ + s * Q), 12) tira(V(s * Q, Y, RZ - Q), V(s * Q, Y, RZ + Q), 12) for e = -1, 1, 2 do tira(V(s * Q, -ALTO, RZ + e * Q), V(s * Q, Y, RZ + e * Q), 9) caja(s * Q - 1.1, s * Q + 1.1, -ALTO, -ALTO + .3, RZ + e * Q - 1.1, RZ + e * Q + 1.1, ACO, DIA) end end
	for i = 0, 15 do local l, u = floor(i / 4), ((i % 4) + .5) / 4 * 2 - 1 local p = if l == 0 then V(u * Q, Y - .8, RZ - Q) elseif l == 1 then V(u * Q, Y - .8, RZ + Q) elseif l == 2 then V(-Q, Y - .8, RZ + u * Q) else V(Q, Y - .8, RZ + u * Q) local g = CFrame.lookAt(p, V(u * 3, 0, RZ)) * A(-pi / 2, 0, 0) cil(g * CF(0, 0, 0), 1.0, .84, NG, MET) cil(g * CF(0, .34, 0), .5, .98, NG, MET) cil(g * CF(0, .60, 0), .04, .82, if i % 4 == 1 then P(255, 226, 168) else P(255, 246, 226), NEO, 0, 0, false) for e = -1, 1, 2 do pieza(g * CF(e * .54, -.1, 0), V(.06, .7, .16), ACO, MET) end end
	for s = -1, 1, 2 do for e = -1, 1, 2 do foco("ring", V(s * Q * .55, Y - 1.4, RZ + e * Q * .55), V(-s * 2, 0, RZ - e * 1.5), if s == e then P(255, 240, 214) else P(222, 234, 255), 40, 3.4, 78) end end
	L.g = nil
end

----------------------------------------------------------------- 3 · EL ESTADIO: gradas llenas, pasillo, pantallas, y las dos alas de reflectores
local FOC = {}
local function estadio()
	local PI = -ALTO caja(-70, 70, PI - .4, PI, -70, 40, P(20, 26, 40), HOR, 0, .10) for s = -1, 1, 2 do caja(s * 15.4 - .15, s * 15.4 + .15, PI, PI + .03, -30, 20, P(60, 110, 200), NEO, .35, 0, false) end
	local ROP = { P(58, 74, 124), P(104, 70, 96), P(50, 98, 124), P(126, 112, 104), P(80, 90, 116), P(136, 66, 72) }
	local function grada(base, n, filas, sem, hueco) dentroDe(base, function()
		local w = n * 1.75 / 2
		for f = 0, filas - 1 do local y, z = PI + 1.3 + f * 1.25, -f * 2.0 caja(-w, w, PI, y, z - 1.0, z + 1.0, if f % 2 == 0 then P(52, 60, 84) else P(42, 50, 72), HOR) caja(-w, w, y - .06, y + .02, z + .92, z + 1.02, P(52, 90, 168), NEO, if f % 3 == 0 then .25 else .7, 0, false)
			for i = 0, n - 1 do local x = (i - (n - 1) / 2) * 1.75 local k = sem + f * 40 + i if hueco and abs(x) < 3 then continue end
				caja(x - .62, x + .62, y, y + .42, z - .5, z + .3, P(24, 44, 92), LIS) if h(k, 71) < .90 then local a = y + .42 + (if h(k, 72) > .82 then .7 else 0) local gx = x + (h(k, 73) - .5) * .3 ovalo(CF(gx, a + .72, z - .1) * A(-.1, (h(k, 76) - .5) * .8, (h(k, 74) - .5) * .2), V(1.15, 1.5, .85), ROP[1 + floor(h(k, 75) * 6) % 6], TEL) bola(CF(gx + (h(k, 74) - .5) * .2, a + 1.75, z), .80, P(196, 152, 132):Lerp(P(104, 78, 74), h(k, 77)), LIS)
					if h(k, 78) > .72 then for s = -1, 1, 2 do tubo(V(gx + s * .5, a + 1.1, z), V(gx + s * (.6 + .3 * h(k, 79)), a + 2.4, z + .2), .26, P(96, 72, 70), LIS, false) end end end end end
		for s = -1, 1, 2 do local x = s * (w + .3) viga(V(x, PI + 2.6, 1), V(x, PI + 2.6 + filas * 1.25, 1 - filas * 2), .4, 2.4, P(26, 32, 48), HOR) end
		for i = 0, n do local x = -w + i * 1.75 if not (hueco and abs(x) < 3) then tubo(V(x, PI + 1.3, 1.1), V(x, PI + 2.5, 1.1), .09, AC, MET, false) end end if hueco then for s = -1, 1, 2 do tubo(V(s * 3, PI + 2.5, 1.1), V(s * w, PI + 2.5, 1.1), .12, AC, MET) end else tubo(V(-w, PI + 2.5, 1.1), V(w, PI + 2.5, 1.1), .12, AC, MET) end
	end) end
	grada(CF(0, 0, -23), 20, 8, 1000, true) grada(CF(-30, 0, -15) * A(0, rad(48), 0), 13, 8, 3000) grada(CF(30, 0, -15) * A(0, rad(-48), 0), 13, 8, 5000)
	-- el pasillo por donde se entra
	caja(-2.6, 2.6, PI, PI + 5.2, -31, -30.6, P(150, 190, 255), NEO, .1, 0, false) for s = -1, 1, 2 do caja(s * 2.8 - .25, s * 2.8 + .25, PI, PI + 5.6, -31, -22, P(30, 38, 58), HOR) end caja(-3.1, 3.1, PI + 5.2, PI + 5.9, -31, -29, P(30, 38, 58), HOR) caja(-2.2, 2.2, PI, PI + .05, -30, -15.5, P(130, 26, 34), TEL)
	-- vallas y mesa del jurado
	for i = -3, 3 do caja(i * 4.2 - 1.9, i * 4.2 + 1.9, PI, PI + 1.7, -17.2, -16.9, P(22, 40, 92), LIS) caja(i * 4.2 - 1.9, i * 4.2 + 1.9, PI + 1.2, PI + 1.34, -16.88, -16.84, P(120, 170, 255), NEO, .2, 0, false) end
	-- pantallas y telas largas
	for s = -1, 1, 2 do dentroDe(CF(s * 27, 17, -44) * A(0, -s * .45, 0), function() caja(-8, 8, -4.6, 4.6, -.6, 0, P(16, 20, 32), MET) caja(-7.4, 7.4, -4, 4, 0, .06, P(20, 38, 84), NEO, 0, 0, false) for i = 0, 6 do caja(-7.4, 7.4, -4 + i * 1.2, -3.86 + i * 1.2, .06, .1, P(48, 84, 160), NEO, .5, 0, false) end cil(CF(0, 0, .1) * A(pi / 2, 0, 0), .06, 5.4, P(206, 220, 246), NEO, .1, 0, false) cil(CF(0, 0, .12) * A(pi / 2, 0, 0), .08, 4.7, P(20, 38, 84), NEO, 0, 0, false) estrella(CF(0, 0, .2), 1.95, .06, P(206, 220, 246), NEO) end) end
	for i = -4, 4 do if abs(i) > 0 then local x = i * 7.4 local c = if i % 2 == 0 then P(150, 28, 38) else P(30, 62, 148) caja(x - 1.3, x + 1.3, 14.5, 23, -47, -46.8, c, TEL) cuna(CF(x - .65, 13.85, -46.9) * A(0, -pi / 2, 0) * A(pi, 0, 0), V(.2, 1.3, 1.3), c, TEL) cuna(CF(x + .65, 13.85, -46.9) * A(0, pi / 2, 0) * A(pi, 0, 0), V(.2, 1.3, 1.3), c, TEL) end end
	caja(-70, 70, PI, 44, -52, -51, P(14, 18, 30), HOR) for i = -5, 5 do viga(V(i * 7, 30 - abs(i) * .6, -51), V(i * 3.4, 40, 24), .7, 1.3, P(40, 48, 68), MET) end for i = 0, 4 do caja(-60, 60, 31 + i * 1.6, 31.5 + i * 1.6, -46 + i * 13, -45.4 + i * 13, P(34, 42, 60), MET) end
	-- las dos alas en V
	for s = -1, 1, 2 do
		local function lugar(i) return V(s * (2.2 + i * 2.15), 9.5 + i * 1.75, -24 + i * .5) end
		for _, e in { V(0, .9, -1.3), V(0, -.9, -1.3), V(0, 0, -2.4) } do tubo(lugar(.3) + e, lugar(9.8) + e, .20, P(110, 118, 134), MET) end for i = 0, 18 do local a, b = lugar(.3 + i * .5), lugar(.8 + i * .5) tubo(a + (if i % 2 == 0 then V(0, .9, -1.3) else V(0, -.9, -1.3)), b + (if i % 2 == 0 then V(0, -.9, -1.3) else V(0, .9, -1.3)), .11, P(110, 118, 134), MET) tubo(a + V(0, .9, -1.3), b + V(0, 0, -2.4), .09, P(96, 104, 120), MET) end
		for i = 1, 9 do local g = CFrame.lookAt(lugar(i), V(0, 3, 2)) * A(-pi / 2, 0, 0) cil(g * CF(0, -.35, 0), 1.1, 1.75, NG, MET) cil(g * CF(0, -1.0, 0), .5, 1.2, NG, MET) cil(g * CF(0, .2, 0), .16, 2.0, P(66, 72, 86), MET) for k = 0, 3 do local a = k * pi / 2 + pi / 4 pieza(g * CF(cos(a) * 1.0, .62, sin(a) * 1.0) * A(0, -a + pi / 2, 0) * A(.35, 0, 0), V(1.2, .9, .05), NG, MET) end local o = cil(g * CF(0, .27, 0), .10, 1.6, P(40, 46, 60), LIS, 0, 0, false) FOC[#FOC + 1] = o end
	end
	for s = -1, 1, 2 do for _, i in { 2.5, 6.5 } do foco("alas", V(s * (2.2 + i * 2.15), 9.5 + i * 1.75, -22), V(0, 2.4, 0), P(206, 226, 255), 58, 2.6, 34) end end for _, x in { -26, 0, 26 } do foco("gente", V(x, 26, -12), V(x * 1.05, 4, -34), P(126, 156, 226), 60, 2.6, 80, false) end
end
function M.prende(i, on) local o = FOC[i] if o and o:GetAttribute("on") ~= on then o:SetAttribute("on", on) o.Color = P(40, 46, 60):Lerp(P(244, 249, 255), on) o.Material = if on > .1 then NEO else LIS end end

----------------------------------------------------------------- 4 · EL MUELLE al atardecer
local function gaviota(cf, e) ovalo(cf, V(.42, .40, .95) * e, P(240, 238, 232), LIS) ovalo(cf * CF(0, .24 * e, -.42 * e), V(.30, .32, .34) * e, P(246, 244, 238), LIS) cuna(cf * CF(0, .22 * e, -.68 * e) * A(0, pi, 0), V(.09, .09, .22) * e, P(236, 160, 60), LIS) for s = -1, 1, 2 do ovalo(cf * CF(s * .18 * e, .05 * e, .16 * e) * A(.1, 0, 0), V(.12, .30, .92) * e, P(150, 156, 168), LIS) tubo(cf * V(s * .08 * e, -.18 * e, 0), cf * V(s * .08 * e, -.42 * e, 0), .05 * e, P(236, 160, 60), LIS) end end
local function farol(x, z, y) local FE = P(44, 40, 48) cil(CF(x, y + .3, z), .6, .9, FE, MET) cil(CF(x, y + .75, z), .3, .62, FE, MET) cil(CF(x, y + 4.4, z), 7.4, .28, FE, MET) for _, a in { 2.2, 5.2, 7.6 } do cil(CF(x, y + a, z), .16, .46, FE, MET) end cil(CF(x, y + 8.2, z), .2, .9, FE, MET) for i = 0, 3 do local a = i * pi / 2 + pi / 4 tubo(V(x + cos(a) * .38, y + 8.3, z + sin(a) * .38), V(x + cos(a) * .54, y + 9.5, z + sin(a) * .54), .07, FE, MET) end cil(CF(x, y + 8.9, z), 1.1, .78, P(255, 220, 150), NEO, .05, 0, false) cil(CF(x, y + 9.6, z), .16, 1.3, FE, MET) ovalo(CF(x, y + 9.7, z), V(1.1, .7, 1.1), FE, MET) bola(CF(x, y + 10.15, z), .26, FE, MET) end
local function velero(x, y, z, e, c, cv) ovalo(CF(x, y, z), V(1.6, 1.4, 6) * e, c, LIS) cil(CF(x, y + 4 * e, z), 8 * e, .16 * e, MA3, MAD) cuna(CF(x, y + 4.2 * e, z + 1.5 * e) * A(0, 0, 0) * A(0, pi, 0), V(.08 * e, 6.6 * e, 2.7 * e), cv, TEL) cuna(CF(x, y + 3.6 * e, z - 1.2 * e), V(.08 * e, 5.4 * e, 2.0 * e), cv, TEL) end
local function muelle()
	local G = P(126, 92, 74) for i = 0, 37 do local z = -19 + i * 1.0 pieza(CF(4.4 + .12 * (h(i, 81) - .5), -.03 + .03 * h(i, 82), z) * A(.008 * (h(i, 83) - .5), .006 * (h(i, 84) - .5), 0), V(15.0, .24, .93), vario(G:Lerp(P(104, 78, 70), h(i, 85)), i, 86, .34), MAD) for _, x in { -2.5, 3.4, 9.6 } do cil(CF(x, .10 + .03 * h(i, 82), z - .2), .03, .09, P(60, 52, 54), MET) cil(CF(x, .10 + .03 * h(i, 82), z + .2), .03, .09, P(60, 52, 54), MET) end end
	for s = -1, 1, 2 do caja(-3, 12, -.15, .09, s * 19.5 + min(0, s * 60), s * 19.5 + max(0, s * 60), G, TAB) end for _, x in { -2.6, 3.4, 9.6 } do caja(x - .2, x + .2, -.9, -.15, -80, 80, P(74, 54, 48), MAD) end caja(-3.36, -2.84, .02, .44, -80, 80, P(96, 66, 54), MAD)
	for i = -9, 9 do local z = i * 4.6 + 1.2 caja(-3.32, -2.88, -4, 2.05, z - .22, z + .22, P(92, 64, 52), MAD) caja(-3.42, -2.78, 2.05, 2.16, z - .32, z + .32, P(110, 78, 62), MAD) cuna(CF(-3.10, 2.24, z - .15), V(.6, .16, .3), P(120, 86, 68), MAD) cuna(CF(-3.10, 2.24, z + .15) * A(0, pi, 0), V(.6, .16, .3), P(120, 86, 68), MAD) if i < 9 then for _, y in { .95, 1.72 } do soga(V(-3.1, y, z + .2), V(-3.1, y, z + 4.4), .13, P(176, 146, 108), 7, if y > 1.2 then .16 else .22) end for _, y in { .95, 1.72 } do cil(CF(-3.1, y, z), .24, .52, P(176, 146, 108), TEL) end end end
	farol(-2.3, 8.0, 0) farol(-2.3, -11.5, 0) farol(-2.3, 27, 0) farol(-2.3, -31, 0)
	aro(CF(-2.72, 1.15, -6.2) * A(0, pi / 2, 0), .62, .30, 16, P(236, 232, 222), LIS, P(206, 52, 46)) -- salvavidas
	caja(-2.3, -.5, .09, 1.5, 4.2, 6.0, P(134, 94, 62), TAB) for _, z in { 4.2, 6.0 } do for _, y in { .2, 1.4 } do caja(-2.36, -.44, y - .12, y + .12, z - .07, z + .07, P(98, 66, 46), MAD) end end for i = 0, 3 do aro(CF(-1.4, 1.62 + .13 * i, 5.1) * A(pi / 2, 0, .3 * i), .62 - .03 * i, .15, 12, P(186, 156, 116), TEL) end cil(CF(-1.4, .85, 7.0), 1.5, 1.2, P(118, 78, 52), TAB) for _, y in { .4, 1.3 } do cil(CF(-1.4, y, 7.0), .12, 1.26, P(70, 66, 70), MET) end
	for _, q in { { -2.2, -3.4 }, { -2.2, 13 } } do cil(CF(q[1], .45, q[2]), .8, .5, P(52, 48, 56), MET) ovalo(CF(q[1], .92, q[2]), V(.86, .36, .86), P(60, 56, 64), MET) for i = 0, 2 do aro(CF(q[1], .28 + .13 * i, q[2]) * A(pi / 2, 0, i), .34, .13, 9, P(186, 156, 116), TEL) end end soga(V(-2.5, .5, -3.4), V(-9, -1.2, -9), .13, P(186, 156, 116), 6, .5)
	for i, q in { { -9, -9.5, 1.9 }, { -10.4, -10.4, 1.2 }, { -9.6, 11.5, 2.3 }, { -11, 12.4, 1.5 } } do cil(CF(q[1], q[3] - 3, q[2]) * A(.02 * i, 0, .03), 6, .8, P(84, 60, 52), MAD) cil(CF(q[1], q[3] - .3, q[2]), .24, .88, P(176, 146, 108), TEL) if i % 2 == 1 then gaviota(CF(q[1], q[3] + .44, q[2]) * A(0, 1.2 * i, 0), 1.0) end end gaviota(CF(-3.1, 2.72, -8) * A(0, .7, 0), .9)
	velero(-84, -.6, -34, 1.5, P(66, 34, 44), P(255, 206, 156)) velero(-112, -.6, 34, 1.7, P(60, 32, 46), P(246, 186, 140)) velero(-66, -.8, 25, .8, P(74, 36, 42), P(255, 214, 166))
	for i = 1, 16 do local z = -210 + i * 26 local a = 9 + 13 * h(i, 91) ovalo(CF(-260 - 30 * h(i, 92), -3, z), V(40, a * 2 * (.35 + abs(z) / 240), 56), P(124, 60, 82):Lerp(P(168, 84, 88), h(i, 93)), LIS) end cil(CF(-236, 14, 118), 22, 5, P(150, 80, 88), LIS) cil(CF(-236, 27, 118), 4, 3.4, P(255, 220, 160), NEO) cil(CF(-236, 30, 118), 2.4, 5.4, P(110, 54, 74), LIS)
	foco("sol", V(-30, 9, -2), V(4, 1, 0), P(255, 164, 84), 60, 1.7, 60) foco("frente", V(15, 8, -9), V(0, 3, 0), P(255, 196, 178), 30, .50, 60) punto("farol", V(-2.3, 8.2, 8), P(255, 206, 130), 16, .8)
end

----------------------------------------------------------------- 5 · EL BOTE, tabla por tabla, y la costa del fondo
local function bote()
	local N = 9 local function ancho(u) return 1.30 + .42 * sin(pi * min(1, u * 1.25) * .62) - 1.62 * max(0, (u - .52) / .48) ^ 2.1 end
	local function pt(s, u, v) return V(s * max(.06, ancho(u) * (.66 + .34 * v ^ .7)), .02 + 1.24 * v + .52 * u ^ 3 + .10 * (1 - u) ^ 3, 3.9 - 8.7 * u - .30 * v * u ^ 4) end
	local M1, M2, M3, AZ = P(190, 138, 84), P(142, 96, 56), P(104, 68, 40), P(46, 100, 206)
	for s = -1, 1, 2 do for k = 0, 4 do for i = 0, N - 1 do local a, b, c, d = pt(s, i / N, k / 5), pt(s, (i + 1) / N, k / 5), pt(s, i / N, (k + 1) / 5), pt(s, (i + 1) / N, (k + 1) / 5) local m = (a + b + c + d) / 4 local up = ((c + d) - (a + b)).Unit local f = ((b + d) - (a + c)).Unit pieza(CFrame.lookAt(m, m + f, up) * CF(-s * .02 * k, 0, 0), V(.10, (c - a).Magnitude * 1.16, ((b + d) - (a + c)).Magnitude / 2 + .05), if k == 3 then AZ elseif k == 4 then CR else vario(M1, k * 20 + i, 95, .12), if k > 2 then LIS else MAD) end end
		for i = 0, N - 1 do local a, b = pt(s, i / N, 1) + V(s * .03, .06, 0), pt(s, (i + 1) / N, 1) + V(s * .03, .06, 0) viga(a, b, .30, .13, M2, MAD) end for i = 1, 7 do local u = i / 8.4 local a, b, c = pt(s, u, .02), pt(s, u, .5), pt(s, u, .98) viga(a - V(s * .10, -.05, 0), b - V(s * .10, 0, 0), .13, .10, M3, MAD) viga(b - V(s * .10, 0, 0), c - V(s * .10, 0, 0), .13, .10, M3, MAD) end
		cil(CF(s * 1.74, 1.42, -.55), .12, .34, AC, MET, 0, .1) for q = -1, 1, 2 do tubo(V(s * 1.74, 1.42, -.55 + q * .13), V(s * 1.74, 1.72, -.55 + q * .15), .07, AC, MET) end end
	for i = -2, 2 do viga(V(i * .40, .17, 3.7), V(i * .30, .17, -3.0), .37, .08, vario(M2, i, 96, .2), MAD) end viga(V(0, -.05, 3.9), V(0, .02, -4.3), .22, .26, M3, MAD) viga(V(0, 0, -4.2), V(0, 1.98, -5.1), .24, .26, M3, MAD) bola(CF(0, 2.04, -5.12), .22, P(190, 156, 84), MET, 0, .15)
	pieza(CF(0, .74, 3.92) * A(-.10, 0, 0), V(2.55, 1.26, .14), M1, MAD) pieza(CF(0, 1.36, 3.98), V(2.8, .14, .30), M2, MAD) pieza(CF(0, .96, 4.02) * A(-.10, 0, 0), V(2.4, .24, .10), AZ, LIS)
	for _, z in { .35, 2.7, -2.3 } do local w = ancho((3.9 - z) / 8.7) * .92 for q = -1, 1 do pieza(CF(0, .90, z + q * .30), V(w * 2, .13, .28), vario(M2, z * 9 + q, 97, .18), MAD) end for s = -1, 1, 2 do cuna(CF(s * (w - .22), 1.12, z) * A(0, -s * pi / 2, 0), V(.12, .34, .4), M3, MAD) end end
	for i = 0, 3 do aro(CF(.05, .30 + .11 * i, -3.35) * A(pi / 2, 0, i), .40 - .03 * i, .12, 10, P(214, 190, 146), TEL) end cil(CF(.72, .52, 1.55), .62, .58, P(206, 60, 52), LIS) cil(CF(.72, .84, 1.55), .05, .52, P(60, 20, 20), LIS) pieza(CF(-.55, .36, 1.6) * A(0, .4, 0), V(.95, .34, .62), P(74, 112, 84), CUE) pieza(CF(-.55, .55, 1.6) * A(0, .4, 0), V(.99, .07, .66), P(220, 216, 200), LIS) aro(CF(-1.0, .86, 3.3) * A(.4, .5, 0), .40, .19, 14, P(238, 234, 224), LIS, P(206, 52, 46)) pieza(CF(0, 1.06, .35), V(1.5, .20, .84), P(206, 66, 58), TEL)
end
local function costa()
	local function lejos(c, d) return c:Lerp(P(150, 196, 226), clamp(d / 520, 0, .72)) end
	local function isla(x, z, n, r, alto, sem) for i = 1, n do local a, q = h(i, sem) * 6.283, h(i, sem + 1) ^ .6 local px, pz, e = x + cos(a) * r * q, z + sin(a) * r * .35 * q, .5 + .7 * (1 - q) ovalo(CF(px, -3, pz) * A(0, h(i, sem + 2) * 3, 0), V(r * .75 * e, alto * 2 * e, r * .5 * e), lejos(P(74, 132, 66):Lerp(P(46, 104, 62), h(i, sem + 3)), z), PAS) for k = 1, 5 do local b = h(i * 9 + k, sem + 4) * 6.283 local s = 3.4 + 3.6 * h(i * 9 + k, sem + 5) ovalo(CF(px + cos(b) * r * .22 * e, alto * e * (.62 + .22 * h(i * 9 + k, sem + 6)), pz - r * .08 * e + sin(b) * r * .1 * e), V(s, s * 1.15, s), lejos(P(44, 104, 50):Lerp(P(96, 150, 66), h(i * 9 + k, sem + 7)), z), PAS) end end for i = 1, n do local a = i / n * 2 - 1 ovalo(CF(x + a * r * 1.15, -1.4, z - r * .30 * (1 - a * a) - 3), V(r * .42, 4.4, 14), lejos(P(236, 214, 164), z * .7), MT.Sand) if i % 2 == 0 then ovalo(CF(x + a * r * 1.2, -.8, z - r * .32 - 6), V(8, 6 + 5 * h(i, sem + 9), 7), lejos(P(128, 120, 116), z * .7), PIE) end end end
	isla(-128, 236, 13, 84, 26, 1100) isla(74, 296, 12, 96, 21, 1200) isla(-16, 420, 9, 120, 30, 1300)
	for i, q in { { -92, 206, 6 }, { -84, 209, 6.6 }, { -102, 210, 7.2 }, { -112, 206, 5.6 } } do caja(q[1] - 2.6, q[1] + 2.6, -1, q[3] - 1.4, q[2] - 2, q[2] + 2, P(240, 236, 226), YES) for s = -1, 1, 2 do cuna(CF(q[1] + s * 1.5, q[3] - .4, q[2]) * A(0, s * -pi / 2, 0), V(4.6, 2, 3), P(206, 104, 78), MT.RoofShingles) end caja(q[1] - .6, q[1] + .6, 1.6, 3, q[2] - 2.1, q[2] - 2, P(74, 120, 160), VID) end
	do local x, z = -58, 214 for i = 0, 5 do cil(CF(x, 5 + i * 4, z), 4, 5.4 - i * .42, if i % 2 == 0 then P(242, 240, 234) else P(214, 70, 62), YES) end cil(CF(x, 27.6, z), .6, 5.2, P(60, 66, 80), MET) cil(CF(x, 29.4, z), 3, 2.6, P(255, 240, 190), NEO) ovalo(CF(x, 31.6, z), V(3.8, 2.8, 3.8), P(206, 62, 56), LIS) ovalo(CF(x, 1, z), V(20, 9, 14), P(134, 124, 118), PIE) end
	velero(38, -.4, 118, 1.3, P(240, 238, 230), P(250, 246, 236)) velero(-30, -.4, 150, 1.1, P(40, 92, 170), P(236, 92, 78)) velero(92, -.4, 190, 1.6, P(236, 232, 222), P(252, 250, 244))
	for _, q in { { -13, 19 }, { 21, 44 } } do cil(CF(q[1], .1, q[2]) * A(.06, 0, .08), 1.1, 1.9, P(214, 58, 50), LIS) cil(CF(q[1], .9, q[2]) * A(.06, 0, .08), .5, 1.6, P(242, 240, 234), LIS) tubo(V(q[1], 1.1, q[2]), V(q[1] - .2, 3.2, q[2] + .1), .14, P(214, 58, 50), MET) bola(CF(q[1] - .2, 3.3, q[2] + .1), .4, P(255, 226, 150), NEO) end
end

----------------------------------------------------------------- traer, llevar y alumbrar
local LISTA = { { "ring", ring }, { "gimnasio", gimnasio }, { "casco", casco }, { "pie", pie }, { "pesada", pesada }, { "plataforma", plataforma }, { "pera", pera }, { "estadio", estadio }, { "muelle", muelle }, { "bote", bote }, { "costa", costa } }
function M.suma(du, n, f) for _, q in LISTA do if q[1] == n then return end end LISTA[#LISTA + 1] = { n, f, du } end
local OCU = false
function M.arma(raiz, du) -- una sola vez, de a poquito, mientras carga el poder
	while OCU do task.wait() end OCU = true donde = raiz or workspace marca = os.clock()
	for _, q in LISTA do if (q[3] or "ippo") == (du or "ippo") and not HE[q[1]] then local m = Instance.new("Model") m.Name = q[1] L = { m = m, p = {}, c = {}, w = {}, gr = {}, gi = {}, lz = {}, no = {}, du = q[3] or "ippo" } local ok, e = xpcall(q[2], debug.traceback) if not ok then warn("PLATOS " .. q[1] .. " " .. tostring(e)) end if SINS[q[1]] then for _, o in L.p do o.CastShadow = false end end HE[q[1]] = L L = nil end end
	OCU = false
end
function M.pide(cual) donde = donde or workspace for _, q in LISTA do if q[1] == cual and not HE[cual] then local antes, ma = L, marca marca = math.huge local m = Instance.new("Model") m.Name = cual L = { m = m, p = {}, c = {}, w = {}, gr = {}, gi = {}, lz = {}, no = {}, du = q[3] or "ippo" } q[2]() if SINS[cual] then for _, o in L.p do o.CastShadow = false end end HE[cual] = L L = antes marca = ma end end return HE[cual] end
local VEZ, CLD = {}, nil -- cada poder barre sólo lo suyo: puede haber dos escenas a la vista
function M.usa(n, R) -- este cuadro usa el decorado n, parado en R
	local q = HE[n] if not q then return nil end q.uso = VEZ[q.du] or 0
	if q.R ~= R then q.R = R local w, c = q.w, q.c for i = 1, #c do w[i] = R * c[i] end W:BulkMoveTo(q.p, w, Enum.BulkMoveMode.FireCFrameChanged) end
	if not q.puesto then q.puesto = true q.m.Parent = donde end
	return q
end
function M.ver(n, g, si) -- muestra u oculta una parte (las sogas del lado de la cámara, por ejemplo)
	local q = HE[n] if not q or not q.gr[g] or q.no[g] == not si then return end q.no[g] = not si for _, o in q.gr[g] do o.LocalTransparencyModifier = if si then 0 else 1 end
end
function M.luz(n, g, k) local q = HE[n] local l = q and q.lz[g] if not l or l.k == k then return end l.k = k for _, z in l do if type(z) == "table" then z[1].Brightness = z[2] * k z[1].Enabled = k > .01 end end end
local TP, TC = {}, {}
function M.tiembla(n, R, amp, t) -- las sogas acusan el golpe
	local q = HE[n] if not q or (amp < .004 and not q.tem) then return end q.tem = amp >= .004 table.clear(TP) table.clear(TC)
	for g = 0, 3 do local gi = q.gi["soga" .. g] if gi and not q.no["soga" .. g] then local d = A(0, g * pi / 2, 0) * V(0, 0, 1) for _, i in gi do local c = q.c[i] TP[#TP + 1] = q.p[i] TC[#TC + 1] = R * (c + d * (amp * sin(t * 46 + g * 1.7 + c.Y * 1.3)) + V(0, amp * .4 * sin(t * 61 + c.Y), 0)) end end end
	if #TP > 0 then W:BulkMoveTo(TP, TC, Enum.BulkMoveMode.FireCFrameChanged) end
end
function M.barre(du) du = du or "ippo" local v = VEZ[du] or 0 VEZ[du] = v + 1 for _, q in HE do if q.du == du and q.puesto and q.uso ~= v then q.puesto = false q.m.Parent = nil end end end
function M.fuera(du) du = du or "ippo" VEZ[du] = (VEZ[du] or 0) + 9 M.barre(du) if CLD == du then M.clima(nil) end end
-- la luz general de cada lugar (a: adentro, o: afuera, b: sol, s: tinte del sol, e: exposición, sol: hacia dónde está)
local C3 = Color3.new
M.CL = {
	gimnasio = { a = C3(.34, .28, .25), o = C3(.34, .28, .25), b = 2.4, s = C3(.26, .10, 0), e = 0, sol = V(.28, .62, .74), den = 0, haz = 0 },
	estadio = { a = C3(.17, .20, .32), o = C3(.17, .20, .32), b = 0, s = C3(0, 0, 0), e = 0, den = 0, haz = 0 },
	muelle = { a = C3(.40, .26, .31), o = C3(.46, .30, .34), b = 2.2, s = C3(.42, .10, 0), e = 0, sol = V(-1, .20, -.12), den = 0, haz = 0 },
	mar = { a = C3(.50, .55, .64), o = C3(.56, .62, .72), b = 2.3, s = C3(.10, .06, 0), e = 0, sol = V(-.55, .80, -.22), den = 0, haz = 0 },
	negro = { a = C3(.16, .18, .28), o = C3(.16, .18, .28), b = 0, s = C3(0, 0, 0), e = 0, den = 0, haz = 0 },
	ring = { a = C3(.34, .36, .48), o = C3(.27, .30, .46), b = .55, s = C3(.02, .02, .05), e = 0, ac = C3(.17, .23, .47), ad = C3(.09, .12, .30), den = .40, haz = 2.2 },
}
local CLA, antes
local function apunta(d) -- pone el sol (que no se ve: el cielo es pintado) para que la sombra caiga como corresponde
	local mb, mh, ml = -2, 12, 0 local function prueba(hh, l) Li.ClockTime = hh Li.GeographicLatitude = l local q = Li:GetSunDirection():Dot(d) if q > mb then mb, mh, ml = q, hh, l end end
	for hh = 6.5, 17.5, 1 do for l = -80, 80, 20 do prueba(hh, l) end end local a, b = mh, ml for i = -3, 3 do for j = -3, 3 do prueba(a + i * .2, b + j * 4) end end Li.ClockTime = mh Li.GeographicLatitude = ml return mb
end
function M.clima(n, R, Ce, du, toma) -- toma: para volver a apuntar el sol en cada corte
	local k = n and n .. (toma or "") if k == CLA then return end CLD = n and (du or "ippo") or nil
	if CLA == nil then antes = { Li.ClockTime, Li.GeographicLatitude } end CLA = k local q = n and M.CL[n] M.Ce = Ce or M.Ce
	if q and q.sol and R then local ok, e = pcall(apunta, R:VectorToWorldSpace(q.sol).Unit) if not ok then warn("PLATOS sol " .. tostring(e)) end elseif antes then Li.ClockTime = antes[1] Li.GeographicLatitude = antes[2] end
	if M.Ce and M.Ce.refresca then M.Ce.plato = q M.Ce.refresca() elseif q then Li.Ambient = q.a Li.OutdoorAmbient = q.o Li.Brightness = q.b Li.ColorShift_Top = q.s Li.ExposureCompensation = q.e end
end
return M
