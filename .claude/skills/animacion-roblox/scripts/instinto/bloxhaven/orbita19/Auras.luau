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

function Au.pone(F)
	if F.lame then return end
	local pozo, us, ini, fin = {}, 0, F.ini, F.fin  
	function F.ini() ini() us = 0 end
	function F.fin() fin() for i = us + 1, #pozo do local o = pozo[i] if o.on then o.on = false o.g.Enabled = false end end end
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
		if o.br ~= br then o.br = br o.g.Brightness = min(br, 1.15) end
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

local function ocho(a, x, y, z, g) return g * V(x * sin(a), y * sin(2 * a), z * cos(a)) end
local AZU, ROG, DOR, CLA = P(64, 128, 255), P(255, 74, 66), P(255, 208, 104), P(206, 226, 255)
function Au.cintas(F, g, x, y, z, t, k, w, n, sem, tapa) -- de frente es un ocho acostado, y visto de arriba le da la vuelta al cuerpo
	for c = 0, 2 do
		local col = if c == 0 then AZU elseif c == 1 then BL else ROG local e = 1 + .10 * sin(t * 2.3 + c * 2) local a0 = t * 5.2 + c * 2.094 + sem local pa = (if c == 1 then 2.0 else 2.5) / n local ant = ocho(a0, x * e, y, z * e, g)
		for i = 1, n do
			local a = a0 - i * pa local p = ocho(a, x * e, y, z * e, g) local d0, d1 = (p - ocho(a + 2 * pa, x * e, y, z * e, g)) / 6, (ocho(a - pa, x * e, y, z * e, g) - ant) / 6 local u0, u1 = 1 - (i - 1) / n, 1 - i / n local op = k * (.35 + .65 * u0) local w0, w1 = w * sin(pi * min(1, u0 * 1.02)) ^ .6 * (.35 + .65 * u0), w * sin(pi * min(1, u1 * 1.02)) ^ .6 * (.35 + .65 * u1)
			if not (tapa and tapa(p)) then F.tramo(ant, d0, p, d1, w0 * 1.9, w1 * 1.9, col, 1 - .34 * op, 1.6, 0) F.tramo(ant, d0, p, d1, w0, w1, col, 1 - .92 * op, 2, 0, true) F.tramo(ant, d0, p, d1, w0 * .24, w1 * .24, BL, 1 - op, 3, 0, true) end ant = p
		end
	end
end
---------------------------------------------------------------- AURA LIVIANA (Órbita 18)
-- Cada llama está parada en SU lugar del mundo, alrededor del cuerpo: no gira para mirar a la cámara. Un solo dibujo por llama, sin brillo inflado.
local FIRME = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(.62, 0), NumberSequenceKeypoint.new(.86, .30), NumberSequenceKeypoint.new(1, 1) })
local FUE = {
	rey = { 256, 512, 4, 8, 24, 30, { 131271838941909, 130390752773719, 119289436175995 } },
	filo = { 96, 192, 8, 32, 32, 30, { 135665820915517 } },
	picos = { 96, 192, 8, 32, 28, 30, { 109278491594022 } },
	azul = { 512, 512, 2, 4, 16, 15, { 116846025916011, 127163214741071, 87195220161552, 78043688322760 } },
}
Au.FUE = FUE
-- llamas HD pintadas: tres hebras que nacen, crecen, se despegan y se deshacen (8 cuadros)
local LLA = {
	{ ids = { 95215262916317, 92332689010976, 72083806210336, 95977603789221 }, fx = 512, per = 2, n = 8, x0 = 108, cw = 300, y0 = 12, ch = 1000, asp = .30, vida = true },
	{ ids = { 94119557574406, 90073719891570, 121661714142510, 79841242232155 }, fx = 512, per = 2, n = 8, x0 = 108, cw = 300, y0 = 12, ch = 1000, asp = .30, vida = true },
	{ ids = { 115117222284053, 94347722092298, 106723327449412, 120600856296744 }, fx = 512, per = 2, n = 8, x0 = 108, cw = 300, y0 = 12, ch = 1000, asp = .30, vida = true },
	rey = { ids = { 131271838941909, 130390752773719, 119289436175995 }, fx = 256, fy = 512, cols = 4, per = 8, n = 24, x0 = 0, cw = 256, y0 = 0, ch = 512, asp = .54 }, -- la tinta roja y negra de Asgore
	azul = { ids = { 116846025916011, 127163214741071, 87195220161552, 78043688322760 }, fx = 512, fy = 512, cols = 2, per = 4, n = 16, x0 = 100, cw = 376, y0 = 66, ch = 446, asp = .74 }, -- fogata de tinta azul, ancha
	filo = { ids = { 135665820915517 }, fx = 96, fy = 192, cols = 8, per = 32, n = 32, x0 = 0, cw = 96, y0 = 0, ch = 192, asp = .5 },
	pico = { ids = { 109278491594022 }, fx = 96, fy = 192, cols = 8, per = 32, n = 32, x0 = 0, cw = 96, y0 = 0, ch = 192, asp = .5 },
}
Au.LLA = LLA
function Au.monta(F)
	if F.petalo then return end
	local pz, us, ini, fin = {}, 0, F.ini, F.fin local bz, ub, cz, uc = {}, 0, {}, 0
	function F.ini() ini() us = 0 ub = 0 uc = 0 end
	function F.fin() fin() for i = us + 1, #pz do local o = pz[i] if o.on then o.on = false o.g.Enabled = false end end for i = ub + 1, #bz do local o = bz[i] if o.on then o.on = false o.h.Enabled = false end end for i = uc + 1, #cz do local o = cz[i] if o.t ~= 1 then o.t = 1 o.d.Transparency = 1 end end end
	function F.pisodib(id, cf, w, col, tr) -- un dibujo acostado en el piso
		uc += 1 local o = cz[uc] if not o then local q = Instance.new("Part") q.Name = "e" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Parent = F.raiz local d = Instance.new("Decal") d.Face = Enum.NormalId.Front d.Parent = q o = { p = q, d = d } cz[uc] = o end
		if o.id ~= id then o.id = id o.d.Texture = "rbxassetid://" .. id end o.p.Size = V(w, w, .05) o.p.CFrame = cf if o.c ~= col then o.c = col o.d.Color3 = col end o.t = tr o.d.Transparency = tr
	end
	-- capas: lista fija de dibujos, uno adentro del otro · base: centro del pie de la llama · an: hacia dónde se extiende el dibujo · y: hacia dónde sube · cua: su reloj, en segundos
	local BRUMA = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.3), NumberSequenceKeypoint.new(0.35, 0.1), NumberSequenceKeypoint.new(0.52, 0.55), NumberSequenceKeypoint.new(0.64, 1), NumberSequenceKeypoint.new(1, 1) }) -- se apaga antes de tocar el piso
	local NUCLEO = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.7), NumberSequenceKeypoint.new(0.16, 0.3), NumberSequenceKeypoint.new(0.4, 0.04), NumberSequenceKeypoint.new(.48, 0), NumberSequenceKeypoint.new(.66, .40), NumberSequenceKeypoint.new(.82, .96), NumberSequenceKeypoint.new(1, 1) })
	local NADA, PIE, CUERPO = NumberSequence.new(0), NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(.74, 0), NumberSequenceKeypoint.new(.93, .70), NumberSequenceKeypoint.new(1, 1) }), NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(.45, 0), NumberSequenceKeypoint.new(.80, .25), NumberSequenceKeypoint.new(1, .9) })
	function F.petalo(capas, base, an, y, w, l, cua, op, da, cam)
		if op < .03 or l < .1 then return end
		us += 1 local o = pz[us]
		if not o then
			local q = Instance.new("Part") q.Name = "p" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Parent = F.raiz
			local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(256, 512) g.Face = Enum.NormalId.Front g.LightInfluence = 0 g.Brightness = 1 g.MaxDistance = 400 g.Adornee = q g.Parent = q
			o = { p = q, g = g, i = {}, k = {}, h = {}, f = true } pz[us] = o
		end
		y = y.Unit an = (an - y * an:Dot(y)).Unit local c = base + y * (l * .5) local n = an:Cross(y) local dv = cam.Position - c -- n: el frente del dibujo
		op *= clamp((abs(dv:Dot(n)) / max(.01, dv.Magnitude) - .05) * 5, 0, 1) if op < .03 then if o.on then o.on = false o.g.Enabled = false end return end -- de canto sería una rayita: se apaga
		if not o.on then o.on = true o.g.Enabled = true end
		o.p.Size = V(w, l, .05) o.p.CFrame = CFrame.fromMatrix(c, -an, y, -n)
		local fr = dv:Dot(n) > 0 if o.f ~= fr then o.f = fr o.g.Face = if fr then Enum.NormalId.Front else Enum.NormalId.Back end
		if o.c ~= capas then o.c = capas for z = 1, max(#capas, #o.i) do
			local p, i = capas[z], o.i[z] if not p then i.Visible = false continue end
			if not i then i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.AnchorPoint = V2(.5, 1) i.Position = U2(.5, 1) i.ZIndex = z local d = Instance.new("UIGradient") d.Rotation = 90 d.Parent = i i.Parent = o.g o.i[z] = i end
			i.Visible = true i.Size = U2(p[3], p[4]) local d = i:FindFirstChildOfClass("UIGradient") d.Color = p[2] d.Transparency = if p[1] == "s" then FIRME elseif p[1] == "N" then NUCLEO elseif p[1] == "B" then BRUMA elseif p[1] == "S" then CUERPO elseif p[1] == "E" or p[1] == "H" then NADA else PIE o.k[z] = nil o.h[z] = nil
		end end
		for z, p in capas do
			local i = o.i[z] i.ImageTransparency = 1 - op * p[5]
			if p[1] == "N" then local k = floor(cua * 13) if o.k[z] ~= k or o.da ~= da then o.k[z] = k local m = MEC[8 + k % 6] if o.h[z] ~= m[1] then o.h[z] = m[1] i.Image = "rbxassetid://" .. ID[m[1]] end i.ImageRectOffset = V2(if da then m[4] else 0, 0) i.ImageRectSize = V2(if da then -m[4] else m[4], m[5]) end i.Position = U2(.5 + .012 * z * sin(cua * 8 + z), 1) i.Size = U2(p[3] * (1 + .03 * sin(cua * 10 + z * 2)), p[4] * (1 + .04 * sin(cua * 12.3 + z)))
			elseif p[1] == "s" or p[1] == "S" then -- silueta (s: siete mechones · S: seis fogatas enteras): mechones distintos, cada capa va por el suyo
				local k = floor(cua * 11 + (p[6] or 0)) if o.k[z] ~= k or o.da ~= da then o.k[z] = k local m = if p[1] == "S" then MEC[8 + (k * 5 + z) % 6] else MEC[1 + (k * 3 + z * 2) % 7] if o.h[z] ~= m[1] then o.h[z] = m[1] i.Image = "rbxassetid://" .. ID[m[1]] end local v = (z % 2 == 0) ~= (da == true) i.ImageRectOffset = V2(if v then m[2] + m[4] else m[2], m[3]) i.ImageRectSize = V2(if v then -m[4] else m[4], m[5]) end
				i.Size = U2(p[3] * (1 - .05 + .05 * sin(cua * 9 + z * 2)), p[4] * (1 - .05 + .05 * sin(cua * 12.3 + z)))
			elseif p[1] == "H" or p[1] == "B" then if o.h[z] ~= 0 then o.h[z] = 0 i.Image = "rbxassetid://118593821617495" i.ImageRectOffset = V2(0, 0) i.ImageRectSize = V2(0, 0) end
			elseif p[1] == "E" then if o.h[z] ~= 0 then o.h[z] = 0 i.Image = "rbxassetid://76930668449842" i.ImageRectOffset = V2(0, 0) i.ImageRectSize = V2(512, 512) end -- estrella de ocho puntas
			else
				local d = FUE[p[1]] local k = floor(cua * d[6]) % d[5]
				if o.k[z] ~= k or o.da ~= da then o.k[z] = k local j = k // d[4] if o.h[z] ~= j then o.h[z] = j i.Image = "rbxassetid://" .. d[7][j + 1] end local u = k % d[4] local x, yy = u % d[3] * d[1], u // d[3] * d[2] i.ImageRectOffset = V2(if da then x + d[1] else x, yy) i.ImageRectSize = V2(if da then -d[1] else d[1], d[2]) end
			end
		end
		o.da = da
	end
	-- LLAMA HD (Órbita 19): una llama pintada de verdad, con corazón encendido, color y borde. Va fundiendo un cuadro con el que sigue (nunca salta) y lleva su propio resplandor detrás.
	--   art: LLA · f: cuadro con decimales · y: hacia dónde sube · tin: color de la punta al pie · glo, gop: color y fuerza del resplandor
	local lz, ul = {}, 0 local ini2, fin2 = F.ini, F.fin
	function F.ini() ini2() ul = 0 end
	function F.fin() fin2() for i = ul + 1, #lz do local o = lz[i] if o.on then o.on = false o.g.Enabled = false end end end
	local PIEL = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.72), NumberSequenceKeypoint.new(0.14, 0.34), NumberSequenceKeypoint.new(0.34, 0.05), NumberSequenceKeypoint.new(0.72, 0), NumberSequenceKeypoint.new(0.92, 0.85), NumberSequenceKeypoint.new(1, 1) }) -- la punta se deshace en el aire y el pie nace de la luz: nada queda recortado
	function F.llama(art, f, base, an, y, l, op, da, cam, tin, glo, gop, wm, som, luz)
		if op < .03 or l < .15 then return end y = y.Unit an = (an - y * an:Dot(y)).Unit local c0 = base + y * (l * .5) local n = an:Cross(y) local dv = cam.Position - c0
		op *= clamp((abs(dv:Dot(n)) / max(.01, dv.Magnitude) - .06) * 4.5, 0, 1) if op < .03 then return end
		ul += 1 local o = lz[ul]
		if not o then
			local q = Instance.new("Part") q.Name = "l" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Parent = F.raiz
			local g = Instance.new("SurfaceGui") g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize g.CanvasSize = V2(400, 600) g.Face = Enum.NormalId.Front g.LightInfluence = 0 g.Brightness = 1 g.MaxDistance = 500 g.Adornee = q g.Parent = q
			o = { p = q, g = g, i = {}, d = {}, k = {}, f = true } lz[ul] = o
			for z = 1, 4 do local i = Instance.new("ImageLabel") i.BackgroundTransparency = 1 i.BorderSizePixel = 0 i.AnchorPoint = V2(.5, .5) i.Position = U2(.5, .5) i.ZIndex = if z == 4 then 1 else z if z == 1 then i.Image = "rbxassetid://118593821617495" i.Size = U2(1, 1) i.Position = U2(.5, .56) else i.Size = if z == 4 then U2(.60, .95) else U2(.5, .8333) if z == 4 then i.Position = U2(.5, .455) end local d = Instance.new("UIGradient") d.Rotation = 90 d.Transparency = PIEL d.Parent = i o.d[z] = d end i.Parent = g o.i[z] = i end
		end
		if not o.on then o.on = true o.g.Enabled = true end
		local w = l * art.asp * (wm or 1) o.p.Size = V(w * 2, l * 1.2, .05) o.p.CFrame = CFrame.fromMatrix(c0, -an, y, -n)
		local fr = dv:Dot(n) > 0 if o.f ~= fr then o.f = fr o.g.Face = if fr then Enum.NormalId.Front else Enum.NormalId.Back end
		if o.t ~= tin then o.t = tin o.d[2].Color = tin o.d[3].Color = tin end
		if o.gc ~= glo then o.gc = glo o.i[1].ImageColor3 = glo o.i[4].ImageColor3 = glo:Lerp(BL, .25) end local lu = floor((luz or 1) * 12 + .5) if o.lu ~= lu then o.lu = lu local g = Color3.new(lu / 12, lu / 12, lu / 12) o.i[2].ImageColor3 = g o.i[3].ImageColor3 = g end o.i[1].ImageTransparency = 1 - op * gop
		local k = floor(f) local u = f - k local i2, i3 = o.i[2], o.i[3]
		for z = 2, if som then 4 else 3 do local kk = if z == 4 then k + 2 else k + z - 2 kk = if art.vida then min(kk, art.n - 1) else kk % art.n local cl = kk + (if da then 100 else 0) if o.k[z] ~= cl or o.a ~= art then o.k[z] = cl local i = o.i[z] local h0 = art.ids[kk // art.per + 1] if i:GetAttribute("h") ~= h0 then i:SetAttribute("h", h0) i.Image = "rbxassetid://" .. h0 end local kp = kk % art.per local co = art.cols or art.per local x = kp % co * art.fx + art.x0 i.ImageRectOffset = V2(if da then x + art.cw else x, art.y0 + kp // co * (art.fy or 0)) i.ImageRectSize = V2(if da then -art.cw else art.cw, art.ch) end end
		o.a = art i2.ImageTransparency = 1 - op * (1 - max(0, u - .5) * 2) i3.ImageTransparency = 1 - op * min(1, u * 2) o.i[4].ImageTransparency = if som then 1 - op * som else 1
	end
	-- CORRIENTE: energía que sube y se dobla en 3D. La onda viaja del pie a la punta y el dibujo corre por adentro: no hay cuadros ni bordes, se ve llena desde cualquier lado.
	local vz, uv = {}, 0 local ini5, fin5 = F.ini, F.fin
	function F.ini() ini5() uv = 0 end
	function F.fin() fin5() for i = uv + 1, #vz do local o = vz[i] if o.on then o.on = false o.h.Enabled = false end end end
	local OPA = {} for k = 0, 20 do local v = 1 - k / 20 local function m(q) return v + (1 - v) * q end OPA[k] = { NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.35, m(.25)), NumberSequenceKeypoint.new(1, v) }), NumberSequence.new({ NumberSequenceKeypoint.new(0, v), NumberSequenceKeypoint.new(.45, m(.35)), NumberSequenceKeypoint.new(1, 1) }) } end
	local function hilo(a, da, b, db, w0, w1, col, op, forma, luz, tex, vel, z)
		local k = floor(clamp(op, 0, 1) * 20 + .5) if k < 1 then return end uv += 1 local o = vz[uv]
		if not o then
			local p = Instance.new("Part") p.Name = "v" p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Parent = F.raiz
			local x, y = Instance.new("Attachment"), Instance.new("Attachment") x.Parent = p y.Parent = p local q = Instance.new("Beam") q.Attachment0 = x q.Attachment1 = y q.FaceCamera = true q.Segments = 10 q.LightInfluence = 0 q.Brightness = 1 q.TextureMode = Enum.TextureMode.Stretch q.TextureLength = 1 q.Parent = p
			o = { p = p, a = x, b = y, h = q } vz[uv] = o
		end
		local q = o.h if not o.on then o.on = true q.Enabled = true end
		local function eje(d) local x = d.Unit local r = if abs(x.Y) > .98 then Vector3.xAxis else Vector3.yAxis local zz = x:Cross(r).Unit return x, zz:Cross(x), zz end
		o.p.CFrame = CF(a) local x, y, zz = eje(da) o.a.CFrame = CFrame.fromMatrix(V(), x, y, zz) x, y, zz = eje(db) o.b.CFrame = CFrame.fromMatrix(b - a, x, y, zz)
		q.CurveSize0 = da.Magnitude q.CurveSize1 = db.Magnitude q.Width0 = w0 q.Width1 = w1
		if o.tx ~= tex then o.tx = tex q.Texture = tex end if o.c ~= col then o.c = col q.Color = col end if o.le ~= luz then o.le = luz q.LightEmission = luz end if o.v ~= vel then o.v = vel q.TextureSpeed = vel end if o.z ~= z then o.z = z q.ZOffset = z end
		local kk = k * 10 + forma if o.k ~= kk then o.k = kk q.Transparency = OPA[k][forma] end
	end
	function F.corriente(p, dir, lado, fue, l, w, fas, am, op, c0, c1, luz, tex, vel) -- c0: del pie a la mitad · c1: de la mitad a la punta
		if op < .04 or l < .3 then return end dir = dir.Unit
		local s1, s2, s3 = am * sin(fas), am * 1.5 * sin(fas - 1.4), am * 2.2 * sin(fas - 2.8)
		local m, e = p + dir * (l * .45) + lado * s2 * .7 + fue * (l * .05), p + dir * l + lado * s3 - fue * (l * .10) local d0 = dir * (l * .15) + lado * (s1 * .3) + fue * (l * .04) local dm = dir * (l * .15) + lado * ((s3 - s1) * .16)
		hilo(p, d0, m, dm, w * .75, w, c0, op, 1, luz, tex, vel, 0) hilo(m, dm * 1.2, e, dir * (l * .16) + lado * ((s3 - s2) * .4) - fue * (l * .06), w, w * .35, c1, op, 2, luz, tex, vel, 0)
	end
	-- tela de fuego que sube sola (la mueve la placa de video, no el procesador): una cinta parada, con la panza hacia afuera
	local GR = {} for k = 0, 10 do local v = 1 - k / 10 local function q(a) return 1 - (1 - v) * a end GR[k] = NumberSequence.new({ NumberSequenceKeypoint.new(0, 1), NumberSequenceKeypoint.new(.30, q(.50)), NumberSequenceKeypoint.new(.62, q(1)), NumberSequenceKeypoint.new(.90, q(.85)), NumberSequenceKeypoint.new(1, 1) }) end
	function F.tela(p0, d0, p1, d1, tg, w0, w1, col, op, tex, rep, vel)
		if op < .05 then return end ub += 1 local o = bz[ub]
		if not o then
			local q = Instance.new("Part") q.Name = "t" q.Transparency = 1 q.Anchored = true q.CanCollide = false q.CanTouch = false q.CanQuery = false q.CastShadow = false q.Size = V(.1, .1, .1) q.Parent = F.raiz
			local a, b = Instance.new("Attachment"), Instance.new("Attachment") a.Parent = q b.Parent = q
			local h = Instance.new("Beam") h.Attachment0 = a h.Attachment1 = b h.FaceCamera = false h.Segments = 10 h.LightInfluence = 0 h.LightEmission = .10 h.Brightness = 1 h.TextureMode = Enum.TextureMode.Stretch h.Parent = q
			o = { p = q, a = a, b = b, h = h } bz[ub] = o
		end
		if not o.on then o.on = true o.h.Enabled = true end
		o.p.CFrame = CF(p0) local function m(p, d) d = d.Unit return CFrame.fromMatrix(p - p0, d, (tg - d * tg:Dot(d)).Unit) end -- la cinta se abre a lo largo del arriba del punto
		o.a.CFrame = m(p0, d0) o.b.CFrame = m(p1, d1) local h = o.h h.CurveSize0 = d0.Magnitude h.CurveSize1 = d1.Magnitude h.Width0 = w0 h.Width1 = w1
		if o.tx ~= tex then o.tx = tex h.Texture = "rbxassetid://" .. tex end if o.rep ~= rep then o.rep = rep h.TextureLength = rep end if o.v ~= vel then o.v = vel h.TextureSpeed = vel end if o.c ~= col then o.c = col h.Color = col end
		local k = floor(clamp(op, 0, 1) * 10 + .5) if o.k ~= k then o.k = k h.Transparency = GR[k] end
	end
end
-- qué tan adelante del cuerpo queda algo puesto en el ángulo s (0 atrás o al costado, 1 justo adelante)
local function plano(mira) local arr = max(0, -mira.Y) local mh = V(mira.X, 0, mira.Z) mh = if mh.Magnitude < .05 then V() else mh.Unit return mh, arr end
local TELA = 89282729015222
local function seq(a, b, c) return ColorSequence.new({ ColorSequenceKeypoint.new(0, a), ColorSequenceKeypoint.new(.45, b), ColorSequenceKeypoint.new(1, c) }) end -- de la punta al pie
-- EL AURA PERFECTA (Órbita 18): flamas en capas que envuelven el cuerpo. Cada llama es un manto de color profundo + una llama pintada + un corazón claro, parada en SU lugar del mundo.
--   gota de tela que sube · ronda de flamas grandes · ronda de adentro que gira al revés · lenguas que se sueltan · flamas chicas en los brazos · espirales · descargas · piso vivo · y lo propio de cada poder.
-- Cuánto lleva cada una depende de lo raro que es el poder: Ippo es fuego de la tierra; Asgore, fuego de rey; Gojo, fuego de las estrellas; Goku UI, fuego divino.
-- Si el teléfono baja de 40 cuadros se achica sola, y vuelve cuando afloja (Au.fijo la deja quieta para las pruebas).
local function ck(...) local z = { ... } local n = #z local k = {} for i, c in z do k[i] = ColorSequenceKeypoint.new((i - 1) / (n - 1), c) end return ColorSequence.new(k) end -- de la punta al pie
local T1 = P(255, 255, 255) local LISO = ck(T1, T1)
local riq, ema, cam2 = 2, 1 / 60, 0
game:GetService("RunService").Heartbeat:Connect(function(dt) ema += (min(dt, .2) - ema) * .02 local t = os.clock() if t - cam2 > 4 then if ema > 1 / 40 and riq > 1 then riq = 1 cam2 = t elseif ema < 1 / 52 and riq < 2 then riq = 2 cam2 = t end end end)
function Au.riqueza() return Au.fijo or riq end
local ESP = { 80797875226764, 106959600830052, 105099967914861, 132324960190917 }
local ARO = 83725528488906
local function pisoespiral(F, cf, w, col, tr) -- remolino dibujado en el piso, en cuatro cuartos
	for i = 0, 3 do F.pisodib(ESP[i + 1], cf * CF((.5 - i % 2) * w / 2, 0, (.5 - i // 2) * w / 2) * A(pi / 2, 0, 0), w / 2, col, tr) end
end
Au.pisoespiral = pisoespiral
local VELO = "rbxassetid://90046104051586" local MIO, CERCA = {}, {} local lp = game:GetService("Players").LocalPlayer local YO = lp and tostring(lp.UserId) or "-"
local function gota(F, q, cam, t, o, Z)
	Au.pone(F) Au.monta(F) local e, k = o.e or 1, o.k or 1 local pos = q.cf[1].Position local dm = pos - cam.Position local d = dm.Magnitude local mira = if d > .01 then dm / d else V(0, 0, -1) local piso = o.piso or pos.Y - 3 local vel = o.vel or V()
	local suelo, full, ce = pos.Y - piso < 5.5, (o.n or 60) > 24, "x" .. (o.clave or "") local mh, arr = plano(mira) local y0 = if suelo then piso else pos.Y - 3 * e local c = V(pos.X, y0, pos.Z) local rico = full and Au.riqueza() > 1
	do local y = os.clock() CERCA[ce] = y local nv = 0 for q, x in CERCA do if y - x < .3 then nv += 1 elseif y - x > 5 then CERCA[q] = nil end end if nv > 2 and o.clave ~= YO then rico = false end end -- muchas auras juntas: las ajenas llevan menos capas
	local lat = t / Z.lat local pu = exp(-3.2 * (lat % 1)) -- el latido: cada tanto toda el aura pega un tirón para arriba
	local H = Z.H * e * (o.alto or 1) * (if o.furia then 1.25 else 1) * (1 + .10 * pu) local cerca = clamp((d - 2.5) / 5, 0, 1) local va = .02 * vel local fr2 = 1 - arr ^ 2
	-- 1 · EL MURO: ronda de fogatas ANCHAS plantadas en el mundo alrededor del cuerpo. Cada una gira sólo sobre su propio eje para mostrar la cara, así que desde cualquier lado hay pared de punta a punta;
	--   las de atrás son altísimas, las de los costados cierran, las de adelante quedan bajitas para que el cuerpo se vea. Corriendo se achica y se tira para atrás: no tapa el camino.
	local cor = 1 - .32 * clamp(vel.Magnitude / 26, 0, 1) local alto = e * (o.alto or 1) * (if o.furia then 1.2 else 1)
	local ab = 0 -- la propia se abre en el medio cuando te movés o pegás (se juega con la cámara atrás: no puede tapar lo de adelante); quieto, arde entera
	if o.clave and o.clave == YO then
		local dt = clamp(t - (MIO.t or t), 0, .1) local mv = max(vel.Magnitude, if MIO.p and dt > 0 then min(60, V(pos.X - MIO.p.X, 0, pos.Z - MIO.p.Z).Magnitude / dt) else 0) / 7 MIO.p = pos for i = 3, 6 do local b = q.cf[i] if b then local r = q.cf[1]:PointToObjectSpace(b.Position) local r0 = MIO[i] if r0 then mv = max(mv, (r - r0).Magnitude / max(1 / 240, dt) / 9) end MIO[i] = r end end
		MIO.t = t if mv > 1 then MIO.q = 1.3 else MIO.q = max(0, (MIO.q or 0) - dt) end MIO.a = (MIO.a or 0) + ((if MIO.q > 0 then 1 else 0) - (MIO.a or 0)) * min(1, dt * (if MIO.q > 0 then 7 else 2)) ab = MIO.a * fr2
	end
	local der = V(-mh.Z, 0, mh.X) local function ventana(s, r, ade) return 1 - .80 * ab * clamp(.2 - ade * 2.5, 0, 1) * clamp((4.6 - abs(s:Dot(der)) * r) / 1.6, 0, 1) end
	-- ninguna capa atraviesa el cuerpo: o va entera por detrás o entera por delante; al cambiar de lado se apaga un instante
	local function hondo(s, r) local a0 = -s:Dot(mh) local z = -a0 * r * e local q if a0 < .42 then q = max(z, 1.75 * e) else q = min(z, -1.75 * e) end return mh * ((q - z) * fr2), 1 - fr2 * (1 - clamp(abs(a0 - .42) / .13, 0, 1)) end
	-- luz de adentro: el cuerpo está parado en el corazón del fuego
	F.petalo(Z.luzin, c + V(0, -1.2 * e, 0) + mh * 1.5 * e, der, ARR, 11 * e, 12.5 * alto * (1 + .06 * pu), 0, k * .62 * (1 - .5 * ab) * fr2, false, cam)
	for w, m in Z.muro do
		if m.rico and not rico then continue end if m.suelo and not suelo then continue end local N = if rico then m.n else math.ceil(m.n * (if full then .72 else .5))
		for i = 1, N do
			local a = (i + (m.des or 0)) / N * 6.283 + t * m.vg local s = V(cos(a), 0, sin(a)) local ade = -s:Dot(mh) * fr2 local b = .5 - .5 * ade local alz = if b < .5 then .875 * (b * 2) ^ 1.7 else 1 - (1 - b) ^ 3
			local op = k * m.op * (1 - (m.cen or 0) * arr ^ 2) * (1 - (m.del or 0) * clamp(ade * 1.8, 0, 1)) * (if m.atras then clamp((.35 - ade) * 1.6, 0, 1) else 1) * (if ade > .2 then cerca else 1) * ventana(s, m.r, ade) local hz, ho = hondo(s, m.r) op *= ho if op < .03 then continue end
			local l = m.l * alto * cor * (m.f0 + (1 - m.f0) * alz) * (.90 + .20 * h(i, 300 + w)) * (1 + .09 * pu + .045 * sin(t * 3.7 + i * 2.2 + w) + .03 * sin(t * 6.1 + i * 1.3))
			local y = (ARR + s * (m.inc + .55 * arr ^ 2) + V(-s.Z, 0, s.X) * .05 * sin(t * 1.7 + i * 2) - va * 1.3).Unit local p = c + s * m.r * e + hz - V(0, (if m.capas then .10 else .07) * l, 0) local an = y:Cross(cam.Position - p - y * (l * .5)).Unit p += V(0, min(.16 * l, abs(an.Y) * l * m.asp * .32), 0) -- la que se inclina sube un poco: así el piso no la corta en línea recta
			if m.capas then F.petalo(m.capas, p, an, y, l * m.asp, l, t * 1.0 + i * .41, op, i % 2 == 0, cam)
			else F.llama(LLA[m.art], t * (m.fps or 20) + i * 5.3, p, an, y, l, op, i % 2 == 0, cam, m.tin[(i - 1) % #m.tin + 1], Z.glo, if m.gop and i % 2 == 0 then m.gop else 0, m.asp / LLA[m.art].asp, if rico and ade < .25 then .34 else nil, .80 + .20 * clamp(.5 + .7 * ade, 0, 1)) end
		end
	end
	-- 1b · corrientes: la energía que corre entre los dibujos, con curva y profundidad de verdad
	local ncr = if rico then Z.nc or 8 elseif full then 5 else 3 for i = 1, ncr do
		local a = (i + .3 * h(i, 351)) / ncr * 6.283 - t * .35 local s = V(cos(a), 0, sin(a)) local ade = -s:Dot(mh) * fr2 local b = .5 - .5 * ade local alz = if b < .5 then .875 * (b * 2) ^ 1.7 else 1 - (1 - b) ^ 3
		local r = 2.0 + 1.1 * h(i, 352) local l = Z.cl * alto * cor * (.22 + .78 * alz) * (.8 + .35 * h(i, 353)) * (1 + .10 * pu) local op = k * Z.co * (1 - .35 * clamp(ade * 2, 0, 1)) * (if ade > .2 then cerca else 1) * ventana(s, r, ade) local hz, ho = hondo(s, r) op *= ho
		F.corriente(c + s * r * e + hz, ARR + s * (.10 + .5 * arr ^ 2) - va, V(-s.Z, 0, s.X), s, l, (2.0 + 1.3 * h(i, 354)) * e * (.5 + .5 * alz), t * (3.2 + 1.2 * h(i, 355)) + i * 1.9, l * .045, op, Z.c0, Z.c1, .30, VELO, 1.1 + .5 * h(i, 356))
	end
	-- 1c · llamitas que se sueltan de la punta y se deshacen subiendo, por todos lados
	if full and Z.fue then for i = 1, if rico then 9 else 4 do local L = .7 + .5 * h(i, 361) local x = t / L + h(i, 362) local cu = floor(x) local u = x - cu local j = i + cu * 31 % 853 local a = h(j, 363) * 6.283 local s = V(cos(a), 0, sin(a)) local ade = -s:Dot(mh) * fr2
		local l = (1.3 + 1.5 * h(j, 364)) * e * (1 - .55 * u) local rr = 2.4 + 1.3 * h(j, 365) local hz, ho = hondo(s, rr) local p = c + s * rr * e + hz + V(0, Z.cl * alto * (if ade > .1 then .10 else .42) * (.6 + .8 * h(j, 366)) + 4.2 * e * u, 0) - va * 3 * u local y = (ARR + s * .35 + V(-s.Z, 0, s.X) * .5 * sin(t * 4 + i)).Unit
		F.petalo(Z.fue, p, y:Cross(cam.Position - p).Unit, y, l * .62, l, t * 1.4 + i * .3, k * min(1, u * 6) * (1 - u) ^ .8 * ho * ventana(s, 2.6, ade), i % 2 == 0, cam) end end
	-- 2 · las llamas: cada una nace en su lugar, crece, se despega y se deshace. Enormes atrás, medianas a los costados, bajitas adelante
	local function arde(i0, n, L0, r0, r1, l0, atras, frente, op0, gop, giro)
		for i = 1, n do
			local L = L0 * (.80 + .45 * h(i, i0 + 1)) local x = t / L + i / n + h(i, i0 + 2) local cu = floor(x) local u = x - cu local j = i + cu * 37 % 797
			local a = (i + .8 * (h(j, i0 + 3) - .5)) / n * 6.283 + t * giro local s = V(cos(a), 0, sin(a)) local tg = V(-s.Z, 0, s.X) local ade = -s:Dot(mh) * fr2 local de = max(0, ade)
			local l = l0 * e * (.72 + .56 * h(j, i0 + 4)) * (1 + (if ade < 0 then -atras * ade else -frente * ade)) * (1 + .12 * pu) local op = op0 * k * (1 - .45 * de) * (if de > .3 then cerca else 1) local lado = h(j, i0 + 6) - .5
			local tin = Z.tin and Z.tin[1 + floor(h(j, i0 + 7) * #Z.tin * .999)] local y = ARR + s * (.10 - .20 * u + .5 * arr ^ 2) + tg * (.30 * lado + .06 * sin(t * 3.1 + i)) - va * (.7 + .8 * u) local rr = r0 + (r1 - r0) * h(j, i0 + 5) local hz, ho = hondo(s, rr) op *= ho * ventana(s, rr, ade) local p = c + s * rr * e + hz local an = y:Cross(cam.Position - p).Unit
			F.llama(LLA[1 + floor(h(j, i0 + 8) * 2.99)], u * 6.1, p + V(0, l * (.20 * u ^ 1.5 - .06), 0), an, y, l, op * min(1, u * 9) * min(1, (1 - u) * 3.4), j % 2 == 0, cam, tin, Z.glo, gop, 1.5)
		end
	end
	if Z.a1 then arde(100, if rico then Z.a1 elseif full then 4 else 2, Z.v1, 1.6, 2.7, Z.HF, .75, .62, .95, .34, .12) end
	-- 3 · el cuerpo también arde: hombros, brazos y cabeza
	if rico and Z.br then for i = 1, 5 do local L = .55 + .25 * h(i, 221) local x = t / L + h(i, 222) local cu = floor(x) local u = x - cu local j = i + cu * 41 % 709 local b = q.cf[if i < 3 then 3 elseif i < 5 then 4 else 2] if b then
		local up, sd = b.UpVector, b.Position - pos sd = V(sd.X, 0, sd.Z) sd = if sd.Magnitude > .1 then sd.Unit else V(0, 0, 0) local alto = if i == 5 then .35 else .95 - 1.5 * (i % 2) * h(j, 223) local at = V(mira.X, 0, mira.Z) * .55 -- del lado de atrás del brazo, para no taparlo
		local l = (1.9 + 1.1 * h(j, 224)) * e * Z.br local pp, an, y, op = b.Position + up * alto * e + sd * .35 + at, V(-mh.Z, 0, mh.X) + V(0, .001, 0), ARR + sd * .30 - va * 1.6 + V(-mh.Z, 0, mh.X) * .2 * (h(j, 226) - .5), .95 * k * min(1, u * 6) * min(1, (1 - u) * 5) * (if i == 5 then 1 else 1 - .92 * fr2 * clamp(-(b.Position - pos):Dot(mh) / .9, 0, 1)) -- el brazo que queda entre la cámara y la cara no tapa la cara
		if Z.fue then F.petalo(Z.fue, pp + V(0, .25 * l * u - .1 * l, 0), an, y, l * .66, l * (.6 + .4 * u), t * 1.3 + i * .37, op, j % 2 == 0, cam) else F.llama(LLA[1 + floor(h(j, 225) * 2.99)], u * 7, pp, an, y, l, op, j % 2 == 0, cam, Z.tin[1], Z.glo, .35, 1.5) end
	end end end
	-- 6 · espirales de energía: suben dándole la vuelta al cuerpo, con un pulso de luz que las recorre
	local nh = if rico then Z.nh or 0 elseif full then min(1, Z.nh or 0) else 0 for j = 1, nh do
		local a0, hh, N = j / nh * 6.283 + t * Z.vh, H * (.62 + .10 * j), 6 local function pt(u) local a = a0 + u * Z.vu * 6.283 local r = Z.r * e * (1.12 - .62 * u ^ 1.4) return c + V(cos(a) * r, .15 + hh * u, sin(a) * r) - va * hh * .14 * u end
		local pa, da = pt(0), (pt(.04) - pt(-.04)) / .08 / N / 3 local wa = .02 for i = 1, N do
			local u = i / N local p, dd = pt(u), (pt(u + .04) - pt(u - .04)) / .08 / N / 3 local m = (pa + p) * .5 - pos local de = max(0, -V(m.X, 0, m.Z).Unit:Dot(mh)) * fr2 local on = .5 + .5 * sin(u * 7 - t * 6.5 + j * 2.4) local w = Z.wh * e * sin(pi * min(.97, u)) ^ .6 * (.55 + .6 * on) if i == N then w = .02 end
			local op = k * (.25 + .75 * on) * (1 - .60 * de) F.tramo(pa, da, p, dd, wa * 3.6, w * 3.6, Z.hc[(j - 1) % #Z.hc + 1], 1 - .72 * op, 1, 0) F.tramo(pa, da, p, dd, wa * .9, w * .9, Z.hn, 1 - .80 * op, 1.05, 0) pa, da, wa = p, dd, w
		end
	end
	-- 7 · descargas cortas entre el piso y el cuerpo
	if rico and Z.ra then for i = 1, Z.nr or 1 do local x = t * 1.9 + i * .47 local cu = floor(x) local u = x - cu local j = cu * 7 + i * 131 if u < .26 and h(j, 31) < .8 then
		local a = h(j, 32) * 6.283 local b = a + 1.2 * (h(j, 33) - .5) local p0 = c + V(cos(a) * Z.r * 1.05 * e, .1 + 1.5 * h(j, 34), sin(a) * Z.r * 1.05 * e) local p1 = c + V(cos(b) * 1.15 * e, (3 + 3.4 * h(j, 35)) * e, sin(b) * 1.15 * e) F.rayo3(p0, p1, 4, 1.1 * e, t, .085 * e, Z.ra, k * (1 - u / .26) ^ .5, j, true)
	end end end
	-- 8 · el piso: resplandor, remolino y una onda en cada latido
	if suelo then
		F.piso("halo", CF(c + V(0, .06, 0)), Z.r * 5.2 * e, Z.glo, 1 - (.55 + .14 * pu) * k) F.piso("halo", CF(c + V(0, .08, 0)), Z.r * 2.8 * e, Z.luz, 1 - (.62 + .14 * pu) * k)
		if full then local u = lat % 1 if u < .7 then u /= .7 F.pisodib(ARO, CF(c + V(0, .14, 0)) * A(pi / 2, 0, 0), (4 + 11 * fre(u)) * e, Z.chi, 1 - .34 * k * (1 - u) ^ 1.4) end F.emite("aura" .. ce, "arrastre", CF(c + V(0, .1, 0)), V(5 * e, .2, 5 * e), 6 * k, nil, .8 * e, .5) end
		if full and Z.disco then for i, d in Z.disco do F.pisodib(d[1], CF(c + V(0, .07 + .03 * i, 0)) * A(pi / 2, 0, t * d[3]), d[2] * e, d[4], 1 - d[5] * k) end end
		if rico and Z.esp then pisoespiral(F, CF(c + V(0, .09, 0)) * A(0, t * .7, 0), Z.r * 4.9 * e, Z.esp2, 1 - (if Z.cen then .38 else .60) * k) pisoespiral(F, CF(c + V(0, .13, 0)) * A(0, t * 1.5 + 1, 0), Z.r * 2.9 * e, Z.esp, 1 - (if Z.cen then .50 else .70) * k) end
	end
	-- 9 · piedritas que la energía levanta del piso
	if rico and Z.pi and suelo then for i = 1, Z.pi do local L = 2.2 + 1.6 * h(i, 41) local x = t / L + h(i, 42) local cu = floor(x) local u = x - cu local j = i + cu * 29 % 613 local a, r = h(j, 43) * 6.283 + .7 * u, (2.3 + 1.5 * h(j, 44)) * e local s = (.20 + .26 * h(j, 45)) * e * min(1, u * 8) * min(1, (1 - u) * 6) if s > .03 then F.malla("roca" .. (i % 3 + 1), CF(c + V(cos(a) * r, .2 + 5.2 * e * u ^ 1.35, sin(a) * r)) * A(t * 1.3 + i, t * .9, i), V(1.2, .9, 1) * s, P(92, 90, 98), 0, ROCA) end end end
	if full then F.emite(ce .. "h", "humareda", CF(c + V(0, 1.2 * e, 0) + V(mira.X, 0, mira.Z) * 1.2 * e), V(3.4 * e, .4, 3.4 * e), (if rico then 7 else 4) * k, Z.hum, 1.05 * e, .55) end
	-- bruma encendida al ras del piso, por delante: junta todas las capas
	if suelo and fr2 > .3 then F.petalo(Z.luzba, c + V(0, -1.5 * e, 0) - mh * 3.6 * e, der, ARR, 12 * e, 4.6 * e, 0, k * .50 * fr2 * cerca, false, cam) end
	F.fogonazo(pos + V(0, .6, 0) - mira * .6, Z.luz, (.50 + .20 * pu) * k, 11 * e)
	F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(4.6 * e, 1, 4.6 * e), (if full then Z.nb or 13 else 5), Z.chi, .95 * e, k)
	-- 10 · polvo de estrellas: titilan alrededor, cada una en su lugar, y suben despacito
	if rico and Z.es then local der, arb = cam.RightVector, cam.UpVector for i = 1, 10 do local L = .8 + .8 * h(i, 61) local x = t / L + h(i, 62) local cu = floor(x) local u = x - cu local j = i + cu * 43 % 887 local a, r = h(j, 63) * 6.283, (1.9 + 2.4 * h(j, 64)) * e local w = (.7 + 1.0 * h(j, 65) ^ 2) * e * sin(pi * u) * (.80 + .20 * sin(t * 23 + i)) local p = V(pos.X + cos(a) * r, y0 + H * (.10 + .72 * h(j, 66)) + 1.1 * u, pos.Z + sin(a) * r) if w > .12 then F.petalo(Z.es, p - arb * w * .5, der, arb, w, w, 0, k * min(1, u * 5) * min(1, (1 - u) * 4), false, cam) end end end
	return e, k, pos, mira, full, c, suelo, ce, H, rico, pu, cerca
end
-- una capa: { dibujo ("s" silueta), color de la punta al pie, ancho, alto, opacidad, corrimiento de cuadros }
local NOCHE_ = ck(P(196, 150, 255), P(120, 92, 255), P(52, 52, 214), P(26, 18, 120))
local ZA = { cl = 10.5, co = .46, c0 = ck(P(255, 196, 90), P(255, 110, 34)), c1 = ck(P(255, 110, 34), P(244, 74, 20)), luzin = { { "H", ck(P(255, 92, 26), P(255, 92, 26)), 1, 1, 1 } }, luzba = { { "B", ck(P(255, 120, 40), P(255, 120, 40)), 1, 1, 1 } }, muro = {
		{ capas = { { "N", ck(P(255, 140, 40), P(240, 60, 20), P(150, 8, 18)), 1, 1, .95 }, { "N", ck(P(120, 6, 14), P(40, 0, 10), P(24, 0, 8)), .84, .84, .90 }, { "N", ck(P(255, 120, 36), P(255, 150, 50), P(255, 200, 100)), .62, .60, .95 } }, n = 6, r = 3.0, l = 13.0, asp = .86, f0 = .14, inc = .08, vg = -.10, op = .95, des = .5, atras = true },
		{ art = "rey", del = .92, n = 4, r = 1.7, l = 13.6, asp = .56, f0 = .2, cen = .85, inc = .03, vg = .07, op = 1, atras = true, gop = .4, tin = { LISO, ck(P(255, 226, 200), T1, T1) }, rico = true },
		{ art = "rey", del = .92, n = 6, r = 2.4, l = 11.0, asp = .60, f0 = .15, cen = .85, inc = .10, vg = .13, op = 1, gop = .4, tin = { LISO, ck(P(255, 226, 200), T1, T1) } },
		{ capas = { { "N", ck(P(255, 110, 30), P(244, 54, 16), P(190, 14, 16)), 1, 1, 0.95 }, { "N", ck(P(255, 170, 60), P(255, 130, 40), P(255, 96, 30)), .80, .82, 0.92 }, { "N", ck(P(255, 236, 160), P(255, 216, 120), P(255, 170, 70)), 0.5, 0.6, 0.85 } }, n = 7, r = 2.9, l = 9.4, asp = .84, f0 = .20, inc = .14, vg = .10, op = .95, des = .5 },
		{ art = "filo", del = .9, n = 6, r = 3.1, l = 9.4, asp = .48, f0 = .15, inc = .20, vg = -.16, op = 1, gop = .35, tin = { ck(T1, P(255, 214, 170), P(255, 120, 60)), ck(P(255, 214, 170), P(255, 190, 130), P(255, 96, 44)) }, rico = true },
		{ art = "pico", del = .8, n = 6, r = 3.7, l = 7.6, asp = .52, f0 = .26, inc = .30, vg = .20, op = 1, gop = .4, tin = { ck(P(255, 236, 190), T1, P(255, 150, 90)), ck(T1, P(255, 220, 180), P(255, 130, 70)) }, rico = true },
		{ capas = { { "N", ck(P(255, 120, 30), P(250, 70, 20), P(214, 30, 16)), 1, 1, 0.95 }, { "N", ck(P(255, 190, 80), P(255, 150, 50), P(255, 120, 40)), .80, .82, 0.92 }, { "N", ck(P(255, 236, 150), P(255, 214, 110), P(255, 190, 90)), 0.42, 0.46, 0.7 } }, n = 9, r = 3.3, l = 3.1, asp = 1.1, f0 = .70, inc = .26, vg = -.24, op = .95, suelo = true },
	}, fue = { { "N", ck(P(214, 10, 20), P(200, 0, 20), P(130, 0, 18)), 1, 1, 0.9 }, { "N", ck(P(255, 70, 30), P(255, 96, 36), P(255, 120, 50)), .80, .82, 0.85 }, { "N", ck(P(255, 180, 80), P(255, 224, 140), P(255, 240, 190)), .52, .58, 0.8 } }, esp = P(255, 150, 60), esp2 = P(214, 60, 24), cen = true, glo = P(255, 92, 30), hum = P(60, 8, 18), v1 = .75, H = 10.5, r = 2.5, op = .60, HF = 7.6, w = .58, ab = .24, lat = 1.5, n = 6, n2 = 4, nl = 7, le = 1.0, br = 1, nh = 2, vh = 1.5, vu = 1.05, wh = .20, hc = { P(255, 120, 40), P(255, 44, 40) }, hn = P(255, 236, 190), ra = P(255, 120, 60), nr = 1, nb = 20,
	capas = { { "s", ck(P(255, 176, 70), P(255, 60, 30), P(196, 10, 26), P(70, 0, 20)), 1, 1, .72 }, { "rey", ck(P(255, 236, 190), T1, T1), .92, .93, 1 }, { "s", ck(P(255, 240, 180), P(255, 190, 80), P(255, 110, 40)), .34, .44, .80, 4 } },
	capal = { { "s", ck(P(255, 190, 90), P(255, 70, 34), P(190, 10, 26)), 1, 1, .92 }, { "s", ck(P(255, 246, 200), P(255, 206, 110)), .46, .56, .9, 3 } }, capa1 = { { "rey", LISO, 1, 1, 1 } },
	ce = ck(P(120, 8, 26), P(226, 26, 30), P(255, 116, 60)), ci = ck(P(200, 20, 26), P(255, 96, 50), P(255, 190, 120)), luz = P(255, 70, 44), chi = P(255, 160, 90) }
local ZG = { nc = 9, cl = 12.0, co = .66, c0 = ck(P(214, 236, 255), P(120, 180, 255)), c1 = ck(P(150, 190, 255), P(90, 90, 255)), luzin = { { "H", ck(P(70, 110, 255), P(70, 110, 255)), 1, 1, 1 } }, luzba = { { "B", ck(P(120, 170, 255), P(120, 170, 255)), 1, 1, 1 } }, fue = { { "N", ck(P(120, 150, 255), P(76, 90, 255), P(50, 54, 220)), 1, 1, 0.9 }, { "N", ck(P(180, 210, 255), P(140, 180, 255), P(110, 150, 255)), .80, .82, 0.85 }, { "N", ck(P(236, 244, 255), P(206, 226, 255), P(150, 190, 255)), 0.4, 0.44, 0.6 } }, muro = {
		{ capas = { { "N", ck(P(84, 96, 255), P(64, 72, 250), P(40, 40, 200)), 1, 1, 0.8 }, { "N", ck(P(140, 176, 255), P(130, 176, 255), P(120, 170, 255)), .80, .82, 0.75 }, { "N", ck(P(226, 236, 255), P(255, 255, 255), P(255, 255, 255)), .52, .58, 0.8 } }, n = 6, r = 3.1, l = 15.0, asp = .84, f0 = .15, inc = .10, vg = -.10, op = .85, des = .5, atras = true },
		{ art = "azul", n = 5, r = 1.6, l = 16.5, asp = .60, f0 = .2, inc = .02, vg = .07, op = 1, atras = true, gop = .5, tin = { ck(T1, P(232, 242, 255), P(120, 150, 255)), ck(P(236, 226, 255), T1, P(110, 130, 255)) }, rico = true },
		{ art = "azul", n = 9, r = 2.6, l = 11.2, asp = .64, f0 = .18, inc = .12, vg = .13, op = 1, gop = .45, tin = { ck(T1, P(232, 242, 255), P(120, 150, 255)), ck(P(236, 226, 255), T1, P(110, 130, 255)) } },
		{ capas = { { "N", ck(P(120, 150, 255), P(76, 90, 255), P(50, 54, 220)), 1, 1, 0.9 }, { "N", ck(P(180, 210, 255), P(140, 180, 255), P(110, 150, 255)), .80, .82, 0.85 }, { "N", ck(P(236, 244, 255), P(206, 226, 255), P(150, 190, 255)), 0.4, 0.44, 0.6 } }, n = 8, r = 3.3, l = 3.0, asp = 1.15, f0 = .70, inc = .26, vg = -.24, op = .95, suelo = true },
	},  tin = { ck(P(226, 214, 255), T1, T1), ck(P(255, 196, 255), P(244, 226, 255), T1), ck(P(190, 226, 255), P(230, 244, 255), T1) }, glo = P(70, 96, 255), hum = P(58, 62, 150), a1 = 6, v1 = 1.05, esp2 = P(84, 110, 255), H = 13.5, r = 2.45, op = .64, HF = 7.0, w = .74, ab = .16, lat = 1.9, n = 6, n2 = 4, nl = 8, le = 1.15, br = 1, nh = 3, vh = 1.7, vu = 1.15, wh = .20, hc = { P(130, 170, 255), P(190, 150, 255), P(130, 240, 255) }, hn = P(250, 252, 255), ra = P(176, 206, 255), nr = 2, pi = 7, es = { { "E", ck(P(236, 242, 255), P(214, 224, 255)), 1, 1, 1 } }, esp = P(176, 200, 255), nb = 16,
	capas = { { "s", ck(P(236, 226, 255), P(170, 150, 255), P(84, 92, 255), P(40, 34, 190)), 1, 1, .78 }, { "azul", ck(T1, P(226, 236, 255), T1), .98, .96, .96 }, { "s", ck(P(255, 255, 255), P(226, 240, 255), P(150, 210, 255)), .32, .46, .82, 4 } },
	capal = { { "s", ck(P(236, 228, 255), P(150, 170, 255), P(80, 90, 255)), 1, 1, .92 }, { "s", ck(T1, P(232, 242, 255)), .46, .56, .92, 3 } }, capa1 = { { "azul", LISO, 1, 1, 1 } },
	ce = ck(P(90, 96, 255), P(150, 190, 255), P(226, 238, 255)), ci = ck(P(186, 176, 255), P(226, 236, 255), P(250, 252, 255)), luz = P(150, 186, 255), chi = P(214, 228, 255) }
local ZJ = { nc = 9, cl = 11.4, co = .66, c0 = ck(P(255, 170, 255), P(190, 90, 255)), c1 = ck(P(190, 90, 255), P(80, 40, 255)), luzin = { { "H", ck(P(120, 50, 255), P(120, 50, 255)), 1, 1, 1 } }, luzba = { { "B", ck(P(190, 90, 255), P(190, 90, 255)), 1, 1, 1 } }, fue = { { "N", ck(P(190, 80, 255), P(110, 40, 246), P(60, 20, 190)), 1, 1, 0.9 }, { "N", ck(P(236, 130, 255), P(190, 90, 255), P(140, 70, 255)), .80, .82, 0.85 }, { "N", ck(P(255, 200, 255), P(244, 160, 255), P(200, 120, 255)), 0.4, 0.44, 0.6 } }, muro = {
		{ capas = { { "N", ck(P(104, 36, 240), P(76, 24, 220), P(44, 12, 150)), 1, 1, 0.85 }, { "N", ck(P(190, 70, 255), P(180, 70, 255), P(180, 80, 255)), .80, .82, 0.8 }, { "N", ck(P(255, 150, 255), P(255, 190, 255), P(255, 214, 255)), .52, .58, 0.75 } }, n = 6, r = 3.1, l = 14.0, asp = .86, f0 = .16, inc = .10, vg = -.10, op = .92, des = .5, atras = true },
		{ art = "azul", n = 5, r = 1.6, l = 15.4, asp = .60, f0 = .2, inc = .02, vg = .07, op = 1, atras = true, gop = .5, tin = { ck(P(255, 176, 255), P(255, 120, 255), P(190, 60, 255)), ck(P(224, 150, 255), P(255, 110, 255), P(150, 60, 255)) }, rico = true },
		{ art = "azul", n = 9, r = 2.6, l = 10.6, asp = .64, f0 = .19, inc = .12, vg = .13, op = 1, gop = .45, tin = { ck(P(255, 176, 255), P(255, 120, 255), P(190, 60, 255)), ck(P(224, 150, 255), P(255, 110, 255), P(150, 60, 255)) } },
		{ capas = { { "N", ck(P(190, 80, 255), P(110, 40, 246), P(60, 20, 190)), 1, 1, 0.9 }, { "N", ck(P(236, 130, 255), P(190, 90, 255), P(140, 70, 255)), .80, .82, 0.85 }, { "N", ck(P(255, 200, 255), P(244, 160, 255), P(200, 120, 255)), 0.4, 0.44, 0.6 } }, n = 8, r = 3.3, l = 3.0, asp = 1.15, f0 = .70, inc = .26, vg = -.24, op = .95, suelo = true },
	}, esp = P(214, 140, 255), esp2 = P(104, 44, 255), tin = { ck(P(255, 120, 255), P(255, 150, 255), P(255, 190, 255)), ck(P(206, 110, 255), P(226, 150, 255), P(255, 214, 255)), ck(P(150, 200, 255), P(190, 210, 255), P(236, 226, 255)) }, glo = P(116, 44, 255), hum = P(46, 22, 104), a1 = 6, v1 = 1.1, H = 12, r = 2.5, op = .62, HF = 6.6, w = .74, ab = .22, lat = 1.7, n = 6, n2 = 4, nl = 7, le = 1.05, br = 1, nh = 2, vh = -1.4, vu = -1.2, wh = .20, hc = { P(70, 120, 255), P(255, 80, 190) }, hn = P(244, 236, 255), ra = P(170, 120, 255), nr = 1, pi = 5, es = { { "E", ck(P(255, 226, 255), P(214, 200, 255)), 1, 1, 1 } }, nb = 14,
	capas = { { "s", ck(P(255, 150, 240), P(170, 80, 255), P(70, 40, 226), P(24, 10, 90)), 1, 1, .82 }, { "azul", ck(P(255, 170, 255), P(226, 170, 255), P(150, 130, 255)), .98, .95, .95 }, { "s", ck(P(255, 236, 255), P(196, 190, 255), P(90, 220, 255)), .32, .44, .78, 4 } },
	capal = { { "s", ck(P(255, 160, 240), P(150, 90, 255), P(60, 50, 235)), 1, 1, .92 }, { "s", ck(P(255, 240, 255), P(200, 214, 255)), .46, .56, .9, 3 } }, capa1 = { { "azul", ck(P(255, 150, 255), P(200, 150, 255)), 1, 1, 1 } },
	ce = ck(P(66, 34, 214), P(120, 70, 255), P(170, 120, 255)), ci = ck(P(120, 84, 255), P(150, 150, 255), P(206, 200, 255)), luz = P(124, 90, 255), chi = P(196, 170, 255) }
local ZI = { nc = 6, cl = 7.6, co = .34, c0 = ck(P(255, 226, 130), P(255, 160, 50)), c1 = ck(P(255, 160, 50), P(250, 84, 20)), luzin = { { "H", ck(P(255, 140, 40), P(255, 140, 40)), 1, 1, 1 } }, luzba = { { "B", ck(P(255, 170, 70), P(255, 170, 70)), 1, 1, 1 } }, muro = {
		{ capas = { { "N", ck(P(255, 96, 20), P(246, 84, 20), P(200, 44, 16)), 1, 1, 0.9 }, { "N", ck(P(255, 150, 40), P(255, 160, 44), P(255, 140, 40)), .80, .82, 0.85 }, { "N", ck(P(255, 214, 100), P(255, 226, 120), P(255, 206, 96)), .46, .54, .7 } }, n = 6, r = 1.9, l = 8.4, asp = .92, f0 = .22, inc = .12, vg = -.12, op = .95, des = .5 },
		{ capas = { { "N", ck(P(255, 96, 20), P(246, 84, 20), P(200, 44, 16)), 1, 1, 0.9 }, { "N", ck(P(255, 150, 40), P(255, 160, 44), P(255, 140, 40)), .80, .82, 0.85 }, { "N", ck(P(255, 214, 100), P(255, 226, 120), P(255, 206, 96)), .46, .54, .7 } }, n = 3, r = 1.1, l = 9.8, asp = .80, f0 = .2, inc = .02, vg = .09, op = .95, atras = true, rico = true },
		{ capas = { { "N", ck(P(255, 120, 30), P(250, 70, 20), P(226, 60, 16)), 1, 1, 0.95 }, { "N", ck(P(255, 190, 80), P(255, 150, 50), P(255, 120, 40)), .80, .82, 0.92 }, { "N", ck(P(255, 236, 150), P(255, 214, 110), P(255, 190, 90)), 0.42, 0.46, 0.7 } }, n = 7, r = 3.0, l = 2.6, asp = 1.1, f0 = .75, inc = .24, vg = .2, op = .95, suelo = true },
	}, fue = { { "N", ck(P(255, 96, 20), P(246, 84, 20), P(200, 44, 16)), 1, 1, 0.9 }, { "N", ck(P(255, 150, 40), P(255, 160, 44), P(255, 140, 40)), .80, .82, 0.85 }, { "N", ck(P(255, 214, 100), P(255, 226, 120), P(255, 206, 96)), .46, .54, .7 } }, glo = P(255, 112, 24), hum = P(84, 66, 58), v1 = .7, H = 8.6, r = 2.35, op = .52, HF = 5.0, w = .56, ab = .22, lat = 1.2, n = 6, nl = 4, le = .85, br = .8, nb = 12,
	capas = { { "s", ck(P(255, 110, 40), P(226, 50, 22), P(150, 16, 16)), 1, 1, .92 }, { "s", ck(P(255, 196, 80), P(255, 140, 36), P(240, 84, 24)), .78, .84, .95, 2 }, { "s", ck(P(255, 250, 206), P(255, 226, 140)), .46, .58, .92, 4 } }, capal = { { "s", ck(P(255, 150, 50), P(236, 60, 26)), 1, 1, .9 }, { "s", ck(P(255, 244, 190), P(255, 206, 110)), .46, .56, .9, 3 } }, capa1 = { { "s", ck(P(255, 170, 60), P(236, 70, 26)), 1, 1, 1 } },
	ce = ck(P(214, 40, 24), P(255, 132, 40), P(255, 204, 96)), ci = ck(P(255, 140, 50), P(255, 206, 110), P(255, 240, 196)), luz = P(255, 176, 84), chi = P(255, 208, 120) }
function Au.asgore(F, q, cam, t, o)
	if (o.k or 1) < .02 then return end local e, k, pos, mira, full, c, suelo, ce, H, rico, pu, cerca = gota(F, q, cam, t, o, ZA) local ca = q.cf[2]
	-- la corona del rey: cinco puntas de fuego que flotan sobre la cabeza
	if rico and ca and not o.sincorona then for i = 1, 5 do local a = i / 5 * 6.283 + t * .8 local s = V(cos(a), 0, sin(a)) local l = (1.0 + .35 * (i % 2) + .12 * sin(t * 8 + i * 2)) * e F.petalo(ZA.capal, ca.Position + V(0, .95 * e, 0) + s * .72 * e, V(-s.Z, 0, s.X), ARR + s * .30, .62 * e, l, t * 1.2 + i * .7, k * cerca, i % 2 == 0, cam) end end
end
function Au.goku(F, q, cam, t, o)
	if (o.k or 1) < .02 then return end local e, k, pos, mira, full, c, suelo, ce, H, rico, pu, cerca = gota(F, q, cam, t, o, ZG)
	-- el aro de los ángeles: rodea los hombros, inclinado, con dos vueltas que giran al revés
	if full then local g = CF(pos + V(0, 1.15 * e, 0)) * A(.30 + .05 * sin(t * 1.3), t * .4, .10) F.aro3(g, 2.15 * e, .20 * e, P(150, 190, 255), 1 - .75 * k * cerca, 1.1, .10, t * 1.6) F.aro3(g, 2.15 * e, .06 * e, BL, 1 - k * cerca, 1.1, .18, t * 1.6 + .2, true) end
	-- gotas de luz que se despegan del piso y suben derecho
	for i = 1, if rico then 8 elseif full then 4 else 3 do local L = 1.0 + .7 * h(i, 411) local x = t / L + h(i, 412) local cu = floor(x) local u = x - cu local j = i + cu * 53 % 911 local a, r = h(j, 413) * 6.283 + .5 * u, (1.8 + 1.8 * h(j, 414)) * e local p = V(pos.X + cos(a) * r, c.Y + .2 + H * .7 * u ^ 1.3, pos.Z + sin(a) * r) local w = k * min(1, u * 6) * (1 - u) ^ .5 F.tramo(p - V(0, 1.1 * e, 0), V(0, .3, 0), p, V(0, .3, 0), .03, .16 * e * w, P(196, 216, 255), 1 - .7 * w, 1, 1) end
end
function Au.gojo(F, q, cam, t, o)
	if (o.k or 1) < .02 then return end local e, k, pos, mira, full, c, suelo, ce, H, rico = gota(F, q, cam, t, o, ZJ)
	-- dos soles que le dan la vuelta: azul y rojo, cada uno con su disco y su estela
	if full then for i = 0, 1 do local a = t * 1.1 + i * pi local function sol(a) return pos + V(cos(a) * 3.3 * e, .9 + .5 * sin(a * 1.45 + i * 2), sin(a) * 3.3 * e) end local p = sol(a) local col, c2 = if i == 0 then P(50, 120, 255) else P(255, 52, 66), if i == 0 then P(170, 214, 255) else P(255, 176, 170)
		if not (o.sinfrente and (p - pos):Dot(mira) < 0) then
			F.esf(p, .27 * e, P(10, 6, 26), 0, Enum.Material.SmoothPlastic) local g = CF(p) * A(.34 + .1 * sin(t + i), 0, .2) F.aro3(g, .50 * e, .20 * e, c2, 1 - .95 * k, 1.1, .12, t * 6) F.aro3(g, .80 * e, .20 * e, col, 1 - .85 * k, 1.1, .30, t * 4.4 + 2)
			if rico then local pa = p for z = 1, 4 do local b = a - z * .30 local p1 = sol(b) local dd = (sol(b - .05) - sol(b + .05)) / .1 * .30 / 3 local d0 = (sol(b + .25) - sol(b + .35)) / .1 * .30 / 3 F.tramo(pa, d0, p1, dd, .34 * e * (1 - (z - 1) / 4), .34 * e * (1 - z / 4) + .01, col, 1 - .62 * k * (1 - (z - 1) / 4), 1, 0) pa = p1 end end
		end end end
end
function Au.ippo(F, q, cam, t, o)
	if (o.k or 1) < .02 then return end local e, k, pos, mira, full = gota(F, q, cam, t, o, ZI)
	-- el Dempsey: dos cintas que dibujan el 8 acostado alrededor del cuerpo, una roja y una azul
	local L = q.cf[1].LookVector local pl = V(L.X, 0, L.Z) pl = if pl.Magnitude < .1 then V(0, 0, -1) else pl.Unit local g = CFrame.lookAt(pos, pos + pl) * CF(0, .1 * e, 0) local n = if full then 7 else 4
	for z = 0, 1 do local col = if z == 0 then P(255, 66, 52) else P(70, 134, 255) local a0 = t * 4.6 + z * pi local pa = 2.3 / n local ant = ocho(a0, 2.9 * e, .9 * e, 2.3 * e, g)
		for i = 1, n do local a = a0 - i * pa local p = ocho(a, 2.9 * e, .9 * e, 2.3 * e, g) local d0, d1 = (p - ocho(a + 2 * pa, 2.9 * e, .9 * e, 2.3 * e, g)) / 6, (ocho(a - pa, 2.9 * e, .9 * e, 2.3 * e, g) - ant) / 6 local u0, u1 = 1 - (i - 1) / n, 1 - i / n
			if not (o.sinfrente and (p - pos):Dot(mira) < -.35) then F.tramo(ant, d0, p, d1, .24 * e * sin(pi * min(1, u0 * 1.02)) ^ .6 * (.35 + .65 * u0), .24 * e * sin(pi * min(1, u1 * 1.02)) ^ .6 * (.35 + .65 * u1), col, 1 - .9 * k * (.4 + .6 * u0), 1.1, 0, true) end ant = p end
	end
end
-- todos los dibujos de las auras, para la pantalla de carga
function Au.imagenes()
	local L = { ARO, 90046104051586, 118593821617495, 76930668449842, 106007393804060 } local function mete(q) for _, x in q do L[#L + 1] = x end end
	mete(ID) mete(ESP) for _, q in LLA do mete(q.ids) end for _, d in FUE do mete(d[7]) end return L
end
return Au
