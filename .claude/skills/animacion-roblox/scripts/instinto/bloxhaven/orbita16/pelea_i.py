# la pelea de Ippo sale de la del Instinto: mismo motor de golpes, otra gente adentro
def hace(s,r):
    a=s.index('-- INSTINTO, la pelea'); b=s.index('local M = {}')
    s=s[:a]+'''-- IPPO, la pelea: boxeo puro. Con el puño salen tres combos que rematan con gacela, gancho y Dempsey; con el pie, tres de cuerpo (el hígado, el paso y el gancho que gira).
-- El cuerpo, el golpe y el dibujo salen del mismo cuadro. Los guantes van puestos siempre (los dibuja el motor).
'''+s[b:]
    s=r(s,'local BL, CLA, AZU, VIO, TI = P(255, 255, 255), P(206, 226, 255), P(104, 156, 255), P(140, 120, 255), P(14, 16, 40)','local BL, CLA, AZU, VIO, TI = P(255, 255, 255), P(255, 240, 214), P(58, 124, 255), P(255, 74, 66), P(10, 16, 44)\nlocal DOR, GUA = P(255, 208, 104), P(214, 28, 34)\nlocal Au = require(script.Parent:WaitForChild("Aura"))\nlocal Vo = require(script.Parent.Parent:WaitForChild("Volumen"))\nlocal Ca = require(script.Parent.Parent:WaitForChild("Auras"))')
    a=s.index('-- EL PODER: PASO DE LUZ'); b=s.index('M.cool = 0')
    s=s[:a]+'''-- EL PODER: DEMPSEY. Entra meciéndose en ∞ y pega once ganchos y un cierre a todos los que tenga adelante; el último sale volando.
M.PODER = { cool = 7.5, radio = 26, dano = 6, clip = 7, vel = 1.18 }
'''+s[b:]
    s=r(s,'local DEL = { P(206, 232, 255), P(112, 176, 255), P(244, 250, 255), P(150, 160, 255) }','local DEL = { P(255, 250, 238), P(96, 156, 255), P(255, 255, 255), P(255, 214, 128) }')
    s=r(s,'then (if j % 3 == 0 then DEL[1] else piel)','then (if j % 3 == 0 then DEL[1] elseif k < 5 then GUA else piel)')
    s=r(s,"local SALE = { arriba","local SALE = { arriba")
    # estela: el puño deja rojo afuera, azul en el medio y blanco adentro
    s=r(s,'F.cinta(a, ta, b, tb, 1.05 * e0, 1.05 * e1, AZU, 1 - .8 * op * e1, 1.7)','F.cinta(a, ta, b, tb, 1.15 * e0, 1.15 * e1, if h.m == 3 then VIO else AZU, 1 - .85 * op * e1, 1.7)')
    # poder
    a=s.index('----------------------------------------------------------------- el poder: paso de luz'); b=s.index('----------------------------------------------------------------- combos\n')
    s=s[:a]+'''----------------------------------------------------------------- lo propio de Ippo: remates con nombre y el Dempsey
local remates, ochos, ajenas = {}, {}, {}
local function aro(p, d, r, g_, col, tr, falta, giro) if tr < 1 then F.aro3(Vo.hacia(p, d), r, g_, col, tr, 2.2, falta, giro) end end
local function remate(q, p, d, G) remates[#remates + 1] = { q = q, p = p, d = d, G = G, t = 0, n = (M.nr or 0) % 40 } M.nr = (M.nr or 0) + 1 if #remates > 4 then table.remove(remates, 1) end end
local function pintaRemate(q, cam)
	local u, p, d = q.t, q.p, q.d local e, op = fre(u / .32), 1 - clamp((u - .24) / .34, 0, 1) if op <= 0 then return end
	if q.q == "gacela" or q.q == "sube" then -- la gacela: sube con todo, la columna de aire se abre para arriba
		local h_y = (if q.q == "gacela" then 13 else 8) * e
		for i = 1, 14 do local a = i / 14 * 6.283 + h_(i, 41) local s = V(cos(a), 0, sin(a)) local l = h_y * (.55 + .6 * h_(i, 42)) local b = p + s * (.9 + 1.8 * e * h_(i, 43)) - Y * 1.5 F.tramo(b, Y * l * .3, b + s * l * .16 + Y * l, (Y + s * .4) * l * .3, .5 * op, .02, if i % 4 == 0 then DOR elseif i % 4 == 1 then VIO elseif i % 4 == 2 then BL else AZU, 1 - .9 * op, 2.1, 2) end
		for i = 0, 3 do local v = u - i * .055 if v > 0 then aro(p + Y * (h_y * .24 * i), Y, 1 + (4.6 - .7 * i) * fre(v / .34), .34 * (1 - v / .5) + .04, if i % 2 == 0 then BL else DOR, .05 + 2.1 * v, .2, u * 6 + i) end end
	elseif q.q == "dempsey" then -- el cierre: el ∞ se abre atrás del puño y tres anillos salen con el golpe
		local g_ = q.G * CF(0, 3.8, -.6) Au.cintas(g_, 5.2 * (.6 + .4 * e), 2.2, .6, reloj * 1.3, op, .55, 12, 0)
		for i = 0, 4 do local v = u - i * .045 if v > 0 then aro(p + d * (1.2 + 2.6 * i), d, 1.2 + (5.4 - .6 * i) * fre(v / .34), .42 * (1 - v / .55) + .05, if i % 3 == 0 then BL elseif i % 3 == 1 then AZU else VIO, .05 + 2 * v, .12, i) end end
		F.chispas("dem" .. q.n, u, p, d, 1.6, P(255, 236, 184), AZU)
	elseif q.q == "gira" or q.q == "curva" then -- el gancho: medio círculo de aire alrededor del cuerpo
		for i = 0, 3 do local v = u - i * .04 if v > 0 then local x = fre(v / .3) F.aro3(q.G * CF(0, 3.9 + .5 * (i - 1.5), 0) * A(.16 * sin(i * 2), 0, .16 * cos(i * 3)), (3.4 + .8 * i) * (.8 + .35 * x), .40 * op * (1 - .12 * i), if i % 3 == 0 then BL elseif i % 3 == 1 then VIO else DOR, 1 - .92 * op, 2.2, .45 + .1 * i, 5.2 * x + i * .5) end end
	elseif q.q == "palma" then -- al cuerpo: el aire entra por un lado y sale por el otro
		for i = 0, 2 do local v = u - i * .05 if v > 0 then aro(p + d * (2.2 * i + 3 * fre(v / .3)), d, .8 + (3.2 - .5 * i) * fre(v / .3), .30 * (1 - v / .5) + .04, if i == 1 then DOR else BL, .05 + 2.3 * v, .25, i * 2) end end
	end
end
local especial = { gacela = 1, dempsey = 1, gira = 1, palma = 1, sube = 1 }
local function ocho(G, k) Au.cintas(G * CF(0, 3.5, 0), 3.7, 1.7, 2.4, reloj, k, .5, 11, 0) end
function M.poderAjeno(p, dir) -- lo lanzó otro: se ven sus golpes adelante de donde está
	if not C or #ajenas > 24 then return end
	for i, h in C[M.PODER.clip].imp do ajenas[#ajenas + 1] = { t = -h.f / 60 / M.PODER.vel, p = p + dir * (4.5 + .35 * i), dir = dir, h = h, u = i == #C[M.PODER.clip].imp } end
end
function M.poder(c, s, e, cerca)
	if not C or not Mo.listo() or M.cool > 0 or g.raf or NO[s.est] or s.cq then return false end
	local dir = V(-sin(s.yaw), 0, -cos(s.yaw)) if e.mov.Magnitude > .3 then dir = e.mov.Unit end
	local L = M.blanco(c, s, e, cerca(s.p, 50), M.PODER.radio)
	g.n = nil g.obj = L g.guardia = nil g.ult = nil c.obj = L c.cola = nil g.dir = dir g.id = (g.id or 0) + 1
	g.raf = { L = L, t = 0, h = 1, dir = dir }
	M.cool = M.PODER.cool D.So.evento("oc_llama")
	local Rd = D.X.JuegoRed if Rd and Rd.poder then Rd.poder("tridentes", s.p, dir, s.yaw) end
	return true
end
'''+s[b:]
    a=s.index('local function rafaga(c, s, dt, cerca)'); b=s.index('function M.paso(c, s, e, dt, cerca)')
    s=s[:a]+'''local function rafaga(c, s, dt, cerca) -- el Dempsey: el cuerpo avanza meciéndose y cada cruce es un gancho
	local q, PO = g.raf, M.PODER local n = PO.clip local cl = C[n] local I = cl.imp
	local t0 = q.t q.t = min(q.t + dt * 60 * PO.vel, cl.n - 1)
	local L = q.L if L and (L.est == "fuera" or L.est == "ko" or not L.p) then L = nil q.L = nil for _, x in cerca(s.p, 16) do if not x.civil and x.est ~= "ulti" and x.est ~= "ko" then L = x q.L = x break end end end
	if L then local v = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) if v.Magnitude > .6 then g.dir = (g.dir * .55 + v.Unit).Unit end end
	while I[q.h] and q.t >= I[q.h].f do
		local h = I[q.h] q.h += 1 local ultimo = q.h > #I local G = CF(s.p + (s.off or V())) * A(0, math.atan2(-g.dir.X, -g.dir.Z), 0)
		local sale = salida(G, arcoDe(n, h), h) local h2 = table.clone(h) h2.re = if ultimo then "vuela" elseif q.h % 2 == 0 then "golpeA" else "golpeB" h2.dano = if ultimo then 19 else 8
		local n0 = 0 local E = s.esc or 1
		for _, x in cerca(s.p, h.al + 8) do local r = x.p - s.p local v = V(r.X, 0, r.Z) local m = v.Magnitude if n0 < 5 and m < (h.al + 1.6) * E + 1.8 * (x.esc or 1) and (m < 2.4 or (v / m):Dot(g.dir) > .1) and abs(r.Y) < 8 then n0 += 1 local di = if ultimo then g.dir else (g.dir * .35 + V()).Unit
			local b = dolor(c, x, h2, PO.dano * fuerza(c) * (if ultimo then 3 else 1), di, G, ultimo, s, 0) if n0 <= 2 then dibujaGolpe(b, (sale + di * .5).Unit, if ultimo then 1.9 else .95, if ultimo then s.p.Y else nil, x) if ultimo and n0 == 1 then remate("dempsey", b, di, G) end end end end
		if n0 == 0 then dibujaGolpe(G * h.p, sale, if ultimo then 1.3 else .6, nil) if ultimo then remate("dempsey", G * h.p, g.dir, G) end end
		if ultimo and Mo.seco then Mo.seco(.05) end
		D.Vfx.tr = min(1, (D.Vfx.tr or 0) + (if ultimo then .7 else .16)) D.Vfx.pausa = max(D.Vfx.pausa or 0, (if ultimo then 6 else 1.6) / 60) D.So.evento(if ultimo then "c_3" else "c_2", 1, .98 + .02 * q.h)
		if ultimo and D.Rompe and D.Rompe.listo_ then D.Rompe.golpe(s.p + g.dir * 3 + V(0, 1.5, 0), g.dir, 3) end
	end
	if q.t >= cl.n - 1.01 then g.raf = nil g.cuando = os.clock() return nil end
	local aire = VOL[s.est] local av, vy = nil, nil local h = I[q.h]
	if h and L then local v = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) local queda = max((h.f - q.t) / 60 / PO.vel, .05) av = g.dir * clamp((v.Magnitude - h.al * .9 - .4 * ((L.esc or 1) - 1)) / queda, -14, if q.h == 1 then 90 else 60) if aire then vy = clamp((L.p.Y - s.p.Y) / queda, -120, 95) end
	else av = g.dir * (if h then 9 else 2) if aire then vy = 0 end end
	g.f, g.fn = q.t, n
	return { clip = "ip_" .. n, k = q.t / 2, w = 1, avance = if aire then av else V(av.X, 0, av.Z), yaw = math.atan2(-g.dir.X, -g.dir.Z), vy = vy, quieto = true, id = "ipr" .. g.id, funde = 4 }
end
'''+s[b:]
    s=r(s,'local ajenas = {}\n','',0) if 'local ajenas = {}\n' not in s else s.replace('local ajenas = {}\n','')
    s=s.replace('"in_','"ip_').replace('K.vivo.in_guardia','K.vivo.ip_guardia').replace('id = "in"','id = "ip"').replace('INSTINTO combos','IPPO combos')
    s=r(s,'for n = 1, 6 do K.vivo','for n = 1, 7 do K.vivo')
    # el remate con nombre de cada golpe
    s=r(s,'then s.p.Y else nil, L) end\n','then s.p.Y else nil, L) if n0 == 1 and especial[h.q] and (h.dano >= 9) then remate(h.q, b, if h.q == "palma" then (sale + g.dir).Unit else g.dir, G) end end\n')
    s=r(s,'if g.raf then 0 else a1 - avance(c, z)','a1 - avance(c, z)')
    s=r(s,'if not g.raf then for i, h in c.imp do if (g.raf or i <= (g.tope or 9))','do for i, h in c.imp do if (g.raf or i <= (g.tope or 9))')
    s=r(s,'if g.id == id and g.n == n and g.t < h.f and g.sg','if g.id == id and (g.raf and g.f or g.n == n and g.t or 999) < h.f and g.sg')
    s=r(s,'	pinta(cam.CFrame, df)\n','''	for i = #remates, 1, -1 do local q = remates[i] if q.t > .6 then table.remove(remates, i) else pintaRemate(q, cam.CFrame) q.t += df end end
	if g.raf and G then g.oc = min(1, (g.oc or 0) + dt * 5) else g.oc = max(0, (g.oc or 0) - dt * 4) end if g.oc > .02 and G then ocho(G, g.oc) end
	pinta(cam.CFrame, df)
''')
    a=s.index('	for i = #ajenas, 1, -1 do'); b=s.index('\n',a)
    s=s[:a]+'	for i = #ajenas, 1, -1 do local q = ajenas[i] q.t += df if q.t >= 0 then table.remove(ajenas, i) local p = q.p + V(0, 3.4, 0) local d = (q.dir + V(0, .1, 0)).Unit dibujaGolpe(p, d, if q.u then 1.8 else .9, if q.u then q.p.Y else nil, nil) if q.u then remate("dempsey", p, q.dir, CFrame.lookAt(q.p, q.p + q.dir)) end D.So.evento(if q.u then "c_3" else "c_1", .7, 1.05) end end'+s[b:]
    s=r(s,'table.clear(ajenas) end','table.clear(ajenas) table.clear(remates) end')
    return s
