--!optimize 2
-- INSTINTO, la pelea: con el puño salen tres combos de brazos que rematan con una pierna y con el pie los tres de piernas.
-- El cuerpo, el golpe y el dibujo salen del mismo cuadro. Lo rápido se dibuja con barridos: cada bloque se abre en franjas de su color que siguen el camino real de ese punto.
local M = {}
local CF, V, A, P = CFrame.new, Vector3.new, CFrame.Angles, Color3.fromRGB
local min, max, clamp, floor, abs, pi, exp, sin, cos, rad = math.min, math.max, math.clamp, math.floor, math.abs, math.pi, math.exp, math.sin, math.cos, math.rad
local Y = V(0, 1, 0)
local F = require(script.Parent:WaitForChild("Fx"))
local I = require(script.Parent:WaitForChild("Impacto"))
local BL, CLA, AZU, VIO, TI = P(255, 255, 255), P(206, 226, 255), P(104, 156, 255), P(140, 120, 255), P(14, 16, 40)
local D, Mo
local C
local g = { gt = 0 } M.g = g
local NO = { nada = true, barra = true, borde = true, trepa = true, valla = true, pared = true, picada = true, impulso = true, fugaz = true, fugazA = true, rodada = true, heroe = true, desliza = true }
local VOL = { aire = true, vuela = true }
-- EL PODER: PASO DE LUZ. Desaparece y aparece al lado de cada enemigo que haya cerca, pegando uno tras otro; el último sale volando.
M.PODER = { cool = 7.5, radio = 46, n = 6, paso = .17, dano = 10 }
M.cool = 0
M.DANO = 1.9
M.VEL = 1.06
local function h_(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function fre(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end
----------------------------------------------------------------- leer los clips
local B, ri = nil, buffer.readi16
local function abre()
	local T, s = require(script.Parent:WaitForChild("Golpes")), nil
	s = T.b
	local L = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
	local K = table.create(256, 0) for i = 1, 64 do K[string.byte(L, i) + 1] = i - 1 end
	local b = buffer.create(#s // 4 * 3 + 4)
	local o = 0
	for i = 1, #s, 4 do
		local a, c, d, e = string.byte(s, i, i + 3)
		local n = K[a + 1] * 262144 + K[c + 1] * 4096 + K[d + 1] * 64 + K[e + 1]
		buffer.writeu8(b, o, n // 65536) buffer.writeu8(b, o + 1, n // 256 % 256) buffer.writeu8(b, o + 2, n % 256) o += 3
		if i % 16384 == 1 then task.wait() end
	end
	B = b C = T
end
local function pieza(o) local x, y, z = ri(B, o + 6) / 32767, ri(B, o + 8) / 32767, ri(B, o + 10) / 32767 return CF(ri(B, o) / 1024, ri(B, o + 2) / 1024, ri(B, o + 4) / 1024, x, y, z, math.sqrt(max(0, 1 - x * x - y * y - z * z))) end
local function clip(n, f) -- seis piezas en el orden de BloxHaven, respecto del punto donde está parado, mirando a −Z
	local q = C[n] f = clamp(f, 0, q.n - 1)
	local i = floor(f) local u = f - i local j = min(i + 1, q.n - 1)
	local r = table.create(6)
	for k = 0, 5 do local a = pieza(q.o + i * 72 + k * 12) if u > .001 then a = a:Lerp(pieza(q.o + j * 72 + k * 12), u) end r[k + 1] = a end
	return r
end
M.clip = clip
local function avance(c, f) local r = c.rec local i = clamp(f / 2, 0, #r - 1) local a = floor(i) return r[a + 1] + ((r[a + 2] or r[#r]) - r[a + 1]) * (i - a) end
local BLO = { [3] = 4, [4] = 3, [5] = 6, [6] = 5 } -- miembro de la animación → pieza de BloxHaven
local function punta(w, k, l) return w[k] * V(0, if k > 4 then -(l or 1) else -(l or 1), 0) end
----------------------------------------------------------------- dibujo
local golpes, tajos, rectos, ecos, rastros = {}, {}, {}, {}, {}
local gasto, reloj = 0, 0
local LARGO = { .62, 1, .74, .92, .5, .97, .68, .85, .56, .9, .7 }
local DEL = { P(206, 232, 255), P(112, 176, 255), P(244, 250, 255), P(150, 160, 255) }
local function franja(a, d, normal, grueso, fondo, color)
	local q = d - a local l = q.Magnitude if l < .04 then return end
	local x = q / l local z = normal - x * normal:Dot(x) if z.Magnitude < .02 then return end z = z.Unit
	gasto += 1
	F.malla("bloque", CFrame.fromMatrix((a + d) * .5, x, z:Cross(x), z), V(l + .06, grueso, fondo), color, 0)
end
-- barrido: lo que recorrió cada bloque en los últimos tres dibujos
local function barrido(n, f, lugar, color)
	local T = min(3.1, f) if T < 1.3 then return end
	local w = {} for i = 1, 4 do local z = f - T * (i - 1) / 3 local G = lugar(z) local r = clip(n, z) for k = 1, 6 do r[k] = G * r[k] end w[i] = r end
	local giro = floor(reloj * 24)
	for k = 1, 6 do
		if k == 2 then continue end
		local pu = if k == 1 then w[1][1].Position else punta(w[1], k)
		local viaje = (pu - (if k == 1 then w[4][1].Position else punta(w[4], k))).Magnitude
		if viaje < (if k == 1 then 1.9 else 1.35) or gasto > 110 then continue end
		local fu = clamp((viaje - 1.2) * .45 + .45, .35, 1)
		local m = 7
		local piel = color[k]
		for j = 1, m do
			local s = 1 - (j - .5) / m * 2
			local L = LARGO[(j * 7 + giro * 5 + k * 3) % 11 + 1] * fu
			local col = if k ~= 1 and (if k > 4 then s < -.35 else s < -.35) then (if j % 3 == 0 then DEL[1] else piel) else (if j % 2 == 0 then DEL[j % 4 + 1] else piel:Lerp(DEL[j % 4 + 1], .4))
			local antes = w[1][k] * V(0, s, 0)
			for i = 1, 3 do
				local u = clamp(L * 3 - (i - 1), 0, 1) if u < .03 then break end
				local q = w[i + 1][k] * V(0, s, 0) local e = q - antes
				franja(antes, antes + e * u, e:Cross(w[i][k].UpVector), 2 / m * (1.08 - .3 * (i - 1) / 3), (if k == 1 then .8 else .7) * (1 - .32 * (i - 1)), col)
				antes = q
			end
		end
	end
end
-- la estela de luz del miembro que pega: cinta blanca por adentro y azul por afuera
local function estela(n, f, lugar, h, op)
	local k = BLO[h.m] local pts = {}
	for i = 0, 6 do local z = clamp(min(f, h.f + 2) - i * 1.5, 0, 999) pts[#pts + 1] = lugar(z) * punta(clip(n, z), k, 1.02) end
	for i = 1, #pts - 1 do
		local a, b = pts[i + 1], pts[i]
		if (a - b).Magnitude < .12 then continue end
		local c0, c1 = pts[min(i + 2, #pts)], pts[max(i - 1, 1)]
		local ta, tb = (b - c0) * .33, (c1 - a) * .33
		local e0, e1 = 1 - i / (#pts - 1), 1 - (i - 1) / (#pts - 1)
		F.cinta(a, ta, b, tb, 1.5 * e0, 1.5 * e1, TI, 1 - .6 * op * e1, 0)
		F.cinta(a, ta, b, tb, 1.05 * e0, 1.05 * e1, AZU, 1 - .8 * op * e1, 1.7)
		F.cinta(a, ta, b, tb, .42 * e0, .42 * e1, BL, 1 - op * e1, 2.2)
	end
end
-- hacia dónde empuja el miembro en el contacto, y el arco que dibujó para llegar: salen de la animación, no de una tabla
local AR = {}
local function arcoDe(n, h) -- respecto del cuerpo en el momento del contacto
	local q = AR[h] if q then return q end
	local c, k = C[n], BLO[h.m] local a1 = avance(c, h.f)
	local function pt(z) return CF(0, 0, a1 - avance(c, z)) * punta(clip(n, z), k, 1.05) end
	local a, b, d = pt(max(0, h.f - 10)), pt(max(0, h.f - 4.5)), pt(h.f + 1)
	local cf, r = I.arco(a, b, d, 2.2)
	local v = d - pt(max(0, h.f - 2.5)) v = if v.Magnitude > .05 then v.Unit else V(0, 0, -1)
	q = { cf = cf, r = r, a = b, b = d, v = v }
	AR[h] = q return q
end
local SALE = { arriba = V(0, 1.1, -.35), aplasta = V(0, -1, -.5), baja = V(0, -.5, -.9), barre = V(0, .35, -.8), vuela = V(0, .25, -1.2) }
local function salida(G, q, h) -- mitad el gesto, mitad a dónde vuela el rival
	return G:VectorToWorldSpace((q.v * .75 + (SALE[h.re] or V(0, 0, -.8))).Unit)
end
local function fuerzaDe(h) return if h.dano >= 14 then 1.5 elseif h.dano >= 8 then 1.08 else .82 end
local function dibujaCorte(G, n, h, sigue) -- nace unos cuadros antes del contacto y viaja con el cuerpo; después queda en el aire
	local q, fz = arcoDe(n, h), fuerzaDe(h)
	if q.cf then tajos[#tajos + 1] = { t = 0, rel = q.cf, r = q.r, fz = fz, G = G, sigue = sigue } if #tajos > 5 then table.remove(tajos, 1) end
	else rectos[#rectos + 1] = { t = 0, a = q.a, b = q.b, fz = fz, G = G, sigue = sigue } if #rectos > 5 then table.remove(rectos, 1) end end
end
M.corte = dibujaCorte
local function dibujaGolpe(b, dir, fz, piso, L)
	golpes[#golpes + 1] = { t = 0, p = b, d = dir, fz = fz, z = floor(reloj * 31) % 97 + #golpes, piso = piso, sigue = if L then function() return if L.p and L.est ~= "fuera" then V(L.p.X, L.p.Y + 2.6 * (L.esc or 1), L.p.Z) else b end else nil }
	if #golpes > 6 then table.remove(golpes, 1) end
end
local function eco(ch, w, vida) -- una sombra de luz del cuerpo que queda atrás
	ecos[#ecos + 1] = { t = 0, w = w, T = vida or .22 } if #ecos > 7 then table.remove(ecos, 1) end
end
local TAMP = { V(2, 2, 1), V(1.15, 1.15, 1.15), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1) }
local function pinta(cam, dt)
	for i = #ecos, 1, -1 do local q = ecos[i] q.t += dt local u = q.t / q.T if u >= 1 then table.remove(ecos, i) continue end for k = 1, 6 do local p = F.malla("bloque", q.w[k], TAMP[k] * (1 - .12 * u), DEL[(k + i) % 4 + 1], .35 + .65 * u, Enum.Material.Neon) p.CastShadow = false end end
	for i = #tajos, 1, -1 do local q = tajos[i] if q.sigue then local G = q.sigue() if G then q.G = G else q.sigue = nil end end if q.t > .42 then table.remove(tajos, i) else I.tajo(q.G * q.rel, q.r, q.t, cam, q.fz) q.t += dt end end
	for i = #rectos, 1, -1 do local q = rectos[i] if q.sigue then local G = q.sigue() if G then q.G = G else q.sigue = nil end end if q.t > .22 then table.remove(rectos, i) else I.recto(q.G * q.a, q.G * q.b, q.t, cam, q.fz) q.t += dt end end
	for i = #rastros, 1, -1 do -- por dónde pasó: tres cintas que se afinan desde la cola
		local q = rastros[i] q.t += dt local u = q.t / .30 if u >= 1 then table.remove(rastros, i) continue end
		local d = q.b - q.a local e = d.Unit local n = e:Cross(Y) n = if n.Magnitude > .05 then n.Unit else V(1, 0, 0) local a = q.a + d * (u ^ 1.6)
		for k = 1, 5 do local o = (n * sin(k * 2.2 + q.z) + Y * cos(k * 1.7 + q.z)) * (.35 + .28 * k) local w = (1.5 - .22 * k) * (1 - u) F.cinta(a + o * .3, (q.b - a) * .33 + o, q.b, (q.b - a) * .33 - o, .05, w, if k == 1 then TI elseif k % 2 == 0 then AZU else BL, .05 + .7 * u, 2) end
	end
	for i = #golpes, 1, -1 do local q = golpes[i] if q.t > I.DURA then table.remove(golpes, i) else I.golpe(q, q.t, cam) q.t += dt end end
end
----------------------------------------------------------------- el poder: paso de luz
local PASOS = { { 1, 2 }, { 4, 3 }, { 1, 4 }, { 5, 2 }, { 3, 7 }, { 4, 4 } } -- combo y golpe de cada aparición; la última es el talón girando
local function blancos(p, dir, cerca) local T = {} for _, L in cerca(p, M.PODER.radio) do if #T < M.PODER.n and not L.civil and L.est ~= "ulti" then T[#T + 1] = L end end return T end
local ajenas = {}
function M.poderAjeno(p, dir) -- la lanzó otro: se ven los destellos al lado de cada enemigo
	if not C or #ajenas > 12 then return end
	local T = blancos(p, dir, M.L.cerca)
	for i = 1, M.PODER.n do local L = T[(i - 1) % max(1, #T) + 1] ajenas[#ajenas + 1] = { t = -i * M.PODER.paso, L = L, p = p + dir * (4 + 3 * i), dir = dir, i = i } end
end
function M.poder(c, s, e, cerca)
	if not C or not Mo.listo() or M.cool > 0 or g.raf or NO[s.est] or s.cq then return false end
	local dir = V(-sin(s.yaw), 0, -cos(s.yaw)) if e.mov.Magnitude > .3 then dir = e.mov.Unit end
	local T = blancos(s.p, dir, cerca)
	g.raf = { T = T, i = 0, t = 0, dir = dir } g.n = nil g.obj = nil g.guardia = nil g.ult = nil c.obj = nil c.cola = nil
	M.cool = M.PODER.cool D.So.evento("oc_llama")
	local Rd = D.X.JuegoRed if Rd and Rd.poder then Rd.poder("tridentes", s.p, dir, s.yaw) end
	return true
end
----------------------------------------------------------------- combos
local TIPO = { golpeA = { "cara", 16, nil, 1 }, golpeB = { "cara", 16, nil, -1 }, panza = { "panza", 12 }, vuela = { "vuela", 48, 34 }, arriba = { "vuela", 9, 46 }, aplasta = { "piso", 10 }, barre = { "vuela", 10, 17 }, baja = { "piso", 8 } }
local function corta() g.n = nil g.obj = nil end
function M.corta() corta() g.guardia = nil g.raf = nil end
function M.limpia() table.clear(golpes) table.clear(tajos) table.clear(rectos) table.clear(rastros) table.clear(ecos) table.clear(ajenas) end
function M.caen() return 0 end
local function arranca(c, s, e, cerca, k, sigue) -- sigue: viene encadenado del golpe anterior
	local base = if k == "P" then 3 else 0
	local n = base + 1
	if g.ult and (sigue or os.clock() - g.cuando < 1.1) and (g.ult > 3) == (base == 3) then n = base + (g.ult - base) % 3 + 1 end
	g.obj = M.blanco(c, s, e, cerca(s.p, 50), if s.est == "vuela" then 38 elseif base == 3 then 27 else 23)
	c.obj = g.obj
	local dir = V(-sin(s.yaw), 0, -cos(s.yaw)) if e.mov.Magnitude > .3 then dir = e.mov.Unit end
	if g.obj then local h = V(g.obj.p.X - s.p.X, 0, g.obj.p.Z - s.p.Z) if h.Magnitude > .3 then dir = h.Unit end end
	g.n = n g.t = 0 g.h = 1 g.dir = dir g.dio = false g.id = (g.id or 0) + 1 g.guardia = nil g.ult = n g.cuando = os.clock()
	D.So.evento("c_aire", .8, 1.06)
end
local function dolor(c, L, h, da, dir, G, ultimo, s, m)
	local ti = TIPO[h.re] or TIPO.golpeA local Pr = D.Prog
	local y = clamp((G * h.p).Y - L.p.Y, .6, 4.6 * L.esc)
	local b = V(L.p.X, L.p.Y + y, L.p.Z) - dir * (.5 * L.esc)
	M.L.golpea(L, { dano = max(1, floor(da * (.92 + .16 * math.random()) + .5)), dir = dir, empuje = ti[2] * (if ultimo then 1.25 else .8) * h.fu, alza = ti[3] and ti[3] * (if ultimo then 1.1 else 1) or nil, tipo = ti[1], punto = b + V(0, 1.2, 0), lado = ti[4] or 1 })
	c.golpes += 1 c.total = (c.total or 0) + 1 c.tc = 2.6 c.tg = 0
	c.ulti = min(1, (c.ulti or 0) + (if h.dano >= 14 then .07 else .035))
	if Pr then Pr.gana("f", if h.dano >= 14 then 3 elseif h.dano >= 9 then 1.6 else 1) end
	local x for _, q in M.L.luces do if q.L == L then x = q end end if x then x.inst = true end
	return b
end
local function fuerza(c) local Pr = D.Prog return M.DANO * (c.em and c.em.dano or 1) * (Pr and Pr.fuerza() * Pr.Eco.fuerzaGolpe(Pr.nivel) or 1) end
local function pega(c, s, h, cerca, ultimo)
	local G = CF(s.p + (s.off or V())) * A(0, math.atan2(-g.dir.X, -g.dir.Z), 0)
	local q_ = arcoDe(g.n, h) local sale = salida(G, q_, h)
	local E = s.esc or 1 local da = h.dano * fuerza(c) local n0 = 0
	local Ge = D.X.JuegoGente if Ge and Ge.lastima then Ge.lastima(s.p + g.dir * min(h.al * .6, 4), 3.4, 10, 16, g.dir) end
	for _, L in cerca(s.p, h.al + 9) do
		local r = L.p - s.p local v = V(r.X, 0, r.Z) local m = v.Magnitude local k = if m > .2 then (v / m):Dot(g.dir) else 1
		if n0 < 5 and m < (h.al + .9) * E + 1.8 * L.esc and (k > .25 or m < 2.2) and r.Y < 7.5 * E and r.Y > -6 * L.esc then
			n0 += 1
			local b = dolor(c, L, h, da, g.dir, G, ultimo, s, m)
			if n0 <= 2 then dibujaGolpe(b, sale, fuerzaDe(h) * (if ultimo then 1.12 else 1), if abs(s.p.Y - L.p.Y) < 3 and s.est == "suelo" and (ultimo or h.dano >= 10) then s.p.Y else nil, L) end
		end
	end
	local Vf = D.Vfx local fuerte = h.dano >= 14
	if n0 > 0 then
		g.dio = true if ultimo and fuerte and Mo.seco then Mo.seco(.05) end
		Vf.pausa = max(Vf.pausa or 0, (if fuerte then 5.5 elseif h.dano >= 8 then 3.4 else 2) / 60)
		Vf.tr = min(1, (Vf.tr or 0) + (if fuerte then .6 elseif h.dano >= 8 then .28 else .16))
		D.So.evento(if fuerte then "c_3" elseif h.dano >= 8 then "c_2" else "c_1", 1, 1.05)
	end
	if h.re == "aplasta" then
		local p = G * V(h.p.X, .1, h.p.Z)
		if n0 == 0 then dibujaGolpe(p + Y * .6, Y, 1.5, s.p.Y) Vf.tr = min(1, (Vf.tr or 0) + .45) D.So.evento("c_2", 1, .85) end
		if D.Rompe and D.Rompe.listo_ and s.est == "suelo" then D.Rompe.impacto(p, .45, { r = 14 }) end
	elseif D.Rompe and D.Rompe.listo_ then D.Rompe.golpe(s.p + g.dir * 3 + V(0, 1.5, 0), g.dir, if fuerte then 3 else 2) end
end
local function rafaga(c, s, dt, cerca) -- cada aparición: .17 s. Llega como un rayo, pega y ya está en el siguiente
	local q, PO = g.raf, M.PODER
	q.t -= dt
	if q.t <= 0 then
		q.i += 1
		if q.i > PO.n then g.raf = nil g.cuando = os.clock() return nil end
		local L for k = 0, #q.T - 1 do local z = q.T[(q.i - 1 + k) % #q.T + 1] if z.est ~= "fuera" and z.est ~= "ko" and z.p then L = z break end end
		q.L = L q.t = PO.paso * (if q.i == PO.n then 2.1 else 1) q.T0 = q.t q.dio = false
		local a = q.i * 2.4 q.lado = V(cos(a), 0, sin(a)) g.id = (g.id or 0) + 1
		D.So.evento("c_aire", .7, 1.25)
		if g.w then eco(nil, g.w, .26) end q.de = s.p + V(0, 2.8, 0)
	end
	local z = PASOS[(q.i - 1) % #PASOS + 1] local h = C[z[1]].imp[z[2]]
	local u = 1 - q.t / q.T0 local L = q.L
	local dest = if L then L.p + (if L.v then V(L.v.X, 0, L.v.Z) * .04 else V()) - q.dir * 0 else s.p + q.dir * 6
	if L then local e = dest - s.p local f = V(e.X, 0, e.Z) if u < .45 then q.ap = dest + q.lado * (h.al * .92 + .4 * ((L.esc or 1) - 1)) end if q.ap then local v = V(L.p.X - q.ap.X, 0, L.p.Z - q.ap.Z) if v.Magnitude > .3 then g.dir = v.Unit end end else g.dir = q.dir q.ap = dest end
	local av, vy = V(), 0
	if u < .5 then local v = (q.ap - s.p) / max(.02, q.T0 * .5 - u * q.T0) local m = V(v.X, 0, v.Z) if m.Magnitude > 260 then m = m.Unit * 260 end av = m vy = clamp(v.Y, -160, 160) end
	if u >= .5 and not q.dio then
		q.dio = true if q.de then local a = s.p + V(0, 2.8, 0) if (a - q.de).Magnitude > 3 then rastros[#rastros + 1] = { t = 0, a = q.de, b = a, z = q.i } if #rastros > 6 then table.remove(rastros, 1) end end end
		local G = CF(s.p + (s.off or V())) * A(0, math.atan2(-g.dir.X, -g.dir.Z), 0) dibujaCorte(G, z[1], h)
		local ultimo = q.i == PO.n local sale = salida(G, arcoDe(z[1], h), h) if ultimo and Mo.seco then Mo.seco(.05) end
		local h2 = table.clone(h) h2.re = if ultimo then "vuela" elseif q.i % 2 == 0 then "golpeA" else "golpeB" h2.dano = if ultimo then 17 else 9
		local n0 = 0
		for _, x in cerca(s.p, h.al + 6) do local r = x.p - s.p if n0 < 3 and V(r.X, 0, r.Z).Magnitude < h.al + 2.2 + 1.8 * x.esc and abs(r.Y) < 8 then n0 += 1 local v = V(r.X, 0, r.Z) local di = if v.Magnitude > .3 then v.Unit else g.dir dibujaGolpe(dolor(c, x, h2, PO.dano * fuerza(c) * (if ultimo then 1.7 else 1), di, G, ultimo, s, 0), (sale + di * .5).Unit, if ultimo then 1.75 else 1.05, if ultimo then s.p.Y else nil, x) end end
		if n0 == 0 then dibujaGolpe(G * h.p, sale, .8, nil) end
		D.Vfx.tr = min(1, (D.Vfx.tr or 0) + (if ultimo then .7 else .3)) D.Vfx.pausa = max(D.Vfx.pausa or 0, (if ultimo then 5 else 2) / 60) D.So.evento(if ultimo then "c_3" else "c_2", 1, 1.08)
	end
	local f = h.f - 6 + 9 * u + (if q.i == PO.n then 9 * max(0, u - .5) else 0)
	g.f, g.fn = f, z[1]
	return { clip = "in_" .. z[1], k = f / 2, w = 1, avance = if VOL[s.est] or (L and abs(L.p.Y - s.p.Y) > 3) then av else V(av.X, 0, av.Z), yaw = math.atan2(-g.dir.X, -g.dir.Z), vy = if VOL[s.est] then vy else nil, quieto = true, id = "inr" .. g.id, funde = 2 }
end
function M.paso(c, s, e, dt, cerca)
	c.g = nil if not C or not B then return nil end
	if NO[s.est] or s.cq then M.corta() c.cola = nil return nil end
	if g.raf then local r = rafaga(c, s, dt, cerca) if r then return r end end
	local aire = VOL[s.est]
	if not g.n and c.cola then local k = c.cola c.cola = nil arranca(c, s, e, cerca, k) end
	if not g.n then
		if s.est == "suelo" and s.v.Magnitude < 3 and e.mov.Magnitude < .1 then
			g.gt += dt g.guardia = true
			return { clip = "in_guardia", k = g.gt * 30 % (C.g.n / 2 - .5), w = 1, id = "in_guardia", quieto = false, funde = 5 }
		end
		g.guardia = nil return nil
	end
	local q = C[g.n] local I = q.imp
	g.t += dt * 60 * M.VEL
	while I[g.h] and g.t >= I[g.h].f do local h = I[g.h] g.h += 1 pega(c, s, h, cerca, g.h > #I) end
	local fin = I[#I].f
	if c.cola and g.t >= fin + 12 then local k = c.cola c.cola = nil arranca(c, s, e, cerca, k, true) q = C[g.n] I = q.imp fin = I[#I].f
	elseif g.t >= q.n - 1 or g.t > fin + 14 and (e.mov.Magnitude > .4 or e.salta or e.rueda) then g.cuando = os.clock() corta() return nil end
	local h = I[g.h] local L = g.obj local av, vy = nil, nil
	if L and (L.est == "fuera" or L.est == "ko") then L = nil g.obj = nil end
	if h and L then
		local v = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z)
		if v.Magnitude > .6 then g.dir = (g.dir * .4 + v.Unit).Unit end
		local queda = max((h.f - g.t) / 60 / M.VEL, .03)
		av = g.dir * clamp((v.Magnitude - h.al * .92 - .4 * (L.esc - 1)) / queda, -22, if g.h == 1 then 165 else 80)
		if aire then vy = clamp((L.p.Y + (if L.est == "vuela" then 0 else .6) - s.p.Y) / queda, -150, 95) end
	else
		local v = (avance(q, g.t + 1) - avance(q, g.t - 1)) * 30 * M.VEL
		av = g.dir * (if h then v + 6 else v)
		if aire then vy = max(min(s.v.Y, 12), -6) end
	end
	if not aire then av = V(av.X, 0, av.Z) end
	return { clip = "in_" .. g.n, k = g.t / 2, w = 1, avance = av, yaw = math.atan2(-g.dir.X, -g.dir.Z), vy = vy, quieto = true, id = "in" .. g.id, funde = 4 }
end
function M.rel() return nil end
local COL
local function colores() local ch = game:GetService("Players").LocalPlayer.Character COL = {} for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do local p = ch and ch:FindFirstChild(n) COL[i] = p and p.Color or P(220, 200, 180) end M.ct = os.clock() end
function M.dibuja(r, cam, G, T, dt)
	if not C or not Mo.dibujando() then return end
	local df = if (D.Vfx.pausa or 0) > 0 then 0 else min(dt, .1)
	reloj += dt gasto = 0
	if not COL or os.clock() - M.ct > 3 then colores() end
	local n, f = g.n, g.t
	if g.raf and g.fn then n, f = g.fn, g.f end
	g.w = nil
	if n and G then
		local c = C[n] local a1 = avance(c, f)
		local function lugar(z) return G * CF(0, 0, if g.raf then 0 else a1 - avance(c, z)) end
		local w = clip(n, f) for k = 1, 6 do w[k] = G * w[k] end g.w = w
		barrido(n, f, lugar, COL)
		if not g.raf then for i, h in c.imp do if f >= h.f - 5 and f < h.f + 2 and (g.tj or "") ~= g.id .. "." .. i then g.tj = g.id .. "." .. i local id = g.id dibujaCorte(lugar(h.f), n, h, function() if g.id == id and g.n == n and g.t < h.f and g.sg then return g.sg(h.f) end return nil end) end end end g.sg = lugar
		for _, h in c.imp do if f > h.f - 7 and f < h.f + 7 then estela(n, f, lugar, h, if f > h.f + 1 then 1 - (f - h.f - 1) / 6 else 1) break end end
	end
	for i = #ajenas, 1, -1 do local q = ajenas[i] q.t += df if q.t >= 0 then table.remove(ajenas, i) local p = if q.L and q.L.p and q.L.est ~= "fuera" then q.L.p else q.p dibujaGolpe(p + V(0, 2.6, 0), q.dir, if q.i == M.PODER.n then 1.7 else 1.05, if q.i == M.PODER.n then p.Y else nil, q.L) D.So.evento(if q.i == M.PODER.n then "c_3" else "c_1", .7, 1.1) end end
	pinta(cam.CFrame, df)
end
function M.ajeno(o, n, f, G) -- los golpes de otro jugador, según el cuadro que manda: sólo el dibujo
	if not Mo.dibujando() then return end
	if o.pn ~= n or f < (o.pf or 0) - 4 then o.pn = n o.pf = 0 end
	local q = C and C[n] if not q then return end
	for _, h in q.imp do if h.f > o.pf and h.f <= f then dibujaCorte(G, n, h) if h.dano >= 8 then dibujaGolpe(G * h.p, salida(G, arcoDe(n, h), h), fuerzaDe(h) * .9, if h.dano >= 14 then G.Y else nil) end end end
	o.pf = f
end
function M.armar(d, mo) D = d Mo = mo M.L = D.Ladrones M.blanco = D.X.Combos.blanco end
function M.empieza()
	task.spawn(function() local ok, e = pcall(abre) if not ok then warn("INSTINTO combos " .. tostring(e)) return end
		local K = require(script.Parent.Parent:WaitForChild("R6Clip"))
		for n = 1, 6 do K.vivo["in_" .. n] = function(k) return clip(n, k * 2) end end
		K.vivo.in_guardia = function(k) return clip("g", k * 2) end
	end)
end
return M
