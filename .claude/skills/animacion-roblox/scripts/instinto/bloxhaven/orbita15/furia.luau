-- LA FURIA PLATEADA (segunda ulti): estilo propio. Un fuego de anime hecho de lenguas sueltas que rodean el cuerpo de verdad: contorno índigo macizo, masa azul eléctrico y corazón blanco.
-- Cambia de pose catorce veces por segundo (como un dibujo hecho a mano), trepa girando, se junta en punta por encima de la cabeza y larga pedazos de llama que se apagan solos.
-- Abajo aprieta el piso: corona de llamas bajas, anillo de presión, polvo que sale corriendo y piedras que se levantan.
local INDI, ELEC, PLATA, MALVA = P(26, 18, 104), P(66, 122, 255), P(206, 226, 255), P(146, 104, 255)
local ARR, ROCA = V(0, 1, 0), Enum.Material.Slate
local LU = 1
local function llamarada(p, dir, l, w, lado, op, tono, atras) -- luz pura, sin contorno: manto ancho y apagado, cuerpo de color y corazón blanco
	F.lengua(p, dir, l * 1.10, w * 1.7, lado, tono:Lerp(P(60, 60, 255), .45), 1 - .30 * op, 1.4 * LU, false, -.2) F.lengua(p, dir, l, w, lado, tono, 1 - .55 * op, 1.8 * LU, false, 0) F.lengua(p, dir, l * .72, w * .42, lado * .8, P(244, 248, 255), 1 - .85 * LU * op, 2.4 * LU, false, .2)
end
function M.furia(q, cam, t, o)
	o = o or {}
	local e, k = o.e or 1, o.k or 1
	local cf = q.cf local pos = cf[1].Position local mira = pos - cam.Position local d = mira.Magnitude
	if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	mira = mira.Unit
	local vel = o.vel or V(0, 0, 0) local piso = o.piso or (pos.Y - 3) local suelo = pos.Y - piso < 5.5
	M.contorno(q.o or q, cam, clamp(.050 + .0022 * d, .06, .13) * min(1, k * 1.2))
	if k < .03 then return end
	local tq = floor(t * 14) / 14 local c14 = floor(t * 14) local atras = mira * .10
	local eje = (cf[1].UpVector * .35 + ARR - vel * .035).Unit -- la llama se acuesta con la velocidad
	local late = 1 + .10 * (h(c14, 1) - .5) + .06 * sin(t * 9)
	LU = if o.noche then .55 else 1 local noc, bajo = if o.noche then "N" else "", if o.noche then .45 else 1
	F.fogonazo(pos + V(0, .8, 0), P(150, 186, 255), (3.0 + 1.2 * h(c14, 2)) * k * bajo, 22 * e)
	-- 0 · el cuerpo del fuego, pintado: tinta índigo atrás, masa azul, corazón blanco. Seis dibujos distintos por capa que se pisan sin repetirse nunca en el mismo orden
	local ce, bo = "fu" .. (o.clave or ""), CF(pos + eje * 1.25 * e)
	local function sobre(z) return if suelo then ARR * max(0, piso + (3.25 * z + .95) * e - bo.Position.Y) else V(0, 0, 0) end -- pegado al piso el dibujo se sube: así termina suave y no cortado en línea recta
	F.emites(ce .. "t", "tinta", bo + sobre(1.60) + mira * 1.7, V(1.2, 1.5, 1.2), 26, INDI, 1.60 * e * late, k) F.emites(ce .. "a", "hoguera" .. noc, bo + sobre(1.42) + mira * 1.35 - eje * .15, V(1.4, 1.5, 1.4), 26, (if o.noche then P(58, 96, 246) else P(84, 128, 255)), 1.42 * e * late, k) F.emites(ce .. "m", "hoguera" .. noc, bo + sobre(1.12) + mira * 1.0 - eje * .45, V(1.2, 1.3, 1.2), 20, (if o.noche then P(104, 104, 255) else P(150, 140, 255)), 1.12 * e * late, k * .65) F.emites(ce .. "b", "hoguera" .. noc, bo + sobre(.60) + mira * .75 - eje * .75, V(.6, .9, .6), 16, P(200, 220, 255), .60 * e * late, k * .4)
	F.emites(ce .. "l", "llama" .. noc, CF(pos + eje * -1.2 * e + mira * 1.5), V(3.6 * e, 1.6 * e, 1.8 * e), 22, P(150, 176, 255), .80 * e, k * .8)
	F.emite(ce .. "e", "electro", CF(pos + V(0, .3, 0)), V(3.4, 4.6, 3.0) * e, 11, P(206, 222, 255), .95 * e, k) F.emite(ce .. "r", "raya", CF(pos - eje * 2.4 * e), V(6.4 * e, .4, 6.4 * e), 34, P(196, 214, 255), 1.15 * e, k) F.emite(ce .. "c", "brasa", CF(pos - eje * 2 * e), V(4.6 * e, 1, 4.6 * e), 26, P(170, 190, 255), 1.1 * e, k)
	F.emite(ce .. "v", "vapor", CF(pos - eje * 1.8 * e), V(3.6 * e, 1, 3.6 * e), 16, P(120, 120, 255), 1.5 * e, k)
	-- 1 · el fuego: dos vueltas de lenguas. La de adentro abraza el cuerpo, la de afuera arma la silueta y se cierra arriba
	local N1, N2 = 5, 11
	for i = 1, N1 + N2 do
		local fuera_ = i > N1 local L = (if fuera_ then .46 else .36) + .22 * h(i, 11) local x = tq / L + h(i, 12) local c = floor(x) local u = x - c local j = i + c * 37 % 877
		local a = i * 2.399 + (if fuera_ then t * .9 else -t * .6) + .45 * (h(j, 13) - .5) local s = V(cos(a), 0, sin(a))
		if o.sinfrente and s:Dot(mira) < -.2 then s = -s end
		local r, y0, l, w
		if fuera_ then r = (1.55 + .35 * h(j, 14)) * e y0 = -2.7 + 2.0 * h(j, 15) l = (4.2 + 2.6 * h(j, 16)) * e w = (.95 + .55 * h(j, 17)) * e else r = (.95 + .2 * h(j, 14)) * e y0 = -1.6 + 2.6 * h(j, 15) l = (2.4 + 1.6 * h(j, 16)) * e w = (.55 + .35 * h(j, 17)) * e end
		local del = s:Dot(mira) if del < .12 then continue end -- por delante quedan bajas: se tienen que ver la cara y las manos
		local crece = min(1, .25 + u * 2.4) * (1 - .35 * u) local op = k * min(1, (1 - u) * 3)
		local p = pos + s * r + eje * (y0 * e + 1.7 * u * e) local dir = (eje - s * (.20 + .14 * u) + V(-s.Z, 0, s.X) * .22).Unit
		if p.Y < piso + .1 then p = V(p.X, piso + .1, p.Z) end
		llamarada(p, dir, l * crece * late, w * (1 - .45 * u), V(-s.Z, 0, s.X) * (h(j, 18) - .5) * 2.0 * e + s * .3, op, if i % 4 == 0 then MALVA elseif i % 4 == 2 then PLATA else ELEC, atras)
		if fuera_ and u > .5 and i % 2 == 0 then local v = (u - .5) * 2 local z = p + dir * (l * crece + 1.2 * v) llamarada(z, dir, 1.3 * e * (1 - v), .42 * e * (1 - v), V(s.Z, 0, -s.X) * .35, op, ELEC, atras) end -- el pedazo que se suelta
	end
	-- 2 · la punta: tres llamas altas que salen de la espalda y terminan arriba de todo
	for i = -1, 1 do local c = floor(t * 14 + i * 3) local p = pos + mira * .75 + cam.RightVector * i * .75 * e + eje * .9 llamarada(p, (eje + cam.RightVector * (-.10 * i + .16 * (h(c, 21 + i) - .5))).Unit, (5.6 - 1.3 * abs(i) + 1.6 * h(c, 24 + i)) * e * late, (1.35 - .3 * abs(i)) * e, cam.RightVector * (h(c, 27 + i) - .5) * 1.9, k, if i == 0 then ELEC else MALVA, atras) end
	-- 3 · descargas que le caminan por el cuerpo
	for i = 1, 2 do if h(c14 // 2, 30 + i) < .55 then local a, b = 2 + floor(h(c14 // 2, 33 + i) * 4.99), 1 local m = cf[a].Position + V(h(c14, 35 + i) - .5, h(c14, 37 + i) - .5, h(c14, 39 + i) - .5) * 1.6 if not (o.sinfrente and (m - pos):Dot(mira) < 0) then F.rayo3(m, cf[b].Position + (m - cf[b].Position).Unit * 1.4 + V(0, h(c14, 41) * 2 - 1, 0), 5, .9, t, .07, P(150, 190, 255), k, 50 + i, true) end end end
	-- 4 · astillas de luz que suben girando
	for i = 1, o.n or 20 do
		local L = .7 + .6 * h(i, 51) local x = t / L + h(i, 52) local c = floor(x) local u = x - c local j = i + c * 41 % 769 local a = h(j, 53) * 6.283 + 2.4 * u local r = (1.4 + 1.9 * h(j, 54)) * e * (1 - .35 * u) local p = pos + V(cos(a) * r, 0, sin(a) * r) + eje * ((-2.6 + 7.4 * u) * e)
		if o.sinfrente and (p - pos):Dot(mira) < 0 then continue end
		local cer = clamp((p - cam.Position).Magnitude / 13, .22, 1) -- de cerca más finas: si no, parecen papelitos
		F.astilla(p, eje + V(-sin(a), 0, cos(a)) * .5, (.55 + .5 * h(j, 55)) * e * sin(pi * u) * (.55 + .45 * cer), .085 * e * cer, if i % 3 == 0 then BL elseif i % 3 == 1 then PLATA else P(184, 208, 255))
	end
	-- 5 · el piso no aguanta: corona de llamas, presión, polvo y piedras
	if suelo then
		local b = V(pos.X, piso + .12, pos.Z)
		for i = 1, 11 do local a = i / 11 * 6.283 + .3 * h(c14 + i, 61) local s = V(cos(a), 0, sin(a)) llamarada(b + s * (2.1 + .5 * h(c14 // 2 + i, 62)) * e, (ARR * .9 + s * .55).Unit, (1.0 + 1.3 * h(c14 + i, 63)) * e, .50 * e, V(-s.Z, 0, s.X) * (h(c14, i) - .5), k * .9, if i % 2 == 0 then ELEC else MALVA, atras) end
		for i = 0, 1 do local u = (t * 1.35 + i * .5) % 1 F.aro3(CF(b), (2 + 7.5 * fuera1(u)) * e, .55 * (1 - u) + .03, if i == 0 then PLATA else ELEC, 1 - .9 * k * (1 - u) ^ 1.3, 2.4) end
		F.emite(ce .. "w", "vapor", CF(b + V(0, .4, 0) + mira * V(1.2, 0, 1.2)), V(10 * e, .3, 8 * e), 34 * k, P(150, 170, 255), 1.7 * e, k) F.emites(ce .. "p", "llama" .. noc, CF(b + V(0, .95, 0) + mira * V(2.4, 0, 1.4)), V(10.5 * e, .3, 7 * e), 44 * k, P(130, 160, 255), .72 * e, k) F.emites(ce .. "p2", "llama" .. noc, CF(b + V(0, .55, 0) - mira * V(2, 0, 2)), V(9 * e, .2, 2.0 * e), 10 * k, P(110, 130, 255), .36 * e, k * .45)
		F.emite("furia" .. (o.clave or ""), "arrastre", CF(b), V(5 * e, .2, 5 * e), 26 * k, nil, 1.25 * e)
		for i = 1, 10 do local x = t * (.55 + .4 * h(i, 71)) + h(i, 72) local c = floor(x) local u = x - c local j = i + c * 23 % 641 local a, r = h(j, 73) * 6.283, (2.2 + 3.2 * h(j, 74)) * e F.malla("roca" .. (i % 3 + 1), CF(pos.X + cos(a) * r, piso + 6.5 * u ^ 1.4 * e, pos.Z + sin(a) * r) * A(t * 3 * h(j, 75), t * 2 + i, i), V(.8, .6, .7) * (.35 + .9 * h(j, 76) ^ 2) * min(1, u * 8, (1 - u) * 5) * k, P(112, 108, 116), 0, ROCA) end
	end
end
return M
