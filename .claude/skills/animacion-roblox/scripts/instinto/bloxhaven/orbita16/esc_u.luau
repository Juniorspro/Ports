----------------------------------------------------------------- 2 · LA ULTI: DEMPSEY ROLL (35,4 s)
-- El balanceo dibuja un ∞ con el cuerpo; cada vez que cruza el medio, un puño. El ring se levanta en la calle donde se esté peleando.
local GOL = {} for k = 0, 16 do GOL[k + 1] = { 15.05 + .341 * k, if k % 2 == 0 then 3 else 4, .72 + .022 * k } end
GOL[18] = { 21.24, 3, 1.7 } GOL[19] = { 24.50, 4, 1.9 } GOL[20] = { 29.72, 3, 3 }
local CREMA, MIEL = P(255, 246, 224), P(255, 214, 128)
local PAZ, PRO, POR = { P(30, 84, 255), P(120, 190, 255), P(240, 248, 255) }, { P(226, 50, 40), P(255, 150, 90), P(255, 242, 214) }, { P(255, 160, 40), P(255, 220, 130), P(255, 252, 238) }
local POS, lejisimo = {}, -30
local function enPose(quien, t0) -- dónde estaba ese cuerpo en ese instante: el golpe queda donde pegó
	local k = quien .. t0 local q = POS[k]
	if not q or q.r ~= S.raiz then local v = C.pose("ulti", quien, t0, {}) if not v or v[2] < lejisimo then return nil end q = { r = S.raiz, cf = {} } C.fk(v, S.raiz, q.cf) POS[k] = q end
	return q.cf
end
local function lugarGolpe(q) -- contacto y hacia dónde sale la fuerza
	local s = if q[2] == 3 then 1 else -1 local e, p = enPose("E", q[1]), enPose("P", q[1])
	local d = S.raiz:VectorToWorldSpace(V(-.95 * s, .18, -.45)).Unit
	if e then return (e[2] * CF(0, 0, 0)).Position - d * .75, d, true end
	if p then return (p[q[2]] * CF(0, -1.7, 0)).Position, d, false end
	return (S.raiz * CF(0, 4.6, RZ + .2)).Position, d, false
end
local function cerca(p, cam, l) return clamp((p - cam.Position).Magnitude / l, .22, 1) end -- lo que nace pegado a la cámara se achica: si no, es una pantalla blanca
local function remata(u, p, d, fz, sem, pal, cam, grande) -- todo junto: el haz largo, las lunas, el choque y el aire
	if u < -.02 or u > .7 then return end fz *= if grande then cerca(p, cam, 15) else .85 * min(cerca(p, cam, 24), cerca(p + d * 7, cam, 20), cerca(p - d * 7, cam, 20))
	golpazo(u, p, d, fz * (if grande then .50 else .38), sem) F.largo(p, d, u, fz * .52, pal, sem, cam) F.corto(p, d, u - .015, fz * .60, pal, sem + 3, if sem % 2 == 0 then 1 else -1) if grande then F.choque(p, d, u, fz * .50, pal, sem, cam) end
end
local function motasLuz(clave, p, n, k) F.emite(clave, "brasa", CF(p), V(7, 5, 7), n, MIEL, 1.0, k) F.emite(clave .. "b", "brasa", CF(p + V(0, 1, 0)), V(9, 6, 9), n * .6, BL, .7, k) end
local function piesPolvo(o, k) for i = 5, 6 do local f = (o.cf[i] * CF(0, -o.p[i].Size.Y / 2, 0)).Position local y = S.raiz.Position.Y if f.Y < y + 1.2 then F.emite("pie" .. i, "arrastre", CF(f.X, y + .15, f.Z), V(1.6, .2, 1.6), 16 * k, P(214, 220, 236), .55, .8 * k) end end end
local function lu(k, p, c, a, f) luz(k, p, c, a, f * .40) end -- de tan cerca, la luz entera quema la piel
function M.ulti(t)
	F.ini() gasto = 0 S.t = t S.suave = .30 sube("ulti", t)
	local ug, fg = 9, 0 for _, q in GOL do local u = t - q[1] if u >= 0 and u < ug then ug = u fg = q[3] end end S.golpe = fg * exp(-ug * 6)
	local cam = encuadre("ulti", t, .008 + (if t > 15 and t < 20.7 then .15 * exp(-ug * 12) else 0) + sacude(t, .10, .5, .5) + sacude(t, 21.24, .55, .5) + sacude(t, 24.50, .6, .55) + sacude(t, 29.72, 1.1, .9) + sacude(t, 30.17, .5, .6) + sacude(t, 32.98, .3, .4) + .03 * ss(28, 29.7, t) * (if t < 29.72 then 1 else 0))
	if t > .45 and t < 6.45 then -- la espalda del otro nunca llena el cuadro
		local v, q = C.pose("ulti", "E", t, {}), {} if v and v[2] > lejisimo then C.fk(v, S.raiz, q) local d = (q[1].Position - cam.Position).Magnitude if d < 7.5 then cam = cam * CF(0, .5, 7.5 - d) S.cam.CFrame = cam end end end
	pon("ulti", "P", t) pon("ulti", "E", t) S.viento = V(.3, .4, .2)
	local o, e = S.act.P, S.act.E local hp, he = o.cf[1] and o.p[1].CFrame.Y > -100, e and e.cf[1] and e.p[1].CFrame.Y > -100
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end local pp_ = if hp then o.cf[1].Position else W(0, 3, 0) local pe = if he then e.cf[1].Position else W(0, 3, RZ) local yo = S.raiz.Position.Y
	local tin, au = BL, 0 local lejosC = (pp_ - cam.Position).Magnitude
	local k0, k1 = ss(0, .45, t), 1 - ss(34.6, 35.3, t) ring(t, max(.02, k0) * k1 + .001, cam, 1 - .35 * ss(6, 7, t), false) focos(t, k0 * k1 * (if t > 9.8 and t < 11.07 then .3 else .85), cam, 6, if t < 9.8 then P(246, 250, 196) else nil)
	if t < .45 then -- entra volando con el gancho al hígado
		ambiente("ringo", .10 * exp(-abs(t - .11) * 14)) tin = P(255, 248, 226) lu(1, pp_ + V(2, 3, -3), CREMA, 24, 2.2) lu(2, pe + V(-2, 2, 3), AZI, 20, 2)
		if hp then local c = rastro("ulti", "P", t, 0, 7, .016) cola(c, 4, CF(0, -1, 0), 1.3, AZI, .9, 2.2) cola(c, 4, CF(.2, -1, .2), .7, BL, .95, 3) cola(c, 5, CF(0, -1, 0), .5, CEL, .7, 2) cola(c, 6, CF(0, -1, 0), .5, ROG, .7, 2) end
		local q = enPose("E", .12) local p = if q then (q[1] * CF(.9, -.5, -.3)).Position else W(0, 3, RZ) remata(t - .11, p, S.raiz:VectorToWorldSpace(V(.35, .75, -.6)).Unit, 1.35, 101, POR, cam, true)
	elseif t < 6.45 then -- la cabeza colgando y, por detrás, él que empieza a mecerse
		local u = t - .45 ambiente("oliva") tin = P(238, 244, 200) lu(1, pe + V(-3, 5, 2), P(255, 232, 160), 24, 1.7) lu(2, pp_ + V(3, 4, 3), P(255, 176, 96), 24, 2.0)
		F.emite("oliH", "nubecita", S.raiz * CF(0, 2.4, 3), V(20, 4, 10), 6, P(112, 120, 66), 1.7, .30) polvillo(cam, t, 44, P(246, 240, 180), .9, 1010, 1.6)
		local kk = ss(2.6, 4.4, t) if hp and kk > .02 then
			local c = rastro("ulti", "P", t, 2.6, 10, .035) colas(c, 1, .75, .75 * kk) cola(c, 2, CF(0, .2, 0), .5, BL, .8 * kk, 2.6) cola(c, 3, CF(0, -.9, 0), .55, ROG, .8 * kk, 2) cola(c, 4, CF(0, -.9, 0), .55, ROG, .8 * kk, 2) piesPolvo(o, kk) au = .30 * kk
			for i = 1, 9 do local x = t * (.9 + .5 * h(i, 1021)) + h(i, 1022) local ci = floor(x) local v = x - ci local j = i + ci * 13 % 499 local s = if j % 2 == 0 then 1 else -1 local z, y = pp_.Z, yo + .2 + 5 * h(j, 1023) local a = pp_ + S.raiz:VectorToWorldSpace(V(s * (4.2 - 8.4 * v), y - pp_.Y, .6 + 2 * h(j, 1024))) local d = S.raiz:VectorToWorldSpace(V(-s, 0, 0)) F.tramo(a - d * 2.6, d * .8, a, d * .8, .01, .16, if i % 3 == 0 then CEL else BL, 1 - .6 * kk * sin(pi * v), 2, 1) end
		end
	elseif t < 7.5 then -- los pies: gira sobre las puntas, el piso acompaña
		ambiente("oliva") tin = P(242, 246, 208) lu(1, pp_ + V(-3, 2, -3), P(255, 226, 150), 20, 2.2) lu(2, pp_ + V(3, 1, 3), AZI, 18, 2.2) if hp then piesPolvo(o, 1.5) end au = .35
		infinito(S.raiz * CF(0, .22, 0) * A(-pi / 2, 0, 0), 3.4, 1.5, 0, 1, .20, .9, t) local L = (t - 6.45) / .1705 for i = 0, 6 do local v = (L - i) * .1705 if v > 0 and v < .4 then local s = if i % 2 == 0 then 1 else -1 local p = W(s * .9, .16, 0) F.aro3(CF(p), .4 + 3.2 * fuera(v / .4), .22 * (1 - v / .4), if s > 0 then ROG else AZI, clamp(v / .4, .05, 1), 2.4) F.aro3(CF(p + V(0, .05, 0)), .3 + 2.3 * fuera(v / .4), .10 * (1 - v / .4), BL, clamp(v / .4, 0, 1), 3) if v < .1 then F.chispas("pi" .. i, v, p, V(s, .5, 0).Unit, .5, MIEL, BL) end end end
		rayado(cam, t, 10, .4, 2.2, 1030, { BL, CEL, MIEL }, 5, 16, 0, .010)
	elseif t < 9.8 then -- el ∞ completo, visto por encima del hombro del otro
		local k = ss(7.5, 8.5, t) ambiente("oliva", .02) tin = P(244, 246, 212) lu(1, pp_ + V(0, 4, 3), CREMA, 26, 2.4) lu(2, pp_ + V(0, 0, -3), AZI, 22, 1.8)
		local cen = W(0, 4.5, 2.2) infinito(CFrame.lookAt(cen, cen + S.raiz.LookVector), 4.6, 1.9, 0, k, .30, .8, t) infinito(CFrame.lookAt(cen, cen + S.raiz.LookVector) * CF(0, 0, 2), 6.2, 2.6, ss(8, 9.6, t) * .15, k, .12, .5, t * .8 + 1)
		if hp then local c = rastro("ulti", "P", t, 7.5, 12, .024) colas(c, 2, 1.0, .85) cola(c, 3, CF(0, -.9, 0), .7, ROG, .85, 2.2) cola(c, 4, CF(0, -.9, 0), .7, ROG, .85, 2.2) piesPolvo(o, 1.2) end au = .45 polvillo(cam, t, 30, MIEL, .9, 1040, 2)
	elseif t < 11.07 then -- la cara del que lo ve venir
		local u = t - 9.8 ambiente("ringo", -.03) tin = P(255, 240, 210) local s = sin(u * 9.2) lu(1, pe + S.raiz:VectorToWorldSpace(V(4.5 * s, 2, 4)), if s > 0 then P(255, 206, 130) else P(120, 176, 255), 20, 3.4) lu(2, pe + S.raiz:VectorToWorldSpace(V(-4 * s, 1, -2)), AZI, 16, 1.6)
		for i = 1, 16 do local p, a = pp(cam, 26 + 14 * h(i, 1051), h(i, 1052) * 1.3 - .65 + .02 * sin(t + i), h(i, 1053) - .5) F.esf(p, (.7 + 1.5 * h(i, 1054)), if i % 4 == 0 then CEL elseif i % 3 == 0 then P(255, 150, 110) else MIEL, .62 + .2 * sin(t * 2 + i)) F.cartel("halo", p, 5, 5, nil, MIEL, .72, 0, 1.4) end
		rayado(cam, t, 18, .55 * ss(0, .3, u), 3.2, 1060, { BL, CREMA, CEL }, 3.4, 18, 0, .010)
		for i = 0, 3 do local v = u - .17 - i * .341 if v > -.12 and v < .12 then local g = if i % 2 == 0 then 1 else -1 local a, _, w = pp(cam, 2.6, -1.1 * g + 2.2 * g * (v + .12) / .24, -.05) F.tramo(a - cam.RightVector * g * 1.9, cam.RightVector * g * .6, a, cam.RightVector * g * .6, .02, .50, if g > 0 then ROG else AZI, .25, 1.6, 1) end end -- la sombra de los guantes que ya pasan por delante
	elseif t < 15.2 then -- de cerca: se mece y junta todo
		local k = ss(11.1, 14.6, t) ambiente("ringo", .10 * exp(-abs(t - 15.05) * 16)) tin = P(255, 244, 222) lu(1, pp_ + V(-3, 4, -4), CREMA, 24, 1.8 + k) lu(2, pp_ + V(3, 1, 4), AZI, 22, 2 + 1.6 * k) au = .35 + .65 * k
		if hp then local c = rastro("ulti", "P", t, 11.07, 11, .024) colas(c, 1, .8, .7) cola(c, 3, CF(0, -1, 0), .8, ROG, .85, 2.2) cola(c, 4, CF(0, -1, 0), .8, ROG, .85, 2.2) piesPolvo(o, 1)
			Au.cintas(CFrame.lookAt(pp_, pp_ + S.raiz.LookVector), 2.4 + 1.4 * k, 1.5, 2 + k, t * (.7 + .7 * k), .4 + .6 * k, .5, 9, 0)
			local m = (o.cf[3] * CF(0, -1.2, 0)).Position if t > 14.2 then local q = ss(14.2, 15, t) local z = cerca(m, cam, 13) F.mota(m, .55 * q * z, CREMA) F.cartel("halo", m, 4.5 * q * z, 4.5 * q * z, nil, MIEL, .55, 0, 1.4) for i = 1, 14 do local x = t * (1.8 + h(i, 1071)) + h(i, 1072) local ci = floor(x) local v = x - ci local j = i + ci * 17 % 503 local dd = V(h(j, 1073) - .5, h(j, 1074) - .5, h(j, 1075) - .5).Unit local r = 6 * (1 - v) + .5 F.tramo(m + dd * (r + 1.3), dd * -.4, m + dd * r, dd * -.4, .01, .14, if i % 3 == 0 then ROG elseif i % 3 == 1 then BL else CEL, 1 - .9 * q * sin(pi * v), 2.4, 1) end end
			if t > 14.92 then abanico(cam, m, t, 26, .55, 1080, { BL, MIEL, CEL, BL }, 1.2, 10) end end
		if k > .3 then rayado(cam, t, floor(22 * k), .6 * k, 3.4, 1085, { BL, CEL, MIEL }, 7, 26, 0, .012) end
	elseif t < 20.55 then -- la ráfaga: un puño por pulso, uno de cada lado
		local k = ss(15.2, 19.5, t) ambiente("ringo", .035 * exp(-ug * 9)) tin = P(250, 248, 240) au = 1
		local cen = W(0, 4.6, 2.6) infinito(CFrame.lookAt(cen, cen + S.raiz.LookVector), 5.4 + 2.2 * k, 2.2 + .9 * k, 0, 1, .34 + .2 * k, .85, t)
		lu(1, W(0, 5, RZ + 2), CREMA, 26, 2 + 2.4 * exp(-ug * 7)) lu(2, W(0, 3, 3), AZI, 24, 2.2)
		if hp then local c = rastro("ulti", "P", t, 15.0, 9, .017) for m = 3, 4 do cola(c, m, CF(0, -1.1, 0), 1.25, if m == 3 then ROG else AZI, .9, 2.2) cola(c, m, CF(.1, -1.2, .1), .55, BL, .95, 3) end colas(c, 2, .8, .7) piesPolvo(o, 1.6) end
		rayado(cam, t, 26, .5 + .2 * k, 4.2, 1090, { BL, CREMA, CEL, MIEL }, 8, 30, 8 * sin(t * 9.2), .014)
	elseif t < 26.5 then -- los dos guantes que pesan una tonelada
		ambiente("cierra", .09 * exp(-ug * 6)) tin = P(255, 240, 214) local kb = ss(20.55, 20.9, t) lu(1, W(0, 6, RZ + 2.4), CREMA, 28, 1.8 + 1.4 * exp(-ug * 5)) lu(2, W(0, 2, 4), AZI, 22, 2) au = .8 motasLuz("lenM", W(0, 4.4, RZ), 16, kb) polvillo(cam, t, 40, MIEL, 1.1, 1100, 1)
		if hp then local c = rastro("ulti", "P", t, 20.55, 12, .03) for m = 3, 4 do cola(c, m, CF(0, -1.1, 0), 1.6, if m == 3 then ROG else AZI, .85, 2) cola(c, m, CF(.1, -1.2, .1), .6, BL, .95, 3) cola(c, m, CF(-.4, -.8, -.3), .5, MIEL, .7, 2.4) end end
		if ug < 1.2 then flash(18, .20 * exp(-ug * 14), CREMA) end
	elseif t < 29.75 then -- se enrosca: el ring entero va hacia ese puño
		local k = ss(26.5, 29.3, t) ambiente("cierra", .06 * k) tin = P(255, 242, 218) au = 1 lu(1, pp_ + V(-3, 4, -3), CREMA, 26, 1.8 + 1.8 * k) lu(2, pp_ + V(3, 0, 4), AZI, 24, 2.4 + 2 * k)
		if hp then local m = (o.cf[3] * CF(0, -1.2, 0)).Position local y = S.raiz.Position.Y
			for i = 1, 44 do local x = t * (.8 + .9 * h(i, 1111)) + h(i, 1112) local ci = floor(x) local v = x - ci local j = i + ci * 31 % 877 local a = h(j, 1113) * 6.283 + 2.2 * v local r, r2 = 15 * (1 - v ^ .6) + .5, 15 * (1 - max(0, v - .09) ^ .6) + .5 local yy = 3.6 * (h(j, 1114) - .3) * (1 - v) * 2 local a2 = a - .22 local p, q = m + V(cos(a) * r, yy, sin(a) * r), m + V(cos(a2) * r2, yy * 1.1, sin(a2) * r2) local d = (p - q) * .33 F.tramo(q, d, p, d, .01, .16 + .34 * k, if i % 3 == 0 then ROG elseif i % 3 == 1 then BL else AZI, 1 - .9 * k * sin(pi * v), 2.3, 1) end
			local z = cerca(m, cam, 14) F.mota(m, (.3 + .8 * k) * z, CREMA) F.cartel("halo", m, (4 + 6 * k) * z, (4 + 6 * k) * z, nil, MIEL, .55, 0, 1.4) for i = 0, 2 do F.aro3(CF(m) * A(t * 3 + i * 2, i, t * 2.3 + i), 1.4 + .7 * i + .5 * (1 - k), .16, if i == 0 then ROG elseif i == 1 then BL else AZI, .15, 2.6, .35, t * (9 + i * 2)) end
			Au.cintas(CFrame.lookAt(pp_, pp_ + S.raiz.LookVector), 3.6 - 1.2 * k, 1.6, 2.6 - .6 * k, t * (1.1 + .8 * k), 1, .55, 10, 0) F.emite("junA", "arrastre", CF(pp_.X, y + .2, pp_.Z), V(16, .2, 16), 34 * k, P(220, 226, 240), 1.2) F.emite("junB", "chupa", CF(m), V(12, 8, 12), 36 * k, CEL, 1.1, k) piedras(t, 12, 3, 9, 6, P(190, 200, 220), LISA, 1120, 6)
			local c = rastro("ulti", "P", t, 26.5, 9, .018) cola(c, 3, CF(0, -1.1, 0), 1.5, ROG, .9, 2.4) cola(c, 3, CF(0, -1.2, 0), .7, BL, 1, 3) if t > 29.4 then abanico(cam, m, t, 28, .6, 1130, { BL, MIEL, CEL, ROG }, 1.4, 12) end end
	elseif t < 32.75 then -- sale volando
		local u = t - 29.72 ambiente("cierra", .16 * exp(-u * 3)) tin = P(255, 246, 228) au = 1 - .4 * ss(1, 3, u) lu(1, W(0, 5, RZ + 2), CREMA, 34, 2 + 2.4 * exp(-u * 4)) lu(2, pe + V(0, 3, 0), AZI, 22, 2)
		local suelo = W(0, .12, RZ) F.polvareda("finP", u, suelo, 4.2, P(222, 226, 236)) nubarron(suelo, u, 12, 14, 1140, P(226, 230, 240)) for i = 0, 4 do local v = u - i * .08 if v > 0 then onda(suelo, 2 + (30 - 4 * i) * fuera(v / 1.1), 0, if i % 3 == 0 then BL elseif i % 3 == 1 then AZI else ROG, .05 + .9 * v) end end cascotes(suelo, u, 16, 30, 1150, P(160, 170, 190)) F.piso("grieta", CF(suelo) * A(0, .8, 0), 17, P(170, 210, 255), .15 + .5 * ss(1.4, 3, u))
		for i = 1, 16 do local a = i / 16 * 6.283 + .3 * h(i, 1161) local s = V(cos(a), 0, sin(a)) local op = 1 - ss(.35, 1.3, u) local l = (6 + 9 * h(i, 1162)) * fuera(u / .5) if op > .02 then F.lengua(suelo + s * (1.4 + 4 * fuera(u / .5)), (s * (.8 + .5 * h(i, 1163)) + ARR * (.6 + .8 * h(i, 1164))).Unit, l, 1.9 * op, V(-s.Z, .1, s.X) * (h(i, 1165) - .4) * 4, if i % 3 == 0 then AZI elseif i % 3 == 1 then BL else MIEL, 1 - .75 * op, 2) end end
		local v = t - 30.17 if v > 0 and he then local q = enPose("E", 30.2) local p = if q then V(q[1].Position.X, yo + .15, q[1].Position.Z) else pe F.polvareda("caeP", v, p, 2.6, P(222, 226, 236)) onda(p, 1 + 14 * fuera(v / .8), 0, BL, .1 + 1.1 * v) cascotes(p, v, 8, 18, 1170, P(170, 178, 196)) end
		if he then local c = rastro("ulti", "E", t, 29.75, 12, .026) local op = 1 - ss(1.1, 2.2, u) cola(c, 1, CF(0, .4, 0), 1.7, AZI, .8 * op, 2) cola(c, 1, CF(0, 0, 0), .8, BL, .95 * op, 3) cola(c, 2, CF(0, 0, 0), .7, MIEL, .8 * op, 2.4) cola(c, 5, CF(0, -1, 0), .5, ROG, .7 * op, 2) cola(c, 6, CF(0, -1, 0), .5, CEL, .7 * op, 2) F.emite("vueP", "arrastre", CF(pe), V(3, 3, 3), 22 * op, P(230, 234, 244), .9, .8) end
		infinito(CFrame.lookAt(W(0, 5, 2.6), W(0, 5, 0)), 9, 3.8, 0, 1, .6, .85 * (1 - ss(.5, 1.8, u)), t) motasLuz("finM", W(0, 5, RZ), 24, 1)
	else -- el otro no se levanta; él, un puño al cielo
		local u = t - 32.98 ambiente("cierra") tin = P(255, 244, 220) lu(1, pp_ + V(-2, 6, -3), CREMA, 28, 2.6 + 2 * ss(34.2, 34.8, t)) lu(2, pp_ + V(3, 2, 4), AZI, 22, 1.8) au = .55 motasLuz("ganM", W(0, 5, -1), 26, 1) polvillo(cam, t, 46, MIEL, 1.2, 1180, 2.4)
		if u > 0 then local q = enPose("E", 33.1) local p = if q then V(q[1].Position.X, yo + .15, q[1].Position.Z) else pe F.polvareda("ultP", u, p, 1.9, P(226, 230, 240)) onda(p, 1 + 9 * fuera(u / .8), 0, BL, .15 + u) end
		local v = t - 34.52 if v > -.05 and hp then local m = (o.cf[3] * CF(0, -1.3, 0)).Position F.estrella3(m, 2.6 * sin(pi * clamp((v + .05) / .6, 0, 1)) ^ .7 + .3, MIEL, 1, t) F.cartel("halo", m, 7, 7, nil, MIEL, .4, 0, 2) if v > 0 then F.aro3(CFrame.lookAt(m, cam.Position) * A(pi / 2, 0, 0), .5 + 6 * fuera(v / .6), .35 * (1 - clamp(v / .6, 0, 1)), CREMA, clamp(v / .6, .05, 1), 2.6) F.corto(m, cam.LookVector, v, 1.2, POR, 1190, 1) end end
		flash(18, .95 * ss(35.1, 35.38, t), P(255, 248, 230))
	end
	-- los golpes viven más que su toma: se dibujan aparte
	for i, q in GOL do local u = t - q[1] if u > -.02 and u < .7 and not (t > 20.55 and i <= 17) then
		local p, d = lugarGolpe(q) if i == 20 then d = S.raiz:VectorToWorldSpace(V(-.25, .28, -1)).Unit end
		remata(u, p, d, q[3], 300 + i * 7, if i == 20 then POR elseif i > 17 then POR elseif q[2] == 3 then PRO else PAZ, cam, i > 17 or i % 4 == 0) if u >= 0 then F.fogonazo(p - d * 2, CREMA, 1.3 * exp(-u * 9), 16) end
		if i == 20 then flash(18, .42 * exp(-max(0, u) * 13), CREMA) end
	end end
	au *= ss(5.5, 11, lejosC) if t < 11.07 then au = 0 end -- con la cámara encima, el aura taparía todo
	if hp then if au > .02 then aura(o, cam, t, { piso = yo, k = au, n = if au > .6 then 56 else 26, sinfrente = t > 11.07 and t < 15.2 }) else Au.contorno(o, cam, .07) end guantes(o, {}) else Au.contorno(o, cam, nil) end
	S.cc.TintColor = tin
	F.fin()
end
function M.mirones(esc, t) -- lo que ven los demás desde donde estén parados: el cuerpo de verdad, el ring y los golpes, sin tocarles la pantalla
	F.ini() gasto = 0 S.suave = .6 if S.base then S.raiz = S.base end S.t = t encuadre(esc, t, 0) local cam = S.cam.CFrame local fs = F.pantalla F.pantalla = function() end
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local ok, er = pcall(function()
		if esc == "despertar" then
			local x = if t < 18.9 then 20.4 + .4 * sin(t * 1.6) else t local k = ss(.2, 3, t) pon(esc, "P", x) local o = S.act.P local pos = o.cf[1] and o.cf[1].Position or W(0, 3, 0) luz(1, pos + V(0, 2, -2), CEL, 24, 1.6 * k)
			if t < ESTALLA then Au.cintas(S.raiz * CF(0, 2.6, 0), 3.2, 1.4, 2.6, t, k, .5, 9, 0) F.emite("mirP", "arrastre", S.raiz * CF(0, .3, 0), V(16, .2, 16), 20 * k, F.tinte(F.suelo(S.raiz.Position)), 1.1) aura(o, cam, t, { piso = S.raiz.Position.Y, k = .7 * k, n = 24 })
			else local v = t - ESTALLA golpazo(v, pos, ARR, 2.4, 89) F.polvareda("mirN", v, S.raiz.Position, 4) aura(o, cam, t, { piso = S.raiz.Position.Y, k = 1, n = 40 }) end guantes(o, {})
		else
			ring(t, max(.02, ss(0, .45, t)) * (1 - ss(34.6, 35.3, t)) + .001, cam, 1) focos(t, .7, cam, 6) S.golpe = 0
			local a, b = C.pose(esc, "P", t, {}), C.pose(esc, "E", t, {}) if a and a[2] < lejisimo then a = nil end if b and b[2] < lejisimo then b = nil end
			if a then M.up = t end if b then M.ue = t end pon(esc, "P", if a then t else M.up or 11.2) pon(esc, "E", if b then t else M.ue or 9.9) local o = S.act.P local pos = o.cf[1] and o.cf[1].Position or W(0, 3, 0) luz(1, pos + V(0, 4, -2), CREMA, 26, 1.6)
			aura(o, cam, t, { piso = S.raiz.Position.Y, k = .5 + .5 * ss(11, 15, t), n = 30 }) guantes(o, {}) if t > 7.5 and t < 20.6 then infinito(CFrame.lookAt(W(0, 4.6, 1.6), W(0, 4.6, 0)), 5.6, 2.3, 0, 1, .6, .85, t) end
			for i, q in GOL do local u = t - q[1] if u > -.02 and u < .7 then local p, d = lugarGolpe(q) remata(u, p, d, q[3], 300 + i * 7, if i > 17 then POR elseif q[2] == 3 then PRO else PAZ, cam, i > 17) end end
			if t > 29.72 then F.polvareda("finP", t - 29.72, W(0, .12, RZ), 4.2, P(222, 226, 236)) end
		end
	end)
	F.pantalla = fs F.fin() if not ok then error(er) end
end
