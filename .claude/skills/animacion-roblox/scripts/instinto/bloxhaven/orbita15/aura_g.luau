-- orbe de poder y chispazo: viven en Volumen, acá sólo se sabe de qué color es cada uno
local DIB = { gj_azul = P(50, 120, 255), gj_rojo = P(255, 52, 66), gj_morado = P(150, 66, 255) } M.DIB = DIB
function M.orbe(img, pos, r, t, op, color, dir) F.orbe3(pos, r, t, op, DIB[img] or color, dir) end
function M.chispazo(a, b, n, am, t, w, color, op, sem) F.rayo3(a, b, n, am, t, w, color, op, sem, true) end
-- EL AURA DEL INFINITO: nada lo toca. Alrededor hay una frontera que casi no se ve; las chispas y las piedritas vienen volando, se frenan contra ella y se quedan
-- flotando. Lenguas azules y violetas le suben por el cuerpo, cuatro cintas lo rodean en planos distintos y dos gotas de poder, azul y roja, le dan vueltas.
-- Todo está en su lugar del mundo: el cuerpo tapa lo que queda atrás y lo de adelante pasa por delante, se mire de donde se mire.
local ROCA, FUERZA = Enum.Material.Slate, Enum.Material.ForceField
local ARR = V(0, 1, 0)
function M.aura(q, cam, t, o)
	o = o or {}
	local e, k = o.e or 1, o.k or 1
	local cf = q.cf local tor = cf[1] local pos = tor.Position local mira = pos - cam.Position local d = mira.Magnitude
	if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	mira = mira.Unit
	local vel = o.vel or V(0, 0, 0) local piso = o.piso or (pos.Y - 3)
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.045 + .002 * d, .055, .12)) * min(1, k * 1.2)) end
	if k < .02 then return end
	local n = o.n or 60 local full = n > 20 local suelo = pos.Y - piso < 5
	local function tapa(p) return o.sinfrente and (p - pos):Dot(mira) < -.35 end -- en las tomas de la cara no se le pone nada adelante
	-- 1 · la luz le pega de verdad a lo que hay alrededor
	F.fogonazo(pos + V(0, .6, 0), VIOL:Lerp(AZUL, .5 + .5 * sin(t * 1.7)), (2.0 + .35 * sin(t * 17)) * k, 17 * e)
	-- 2 · la frontera
	if full and not o.sinfrente then F.malla("bola", CF(pos + V(0, .2, 0)) * A(0, t * .3, 0), V(6.6, 7.6, 6.6) * e * (1 + .015 * sin(t * 3)), AZUL:Lerp(VIOL, .4), 1 - .20 * k, FUERZA) end
	-- 2b · la energía pintada: violeta profundo atrás, azul encendido, corazón claro; llamas que le trepan, descargas y chispas que entran hacia el cuerpo
	local ce, bo, ha = "ag" .. (o.clave or ""), CF(pos + V(0, 1.0 * e, 0) - vel * .03), (if full then 1 else .5)
	local function sobre(z) return if suelo then ARR * max(0, piso + (3.25 * z + .95) * e - bo.Position.Y) else V(0, 0, 0) end -- pegado al piso el dibujo se sube: así termina suave y no cortado en línea recta
	F.emites(ce .. "t", "tinta", bo + sobre(1.40) + mira * 1.6, V(1.2, 1.4, 1.2), 24 * ha, P(40, 14, 110), 1.40 * e, k * .8) F.emites(ce .. "a", "hoguera", bo + sobre(1.24) + mira * 1.3 - V(0, .15, 0), V(1.3, 1.4, 1.3), 24 * ha, P(126, 70, 255), 1.24 * e, k * .85) F.emites(ce .. "m", "hoguera", bo + sobre(.90) + mira * .95 - V(0, .5, 0), V(1.0, 1.2, 1.0), 20 * ha, P(60, 170, 255), .90 * e, k * .7)
	F.emites(ce .. "l", "llama", CF(pos - V(0, 1.3 * e, 0) + mira * 1.4), V(3.2 * e, 1.4 * e, 1.6 * e), 14 * ha, P(150, 110, 255), .62 * e, k * .8)
	F.emite(ce .. "e", "electro", CF(pos + V(0, .3, 0)), V(3.0, 4.4, 2.6) * e, 8 * ha, P(170, 206, 255), .82 * e, k) F.emite(ce .. "c", "chupa", CF(pos + V(0, .3, 0)), V(10, 10, 10) * e, 34 * ha, P(150, 176, 255), 1.0 * e, k * .8)
	F.emite(ce .. "b", "brasa", CF(pos - V(0, 2 * e, 0)), V(4.6 * e, 1, 4.6 * e), 20 * ha, P(180, 150, 255), 1.0 * e, k) F.emite(ce .. "v", "vapor", CF(pos - V(0, 1.6 * e, 0)), V(3.4 * e, 1, 3.4 * e), 14 * ha, P(108, 70, 255), 1.4 * e, k)
	-- 3 · lenguas pegadas al cuerpo: nacen en los pies y la cadera, se tuercen y terminan en punta. Doce poses por segundo
	local tq = floor(t * 14) / 14
	for i = 1, if full then 11 else 5 do
		local L = .55 + .35 * h(i, 61) local x = tq / L + h(i, 62) local c = floor(x) local u = x - c local j = i + c * 29 % 887
		local a = i * 2.399 + .5 * (h(j, 63) - .5) local s = V(cos(a), 0, sin(a)) local alto = i % 3
		local p = pos + s * (.95 + .25 * h(j, 64)) * e + V(0, (-2.3 + 1.25 * alto) * e + 1.1 * u, 0) - vel * .02 * u
		if not tapa(p) then
			local l, w = (3.0 + 2.4 * h(j, 65)) * e * (if s:Dot(mira) < -.15 then .6 else 1) * sin(pi * min(1, .18 + u)) ^ .7, (.80 + .60 * h(j, 66)) * e * (1 - .5 * u) local dir = (ARR - s * .16 - vel * .03).Unit local lado = V(-sin(a), 0, cos(a)) * (h(j, 67) - .5) * 1.5 + s * .25
			local op = k * min(1, (1 - u) * 2.6) F.lengua(p, dir, l, w, lado, if i % 2 == 0 then AZUL else VIOL, 1 - .62 * op, 1.9) F.lengua(p, dir, l * .72, w * .38, lado * .8, CLARO, 1 - .8 * op, 2.6)
		end
	end
	-- 4 · cintas del infinito, cada una con su inclinación
	for i = 1, if full then 4 else 2 do
		local s = if i % 2 == 0 then -1 else 1 local r = (2.25 + .32 * i) * e local g = CF(pos + V(0, (.9 - .5 * i + .9) * e, 0)) * A(.32 * sin(t * .5 + i * 2) + .22 * s, 0, .30 * cos(t * .4 + i)) local a = t * (2.0 + .35 * i) * s + i * 1.7
		F.aro3(g, r, .26 * e, if i % 2 == 0 then VIOL else AZUL, 1 - (if o.sinfrente then .35 else .8) * k, 2, .42, a) F.aro3(g, r, .08 * e, BL, 1 - (if o.sinfrente then .5 else 1) * k, 3, .52, a + .3 * s)
	end
	-- 5 · lo que nunca llega: entra rápido, se frena y queda quieto en el borde
	for i = 1, floor(n * .55) do
		local L = 1.2 + .8 * h(i, 11) local x = t / L + h(i, 12) local c = floor(x) local u = x - c local j = i + c * 53 % 911
		local a = V(h(j, 13) - .5, (h(j, 14) - .42) * 1.1, h(j, 15) - .5) if a.Magnitude < .05 then a = V(1, 0, 0) end a = a.Unit
		local r0 = (3.1 + .5 * h(j, 16)) * e local r = r0 + 5.5 * e * (1 - u) ^ 5 local p = pos + V(0, .2, 0) + a * r + V(0, .25 * sin(t * 1.5 + i) * u, 0) - vel * (.03 * (1 - u))
		if p.Y < piso + .15 then p = V(p.X, piso + .15 + .5 * h(j, 17), p.Z) end if tapa(p) then continue end
		local op = k * min(1, u * 6) * min(1, (1 - u) * 3.2) local col = if i % 4 == 0 then BL elseif i % 2 == 0 then CLARO elseif i % 3 == 0 then VIOL else AZUL
		F.mota(p, (.05 + .06 * h(j, 18)) * e * op, col) if u < .4 then local z = a * (1.4 + 3 * (1 - u) ^ 3) F.tramo(p, z * .33, p + z, z * .33, .10 * e * op, .01, col, 1 - .8 * op, 2.4, 0) end
	end
	-- 6 · piedritas del lugar que se levantan y quedan flotando en la misma frontera
	if full and suelo and k > .4 then for i = 1, 9 do
		local x = t * (.16 + .10 * h(i, 71)) + h(i, 72) local c = floor(x) local u = x - c local j = i + c * 17 % 541 local a = h(j, 73) * 6.283 + t * .35 * (if i % 2 == 0 then 1 else -1) local r = (3.3 + 1.3 * h(j, 74)) * e
		local p = V(pos.X + cos(a) * r, piso + .1 + 4.6 * e * (1 - (1 - u) ^ 2.2), pos.Z + sin(a) * r) - vel * .05 F.malla("roca" .. (i % 3 + 1), CF(p) * A(t * .9 + i, t * .7, i), V(.62, .46, .54) * (.4 + .8 * h(j, 75)) * min(1, u * 6, (1 - u) * 5) * k, P(116, 110, 118), 0, ROCA)
	end end
	-- 7 · dos gotas de poder en órbita, y un arco eléctrico que salta entre ellas de vez en cuando
	if full then
		local po = {}
		for i = 0, 1 do
			local a = t * 2.1 + i * pi po[i] = pos + V(cos(a) * 3.0 * e, .8 + .7 * sin(t * 1.6 + i * 2), sin(a) * 3.0 * e) local cl = if i == 0 then DIB.gj_azul else DIB.gj_rojo
			if not tapa(po[i]) then F.esf(po[i], .15 * e, BL, 1 - k) F.esf(po[i], .25 * e, cl, 1 - .5 * k) F.esf(po[i], .40 * e, cl, 1 - k, FUERZA) F.emite(ce .. "o" .. i, if i == 0 then "remolino" else "remolinoR", CF(po[i]), V(.1, .1, .1), 10, BL, .36 * e, k) F.aro3(CF(po[i]) * A(t * 3, i, t * 2), .46 * e, .10 * e, cl, 1 - .9 * k, 2.2, .3, t * 11) local tg = V(-sin(a), .2, cos(a)) * 1.0 F.tramo(po[i] - tg * 1.5 - V(cos(a), 0, sin(a)) * .35, tg * .5, po[i], tg * .5, .02, .34 * e, cl, 1 - .75 * k, 2.2, 1) end
		end
		if h(floor(t * 3), 91) < .30 and not o.sinfrente then F.rayo3(po[0], po[1], 6, 1.2, t, .07, CLARO, k * .8, 17) end
	end
	-- 8 · en el piso: aro que se abre despacio y polvo de verdad que se corre para afuera
	if suelo then
		local u = t * .5 % 1 local b = V(pos.X, piso + .14, pos.Z) F.aro3(CF(b), (1.6 + 4.2 * u) * e, .30 * (1 - u) + .04, CLARO, 1 - .75 * k * (1 - u) ^ 1.2, 2.2) F.aro3(CF(b), 2.5 * e, .20, VIOL, 1 - .7 * k, 2, .5, -t * 1.6)
		F.emite(ce .. "w", "vapor", CF(b + V(0, .4, 0) + mira * V(1.2, 0, 1.2)), V(9 * e, .3, 7 * e), 26 * ha * k, P(140, 110, 255), 1.5 * e, k) if full then F.emites(ce .. "p", "llama", CF(b + V(0, .85, 0) + mira * V(2.2, 0, 1.4)), V(9 * e, .3, 6.5 * e), 34 * k, P(150, 104, 255), .62 * e, k) F.emites(ce .. "p2", "llama", CF(b + V(0, .5, 0) - mira * V(1.8, 0, 1.8)), V(8 * e, .2, 2.0 * e), 8 * k, P(96, 120, 255), .32 * e, k * .45) end
		if full and k > .3 then F.emite("aura" .. (o.clave or ""), "arrastre", CF(b), V(4.4 * e, .2, 4.4 * e), 12 * k, nil, .75 * e, .8) end
	end
end
return M
