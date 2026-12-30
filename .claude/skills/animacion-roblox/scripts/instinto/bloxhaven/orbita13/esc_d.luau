----------------------------------------------------------------- 1 · EL DESPERTAR (41,8 s): flota, y le pasa todo por delante. Los recuerdos son él mismo, con su propia skin
function M.despertar(t)
	F.ini() gasto = 0
	local cam = encuadre("despertar", t, .010 + sacude(t, 15.86, .5, .5) + sacude(t, 16.72, .5, .5) + sacude(t, 31.7, .55, .9) + sacude(t, 40.44, .8, .6))
	local R = S.raiz.Position
	S.viento = V(.5, .7, .3)
	pon("despertar", "P", t)
	local o = S.act.P
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local pos = o.cf[1] and o.cf[1].Position or W(0, 16, 0)
	luz(1, pos + V(0, 3, 0), ORO, 26, 1.3) luz(2, pos - V(0, 4, 0), CIA, 14, .5)
	local sil = tr(t, 5, 5.55) or tr(t, 8.2, 8.9) or tr(t, 15.86, 15.98) or tr(t, 14.3, 14.36) or tr(t, 15.28, 15.36)
	if sil ~= (o.sil == true) then C.silueta(o, sil) end
	if t < 2 then -- 0 · negro. Los párpados se abren y entra la luz
		ambiente("oscuro", -.10 * (1 - ss(.6, 1.9, t)))
		sol(cam * V(-6, 3.4, -9), 1.2, t, ORO, ss(.5, 1.6, t)) polvillo(cam, t, 22, ORO, ss(.4, 1.2, t), 640, 2)
		capa_(NE, .55 * (1 - ss(.4, 1.7, t)), 6)
		local a = .02 + .10 * ss(.35, .7, t) - .07 * ss(.75, .95, t) + .62 * ss(1.05, 1.9, t) -- abre, parpadea y abre del todo
		for i = -1, 1, 2 do F.pantalla("", 15, NE, 0, { w = 1.1, h = .6, x = .5, y = .5 + i * (a * .5 + .3) }) F.pantalla("halo", 15, NE, .1, { r = TODO, w = 1.9, h = .34, x = .5, y = .5 + i * (a * .5 + .02) }) end
		flash(19, ss(1.72, 1.98, t), P(255, 248, 228))
	elseif t < 5 then -- 1 · nubes doradas: tres planos que se corren distinto
		ambiente("claro") local u = t - 2
		lam("gj_nube", 4, 1.42 - .09 * u, 1, nil, .5, .5 + .015 * u, -2 + u)
		local p = razon() spr("radial", 5, 2.6, .45 + .15 * sin(t * 5), .5, .43, t * 9, ORO) spr("halo", 5, 1.1 + .1 * sin(t * 3), .7, .5, .43, 0, P(255, 240, 200))
		for i = 1, 9 do local x = (h(i, 71) + u * .05 * (1 + h(i, 72))) % 1.3 - .15 spr("nube" .. (i % 4 + 1), 6, .55 + .4 * h(i, 73), .75, x, .98 + .10 * h(i, 74) + .03 * u, h(i, 75) * 40 - 20, P(255, 226, 190):Lerp(P(255, 180, 130), h(i, 76))) end
		chispea(t, 14, .9, 80, P(255, 244, 214)) flash(18, 1 - ss(2, 2.55, t), P(255, 248, 228)) flash(18, .5 * (1 - ss(2.5, 2.9, t)) * (t > 2.5 and 1 or 0), P(255, 236, 190)) flash(18, ss(4.84, 5, t), P(255, 246, 224))
	elseif t < 9.4 then -- 2 · su propio recuerdo: viene corriendo, saluda, y estira la mano al sol
		ambiente("dorado") memoria(cam, t, 16, 1)
		local a, b = if t < 6.12 then 5 elseif t < 8.2 then 6.12 else 8.2, if t < 6.12 then 6.12 elseif t < 8.2 then 8.2 else 9.4
		if t < 6.12 then
			for k = 0, 8 do local u = t - (4.92 + .155 * k) if u > 0 and u < .6 then local z = 6.0 - 1.55 * k local p = W(if k % 2 == 0 then .5 else -.5, 16.05, z) F.piso("aro", CF(p), 1 + 6 * fuera(u / .6), BL, .15 + 1.4 * u) for i = 1, 5 do local q = h(i, k + 3) * 6.283 brillo(p + V(cos(q) * 2.4 * u, 3.4 * u - 9 * u * u + .1, sin(q) * 2.4 * u), .30, P(255, 236, 190), u * 1.7, 2.4) end end end
			fantasmas("despertar", t, 5.02, .55, .055) sol(W(0, 24, 60), 9, t, ORO, 1)
		elseif t < 8.2 then
			fantasmas("despertar", t, 6.14, 0, .05) local m = o.cf[3] * V(0, -1.1, 0) brillo(m, .9 + .2 * sin(t * 20), P(255, 240, 200), .35, 2) barrido("P", t, "despertar") sol(cam.Position + cam.LookVector * 60 + cam.RightVector * -20 + V(0, 14, 0), 6, t, ORO, .8)
			F.cartel("fogon", pos + cam.LookVector * 1.4 + V(0, 1.4, 0), 9, 7, { floor(t * 12) % 2 * 512, floor(t * 6) % 2 * 512, 512, 512 }, P(255, 226, 160), .45, 0, 1.8)
		else
			fantasmas("despertar", t, 8.2, 0, .05) local s = W(1.6, 23.2, 40) sol(s, 7 + 2.5 * ss(8.6, 9.4, t), t, ORO, 1) local m = o.cf[3] * V(0, -1.1, 0)
			for i = 1, 12 do local a_ = i / 12 * 6.283 + t local q = m + (cam.RightVector * cos(a_) + cam.UpVector * sin(a_)) * (1.0 + .5 * h(i, 5)) local e = s + (q - m) * 5 F.cinta(q, (e - q) * .33, e, (e - q) * .33, .05, .9, P(255, 232, 180), 1 - .5 * ss(8.7, 9.1, t), 1.7) end
			brillo(m, 1.6 * ss(8.7, 9.1, t), BL, .1, 2.6)
		end
		recuerdo(t, a, b)
	elseif t < 14.05 then -- 3 · flota boca arriba sobre la ciudad, bañado en luz
		fantasmas("despertar", t, 9.4, 0, .05) ambiente("dorado") local u = t - 9.4
		sol(cam * V(-13, 7, -18), 3.2, t, ORO, 1)
		for i = 1, 7 do local a = -.9 + i * .16 + .05 * sin(t * .6 + i) local p = cam * V(-13, 7, -18) local q = p + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * (24 + 6 * h(i, 3)) + cam.LookVector * 6 F.cinta(p, (q - p) * .33, q, (q - p) * .33, .3, 3.4 + 2 * h(i, 4), P(255, 226, 164), .80 + .10 * sin(t * 1.4 + i * 2), 1.4) end
		nubes3(cam, t, 9, 12, 26, 13, P(255, 232, 206), .42, 200, 2.2) polvillo(cam, t, 34, ORO, 1, 220, 5)
		F.cartel("halo", pos + cam.LookVector * 2.5, 13, 13, nil, ORO, .55, 0, 1.4) F.cartel("aro", pos + cam.LookVector * 2.2, 7 + 5 * (u * .5 % 1), 7 + 5 * (u * .5 % 1), nil, BL, .35 + .65 * (u * .5 % 1), t * 20, 1.6)
		G.borde(o, P(255, 238, 196), .15, .05)
		flash(18, 1 - ss(9.4, 9.9, t), P(255, 246, 224)) flash(18, ss(13.85, 14.05, t), BL)
	elseif t < 17.02 then -- 4 · el recuerdo malo: pelea, y pierde
		G.borde(o, nil, nil) fantasmas("despertar", t, 15.7, 0, .05)
		local mal = t >= 15.7 ambiente(if mal then "rojo" else "dorado") memoria(cam, t, 16, 1, if mal then P(255, 120, 110) else nil)
		barrido("P", t, "despertar")
		for i, q in { { 14.083, -.3, 17.3, -2.9, .9 }, { 14.333, 0, 20.5, -3.2, 1.15 }, { 14.717, 0, 20.3, -3.8, 1.5 }, { 15.317, 0, 19.9, -3.8, 1.8 } } do choque(t, q[1], i, W(q[2], q[3], q[4]), q[5], "despertar") if tr(t, q[1], q[1] + .05) then capa_(BL, .55, 5) end end
		if mal then
			local b = W(0, 19.6, -1.6) local u = t - 15.86
			if u < 0 then lineas(t, 8, .5, P(255, 120, 110), 1.2) elseif u < .75 then
				if u < .05 then capa_(BL, 1, 3) tinta(t, 4, P(200, 0, 20), .5, .45, 1.3) elseif u < .10 then capa_(P(190, 0, 24), .8, 5) end
				tajo(u / .5, 1, b, 13, -40, 130, P(255, 46, 60), 1) tajo(u / .6 - .04, 2, b, 10, 120, -30, BL, .9) I.golpe({ p = b, d = S.raiz:VectorToWorldSpace(V(0, .3, 1)), fz = 1.7, z = 5 }, u, cam) end
			local v = t - 16.72 if v > 0 then onda(W(.1, 16, 4.2), 2 + 16 * fuera(v / .5), 4, P(255, 214, 190), .1 + 1.6 * v) for i = 1, 26 do local a = h(i, 9) * 6.283 local r = 2 + 7 * h(i, 10) F.cartel("gotas", W(.1 + cos(a) * r * v * 1.5, 16 + (12 + 9 * h(i, 11)) * v - 34 * v * v, 4.2 + sin(a) * r * v * 1.5), .5, 1.5, { h(i, 12) * 4 // 1 * 128, 0, 128, 512 }, BL, .1 + v, (h(i, 13) - .5) * 60, 1.8) end end
			capa_(NE, .75 * ss(16.8, 17.02, t), 17)
		end
		recuerdo(t, if t < 15 then 14 elseif t < 15.7 then 15 else 15.7, if t < 15 then 15 elseif t < 15.7 then 15.7 else 17.6)
	elseif t < 20.02 then -- 5 · sigue flotando y debajo se le abre el dibujo del infinito
		ambiente("sena", -.04) local u = t - 17.02 local k = fuera(u / 1.1)
		F.piso("gj_mandala", S.raiz * CF(0, 13.2, 0) * A(0, t * .30, 0), 25 * k, CIA, .12) F.piso("gj_mandala", S.raiz * CF(0, 11.4, 0) * A(0, -t * .5, 0), 40 * k, P(110, 120, 255), .45) F.piso("gj_mandala", S.raiz * CF(0, 14.6, 0) * A(0, -t * .8, 0), 12 * k, BL, .25)
		F.piso("halo", S.raiz * CF(0, 12.6, 0), 34 * k, P(70, 150, 255), .35)
		for i = 1, 16 do local a = i / 16 * 6.283 + t * .3 local r = 12.3 * k local b = 13.2 F.cinta(W(cos(a) * r, b, sin(a) * r), V(0, 2, 0), W(cos(a + .5) * r * .5, b + 5 + 2 * sin(t * 2 + i), sin(a + .5) * r * .5), V(0, 1, 0), .30, .02, if i % 2 == 0 then CIA else VIO, .35, 2) end
		for i = 0, 1 do local a = t * 1.9 + i * pi local p = pos + V(cos(a) * 5.4, .6 + .5 * sin(t * 2 + i), sin(a) * 5.4) orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .85 * ss(18, 18.6, t), t, 1, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
		polvillo(cam, t, 30, CIA, 1, 260, 6) nubes3(cam, t, 5, 10, 20, 9, P(150, 170, 255), .22, 270, 2) G.borde(o, CIA, .1, .05)
		if t > 18 then flash(16, .55 * (1 - ss(18, 18.4, t)), CIA) end capa_(NE, 1 - ss(17.02, 17.5, t), 17) flash(18, ss(19.8, 20.02, t), P(236, 255, 220))
	elseif t < 22.5 then -- 6 · hojas con rocío
		G.borde(o, nil, nil) ambiente("claro") local u = t - 20.02
		lam("gj_nube", 4, 3.0 - .2 * u, 1, P(190, 232, 130), .5 + .05 * u, .2) capa_(P(110, 170, 60), .25, 4) spr("radial", 5, 3, .4, .82, .1, t * 6, P(255, 250, 190))
		spr("gj_hoja", 6, .75, .55, .20 - .02 * u, .22, 12 + 4 * sin(t * 1.2), P(120, 170, 90)) spr("gj_hoja", 7, 1.42 + .05 * u, 1, .53, .50 + .012 * sin(t * 2), -3 + 3 * sin(t * 1.5))
		local v = t - 21.75 if v > 0 then spr("halo", 8, .10, .9, .53, .80 + 1.1 * v * v, 0, BL) spr("estallido", 8, .10, .9, .53, .80 + 1.1 * v * v, 0, BL, { 512, 512, 512, 512 }) end
		chispea(t, 16, 1, 90, P(244, 255, 214)) flash(18, 1 - ss(20.02, 20.4, t), P(236, 255, 220)) flash(18, ss(22.3, 22.5, t), BL)
	elseif t < 27 then -- 7 · la mariposa entre las flores
		ambiente("claro") local u = t - 22.5
		lam("gj_nube", 4, 2.2 - .10 * u, 1, P(255, 214, 224), .5 - .03 * u, .30) spr("radial", 5, 3, .38, .3, .12, -t * 6, P(255, 236, 214))
		for i = 1, 12 do local x = (h(i, 101) + t * .03 * (1 + h(i, 102))) % 1.2 - .1 spr("halo", 5, .10 + .20 * h(i, 103), .45, x, h(i, 104), 0, if i % 2 == 0 then P(255, 190, 214) else P(255, 240, 200)) end
		lam("gj_flor", 6, 1.12 + .03 * sin(t * .8), 1, P(235, 205, 215), .5 + .008 * sin(t * 1.1), .52, .8 * sin(t))
		local x, y = mez(.12, .62, ss(0, 4.3, u)) + .05 * sin(u * 2.1), .50 - .16 * sin(u * 1.25) - .05 * sin(u * 5) local al = abs(cos(u * 8.5 + .8 * sin(u * 2))) al = .16 + .84 * al ^ .8 local gi = 14 * cos(u * 2.1) local a = .62 + .10 * u
		for j = 2, 0, -1 do local uu = u - j * .09 local x_, y_ = mez(.12, .62, ss(0, 4.3, uu)) + .05 * sin(uu * 2.1), .50 - .16 * sin(uu * 1.25) - .05 * sin(uu * 5) local op = if j == 0 then 1 else .22 / j
			for i = -1, 1, 2 do local w = a * .5 * al / razon() local c, s_ = cos(rad(gi)), sin(rad(gi)) F.pantalla("gj_mari", 8, if j == 0 then BL else CIA, 1 - op, { r = if i < 0 then { 0, 0, 512, 1024 } else { 512, 0, 512, 1024 }, w = w, h = a, x = x_ + i * w * .5 * c, y = y_ + i * w * .5 * razon() * s_, rot = gi }) end end
		spr("halo", 7, a * 1.5, .5, x, y, 0, P(110, 200, 255)) for i = 1, 14 do local v = (t * 1.1 + h(i, 111)) % 1 local uu = u - v * .9 spr("estallido", 9, .05 * (1 - v), 1 - v, mez(.12, .62, ss(0, 4.3, uu)) + .05 * sin(uu * 2.1) + (h(i, 112) - .5) * .08, .50 - .16 * sin(uu * 1.25) + .16 * v + (h(i, 113) - .5) * .1, 0, CIA, { 0, 512, 512, 512 }) end
		flash(18, 1 - ss(22.5, 22.95, t), BL) flash(18, .4 * (1 - ss(24.7, 25.1, t)) * (t > 24.7 and 1 or 0), P(255, 230, 240)) flash(18, ss(26.8, 27, t), P(255, 240, 200))
	elseif t < 30 then -- 8 · agua dorada: cae la gota y se abren los aros
		ambiente("claro") local u = t - 27
		lam("gj_agua", 4, 1.16 + .10 * u, 1, nil, .5, .5, 1.5 * u) spr("halo", 5, 1.5, .45, .5, .5, 0, ORO)
		for i = 0, 5 do local v = t - 28.5 + .0 - i * .16 if v > 0 and v < 1.5 then local r = .1 + 2.2 * fuera(v / 1.5) F.pantalla("aro", 6, P(255, 244, 206), .1 + .9 * v / 1.5, { r = TODO, w = r * 1.5 / razon(), h = r * .62, x = .5, y = .5 }) end end
		local v = 28.5 - t if v > 0 and v < .5 then spr("gotas", 7, .22, 1, .5, .5 - 2.4 * v * v - .5 * v, 0, BL, { 512, 0, 128, 512 }, .3) end
		chispea(t, 26, 1, 120, P(255, 246, 206)) if t > 28.5 then flash(18, .8 * (1 - ss(28.5, 28.95, t)), P(255, 244, 210)) end flash(18, 1 - ss(27, 27.4, t), P(255, 240, 200)) flash(18, ss(29.8, 30, t), BL)
	elseif t < 34 then -- 9 · de lejos: flota altísimo sobre la ciudad, a contraluz
		ambiente("dorado") local u = t - 30 local s = pos + (pos - cam.Position).Unit * 40 sol(s, 8 + (t > 31.7 and 5 * (1 - ss(31.7, 32.6, t)) or 0), t, ORO, 1)
		for i = 1, 16 do local a = i / 16 * 6.283 + t * .10 local r = 15 + 5 * h(i, 5) humo(pos + V(cos(a) * r, -3 + 3 * h(i, 6) + sin(t + i) * .4, sin(a) * r), 8 + 5 * h(i, 7), i, .45, h(i, 8) * 30, P(255, 226, 190)) end
		for i = 1, 3 do local a = t * (.7 + .2 * i) + i * 2 F.cartel("aro", pos + V(0, -.5 + .5 * i, 0), 9 + 3 * i, 3 + i, nil, if i == 2 then CIA else P(255, 240, 200), .45, 8 * sin(a), 1.7) end
		F.piso("gj_mandala", CF(pos - V(0, 4.2, 0)) * A(0, t * .5, 0), 13, P(255, 236, 190), .35) G.borde(o, P(255, 244, 214), 0, .07)
		local v = t - 31.7 if v > 0 and v < 1.4 then for i = 0, 2 do local r = 6 + 70 * fuera((v - i * .12) / 1.2) if v > i * .12 then F.cartel("aro", pos, r, r, nil, if i == 1 then CIA else BL, .1 + .9 * (v / 1.4), i * 40, 2) end end lineas(t, 8, .55 + .45 * min(1, v * 1.6), P(255, 246, 220), 1.1) flash(18, .85 * (1 - ss(0, .45, v)), P(255, 248, 224)) end
		polvillo(cam, t, 34, ORO, 1, 300, 8) flash(18, 1 - ss(30, 30.45, t), BL) flash(18, ss(33.82, 34, t), P(255, 246, 224))
	elseif t < 40 then -- 10 · se ríe. El poder se le prende alrededor
		local u = t - 34 ambiente("dorado") fondo("gj_nube", cam, 80, 1.35 - .02 * u, 1, BL, 0, 1.05, .02 * sin(t * .4), .06) sol(cam.Position + cam.LookVector * 70 + V(0, 5, 0), 7, t, ORO, .85)
		local k = ss(36, 38.6, t) aura(o, cam, t, { piso = pos.Y - 3.4, e = 1.05, k = .35 + .65 * k, sinfrente = true })
		for i = 0, 1 do local a = -.5 + i * (pi + 1) + .3 * sin(t * 1.3) local s_ = if i == 0 then -1 else 1 local p = pos + cam.RightVector * s_ * (3.9 + .3 * sin(t * 2 + i)) + cam.UpVector * (.8 + .35 * sin(t * 1.7 + i * 2)) + cam.LookVector * 1.2 orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .95 * k * (1 + .08 * sin(t * 30)), t, k, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) if k > .5 and floor(t * 9 + i) % 3 == 0 then chispazo(p, pos + V(0, 1.2, 0), 6, .9, t, .10, if i == 0 then CIA else ROJ, k, 77 + i) end end
		nubes3(cam, t, 7, 7, 30, 12, P(255, 228, 200), .30, 330, 3) polvillo(cam, t, 34, if t > 37 then CIA else ORO, 1, 340, 7)
		flash(18, 1 - ss(34, 34.45, t), P(255, 246, 224)) flash(18, .45 * (1 - ss(35.35, 35.7, t)) * (t > 35.35 and 1 or 0), P(255, 240, 200)) flash(18, ss(39.86, 40, t), BL)
	else -- 11 · estira la mano, agarra la luz y se apaga todo
		ambiente("sena", -.05) fondo("gj_nube", cam, 80, 1.3, 1 - ss(40.1, 40.5, t), P(210, 190, 255), 0, 1) fondo("gj_vacio", cam, 85, 1.5, 1, BL, t * 20, 1.2)
		local m = o.cf[3] * V(0, -1.15, 0) barrido("P", t, "despertar") aura(o, cam, t, { piso = pos.Y - 3.4, e = 1.1, sinfrente = true })
		orbe("gj_morado", m + cam.LookVector * -.2, .25 + 1.1 * ss(40.05, 40.5, t), t, 1 - ss(40.7, 40.9, t), VIO, 1) lineas(t, 8, .25, P(226, 214, 255), 1.1)
		for i = 1, 14 do local a = i / 14 * 6.283 + t * 3 local q = m + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * 7 * (1 - ss(40, 40.5, t) * .8) F.cinta(q, (m - q) * .5 + cam.UpVector * sin(a * 3), m, (m - q) * .3, .02, .22, if i % 2 == 0 then CIA else ROJ, .25, 2) end
		flash(18, 1 - ss(40, 40.2, t), BL) if tr(t, 40.44, 40.50) then flash(18, .8, BL) end
		local v = ss(40.62, 41.0, t) for i = 0, 3 do local e = i % 2 == 0 F.pantalla("", 17, NE, 0, { w = if e then .56 * v else 1, h = if e then 1 else .56 * v, x = if i == 0 then .28 * v elseif i == 2 then 1 - .28 * v else .5, y = if i == 1 then .28 * v elseif i == 3 then 1 - .28 * v else .5 }) end
		if t > 41.0 then capa_(NE, 1, 17) local w = t - 41.25 if w > 0 then spr("gj_mandala", 19, .5 + 2.6 * w, 1 - ss(.25, .5, w), .5, .5, 90 * w, CIA) spr("estallido", 19, .3 + 5 * w, 1 - ss(.3, .5, w), .5, .5, 40 * w, BL, { 0, 512, 512, 512 }) flash(20, ss(41.6, 41.78, t), P(226, 240, 255)) end end
	end
	F.fin()
end
