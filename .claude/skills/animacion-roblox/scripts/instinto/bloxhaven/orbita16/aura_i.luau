-- EL AURA DE IPPO: no es una llama quieta, es el movimiento de su golpe. Tres cintas (azul, blanca y roja) dibujan sin parar un ∞ alrededor del cuerpo, le sale vapor de los hombros
-- y de los guantes como a un boxeador que ya entró en calor, brasas doradas suben desde el piso y el polvo del lugar se corre para afuera.
local ROCA = Enum.Material.Slate
local ARR = V(0, 1, 0)
local ROG, DOR, HON = P(255, 74, 66), P(255, 208, 104), P(20, 40, 120)
M.ROG, M.DOR = ROG, DOR
-- orbe y chispazo los comparte la pelea
function M.orbe(img, pos, r, t, op, color, dir) F.orbe3(pos, r, t, op, color, dir) end
function M.chispazo(a, b, n, am, t, w, color, op, sem) F.rayo3(a, b, n, am, t, w, color, op, sem, true) end
-- LOS GUANTES: cuero rojo con volumen, pulgar, puño blanco y su brillo. s: 1 mano derecha, -1 izquierda · largo: cuánto mide el brazo ahora · e: cuánto se agranda (escorzo)
local LISA = Enum.Material.SmoothPlastic
local CUERO, CLA, OSC, PUN = P(204, 22, 30), P(232, 44, 46), P(120, 10, 20), P(246, 244, 240)
function M.guante(cf, s, largo, e, tono, tr)
	e = e or 1 tr = tr or 0 local l = clamp((largo or 2) / 2, .7, 2.2) local g = cf * CF(0, -(largo or 2) / 2, 0) local z = l ^ .35 local a = e / l ^ .22
	local c, k, o, b = CUERO, CLA, OSC, PUN if tono then c, k, o, b = c:Lerp(tono[1], tono[2]), k:Lerp(tono[1], tono[2]), o:Lerp(tono[1], tono[2]), b:Lerp(tono[1], tono[2]) end
	F.malla("ovalo", g * CF(0, .20 * e, .02), V(1.60 * a, 1.56 * e * z, 1.62 * a), c, tr, LISA) -- el bollo
	F.malla("ovalo", g * CF(0, -.16 * e * z, -.14 * a), V(1.52 * a, 1.04 * e * z, 1.40 * a), k, tr, LISA) -- los nudillos
	F.malla("ovalo", g * CF(0, .16 * e, -.44 * a), V(1.36 * a, 1.16 * e * z, .92 * a), c, tr, LISA) -- los dedos doblados
	F.malla("ovalo", g * CF(-.60 * s * a, .20 * e, -.52 * a) * A(.12, .1 * s, .16 * s), V(.56 * a, 1.10 * e, .66 * a), k, tr, LISA) -- el pulgar, del lado de adentro
	F.malla("ovalo", g * CF(-.40 * s * a, .22 * e, -.50 * a) * A(.12, .1 * s, .16 * s), V(.10 * a, 1.04 * e, .74 * a), o, tr, LISA) -- la costura que lo separa
	F.malla("cilindro", g * CF(0, .82 * e, 0) * A(0, 0, pi / 2), V(.44 * e, 1.44 * a, 1.44 * a), c, tr, LISA)
	F.malla("cilindro", g * CF(0, 1.08 * e, 0) * A(0, 0, pi / 2), V(.34 * e, 1.52 * a, 1.52 * a), b, tr, LISA) F.malla("cilindro", g * CF(0, .92 * e, 0) * A(0, 0, pi / 2), V(.05 * e, 1.50 * a, 1.50 * a), o, tr, LISA)
	F.malla("ovalo", g * CF(.24 * s * a, -.34 * e * z, -.62 * a) * A(-.7, 0, .3 * s), V(.46 * a, .34 * e, .14 * a), P(255, 214, 206), min(1, .25 + tr), LISA) -- el brillo del cuero
end
function M.guantes(cf, d, i, ld, li, tono, ed, ei) M.guante(cf[d], 1, ld, ed, tono) M.guante(cf[i], -1, li, ei, tono) end
-- punto del ∞: de frente es un ocho acostado, y visto de arriba le da la vuelta al cuerpo (así envuelve de verdad y no queda pintado adelante)
local function ocho(a, x, y, z, g) return g * V(x * sin(a), y * sin(2 * a), z * cos(a)) end
function M.cintas(g, x, y, z, t, k, w, n, sem, atras, lib) -- tres cabezas que corren por el mismo camino, cada una con su cola
	for c = 0, 2 do
		local col = if c == 0 then AZUL elseif c == 1 then BL else ROG local a0 = t * 5.2 + c * 2.094 + (sem or 0) local pasa = (if c == 1 then 2.0 else 2.5) / n local e = 1 + .10 * sin(t * 2.3 + c * 2)
		local ant, an2 = ocho(a0, x * e, y, z * e, g), nil
		for i = 1, n do
			local a = a0 - i * pasa local p = ocho(a, x * e, y, z * e, g) local d0, d1 = (p - ocho(a + 2 * pasa, x * e, y, z * e, g)) / 6, (ocho(a - pasa, x * e, y, z * e, g) - ant) / 6
			local u0, u1 = 1 - (i - 1) / n, 1 - i / n local op = k * (.35 + .65 * u0) local w0, w1 = w * sin(pi * min(1, u0 * 1.02)) ^ .6 * (.35 + .65 * u0), w * sin(pi * min(1, u1 * 1.02)) ^ .6 * (.35 + .65 * u1)
			if not (lib and lib(p)) then F.tramo(ant, d0, p, d1, w0, w1, col, 1 - .82 * op, 2, 0) if c ~= 1 then F.tramo(ant, d0, p, d1, w0 * .34, w1 * .34, BL, 1 - op, 3, 0) end end
			ant = p
		end
	end
end
function M.aura(q, cam, t, o)
	o = o or {}
	local e, k = o.e or 1, o.k or 1
	local cf = q.cf local tor = cf[1] local pos = tor.Position local mira = pos - cam.Position local d = mira.Magnitude
	if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	mira = mira.Unit
	local vel = o.vel or V(0, 0, 0) local piso = o.piso or (pos.Y - 3)
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.045 + .002 * d, .055, .12)) * min(1, k * 1.2)) end
	if k < .02 then return end
	local n = o.n or 60 local full = n > 20 local suelo = pos.Y - piso < 5 local ce, ha = "ip" .. (o.clave or ""), (if full then 1 else .5)
	local function tapa(p) return o.sinfrente and (p - pos):Dot(mira) < -.35 end
	local LL = tor.LookVector local pl = V(LL.X, 0, LL.Z) pl = if pl.Magnitude < .1 then V(0, 0, -1) else pl.Unit local g = CFrame.lookAt(pos, pos + pl)
	-- 1 · la luz le pega a lo que hay alrededor: dorada de abajo, azul de arriba
	F.fogonazo(pos + V(0, -.6, 0), DOR:Lerp(AZUL, .35 + .35 * sin(t * 1.9)), (1.9 + .3 * sin(t * 15)) * k, 16 * e)
	-- 2 · el ∞
	M.cintas(g * CF(0, .35 * e, 0) + -vel * .02, 3.0 * e, 1.25 * e, 2.15 * e, t, k, .46 * e, if full then 9 else 5, 0, nil, if o.sinfrente then tapa else nil)
	if full then M.cintas(g * CF(0, -.5 * e, 0) * A(.18, 0, -.14) + -vel * .03, 3.7 * e, .9 * e, 2.9 * e, t * .72 + 1.4, k * .55, .20 * e, 8, 1.1, nil, if o.sinfrente then tapa else nil) end
	-- 3 · la energía pintada: azul hondo atrás, celeste encendido, y el corazón dorado pegado al cuerpo
	local bo = CF(pos + V(0, 1.0 * e, 0) - vel * .03) local function sobre(z) return if suelo then ARR * max(0, piso + (3.25 * z + .95) * e - bo.Position.Y) else V(0, 0, 0) end
	F.emites(ce .. "t", "tinta", bo + sobre(1.34) + mira * 1.7, V(1.3, 1.4, 1.3), 22 * ha, HON, 1.34 * e, k * .75) F.emites(ce .. "a", "hoguera", bo + sobre(1.16) + mira * 1.35, V(1.4, 1.4, 1.4), 22 * ha, P(48, 116, 255), 1.16 * e, k * .8)
	F.emites(ce .. "m", "hoguera", bo + sobre(.80) + mira * 1.0 - V(0, .5, 0), V(1.0, 1.1, 1.0), 16 * ha, P(255, 196, 92), .78 * e, k * .55) F.emites(ce .. "l", "llama", CF(pos - V(0, 1.4 * e, 0) + mira * 1.3), V(3.4 * e, 1.2 * e, 1.6 * e), 14 * ha, P(120, 178, 255), .60 * e, k * .8)
	-- 4 · vapor: de los hombros, la nuca y los guantes
	F.emite(ce .. "h", "vapor", CF(pos + V(0, 1.2 * e, 0)), V(2.6, .4, 1.4) * e, 15 * ha, P(236, 240, 255), .95 * e, k * .8)
	for i = 3, 4 do local m = (cf[i] * CF(0, -1, 0)).Position F.emite(ce .. "g" .. i, "vapor", CF(m), V(.8, .6, .8) * e, 9 * ha, P(255, 226, 216), .55 * e, k * .7) if full then F.emite(ce .. "G" .. i, "brasa", CF(m), V(.9, .9, .9) * e, 8, DOR, .6 * e, k) end end
	-- 5 · brasas, chispas que salen despedidas y rayas de aire que cruzan siguiendo el vaivén
	F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(5 * e, 1, 5 * e), 24 * ha, DOR, 1.0 * e, k) F.emite(ce .. "s", "escupe", CF(pos), V(2.2, 3.4, 1.8) * e, 9 * ha, P(255, 236, 190), .7 * e, k)
	for i = 1, if full then 9 else 4 do
		local L = .34 + .22 * h(i, 61) local x = t / L + h(i, 62) local c = floor(x) local u = x - c local j = i + c * 29 % 887 local s = if (c + i) % 2 == 0 then 1 else -1
		local y, r = (-2.2 + 4.8 * h(j, 63)) * e, (2.3 + 1.7 * h(j, 64)) * e local gi = CF(pos + V(0, y, 0) - vel * .02) * A(.35 * (h(j, 65) - .5), h(j, 66) * 6.283, .35 * (h(j, 67) - .5)) local op = k * sin(pi * u)
		if not o.sinfrente then F.aro3(gi, r * (1 + .12 * u), .20 * e * (1 - .5 * u), if i % 3 == 0 then AZUL elseif i % 3 == 1 then BL else CLARO, 1 - .55 * op, 2, .66 + .12 * h(j, 68), s * (2.8 * u) + h(j, 69) * 6.283) end
	end
	-- 6 · lenguas pegadas al cuerpo, doce poses por segundo
	local tq = floor(t * 14) / 14
	for i = 1, if full then 9 else 4 do
		local L = .50 + .35 * h(i, 71) local x = tq / L + h(i, 72) local c = floor(x) local u = x - c local j = i + c * 31 % 887 local a = i * 2.399 + .5 * (h(j, 73) - .5) local s = V(cos(a), 0, sin(a))
		local p = pos + s * (.95 + .25 * h(j, 74)) * e + V(0, (-2.3 + 1.25 * (i % 3)) * e + 1.1 * u, 0) - vel * .02 * u
		if not tapa(p) then local l, w = (2.4 + 2.2 * h(j, 75)) * e * (if s:Dot(mira) < -.15 then .55 else 1) * sin(pi * min(1, .18 + u)) ^ .7, (.66 + .5 * h(j, 76)) * e * (1 - .5 * u) local dir = (ARR - s * .16 - vel * .03).Unit local lado = V(-sin(a), 0, cos(a)) * (h(j, 77) - .5) * 1.7
			local op = k * min(1, (1 - u) * 2.6) F.lengua(p, dir, l, w, lado, if i % 3 == 0 then DOR else AZUL, 1 - .55 * op, 1.9) F.lengua(p, dir, l * .7, w * .36, lado * .8, BL, 1 - .7 * op, 2.6) end
	end
	-- 7 · el piso: el mismo ∞ marcado abajo, aro que se abre, polvo de verdad y piedritas
	if suelo then
		local b = V(pos.X, piso + .14, pos.Z) local gp = CFrame.lookAt(b, b + pl) local uu = t * .6 % 1 F.aro3(CF(b), (1.5 + 4.6 * uu) * e, .28 * (1 - uu) + .04, P(255, 236, 200), 1 - .7 * k * (1 - uu) ^ 1.2, 2.2)
		if full then local ant for i = 0, 14 do local a = i / 14 * 6.283 + t * .5 local p = gp * V(3.3 * e * sin(a), 0, 1.5 * e * sin(2 * a)) if ant then F.tramo(ant[1], ant[2], p, V(0, 0, 0) + gp:VectorToWorldSpace(V(3.3 * cos(a), 0, 3.0 * cos(2 * a))) * (6.283 / 14 / 3) * e, .22 * e, .22 * e, if i % 3 == 0 then AZUL elseif i % 3 == 1 then BL else ROG, 1 - .6 * k, 2, 0) end ant = { p, gp:VectorToWorldSpace(V(3.3 * cos(a), 0, 3.0 * cos(2 * a))) * (6.283 / 14 / 3) * e } end end
		if k > .3 then F.emite("aura" .. ce, "arrastre", CF(b), V(5 * e, .2, 5 * e), 15 * k * ha, nil, .8 * e, .8) end
		if full and k > .4 then for i = 1, 7 do local x = t * (.22 + .12 * h(i, 81)) + h(i, 82) local c = floor(x) local u = x - c local j = i + c * 17 % 541 local a = h(j, 83) * 6.283 + t * .5 local r = (3.0 + 1.6 * h(j, 84)) * e
			F.malla("roca" .. (i % 3 + 1), CF(pos.X + cos(a) * r, piso + .1 + 3.6 * e * (1 - (1 - u) ^ 2), pos.Z + sin(a) * r) * A(t * 1.4 + i, t, i), V(.56, .44, .5) * (.4 + .8 * h(j, 85)) * min(1, u * 6, (1 - u) * 5) * k, P(124, 118, 116), 0, ROCA) end end
	end
end
return M
