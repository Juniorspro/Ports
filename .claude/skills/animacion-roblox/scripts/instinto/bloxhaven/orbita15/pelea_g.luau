----------------------------------------------------------------- lo propio de Gojo: el rojo que empuja, el azul que atrae y el morado que borra
local Au = require(script.Parent:WaitForChild("Aura"))
local orbe, chispazo = Au.orbe, Au.chispazo
local ROJ, CIA = P(255, 66, 84), P(120, 226, 255)
local MIO = { rojo = "gj_rojo", azul = "gj_azul", morado = "gj_morado" }
local soles, bolas = {}, {}
local Vo = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("Volumen"))
local function aro(p, w, a, color, tr, rot, d) if tr < 1 then rot = rot or 0 local g = if d then Vo.hacia(p, d) else CF(p) * A(rot * .021, 0, rot * .013 + .3) F.aro3(g, w * .5, w * .035 + .08, color, max(0, tr), 2.2) F.aro3(g, w * .47, w * .012 + .03, Color3.new(1, 1, 1), max(0, tr), 2.8) end end -- anillo de verdad, plantado en el aire
local cuantas_ = 0
local function sol(q, G, h, sigue) -- lo que hace cada color cuando sale de la mano
	cuantas_ += 1 soles[#soles + 1] = { n = cuantas_ % 40, t = 0, q = q, p = G * h.p, dir = G.LookVector, fz = 1, piso = G.Y } if #soles > 4 then table.remove(soles, 1) end
end
local function pintaSol(q, cam)
	local u, p, d = q.t, q.p, q.dir
	if q.q == "rojo" then -- empuja: sale disparado y abre el aire
		local z = p + d * (13 * fre(u / .32)) local op = 1 - clamp((u - .20) / .16, 0, 1) orbe("gj_rojo", z, .9 + 1.4 * fre(u / .2), reloj, op, ROJ, -1)
		for i = 0, 3 do local v = u - i * .045 if v > 0 then aro(p + d * (2 + i * 2.6), 1.5 + (8 + 2 * i) * fre(v / .34), .9, if i % 2 == 0 then ROJ else BL, .05 + 2.6 * v, i * 40, d) end end F.chispas("rojo" .. q.n, u, p, d, 1.5, ROJ, P(255, 120, 150)) if q.piso and p.Y - q.piso < 6 then F.polvareda("rojoP" .. q.n, u, V(p.X, q.piso + .1, p.Z) + d * 2, 1.4, nil, d) end if op > .1 then F.emite("rojoE", "raya", Vo.hacia(z - d * 2, -d), V(2.4, .3, 2.4), 60, ROJ, 1.6, op) end
		F.cinta(p, d * 4, z, d * 2, .3, 2.2 * op, TI, 1 - .5 * op, 0) F.cinta(p, d * 4, z, d * 2, .2, 1.6 * op, ROJ, 1 - .85 * op, 2) F.cinta(p, d * 4, z, d * 2, .1, .7 * op, BL, 1 - op, 2.4)
		for i = 1, 18 do local a = i / 18 * 6.283 + h_(i, 3) local s = cam.RightVector * cos(a) + cam.UpVector * sin(a) local r = (3 + 9 * h_(i, 4)) * fre(u / .4) local e = p + d * (1 + 7 * h_(i, 5)) + s * r F.cinta(e - s * r * .4, s, e, s, .02, .20 * (1 - u * 2), if i % 3 == 0 then BL else ROJ, .05 + 2.2 * u, 2) end
	elseif q.q == "azul" then -- atrae: todo se cierra sobre el punto y después lo suelta para arriba
		local c = clamp(u / .26, 0, 1) local z = p + V(0, 9 * fre((u - .22) / .4) * (if u > .22 then 1 else 0), 0) local op = 1 - clamp((u - .42) / .2, 0, 1) orbe("gj_azul", z, 1.9 - .9 * c + .4 * sin(u * 60) * (1 - c), reloj, op, AZU, 1)
		for i = 0, 3 do local v = (u - i * .05) / .30 if v > 0 and v < 1 then aro(p, 13 * (1 - v) ^ 1.4 + 1.2, .85, if i % 2 == 0 then CIA else BL, .75 - .7 * v, i * 50 + 200 * v) end end
		for i = 1, 22 do local v = clamp((u - .10 * h_(i, 6)) / .24, 0, 1) if v > 0 and v < 1 then local a = i / 22 * 6.283 + 2.4 * v local r = (4 + 7 * h_(i, 7)) * (1 - v) ^ 1.3 local s = cam.RightVector * cos(a) + cam.UpVector * sin(a) local s2 = cam.RightVector * cos(a - .35) + cam.UpVector * sin(a - .35) F.cinta(p + s2 * (r + 1.4), (s - s2) * 2, p + s * r, -s, .02, .22, if i % 3 == 0 then BL else CIA, .1, 2) end end
		if u > .22 then local v = u - .22 for i = 1, 9 do local a = i / 9 * 6.283 + 5 * v local r = 1.6 + .6 * h_(i, 8) local y = 11 * fre(v / .34) F.cinta(p + V(cos(a) * r, 0, sin(a) * r), V(0, y * .4, 0), p + V(cos(a + 1.4) * r * .6, y, sin(a + 1.4) * r * .6), V(0, 1, 0), .28 * (1 - v * 2), .02, if i % 2 == 0 then BL else AZU, .1 + 2 * v, 2) end aro(p, 2 + 12 * fre(v / .3), .5, BL, .1 + 2.8 * v, 0, Y) F.chispas("azul" .. q.n, v, p, Y, 1.5, AZU, CIA) if q.piso and p.Y - q.piso < 6 then F.polvareda("azulP" .. q.n, v, V(p.X, q.piso + .1, p.Z), 1.3) end end
		if q.piso and p.Y - q.piso < 6 then F.piso("aro", CF(p.X, q.piso + .1, p.Z), 12 * (1 - c) + 1, CIA, .2 + .6 * c) end
	end
end
-- la bola morada: viaja derecho, se come todo lo que toca y se apaga con un estallido
local function tira(p, dir, r, vida, vel, manda) bolas[#bolas + 1] = { t = 0, p = p, de = p, dir = dir, r = r, vida = vida, vel = vel, manda = manda, ya = {}, z = #bolas * 3 } if #bolas > 5 then table.remove(bolas, 1) end end
local function pintaBola(q, cam)
	local t, p, d, r = q.t, q.p, q.dir, q.r
	if q.fin then -- el final: se cierra un instante y revienta
		local u = q.fin local c = clamp(u / .07, 0, 1) if c < 1 then orbe("gj_morado", p, r * (1 - .6 * c), reloj, 1, nil, 1) return end
		local v = u - .07 F.fogonazo(p, VIO, 6 * max(0, 1 - v / .4), 40) F.burbuja3(p, r * (1.2 + 5 * fre(v / .4)), VIO, max(0, 1 - v / .42)) F.burbuja3(p, r * (.6 + 3 * fre(v / .3)), BL, max(0, .8 - v / .3)) F.chispas("bola" .. q.z, v, p, Y, 2.6, VIO, CIA)
		if q.piso and p.Y - q.piso < 9 then F.polvareda("bolaP" .. q.z, v, V(p.X, q.piso + .1, p.Z), 2.8) for i = 1, 12 do local a, l = h_(i, 31) * 6.283, 5 + 9 * h_(i, 32) local y = (15 + 9 * h_(i, 33)) * v - 36 * v * v if y > -.4 then F.malla("roca" .. (i % 3 + 1), CF(p.X + cos(a) * l * v * 2, q.piso + y, p.Z + sin(a) * l * v * 2) * A(v * 9 + i, v * 6, i), V(1.3, 1, 1.1) * (.4 + .7 * h_(i, 34)), P(104, 100, 112), 0, Enum.Material.Slate) end end end
		for i = 0, 3 do local w = v - i * .05 if w > 0 then aro(p, r * 2 + (15 + 5 * i) * fre(w / .45), if i % 2 == 0 then 1 else .4, if i == 0 then BL elseif i == 1 then VIO elseif i == 2 then CIA else ROJ, .05 + 1.9 * w, i * 40) end end
		for i = 1, 26 do local a = V(h_(i, 21) - .5, h_(i, 22) - .35, h_(i, 23) - .5).Unit local l = (5 + 17 * h_(i, 24)) * fre(v / .5) F.cinta(p + a * l * .6, a, p + a * l, a, .02, .26 * (1 - 1.6 * v), if i % 3 == 0 then BL elseif i % 3 == 1 then VIO else CIA, .05 + 1.8 * v, 2) end
		return
	end
	local n = min(1, t / .06) orbe("gj_morado", p, r * n * (1 + .05 * sin(t * 60)), reloj, 1, nil, 1)
	F.emite("bolaR" .. q.z, "raya", Vo.hacia(p - d * r, -d), V(r * 2.4, .3, r * 2.4), 70, VIO, 1.8) F.emite("bolaE" .. q.z, "electro", CF(p), V(r, r, r) * 1.6, 16, P(220, 200, 255), r * 1.1)
	local co = q.de local l = (p - co).Magnitude if l > 1 then local a = if l > 17 then p - d * 17 else co
		local y = d:Cross(Y).Unit local z = y:Cross(d)
		F.cinta(a, d * 4, p, d * 2, .1, r * 2.4, TI, .45, 0) F.cinta(a, d * 4, p, d * 2, .1, r * 1.8, VIO, .25, 1.8) F.cinta(a, d * 4, p, d * 2, .05, r * .8, BL, .05, 2.4)
		for i = 1, 6 do local g_ = reloj * 9 + i * 1.047 local o = (y * cos(g_) + z * sin(g_)) * r * 1.35 local o2 = (y * cos(g_ - 1.6) + z * sin(g_ - 1.6)) * r * .9 F.cinta(a + o2, d * 5, p + o, d * 2 + (o - o2), .02, .34, if i % 2 == 0 then CIA else ROJ, .15, 2) end
	end
	for i = 1, 3 do local v = (t * 5 + i / 3) % 1 aro(p - d * (v * 9), r * (2.2 + 2.6 * v), 1, if i % 2 == 0 then BL else VIO, .35 + .65 * v, i * 60, d) end
	for i = 1, 3 do local a = h_(i + floor(t * 20), 9) * 6.283 local e = V(p.X + cos(a) * r * 1.8, q.piso or p.Y - 3, p.Z + sin(a) * r * 1.8) chispazo(p, e, 5, 1, reloj, .12, if i == 2 then CIA else VIO, .9, 40 + i) end
	if q.piso and p.Y - q.piso < 8 then local b = V(p.X, q.piso + .1, p.Z) F.piso("halo", CF(b), r * 7, VIO, .35) F.emite("bolaA" .. q.z, "arrastre", CF(b), V(r * 3, .2, r * 3), 60, F.tinte(F.suelo(b)), 1.6) end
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
