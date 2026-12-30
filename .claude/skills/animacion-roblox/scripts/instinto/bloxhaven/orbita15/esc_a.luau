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
local HD = { gj_brasas = { 2, 1 }, gj_lava = { 2, 1 }, gj_cosmos = { 2, 1 }, gj_nublado = { 2, 1 }, gj_rama = { 2, 1 }, gj_hoyo = { 2, 2 } }
local PEDAZO = { 2, 2, 1020, 1020 }
-- el motor ordena los carteles por la distancia de su centro: los que van corridos del medio quedaban atrás. Se acercan sobre su propio rayo hasta la distancia de su capa (y se achican igual), así se ven iguales y el orden es el pedido
local function capa(cam, D, img, p, w, a, r, color, transp, rot, br) local v = p - cam.Position local s = D / v.Magnitude F.cartel(img, cam.Position + v * s, w * s, a * s, r, color, transp, rot, br) end
local function mosaico(img, cam, p, w, a, color, transp, rot, br, D)
	D = D or (p - cam.Position):Dot(cam.LookVector)
	local q = HD[img] local g = rad(rot or 0) local X, Y_ = cam.RightVector * cos(g) - cam.UpVector * sin(g), cam.UpVector * cos(g) + cam.RightVector * sin(g)
	for j = 0, q[2] - 1 do for i = 0, q[1] - 1 do capa(cam, D, img .. "_" .. (j * q[1] + i + 1), p + X * (((i + .5) / q[1] - .5) * w) - Y_ * (((j + .5) / q[2] - .5) * a), w / q[1] * 1.0006, a / q[2] * 1.0006, PEDAZO, color, transp, rot or 0, br or 1) end end
end
-- cuánto tiene que medir la placa para tapar el cuadro entero aunque gire o se corra: nunca se ve el mundo por los costados
local function cubre(k, rot, dx, dy)
	if k < 1 then return k end
	local ra = razon() local W_ = max(ra, 16 / 9) local g = rad(rot or 0) local c, s = abs(cos(g)), abs(sin(g))
	local x, y = ra * (.5 + abs(dx or 0)), .5 + abs(dy or 0)
	return max(k, 2.06 * (x * c + y * s) / W_, 2.06 * (x * s + y * c) / (W_ * 9 / 16))
end
local function fondo(img, cam, d, k, op, color, rot, br, dx, dy, r)
	local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local w = a * razon()
	local W_ = max(w, a * 16 / 9) if not r then k = cubre(k, rot, dx, dy) end
	local p = cam.Position + cam.LookVector * d + cam.RightVector * ((dx or 0) * w) + cam.UpVector * ((dy or 0) * a)
	if HD[img] and not r then mosaico(img, cam, p, W_ * k, W_ * k * 9 / 16, color or BL, 1 - op, rot, br, d) else capa(cam, d, img, p, W_ * k, W_ * k * 9 / 16, r, color or BL, 1 - op, rot or 0, br or 1) end
end
local LISO = { 8, 8, 24, 24 }
-- papel de un solo color: una placa de verdad (sin imagen: no hay nada que cargar y tapa de borde a borde)
local function liso(cam, d, color) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) F.malla("bloque", cam * CF(0, 0, -d), V(min(2000, a * max(razon(), 1) * 1.25), min(2000, a * 1.25), .2), color, 0, NEON) end
local sol, polvillo, nubes3, memoria, recuerdo, estrellas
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
-- [herramientas de color]
local function capa_(color, op, z) if op > .004 then F.pantalla("", z or 17, color, 1 - min(1, op)) end end
----------------------------------------------------------------- lo mismo, con cuerpo: nada de esto es un dibujo que mira a la cámara
local Q, ARR, LISA = {}, V(0, 1, 0), Enum.Material.SmoothPlastic
local Vo = require(script.Parent.Parent:WaitForChild("Volumen"))
function Q.cam(o, m, fov, rol) -- cámara propia de los recuerdos que no tienen a nadie en cuadro
	local z = S.cam.ViewportSize local ra = z.X / max(z.Y, 1) if ra < 1.5 then fov = math.deg(2 * math.atan(math.tan(rad(fov / 2)) * 1.6 / max(ra, .6))) end
	local c = CFrame.lookAt(o, m) * A(0, 0, rad(rol or 0)) S.cam.FieldOfView = clamp(fov, 5, 100) S.cam.CFrame = c S.cam.Focus = CF(m) return c
end
-- sol: disco encendido, resplandor y lanzas de luz que respiran, cada una a su tiempo
-- cielo pintado bien al fondo; devuelve dónde quedó su sol, para que las luces y el reflejo salgan de ahí
function Q.cielo(cam, d, k, op, color, br, dx, dy, rot)
	k = cubre(k, rot, dx, dy) fondo("gj_nube", cam, d, k, op, color, rot or 0, br, dx, dy) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local W_ = max(a * razon(), a * 16 / 9)
	Q.pint = true Q.sp = cam.Position + cam.LookVector * d + cam.RightVector * ((dx or 0) * a * razon()) + cam.UpVector * ((dy or 0) * a + .068 * W_ * k * 9 / 16) return Q.sp
end
sol = function(pos, w, t, color, k)
	if k < .02 then return end
	local v = (pos - S.cam.CFrame.Position).Unit local x = v:Cross(ARR) x = if x.Magnitude < .05 then V(1, 0, 0) else x.Unit local y = x:Cross(v)
	if Q.pint then F.cartel("halo", pos, w * 5, w * 5, nil, color, 1 - .45 * k, 0, 1.4) else F.esf(pos, w * .75, P(255, 250, 234), 1 - k) F.cartel("halo", pos, w * 7.5, w * 7.5, nil, color, 1 - .8 * k, 0, 1.7) F.cartel("halo", pos, w * 3.2, w * 3.2, nil, BL, 1 - .7 * k, 0, 2) end
	for i = 1, 13 do local a = i * 2.399 + .06 * t local d = x * cos(a) + y * sin(a) local l = w * (2.2 + 3.6 * h(i, 501)) * (.8 + .2 * sin(t * (.9 + h(i, 502)) + i * 2)) F.tramo(pos + d * w * .6, d * l * .3, pos + d * (w * .6 + l), d * l * .3, w * .08, w * (.35 + .6 * h(i, 503)), color, 1 - (.22 + .16 * h(i, 504)) * k, 1.7, 2) end
end
-- motas de luz: bolitas encendidas que viven en el mundo (la cámara les pasa por al lado)
polvillo = function(cam, t, n, color, op, sem, sube)
	local L, c = 30, cam.Position + cam.LookVector * 13
	for i = 1, n do
		local p = V(h(i, sem) * L + sin(t * .5 + i) * .8, h(i, sem + 1) * L + t * (sube or 3) * (.12 + .10 * h(i, sem + 2)), h(i, sem + 3) * L + cos(t * .4 + i * 2) * .8) - c + V(1, 1, 1) * L / 2
		p = V(p.X % L, p.Y % L, p.Z % L) - V(1, 1, 1) * L / 2 + c local d = (p - cam.Position).Magnitude local b = min(1, max(0, d - 2.5) * .4) * (1 - ss(17, 24, d))
		F.mota(p, (.045 + .075 * h(i, sem + 5)) * op * b * (.65 + .35 * sin(t * (3 + 3 * h(i, sem + 4)) + i * 2)), if i % 4 == 0 then BL else color)
	end
end
nubes3 = function(cam, t, n, d0, d1, w, color, op, sem, vel) F.emite("n3" .. sem, "nubecita", cam * CF(0, 0, -(d0 + d1) / 2), V((d0 + d1) * 1.3, d1 * .8, max(2, d1 - d0)), max(2, n * .6), color, w / 7, op * 1.5) end
-- banco de nubes: grandes, con luz y sombra del lugar
function Q.banco(clave, p, tam, n, color, esc, op) F.emite("banco" .. clave, "nube", CF(p), tam, n, color, esc, op) end
-- MAR DE LUZ: un espejo de verdad, con el camino de brillos que deja el sol, ondas que se abren y nubes parado en el horizonte
function Q.mar(t, y, sp, tono, clave)
	local c = (S.raiz * CF(0, y, 0)).Position tono = tono or P(88, 58, 56)
	F.pieza("mar", "bloque", CF(c - V(0, 1, 0)), V(1400, 2, 1400), tono, 0, LISA, .10)
	local dd = ((sp - c) * V(1, 0, 1)).Unit F.plano("gj_nube", CFrame.lookAt(c + dd * 330 + V(0, .015, 0), c + dd * 600 + V(0, .015, 0)) * A(rad(-90), 0, 0), 1200, 740, TODO, if clave == "x" then P(116, 92, 190) else P(255, 214, 190), .42, 1) -- el cielo, reflejado en el agua
	local d = ((sp - c) * V(1, 0, 1)).Unit local x = d:Cross(ARR)
	for i = 1, 84 do -- cada brillo se prende y se apaga en su lugar
		local r = t * (.9 + .8 * h(i, 511)) + h(i, 512) local j = i + floor(r) * 29 % 883 local u = r % 1 local z = -14 + 130 * h(j, 513) ^ 1.6 local a = (h(j, 514) - .5) * (4 + z * .22) local k = sin(pi * u)
		F.malla("bloque", CFrame.lookAt(c + d * z + x * a + V(0, .03, 0), c + d * (z + 1) + x * a + V(0, .03, 0)), V((.5 + 1.8 * h(j, 515)) * (1 + max(z, 0) * .03) * k, .02, (.05 + .06 * h(j, 516)) * (1 + max(z, 0) * .02)), if clave == "x" then P(206, 196, 255) elseif i % 3 == 0 then P(255, 250, 226) else P(255, 206, 128), 1 - .9 * k, NEON)
	end
	for i = 1, 5 do local r = t * .34 + i / 5 + h(i, 517) local j = i + floor(r) * 7 % 97 local u = r % 1 local p = c + V((h(j, 518) - .5) * 30, .04, (h(j, 519) - .5) * 30) F.aro3(CF(p), .3 + 7 * u, .16, P(255, 240, 204), .25 + .75 * u, 1.8) end
	for i = -1, 1 do Q.banco((clave or "m") .. i, c + d * 210 + x * i * 130 + V(0, 14, 0), V(120, 14, 60), 2.2, if clave == "x" then P(104, 86, 170) else P(226, 158, 124), 3.4) end
	F.cartel("halo", c + d * 260 + V(0, 14, 0), 330, 90, nil, if clave == "x" then VIO else P(255, 190, 120), .72, 0, 1.1)
end
memoria = function(cam, t, y, k, color, cielo) -- cielo pintado bien al fondo, y adelante todo lo demás con cuerpo
	local sp = Q.cielo(cam, 520, 1.25, 1, cielo or BL, 1.0, 0, .12) Q.mar(t, y, sp, color, if color then "x" else "m") polvillo(cam, t, 26, if color then VIO else P(255, 214, 140), .9 * k, 610, 4)
end
recuerdo = function(t, a, b) flash(18, 1 - ss(a, a + .30, t), P(255, 246, 224)) flash(18, .85 * ss(b - .16, b, t), P(255, 246, 224)) end -- entra y sale sobreexpuesto: así se lee que es un recuerdo
-- tajo con cuerpo: media luna que barre en su plano, filo blanco y dos estelas
function Q.tajo3(u, cf, r, a0, giro, color, g)
	if u <= 0 or u >= 1 then return end local k = (1 - u) ^ .8 local a = a0 + giro * fuera(u * 1.4) local f = .52 + .3 * u
	F.aro3(cf, r * (1 + .12 * u), g * 1.5 * k, color:Lerp(P(16, 10, 60), .6), .25 + .75 * u, 0, f, a, true) F.aro3(cf, r * (1 + .12 * u), g * k, color, .05 + u, 2.2, f, a) F.aro3(cf, r * (1.03 + .12 * u), g * .34 * k, BL, u * u, 3, f + .06, a + .12, true) F.aro3(cf * CF(0, g * .5, 0), r * .86, g * .3 * k, color, .3 + .7 * u, 2, f + .1, a - .3)
end
-- onda que se abre en el aire en los tres planos
function Q.estampida(p, u, r, c1, c2) if u <= 0 or u >= 1 then return end local e = fuera(u) F.burbuja3(p, r * .9 * e, c2, (1 - u) * .9) for i = 0, 3 do local v = u - i * .07 if v > 0 then F.aro3(CF(p) * A(i * 1.15, 0, i * .8 + .15), r * fuera(v) * (1 - .1 * i), (1.1 - .2 * i) * (1 - u) * r * .05 + .05, if i % 2 == 0 then BL else c1, .05 + .95 * u, 2.4) end end end
-- hoja: dos caras que se doblan en la nervadura, luz que la atraviesa y gotas de rocío
function Q.hoja(cf, l, w, tono, gota, t, i)
	local g = cf * A(.05 * sin(t * 1.7 + i), .05 * sin(t * 1.3 + i * 2), 0)
	F.malla("aguja", g * CF(0, l * .5, 0), V(w, l, .05), tono, 0, LISA) F.malla("aguja", g * CF(0, l * .47, .02), V(w * .72, l * .86, .05), tono:Lerp(P(186, 214, 92), .45), .35, LISA) F.malla("bloque", g * CF(0, l * .44, .045), V(.022, l * .84, .02), P(170, 200, 112), 0, LISA)
	for s = -1, 1, 2 do for q = 1, 3 do F.malla("bloque", g * CF(s * w * .12, l * (.18 + .16 * q), .045) * A(0, 0, -s * .9) * CF(0, w * .1, 0), V(.014, w * .26, .015), P(150, 186, 96), .25, LISA) end end
	if gota then local p = (g * CF(w * .08, l * .97, .06)).Position F.malla("bola", CF(p - V(0, gota * .6, 0)), V(gota, gota, gota) * 2, P(236, 255, 246), .15, LISA) F.mota(p + V(-gota * .3, -gota * .2, 0) + (S.cam.CFrame.Position - p).Unit * gota * .9, gota * .26, BL) end
end
function Q.pastito(c, t, n, r, sem, alto)
	for i = 1, n do local a, z = h(i, sem) * 6.283, r * h(i, sem + 1) ^ .6 local p = c + V(cos(a) * z, 0, sin(a) * z) local l = alto * (.5 + .7 * h(i, sem + 2)) F.malla("aguja", CF(p) * A(.18 * sin(t * 1.6 + p.X * .5) + .25 * (h(i, sem + 3) - .5), a, .16 * sin(t * 1.3 + p.Z * .5)) * CF(0, l * .5, 0), V(.17, l, .05), P(74, 132, 52):Lerp(P(168, 200, 84), h(i, sem + 4)), 0, LISA) end
end
function Q.flor(p, s, tono, t, i)
	local g = CF(p) * A(.10 * sin(t * 1.4 + i), i * 1.3, .10 * sin(t * 1.1 + i * 2)) F.malla("bloque", g * CF(0, s * 1.1, 0), V(.07, s * 2.2, .07), P(82, 132, 60), 0, LISA)
	local c = g * CF(0, s * 2.2, 0) * A(.35 * sin(i * 3), 0, .3) for q = 1, 8 do local a = q / 8 * 6.283 F.malla("aguja", c * A(0, a, 0) * A(0, 0, -1.20 - .06 * (q % 2)) * CF(0, s * .52, 0), V(s * .10, s * 1.05, s * .5), if q % 2 == 0 then tono else tono:Lerp(BL, .22), 0, LISA) end
	F.malla("bola", c * CF(0, .05 * s, 0), V(1, 1, 1) * s * .36, P(255, 206, 84), 0, NEON)
end
-- mariposa de verdad: cuerpo, antenas y cuatro alas que baten sobre su bisagra
function Q.mari(p, dir, t, s)
	local g = CFrame.lookAt(p, p + dir, ARR) * A(rad(28), 0, 0) local al = -.15 + 1.15 * abs(sin(t * 8.5 + .8 * sin(t * 2))) ^ .8
	F.malla("bloque", g, V(.10, .10, .72) * s, P(26, 24, 40), 0, LISA) F.malla("bola", g * CF(0, .02 * s, -.40 * s), V(.16, .16, .16) * s, P(26, 24, 40), 0, LISA)
	for e = -1, 1, 2 do
		F.tramo((g * CF(e * .03 * s, 0, -.45 * s)).Position, g.LookVector * .15 * s, (g * CF(e * .28 * s, .22 * s, -.82 * s)).Position, V(e * .1 * s, .05, 0), .02 * s, .035 * s, P(30, 26, 46), 0, 0, 0, true)
		F.plano("gj_mari", g * A(0, 0, e * al) * CF(e * .62 * s, 0, .05 * s) * A(rad(-90), 0, 0), 1.24 * s, 2.3 * s, if e < 0 then { 0, 0, 512, 1024 } else { 512, 0, 512, 1024 }, BL, 0, 1.35)
	end
	F.fogonazo(p, P(90, 190, 255), 1.6, 9)
	for i = 1, 14 do local u = (t * .9 + i / 14) % 1 F.mota(p - dir * (.4 + 4.5 * u) * s + V(sin(i * 5 + t) * .5 * u, -.9 * u * u + .2 * sin(i * 3), cos(i * 7) * .5 * u) * s, .05 * s * (1 - u), if i % 2 == 0 then P(120, 226, 255) else BL) end
end
-- AGUJERO DEL VACÍO: esfera negra, anillo de fotones y un disco de luz que gira en capas. Tiene profundidad: la cámara se corre y se ve de otro lado
function Q.hoyo(c, R, t, cam, incl)
	local v = (cam.Position - c).Unit local de = Vo.hacia(c, v) local g = CF(c) * (cam - cam.Position) * A(rad(incl or -76), 0, rad(8))
	F.malla("bola", CF(c), V(R, R, R) * 2, P(2, 2, 6), 0, NEON) F.cartel("halo", c - v * R, R * 5.4, R * 5.0, nil, P(74, 104, 226), .45, 0, 1.2)
	F.aro3(de, R * 1.05, R * .16, P(255, 238, 208), 0, 2.4) F.aro3(de, R * 1.10, R * .34, P(150, 176, 255), .25, 1.8) F.aro3(de, R * 1.24, R * .10, P(120, 150, 255), .5, 1.6, .3, t * .5)
	for i = 1, 15 do local r = R * (1.45 + .11 * i) local s = 2.6 / (1 + i * .16) F.aro3(g * CF(0, R * .05 * sin(i * 2.3), 0), r, R * (.15 + .05 * h(i, 521)), if i < 4 then P(255, 244, 226) elseif i % 3 == 0 then P(255, 214, 160) elseif i % 3 == 1 then P(176, 196, 255) else P(96, 124, 236), .22 + .035 * i, 2, .10 + .5 * h(i, 522), t * s + i * 2.1) end
end
-- cielo del vacío: estrellas que son puntos de luz a distintas distancias
estrellas = function(cam, t, n, op, sem) for i = 1, n do local d = 45 + 60 * h(i, sem) local p = (cam * CF((h(i, sem + 1) - .5) * d * 2.1, (h(i, sem + 2) - .5) * d * 1.25, -d)).Position F.mota(p, (.06 + .20 * h(i, sem + 3) ^ 3) * op * (.7 + .3 * sin(t * (2 + 3 * h(i, sem + 4)) + i)), if i % 3 == 0 then CIA elseif i % 3 == 1 then BL else VIO) end end
