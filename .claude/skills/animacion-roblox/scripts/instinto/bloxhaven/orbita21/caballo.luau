--!optimize 2
-- CANELA, la yegua de Amos Quill: alazana oscura de crines claras, con montura, manta tejida y riendas. Modelo, pasos y jinete propios.
-- Se la llama con dos toques rápidos de SALTAR (silbido). Viene al galope, el jugador monta solo y desde ahí camina, trota, galopa y salta con ella. Dos toques otra vez: baja.
-- El cuerpo se mueve con la misma física de siempre (más rápida); acá se dibujan la yegua y la pose del jinete. Las patas salen de cuentas: el casco que apoya no patina.
local M = {}
local F = require(script.Parent:WaitForChild("Fx"))
local SON = require(script.Parent:WaitForChild("Sonidos"))
local Es = require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo"))
local V, V2, CF, A, P = Vector3.new, Vector2.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, pi, min, max, abs, floor, clamp, exp, sqrt = math.sin, math.cos, math.pi, math.min, math.max, math.abs, math.floor, math.clamp, math.exp, math.sqrt
local MT = Enum.Material local LIS, TEL, CUE, MET = MT.SmoothPlastic, MT.Fabric, MT.Leather, MT.Metal
local W, UP, CERO = workspace, V(0, 1, 0), V(0, 0, 0)
local yo = game:GetService("Players").LocalPlayer
local D, Mo
local function ss(a, b, x) local u = clamp((x - a) / (b - a), 0, 1) return u * u * (3 - 2 * u) end
local function mez(a, b, u) return a + (b - a) * u end
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
----------------------------------------------------------------- el modelo: huesos y piezas
-- 1 cuerpo · 2-4 cuello · 5 cabeza · 6-7 orejas · 8-12 cola · 13-15 mano izq · 16-18 mano der · 19-22 pata izq · 23-26 pata der
local PI = {}
local C1, C2, C3, CR, CR2, NEG, CAS = P(112, 62, 38), P(88, 48, 32), P(58, 36, 30), P(236, 218, 180), P(214, 190, 146), P(20, 16, 16), P(62, 50, 44)
local MO1, MO2, MO3, TU, TE, HIE = P(134, 82, 48), P(94, 56, 36), P(66, 40, 28), P(48, 142, 138), P(196, 96, 62), P(196, 190, 178)
local function z(b, cf, t, c, f, m) PI[#PI + 1] = { b, { cf, t, c, f or "e", m or LIS } } end
do
	z(1, CF(0, -.05, -.1), V(2.02, 2.12, 3.6), C1) z(1, CF(0, -.04, -1.45), V(1.94, 2.2, 2.1), C1) z(1, CF(0, .08, -2.02), V(1.48, 1.72, 1.35), C1) z(1, CF(0, -.36, .2), V(1.78, 1.56, 3.0), C2) z(1, CF(0, .58, .15), V(1.22, .98, 3.5), C1) z(1, CF(0, .80, -1.3), V(.74, .84, 1.7), C1)
	z(1, CF(0, .22, 1.52), V(1.96, 2.02, 2.15), C1) for s = -1, 1, 2 do z(1, CF(s * .56, -.10, -1.5) * A(.28, 0, 0), V(1.02, 2.05, 1.5), C1) z(1, CF(s * .50, .06, 1.78) * A(-.15, 0, 0), V(1.16, 1.96, 1.8), C1) z(1, CF(s * .34, -.42, -2.18), V(.72, .9, .72), C1:Lerp(C2, .4)) end z(1, CF(0, .62, 2.45), V(.52, .55, .7), C1)
	-- cuello
	z(2, CF(0, .22, .10), V(1.24, 2.1, 1.9), C1) z(3, CF(0, .32, .02), V(1.0, 1.8, 1.46), C1) z(4, CF(0, .36, -.02), V(.82, 1.6, 1.16), C1) z(2, CF(0, .1, -.42), V(.9, 1.5, 1.0), C1:Lerp(C2, .3))
	for b = 2, 4 do for i = 0, 2 do local k = (b - 2) * 3 + i local y = .06 + i * .32 local e = 1 - .05 * k z(b, CF(.05, y, .74 - (b - 2) * .13) * A(.35, 0, .12 * sin(k * 2)), V(.36, .66, .52) * e, if k % 2 == 0 then CR else CR2) z(b, CF(.42 - (b - 2) * .05, y - .22, .52 - (b - 2) * .10) * A(.25 + .2 * h(k, 3), 0, .38), V(.17, .98 - .04 * k, .46), if k % 2 == 0 then CR2 else CR) z(b, CF(.50 - (b - 2) * .05, y - .42, .34 - (b - 2) * .09) * A(.1, 0, .22), V(.12, .70, .30), CR) end end
	-- cabeza
	z(5, CF(0, .05, -.26), V(.86, .96, 1.24), C1) z(5, CF(0, -.05, -1.04) * A(-.04, 0, 0), V(.60, .68, 1.6), C1) z(5, CF(0, -.15, -1.72), V(.58, .62, .82), C3) z(5, CF(0, -.36, -1.74), V(.44, .28, .62), C3:Lerp(P(120, 86, 78), .3)) z(5, CF(0, -.34, -1.0), V(.42, .46, 1.3), C2) z(5, CF(0, .27, -.98) * A(-.06, 0, 0), V(.24, .13, 1.55), CR) z(5, CF(0, .30, -.42), V(.34, .16, .5), CR)
	for s = -1, 1, 2 do z(5, CF(s * .23, -.20, -.36), V(.46, .88, .98), C1) z(5, CF(s * .385, .13, -.56), V(.17, .25, .28), NEG, "e", MT.Glass) z(5, CF(s * .455, .19, -.61), V(.05, .07, .07), P(250, 246, 236)) z(5, CF(s * .33, .28, -.52) * A(0, 0, s * -.3), V(.26, .15, .44), C1) z(5, CF(s * .19, -.08, -2.03), V(.12, .17, .13), NEG)
		z(if s < 0 then 6 else 7, CF(0, .26, 0), V(.23, .66, .20), C1) z(if s < 0 then 6 else 7, CF(0, .24, -.075), V(.13, .46, .10), C3) end
	z(5, CF(.03, .44, -.34) * A(.35, 0, .1), V(.36, .20, .74), CR) z(5, CF(-.09, .38, -.62) * A(.55, .2, 0), V(.20, .14, .56), CR2) z(5, CF(.10, .35, -.68) * A(.6, -.2, 0), V(.17, .12, .50), CR)
	-- cabezada: tiras de cuero, frontalera y argollas
	for _, q in { { 0, .30, -1.30, .62, .05, .12 }, { 0, -.55, -1.22, .50, .05, .12 } } do z(5, CF(q[1], q[2], q[3]), V(q[4], q[5], q[6]), MO3, "b", CUE) end z(5, CF(0, .50, -.16), V(.66, .06, .12), MO3, "b", CUE) z(5, CF(0, .43, -.60) * A(.4, 0, 0), V(.72, .06, .11), TU, "b", TEL)
	for s = -1, 1, 2 do z(5, CF(s * .335, -.12, -1.26), V(.05, .84, .12), MO3, "b", CUE) z(5, CF(s * .435, .02, -.42) * A(-.45, 0, 0), V(.05, 1.0, .11), MO3, "b", CUE) z(5, CF(s * .37, -.24, -1.46), V(.09, .24, .24), HIE, "e", MET) z(5, CF(s * .46, .40, -.52), V(.10, .17, .17), P(214, 170, 92), "e", MET) end
	-- cola
	for i = 0, 4 do local w = ({ .46, .60, .62, .50, .32 })[i + 1] z(8 + i, CF(0, -.26, 0), V(w, .98, w * .9), if i % 2 == 0 then CR else CR2) z(8 + i, CF(.10, -.32, .12), V(w * .55, .92, w * .5), if i % 2 == 0 then CR2 else CR) end
	-- manos y patas (dos con medias claras)
	for s = 0, 1 do local b = 13 + s * 3 local me = if s == 0 then CR else C3 z(b, CF(0, -.30, .03), V(.76, 1.42, .98), C1) z(b, CF(0, -.86, -.01), V(.46, 1.12, .58), C2) z(b, CF(0, -1.29, -.03), V(.40, .48, .46), C2) z(b + 1, CF(0, -.48, 0), V(.27, 1.20, .35), if s == 0 then C2 else C3) z(b + 1, CF(0, -.76, 0), V(.29, .72, .37), me) z(b + 1, CF(0, -1.03, .02), V(.35, .36, .41), me) z(b + 2, CF(0, -.14, -.02), V(.29, .46, .34), me) z(b + 2, CF(0, -.41, -.05), V(.46, .28, .46), CAS, "c") z(b + 2, CF(0, -.30, -.05), V(.44, .22, .50), CAS) end
	for s = 0, 1 do local b = 19 + s * 4 local me = if s == 1 then CR else C3 z(b, CF(0, -.42, .06), V(.96, 1.80, 1.50), C1) z(b, CF(0, -1.06, -.06), V(.66, .84, .88), C1) z(b + 1, CF(0, -.34, 0), V(.56, 1.32, .74), C1) z(b + 1, CF(0, -.88, .02), V(.38, .92, .48), C2) z(b + 1, CF(0, -1.18, .05), V(.38, .46, .54), C2) z(b + 2, CF(0, -.44, 0), V(.29, 1.12, .39), if s == 1 then C2 else C3) z(b + 2, CF(0, -.68, 0), V(.31, .66, .41), me) z(b + 2, CF(0, -.94, .02), V(.37, .36, .42), me) z(b + 3, CF(0, -.13, -.02), V(.30, .42, .35), me) z(b + 3, CF(0, -.37, -.04), V(.47, .26, .47), CAS, "c") z(b + 3, CF(0, -.27, -.04), V(.45, .20, .50), CAS) end
	-- manta tejida: franjas propias que abrazan el lomo
	local FR = { { -.98, .16, MO3 }, { -.80, .20, CR }, { -.56, .30, TU }, { -.32, .18, TE }, { -.06, .34, CR }, { .22, .22, TU }, { .44, .22, TE }, { .72, .34, TU }, { .98, .18, CR }, { 1.15, .16, MO3 } }
	for _, q in FR do z(1, CF(0, 1.075, q[1]), V(1.15, .06, q[2]), q[3], "b", TEL) for s = -1, 1, 2 do z(1, CF(s * .78, .92, q[1]) * A(0, 0, s * -.62), V(.58, .06, q[2]), q[3], "b", TEL) z(1, CF(s * 1.04, .38, q[1]) * A(0, 0, s * -1.38), V(.86, .06, q[2]), q[3], "b", TEL) end end
	-- montura: asiento, borrén, cuerno, faldones, cincha, estribos, rollo y alforjas
	z(1, CF(0, 1.20, .10), V(1.12, .34, 1.70), MO1, "e", CUE) z(1, CF(0, 1.24, .12), V(.80, .26, 1.24), MO2, "e", CUE) z(1, CF(0, 1.36, -.66) * A(-.35, 0, 0), V(.92, .56, .36), MO1, "e", CUE) z(1, CF(0, 1.72, -.80), V(.17, .46, .17), MO2, "e", CUE) z(1, CF(0, 1.92, -.82), V(.36, .13, .36), MO1, "e", CUE) z(1, CF(0, 1.42, .92) * A(.40, 0, 0), V(1.12, .62, .28), MO1, "e", CUE)
	for s = -1, 1, 2 do z(1, CF(s * 1.02, .62, .05) * A(0, 0, s * .16), V(.12, 1.30, 1.05), MO1, "e", CUE) z(1, CF(s * 1.10, .02, -.02) * A(0, 0, s * .05), V(.10, 1.20, .58), MO2, "e", CUE) z(1, CF(s * 1.13, .56, .05), V(.07, .22, .22), P(214, 170, 92), "e", MET)
		z(1, CF(s * 1.22, -.62, -.04), V(.07, .62, .10), MO3, "b", CUE) z(1, CF(s * 1.22, -1.02, -.24) * A(.45, 0, 0), V(.34, .10, .10), MO2, "b", MT.Wood) z(1, CF(s * 1.22, -1.24, -.04), V(.40, .09, .44), MO2, "b", MT.Wood) z(1, CF(s * 1.04, -1.08, -.04), V(.07, .36, .30), MO2, "b", MT.Wood) z(1, CF(s * 1.40, -1.08, -.04), V(.07, .36, .30), MO2, "b", MT.Wood)
		z(1, CF(s * 1.02, .40, 1.52) * A(0, 0, s * .10), V(.34, .86, .92), MO2, "e", CUE) z(1, CF(s * 1.14, .62, 1.52) * A(0, 0, s * .10), V(.20, .44, .90), MO1, "e", CUE) z(1, CF(s * 1.24, .48, 1.52), V(.07, .15, .15), P(214, 170, 92), "e", MET) z(1, CF(s * .98, -.40, -.48) * A(0, 0, s * .22), V(.08, 1.20, .26), MO3, "b", CUE) end
	z(1, CF(0, -1.12, -.48), V(1.5, .10, .26), MO3, "b", CUE) z(1, CF(0, 1.30, 1.38) * A(0, 0, pi / 2), V(.56, 1.70, .56), P(206, 186, 146), "c", TEL) for _, x in { -.52, .52 } do z(1, CF(x, 1.30, 1.38) * A(0, 0, pi / 2), V(.60, .10, .60), MO3, "c", CUE) end for _, x in { -.86, .86 } do z(1, CF(x, 1.30, 1.38), V(.05, .40, .40), TE, "e", TEL) end
	z(1, CF(0, .02, -2.42) * A(.35, 0, 0), V(1.16, .16, .10), MO3, "b", CUE) z(1, CF(0, -.02, -2.52), V(.26, .26, .10), P(214, 170, 92), "e", MET)
end
local ALTO = 3.45 -- del suelo al centro del cuerpo
local function hace(padre)
	local o = { m = Instance.new("Model"), p = {}, r = {}, b = {}, h = table.create(26, CF()), w = table.create(#PI), fase = 0, v = 0, aire = 0, pit = 0, rol = 0, cola = {}, nz = 0, t = 0, id = 0 } o.m.Name = "Canela"
	for i, q in PI do local p, c = Es.piezaDe(q[2]) p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.Parent = o.m o.p[i] = p o.r[i] = c or q[2][1] o.b[i] = q[1] end
	o.m.Parent = padre return o
end
M.hace = hace
local function hueso(a, b, X) local y = (a - b) y = if y.Magnitude > .001 then y.Unit else UP local x = X - y * X:Dot(y) x = x.Unit return CFrame.fromMatrix(a, x, y, x:Cross(y)) end
local function dobla(a, b, l1, l2, polo) -- dos huesos: dónde queda la articulación
	local d = b - a local m = clamp(d.Magnitude, .2, l1 + l2 - .01) local u = d.Unit b = a + u * m local x = (l1 * l1 - l2 * l2 + m * m) / (2 * m) local y = sqrt(max(0, l1 * l1 - x * x)) local n = polo - u * polo:Dot(u) return a + u * x + n.Unit * y, b
end
-- los aires: cuándo apoya cada una (mano izq, mano der, pata izq, pata der), cuánto dura el apoyo, cuánto barre y cuánto levanta
local PASO = { { 3.5, { .25, .75, 0, .5 }, .62, 2.0, .42 }, { 17, { .5, 0, 0, .5 }, .42, 2.5, .72 }, { 34, { .52, .36, .0, .13 }, .24, 3.3, 1.15 } }
local function aires(v)
	local a, b, u = PASO[1], PASO[1], 0 if v >= PASO[3][1] then a = PASO[3] b = a elseif v > PASO[2][1] then a = PASO[2] b = PASO[3] u = ss(20, 28, v) elseif v > PASO[1][1] then a = PASO[1] b = PASO[2] u = ss(7, 12, v) end
	local of = {} for i = 1, 4 do local d = (b[2][i] - a[2][i] + .5) % 1 - .5 of[i] = a[2][i] + d * u end return of, mez(a[3], b[3], u), mez(a[4], b[4], u), mez(a[5], b[5], u)
end
local LADO = { -1, 1, -1, 1 }
-- pone la yegua: G = el suelo bajo ella, mirando a -Z · v = velocidad · vy = velocidad vertical si está en el aire · gira = cuánto dobla (rad/s) · q = { mira, cabeza }
local function pone(o, G, v, vy, gira, dt, q)
	q = q or {} o.t += dt local t = o.t o.v += (v - o.v) * (1 - exp(-10 * dt)) v = o.v
	local of, du, ba, al = aires(v) local quieta = 1 - ss(.3, 2.2, v) local gal = ss(20, 30, v) local tro = ss(7, 12, v) * (1 - gal)
	local fr = if v > .15 then clamp(v * du / ba, .5, 3.2) else 0 local f0 = o.fase o.fase = (o.fase + fr * dt) local fa = o.fase
	o.aire += ((if vy then 1 else 0) - o.aire) * (1 - exp(-(if vy then 16 else 12) * dt)) local ai = o.aire local sv = vy or o.vy or 0 o.vy = sv
	o.pit += ((if vy then clamp(sv / 46, -1, 1) * .34 else 0) - o.pit) * (1 - exp(-9 * dt)) o.rol += (clamp(-(gira or 0) * min(v, 30) * .0052, -.16, .16) - o.rol) * (1 - exp(-7 * dt))
	local w2 = 2 * pi * fa local pas = (1 - quieta) * (1 - ai)
	local bob = pas * ((.05 * cos(2 * w2) * (1 - tro) * (1 - gal)) + .15 * tro * cos(2 * w2 + .6) + .24 * gal * cos(w2 - .5)) + quieta * .012 * sin(t * 1.5) - .10 * gal - (o.hun or 0)
	o.hun = (o.hun or 0) * exp(-8 * dt)
	local pit = o.pit + pas * (.115 * gal * sin(w2 + .9) + .016 * tro * sin(2 * w2)) + (q.para or 0) * .62
	local H = o.h local B = G * CF(0, ALTO + bob + (q.para or 0) * .9, 0) * CF(0, 0, 1.2 * (q.para or 0)) * A(pit, 0, o.rol) H[1] = B o.B = B
	-- cuello: sube quieta, se estira al galope y cabecea con el paso
	local cab = pas * (.06 * (1 - gal) * sin(2 * w2 + 1) + .10 * gal * sin(w2 + 2.4)) + quieta * (.05 * sin(t * .55) + .03 * sin(t * 1.3)) local th = mez(.62, .98, max(gal, ss(2, 14, v) * .45)) + cab - pit * .7 - .25 * ai * clamp(sv / 46, -.4, 1) + (q.cab or 0) local gi = clamp((q.mira or 0) + (gira or 0) * .05, -.5, .5)
	local N = B * CF(0, .52, -1.86) * A(-th - .10, gi * .4, 0) H[2] = N N = N * CF(0, .92, 0) * A(.10, gi * .4, 0) H[3] = N N = N * CF(0, .88, 0) * A(.13, gi * .4, 0) H[4] = N
	local ca = N * CF(0, .92, -.04) local cc = (G - G.Position) * A(-.62 - .22 * quieta + .30 * gal + cab * .8 + pit * .3 + .10 * sin(t * .8) * quieta, gi * 1.6, o.rol * .5) H[5] = CF(ca.Position) * cc
	for s = 0, 1 do local k = if s == 0 then -1 else 1 local tic = max(0, sin(t * (1.1 + .3 * s) + s * 2) - .93) * 6 H[6 + s] = H[5] * CF(k * .25, .42, .02) * A(.10 - .75 * gal - .2 * ai + .3 * tic, k * (.3 + .5 * tic), k * -.22) end
	-- cola: cada tramo sigue al anterior con retraso y el aire la levanta
	local cp = B * CF(0, .62, 2.62) local ata = cp.Position local ho = G.LookVector
	for i = 1, 5 do local c = o.cola[i] local lar = .60 local lib = ata + (-ho * (.55 + 1.1 * gal + .3 * tro) * (1 - .10 * i) - UP * (.95 - .70 * gal - .15 * tro) + G.RightVector * (.16 * sin(t * (1.6 + 2.2 * gal) - i * .8) * (.5 + i * .3))).Unit * lar if not c or (c - lib).Magnitude > 4 then c = lib end c = c:Lerp(lib, 1 - exp(-(22 - 3 * i) * dt)) local d = c - ata c = ata + (if d.Magnitude > .01 then d.Unit else -UP) * lar o.cola[i] = c H[7 + i] = hueso(ata, c, G.RightVector) ata = c end
	-- patas
	local pisa for i = 1, 4 do
		local de = i <= 2 local s = LADO[i] local p = (fa + of[i]) % 1 local p0 = (f0 + of[i]) % 1
		if v > 1 and ai < .3 and (p < p0) then pisa = pisa or {} pisa[#pisa + 1] = i end
		local x, y, zz, inc if p < du then local u = p / du zz = (u - .5) * ba y = 0 inc = .30 * ss(.72, 1, u) else local w = (p - du) / (1 - du) local e = w * w * (3 - 2 * w) zz = (.5 - e) * ba y = al * sin(pi * w ^ .85) * (if de then 1 else .82) inc = (if de then 1.25 else .95) * sin(pi * min(1, w * 1.12)) * (.35 + .65 * al) end
		zz *= pas > 0 and 1 - quieta or 0 y *= 1 - quieta inc *= 1 - quieta if quieta > 0 then local de_ = ({ 0, .10, -.12, .16 })[i] zz += de_ * quieta if i == 4 then inc += .42 * quieta y += .05 * quieta end end
		x = s * mez(.52, .36, gal) local fz = (if de then -1.52 else 1.98) + zz
		if q.pata and i == 2 then y += .55 * q.pata fz -= .5 * q.pata inc += .9 * q.pata end
		local pie = G * V(x, y, fz)
		if ai > .01 then local su = clamp(sv / 46 * 1.2, -1, 1) local a = if de then V(x, mez(.55, 1.55, su * .5 + .5), mez(-2.9, -1.75, su * .5 + .5)) else V(x, mez(1.35, .75, su * .5 + .5), mez(1.35, 3.0, su * .5 + .5)) local r = G * CF(0, 0, 0) * A(pit * .8, 0, 0) pie = pie:Lerp(r * a, ai) inc = mez(inc, if de then (if su > 0 then 1.3 else .15) else (if su > 0 then 1.0 else .7), ai) end
		if (q.para or 0) > 0 and de then pie = pie:Lerp(B * V(x, -1.35 + .25 * sin(t * 9 + i * 2), -2.35), q.para) inc = mez(inc, 1.4, q.para) end
		local g = G * A(inc, 0, 0) g -= g.Position local X = G.RightVector
		if de then local b = 13 + (i - 1) * 3 local hom = B * V(s * .56, -.70, -1.42 + zz * .12) local men = pie + g * V(0, .55, .10) local ro ro, men = dobla(hom, men, 1.30, 1.05, -G.LookVector * -1) H[b] = hueso(hom, ro, X) H[b + 1] = hueso(ro, men, X) H[b + 2] = hueso(men, men - g * V(0, .55, .10), X)
		else local b = 19 + (i - 3) * 4 local cad = B * V(s * .54, .02, 1.62 + zz * .08) local men = pie + g * V(0, .50, .08) local cor = men + g * A(-.10 - inc * .15, 0, 0) * V(0, .95, .20 - .12 * inc) local ro ro, cor = dobla(cad, cor, 1.25, 1.20, G.LookVector) H[b] = hueso(cad, ro, X) H[b + 1] = hueso(ro, cor, X) H[b + 2] = hueso(cor, men, X) H[b + 3] = hueso(men, men - g * V(0, .50, .08), X) end
	end
	local w, bb, r = o.w, o.b, o.r for i = 1, #r do w[i] = H[bb[i]] * r[i] end W:BulkMoveTo(o.p, w, Enum.BulkMoveMode.FireCFrameChanged) o.vis = true o.G = G
	return pisa
end
M.pone = pone
local LEJOS = CF(0, -900, 0)
local function esconde(o) if o and o.vis then o.vis = false for i = 1, #o.p do o.w[i] = LEJOS end W:BulkMoveTo(o.p, o.w, Enum.BulkMoveMode.FireCFrameChanged) end end
M.esconde = esconde
----------------------------------------------------------------- el jinete: seis piezas (torso, cabeza, brazo izq, brazo der, pierna izq, pierna der) medidas desde el suelo
local function bloque(a, b, X) local y = (a - b).Unit local x = (X - y * X:Dot(y)).Unit return CFrame.fromMatrix(a - y, x, y, x:Cross(y)) end -- de arriba (a) hacia abajo (b), dos de largo
local function jinete(o, R, dt, q) -- R = la raíz del jugador (en el suelo)
	local B = R:Inverse() * o.B local v = o.v local gal = ss(20, 30, v) local tro = ss(7, 12, v) * (1 - gal) local w2 = 2 * pi * o.fase
	local post = (tro * .16 * max(0, sin(2 * w2 + 1.2)) + gal * (.10 + .10 * sin(w2 + .4))) * (1 - o.aire) + .30 * o.aire -- se levanta en los estribos
	local inc = -.04 - .10 * tro - .42 * gal - .22 * o.aire * clamp((o.vy or 0) / 46, -.5, 1) + .04 * sin(w2 * (if gal > .5 then 1 else 2)) * (tro + gal)
	local as = B * V(0, 1.34 + post, .22 - .10 * gal) local r, y = V(1, 0, 0), V(0, 1, 0) local rot = CFrame.fromMatrix(CERO, B.RightVector, B.RightVector:Cross(B.LookVector), -B.LookVector) * A(-B.LookVector.Y * .6 + inc, 0, 0)
	local T = CF(as) * rot * CF(0, 1.0, 0) local cb = q and q.cabeza or 0 local C = T * CF(0, 1.0, 0) * A(-inc * .75 + .02 * sin(o.t * .9), cb, 0) * CF(0, .5, 0)
	local mI, mD = B * V(-.16, 2.02, -1.10), B * V(.20, 1.98, -1.06) mI += V(0, .05 * sin(w2 * 2), 0) * (tro + gal)
	if q and q.apunta and q.apunta > 0 then local ho = T * V(1.0, .72, 0) local di = R:VectorToObjectSpace(q.dir or R.LookVector) mD = mD:Lerp(ho + (di + V(0, .02, 0)).Unit * 1.98, ss(0, 1, q.apunta)) end if q and q.boca and q.boca > 0 then mI = mI:Lerp(C * V(-.10, -.18, -.62), ss(0, 1, q.boca)) end
	local cI, cD = T * V(-1.62, .18, .30), T * V(1.62, .18, .30) if q and q.apunta and q.apunta > 0 then local di = R:VectorToObjectSpace(q.dir or R.LookVector) cD = cD:Lerp(T * V(1.08, .74, 0) + di * .2, ss(0, 1, q.apunta)) end
	local function brazo(ma, co) local d = (co - ma).Unit local X = B.RightVector X = (X - d * X:Dot(d)).Unit return CFrame.fromMatrix(ma + d * .96, X, d, X:Cross(d)) end
	local eI, eD = B * V(-1.24, -.95, -.10), B * V(1.24, -.95, -.10)
	return { T, C, brazo(mI, cI), brazo(mD, cD), bloque(T * V(-.56, -.92, -.02), eI, B.RightVector), bloque(T * V(.56, -.92, -.02), eD, B.RightVector) }
end
M.jinete = jinete
local function parado(k, t) -- de pie; k = la mano a la boca para silbar
	local e = ss(0, 1, k) local T = CF(0, 3.0 + .02 * sin(t * 2), 0) * A(.10 * e, .10 * e, 0) local C = T * CF(0, 1.0, 0) * A(.16 * e, -.12 * e, 0) * CF(0, .5, 0) local X = V(1, 0, 0)
	local function brazo(ma, co) local d = (co - ma).Unit local x = (X - d * X:Dot(d)).Unit return CFrame.fromMatrix(ma + d * .96, x, d, x:Cross(d)) end
	local mD = (T * V(1.45, -.95, -.05)):Lerp(C * V(.12, -.22, -.68), e) local cD = (T * V(1.55, 1.0, .05)):Lerp(T * V(1.75, .10, -.65), e)
	return { T, C, brazo(T * V(-1.48, -.95, .02), T * V(-1.56, 1.0, 0)), brazo(mD, cD), CF(-.52, 1.0, .10) * A(.03, 0, -.03), CF(.54, 1.0, -.12) * A(-.03, 0, .03) }
end
local function mezcla(a, b, k) local r = {} for i = 1, 6 do r[i] = a[i]:Lerp(b[i], k) end return r end
----------------------------------------------------------------- la yegua del jugador: estados
local E = { st = "nada", t = 0 } M.E = E
local ME = { C = CF(), p = nil } local POSE = nil
local rp = RaycastParams.new() rp.FilterType = Enum.RaycastFilterType.Exclude
local function excluye() local l = { M.padre } for _, p in game:GetService("Players"):GetPlayers() do if p.Character then l[#l + 1] = p.Character end end rp.FilterDescendantsInstances = l end
local function suelo(p, y) local r = W:Raycast(V(p.X, y + 6, p.Z), V(0, -26, 0), rp) return r and r.Position.Y or nil end
local function suena(id, vol, vel, en) if type(id) ~= "number" or id < 1 then return end pcall(function() local s = Instance.new("Sound") s.SoundId = "rbxassetid://" .. id s.Volume = vol s.PlaybackSpeed = vel or 1 s.RollOffMinDistance = 14 s.RollOffMaxDistance = 170 s.Parent = en or M.oido s:Play() game:GetService("Debris"):AddItem(s, 6) end) end
M.suena = suena
function M.enLugar(id, p, vol, vel) local o = Instance.new("Part") o.Anchored = true o.CanCollide = false o.CanQuery = false o.CanTouch = false o.Transparency = 1 o.Size = V(1, 1, 1) o.CFrame = CF(p) o.Parent = M.padre suena(id, vol, vel, o) game:GetService("Debris"):AddItem(o, 5) end
local function va(st) E.st = st E.t = 0 end
local function dirY(y) return V(-sin(y), 0, -cos(y)) end
local function yawD(d) return math.atan2(-d.X, -d.Z) end
local function ang(a) return (a + pi) % (2 * pi) - pi end
function M.montado() return E.st == "anda" or E.st == "monta" end
local function llama(s) -- desde dónde viene: el lado más libre, mejor si es por detrás
	excluye() va("silba") suena(SON.silbido, .9, 1) E.lla = 0
	if E.p and (E.p - s.p).Magnitude < 80 then return end
	local mejor, mm = nil, -1 for i = 0, 11 do local y = s.yaw + pi + i * pi / 6 * (if i % 2 == 0 then 1 else -1) * .5 local d = dirY(y) local r = W:Raycast(s.p + V(0, 3, 0), d * 46, rp) local k = (if r then r.Distance else 46) - i * 1.1 if k > mm then mm = k mejor = d end end
	local di = clamp((mm or 20) - 3, 12, 43) E.p = s.p + mejor * di E.p = V(E.p.X, suelo(E.p, s.p.Y) or s.p.Y, E.p.Z) E.yaw = yawD(-mejor) E.v = 24
end
local function suelta() local s = M.s_ if s then s.turbo = nil s.monta = nil end E.ap = nil E.tiros = nil E.obj = nil M.red = nil end
local function fuera() va("nada") E.p = nil POSE = nil suelta() end
M.fuera = fuera
function M.manda() return E.st == "anda" or E.st == "monta" or E.st == "baja" end
function M.rafaga() E.tiros = 3 E.gu = 0 end
function M.nada() if E.st ~= "nada" then fuera() end if E.o then esconde(E.o) end M.boton(false) end
function M.tapa() if M.manda() or E.st == "silba" then va("espera") POSE = nil suelta() end if E.o then esconde(E.o) end M.boton(false) end
local MALO = { pared = true, borde = true, barra = true, valla = true, trepa = true, nada = true, vuela = true, heroe = true, rodada = true, desliza = true }
-- lo llama la pelea en cada cuadro, antes de la física. Devuelve la pose cuando la yegua manda sobre el cuerpo
function M.paso(c, s, e, dt, dispara)
	M.s_ = s E.vivo = os.clock() E.t += dt local pide = s.silba s.silba = nil local st = E.st
	if pide and (st == "nada" or st == "espera") then llama(s) st = "silba" elseif pide and st == "anda" and E.t > .5 then va("baja") st = "baja" suelta() end
	if st == "nada" then return nil end
	if st == "silba" or st == "llega" then
		if E.t > .28 or st == "llega" then -- viene al galope y frena al lado
			local dst = s.p local d = V(dst.X - E.p.X, 0, dst.Z - E.p.Z) local m = d.Magnitude local dir = if m > .1 then d.Unit else dirY(E.yaw) local per = V(-dir.Z, 0, dir.X) local ob = dst + per * 2.15 local q = V(ob.X - E.p.X, 0, ob.Z - E.p.Z) local r = q.Magnitude
			local ve = min(38 + s.v.Magnitude * .6, 6 + r * 3.0) E.v += (ve - E.v) * (1 - exp(-7 * dt)) if r > .4 then local y = yawD(q) E.gir = ang(y - E.yaw) E.yaw += clamp(E.gir, -5 * dt, 5 * dt) if r > 5 or abs(E.gir) < .5 then E.p += q.Unit * min(r, E.v * dt) end end
			local y = suelo(E.p, max(s.p.Y, E.p.Y)) if y then E.p = V(E.p.X, E.p.Y + (y - E.p.Y) * (1 - exp(-14 * dt)), E.p.Z) end
			E.tl = (E.tl or 0) + dt if (r < 1.0 or E.tl > 7) and s.est == "suelo" and E.t > .75 then if E.tl > 7 then E.p = ob end E.tl = 0 va("monta") E.yaw0 = E.yaw suena(SON.relincho, .8, .8) suena(SON.resopla[1], .5, 1.1) st = "monta" end
		end
		if st == "silba" then if E.t > .95 then va("llega") POSE = nil return nil end s.v = V(s.v.X * exp(-9 * dt), s.v.Y, s.v.Z * exp(-9 * dt)) POSE = parado(ss(0, .16, E.t) * (1 - ss(.72, .95, E.t)), E.t) return { clip = "ps_jinete", k = 0, w = 1, id = "ps_silba", quieto = true, funde = 5 } end
		if st == "llega" then POSE = nil return nil end
	end
	e.rueda = false e.agachaB = false e.agacha = false e.dash = false e.usar = false
	if st == "monta" then
		local du = .62 local q = V(E.p.X - s.p.X, 0, E.p.Z - s.p.Z) local fal = max(du - E.t, .05) e.salta = false e.saltaD = false c.cola = nil E.v = 0
		if E.t >= du then va("anda") D.avisa(({ "Dos toques en SALTAR: bajar", "Double-tap JUMP: dismount", "Dois toques em PULAR: descer" })[M.len()], "o_pistolero") end
		return { clip = "ps_jinete", k = 0, w = 1, avance = q / fal, yaw = E.yaw, vy = nil, quieto = true, id = "ps_monta", funde = 5 }
	end
	if st == "anda" then
		if MALO[s.est] or s.enauto then va("espera") E.p = s.p E.yaw = s.yaw E.v = 0 POSE = nil suelta() return nil end
		s.turbo = 1.95 / max(.5, s.fvel or 1) s.fsal = 1.26 s.mdob = 0 s.sube = nil s.alt = 0 s.sinCarga = true s.monta = min(2.5, (s.monta or 0) + dt * 5)
		-- no mete la cabeza en las paredes
		local mm = e.mov.Magnitude if mm > .1 then local d = e.mov.Unit local r = W:Raycast(s.p + V(0, 2.9, 0), d * 4.4, rp) if r and abs(r.Normal.Y) < .4 then local n = V(r.Normal.X, 0, r.Normal.Z).Unit local k = e.mov:Dot(-n) if k > 0 then e.mov += n * k * clamp((4.6 - r.Distance) / 1.2, 0, 1) end end end
		E.gu = max(0, (E.gu or 0) - dt) local b = D.Hud.b and D.Hud.b.dice if b and not E.bd then M.habla() end E.bd = b
		if E.gu <= 0 and (E.tiros or 0) > 0 then E.tiros -= 1 c.cola = "P" end if c.cola then c.cola = nil if E.gu <= 0 then E.gu = if (E.tiros or 0) > 0 then .20 else .42 E.tiro = .09 end end
		if E.tiro then E.tiro -= dt if E.tiro <= 0 then E.tiro = nil E.dir = dispara(dirY(s.yaw)) end end E.ap = if E.gu > 0 or E.tiro then min(1, (E.ap or 0) + dt * 12) else max(0, (E.ap or 0) - dt * 3.5)
		return { clip = "ps_jinete", k = 0, w = 1, id = "ps_jinete", quieto = false, funde = 5 }
	end
	if st == "baja" then
		local du = .5 if E.t < dt * 1.5 or not E.pb then E.pb = s.p E.yb = s.yaw E.p = s.p E.yaw = s.yaw end local ob = E.pb + V(-cos(E.yb), 0, sin(E.yb)) * 2.2 local q = V(ob.X - s.p.X, 0, ob.Z - s.p.Z) c.cola = nil e.salta = false e.saltaD = false
		if E.t >= du then E.pb = nil va("espera") suelta() E.v = 0 POSE = nil return nil end
		return { clip = "ps_jinete", k = 0, w = 1, avance = q / max(du - E.t, .06), yaw = E.yb, quieto = true, id = "ps_baja", funde = 5 }
	end
	if st == "espera" then POSE = nil if E.p and (E.p - s.p).Magnitude > 95 then fuera() end return nil end
	return nil
end
function M.vivo() return POSE or parado(0, os.clock()) end -- el cuadro que pide el esqueleto
----------------------------------------------------------------- dibujo de cada cuadro (después de la física)
local OT = {}
local function pisadas(o, pisa, G, v, vol)
	if not pisa then return end local y = G.Position.Y for _, i in pisa do o.id += 1 local p = o.h[({ 15, 18, 22, 26 })[i]] * V(0, -.5, -.1) p = V(p.X, y + .06, p.Z) local k = clamp(v / 34, .15, 1.2)
		if vol > .2 then local c = F.tinte(F.suelo(p)) F.suelta("falda", CF(p), V(.9, .1, .9) * (.5 + k), floor(2 + 4 * k), c, .26 + .34 * k, .6) if v > 14 then F.suelta("pluma", CF(p), V(.7, .1, .8), floor(1 + 3 * k), c, .24 + .30 * k, .6) end end
		if i % 2 == 1 or v < 12 then suena(SON.casco[(o.id % #SON.casco) + 1], (.16 + .30 * k) * vol, .92 + .2 * h(o.id, 5) + .1 * k, M.oido) end end
end
function M.dibuja(dt, s, G) -- G: el suelo del jugador, con su rumbo
	if not M.padre then return end M.oido = M.oido and M.oido.Parent and M.oido or (function() local p = Instance.new("Part") p.Name = "OidoYegua" p.Anchored = true p.CanCollide = false p.CanQuery = false p.CanTouch = false p.Transparency = 1 p.Size = V(1, 1, 1) p.Parent = M.padre return p end)()
	if E.st ~= "nada" and os.clock() - (E.vivo or 0) > .8 and E.st ~= "espera" then va("espera") suelta() E.p = E.p or s.p E.yaw = E.yaw or s.yaw end -- otra cosa manda sobre el cuerpo (una escena, un auto)
	local st = E.st if st == "nada" or not E.p and st ~= "anda" then esconde(E.o) M.boton(false) return end
	E.o = E.o or hace(M.padre) local o = E.o local q = {} E.ant = E.ant or G local raiz, v, vy, gira = nil, 0, nil, 0
	if st == "anda" then
		-- el piso inclinado: la yegua se acuesta sobre la pendiente
		local n = if s.est == "suelo" and s.n then s.n else UP E.nn = (E.nn or UP):Lerp(n, 1 - exp(-9 * dt)).Unit local f = dirY(s.yaw) local x = f:Cross(E.nn).Unit raiz = CFrame.fromMatrix(G.Position, x, E.nn, x:Cross(E.nn))
		v = V(s.v.X, 0, s.v.Z).Magnitude if s.est ~= "suelo" then vy = s.v.Y elseif o.aire > .5 and (E.vya or 0) < -8 then o.hun = min(.5, -(E.vya or 0) * .008) F.polvareda("cae" .. o.id, 0, G.Position, .5) end E.vya = s.v.Y
		gira = ang(s.yaw - (E.ya or s.yaw)) / max(dt, .004) E.gs = (E.gs or 0) + (clamp(gira, -4, 4) - (E.gs or 0)) * (1 - exp(-8 * dt)) gira = E.gs E.ya = s.yaw E.p = s.p E.yaw = s.yaw
		if v < .6 and not vy then E.qui = (E.qui or 0) + dt local k = E.qui % 9 q.pata = ss(5, 5.2, k) * (1 - ss(5.8, 6.1, k)) * abs(sin(k * 9)) q.cab = .5 * ss(7, 7.6, k) * (1 - ss(8.3, 8.9, k)) else E.qui = 0 end
	else raiz = CF(E.p) * A(0, E.yaw, 0) v = if st == "silba" or st == "llega" then E.v or 0 else 0 if st == "silba" and E.t < .28 and not (E.o and E.o.vis) then esconde(o) M.boton(false) return end if st == "monta" then q.cab = .15 elseif st == "espera" then q.cab = .55 * ss(3, 4, E.t % 12) * (1 - ss(9, 10, E.t % 12)) end end
	local pisa = pone(o, raiz, v, vy, gira, dt, q) M.oido.CFrame = CF(raiz.Position + UP * 2) pisadas(o, pisa, raiz, v, 1)
	if (st == "llega" or st == "silba") and v > 6 and (E.p - s.p).Magnitude < 7 then F.emite("frena", "arrastre", CF(E.p + UP * .3), V(2.4, .2, 3), 26, F.tinte(F.suelo(E.p)), .9, .7) end
	-- la pose del jinete para el próximo cuadro: medida desde el jugador
	if st == "anda" or st == "monta" or st == "baja" then
		local R = CF(G.Position) * A(0, if st == "anda" then s.yaw else E.yaw, 0) local j
		if st == "anda" then j = jinete(o, R, dt, { apunta = E.ap, dir = E.dir, cabeza = clamp(ang((s.mira or s.yaw) - s.yaw), -.8, .8) * .5 })
		else local u = if st == "monta" then ss(.04, .58, E.t) else 1 - ss(0, .46, E.t) j = jinete(o, CF(E.p) * A(0, E.yaw, 0), dt, nil) local a = parado(0, E.t) j = mezcla(a, j, u) local b = sin(pi * u) for i = 1, 6 do j[i] = CF(0, .75 * b * (if st == "monta" then 1 else .6), 0) * j[i] end local cu = 6 j[cu] = CF(j[1].Position) * A(0, 0, 0) * CF(.5, -.95, 0) * A(-.5 * b, 0, 1.05 * b) * CF(0, -.95, 0) if u < .02 or u > .98 then j[cu] = mezcla(a, jinete(o, CF(E.p) * A(0, E.yaw, 0), dt, nil), u)[cu] end end
		POSE = j
		-- riendas: del freno a la mano
		if st == "anda" then for k = -1, 1, 2 do local a = o.h[5] * V(k * .38, -.28, -1.46) local m = R * (j[3] * V(0, -1, 0)) + R.RightVector * k * .10 local b = m:Lerp(a, .5) - UP * (.55 - .30 * ss(18, 30, v)) F.tramo(a, (b - a) * .5, b, (m - a) * .22, .075, .075, MO3, 0, 0, 0) F.tramo(b, (m - a) * .22, m, (m - b) * .5, .075, .075, MO3, 0, 0, 0) end end
	end
	M.boton(st == "anda")
	M.red = if st == "anda" or st == "monta" then { n = if (E.dice or 0) > os.clock() then 92 else 90, f = E.lin or 0 } else nil
end
function M.ajeno(u, n, f, G) -- la yegua de otro jugador: sus patas se calculan acá con lo que se mueve
	local q = OT[u] if not q then q = { p = G.Position, y = 0, v = 0, yaw = 0 } OT[u] = q end local ah = os.clock() local dt = clamp(ah - (q.ah or ah - .016), .004, .1) q.ah = ah q.toco = true if not q.o then q.o = hace(M.padre) end
	local d = (G.Position - q.p) / max(dt, .004) q.p = G.Position if d.Magnitude > 200 then d = CERO end local k = 1 - exp(-10 * dt) q.v += (V(d.X, 0, d.Z).Magnitude - q.v) * k q.y += (d.Y - q.y) * k local _, yw = G:ToOrientation() local gi = ang(yw - q.yaw) / max(dt, .004) q.yaw = yw q.g = (q.g or 0) + (clamp(gi, -4, 4) - (q.g or 0)) * k
	local vy = if abs(q.y) > 9 and not W:Raycast(G.Position + UP, V(0, -2.2, 0), rp) then q.y else nil local pi_ = pone(q.o, G, q.v, vy, q.g, dt, {}) M.oido = M.oido or nil if M.oido then pisadas(q.o, pi_, G, q.v, .5) end
	if n == 92 and q.dl ~= f then q.dl = f for p, o in D.otros or {} do if o == u then M.globo(p.Character, f) end end elseif n ~= 92 then q.dl = nil end
end
function M.barre() for u, q in OT do if q.toco then q.toco = nil else if q.o then q.o.m:Destroy() end OT[u] = nil end end end
----------------------------------------------------------------- el botón D: Amos le habla a la yegua (texto propio; si se graba la voz, su número va en Sonidos.dialogo)
M.DICE = {
	{ "Tranquila, Canela. Falta poco.", "Easy, Canela. Almost there.", "Calma, Canela. Falta pouco." },
	{ "Elías decía que un buen caballo vale por diez hombres.", "Elias used to say a good horse is worth ten men.", "O Elias dizia que um bom cavalo vale por dez homens." },
	{ "Esta ciudad tiene más vidrio que corazón.", "This city's got more glass than heart.", "Esta cidade tem mais vidro que coração." },
	{ "Con este viento, mañana llueve.", "Wind like this, it'll rain tomorrow.", "Com esse vento, amanhã chove." },
	{ "No busco pelea. Tampoco me escondo.", "Not looking for a fight. Not hiding, either.", "Não procuro briga. Também não me escondo." },
	{ "Linda tarde para no deberle nada a nadie.", "Fine evening to owe nobody a thing.", "Bela tarde para não dever nada a ninguém." },
	{ "¿Oíste? Hasta los pájaros se callaron.", "Hear that? Even the birds went quiet.", "Ouviu? Até os pássaros se calaram." },
	{ "Cuando esto termine te debo una bolsa de manzanas.", "When this is over I owe you a bag of apples.", "Quando isso acabar te devo um saco de maçãs." },
}
function M.len() return clamp(D and (D.X.JuegoMenu and D.X.JuegoMenu.len or D.Tx.cual and D.Tx.cual()) or 2, 1, 3) end
function M.globo(ch, i)
	local cab = ch and ch:FindFirstChild("Head") local q = M.DICE[i] if not cab or not q then return end local v = cab:FindFirstChild("DiceAmos") if v then v:Destroy() end
	local g = Instance.new("BillboardGui") g.Name = "DiceAmos" g.Size = UDim2.fromOffset(300, 46) g.StudsOffsetWorldSpace = V(0, 2.6, 0) g.AlwaysOnTop = true g.MaxDistance = 90 g.LightInfluence = 0 g.Adornee = cab g.ResetOnSpawn = false
	local t = Instance.new("TextLabel") t.AutomaticSize = Enum.AutomaticSize.XY t.AnchorPoint = V2(.5, 1) t.Position = UDim2.fromScale(.5, 1) t.BackgroundColor3 = P(26, 22, 26) t.BackgroundTransparency = .42 t.TextColor3 = P(246, 234, 210) t.Font = Enum.Font.Merriweather t.TextSize = 15 t.Text = q[M.len()] t.Parent = g local e = Instance.new("UICorner") e.CornerRadius = UDim.new(0, 12) e.Parent = t local pa = Instance.new("UIPadding") pa.PaddingLeft = UDim.new(0, 12) pa.PaddingRight = UDim.new(0, 12) pa.PaddingTop = UDim.new(0, 7) pa.PaddingBottom = UDim.new(0, 7) pa.Parent = t
	g.Parent = cab local TS = game:GetService("TweenService") t.TextTransparency = 1 t.BackgroundTransparency = 1 TS:Create(t, TweenInfo.new(.22), { TextTransparency = 0, BackgroundTransparency = .42 }):Play() task.delay(3.4, function() if g.Parent then TS:Create(t, TweenInfo.new(.4), { TextTransparency = 1, BackgroundTransparency = 1 }):Play() task.wait(.45) g:Destroy() end end)
end
function M.habla() if E.st ~= "anda" or (E.hab or 0) > os.clock() then return end E.hab = os.clock() + 2.2 E.lin = (E.lin or math.random(0, #M.DICE - 1)) % #M.DICE + 1 E.dice = os.clock() + .7 M.globo(yo.Character, E.lin) if SON.dialogo > 0 then suena(SON.dialogo, 1, 1) end end
function M.boton(si) if D and D.Hud.ver and (si or E.boT) then D.Hud.ver("dice", si) end E.boT = si end
local function tecla() game:GetService("UserInputService").InputBegan:Connect(function(i, ya) if not ya and i.KeyCode == Enum.KeyCode.J then M.habla() end end) end
function M.armar(d, mo, padre) D = d Mo = mo if M.padre then return end M.padre = padre excluye() tecla() end
return M
