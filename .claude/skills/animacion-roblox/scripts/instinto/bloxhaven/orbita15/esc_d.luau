----------------------------------------------------------------- 1 · EL DESPERTAR (41,8 s): flota, y le pasa todo por delante. Los recuerdos son él mismo, con su propia skin
-- Cada lugar está armado de verdad: mar que refleja, nubes con volumen, pasto, flores, hojas. La cámara se mueve por adentro
function M.despertar(t)
	F.ini() gasto = 0 S.t = t
	Q.pint = false
	local cam = encuadre("despertar", t, .010 + sacude(t, 15.86, .5, .5) + sacude(t, 16.72, .5, .5) + sacude(t, 31.7, .55, .9) + sacude(t, 40.44, .8, .6))
	S.viento = V(.5, .7, .3)
	pon("despertar", "P", t)
	local o = S.act.P
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local pos = o.cf[1] and o.cf[1].Position or W(0, 16, 0)
	local agua = (t >= 5 and t < 9.4) or (t >= 14.05 and t < 17.02) or t >= 34 luz(1, pos + V(0, 3, 0), ORO, 26, if agua then .25 else 1.1) luz(2, pos - V(0, 4, 0), CIA, 14, if agua then .1 else .5)
	local sil = tr(t, 5, 5.55) or tr(t, 8.2, 8.9) or tr(t, 15.86, 15.98) or tr(t, 14.3, 14.36) or tr(t, 15.28, 15.36)
	if sil ~= (o.sil == true) then C.silueta(o, sil) end
	local NUB = P(236, 176, 146)
	if t < 2 then -- 0 · negro. Los párpados se abren y entra la luz
		ambiente("oscuro", -.10 * (1 - ss(.6, 1.9, t)))
		sol(cam * V(-6, 3.4, -14), 1.2, t, ORO, ss(.5, 1.6, t)) polvillo(cam, t, 26, ORO, ss(.4, 1.2, t), 640, 2)
		capa_(NE, .55 * (1 - ss(.4, 1.7, t)), 6)
		local a = .02 + .10 * ss(.35, .7, t) - .07 * ss(.75, .95, t) + .62 * ss(1.05, 1.9, t) -- abre, parpadea y abre del todo
		for i = -1, 1, 2 do F.pantalla("", 15, NE, 0, { w = 1.1, h = .6, x = .5, y = .5 + i * (a * .5 + .3) }) F.pantalla("halo", 15, NE, .1, { r = TODO, w = 1.9, h = .34, x = .5, y = .5 + i * (a * .5 + .02) }) end
		flash(19, ss(1.72, 1.98, t), P(255, 248, 228))
	elseif t < 5 then -- 1 · vuela entre nubes doradas hacia el sol
		ambiente("claro") local u = t - 2 C.mover(o, nil) Au.contorno(o, cam, nil)
		local c = Q.cam(W(6 * sin(u * .5), 40 - 2.2 * u, 60 - 26 * u), W(0, 44, -200), 58, 5 - 4 * u) local s = W(0, 92, -480)
		s = Q.cielo(c, 620, 1.3, 1, nil, 1.0, 0, .05) sol(s, 34, t, ORO, 1) Q.mar(t, -6, s)
		for i = 1, 4 do local e = if i % 2 == 0 then 1 else -1 Q.banco("v" .. i, W(e * (34 + 10 * i), 20 + 7 * i, 10 - 42 * i), V(46, 22, 40), 2.4, NUB:Lerp(P(255, 196, 150), h(i, 3)), 1.7) end Q.banco("vp", W(0, 10, -70), V(150, 6, 150), 3.4, NUB, 2.2)
		nubes3(c, t, 6, 10, 26, 9, P(240, 190, 160), .26, 71, 1) polvillo(c, t, 34, P(255, 236, 190), 1, 80, 3)
		for i = 1, 6 do local g = s + (c.Position - s) * .86 + V((i - 3.5) * 16, 24, 0) F.tramo(s, (g - s) * .3, g, (g - s) * .3, 8, 14 + 10 * h(i, 4), ORO, .80 + .08 * sin(t + i), 1.3, 2) end
		flash(18, 1 - ss(2, 2.55, t), P(255, 248, 228)) flash(18, ss(4.84, 5, t), P(255, 246, 224))
	elseif t < 9.4 then -- 2 · su propio recuerdo: viene corriendo por el agua, saluda, y estira la mano al sol
		ambiente("dorado") local fl = (cam.LookVector * V(1, 0, 1)).Unit
		memoria(cam, t, 16, 1) sol(Q.sp, if t < 8.2 then 30 else 34 + 12 * ss(8.6, 9.4, t), t, ORO, 1)
		local a, b = if t < 6.12 then 5 elseif t < 8.2 then 6.12 else 8.2, if t < 6.12 then 6.12 elseif t < 8.2 then 8.2 else 9.4
		if t < 6.12 then
			for k = 0, 8 do local u = t - (4.92 + .155 * k) if u > 0 and u < .75 then local p = W(if k % 2 == 0 then .5 else -.5, 16.05, 6.0 - 1.55 * k)
				if F.nace("paso" .. k, u) then F.suelta("chorro", CF(p), V(.8, .2, .8), 7, P(255, 240, 214), .45, .8) end
				for i = 0, 1 do F.aro3(CF(p), .4 + (2.6 + i) * fuera((u - i * .08) / .7), .14 * (1 - u), BL, .1 + 1.2 * u, 2) end
				for i = 1, 9 do local q = h(i, k + 3) * 6.283 local y = (3.2 + 2 * h(i, k + 4)) * u - 9 * u * u if y > 0 then F.malla("bola", CF(p + V(cos(q) * 3 * u, y, sin(q) * 3 * u)), V(.13, .20, .13) * (.6 + h(i, 5)), P(255, 244, 214), 0, NEON) end end end end
			fantasmas("despertar", t, 5.02, .55, .055)
		elseif t < 8.2 then
			fantasmas("despertar", t, 6.14, 0, .05) local m = o.cf[3] * V(0, -1.1, 0) brillo(m, .9 + .2 * sin(t * 20), P(255, 240, 200), .35, 2) barrido("P", t, "despertar")
			F.emite("recV", "vapor", CF(pos - V(0, 2, 0) + fl * 1.5), V(5, 1, 3), 14, ORO, 1.7, .7) F.emite("recB", "brasa", CF(pos - V(0, 2, 0)), V(7, 1, 7), 18, P(255, 226, 150), .9)
			for i = 0, 2 do local u = (t * .5 + i / 3) % 1 F.aro3(CF(pos.X, W(0, 16.06, 0).Y, pos.Z), .8 + 6 * u, .16 * (1 - u), BL, .2 + .8 * u, 1.8) end
		else
			fantasmas("despertar", t, 8.2, 0, .05) local s, m = Q.sp, o.cf[3] * V(0, -1.1, 0) local k = ss(8.7, 9.1, t) local v = (s - m).Unit
			for i = 1, 12 do local a_ = i / 12 * 6.283 + t local x = (cam.RightVector * cos(a_) + cam.UpVector * sin(a_)) local q = m + x * (.5 + .4 * h(i, 5)) local e = m + v * 40 + x * (5 + 5 * h(i, 6)) F.tramo(q, v * 8, e, v * 12, .04, 2.6, P(255, 232, 180), 1 - .5 * k, 1.7, 2) end
			brillo(m, 1.6 * k, BL, .1, 2.6) for i = 1, 3 do F.aro3(Vo.hacia(m + v * i * .7 * k, v), (.5 + .35 * i) * k, .06, if i == 2 then ORO else BL, .15, 2.6, .3, t * 4 * i) end F.emite("manoC", "chupa", CF(m), V(5, 5, 5), 34 * k, P(255, 232, 170), .8)
		end
		recuerdo(t, a, b)
	elseif t < 14.05 then -- 3 · flota boca arriba sobre la ciudad, bañado en luz
		fantasmas("despertar", t, 9.4, 0, .05) ambiente("dorado") local u = t - 9.4
		local p = cam * V(-13, 7, -18) sol(p, 1.7, t, ORO, 1)
		for i = 1, 8 do local a = -1.0 + i * .16 + .05 * sin(t * .6 + i) local q = p + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * (26 + 6 * h(i, 3)) + cam.LookVector * (2 + 9 * h(i, 5)) F.tramo(p, (q - p) * .33, q, (q - p) * .33, .3, 3.0 + 2.4 * h(i, 4), P(255, 226, 164), .70 + .12 * sin(t * 1.4 + i * 2), 1.5, 2) end
		F.emite("cama", "nubecita", CF(pos - V(0, 7, 0)), V(34, 3, 34), 7, NUB, 1.0, .75) F.emite("jiron", "nubecita", cam * CF(0, 0, -8), V(22, 12, 3), 2, NUB, .7, .35) polvillo(cam, t, 34, ORO, 1, 220, 5)
		for i = 1, 3 do F.aro3(CF(pos) * A(.35 * sin(t * .7 + i * 2), 0, .4 * cos(t * .6 + i)), 3.4 + .9 * i, .20, if i == 2 then CIA else P(255, 236, 190), .2, 2.2, .38, t * (.9 + .3 * i) * (if i == 2 then -1 else 1)) F.aro3(CF(pos) * A(.35 * sin(t * .7 + i * 2), 0, .4 * cos(t * .6 + i)), 3.4 + .9 * i, .06, BL, 0, 3, .5, t * (.9 + .3 * i) * (if i == 2 then -1 else 1) + .3) end
		F.emite("oroB", "brasa", CF(pos - V(0, 2, 0)), V(9, 1, 9), 26, P(255, 220, 140), 1) F.emite("oroV", "vapor", CF(pos - V(0, 1.5, 0)), V(6, .5, 6), 14, ORO, 1.6, .6)
		G.borde(o, P(255, 238, 196), .15, .05)
		flash(18, 1 - ss(9.4, 9.9, t), P(255, 246, 224)) flash(18, ss(13.85, 14.05, t), BL)
	elseif t < 17.02 then -- 4 · el recuerdo malo: pelea, y pierde
		G.borde(o, nil, nil) fantasmas("despertar", t, 15.7, 0, .05)
		local mal = t >= 15.7 ambiente(if mal then "sena" else "dorado") memoria(cam, t, 16, 1, if mal then P(34, 26, 74) else nil, if mal then P(116, 92, 190) else nil) sol(Q.sp, 26, t, if mal then VIO else ORO, if mal then .55 else 1)
		barrido("P", t, "despertar")
		for i, q in { { 14.083, -.3, 17.3, -2.9, .9 }, { 14.333, 0, 20.5, -3.2, 1.15 }, { 14.717, 0, 20.3, -3.8, 1.5 }, { 15.317, 0, 19.9, -3.8, 1.8 } } do choque(t, q[1], i, W(q[2], q[3], q[4]), q[5], "despertar") if tr(t, q[1], q[1] + .05) then capa_(BL, .55, 5) end
			local v = t - q[1] if v > 0 and v < .7 then for k = 0, 1 do F.aro3(CF(W(q[2], 16.06, q[4])), .5 + (7 + 2 * k) * fuera((v - .06 * k) / .7), .30 * (1 - v / .7), BL, v / .7, 2) end if F.nace("agua" .. i, v) then F.suelta("falda", CF(W(q[2], 16.2, q[4])), V(2, .2, 2), 14, P(255, 240, 220), .8, .8) end end end
		if mal then
			local b = W(0, 19.6, -1.6) local u = t - 15.86
			if u < 0 then lineas(t, 8, .5, P(196, 170, 255), 1.2) elseif u < .75 then
				if u < .05 then capa_(BL, 1, 3) tinta(t, 4, P(70, 30, 190), .5, .45, 1.3) elseif u < .10 then capa_(P(60, 24, 160), .8, 5) end
				local g = CF(b) * (cam - cam.Position) Q.tajo3(u / .5, g * A(rad(72), 0, rad(-34)), 5.6, -.4, 2.6, P(134, 90, 255), 1.3) Q.tajo3(u / .6 - .04, g * A(rad(80), 0, rad(40)), 4.6, 2.6, -2.4, CIA, .9) Q.estampida(b, u / .6, 9, P(170, 130, 255), VIO)
				I.golpe({ p = b, d = S.raiz:VectorToWorldSpace(V(0, .3, 1)), fz = 1.7, z = 5 }, u, cam) end
			local v = t - 16.72 if v > 0 then local e = W(.1, 16.05, 4.2) onda(e, 1 + 8 * fuera(v / .5), 4, P(214, 206, 255), .1 + 1.6 * v) F.polvareda("caida", v, e, 1.6, P(200, 196, 236)) for i = 1, 34 do local a = h(i, 9) * 6.283 local r = 2 + 7 * h(i, 10) F.malla("bola", CF(W(.1 + cos(a) * r * v * 1.5, 16 + (12 + 9 * h(i, 11)) * v - 34 * v * v, 4.2 + sin(a) * r * v * 1.5)), V(.2, .42, .2) * (.5 + h(i, 12)), P(206, 214, 255), .1, NEON) end end
			capa_(NE, .75 * ss(16.8, 17.02, t), 17)
		end
		recuerdo(t, if t < 15 then 14 elseif t < 15.7 then 15 else 15.7, if t < 15 then 15 elseif t < 15.7 then 15.7 else 17.6)
	elseif t < 20.02 then -- 5 · sigue flotando y debajo se le abre el dibujo del infinito, en varios pisos
		ambiente("sena", -.04) local u = t - 17.02 local k = fuera(u / 1.1)
		F.mandala3(S.raiz * CF(0, 12.4, 0), 12.5, t, k, CIA, VIO) F.mandala3(S.raiz * CF(0, 9.6, 0), 19, -t * .7, ss(.1, 1.0, u), P(100, 120, 255), CIA) F.mandala3(S.raiz * CF(0, 20.5, 0), 5.5, t * 1.3, ss(.35, 1.3, u), P(196, 214, 255), CIA, true)
		F.columna3(W(0, 9, 0), 8, 26, t, .9 * k, P(110, 150, 255)) F.piso("halo", S.raiz * CF(0, 12.2, 0), 34 * k, P(70, 120, 255), .55)
		for i = 1, 14 do local a = i / 14 * 6.283 + t * .3 local r = 12.3 * k local b, e = W(cos(a) * r, 12.8, sin(a) * r), W(cos(a + .9) * r * .4, 18.5 + 2 * sin(t * 2 + i), sin(a + .9) * r * .4) F.tramo(b, V(0, 3, 0), e, V(0, 1.5, 0), .30, .03, if i % 2 == 0 then CIA else VIO, .25, 2.2) end
		for i = 0, 1 do local a = t * 1.9 + i * pi local p = pos + V(cos(a) * 5.4, .6 + .5 * sin(t * 2 + i), sin(a) * 5.4) orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .85 * ss(18, 18.6, t), t, 1, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) end
		F.emite("manB", "brasa", CF(W(0, 12.6, 0)), V(20, .5, 20), 44 * k, CIA, 1.2) F.emite("manR", "raya", CF(W(0, 12, 0)), V(22, .5, 22), 40 * k, P(170, 190, 255), 1.6) F.emite("manE", "electro", CF(pos), V(4, 3, 4), 9, P(190, 220, 255), 1)
		polvillo(cam, t, 26, CIA, 1, 260, 6) G.borde(o, CIA, .1, .05)
		if t > 18 then flash(16, .55 * (1 - ss(18, 18.4, t)), CIA) end capa_(NE, 1 - ss(17.02, 17.5, t), 17) flash(18, ss(19.8, 20.02, t), P(236, 255, 220))
	elseif t < 22.5 then -- 6 · una rama con rocío, a contraluz
		G.borde(o, nil, nil) C.mover(o, nil) Au.contorno(o, cam, nil) ambiente("claro") local u = t - 20.02
		local c = Q.cam(W(-1.1 + .5 * u, 30.4 - .1 * u, 7.4 - .35 * u), W(.15, 30.75, 0), 42, -2 + u)
		liso(c, 90, P(58, 92, 44)) for i = 1, 60 do local d = 24 + 34 * h(i, 81) local p, a = c * CF((h(i, 82) - .5) * d * 1.3, (h(i, 83) - .5) * d * .8, -d) F.cartel("halo", p.Position, d * (.10 + .24 * h(i, 84)), d * (.10 + .24 * h(i, 84)), nil, if i % 4 == 0 then P(255, 236, 160) elseif i % 4 == 1 then P(150, 190, 80) elseif i % 4 == 2 then P(40, 78, 38) else P(96, 146, 62), .30 + .4 * h(i, 85), 0, 1) end -- fondo fuera de foco
		local s = W(6, 38, -26) sol(s, 2.4, t, P(255, 250, 190), 1) for i = 1, 6 do local q = W(-7 + 2.6 * i, 20, 5) F.tramo(s, (q - s) * .33, q, (q - s) * .33, .4, 2 + 1.5 * h(i, 6), P(255, 252, 196), .82 + .06 * sin(t * 2 + i), 1.4, 2) end
		luz(1, W(2, 32, 3), P(255, 246, 206), 14, .45) luz(2, W(2, 33, -5), P(240, 255, 190), 16, .8)
		local bal = .06 * sin(t * 1.4) F.tramo(W(-6, 33.4, -1), V(3, 0, 0), W(-.6, 32.3 + bal, 0), V(1.8, -.4, 0), .34, .22, P(96, 70, 44), 0, 0, 0, true) F.tramo(W(-.6, 32.3 + bal, 0), V(1.5, -.3, 0), W(3.8, 31.4 + bal * 2, .4), V(1.2, -.6, 0), .22, .06, P(104, 78, 48), 0, 0, 0, true)
		for i, q in { { -3.4, 32.75, -.6, 158, 1.5 }, { -2.0, 32.5, .3, 200, 1.9 }, { -.9, 32.2, .1, 172, 2.2, .15 }, { .1, 32.2, .4, 188, 2.5, .19 }, { 1.0, 32.0, -.2, 152, 2.0, .13 }, { 1.9, 31.9, .3, 204, 1.9 }, { 2.7, 31.7, .1, 166, 1.7, .11 }, { 3.7, 31.4, .4, 142, 1.5 }, { -2.7, 32.7, -1.2, 20, 1.3 }, { .6, 32.2, -1.0, -24, 1.4 }, { 2.3, 31.8, -.9, 14, 1.2 } } do
			Q.hoja(CF(W(q[1], q[2] + bal * (1 + q[1] * .15), q[3])) * S.raiz.Rotation * A(.25 * sin(i * 2), .5 * sin(i * 3), rad(q[4])), q[5], q[5] * .46, P(30, 66, 26):Lerp(P(74, 108, 38), h(i, 7)), q[6], t, i) end
		local v = t - 21.75 if v > 0 then local p = W(.25, 29.6 - 9 * v * v, .5) F.malla("bola", CF(p), V(.32, .40, .32), P(240, 255, 250), .05, NEON) F.tramo(p + V(0, 1.4 * v, 0), V(0, -.3, 0), p, V(0, -.1, 0), .01, .2, BL, .3, 2) end
		polvillo(c, t, 26, P(244, 255, 190), .8, 90, 2) flash(18, 1 - ss(20.02, 20.4, t), P(236, 255, 220)) flash(18, ss(22.3, 22.5, t), BL)
	elseif t < 27 then -- 7 · la mariposa cruza el campo de flores y la cámara la sigue
		C.mover(o, nil) Au.contorno(o, cam, nil) ambiente("dorado") local u = t - 22.5
		local function vu(w) return W(-9 + 4.2 * w, 23.3 + 1.0 * sin(w * 1.25 + .6) + .30 * sin(w * 5), 1.4 * sin(w * .9)) end
		local m = vu(u) local c = Q.cam(W(-10 + 3.9 * u, 23.2 + .15 * u, 8.6 - .5 * u), vu(u + .12) + V(0, -.25, 0), 40, 2 * sin(u)) local s = W(-60, 70, -260)
		s = Q.cielo(c, 520, 1.35, 1, P(255, 226, 226), 1.0, 0, .12) sol(s, 30, t, P(255, 226, 180), 1) F.pieza("campo", "bloque", S.raiz * CF(0, 19, 0), V(900, 2, 900), P(84, 122, 58), 0, Enum.Material.Grass)
		for i = -1, 1 do Q.banco("p" .. i, W(i * 120, 44, -230), V(110, 18, 40), 2, P(255, 226, 214), 3) end
		Q.pastito(W(2, 20, -1), t, 120, 13, 131, 2.0) for i = 1, 20 do local a, r = h(i, 141) * 6.283, 1.6 + 10 * h(i, 142) ^ .7 local p = W(1 + cos(a) * r * 1.2, 20, -1.5 + sin(a) * r * .8) if (p - c.Position).Magnitude > 3 then Q.flor(p, .62 + .5 * h(i, 143), if i % 3 == 0 then P(255, 214, 230) elseif i % 3 == 1 then P(246, 128, 176) else P(255, 176, 150), t, i) end end
		Q.mari(m, (vu(u + .05) - m).Unit, t, 1.05)
		for i = 1, 16 do local L_ = 7 + 4 * h(i, 151) local w = (t / L_ + h(i, 152)) % 1 F.malla("bola", CF(W(-14 + 30 * w, 27 - 6 * w + .6 * sin(t * 2 + i), 7 - 16 * h(i, 153))) * A(t * 2 + i, t * 1.4 + i, i), V(.34, .05, .22), P(255, 190, 214), 0, LISA) end -- pétalos que se lleva el viento
		polvillo(c, t, 30, P(255, 232, 180), 1, 110, 2) flash(18, 1 - ss(22.5, 22.95, t), BL) flash(18, ss(26.8, 27, t), P(255, 240, 200))
	elseif t < 30 then -- 8 · cae la gota en el mar de luz
		C.mover(o, nil) Au.contorno(o, cam, nil) ambiente("dorado") local u = t - 27
		local c = Q.cam(W(1.5 - .6 * u, 19.4 + .5 * u, -11 + .9 * u), W(0, 17.0, 3), 46, 0) memoria(c, t, 16, 1) sol(Q.sp, 32, t, ORO, 1)
		local g = W(0, 16.05, 0) local v = 28.5 - t if v > 0 and v < .62 then local p = g + V(0, 16 * v * v + 3 * v, 0) F.malla("bola", CF(p), V(.36, .50, .36), P(255, 250, 232), 0, NEON) F.tramo(p + V(0, 1.6, 0), V(0, -.4, 0), p, V(0, -.2, 0), .01, .26, BL, .25, 2.2) end
		v = t - 28.5 if v > 0 then
			for i = 0, 5 do local w = v - i * .16 if w > 0 then F.aro3(CF(g), .2 + 17 * fuera(w / 1.7), .34 * (1 - w / 1.7) + .03, if i % 2 == 0 then BL else P(255, 226, 160), .02 + .9 * w / 1.7, 2.2) end end
			if v < .85 then for i = 1, 40 do local a = i / 40 * 6.283 local r = .4 + 2.5 * fuera(v / .5) local y = 2.9 * sin(pi * min(1, v / .85)) * (.72 + .5 * h(i, 161) * (.5 + .5 * sin(a * 7))) local s = V(cos(a), 0, sin(a)) local p = g + s * r -- lámina de agua que se abre en corona
				F.tramo(p, V(0, y * .5, 0) - s * .2, p + s * (.35 + .5 * v) + V(0, y, 0), V(0, y * .1, 0) + s * .7, r * .19, r * .10, if i % 3 == 0 then P(255, 240, 206) else P(236, 168, 104), .42 + .3 * v, .9, 0) if i % 2 == 0 then F.tramo(p, V(0, y * .5, 0) - s * .2, p + s * (.35 + .5 * v) + V(0, y, 0), V(0, y * .1, 0) + s * .7, .07, .03, BL, .1, 1.8) local q = p + s * (.5 + 2.4 * v * h(i, 163)) + V(0, y + .2 + 1.6 * h(i, 164) * sin(pi * min(1, v / .8)), 0) F.malla("bola", CF(q), V(.17, .23, .17) * (.5 + h(i, 162)), P(255, 236, 200), 0, NEON) end end F.piso("halo", CF(g + V(0, .05, 0)), 9 * fuera(v / .5), P(255, 206, 130), .4 + .6 * v) end
			if v > .5 and v < 1.2 then local w = v - .5 local y = 5 * w - 7.5 * w * w if y > 0 then F.tramo(g, V(0, y * .4, 0), g + V(0, y, 0), V(0, .1, 0), .5, .12, P(255, 244, 214), .1, 1.8) F.malla("bola", CF(g + V(0, y + .2, 0)), V(.42, .46, .42), BL, 0, NEON) end end
			if F.nace("gota", v) then F.suelta("chorro", CF(g), V(1.6, .2, 1.6), 18, P(255, 244, 220), .7, .8) F.suelta("chispazo", CF(g), V(.6, .2, .6), 22, P(255, 236, 180), .8) end flash(18, .8 * (1 - ss(28.5, 28.95, t)), P(255, 244, 210)) end
		flash(18, 1 - ss(27, 27.4, t), P(255, 240, 200)) flash(18, ss(29.8, 30, t), BL)
	elseif t < 34 then -- 9 · de lejos: flota altísimo sobre la ciudad, a contraluz
		ambiente("dorado") local s = pos + (pos - cam.Position).Unit * 60 sol(s, 3.6 + (t > 31.7 and 5 * (1 - ss(31.7, 32.6, t)) or 0), t, ORO, 1)
		for i = 1, 8 do local a = i / 8 * 6.283 + t * .08 local q = V(cos(a), 0, sin(a)) if q:Dot(((cam.Position - pos) * V(1, 0, 1)).Unit) < .25 then F.emite("ani" .. i, "nubecita", CF(pos + q * 24 + V(0, -11 + 3 * sin(i * 2), 0)), V(16, 5, 16), 3, NUB, 1.3, .9) end end
		for i = 1, 4 do local g = CF(pos) * A(.25 * sin(t * .8 + i), 0, .3 * cos(t * .7 + i * 2)) local z = t * (1.2 + .3 * i) * (if i % 2 == 0 then -1 else 1) F.aro3(g, 3 + 1.6 * i, .30, if i == 2 then CIA else P(255, 236, 190), .15, 2.2, .35, z) F.aro3(g, 3 + 1.6 * i, .09, BL, 0, 3, .5, z + .3) end
		F.mandala3(CF(pos - V(0, 4.4, 0)), 8, t, 1, P(255, 226, 164), P(255, 244, 214)) G.borde(o, P(255, 244, 214), 0, .07) F.emite("lejB", "brasa", CF(pos - V(0, 4, 0)), V(16, 1, 16), 34, P(255, 224, 150), 1.6) F.columna3(pos - V(0, 24, 0), 3.4, 40, t, .28, ORO)
		local v = t - 31.7 if v > 0 and v < 1.4 then Q.estampida(pos, v / 1.3, 36, P(255, 224, 160), P(255, 240, 206)) F.chispas("lejos", v, pos, ARR, 3.6, P(255, 230, 170), CIA) for i = 1, 40 do local a = V(h(i, 171) - .5, h(i, 172) - .5, h(i, 173) - .5).Unit local z = 4 + (10 + 26 * h(i, 174)) * fuera(v) F.tramo(pos + a * z * .7, a * z * .1, pos + a * z, a * z * .1, .03, .5 * max(0, 1 - v / 1.2), if i % 3 == 0 then BL else ORO, .1 + .7 * v, 2.4) end lineas(t, 8, .55 + .45 * min(1, v * 1.6), P(255, 246, 220), 1.1) flash(18, .85 * (1 - ss(0, .45, v)), P(255, 248, 224)) end
		polvillo(cam, t, 34, ORO, 1, 300, 8) flash(18, 1 - ss(30, 30.45, t), BL) flash(18, ss(33.82, 34, t), P(255, 246, 224))
	elseif t < 40 then -- 10 · se ríe. El poder se le prende alrededor
		local u = t - 34 ambiente("dorado") local ka = ss(35.8, 38.4, t) sol(Q.cielo(cam, 420, 1.35 - .02 * u, 1, BL:Lerp(P(120, 110, 220), .75 * ka), 1.0 - .1 * ka, .02 * sin(t * .4), .06), 24, t, ORO, .85 - .6 * ka)
		for i = -1, 1 do Q.banco("r" .. i, cam.Position + cam.LookVector * 110 + cam.RightVector * i * 62 - V(0, 18, 0), V(54, 12, 30), 2.4, NUB:Lerp(P(110, 100, 190), .7 * ka), 1.9) end F.emite("rCama", "nubecita", CF(pos - V(0, 9, 0)), V(46, 3, 46), 7, NUB, 1.3, .8)
		local k = ss(36, 38.6, t) aura(o, cam, t, { piso = pos.Y - 3.4, e = 1.05, k = .30 + .70 * k, sinfrente = true })
		for i = 0, 1 do local s_ = if i == 0 then -1 else 1 local p = pos + cam.RightVector * s_ * (3.9 + .3 * sin(t * 2 + i)) + cam.UpVector * (.8 + .35 * sin(t * 1.7 + i * 2)) + cam.LookVector * 1.2 orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .78 * k * (1 + .05 * sin(t * 30)), t, k, if i == 0 then P(60, 140, 255) else ROJ, if i == 0 then 1 else -1) if k > .5 and floor(t * 9 + i) % 3 == 0 then chispazo(p, pos + V(0, 1.2, 0), 6, .9, t, .10, if i == 0 then CIA else ROJ, k, 77 + i) end end
		polvillo(cam, t, 34, if t > 37 then CIA else ORO, 1, 340, 7)
		flash(18, 1 - ss(34, 34.45, t), P(255, 246, 224)) flash(18, .45 * (1 - ss(35.35, 35.7, t)) * (t > 35.35 and 1 or 0), P(255, 240, 200)) flash(18, ss(39.86, 40, t), BL)
	else -- 11 · estira la mano, agarra la luz y se apaga todo
		ambiente("sena", -.05) fondo("gj_vacio", cam, 420, 1.5, 1, BL, t * 20, 1.2) fondo("gj_nube", cam, 400, 1.3, 1 - ss(40.1, 40.5, t), P(210, 190, 255), 0, 1) estrellas(cam, t, 50, ss(40.1, 40.5, t), 540)
		local m = o.cf[3] * V(0, -1.15, 0) barrido("P", t, "despertar") aura(o, cam, t, { piso = pos.Y - 3.4, e = 1.1, sinfrente = true })
		orbe("gj_morado", m + cam.LookVector * -.2, .2 + .75 * ss(40.05, 40.5, t), t, 1 - ss(40.7, 40.9, t), VIO, 1) lineas(t, 8, .25, P(226, 214, 255), 1.1)
		for i = 1, 16 do local a = i / 16 * 6.283 + t * 3 local q = m + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * 7 * (1 - ss(40, 40.5, t) * .8) + cam.LookVector * (h(i, 181) * 5 - 1) F.tramo(q, (m - q) * .5 + cam.UpVector * sin(a * 3), m, (m - q) * .3, .02, .22, if i % 2 == 0 then CIA else ROJ, .2, 2.4) end
		flash(18, 1 - ss(40, 40.2, t), BL) if tr(t, 40.44, 40.50) then flash(18, .8, BL) end
		local v = ss(40.62, 41.0, t) for i = 0, 3 do local e = i % 2 == 0 F.pantalla("", 17, NE, 0, { w = if e then .56 * v else 1, h = if e then 1 else .56 * v, x = if i == 0 then .28 * v elseif i == 2 then 1 - .28 * v else .5, y = if i == 1 then .28 * v elseif i == 3 then 1 - .28 * v else .5 }) end
		if t > 41.0 then capa_(NE, 1, 17) local w = t - 41.25 if w > 0 then spr("estallido", 19, .3 + 5 * w, 1 - ss(.3, .5, w), .5, .5, 40 * w, BL, { 0, 512, 512, 512 }) spr("halo", 19, .2 + 7 * w, 1 - ss(.3, .5, w), .5, .5, 0, CIA) flash(20, ss(41.6, 41.78, t), P(226, 240, 255)) end end
	end
	F.fin()
end
