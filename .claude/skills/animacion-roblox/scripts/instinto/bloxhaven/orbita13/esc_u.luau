----------------------------------------------------------------- 2 · LA ULTI (52,4 s): expansión de dominio, «Vacío Infinito». Sin diálogo; le pega en la cabeza, todo negro, y el otro muere
-- todo se ubica en la pantalla: x, y van de -.5 a .5 (derecha y arriba) y los tamaños son partes del alto o del ancho del cuadro
local function pp(cam, d, x, y) local a = 2 * d * math.tan(rad(S.cam.FieldOfView) / 2) local w = a * razon() return cam.Position + cam.LookVector * d + cam.RightVector * (x * w) + cam.UpVector * (y * a), a, w end
local function marco(cam, d, cx, cy, hw, hh, color) -- todo de un color menos un rectángulo
	local function losa(x0, x1, y0, y1) if x1 - x0 > .002 and y1 - y0 > .002 then local p, a, w = pp(cam, d, (x0 + x1) / 2, (y0 + y1) / 2) capa(cam, d, "gj_comido", p, (x1 - x0) * w, (y1 - y0) * a, LISO, color, 0, 0, 1) end end
	losa(-1.2, cx - hw, -1.2, 1.2) losa(cx + hw, 1.2, -1.2, 1.2) losa(cx - hw - .01, cx + hw + .01, cy + hh, 1.2) losa(cx - hw - .01, cx + hw + .01, -1.2, cy - hh)
end
-- rayas que salen de un punto y se vienen encima: una fija y cuatro que crecen, desfasadas
local function rayas(img, cam, d, x, y, t, op, vel, k0, k1, color)
	local p, _, w = pp(cam, d, x, y) k0, k1 = k0 or 1.45, k1 or 3.5
	F.cartel(img, p, w * mez(k0, k1, .42), w * mez(k0, k1, .42), nil, color, 1 - .62 * op, 13, 1.3)
	for i = 0, 3 do local u = (t * vel + i / 4) % 1 local k = w * mez(k0, k1, u ^ 1.5) F.cartel(img, p - cam.LookVector * (.3 + i * .2), k, k, nil, color, 1 - op * .6 * sin(pi * u) ^ 1.6, i * 77 + floor(t * vel + i / 4) * 41, 1.8) end
end
-- rayas acostadas que pasan volando
local function hilos(img, cam, d, t, op, vel, k, color, rot)
	for j = 0, 1 do for i = 0, 1 do local K = k * (1 + .4 * j) local x = ((t * vel * (1 + .55 * j) + i / 2) % 1 - .5) * 2 * K local p, a, w = pp(cam, d - j * 2, x * cos(rad(rot or 0)), -x * sin(rad(rot or 0)) * razon() + .06 * j) F.cartel(img, p, w * K * 1.02, a * (1.35 + .7 * j), nil, color, 1 - op * (1 - .35 * j), rot or 0, 1.25) end end
end
local function vienen(cam, d, x, y, t, n, sem, op, c1, c2, vel) -- líneas de luz finas y nítidas que salen del mismo punto, por detrás de los cuerpos
	d *= .6 local o, a, w = pp(cam, d, x, y) vel = vel or 1
	for i = 1, n do
		local f = t * vel * (1.1 + 1.0 * h(i, sem)) + h(i, sem + 1) local u = f % 1 local j = i + floor(f) * 31 % 907 local g = (i + .8 * h(j, sem + 2)) / n * 6.283 local dir = cam.RightVector * cos(g) + cam.UpVector * sin(g)
		local r0 = w * (.05 + 1.15 * u ^ 2.2) local l = w * (.06 + .55 * u) local e = a * (.003 + .009 * h(j, sem + 3) ^ 2) * (.35 + 1.2 * u)
		local q, m, cl, tr = o + dir * (r0 + l / 2), -math.deg(g), if j % 5 < 2 then BL elseif j % 2 == 0 then c1 else c2, 1 - op * min(1, u * 6) * (.6 + .4 * h(j, sem + 4))
		capa(cam, d, "halo", q, l * 1.5, e * 4.5, nil, cl, tr, m, 2.2) if j % 3 == 0 then capa(cam, d * .97, "halo", q, l * 1.1, e * 1.8, nil, BL, tr, m, 2.6) end
	end
end
local function pasan(cam, d, t, n, sem, op, c1, c2, rot, vel) -- lo mismo, acostadas
	d *= .6 local _, a, w = pp(cam, d, 0, 0) local g = rad(-(rot or 0)) local X, Y_ = cam.RightVector * cos(g) + cam.UpVector * sin(g), cam.UpVector * cos(g) - cam.RightVector * sin(g) local o = cam.Position + cam.LookVector * d
	for i = 1, n do
		local f = t * vel * (1.4 + 1.3 * h(i, sem)) + h(i, sem + 1) local j = i + floor(f) * 31 % 907 local l = w * (.25 + .6 * h(j, sem + 2)) local p = o + X * (((f % 1) * 2.6 - 1.3) * w) + Y_ * (((i + h(j, sem + 3)) / n - .5) * a * 1.25) local e = a * (.003 + .010 * h(j, sem + 4) ^ 2)
		capa(cam, d, "halo", p, l * 1.5, e * 4.5, nil, if j % 5 < 2 then BL elseif j % 2 == 0 then c1 else c2, 1 - op * (.6 + .4 * h(j, sem + 5)), rot or 0, 2.2)
	end
end
local function estrellado(cam, c, t, w, op) -- el golpe en luz: halo, destello y rayas que se abren desde el puño, por detrás de los cuerpos
	local z = (c - cam.Position):Dot(cam.LookVector) local _, a = pp(cam, z, 0, 0) local v = c - cam.Position local x, y = v:Dot(cam.RightVector) / (a * razon()), v:Dot(cam.UpVector) / a local q, b, an = pp(cam, 80, x, y) local g = fuera((w + .06) / .16)
	capa(cam, 80, "halo", q, b * 1.5 * g, b * 1.5 * g, nil, VIO, 1 - .75 * op, 0, 1.4) capa(cam, 70, "halo", q, b * .7 * g, b * .7 * g, nil, P(236, 230, 255), 1 - op, 0, 2)
	for i = 1, 44 do
		local k = i + floor(t * 12) * 57 local r = (i + .8 * h(k, 131)) / 44 * 6.283 local d = cam.RightVector * cos(r) + cam.UpVector * sin(r) local l = b * (.25 + .85 * h(k, 132) ^ 1.6) * g local e = b * (.004 + .016 * h(k, 133) ^ 2)
		capa(cam, 64, "halo", q + d * (b * .10 + l * .5), l * 1.4, e * 4, nil, if i % 3 == 0 then P(24, 14, 60) elseif i % 3 == 1 then P(120, 86, 255) else P(76, 150, 255), 1 - op, -math.deg(r), 1.3)
	end
end
local function trozo(cam, d, x, y, a_, k, op, rot) local p, a = pp(cam, d, x, y) F.cartel("gj_astilla", p, a_ * a, a_ * a, { k % 2 * 512, k // 2 * 512, 512, 512 }, BL, 1 - op, rot or 0, 1.7) end
-- el vacío: negro azulado, la niebla que cruza y el agujero con su anillo de luz. alto: tamaño del dibujo (el anillo mide 0,7 de eso)
local function vac(cam, t, x, y, alto, dx, dy, kn)
	liso(cam, 210, P(3, 4, 12)) fondo("gj_cosmos", cam, 184, kn or 1.25, 1, nil, 0, 1.1, (dx or .12) + .01 * sin(t * .4), dy or 0) fondo("gj_cosmos", cam, 160, (kn or 1.25) * 1.35, .35, P(150, 190, 255), 0, 1.1, (dx or .12) - .05 + .02 * sin(t * .3), (dy or 0) + .05)
	local p, a = pp(cam, 120, x, y) a = a * alto
	capa(cam, 138, "halo", p, a * 1.9, a * 1.7, nil, P(74, 104, 226), .52, 0, 1.2) mosaico("gj_hoyo", cam, p, a, a, BL, 0, 1.6 * sin(t * .5), 1.2)
	capa(cam, 108, "arcos", p, a * .78, a * .78, { floor(t * 8) % 2 * 512, floor(t * 4) % 2 * 512, 512, 512 }, P(200, 216, 255), .86, -t * 14, 1.2) capa(cam, 104, "halo", p, a * .62, a * .16, nil, P(255, 220, 160), .86, 0, 1.4)
end
local function manchas(img, cam, d, k, dx, dy, op, rot, color) fondo(img, cam, d, k, op or 1, color or BL, rot or 0, if color then 1.02 else 1.3, dx, dy) end
local function nublado(cam, t, k, dx, dy, km, mx, my, rot) -- las tomas de cerca: nube azul y espuma blanca, casi quietas
	fondo("gj_nublado", cam, 120, k, 1, nil, rot or 0, 1.1, dx + .006 * t % .2, dy) manchas("gj_manchaD", cam, 95, km + .012 * (t % 4), mx, my, 1, rot)
end
-- la esfera del dominio vista de afuera: negra, y se va llenando de nácar. e: 0 negra · 1 perla
local function perla(c, R, t, cam, e, luz_, refleja)
	local v = cam.Position - c local d = v.Magnitude if d < R * 1.15 then return end v = v / d
	F.malla("bola", CF(c), V(R, R, R) * 1.95, P(5, 5, 14):Lerp(P(214, 224, 246), ss(.55, 1, e)), 0, NEON).CastShadow = false
	local k = 2.06 * (d - R) * R / math.sqrt(d * d - R * R) local q = c + v * R local i = clamp(floor(e * 3), 0, 2) local f = e * 3 - i
	F.cartel("halo", c - v * R, R * (3.1 + 2.4 * luz_), R * (3.1 + 2.4 * luz_), nil, P(130, 178, 255), 1 - .35 - .6 * luz_, 0, 1.4)
	F.cartel("gj_perla", q, k, k, { i % 2 * 512, i // 2 * 512, 512, 512 }, BL, 0, 4 * sin(t), 1 + .5 * luz_) F.cartel("gj_perla", q + v * .05, k, k, { (i + 1) % 2 * 512, (i + 1) // 2 * 512, 512, 512 }, BL, 1 - f, 4 * sin(t), 1 + .5 * luz_)
	if luz_ > .01 then F.cartel("halo", q + v * .1, k * 1.25, k * 1.25, nil, P(214, 232, 255), 1 - .8 * luz_, 0, 2) end
	if refleja then -- en el piso, donde de verdad se vería el reflejo
		local g = S.raiz.Y + .14 local m = V(c.X, 2 * g - c.Y, c.Z) local e_ = cam.Position local s = (e_.Y - g) / (e_.Y - m.Y) if s > .1 and s < 1 then local z = e_ + (m - e_) * s local D_ = (m - e_) * V(1, 0, 1) local l = 2 * R * s
			F.plano("gj_perla", CFrame.lookAt(z, z + D_) * A(rad(-90), 0, 0), l, l / max(.3, abs((m - e_).Unit.Y)), { (if e > .5 then 1 else 0) * 512, (if e > .5 then 1 else 0) * 512, 512, 512 }, P(120, 170, 255), .60 - .2 * luz_, 1.1) F.piso("halo", CF(z.X, g - .02, z.Z), R * 3.4, P(70, 130, 255), .55 - .4 * luz_) end
	end
end
local ROTO = 47.66
local function estalla(t, c, R, cam) -- la perla se deshace en luz y cae como nieve
	local v = t - ROTO if v < 0 then return end
	if v < .9 then brillo(c, R * 7 * exp(-v * 4), P(214, 232, 255), min(1, .02 + v), 2.8) for i = 0, 2 do local w = v - i * .08 if w > 0 then local q = R * 2 + 34 * fuera(w / .7) F.cartel("aro", c, q, q, nil, if i == 1 then P(120, 170, 255) else BL, min(1, .1 + 1.3 * w), i * 30, 2) end end onda(V(c.X, S.raiz.Y, c.Z), R + 26 * fuera(v / .8), 4, P(190, 214, 255), .1 + v) end
	if v < 4.8 then for i = 1, 130 do
		local a = V(h(i, 11) - .5, h(i, 12) - .34, h(i, 13) - .5).Unit local p = c + a * (R * (.5 + .5 * h(i, 14)) + (2 + 8 * h(i, 15)) * fuera(v / 1.3)) + V(.5 * sin(t * 1.3 + i), -(.35 + .9 * h(i, 16)) * v * v * .55, .4 * sin(t + i * 2))
		if p.Y > S.raiz.Y + .1 then brillo(p, .20 + .55 * h(i, 17) ^ 2, if i % 3 == 0 then P(150, 214, 255) else BL, 1 - (.45 + .55 * sin(t * (5 + 6 * h(i, 18)) + i)) * (1 - ss(2.6, 4.8, v)), 2.7) end
	end end
end
local function ve(L, t) for _, q in L do if t >= q[1] and t < q[2] then return true end end return false end
local VP, VE = { { 0, 7.88 }, { 9.28, 11.12 }, { 33.80, 46.30 }, { ROTO, 999 } }, { { 7.88, 9.28 }, { 12.36, 15.89 }, { 16.64, 17.64 }, { 18.39, 19.14 }, { 20.02, 46.30 }, { ROTO, 999 } }
local CENTRO, RADIO = V(0, 5.0, -5.5), 4.7
function M.ulti(t)
	F.ini() gasto = 0
	local cam = encuadre("ulti", t, .003 + sacude(t, 10.47, .22, .5) + sacude(t, 25.77, .12, .22) + sacude(t, 34.37, .10, .25) + sacude(t, 44.47, 1.3, .42) + sacude(t, ROTO, .5, .5) + sacude(t, 49.59, .16, .25) + sacude(t, 50.04, .4, .35))
	S.viento = V(.4, .3, .2)
	local o, r = S.act.P, S.act.E local vo, vr = ve(VP, t), ve(VE, t)
	pon("ulti", "P", t, vo) pon("ulti", "E", t, vr)
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local pos = vo and o.cf[1] and o.cf[1].Position or W(0, 3, 0) local riv = vr and r.cf[1] and r.cf[1].Position or W(0, 3, -11)
	local cab, car = vo and o.cf[2] or CF(pos + V(0, 1.6, 0)), vr and r.cf[2] or CF(riv + V(0, 1.6, 0))
	local amb, mas, tin, sat, sil, bo, br, con = "hondo", 0, BL, nil, nil, nil, nil, true
	local AZ = P(230, 237, 252)
	if t < 5.92 then -- 1 a 3 · de costado se tira del cuello, la cámara le baja por la cara hasta los ojos y se abre: la seña
		amb = "sena" sat = -.16 tin = P(255, 236, 226) luz(1, pos + V(3, 2.4, -4.5), P(255, 188, 126), 17, 3) luz(2, pos + V(-3, -1, -2.5), P(255, 84, 62), 14, 2)
		local q = if t < .75 then .10 else -.04 fondo("gj_brasas", cam, 75, if t < .75 then 1.5 elseif t < 3.17 then 1.7 - .1 * (t - .75) else 1.28 + .012 * t, 1, P(206, 172, 200), 0, 1.0, q + .006 * t, .02) nubes3(cam, t, 7, 24, 58, 17, P(120, 44, 52), .34, 910, 1.4)
		polvillo(cam, t, 26, P(255, 150, 84), .85, 900, 7) if t > 3.17 then br = nil bo = { P(255, 196, 150), 0, .022 } end
		if t > .75 and t < 5.92 then local k = ss(1.5, 2.1, t) for i = -1, 1, 2 do local e = cab * V(.15 * i, .23, -.64) brillo(e, .13 * k + .02 * sin(t * 9), CIA, .45, 2.2) F.cartel("estallido", e, (.22 + .5 * exp(-abs(t - 2.1) * 5)) * k + .01, .03, { 512, 512, 512, 512 }, P(190, 246, 255), .35, 0, 2.6) end end
		
	elseif t < 7.88 then -- 4 · desde el cielo: la lava, y él chiquito que se enciende
		local u = t - 5.92 amb = "sena" tin = P(255, 240, 216) luz(1, pos + V(2, 4, -3), P(255, 170, 80), 18, 3.2) luz(2, pos + V(-3, 1, 3), P(255, 214, 130), 14, 2)
		fondo("gj_lava", cam, 130, 1.10 + .03 * u, 1, nil, 0, 1.12 + .10 * sin(t * 5)) fondo("gj_lava", cam, 126, 1.16 + .10 * u, .32, P(255, 200, 130), 0, 1.5, .01, .015 * u) polvillo(cam, t, 34, P(255, 190, 90), .9, 920, 9)
		local p1, a = pp(cam, (pos - cam.Position).Magnitude + 5, 0, 0) local p = pos + (pos - cam.Position).Unit * 5 local v = t - 6.36
		if v > 0 then local q = a * min(4.5, .11 * exp(v * 2.75)) * (1 + .04 * sin(t * 60)) F.cartel("halo", p, q * 2.6, q * 2.2, nil, P(255, 214, 120), .15, 0, 1.8) brillo(p, q * 1.9, P(255, 248, 216), 0, 2.8) F.cartel("halo", p - cam.LookVector, q * 1.3, q * 1.2, nil, P(255, 255, 240), 0, 0, 2.4) for i = 1, 14 do local g = h(i, 61) * 6.283 local z = (t * 1.7 + h(i, 62)) % 1 local d = (cam.RightVector * cos(g) + cam.UpVector * sin(g)) F.cinta(p + d * q * .5, d, p + d * q * (.6 + 1.1 * z), d, q * .035 * (1 - z), .01, P(255, 244, 200), .2 + .8 * z, 2.2) end end
		flash(18, ss(7.12, 7.66, t), P(255, 253, 244))
	elseif t < 9.28 then -- 5 · el blanco se come el mundo alrededor del rival
		local u = t - 7.88 local k = clamp(u / 1.22, 0, 1) amb = "claro" mas = .03 + .05 * k sat = -.05 - .45 * k tin = P(255, 247, 232):Lerp(P(248, 250, 244), k) local bla = P(255, 253, 246)
		fondo("gj_lava", cam, 90, 1.25, 1, P(255, 236, 190), 0, 1.15, .05 + .03 * u, .03) nubes3(cam, t, 5, 40, 80, 20, P(255, 206, 130), .3, 930, 2)
		if k < .985 then local s = mez(1.86, .20, k) * (1 + .012 * sin(t * 40)) local cx, cy = mez(.07, .43, k), mez(.12, .42, k) local p, a, w = pp(cam, 66, cx, cy) capa(cam, 66, "gj_comido", p, w * s * 1.02, a * s * 1.35 * 1.02, nil, bla, 0, 0, 1) marco(cam, 66, cx, cy, s * .494, s * .494 * 1.35, bla) else liso(cam, 66, bla) end
		for i = 1, 22 do local z = (t * (1.1 + h(i, 71)) + h(i, 72)) % 1 local x, y = mez(-.5, mez(.0, .4, k), z) + .2 * (h(i, 73) - .5), (h(i, 74) - .5) * 1.1 local p, a = pp(cam, 60, x, y) brillo(p, a * (.02 + .05 * h(i, 75)), BL, 1 - sin(pi * z), 2.4) end
		br = { P(255, 252, 240), 0, .05 } flash(18, 1 - ss(0, .14, u), P(255, 253, 244))
	elseif t < 10.47 then -- 6 · sobre blanco, con la seña
		amb = "claro" sat = -.10 tin = P(249, 236, 251) liso(cam, 80, P(253, 248, 253)) luz(1, pos + V(-3, 3, -4), P(210, 160, 255), 14, 1) bo = nil
	elseif t < 11.12 then -- 7 · el dominio rompe el blanco desde atrás de él
		local u = t - 10.47 amb = "claro" tin = P(238, 226, 255) local s = .50 + 4.4 * u local cx, cy = -.01, .13 - .12 * u liso(cam, 100, P(253, 248, 253))
		local p, _, w = pp(cam, 92, cx, cy) F.cartel("gj_rasga", p, w * s, w * s * .92, nil, BL, 0, floor(t * 15) % 2 * 3, 1) F.cartel("gj_rasga", p, w * s * .86, w * s * .8, nil, BL, 0, 130, 1) if u > .5 then capa_(NE, 0, 3) F.cartel("gj_comido", p + cam.LookVector * .5, w * 3, w * 3, LISO, P(8, 3, 16), 1 - ss(.5, .62, u), 0, 1) end
		F.cartel("halo", p - cam.LookVector, w * s * .5, w * s * .5, nil, P(96, 44, 190), .45, 0, 1.4) rayas("gj_rayasV", cam, 86, cx, cy, t, min(1, u * 9), 2.6, .10 + s * .14, s * .66) vienen(cam, 85, cx, cy, t, 54, 850, ss(.12, .4, u), VIO, MAG, 1.6)
		trozo(cam, 84, cx + .06 * s * .5, cy + .22 * s * .5, .26 * s * .55, 0, 1, -24) trozo(cam, 84, cx + .24 * s * .5, cy + .10 * s * .5, .22 * s * .5, 1, .9, 10) trozo(cam, 84, cx - .22 * s * .5, cy - .06 * s * .5, .24 * s * .5, 3, .9, 0)
		bo = { P(196, 150, 255), 0, .045 } luz(1, pos + V(0, 3, 3), P(170, 90, 255), 14, 2.4) if u < .05 then flash(18, .7, BL) end flash(6, ss(.52, .65, u) * .5, P(150, 80, 255))
	elseif t < 14.31 then -- 8 · latigazo por las rayas hasta el rival
		amb = "hondo" tin = P(246, 232, 255) liso(cam, 120, P(9, 3, 20)) local k = ss(12.55, 12.85, t)
		if k < 1 then local rot = -9 * (1 - ss(11.12, 12.3, t)) hilos("gj_hilosV", cam, 100, t, 1 - k, 2.7, 1.9, nil, rot) hilos("gj_hilosM", cam, 95, t + .3, .55 * (1 - k), 3.9, 2.6, nil, rot) pasan(cam, 93, t, 46, 840, 1 - k, VIO, MAG, rot, 1.5) local p, a = pp(cam, 110, -.12, .02) F.cartel("halo", p, a * 1.9, a * .9, nil, P(130, 50, 255), .45, 0, 1.5)
			for i = 1, 5 do local z = (t * (.9 + .3 * h(i, 81)) + h(i, 82)) % 1 trozo(cam, 90, .75 - 1.5 * z, (h(i + floor(t * (.9 + .3 * h(i, 81)) + h(i, 82)) * 7, 83) - .5) * .8, .20 + .16 * h(i, 84), i % 4, .9 * (1 - k), h(i, 85) * 40 - 20) end end
		local x, y = .37 - .05 * ss(12.8, 14.3, t), .06 if k > 0 then rayas("gj_rayasV", cam, 100, x, y, t, k, 1.5) rayas("gj_rayasM", cam, 97, x, y, t + .4, .5 * k, 1.1) local p, a = pp(cam, 96, x, y) F.cartel("halo", p, a * .8, a * .8, nil, P(8, 2, 18), .1, 0, 1) vienen(cam, 100, x, y, t, 64, 860, k, VIO, MAG) end
		if t > 12.3 then local e = pp(cam, 70, 0, 0) local dir = (riv + V(0, .2, 0) - cam.Position).Unit local q, a = cam.Position + dir * 70 / max(.3, dir:Dot(cam.LookVector)), select(2, pp(cam, 70, 0, 0)) local f = 1 - ss(12.5, 13.3, t) F.cartel("gj_astilla", q + cam.RightVector * a * .12, a * (.75 + 1.3 * f), a * (.75 + 1.1 * f), { 0, 512, 512, 512 }, BL, .1 + .9 * ss(12.9, 13.7, t), -20, 1.5) F.cartel("gj_astilla", q - cam.RightVector * a * .5, a * .7 * (.6 + f), a * .8 * (.6 + f), { 512, 0, 512, 512 }, BL, .05 + .7 * (1 - f), 14, 1.6) end
		br = { P(255, 214, 250), 0, .05 } luz(1, riv + V(3, 2, -4), P(255, 120, 230), 16, 2.6) luz(2, riv + V(-3, 1, 3), P(150, 90, 255), 14, 2) if t > 11.12 and t < 11.2 then flash(18, .5 * (1 - (t - 11.12) / .08), P(214, 180, 255)) end
	elseif t < 15.45 then -- 9 · el rival de cerca, todo magenta
		amb = "hondo" tin = P(255, 226, 246) liso(cam, 120, P(22, 4, 28)) rayas("gj_rayasM", cam, 100, .37, -.06, t, 1, 1.35) rayas("gj_rayasV", cam, 97, .37, -.06, t + .3, .45, .9) local p, a = pp(cam, 95, .37, -.06) F.cartel("halo", p, a * .6, a * .7, nil, P(20, 2, 24), .05, 0, 1) vienen(cam, 100, .37, -.06, t, 64, 870, 1, MAG, ROJ)
		trozo(cam, 90, .25, .06, .16, 0, .9, 10) trozo(cam, 90, .47, .30, .3, 1, .8, 0) br = { P(255, 176, 238), 0, .045 } luz(1, riv + V(4, 1.5, -3.5), P(255, 90, 214), 16, 3.2) luz(2, riv + V(-4, 2, -3), P(255, 226, 246), 14, 1.6)
	elseif t < 21.14 then -- 10 · se le mete todo adentro: su cabeza y lo que ve, intercalados
		local n = if t < 15.89 then 0 elseif t < 16.64 then 1 elseif t < 17.64 then 0 elseif t < 18.39 then 2 elseif t < 19.14 then 0 elseif t < 20.02 then 3 else 0
		if n == 0 then
			amb = "hondo" tin = P(255, 222, 244) liso(cam, 120, P(26, 5, 32)) hilos("gj_hilosM", cam, 100, -t, 1, 2.3, 1.8) hilos("gj_hilosV", cam, 96, -t + .2, .4, 3.4, 2.4) pasan(cam, 94, -t + 99, 46, 845, 1, MAG, ROJ, 0, 1.3) local z = (t * .8 + .3) % 1 trozo(cam, 90, .6 - 1.1 * z, .29, .30, 0, .95, 0) trozo(cam, 90, .7 - 1.2 * ((z + .5) % 1), -.24, .15, 3, .9, 0)
			local G_ = car * CF(.655, .02, 0) * A(0, rad(90), 0) F.plano("gj_rayasM", G_ * A(0, 0, t * .4), .98, .98, { 212, 212, 600, 600 }, P(255, 236, 252), .30, 1.5) F.plano("halo", G_ * CF(0, 0, .01), 1.0, 1.0, TODO, P(255, 240, 255), .55 + .1 * sin(t * 24), 1.3)
			br = { P(255, 226, 248), 0, .05 } luz(1, car.Position + V(3, .5, 2.5), P(255, 150, 232), 12, 3.6) luz(2, car.Position + V(2, 2, -2), P(255, 236, 250), 10, 2)
		elseif n == 1 then local u = t - 15.89 amb = "bn" liso(cam, 80, P(2, 2, 3)) fondo("gj_rama", cam, 70, 1.02 + .10 * u, 1, nil, 0, 1.25) fondo("gj_rama", cam, 68, 1.05 + .22 * u, .28, nil, 0, 1.4) for i = 1, 18 do local p, a = pp(cam, 60, (h(i, 91) - .5) + .02 * sin(t * 3 + i), (h(i, 92) - .5) + .1 * u) brillo(p, a * .012, BL, .3 + .4 * h(i, 93), 2) end
		elseif n == 2 then local u = t - 17.64 amb = "hondo" liso(cam, 80, P(10, 15, 13)) local p, a = pp(cam, 70, 0, 0) local s = a * (.84 + .06 * u) F.cartel("halo", p, s * 1.9, s * 1.9, nil, P(40, 190, 190), .62, 0, 1.3) F.cartel("gj_figura", p, s, s, nil, BL, .05, t * 38, 1.5) F.cartel("gj_figura", p - cam.LookVector, s * .82, s * .82, nil, P(170, 255, 250), .45, -t * 52, 1.6) F.cartel("gj_figura", p - cam.LookVector * 2, s * .5, s * .5, nil, BL, .5, t * 90, 1.8)
			for i = 1, 26 do local q = pp(cam, 60, (h(i, 94) - .5) * 1.1 + .02 * sin(t * 2 + i), (h(i, 95) - .5) * 1.1 + .06 * u * h(i, 96)) F.cartel("halo", q, a * (.02 + .03 * h(i, 97)), a * .025, nil, P(120, 130, 120), .45, 0, 1) end
		else local u = t - 19.14 amb = "hondo" liso(cam, 80, P(6, 13, 16)) local _, a = pp(cam, 60, 0, 0) F.cartel("halo", (pp(cam, 78, 0, 0)), a * 2.6, a * 1.9, nil, P(24, 66, 74), .4, 0, 1)
			for i = 1, 46 do local q = pp(cam, 66, (h(i, 98) - .5) * 1.1, (h(i, 99) - .5) * 1.1 + .12 * u) brillo(q, a * (.006 + .014 * h(i, 100)), P(170, 210, 205), .35, 1.6) end
			for i = 1, 58 do
				local e = h(i, 101) ^ 2.4 local s_ = .06 + .44 * e local x, y = (h(i, 102) - .5) * 1.15, (h(i, 103) - .5) * 1.5 + (.10 + .5 * e) * u if e > .45 then x = x + (if x < 0 then -.12 else .12) end local d = 64 - 24 * e local q = pp(cam, d, x + .008 * sin(t * 5 + i), y) local b = select(2, pp(cam, d, 0, 0)) * s_ local bx, by = b * (1 + .04 * sin(t * 9 + i)), b * (1 - .04 * sin(t * 9 + i)) local at, X, Y_ = cam.LookVector, cam.RightVector, cam.UpVector
				F.cartel("halo", q + at * .6, bx * .98, by * .98, nil, P(8, 30, 34), .10, 0, 1) F.cartel("halo", q + at * .4 + X * b * .10 - Y_ * b * .16, bx * .78, by * .62, nil, P(96, 156, 160), .42, 0, 1.2) F.cartel("halo", q + at * .2 - X * b * .13 + Y_ * b * .17, bx * .52, by * .40, nil, P(226, 244, 236), .22, -30, 1.4)
				F.cartel("gj_burbu", q, bx, by, { i % 2 * 512, i // 2 % 2 * 512, 512, 512 }, P(226, 246, 240), 0, h(i, 104) * 50 - 25 + 10 * u, 1.7)
			end end
		for _, q in { 15.89, 16.64, 17.64, 18.39, 19.14, 20.02 } do local v = t - q if v >= 0 and v < .05 then flash(18, .55, if n == 0 then MAG else BL) end end
	elseif t < 23.70 then -- 11 · cae de espaldas por el remolino hasta el blanco
		local u = t - 21.14 local k = ss(0, 2.2, u) local x, y = mez(-.38, 0, k), mez(.16, .13, k) amb = "hondo" tin = P(255, 212, 232) liso(cam, 120, P(15, 4, 20)) rayas("gj_rayasM", cam, 100, x, y, t, 1, 1.5 + k) rayas("gj_rayasV", cam, 97, x, y, t + .3, .35 + .35 * k, 1.1 + k)
		local p, a = pp(cam, 95, x, y) F.cartel("halo", p, a * (.7 + .9 * k), a * (.7 + .9 * k), nil, P(18, 4, 24):Lerp(P(255, 206, 250), k), .15 + .2 * k, 0, 1 + k) vienen(cam, 100, x, y, t, 70, 880, 1, MAG, VIO, 1 + .5 * k)
		trozo(cam, 90, mez(.02, .20, k), .16 - .04 * k, .34, 1, .95, 0) trozo(cam, 90, mez(-.12, -.26, k), mez(.34, .36, k), .34, 0, .8, -16) trozo(cam, 90, .43, -.30, .22, 0, .9, 12) br = { P(255, 130, 190), 0, .05 } luz(1, riv + V(0, 3, 4), P(255, 90, 150), 16, 3.2) luz(2, riv + V(0, 1, -5), P(190, 40, 80), 14, 1.8)
		flash(18, ss(2.10, 2.54, u), BL)
	elseif t < 27.15 then -- 12 · VACÍO INFINITO
		local u = t - 23.70 tin = AZ sat = -.22 vac(cam, t, -.225, .015, 1.15 + .008 * u, .20, 0) br = { P(236, 244, 255), 0, .06 } luz(1, riv + V(-3, 2, 4), P(170, 200, 255), 16, 2.8) luz(2, riv + V(2, 2, -5), P(90, 120, 210), 14, 1.6)
		local w = t - 25.77 if w >= 0 then if w < .10 then fondo("gj_crece", cam, 60, 1.02, 1, P(252, 250, 250), 0, 1.02, 0, .0, { 0, 0, 1024, 512 }) else manchas("gj_manchaA", cam, 60, 1.02 + .05 * exp(-(w - .1) * 16) + .004 * w, 0, 0) end if w < .04 then flash(18, .35, BL) end end
		w = t - 26.47 if w >= 0 then local s = fuera(w / .12) for i, q in { { .0, -.335, .19 }, { .40, -.33, .10 }, { .46, -.44, .20 }, { .36, -.46, .08 } } do local p, a = pp(cam, 40, q[1], q[2]) F.cartel("gj_manchaD", p, a * q[3] * s, a * q[3] * s, { 330, 110, 190, 190 }, P(252, 250, 250), 1, 0, 1) F.cartel("gj_astilla", p, a * q[3] * 2 * s, a * q[3] * 2 * s, { 0, 512, 512, 512 }, P(250, 250, 255), 0, i * 70, 1.2) end end
		flash(18, .82 * (1 - ss(.16, .70, u)), BL) flash(19, 1 - ss(0, .22, u), BL)
	elseif t < 28.82 then local u = t - 27.15 tin = AZ sat = -.2 vac(cam, t, 0, .06, 1.26 + .05 * u, 0, 0) manchas("gj_manchaB", cam, 80, 1.06 + .05 * u, 0, 0) br = { P(236, 244, 255), 0, .13 } luz(1, riv + V(0, 3, -5), P(190, 214, 255), 16, 3.2) -- 13 · el agujero de frente
	elseif t < 29.98 then -- 14 · su cara, con todo reflejado
		local u = t - 28.82 tin = P(196, 212, 255) sat = -.45 liso(cam, 90, P(5, 7, 24)) local p, a = pp(cam, 80, 0, 0) F.cartel("halo", p, a * 2.3, a * 1.5, nil, P(96, 124, 214), .35, 0, 1) local G_ = car * CF(0, .02, -.665)
		for i = 0, 1 do for j = 0, 1 do local z = .50 + .04 * u F.plano("gj_hoyo_" .. (j * 2 + i + 1), G_ * CF((i - .5) * z, (.5 - j) * z, 0), z, z, PEDAZO, BL, .18, 1.2) end end
		local e = car * V(-.30, .10, -.72) brillo(e, .44 + .06 * sin(t * 11), P(90, 226, 255), .05, 2.6) F.cartel("estallido", e, 1.5, .10, { 512, 512, 512, 512 }, P(200, 246, 255), .2, 0, 2.6) brillo(car * V(.02, .04, -.72), .15, BL, .1, 2.6) luz(1, car.Position + V(1.5, 1, -3), P(150, 180, 255), 10, 2.6) luz(2, car.Position + V(-2, -1, -2), P(60, 90, 200), 10, 2) br = { P(150, 180, 255), 0, .03 }
	elseif t < 31.19 then local u = (t - 29.98) / 1.21 tin = AZ sat = -.2 vac(cam, t, 0, .02, 1.22 + .5 * u ^ 1.4, 0, 0) manchas("gj_manchaC", cam, 90, 1.12 + .28 * u ^ 1.4, .03, -.02) br = { P(240, 246, 255), 0, .14 } luz(1, riv + V(0, 3, 5), P(190, 214, 255), 16, 3.2) -- 15 · se acerca
	elseif t < 32.86 then local u = t - 31.19 tin = AZ sat = -.16 vac(cam, t, -.13, -.11, 1.72 + .02 * u, .15, 0) manchas("gj_manchaC", cam, 60, 1.16 + .02 * u, .07 - .01 * u, .06) br = { P(236, 242, 255), 0, .05 } luz(1, riv + V(-5, 3, 3), P(190, 210, 255), 16, 3) luz(2, riv + V(-3, -3, -4), P(255, 210, 150), 14, 1) -- 16 · suspendido
	elseif t < 35.34 then -- 17 · de perfil. Una mano entra por la derecha y se le apoya en la cabeza
		local u = t - 32.86 tin = P(230, 238, 252) sat = -.12 vac(cam, t, -.34, -.09, 2.05, .15, 0) manchas("gj_manchaA", cam, 60, 1.34, .05, .10 + .004 * u, 1, -4)
		local w = t - 34.37 local c = car * V(0, .62, 0) local op = if w < 0 then 1 else exp(-w * 7) F.cinta(c, V(0, 3, 0), c + V(0, 9, 0), V(0, 3, 0), .75, 1.5, P(176, 200, 255), 1 - .55 * op, 1.6) F.cinta(c, V(0, 3, 0), c + V(0, 9, 0), V(0, 3, 0), .34, .8, P(230, 240, 255), 1 - .6 * op, 2) F.cartel("halo", c + V(0, 1.2, 0), 2.6, 4.6, nil, P(150, 184, 255), 1 - .5 * op, 0, 1.4)
		if w >= 0 and w < .5 then for i = 1, 9 do local a = h(i, 111) * 6.283 humo(c + V(cos(a) * .9 * fuera(w / .4), .12 + .3 * w, sin(a) * .9 * fuera(w / .4)), .5 + w, i, .45 + w, i * 40, P(214, 226, 255)) end F.piso("aro", CF(c + V(0, .05, 0)), .8 + 4 * fuera(w / .4), BL, .1 + 1.8 * w) end
		br = { P(240, 246, 255), 0, .05 } bo = { P(200, 214, 255), 0, .04 } luz(1, riv + V(5, 3, 0), P(214, 226, 255), 14, 2.8) luz(2, riv + V(-2, 3, 4), P(110, 140, 230), 14, 1.6)
	elseif t < 36.58 then local u = t - 35.34 tin = AZ sat = -.14 vac(cam, t, -.145, .02, 1.14 + .01 * u, .18, 0) manchas("gj_manchaC", cam, 60, 1.03 + .01 * u, -.02, 0) br = { P(236, 242, 255), 0, .06 } bo = br luz(1, riv + V(0, 4, 5), P(200, 216, 255), 18, 3.2) -- 18 · los dos delante del agujero
	elseif t < 44.47 then -- 19 a 23 · de cerca: lo tiene agarrado de la cabeza
		tin = P(234, 240, 255) sat = -.04 luz(1, riv + V(-3, 3, -5), P(255, 240, 226), 15, .7) luz(2, riv + V(4, 3, 3), P(80, 150, 255), 16, 1.4) br = { P(226, 236, 255), 0, .04 } bo = { P(190, 212, 255), 0, .04 }
		if t < 37.97 then nublado(cam, t, 1.12, 0, 0, 1.06, -.03, .06) elseif t < 39.25 then nublado(cam, t, 1.45, .12, 0, 1.45, -.14, .02) elseif t < 41.21 then nublado(cam, t, 1.6, -.1, .1, 1.7, .12, -.14) elseif t < 42.67 then nublado(cam, t, 1.4, .05, -.1, 1.5, -.05, -.18, 14) else nublado(cam, t, 1.3, -.12, 0, 1.36, .14, .10) end
		if t < 42.67 and t > 36.58 then for i = -1, 1, 2 do local e = cab * V(.15 * i, .23, -.64) brillo(e, .15 + .03 * sin(t * 7), CIA, .35, 2.4) end end
		if t > 42.67 then local k = ss(43.5, 44.3, t) barrido("P", t, "ulti") local m = o.cf[4] * V(0, -1.15, 0) if k > 0 then brillo(m, 1.4 * k + .12 * sin(t * 50), P(190, 214, 255), .15, 2.6) for i = 1, 3 do local a = h(i + floor(t * 18), 4) * 6.283 chispazo(m, m + V(cos(a), sin(a), .3 * i) * 1.5 * k, 4, .6, t, .06, if i % 2 == 0 then CIA else VIO, k, 20 + i) end for i = 1, 10 do local z = (t * 2.2 + h(i, 12)) % 1 local a = h(i + floor(t * 2.2 + h(i, 12)), 13) * 6.283 local d = cam.RightVector * cos(a) + cam.UpVector * sin(a) F.cinta(m + d * mez(3.4, .5, z), d * .3, m + d * mez(4.4, .6, z), d * .3, .06, .01, BL, 1 - k * sin(pi * z), 2) end end if t > 44.36 then flash(6, .55 * ss(44.36, 44.46, t), BL) end end
	elseif t < 46.44 then -- 24 · el golpe: se vuelve línea, después tinta, después nada
		local v = t - 44.47 amb = "claro" con = false tin = BL sat = 0
		if t < 44.95 then
			local c = car.Position + V(0, .3, 0)
			if v < .24 then -- papel y línea
				sil = P(236, 236, 242) sat = -1 bo = { P(8, 6, 14), 0, .06 } br = bo liso(cam, 110, P(248, 248, 252)) manchas("gj_manchaD", cam, 100, 1.4 + .5 * v, .1, .05, 1, 0, P(212, 212, 226)) if v < .035 then barrido("P", t, "ulti") end if v < .10 then choque(t, 44.47, 5, c, 1.9, "ulti") end if v < .035 then flash(19, 1, BL) tinta(t, 19, P(6, 4, 20), .40, .40, 1.6) elseif v < .07 then flash(19, 1, NE) tinta(t, 19, BL, .40, .40, 1.7) elseif v < .10 then flash(6, .8, BL) end
			else -- el golpe suelta luz violeta para todos lados: ni manchas rojas ni nada que salga del cuerpo (Roblox lo toma como sangre)
				local w = v - .24 sil = true bo = { P(250, 250, 252), 0, .02 } br = bo liso(cam, 110, P(250, 250, 252)) manchas("gj_manchaD", cam, 100, 1.3 + .8 * w, .05, .02, .9, 40, P(196, 188, 255)) estrellado(cam, c, t, w, 1)
			end
		else -- abajo y lejos: él con el puño arriba, el otro doblado, y la banda violeta
			local w = t - 44.95 sil = true bo = { P(250, 250, 252), 0, .02 } br = bo liso(cam, 110, P(250, 250, 252)) manchas("gj_manchaA", cam, 100, 1.12 + .03 * w, .02, .06, 1, 0, P(112, 84, 240)) manchas("gj_manchaA", cam, 90, 1.16 + .05 * w, .03, .05, .55, 0, P(60, 40, 170))
			local c = car.Position + V(0, .2, 0) estrellado(cam, c, t, w, 1 - ss(46.0, 46.4, t))
			if w < .05 then flash(19, 1, NE) end capa_(NE, ss(46.18, 46.30, t), 20)
		end
	elseif t < 48.89 then -- 25 · afuera, en la calle de verdad: la perla sobre el piso, se enciende y estalla
		local c = W(0, CENTRO.Y + .15 * sin(t * 2), CENTRO.Z) amb = "sena" mas = -.02 tin = P(168, 200, 255) sat = .06 luz(1, c + V(0, -1, 0), P(120, 176, 255), 26, 1.6 + 2 * ss(47.3, 47.66, t))
		if t < ROTO then perla(c, RADIO * (1 + .10 * ss(47.56, ROTO, t)), t, cam, clamp((t - 46.55) / .75, 0, 1), ss(47.1, 47.64, t), true) for i = 1, 14 do local z = (t * .25 + h(i, 5)) % 1 local a = h(i, 6) * 6.283 + t * .2 brillo(W(cos(a) * (RADIO + 1.5), z * 8, CENTRO.Z + sin(a) * (RADIO + 1.5)), .22, P(170, 214, 255), 1 - sin(pi * z), 2.4) end
		else aura(o, cam, t, { piso = S.raiz.Y }) con = false end
		local v = t - ROTO if v >= 0 then flash(18, .85 * (1 - ss(0, .34, v)), P(206, 228, 255)) lineas(t, 8, .5 + .5 * min(1, v), BL, 1.1) end estalla(t, c, RADIO, cam) capa_(NE, 1 - ss(46.46, 46.66, t), 18)
	else -- 26 · cae de rodillas y no se levanta más
		amb = "sena" tin = P(196, 216, 255) br = { P(170, 180, 240), 0, .04 } con = false aura(o, cam, t, { piso = S.raiz.Y, k = 1 - .45 * ss(51.2, 52.1, t) }) luz(1, pos + V(0, 2, 0), P(130, 150, 255), 18, 2) luz(2, riv + V(0, 3, 0), CIA, 14, .6) estalla(t, W(0, CENTRO.Y, CENTRO.Z), RADIO, cam)
		for i, q in { 49.59, 50.04 } do local v = t - q if v > 0 and v < .9 then local e = V(riv.X, S.raiz.Y + .1, riv.Z) polvo(e, v / .9, if i == 1 then 7 else 12, .6, if i == 1 then 3.4 else 6, 3.4, 30 + i, P(170, 160, 200), .6) onda(e, 1 + (8 + 6 * i) * fuera(v / .6), 1.6, P(210, 206, 240), .25 + v) end end
		if t > 50.2 then local v = t - 50.2 for i = 1, 22 do local w = (v * (.22 + .2 * h(i, 41)) + h(i, 42)) % 1 if v * .5 > h(i, 42) * .6 then brillo(riv + V((h(i, 43) - .5) * 3.4 + sin(t * 2 + i) * .3, w * 8, (h(i, 44) - .5) * 5), .14 + .22 * h(i, 45), if i % 2 == 0 then CIA else BL, 1 - .85 * sin(pi * w), 2.4) end end end
		capa_(NE, ss(52.08, 52.38, t), 18)
	end
	ambiente(amb, mas) if S.ciudad then S.cc.TintColor = tin S.cc.Saturation = sat or CIU[amb].sat end
	if (o.sil or nil) ~= sil then C.silueta(o, sil or false) end if (r.sil or nil) ~= sil then C.silueta(r, sil or false) end
	if con or sil then Au.contorno(o, cam, nil) end Au.contorno(r, cam, nil)
	if vo then G.borde(o, bo and bo[1], bo and bo[2], bo and bo[3]) end if vr then G.borde(r, br and br[1], br and br[2], br and br[3]) end
	F.fin()
end
----------------------------------------------------------------- lo que ven los demás, desde donde estén parados: él flotando sobre la calle, o la esfera negra que se los traga, se vuelve perla y estalla
function M.mirones(esc, t)
	F.ini() gasto = 0
	encuadre(esc, t, 0) local cam = S.cam.CFrame local fs = F.pantalla F.pantalla = function() end
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local ok, er = pcall(function()
		if esc == "despertar" then
			local k = if t < 17.1 then 9.5 + abs((t % 9) - 4.5) elseif t < 34 then 17.1 + abs((t % 5.6) - 2.8) else t
			pon(esc, "P", k) local o = S.act.P local pos = o.cf[1] and o.cf[1].Position or W(0, 17, 0) local f = ss(.3, 2.5, t) luz(1, pos, ORO, 26, 1.2 * f)
			F.piso("gj_mandala", S.raiz * CF(0, .12, 0) * A(0, t * .4, 0), 30 * f, CIA, .2) F.cartel("gj_mandala", pos + cam.LookVector * 3, 15 * f, 15 * f, nil, P(150, 190, 255), .45, t * 26, 1.6) columna(cam, t, 5 * f, 40, .35 * f, S.raiz.Position)
			for i = 0, 1 do local a = t * 1.7 + i * pi orbe(if i == 0 then "gj_azul" else "gj_rojo", pos + V(cos(a) * 5.4, .6 * sin(t * 2 + i), sin(a) * 5.4), .85 * f, t, 1, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
			aura(o, cam, t, { piso = pos.Y - 3.4, k = f }) for i = 1, 8 do local a = i / 8 * 6.283 + t * .12 humo(pos + V(cos(a) * 13, -3 + sin(t + i), sin(a) * 13), 8, i, .55, i * 40, P(255, 226, 190)) end
		elseif t < 10.75 or t >= ROTO then
			pon(esc, "P", if t >= 7.86 and t < 9.29 then 7.86 else t) pon(esc, "E", if t < 7.9 then 7.9 elseif t > 9.26 and t < 10.8 then 9.26 else t) local o = S.act.P aura(o, cam, t, { piso = S.raiz.Y })
			if t >= 10.47 and t < 10.8 then perla(W(0, CENTRO.Y, CENTRO.Z), 1 + 7 * fuera((t - 10.47) / .5), t, cam, 0, .2) end estalla(t, W(0, CENTRO.Y, CENTRO.Z), RADIO, cam)
		else
			C.mover(S.act.P, nil) C.mover(S.act.E, nil) Au.contorno(S.act.P, cam, nil) local c = W(0, CENTRO.Y + .15 * sin(t * 2), CENTRO.Z) luz(1, c, P(120, 150, 255), 30, 1.2)
			local R = mez(mez(1, 8, fuera((t - 10.47) / .5)), RADIO, ss(12, 14, t)) perla(c, R, t, cam, ss(44.47, 47.3, t), ss(47.1, 47.64, t), true)
			for i = 1, 12 do local v = (t * .3 + h(i, 5)) % 1 local a = h(i, 6) * 6.283 F.malla("roca" .. (i % 3 + 1), CF(W(cos(a) * (R + 3), v * 9, CENTRO.Z + sin(a) * (R + 3))) * A(t + i, t, i), V(1, 1, 1) * (.4 + .7 * h(i, 7)) * (1 - v), P(50, 44, 80), 0, ROCA) end
			for i = 1, 5 do local a = h(i + floor(t * 10), 2) * 6.283 chispazo(c + V(cos(a) * R, 0, sin(a) * R), W(cos(a) * R * 1.6, .1, CENTRO.Z + sin(a) * R * 1.6), 6, 1.4, t, .10, if i % 2 == 0 then CIA else VIO, .8, 40 + i) end
		end
	end)
	F.pantalla = fs F.fin() if not ok then error(er) end
end
