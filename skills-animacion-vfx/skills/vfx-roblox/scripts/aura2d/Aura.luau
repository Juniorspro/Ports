--!native
--!optimize 2
-- AURA de dibujos 2D, como en los juegos de pelea anime: llamitas dibujadas (núcleo blanco, color, puntas negras que se enrulan) que nacen de cada parte del cuerpo
-- y quedan DETRÁS del personaje (el cuerpo las tapa, lo que sobresale se ve); manchas, rayitos y gotas de tinta que además le pasan por delante.
-- Todo vive en dos planos que miran a la cámara: uno detrás del cuerpo y otro adelante. Son 2 carteles y 3 hojas de dibujos, por eso casi no cuesta nada.
local M = { listo = false, fac = { 1, 1, 1, 1, 1, 1 }, cal = 1 }; local V, CF, C3, U2, V2 = Vector3.new, CFrame.new, Color3.fromRGB, UDim2.fromScale, Vector2.new
local rnd, sin, cos, min, max, exp, clamp, abs, floor = math.random, math.sin, math.cos, math.min, math.max, math.exp, math.clamp, math.abs, math.floor; local pi = math.pi
M.CLASES = { normal = { p = "CIA", q = "AZUL", luz = C3(30, 120, 255), cla = C3(150, 214, 255), t = { 6, 88, 255, 30, 138, 255 } }, fuego = { p = "AMA", q = "ROJ", luz = C3(255, 28, 30), cla = C3(255, 190, 180), t = { 214, 8, 14, 255, 34, 34 } }, sombra = { p = "MOR", q = "VIO", luz = C3(140, 50, 255), cla = C3(220, 180, 255), t = { 92, 10, 226, 140, 50, 255 } }, rayo = { p = "AMA", q = "CIA", luz = C3(255, 196, 20), cla = C3(255, 240, 170), t = { 240, 130, 0, 255, 196, 20 } }, natura = { p = "VER", q = "CIA", luz = C3(20, 220, 110), cla = C3(180, 255, 210), t = { 0, 150, 70, 20, 220, 110 } }, hielo = { p = "CEL", q = "CIA", luz = C3(90, 200, 255), cla = C3(220, 246, 255), t = { 20, 140, 230, 90, 200, 255 } } }
local PAR = { { "Torso", V(2, 2, 1), .18 }, { "Head", V(1.3, 1.25, 1.3), .20 }, { "Left Arm", V(1, 2, 1), .165 }, { "Right Arm", V(1, 2, 1), .165 }, { "Left Leg", V(1, 2, 1), .145 }, { "Right Leg", V(1, 2, 1), .145 } }
local TAM = 24; local D, luz, foco; local I, cl, on, char = 0, nil, false, nil; local pz = {}; local CEL; local capas = {}; local q = { ne = 0, ha = 0, pu = 0, br = 0, ll = 0, mb = 0, mf = 0, rb = 0, rf = 0, go = 0 }; local vivos = {}; local hojas = {} -- hojas[clase] = tres imágenes
local function n(c, p, padre) local o = Instance.new(c); for k, v in p do o[k] = v end; o.Parent = padre; return o end
local function capa(nom, m) local a = n("Part", { Name = nom, Size = V(.2, .2, .2), Transparency = 1, Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, CFrame = CF(0, -200, 0) }, D.caja); local b = n("BillboardGui", { Name = "Dibujos", Adornee = a, AlwaysOnTop = false, LightInfluence = 0, Size = U2(TAM, TAM), ClipsDescendants = false, ResetOnSpawn = false, Enabled = false, ZIndexBehavior = Enum.ZIndexBehavior.Global }, a); pcall(function() b.Brightness = 1.15 end)
	local c = { a = a, b = b, l = {} }; for i = 1, m do c.l[i] = n("ImageLabel", { AnchorPoint = V2(.5, .5), BackgroundTransparency = 1, Visible = false, ImageRectSize = V2(128, 128), Size = U2(.1, .1) }, b) end; return c end
function M.armar(carpeta, d)
	D = { caja = carpeta, Vfx = d.Vfx }; if d.Fx then for _, c in M.CLASES do c.pal = d.Fx[c.p]; c.pal2 = d.Fx[c.q] end end
	luz = n("Part", { Name = "LuzAura", Size = V(.2, .2, .2), Transparency = 1, Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CFrame = CF(0, -200, 0) }, carpeta); foco = n("PointLight", { Range = 12, Brightness = 0, Shadows = false }, luz)
	capas[1] = capa("AuraAtras", 104); capas[2] = capa("AuraDelante", 30); capas[3] = capa("AuraPies", 64); CEL = require(script.Parent:WaitForChild("AuraD")); task.spawn(function() local ok, e = pcall(M.imagenes, "normal"); if not ok then warn("MOV aura: " .. tostring(e)) end end)
end
-- pinta las tres hojas con el color de la clase: de negro a color, a claro, a blanco
local plano = {}
function M.imagenes(clase)
	if hojas[clase] ~= nil then return end; hojas[clase] = false; local Da = require(D.datos or game:GetService("ReplicatedStorage").Ciudad.Datos); local AS = game:GetService("AssetService"); local t = M.CLASES[clase].t; local a1, a2, a3, b1, b2, b3 = table.unpack(t)
	local PX = { { 0, 6, 4, 14 }, { .24, a1 * .32 + 2, a2 * .22, a3 * .36 }, { .46, a1, a2, a3 }, { .56, b1, b2, b3 }, { .72, b1 + (255 - b1) * .42, b2 + (255 - b2) * .46, b3 + (255 - b3) * .46 }, { .86, b1 + (255 - b1) * .84, b2 + (255 - b2) * .86, b3 + (255 - b3) * .88 }, { 1, 255, 255, 255 } }
	local L = table.create(256, 0); local j = 1; for i = 0, 255 do local x = i / 255; while j < #PX - 1 and x > PX[j + 1][1] do j += 1 end; local a, b = PX[j], PX[j + 1]; local f = clamp((x - a[1]) / (b[1] - a[1]), 0, 1); L[i + 1] = floor(a[2] + (b[2] - a[2]) * f + .5) + floor(a[3] + (b[3] - a[3]) * f + .5) * 256 + floor(a[4] + (b[4] - a[4]) * f + .5) * 65536 end
	local H = {}; local W = 1024; local N = W * W
	for h = 1, 3 do local z = plano[h]; if not z then local m = require(script.Parent:WaitForChild("AuraImg" .. h)); z = Da.abrir(m.d, m.n) end
		local p = buffer.create(N * 4); local r, w = buffer.readu8, buffer.writeu32; for y = 0, W - 1 do for i = y * W, y * W + W - 1 do w(p, i * 4, L[r(z, i) + 1] + r(z, N + i) * 16777216) end; if y % 8 == 7 then Da.respira() end end
		local e; for _ = 1, 80 do local ok, x = pcall(function() return AS:CreateEditableImage({ Size = V2(W, W) }) end); if ok and x then e = x; break end; task.wait(.1) end; if not e then warn("MOV aura: sin memoria para los dibujos"); hojas[clase] = nil; return end
		e:WritePixelsBuffer(V2(0, 0), V2(W, W), p); H[h] = Da.fijar(e); task.wait() end
	hojas[clase] = H; M.listo = true
end
local function apaga(x) x.o.Visible = false; x.c.l[#x.c.l + 1] = x.o end
local function limpia() for _, x in vivos do apaga(x) end; table.clear(vivos); for _, c in capas do if c.b.Enabled then c.b.Enabled = false end end end
function M.pon(c, clase, i) if c ~= char then char = c; pz = {}; for k, w in PAR do pz[k] = c and c:FindFirstChild(w[1]) end end; clase = M.CLASES[clase] and clase or "normal"; if M.CLASES[clase] ~= cl then cl = M.CLASES[clase]; M.nom = clase; if hojas[clase] == nil and D then task.spawn(M.imagenes, clase) end end; I = i; if i <= 0 and on then M.saca() end; if i > 0 then on = true end end
function M.saca() on = false; I = 0; limpia(); foco.Brightness = 0; luz.CFrame = CF(0, -200, 0); local h = D.Vfx and D.Vfx.hl; if h then h.OutlineColor = C3(8, 2, 20); h.FillTransparency = 1; h.OutlineTransparency = 0 end end
local pisY = -1e9; local her, atr, fre = V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)
local NE, BL = C3(26, 8, 14), C3(255, 255, 255)
local function va(k, i, T, p, v, tam, rot, vr, al, z, ne) if i == 1 and p.Y - pisY < 1.9 then i = 3 end; local c = capas[i]; local m = #c.l; if m == 0 then return end; local o = c.l[m]; c.l[m] = nil; local e = CEL[k]; e = e[rnd(1, #e)]; o.ZIndex = z; o.ImageColor3 = ne and NE or BL; vivos[#vivos + 1] = { h = her, c = c, o = o, i = i, c0 = e[1], n = e[2], kk = k, t = 0, T = T, p = p - atr + fre * rnd(), v = v, tam = tam, rot = rot, vr = vr, al = al } end
local function az(a, b) return a + (b - a) * rnd() end
local t = 0
function M.paso(dt, cam, pv, s)
	local H = cl and hojas[M.nom]; if not on or not s or not pz[1] or D.Vfx and D.Vfx.nivel < 1 then if #vivos > 0 then limpia() end; return end; t += dt; local E = s.esc or 1; local cf = cam.CFrame; local mira, der, arr = cf.LookVector, cf.RightVector, cf.UpVector; local vr = s.vr or V(0, 0, 0); local sp = vr.Magnitude; local cen = pz[1].Position; local pega = s.gol ~= nil and not M.cine
	luz.CFrame = CF(cen); foco.Color = cl.luz; foco.Brightness = (1.25 + sin(t * 31) * .15 + rnd() * .3) * min(I, 1); local h = D.Vfx and D.Vfx.hl; if h then h.OutlineColor = cl.cla; h.FillColor = cl.luz; h.FillTransparency = 1 - (.20 + .05 * sin(t * 19)) * min(I, 1); h.OutlineTransparency = .45 end; if not H then return end
	-- dónde van los dos planos: justo detrás de lo más lejano del cuerpo y justo delante de lo más cercano
	local a, b = 1e9, 0; for k, w in PAR do local p = pz[k]; if p and (not pv or k == 3 or k == 4) then local c = p.CFrame; local z = (c.Position - cf.Position):Dot(mira); local S = w[2] * (.5 * E); local r = abs(c.RightVector:Dot(mira)) * S.X + abs(c.UpVector:Dot(mira)) * S.Y + abs(c.LookVector:Dot(mira)) * S.Z; a = min(a, z - r); b = max(b, z + r) end end
	local PL = { b + .12, a - .12, 0 }; local pis = s.est == "suelo" and s.p and s.p.Y or -1e9; for k = 5, 6 do if pz[k] then PL[3] = max(PL[3], (pz[k].Position - cf.Position):Dot(mira) + .05) end end; if pis < -1e8 or pv then PL[3] = PL[1] end -- a la altura de las piernas el plano va pegado a ellas: si no, el piso se come el fuego
	 local cz = max((cen - cf.Position):Dot(mira), .6); local cx, cy = (cen - cf.Position):Dot(der) / cz, (cen - cf.Position):Dot(arr) / cz
	-- nacen
	pisY = pis
	local ca = M.cal * (D.Vfx and D.Vfx.cal or 1); local fu = min(I, 1.3) * ca * dt * (1 + min(sp, 60) / 60); q.ll += 122 * fu; q.ne += 17 * fu; q.mb += 48 * fu; q.mf += (pv and 0 or 16) * fu; q.br += 34 * fu; q.ha += 11 * fu; q.pu += (pv and 0 or 9) * fu; q.rb += 7 * fu; q.rf += (pv and 0 or 7) * fu; q.go += 18 * fu; local eT = E * (.62 + .38 * min(I, 1.25)) * (pv and .5 or 1); her = vr * .93; local tras = sp > 6 and -vr.Unit * min(sp / 34, 1) or V(0, 0, 0); atr = her * dt; fre = (her - vr) * dt -- nacen repartidas en el tiempo del cuadro: sin esto, corriendo el fuego aparece adelantado
	local function lugar(f) local k; for _ = 1, 6 do local r = rnd(); k = 6; if pv then k = r < .5 and 3 or 4 else for j = 1, 6 do r -= PAR[j][3]; if r <= 0 then k = j; break end end end; if rnd() < M.fac[k] and pz[k] then break end; k = nil end; if not k then return nil end; local S = PAR[k][2]; local p = pz[k].CFrame * (V(az(-.5, .5) * S.X, az(-.5, .5) * S.Y, az(-.5, .5) * S.Z) * E); local d = p - cen; d = der * d:Dot(der) + arr * (d:Dot(arr) * .6); d = d.Magnitude > .05 and d.Unit or arr; return p + d * (f * E) + tras * (az(0, 1.0) * E), d + tras * .8, k end
	while q.ll >= 1 do q.ll -= 1; if q.ll > 6 then q.ll = 0 end; local p, d = lugar(az(0, .20)); if p then va("ll", 1, az(.40, .66), p, d * (az(.2, .6) * E) + V(0, az(.25, .9) * E, 0), az(1.1, 1.75) * eT, rnd() < .6 and az(-55, 55) or az(0, 360), az(-25, 25), 0, rnd(2, 3)) end end
	while q.ne >= 1 do q.ne -= 1; if q.ne > 3 then q.ne = 0 end; local p, d = lugar(az(.25, .55)); if p then va("ll", 1, az(.40, .62), p, d * (az(.2, .6) * E) + V(0, az(.2, .8) * E, 0), az(1.3, 2.1) * eT, az(0, 360), az(-25, 25), .06, 1, true) end end -- bocanadas negras por afuera
	while q.ha >= 1 do q.ha -= 1; if q.ha > 3 then q.ha = 0 end; local p, d = lugar(.1); if p then va("ha", 1, az(.45, .75), p, V(0, 0, 0), az(3.2, 4.6) * eT, 0, 0, .48, 0) end end
	while q.pu >= 1 do q.pu -= 1; if q.pu > 3 then q.pu = 0 end; local p, _, k = lugar(0); if p and k ~= 2 then va(rnd() < .3 and "br" or "ha", 2, az(.22, .5), p, V(0, az(0, .5), 0), az(.35, .95) * eT, az(0, 360), 0, 0, 1) end end
	while q.br >= 1 do q.br -= 1; if q.br > 3 then q.br = 0 end; local p, d = lugar(az(.08, .38)); if p then va("br", 1, az(.18, .38), p, d * .3 + V(0, .4, 0), az(.8, 1.55) * eT, az(0, 360), 0, 0, 6) end end
	while q.mb >= 1 do q.mb -= 1; if q.mb > 4 then q.mb = 0 end; local p, d = lugar(0); if p then local le = rnd() < .22; va(rnd() < .85 and "ma" or "ci", 1, az(.36, .58), p + d * (le and az(.3, .6) or az(0, .16)), d * (az(.2, le and 1.1 or .5) * E) + V(0, az(0, .7), 0), (le and az(1.7, 2.6) or az(1.3, 2.0)) * eT, az(0, 360), 0, 0, le and rnd(1, 4) or rnd(4, 5)) end end -- masa de color pegada al cuerpo (junta las llamitas) y algunas sueltas
	while q.mf >= 1 do q.mf -= 1; if q.mf > 3 then q.mf = 0 end; local p, d, k = lugar(0); if p and k ~= 2 then va(rnd() < .86 and "ma" or "ci", 2, az(.38, .60), p, V(0, az(0, .6), 0), az(1.9, 3.3) * eT, az(0, 360), 0, .14, 1) end end
	while q.rb >= 1 do q.rb -= 1; if q.rb > 3 then q.rb = 0 end; local p, d = lugar(az(.5, 1.3)); if p then va("ra", 1, az(.24, .42), p, V(0, 0, 0), az(1.8, 3.0) * eT, az(0, 360), 0, 0, 6) end end
	while q.rf >= 1 do q.rf -= 1; if q.rf > 3 then q.rf = 0 end; local p = lugar(0); if p then va("ra", 2, az(.22, .40), p, V(0, 0, 0), az(1.8, 3.0) * eT, az(0, 360), 0, 0, 2) end end
	while q.go >= 1 do q.go -= 1; if q.go > 4 then q.go = 0 end; local p, d = lugar(.1); if p then local u = az(.8, 2.6) * E; va("go", (rnd() < .35 and not pv) and 2 or 1, az(.5, 1.1), p, d * u + der * az(-.6, .6) + V(0, .5, 0), az(.16, .36) * eT, az(0, 360), 0, 0, 7) end end
	-- se dibujan: cada partícula vive en el mundo y se proyecta al plano que le toca
	for i = 1, 3 do local z = PL[i]; local c = capas[i]; local si = z > .7; if c.b.Enabled ~= si then c.b.Enabled = si end; if si then c.a.CFrame = cf * CF(cx * z, cy * z, -z) end end
	local fr, fh = 1 - min(1, dt * 1.3), 1 - min(1, dt * .4); local AT, AD = pega and .30 or 0, pega and .72 or 0; local w = #vivos
	for j = w, 1, -1 do local x = vivos[j]; x.t += dt; if x.t >= x.T then apaga(x); vivos[j] = vivos[#vivos]; vivos[#vivos] = nil else
			local u = x.t / x.T; x.v *= fr; x.h *= fh; x.p += (x.v + x.h) * dt; local r = x.p - cf.Position; local z = r:Dot(mira); local o = x.o; local zp = PL[x.i]; if z < .5 or zp <= .7 then o.Visible = false else
				local f = zp / z; local X, Y = (r:Dot(der) / z - cx) * zp, (r:Dot(arr) / z - cy) * zp; local tm = x.tam * f * (x.kk == "ll" and .92 + .22 * u or x.kk == "go" and min(1, 4 * (1 - u)) or x.kk == "br" and .55 + .5 * sin(pi * min(1, .15 + u)) or 1)
				if x.i ~= 2 and arr.Y > .3 then local y = (cf * V(cx * zp + X, cy * zp + Y, -zp)).Y; local fa = pis + tm * .30 - y; if fa > 0 and fa < 3 then Y += fa / arr.Y end end -- que el piso no se coma los pies
				local k = min(floor((x.kk == "ll" and u ^ 1.18 or u) * x.n), x.n - 1); if k ~= x.k then x.k = k; local ce = x.c0 + k; local ho = ce // 64; if ho ~= x.ho then x.ho = ho; o.ImageContent = H[ho + 1] end; ce -= ho * 64; o.ImageRectOffset = V2(ce % 8 * 128, ce // 8 * 128) end
				o.Position = U2(.5 + X / TAM, .5 - Y / TAM); o.Size = U2(tm / TAM, tm / TAM); o.Rotation = x.rot + x.vr * x.t; o.ImageTransparency = 1 - (1 - x.al) * (1 - (x.i ~= 2 and AT or AD)) * ((x.kk == "br" or x.kk == "ha") and min(1, 5 * u + .2, 2.6 * (1 - u)) or 1); if not o.Visible then o.Visible = true end end end end
end
function M.cuantos() return #vivos end
return M
