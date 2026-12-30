----------------------------------------------------------------- 2 · LA ULTI (33 s): expansión de dominio, «Vacío Infinito». Sin diálogo; le pega en la cabeza, todo negro, y el otro muere
local function vacio(cam, t, op, gira, color) -- adentro del dominio: espacio pintado que gira apenas, estrellas y un piso que espeja
	fondo("gj_vacio", cam, 130, 1.55 + .05 * sin(t * .6), 1, color or BL, t * (gira or 3), 1.15) fondo("gj_vacio", cam, 120, 2.3, .38, CIA, -t * (gira or 3) * 1.6, 1.3, .05, .03)
	estrellas(cam, t, 46, op or 1, 700)
end
local function espejo(t, o, k, y)
	local p = o.cf[1] and o.cf[1].Position or S.raiz.Position local b = V(p.X, S.raiz.Y + .03 + (y or 0), p.Z)
	F.piso("gj_vacio", CF(S.raiz.Position + V(0, -.06, 0)) * A(0, t * .05, 0), 150, P(150, 140, 230), .10) F.piso("halo", CF(b), 11, P(110, 90, 255), 1 - .55 * k)
	for i = 0, 2 do local u = (t * .55 + i / 3) % 1 F.piso("aro", CF(b + V(0, .02 + i * .01, 0)) * A(0, i, 0), 1.5 + 11 * u, if i == 1 then CIA else BL, 1 - .5 * k * (1 - u) ^ 1.5) end
end
local PASO = { 19.62, 20.04, 20.46, 20.88, 21.30, 21.72 }
local CENTRO = V(0, 3.4, -6)
function M.ulti(t)
	F.ini() gasto = 0
	local cam = encuadre("ulti", t, .008 + sacude(t, 4.0, .9, .9) + sacude(t, 5.05, .5, .6) + sacude(t, 12.82, .5, .7) + sacude(t, 26.42, 1.5, .5) + sacude(t, 27.77, .7, .35) + sacude(t, 28.12, 1.1, .8) + sacude(t, 30.24, .25, .3))
	S.viento = V(.4, .3, .2)
	local negro = tr(t, 26.95, 28.12)
	pon("ulti", "P", t, not negro) pon("ulti", "E", t, not negro)
	local o, r = S.act.P, S.act.E
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local pos = o.cf[1] and not negro and o.cf[1].Position or W(0, 3, 0) local riv = r.cf[1] and not negro and r.cf[1].Position or W(0, 3, -9)
	local cab, car = (o.cf[2] or CF(pos)), (r.cf[2] or CF(riv))
	local sil = tr(t, 6.25, 8.1) or tr(t, 4.0, 4.07) or tr(t, 26.42, 26.50)
	if sil ~= (o.sil == true) then C.silueta(o, sil) C.silueta(r, sil) end
	luz(1, pos + V(0, 2, 0), P(120, 110, 255), 18, .9) luz(2, riv + V(0, 3, 0), CIA, 14, .5)
	if t < 4 then -- 0 · se pasa la mano por la cara, se le encienden los ojos y hace la seña
		ambiente("sena", -.05 * ss(0, 2.5, t)) local k = ss(.6, 2.6, t)
		if t < 2.05 then
			local f = cab * V(0, .08, -.72) local u = t - 1.0
			F.cartel("halo", f, 2.6, 1.5, nil, P(70, 190, 255), 1 - .75 * ss(.9, 1.3, t), 0, 1.5)
			if u > 0 then for i = -1, 1, 2 do local e = cab * V(.22 * i, .10, -.63) brillo(e, .40 + .25 * exp(-u * 5), CIA, .05, 2.6) F.cartel("estallido", e, 2.4 * exp(-u * 3) + .55, .10 + .3 * exp(-u * 6), { 512, 512, 512, 512 }, BL, .1, 0, 2.8) local q = e + (cab.RightVector * i * .9 + V(0, .5 + .15 * sin(t * 9), 0)) * min(1, u * 3) F.cinta(e, (q - e) * .5, q, V(0, .3, 0), .13, .01, CIA, .25, 2) end lineas(t, 8, .65 + .35 * min(1, u * 1.6), P(190, 226, 255), 1.1) flash(18, .5 * exp(-u * 9), CIA) end
			aura(o, cam, t, { piso = S.raiz.Y, k = .25 + .5 * k, sinfrente = true })
		else
			local u = t - 2.05 aura(o, cam, t, { piso = S.raiz.Y, k = .75 + .25 * k, e = 1.05 })
			mandala(cam, 16, .9 + .25 * ss(2.8, 3.1, t), t, .8 * ss(2.75, 3.0, t), CIA, 46)
			F.piso("gj_mandala", S.raiz * CF(0, .08, 0) * A(0, t * .9, 0), 17 * fuera((t - 2.8) / .5), P(110, 160, 255), .15)
			local m = o.cf[3] * V(0, -1.15, 0) local v = t - 2.84
			if v > 0 then brillo(m, 1.1 + 2.2 * exp(-v * 8), BL, .05, 2.8) F.cartel("aro", m, 1 + 13 * fuera(v / .5), 1 + 13 * fuera(v / .5), nil, CIA, min(1, .1 + 1.8 * v), 0, 2) for i = 1, 5 do local a = h(i + floor(t * 20), 4) * 6.283 chispazo(m, m + V(cos(a) * 2.2, sin(a) * 2.2, .4), 4, .7, t, .07, if i % 2 == 0 then CIA else VIO, .9, i) end flash(18, .65 * exp(-v * 10), P(200, 230, 255)) end
			piedras(t, 14, 3, 9, 1.6, P(60, 58, 90), ROCA, 31, 9) lineas(t, 8, .62 - .2 * ss(3.4, 4, t), P(190, 200, 255), 1.1)
			rotulo(0, t, 2.88, 3.98, cam.Position + cam.LookVector * 5 - cam.UpVector * 1.18, cam, 4.7, P(90, 120, 255))
			flash(18, ss(3.93, 4, t), BL)
		end
	elseif t < 5.05 then -- 1 · el dominio estalla desde el cuerpo y se come la calle
		local u = t - 4 ambiente(if u < .10 then "bn" else "sena", -.10)
		local R = 1 + 70 * fuera(u / 1.05) ^ 1.6 local c = pos + cam.LookVector * (R + 2.2)
		F.malla("bola", CF(c), V(R, R, R) * 2, P(4, 3, 14), 0, NEON).CastShadow = false
		F.malla("bola", CF(V(pos.X, S.raiz.Y + .02, pos.Z)), V(R * 1.5, .16, R * 1.5), P(6, 4, 20), 0, NEON).CastShadow = false
		F.piso("aro", CF(V(pos.X, S.raiz.Y + .2, pos.Z)), R * 1.7, P(120, 140, 255), .1) F.piso("gj_mandala", CF(V(pos.X, S.raiz.Y + .25, pos.Z)) * A(0, t * 2, 0), min(46, R * 1.3), CIA, .1)
		for i = 1, 16 do local a = i / 16 * 6.283 + h(i + floor(t * 15), 6) * .5 local e = pos + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * R * .96 + cam.LookVector * 2 F.cartel("rayos", e, R * .55 + 2, R * .4 + 2, nil, if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else VIO, .15 + .5 * h(i + floor(t * 20), 7), h(i + floor(t * 12), 8) * 360, 1.9) end
		F.cartel("gj_morado", pos + cam.LookVector * 1.4, 4 + R * .8, 4 + R * .8, nil, BL, .05 + .9 * u, t * 240, 1.8) brillo(pos + cam.LookVector, 9 * exp(-u * 3) + 3, BL, .1, 2.8)
		for i = 0, 2 do local v = u - i * .16 if v > 0 then local q = 3 + 44 * fuera(v / .8) F.cartel("aro", pos, q, q, nil, if i == 1 then P(255, 90, 190) else BL, min(1, v * 1.2), i * 40, 2) end end
		onda(W(0, 0, 0), 3 + 34 * fuera(u / .7), 5, P(190, 190, 255), .05 + u) rachas(t, 26, 12, .9, -1)
		for i = 1, 22 do local a = h(i, 21) * 6.283 local d = 3 + 26 * fuera(u * (.6 + .6 * h(i, 22))) F.malla("roca" .. (i % 3 + 1), CF(W(cos(a) * d, .4 + 10 * u * h(i, 23) + 2 * h(i, 24), sin(a) * d)) * A(t * 4 + i, i, t * 3), V(1, 1, 1) * (.4 + .9 * h(i, 25)), P(34, 30, 60), 0, ROCA) end
		aura(o, cam, t, { piso = S.raiz.Y, e = 1.3 }) aura(r, cam, t, { piso = S.raiz.Y, k = .001, g = .06 })
		if u < .07 then flash(19, 1, BL) elseif u < .12 then flash(19, .85, P(8, 4, 40)) elseif u < .17 then flash(19, .6, BL) end lineas(t, 8, .3 + .5 * u, P(214, 214, 255), 1.1) flash(18, ss(.94, 1.05, u), BL)
	elseif t < 6.25 then -- 2 · ya están adentro
		local u = t - 5.05 ambiente("dentro") vacio(cam, t, 1, 14) espejo(t, o, 1) tunel(t, cam, .55 * (1 - ss(.5, 1.2, u)), P(120, 130, 255), P(255, 120, 230), .8)
		aura(o, cam, t, { piso = S.raiz.Y, e = 1.2 }) G.borde(r, P(190, 200, 255), .2, .05) rachas(t, 22, 14, .8, -1) burbujas(cam, t, 12, .8, 740, CIA)
		for i = 0, 1 do local v = u - i * .2 if v > 0 then F.piso("aro", S.raiz * CF(0, .1, 0), 3 + 60 * fuera(v / .9), if i == 0 then BL else CIA, min(1, .1 + v)) end end
		flash(18, 1 - ss(0, .35, u), BL) flash(18, ss(1.0, 1.2, u), BL)
	elseif t < 8.1 then -- 3 · todo blanco: sólo quedan las siluetas
		local u = t - 6.25 ambiente("claro") C.silueta(o, true) Au.contorno(o, cam, nil) Au.contorno(r, cam, nil) G.borde(o, nil, nil) G.borde(r, nil, nil)
		liso(cam, 60, BL) for i = 0, 4 do local v = (u * .45 + i / 5) % 1 local q = 3 + 40 * v F.cartel("aro", pos + cam.LookVector * 6, q, q, nil, P(150, 160, 210), .45 + .55 * v, i * 50) end
		F.cartel("gj_mandala", pos + cam.LookVector * 5 + V(0, 1.2, 0), 13 + 2 * u, 13 + 2 * u, nil, P(120, 130, 190), .55, t * 24) F.cartel("gj_mandala", pos + cam.LookVector * 4.5 + V(0, 1.2, 0), 7, 7, nil, P(60, 60, 110), .5, -t * 44)
		F.piso("halo", CF(V(pos.X, S.raiz.Y + .02, pos.Z)), 9, P(40, 40, 80), .55) F.piso("halo", CF(V(riv.X, S.raiz.Y + .02, riv.Z)), 7, P(40, 40, 80), .55)
		for i = 1, 26 do local v = (t * (.25 + .3 * h(i, 61)) + h(i, 62)) % 1 local a = h(i, 63) * 6.283 local d = 2 + 9 * h(i, 64) local e = W(cos(a) * d, v * 9, sin(a) * d) F.cinta(e, V(0, .4, 0), e + V(0, 1.2 + h(i, 65), 0), V(0, .4, 0), .07, .01, P(30, 30, 60), .25 + .7 * v, 0) end
		lineas(t, 8, .72, P(70, 76, 120), 1.15) flash(18, 1 - ss(0, .3, u), BL) flash(18, ss(1.72, 1.85, u), BL)
	elseif t < 12.82 then -- 4 · el otro cae por el infinito
		C.silueta(o, false) ambiente("dentro") C.mover(o, nil) Au.contorno(o, cam, nil) G.borde(o, nil, nil)
		if t < 10.1 then
			tunel(t, cam, 1, BL, P(120, 220, 255), 1.05) fantasmasE("ulti", t, 8.12) burbujas(cam, t, 26, 1, 750, P(190, 226, 255)) G.borde(r, P(220, 214, 255), 0, .07)
			for i = 1, 8 do local a = i / 8 * 6.283 + t * 3 local e = riv + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * 3.2 F.cinta(e, cam.LookVector * -4, e - cam.LookVector * 9, cam.LookVector * -4, .02, .16, if i % 2 == 0 then CIA else MAG, .35, 2) end
			lineas(t, 8, .55, P(210, 214, 255), 1.1) flash(18, 1 - ss(8.1, 8.4, t), BL)
		elseif t < 10.95 then
			local u = t - 10.1 local c = car.Position fondo("gj_vacio", cam, 120, 1.7, 1, MAG:Lerp(BL, .5), t * 60, 1.2) mandala(cam, 24, 1.5 - .4 * u, t, 1, CIA, 150) mandala(cam, 20, .9, -t, .7, P(255, 150, 240), 220)
			for i = 1, 22 do local v = (t * (1.6 + h(i, 71)) + h(i, 72)) % 1 local a = h(i + floor(t * 1.6 + h(i, 72)), 73) * 6.283 local d = mez(6, .75, v) local e = c + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * d + cam.LookVector * .4 local q = c + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * (d + 1.4) + cam.LookVector * .4 F.cinta(e, (q - e) * .33, q, (q - e) * .33, .07, .01, if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else MAG, 1 - min(1, v * 3), 2) end
			for i = -1, 1, 2 do brillo(car * V(.22 * i, .10, -.63), .34 + .10 * sin(t * 40), CIA, .1, 2.6) end G.borde(r, CIA, 0, .05) lineas(t, 8, .35, BL, 1.05) flash(18, 1 - ss(10.1, 10.25, t), CIA) if tr(t, 10.5, 10.55) then flash(18, .6, MAG) end flash(18, ss(10.85, 10.95, t), BL)
		else
			local u = t - 10.95 tunel(t, cam, 1, P(214, 190, 255), CIA, 1.1 + .3 * u) local k = ss(.1, 1.87, u) local p = cam.Position + cam.LookVector * 100
			F.cartel("halo", p, 30 + 240 * k ^ 2, 30 + 240 * k ^ 2, nil, BL, .1, 0, 1.8) F.cartel("radial", p, 60 + 260 * k ^ 2, 60 + 260 * k ^ 2, nil, P(220, 226, 255), .3, t * 40, 1.6) brillo(p, 14 + 110 * k ^ 2, BL, 0, 2.8)
			fantasmasE("ulti", t, 10.98) burbujas(cam, t, 16, 1, 770, BL) G.borde(r, BL, 0, .08) lineas(t, 8, .5 - .3 * k, BL, 1.1) flash(18, 1 - ss(0, .2, u), BL) flash(19, ss(1.6, 1.86, u), BL)
		end
	elseif t < 17.2 then -- 5 · VACÍO INFINITO: el agujero negro, enorme, y él chiquito delante
		local u = t - 12.82 C.mover(o, nil) Au.contorno(o, cam, nil) G.borde(o, nil, nil) ambiente("dentro") vacio(cam, t, 1, 1.5, P(150, 140, 200))
		local c = cam.Position + cam.LookVector * 105 + cam.UpVector * 5 local w = 118 + 5 * u
		F.cartel("halo", c + cam.LookVector * 4, w * 1.35, w * .9, nil, P(120, 90, 255), .35, 0, 1.5) F.cartel("gj_agujero", c, w, w, nil, BL, 0, -6 + 1.4 * u, 1.45) F.cartel("gj_agujero", c - cam.LookVector * .6, w * 1.03, w * 1.0, nil, CIA, .62 + .12 * sin(t * 3), -7 + 1.9 * u, 1.9)
		for i = 0, 2 do local v = (t * .3 + i / 3) % 1 local q = w * mez(1.3, .34, v) F.cartel("aro", c - cam.LookVector, q, q * .42, nil, if i == 1 then MAG else CIA, 1 - .5 * sin(pi * v), -6, 1.6) end
		for i = 1, 20 do local v = (t * (.18 + .2 * h(i, 81)) + h(i, 82)) % 1 local a = h(i, 83) * 6.283 + v * 2.4 local d = w * mez(.72, .20, v) local e = c + cam.RightVector * cos(a) * d + cam.UpVector * sin(a) * d * .36 - cam.LookVector * 2 local a2 = a - .16 local q = c + cam.RightVector * cos(a2) * d * 1.04 + cam.UpVector * sin(a2) * d * .375 - cam.LookVector * 2 F.cinta(e, (q - e) * .33, q, (q - e) * .33, .9, .05, if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else VIO, 1 - .9 * sin(pi * v), 2) end
		espejo(t, r, 1) F.piso("gj_mandala", CF(V(riv.X, S.raiz.Y + .06, riv.Z)) * A(0, t * .35, 0), 22 * fuera(u / 1.2), P(120, 150, 255), .35) F.velo(riv + V(0, 7, 2), 1.4, 20, t * .3, CIA, .72, 1.4, "lluvia") G.borde(r, P(200, 220, 255), 0, .06)
		rotulo(1, t, 13.55, 16.85, cam.Position + cam.LookVector * 12 - cam.UpVector * 3.05, cam, 11.5, P(120, 90, 255))
		flash(19, 1 - ss(0, .55, u), BL) flash(18, .35 * exp(-max(0, t - 13.55) * 7) * (t > 13.55 and 1 or 0), VIO) capa_(NE, ss(17.05, 17.2, t), 18)
	elseif t < 19.45 then -- 6 · congelado: le entra todo en la cabeza a la vez
		local u = t - 17.2 local c = car.Position C.mover(o, nil) Au.contorno(o, cam, nil) G.borde(o, nil, nil) ambiente("dentro", -.03) vacio(cam, t, 1, 5) mandala(cam, 34, 1.1, t, .55, P(130, 150, 255), 18) espejo(t, r, .8)
		for i = 1, 30 do local v = (t * (.7 + .7 * h(i, 91)) + h(i, 92)) % 1 local j = i + floor(t * (.7 + .7 * h(i, 91)) + h(i, 92)) * 37 % 811 local d = V(h(j, 93) - .5, h(j, 94) - .35, h(j, 95) - .5).Unit local e, q = c + d * mez(10, .8, v), c + d * mez(12.5, 1.1, v) local y = d:Cross(V(.2, 1, .1)).Unit * .7 * sin(v * 9 + i) F.cinta(e + y, (q - e) * .33, q + y, (q - e) * .33, .09, .01, if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else MAG, 1 - min(1, v * 4), 2) end
		F.cartel("arcos", c, 3.4, 3.4, { floor(t * 14) % 2 * 512, floor(t * 7) % 2 * 512, 512, 512 }, CIA, .25, t * 200, 1.9) F.cartel("halo", c + cam.LookVector * 1.2, 4.6 + .3 * sin(t * 30), 4.6, nil, P(130, 170, 255), .25, 0, 1.5) for i = 1, 3 do chispazo(c + V(0, .3, 0), riv + V((h(i + floor(t * 12), 5) - .5) * 2.4, -1.6, .5), 6, .8, t, .07, if i == 2 then MAG else CIA, .9, 60 + i) end
		F.cartel("gj_morado", c + cam.LookVector * 1.4, 3.4 + .3 * sin(t * 22), 3.4, nil, BL, .45, t * 160, 1.4) burbujas(cam, t, 14, .8, 780, BL) G.borde(r, P(200, 226, 255), 0, .05)
		capa_(NE, 1 - ss(0, .3, u), 18) lineas(t, 8, .75 - .3 * ss(1.2, 2.2, u), BL, 1.1) flash(18, ss(2.15, 2.25, u), CIA)
	elseif t < 22.1 then -- 7 · camina hasta él, tranquilo. A cada paso el vacío hace un aro
		ambiente("dentro") vacio(cam, t, 1, 2.5) espejo(t, o, .9) aura(o, cam, t, { piso = S.raiz.Y }) G.borde(r, P(150, 170, 255), .25, .05)
		F.cartel("gj_agujero", cam.Position + cam.LookVector * 100 + cam.UpVector * 24 + cam.RightVector * 26, 62, 62, nil, BL, .1, -12, 1.35)
		for i, q in PASO do local v = t - q if v > 0 and v < 1.2 then local z = mez(-.7, -5.3, i / 6) local e = S.raiz * CF(if i % 2 == 0 then .45 else -.45, .07, z) F.piso("aro", e, .8 + 10 * fuera(v / 1.2), BL, .05 + .95 * v / 1.2) F.piso("aro", e, .4 + 6 * fuera(v / 1.1), CIA, .15 + .85 * v / 1.2) F.piso("halo", e, 3.4, P(110, 160, 255), .2 + .8 * v / 1.2) for j = 1, 6 do local a = h(j, i + 40) * 6.283 brillo(e.Position + V(cos(a) * 2 * v, 2.6 * v - 2 * v * v, sin(a) * 2 * v), .20, if j % 2 == 0 then CIA else BL, .1 + .75 * v, 2.4) end end end
		for i = 0, 1 do local a = t * 1.3 + i * pi orbe(if i == 0 then "gj_azul" else "gj_rojo", pos + V(cos(a) * 3.1, 1.2 + .4 * sin(t * 2 + i), sin(a) * 3.1), .5 * ss(19.8, 20.6, t), t, .95, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
		burbujas(cam, t, 10, .7, 790, CIA) flash(18, 1 - ss(19.45, 19.75, t), CIA)
	elseif t < 24.2 then -- 8 · cara a cara
		local u = t - 22.1 ambiente("dentro") vacio(cam, t, 1, 4) mandala(cam, 40, 1.2, t, .6, P(120, 160, 255), 14) espejo(t, o, .8) aura(o, cam, t, { piso = S.raiz.Y, sinfrente = true, e = 1.05 }) G.borde(r, P(150, 160, 230), .15, .05)
		for i = -1, 1, 2 do local e = cab * V(.22 * i, .10, -.63) brillo(e, .30 + .05 * sin(t * 13), CIA, .1, 2.6) local q = e + cab.RightVector * i * .8 + V(0, .45 + .12 * sin(t * 8), 0) F.cinta(e, (q - e) * .5, q, V(0, .3, 0), .10, .01, CIA, .3, 2) end
		for i = 0, 1 do local s_ = if i == 0 then -1 else 1 local a = max(0, 1 - ss(23.3, 24.1, t)) orbe(if i == 0 then "gj_azul" else "gj_rojo", cab.Position + cam.RightVector * s_ * (.35 + 2.0 * a) + V(0, 1.5 + .2 * sin(t * 3 + i), 0), .42 + .1 * ss(23.3, 24.1, t), t, 1, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
		if t > 23.95 then local v = t - 23.95 local c = cab.Position + V(0, 1.5, 0) brillo(c, 5 * exp(-v * 5) + 1, BL, .1, 2.8) F.cartel("aro", c, 1 + 14 * fuera(v / .3), 1 + 14 * fuera(v / .3), nil, VIO, .1 + 3 * v, 0, 2) end
		burbujas(cam, t, 10, .7, 800, CIA) flash(18, .8 * (1 - ss(0, .22, u)), BL) flash(18, ss(24.12, 24.2, t), VIO)
	elseif t < 26.95 then -- 9 · junta el azul y el rojo en el puño y se lo da en la cabeza
		local v = t - 26.42 ambiente(if tr(t, 26.42, 26.56) then "bn" else "dentro") vacio(cam, t, 1, 6 + 20 * ss(24.4, 26.4, t)) espejo(t, o, 1)
		local m = o.cf[3] * V(0, -1.2, 0) local k = ss(24.3, 26.0, t) barrido("P", t, "ulti") aura(o, cam, t, { piso = S.raiz.Y, e = 1.05 + .25 * k }) G.borde(r, P(200, 200, 255), .1, .05)
		if v < 0 then
			orbe("gj_morado", m, .35 + .75 * k + .06 * sin(t * 50), t, 1, VIO, 1)
			for i = 0, 1 do local a = t * (5 + 7 * k) + i * pi local d = 3.6 * (1 - k * .82) local p = m + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * d orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .42 * (1 - .5 * k), t, 1 - .5 * k, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) chispazo(p, m, 4, .5, t, .08, if i == 0 then CIA else ROJ, .9, 90 + i) end
			for i = 1, 16 do local w = (t * (1.3 + h(i, 11)) + h(i, 12)) % 1 local a = h(i + floor(t * 1.3), 13) * 6.283 local d = mez(9, .8, w ^ .7) local e = m + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * d local q = m + (cam.RightVector * cos(a - .25) + cam.UpVector * sin(a - .25)) * (d + 1.8) F.cinta(e, (q - e) * .33, q, (q - e) * .33, .10, .01, if i % 2 == 0 then CIA else MAG, 1 - k * min(1, w * 3), 2) end
			piedras(t, 12, 3, 9, 2.4, P(46, 40, 86), ROCA, 51, 9) lineas(t, 8, .8 - .5 * k, P(214, 204, 255), 1.1) for i = 1, 4 do local a = h(i + floor(t * 14), 8) * 6.283 chispazo(m, V(m.X + cos(a) * 3, S.raiz.Y + .1, m.Z + sin(a) * 3), 6, 1.1, t, .09, if i % 2 == 0 then VIO else CIA, k, 20 + i) end
			if tr(t, 26.36, 26.42) then lineas(t, 9, 0, BL, 1) end
		else
			local b = W(-.06, 4.86, -8.55) choque(t, 26.42, 5, b, 2.6, "ulti")
			if v < .035 then flash(19, 1, BL) tinta(t, 19, P(6, 4, 20), .55, .42, 1.5) elseif v < .07 then flash(19, 1, NE) tinta(t, 19, BL, .55, .42, 1.6) elseif v < .105 then flash(6, .9, P(90, 40, 255)) elseif v < .14 then flash(6, .55, BL) end
			for i = 0, 3 do local w = v - i * .05 if w > 0 then local q = 2 + (30 + 8 * i) * fuera(w / .42) F.cartel("aro", b, q, q * (if i % 2 == 0 then 1 else .5), nil, if i == 0 then BL elseif i == 1 then VIO elseif i == 2 then CIA else MAG, min(1, w * 2.2), i * 35, 2) end end
			F.cartel("gj_morado", b, 5 + 26 * fuera(v / .3), 5 + 26 * fuera(v / .3), nil, BL, .05 + 2.2 * v, t * 500, 2) F.cartel("fogon", b, 11 + 10 * v, 9 + 10 * v, { floor(t * 20) % 2 * 512, floor(t * 10) % 2 * 512, 512, 512 }, BL, 2 * v, 0, 2.2)
			for i = 1, 12 do local a = i / 12 * 6.283 + .3 * h(i, 3) chispazo(b, b + V(cos(a) * 4, sin(a) * 4, -3) * (.5 + 2.4 * v), 5, 1.3, t, .13, if i % 3 == 0 then BL elseif i % 3 == 1 then VIO else CIA, 1 - 1.4 * v, 30 + i) end
			for i = 1, 26 do local a = V(h(i, 14) - .5, h(i, 15) - .4, -h(i, 16) - .1).Unit local d = (9 + 26 * h(i, 17)) * fuera(v / .5) F.cinta(b + a * d * .7, a, b + a * d, a, .02, .22, if i % 3 == 0 then BL else VIO, 1.6 * v, 2) end
			capa_(NE, ss(.36, .52, v), 18)
		end
	elseif t < 29.1 then -- 10 · todo negro. Desde afuera: la esfera se parte y el dominio se deshace
		local c = W(0, CENTRO.Y, CENTRO.Z) local R = 9.4
		ambiente("sena", -.04)
		if t < 28.12 then
			local g = ss(27.6, 28.1, t) + .4 * exp(-max(0, t - 27.77) * 8) * (t > 27.77 and 1 or 0)
			esfera(c, R * (1 + .015 * sin(t * 50) + .03 * g), t, cam, .6 + .4 * g, .75 * ss(27.77, 28.12, t))
			F.piso("halo", S.raiz * CF(0, .1, CENTRO.Z), 34, P(255, 60, 90), .4) for i = 1, 5 do local a = h(i + floor(t * 10), 2) * 6.283 chispazo(c + V(cos(a) * R, 0, sin(a) * R), W(cos(a) * R * 1.7, .1, CENTRO.Z + sin(a) * R * 1.7), 6, 1.6, t, .12, if i % 2 == 0 then ROJ else VIO, .9, 40 + i) end
			for _, q in { 27.77, 28.0 } do local v = t - q if v > 0 and v < .4 then local w = R * 2 + 26 * fuera(v / .4) F.cartel("aro", c, w, w, nil, BL, v * 2.5, 0, 2) end end if tr(t, 27.77, 27.81) then flash(18, .7, BL) end
			polvo(W(0, 0, CENTRO.Z), .5 + .4 * sin(t), 9, R, R * 1.5, 7, 3, P(120, 100, 170), .5) capa_(NE, if t < 27.55 then 1 else 1 - ss(27.55, 27.68, t), 19)
		else
			local v = t - 28.12
			if v < .05 then flash(19, 1, BL) elseif v < .09 then flash(19, .8, P(60, 30, 160)) end flash(18, .7 * (1 - ss(.09, .5, v)), P(226, 214, 255))
			for i = 1, 64 do local a = V(h(i, 1) - .5, h(i, 2) - .42, h(i, 3) - .5).Unit local d = R * .9 + (9 + 20 * h(i, 4)) * fuera(v / 1.1) local p = c + a * d - V(0, 7 * v * v, 0) if p.Y > S.raiz.Y + .1 then local w = (.7 + 2.2 * h(i, 5)) * (1 - .55 * v) F.lamina("laja", CF(p) * A(t * 4 * h(i, 6) + i, t * 5 * h(i, 7) + i, i), w, w * (.5 + .5 * h(i, 8)), if i % 3 == 0 then P(200, 214, 255) elseif i % 3 == 1 then P(96, 70, 230) else P(26, 14, 70), .05 + .9 * v, 1.7) end end
			for i = 1, 46 do local a = V(h(i, 11) - .5, h(i, 12) - .3, h(i, 13) - .5).Unit local p = c + a * (R + (6 + 26 * h(i, 14)) * fuera(v / 1.0)) brillo(p, .5 + 1.0 * h(i, 15) * (1 - .5 * v), if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else VIO, .05 + .85 * v, 2.6) end
			for i = 0, 2 do local w = v - i * .10 if w > 0 then local q = R * 2 + 60 * fuera(w / .8) F.cartel("aro", c, q, q, nil, if i == 1 then VIO else BL, min(1, .05 + 1.1 * w), i * 30, 2) end end onda(W(0, 0, CENTRO.Z), R + 34 * fuera(v / .8), 6, P(200, 190, 255), .05 + v) nubarron(W(0, 1.4, CENTRO.Z), v, 11, 9, 5, P(150, 130, 210), 2) lineas(t, 8, .4 + .6 * v, BL, 1.1)
		end
	else -- 11 · vuelve la calle. El otro cae de rodillas y no se levanta más
		local u = t - 29.1 ambiente("sena", 0) G.borde(r, P(170, 160, 230), .35, .04)
		aura(o, cam, t, { piso = S.raiz.Y, k = 1 - .45 * ss(31.8, 32.6, t) })
		for i = 1, 44 do local v = (t * (.10 + .09 * h(i, 21)) + h(i, 22)) % 1 local p = W((h(i, 23) - .5) * 30 + sin(t + i) * .4, 13 * (1 - v), -6 + (h(i, 24) - .5) * 26) brillo(p, .16 + .34 * h(i, 25), if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else VIO, 1 - sin(pi * v) * (1 - .7 * ss(31.5, 33, t)), 2.4) end
		for i, q in { 29.77, 30.24 } do local v = t - q if v > 0 and v < .9 then local e = V(riv.X, S.raiz.Y + .1, riv.Z) polvo(e, v / .9, if i == 1 then 7 else 12, .6, if i == 1 then 3.4 else 6, 3.4, 30 + i, P(170, 160, 200), .6) onda(e, 1 + (8 + 6 * i) * fuera(v / .6), 1.6, P(210, 206, 240), .25 + v) if i == 2 and v < .06 then lineas(t, 8, .6, BL, 1.15) end end end
		if t > 30.4 then local v = t - 30.4 for i = 1, 22 do local w = (v * (.22 + .2 * h(i, 41)) + h(i, 42)) % 1 if v * .5 > h(i, 42) * .6 then brillo(riv + V((h(i, 43) - .5) * 3.4 + sin(t * 2 + i) * .3, w * 8, (h(i, 44) - .5) * 5), .14 + .22 * h(i, 45), if i % 2 == 0 then CIA else BL, 1 - .85 * sin(pi * w), 2.4) end end end
		if t > 31.7 then local w = ss(31.8, 32.3, t) * (1 - ss(32.5, 32.9, t)) local e = cab * V(0, .1, -.7) brillo(e, .8 * w + .01, CIA, .2, 2.4) end
		flash(18, .8 * (1 - ss(0, .3, u)), P(226, 220, 255)) capa_(NE, ss(32.72, 32.98, t), 18)
	end
	if t >= 29.1 and t < 29.2 then C.silueta(o, false) C.silueta(r, false) end
	F.fin()
end
----------------------------------------------------------------- lo que ven los demás, desde donde estén parados: él flotando sobre la calle, o la esfera negra que se los traga y estalla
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
		elseif t < 5 or t >= 28.12 then
			pon(esc, "P", t) pon(esc, "E", t) local o = S.act.P aura(o, cam, t, { piso = S.raiz.Y })
			local c = W(0, CENTRO.Y, CENTRO.Z) if t >= 4 and t < 5 then esfera(c, 1 + 10 * fuera((t - 4) / .8), t, cam, 1) end
			local v = t - 28.12 if v >= 0 and v < 1.2 then for i = 1, 40 do local a = V(h(i, 1) - .5, h(i, 2) - .42, h(i, 3) - .5).Unit local d = 9 + (9 + 20 * h(i, 4)) * fuera(v / 1.1) local w = (.7 + 2.2 * h(i, 5)) * (1 - .55 * v) F.lamina("laja", CF(c + a * d) * A(t * 4 + i, t * 5 + i, i), w, w * .7, if i % 2 == 0 then P(200, 214, 255) else P(96, 70, 230), .05 + .8 * v, 1.7) end onda(W(0, 0, CENTRO.Z), 9 + 34 * fuera(v / .8), 6, P(200, 190, 255), .05 + v * .9) for i = 0, 1 do local q = 19 + 60 * fuera(max(0, v - i * .1) / .8) F.cartel("aro", c, q, q, nil, if i == 1 then VIO else BL, min(1, .05 + v), 0, 2) end end
		else
			C.mover(S.act.P, nil) C.mover(S.act.E, nil) Au.contorno(S.act.P, cam, nil) local c = W(0, CENTRO.Y, CENTRO.Z)
			esfera(c, 9.4 * (1 + .012 * sin(t * 6)), t, cam, .55 + .45 * ss(26.4, 28, t)) F.piso("halo", S.raiz * CF(0, .1, CENTRO.Z), 34, P(150, 60, 255), .45) F.piso("gj_mandala", S.raiz * CF(0, .14, CENTRO.Z) * A(0, t * .3, 0), 36, P(120, 110, 255), .35)
			for i = 1, 12 do local v = (t * .3 + h(i, 5)) % 1 local a = h(i, 6) * 6.283 F.malla("roca" .. (i % 3 + 1), CF(W(cos(a) * 12, v * 9, CENTRO.Z + sin(a) * 12)) * A(t + i, t, i), V(1, 1, 1) * (.4 + .7 * h(i, 7)) * (1 - v), P(50, 44, 80), 0, ROCA) end
		end
	end)
	F.pantalla = fs F.fin() if not ok then error(er) end
end
