--!native
--!optimize 2
-- MOTOS: lo propio de las motos (el resto es igual que en los autos: tránsito, choques, robarlas). Acá está cómo se arma la moto por piezas, cómo se sienta el que maneja,
-- cómo se inclina en las curvas, cómo se sube y se baja, y la pata de apoyo. El muñeco se arma con la cuenta de los brazos y las piernas hasta los puños y los pedalines.
local V, CF, ANG = Vector3.new, CFrame.new, CFrame.Angles; local sin, cos, abs, min, max, clamp, exp, pi, atan2, atan = math.sin, math.cos, math.abs, math.min, math.max, math.clamp, math.exp, math.pi, math.atan2, math.atan; local UP, CERO, LEJ, S = V(0, 1, 0), V(0, 0, 0), CF(0, -240, 0), 3
local M = { PZ = { 3, 4, 5, 6, 7, 8, 9, 10, 11 } }; local D
M.TEX = { m_robar = { "Robar la moto", "Steal the bike", "Roubar a moto" }, m_subir = { "Subir", "Get on", "Subir" }, m_bajar = { "Bajar", "Get off", "Descer" }, m_levanta = { "Levantar la moto", "Pick up the bike", "Levantar a moto" } }
M.EV = { m_patada = { { "chapa", 0, .35 }, { "corto", .02, .8 } }, m_monta = { { "tela", 0, 1.1 }, { "seco", .28, .5 }, { "chapa", .30, .25 } }, m_sale = { { "chapa", 0, 1.2 }, { "seco", .02, 1 }, { "agujas", .06, .6 }, { "viento", .05, .9, 1.1 }, { "queja", .10, .8 } }, m_rueda = { { "chapa", 0, 1 }, { "quiebra", .02, .5 }, { "pesado", .02, .6 } } }
local function sua(x) x = clamp(x, 0, 1); return x * x * (3 - 2 * x) end
local function uni(v, o) return v.Magnitude > .01 and v.Unit or o end
-- ───── la moto en piezas: la dirección gira con el manubrio, cada rueda en su eje y la pata se guarda al andar
function M.dire(a) local I = a.I; local p = I.s0 * S; return CF(p) * CFrame.fromAxisAngle(I.ej, clamp(a.dir, -.6, .6) * .85) * CF(-p) end
function M.coloca(a, set, PL, PC) local I = a.I; local cb = a.cf * a.tilt; local st; local w = a.rueda or 0; if a.l == 3 then st = cb * M.dire(a); local x = a.pv or 0; local pp = I.pata * S
		local del = st * CF(I.xf * S, I.zr * S, 0) * ANG(0, 0, -w); local tra = cb * CF(I.xt * S, I.zt * S, 0) * ANG(0, 0, -w * I.r / I.rt); local pat = cb * CF(pp) * ANG(0, 0, x * 1.35) * CF(-pp)
		for _, q in set do local k = q[2]; PL[#PL + 1] = q[1]; PC[#PC + 1] = (k == 9 and del or k == 8 and tra or k == 11 and pat or (k == 6 or k == 7 or k == 10) and st or cb) * q[3] end
	else for _, q in set do PL[#PL + 1] = q[1]; PC[#PC + 1] = cb * q[3] end end end
-- ───── inclinación: la que de verdad hace falta para doblar a esa velocidad, con tope por moto; parada se apoya en la pata
function M.inclina(a, dt, w, v, frena) local I = a.I; local par = abs(v) < 1.2 and not a.anda; a.pv = clamp((a.pv or 0) + (par and -dt / .3 or dt / .25), 0, 1); local q = -atan(v * w / 78); local tope = math.rad(I.lean); q = clamp(q, -tope, tope); if abs(v) < 9 then q *= abs(v) / 9 end; if par then q = -.10 end; a.ro += (q - a.ro) * (1 - exp(-(par and 5 or 7.5) * dt)); return a.ro end
-- ───── el muñeco: tronco, cabeza, brazos hasta los puños y piernas hasta los pedalines
local function miembro(pv, d, ade, l) local y = -d; local x = ade:Cross(y); x = uni(x, V(0, 0, 1)); local z = x:Cross(y); return CFrame.fromMatrix(pv + d * l, x, y, z) end
-- cb: marco de la moto ya inclinada · o: { ro, dir, ac, mira } · sal: tabla de 6 marcos en el mundo
function M.sienta(I, cb, o, sal) local ji = I.ji; local asi = I.asi * S; local ro, ac = o.ro or 0, o.ac or 0
	local To = CF(asi) * ANG(ro * .16, 0, clamp(ac * .0016, -.10, .10) - (o.aga or 0) * .28) * CF(-asi) * ji[1]; sal[1] = To
	local he = To * CF(0, 1.5, 0); local yaw = clamp((o.dir or 0) * 1.1 + (o.mira or 0), -.9, .9); local f = CF(he.Position) * ANG(-ro * .55, 0, 0) * ANG(0, -pi / 2 + yaw, 0) * ANG(-.10 + (o.aga or 0) * .1, 0, 0); sal[2] = f * CF(0, .5, 0)
	local st = o.st; for s = -1, 1, 2 do local g = st * V(ji.g.X, ji.g.Y, ji.g.Z * s); local sh = To * V(1.5 * s, .5, 0); local d = uni(g - sh, V(1, 0, 0)); local L = (g - sh).Magnitude; sh += d * clamp(L - 1.5, -.35, .35); sal[s < 0 and 3 or 4] = miembro(sh, d, To.LookVector, .5) end
	for s = -1, 1, 2 do local h = To * V(.72 * s, -1, 0); local p = V(ji.p.X, ji.p.Y, ji.p.Z * s); local d = uni(p - h, -UP); h += d * clamp((p - h).Magnitude - 2, -.45, .3); sal[s < 0 and 5 or 6] = miembro(h, d, abs(d.X) < .9 and V(1, 0, 0) or UP, 1) end
	for i = 1, 6 do sal[i] = cb * sal[i] end; return sal end
local INF
function M.prepara(inf) INF = inf or {}; for _, I in INF do if I.m and not I.ji.g then local p, g = I.pie * S, I.puno * S; I.ji.g = V(g.X, g.Y, abs(g.Z)); I.ji.p = V(p.X, p.Y + .02, max(abs(p.Z) + .22, .98)) end end end
local OP = { st = CFrame.identity }
function M.jinete(a, sal, mira) OP.ro = a.ro; OP.dir = a.dir; OP.ac = a.acx or 0; OP.mira = mira or 0; OP.aga = clamp((abs(a.v) - 70) / 90, 0, 1) * (a.I.lean > 46 and 1 or .45); OP.st = M.dire(a); return M.sienta(a.I, a.cf * a.tilt, OP, sal) end
-- ───── subir (T 0,95 s) y bajar (0,7 s) por la izquierda: se agarra del manubrio, pasa la pierna por arriba del asiento y se sienta
local A6, B6 = table.create(6, LEJ), table.create(6, LEJ); M.TS, M.TB = .95, .70
function M.parado(a) local I = a.I; return a.cf * CF(I.asi.X * S - .35, 0, -(I.an * S + 1.15)) * ANG(0, -pi / 2, 0) end -- al lado del asiento, mirando para adelante
local function pasa(a, de, u, sal) -- u: 0 parado al lado, 1 sentado. «de»: los 6 marcos de parado
	M.jinete(a, B6, 0); local cb = a.cf * a.tilt; local k = sua(u); local T0, T1 = de[1], B6[1]; local To = T0:Lerp(T1, k) + UP * (sin(k * pi) * .75); To *= ANG(-sin(k * pi) * .30, 0, 0); sal[1] = To; sal[2] = To * (T0:ToObjectSpace(de[2])):Lerp(T1:ToObjectSpace(B6[2]), k)
	local g = sua(u / .35); for i = 3, 4 do local s = i == 3 and -1 or 1; local st = cb * M.dire(a); local p = st * V(a.I.ji.g.X, a.I.ji.g.Y, a.I.ji.g.Z * s); local sh = To * V(1.5 * s, .5, 0); local d = uni(p - sh, UP); local L = (p - sh).Magnitude; local q = miembro(sh + d * clamp(L - 1.5, -.35, .6), d, To.LookVector, .5); sal[i] = (To * T0:ToObjectSpace(de[i])):Lerp(q, g) end
	sal[5] = (To * T0:ToObjectSpace(de[5])):Lerp(B6[5], sua((u - .1) / .8)) -- la izquierda queda abajo y termina en el pedalín
	local w = clamp((u - .08) / .84, 0, 1); local h = To * V(.62, -1, 0); local d0 = -UP; local d1 = To:VectorToWorldSpace(V(.35, -.05, 1)).Unit; local fin = -(B6[6].YVector); local d = w < .5 and d0:Lerp(d1, sua(w * 2)) or d1:Lerp(fin, sua(w * 2 - 1)); d = uni(d, d0); local q = miembro(h, d, uni(UP - d * UP:Dot(d), To.LookVector) * (w < .5 and 1 or 1), 1); local q2 = (To * T0:ToObjectSpace(de[6])):Lerp(q, sua(w * 5)); sal[6] = q2:Lerp(B6[6], sua((w - .8) / .2)); return sal end
M.pasa = pasa
function M.sube(a, de, t, sal) return pasa(a, de, t / M.TS, sal) end
function M.baja(a, de, t, sal) return pasa(a, de, 1 - t / M.TB, sal) end
function M.armar(d) D = d; M.listo_ = true end
return M
