----------------------------------------------------------------- lo propio de Gojo: el rojo que empuja, el azul que atrae y el morado que borra
local Au = require(script.Parent:WaitForChild("Aura"))
local orbe, chispazo = Au.orbe, Au.chispazo
local ROJ, CIA = P(255, 66, 84), P(120, 226, 255)
local MIO = { rojo = "gj_rojo", azul = "gj_azul", morado = "gj_morado" }
local soles, bolas = {}, {}
local function aro(p, w, a, color, tr, rot) if tr < 1 then F.cartel("aro", p, w, w * a, nil, color, max(0, tr), rot or 0, 2) end end
local function sol(q, G, h, sigue) -- lo que hace cada color cuando sale de la mano
	soles[#soles + 1] = { t = 0, q = q, p = G * h.p, dir = G.LookVector, fz = 1, piso = G.Y } if #soles > 4 then table.remove(soles, 1) end
end
local function pintaSol(q, cam)
	local u, p, d = q.t, q.p, q.dir
	if q.q == "rojo" then -- empuja: sale disparado y abre el aire
		local z = p + d * (13 * fre(u / .32)) local op = 1 - clamp((u - .20) / .16, 0, 1) orbe("gj_rojo", z, .9 + 1.4 * fre(u / .2), reloj, op, ROJ, -1)
		for i = 0, 3 do local v = u - i * .045 if v > 0 then aro(p + d * (2 + i * 2.6), 1.5 + (8 + 2 * i) * fre(v / .34), .9, if i % 2 == 0 then ROJ else BL, .05 + 2.6 * v, i * 40) end end
		F.cinta(p, d * 4, z, d * 2, .3, 2.2 * op, TI, 1 - .5 * op, 0) F.cinta(p, d * 4, z, d * 2, .2, 1.6 * op, ROJ, 1 - .85 * op, 2) F.cinta(p, d * 4, z, d * 2, .1, .7 * op, BL, 1 - op, 2.4)
		for i = 1, 18 do local a = i / 18 * 6.283 + h_(i, 3) local s = cam.RightVector * cos(a) + cam.UpVector * sin(a) local r = (3 + 9 * h_(i, 4)) * fre(u / .4) local e = p + d * (1 + 7 * h_(i, 5)) + s * r F.cinta(e - s * r * .4, s, e, s, .02, .20 * (1 - u * 2), if i % 3 == 0 then BL else ROJ, .05 + 2.2 * u, 2) end
	elseif q.q == "azul" then -- atrae: todo se cierra sobre el punto y después lo suelta para arriba
		local c = clamp(u / .26, 0, 1) local z = p + V(0, 9 * fre((u - .22) / .4) * (if u > .22 then 1 else 0), 0) local op = 1 - clamp((u - .42) / .2, 0, 1) orbe("gj_azul", z, 1.9 - .9 * c + .4 * sin(u * 60) * (1 - c), reloj, op, AZU, 1)
		for i = 0, 3 do local v = (u - i * .05) / .30 if v > 0 and v < 1 then aro(p, 13 * (1 - v) ^ 1.4 + 1.2, .85, if i % 2 == 0 then CIA else BL, .75 - .7 * v, i * 50 + 200 * v) end end
		for i = 1, 22 do local v = clamp((u - .10 * h_(i, 6)) / .24, 0, 1) if v > 0 and v < 1 then local a = i / 22 * 6.283 + 2.4 * v local r = (4 + 7 * h_(i, 7)) * (1 - v) ^ 1.3 local s = cam.RightVector * cos(a) + cam.UpVector * sin(a) local s2 = cam.RightVector * cos(a - .35) + cam.UpVector * sin(a - .35) F.cinta(p + s2 * (r + 1.4), (s - s2) * 2, p + s * r, -s, .02, .22, if i % 3 == 0 then BL else CIA, .1, 2) end end
		if u > .22 then local v = u - .22 for i = 1, 9 do local a = i / 9 * 6.283 + 5 * v local r = 1.6 + .6 * h_(i, 8) local y = 11 * fre(v / .34) F.cinta(p + V(cos(a) * r, 0, sin(a) * r), V(0, y * .4, 0), p + V(cos(a + 1.4) * r * .6, y, sin(a + 1.4) * r * .6), V(0, 1, 0), .28 * (1 - v * 2), .02, if i % 2 == 0 then BL else AZU, .1 + 2 * v, 2) end aro(p, 2 + 12 * fre(v / .3), .5, BL, .1 + 2.8 * v, 0) end
		if q.piso and p.Y - q.piso < 6 then F.piso("aro", CF(p.X, q.piso + .1, p.Z), 12 * (1 - c) + 1, CIA, .2 + .6 * c) end
	end
end
-- la bola morada: viaja derecho, se come todo lo que toca y se apaga con un estallido
local function tira(p, dir, r, vida, vel, manda) bolas[#bolas + 1] = { t = 0, p = p, de = p, dir = dir, r = r, vida = vida, vel = vel, manda = manda, ya = {}, z = #bolas * 3 } if #bolas > 5 then table.remove(bolas, 1) end end
local function pintaBola(q, cam)
	local t, p, d, r = q.t, q.p, q.dir, q.r
	if q.fin then -- el final: se cierra un instante y revienta
		local u = q.fin local c = clamp(u / .07, 0, 1) if c < 1 then orbe("gj_morado", p, r * (1 - .6 * c), reloj, 1, nil, 1) return end
		local v = u - .07 F.cartel("gj_morado", p, r * (2.5 + 7 * fre(v / .4)), r * (2.5 + 7 * fre(v / .4)), nil, BL, .05 + 1.7 * v, reloj * 300, 2) F.cartel("fogon", p, r * 6, r * 5.4, { floor(v * 24) % 2 * 512, floor(v * 12) % 2 * 512, 512, 512 }, BL, .1 + 2.4 * v, 0, 2.2)
		for i = 0, 3 do local w = v - i * .05 if w > 0 then aro(p, r * 2 + (15 + 5 * i) * fre(w / .45), if i % 2 == 0 then 1 else .4, if i == 0 then BL elseif i == 1 then VIO elseif i == 2 then CIA else ROJ, .05 + 1.9 * w, i * 40) end end
		for i = 1, 26 do local a = V(h_(i, 21) - .5, h_(i, 22) - .35, h_(i, 23) - .5).Unit local l = (5 + 17 * h_(i, 24)) * fre(v / .5) F.cinta(p + a * l * .6, a, p + a * l, a, .02, .26 * (1 - 1.6 * v), if i % 3 == 0 then BL elseif i % 3 == 1 then VIO else CIA, .05 + 1.8 * v, 2) end
		return
	end
	local n = min(1, t / .06) orbe("gj_morado", p, r * n * (1 + .05 * sin(t * 60)), reloj, 1, nil, 1)
	F.cartel("rayos", p, r * 3.6, r * 3.2, nil, BL, .25 + .4 * h_(floor(t * 24), 2), floor(t * 24) * 77, 2)
	local co = q.de local l = (p - co).Magnitude if l > 1 then local a = if l > 17 then p - d * 17 else co
		local y = d:Cross(Y).Unit local z = y:Cross(d)
		F.cinta(a, d * 4, p, d * 2, .1, r * 2.4, TI, .45, 0) F.cinta(a, d * 4, p, d * 2, .1, r * 1.8, VIO, .25, 1.8) F.cinta(a, d * 4, p, d * 2, .05, r * .8, BL, .05, 2.4)
		for i = 1, 6 do local g_ = reloj * 9 + i * 1.047 local o = (y * cos(g_) + z * sin(g_)) * r * 1.35 local o2 = (y * cos(g_ - 1.6) + z * sin(g_ - 1.6)) * r * .9 F.cinta(a + o2, d * 5, p + o, d * 2 + (o - o2), .02, .34, if i % 2 == 0 then CIA else ROJ, .15, 2) end
	end
	for i = 1, 3 do local v = (t * 5 + i / 3) % 1 aro(p - d * (v * 9), r * (2.2 + 2.6 * v), 1, if i % 2 == 0 then BL else VIO, .35 + .65 * v, i * 60) end
	for i = 1, 3 do local a = h_(i + floor(t * 20), 9) * 6.283 local e = V(p.X + cos(a) * r * 1.8, q.piso or p.Y - 3, p.Z + sin(a) * r * 1.8) chispazo(p, e, 5, 1, reloj, .12, if i == 2 then CIA else VIO, .9, 40 + i) end
	if q.piso then F.piso("halo", CF(p.X, q.piso + .1, p.Z), r * 7, VIO, .35) end
end
local function vuelan(c, s, dt, cerca) -- mueve las bolas; las propias pegan una sola vez a cada enemigo
	for i = #bolas, 1, -1 do local q = bolas[i]
		if q.fin then q.fin += dt if q.fin > .55 then table.remove(bolas, i) end continue end
		q.t += dt q.p += q.dir * q.vel * dt
		if q.manda and c then
			local h2 = { re = "vuela", dano = 19, fu = 1.5, p = V(0, 3, -3) }
			for _, x in cerca(q.p, q.r + 5) do if not q.ya[x] and x.p and x.est ~= "ko" and x.est ~= "fuera" then local r = V(x.p.X, x.p.Y + 2.6 * (x.esc or 1), x.p.Z) - q.p if r.Magnitude < q.r + 1.6 + 1.7 * (x.esc or 1) then q.ya[x] = true
				M.pegaBola(c, x, h2, q, s) end end end
			local k = nil if D.w and D.Ch and D.Ch.rayo then local ok, _, _, _, z = pcall(D.Ch.rayo, D.Ch.cerca(D.w, q.p, 40), q.p, q.dir * (q.vel * dt + q.r)) if ok then k = z end end
			if k and k < 1 then q.t = q.vida D.So.evento("c_3", 1, .9) if D.Rompe and D.Rompe.listo_ then D.Rompe.golpe(q.p, q.dir, 4) end end
		end
		if q.t >= q.vida then q.fin = 0 D.Vfx.tr = min(1, (D.Vfx.tr or 0) + (if q.manda then .5 else .15)) end
	end
end
