--!optimize 2
-- AURAS EN CAPAS: nada es un dibujo grande atrás del cuerpo. Todo está puesto en su lugar del mundo y lo rodea:
--   piso: resplandor, remolino y energía tirada en el suelo · niebla baja · corona de mechones parados en círculo · mechones que trepan por el cuerpo · tinta oscura que sube ·
--   medias lunas a distintas alturas · descargas que caminan sobre la ropa · latigazos que salen volando · brasas · y lo propio de cada poder.
-- Se mire de frente, de atrás o desde el techo, cada capa se ve distinta porque está en otro lado.
local Au = {}
local V, V2, U2, CF, A, P = Vector3.new, Vector2.new, UDim2.fromScale, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, floor, clamp, abs, pi, max, min, exp = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min, math.exp
local BL, NE, ARR, Y = P(255, 255, 255), P(0, 0, 0), V(0, 1, 0), V(0, 1, 0)
local NEON, FUERZA, ROCA = Enum.Material.Neon, Enum.Material.ForceField, Enum.Material.Slate
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function fre(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end
local function ss(a, b, x) local u = clamp((x - a) / (b - a), 0, 1) return u * u * (3 - 2 * u) end
-- mechones: pedazos sueltos de las hogueras pintadas (hoja, x, y, ancho, alto). La base se funde sola
local ID = { 95046971776267, 110556146061697, 75105673701418, 126737865637653, 71014650821043, 84338180241331 }
local MEC = { { 4, 270, 20, 380, 460 }, { 1, 330, 50, 380, 460 }, { 3, 370, 20, 230, 460 }, { 6, 210, 20, 230, 460 }, { 6, 490, 20, 230, 460 }, { 5, 230, 20, 380, 460 }, { 2, 390, 20, 380, 460 }, { 1, 0, 0, 1024, 1024 }, { 2, 0, 0, 1024, 1024 }, { 3, 0, 0, 1024, 1024 }, { 4, 0, 0, 1024, 1024 }, { 5, 0, 0, 1024, 1024 }, { 6, 0, 0, 1024, 1024 } } -- 0 a 6 mechones altos · 7 a 12 fogatas enteras, chiquitas
local FUNDE = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(.42, 0), NumberSequenceKeypoint.new(.70, .45), NumberSequenceKeypoint.new(1, 1) })
local CAPAS = { { 1, 1 }, { .84, .90 }, { .66, .74 }, { .42, .54 } } -- ancho y alto de cada capa: borde hondo, color, corazón

-- LA LLAMA DEL REY: el mismo fuego animado cuadro por cuadro de Asgore (24 a 32 cuadros, 30 por segundo). hoja: ancho y alto del cuadro, columnas, cuadros por hoja, total
local HOJ = { corona = { 256, 512, 4, 8, 24, { 131271838941909, 130390752773719, 119289436175995 } }, filo = { 96, 192, 8, 32, 32, { 135665820915517 } }, picos = { 96, 192, 8, 32, 28, { 109278491594022 } } }
-- el rojo pasa a otro color bajándole el rojo y subiendo el brillo: el borde queda encendido, el centro hondo y el corazón casi blanco
local TIN = { rojo = { Color3.new(1, 1, 1), 1.35 }, plata = { Color3.new(.065, .97, 1), 26 }, azul = { Color3.new(.02, .8, 1), 14 }, violeta = { Color3.new(.06, .35, .9), 22 }, indigo = { Color3.new(.03, .5, .95), 15 }, oro = { Color3.new(.95, 1, .02), 2.3 } }
function Au.pone(F)
	if F.lame then return end
	local pozo, us, ini, fin = {}, 0, F.ini, F.fin local fue, fu = {}, 0
	function F.ini() ini() us = 0 fu = 0 end
	function F.fin() fin() for i = us + 1, #pozo do local o = pozo[i] if o.on then o.on = false o.g.Enabled = false end end for i = fu + 1, #fue do local o = fue[i] if o.on then o.on = false o.g.Enabled = false end end end
	-- un mechón de energía parado en el mundo: nace en p, apunta a dir y gira sobre su propio eje para dar la cara
	function F.lame(k, p, dir, w, l, c1, c2, c3, op, br, da, cam)
		if op < .03 or l < .1 then return end
		us += 1 local o = pozo[us]
		if not o then
			local q = Instance.new("Part") q.Name = "m" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Parent = F.raiz
			local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(400, 512) g.Face = Enum.NormalId.Front g.LightInfluence = 0 g.MaxDistance = 600 g.Adornee = q g.Parent = q
			o = { p = q, g = g, i = {} } pozo[us] = o
			for z, c in CAPAS do local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.AnchorPoint = V2(.5, 1) i.Position = U2(.5, 1) i.Size = U2(c[1], c[2]) i.ZIndex = z local d = Instance.new("UIGradient") d.Rotation = 90 d.Transparency = FUNDE d.Parent = i i.Parent = g o.i[z] = i end
		end
		if not o.on then o.on = true o.g.Enabled = true end
		local y = dir.Unit local c = p + y * (l * .46) local n = cam.Position - c n = n - y * n:Dot(y) if n.Magnitude < .01 then n = cam.RightVector:Cross(y) end n = n.Unit
		o.p.Size = V(w, l, .05) o.p.CFrame = CFrame.fromMatrix(c, y:Cross(-n), y, -n)
		if o.k ~= k or o.da ~= da then o.k = k o.da = da for z, i in o.i do local m = MEC[if k > 6 then 8 + (k - 7 + z * 2) % 6 else 1 + (k + z * 2) % 7] i.Image = "rbxassetid://" .. ID[m[1]] local v = (z % 2 == 0) ~= (da == true) i.ImageRectOffset = V2(if v then m[2] + m[4] else m[2], m[3]) i.ImageRectSize = V2(if v then -m[4] else m[4], m[5]) end end
		o.i[1].ImageColor3 = c1 o.i[2].ImageColor3 = c2 o.i[3].ImageColor3 = c2 o.i[4].ImageColor3 = c3 local t = 1 - op o.i[1].ImageTransparency = t * .9 + .06 o.i[2].ImageTransparency = t * .9 + .04 o.i[3].ImageTransparency = t o.i[4].ImageTransparency = t
		if o.br ~= br then o.br = br o.g.Brightness = br end
	end
	-- una llama animada parada en el mundo. fr: cuadro del dibujo (no frena ni salta) · tn: tono
	function F.fuego(hoja, p, dir, w, l, fr, tn, op, da, cam)
		if op < .03 or l < .1 then return end
		fu += 1 local o = fue[fu]
		if not o then
			local q = Instance.new("Part") q.Name = "l" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Parent = F.raiz
			local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(256, 512) g.Face = Enum.NormalId.Front g.LightInfluence = 0 g.MaxDistance = 600 g.Adornee = q g.Parent = q
			local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.Size = U2(1, 1) i.Parent = g o = { p = q, g = g, i = i } fue[fu] = o
		end
		if not o.on then o.on = true o.g.Enabled = true end
		local y = dir.Unit local c = p + y * (l * .5) local n = cam.Position - c n = n - y * n:Dot(y) if n.Magnitude < .01 then n = cam.RightVector:Cross(y) end n = n.Unit
		o.p.Size = V(w, l, .05) o.p.CFrame = CFrame.fromMatrix(c, y:Cross(-n), y, -n)
		local d = HOJ[hoja] local k = floor(fr) % d[5] if o.h ~= hoja or o.k ~= k or o.da ~= da then
			local z = k // d[4] if o.h ~= hoja or o.z ~= z then o.z = z o.i.Image = "rbxassetid://" .. d[6][z + 1] end
			o.h = hoja o.k = k o.da = da local u = k % d[4] local x, yy = u % d[3] * d[1], u // d[3] * d[2] o.i.ImageRectOffset = V2(if da then x + d[1] else x, yy) o.i.ImageRectSize = V2(if da then -d[1] else d[1], d[2])
		end
		local T = TIN[tn] if o.t ~= tn then o.t = tn o.i.ImageColor3 = T[1] o.g.Brightness = T[2] end o.i.ImageTransparency = 1 - op
	end
	-- media luna con cuerpo: borde hondo, color y filo blanco. Pasa por delante y por detrás de verdad
	function F.luna(cf, r, w, largo, giro, c1, c2, op)
		local fa = 1 - clamp(largo / 6.283, .05, 1) F.aro3(cf * CF(0, -.02, 0), r * 1.02, w * 1.9, c1, 1 - .62 * op, .9, fa, giro) F.aro3(cf, r, w, c2, 1 - .95 * op, 2, fa, giro, true) F.aro3(cf * CF(0, .02, 0), r * .985, w * .26, BL, 1 - op, 3, fa, giro + largo * .02, true)
	end
	-- energía tirada en el piso: lazos rotos que cambian de forma, con su resplandor
	function F.charco(p, r, t, n, c1, c2, op, sem, ri)
		local c = floor(t * (ri or 12)) local c5 = floor(t * 4.5)
		for j = 1, n do
			local m = 15 local r0 = r * (.46 + .54 * (j / n)) local L, G = {}, {} local g = h(j, sem) * 6.283 + t * (.25 + .2 * h(j, sem + 1)) * (if j % 2 == 0 then 1 else -1)
			for i = 1, m do local a = g + (i + .55 * (h(i + c * 5, sem + j + 3) - .5)) / m * 6.283 local q = r0 * (1 + .16 * sin(t * 2.3 + i * 1.1 + j * 2) + .30 * (h(i + c * 3, sem + j) - .5)) L[i] = p + V(cos(a) * q, .10 + .16 * h(i + c, sem + j + 7), sin(a) * q) G[i] = .035 + .26 * h(i * 3 + c5, sem + j + 5) ^ 3.2 end
			local f0, lar = h(c5, sem + j * 3), .52 + .3 * h(c5, sem + j * 3 + 1) -- cada lazo está roto en un tramo que va cambiando de lugar
			for i = 1, m do local z = (i / m + f0) % 1 if z < lar then
				local a, b = L[i], L[i % m + 1] local d, d1 = (b - L[(i - 2) % m + 1]) / 6, (L[(i + 1) % m + 1] - a) / 6 local pu = min(1, z * 9, (lar - z) * 9) ^ .6 local w0, w1 = G[i] * pu, G[i % m + 1] * pu
				local g0, g1 = .5 * pu, .5 * (if i == m then pu else min(1, (z + 1 / m) * 9, (lar - z - 1 / m) * 9)) g1 = max(0, g1) F.tramo(a, d, b, d1, w0 * 2.4 + g0, w1 * 2.4 + g1, c1, 1 - .22 * op, 1.5, 0, true) F.tramo(a, d, b, d1, w0 * 1.7 + g0 * .4, w1 * 1.7 + g1 * .4, c1, 1 - .6 * op, 2, 0, true) F.tramo(a, d, b, d1, w0, w1, c2, 1 - op, 3.2, 0, true)
			end end
		end
	end
	-- descargas que caminan pegadas a la ropa: siguen a cada pieza del cuerpo
	function F.descarga(q, t, n, c1, op, sem)
		local c = floor(t * 11)
		for i = 1, n do local j = i * 31 + c * 7 if h(j, sem) < .62 then
			local k = 1 + floor(h(j, sem + 1) * 6) % 6 local cf = q.cf[k] local s = (q.o and q.o.p and q.o.p[k] and q.o.p[k].Size or (if k == 1 then V(2, 2, 1) elseif k == 2 then V(1.2, 1.2, 1.2) else V(1, 2, 1))) / 2
			local f = floor(h(j, sem + 2) * 4) local u, v, z if f < 2 then u, v, z = s.X, s.Y, (if f == 0 then -1 else 1) * (s.Z + .05) else u, v, z = s.Z, s.Y, (if f == 2 then -1 else 1) * (s.X + .05) end
			local x, y = (h(j, sem + 3) * 2 - 1) * u, (h(j, sem + 4) * 2 - 1) * v local an
			for g = 0, 4 do local w = if f < 2 then V(x, y, z) else V(z, y, x) local b = cf * w if an then local d = (b - an) * .33 F.tramo(an, d, b, d, .20, .16, c1, 1 - .6 * op, 2, 0) F.tramo(an, d, b, d, .075, .055, BL, 1 - op, 3.4, 0, true) end an = b x = clamp(x + (h(j + g, sem + 5) - .5) * u * 1.5, -u, u) y = clamp(y + (h(j + g, sem + 6) - .5) * v * 1.1, -v, v) end
		end end
	end
	-- latigazos: hilos de luz que se desprenden, hacen una curva grande y se pierden
	function F.latigo(p, t, n, r0, r1, c1, op, sem)
		for i = 1, n do
			local L = .75 + .7 * h(i, sem) local x = t / L + h(i, sem + 1) local c = floor(x) local u = (x - c) * 1.5 local j = i + c * 23 % 877
			if u < 1.25 and h(j, sem + 2) < .75 then
				local a0, s, al = h(j, sem + 3) * 6.283, if h(j, sem + 4) < .5 then -1 else 1, 2 + 5 * h(j, sem + 5)
				local function en(w) local a = a0 + s * 1.5 * w local r = r0 + (r1 - r0) * w ^ .8 * (.6 + .4 * h(j, sem + 6)) return p + V(cos(a) * r, al * sin(w * 2.2) - .8, sin(a) * r) end
				local b, e = clamp(u - .34, 0, 1), min(1, u) if e - b > .03 then local m = (b + e) / 2 local pb, pm, pe = en(b), en(m), en(e) local d = (pe - pb) / 6 F.tramo(pb, pm - pb - d * .6, pm, d, .01, .16, c1, 1 - .6 * op, 2, 0) F.tramo(pm, d, pe, (pe - pm) * .5, .16, .30, c1, 1 - .7 * op, 2, 0) F.tramo(pb, pm - pb - d * .6, pm, d, .01, .05, BL, 1 - op, 3, 0, true) F.tramo(pm, d, pe, (pe - pm) * .5, .05, .10, BL, 1 - op, 3.4, 0, true) end
			end
		end
	end
	-- trazos que suben derecho alrededor del cuerpo. luz = 0: tinta oscura
	function F.trazos(p, y0, t, n, r0, r1, l0, l1, w, col, op, luz, sem, ri)
		for i = 1, n do
			local L = (.30 + .26 * h(i, sem)) / (ri or 1) local x = t / L + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 41 % 911 local a, r = h(j, sem + 2) * 6.283, r0 + (r1 - r0) * h(j, sem + 3) local l = l0 + (l1 - l0) * h(j, sem + 4)
			local b = V(p.X + cos(a) * r, y0 + (.2 + 2.6 * h(j, sem + 5)) + 2.2 * fre(u), p.Z + sin(a) * r) local e = b + V(cos(a) * .3, l * fre(u * 2.4), sin(a) * .3) local k = op * min(1, (1 - u) * 2.2) local g = w * (.5 + h(j, sem + 6))
			local d = (e - b) * .33 F.tramo(b, d, (b + e) / 2, d * .5, .01, g, col, 1 - k, luz, 0) F.tramo((b + e) / 2, d * .5, e, d, g, .01, col, 1 - k, luz, 0)
		end
	end
	-- estrella de cuatro puntas, con cuerpo
	function F.estrella3(p, r, c, op, gi) local cr = CF(p) * A(gi or 0, (gi or 0) * .7, 0) for z = 0, 2 do local d = (if z == 0 then cr.UpVector elseif z == 1 then cr.RightVector else cr.LookVector) * r * (if z == 0 then 1.5 else 1) F.tramo(p - d, d * .3, p, d * .3, .01, r * .30, c, 1 - op, 3, 0) F.tramo(p, d * .3, p + d, d * .3, r * .30, .01, c, 1 - op, 3, 0) end F.mota(p, r * .16 * op, BL) end
	-- trazo de pincel en el aire: panza ancha, dos puntas. x: dónde está la panza (0 a 1)
	local function pincel(a, b, x, w, c, op, luz, comba, so, z) if op < .03 or w < .01 then return end local m = a:Lerp(b, x) + comba local d = b - a F.tramo(a, (m - a) * .4, m, d * (x * .33), .01, w, c, 1 - op, luz, 1, so, z) F.tramo(m, d * ((1 - x) * .33), b, (b - m) * .4, w, .01, c, 1 - op, luz, 2, so, z) end
	-- GOLPE LARGO: un haz enorme que cruza el contacto de lado a lado, se deshace en hebras, queda una línea finita y se va en estrellas.
	-- p: contacto · d: hacia dónde va · u: segundos desde el contacto · fz: fuerza · pal: { hondo, color, claro } · sem: semilla
	function F.largo(p, d, u, fz, pal, sem, cam)
		if u < 0 or u > .46 then return end d = d.Unit
		local cu = floor(u * 30) local L = (15 + 9 * h(sem, 1)) * fz local av = fre(u / .12) local s1 = d:Cross(if abs(d.Y) > .9 then V(1, 0, 0) else Y).Unit local s2 = d:Cross(s1)
		local q0, q1 = p - d * L * (.58 - .30 * av), p + d * L * (.36 + .22 * av)
		local g = (1 - ss(.02, .19, u)) -- cuánto cuerpo le queda al haz
		if u < .24 then
			for i = 1, 3 do local a = h(i, sem + 2) * 6.283 local o = (s1 * cos(a) + s2 * sin(a)) * (.25 + .5 * h(i, sem + 3)) * fz local e = (h(i + cu * 3, sem + 4) - .5) * .18 pincel(q0 + o * 1.4 + d * L * (.1 + e), q1 + o - d * L * (.08 - e), .5 + .2 * h(i, sem + 5), (2.5 - .4 * i) * fz * g, pal[1], .92 * min(1, g * 1.6), 1.6, o * .4, true) end
			for i = 1, 3 do local a = h(i, sem + 6) * 6.283 local o = (s1 * cos(a) + s2 * sin(a)) * .32 * fz * (i - 1) pincel(q0 + o + d * L * .08 * i, q1 + o * .6 - d * L * .05 * i, .56 + .1 * i, (2.5 - .5 * i) * fz * g ^ 1.2, pal[2], .96 * min(1, g * 1.8), 2.6, o * .5, true, .05) end
			pincel(q0 + d * L * .12, q1, .62, 1.55 * fz * g ^ 1.4, pal[3], min(1, g * 2), 3.4, V(), true, .1)
		end
		-- hebras: cada una arranca y termina en otro lado y se corta sola
		for i = 1, floor(8 + 7 * fz) do
			local T = .12 + .16 * h(i, sem + 7) local x = u / T if x >= 1 then continue end
			local a = i * 2.399 + sem local ra = (.35 + 1.5 * h(i, sem + 8)) * fz * (1 + .5 * av) local o = (s1 * cos(a) + s2 * sin(a)) * ra
			local c0 = -.55 + .75 * h(i, sem + 9) + .30 * x local l = (.16 + .40 * h(i, sem + 10)) * L * (1 - .5 * x) local b0 = p + o + d * (c0 * L) local w = (.10 + .30 * h(i, sem + 11)) * fz * (1 - x) ^ .8
			pincel(b0, b0 + d * l, .6, w * 2.2, pal[1], .5 * (1 - x), 1.6, o * .10) pincel(b0, b0 + d * l, .66, w, if i % 3 == 0 then pal[3] else pal[2], 1 - x * .4, 3, o * .10, true)
		end
		-- jirones que se abren a los costados del contacto, como alas
		if fz > .8 then for i = 1, 4 do local T = .13 + .04 * i local x = u / T if x < 1 then local z = if i % 2 == 0 then 1 else -1 local o = s1 * z * cos(sem + i) + s2 * sin(sem * 1.7 + i * 1.3) local c = p - d * (.8 * i) * fz + o * (.8 + 1.9 * fre(x)) * fz pincel(c + d * 1.6 * fz, c - d * (2.6 + 1.1 * i) * fz + o * 1.3 * fz, .35, 1.15 * fz * (1 - x) ^ .7, pal[1], .9 * (1 - x ^ 2), 1.6, o * .6 * fz, true) pincel(c + d * 1.4 * fz, c - d * (2 + i) * fz + o * fz, .35, .58 * fz * (1 - x) ^ .8, pal[2], 1 - x ^ 2, 3, o * .6 * fz, true, .05) end end end
		-- la línea fina que queda y las estrellas
		if u > .06 and u < .34 then local k = 1 - ss(.10, .34, u) pincel(q0, q1 + d * 2 * fz, .6, .34 * fz * k, pal[2], .9 * k, 3, V()) pincel(q0, q1 + d * 2 * fz, .6, .11 * fz * k, BL, k, 4, V(), true) end
		for i = 1, 4 do local n0 = .07 + .035 * i local x = (u - n0) / .22 if x > 0 and x < 1 then F.estrella3(p + d * L * (-.42 + .24 * i + .1 * h(i, sem + 12)) + (s1 * (h(i, sem + 13) - .5) + s2 * (h(i, sem + 14) - .5)) * .5, (.40 + .38 * h(i, sem + 15)) * fz * sin(pi * x ^ .6), pal[2], 1, 0) end end
	end
	-- GOLPE CORTO: medias lunas dobles que giran alrededor de lo que pega, con cortes, y pinceladas de aire por fuera. n: eje del giro
	function F.corto(p, n, u, fz, pal, sem, s0)
		if u < 0 or u > .34 then return end n = n.Unit
		local x1 = (if abs(n.Y) > .9 then V(1, 0, 0) else Y):Cross(n).Unit local cf = CFrame.fromMatrix(p, x1, n) local sg = s0 or 1 local k = 1 - ss(.12, .34, u) local gi = sg * (17 * u - 9 * u * u) + sem * 1.7 local cu = floor(u * 30)
		local ab = A((h(sem, 21) - .5) * .5, 0, (h(sem, 22) - .5) * .5)
		for i = 1, 3 do local v = u - .025 * (i - 1) if v > 0 then
			local R = (1.75 + .62 * i) * fz * (.72 + .28 * fre(v / .1)) local la = (3.5 - .55 * i) * fre(v / .07) * (.45 + .55 * k) local w = (.62 - .10 * i) * fz * k ^ .8 local g = gi * (1 - .13 * i) + i * 2.3 local c = cf * ab * A(.16 * (i - 2), 0, .12 * (i - 2))
			if la > .3 then F.luna(c, R, w, la, g, if i == 2 then pal[2] else pal[1], if i == 2 then pal[3] else pal[2], k) F.aro3(c, R * .82, w * .42, pal[1], 1 - .85 * k, 1.6, 1 - clamp(la * .62 / 6.283, .05, 1), g + sg * .5, true)
				-- la luna se corta en pedacitos sueltos al final de la vuelta
				for j = 1, 3 do local a = g - sg * (.35 + .42 * j + .1 * h(j + cu, sem + i)) F.aro3(c, R * (1.02 + .05 * j), w * (.7 - .17 * j), pal[2], 1 - .9 * k, 2.4, .955 + .008 * j, a, true) end end
		end end
		-- aire desplazado: pinceladas claras y sueltas, bien afuera
		for i = 1, 5 do local v = u - .02 * i local T = .22 if v > 0 and v < T then local x = v / T F.aro3(cf * A(.35 * (h(i, sem + 23) - .5), 0, .35 * (h(i, sem + 24) - .5)), (3.3 + 1.5 * h(i, sem + 25) + 1.3 * fre(x)) * fz, .42 * fz * (1 - x), P(224, 230, 240), 1 - .55 * (1 - x), .8, .90 + .05 * h(i, sem + 26), gi * .5 + i * 1.257, true) end end
	end
	-- EL CHOQUE: conos blancos y negros que salen del contacto, con filo de color. Dura cuatro cuadros y cada uno es distinto
	function F.choque(p, d, u, fz, pal, sem, cam)
		if u < 0 or u > .135 then return end local cu = floor(u * 30) local z = sem + cu * 7 local n = (cam.Position - p).Unit local x1 = n:Cross(if abs(n.Y) > .95 then V(1, 0, 0) else Y).Unit local y1 = n:Cross(x1) local k = 1 - .16 * cu
		local a0 = math.atan2(d:Dot(y1), d:Dot(x1)) local N = 20
		for i = 1, N do
			local a = a0 + (i / N + .045 * (h(i, z) - .5)) * 6.283 local al = cos(a - a0) local neg = h(i, z + 5) < .5 local l = (2.6 + 5.5 * h(i, z + 1) ^ 1.6 + 5.5 * max(0, al) ^ 2) * fz local w = (.12 + .62 * h(i, z + 2) ^ 2.4 + .22 * max(0, al)) * fz * k
			local di = (x1 * cos(a) + y1 * sin(a) + n * (.9 * (h(i, z + 3) - .5))).Unit local b, e = p + di * (.25 + .55 * cu * (.6 + h(i, z + 6))) * fz, p + di * l local m = b:Lerp(e, .34) + (x1 * -sin(a) + y1 * cos(a)) * (l * .035 * (h(i, z + 7) - .5)) local t = (e - b) * .3
			if neg then F.tramo(b, t * .6, m, t, .02, w * .9, P(6, 5, 12), .04, 0, 1, true) F.tramo(m, t, e, t * .5, w * .9, .01, P(6, 5, 12), .04, 0, 2, true)
			else F.tramo(b, t * .6, m, t, .05, w * 1.5, pal[2], .12, 2.2, 1, true) F.tramo(m, t, e, t * .5, w * 1.5, .01, pal[2], .12, 2.2, 2, true) F.tramo(b, t * .6, m, t, .03, w * .8, BL, 0, 4, 1, true, .05) F.tramo(m, t, e, t * .5, w * .8, .01, BL, 0, 4, 2, true, .05) end
		end
	end
end

-- LA CORONA. e: escala · N: cantidad · pal: { hondo, color, corazón } · alto y ancho de los mechones
local function corona(F, cam, pos, piso, suelo, vel, mira, t, e, k, N, pal, r, alto, ancho, abre, sem, br, frente, fog)
	local tq = floor(t * 15) / 15 local arr = max(0, -mira.Y) local mh = V(mira.X, 0, mira.Z) mh = if mh.Magnitude < .05 then V() else mh.Unit
	for i = 1, N do
		local L = .42 + .30 * h(i, sem) local x = tq / L + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 37 % 883 local a = (i + .8 * (h(j, sem + 2) - .5)) / N * 6.283 + .5 * u * (if h(i, sem + 9) < .5 then -1 else 1) local s = V(cos(a), 0, sin(a))
		local de = max(0, -s:Dot(mh)) * (1 - arr ^ 2) -- cuánto le toca quedar adelante del cuerpo
		if de > .35 and frente == false then continue end
		local at = max(0, s:Dot(mh)) local q = r * (.86 + .3 * h(j, sem + 3)) local l = (1.05 + 1.05 * at) * alto * (.62 + .62 * h(j, sem + 4)) * e * (1 - .58 * de) * (.55 + .45 * fre(u * 2.6)) * (1 - .25 * ss(.7, 1, u)) local w = ancho * (.8 + .5 * h(j, sem + 5)) * e * (1 + .35 * at)
		local y = if suelo then piso - .30 else pos.Y - 2.9 * e local op = k * min(1, .35 + u * 4) * min(1, (1 - u) * 2.6) * (1 - .45 * de)
		local dir = ARR + s * (abre * (.7 + .6 * h(j, sem + 6)) + .55 * arr ^ 2) + V(-s.Z, 0, s.X) * (h(j, sem + 7) - .5) * .5 - vel * .022
		F.lame(if fog then 7 + j % 6 else j % 7, V(pos.X, y, pos.Z) + s * q * e + V(0, .5 * u, 0), dir, w, l, pal[1], pal[2], pal[3], op, br, h(j, sem + 8) < .5, cam)
	end
end
-- EL HOGAR: llamas animadas paradas en ronda, siempre en el mismo lugar del mundo, a tres profundidades. Lo único que se mueve es el dibujo del fuego.
-- las de atrás son altas y las de adelante bajas, así el cuerpo se ve entero; desde arriba se abren como una flor. tn: tonos que se alternan · fino: qué tan angostas
local function hogar(F, cam, pos, piso, suelo, vel, mira, t, e, k, full, tn, H, fino, sem, solo)
	local arr = max(0, -mira.Y) local mh = V(mira.X, 0, mira.Z) mh = if mh.Magnitude < .05 then V() else mh.Unit local y0 = if suelo then piso - .12 else pos.Y - 3.0 * e local c = V(pos.X, y0, pos.Z) local D = t * 30
	local function una(hoja, a, r, l, w, abre, fase, op, tono, da)
		local s = V(cos(a), 0, sin(a)) local q = s:Dot(mh) * (1 - arr ^ 2) local at, de = max(0, q), max(0, -q)
		local L = l * (.62 + .60 * at) * (1 - .66 * de) local tope = 1 - .30 * de
		F.fuego(hoja, c + s * r * e, ARR + s * (abre + 1.15 * arr ^ 2) - vel * .016, w * (L / l) ^ .5, L, D + fase, tono, op * tope * k, da, cam)
	end
	if not solo then
		F.fuego("corona", c + mh * 1.5 * e * (1 - arr), ARR - vel * .02 + mh * .10 * arr, H * .50 * fino, H, D, tn[1], k, false, cam)
		local n = if full then 5 else 3 for i = 1, n do una("corona", i / n * 6.283 + .3, 2.15, H * .62, H * .36 * fino, .13, i * 7, .96, tn[(i - 1) % #tn + 1], i % 2 == 0) end
	end
	local n = if full then 9 else 4 for i = 1, n do una("filo", i / n * 6.283 + .55 * h(i, sem), 2.75 + .5 * h(i, sem + 1), H * (.24 + .14 * h(i, sem + 2)) + 1.4 * e, 1.75 * e * (.8 + .5 * h(i, sem + 3)), .30 + .2 * h(i, sem + 4), i * 13, .97, tn[i % #tn + 1], h(i, sem + 5) < .5) end
	n = if full then 8 else 3 for i = 1, n do una("picos", i / n * 6.283 + .2 + .5 * h(i, sem + 6), 1.7 + .9 * h(i, sem + 7), H * (.30 + .16 * h(i, sem + 8)) + 1.2 * e, 1.7 * e * (.8 + .5 * h(i, sem + 9)), .16, i * 11, .95, tn[(i + 1) % #tn + 1], h(i, sem + 10) < .5) end
end
-- LA TORRE: el fuego alto y alargado. Pisos de mechones finos que suben, giran y se juntan en punta por encima de la cabeza. H: altura total · cada poder tiene la suya
local function torre(F, cam, pos, piso, suelo, vel, mira, t, e, k, N, pal, r, H, ancho, sem, br)
	local tq = floor(t * 15) / 15 local arr = max(0, -mira.Y) local mh = V(mira.X, 0, mira.Z) mh = if mh.Magnitude < .05 then V() else mh.Unit local y0 = if suelo then piso else pos.Y - 2.9 * e
	for i = 1, N do
		local L = .40 + .30 * h(i, sem) local x = tq / L + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 47 % 881 local a = i * 2.399 + .9 * h(j, sem + 2) + .7 * u local s = V(cos(a), 0, sin(a)) local de = max(0, -s:Dot(mh)) * (1 - arr ^ 2)
		local z = ((i - .5) / N) ^ 1.15 * .66 -- qué piso le toca: 0 abajo, .66 arriba
		if de > .3 and z * H < 5.2 * e then s = s - mh * (2 * s:Dot(mh)) de = 0 end -- a la altura del cuerpo, los de adelante pasan para atrás: así se ve quién es
		local q = (r * (1 - z) ^ .75 + .12) * (.8 + .4 * h(j, sem + 3)) * e local l = H * (.30 + .20 * h(j, sem + 4)) * (1 - .35 * z) * (.55 + .45 * fre(u * 2.4)) local w = ancho * (.75 + .5 * h(j, sem + 5)) * (1 - .55 * z) * e
		local dir = ARR + s * (.10 - .34 * z + .60 * arr ^ 2) + V(-s.Z, 0, s.X) * (h(j, sem + 6) - .5) * .30 - vel * .02 * (1 + z)
		F.lame(j % 7, V(pos.X, y0 + z * H + .10 * H * u, pos.Z) + s * q - vel * .05 * z, dir, w, l, pal[1], pal[2], pal[3], k * min(1, .3 + u * 4) * min(1, (1 - u) * 2.4) * (1 - .35 * z), br, h(j, sem + 7) < .5, cam)
	end
end
-- mechones que nacen del cuerpo mismo: cadera, espalda, hombros y cabeza
local function trepan(F, cam, q, pos, vel, mira, t, e, k, N, pal, alto, ancho, sem, br)
	local tq = floor(t * 15) / 15 local arr = max(0, -mira.Y)
	for i = 1, N do
		local L = .34 + .26 * h(i, sem) local x = tq / L + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 43 % 877 local pi_ = 1 + (i + c) % 6 local cf = q.cf[pi_] local a = h(j, sem + 2) * 6.283 local s = V(cos(a), 0, sin(a)) local de = -s:Dot(mira) * (1 - arr)
		if de > .25 then s = -s end
		local b = cf.Position + s * (if pi_ == 1 then .95 else .62) * e + mira * .25 + V(0, (-.7 + 1.0 * h(j, sem + 3) + .8 * u) * e, 0) local l, w = 1.35 * alto * (.6 + .7 * h(j, sem + 4)) * e * (.5 + .5 * fre(u * 2.4)), ancho * (.75 + .5 * h(j, sem + 5)) * e
		F.lame(j % 7, b, ARR + s * (.22 + .5 * arr) - vel * .03, w, l, pal[1], pal[2], pal[3], k * min(1, .3 + u * 4) * min(1, (1 - u) * 2.4), br, h(j, sem + 6) < .5, cam)
	end
end
local function piedras(F, pos, piso, vel, t, n, r0, r1, alto, e, k, sem, col)
	for i = 1, n do local x = t * (.17 + .11 * h(i, sem)) + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 17 % 541 local a = h(j, sem + 2) * 6.283 + t * .4 * (if i % 2 == 0 then 1 else -1) local r = (r0 + (r1 - r0) * h(j, sem + 3)) * e
		F.malla("roca" .. (i % 3 + 1), CF(V(pos.X + cos(a) * r, piso + .1 + alto * e * (1 - (1 - u) ^ 2.2), pos.Z + sin(a) * r) - vel * .05) * A(t * .9 + i, t * .7, i), V(.62, .46, .54) * (.4 + .8 * h(j, sem + 4)) * min(1, u * 6, (1 - u) * 5) * k, col, 0, ROCA) end
end
-- lo común de todas: prepara los datos de este cuadro
local function base(F, q, cam, o)
	Au.pone(F) local e, k = o.e or 1, o.k or 1 local pos = q.cf[1].Position local mira = pos - cam.Position local d = mira.Magnitude local piso = o.piso or (pos.Y - 3)
	return e, k, pos, (if d > .01 then mira / d else V(0, 0, -1)), d, o.vel or V(), piso, pos.Y - piso < 5.5, (o.n or 60) > 20, "x" .. (o.clave or "")
end

---------------------------------------------------------------- GOJO · el infinito: nebulosa en el piso, estrellas unidas, dos soles con su disco y piedras quietas
local GV = { P(46, 12, 150), P(128, 74, 255), P(206, 232, 255) }
local GA = { P(18, 40, 170), P(70, 150, 255), P(232, 246, 255) }
function Au.gojo(F, q, cam, t, o)
	local e, k, pos, mira, d, vel, piso, suelo, full, ce = base(F, q, cam, o) if k < .02 then return end local b = V(pos.X, piso, pos.Z) local ha = if full then 1 else .5
	local H = 15.5 * e * (o.alto or 1) hogar(F, cam, pos, piso, suelo, vel, mira, t, e, k, full, { "violeta", "indigo", "violeta" }, H, 1.0, 1101) torre(F, cam, pos, piso, suelo, vel, mira, t, e, k * .72, if full then 9 else 4, GV, 1.7, H, 2.0, 1001, 1.35) torre(F, cam, pos, piso, suelo, vel, mira, t + 3, e, k * .9, if full then 8 else 3, GA, 1.0, H * .82, 1.5, 1041, 1.6)
	F.fogonazo(pos + V(0, .4, 0), P(140, 96, 255):Lerp(P(70, 150, 255), .5 + .5 * sin(t * 1.7)), (2.4 + .4 * sin(t * 17)) * k, 18 * e)
	if suelo then
		F.piso("halo", CF(b + V(0, .06, 0)), 19 * e, P(74, 26, 200), 1 - .62 * k) F.piso("gj_morado", CF(b + V(0, .10, 0)) * A(0, -t * .8, 0), 9.4 * e, P(200, 170, 255), 1 - .62 * k) F.piso("gj_azul", CF(b + V(0, .14, 0)) * A(0, t * 1.3, 0), 6.2 * e, P(190, 220, 255), 1 - .55 * k) F.piso("halo", CF(b + V(0, .18, 0)), 5.0 * e, BL, 1 - .55 * k)
		F.charco(b, 4.2 * e, t, if full then 3 else 1, P(104, 70, 255), P(222, 236, 255), k, 101)
		F.emite(ce .. "n", "nieblal", CF(b + V(0, .5, 0)), V(4 * e, .3, 4 * e), 26 * ha, P(150, 118, 255), 1.0 * e, k * .8) F.emite("aura" .. ce, "arrastre", CF(b + V(0, .1, 0)), V(6 * e, .2, 6 * e), 10 * k * ha, nil, .8 * e, .7)
	end
	corona(F, cam, pos, piso, suelo, vel, mira, t, e, k * .8, if full then 6 else 3, GV, 1.9, 3.5, 2.1, .50, 120, 1.35) corona(F, cam, pos, piso, suelo, vel, mira, t + 7, e, k * .9, if full then 6 else 3, GA, 1.25, 4.3, 1.8, .24, 140, 1.5, false)
	corona(F, cam, pos, piso, suelo, vel, mira, t + 2, e, k * .7, if full then 4 else 2, GV, 1.7, 3.1, 3.0, .42, 920, 1.3, nil, true) trepan(F, cam, q, pos, vel, mira, t, e, k * .9, if full then 6 else 3, GA, 2.0, 1.3, 160, 1.5)
	F.trazos(pos, piso, t, if full then 7 else 3, 1.5, 3.0, 2.2, 5.0, .15 * e, P(20, 6, 62), k * .85, 0, 170) F.trazos(pos, piso, t, if full then 6 else 3, 1.2, 2.6, 2.6, H * .55, .13 * e, P(196, 206, 255), k, 2.8, 180)
	F.descarga(q, t, if full then 7 else 3, P(120, 110, 255), k, 190) F.latigo(pos, t, if full then 3 else 1, 1.4, 8 * e, P(130, 120, 255), k, 200)
	if full and not o.sinfrente then F.malla("bola", CF(pos + V(0, .2, 0)) * A(0, t * .3, 0), V(7.4, 8.2, 7.4) * e * (1 + .015 * sin(t * 3)), P(120, 110, 255), 1 - .16 * k, FUERZA) end
	for i = 1, if full then 3 else 1 do local s = if i % 2 == 0 then -1 else 1 F.luna(CF(pos + V(0, (1.4 - 1.25 * i) * e, 0)) * A(.24 * sin(t * .6 + i * 2), 0, .22 * cos(t * .5 + i)), (2.5 + .35 * i) * e, .17 * e, 2.3, t * (1.9 + .3 * i) * s + i * 2, P(60, 20, 190), if i == 2 then P(96, 176, 255) else P(160, 110, 255), k) end
	-- dos soles: azul y rojo, cada uno con su disco girando (de canto se ve una línea, desde arriba un anillo)
	if full then for i = 0, 1 do
		local a = t * 1.1 + i * pi local p = pos + V(cos(a) * 3.5 * e, .9 + .5 * sin(t * 1.6 + i * 2), sin(a) * 3.5 * e) local c, c2 = if i == 0 then P(50, 120, 255) else P(255, 52, 66), if i == 0 then P(170, 214, 255) else P(255, 176, 170)
		if not (o.sinfrente and (p - pos):Dot(mira) < 0) then
			F.esf(p, .24 * e, P(10, 6, 26), 0, Enum.Material.SmoothPlastic) F.aro3(CFrame.lookAt(p, cam.Position) * A(pi / 2, 0, 0), .33 * e, .15 * e, BL, 1 - k, 3) F.aro3(CFrame.lookAt(p, cam.Position) * A(pi / 2, 0, 0), .42 * e, .30 * e, c, 1 - .7 * k, 2)
			local g = CF(p) * A(.34 + .1 * sin(t + i), 0, .2) F.aro3(g, .72 * e, .20 * e, c2, 1 - .9 * k, 2.4, .18, t * 6) F.aro3(g, .98 * e, .24 * e, c, 1 - .75 * k, 2, .30, t * 4.4 + 2) F.aro3(g, 1.22 * e, .08 * e, BL, 1 - .7 * k, 2.6, .5, t * 5 + 1) F.fogonazo(p, c, 1.6 * k, 8) F.emite(ce .. "o" .. i, "chupa", CF(p), V(2.4, 2.4, 2.4) * e, 14, c2, .6 * e, k)
		end
	end end
	-- constelaciones: puntos unidos que flotan y giran despacio
	if full then for g = 0, 2 do
		local a0 = -t * .45 + g * 2.094 local an for i = 1, 5 do local a, r = a0 + (i - 3) * .24 + .12 * h(i, 210 + g), (3.0 + 1.1 * h(i, 214 + g)) * e local p = pos + V(cos(a) * r, (-1.4 + 4.4 * h(i, 218 + g) + .15 * sin(t * 1.3 + i)) * e, sin(a) * r) local w = k * (.7 + .3 * sin(t * 5 + i * 2 + g)) if o.sinfrente and (p - pos):Dot(mira) < 0 then an = nil continue end F.estrella3(p, (.16 + .14 * h(i, 222 + g)) * e, if i % 2 == 0 then P(255, 150, 246) else P(190, 226, 255), w, .3 * sin(t + i)) if an then local v = (p - an) * .33 F.tramo(an, v, p, v, .045 * e, .045 * e, P(206, 200, 255), 1 - .75 * k, 2.6, 0, true) F.tramo(an, v, p, v, .20 * e, .20 * e, P(130, 90, 255), 1 - .4 * k, 1.8, 0) end an = p end
	end end
	F.emite(ce .. "c", "chupa", CF(pos), V(11, 9, 11) * e, 30 * ha, P(170, 190, 255), 1.1 * e, k * .8) F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(6 * e, 1, 6 * e), 26 * ha, P(196, 170, 255), 1.1 * e, k)
	if full and suelo and k > .4 then piedras(F, pos, piso, vel, t, 9, 3.2, 4.8, 4.8, e, k, 71, P(116, 110, 118)) end
end

---------------------------------------------------------------- GOKU UI · la calma: fuego plateado alto y fino, luz que sube derecho, agua quieta en el piso
local IU = { P(20, 34, 150), P(92, 146, 255), P(250, 252, 255) }
local IP = { P(24, 44, 180), P(120, 176, 255), P(255, 255, 255) }
function Au.goku(F, q, cam, t, o)
	local e, k, pos, mira, d, vel, piso, suelo, full, ce = base(F, q, cam, o) if k < .02 then return end local b = V(pos.X, piso, pos.Z) local ha = if full then 1 else .5 local fu = o.furia and 1 or 0
	local H = 19.5 * e * (o.alto or 1) hogar(F, cam, pos, piso, suelo, vel, mira, t, e, k, full, { "plata", "azul", "plata" }, H, .80, 1111) torre(F, cam, pos, piso, suelo, vel, mira, t, e, k * .72, if full then 13 else 6, IP, 1.35, H, 1.75, 1011, 1.7) torre(F, cam, pos, piso, suelo, vel, mira, t + 3, e, k, if full then 10 else 4, IU, 1.7, H * .7, 2.2, 1051, 1.4)
	F.fogonazo(pos + V(0, .8, 0), P(190, 208, 255), (2.6 + .3 * sin(t * 13)) * k * (1 + .6 * fu), (18 + 6 * fu) * e)
	if suelo then
		F.piso("halo", CF(b + V(0, .06, 0)), (17 + 6 * fu) * e, P(60, 96, 255), 1 - .55 * k) F.piso("halo", CF(b + V(0, .12, 0)), 7 * e, P(236, 242, 255), 1 - .7 * k) F.piso("vetas", CF(b + V(0, .16, 0)) * A(0, t * .4, 0), 12 * e, P(200, 220, 255), 1 - .34 * k)
		for i = 0, 2 do local u = (t * .55 + i / 3) % 1 local r = (1.2 + (5.6 + 3 * fu) * u) * e F.aro3(CF(b + V(0, .16 + .05 * i, 0)), r, (.34 * (1 - u) + .05) * e, P(120, 160, 255), 1 - .6 * k * (1 - u), 2) F.aro3(CF(b + V(0, .20 + .05 * i, 0)), r * .985, (.10 * (1 - u) + .02) * e, BL, 1 - k * (1 - u) ^ .8, 3) end
		F.charco(b, 3.6 * e, t * .7, if fu > 0 and full then 3 elseif full then 2 else 1, P(80, 120, 255), BL, k, 301, 14)
		F.emite(ce .. "n", "nieblal", CF(b + V(0, .5, 0)), V(4.4 * e, .3, 4.4 * e), 28 * ha, P(206, 220, 255), 1.0 * e, k * .9) F.emite("aura" .. ce, "arrastre", CF(b + V(0, .1, 0)), V(6 * e, .2, 6 * e), (12 + 14 * fu) * k * ha, nil, .9 * e, .8)
	end
	corona(F, cam, pos, piso, suelo, vel, mira, t, e * (1 + .25 * fu), k * .8, if full then 6 else 3, IU, 1.7, 4.3, 1.7, .34, 320, 1.5) corona(F, cam, pos, piso, suelo, vel, mira, t + 5, e * (1 + .25 * fu), k * .8, if full then 4 else 2, IP, 1.1, 5.4, 1.5, .14, 340, 1.8, false)
	corona(F, cam, pos, piso, suelo, vel, mira, t + 2, e * (1 + .25 * fu), k * .7, if full then 4 else 2, IU, 1.5, 3.4, 2.7, .26, 930, 1.5, nil, true) trepan(F, cam, q, pos, vel, mira, t, e, k, if full then 8 else 4, IP, 2.3, 1.15, 360, 1.8)
	F.trazos(pos, piso, t, if full then 14 else 6, 1.0, 3.4, 2.6, H * .60, .12 * e, P(226, 234, 255), k, 3, 370, .8) F.trazos(pos, piso, t, if full then 6 else 3, 1.4, 2.8, 2.0, 5.0, .13 * e, P(12, 14, 70), k * .8, 0, 380)
	F.descarga(q, t, (if full then 4 else 2) + 4 * fu, P(110, 150, 255), k * .9, 390) F.latigo(pos, t, if full then 2 + 2 * fu else 1, 1.2, 7 * e, P(150, 180, 255), k, 400)
	for i = 1, if full then 4 else 2 do local s = if i % 2 == 0 then -1 else 1 F.luna(CF(pos + V(0, (2.2 - 1.1 * i) * e, 0)) * A(.16 * sin(t * .5 + i * 2), 0, .16 * cos(t * .4 + i)), (2.1 + .28 * i) * e, .13 * e, 2.9, t * (1.3 + .25 * i) * s + i * 1.6, P(40, 60, 210), P(178, 204, 255), k * .95) end
	-- gotas de luz que se despegan del piso y suben en redondo, como agua al revés
	for i = 1, if full then 26 else 10 do local L = 1.0 + .7 * h(i, 411) local x = t / L + h(i, 412) local c = floor(x) local u = x - c local j = i + c * 53 % 911 local a, r = h(j, 413) * 6.283 + .5 * u, (1.5 + 2.6 * h(j, 414)) * e local p = V(pos.X + cos(a) * r, piso + .2 + H * .62 * u ^ 1.3, pos.Z + sin(a) * r) - vel * .03 local w = k * min(1, u * 6) * (1 - u) ^ .5 if not (o.sinfrente and (p - pos):Dot(mira) < 0) then F.mota(p, (.05 + .07 * h(j, 415)) * e * w, if i % 3 == 0 then P(150, 186, 255) else BL) F.tramo(p - V(0, .7 * e, 0), V(0, .2, 0), p, V(0, .2, 0), .01, .10 * e * w, P(150, 180, 255), 1 - .7 * w, 2.4, 0) end end
	F.emite(ce .. "v", "vapor", CF(pos + V(0, 3.2 * e, 0)), V(3, 3, 3) * e, 12 * ha, P(150, 176, 255), 1.1 * e, k * .8) F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(6 * e, 1, 6 * e), 18 * ha, P(214, 226, 255), 1.0 * e, k)
	if suelo and k > .4 and (full or fu > 0) then piedras(F, pos, piso, vel, t, 6 + 8 * fu, 2.8, 5.2, 4 + 2 * fu, e, k, 421, P(120, 120, 130)) end
end

---------------------------------------------------------------- ASGORE · el rey en llamas: fuego de verdad con humo negro, piso partido que arde y rayos del color de la brasa
local AR = { P(110, 6, 22), P(255, 62, 30), P(255, 214, 132) }
local AN = { P(20, 4, 14), P(150, 14, 34), P(255, 96, 44) }
function Au.asgore(F, q, cam, t, o)
	local e, k, pos, mira, d, vel, piso, suelo, full, ce = base(F, q, cam, o) if k < .02 then return end local b = V(pos.X, piso, pos.Z) local ha = if full then 1 else .5
	local H = 10.5 * e * (o.alto or 1) hogar(F, cam, pos, piso, suelo, vel, mira, t, e, k, full, { "rojo" }, H, 1.05, 1131, true) torre(F, cam, pos, piso, suelo, vel, mira, t, e, k * .6, if full then 6 else 3, AR, 1.5, H, 2.0, 1021, 1.6)
	F.fogonazo(pos + V(0, .2, 0), P(255, 110, 50), (2.8 + .7 * sin(t * 19) * sin(t * 7)) * k, 19 * e)
	if suelo then
		F.piso("halo", CF(b + V(0, .05, 0)), 15 * e, P(16, 4, 12), 1 - .60 * k) F.piso("halo", CF(b + V(0, .09, 0)), 13 * e, P(255, 62, 24), 1 - (.46 + .06 * sin(t * 9)) * k) F.piso("grieta", CF(b + V(0, .13, 0)) * A(0, .7, 0), 12 * e, P(255, 120, 50), 1 - .9 * k) F.piso("grieta", CF(b + V(0, .16, 0)) * A(0, .7, 0), 11.6 * e, P(255, 226, 150), 1 - (.5 + .3 * sin(t * 5)) * k) F.piso("halo", CF(b + V(0, .19, 0)), 5.4 * e, P(255, 190, 110), 1 - .6 * k)
		F.charco(b, 4.0 * e, t, if full then 2 else 1, P(255, 50, 24), P(255, 226, 168), k, 501, 13)
		F.emite(ce .. "n", "nieblal", CF(b + V(0, .5, 0)), V(4 * e, .3, 4 * e), 20 * ha, P(255, 128, 70), .9 * e, k * .7) F.emite(ce .. "N", "humareda", CF(b + V(0, 1.0, 0)), V(5 * e, .6, 5 * e), 13 * ha, P(30, 18, 26), 1.0 * e, k * .8) F.emite("aura" .. ce, "arrastre", CF(b + V(0, .1, 0)), V(6 * e, .2, 6 * e), 9 * k * ha, nil, .8 * e, .7)
	end
	corona(F, cam, pos, piso, suelo, vel, mira, t, e, k * .7, if full then 5 else 2, AR, 1.9, 3.0, 2.1, .46, 540, 1.6)
	trepan(F, cam, q, pos, vel, mira, t, e, k * .7, if full then 4 else 2, AR, 1.9, 1.25, 580, 1.7)
	F.trazos(pos, piso, t, if full then 10 else 4, 1.6, 3.6, 2.4, H * .60, .19 * e, P(14, 4, 12), k * .9, 0, 590) F.trazos(pos, piso, t, if full then 5 else 2, 1.2, 2.6, 2.0, 4.6, .13 * e, P(255, 196, 120), k, 2.8, 600)
	F.descarga(q, t, if full then 5 else 2, P(255, 60, 40), k, 610) F.latigo(pos, t, if full then 2 else 1, 1.4, 7 * e, P(255, 96, 50), k, 620)
	for i = 1, if full then 3 else 1 do local s = if i % 2 == 0 then -1 else 1 F.luna(CF(pos + V(0, (.9 - 1.0 * i) * e, 0)) * A(.22 * sin(t * .7 + i * 2), 0, .20 * cos(t * .6 + i)), (2.6 + .4 * i) * e, .20 * e, 2.0, t * (2.4 + .3 * i) * s + i * 2.2, P(70, 4, 24), P(255, 84, 40), k) end
	-- rayo grande de vez en cuando, del piso al cielo
	if full then for i = 0, 1 do local x = t * .8 + i * .5 local c = floor(x) local u = (x - c) * 1.25 / .26 if u < 1 then local a = h(c, 631 + i) * 6.283 local p = b + V(cos(a) * 2.6, 0, sin(a) * 2.6) * e F.rayo3(p, p + V(cos(a) * 1.6, 7.5, sin(a) * 1.6) * e, 7, 1.7, t, .10, P(255, 60, 40), k * (1 - u ^ 3), 633 + i, true) end end end
	F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(6 * e, 1, 6 * e), 46 * ha, P(255, 170, 84), 1.25 * e, k) F.emite(ce .. "r", "escupe", CF(b + V(0, .8, 0)), V(3, 1, 3) * e, 9 * ha, P(255, 210, 140), .7 * e, k)
	if full and suelo and k > .4 then piedras(F, pos, piso, vel, t, 7, 2.8, 4.6, 3.6, e, k, 641, P(84, 66, 66)) end
end

---------------------------------------------------------------- IPPO · el ritmo: tres cintas que dibujan el ∞ alrededor del cuerpo, vapor de boxeador, viento que corta y oro que salta del piso
local XA = { P(12, 34, 150), P(56, 128, 255), P(234, 244, 255) }
local XO = { P(170, 60, 10), P(255, 176, 60), P(255, 250, 220) }
local AZU, ROG, DOR, CLA = P(64, 128, 255), P(255, 74, 66), P(255, 208, 104), P(206, 226, 255)
local function ocho(a, x, y, z, g) return g * V(x * sin(a), y * sin(2 * a), z * cos(a)) end
function Au.cintas(F, g, x, y, z, t, k, w, n, sem, tapa) -- de frente es un ocho acostado, y visto de arriba le da la vuelta al cuerpo
	for c = 0, 2 do
		local col = if c == 0 then AZU elseif c == 1 then BL else ROG local e = 1 + .10 * sin(t * 2.3 + c * 2) local a0 = t * 5.2 + c * 2.094 + sem local pa = (if c == 1 then 2.0 else 2.5) / n local ant = ocho(a0, x * e, y, z * e, g)
		for i = 1, n do
			local a = a0 - i * pa local p = ocho(a, x * e, y, z * e, g) local d0, d1 = (p - ocho(a + 2 * pa, x * e, y, z * e, g)) / 6, (ocho(a - pa, x * e, y, z * e, g) - ant) / 6 local u0, u1 = 1 - (i - 1) / n, 1 - i / n local op = k * (.35 + .65 * u0) local w0, w1 = w * sin(pi * min(1, u0 * 1.02)) ^ .6 * (.35 + .65 * u0), w * sin(pi * min(1, u1 * 1.02)) ^ .6 * (.35 + .65 * u1)
			if not (tapa and tapa(p)) then F.tramo(ant, d0, p, d1, w0 * 1.9, w1 * 1.9, col, 1 - .34 * op, 1.6, 0) F.tramo(ant, d0, p, d1, w0, w1, col, 1 - .92 * op, 2, 0, true) F.tramo(ant, d0, p, d1, w0 * .24, w1 * .24, BL, 1 - op, 3, 0, true) end ant = p
		end
	end
end
function Au.ippo(F, q, cam, t, o)
	local e, k, pos, mira, d, vel, piso, suelo, full, ce = base(F, q, cam, o) if k < .02 then return end local b = V(pos.X, piso, pos.Z) local ha = if full then 1 else .5 local function tapa(p) return o.sinfrente and (p - pos):Dot(mira) < -.35 end
	local LL = q.cf[1].LookVector local pl = V(LL.X, 0, LL.Z) pl = if pl.Magnitude < .1 then V(0, 0, -1) else pl.Unit local g = CFrame.lookAt(pos, pos + pl)
	local H = 10.5 * e * (o.alto or 1) hogar(F, cam, pos, piso, suelo, vel, mira, t, e, k, full, { "azul", "rojo", "azul", "oro" }, H, 1.06, 1121) torre(F, cam, pos, piso, suelo, vel, mira, t, e, k * .72, if full then 7 else 3, XA, 1.6, H, 1.9, 1031, 1.5) torre(F, cam, pos, piso, suelo, vel, mira, t + 3, e, k, if full then 4 else 2, XO, 1.2, H * .66, 1.6, 1071, 1.8)
	F.fogonazo(pos + V(0, -.4, 0), DOR:Lerp(AZU, .35 + .35 * sin(t * 1.9)), (2.4 + .4 * sin(t * 15)) * k, 18 * e)
	Au.cintas(F, g * CF(0, .35 * e, 0), 3.0 * e, 1.2 * e, 2.2 * e, t, k, .30 * e, if full then 9 else 5, 0, o.sinfrente and tapa or nil) if full then Au.cintas(F, g * CF(0, -.6 * e, 0) * A(.18, 0, -.14), 3.8 * e, .8 * e, 3.0 * e, t * .72 + 1.4, k * .75, .13 * e, 8, 1.1, o.sinfrente and tapa or nil) end
	if suelo then
		F.piso("halo", CF(b + V(0, .06, 0)), 17 * e, P(40, 90, 255), 1 - .52 * k) F.piso("halo", CF(b + V(0, .10, 0)), 9 * e, P(255, 176, 70), 1 - .55 * k) F.piso("vetas", CF(b + V(0, .14, 0)) * A(0, -t * .7, 0), 12 * e, P(255, 226, 160), 1 - .4 * k)
		local gp = CFrame.lookAt(b + V(0, .16, 0), b + V(0, .16, 0) + pl) local an for i = 0, 16 do local a = i / 16 * 6.283 + t * .5 local p = gp * V(3.6 * e * sin(a), 0, 1.7 * e * sin(2 * a)) local ta = gp:VectorToWorldSpace(V(3.6 * cos(a), 0, 3.4 * cos(2 * a))) * (6.283 / 16 / 3) * e if an then local c = if i % 3 == 0 then AZU elseif i % 3 == 1 then BL else ROG F.tramo(an[1], an[2], p, ta, .7 * e, .7 * e, c, 1 - .35 * k, 1.6, 0) F.tramo(an[1], an[2], p, ta, .15 * e, .15 * e, BL, 1 - .9 * k, 3, 0, true) end an = { p, ta } end
		F.charco(b, 4.4 * e, t, if full then 2 else 1, P(255, 160, 60), P(255, 246, 214), k * .9, 701, 11.6)
		F.emite(ce .. "n", "nieblal", CF(b + V(0, .5, 0)), V(4.4 * e, .3, 4.4 * e), 20 * ha, P(214, 224, 255), .95 * e, k * .7) F.emite("aura" .. ce, "arrastre", CF(b + V(0, .1, 0)), V(6 * e, .2, 6 * e), 18 * k * ha, nil, .95 * e, .9)
	end
	corona(F, cam, pos, piso, suelo, vel, mira, t, e, k * .8, if full then 5 else 3, XA, 1.9, 3.5, 2.0, .48, 720, 1.5) corona(F, cam, pos, piso, suelo, vel, mira, t + 4, e, k * .95, if full then 6 else 3, XO, 1.3, 2.7, 1.7, .36, 740, 1.8) corona(F, cam, pos, piso, suelo, vel, mira, t + 9, e, k * .8, if full then 4 else 2, XA, .95, 4.7, 1.7, .16, 760, 1.6, false)
	corona(F, cam, pos, piso, suelo, vel, mira, t + 2, e, k * .7, if full then 3 else 2, XA, 1.7, 2.9, 2.8, .40, 950, 1.5, nil, true) corona(F, cam, pos, piso, suelo, vel, mira, t + 6, e, k * .95, if full then 4 else 2, XO, 1.3, 2.2, 2.0, .36, 960, 1.7, nil, true) trepan(F, cam, q, pos, vel, mira, t, e, k * .85, if full then 6 else 3, XA, 1.9, 1.15, 780, 1.7)
	F.trazos(pos, piso, t, if full then 6 else 3, 1.4, 3.0, 2.0, 4.6, .13 * e, P(8, 14, 60), k * .8, 0, 790) F.trazos(pos, piso, t, if full then 7 else 3, 1.1, 3.0, 2.0, H * .60, .12 * e, P(255, 230, 170), k, 2.8, 800)
	F.descarga(q, t, if full then 4 else 2, P(90, 150, 255), k * .9, 810) F.latigo(pos, t, if full then 3 else 1, 1.4, 8 * e, P(255, 210, 120), k, 820)
	for i = 3, 4 do local m = (q.cf[i] * CF(0, -1, 0)).Position F.emite(ce .. "g" .. i, "vapor", CF(m), V(.8, .6, .8) * e, 9 * ha, P(255, 226, 216), .55 * e, k * .7) if full then F.emite(ce .. "G" .. i, "brasa", CF(m), V(.9, .9, .9) * e, 8, DOR, .6 * e, k) end end F.emite(ce .. "h", "vapor", CF(pos + V(0, 1.2 * e, 0)), V(2.6, .4, 1.4) * e, 14 * ha, P(236, 240, 255), .95 * e, k * .8)
	-- viento que corta: medias lunas rápidas que cruzan de un lado al otro, siguiendo el vaivén
	for i = 1, if full then 6 else 3 do local L = .34 + .22 * h(i, 831) local x = t / L + h(i, 832) local c = floor(x) local u = x - c local j = i + c * 29 % 887 local s = if (c + i) % 2 == 0 then 1 else -1 local op = k * sin(pi * u) if not o.sinfrente then F.luna(CF(pos + V(0, (-2.2 + 4.8 * h(j, 833)) * e, 0) - vel * .02) * A(.35 * (h(j, 834) - .5), h(j, 835) * 6.283, .35 * (h(j, 836) - .5)), (2.4 + 1.7 * h(j, 837)) * e * (1 + .12 * u), .12 * e * (1 - .4 * u), 1.6 + .7 * h(j, 838), s * 2.8 * u, P(16, 40, 160), if i % 3 == 0 then DOR else CLA, op) end end
	F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(6 * e, 1, 6 * e), 30 * ha, DOR, 1.1 * e, k) F.emite(ce .. "s", "escupe", CF(pos), V(2.2, 3.4, 1.8) * e, 9 * ha, P(255, 236, 190), .7 * e, k)
	if full and suelo and k > .4 then piedras(F, pos, piso, vel, t, 7, 2.9, 4.6, 3.6, e, k, 841, P(124, 118, 116)) end
end
return Au
