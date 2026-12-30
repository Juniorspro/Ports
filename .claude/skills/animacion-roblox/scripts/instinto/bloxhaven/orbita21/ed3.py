"""ed3.py : los módulos del PISTOLERO que salen de los de Ippo (motor, cuerpos, fx, impacto, pelea) + los propios"""
import os,sys,shutil,re; S='/tmp/claude-0/s/948791003206/scratchpad/'; os.chdir(S); D=S+'o21/nuevo/'; PRE='ReplicatedStorage__Movimiento__Pistolero__'
os.makedirs(D,exist_ok=True)
def lee(n): 
    global s,N; N=n; s=open(S+'o21/pis/'+n+'.luau').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(N,a[:90],s.count(a)); s=s.replace(a,b)
def corta(a,b,nuevo): # desde a hasta b (b queda)
    global s
    i=s.index(a); j=s.index(b,i+len(a)); s=s[:i]+nuevo+s[j:]
def pone(n=None): open(D+PRE+(n or N)+'.luau','w').write(s)
for n in('Cuerpos','Ids','Impacto'): lee(n); s=s.replace('IPPO','PISTOLERO').replace('Ippo','el pistolero'); pone()
lee('Fx'); pone()
lee('Gente'); pone()
for n in ['Datos']+['Datos%d'%i for i in range(1,7)]+['Golpes']: shutil.copy(S+'pist/'+n+'.luau',D+PRE+n+'.luau')
open(D+PRE+'Sonidos.luau','w').write('''-- LOS SONIDOS DEL PISTOLERO: pegá acá el número de cada audio cuando los tengas subidos (0 = todavía no está; mientras tanto suenan los efectos del juego).
return {
	despertar = 0, -- 11-pistolero-despertar
	ulti = 0, -- 12-pistolero-ulti
	disparo = 0, -- 13-disparo
	silbido = 0, -- 14-silbido
	galope = 0, -- 15-galope (en vuelta)
	relincho = 0, -- 16-relincho
	dialogo = 0, -- 17-dialogo (el botón D; si lo grabás vos, va acá)
}
''')
# ═══ AURA: no tiene. Quedan las mismas puertas, vacías
open(D+PRE+'Aura.luau','w').write('''-- El pistolero no tiene aura: acá quedan las mismas puertas que usan los demás motores, sin dibujar nada.
local M = {}
local F = require(script.Parent:WaitForChild("Fx"))
local function nada() end
M.contorno, M.aura, M.guantes, M.guante, M.orbe, M.cintas = nada, nada, nada, nada, nada, nada
function M.chispazo(a, b, n, am, t, w, color, op, sem) F.rayo3(a, b, n, am, t, w, color, op, sem, true) end
return M
''')
# ═══ MOTOR
lee('Motor')
r('-- IPPO, el motor dentro de BloxHaven','-- PISTOLERO, el motor dentro de BloxHaven')
r('require(script.Parent:WaitForChild("Aura"))','require(script.Parent:WaitForChild("Aura"))\nlocal Ar = require(script.Parent:WaitForChild("Arma"))')
r('M.CINE = 25.6','M.CINE = 27.0'); r('M.PEGA = 22.68','M.PEGA = 25.88'); r('M.CIELO = 1.2','M.CIELO = 1.0'); r('M.DUR = { a = 35.4 }','M.DUR = { a = 27.0 }')
i=s.index('M.col = P('); j=s.index('local function hora()'); s=s[:i]+'''M.col = P(116, 206, 196)
-- mientras alguien del oeste está despierto la ciudad queda en la última hora de la tarde: luz baja y cálida, no de noche
M.NOCHE = { col = M.col, cu = P(196, 112, 66), a = P(132, 108, 98), o = P(140, 112, 96), b = .82, s = P(86, 40, 6), e = 0, ac = P(196, 128, 84), ad = P(150, 84, 56), den = .13, haz = 1.0, sat = .04, con = .10, tin = P(255, 242, 222) }
M.HONDA = { col = M.col, cu = P(150, 78, 58), a = P(112, 94, 94), o = P(116, 96, 92), b = .62, s = P(92, 40, 10), e = 0, ac = P(150, 90, 66), ad = P(110, 58, 46), den = .15, haz = 1.2, sat = .02, con = .14, tin = P(255, 238, 216) }
'''+s[j:]
s=s.replace('Name = "Ippo"','Name = "Pistolero"').replace('"IppoFx"','"PistoleroFx"').replace('"IppoDobles"','"PistoleroDobles"').replace('s.Name = "Ippo"','s.Name = "Pistolero"').replace('warn("IPPO','warn("PISTOLERO')
r('.arma(F.raiz) -- los decorados','.arma(F.raiz, "pistolero") -- los decorados')
i=s.index('local PULSO = {'); j=s.index('\n}\n',i)+3; s=s[:i]+'''local PULSO = {
	despertar = { { .1, "viento", .5, .7 }, { 2.6, "viento", .3, .9 }, { 13.8, "chasquido", .5, .8 }, { 16.6, "viento", .25, 1.2 }, { 20.3, "seco", .3, 1.4 }, { 21.5, "seco", .25, .9 }, { 22.9, "seco", .22, .8 }, { 23.4, "seco", .22, .75 }, { 23.9, "seco", .24, .8 }, { 24.4, "seco", .24, .75 }, { 24.8, "silbo", .35, 1.3 }, { 25.62, "chasquido", .7, 1.3 }, { 25.88, "bum", 1, 1.35 }, { 25.89, "seco", 1, 1.2 }, { 26.1, "grave", .5, .8 } },
	ulti = { { .1, "viento", .5, .7 }, { 2.35, "seco", .3, .8 }, { 2.6, "seco", .3, .85 }, { 2.85, "seco", .32, .8 }, { 3.1, "seco", .32, .85 }, { 3.35, "seco", .34, .8 }, { 3.6, "seco", .34, .85 }, { 3.85, "seco", .36, .8 }, { 4.1, "seco", .36, .85 }, { 4.35, "seco", .38, .8 }, { 4.6, "seco", .4, .85 }, { 4.85, "seco", .42, .8 }, { 5.1, "seco", .44, .85 }, { 5.46, "silbo", .7, .9 }, { 7.0, "seco", .7, .8 }, { 9.15, "seco", .5, .9 }, { 11.9, "seco", .5, .85 }, { 14.8, "seco", .45, .9 }, { 18.9, "chasquido", .8, 1.2 }, { 20.2, "bum", 1, 1.3 }, { 20.21, "seco", 1, 1.15 }, { 20.5, "grave", .6, .7 }, { 21.85, "seco", .6, .6 } },
}
'''+s[j:]
# los dobles llevan el sombrero y el revólver; en el despertar el otro es el padre
r('	S.act.P = doble(x.ch1, "Heroe")\n','	S.act.P = doble(x.ch1, "Heroe") if S.act.P then Ar.viste(S.act.P, C) end\n')
r('	S.fant = {} for i = 1, 3 do S.fant[i] = doble(x.ch1, "Eco" .. i) end\n','	S.fant = {}\n')
r('''	if esc ~= "despertar" then S.act.E = rival("Rival") end''','''	if esc ~= "despertar" then S.act.E = rival("Rival") else S.act.E = Ar.padre(dobles, C) end''')
# el sombrero y el revólver sobre el cuerpo de verdad
i=s.index('function M.aura(u, pies'); j=s.index('function M.barre()'); s=s[:i]+'''local PEL
local TODOS = {} -- a todos se les ve el sombrero, sin tope: son pocas piezas quietas pegadas al cuerpo
function M.aura(u, pies, mano, rel, fz, dt, propio, ver, base)
	local p = if u == yo.UserId then yo else Pl:GetPlayerByUserId(u)
	local ch = p and p.Character if not ch then return end
	local q = TODOS[u] if q and q.ch ~= ch then q.tr:Destroy() q = nil end
	if not q then local t = {} for i, n in C.NOM do t[i] = ch:FindFirstChild(n) if not t[i] then return end end q = { ch = ch, p = t, tr = Ar.puesto(dobles), fuera = 0 } TODOS[u] = q end
	q.toco = true
	PEL = PEL or require(script.Parent:WaitForChild("Pelea")) local g = propio and PEL.g or nil
	local o = not propio and D.otros and D.otros[p] or nil
	local usa = if propio then g and (g.n or g.raf or g.guardia) else o and o.po and o.po.n > 0
	if usa then q.fuera = 2.5 else q.fuera = max(0, q.fuera - (dt or 0)) end
	q.tr:Pone(q.p, q.fuera > 0, dt or .016)
end
function M.barre() for u, q in TODOS do if q.toco then q.toco = nil else q.tr:Destroy() TODOS[u] = nil end end end
function M.boca(u) local q = TODOS[u] return q and q.tr:Boca(q.p) end -- la boca del caño
'''+s[s.index('function M.armar(d, b)'):]
pone()
shutil.copy('o21/arma_p.luau',D+PRE+'Arma.luau')
# ═══ PELEA
lee('Pelea')
i=s.index('-- IPPO, la pelea'); j=s.index('local M = {}'); s=s[:i]+'''-- PISTOLERO, la pelea: golpes simples, con peso. Con el puño: tiro, golpe con el revólver, tiro, golpe. Con el pie: patada, golpe con el revólver, tiro. El poder: tres tiros seguidos.
-- El cuerpo, el golpe y el dibujo salen del mismo cuadro. No hay aura ni trazos de luz: polvo, humo de pólvora, chispas de metal y el casquillo que salta.
'''+s[j:]
r('BL, CLA, AZU, VIO, TI = P(255, 255, 255), P(255, 240, 214), P(58, 124, 255), P(255, 74, 66), P(10, 16, 44)','BL, CLA, AZU, VIO, TI = P(250, 244, 232), P(255, 226, 178), P(206, 190, 166), P(232, 214, 184), P(44, 34, 26)')
r('DOR, GUA = P(255, 208, 104), P(214, 28, 34)','DOR, GUA = P(255, 196, 112), P(72, 82, 96)')
corta('-- EL PODER: DEMPSEY','M.cool = 0','''-- EL PODER: tres tiros seguidos al que tenga adelante (o los que se crucen). El último lo voltea.
M.PODER = { cool = 7, radio = 60, dano = 15, clip = 7, vel = 1.0 }
M.LEJOS = 52 -- hasta dónde llega una bala
''')
r('M.DANO = 1.9','M.DANO = 1.75'); r('M.VEL = 1.06','M.VEL = 1.0')
r('local DEL = { P(255, 250, 238), P(96, 156, 255), P(255, 255, 255), P(255, 214, 128) }','local DEL = { P(246, 238, 222), P(214, 200, 176), P(250, 246, 236), P(198, 182, 158) }')
# estela: aire y polvo, apenas (nada de luz de colores)
corta('-- la estela de luz del miembro que pega','-- hacia dónde empuja','''-- el aire que corta el miembro que pega: una cinta clara y fina, casi nada
local function estela(n, f, lugar, h, op)
	if h.q == "tiro" then return end
	local k = BLO[h.m] local pts = {}
	for i = 0, 6 do local z = clamp(min(f, h.f + 2) - i * 1.4, 0, 999) pts[#pts + 1] = lugar(z) * punta(clip(n, z), k, if h.m == 3 then 1.3 else 1.02) end
	for i = 1, #pts - 1 do
		local a, b = pts[i + 1], pts[i]
		if (a - b).Magnitude < .12 then continue end
		local c0, c1 = pts[min(i + 2, #pts)], pts[max(i - 1, 1)]
		local ta, tb = (b - c0) * .33, (c1 - a) * .33
		local e0, e1 = 1 - i / (#pts - 1), 1 - (i - 1) / (#pts - 1)
		F.cinta(a, ta, b, tb, .95 * e0, .95 * e1, AZU, 1 - .30 * op * e1, .3)
		F.cinta(a, ta, b, tb, .26 * e0, .26 * e1, BL, 1 - .62 * op * e1, .9)
	end
end
''')
corta('local function dibujaCorte(G, n, h, sigue)','local function dibujaGolpe(','local function dibujaCorte() end -- sin cortes de luz: es un hombre\nM.corte = dibujaCorte\n')
# el contacto: seco y realista
corta('local function dibujaGolpe(b, dir','local function eco(','''local function dibujaGolpe(b, dir, fz, piso, L)
	golpes[#golpes + 1] = { t = 0, p = b, d = dir, fz = fz, z = "ps" .. (M.nz or 0) % 40, piso = piso } M.nz = (M.nz or 0) + 1
	if #golpes > 8 then table.remove(golpes, 1) end
end
local HUMO, POLVORA, PLOMO = P(214, 208, 200), P(255, 196, 120), P(255, 226, 170)
local function pintaGolpe(q) -- polvo de la ropa, cuatro astillas de luz y el aire que se abre. Corto
	local u, p, d, fz = q.t, q.p, q.d, q.fz
	if F.nace("g" .. q.z, u, 0) then
		F.suelta("chorro", Vo.hacia(p, d + V(0, .25, 0)), V(.7, .2, .7) * fz, 5 + 5 * fz, HUMO, .55 + .25 * fz, .75)
		F.suelta("pluma", Vo.hacia(p, d + V(0, .5, 0)), V(.6, .2, .6) * fz, 3 + 3 * fz, P(188, 172, 150), .42 + .2 * fz, .7)
		F.suelta("raya", Vo.hacia(p, d), V(.3, .1, .3) * fz, 5 + 5 * fz, PLOMO, .5 + .2 * fz)
	end
	if q.piso then F.polvareda("gp" .. q.z, u, V(p.X, q.piso, p.Z), .32 * fz, nil, d, .8) end
	if u < .22 then local e = fre(u / .22) F.aro3(Vo.hacia(p + d * .3 * e, d), (.5 + 1.7 * e) * fz, .22 * (1 - e) + .03, BL, .30 + .70 * e, .8, .3, u * 5) end
	if u < .05 then F.fogonazo(p, PLOMO, 1.0 * fz, 7) end
end
-- ── LA BALA: fogonazo en la boca, el trazo que se apaga, el humo que sube del caño, el casquillo y dónde pega
local balas, cas, humos = {}, {}, {}
local function bala(a, b, dio, piso, normal, L)
	balas[#balas + 1] = { t = 0, a = a, b = b, d = (b - a).Unit, dio = dio, n = normal, z = (M.nb or 0) % 40, L = L } M.nb = (M.nb or 0) + 1 if #balas > 9 then table.remove(balas, 1) end
	humos[#humos + 1] = { t = 0, a = a, z = M.nb % 40 } if #humos > 5 then table.remove(humos, 1) end
	local lado = (b - a).Unit:Cross(Y) lado = if lado.Magnitude > .05 then lado.Unit else V(1, 0, 0) local r = math.random
	cas[#cas + 1] = { t = 0, p = a - (b - a).Unit * 1.3 + Y * .2, v = lado * (5 + 3 * r()) + Y * (9 + 3 * r()) - (b - a).Unit * 2, g = V(r() * 9, r() * 14, r() * 9), piso = piso } if #cas > 8 then table.remove(cas, 1) end
	D.So.evento("c_3", .8, 1.5) pcall(D.So.suena, "bum", .8, 1.55) local id = M.SON.disparo if id > 0 then pcall(M.disparo, a, id) end
end
M.bala = bala
M.SON = require(script.Parent:WaitForChild("Sonidos"))
local function pintaBalas(cam, dt)
	for i = #balas, 1, -1 do local q = balas[i] local u, a, b, d = q.t, q.a, q.b, q.d if u > .8 then table.remove(balas, i) continue end
		if F.nace("ba" .. q.z, u, 0) then
			F.suelta("raya", Vo.hacia(a, d), V(.12, .1, .12), 9, POLVORA, .42) F.suelta("chispazo", Vo.hacia(a, d), V(.12, .1, .12), 7, POLVORA, .30) F.suelta("chorro", Vo.hacia(a + d * .3, d), V(.25, .1, .25), 9, HUMO, .52, .85)
			if q.dio then F.suelta("chorro", Vo.hacia(b, -d + V(0, .4, 0)), V(.3, .1, .3), 6, P(196, 180, 158), .5, .8) F.suelta("raya", Vo.hacia(b, d), V(.2, .1, .2), 7, PLOMO, .45)
			elseif q.n then F.suelta("chorro", Vo.hacia(b, q.n), V(.3, .1, .3), 8, nil, .55, .85) F.suelta("chispazo", Vo.hacia(b, q.n), V(.1, .1, .1), 6, POLVORA, .3) end
		end
		if u < .075 then -- la flor del fogonazo: cinco lenguas y un núcleo, distinta cada vez
			local k = 1 - u / .075 F.fogonazo(a + d * .5, P(255, 190, 110), 2.4 * k, 13)
			for j = 0, 5 do local g_ = j * 1.0472 + h_(q.z, 3) * 6 local s = CFrame.lookAt(a, a + d) * V(cos(g_), sin(g_), 0) local l = (.7 + .8 * h_(j, q.z)) * (.5 + .5 * k) F.tramo(a, d * .2, a + s * l + d * l * .7, (s + d) * l * .2, .30 * k, .02, if j % 2 == 0 then P(255, 206, 128) else P(255, 150, 70), .15 + .5 * (1 - k), 2) end
			F.tramo(a, d * .5, a + d * (2.2 + .8 * h_(q.z, 9)) * (.6 + .4 * k), d * .5, .55 * k, .03, P(255, 236, 196), .1 + .4 * (1 - k), 2)
		end
		if u < .13 then local m, e = (b - a).Magnitude, u / .13 local x0, x1 = clamp(e * 1.5 - .45, 0, 1), clamp(e * 2.4 + .12, 0, 1) if x1 > x0 then local p0, p1 = a + d * m * x0, a + d * m * x1 F.tramo(p0, (p1 - p0) * .3, p1, (p1 - p0) * .3, .015, .11 * (1 - e) + .02, P(255, 232, 190), .25 + .6 * e, 1) end end -- el trazo
		if u < .5 then local e = u / .5 local m = (b - a).Magnitude F.tramo(a, d * m * .3, b, d * m * .3, .05 + .10 * e, .05 + .10 * e, P(226, 222, 216), .80 + .20 * e, 0) end -- el aire removido
		if q.dio and u < .16 then local e = fre(u / .16) F.aro3(Vo.hacia(b, d), .35 + 1.1 * e, .16 * (1 - e) + .02, BL, .25 + .75 * e, .8, .25, u * 6) end
		q.t += dt
	end
	for i = #humos, 1, -1 do local q = humos[i] if q.t > 1.3 then table.remove(humos, i) continue end local bo = Mo.boca and D and Mo.boca(game:GetService("Players").LocalPlayer.UserId) local p = if q.mio and bo then bo.Position else q.a F.soplo(p + Y * .1, .55, HUMO, .6 * (1 - q.t / 1.3)) q.t += dt end
	for i = #cas, 1, -1 do local q = cas[i] q.t += dt if q.t > 1.6 then table.remove(cas, i) continue end
		q.v += Y * -58 * dt q.p += q.v * dt if q.piso and q.p.Y < q.piso + .06 and q.v.Y < 0 then q.p = V(q.p.X, q.piso + .06, q.p.Z) q.v = V(q.v.X * .45, if q.v.Y < -5 then -q.v.Y * .34 else 0, q.v.Z * .45) q.g *= .4 end
		F.pieza("cas" .. i, "cilindro", CF(q.p) * A(q.g.X * q.t, q.g.Y * q.t, q.g.Z * q.t), V(.30, .13, .13), P(214, 166, 82), clamp(q.t * 3 - 3.8, 0, 1), Enum.Material.Metal)
	end
end
''')
r('if q.t > I.DURA then table.remove(golpes, i) else I.golpe(q, q.t, cam) q.t += dt end end\nend','if q.t > .5 then table.remove(golpes, i) else pintaGolpe(q) q.t += dt end end\n	pintaBalas(cam, dt)\nend')
# afuera los remates con nombre
corta('----------------------------------------------------------------- lo propio de Ippo','function M.poderAjeno','''----------------------------------------------------------------- a quién le pega una bala
local remates, ajenas = {}, {}
local function remate() end
local function boca(s) -- la punta del caño de verdad; si el cuerpo todavía no está, desde el pecho
	local b = Mo.boca and Mo.boca(game:GetService("Players").LocalPlayer.UserId)
	if b and s and (b.Position - s.p).Magnitude < 11 then return b.Position end
	return if s then s.p + V(0, 3.6, 0) + g.dir * 2.6 else V()
end
local function tira(c, s, h, cerca, ultimo, da, L)
	local a = boca(s) local mejor, mm = nil, 1e9
	for _, x in cerca(s.p, M.LEJOS) do local r = x.p - s.p local v = V(r.X, 0, r.Z) local m = v.Magnitude if x.est ~= "fuera" and m < M.LEJOS and (m < 2 or (v / m):Dot(g.dir) > .2) then local al = (v - g.dir * v:Dot(g.dir)).Magnitude local ok = al < 1.7 * (x.esc or 1) and abs(r.Y) < 9 local k = if x == L then m * .6 else m if (ok or x == L and (v / max(m, .1)):Dot(g.dir) > .5) and k < mm then mejor = x mm = k end end end
	local piso = if s.est == "suelo" then s.p.Y else nil local b, n
	if mejor then b = V(mejor.p.X, mejor.p.Y + (if h.re == "panza" then 2.3 else 3.3) * (mejor.esc or 1), mejor.p.Z)
		local di = b - a di = if di.Magnitude > .5 then di.Unit else g.dir
		local G = CF(s.p + (s.off or V())) * A(0, math.atan2(-g.dir.X, -g.dir.Z), 0) local h2 = table.clone(h) h2.p = G:PointToObjectSpace(b)
		b = M.dolor(c, mejor, h2, da, g.dir, G, ultimo, s, 0) bala(a, b, true, piso, nil, mejor)
		if ultimo then dibujaGolpe(b, di, .9, if mejor.p.Y - s.p.Y < 3 then s.p.Y else nil) end
	else local d = (g.dir + V(0, -.02, 0)).Unit local ok, q = pcall(function() return workspace:Raycast(a, d * M.LEJOS) end) b = if ok and q then q.Position else a + d * M.LEJOS bala(a, b, false, piso, if ok and q then q.Normal else nil) end
	humos[#humos].mio = true
	local Vf = D.Vfx Vf.tr = min(1, (Vf.tr or 0) + .24) Vf.pausa = max(Vf.pausa or 0, (if mejor then 2.4 else 0) / 60) g.dio = mejor ~= nil
	return mejor
end
''')
corta('function M.poderAjeno','function M.poder(c, s, e, cerca)','''function M.poderAjeno(p, dir) -- lo lanzó otro: sus tres balas
	if not C or #ajenas > 12 then return end
	for _, h in C[M.PODER.clip].imp do ajenas[#ajenas + 1] = { t = -h.f / 60 / M.PODER.vel, p = p, dir = dir } end
end
''')
r('M.cool = M.PODER.cool D.So.evento("oc_llama")','M.cool = M.PODER.cool')
r('Rd.poder("tridentes"','Rd.poder("tridentes"')
r('local function pega(c, s, h, cerca, ultimo)\n','''M.dolor = dolor
local function pega(c, s, h, cerca, ultimo)
	if h.q == "tiro" then tira(c, s, h, cerca, ultimo, h.dano * fuerza(c), g.obj) return end
''')
r('if n0 == 1 and especial[h.q] and (h.dano >= 9) then remate(h.q, b, if h.q == "palma" then (sale + g.dir).Unit else g.dir, G) end ','')
corta('local function rafaga(c, s, dt, cerca)','function M.paso(c, s, e, dt, cerca)','''local function rafaga(c, s, dt, cerca) -- los tres tiros: plantado, apunta y no se apura
	local q, PO = g.raf, M.PODER local n = PO.clip local cl = C[n] local I = cl.imp
	q.t = min(q.t + dt * 60 * PO.vel, cl.n - 1)
	local L = q.L if L and (L.est == "fuera" or L.est == "ko" or not L.p) then L = nil q.L = nil for _, x in cerca(s.p, 40) do if not x.civil and x.est ~= "ulti" and x.est ~= "ko" then L = x q.L = x break end end end
	if L then local v = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) if v.Magnitude > .6 then g.dir = (g.dir * .4 + v.Unit).Unit end end
	while I[q.h] and q.t >= I[q.h].f do
		local h = table.clone(I[q.h]) q.h += 1 local ultimo = q.h > #I h.re = if ultimo then "vuela" elseif q.h == 2 then "golpeA" else "golpeB" h.dano = if ultimo then 18 else 10
		tira(c, s, h, cerca, ultimo, PO.dano * fuerza(c) * (if ultimo then 1.7 else 1), L)
		D.Vfx.tr = min(1, (D.Vfx.tr or 0) + (if ultimo then .34 else .12))
	end
	if q.t >= cl.n - 1.01 then g.raf = nil g.cuando = os.clock() return nil end
	g.f, g.fn = q.t, n
	return { clip = "ps_" .. n, k = q.t / 2, w = 1, avance = if VOL[s.est] then V() else -g.dir * .4, yaw = math.atan2(-g.dir.X, -g.dir.Z), vy = nil, quieto = true, id = "psr" .. g.id, funde = 4 }
end
''')
s=s.replace('"ip_guardia"','"ps_guardia"').replace('K.vivo.ip_guardia','K.vivo.ps_guardia').replace('"ip_" ..','"ps_" ..').replace('id = "ip" ..','id = "ps" ..').replace('IPPO combos','PISTOLERO combos')
# un tiro no acerca el cuerpo; sólo gira
r('		av = g.dir * clamp((v.Magnitude - h.al * .92 - .4 * (L.esc - 1)) / queda, -22, if g.h == 1 then 165 else 80)','		av = if h.q == "tiro" then g.dir * clamp((v.Magnitude - M.LEJOS * .8) / queda, 0, 40) else g.dir * clamp((v.Magnitude - h.al * .92 - .4 * (L.esc - 1)) / queda, -22, 105)')
s=s.replace('if s.est == "vuela" then 38 elseif g.n and g.n>3 then 27 else 23','M.LEJOS-6').replace('if s.est == "vuela" then 38 elseif n > 3 then 27 else 23','M.LEJOS - 6').replace('if s.est=="vuela" then 38 elseif g.n and g.n>3 then 27 else 23','M.LEJOS-6')
i=s.index('	for i = #ajenas, 1, -1 do'); j=s.index('	pinta(cam.CFrame, df)',i)
s=s[:i]+'''	for i = #ajenas, 1, -1 do local q = ajenas[i] q.t += df if q.t >= 0 then table.remove(ajenas, i) local a = q.p + V(0, 3.7, 0) + q.dir * 3 local ok, z = pcall(function() return workspace:Raycast(a, q.dir * M.LEJOS) end) bala(a, if ok and z then z.Position else a + q.dir * M.LEJOS, false, q.p.Y, if ok and z then z.Normal else nil) end end
'''+s[j:]
r('dibujaCorte(G, n, h) if h.dano >= 8 then dibujaGolpe(G * h.p, salida(G, arcoDe(n, h), h), fuerzaDe(h) * .9, if h.dano >= 14 then G.Y else nil) end','if h.q == "tiro" then local a = G * h.p local d = G.LookVector bala(a, a + d * 26, false, G.Y) else dibujaGolpe(G * h.p, salida(G, arcoDe(n, h), h), fuerzaDe(h) * .8, if h.dano >= 14 then G.Y else nil) end')
r('table.clear(remates) end','table.clear(balas) table.clear(cas) table.clear(humos) end')
pone()
shutil.copy('o21/capilla.luau',D+PRE+'Capilla.luau')
import runpy; runpy.run_path('o21/hace_esc.py')
f=D+PRE+'Motor.luau'; s=open(f).read(); N='Motor'
r('require(script.Parent:WaitForChild("Platos")).arma(F.raiz, "pistolero")','require(script.Parent:WaitForChild("Capilla")).arma(F.raiz, "pistolero")')
r('	F.iniciar(lienzo) F.raiz.Name','	S.lienzo = lienzo F.iniciar(lienzo) F.raiz.Name')
open(f,'w').write(s)
