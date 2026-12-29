----------------------------------------------------------------- 3 · LA OTRA ULTI: blanco, negro y el fuego gigante
M.FIN.ulti2 = 27.6
AMB.negro = { amb = P(50, 52, 74), ext = P(50, 52, 74), bri = .5, tinte = P(240, 244, 255), con = .22, sat = -.40, fog = P(0, 0, 0), fin = 2400, bloom = .85, um = 1.1, vacio = true, burb = P(0, 0, 1) }
AMB.bn = { amb = P(30, 30, 36), ext = P(30, 30, 36), bri = .25, tinte = BL, con = .40, sat = -1, fog = P(0, 0, 0), fin = 2400, bloom = .9, um = 1.1, vacio = true, burb = P(0, 0, 0) }
local ORD = { 1, 4, 2, 5, 3, 6 }
-- fuego blanco gigante detrás del cuerpo: dos dibujos vivos por vez, ocho por segundo, y otro más grande y apagado al fondo
local function hoguera(pos, base, cam, t, alto, k, color)
	if k <= .01 then return end
	local mira = ((pos - cam.Position) * V(1, 0, 1)).Unit
	local c = floor(t * 8)
	local function una(q, z, a, w, op, col, br) F.cartel("hoguera" .. ORD[q % 6 + 1], V(pos.X, base + a * .405, pos.Z) + mira * z, w * (if h(q, 3) < .5 then -1 else 1), a, { 0, 0, 1024, 1024 }, col, 1 - op, 0, br) end
	una(c + 3, 3.2, alto * 1.42, alto * 1.5, .34 * k, color or P(150, 170, 255), 1)
	una(c // 1 + 1, 2.4, alto * 1.16, alto * 1.2, .55 * k, P(214, 222, 255), 1.2)
	una(c, 1.6, alto, alto * (.98 + .06 * h(c, 9)), k, BL, 1.8)
	F.cartel("gotas", V(pos.X, base + alto * .42, pos.Z) + mira * 4.2, alto * 2.1, alto * 1.9, { 512, 512, 256, 512 }, P(120, 146, 255), 1 - .36 * k, 0, 1)
	F.piso("halo", CF(pos.X, base + .08, pos.Z), alto * 1.6, P(196, 208, 255), 1 - .75 * k)
	F.piso("radial", CF(pos.X, base + .14, pos.Z) * A(0, t * .35, 0), alto * 1.05, BL, 1 - .55 * k)
end
local function chispas(t, pos, base, cam, n, r, alto, k, vel, sem) -- rayitas de luz que suben alrededor
	for i = 1, n do
		local L = (.5 + .6 * h(i, sem)) / (vel or 1)
		local x = t / L + h(i, sem + 1)
		local c = floor(x) local u = x - c
		local j = i + c * 53 % 911
		local a, d = h(j, sem + 2) * 6.283, r * (.25 + .75 * h(j, sem + 3))
		local ta = .5 + 1.1 * h(j, sem + 4)
		Au.gota(j % 4, V(pos.X + cos(a) * d, base + alto * (h(j, sem + 5) * .35 + u * .8), pos.Z + sin(a) * d), .34 * ta, (1.3 + 1.6 * (vel or 1) * .5) * ta, if j % 3 == 0 then P(150, 160, 255) else BL, 1 - k * min(1, u * 6) * min(1, (1 - u) * 3), 0, 1.9)
	end
end
local function palabra(img, fila, t, a, b, pos, cam, x, y, w) -- letra gigante detrás del cuerpo: entra de golpe y se corre apenas
	if t < a or t > b then return end
	local u = t - a
	local e = 1 + .42 * (1 - fuera(u / .16)) + .035 * u
	local q = pos + cam.LookVector * 7 + cam.RightVector * (x + (if x < 0 then -1 else 1) * .22 * u) + cam.UpVector * y
	local op = min(1, u / .05) * (1 - ss(b - .14, b, t))
	if u < .11 then F.cartel(img, q + cam.RightVector * .5 * (1 - u / .11), w * e * 1.03, w * e * .2575, { 0, fila * 256, 1024, 256 }, P(120, 150, 255), 1 - .5 * op, 0, 1) end
	F.cartel(img, q - cam.LookVector * .2, w * e, w * e / 4, { 0, fila * 256, 1024, 256 }, BL, 1 - op, 0, 1.15)
end
-- dónde pega cada golpe: segundo, punto, fuerza
local PEGA = { { 13.04, -.43, 4.95, -1.55, .8 }, { 13.48, -.08, 3.01, -3.5, 1 }, { 13.84, -.59, 3.88, -3.75, 1.05 }, { 14.08, .17, 3.72, -4.35, .9 }, { 14.44, .4, 4.04, -4.8, 1 }, { 14.84, 0, .61, -6.9, .9 }, { 15.15, -.05, 4.35, -6.75, 1.15 }, { 15.58, .02, 3.93, -7.6, 1.5 },
	{ 18.2, -.04, 3.1, -3.9, 1.7 }, { 18.76, -.1, 3.84, -15.5, 1.25 }, { 19.26, .14, 14.72, -15.6, 1 }, { 19.52, -1.89, 15.36, -16.3, 1 }, { 19.78, 2.0, 15.8, -15.4, 1.05 }, { 20.12, .03, 17.59, -15.75, 1.5 } }
local SECO = { [13.84] = .034, [15.15] = .034, [15.58] = .05, [18.2] = .067, [18.76] = .034, [20.12] = .05, [20.46] = .067 } -- cuadros de impacto en blanco y negro
function M.ulti2(t)
	F.ini()
	local R = S.raiz.Position
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local piso = R.Y
	local q = .015 + sacude(t, 9.7, .55, .8) + sacude(t, 20.46, 1.2, .9) + sacude(t, 21.4, .35, .35) + sacude(t, 18.2, .7, .5)
	for _, g in PEGA do q += sacude(t, g[1], .26 * g[5], .26) end
	if tr(t, 9.8, 11.7) then q += .05 * (1 - ss(10.4, 11.7, t)) end
	if tr(t, 17.1, 18.2) then q = .006 end
	local cam = encuadre("ulti2", t, q)
	S.viento = if tr(t, 9.7, 12) then V(.6, 2.6, .4) else V(.4, 1.6, .3)
	S.act.E.sincapa = tr(t, 17.1, 18.2)
	local p, e = pon("ulti2", "P", t), pon("ulti2", "E", t)
	for i = 0, 6 do if S.act["N" .. i] then C.mover(S.act["N" .. i], nil) end end
	local o, r = S.act.P, S.act.E
	G.cara(r, if t < 1.1 or tr(t, 2.17, 3.5) then "fuerza" elseif tr(t, 11.9, 13) then "fuerza" else "choque")
	local seco = false
	for a, d in SECO do if t >= a and t < a + d then seco = true end end
	local claro = tr(t, 2.17, 4.1) -- el mundo blanco
	C.silueta(o, if claro then BL elseif seco or tr(t, 9.7, 9.77) then true else false)
	C.silueta(r, claro or seco or tr(t, 15.9, 17.1))
	gasto = 0 if not seco and t < 22.56 then barrido("P", t, "ulti2") barrido("E", t, "ulti2") end
	local pos = p and p[1].Position or R
	local vel = o.vel or V(0, 0, 0) o_vel = vel
	local medio = cam.Position + cam.LookVector * max(4, (pos - cam.Position):Dot(cam.LookVector))
	luz(1, pos + (cam.Position - pos).Unit * 6 + V(0, 2, 0), P(224, 232, 255), 16, .25)
	luz(2, pos - (cam.Position - pos).Unit * 5, P(150, 176, 255), 24, 1)
	local kf, desde, paso = 0, 0, .04
	if tr(t, 1.1, 1.36) then kf = 1 - ss(1.2, 1.36, t) desde = 0 elseif tr(t, 1.6, 1.9) then kf = 1 - ss(1.72, 1.9, t) desde = 0 elseif tr(t, 16.86, 17.1) then kf = 1 desde = 15.9 paso = .02 elseif tr(t, 18.62, 18.95) then kf = 1 - ss(18.78, 18.95, t) desde = 18.62 paso = .025 elseif tr(t, 19.1, 20.46) then kf = .9 desde = C.corte("ulti2", "P", t) paso = .025 end
	fantasmas("ulti2", t, desde, if seco or claro then 0 else kf, paso)
	-- el escorzo del puño que casi no se mueve
	local gr = if tr(t, 18.18, 18.62) then 1 + .7 * (1 - ss(18.24, 18.5, t)) else 1
	miembro(o, 3, V(gr, 1 + (gr - 1) * .6, gr))

	if t < 2.17 then -- lo corre dos veces y todo se quema a blanco
		ambiente("canon", .5 * ss(1.5, 2.17, t) ^ 2)
		S.cc.Saturation = .10 - 1.1 * ss(1.4, 2.0, t)
		Au.contorno(o, cam, nil) Au.contorno(r, cam, nil)
		bruma(t, 8, 10, 24, .8, 9, P(214, 190, 214), .3, 610)
		motas(t, pos, 6, 18, P(255, 232, 214), 640)
		local u = t - .92 -- el arranque del otro: polvo y surco
		if u > 0 then polvo(W(0, .2, -15.6), u / 1.4, 14, 1.5, 9, 5, 700, P(214, 186, 170), .9) for i = 0, 7 do local w = u - .02 * i if w > 0 and w < .7 then humo(W((h(i, 71) - .5) * 1.6, .7 + w, -15 + 1.65 * i), 1.6 + 3 * fuera(w / .6), i, .2 + 1.1 * w, i * 50, P(220, 196, 180)) end end if tr(t, .92, 1.2) then lineas(t, 8, .82, BL, 1.1) end end
		for _, g in { { 1.16, -.05, 4.5, .1, -30, 70 }, { 1.66, -.5, 4.45, .7, 200, 60 } } do local w = t - g[1] + .05 if w > 0 and w < .42 then tajo(w / .42, 1, W(g[2], g[3], g[4]), 7.5, g[5], g[6], BL, .85) viento(t, g[1], 5, .035, 720, .5, BL, W(g[2], g[3], g[4]), 8) end end
		local k = ss(1.55, 2.12, t)
		for i = 1, 26 do local a = h(i, 731) * 6.283 local z = 2 + 9 * h(i, 732) Au.gota(i % 4, pos + V(cos(a) * z, -3 + 11 * k * h(i, 733) + t, sin(a) * z), .5, 3.4 * k + .1, BL, 1 - k * .9, 0, 2) end
		F.piso("radial", CF(pos.X, piso + .3, pos.Z) * A(0, t, 0), 6 + 60 * k, BL, 1 - k)
		flash(16, ss(1.75, 2.12, t) ^ 1.6)
	elseif t < 4.1 then -- tinta sobre blanco: él es sólo la línea
		ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000
		Au.contorno(o, cam, .075, NE, 0) Au.contorno(r, cam, nil)
		F.piso("halo", CF(pos.X, piso + .05, pos.Z), 6.5, P(120, 126, 150), .55)
		if e then F.piso("halo", CF(e[1].Position.X, piso + .06, e[1].Position.Z), 7, P(60, 60, 76), .45) end
		for _, g in { { 2.34, 0, 4.4, .5, -40, 80, 1 }, { 2.68, -.4, 2.7, .7, 190, 40, 2 }, { 3.04, -.5, 4.5, .9, 30, 210, 1 }, { 3.42, -.2, 4.3, 1.2, 150, -60, 2 } } do
			local w = t - g[1] + .07
			if w > 0 and w < .46 then
				tajo(w / .46, g[7], W(g[2], g[3], g[4]), 8.5, g[5], g[6], NE, 1)
				if w > .05 and w < .13 then lineas(t, 8, .72, NE, 1.12) end
				for i = 1, 7 do local a = h(i, floor(g[1] * 10)) * 6.283 local d = 1.2 + 5 * fuera(w / .4) * h(i, 741) F.cartel("estallido", W(g[2], g[3], g[4]) + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * d, .5 * (1 - w), .5 * (1 - w), { 512, 512, 512, 512 }, NE, .1 + w, 0, 1) end
			end
		end
		for i = 1, 3 do local w = t - (3.46 + .05 * i) if w > 0 and w < .5 then F.haz(W(-1.6 + i * .5, 1.1 + i * .7, 1), W(-1.6 + i * .5, 1.1 + i * .7, -5.5 * fuera(w / .25)), .07 * (1 - w * 2), NE, .1 + w * 1.6) end end
		flash(16, 1 - ss(2.17, 2.32, t)) flash(16, ss(3.98, 4.1, t), NE)
	elseif t < 5.95 then -- de espaldas, de noche
		ambiente("instinto")
		Au.contorno(r, cam, nil)
		detras(cam, medio, 26, t, P(74, 70, 150), .25)
		aura(o, cam, t, { piso = piso, vel = vel })
		bruma(t, 6, 8, 20, .8, 8, P(120, 120, 190), .35, 620) motas(t, pos, 8, 16, CE, 650)
		local vs = S.cam.ViewportSize
		local op = ss(4.35, 4.6, t) * (1 - ss(5.6, 5.85, t))
		local w = min(.62, 2 * vs.Y / vs.X)
		F.pantalla("letra2", 41, BL, 1 - op, { r = { 0, 256, 1024, 256 }, w = w, h = w * vs.X / vs.Y / 4, x = .5, y = .86 })
		flash(16, 1 - ss(4.1, 4.2, t), NE)
	elseif t < 6.6 then
		ambiente("bn") Au.contorno(o, cam, nil) Au.contorno(r, cam, nil)
		F.pantalla("", 20, NE, 0)
	elseif t < 9.7 then -- camina: el borde blanco, las gotas y las palabras
		ambiente("negro")
		local k = .45 + .55 * ss(8.6, 9.6, t)
		aura(o, cam, t, { piso = piso, vel = vel, k = k, n = 44, orbes = 5 })
		chispas(t, pos, piso, cam, 26, 13, 11, .5 * k, .7, 760)
		palabra("letra1", 0, t, 6.7, 7.82, pos, cam, -6.9, 2.2, 8.6) palabra("letra1", 1, t, 7.12, 7.82, pos, cam, 7.7, .9, 10.4)
		palabra("letra1", 2, t, 7.88, 8.84, pos, cam, 7.4, 2.4, 9.6) palabra("letra1", 3, t, 8.36, 8.84, pos, cam, -7.2, 1.0, 8.4)
		if t >= 8.9 then -- la última palabra va adelante de él
			local z, vs = t - 8.9, S.cam.ViewportSize
			local w = min(.74, 2.4 * vs.Y / vs.X) * (1 + .5 * (1 - fuera(z / .16)) + .05 * z)
			F.pantalla("letra2", 41, BL, 1 - min(1, z / .05) * (1 - ss(9.56, 9.7, t)), { r = { 0, 0, 1024, 256 }, w = w, h = w * vs.X / vs.Y / 4, x = .5, y = .80 })
		end
		for i = 0, 3 do -- cada paso late en el piso
			local w = t - (6.62 + .8 * i)
			if w > 0 and w < .75 then local b = V(pos.X + (if i % 2 == 0 then .42 else -.42), piso + .1, W(0, 0, 3.6 - 2.05 * (.8 * i + .07) - 1.1).Z) F.piso("aro", CF(b) * A(0, w, 0), 1.5 + 13 * fuera(w / .7), P(200, 214, 255), .15 + w * 1.2) F.piso("radial", CF(b + V(0, .05, 0)), 5 * (1 - w), BL, .3 + w) end
		end
		flash(16, 1 - ss(6.6, 6.75, t), NE) flash(16, ss(9.58, 9.7, t) ^ 2)
	elseif t < 11.9 then -- explota: el fuego llena la pantalla y él queda en negro
		local u = t - 9.7
		if u < .07 then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 Au.contorno(o, cam, nil) lineas(t, 8, .2, NE, 1.2) tinta(t, 9, NE, .5, .55, 1.5)
		else
			ambiente("bn")
			local k = fuera((u - .07) / .16)
			Au.contorno(o, cam, .05, BL, 0)
			hoguera(pos, piso - 1.5, cam, t, (15 + 7 * (1 - ss(.1, .9, u))) * (.5 + .5 * k), k)
			chispas(t, pos, piso, cam, 50, 9, 13, .95, 1.7, 770)
			piedras(t, 22, 5, 15, 16, P(20, 20, 26), nil, 80, 18)
			for i = 0, 2 do local w = u - .07 - .09 * i if w > 0 and w < .8 then onda(V(pos.X, piso + .1 + i * .4, pos.Z), 1 + 26 * fuera(w / .8), 3 * (1 - w), BL, .1 + w * 1.1) end end
			local w = t - 11.08 -- cierra el puño
			if w > 0 and w < .5 then local b = (p[3] * CF(0, -1.1, 0)).Position brillo(b, 5 * (1 - w * 1.6), BL, .1 + w * 1.8, 2) F.cartel("aro", b, 1 + 9 * fuera(w / .4), 1 + 9 * fuera(w / .4), nil, BL, .2 + 1.6 * w, 0, 1.4) if w < .1 then lineas(t, 8, .8, BL, 1.12) end end
			local z = t - 11.62 -- levanta la cara: un destello largo que cruza
			if z > 0 and z < .28 then Au.gota(11, p[2].Position + (cam.Position - p[2].Position).Unit * 1.4, .9 * (1 - z * 2), 9 * fuera(z / .12), BL, .05 + 2.6 * z, 90, 2.4) end
			flash(16, (1 - ss(.07, .34, u)) * .95)
		end
	elseif t < 15.9 then -- la pelea: un golpe por acento
		if seco then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 Au.contorno(o, cam, nil) Au.contorno(r, cam, nil) lineas(t, 8, .45, NE, 1.15)
		else
			ambiente("negro")
			local k = .85 - .45 * ss(12.2, 13, t)
			detras(cam, medio, 24, t, P(60, 66, 130), .45)
			hoguera(pos, max(piso - .4, pos.Y - 3.4), cam, t, 11.5, k)
			Au.contorno(o, cam, .055, BL, 0) Au.contorno(r, cam, .040, P(128, 134, 168), 0)
			chispas(t, pos, piso, cam, 30, 9, 9, .8, 1.3, 780)
		end
		if tr(t, 11.95, 12.62) then for i = 0, 3 do local w = t - (12.02 + .15 * i) if w > 0 and w < .5 then local b = W(0, .2, -15 + 2.4 * i) humo(b + V(0, .6, 0), 1 + 4 * fuera(w / .5), i, .3 + 1.3 * w, i * 60, P(150, 156, 190)) end end end
		local w = t - 14.84 -- barrida al ras
		if w > -.08 and w < .4 then local b = V(pos.X, piso + .5, pos.Z) F.piso("espiral" .. (floor(t * 24) % 4 + 1), CF(b + V(0, .1, -1)) * A(0, -t * 16, 0), 9, BL, .35 + 1.4 * max(0, w)) end
		w = t - 15.58 -- sale despedido
		if w > 0 then
			lineas(t, 8, .62 + .8 * w, BL, 1.2)
			for i = 0, 3 do local z = w - .03 * i if z > 0 then local c = CFrame.lookAt(W(0, 3.8, -8.5 - 5 * i), W(0, 3.9, -40)) F.lamina("aro", c, 2 + 11 * fuera(z / .3), 2 + 11 * fuera(z / .3), BL, .1 + 2.6 * z, 1.6) end end
			for i = 1, 9 do local z = max(15.58, t - .02 * i) local v = C.pose("ulti2", "E", z) if v then humo((S.raiz * CF(v[1], v[2], v[3])).Position, 3.4 - .22 * i, i, .25 + .08 * i, i * 70, P(190, 198, 230)) end end
			flash(16, (1 - ss(.05, .2, w)) * .85)
		end
		flash(16, 1 - ss(11.9, 12.05, t), NE)
	elseif t < 17.1 then -- de lejos: el fuego gigante y él chiquito
		ambiente("bn") S.cc.Saturation = -.85
		Au.contorno(r, cam, nil)
		local k = (1 - ss(16.86, 16.96, t))
		hoguera(pos * V(0, 1, 0) + V(R.X, 0, R.Z), piso - .6, cam, t, 31 + 3 * ss(15.9, 16.8, t), k)
		if t < 16.86 then Au.contorno(o, cam, .10, BL, 0) else Au.contorno(o, cam, nil) end
		chispas(t, R, piso, cam, 60, 24, 26, .9 * k, 1.6, 790)
		piedras(t, 26, 9, 26, 15, P(26, 27, 36), nil, 140, 30)
		for _, g in { { 16.45, -55, 8 }, { 16.95, -65, 6 } } do local w = t - g[1] if w > 0 then polvo(W(0, 0, g[2]), w / 1.2, 9, 1, g[3], 5, 800, P(170, 176, 206), .9) end end
		local w = t - 16.88 if w > 0 then F.piso("aro", CF(R.X, piso + .2, R.Z), 3 + 60 * fuera(w / .3), BL, .1 + 3.6 * w) estrella(W(0, 3, 0), 16 * (1 - w * 4), 20, BL, w * 4) for i = 1, 6 do F.haz(W((h(i, 811) - .5) * 3, .8 + i * .8, -1), W((h(i, 811) - .5) * 3, .8 + i * .8, -60 * fuera(w / .16)), .16, BL, .2 + 4 * w) end end
		flash(16, 1 - ss(15.9, 16.02, t))
	elseif t < 18.2 then -- silencio: el puño apoyado
		ambiente("bn")
		Au.contorno(o, cam, .035, BL, 0) Au.contorno(r, cam, .026, P(150, 150, 160), 0)
		luz(1, W(5, 5, -2.5), BL, 14, .55) luz(2, W(-4, 3, -3), BL, 14, .5)
		F.piso("halo", CF(W(0, .05, -2.2)), 15, P(120, 124, 140), .6)
		local b = p and (p[3] * CF(0, -1.1, 0)).Position or R
		for i = 0, 1 do local w = t - (17.42 + .42 * i) if w > 0 and w < .36 then F.cartel("aro", b, .6 + 4.4 * fuera(w / .36), .6 + 4.4 * fuera(w / .36), nil, BL, .35 + 1.8 * w, 0, 1) end end
		local k = ss(17.95, 18.18, t) for i = 1, 14 do local a = h(i, 821) * 6.283 local d = (1.4 + 3 * h(i, 822)) * (1 - .85 * k) if k > 0 then F.haz(b + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * d, b + (cam.RightVector * cos(a) + cam.UpVector * sin(a)) * (d + 1.1 * k), .05, BL, 1 - .8 * k) end end
		flash(16, 1 - ss(17.1, 17.16, t), NE)
	elseif t < 19.1 then -- la explosión del puño quieto y el talón que lo levanta
		local u = t - 18.2
		if seco then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 Au.contorno(o, cam, nil) Au.contorno(r, cam, nil) lineas(t, 8, .1, NE, 1.15) if u < .08 then tinta(t, 9, NE, .56, .5, 1.7) end
		else
			ambiente("negro")
			detras(cam, medio, 24, t, P(66, 74, 150), .35)
			if t < 18.62 then hoguera(pos, piso - .4, cam, t, 13, 1 - ss(18.45, 18.6, t)) end
			Au.contorno(o, cam, .055, BL, 0) Au.contorno(r, cam, .040, P(128, 134, 168), 0)
			for i = 0, 5 do local z = u - .035 * i if z > 0 and z < .5 then local c = CFrame.lookAt(W(0, 3.1, -4 - 2.2 * i), W(0, 3.3, -40)) F.lamina("aro", c, 1.5 + (14 - i) * fuera(z / .4), 1.5 + (14 - i) * fuera(z / .4), if i % 2 == 0 then BL else P(150, 170, 255), .05 + 2 * z, 1.7) end end
			for i = 0, 11 do local w = u - .03 * i if w > 0 then humo(W((h(i, 831) - .5) * 2.4, .7 + 1.6 * w, -4.4 - 1.05 * i), 1.8 + 4.5 * fuera(w / .6), i, .15 + w * .9, i * 40, P(206, 212, 238)) end end
			cascotes(W(0, .4, -5), u, 18, 44, 835, P(60, 62, 80))
			lineas(t, 8, .55 + .6 * u, BL, 1.15) flash(16, (1 - ss(.07, .26, u)))
			local w = t - 18.76 if w > 0 then onda(W(0, .1, -15.5), 1 + 20 * fuera(w / .5), 2.5 * (1 - w), BL, .1 + 1.4 * w) for i = 0, 3 do local z = w - .03 * i if z > 0 and z < .4 then F.piso("aro", CF(W(0, 4 + 3.4 * i, -15.6)), 1 + 9 * fuera(z / .3), BL, .15 + 2.4 * z) end end columna(cam, t, 1.3, 40, .85 * (1 - ss(.05, .34, w)), W(0, 0, -15.6)) end
		end
	elseif t < 20.46 then -- en el aire: aparece de todos lados
		if seco then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 Au.contorno(o, cam, nil) Au.contorno(r, cam, nil) lineas(t, 8, .2, NE, 1.15)
		else
			ambiente("negro")
			local baja = t > 20.17
			detras(cam, medio, 24, t * (if baja then 5 else 2.4), P(84, 96, 190), .22)
			lineas(t, 8, if baja then .55 else .80, BL, 1.2)
			Au.contorno(o, cam, .055, BL, 0) Au.contorno(r, cam, .040, P(128, 134, 168), 0)
			hoguera(pos, pos.Y - 4.6, cam, t, 10.5, if baja then 0 else .8)
			for i, g in { { 19.1, 1.1, 14.2, -14.1 }, { 19.36, -3.9, 15.4, -16.5 }, { 19.62, 1.45, 14.35, -14.3 }, { 19.92, 0, 19.2, -15.2 } } do -- donde aparece queda el hueco de luz
				local w = t - g[1] if w > 0 and w < .3 then local b = W(g[2], g[3], g[4]) F.cartel("aro", b, 2 + 8 * fuera(w / .25), 2 + 8 * fuera(w / .25), nil, P(170, 188, 255), .25 + 2.4 * w, i * 50, 1.4) end
			end
			if baja and e then local b = e[1].Position for i = 1, 9 do local a = i / 9 * 6.283 F.haz(b + V(cos(a) * 1.2, 0, sin(a) * 1.2), b + V(cos(a) * 1.6, 6 + 9 * h(i, 841), sin(a) * 1.6), .14, if i % 2 == 0 then P(140, 164, 255) else BL, .25) end brillo(b, 8, P(170, 190, 255), .3, 1.6) end
		end
	elseif t < 22.56 then -- se clava: el piso se abre y él baja caminando el aire
		local u = t - 20.46
		local I = W(.1, .3, -16.2)
		if seco then ambiente("vacio") Li.FogStart = 900 Li.FogEnd = 4000 lineas(t, 8, 0, NE, 1.15) tinta(t, 9, NE, .47, .62, 1.5)
		else
			ambiente("bn") S.cc.Saturation = -.8
			Au.contorno(r, cam, nil) Au.contorno(o, cam, .09, BL, 0)
			crater(min(1, .35 + u * 9), W(-.2, 0, -16.2), .6)
			columna(cam, t, 5.5 * (1 - ss(.1, .75, u)) + .2, 90, 1 - ss(.45, .85, u), I)
			for i = 0, 3 do local w = u - .07 * i if w > 0 and w < 1.1 then onda(I + V(0, i * .5, 0), 2 + (52 - 9 * i) * fuera(w / 1.1), 7 * (1 - w), if i % 2 == 0 then BL else P(170, 186, 255), .05 + .9 * w) end end
			nubarron(I + V(0, 2, 0), u, 26, 26, 850, P(206, 212, 236), 1.2)
			cascotes(I, u, 40, 92, 855, P(70, 72, 92))
			polvo(I, u / 1.6, 18, 6, 34, 13, 860, P(190, 196, 224), .9)
			local w = t - 21.40
			if w > 0 then
				local b = V(pos.X, piso, pos.Z)
				if w < .7 then onda(b + V(0, .1, 0), 1 + 15 * fuera(w / .6), 2 * (1 - w), BL, .1 + 1.3 * w) end
				local k = fuera((w - .10) / .22) * (1 - ss(22.40, 22.55, t))
				if w > .1 then hoguera(pos, piso - .5, cam, t, 20 + 3 * ss(21.6, 22.4, t), k) chispas(t, pos, piso, cam, 44, 15, 17, .9 * k, 1.5, 870) end
			end
			flash(16, 1 - ss(.07, .42, u))
			flash(16, ss(22.42, 22.56, t), NE)
		end
	else -- silencio: vuelve el color, las manos, el puño
		ambiente("instinto")
		Au.contorno(r, cam, nil)
		local w = t - 20.46
		nubarron(W(.1, 1, -16.2), w, 17, 16, 850, P(150, 146, 190), .3)
		for i = 1, 5 do local u = (t * .07 + h(i, 8)) % 1 humo(W(.1 + (h(i, 2) - .5) * 3, .6 + 7 * u, -16.2), 1.4 + 2.6 * u, i, 1 - .42 * sin(pi * u), t * 6, P(186, 178, 190)) end
		bruma(t, 6, 8, 20, .8, 8, P(140, 134, 190), .35, 620) motas(t, pos, 8, 16, CE, 650)
		aura(o, cam, t, { piso = piso, k = .92 })
		local z = t - 25.75 if z > 0 and z < .5 then local b = (p[3] * CF(0, -1.1, 0)).Position brillo(b, 3.4 * (1 - z * 1.7), CE, .2 + 1.6 * z, 1.8) F.cartel("aro", b, .8 + 5 * fuera(z / .4), .8 + 5 * fuera(z / .4), nil, CE, .3 + 1.5 * z, 0, 1.2) end
		flash(16, 1 - ss(22.56, 23.1, t), NE)
	end
	if not seco then for i, g in PEGA do if t >= g[1] and t < g[1] + .34 then choque(t, g[1], i + 4, W(g[2], g[3], g[4]), g[5] * .78) end end
	else for i, g in PEGA do if t >= g[1] and t < g[1] + .07 then local b = W(g[2], g[3], g[4]) estrella(b + (cam.Position - b).Unit * 1.4, 11 * g[5], i * 50, NE, 0) end end end
	S.crater.CFrame = if t > 22.56 then CF(W(.1, .06, -16.2)) else CF(0, -300, 0)
	F.fin()
end

