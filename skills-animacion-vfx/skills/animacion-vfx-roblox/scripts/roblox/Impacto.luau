--!optimize 2
-- Impacto.luau · un golpe es una PILA DE CAPAS y cada una tiene su reloj. Nada nace ni muere junto; agrandar o iluminar una estrella no lo arregla.
--   0 ms  tinta con filo claro y núcleo blanco (cuadro de contraste)          → 50 a 115 ms
--   0 ms  masa de color que sale para donde va la fuerza, detrás del cuerpo   → 380 ms ; una segunda a los 35 ms
--  15 ms  aire: aros rotos parados en el mundo que viajan con el golpe        → 340 ms ; más a los 80 y 150 ms
--  30 ms  descarga que cambia de dibujo cada dos cuadros                      → 330 ms
--  20 ms  chispas largas con peso ; destellos sueltos que titilan y caen      → 0,5 a 0,9 s
--  20 ms  piso: rajaduras, aro bajo, polvo y cascotes (sólo cerca del suelo)  → 1,3 s
--  70 ms  humo que se abre en anillo y se deshace de a bocanadas              → 700 ms
-- Todo sale de `u` (segundos desde el contacto): sirve en la pelea y en una escena que se adelanta o atrasa.
--
--   Impacto.golpe({ p = punto, d = haciaDóndeSale, fz = 1.2, z = semilla, piso = alturaDelPiso, juego = "azul" }, u, cam.CFrame)
--   fz: .7 toque · 1 golpe · 1.35 remate.   d: velocidad del puño en el contacto + hacia dónde vuela el rival; importa sólo la dirección.
--   juego: prefijo de las hojas que pintó scripts/atlas/golpes.py (azul, brasa, el tuyo…). Hojas: <juego>_nucleo_1, _nucleo_2, _masa_1…
local M = {}
local CF, V, A, P = CFrame.new, Vector3.new, CFrame.Angles, Color3.fromRGB
local min, max, clamp, floor, abs, pi, sin, cos, sqrt = math.min, math.max, math.clamp, math.floor, math.abs, math.pi, math.sin, math.cos, math.sqrt
local F = require(script.Parent:WaitForChild("Dibujo"))
local Y = V(0, 1, 0)
local BL = P(255, 255, 255)
-- { claro, medio, fuerte, segundo tono } para chispas, luz y filos. Las hojas ya traen su color
M.PALETA = { azul = { P(222, 240, 255), P(150, 206, 255), P(80, 136, 255), P(126, 96, 246) }, brasa = { P(255, 236, 196), P(255, 180, 96), P(255, 96, 40), P(214, 60, 24) }, jade = { P(226, 255, 240), P(140, 240, 196), P(40, 200, 150), P(40, 120, 200) } }
local juego, HI, CE, AZ, VI = "azul", table.unpack(M.PALETA.azul)
function M.usa(j) if j ~= juego then juego = j HI, CE, AZ, VI = table.unpack(M.PALETA[j] or M.PALETA.azul) end end
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function fre(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end
local function ss(a, b, x) x = clamp((x - a) / (b - a), 0, 1) return x * x * (3 - 2 * x) end
local N = { nucleo = 8, masa = 8, onda = 8, tajo = 8, humo = 8, rayo = 4, suelo = 4, tinta = 4, brillos = 4 }
local HOJA = {} for n, k in N do HOJA[n] = {} for i = 0, k - 1 do local j = i % 4 HOJA[n][i] = { "_" .. n .. "_" .. (i // 4 + 1), { (j % 2) * 512, (j // 2) * 512, 512, 512 } } end end
M.ORIG = { nucleo = .44, masa = .13, tinta = .40 } -- dónde está el contacto dentro del dibujo (a lo ancho)
local function hoja(n, i) local q = HOJA[n][clamp(floor(i), 0, N[n] - 1)] return juego .. q[1], q[2] end
-- dibujo que mira a la cámara, con su +X apuntando a `d` en pantalla. `o`: qué parte del dibujo va en el punto
local function sello(n, i, pos, w, d, cam, transp, brillo, color, giro, alto)
	local img, r = hoja(n, i)
	local rot, c = giro or 0, pos
	if d then
		local x, y = d:Dot(cam.RightVector), d:Dot(cam.UpVector) local l = sqrt(x * x + y * y)
		local e = if l > .05 then (cam.RightVector * x + cam.UpVector * y) / l else cam.RightVector
		rot += math.deg(math.atan2(-y, x))
		local g = math.rad(giro or 0) local e2 = e if g ~= 0 then e2 = CFrame.fromAxisAngle(cam.LookVector, g) * e end
		c = pos + e2 * ((.5 - (M.ORIG[n] or .5)) * w)
	end
	F.cartel(img, c, w, w * (alto or 1), r, color, transp, rot, brillo or 1)
end
M.sello = sello
local function plano(n, i, cf, w, transp, brillo, color, alto) local img, r = hoja(n, i) F.plano(img, cf, w, w * (alto or 1), r, color, transp, brillo or 1) end
M.plano = plano
local function mira(p, n, giro) -- plano parado en p con la cara hacia n
	local a = if abs(n.Y) > .97 then V(1, 0, 0) else Y local x = a:Cross(n).Unit return CFrame.fromMatrix(p, x, n:Cross(x), n) * A(0, 0, giro or 0)
end
----------------------------------------------------------------- el golpe
-- g = { p = punto, d = hacia dónde sale, fz = .7 a 2, z = semilla, piso = altura del piso o nil, seco = sin cuadro de contraste, noche = menos blanco }
M.DURA = 1.35
function M.golpe(g, u, cam)
	if u < 0 or u > M.DURA then return end
	M.usa(g.juego or "azul")
	local fz, d, p, z = g.fz, (if g.d.Magnitude > .01 then g.d.Unit else V(0, 0, -1)), g.p, g.z or 0
	local ojo = (cam.Position - p) local lejos = ojo.Magnitude ojo = ojo / max(.01, lejos)
	local fuerte, gran = fz > .95, fz > 1.3
	fz *= clamp(lejos / 15, g.min or .4, 1) -- cámara encima: el dibujo se achica para que se vea la pelea
	local del, det = p + ojo * min(1.3, lejos * .2), p - ojo * 1.5
	-- luz de verdad sobre los cuerpos
	if u < .2 then F.luz(det - ojo * 1.5, AZ, 2.6 * (1 - u / .2) ^ 1.5, 13 * fz) end
	-- resplandor: ancho y corto, no tapa la forma
	if u < .26 then sello("brillos", 1, det, (9 + 5 * fre(u / .1)) * fz, nil, cam, .35 + .65 * ss(.02, .26, u), 1.6) end
	-- masa: detrás del cuerpo, sale con la fuerza
	do
		local T = .30 + .08 * fz local i = 8 * (u / T) ^ .86
		if i < 8 then sello("masa", i, det - d * (.5 * fz), (9.4 + 2.6 * fre(u / .2)) * fz, d, cam, 0, 1.15) end
		if fuerte then
			local v = u - .035 local j = 8 * (max(0, v) / (T * .85)) ^ .9
			if v > 0 and j < 8 then sello("masa", j, p - ojo * .7 + d * .2, 6.6 * fz, d, cam, .06, 1.25, nil, 24 * (if z % 2 < 1 then 1 else -1), .72) end
		end
	end
	-- cuadro de contraste: tinta atrás, núcleo adelante
	if fuerte and u < .115 then sello("tinta", u * 35, det + ojo * .5, (8.6 + 12 * u) * fz, d, cam, 0, 1) end
	-- núcleo
	do
		local T = .17 + .09 * fz local i = if u < .034 then 0 else 1 + 7 * ((u - .034) / T) ^ .92
		if i < 8 then sello("nucleo", i, del, (6.0 + 1.6 * fre(u / .1)) * fz, d, cam, 0, 1.7) end
		if u < .13 then local k = 1 - u / .13 sello("brillos", 0, del + ojo * .3, (4 + 7 * fre(u / .05)) * fz * (.35 + .65 * k), nil, cam, .5 * (1 - k), 2.2, nil, 8 + z * 13 % 24) end
	end
	-- aire: el aro acompaña a la fuerza; nunca queda de canto
	do
		local eje = (d + ojo * .75).Unit
		local a, T = u - .015, .33
		if a > 0 and a < T then plano("onda", 8 * (a / T) ^ .8, mira(p + d * (.3 + 3.4 * fre(a / T)) * fz, eje, z * 1.7), (5.5 + 7.5 * fre(a / T)) * fz, 0, 1.35) end
		a -= .065 T = .30
		if fuerte and a > 0 and a < T then plano("onda", 8 * (a / T) ^ .8, mira(p + d * (1.6 + 6.5 * fre(a / T)) * fz, (d + ojo * .45).Unit, z * 1.7 + 2.4), (3.4 + 5 * fre(a / T)) * fz, .08, 1.35) end
		a -= .07
		if gran and a > 0 and a < T then plano("onda", 8 * (a / T) ^ .8, mira(p + d * (3.4 + 9 * fre(a / T)) * fz, (d + ojo * .35).Unit, z + 4.1), (2.4 + 3.6 * fre(a / T)) * fz, .15, 1.3) end
	end
	-- descarga: salta de dibujo cada dos cuadros y parpadea
	do
		local a = u - .03 local T = .16 + .13 * fz
		if fz > .8 and a > 0 and a < T then
			local k = floor(a * 30) local q = g.sigue and g.sigue() or p
			if h(k, z) > .22 then sello("rayo", (k + floor(z)) % 4, q + ojo * 1.1, (6 + 3 * h(k, z + 1)) * fz * (1 - .3 * a / T), nil, cam, .1 + .5 * (a / T) ^ 2, 1.9, nil, h(k, z + 2) * 360) end
			if gran and h(k, z + 3) > .3 then sello("rayo", (k + 2) % 4, q - ojo * 1.1 + d * 1.5, 9 * fz, nil, cam, .3 + .5 * a / T, 1.6, nil, h(k, z + 4) * 360) end
		end
	end
	-- chispas largas: dos familias, una con la fuerza y otra que rebota
	do
		local n = floor(7 + 6 * fz)
		for k = 1, n do
			local T = .22 + .28 * h(k, z + 5) local a = u - .012 * (k % 3) if a <= 0 or a >= T then continue end
			local reb = k % 4 == 0
			local di = (V(h(k, z + 6) - .5, h(k, z + 7) - .36, h(k, z + 8) - .5).Unit * (if reb then 1 else .62) + d * (if reb then -.35 else 1)).Unit
			local v = (17 + 30 * h(k, z + 9)) * sqrt(fz)
			local function en(s) return p + di * (.7 * fz + v * s * (1 - .85 * s)) - Y * (20 * s * s) end
			local b, c = en(a), en(max(0, a - .075 * (1 - .4 * a / T)))
			local q = b - c if q.Magnitude < .1 then continue end
			local g_ = (1 - a / T) ^ .7
			F.cinta(c, q * .33, b, q * .33, .02, .34 * g_ * sqrt(fz) * clamp(lejos / 12, .35, 1), if k % 3 == 0 then AZ elseif k % 3 == 1 then HI else CE, .02 + .5 * (a / T) ^ 3)
		end
	end
	-- residuo: destellitos que titilan mientras caen
	for k = 1, floor(3 + 4 * fz) do
		local T = .42 + .5 * h(k, z + 11) local a = u - .05 - .05 * h(k, z + 12) if a <= 0 or a >= T then continue end
		local di = (V(h(k, z + 13) - .5, h(k, z + 14) - .2, h(k, z + 15) - .5).Unit + d * .8).Unit
		local x = p + di * (1 + 5.5 * fre(a / .5)) * fz - Y * (3.2 * a * a)
		local w = (.55 + .75 * h(k, z + 16)) * (1 - a / T) * (.55 + .45 * sin(a * 46 + k * 2))
		if w > .05 then sello("brillos", 0, x, w * 1.7, nil, cam, 0, 2.2, if k % 2 == 0 then CE else BL, k * 23) end
	end
	-- humo del contacto
	do
		local a, T = u - .07, .42 + .2 * fz
		if fuerte and a > 0 and a < T then sello("humo", 8 * (a / T) ^ .85, p + d * (1.2 + 3.2 * fre(a / T)) * fz - ojo * 2 + Y * (.8 * a), (5 + 3.4 * fre(a / T)) * fz, nil, cam, .12, 1, nil, z * 47) end
	end
	-- el piso responde
	if g.piso and fuerte then
		local alto = p.Y - g.piso
		if alto < 7 then
			local b = V(p.X, g.piso, p.Z) + V(d.X, 0, d.Z) * (.8 * fz) local a = u - .02
			if a > 0 then
				local k = clamp(1 - alto / 9, .3, 1) * fz
				if a < 1.3 and (gran or g.raja) then plano("suelo", if a < .06 then 0 elseif a < .16 then 1 elseif a < .42 then 2 else 3, mira(b + Y * .09, Y, z), 11.5 * k * (.86 + .14 * fre(a / .08)), ss(.8, 1.3, a), if a < .42 then 1.6 else 1) end
				if a < .4 then plano("onda", 8 * (a / .4) ^ .8, mira(b + Y * .16, Y, z * 2.1), (6 + 14 * fre(a / .4)) * k, .04, 1.3) end
				if a < .22 then plano("brillos", 3, mira(b + Y * .12, Y, 0), 17 * k, .1 + .9 * (a / .22), 1.5) end
				local T = .55 + .2 * fz
				if a < T then local e = fre(a / T) plano("humo", 8 * (a / T) ^ .85, mira(b + Y * (.5 + .5 * e), Y, z), (9 + 9 * e) * k, .15, 1) sello("humo", 8 * (a / T) ^ .85, b + Y * (.9 + e) - ojo * .5, (8 + 7 * e) * k, nil, cam, .18, 1, nil, 0, .36) end
				if gran then for q = 1, 9 do local an = q * .7 + z local v = 6 + 9 * h(q, z + 17) local y = (13 + 9 * h(q, z + 18)) * a - 44 * a * a if y > -.5 and a < .9 then F.forma("bloque", CF(b + V(cos(an) * v * a + d.X * 5 * a, y, sin(an) * v * a + d.Z * 5 * a)) * A(a * 9 + q, q, a * 5), V(.8, .6, .7) * (.35 + .6 * h(q, z + 19)) * sqrt(fz), g.tierra or P(104, 100, 116), 0, Enum.Material.Slate) end end end
			end
		end
	end
end
----------------------------------------------------------------- el tajo del miembro
-- pasa un plano por tres puntos del recorrido del puño o del pie: el arco se dibuja donde de verdad pasó, se ve de costado y por detrás
function M.arco(a, b, c, minimo)
	local u, v = b - a, c - b
	if u.Magnitude < .15 or v.Magnitude < .15 then return nil end
	local n = u:Cross(v) local s = n.Magnitude / (u.Magnitude * v.Magnitude)
	if s < .12 then return nil end -- casi recto: va mechón, no arco
	n = n.Unit
	local ab, ac = b - a, c - a local k = ab:Cross(ac) local m = k.Magnitude
	local o = a + (k:Cross(ab) * ac:Dot(ac) + ac:Cross(k) * ab:Dot(ab)) / (2 * m * m)
	local r = (c - o).Magnitude if r > 4.2 then local e = (c - o).Unit o = c - e * 4.2 r = 4.2 elseif r < (minimo or 2) then local e = (c - o).Unit r = minimo or 2 o = c - e * r end
	local e1 = (c - o).Unit local e2 = n:Cross(e1) -- hacia dónde avanza
	local x, y = e1 * cos(.42) - e2 * sin(.42), e1 * sin(.42) + e2 * cos(.42) -- y: el abajo del dibujo
	return CFrame.fromMatrix(o, x, -y, x:Cross(-y)), r
end
M.TAJO = .30
-- u: desde que arranca el latigazo (unos .07 s antes del contacto). cf, r: lo que devuelve arco
function M.tajo(cf, r, u, cam, fz, jg)
	if u < 0 or u > .42 or not cf then return end
	M.usa(jg or "azul") fz = fz or 1
	local w = r / .40 * 1.06 local c = CF(0, .06 * w, 0) -- el centro del arco no es el del dibujo
	local i = 8 * (u / .30) ^ .92
	local v = u - .035 local j = 8 * (max(0, v) / .32) ^ .92
	if v > 0 and j < 8 then plano("tajo", j, cf * CF(0, 0, .22) * CF(0, .06 * w * .84, 0), w * .84, .25, 1.1, VI) end
	if i < 8 then plano("tajo", i, cf * c, w, 0, 1.45) end
	-- costura que mira a la cámara: el filo no se pierde cuando el plano queda de canto
	if i < 5 then
		local canto = 1 - abs((cam.Position - cf.Position).Unit:Dot(cf.ZVector))
		if canto > .45 then
			local t = min(.88, .10 + .78 * i / 7) local a1 = -3.35 + 3.9 * fre(t / .42) local a0 = -3.35 + 3.9 * ss(0, 1, (t - .1) / .72)
			local ant local n = 7 for k = 0, n do local a = a0 + (a1 - a0) * k / n local q = cf * V(cos(a) * r, -sin(a) * r, 0) local ta = cf:VectorToWorldSpace(V(-sin(a), -cos(a), 0)) * (r * (a1 - a0) / n / 3) if ant then local e0, e1 = (k - 1) / n, k / n F.cinta(ant[1], ant[2], q, ta, .7 * e0 * fz * canto, .7 * e1 * fz * canto, HI, .15) end ant = { q, ta } end
		end
	end
end
-- golpe recto: mechón de velocidad que llega hasta el puño
function M.recto(a, b, u, cam, fz, jg)
	if u < 0 or u > .2 then return end
	M.usa(jg or "azul")
	local q = b - a if q.Magnitude < .4 then return end
	local d = q.Unit local k = u / .2 local l = (5.5 + 3 * fz) * (1 - .35 * k)
	sello("brillos", 2, b - d * (l * .5 - .5), l, d, cam, ss(.35, 1, k), 1.5, nil, 0, .5 * (1 - .6 * k))
end
-- todas las hojas que usa un juego, para la pantalla de carga
function M.hojas(j) local L = {} for n, k in N do for i = 1, math.ceil(k / 4) do L[#L + 1] = j .. "_" .. n .. "_" .. i end end return L end
return M
