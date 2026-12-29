--!optimize 2
-- Las dos escenas: despertar (55 s) y ulti (37,6 s). Todo sale del instante t: se puede ir a cualquier momento.
local M = {}
local C = require(script.Parent:WaitForChild("Cuerpos"))
local F = require(script.Parent:WaitForChild("Fx"))
local G = require(script.Parent:WaitForChild("Gente"))
local V, V2, CF, A, P = Vector3.new, Vector2.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, pi, min, max, abs, floor, clamp, exp, rad = math.sin, math.cos, math.pi, math.min, math.max, math.abs, math.floor, math.clamp, math.exp, math.rad
local Li = game:GetService("Lighting")
local NEON, LISO, ROCA = Enum.Material.Neon, Enum.Material.SmoothPlastic, Enum.Material.Slate
local BL, NE = P(255, 255, 255), P(0, 0, 0)
local AZ, CE, VI = P(84, 140, 255), P(150, 226, 255), P(150, 96, 255)
local S = { act = {}, fant = {} }
M.S = S
M.FIN = { despertar = 55, ulti = 37.6 }

local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function ss(a, b, x) local u = clamp((x - a) / (b - a), 0, 1) return u * u * (3 - 2 * u) end
local function tr(t, a, b) return t >= a and t < b end
local function mez(a, b, u) return a + (b - a) * u end
local function fuera(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end

----------------------------------------------------------------- ambiente
local AMB = {
	canon = { amb = P(74, 60, 100), ext = P(86, 70, 112), bri = 2.2, tinte = P(255, 246, 250), con = .14, sat = .10, fog = P(58, 32, 78), fin = 330, bloom = .55, um = 1.15, cielo = P(255, 255, 255), pared = P(255, 255, 255) },
	poder = { amb = P(84, 84, 136), ext = P(94, 94, 150), bri = 2.1, tinte = P(240, 244, 255), con = .20, sat = .14, fog = P(74, 64, 138), fin = 420, bloom = .9, um = 1.05, cielo = P(214, 206, 255), pared = P(255, 255, 255) },
	vacio = { amb = P(190, 196, 214), ext = P(190, 196, 214), bri = .6, tinte = P(255, 255, 255), con = .06, sat = 0, fog = P(255, 255, 255), fin = 900, bloom = .35, um = 1.6, vacio = true },
	niebla = { amb = P(150, 150, 176), ext = P(150, 150, 176), bri = 1.8, tinte = P(255, 255, 255), con = .02, sat = -.04, fog = P(236, 238, 250), fin = 120, bloom = .5, um = 1.3, vacio = true },
	tubo = { amb = P(66, 66, 78), ext = P(60, 60, 74), bri = .9, tinte = P(246, 246, 255), con = .20, sat = -.62, fog = P(30, 28, 44), fin = 300, bloom = 1.15, um = .95, cielo = P(255, 250, 255), pared = P(255, 255, 255) },
	lejos = { amb = P(92, 90, 130), ext = P(84, 80, 122), bri = 1.2, tinte = P(238, 240, 255), con = .26, sat = -.30, fog = P(48, 40, 84), fin = 620, bloom = 1.1, um = .95, cielo = P(132, 122, 178), pared = P(255, 255, 255) },
	noche = { amb = P(70, 66, 100), ext = P(66, 64, 98), bri = 1.0, tinte = P(236, 240, 255), con = .22, sat = .14, fog = P(16, 12, 36), fin = 260, bloom = 1, um = 1.0, cielo = P(110, 100, 156), pared = P(255, 255, 255) },
}
local ult
local function ambiente(n, extra)
	local a = AMB[n]
	if ult ~= n then
		ult = n
		Li.Ambient = a.amb Li.OutdoorAmbient = a.ext Li.Brightness = a.bri Li.FogColor = a.fog Li.FogEnd = a.fin Li.FogStart = if a.vacio then 8 else 40
		S.cc.TintColor = a.tinte S.cc.Contrast = a.con S.cc.Saturation = a.sat S.bloom.Intensity = a.bloom S.bloom.Threshold = a.um
		for _, p in S.cielo do p.LocalTransparencyModifier = if a.vacio then 1 else 0 p.Color = a.cielo or BL end
		for _, p in S.canon do p.LocalTransparencyModifier = if a.vacio then 1 else 0 end
		S.burbuja.CFrame = if a.vacio then CF(S.raiz.Position) else CF(0, -5000, 0)
	end
	S.cc.Brightness = extra or 0
end
M.ambiente = ambiente
local function luz(k, pos, color, alcance, fuerza)
	local l = S.luces[k]
	l[1].CFrame = CF(pos) l[2].Color = color l[2].Range = alcance l[2].Brightness = fuerza
end

----------------------------------------------------------------- aura: siempre el mismo ritmo, 30 dibujos por segundo
local function llama(pos, w, a, f, transp, color, rot, brillo)
	f = floor(f) % 16
	F.cartel("fuego" .. (f // 4 + 1), pos, w, a, { f % 2 * 512, f % 4 // 2 * 512, 512, 512 }, color, transp, rot, brillo)
end
local function brillo(pos, w, color, transp, br) F.cartel("estallido", pos, w, w, { 512, 512, 512, 512 }, color, transp, 0, br) end
local function estrella(pos, w, rot, color, transp) F.cartel("estallido", pos, w, w, { 0, 512, 512, 512 }, color or BL, transp or 0, rot, 2) end
M.brillo = brillo
-- El aura abraza el cuerpo: por cada pieza un velo azul de hebras que suben, otro celeste más pegado y el borde casi blanco.
-- Encima, llamitas finas que nacen en el contorno. Todo con el mismo ritmo siempre.
local LADOS = { { 1, V(1, 2, 1) }, { 1, V(1, 2, 1) }, { 2, V(.6, 1.1, .6) }, { 2, V(.6, 1.1, .6) }, { 3, V(.5, 2, .5) }, { 4, V(.5, 2, .5) }, { 5, V(.5, 2, .5) }, { 6, V(.5, 2, .5) }, { 3, V(.5, 2, .5) }, { 4, V(.5, 2, .5) } }
local MEDIDA = { V(2, 2, 1), V(1.25, 1.3, 1.25), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1) }
local AZUL, CELE, CLARO = P(28, 84, 255), P(70, 176, 255), P(206, 244, 255)
local HEBRA = {} for j = 1, 3 do HEBRA[j] = {} for q, n in { "a", "b", "c", "d" } do HEBRA[j][q - 1] = "hebra" .. j .. n end end
local function lengua(j, f, pos, w, a, color, transp, rot, br) F.cartel(HEBRA[j][f // 2], pos, w, a, { f % 2 * 512, 0, 512, 1024 }, color, transp, rot, br) end
function M.aura(q, cam, t, o) -- q = actor (con .cf) o { cf = {...}, o = dueño del borde }
	o = o or {}
	local e, k = o.e or 1, o.k or 1 -- tamaño y presencia
	local cf = q.cf
	local pos = cf[1].Position
	local mira = pos - cam.Position
	local ade = mira.Magnitude
	mira = mira.Unit
	local der, arr, vel = cam.RightVector, cam.UpVector, o.vel or V(0, 0, 0)
	local piso = o.piso or (pos.Y - 3)
	local lado = clamp(-vel:Dot(der) * 1.1, -55, 55)
	brillo(pos + mira * 2.4, 12 * e, AZUL, 1 - .34 * k, 1)
	for i = 1, 6 do
		local c, m = cf[i], MEDIDA[i]
		local w = (abs(c.RightVector:Dot(der)) * m.X + abs(c.UpVector:Dot(der)) * m.Y + abs(c.LookVector:Dot(der)) * m.Z)
		local a = (abs(c.RightVector:Dot(arr)) * m.X + abs(c.UpVector:Dot(arr)) * m.Y + abs(c.LookVector:Dot(arr)) * m.Z)
		local b = c.Position - vel * .012
		F.velo(b + mira * 1.7 + V(0, .55 * e, 0), w + 2.3 * e, a + 5.6 * e, t * .85 + i * .37, AZUL, 1 - .78 * k, 1.05)
		F.velo(b + mira * 1.35 + V(0, .28 * e, 0), w + 1.15 * e, a + 2.3 * e, t * 1.15 + i * .61, CELE, 1 - .92 * k, 1.35)
		F.velo(b + mira * 1.05 + V(0, .10, 0), w + .72, a + 1.35, t * 1.5 + i * .23, CLARO, 1 - .95 * k, 2.1)
	end
	G.borde(q.o or q, P(190, 238, 255), 1 - .94 * k, .05)
	local n = o.n or 30
	for i = 1, n do
		local L = .40 + .16 * h(i, 11)
		local x = t / L + h(i, 12)
		local c = floor(x)
		local u = x - c
		local z = LADOS[(i - 1) % #LADOS + 1]
		local s = if h(i + c * 7, 13) < .5 then -1 else 1
		local yy = h(i, c % 97 + 14) - .5
		local p = (cf[z[1]] * CF(s * z[2].X * (if z[1] == 1 then .98 else .92), yy * z[2].Y, 0)).Position
		local ta = (.62 + .5 * h(i, c % 89 + 15)) * e * (if z[1] <= 2 then 1.15 else 1)
		local w, a = 1.9 * ta, 3.8 * ta
		local ang = lado + der:Dot(p - pos) * 5 + (h(i, 16) - .5) * 14
		lengua(i % 3 + 1, floor(u * 8), p + mira * .75 + V(0, a * .30 + u * .9, 0) - vel * (.012 + .05 * u), w, a, BL, 1 - .96 * k, ang, 1.5)
	end
	if ade > 5 and not o.sinfrente then -- chispas pegadas al contorno, por delante
		for i = 1, 8 do
			local L = .5 + .2 * h(i, 21)
			local x = t / L + h(i, 22)
			local c = floor(x) local u = x - c
			local z = LADOS[i % #LADOS + 1]
			local s = if h(i + c * 5, 23) < .5 then -1 else 1
			local p = (cf[z[1]] * CF(s * z[2].X, (h(i, c % 83 + 24) - .6) * z[2].Y, 0)).Position
			local ta = (.42 + .3 * h(i, c % 71 + 25)) * e
			lengua(i % 3 + 1, floor(u * 8), p - mira * .9 + V(0, ta * 1.1 + u * .8, 0) - vel * .03 * u, 1.4 * ta, 3.0 * ta, BL, 1 - .70 * k, lado + s * 8, 1.5)
		end
	end
	-- hileras de puntos de luz que suben derechito
	for i = 1, o.puntos or 10 do
		local v = .32 + .22 * h(i, 3)
		local u = (t * v + h(i, 1)) % 1
		local ang, r = h(i, 5) * 6.283, 1.0 + 1.7 * h(i, 2)
		local b = V(pos.X + cos(ang) * r, piso + u * 8 * e, pos.Z + sin(ang) * r)
		local op = sin(pi * u)
		for j = 0, 2 do brillo(b + V(0, j * .30, 0), .15 - .03 * j, CELE, 1 - op * k * (.95 - .22 * j), 2.6) end
	end
	if pos.Y - piso < 5 then
		local g = CF(pos.X, piso + .10, pos.Z)
		F.piso("halo", g, 11 * e, AZUL, 1 - .55 * k)
		for i = 0, 1 do local u = (t * .8 + i * .5) % 1 F.piso("aro", g * CF(0, .03 + i * .02, 0) * A(0, i * 2 + t * .2, 0), (2.4 + 7.5 * fuera(u)) * e, CELE, 1 - .5 * k * (1 - u) ^ 1.5) end
	end
end
local aura = M.aura

----------------------------------------------------------------- piezas de efecto
local function piedras(t, n, r0, r1, vel, color, mat, semilla, alto) -- suben despacio, cada una a lo suyo
	local tipos = { "roca1", "roca2", "roca3" }
	alto = alto or 34
	for i = 1, n do
		local q = i + (semilla or 0)
		local u = ((t * vel * (.6 + .8 * h(q, 1))) / alto + h(q, 2)) % 1
		local ang, r = h(q, 3) * 6.283, mez(r0, r1, h(q, 4) ^ .7)
		local s = .35 + 1.5 * h(q, 5) ^ 2.2
		local g = t * (.3 + .7 * h(q, 6))
		F.malla(tipos[i % 3 + 1] .. (if mat == NEON then "n" else ""), S.raiz * CF(cos(ang) * r, u * alto - 1.5, sin(ang) * r) * A(g + i, g * .7, i), V(s * 2, s * (1 + h(q, 7)), s * 1.7) * min(1, u * 8, (1 - u) * 8), color, 0, mat)
	end
end
local function onda(pos, w, alto, color, transp) -- anillo de aire a ras del piso: dos dibujos que giran al revés y polvo que empuja
	transp = clamp(transp, 0, 1)
	F.piso("aro", CF(pos + V(0, .35, 0)) * A(0, w * .1, 0), w * 2.1, color, transp)
	F.piso("aro", CF(pos + V(0, .55, 0)) * A(0, 2 - w * .07, 0), w * 1.72, color, transp + (1 - transp) * .45)
	local n = min(10, 3 + w // 4)
	for i = 1, n do local a = i / n * 6.283 + h(i, 77) * .5 F.cartel("nube" .. (i % 4 + 1), pos + V(cos(a) * w, .3 + min(alto, w * .13) * .3, sin(a) * w), .5 + w * .16, .4 + w * .11, nil, color, transp + (1 - transp) * .35, (h(i, 78) - .5) * 40) end
end
local function humo(pos, w, k, transp, rot, color) F.cartel("nube" .. (k % 4 + 1), pos, w * 1.12, w * 1.12, nil, color, transp, rot) end
local function nubarron(pos, t, tam, n, semilla, color, sube) -- explota, crece y se va abriendo
	for i = 1, n do
		local d, q = h(i, semilla) * .22, h(i, semilla + 1)
		local u = t - d
		if u > 0 then
			local ab = fuera(u / .9)
			local ang, al = h(i, semilla + 2) * 6.283, h(i, semilla + 3)
			local r = tam * (.18 + .62 * h(i, semilla + 4)) * ab
			local w = tam * (.42 + .5 * q) * (.35 + .65 * ab) * (1 + .05 * u)
			humo(pos + V(cos(ang) * r, al * tam * .62 * ab + (sube or .35) * u, sin(ang) * r * .6), w, i, clamp((u - 3 - 2.4 * q) / 1.8, 0, 1), (h(i, semilla + 5) - .5) * 60 + u * 4 * (q - .5), color)
		end
	end
end
local function cascotes(pos, t, n, vel, semilla, color)
	for i = 1, n do
		local ang, el = h(i, semilla) * 6.283, .5 + .9 * h(i, semilla + 1)
		local v = vel * (.5 + .8 * h(i, semilla + 2))
		local y = v * sin(el) * t - 48 * t * t
		if y > -1 or t < .1 then
			local r, s = v * cos(el) * t, .25 + .9 * h(i, semilla + 3) ^ 2
			F.malla("roca" .. (i % 3 + 1), CF(pos + V(cos(ang) * r, y, sin(ang) * r)) * A(t * 9 * h(i, 9), t * 7, i), V(2, 1.5, 1.7) * s, color or P(120, 90, 70), 0, ROCA)
		end
	end
end
-- tajos de viento que cruzan la pantalla
local function viento(t, t0, n, cada, semilla, op, color, pos, tam) -- con pos: giran alrededor de ese punto
	for i = 0, n - 1 do
		local u = (t - t0 - i * cada) / .30
		if u > 0 and u < 1 then
			local k = floor(h(i, semilla) * 4)
			local e = fuera(u)
			if pos then F.cartel("arcos", pos + V(0, (h(i, semilla + 3) - .5) * tam * .3, 0), tam * (.7 + .5 * e), tam * (.7 + .5 * e) * (.45 + .55 * h(i, semilla + 5)), { k % 2 * 512, k // 2 * 512, 512, 512 }, color, 1 - min(1, op * 1.35) * (1 - u) ^ .7, h(i, semilla + 4) * 360 + e * 70, 1.6)
			else F.pantalla("arcos", 6, color, 1 - op * (1 - u) ^ .7, { r = { k % 2 * 512, k // 2 * 512, 512, 512 }, w = .62 + .5 * h(i, semilla + 1), h = 1.1 + .7 * h(i, semilla + 1), x = h(i, semilla + 2) + (e - .5) * .5, y = .5 + (h(i, semilla + 3) - .5) * .8, rot = h(i, semilla + 4) * 360 + e * 26 }) end
		end
	end
end
local function rachas(t, n, semilla, op, dir) -- líneas de viento horizontales
	for i = 1, n do
		local u = (t * (2.2 + 1.6 * h(i, semilla)) + h(i, semilla + 1)) % 1
		F.pantalla("", 5, BL, 1 - op * sin(pi * u) * h(i, semilla + 2), { w = .16 + .3 * h(i, semilla + 3), h = .0022 + .004 * h(i, semilla + 4), x = if dir < 0 then 1.2 - 1.4 * u else -.2 + 1.4 * u, y = h(i, semilla + 5 + floor(t * (2.2 + 1.6 * h(i, semilla)) + h(i, semilla + 1))), rot = -4 * dir })
	end
end
local function telonP(t, transp, z, color, vel) F.pantalla("telon", z or 3, color, transp, { tx = 1.15, ty = 1.9, sube = t * (vel or 1.5) }) end
local function telonP2(t, transp, z, color) F.pantalla("telon2", z or 4, color, transp, { tx = .8, ty = 1.35, sube = t * 2.5 }) end
local function lineas(t, z, transp, color, w) local k = floor(t * 24) % 3 + 1 F.pantalla("lin" .. k, z or 8, color, transp or 0, { w = w or 1.06, h = w or 1.06 }) end
local function flash(z, op, color) if op > .003 then F.pantalla("", z or 20, color or BL, 1 - min(op, 1)) end end
-- telón oscuro detrás de alguien (tapa el cañón en los primeros planos)
local function detras(cam, pos, d, t, color, transp, negro)
	local dir = (pos - cam.Position)
	local p = cam.Position + dir.Unit * (dir.Magnitude + d)
	local z = S.cam.ViewportSize
	local w = (dir.Magnitude + d) * max(2.4, 2.4 * math.tan(rad(S.cam.FieldOfView / 2)) * z.X / max(z.Y, 1)) -- tapa el cuadro entero en cualquier pantalla
	if negro then F.cartel("", p + dir.Unit * 2, 1, 1) end
	F.telon("telon", p, w, w * .62, .55, .95, t * 1.1, color or BL, transp or 0, .8)
end
-- columna de luz
local function columna(cam, t, r, alto, op, base)
	local o = base or S.raiz.Position
	local lado = ((o - cam.Position) * V(1, 0, 1)).Unit
	local w = r * 3.1
	local n = alto / (w * 1.7)
	local ar = cam.UpVector * (alto / 2 - .6) -- la tela mira a la cámara: se apoya por abajo, no por el medio
	F.telon("columna", o + ar + lado * r * .8, w * 1.75, alto, 1, n * .7, t * .9, P(150, 128, 255), 1 - op * .62, 1.2)
	F.telon("columna", o + ar, w, alto, 1, n, t * 1.7, BL, 1 - op, 1.7)
end
-- TUBO DE LUZ: núcleo blanco lleno, halo que se deshace, falda de humo, cintas que giran alrededor y haces que suben
local function plano(cam, o) local d = (cam.Position - o) * V(1, 0, 1) return CFrame.lookAt(V(0, 0, 0), d) end
local function cintas(o, t, n, r0, r1, alto, grueso, op, sem, ritmo)
	for i = 1, n do
		local L = (.55 + .45 * h(i, sem)) / (ritmo or 1)
		local x = t / L + h(i, sem + 1)
		local c = floor(x) local u = x - c
		local z = i * 13 + c
		local r = mez(r0, r1, h(z, sem + 2) ^ 1.3)
		local s = if h(z, sem + 6) < .78 then 1 else -1
		local a0 = h(z, sem + 3) * 6.283
		local cab, cola = a0 + s * 3.6 * fuera(u * 1.05), a0 + s * 3.6 * u ^ 1.7 -- la cabeza sale rápido y la cola la alcanza
		local g = cab - cola
		if abs(g) > .12 then
			local y = alto * h(z, sem + 4) ^ 1.6 + u * alto * .22
			local sube = (.08 + .34 * h(z, sem + 5)) * r * abs(g)
			local kk = 4 / 3 * math.tan(abs(g) / 4) * r
			local function tg(an) return V(-sin(an) * s, sube / (r * abs(g) + .01), cos(an) * s).Unit * kk end
			local rr = r * (1 + .10 * u)
			F.cinta(o + V(cos(cola) * rr, y, sin(cola) * rr), tg(cola), o + V(cos(cab) * rr, y + sube, sin(cab) * rr), tg(cab), grueso * (.10 + .5 * h(z, sem + 7)) * sin(pi * u) ^ .6, grueso * (.45 + .75 * h(z, sem + 8)) * sin(pi * u) ^ .6, BL, 1 - op * (1 - u ^ 4), 2)
		end
	end
end
local function haces(o, t, n, r0, r1, alto, ancho, op, sem) -- rayos rectos que salen del piso y se abren apenas
	for i = 1, n do
		local L = .30 + .35 * h(i, sem)
		local x = t / L + h(i, sem + 1)
		local c = floor(x) local u = x - c
		local z = i * 7 + c
		local a, r = h(z, sem + 2) * 6.283, mez(r0, r1, h(z, sem + 3))
		local d = V(cos(a), 0, sin(a))
		local b = o + d * r
		local p = b + d * (alto * (.05 + .22 * h(z, sem + 4))) + V(0, alto * (.55 + .45 * fuera(u * 2)), 0)
		F.cinta(b, (p - b) * .33, p, (p - b) * .33, ancho * .5 * (1 - u * .6), ancho * (.8 + h(z, sem + 5)) * (1 - u * .6), BL, 1 - op * (1 - u) ^ .8, 1.6)
	end
end
local function tubo(cam, t, r, alto, k, o) -- k: cuánto abrió (0 a 1)
	o = o or S.raiz.Position
	local g = plano(cam, o)
	local late = 1 + .035 * sin(t * 47) + .025 * sin(t * 31 + 2)
	local w = r * late
	local m = g * CF(0, alto / 2 - 1, 0)
	F.lamina("tubo", CF(o) * m * CF(0, 0, r * .8), w * 11, alto, P(150, 150, 236), 1 - .55 * k, 1.1)
	F.lamina("tubo", CF(o) * m, w * 6, alto, P(214, 218, 255), 1 - .85 * k, 1.6)
	F.lamina("tubo", CF(o) * m * CF(0, 0, -r * .8), w * 3.6, alto, BL, 1 - k, 2.4)
	F.lamina("falda", CF(o) * g * CF(0, r * 2.6 - .6, r * .6) * CF(0, 0, 0), w * 13, r * 5.2, P(222, 224, 255), 1 - .8 * k, 1.5)
	F.lamina("falda", CF(o) * g * CF(0, r * 1.5 - .5, -r * 1.1), w * 9, r * 3, BL, 1 - .95 * k, 2.2)
	F.piso("vetas", CF(o + V(0, .32, 0)) * A(0, .4, 0), r * 17 * (.7 + .3 * k), P(14, 14, 22), 1 - .72 * k)
	F.piso("radial", CF(o + V(0, .45, 0)) * A(0, t * .5, 0), r * 13 * (.7 + .3 * k), BL, 1 - .85 * k)
	F.piso("aro", CF(o + V(0, .60, 0)) * A(0, -t * 2.2, 0), r * 8 * late, BL, 1 - .8 * k)
end

-- cuadro de impacto con tinta: estrella y salpicón que cambian cada dos cuadros
local function tinta(t, z, color, x, y, tam)
	local k = floor(t * 15)
	F.pantalla("estallido", z, color, 0, { r = { 0, 512, 512, 512 }, w = tam * .5625 * (.9 + .3 * h(k, 5)), h = tam * (.9 + .3 * h(k, 5)), x = x, y = y, rot = h(k, 6) * 360 })
	F.pantalla("estallido", z, color, 0, { r = { 0, 0, 512, 512 }, w = tam * .30, h = tam * .5333, x = x + (h(k, 7) - .5) * .06, y = y + (h(k, 8) - .5) * .08, rot = h(k, 9) * 360 })
	for i = 1, 3 do F.pantalla("tajo" .. (i % 2 + 1), z, color, .1, { w = tam * (.5 + .16 * i) * .5625, h = tam * (.5 + .16 * i), x = x, y = y, rot = h(k, 10 + i) * 360 }) end
end
-- tajo de pincel: barre el arco y se deshace desde la cola. a0→a1 en grados
local function tajo(u, n, pos, w, a0, a1, color, op)
	if u <= 0 or u >= 1 then return end
	local g = mez(a0, a1, fuera(min(1, u * 1.6)))
	F.cartel("tajo" .. n, pos, w * (1 + .12 * u), w * (1 + .12 * u), nil, color or BL, 1 - (op or 1) * (1 - ss(.35, 1, u)), g, 1.8)
	F.cartel("tajo" .. (3 - n), pos, w * .86, w * .86, nil, color or CE, 1 - (op or 1) * .7 * (1 - ss(.2, .8, u)), g - (a1 - a0) * .16 * (1 - u), 1.4)
end
-- polvo bajo que se abre en redondo
local function polvo(o, u, n, r0, r1, w, semilla, color, op)
	local ab = fuera(u)
	for i = 1, n do
		local a, q = (i + .6 * h(i, semilla)) / n * 6.283, h(i, semilla + 1)
		local r = mez(r0, r1, ab) * (.8 + .4 * q)
		humo(o + V(cos(a) * r, w * (.16 + .22 * q) * (.5 + .5 * ab) + u * q, sin(a) * r), w * (.55 + .45 * ab) * (.75 + .5 * q), i, 1 - (op or .9) * clamp((1.6 - u) / .9, 0, 1) * min(1, u * 9), (q - .5) * 40 + u * 6, color)
	end
end

-- cráter de placas levantadas: sube de golpe y queda
local function crater(k)
	if k <= .01 then return end
	local m = S.mCrater
	local c, z = m:GetAttribute("centro"), m.Size
	F.malla("crater", S.raiz * CF(c.X, c.Y * k - 5 * (1 - k), c.Z), V(z.X * (.8 + .2 * k), z.Y * mez(.3, 1, k), z.Z * (.8 + .2 * k)), BL, 0, ROCA).CastShadow = true
end
-- remolino de nubes acostado: cuatro cuartos en alta
local function espiral(y, w, giro, color, transp)
	for i = 0, 3 do F.piso("espiral" .. (i + 1), S.raiz * CF(0, y, 0) * A(0, giro, 0) * CF((.5 - i % 2) * w / 2, 0, (.5 - i // 2) * w / 2), w / 2, color, transp) end
end
-- rocas oscuras adelante de todo, para dar profundidad
local function frente(n, t, y, h_, transp, color) F.pantalla("borde" .. n, 7, color or BL, transp or 0, { r = { 0, 0, 1024, 512 }, w = 1.16 + .02 * t, h = h_ or .5, x = .5, y = y or .80 }) end
local function rayos(pos, w, a, rot, color, transp) F.cartel("rayos", pos, w, a, nil, color, transp, rot, 1.3) end
local function bruma(t, n, r0, r1, y, w, color, op, semilla) -- polvo bajo que se arrastra
	for i = 1, n do local u = (t * .05 * (.6 + h(i, semilla)) + h(i, semilla + 1)) % 1 local a = h(i, semilla + 2) * 6.283 + u * .8 local r = mez(r0, r1, h(i, semilla + 3)) humo((S.raiz * CF(cos(a) * r, y + 1.5 * h(i, semilla + 4), sin(a) * r)).Position, w * (.7 + .6 * h(i, semilla + 5)), i, 1 - op * .62 * sin(pi * u), (h(i, semilla + 6) - .5) * 50, color) end
end
local function motas(t, pos, r, n, color, semilla) -- chispas de polvo en el aire
	for i = 1, n do local u = (t * (.12 + .14 * h(i, semilla)) + h(i, semilla + 1)) % 1 brillo(pos + V((h(i, semilla + 2) - .5) * r * 2 + sin(t + i) * .4, mez(-2, 7, u), (h(i, semilla + 3) - .5) * r * 2), .10 + .14 * h(i, semilla + 4), color, 1 - .9 * sin(pi * u), 2) end
end

----------------------------------------------------------------- actores
local function sale(n, q) C.mover(S.act[n], q) end
local TMP, TM2 = {}, {}
-- tamaño de cada pieza: se estira con la velocidad (y se afina lo mismo) y se agranda un instante si pega hacia la cámara
local function mide(o, k)
	if not o.tam then o.tam = {} for i = 1, 6 do o.tam[i] = o.p[i].Size end end
	local l = o.largo and o.largo[k] or 1
	local g = 1 / l ^ .36
	local e = o.esc and o.esc[k] or V(1, 1, 1)
	local z = o.tam[k] * V(g, l, g) * e
	local y = o.p[k].Size
	if (z - y).Magnitude > .012 then o.p[k].Size = z end
end
local function largos(o, s)
	if not s and not o.largo then return end
	o.largo = o.largo or {}
	for k = 3, 6 do o.largo[k] = if s then s[k] else 1 mide(o, k) end
	if not s then o.largo = nil end
end
local function miembro(o, k, s) -- agranda una pieza un instante (escorzo)
	o.esc = o.esc or {}
	if o.esc[k] ~= s then o.esc[k] = s mide(o, k) end
end
local function pon(esc, n, t, si)
	local o = S.act[n]
	if not o then return nil end
	local v = si ~= false and C.pose(esc, if n == "N0" and esc == "despertar" then "N0" else n, t, TMP)
	if not v or v[2] < -30 then C.mover(o, nil) return nil end
	C.fk(v, S.raiz, o.cf)
	largos(o, v.s)
	local y, z = v[2], v[3]
	local u = C.pose(esc, n, t - .07, TM2)
	local vel = if u and (V(u[1], u[2], u[3]) - V(v[1], y, z)).Magnitude < 5 then S.raiz:VectorToWorldSpace(V(v[1] - u[1], y - u[2], z - u[3])) / .07 else V(0, 0, 0)
	o.vel = vel
	if o.hd then
		local vi = S.viento or V(.5, 0, .2)
		local m = vi.Magnitude
		if u then o.mec = A(rad(clamp((v[8] - u[8]) * -.9, -14, 14)) + sin(t * 9 + #n) * .012 * m, rad(clamp((v[7] - u[7]) * -.7, -12, 12)), sin(t * 11.3) * .012 * m) end
		C.mover(o, o.cf)
		if (o.sincapa or false) ~= (o.sc_ or false) then o.sc_ = o.sincapa for _, a in o.acc do if a[1].Name == "hombrera" then a[1].LocalTransparencyModifier = if o.sincapa then 1 else 0 end end end
		if o.sincapa then for _, T in o.telas_ do for i = 1, 6 do T.p[i].CFrame = CF(0, -900, 0) end end else G.telas(o, o.cf, t, vi, vel) end
	else C.mover(o, o.cf) end
	return o.cf
end
local o_vel
local function fantasmas(esc, t, desde, k, paso)
	for i, g in S.fant do
		if k > .02 then
			local tt = max(desde, t - paso * i)
			local v = C.pose(esc, "P", tt)
			C.fk(v, S.raiz, g.cf) C.mover(g, g.cf) largos(g, v.s) if g.hd then G.telas(g, g.cf, tt, V(.5, 0, .2), o_vel or V(0, 0, 0)) end
			C.transp(g, 1 - k * (.62 - .14 * i))
		else C.mover(g, nil) end
	end
end
-- El cuadro rápido: cada bloque se abre en franjas de sus colores que siguen el camino real de ese punto del cuerpo.
local LARGO = { .62, 1, .74, .92, .5, .97, .68, .85, .56, .9, .7 }
local DEL = { P(206, 232, 255), P(112, 200, 255), P(240, 249, 255), P(150, 190, 255) }
local RIV = { P(40, 30, 48), P(84, 22, 36), P(24, 18, 32), P(196, 34, 48) }
local MU = { {}, {}, {}, {} }
local gasto = 0
local function franja(a, d, normal, grueso, fondo, color)
	local q = d - a
	local l = q.Magnitude
	if l < .04 then return end
	local x = q / l
	local z = normal - x * normal:Dot(x)
	if z.Magnitude < .02 then return end
	z = z.Unit
	gasto += 1
	F.malla("bloque", CFrame.fromMatrix((a + d) * .5, x, z:Cross(x), z), V(l + .06, grueso, fondo), color, 0)
end
local function barrido(n, t, esc)
	esc = esc or "ulti"
	local suelta = if esc == "ulti" then 1 else .66 -- acá los gestos son más cortos que un golpe: la franja sale antes y más larga
	local o = S.act[n]
	if not o or o.fuera then return end
	local T = min(.05, t - C.corte(esc, n, t) - .001)
	if T < .024 then return end
	for i = 1, 4 do local v = C.pose(esc, n, t - T * (i - 1) / 3, MU[i]) if not v or v[2] < -30 or not v.c then return end end
	local a, b = MU[1], MU[4]
	local giro = floor(t * 24)
	local ro = S.raiz
	for k = 1, 6 do
		if k == 2 then continue end
		local c, d = a.c[k], b.c[k]
		local viaje = max((c * V(0, -a.s[k], 0) - d * V(0, -b.s[k], 0)).Magnitude, .85 * (c.Position - d.Position).Magnitude)
		local corta = (if k == 1 then 1.7 else 1.45) * suelta
		if viaje < corta or gasto > 170 then continue end
		local fu = clamp((viaje - corta) * .45 + (if suelta < 1 then .7 else .45), .3, 1)
		local m = if k == 1 then 6 else 8
		local piel = o.p[k].Color
		for lado = if k == 1 then -1 else 0, if k == 1 then 1 else 0, 2 do
			for j = 1, m do
				local s = 1 - (j - .5) / m * 2 -- de arriba (codo) a abajo (mano)
				local L = LARGO[(j * 7 + giro * 5 + k * 3 + lado) % 11 + 1] * fu
				local col = if n == "P" then (if k ~= 1 and s < -.35 then (if j % 3 == 0 then DEL[1] else piel) else (if j % 2 == 0 then DEL[j % 4 + 1] else piel:Lerp(DEL[j % 4 + 1], .4))) else (if (k == 3 or k == 4) and s < -.6 then piel else RIV[(j + giro) % 4 + 1])
				if o.sil then col = NE elseif n ~= "P" and n ~= "E" then col = if s < -.35 and k ~= 1 then piel else piel:Lerp(DEL[j % 4 + 1], .25 + .45 * (j % 3) / 2) end
				local antes = ro * (c * V(lado * .5, s * a.s[k], 0))
				for i = 1, 3 do
					local u = clamp(L * 3 - (i - 1), 0, 1)
					if u < .03 then break end
					local z = MU[i + 1]
					local q = ro * (z.c[k] * V(lado * .5, s * z.s[k], 0))
					local e = q - antes
					franja(antes, antes + e * u, e:Cross(ro:VectorToWorldSpace(MU[i].c[k].UpVector)), 2 * a.s[k] / m * (1.08 - .3 * (i - 1) / 3), (if k == 1 then .8 else .72) * (1 - .32 * (i - 1)), col)
					antes = q
				end
			end
		end
	end
end
-- contacto: dos cuadros de blanco y negro, el destello en el punto justo y el aire que se abre
local function choque(t, t0, k, b, fz)
	local u = t - t0
	if u < 0 or u > .34 then return end
	local cam = S.cam.CFrame
	local z = b + (cam.Position - b).Unit * 1.3
	estrella(z, (5.5 + 5 * fuera(u / .12)) * fz, 24 + k * 40 + u * 120, BL, ss(.05, .2, u))
	brillo(z, 6.5 * fz * (1 - u), CE, .25 + .75 * ss(.03, .3, u), 1.6)
	F.cartel("tajo" .. (k % 2 + 1), z, 8 * fz * (.6 + .7 * fuera(u / .2)), 8 * fz * (.6 + .7 * fuera(u / .2)), nil, BL, ss(.06, .26, u), k * 70 + u * 300, 1.6)
	for i = 1, 9 do local d = V(h(i, k + 40) - .5, h(i, k + 41) - .35, h(i, k + 42) - .5).Unit local x = z + d * (1 + 7 * fuera(u / .3)) * fz F.haz(x, x + d * (1.3 * (1 - u / .34)) * fz, .09, BL, ss(.1, .34, u)) end
	if u < .10 then lineas(t, 8, .88, BL, 1.15) end
end
local function sacude(t, t0, a, d) local u = t - t0 if u < 0 or u > d then return 0 end return a * (1 - u / d) ^ 2 end

local function encuadre(esc, t, q)
	local o, m, fov, rol = C.camara(esc, t)
	local c = S.raiz * CFrame.lookAt(o, m) * A(0, 0, rad(-rol))
	if q > 0 then c = c * CF((h(floor(t * 60), 1) - .5) * q, (h(floor(t * 60), 2) - .5) * q, 0) * A(0, 0, (h(floor(t * 60), 3) - .5) * q * .02) end
	-- pantalla angosta (celular parado): se abre lo justo para que entre lo mismo de ancho
	local z = S.cam.ViewportSize
	local ra = z.X / max(z.Y, 1)
	if ra < 1.5 then fov = math.deg(2 * math.atan(math.tan(rad(fov / 2)) * 1.6 / max(ra, .6))) end
	S.cam.CameraType = Enum.CameraType.Scriptable S.cam.FieldOfView = clamp(fov, 5, 100) S.cam.CFrame = c S.cam.Focus = CF(S.raiz * m)
	return c
end

----------------------------------------------------------------- 1 · EL DESPERTAR
local ELENCO = { { 6.6, 8.93, "N1N2" }, { 14, 16.38, "N3N4" }, { 19.45, 20.5, "N1N5" }, { 20.5, 21.66, "N2N6" }, { 38, 39.5, "N1N5" } } -- quién sale en cada toma cercana
local function civiles(t, si)
	local q
	for _, e in ELENCO do if t >= e[1] and t < e[2] then q = e[3] end end
	for i = 1, 6 do pon("despertar", "N" .. i, t, si and (not q or q:find("N" .. i) ~= nil)) end
end
function M.despertar(t)
	F.ini()
	local R = S.raiz.Position
	local vac = tr(t, 8.93, 14) or tr(t, 16.38, 19.45) or tr(t, 21.66, 34.88)
	local q = 0
	if tr(t, 2.93, 6.6) then q = .5 * (1 - (t - 2.93) / 5) + sacude(t, 2.93, 1.6, .7) elseif tr(t, 6.6, 8.93) then q = .10 elseif tr(t, 14, 16.38) then q = .13 elseif tr(t, 16.38, 19.45) then q = .035 elseif tr(t, 34.88, 37.9) then q = .5 * (1 - (t - 34.88) / 3) end
	q += sacude(t, 39.5, .8, .6)
	local cam = encuadre("despertar", t, q)
	S.viento = if tr(t, 6.6, 8.93) then V(2.6, .2, -2.0) elseif tr(t, 14, 16.38) then V(-3.0, .3, -1.7) elseif tr(t, 19.45, 20.5) then V(-1.2, .2, -1.3) elseif tr(t, 20.5, 21.66) then V(1.6, .2, -1.4) elseif tr(t, 32, 38) then V(.5, .3, -2.4) elseif t > 39.5 then V(.3, 2.4, .5) elseif tr(t, 38, 39.5) then V(-.6, .1, -.7) else V(.5, 0, .2)
	local ca = S.act
	G.cara(ca.N1, if t < 9 then "fuerza" elseif t < 20.04 then "serio" elseif t < 21 then "choque" elseif t < 39.2 then "serio" else "choque")
	G.cara(ca.N2, if t < 7.85 then "cerrado" elseif t < 9 then "fuerza" elseif t < 21.3 then "serio" else "choque")
	G.cara(ca.N3, "fuerza") G.cara(ca.N4, if t < 15.6 then "cerrado" else "choque") G.cara(ca.N5, if t < 19.95 then "cerrado" else "choque") G.cara(ca.N6, "choque") G.cara(ca.E, "serio")
	local p = pon("despertar", "P", t)
	pon("despertar", "N0", t, t < 1.77)
	local e = pon("despertar", "E", t, tr(t, 32.04, 38))
	civiles(t, not vac and t > 1.77 and t < 41.62)
	local o = S.act.P
	C.silueta(o, tr(t, 8.93, 14) or tr(t, 16.38, 19.45) or tr(t, 21.66, 32.04))
	if t < 39.5 then G.borde(o, P(170, 204, 255), if o.sil then 0 else nil, .035) end
	gasto = 0 -- lo rápido se abre en franjas: la ráfaga que barre a los que miran, las dos oleadas y el estallido
	if tr(t, 6.6, 8.93) then barrido("N1", t, "despertar") barrido("N2", t, "despertar") elseif tr(t, 19.45, 20.5) then barrido("N5", t, "despertar") barrido("N1", t, "despertar") elseif tr(t, 20.5, 21.66) then barrido("N6", t, "despertar") barrido("N2", t, "despertar") elseif tr(t, 11, 14) or tr(t, 16.38, 19.45) or tr(t, 39.5, 41) then barrido("P", t, "despertar") end
	luz(1, R + V(0, 4, 0), AZ, 1, 0) luz(2, R, BL, 1, 0)

	if t < 1.77 then -- un ojo que se abre: la luz le llega de frente
		ambiente("canon")
		local k = ss(1.35, 1.77, t)
		G.cara(S.act.N0, if t < .77 then "cerrado" elseif t < .86 then "baja" elseif t < 1.5 then "quieto" elseif t < 1.56 then "baja" else "choque")
		luz(2, (S.raiz * CF(0, 6, -30)).Position, P(214, 226, 255), 40, 2 + 6 * k)
		flash(15, k * .35, P(220, 232, 255))
	elseif t < 6.6 then
		local u = t - 2.93
		ambiente(if u < 0 then "canon" elseif t < 4.75 then "tubo" else "lejos", if u >= 0 then .06 * (1 - ss(0, .6, u)) else 0)
		if u < 0 then
			luz(1, R + V(0, 5, 0), VI, 30, 1.2)
			piedras(t, 10, 3, 20, 5, P(110, 84, 70), ROCA, 40) bruma(t, 7, 14, 34, 1, 12, P(150, 128, 170), .5, 20) frente(1, t - 1.77, .82, .52) motas(t, R + V(0, 0, 30), 16, 14, P(255, 220, 190), 30)
			brillo(R + V(0, 2.4, 0), 9 + 3 * sin(t * 3), CE, .72, 1)
			local w = t - 2.08
			if w > 0 and w < .36 then local z = fuera(w / .10) * (1 - ss(.20, .36, w)) F.cartel("puas", R + V(0, 4.6, 0), 15 * z + .1, 15 * z + .1, { floor(w * 14) % 2 * 512, 0, 512, 512 }, BL, 0, 0, 2.6) brillo(R + V(0, 3.4, 0), 24 * z + .1, P(226, 234, 255), .25, 1.6) end
			w = t - 2.24
			if w > 0 then for i = 1, 4 do
				local a = i * 1.571 + w * 5
				local z = 1 - ss(.36, .66, w) -- giran y se meten todas en el centro
				F.cartel("foco", R + V(cos(a) * 4.6 * z, 3 + .9 * sin(a * 2) * z, sin(a) * 4.6 * z), 2.6 * fuera(w / .12), 2.6 * fuera(w / .12), { 256, 0, 256, 256 }, BL, .05, 0, 2.4)
			end end
		else
			local cerca = t < 4.75 -- primero de cerca, después de lejos
			local r = (if cerca then 4.0 else 6.4) * (.35 + .65 * fuera(u / .16))
			tubo(cam, t, r, if cerca then 260 else 420, 1, R)
			if not cerca then crater(1) end -- de cerca las placas taparían la luz: se ven recién en la toma de lejos
			if cerca then
				luz(1, R + V(0, 9, 0), BL, 60, 1.5) luz(2, R + V(0, 26, 0), P(214, 222, 255), 60, 1)
				cintas(R, t, 12, 7, 19, 22, 7.5, .92, 700) cintas(R, t + 5, 7, 5, 9, 38, 3.6, .85, 740, 1.3) cintas(R, t + 9, 4, 20, 29, 13, 8, .7, 780, .8) haces(R, t, 10, 5, 19, 74, 2.6, .8, 760)
				piedras(t, 30, 7, 26, 30, P(128, 128, 134), ROCA, 0, 46)
				for i = 1, 9 do -- luces fuera de foco que pasan pegadas al lente
					local x = t * (.55 + .5 * h(i, 81)) + h(i, 82) local c = floor(x) local w = x - c
					F.cartel("foco", (cam * CF((h(i + c, 83) - .5) * 15, mez(-6, 7, w), -9 - 5 * h(i + c, 84))).Position, .5 + 1.1 * h(i + c, 85), .5 + 1.1 * h(i + c, 85), { 0, 0, 256, 256 }, BL, 1 - .6 * sin(pi * w), 0, 1.4)
				end
				for i = 1, 14 do local a = i / 14 * 6.283 + h(i, 6) local w = (t * 1.1 + h(i, 8)) % 1 brillo(R + V(cos(a) * (4 + 17 * w), 1 + 5 * w, sin(a) * (4 + 17 * w)), 13 + 12 * w, P(232, 232, 250), 1 - .62 * sin(pi * w), 1.2) end
				if u < 1 then cascotes(R, u, 22, 44, 61, P(120, 120, 126)) end
				for i = 0, 3 do local w = (u - i * .42) / .8 if w > 0 and w < 1 then F.piso("aro", CF(R + V(0, .7, 0)) * A(0, i + w * 2, 0), 10 + 84 * fuera(w), BL, .1 + .9 * w) end end
				if u < .75 then -- estallido: todo blanco con haces que se abren desde el centro
					local w = u / .75
					for i = 0, 2 do F.pantalla("radial", 16 + i, BL, clamp(ss(.35 + .15 * i, 1, w), 0, 1), { w = (1.5 + .5 * i) * (.55 + 1.5 * fuera(w)), h = (2.67 + .9 * i) * (.55 + 1.5 * fuera(w)), y = .56 - .04 * i, rot = i * 57 + (if i == 1 then -26 else 22) * w }) end
					flash(19, (1 - ss(.10, .8, w)) * (if u < .07 then .15 else .96))
				end
			else
				local w0 = t - 4.75
				luz(1, R + V(0, 14, 0), P(214, 222, 255), 60, 3) luz(2, R + V(0, 44, 0), P(200, 212, 255), 60, 2.4)
				brillo(R + V(0, 10, 0), 96, P(176, 176, 255), .55, 1.2)
				espiral(118, 210, -t * .7, P(214, 216, 255), .18) espiral(150, 300, -t * .45, P(168, 164, 226), .42)
				cintas(R, t, 9, 10, 30, 46, 5.5, .9, 800) cintas(R, t + 3, 6, 8, 16, 110, 4.5, .7, 840) haces(R, t, 8, 9, 30, 150, 3, .6, 860)
				for i = 1, 4 do rayos(R + V(0, 74, 0), 170 + 26 * i, 130, 180 + (i - 2.5) * 13 + 4 * sin(t * (.7 + .2 * i) + i), P(214, 222, 255), .55 + .08 * i) end
				piedras(t, 34, 10, 52, 24, P(98, 92, 112), ROCA, 300, 74)
				for i = -1, 2 do local w = (w0 - i * .55) / 1.5 if w > 0 and w < 1 then onda(R + V(0, .6, 0), 8 + 104 * fuera(w), 12 * (1 - w), P(236, 240, 255), .18 + .82 * w) end end
				polvo(R, (w0 + .5) / 1.7, 22, 10, 62, 17, 21, P(212, 212, 240))
				for i = 1, 10 do local a = i / 10 * 6.283 local w = (t * .5 + h(i, 8)) % 1 humo(R + V(cos(a) * (13 + 12 * w), 2 + 9 * w, sin(a) * (13 + 12 * w)), 11 + 12 * w, i, 1 - .8 * sin(pi * w), a * 40 + t * 18, P(226, 228, 252)) end
				flash(18, (1 - ss(0, .22, w0)) * .9)
			end
		end
	elseif t < 8.93 then -- dos se cubren; pasa una piedra
		ambiente("poder", .02)
		luz(2, (S.raiz * CF(18, 8, -10)).Position, P(190, 212, 255), 34, 1.9 + .4 * sin(t * 23))
		rachas(t, 16, 300, .55, 1)
		piedras(t, 16, 18, 36, 20, P(96, 82, 92), ROCA, 90)
		local u = (t - 7.25) / .75
		if u > 0 and u < 1 then local a = S.raiz * CF(mez(13, 40, u), mez(2.4, 7, u), mez(-17, -11, u)) F.malla("roca1", a * A(u * 7, u * 5, 0), V(3.4, 2.8, 3), P(74, 60, 66), 0, ROCA) end
		flash(12, .05 + .03 * sin(t * 31), P(206, 224, 255)) frente(2, t - 6.6, .97, .42, .04, P(150, 160, 214))
		rayos((S.raiz * CF(30, 9, -24)).Position, 26, 22, 62, P(210, 226, 255), .62) bruma(t * 6, 8, 26, 40, .4, 7, P(196, 200, 240), .5, 71) motas(t * 3, (S.raiz * CF(26, 2, -18)).Position, 6, 16, BL, 90)
	elseif t < 14 then -- blanco: piedras negras que suben y la figura que se incorpora
		ambiente("vacio")
		piedras(t, 40, 6, 46, 5.2, P(10, 11, 20), NEON, 7, 40)
		brillo(p[1].Position + V(0, 0, 0) + (p[1].Position - cam.Position).Unit * 3, 17, P(150, 190, 255), .45, 1)
		for i = 1, 7 do humo(R + V(mez(-26, 26, h(i, 4)), -1 + 3 * h(i, 5), -14 - 10 * h(i, 6)), 17, i, .72, t * 3 * (h(i, 7) - .5), P(214, 224, 244)) end
		flash(14, (1 - ss(8.93, 9.3, t)))
	elseif t < 16.38 then
		ambiente("poder", .03)
		luz(2, (S.raiz * CF(-15, 7, -7)).Position, P(190, 212, 255), 30, 2.1 + .5 * sin(t * 27))
		rachas(t, 26, 400, .8, -1)
		piedras(t, 14, 20, 34, 24, P(96, 82, 92), ROCA, 130)
		flash(12, .06 + .03 * sin(t * 37), P(214, 228, 255)) frente(1, t - 14, .98, .42, .04, P(150, 160, 214))
		rayos((S.raiz * CF(-29, 9, -18)).Position, 26, 22, -62, P(210, 226, 255), .58) bruma(t * 7, 8, 24, 40, .4, 7, P(196, 200, 240), .55, 171) motas(t * 3, (S.raiz * CF(-25, 2, -14)).Position, 6, 16, BL, 190)
	elseif t < 19.45 then -- de espaldas, filo azul
		ambiente("vacio")
		piedras(t, 30, 5, 34, 8, P(8, 9, 18), NEON, 200, 30)
		local mi = (p[1].Position - cam.Position).Unit
		brillo(p[1].Position + mi * 1.2 + V(0, .6, 0), 11, P(70, 130, 255), .30, 1.2)
		llama(p[1].Position + mi * 1.6 + V(0, 1.6, 0), 9.4, 10.6, t * 30, .42, P(120, 170, 255), 0, 1.2)
		luz(1, p[1].Position + mi * 3, P(80, 150, 255), 16, 4)
		rachas(t, 10, 500, .5, 1)
	elseif t < 21.66 then
		ambiente("poder", .02)
		luz(2, (S.raiz * CF(if t < 20.5 then -16 else 18, 8, -14)).Position, P(190, 212, 255), 34, 1.9 + .4 * sin(t * 25))
		rachas(t, 14, 600, .5, if t < 20.5 then -1 else 1)
		flash(12, .04 + .02 * sin(t * 33), P(214, 228, 255)) frente(if t < 20.5 then 2 else 1, t - 19.45, .98, .40, .04, P(150, 160, 214))
		if t < 20.5 then rayos((S.raiz * CF(-28, 10, -29)).Position, 28, 24, -50, P(210, 226, 255), .55) motas(t * 2, (S.raiz * CF(-23, 2, -24)).Position, 6, 14, BL, 290) else rayos((S.raiz * CF(30, 10, -26)).Position, 28, 24, 50, P(210, 226, 255), .55) motas(t * 2, (S.raiz * CF(25, 2, -20)).Position, 6, 14, BL, 390) end
	elseif t < 32.04 then -- de costado, levanta la cara
		ambiente("vacio")
		local mi = (p[2].Position - cam.Position).Unit
		brillo(p[2].Position + mi * 2 + V(0, -.3, 0), 6.5, P(96, 150, 255), .42, 1)
		for i = 1, 5 do local u = (t * .10 + h(i, 1)) % 1 humo(p[2].Position + mi * 5 + V(0, mez(-4, 5, u), mez(-5, 5, h(i, 2))), 6, i, 1 - .42 * sin(pi * u), t * 5, P(198, 214, 246)) end
		piedras(t, 12, 3, 14, 3.4, P(10, 11, 20), NEON, 260, 16)
		for i = 1, 8 do local u = (t * (.18 + .1 * h(i, 3)) + h(i, 4)) % 1 brillo(p[2].Position + V(.8 - 2 * h(i, 5), mez(-2.4, 3, u), mez(-2.2, 1.6, h(i, 6))), .10, P(80, 140, 255), 1 - .9 * sin(pi * u), 2) end
		for _, g in { 24.45, 31.0 } do local u = (t - g) / .55 if u > 0 and u < 1 then local k = sin(pi * u) estrella((p[2] * CF(.34, .1, -.72)).Position, 1.9 * k, 20 + 40 * u, P(200, 226, 255), 1 - k) brillo((p[2] * CF(.34, .1, -.70)).Position, 1.0 * k, BL, .1, 3) end end
	elseif t < 34.88 then -- el rival avanza entre la niebla
		ambiente("niebla")
		for i = 1, 12 do local z = -38 - 24 * h(i, 2) humo((S.raiz * CF(mez(-16, 16, h(i, 1)) + t * 1.2 * (h(i, 3) - .5), .4 + 1.6 * h(i, 4), z)).Position, 9 + 6 * h(i, 5), i, .55, t * 4 * (h(i, 6) - .5), P(240, 243, 250)) end
		rachas(t, 8, 700, .5, 1)
		luz(2, (S.raiz * CF(0, 6, -36)).Position, P(220, 232, 255), 40, 3)
	elseif t < 38 then -- la columna se afina hasta ser un hilo
		local u = (t - 34.88) / 3
		ambiente("poder")
		local r = mez(18, .3, fuera(u * .9))
		columna(cam, t, r, 300, 1)
		for i = 1, 18 do local a = i / 18 * 6.283 - t * (.7 + .3 * h(i, 61)) local z = r * 1.02 + 1.5 + 2.5 * h(i, 62) humo(R + V(cos(a) * z, .6 + 1.6 * h(i, 63), sin(a) * z), 3.4 + r * .34, i, .06 + .3 * h(i, 64), (h(i, 65) - .5) * 40, P(214, 222, 255)) end
		brillo(R + V(0, 2, 0), 10 + r * 2.4, P(190, 214, 255), .25, 1.4)
		crater(1) espiral(1.2, 62 + 8 * u, -t * 1.5, BL, .02 + .25 * ss(.7, 1, u)) espiral(3.4, 34 + 6 * u, -t * 2.4, P(232, 236, 255), .30 + .4 * u) F.piso("halo", S.raiz * CF(0, 4, 0), 30, P(190, 214, 255), .35)
		for i = 1, 3 do rayos(R + V(0, 40, 0), 90 + 20 * i, 88, 180 + (i - 2) * 15 + 4 * sin(t + i), P(214, 230, 255), .55 + .12 * i + .2 * u) end
		luz(1, R + V(0, 16, 0), P(170, 200, 255), 60, 2.4 * (1 - u) + .6)
		piedras(t, 26, 8, 40, 9 * (1 - u), P(92, 78, 92), ROCA, 0, 60)
		viento(t, 35, 7, .36, 177, .45, BL, R + V(0, 10, 0), 40)
	elseif t < 39.5 then
		ambiente("canon")
		local k = ss(39.1, 39.5, t)
		luz(2, (S.raiz * CF(-14, 7, -14)).Position, CE, 30, 1 + 5 * k)
		rachas(t, 6, 800, .3, -1) frente(1, t - 38, .97, .40, .02) motas(t, (S.raiz * CF(-22, 2, -22)).Position, 6, 14, CE, 490) rayos((S.raiz * CF(-28, 10, -29)).Position, 26, 24, -50, CE, .95 - .5 * k)
	else -- el aura enciende y ya no se apaga
		ambiente("canon")
		local k = ss(39.5, 39.85, t)
		luz(1, p[1].Position + V(0, .5, 0) + (cam.Position - p[1].Position).Unit * 6.5 + V(0, 1.5, 0), P(255, 226, 204), 16, .3 * k)
		luz(2, p[1].Position - (cam.Position - p[1].Position).Unit * 5, P(96, 150, 255), 22, .8 * k)
		crater(1) bruma(t, 6, 9, 17, .6, 8, P(128, 124, 176), .45, 620)
		aura(o, cam, t, { k = k, piso = R.Y })
		if t < 41.62 then
			local u = t - 39.5
			onda(R + V(0, .3, 0), 3 + 44 * fuera(u / 1.1), 3 * max(.05, 1 - u), CE, min(1, .45 + .6 * u / 1.1))
			frente(2, u, .84, .50, 0) motas(t, R + V(0, 1, 16), 14, 22, CE, 590)
			for i = 1, 12 do local a = i / 12 * 6.283 humo(R + V(cos(a) * (12 + 5 * h(i, 1) + u * 2), 1.5 + 2 * h(i, 2), sin(a) * (15 + 7 * h(i, 1) + u * 2)), 9 + 5 * h(i, 3), i, .25 + .22 * u, a * 30 + u * 6, P(150, 140, 176)) end
			flash(18, (1 - ss(0, .3, u)) * .8, P(214, 232, 255))
		end
		if t > 52.15 then
			detras(cam, p[2].Position, 7, t, P(120, 120, 190), .12)
			local u = (t - 52.35) / .5
			if u > 0 and u < 1 then local w = sin(pi * u) for _, x in { -.26, .26 } do estrella((p[2] * CF(x, .12, -.72)).Position, .62 * w, 30 * u + 12, P(220, 236, 255), 1 - w) end end
		end
	end
	F.fin()
end

----------------------------------------------------------------- 2 · LA ULTI
local CORTES = { 0, .48, 2.65, 5.42, 7, 7.5, 8.13, 8.93, 9.64, 12.3, 13.77, 14.88, 15.63, 18.2, 20.27, 20.86, 22.34, 24.58, 25.5, 26.2, 26.5, 27.38, 99 }
function M.ulti(t)
	F.ini()
	local R = S.raiz.Position
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local q = .02 + sacude(t, 7.5, .3, .4) + sacude(t, 8.13, .55, .3) + sacude(t, 8.58, .4, .3) + sacude(t, 8.88, .6, .35) + sacude(t, 17.38, .2, .25) + sacude(t, 17.9, .25, .25) + sacude(t, 18.35, .45, .3) + sacude(t, 11.12, .5, .4) + sacude(t, 12.6, .35, .4) + sacude(t, 14.55, .5, .35) + sacude(t, 16.4, .5, .4) + sacude(t, 20.4, .8, .5) + sacude(t, 21.45, 2.2, 1) + sacude(t, 23.05, .5, .4) + sacude(t, 26.38, 1, .4) + sacude(t, 27, 2, .9) + sacude(t, 28.02, .3, .35)
	local cam = encuadre("ulti", t, q)
	S.viento = if tr(t, 9.6, 12.3) then V(-.9, .2, -1.3) else V(.4, 2.2, .3) S.act.E.sincapa = tr(t, 8.93, 9.63) or tr(t, 18.2, 20.27) -- en esos planos la capa taparía todo
	G.cara(S.act.N1, "choque") G.cara(S.act.N2, "choque") G.cara(S.act.E, if t < 8.12 then "fuerza" elseif t < 9.05 then "choque" elseif t < 9.45 then "fuerza" elseif t < 13.7 then "choque" elseif t < 18.3 then "fuerza" elseif t < 18.8 then "choque" elseif t < 17.1 then "fuerza" elseif t < 20.44 then "choque" elseif t < 21.5 then "cerrado" elseif t < 27.1 then "choque" else "cerrado")
	local p = pon("ulti", "P", t)
	local e = pon("ulti", "E", t, not tr(t, 12.3, 13.77) and not tr(t, 22.2, 23.3))
	pon("ulti", "N1", t, tr(t, 9.63, 12.3)) pon("ulti", "N2", t, tr(t, 9.63, 12.3))
	local o = S.act.P
	local bn = tr(t, 8.125, 8.16) or tr(t, 8.875, 8.91) or tr(t, 20.435, 20.475) or tr(t, 26.38, 26.415) -- cuadros de impacto
	C.silueta(o, bn) C.silueta(S.act.E, bn)
	gasto = 0 if t > 5.4 and t < 28.2 and not bn then barrido("P", t) barrido("E", t) end
	local pos = p and p[1].Position or R
	local vel = o.vel or V(0, 0, 0) o_vel = vel
	local medio = cam.Position + cam.LookVector * max(4, (pos - cam.Position):Dot(cam.LookVector)) -- el telón va centrado en el cuadro, no en el cuerpo
	luz(1, pos + (cam.Position - pos).Unit * 6.5 + V(0, 2, 0), P(255, 226, 204), 16, .3)
	luz(2, pos - (cam.Position - pos).Unit * 5, P(110, 150, 255), 22, .8)
	-- las copias que deja al moverse
	local kf, desde, paso = 0, 0, .05
	if tr(t, 7.5, 7.72) then kf = 1 - ss(7.6, 7.72, t) desde = 7.5 paso = .03 elseif tr(t, 9.05, 9.45) then kf = 1 - ss(9.3, 9.45, t) desde = 8.94 paso = .04 elseif tr(t, 11.12, 11.95) then kf = 1 - ss(11.5, 11.95, t) desde = 11.12 elseif tr(t, 12.31, 12.8) then kf = 1 - ss(12.5, 12.8, t) desde = 12.31 elseif tr(t, 15.64, 18.3) then kf = 1 - ss(17.7, 18.3, t) desde = 15.64 paso = if t > 16.4 then .085 else .05 elseif tr(t, 20.28, 20.7) then kf = 1 - ss(20.5, 20.7, t) desde = 20.16 paso = .035 elseif tr(t, 22.35, 23.1) then kf = .9 desde = 22.35 paso = .035 end
	fantasmas("ulti", t, desde, if bn then 0 else kf, paso)
	local gr = if tr(t, 20.3, 20.86) then 1 + .55 * ss(20.3, 20.45, t) else 1
	miembro(o, 3, V(gr, 1 + (gr - 1) * .6, gr))
	local piso = R.Y

	if t < .48 then
		ambiente("poder") telonP(t, .05 + .2 * t, 4) telonP2(t, .3, 5)
	elseif t < 2.65 then
		ambiente("poder")
		detras(cam, p[2].Position, 6, t, P(130, 130, 220), .05)
		luz(1, cam.Position + V(0, 1.5, 0), P(255, 236, 224), 12, .35)
		for i = 1, 16 do local u = (t * (.30 + .2 * h(i, 1)) + h(i, 2)) % 1 local b = p[2].Position + (cam.Position - p[2].Position).Unit * 1.1 + V((h(i, 3) - .5) * 2.2, mez(-1.1, 1.2, u), 0) for j = 0, 2 do brillo(b + V(0, j * .06, 0), .055 - .012 * j, BL, 1 - sin(pi * u) * (1 - .25 * j), 3) end end
	elseif t < 5.42 then
		ambiente("noche")
		aura(o, cam, t, { piso = piso, puntos = 14 })
		for _, g in { 3.72, 5.1 } do local u = t - g if u > 0 and u < 1 then local k = if g < 4 then 5 else 6 local b = V(p[k].Position.X, piso + .12, p[k].Position.Z) onda(b, .6 + 3.6 * fuera(u), .5 * (1 - u), CE, .2 + .8 * u) for i = 1, 5 do humo(b + V((h(i, k) - .5) * 3 * fuera(u), .3 + u * .5, (h(i, k + 9) - .5) * 3 * fuera(u)), 1.2 + u, i, .4 + .6 * u, i * 40, P(150, 150, 190)) end end end
	elseif t < 7.0 then
		ambiente("poder", .04 * ss(6.4, 7, t))
		aura(o, cam, t, { piso = piso, e = 1.15, puntos = 14 })
		telonP(t, mez(.86, .08, ss(5.6, 6.95, t)), 4) telonP2(t, .35, 5)
		flash(16, ss(6.75, 7.0, t))
	elseif t < 7.5 then
		ambiente("vacio") local k = floor((t - 7.12) * 20) local neg = k == 1 or k == 4 flash(3, 1, if neg then P(16, 12, 34) else BL) lineas(t, 8, if t < 7.12 then .5 else 0, if neg then P(34, 30, 60) else BL) if t > 7.12 then tinta(t, 9, if neg then BL else P(14, 10, 28), .5, .5, .5 + .9 * (t - 7.12) / .38) end
	elseif t < 8.125 then -- ya está a su lado: patina, le pasa por abajo del gancho
		ambiente("vacio")
		local z = p[1].Position + (p[1].Position - cam.Position).Unit * 1.8
		brillo(z, 9, P(150, 186, 255), .4, 1)
		llama(z + V(0, 1, 0), 7.2, 8.2, t * 30, .35, BL, 0, 1.2)
		if t < 7.72 then rachas(t, 10, 900, .7, 1) end
		tajo((t - 7.80) / .22, 1, e and e[1].Position + V(0, .6, 0) or pos, 9, 150, -30, P(255, 170, 180), .7)
		flash(16, 1 - ss(7.5, 7.68, t))
	elseif t < 8.93 then -- palma, codo, rodilla
		if bn then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 else ambiente("poder") detras(cam, medio, 9, t, P(120, 126, 214), .12) end
		if not bn then aura(o, cam, t, { piso = piso, vel = vel, puntos = 10, sinfrente = true }) end
		local M_ = function(k, a) return (p[k] * CF(0, a, 0)).Position end
		choque(t, 8.13, 1, M_(3, -1), 1) choque(t, 8.58, 2, M_(4, .9), .85) choque(t, 8.88, 3, M_(5, .9), 1.1)
		viento(t, 8.13, 5, .04, 611, .8, P(226, 238, 255), pos, 12) viento(t, 8.58, 4, .04, 621, .7, P(226, 238, 255), pos, 12)
	elseif t < 9.64 then -- el otro tira al aire y él ya le dio la vuelta
		ambiente("noche")
		detras(cam, medio, 11, t, P(110, 116, 200), .14)
		aura(o, cam, t, { piso = piso, vel = vel, puntos = 10 })
		tajo((t - 9.20) / .30, 2, e and e[1].Position + V(0, .4, 0) or pos, 9, -160, 60, P(255, 160, 176), .7)
		viento(t, 8.98, 6, .06, 31, .8, P(214, 230, 255), pos, 13)
	elseif t < 12.3 then
		ambiente("canon")
		aura(o, cam, t, { tr = true, puntos = 6, vel = vel })
		if t > 11.12 then viento(t, 11.12, 12, .095, 57, .8, BL, pos, 15) tajo((t - 11.13) / .46, 1, pos, 15, 150, -70) tajo((t - 11.24) / .5, 2, pos + V(0, 1, 0), 20, -150, 20, CE, .7) end
		local u = t - 11.12
		if u > 0 and u < .7 then onda(e[1].Position - V(0, .6, 0), 2 + 14 * fuera(u / .7), 1.2 * (1 - u), P(226, 236, 255), .62 + .38 * u / .7) end
	elseif t < 13.77 then
		ambiente("noche")
		detras(cam, medio, 8, t, P(92, 84, 190), .12)
		aura(o, cam, t, { piso = piso, vel = vel, puntos = 12 })
		viento(t, 12.3, 6, .1, 83, .7, P(226, 236, 255), pos, 13)
		local u = t - 12.6 if u > 0 and u < .8 then local b = V(pos.X, piso + .15, pos.Z) onda(b, 1.5 + 9 * fuera(u / .8), 1.2 * (1 - u), CE, .2 + .8 * u) for i = 1, 6 do humo(b + V((h(i, 1) - .5) * 9 * fuera(u), .4 + u, (h(i, 2) - .5) * 5), 2.4 + 1.4 * u, i, .35 + .65 * u / .8, i * 50, P(140, 136, 180)) end end
	elseif t < 14.88 then -- el rival levanta la cabeza y se le va encima
		ambiente("canon")
		local k = ss(13.9, 14.7, t)
		luz(1, cam.Position + V(0, 1, 0), P(120, 176, 255), 26, .8 + 1.8 * k) luz(2, W(0, 8, -20), P(255, 120, 120), 20, 1)
		tajo((t - 14.55) / .34, 2, e and e[1].Position or W(0, 3, -26), 12, -140, 10, P(255, 150, 170), .8) local u = t - 14.52 if u > 0 then lineas(t, 8, .78 - .4 * u, P(190, 214, 255), 1.15) onda(W(0, .2, -24), 1 + 13 * fuera(u / .4), 2 * (1 - u * 2), P(255, 210, 200), clamp(.2 + u * 2, 0, 1)) for i = 1, 6 do humo(W((h(i, 1) - .5) * 9 * fuera(u / .4), .6 + u * 2, -24 + 3 * h(i, 2)), 3.4, i, .2, i * 60, P(160, 130, 120)) end end
	elseif t < 15.27 then
		ambiente("poder")
		local u = (t - 14.88) / .39
		F.pantalla("rosa", 14, nil, 0, { w = 1.16 + .14 * u, h = 1.16 + .14 * u, x = .5 + .012 * sin(t * 90), y = .5 + .03 * u })
	elseif t < 15.63 then
		ambiente("vacio") local k = floor((t - 15.27) * 24)
		flash(3, 1, if k == 2 or k == 5 then P(16, 12, 34) else BL) lineas(t, 8, 0, if k == 2 or k == 5 then P(34, 30, 60) else BL, 1.1 + .05 * k) tinta(t, 9, if k == 2 or k == 5 then BL else P(14, 10, 28), .5, .52, .9)
	elseif t < 20.86 then -- el puño le pasa por al lado, gira y contesta
		if bn then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 else ambiente("noche") end
		if not bn then detras(cam, medio, 11, t, if t < 16.35 then P(80, 90, 170) else P(96, 64, 170), .16) end
		if not bn then aura(o, cam, t, { piso = piso, vel = vel, puntos = 12, sinfrente = t > 17.9 }) end
		if t < 16.35 then lineas(t, 8, .80, P(160, 200, 255), 1.2) viento(t, 15.63, 5, .1, 13, .7, P(214, 230, 255), pos, 11) end
		local u = t - 16.40
		if u > 0 and u < .5 then flash(15, (1 - ss(0, .10, u)) * .9) viento(t, 16.40, 6, .05, 203, .9, BL, pos + V(0, 1, 0), 13) end
		if t > 16.4 and e then local b = (e[3] * CF(0, -1, 0)).Position brillo(b, 4.2, P(255, 70, 190), .5, 1.3) luz(2, b + V(0, 1, 1.5), P(255, 150, 206), 8, .5) end
		if t > 19.0 and t < 20.3 then local k = ss(19, 20.2, t) local b = (p[3] * CF(0, -1, 0)).Position brillo(b, 2 + 3 * k, CE, .2, 2) estrella(b, 2.4 * k, t * 70, BL, .35) for i = 1, 8 do local w = (t * 2.4 + h(i, 1)) % 1 local d = V(h(i, 2) - .5, h(i, 3) - .5, h(i, 4) - .5).Unit * 4 * (1 - w) brillo(b + d, .22 * w, BL, 1 - w, 3) end end
		choque(t, 18.35, 4, (p[4] * CF(0, -1, 0)).Position, .7) if t > 20.435 then choque(t, 20.44, 5, (p[3] * CF(0, -1, 0)).Position, 1.5) end
		tajo((t - 16.86) / .24, 1, e[1].Position + V(0, .8, 0), 8.5, 140, -60, P(255, 160, 190), .6) tajo((t - 17.30) / .24, 2, e[1].Position + V(0, .8, 0), 8.5, -60, 70, P(255, 160, 190), .6) tajo((t - 17.76) / .28, 1, e[1].Position + V(0, .6, 0), 9.5, 170, -90, P(255, 160, 190), .7)
		if t > 20.3 then
			local w = t - 20.3 local b = (p[3] * CF(0, -1, 0)).Position
			tajo((t - 20.30) / .30, 1, (p[1] * CF(0, .4, -.6)).Position, 9.5, -130, 40) tajo((t - 20.36) / .34, 2, (p[1] * CF(0, .2, -1.4)).Position, 13, -110, 60, CE, .6)
			lineas(t, 8, if bn then .9 else .78, P(206, 226, 255), 1.1) brillo(b, 3 + 14 * w, BL, .1, 3) estrella(b, 5 + 16 * w, t * 200, BL, .1)
			flash(16, ss(20.62, 20.84, t))
		end
	elseif t < 27.38 and not tr(t, 24.58, 26.2) then
		if bn then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 else ambiente("canon") end
		local I = W(-3, 7.4, -37.5) -- donde chocan
		if t < 21.45 then
			C.mover(o, nil) if S.act.E then C.mover(S.act.E, nil) end
			local k = 1 + .10 * sin(t * 40)
			F.cartel("estallido", I, 11 * k, 11 * k, { 0, 0, 512, 512 }, BL, 0, 0, 2)
			brillo(I, 26, P(240, 236, 120), .55, 1.2) luz(2, I + V(0, 0, 4), P(255, 240, 160), 50, 2.6)
			viento(t, 21.0, 4, .11, 311, .8, P(255, 252, 214), I, 22) flash(16, 1 - ss(20.86, 21.0, t))
		elseif t < 26.2 then
			local u = t - 21.45
			if u < .7 then
				local k = fuera(u / .22)
				F.cartel("estallido", I + V(0, 17, 0), 38 * (.6 + .4 * k), 62 * k, { 512, 0, 512, 512 }, BL, ss(.32, .7, u), 0, 2.4)
				F.cartel("estallido", I, 46 * k, 46 * k, { 0, 512, 512, 512 }, P(255, 252, 214), ss(.1, .45, u), 24 + 20 * u, 2)
				brillo(I + V(0, 6, 0), 90 * k, P(255, 240, 170), .25 + .75 * u / .7, 1.4)
				onda(I - V(0, 5, 0), 4 + 66 * fuera(u / .7), 9 * (1 - u), P(255, 250, 214), .5 + .5 * u / .7)
			end
			luz(2, I + V(0, 2, 6), P(255, 236, 170), 60, 5 * max(0, 1 - u * 1.2) + .3)
			for i = 1, 30 do -- hongo de humo: sube, se abre y queda girando
				local w = u - .018 * i
				if w > 0 then
					local cp = i > 17
					local y = (if cp then 34 + 7 * h(i, 6) else i * 1.9) * fuera(w / .9) + w * 1.1
					local r = (if cp then 15 * h(i, 7) ^ .5 else 4.5 * h(i, 7)) * fuera(w / .8)
					local a = h(i, 5) * 6.283 + w * .12
					humo(I + V(cos(a) * r, y - 5, sin(a) * r * .6), (if cp then 23 else 15) * (.35 + .65 * fuera(w / .6)) * (.8 + .4 * h(i, 8)), i, clamp((w - 4) / 2, 0, 1), a * 40 + w * 5, if u < .5 then P(255, 244, 214):Lerp(BL, u * 2) else BL)
				end
			end
			polvo(I - V(0, 5, 0), u / 1.5, 20, 5, 30, 15, 95, P(238, 226, 214), .95)
			cascotes(I, u, 34, 96, 91)
			viento(t, 21.45, 12, .11, 331, .8, BL, I + V(0, 8, 0), 58) if t > 22.34 then viento(t, 22.34, 7, .09, 341, .8, BL, pos, 14) end
			if t > 22.34 then
				aura(o, cam, t, { tr = t < 23, piso = piso, vel = vel, sinfrente = t > 23 })
				if t < 23.1 then F.cartel("tajo2", pos, 13, 13, nil, CE, .25 + .6 * ss(22.8, 23.1, t), -(t - 22.34) * 620, 1.5) F.cartel("tajo1", pos, 10, 10, nil, BL, .1 + .8 * ss(22.8, 23.1, t), 180 - (t - 22.34) * 620, 1.7) end
				local w = t - 23.04 if w > 0 and w < .8 then local b = V(pos.X, piso + .15, pos.Z) onda(b, 1.5 + 11 * fuera(w / .8), 1.6 * (1 - w), CE, .2 + w) for i = 1, 8 do humo(b + V(cos(i * .785) * (3.4 + 6 * fuera(w)), .3 + w, sin(i * .785) * (3 + 4 * fuera(w))), 2.2 + 1.6 * w, i, .35 + .65 * w / .8, i * 50, P(196, 186, 170)) end end
			end
			flash(16, (1 - ss(21.45, 21.62, t)) * .9, P(255, 252, 220))
		else -- lo baja de una patada
			if not bn then aura(o, cam, t, { tr = true, vel = vel }) end
			local u = t - 26.38
			local K = W(-2.7, 11.1, -8.8)
			tajo(u / .42, 1, K, 19, 170, -40) tajo((u - .05) / .5, 2, K, 26, 150, -70, CE, .8)
			if u >= 0 and u < .3 then estrella(K, 15 * (1 - u), 30 + u * 60, BL, u / .3) onda(K, 2 + 24 * fuera(u / .3), .4, P(230, 240, 255), .2 + 2.6 * u) if bn then lineas(t, 8, .86, BL, 1.2) else flash(16, (1 - ss(.03, .16, u)) * .8) end end
			if t < 27 then lineas(t, 8, .74, P(255, 226, 226), 1.15) for i = 1, 5 do local w = max(26.21, t - .035 * i) local v = C.pose("ulti", "E", w) humo((S.raiz * CF(v[1], v[2], v[3])).Position, 3.4 - .3 * i, i, .25 + .12 * i, i * 70, P(206, 190, 180)) end end
			local w = t - 27.0
			if w > 0 then local b = W(3.6, .3, 18) onda(b, 2 + 30 * fuera(w / .6), 4 * max(.1, 1 - w * 1.6), P(255, 240, 220), clamp(.15 + w * 1.6, 0, 1)) cascotes(b, w, 24, 58, 71) nubarron(b + V(0, 1, 0), w, 17, 18, 141, BL, .5) flash(16, (1 - ss(0, .14, w)) * .8, P(255, 246, 230)) viento(t, 27, 7, .07, 351, .85, P(255, 246, 236), b + V(0, 3, 0), 30) end if t < 27 then viento(t, 26.38, 5, .06, 361, .9, BL, K, 24) end
		end
	elseif t < 26.2 then
		if t < 25.5 then ambiente("canon") aura(o, cam, t, { piso = piso }) for i = 1, 6 do local w = t - 23.04 humo(V(pos.X, piso, pos.Z) + V((h(i, 1) - .5) * 22, 1, -8 - 5 * h(i, 2)), 7, i, clamp(.3 + .3 * (w - 1.5), 0, 1), i * 40 + w * 4, P(190, 178, 166)) end
		else ambiente("noche") detras(cam, medio, 12, t, P(104, 100, 206), .1) aura(o, cam, t, { piso = piso + max(0, pos.Y - 3) * .6, puntos = 16, vel = vel })
			local w = t - 25.75 if w > 0 then for i = 0, 1 do local z = w - i * .3 if z > 0 and z < .6 then onda(V(pos.X, piso + .1, pos.Z), .5 + 5 * fuera(z / .6), .4, CE, .15 + 1.4 * z) end end end
			flash(16, ss(26.13, 26.2, t) * .7) end
	else -- después: humo, silencio, las manos
		ambiente("canon")
		local w = t - 27.0
		local b = W(4.2, .3, 15.5)
		nubarron(b + V(0, 1, 0), w, 19, 20, 141, BL, .35)
		for i = 1, 5 do local u = (t * .07 + h(i, 8)) % 1 humo(W(3.6 + (h(i, 2) - .5) * 3, .6 + 7 * u, 18.4), 1.4 + 2.6 * u, i, 1 - .38 * sin(pi * u) * ss(31, 33, t), t * 6, P(186, 178, 172)) end
		aura(o, cam, t, { tr = t < 28.0, piso = piso })
		local u = t - 28.02 if u > 0 and u < .8 then local c = V(pos.X, piso + .15, pos.Z) onda(c, 1 + 7 * fuera(u / .8), .9 * (1 - u), CE, .25 + .9 * u) end
		S.crater.CFrame = CF(W(3.8, .06, 19))
		if t > 33.2 and t < 36.4 then local k = ss(33.2, 33.8, t) * (1 - ss(35.8, 36.4, t)) for _, i in { 3, 4 } do brillo((p[i] * CF(0, -1.1, 0)).Position, 1.7, CE, 1 - .5 * k, 1.6) end end
	end
	if t < 27 then S.crater.CFrame = CF(0, -300, 0) end
	F.fin()
end

function M.termina() -- todo vuelve al juego
	F.nada() ult = nil
	for _, o in S.act do C.mover(o, nil) end
	for _, g in S.fant do C.mover(g, nil) end
	if S.act.P then G.borde(S.act.P, nil, nil) C.silueta(S.act.P, false) miembro(S.act.P, 3, V(1, 1, 1)) end
	for _, o in S.act do largos(o, nil) end for _, g in S.fant do largos(g, nil) end
	luz(1, V(0, -200, 0), BL, 1, 0) luz(2, V(0, -200, 0), BL, 1, 0)
	ambiente("canon")
end
return M
