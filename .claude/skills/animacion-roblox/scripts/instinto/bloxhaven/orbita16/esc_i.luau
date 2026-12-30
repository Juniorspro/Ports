----------------------------------------------------------------- herramientas de IPPO
local AZI, CEL, DOR, ROG, VER = P(58, 124, 255), P(150, 208, 255), P(255, 208, 104), P(255, 74, 66), P(196, 204, 96)
local LISA, ARR, FUERZA = Enum.Material.SmoothPlastic, V(0, 1, 0), Enum.Material.ForceField
local Vo = require(script.Parent.Parent:WaitForChild("Volumen"))
local chispazo = Au.chispazo
local function razon() local z = S.cam.ViewportSize return z.X / max(z.Y, 1) end
local function pp(cam, d, x, y) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local w = a * razon() return cam.Position + cam.LookVector * d + cam.RightVector * (x * w) + cam.UpVector * (y * a), a, w end
local function liso(cam, d, color) if S.miron then return end local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) F.malla("bloque", cam * CF(0, 0, -d), V(min(2000, a * max(razon(), 1) * 1.3), min(2000, a * 1.3), .2), color, 0, NEON) end
local function franjas(k) if k > .002 then F.pantalla("", 21, NE, 0, { w = 1.4, h = k * 2, x = .5, y = 0 }) F.pantalla("", 21, NE, 0, { w = 1.4, h = k * 2, x = .5, y = 1 }) end end
local function polvillo(cam, t, n, color, op, sem, sube) -- motas de luz que viven en el lugar
	local L, c = 30, cam.Position + cam.LookVector * 13
	for i = 1, n do
		local p = V(h(i, sem) * L + sin(t * .5 + i) * .8, h(i, sem + 1) * L + t * (sube or 3) * (.12 + .10 * h(i, sem + 2)), h(i, sem + 3) * L + cos(t * .4 + i * 2) * .8) - c + V(1, 1, 1) * L / 2
		p = V(p.X % L, p.Y % L, p.Z % L) - V(1, 1, 1) * L / 2 + c local d = (p - cam.Position).Magnitude local b = min(1, max(0, d - 2.5) * .4) * (1 - ss(17, 24, d))
		F.mota(p, (.035 + .06 * h(i, sem + 5)) * op * b * (.65 + .35 * sin(t * (3 + 3 * h(i, sem + 4)) + i * 2)), if i % 4 == 0 then BL else color)
	end
end
local function sol(pos, w, t, color, k)
	if k < .02 then return end
	local v = (pos - S.cam.CFrame.Position).Unit local x = v:Cross(ARR).Unit local y = x:Cross(v)
	F.esf(pos, w * .75, P(255, 246, 220), 1 - k) F.cartel("halo", pos, w * 8, w * 8, nil, color, 1 - .8 * k, 0, 1.7) F.cartel("halo", pos, w * 3.4, w * 3.4, nil, BL, 1 - .6 * k, 0, 2)
	for i = 1, 15 do local a = i * 2.399 + .06 * t local d = x * cos(a) + y * sin(a) local l = w * (2.0 + 3.4 * h(i, 501)) * (.8 + .2 * sin(t * (.9 + h(i, 502)) + i * 2)) F.tramo(pos + d * w * .7, d * l * .3, pos + d * (w * .7 + l), d * l * .3, w * .08, w * (.35 + .6 * h(i, 503)), color, 1 - (.20 + .16 * h(i, 504)) * k, 1.7, 2) end
end
-- rayas de velocidad con cuerpo: cruzan el cuadro a distintas distancias. dir: 1 hacia la derecha · rot: inclinación en grados
local function rayado(cam, t, n, op, vel, sem, col, d0, d1, rot, grueso)
	local g = rad(rot or 0) local ex, ey = cos(g), sin(g)
	for i = 1, n do
		local v = vel * (.7 + .8 * h(i, sem)) local x = t * v + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 37 % 883 local d = mez(d0, d1, h(j, sem + 2)) local y = (h(j, sem + 3) - .5) * 1.5 local z = (u - .5) * 2.6 local l = .30 + .55 * h(j, sem + 4)
		local a, _, w = pp(cam, d, z * ex - y * ey / razon(), z * ey * razon() + y * ex) local b = pp(cam, d, (z + l) * ex - y * ey / razon(), (z + l) * ey * razon() + y * ex) local e = b - a
		F.tramo(a, e * .33, b, e * .33, d * .004, d * (grueso or .02) * (.3 + h(j, sem + 5)), if type(col) == "table" then col[i % #col + 1] else col, 1 - op * (.4 + .6 * h(j, sem + 6)), 1.8, 1)
	end
end
-- rayas que salen de un punto y se vienen encima
local function abanico(cam, p, t, n, op, sem, col, r0, r1)
	local tq = floor(t * 24) for i = 1, n do local a = (i + .8 * h(i + tq * 3, sem)) / n * 6.283 local d = cam.RightVector * cos(a) + cam.UpVector * sin(a) local x, y = r0 * (1 + .5 * h(i + tq, sem + 1)), r1 * (.7 + .5 * h(i + tq, sem + 2)) F.tramo(p + d * x - cam.LookVector * .4, d * (y - x) * .33, p + d * y - cam.LookVector * 2.5, d * (y - x) * .33, .02, .10 + .34 * h(i + tq, sem + 3), if type(col) == "table" then col[i % #col + 1] else col, 1 - op, 2, 1) end
end
----------------------------------------------------------------- el rastro: por dónde pasó el cuerpo de verdad, no un dibujo
local POSES, TMQ = {}, {}
local function rastro(esc, quien, t, t0, n, paso) -- guarda las últimas n poses del que se mueve
	local c = 0
	for i = 0, n do local x = t - i * paso if x < t0 then break end local v = C.pose(esc, quien, x, TMQ) if not v or v[2] < -30 then break end c += 1 local cf = POSES[c] or {} POSES[c] = cf C.fk(v, S.raiz, cf) end
	return c
end
local function cola(c, k, off, w, color, op, luz, z) -- cinta que une el mismo punto del cuerpo a lo largo del rastro
	if c < 3 then return end local L = {} for i = 1, c do L[i] = (POSES[i][k] * off).Position end
	for i = 1, c - 1 do local a, b = L[i], L[i + 1] local d0, d1 = (b - (L[i - 1] or a)) / (if i == 1 then 3 else 6), ((L[i + 2] or b) - a) / (if i + 2 > c then 3 else 6) local u0, u1 = 1 - (i - 1) / (c - 1), 1 - i / (c - 1) local g0, g1 = .12 + .88 * sin(pi * u0 ^ 1.6), if i == c - 1 then .02 else .12 + .88 * sin(pi * u1 ^ 1.6)
		F.tramo(a, d0, b, d1, w * .52 * g0, w * .52 * g1, color, 1 - .82 * op * (.10 + .90 * u0), (luz or 2) * .8, 0, true, z) -- hebra entera, sin baldosas; la fina va suelta al costado
		local s0, s1 = w * .55 * (.4 + u0) * (.6 + .4 * sin(u0 * 9)), w * .55 * (.4 + u1) * (.6 + .4 * sin(u1 * 9)) F.tramo(a + ARR * s0, d0, b + ARR * s1, d1, w * .13 * g0, w * .13 * g1, color, 1 - op * (.05 + .8 * u0), luz or 2, 0, true, z) end
end
local function colas(c, k, w, op) -- azul, blanca y roja, trenzadas
	cola(c, k, CF(0, 0, 0), w, BL, op, 2.4) cola(c, k, CF(.35, .45, .1), w * .75, AZI, op * .9, 2) cola(c, k, CF(-.35, -.45, .1), w * .6, ROG, op * .8, 2) cola(c, k, CF(.35, .45, .1), w * .26, BL, op, 3)
end
----------------------------------------------------------------- el golpe: blanco, dorado y azul. Aire que se abre, astillas de luz, lenguas y chispas (nada líquido)
local function golpazo(u, p, d, fz, sem, sigue)
	if u < 0 or u > .62 then return end
	local e, op = fuera(u / .30), 1 - ss(.16, .55, u) local g = Vo.hacia(p, d)
	if u < .06 then F.esf(p, fz * (.5 + 9 * u), BL, .05) end F.esf(p, fz * (.45 + 1.0 * e), P(255, 244, 214), 1 - .7 * op * (1 - e * .7)) F.fogonazo(p, P(255, 238, 200), 4.5 * op ^ 2 * fz * (S.suave or 1), 12 + 7 * fz)
	F.burbuja3(p, fz * (.8 + 3.0 * e), CEL, op * .75) F.burbuja3(p + d * fz * e, fz * (.5 + 1.7 * e), P(255, 232, 170), op * .7)
	for i = 0, 3 do local v = u - i * .035 if v > 0 then local z = fuera(v / .34) F.aro3(g * CF(0, fz * (.3 + 1.5 * i) * z, 0) * A(.12 * sin(i * 3 + sem), 0, .12 * cos(i * 2 + sem)), fz * (.5 + (3.6 - .55 * i) * z), fz * (.36 - .06 * i) * (1 - z) + .05, if i % 2 == 0 then BL elseif i == 1 then DOR else AZI, 1 - op * (1 - .15 * i), 2.4) end end
	for i = 1, 14 do local a = h(i, sem + 11) * 6.283 local q = .35 + 1.1 * h(i, sem + 12) local dir = (g * CF(cos(a) * q, 1, sin(a) * q)).Position - p dir = dir.Unit local l = fz * (1.0 + 4.6 * h(i, sem + 13)) * e F.astilla(p + dir * l, dir, fz * (1.5 * (1 - u * 1.6)) * (.4 + h(i, sem + 14)), .13 * fz * op, if i % 3 == 0 then DOR elseif i % 3 == 1 then BL else CEL) end
	for i = 1, 9 do local a = (i + h(i, sem + 21)) / 9 * 6.283 local dir = ((g * CF(cos(a) * 1.3, .55, sin(a) * 1.3)).Position - p).Unit local l = fz * (1.4 + 3.2 * h(i, sem + 22)) * e F.lengua(p + dir * fz * .5 * e, dir, l, fz * .38 * op, g:VectorToWorldSpace(V(-sin(a), 0, cos(a))) * (.4 - .8 * h(i, sem + 23)) * l * .4, if i % 3 == 0 then DOR elseif i % 3 == 1 then BL else AZI, 1 - .8 * op, 2.2) end
	F.chispas("gi" .. sem, u, p, d, fz * .85, P(255, 236, 184), AZI) if u < .2 then chispazo(p, p + d * fz * 4 + V(0, h(sem, 3) * 2 - 1, 0), 5, 1.2 * fz, S.t, .07 * fz, CEL, 1 - u * 5, sem) end
end
----------------------------------------------------------------- el ∞ grande, de luz
local HEB = { { -.55, .96, .30, 1, .55 }, { -.25, 1.05, .16, 2, .95 }, { 0, 1, .52, 1, .60 }, { .05, 1.0, .20, 2, 1 }, { .32, .93, .28, 3, .75 }, { .6, 1.08, .12, 2, .8 }, { .45, 1.0, .14, 1, .9 } }
local function infinito(g, x, y, k0, k1, w, op, t) -- se dibuja de k0 a k1 (0 a 1): hebras finas y enteras a distinta profundidad, que se cruzan y se trenzan
	if k1 - k0 < .02 or op < .03 then return end local n, ojo = 24, workspace.CurrentCamera.CFrame.Position local entero = k1 - k0 > .985
	for c, H in HEB do
		local function en(a) local e = H[2] + .05 * sin(a * 3 + c * 1.7 + t * 2.2) return g * V(x * e * sin(a), y * e * sin(2 * a) + .16 * sin(a * 5 + t * 4 + c), H[1] + .6 * cos(a * 2 + t * 3 + c * .5)) end
		local col = if H[4] == 1 then AZI elseif H[4] == 2 then BL else ROG
		for i = 0, n - 1 do local a, b = mez(k0, k1, i / n) * 6.283, mez(k0, k1, (i + 1) / n) * 6.283 local s = b - a local p, q = en(a), en(b)
			local cer = clamp(((p + q) * .5 - ojo).Magnitude / 9 - .55, 0, 1) -- lo que pasa pegado a la cámara se apaga
			local o_ = op * H[5] * cer * (.62 + .38 * sin(a * 2 - t * 7 + c * 2.1)) if o_ > .04 then
				local f0, f1 = 1, 1 if not entero then f0, f1 = sin(pi * clamp(i / n, .02, .98)) ^ .5, sin(pi * clamp((i + 1) / n, .02, .98)) ^ .5 end
				local r0, r1 = .55 + .45 * sin(a * 3 + c + t * 5), .55 + .45 * sin(b * 3 + c + t * 5)
				F.tramo(p, (en(a + .02) - en(a - .02)) / .04 * s / 3, q, (en(b + .02) - en(b - .02)) / .04 * s / 3, w * H[3] * f0 * r0 * 1.6, w * H[3] * f1 * r1 * 1.6, col, 1 - o_, if c % 3 == 1 then 1.4 else 2, 0, true) end end
	end
end
----------------------------------------------------------------- el ring: postes, tres sogas y lona. Se levanta del piso de la calle
local RZ, RR = -3.4, 9.6
local function ring(t, k, cam, luzk, sinlona)
	if k < .02 then return end
	local e = fuera(k) local function W(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	if not sinlona then
		F.malla("bloque", S.raiz * CF(0, .06, RZ), V(RR * 2.1 * e, .10, RR * 2.1 * e), P(38, 88, 186), .06 + .6 * (1 - k), LISA) F.malla("bloque", S.raiz * CF(0, .09, RZ), V(RR * 1.55 * e, .08, RR * 1.55 * e), P(66, 126, 226), .10 + .6 * (1 - k), LISA)
		for s = -1, 1, 2 do F.malla("bloque", S.raiz * CF(s * RR * .775 * e, .10, RZ), V(.16, .09, RR * 1.55 * e), P(232, 240, 255), .1, LISA) F.malla("bloque", S.raiz * CF(0, .10, RZ + s * RR * .775 * e), V(RR * 1.55 * e, .09, .16), P(232, 240, 255), .1, LISA) end
		for i = 1, 16 do local x, z, l = (h(i, 901) - .5) * 1.4 * RR, (h(i, 902) - .5) * 1.4 * RR, 1 + 3.4 * h(i, 903) F.malla("bloque", S.raiz * CF(x * e, .135, RZ + z * e) * A(0, .5 + .25 * h(i, 904), 0), V(.05 + .07 * h(i, 905), .01, l), P(196, 216, 255), .45, LISA) end -- roces de zapatillas en la lona
	end
	local lc = S.raiz:PointToObjectSpace(cam.Position) local yk = 5.4 * e
	for a = -1, 1, 2 do for b = -1, 1, 2 do
		local col = if a == b then (if a > 0 then P(214, 34, 40) else P(40, 96, 226)) else P(238, 240, 246) local x, z = a * RR, RZ + b * RR
		if (V(x, 0, z) - V(lc.X, 0, lc.Z)).Magnitude > 4 then F.malla("cilindro", S.raiz * CF(x, yk / 2, z) * A(0, 0, pi / 2), V(yk, .55, .55), P(210, 216, 228), 0, LISA) F.malla("bloque", S.raiz * CF(x - a * .45, yk * .56, z - b * .45) * A(0, rad(45), 0), V(.8, yk * .72, .5), col, 0, LISA) F.malla("bola", S.raiz * CF(x, yk + .15, z), V(.8, .8, .8), col, 0, LISA) F.mota(W(x, yk + .5, z), .16 * luzk, P(255, 244, 206)) F.cartel("halo", W(x, yk + .5, z), 3.2, 3.2, nil, P(255, 232, 170), 1 - .4 * luzk, 0, 1.4) end
	end end
	for j = 1, 3 do local y = (1.35 + 1.25 * (j - 1)) * e local col = if j == 1 then P(66, 118, 240) elseif j == 2 then P(244, 246, 250) else P(224, 48, 50)
		for q = 1, 4 do local fu = if q == 1 then lc.X > RR - .5 elseif q == 2 then lc.X < -RR + .5 elseif q == 3 then lc.Z > RZ + RR - .5 else lc.Z < RZ - RR + .5
			if not fu then local a, b if q < 3 then local x = if q == 1 then RR else -RR a, b = W(x, y, RZ - RR), W(x, y, RZ + RR) else local z = if q == 3 then RZ + RR else RZ - RR a, b = W(-RR, y, z), W(RR, y, z) end
				local te = .05 * sin(t * 23 + j * 2 + q) * (S.golpe or 0) local m = (a + b) / 2 + V(0, -.12 + te, 0) F.haz(a, m, .15, col, 0) F.haz(m, b, .15, col, 0) end end end
end
local function focos(t, k, cam, n, tono) -- luces del estadio: conos desde arriba, con el polvo flotando adentro, y los flashes de la gente a lo lejos
	if k < .02 then return end local function W(x, y, z) return (S.raiz * CF(x, y, z)).Position end tono = tono or P(255, 244, 190)
	for i = 1, n or 6 do local a = i / (n or 6) * 6.283 + .5 local b, e = W(cos(a) * 15, 24, RZ + sin(a) * 15), W(cos(a + 2.4) * (3 + sin(t * .7 + i)), 0, RZ + sin(a + 2.4) * 3) local d = (e - b) F.tramo(b, d * .33, e, d * .33, 1.0, 6.4, tono, 1 - .10 * k, 1.1, 2) F.tramo(b, d * .33, e, d * .33, .4, 2.6, BL, 1 - .08 * k, 1.2, 2) F.mota(b, .5 * k, BL) F.cartel("halo", b, 7, 7, nil, tono, 1 - .5 * k, 0, 1.6) end
	for i = 1, 26 do local x = t * (1.6 + h(i, 911)) + h(i, 912) local c = floor(x) local j = i + c * 23 % 701 local a = h(j, 913) * 6.283 local u = x - c local r = 34 + 26 * h(j, 914) F.mota(W(cos(a) * r, 3 + 11 * h(j, 915), RZ + sin(a) * r), .34 * k * max(0, 1 - u * 3.5), P(240, 246, 255)) end
end
local function guantes(o, ex) if o and o.cf[1] and o.p[3].CFrame.Y > -100 then ex = ex or {} Au.guantes(o.cf, 3, 4, o.p[3].Size.Y, o.p[4].Size.Y, ex.tono, ex[3], ex[4]) end end
----------------------------------------------------------------- 1 · EL DESPERTAR (25,6 s)
local Q = {}
local MAD, LAD, CAU = P(132, 88, 52), P(126, 84, 66), P(150, 34, 34)
function Q.gimnasio(cam, t, k)
	local R = S.raiz F.malla("bloque", R * CF(0, -.2, 4), V(44, .4, 34), MAD, 0, Enum.Material.Wood) for i = -9, 9 do F.malla("bloque", R * CF(i * 2.3, .01, 4), V(.06, .03, 34), P(74, 46, 28), .2, LISA) end
	F.malla("bloque", R * CF(0, 8, 13), V(44, 17, .6), LAD, 0, Enum.Material.Brick) F.malla("bloque", R * CF(0, 1.5, 12.6), V(44, 3, .3), P(72, 44, 32), 0, Enum.Material.Wood) F.malla("bloque", R * CF(0, 3.05, 12.5), V(44, .22, .5), P(168, 116, 70), 0, Enum.Material.Wood)
	for s = -1, 1, 2 do F.malla("bloque", R * CF(s * 20, 8, 4), V(.6, 17, 34), LAD, 0, Enum.Material.Brick) end
	for i = -1, 1 do local x = i * 9 + 2 F.malla("bloque", R * CF(x, 8.6, 12.55), V(5.4, 5.0, .2), P(255, 236, 190), 0, NEON) for q = -1, 1 do F.malla("bloque", R * CF(x + q * 1.75, 8.6, 12.4), V(.22, 5.2, .3), P(64, 44, 34), 0, LISA) F.malla("bloque", R * CF(x, 8.6 + q * 2.5, 12.4), V(5.6, .24, .3), P(64, 44, 34), 0, LISA) end
		F.cartel("halo", (R * CF(x, 8.6, 11)).Position, 13, 11, nil, P(255, 214, 140), .62, 0, 1.2) for q = 0, 2 do local a = (R * CF(x - 1.6 + q * 1.6, 9.6, 12)).Position local b = (R * CF(x - 5 + q * 2.2, .1, -1)).Position local d = b - a F.tramo(a, d * .33, b, d * .33, 1.1, 2.6, P(255, 224, 160), .80, 1.2, 2) end end
	for j = 1, 3 do F.haz((R * CF(-19, 1.6 + 1.2 * j, 9)).Position, (R * CF(-5, 1.6 + 1.2 * j, 9)).Position, .16, if j == 2 then P(238, 236, 230) else P(190, 44, 44), 0) end F.malla("cilindro", R * CF(-5, 3.1, 9) * A(0, 0, pi / 2), V(6.2, .5, .5), P(190, 196, 206), 0, LISA)
	polvillo(cam, t, 26, P(255, 220, 150), .8 * k, 700, 1.4) F.emite("gimH", "nubecita", R * CF(0, 2, 7), V(20, 4, 4), 2, P(255, 226, 180), 1.0, .22)
end
function Q.casco(g, e) -- el protector de cabeza
	F.malla("ovalo", g, V(2.30, 2.15, 2.35) * e, P(196, 24, 30), 0, LISA) F.malla("ovalo", g * CF(0, -.12 * e, -.62 * e), V(1.40, 1.35, 1.6) * e, P(28, 10, 12), 0, LISA) F.malla("ovalo", g * CF(0, .62 * e, -.62 * e), V(1.75, .74, 1.2) * e, P(220, 36, 40), 0, LISA)
	for s = -1, 1, 2 do F.malla("ovalo", g * CF(s * .86 * e, -.36 * e, -.55 * e) * A(0, 0, s * .15), V(.70, 1.35, 1.2) * e, P(220, 36, 40), 0, LISA) F.malla("ovalo", g * CF(s * 1.08 * e, .05 * e, .1 * e), V(.42, .95, .95) * e, P(150, 14, 22), 0, LISA) F.malla("bola", g * CF(s * 1.26 * e, .05 * e, .1 * e), V(.24, .24, .24) * e, P(236, 230, 222), 0, LISA) end
	F.malla("ovalo", g * CF(0, -.98 * e, -.35 * e), V(1.15, .46, 1.25) * e, P(220, 36, 40), 0, LISA) F.malla("bloque", g * CF(0, 1.06 * e, 0), V(.16, .06, 1.6) * e, P(240, 236, 228), 0, LISA) F.malla("ovalo", g * CF(.5 * e, .80 * e, -1.02 * e) * A(-.5, 0, .3), V(.5, .22, .12) * e, P(255, 206, 200), .2, LISA)
end
function Q.bolsa(g) -- la bolsa pesada: g es de dónde cuelga
	for i = 0, 3 do local a = i * pi / 2 + .6 F.haz((g * CF(0, 0, 0)).Position, (g * CF(cos(a) * .72, -1.5, sin(a) * .72)).Position, .07, P(176, 180, 190), 0) end
	F.malla("cilindro", g * CF(0, -3.7, 0) * A(0, 0, pi / 2), V(4.3, 1.9, 1.9), CAU, 0, LISA) F.malla("ovalo", g * CF(0, -5.85, 0), V(1.9, .5, 1.9), P(96, 18, 22), 0, LISA) for _, y in { -1.62, -5.62 } do F.malla("cilindro", g * CF(0, y, 0) * A(0, 0, pi / 2), V(.34, 2.0, 2.0), P(40, 24, 24), 0, LISA) end
	F.malla("cilindro", g * CF(0, -2.9, 0) * A(0, 0, pi / 2), V(.30, 1.94, 1.94), P(236, 232, 224), 0, LISA) F.malla("cilindro", g * CF(0, -4.6, 0) * A(0, 0, pi / 2), V(.30, 1.94, 1.94), P(236, 232, 224), 0, LISA) for i = 1, 9 do F.malla("bloque", g * CF(0, -1.9 - .42 * i, -.96), V(.26, .05, .05), P(238, 220, 190), 0, LISA) end F.malla("ovalo", g * CF(.5, -3.4, -.82), V(.18, 3.0, .12), P(236, 120, 112), .35, LISA)
end
function Q.pera(R, a, t) -- la pera: va y viene tan rápido que deja sus sombras
	F.malla("cilindro", R * CF(0, 5.6, 0) * A(0, 0, pi / 2), V(.34, 5.2, 5.2), P(150, 100, 58), 0, Enum.Material.Wood) F.malla("cilindro", R * CF(0, 5.40, 0) * A(0, 0, pi / 2), V(.10, 4.7, 4.7), P(96, 60, 34), 0, LISA) F.malla("cilindro", R * CF(0, 5.25, 0) * A(0, 0, pi / 2), V(.30, .5, .5), P(200, 204, 212), 0, LISA)
	for i = 2, 0, -1 do local x = if i == 0 then a else a * cos(i * .8) - .5 * i * a local g = R * CF(0, 5.15, 0) * A(x, 0, .12 * sin(t * 9)) local tr = if i == 0 then 0 else .45 + .22 * i F.malla("ovalo", g * CF(0, -1.25, 0), V(1.35, 1.75, 1.35), P(156, 38, 34), tr, LISA) F.malla("ovalo", g * CF(0, -.55, 0), V(.72, 1.2, .72), P(156, 38, 34), tr, LISA) F.malla("ovalo", g * CF(.3, -1.45, -.52), V(.3, .7, .2), P(255, 176, 160), max(tr, .3), LISA) end
end
function Q.cancha(cam, t, k, prende) -- el estadio a oscuras: dos alas de focos en V y la gente como un mar de puntos
	local R = S.raiz liso(cam, 420, P(5, 7, 13)) F.malla("bloque", R * CF(0, -.2, -6), V(60, .4, 60), P(26, 40, 72), 0, LISA) F.malla("bloque", R * CF(0, .02, -4), V(20, .1, 20), P(70, 112, 178), 0, LISA)
	for s = -1, 1, 2 do for i = 1, 9 do
		local on = clamp((t - prende - i * .055) * 14, 0, 1) * k local p = (R * CF(s * (2.2 + i * 2.15), 9.5 + i * 1.75, -24 + i * .5)).Position F.malla("bola", CF(p), V(1, 1, 1) * 1.5, P(40, 46, 60):Lerp(BL, on), 0, if on > .1 then NEON else LISA)
		if on > .05 then F.cartel("halo", p, 6.6 * on, 6.6 * on, nil, P(206, 226, 255), .45, 0, 1.8) F.cartel("halo", p, 2.6, 2.6, nil, BL, .15, 0, 2.4) F.cartel("estallido", p, 4.6 + .5 * sin(t * 7 + i), .5, { 512, 512, 512, 512 }, P(220, 236, 255), .5, 0, 2) if i % 2 == 1 then local e = (R * CF(s * (1 + i * .5), 0, -2 + i)).Position local d = e - p F.tramo(p, d * .33, e, d * .33, .8, 5.5, P(190, 214, 255), 1 - .11 * on, 1.3, 2) end end
	end end
	for i = 1, 70 do local a = h(i, 731) * 2 - 1 local x, z = a * 34, -26 - 10 * h(i, 732) local y = 1.4 + 5.2 * h(i, 733) + .10 * sin(t * (2 + h(i, 734)) + i) F.malla("bola", R * CF(x, y, z), V(1, 1, 1) * (1.1 + .4 * h(i, 735)), P(18, 24, 44), 0, LISA) end
	for i = 1, 14 do local x = t * (1.2 + h(i, 741)) + h(i, 742) local c = floor(x) local j = i + c * 19 % 500 F.mota((R * CF((h(j, 743) * 2 - 1) * 30, 2 + 5 * h(j, 744), -25)).Position, .42 * k * max(0, 1 - (x - c) * 4), P(236, 244, 255)) end
	for j = 1, 3 do local y = 1.35 + 1.25 * (j - 1) F.haz((R * CF(-10, y, -12)).Position, (R * CF(10, y, -12)).Position, .16, if j == 1 then P(66, 118, 240) elseif j == 2 then P(230, 236, 246) else P(214, 44, 48), 0) end for s = -1, 1, 2 do F.malla("cilindro", R * CF(s * 10, 2.6, -12) * A(0, 0, pi / 2), V(5.2, .5, .5), P(200, 206, 220), 0, LISA) end
	polvillo(cam, t, 34, P(200, 220, 255), .9 * k, 750, 1.6) F.emite("canH", "nubecita", R * CF(0, 7, -14), V(34, 10, 6), 4, P(120, 150, 210), 1.8, .35 * k)
end
function Q.mar(t, sp, tono, brillo_, cab) -- agua de verdad: espejo oscuro, lomos que pasan y el camino de brillos hasta el sol
	local c = S.raiz.Position F.pieza("marI", "bloque", CF(c - V(0, 1.05, 0)), V(1600, 2, 1600), tono, 0, LISA, .14)
	local d = ((sp - c) * V(1, 0, 1)).Unit local x = d:Cross(ARR)
	for i = 1, 34 do local r = t * (.22 + .12 * h(i, 761)) + h(i, 762) local j = i + floor(r) * 13 % 401 local u = r % 1 local z = -16 + 120 * h(j, 763) ^ 1.4 local a = (h(j, 764) - .5) * (34 + z) local k = sin(pi * u) F.malla("ovalo", CFrame.lookAt(c + d * z + x * a + V(0, -.02, 0), c + d * (z + 1) + x * a + V(0, -.02, 0)), V((5 + 9 * h(j, 765)) * (1 + max(z, 0) * .015), .34 * k + .04, .9 + .02 * z), tono:Lerp(brillo_, .10 + .16 * h(j, 766)), .15, LISA) end
	for i = 1, 90 do local r = t * (.9 + .8 * h(i, 511)) + h(i, 512) local j = i + floor(r) * 29 % 883 local u = r % 1 local z = -14 + 190 * h(j, 513) ^ 1.7 local a = (h(j, 514) - .5) * (5 + z * .24) local k = sin(pi * u)
		F.malla("bloque", CFrame.lookAt(c + d * z + x * a + V(0, .14, 0), c + d * (z + 1) + x * a + V(0, .14, 0)), V((.5 + 1.8 * h(j, 515)) * (1 + max(z, 0) * .03) * k, .02, (.05 + .06 * h(j, 516)) * (1 + max(z, 0) * .02)), if i % 3 == 0 then BL else brillo_, 1 - .9 * k, NEON) end
end
function Q.bote(g, o, t, fuerza) -- casco con proa, bancos, franja azul y los dos remos en las manos
	local M1, M2 = P(196, 150, 96), P(142, 98, 58) F.malla("bloque", g * CF(0, .12, .2), V(2.5, .22, 7.4), M2, 0, Enum.Material.Wood)
	for s = -1, 1, 2 do
		F.malla("bloque", g * CF(s * 1.48, .62, .6) * A(0, 0, -s * .30), V(.20, 1.25, 6.6), M1, 0, Enum.Material.Wood) F.malla("bloque", g * CF(s * 1.64, 1.02, .6) * A(0, 0, -s * .30), V(.14, .26, 6.64), P(52, 108, 214), 0, LISA) F.malla("bloque", g * CF(s * 1.70, 1.26, .6), V(.30, .14, 6.7), M2, 0, Enum.Material.Wood)
		F.malla("bloque", g * CF(s * .80, .70, -3.75) * A(0, s * .62, -s * .24), V(.20, 1.35, 2.5), M1, 0, Enum.Material.Wood) F.malla("bloque", g * CF(s * .90, 1.12, -3.80) * A(0, s * .62, -s * .24), V(.14, .26, 2.52), P(52, 108, 214), 0, LISA) F.malla("bloque", g * CF(s * .88, 1.36, -3.75) * A(0, s * .62, 0), V(.28, .14, 2.6), M2, 0, Enum.Material.Wood)
	end
	F.malla("bloque", g * CF(0, .95, -4.75) * A(.35, 0, 0), V(.34, 1.7, .34), M2, 0, Enum.Material.Wood) F.malla("bloque", g * CF(0, .66, 3.9), V(2.9, 1.25, .2), M1, 0, Enum.Material.Wood) for _, z in { .35, 2.7 } do F.malla("bloque", g * CF(0, .88, z), V(3.0, .18, .95), M2, 0, Enum.Material.Wood) end
	for s = -1, 1, 2 do -- los remos: pasan por el apoyo del borde y la pala entra al agua cuando tira
		local mano = (o.cf[if s > 0 then 3 else 4] * CF(0, -o.p[if s > 0 then 3 else 4].Size.Y / 2, 0)).Position local ap = (g * CF(s * 1.74, 1.45, -.55)).Position local d = (ap - mano).Unit local fin = mano + d * 6.6 local a, b = mano - d * .5, fin
		F.malla("cilindro", CFrame.lookAt((a + b) / 2, b) * A(0, pi / 2, 0), V((b - a).Magnitude, .17, .17), P(214, 174, 118), 0, Enum.Material.Wood) F.malla("bloque", CFrame.lookAt(fin, fin + d) * CF(0, 0, -.4), V(.10, .62, 1.7), P(240, 236, 226), 0, LISA) F.malla("bola", CF(ap), V(.34, .34, .34), P(170, 176, 188), 0, LISA)
		local y = S.raiz.Position.Y if fin.Y < y + .9 then local q = V(fin.X, y + .06, fin.Z) F.emite("remo" .. s, "escupe", CF(q), V(1, .3, 1), 16 * fuerza, P(226, 242, 255), .8, .9) F.aro3(CF(q), .5 + 1.6 * (t * 1.6 % 1), .10, BL, .3 + .7 * (t * 1.6 % 1), 1.6) end
	end
	local y = S.raiz.Position.Y for i = 1, 12 do local s = if i % 2 == 0 then 1 else -1 local u = (t * .5 + i * .083) % 1 local p = g * V(s * (1.7 + .9 * u), 0, -3.4 + 8 * u) F.malla("ovalo", CF(p.X, y + .03, p.Z) * A(0, s * .2, 0), V(.5 + .5 * u, .08, 1.5), P(232, 244, 255), .25 + .7 * u, LISA) end
end
-- corona de aire y agua blanca del puño contra el piso
function Q.corona(u, p, fz, sem)
	if u < 0 or u > .8 then return end local e, op = fuera(u / .34), 1 - ss(.3, .75, u)
	for k = 0, 1 do local n = 20 - 6 * k for i = 1, n do local a = (i + .7 * h(i, sem + k * 9)) / n * 6.283 local s = V(cos(a), 0, sin(a)) local r = fz * (.8 + (2.6 - 1.2 * k) * e * (.8 + .4 * h(i, sem + 1))) local dir = (s * (.9 - .45 * k) + ARR * (.7 + .9 * h(i, sem + 2))).Unit local l = fz * (1.4 + 3.4 * h(i, sem + 3)) * e * (1 - .3 * u) F.lengua(p + s * r * .5, dir, l, fz * (.55 + .5 * h(i, sem + 4)) * op, V(-s.Z, 0, s.X) * (h(i, sem + 5) - .5) * l * .5, if k == 1 and i % 2 == 0 then CEL else BL, 1 - op, 2) F.mota(p + s * (r + l * .5) + ARR * (l * .8 - 9 * u * u), .16 * fz * h(i, sem + 6) * op, BL) end end
	for i = 0, 2 do local v = u - i * .06 if v > 0 then F.aro3(CF(p + ARR * (.12 + .1 * i)), fz * (.6 + (7 - 1.6 * i) * fuera(v / .5)), fz * (.5 - .1 * i) * (1 - v) + .05, if i == 1 then CEL else BL, .05 + 1.2 * v, 2.2) end end
	F.burbuja3(p, fz * (1 + 4 * e), CEL, op * .7) F.fogonazo(p + ARR, P(226, 238, 255), 6 * op ^ 2, 26)
end
local ESTALLA, PREND = 22.68, 3.62
function M.despertar(t)
	F.ini() gasto = 0 S.t = t S.suave = .55 sube("despertar", t)
	local cam = encuadre("despertar", t, .008 + sacude(t, 18.30, .42, .45) + .035 * ss(19.3, 22.5, t) * (if t < ESTALLA then 1 else 0) + sacude(t, ESTALLA, .75, .8) + sacude(t, 23.50, .10, .2) + sacude(t, 23.84, .26, .35))
	S.viento = V(.5, .6, .3) local base = S.raiz local ola = tr(t, 14.0, 17.93)
	if ola then S.raiz = base * CF(0, .10 * sin(t * 2.1), 0) * A(.022 * sin(t * 2.1 + .8), 0, .030 * sin(t * 1.5)) end
	pon("despertar", "P", t) local bo = S.raiz S.raiz = base local o = S.act.P local hay = o.cf[1] and o.p[1].CFrame.Y > -100
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end local pos = hay and o.cf[1].Position or W(0, 3, 0)
	local sil, tono, tin, con = tr(t, 13.67, 14.0), nil, BL, true
	if sil ~= (o.sil == true) then C.silueta(o, sil) end
	if t < 3.43 then -- el gimnasio, vacío, con el sol entrando por las ventanas
		ambiente("dorado", -.55 * (1 - ss(.10, .55, t))) tin = P(255, 242, 218) luz(1, W(2, 6, -3), P(255, 226, 170), 22, 1.6) luz(2, W(-4, 5, 5), P(255, 190, 120), 18, .8) Q.gimnasio(cam, t, 1)
		if t < 1.3 then F.malla("cilindro", S.raiz * CF(0, 1.1, 0) * A(0, 0, pi / 2), V(2.4, .34, .34), P(170, 176, 188), 0, LISA) F.malla("cilindro", S.raiz * CF(0, .1, 0) * A(0, 0, pi / 2), V(.2, 1.9, 1.9), P(120, 126, 138), 0, LISA) Q.casco(S.raiz * CF(0, 3.10, 0) * A(.04 * sin(t * 3), -.42 + .10 * t, 0), .74)
		elseif t < 2.0 then local u = t - 1.3 Q.bolsa(S.raiz * CF(0, 7.2, 0) * A(.20 * cos(u * 5.2) * exp(-u * .5), 0, .13 * sin(u * 4.4))) F.emite("bolP", "nubecita", S.raiz * CF(0, 3.4, -.6), V(1.6, 2, 1), 3, P(255, 232, 196), .35, .5) if u < .5 then golpazo(u - .02, W(-.1, 3.6, -1.0), S.raiz.LookVector * -1, .45, 41) end
		elseif t < 2.73 then Q.pera(S.raiz, .95 * sin((t - 2) * 2 * pi * 5.86), t) for i = 0, 3 do local u = t - 2.03 - i * .1705 if u > 0 then golpazo(u, W(0, 3.95, -1.0), S.raiz.LookVector * -1, .30, 51 + i) end end
		else local u = t - 2.73 F.malla("bola", S.raiz * CF(0, 5.6, .3), V(.3, .3, .3), P(180, 184, 194), 0, LISA) for s = -1, 1, 2 do local g = S.raiz * CF(0, 5.6, .15) * A(0, s * .3, s * (.24 + .05 * sin(u * 5 + s)) ) local mu = g * CF(0, -1.45, 0) F.tramo(g.Position + V(s * .05, 0, 0), V(0, -.4, 0), (mu * CF(s * .2, 0, -.3)).Position, V(0, -.4, 0), .06, .06, P(244, 240, 232), 0, 0, 0, true) F.tramo(g.Position, V(0, -.4, 0), (mu * CF(-s * .2, 0, -.3)).Position, V(0, -.4, 0), .06, .06, P(244, 240, 232), 0, 0, 0, true) Au.guante(mu * CF(s * .28, .75, 0) * A(.12 * sin(u * 4), pi * .12 * s, 0), s, 1.5, .74) end end
	elseif t < 8.85 then -- las luces se prenden una por una y la cámara baja hasta su espalda
		ambiente("oscuro", .10 * exp(-abs(t - PREND) * 5)) tin = P(226, 236, 255) Q.cancha(cam, t, 1, PREND) luz(1, pos + V(-4, 5, -6), P(206, 226, 255), 26, 2.6 * ss(3.7, 4.4, t)) luz(2, pos + V(5, 4, -5), P(170, 206, 255), 22, 1.8 * ss(3.8, 4.6, t))
		if t > 5.6 then F.emite("espV", "vapor", CF(pos + V(0, 1.3, 0)), V(2.6, .4, 1.2), 12, P(214, 228, 255), .8, .8) end
		for _, c in { 7.86, 8.18, 8.54 } do local u = t - c if u > 0 and u < .6 then local m = (o.cf[3] * CF(0, -1, 0)).Position:Lerp((o.cf[4] * CF(0, -1, 0)).Position, .5) golpazo(u, m, S.raiz.LookVector, if c < 8 then .62 else .34, floor(c * 10)) end end
	elseif t < 9.9 then -- la mirada entre los dos guantes: todo negro y el aire que pasa
		ambiente("negro") local u = t - 8.85 liso(cam, 60, P(4, 6, 12)) luz(1, pos + V(-3, 3, -3.4), P(255, 236, 214), 14, 3.0) luz(2, pos + V(3, 0, 2), P(80, 140, 255), 14, 3.2)
		rayado(cam, t, 34, .75, 2.6, 770, { BL, CEL, AZI, BL, P(255, 224, 160) }, 9, 44, 0, .016) rayado(cam, t, 9, .55, 3.4, 780, { BL, CEL }, 2.4, 3.6, 0, .012) F.emite("cerV", "vapor", CF(pos + V(0, 1, 0)), V(3, 1, 1.4), 14, P(200, 220, 255), .8, .8)
		local e = o.cf[2] * V(-.30, .12, -.66) F.cartel("estallido", e, .9 * ss(.5, .62, u) * (1 - ss(.8, 1.0, u)) + .01, .05, { 512, 512, 512, 512 }, CEL, .1, 0, 2.8)
	elseif t < 13.67 then -- sombra frente al sol
		ambiente("dorado", -.05) tin = P(255, 226, 190) local u = t - 9.9 local sp = W(-150, 9 - 1.2 * u, -16) liso(cam, 700, P(255, 136, 70)) local ce = pp(cam, 640, 0, .16) F.cartel("halo", ce, 1500, 560, nil, P(255, 214, 120), .10, 0, 1.2) F.cartel("halo", pp(cam, 660, 0, .62), 1700, 620, nil, P(120, 52, 120), .25, 0, .9)
		sol(sp, 21, t, P(255, 206, 110), 1) Q.mar(t, sp, P(108, 44, 46), P(255, 206, 120)) F.malla("bloque", S.raiz * CF(3.5, .0, 0), V(13, .5, 200), P(56, 34, 40), 0, LISA) F.malla("bloque", S.raiz * CF(-3.1, .32, 0), V(.5, .3, 200), P(92, 56, 56), 0, LISA)
		for i = -7, 7 do F.malla("bloque", S.raiz * CF(-3.1, .95, i * 5), V(.22, 1.5, .22), P(40, 24, 34), 0, LISA) end for _, y in { 1.0, 1.6 } do F.malla("bloque", S.raiz * CF(-3.1, y, 0), V(.13, .13, 200), P(48, 28, 38), 0, LISA) end
		luz(1, pos + V(-5, 3, 0), P(255, 170, 84), 20, 3.4) luz(2, pos + V(6, 3, -4), P(255, 214, 170), 16, .9) F.emite("somN", "nubecita", S.raiz * CF(-60, 16, 0), V(10, 6, 110), 5, P(255, 176, 120), 2.4, .5)
		local c = rastro("despertar", "P", t, 9.92, 8, .022) for _, q in { { 10.36, 4 }, { 10.70, 4 }, { 11.04, 3 }, { 12.60, 4 }, { 13.28, 3 } } do local v = t - q[1] if v > -.09 and v < .16 then cola(c, q[2], CF(0, -.9, 0), .85, P(255, 236, 200), .8 * (1 - ss(.05, .16, v)), 2.2) cola(c, q[2], CF(0, -.9, .1), .4, ROG, .9 * (1 - ss(.05, .16, v)), 2.2) end if v > 0 and v < .5 then local m = o.cf[q[2]] golpazo(v, if v < .03 then (m * CF(0, -1.4, 0)).Position else W(0, if q[1] == 12.60 then 5.4 else 4.45, (.9 - .42 * (q[1] - 9.9)) - 3.5), if q[1] == 12.60 then ARR else S.raiz.LookVector, if q[2] == 3 then .55 else .36, floor(q[1] * 10)) end end
		if t > 11.35 and t < 12.4 then colas(c, 1, .5, .55) end F.emite("somP", "arrastre", CF(V(pos.X, W(0, .3, 0).Y, pos.Z)), V(3, .2, 3), 10, P(214, 150, 110), .6, .8) polvillo(cam, t, 26, P(255, 200, 120), .8, 790, 2) franjas(.085)
	elseif t < 14 then -- los colores al revés, un parpadeo
		ambiente("niebla") local u = t - 13.67 liso(cam, 60, P(214, 246, 255)) tono = { P(60, 226, 220), .85 } con = false local m = (o.cf[3] * CF(0, -1.2, 0)).Position abanico(cam, m, t, 34, .9, 800, { P(20, 30, 60), P(60, 120, 200), P(20, 30, 60) }, 1.6, 9) F.aro3(CFrame.lookAt(m, cam.Position) * A(rad(90), 0, 0), 1.2 + 4 * fuera(u / .3), .3, P(30, 60, 120), .1 + u * 2, 0)
	elseif t < 17.93 then -- el bote
		ambiente("dia", .02) tin = P(255, 252, 244) local sp = W(-46, 60, 210) liso(cam, 900, P(94, 168, 255)) F.cartel("halo", pp(cam, 820, 0, -.12), 2200, 620, nil, P(236, 246, 255), .12, 0, 1.0) sol(sp, 12, t, P(255, 244, 200), .85) Q.mar(t, sp, P(20, 86, 150), P(214, 240, 255))
		F.malla("ovalo", S.raiz * CF(-150, -4, 330), V(260, 44, 60), P(110, 152, 178), 0, LISA) F.malla("ovalo", S.raiz * CF(90, -6, 350), V(300, 34, 60), P(128, 168, 192), 0, LISA) for i = -2, 2 do F.emite("botN" .. i, "nube", CF(W(i * 80, 54 + 14 * sin(i * 2), 270)), V(70, 12, 20), 2, P(250, 252, 255), 2.6, .9) end
		local k = clamp(sin((t - 14.05) / 1.364 * 6.283 - .3), 0, 1) Q.bote(bo, o, t, k) luz(1, pos + V(3, 5, -6), P(255, 250, 236), 20, .7) luz(2, pos + V(-4, 5, 5), P(255, 238, 190), 18, 1.4) for i = 1, 4 do local u = (t * .13 + i * .27) % 1 local p = W(-40 + 90 * u, 20 + 5 * sin(i * 3) + sin(t + i), 110) for s = -1, 1, 2 do F.malla("ovalo", CF(p) * A(0, .3, s * (.35 + .35 * sin(t * 6 + i * 2))) * CF(s * 1.5, 0, 0), V(3.2, .18, .8), P(248, 250, 255), 0, LISA) end end
	elseif t < 18.83 then -- cae y clava el puño: blanco sobre negro
		ambiente("negro", .16 * exp(-abs(t - 18.31) * 16)) liso(cam, 70, P(3, 4, 9)) F.malla("bloque", S.raiz * CF(0, -.3, 0), V(80, .5, 80), P(12, 15, 26), 0, LISA) local pu = W(.10, .1, -1.55) luz(1, pu + V(0, 2.5, -2), P(226, 238, 255), 22, if t > 18.3 then 5 * exp(-(t - 18.3) * 3) + 1.2 else 1.6) luz(2, pos + V(-3, 3, 3), AZI, 16, 2.6)
		if t < 18.3 then rayado(cam, t, 26, .7, 3.4, 810, { BL, CEL, AZI }, 8, 34, 90, .014) local c = rastro("despertar", "P", t, 17.95, 8, .02) colas(c, 3, 1.0, .8) end Q.corona(t - 18.3, pu, 1.0, 820) golpazo(t - 18.3, pu + ARR * .3, ARR, .9, 83) F.polvareda("punoI", t - 18.3, pu, 1.4, P(150, 160, 190))
	else -- en la calle: junta fuerza con el puño en el piso y revienta en azul, blanco y rojo
		local u, k = t - 18.83, ss(18.9, 21.8, t) local fin = t - ESTALLA local pu = W(.10, .12, -1.6) local cen = W(0, .15, 0)
		ambiente(if fin < 0 then "junta" elseif fin < 1.6 then "poder" else "modoI", if fin > 0 then .22 * exp(-fin * 4) else .04 * k) luz(1, pos + V(0, 2, -3), if fin > 0 then P(255, 232, 180) else CEL, 24, 1.4 + 2.2 * k + 5 * (if fin > 0 then exp(-fin * 2.5) else 0)) luz(2, pos + V(0, 1, 4), AZI, 20, 1.6 + k)
		if fin < 0 then
			F.piso("grieta", CF(pu) * A(0, .6, 0), 4 + 9 * k, P(150, 206, 255), .15) F.piso("grieta", CF(pu + V(0, .03, 0)) * A(0, 2.4, 0), 2 + 6 * k, BL, .35) F.piso("halo", CF(pu + V(0, .05, 0)), 6 + 10 * k, AZI, .35)
			for i = 1, 26 do local x = t * (.8 + .7 * h(i, 841)) + h(i, 842) local c = floor(x) local v = x - c local j = i + c * 31 % 877 local a = h(j, 843) * 6.283 + 1.4 * v local r = (13 - 11.5 * v ^ .7) local s, s2 = V(cos(a), 0, sin(a)), V(cos(a - .28), 0, sin(a - .28)) local y = .3 + 3.2 * h(j, 844) * (1 - v) local op = k * sin(pi * v) F.tramo(cen + s2 * (r + 1.8) + ARR * y * 1.2, (s - s2) * 2, cen + s * r + ARR * y, (s - s2) * 2, .03, .34, if i % 3 == 0 then BL elseif i % 3 == 1 then AZI else ROG, 1 - .85 * op, 2.2, 1) end
			F.emite("junP", "arrastre", CF(cen), V(18, .2, 18), 30 * k, F.tinte(F.suelo(cen)), 1.2) F.emite("junC", "chupa", CF(pu + ARR), V(12, 8, 12), 40 * k, CEL, 1.1, k) piedras(t, 16, 2.5, 9, 7, P(120, 116, 118), ROCA, 860, 7)
			for i = 0, 5 do local c = 19.34 + .682 * i local v = t - c if v > 0 and v < .7 and c < 22.3 then local cc = if i % 3 == 0 then AZI elseif i % 3 == 1 then BL else ROG onda(cen, 1 + 13 * fuera(v / .7), 0, cc, .1 + 1.2 * v) if v < .3 then chispazo(pu, pu + V(cos(i * 2) * 5, 3, sin(i * 2) * 5), 6, 1.2, t, .08, cc, 1 - v * 3, 870 + i) end end end
			Au.cintas(S.raiz * CF(0, 2.6, 0), 2.2 + 2.2 * k, 1.4, 1.8 + 1.8 * k, t * (.6 + .7 * k), k, .5 * k, 9, 0) aura(o, cam, t, { piso = S.raiz.Position.Y, k = .25 + .55 * k, orbes = 0 })
		else
			local e, op = fuera(fin / .9), 1 - ss(.7, 1.9, fin)
			if op > .02 then F.columna3(cen, 4.4 * fuera(fin / .25), 46, t, op, P(110, 160, 255), P(255, 240, 200)) for i = 1, 22 do local a = i / 22 * 6.283 + .3 * h(i, 881) local s = V(cos(a), 0, sin(a)) local col = if i % 3 == 0 then AZI elseif i % 3 == 1 then BL else ROG local l = (9 + 13 * h(i, 882)) * e F.lengua(cen + s * (1.6 + 5 * e), (s * (.7 + .5 * h(i, 883)) + ARR * (.7 + .9 * h(i, 884))).Unit, l * .8, 1.15 * op, V(-s.Z, .1, s.X) * (h(i, 885) - .3) * 5, col, 1 - .5 * op, 1.6) end
				for i = 0, 4 do local v = fin - i * .09 if v > 0 then onda(cen, 2 + (30 - 4 * i) * fuera(v / 1.1), 0, if i % 3 == 0 then AZI elseif i % 3 == 1 then BL else ROG, .05 + .9 * v) end end F.cartel("halo", pos, 30 * e, 26 * e, nil, DOR, 1 - .6 * op, 0, 1.5) end
			golpazo(fin, pos, ARR, 1.9, 89) F.polvareda("nace1", fin, cen, 4) nubarron(cen, fin, 11, 14, 891, F.suelo(cen)) cascotes(cen, fin, 18, 34, 892, P(112, 108, 112)) F.piso("grieta", CF(pu) * A(0, .6, 0), 13, P(150, 206, 255), .2 + .5 * ss(1, 2.6, fin)) flash(18, .55 * exp(-fin * 9), P(255, 246, 222))
			infinito(CFrame.lookAt(pos + V(0, 1.6, 0), pos + V(0, 1.6, 0) - S.raiz.LookVector) * CF(0, 0, -3.4), 8.5, 3.6, 0, ss(.12, .75, fin), .9, .95 * (1 - ss(1.5, 2.7, fin)), t)
			aura(o, cam, t, { piso = S.raiz.Position.Y, k = min(1, .4 + fin), orbes = 0, n = 60 })
			local c = rastro("despertar", "P", t, 22.7, 7, .022) for _, q in { { 23.50, 4, .7 }, { 23.84, 3, 1.3 } } do local v = t - q[1] if v > -.10 and v < .18 then cola(c, q[2], CF(0, -.9, 0), 1.0, BL, .9 * (1 - ss(.05, .18, v)), 2.4) cola(c, q[2], CF(.2, -.9, .2), .7, if q[2] == 3 then ROG else AZI, .9 * (1 - ss(.05, .18, v)), 2) end golpazo(v, W(.05, 4.5, if q[2] == 3 then -3.9 else -3.5), S.raiz.LookVector, q[3], floor(q[1] * 10) + 3) if v > 0 and v < .5 then onda(W(0, .1, -3.5), 1 + 10 * q[3] * fuera(v / .5), 0, BL, .2 + 1.6 * v) end F.polvareda("pg" .. q[2], v, W(0, .1, -3.2), .9 * q[3], nil, S.raiz.LookVector) end
			focos(t, .8 * ss(.5, 1.6, fin), cam, 6) flash(18, .8 * ss(25.35, 25.6, t), P(255, 248, 230))
		end
	end
	if hay and not ola then guantes(o, { tono = tono }) end -- en el bote rema con las manos
	S.cc.TintColor = tin if con and hay and t < 18.83 then Au.contorno(o, cam, clamp(.045 + .002 * (pos - cam.Position).Magnitude, .05, .1)) elseif not con or not hay then Au.contorno(o, cam, nil) end
	F.fin()
end
