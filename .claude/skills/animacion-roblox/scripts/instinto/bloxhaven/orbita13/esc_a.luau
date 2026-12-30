----------------------------------------------------------------- herramientas de GOJO
local CIA, VIO, MAG, ORO, ROJ = P(120, 232, 255), P(150, 104, 255), P(255, 84, 214), P(255, 206, 120), P(255, 60, 74)
local TODO = { 0, 0, 1024, 1024 }
local function razon() local z = S.cam.ViewportSize return z.X / max(z.Y, 1) end
-- pintura que llena la pantalla (16:9 guardada cuadrada). k: acercamiento
local function lam(img, z, k, op, color, x, y, rot)
	local ra = razon() local w, a = k, k if ra >= 16 / 9 then a = k * ra * 9 / 16 else w = k * 16 / 9 / ra end
	F.pantalla(img, z, color or BL, 1 - op, { r = TODO, w = w, h = a, x = x or .5, y = y or .5, rot = rot })
end
-- dibujo suelto en la pantalla: a = alto respecto de la pantalla
local function spr(img, z, a, op, x, y, rot, color, r, an) F.pantalla(img, z, color or BL, 1 - op, { r = r or TODO, w = a * (an or 1) / razon(), h = a, x = x, y = y, rot = rot }) end
-- pintura al fondo del mundo: tapa todo lo que hay más allá de d y deja a los cuerpos por delante
-- los fondos grandes vienen en pedazos de 1024 (nítidos en cualquier teléfono): columnas y filas
local HD = { gj_brasas = { 2, 1 }, gj_lava = { 2, 1 }, gj_cosmos = { 2, 1 }, gj_nublado = { 2, 1 }, gj_rama = { 2, 1 }, gj_manchaA = { 2, 1 }, gj_manchaB = { 2, 1 }, gj_manchaC = { 2, 1 }, gj_manchaD = { 2, 1 }, gj_hoyo = { 2, 2 } }
local PEDAZO = { 2, 2, 1020, 1020 }
-- el motor ordena los carteles por la distancia de su centro: los que van corridos del medio quedaban atrás. Se acercan sobre su propio rayo hasta la distancia de su capa (y se achican igual), así se ven iguales y el orden es el pedido
local function capa(cam, D, img, p, w, a, r, color, transp, rot, br) local v = p - cam.Position local s = D / v.Magnitude F.cartel(img, cam.Position + v * s, w * s, a * s, r, color, transp, rot, br) end
local function mosaico(img, cam, p, w, a, color, transp, rot, br, D)
	D = D or (p - cam.Position):Dot(cam.LookVector)
	local q = HD[img] local g = rad(rot or 0) local X, Y_ = cam.RightVector * cos(g) - cam.UpVector * sin(g), cam.UpVector * cos(g) + cam.RightVector * sin(g)
	for j = 0, q[2] - 1 do for i = 0, q[1] - 1 do capa(cam, D, img .. "_" .. (j * q[1] + i + 1), p + X * (((i + .5) / q[1] - .5) * w) - Y_ * (((j + .5) / q[2] - .5) * a), w / q[1] * 1.0006, a / q[2] * 1.0006, PEDAZO, color, transp, rot or 0, br or 1) end end
end
local function fondo(img, cam, d, k, op, color, rot, br, dx, dy, r)
	local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local w = a * razon()
	local W_ = max(w, a * 16 / 9)
	local p = cam.Position + cam.LookVector * d + cam.RightVector * ((dx or 0) * w) + cam.UpVector * ((dy or 0) * a)
	if HD[img] and not r then mosaico(img, cam, p, W_ * k, W_ * k * 9 / 16, color or BL, 1 - op, rot, br, d) else capa(cam, d, img, p, W_ * k, W_ * k * 9 / 16, r, color or BL, 1 - op, rot or 0, br or 1) end
end
local LISO = { 8, 8, 24, 24 } -- la esquina de gj_comido es blanco macizo: teñida sirve de papel de cualquier color
local function liso(cam, d, color) fondo("gj_comido", cam, d, 2.4, 1, color, 0, 1, 0, 0, LISO) end
-- sol: disco, corona y rayos que giran despacio
local function sol(pos, w, t, color, k)
	F.cartel("halo", pos, w * 5, w * 5, nil, color, 1 - .75 * k, 0, 1.6)
	F.cartel("radial", pos, w * 7, w * 7, nil, color, 1 - .42 * k, t * 5, 1.5) F.cartel("radial", pos, w * 4.6, w * 4.6, nil, BL, 1 - .40 * k, -t * 8, 1.7)
	brillo(pos, w * 1.7, BL, 1 - k, 2.6)
end
-- polvo de luz que flota delante de la cámara
local function polvillo(cam, t, n, color, op, sem, sube)
	for i = 1, n do
		local u = (t * (.05 + .07 * h(i, sem)) + h(i, sem + 1)) % 1 local d = 5 + 26 * h(i, sem + 2)
		local p = cam * CF((h(i, sem + 3) - .5) * d * 1.9 + sin(t * .7 + i) * .3, (h(i, sem + 4) - .5) * d * 1.1 + (u - .5) * (sube or 3), -d)
		brillo(p.Position, (.10 + .20 * h(i, sem + 5)) * (.6 + d * .05), if i % 4 == 0 then BL else color, 1 - op * sin(pi * u) * (.6 + .4 * sin(t * 6 + i * 2)), 2.2)
	end
end
local function nubes3(cam, t, n, d0, d1, w, color, op, sem, vel) -- nubes que pasan entre la cámara y el cuerpo
	for i = 1, n do
		local u = (t * .05 * (vel or 1) * (.7 + .6 * h(i, sem)) + h(i, sem + 1)) % 1 local d = mez(d0, d1, h(i, sem + 2))
		local p = cam * CF((u - .5) * d * 3, (h(i, sem + 3) - .5) * d * 1.2, -d)
		humo(p.Position, w * (.7 + .7 * h(i, sem + 4)) * d / d1, i, 1 - op * sin(pi * u), h(i, sem + 5) * 40 - 20, color)
	end
end
-- el lugar de los recuerdos: agua dorada que hace de espejo y cielo pintado
local function memoria(cam, t, y, k, color)
	fondo("gj_nube", cam, 95, 1.22 + .02 * sin(t), 1, color or BL, 0, 1.05, 0, .10)
	F.piso("gj_agua", S.raiz * CF(0, y - .12, 0) * A(0, .4, 0), 150, color or BL, 0)
	F.piso("halo", S.raiz * CF(0, y - .02, 0), 34, ORO, 1 - .35 * k)
	for i = 0, 3 do local u = (t * .42 + i / 4) % 1 F.piso("aro", S.raiz * CF(0, y + .03, 0) * A(0, i, 0), 2 + 17 * u, P(255, 240, 200), 1 - .5 * k * (1 - u) ^ 1.5) end
	polvillo(cam, t, 26, ORO, .9 * k, 610, 4)
end
local function recuerdo(t, a, b) -- borde quemado y entrada y salida sobreexpuestas: así se lee que es un recuerdo
	F.pantalla("estallido", 9, P(255, 236, 200), .55, { r = { 0, 0, 8, 8 }, w = 0, h = 0 })
	for i = 0, 3 do local v = i % 2 == 0 F.pantalla("halo", 9, P(255, 226, 170), .55, { r = TODO, w = if v then .7 else 1.7, h = if v then 1.7 else .8, x = if i == 0 then 0 elseif i == 2 then 1 else .5, y = if i == 1 then 0 elseif i == 3 then 1 else .5 }) end
	flash(18, 1 - ss(a, a + .30, t), P(255, 246, 224)) flash(18, .85 * ss(b - .16, b, t), P(255, 246, 224))
end
local function chispea(t, n, op, sem, color) -- destellos en la pantalla
	for i = 1, n do local L = .5 + .5 * h(i, sem) local x = t / L + h(i, sem + 1) local c = floor(x) local u = x - c local j = i + c * 41 % 701
		spr("estallido", 7, (.05 + .13 * h(j, sem + 2)) * sin(pi * u), op * sin(pi * u), h(j, sem + 3), h(j, sem + 4), u * 40, color or BL, { 0, 512, 512, 512 }) end
end
-- letras: entran de golpe, con su sombra azul y roja, y se quedan apenas moviéndose
-- rayos finos quebrados entre dos puntos
local function chispazo(a, b, n, am, t, w, color, op, sem)
	local c = floor(t * 24) local e = (b - a) local l = e.Magnitude if l < .05 then return end
	local x = e / l local y = x:Cross(V(.3, 1, .2)).Unit local z = x:Cross(y) local an = a
	for i = 1, n do
		local s = if i == n then 0 else 1 local p = a + e * (i / n) + (y * (h(i + c, sem) - .5) + z * (h(i + c, sem + 1) - .5)) * am * s
		F.cinta(an, (p - an) * .33, p, (p - an) * .33, w, w * .8, color, 1 - .75 * op, 2) F.cinta(an, (p - an) * .33, p, (p - an) * .33, w * .4, w * .3, BL, 1 - op, 2.4) an = p
	end
end
-- orbe de poder: centro, dos remolinos que giran al revés, corona, arcos y rayitas que entran o salen
local function orbe(img, pos, r, t, op, color, dir)
	if r < .02 or op < .02 then return end
	F.cartel("halo", pos, r * 6.4, r * 6.4, nil, color, 1 - .62 * op, 0, 1.5)
	F.cartel("arcos", pos, r * 3.5, r * 3.5, { floor(t * 12) % 2 * 512, floor(t * 6) % 2 * 512, 512, 512 }, color, 1 - .8 * op, t * 300, 1.7)
	F.cartel(img, pos, r * 2.5, r * 2.5, nil, BL, 1 - op, -t * 420 * (dir or 1), 1.5)
	F.cartel(img, pos, r * 1.8, r * 1.8, nil, BL, 1 - .75 * op, t * 640 * (dir or 1), 1.9)
	brillo(pos, r * 1.5, BL, 1 - op * (.8 + .2 * sin(t * 40)), 2.8)
	for i = 1, 9 do
		local u = (t * (2.2 + h(i, 31)) + h(i, 32)) % 1 if (dir or 1) > 0 then u = 1 - u end
		local a = V(h(i + floor(t * 3), 33) - .5, h(i, 34 + floor(t * 3) % 7) - .5, h(i, 35) - .5).Unit local p, q = pos + a * r * (1.0 + 2.6 * u), pos + a * r * (1.3 + 3.4 * u)
		F.cinta(p, (q - p) * .33, q, (q - p) * .33, r * .10 * (1 - u), .01, color, 1 - op * (1 - u), 2)
	end
end
-- túnel de luz: remolino pintado, aros que se abren y rayas que vienen de frente
local function tunel(t, cam, op, c1, c2, vel)
	fondo("gj_vacio", cam, 120, 1.75, op, c1, t * 26, 1.25)
	local al = 2 * math.tan(rad(S.cam.FieldOfView) / 2) * razon()
	for i = 0, 6 do -- remolinos redondos que nacen en el fondo y se vienen encima: nunca se ve el borde de un dibujo
		local u = (t * .8 * vel + i / 7) % 1 local k = .10 * exp(u * 3.3) local d = 112 - 8 * i local w = d * al * k * 1.15 local q = cam.Position + cam.LookVector * d + (cam.RightVector * sin(i * 2.1) + cam.UpVector * cos(i * 1.7)) * .03 * d
		F.cartel(if i % 3 == 0 then "radial" elseif i % 3 == 1 then "gj_morado" else "gj_azul", q, w, w, nil, if i % 3 == 0 then c2 else c1:Lerp(BL, .5), 1 - op * sin(pi * u) * (if i % 3 == 0 then .7 else .42), i * 60 + t * (if i % 2 == 0 then 70 else -55), 1.5)
	end
	for i = 1, 34 do
		local u = (t * vel * (1.1 + .9 * h(i, 41)) + h(i, 42)) % 1 local a, r = h(i, 43) * 6.283 + t * .8, 5 + 15 * h(i, 44) local z = mez(-95, 6, u * u) local l = 5 + 16 * u
		local p, q = (cam * CF(cos(a) * r, sin(a) * r, z)).Position, (cam * CF(cos(a) * r, sin(a) * r, z - l)).Position
		F.cinta(p, (q - p) * .33, q, (q - p) * .33, .22, .02, if i % 3 == 0 then BL elseif i % 3 == 1 then c1 else c2, 1 - op * min(1, u * 5) * .9, 2)
	end
end
local function burbujas(cam, t, n, op, sem, color)
	for i = 1, n do
		local u = (t * (.22 + .2 * h(i, sem)) + h(i, sem + 1)) % 1 local d = 4 + 13 * h(i, sem + 2) local r = (.12 + .34 * h(i, sem + 3)) * (1 + .1 * sin(t * 7 + i))
		local p = (cam * CF((h(i, sem + 4) - .5) * d * 1.8 + .3 * sin(t * 2 + i), mez(-.62, .62, u) * d, -d)).Position
		F.cartel("aro", p, r * 2.2, r * 2.0, nil, color, 1 - op * sin(pi * u), 0, 1.6) brillo(p + cam.RightVector * -r * .4 + cam.UpVector * r * .4, r * .55, BL, 1 - op * sin(pi * u), 2.2)
	end
end
local function estrellas(cam, t, n, op, sem) -- el vacío nunca está quieto
	for i = 1, n do local d = 45 + 30 * h(i, sem) local p = (cam * CF((h(i, sem + 1) - .5) * d * 2.1, (h(i, sem + 2) - .5) * d * 1.25, -d)).Position brillo(p, (.35 + 1.0 * h(i, sem + 3) ^ 3) * (.7 + .3 * sin(t * (2 + 3 * h(i, sem + 4)) + i)), if i % 3 == 0 then CIA elseif i % 3 == 1 then BL else VIO, 1 - op * (.5 + .5 * h(i, sem + 5)), 2.2) end
end
local function mandala(cam, d, k, t, op, color, vel) fondo("gj_mandala", cam, d, 1, 0) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) * k F.cartel("gj_mandala", cam.Position + cam.LookVector * d, a, a, nil, color, 1 - op, t * (vel or 30), 1.7) F.cartel("gj_mandala", cam.Position + cam.LookVector * (d - .5), a * .62, a * .62, nil, BL, 1 - op * .8, -t * (vel or 30) * 1.7, 1.9) end
-- la esfera del dominio: negra, con el borde encendido y grietas de lava que cambian todo el tiempo
local function esfera(c, r, t, cam, k, clara)
	F.malla("bola", CF(c), V(r, r, r) * 2, if clara then NE:Lerp(P(90, 70, 190), clara) else P(5, 3, 12), 0, NEON).CastShadow = false
	F.cartel("halo", c, r * 3.7, r * 3.7, nil, P(120, 70, 255), 1 - .85 * k, 0, 1.5) F.cartel("halo", c, r * 3.0, r * 3.0, nil, P(255, 54, 60), 1 - .9 * k, 0, 1.7)
	local v = (cam.Position - c) local d = v.Magnitude if d < r + 1.5 then return end v = v / d
	local der, arr = cam.RightVector, cam.UpVector local cc = floor(t * 15)
	for i = 1, 9 do
		local a, q = h(i + cc // 3, 51) * 6.283, h(i, 52 + cc // 3 % 5) ^ .5 * .82 local n = (der * cos(a) * q + arr * sin(a) * q + v * math.sqrt(max(.05, 1 - q * q))).Unit
		F.cartel("rayos", c + n * r * 1.03, r * (.55 + .5 * h(i, 53)), r * (.45 + .5 * h(i, 54)), nil, if i % 3 == 0 then P(255, 170, 90) else P(255, 60, 60), 1 - k * (.45 + .5 * h(i + cc, 55)), h(i + cc // 2, 56) * 360, 1.8)
	end
end
local function capa_(color, op, z) if op > .004 then F.pantalla("", z or 17, color, 1 - min(1, op)) end end
