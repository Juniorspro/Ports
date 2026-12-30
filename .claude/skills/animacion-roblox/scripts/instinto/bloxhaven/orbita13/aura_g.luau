
-- orbe de poder: centro, dos remolinos que giran al revés, corona, arcos y rayitas que entran (azul, morado) o salen (rojo)
local DIB = { gj_azul = P(60, 140, 255), gj_rojo = P(255, 60, 74), gj_morado = P(168, 90, 255) } M.DIB = DIB
function M.orbe(img, pos, r, t, op, color, dir)
	if r < .02 or op < .02 then return end
	color = color or DIB[img] dir = dir or 1
	F.cartel("halo", pos, r * 6.4, r * 6.4, nil, color, 1 - .62 * op, 0, 1.5)
	F.cartel("arcos", pos, r * 3.5, r * 3.5, { floor(t * 12) % 2 * 512, floor(t * 6) % 2 * 512, 512, 512 }, color, 1 - .8 * op, t * 300, 1.7)
	F.cartel(img, pos, r * 2.5, r * 2.5, nil, BL, 1 - op, -t * 420 * dir, 1.5)
	F.cartel(img, pos, r * 1.8, r * 1.8, nil, BL, 1 - .75 * op, t * 640 * dir, 1.9)
	F.cartel("estallido", pos, r * 1.5, r * 1.5, { 512, 512, 512, 512 }, BL, 1 - op * (.8 + .2 * sin(t * 40)), 0, 2.8)
	for i = 1, 9 do
		local w = t * (2.2 + h(i, 31)) + h(i, 32) local u = w % 1 local j = i + floor(w) * 13 % 611 if dir > 0 then u = 1 - u end
		local a = V(h(j, 33) - .5, h(j, 34) - .5, h(j, 35) - .5) if a.Magnitude < .05 then a = V(0, 1, 0) end a = a.Unit
		local p, q = pos + a * r * (1.0 + 2.6 * u), pos + a * r * (1.3 + 3.4 * u)
		F.cinta(p, (q - p) * .33, q, (q - p) * .33, r * .10 * (1 - u), .01, color, 1 - op * (1 - u), 2)
	end
end
-- chispazo: rayo fino quebrado entre dos puntos
function M.chispazo(a, b, n, am, t, w, color, op, sem)
	local c = floor(t * 24) local e = (b - a) local l = e.Magnitude if l < .05 or op < .03 then return end
	local x = e / l local y = x:Cross(V(.3, 1, .2)).Unit local z = x:Cross(y) local an = a
	for i = 1, n do
		local s = if i == n then 0 else 1 local p = a + e * (i / n) + (y * (h(i + c, sem) - .5) + z * (h(i + c, sem + 1) - .5)) * am * s
		F.cinta(an, (p - an) * .33, p, (p - an) * .33, w, w * .8, color, 1 - .75 * op, 2) F.cinta(an, (p - an) * .33, p, (p - an) * .33, w * .4, w * .3, BL, 1 - op, 2.4) an = p
	end
end
-- EL AURA DEL INFINITO: nada lo toca. Las chispas vienen volando hacia él y se van frenando hasta quedar quietas a un paso del cuerpo;
-- atrás gira un remolino azul y violeta con llamas suaves, y cintas de luz lo rodean sin cerrarse nunca. Dos gotas de poder, azul y roja, le dan vueltas.
function M.aura(q, cam, t, o)
	o = o or {}
	local e, k = o.e or 1, o.k or 1
	local cf = q.cf local tor = cf[1] local pos = tor.Position local mira = pos - cam.Position local d = mira.Magnitude
	if d < 1.7 then M.contorno(q.o or q, cam, nil) return end
	mira = mira.Unit
	local der, arr = cam.RightVector, cam.UpVector local vel = o.vel or V(0, 0, 0) local piso = o.piso or (pos.Y - 3)
	if o.g ~= false then M.contorno(q.o or q, cam, (o.g or clamp(.045 + .002 * d, .055, .12)) * min(1, k * 1.2)) end
	if k < .02 then return end
	local n = o.n or 60 local full = n > 20
	-- 1 · resplandor de fondo: azul abajo, violeta arriba
	F.cartel("halo", pos + mira * 2.8 + V(0, 1.0, 0), 9.6 * e, 10.4 * e, nil, VIOL, 1 - .46 * k, 0, 1.3)
	F.cartel("halo", pos + mira * 2.7 - V(0, 1.4, 0), 9.0 * e, 6.6 * e, nil, AZUL, 1 - .42 * k, 0, 1.3)
	-- 2 · remolino detrás de la espalda: dos dibujos que giran al revés
	local la = 1 + .05 * sin(t * 5.3)
	F.cartel("gj_azul", pos + mira * 2.2 + V(0, .5, 0), 7.4 * e * la, 7.4 * e * la, nil, BL, 1 - .34 * k, -t * 70, 1.3)
	F.cartel("gj_morado", pos + mira * 2.0 + V(0, .5, 0), 5.2 * e * la, 5.2 * e * la, nil, BL, 1 - .30 * k, t * 104, 1.4)
	-- 3 · llamas suaves pegadas a la silueta, por detrás: doce dibujos por segundo, cada una con su reloj
	for i = 1, if full then 7 else 4 do
		local f = floor(t * 14 + i * 5) % 16 local x = (i - 4) * .62 local al = (5.2 - .42 * abs(i - 4)) * e
		F.cartel("fuego" .. (f // 4 + 1), pos + der * x * e + mira * (1.0 + .1 * i) + V(0, .55 + .25 * sin(t * 3 + i), 0) - vel * .012, 3.1 * e, al, { f % 2 * 512, f % 4 // 2 * 512, 512, 512 }, if i % 2 == 0 then AZUL else VIOL, 1 - .55 * k, x * 7, 1.5)
	end
	-- 4 · cintas del infinito: rodean el cuerpo, se afinan en las puntas y nunca se cierran
	for i = 1, if full then 4 else 2 do
		local fa = t * (1.15 + .22 * i) * (if i % 2 == 0 then -1 else 1) + i * 1.7 local r = (2.35 + .28 * i) * e local an, da
		for j = 0, 6 do
			local a = fa + j * .44 local s = V(cos(a) * r, (.9 - .62 * i + 1.1) + .55 * sin(a * 2 + i) + (i - 2) * .5, sin(a) * r)
			local p = pos + s local ta = V(-sin(a), .25 * cos(a * 2 + i), cos(a)) * r * .15
			if an then local w0, w1 = sin(pi * (j - 1) / 6), sin(pi * j / 6) if not (o.sinfrente and (p - pos):Dot(mira) < -.4) then
				F.cinta(an, da, p, ta, .26 * w0 * e + .01, .26 * w1 * e + .01, if i % 2 == 0 then VIOL else AZUL, 1 - .75 * k, 1.8) F.cinta(an, da, p, ta, .10 * w0 * e + .005, .10 * w1 * e + .005, BL, 1 - .95 * k, 2.4) end end
			an, da = p, ta
		end
	end
	-- 5 · lo que nunca llega: chispas que entran rápido, se frenan y se apagan quietas alrededor
	for i = 1, n do
		local L = 1.1 + .8 * h(i, 11) local x = t / L + h(i, 12) local c = floor(x) local u = x - c local j = i + c * 53 % 911
		local a = V(h(j, 13) - .5, (h(j, 14) - .42) * 1.1, h(j, 15) - .5) if a.Magnitude < .05 then a = V(1, 0, 0) end a = a.Unit
		if o.sinfrente and a:Dot(mira) < 0 then a = a - mira * (2 * a:Dot(mira)) end
		local r0 = (2.0 + .7 * h(j, 16)) * e local r = r0 + 5.2 * e * (1 - u) ^ 5 local p = pos + V(0, .2, 0) + a * r - vel * (.03 * (1 - u))
		if p.Y < piso + .1 then p = V(p.X, piso + .1 + .5 * h(j, 17), p.Z) end
		local op = k * min(1, u * 6) * min(1, (1 - u) * 3.2) local col = if i % 4 == 0 then BL elseif i % 2 == 0 then CLARO else (if i % 3 == 0 then VIOL else AZUL)
		local ta = (.26 + .30 * h(j, 18)) * e F.cartel("estallido", p, ta, ta, { 512, 512, 512, 512 }, col, 1 - op, 0, 2.6)
		if u < .45 and i % 2 == 0 then local q2 = pos + V(0, .2, 0) + a * (r + 1.6 * (1 - u) ^ 3 * 2) F.cinta(p, (q2 - p) * .33, q2, (q2 - p) * .33, .07 * e, .01, col, 1 - op * .8, 2) end
	end
	-- 6 · dos gotas de poder en órbita, y un arco eléctrico que salta entre ellas de vez en cuando
	if full then
		local po = {}
		for i = 0, 1 do local a = t * 2.1 + i * pi po[i] = pos + V(cos(a) * 2.9 * e, .8 + .7 * sin(t * 1.6 + i * 2), sin(a) * 2.9 * e) if not (o.sinfrente and (po[i] - pos):Dot(mira) < 0) then F.cartel("halo", po[i], .95 * e, .95 * e, nil, if i == 0 then DIB.gj_azul else DIB.gj_rojo, 1 - .8 * k, 0, 1.7) F.cartel(if i == 0 then "gj_azul" else "gj_rojo", po[i], .52 * e, .52 * e, nil, BL, 1 - k, t * 500, 1.8) end end
		if h(floor(t * 3), 91) < .30 then M.chispazo(po[0], po[1], 6, 1.0, t, .06, CLARO, k * .8, 17) end
	end
	-- 7 · en el piso: halo quieto y un aro que se abre despacio
	if pos.Y - piso < 5 then local u = t * .5 % 1 F.piso("halo", CF(pos.X, piso + .10, pos.Z), 10 * e, AZUL, 1 - .5 * k) F.piso("aro", CF(pos.X, piso + .12, pos.Z), (2 + 8 * u) * e, CLARO, 1 - .55 * k * (1 - u) ^ 1.4) end
end
return M
