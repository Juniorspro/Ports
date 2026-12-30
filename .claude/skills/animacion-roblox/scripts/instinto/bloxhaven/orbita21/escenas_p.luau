--!optimize 2
-- PISTOLERO (Amos Quill), las dos escenas: despertar (27 s, la capilla de la loma) y ulti (27 s, por la espalda). Personaje, historia y diálogo propios.
-- El que actúa es siempre el avatar del jugador: sólo se le suman el sombrero y el revólver. Todo sale del instante t.
local M = {}
local C = require(script.Parent:WaitForChild("Cuerpos"))
local F = require(script.Parent:WaitForChild("Fx"))
local Ar = require(script.Parent:WaitForChild("Arma"))
local Pl = require(script.Parent:WaitForChild("Capilla"))
local V, V2, CF, A, P = Vector3.new, Vector2.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, pi, min, max, abs, floor, clamp, exp, rad = math.sin, math.cos, math.pi, math.min, math.max, math.abs, math.floor, math.clamp, math.exp, math.rad
local NEON, LISO, ROCA = Enum.Material.Neon, Enum.Material.SmoothPlastic, Enum.Material.Slate
local BL, NE, ORO, CREMA, HUMO, TIERRA = P(255, 255, 255), P(0, 0, 0), P(255, 206, 140), P(255, 236, 206), P(214, 208, 200), P(206, 170, 128)
local ARR = V(0, 1, 0)
local S = { act = {}, fant = {} }
M.S = S
M.FIN = { despertar = 27.0, ulti = 27.0 }
--@BASE
require(script.Parent.Parent:WaitForChild("Auras")).pone(F)
local Vo = require(script.Parent.Parent:WaitForChild("Volumen"))
----------------------------------------------------------------- la luz de cada momento
local CIU = {
	tarde = { n = 0, con = .10, sat = -.04, bloom = .35, um = 1.5, tin = P(255, 250, 240) },
	canon = { n = .8, con = .08, sat = .02, bloom = .4, um = 1.4, tin = BL },
	duelo = { n = 1.05, con = .12, sat = .02, bloom = .4, um = 1.35, tin = P(255, 248, 236) },
	cerca = { n = 1.25, con = .16, sat = -.10, bloom = .4, um = 1.35, tin = P(255, 246, 232) },
	tiro = { n = 1.7, con = .26, sat = -.40, bloom = .5, um = 1.25, tin = P(255, 240, 220) },
}
local ult
local function ambiente(n, extra)
	local a = CIU[n] or CIU.canon
	if ult ~= n then ult = n S.noche = a.n S.cc.TintColor = a.tin S.cc.Contrast = a.con S.cc.Saturation = a.sat S.bloom.Intensity = a.bloom S.bloom.Threshold = a.um end
	S.cc.Brightness = clamp(extra or 0, -.1, .12)
end
M.ambiente = ambiente
M.aura = require(script.Parent:WaitForChild("Aura")).aura
local function luz(k, pos, color, alcance, fuerza) local l = S.luces[k] l[1].CFrame = CF(pos) l[2].Color = color l[2].Range = alcance l[2].Brightness = min(fuerza * .3, .9) end
--@EFECTOS
--@CUERPO
--@CAMARA
local ALTO = { despertar = { { 0, 27.1 } }, ulti = {} } -- la capilla se filma muy arriba de la ciudad: nada se cuela en el cuadro
function M.alto(esc, t) for _, q in ALTO[esc] do if t >= q[1] and t < q[2] then return true end end return false end
local function sube(esc, t) if S.base then S.raiz = if M.alto(esc, t) and not S.miron then S.base + V(0, 340, 0) else S.base end end
local clima
local function cierraToma() Pl.barre("pistolero") if not S.miron then Pl.clima(clima, S.raiz, S.Cielo, "pistolero") end clima = nil end
--@RASTRO
----------------------------------------------------------------- cielo pintado: queda quieto en el mundo durante toda la toma, así la cámara lo recorre de verdad
local TOM = { despertar = { 0, 2.6, 4.7, 8.8, 12.6, 15.0, 17.2, 19.8, 21.4, 24.6, 27.1 }, ulti = { 0, 1.2, 2.3, 3.8, 5.3, 6.9, 10.8, 14.2, 17.2, 19.75, 22.6, 27.1 } }
local function toma(esc, t) local L = TOM[esc] for i = #L - 1, 1, -1 do if t >= L[i] then return i, L[i], L[i + 1] end end return 1, L[1], L[2] end
local cik, cip
local function cielo(esc, t, cam)
	if S.miron then return end
	local k, a, b = toma(esc, t)
	if cik ~= k then cik = k local o, m = C.camara(esc, (a + b) / 2) local d = S.raiz:VectorToWorldSpace(m - o).Unit cip = S.raiz * o + V(d.X, d.Y * .55 + .10, d.Z).Unit * 620 end
	local al = 2 * 620 * math.tan(rad(S.cam.FieldOfView) / 2) local w = max(al * razon(), al * 16 / 9) * 1.75
	F.cartel("gj_nube", cip, w, w * 9 / 16, nil, P(255, 214, 186), 0, 0, .96)
	-- el sol, bajo, y sus lanzas
	local s = cam.Position + S.raiz:VectorToWorldSpace(V(.64, .085, -.76)).Unit * 560 local v = (s - cam.Position).Unit
	if v:Dot(cam.LookVector) > .5 then F.cartel("halo", s, 460, 460, nil, P(255, 186, 110), .42, 0, 1.2) F.cartel("halo", s, 190, 190, nil, P(255, 226, 170), .2, 0, 1.6) F.esf(s, 17, P(255, 244, 214), 0)
		local x = v:Cross(ARR).Unit local y = x:Cross(v) for i = 1, 11 do local g = i * 2.399 + .05 * t local d = x * cos(g) + y * sin(g) local l = 60 + 110 * h(i, 501) F.tramo(s + d * 20, d * l * .3, s + d * (20 + l), d * l * .3, 1.5, 9 + 14 * h(i, 503), P(255, 214, 150), .82 + .08 * sin(t * .8 + i), 1.2, 0) end end
end
local function aves(t, c, n, sem) -- unas pocas, lejos, cada una con su aleteo
	for i = 1, n do local a = t * (.10 + .04 * h(i, sem)) + i * .55 local r = 26 + 16 * h(i, sem + 1) local p = c + V(cos(a) * r, 5 * h(i, sem + 2) + sin(t * .7 + i) * 1.2, sin(a) * r) local d = V(-sin(a), 0, cos(a)) local l = d:Cross(ARR) local al = .55 * sin(t * (7 + 2 * h(i, sem + 3)) + i * 2) * (.4 + .6 * abs(sin(t * .5 + i)))
		for s = -1, 1, 2 do local m = p + l * s * .8 + ARR * (.45 * al + .15) F.tramo(p, (m - p) * .3, m, (m - p) * .3, .30, .24, P(58, 46, 48), 0, 0, 0) F.tramo(m, (m - p) * .3, m + l * s * .85 + ARR * al * .5 - d * .35, l * s * .3, .24, .03, P(58, 46, 48), 0, 0, 0) end end
end
----------------------------------------------------------------- el diálogo: una línea chica en la franja de abajo, en el idioma del jugador (hasta que tenga voz grabada)
local DIA = {
	{ 3.0, 4.55, 1, "Volviste.", "You came back.", "Você voltou." },
	{ 5.0, 6.75, 1, "Guardé algo tuyo. Era de Elías.", "I kept something for you. It was Elias's.", "Guardei algo seu. Era do Elias." },
	{ 7.05, 8.7, 2, "Llegué tarde, padre.", "I got here too late, Father.", "Cheguei tarde, padre." },
	{ 9.2, 10.7, 2, "Me enseñó todo…", "He taught me everything...", "Ele me ensinou tudo..." },
	{ 10.95, 12.5, 2, "…menos a despedirme.", "...except how to say goodbye.", "...menos a me despedir." },
	{ 12.95, 14.85, 1, "Dijo que un día te iba a quedar bien.", "He said one day it would fit you.", "Ele disse que um dia ia servir em você." },
	{ 15.3, 17.05, 1, "Ese día es hoy, hijo.", "That day is today, son.", "Esse dia é hoje, filho." },
	{ 17.75, 19.5, 2, "Entonces hay trabajo que hacer.", "Then there's work to do.", "Então há trabalho a fazer." },
	{ 21.8, 23.9, 1, "Que el camino te cuide.", "May the road look after you.", "Que a estrada cuide de você." },
}
local letra
local function dialogo(t)
	if S.miron then return end
	local q for _, z in DIA do if t >= z[1] and t < z[2] then q = z break end end
	if not letra then if not q or not S.lienzo then return end
		letra = Instance.new("TextLabel") letra.Name = "Dialogo" letra.BackgroundTransparency = 1 letra.AnchorPoint = V2(.5, .5) letra.Position = UDim2.fromScale(.5, .957) letra.Size = UDim2.fromScale(.86, .07) letra.Font = Enum.Font.Merriweather letra.ZIndex = 60 letra.TextWrapped = false letra.Parent = S.lienzo end
	letra.Visible = q ~= nil if not q then return end
	if letra.Parent ~= S.lienzo then letra.Parent = S.lienzo end
	letra.TextSize = floor(clamp(S.cam.ViewportSize.Y * .040, 14, 40)) letra.Text = q[4 + clamp(S.idi or 1, 0, 2)] letra.TextColor3 = if q[3] == 1 then P(240, 226, 200) else P(176, 226, 218)
	letra.TextTransparency = 1 - .95 * min(ss(q[1], q[1] + .22, t), 1 - ss(q[2] - .25, q[2], t))
end
----------------------------------------------------------------- pasos, disparo y caño
local TMR = {}
local function enPose(esc, quien, t0) local v = C.pose(esc, quien, t0, TMR) if not v or v[2] < -30 then return nil end local r = {} C.fk(v, S.raiz, r) return r end
local function pisadas(esc, quien, t, L, fz, sem, piedra) -- polvo donde de verdad apoya el pie
	for i, x in L do local u = t - x if u < 0 or u > .8 then continue end
		local q = enPose(esc, quien, x + .02) if not q then continue end
		local a, b = (q[5] * CF(0, -1, 0)).Position, (q[6] * CF(0, -1, 0)).Position local p = if a.Y < b.Y then a else b p = V(p.X, S.raiz.Position.Y + .06, p.Z)
		if F.nace("pi" .. sem .. i, u) then local c = F.tinte(if S.alta then TIERRA else F.suelo(p)) F.suelta("falda", CF(p), V(.9, .1, .9) * fz, 4 + 5 * fz, c, .42 * fz, .75) F.suelta("pluma", CF(p), V(.7, .1, .7) * fz, 3 + 3 * fz, c, .38 * fz, .7) end
		if piedra and u < .6 then for k = 1, 5 do local g, w = h(k + i * 7, sem) * 6.283, 3 + 5 * h(k + i * 7, sem + 1) local y = w * u * 1.3 - 30 * u * u if y > 0 then F.malla("roca" .. (k % 3 + 1), CF(p + V(cos(g) * w * u * .7, y, sin(g) * w * u * .7)) * A(u * 9, k, u * 7), V(.22, .16, .2) * (.6 + h(k, i)), TIERRA:Lerp(P(120, 100, 84), h(k, 3)), 0, ROCA) end end end
	end
end
local function disparo(u, m, d, k, clave) -- fogonazo con forma, humo que sale empujado y después sube
	if u < 0 then return end
	if F.nace("di" .. clave, u) then F.suelta("raya", Vo.hacia(m, d), V(.1, .1, .1), 14, P(255, 210, 140), .5 * k) F.suelta("chispazo", Vo.hacia(m, d), V(.1, .1, .1), 10, P(255, 196, 120), .34 * k) F.suelta("chorro", Vo.hacia(m + d * .3, d), V(.3, .1, .3), 16, HUMO, .70 * k, .85) F.suelta("pluma", CF(m + d * .8), V(.8, .4, .8), 9, HUMO, .60 * k, .8) end
	if u < .09 then local e = 1 - u / .09 local g = CFrame.lookAt(m, m + d) F.fogonazo(m + d * .6, P(255, 194, 116), 4 * e, 22) F.cartel("halo", m + d * .5, 5 * k * e, 5 * k * e, nil, P(255, 190, 110), .35, 0, 1.4)
		for j = 0, 6 do local a = j * .898 + 1.3 local s = g * V(cos(a), sin(a), 0) - m local l = (.9 + 1.1 * h(j, 71)) * k * (.55 + .45 * e) F.tramo(m, d * .3, m + s * l + d * l * .9, (s + d) * l * .2, .42 * e * k, .02, if j % 2 == 0 then P(255, 214, 140) else P(255, 158, 78), .1 + .4 * (1 - e), 2) end
		F.tramo(m, d, m + d * 3.6 * k * (.6 + .4 * e), d, .75 * e * k, .04, P(255, 242, 208), .05 + .4 * (1 - e), 2.2) end
	if u < 2.4 then F.emite("ca" .. clave, "bruma", CF(m), V(.14, .1, .14), 16 * (1 - ss(1.2, 2.4, u)), HUMO, .34 * k, .7) end
end
local function cartucho(u, p, v, piso, clave) if u < 0 or u > 1.5 then return end local q = p + v * u + ARR * (-29 * u * u) if q.Y < piso + .07 then q = V(q.X, piso + .07, q.Z) end F.malla("cilindro", CF(q) * A(u * 14, 1, u * 9), V(.32, .14, .14), P(222, 172, 86), 0, Enum.Material.Metal) end
local function boca(o) local g = o.cf[3] * (o.boca or Ar.BOCA) return g.Position, -g.UpVector end
----------------------------------------------------------------- el sombrero suelto y su caja
local caja, sombrero
local function utileria() local o = S.act.P if not o then return end if caja and caja.m.Parent == nil then caja = nil end if sombrero and sombrero.m.Parent == nil then sombrero = nil end if not caja then caja = Ar.caja(o.m.Parent) end if not sombrero then sombrero = Ar.libre(o.m.Parent, o.med) end end
local function guarda_() if caja then caja.m:Destroy() caja = nil end if sombrero then sombrero.m:Destroy() sombrero = nil end end
local function mano(o, k) return (o.cf[k] * CF(0, -1.02, 0)).Position end
local function historiaSombrero(t, p, e)
	utileria()
	Ar.somb(p, t >= 20.36) Ar.revolver(p, t >= 24.6, 6 * pi * (1 - (1 - clamp((t - 24.75) / .70, 0, 1)) ^ 2))
	local QU = S.raiz * CF(4.35, .47, -1.7) * A(0, .5, 0)
	if e and e.cf[1] and t < 15 then
		local b = e.cf[1] * CF(0, .42, -1.55) local tapa = b * CF(0, .46, 0)
		if t > 13.25 then local k = ss(13.25, 14.35, t) local m = mano(e, 3) tapa = tapa:Lerp(CF(m + ARR * .16) * b.Rotation * A(-.35, 0, -.75), k) + ARR * .30 * sin(pi * k) end
		Ar.poneCaja(caja, b, tapa) Ar.lleva(sombrero, if t > 13.2 then b * CF(0, -.60, 0) else nil, .74) return
	end
	Ar.poneCaja(caja, if t < 24.6 then QU else nil, if t < 24.6 then QU * CF(0, .46, 0) else nil)
	if t >= 20.36 then Ar.lleva(sombrero, nil, 1) return end
	if t < 17.2 then if e and e.cf[1] then Ar.lleva(sombrero, e.cf[1] * CF(0, -.18, -2.25) * A(-.12, pi, 0), 1) end return end
	local T = p.cf[1] local l = T:PointToObjectSpace(mano(p, 4)) local c = T * CF(0, l.Y - .42, l.Z - .10) * A(-.30 + .04 * sin(t * 1.1), 0, .03 * sin(t * .9))
	Ar.lleva(sombrero, c:Lerp(p.cf[2], ss(19.95, 20.36, t)), 1)
end
----------------------------------------------------------------- DESPERTAR
local PASO_D = { 22.9, 23.4, 23.9, 24.4 }
function M.despertar(t)
	F.ini() S.t = t sube("despertar", t) S.alta = true
	local cam = encuadre("despertar", t, .012 + sacude(t, 25.88, .5, .4)) cam = S.cam.CFrame
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local hp, he = pon("despertar", "P", t), pon("despertar", "E", t, t < 24.6)
	local p, e = S.act.P, S.act.E
	ambiente("tarde", .02 * sin(t * .4)) S.cc.TintColor = CIU.tarde.tin
	clima = "capilla" Pl.usa("capilla", S.raiz) cielo("despertar", t, cam)
	if hp then historiaSombrero(t, p, if he then e else nil) end
	local cara = if hp then p.cf[2].Position else W(0, 3.5, 1)
	luz(1, cara + S.raiz:VectorToWorldSpace(V(2.6, 2.2, -4.2)), P(255, 214, 164), 18, 1.0) luz(2, if he and t < 21 then e.cf[2].Position + S.raiz:VectorToWorldSpace(V(-2.2, 1.6, -3)) else cara + S.raiz:VectorToWorldSpace(V(-3, 1, -2)), P(196, 206, 236), 14, .9)
	-- el aire de la tarde: polvo dorado, pastos que sueltan semillas y tierra que corre bajita con el viento
	polvillo(cam, t, 34, P(255, 224, 164), .95, 640, 1.6)
	F.emite("tierraA", "bruma", S.raiz * CF(-4, .5, -9), V(34, .4, 20), 5, F.tinte(TIERRA), 1.1, .42)
	for i = 1, 14 do local L = 5 + 3 * h(i, 151) local w = (t / L + h(i, 152)) % 1 local q = W(-18 + 36 * w, 1.0 + 3.6 * h(i, 154) + .5 * sin(t * 1.7 + i), 2 - 16 * h(i, 153)) if (q - cam.Position).Magnitude > 2.2 then F.malla("bola", CF(q) * A(t * 2 + i, t + i, i), V(.13, .05, .09), P(248, 230, 184), 0, LISO) end end
	if t < 2.6 then aves(t, W(26, 27, 34), 6, 171) elseif t > 21.4 then aves(t, W(6, 24, 34), 5, 171) end
	pisadas("despertar", "P", t, PASO_D, .8, 210)
	if t > 21.45 and t < 22.4 and F.nace("sacu", t - 21.75) and hp then F.suelta("pluma", CF(p.cf[1].Position - ARR), V(1.4, .8, .8), 7, TIERRA, .5, .5) end -- se sacude al pararse
	if hp and t > 20.3 and t < 21 and F.nace("ala", t - 20.36) then F.suelta("pluma", CF(p.cf[2].Position + ARR * .7), V(1.6, .2, 1.6), 8, TIERRA, .34, .55) end -- el polvo viejo del ala
	if hp and t > 25.8 then local m, d = boca(p) local u = t - 25.88 disparo(u, m, d, 1.0, "D") if u > 0 then if F.nace("dsu", u) then local c = F.tinte(TIERRA) F.suelta("falda", CF(p.cf[1].Position * V(1, 0, 1) + ARR * (S.raiz.Position.Y + .1)), V(3, .2, 3), 16, c, .9, .7) end flash(18, .34 * exp(-u * 16), CREMA) luz(1, m + d, P(255, 196, 120), 26, 3 * exp(-u * 14) + .8) end
		if F.nace("sopla", t - 26.6) then F.suelta("chorro", Vo.hacia(m, S.raiz:VectorToWorldSpace(V(-.7, .5, -.5))), V(.2, .1, .2), 9, HUMO, .5, .8) end end
	-- blancos y negros de la entrada y la salida, y las barras del cine
	franjas(.086) flash(20, 0) local n = max(1 - ss(.1, 1.1, t), ss(26.72, 26.98, t)) if n > .01 then F.pantalla("", 20, NE, 1 - n) end
	dialogo(t) cierraToma() F.fin()
end
----------------------------------------------------------------- ULTI: por la espalda
local CORRE, FORC, VA = {}, { 7.0, 9.15, 9.7, 10.8, 11.5, 12.45, 13.3, 14.2, 15.7 }, { 24.55, 25.1, 25.65, 26.2 } for i = 0, 11 do CORRE[i + 1] = 2.35 + .25 * i end
local function mundoUlti(t, cam) -- lo que pasa en el lugar: lo ven todos
	local hp, he = pon("ulti", "P", t), pon("ulti", "E", t) local p, e = S.act.P, S.act.E
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end local piso = S.raiz.Position.Y
	if hp then Ar.somb(p, true) Ar.revolver(p, true, if t > 22.6 then 8 * pi * (1 - (1 - clamp((t - 22.6) / 1.35, 0, 1)) ^ 2.2) else 0)
		if he and t > 6.6 and t < 20.6 then local ca = S.act.E.cf[2].Position local n = (ca - S.act.P.cf[3] * V(0, -1.4, .1)).Magnitude Ar.apunta(S.act.P, ca + S.act.E.cf[2].UpVector * .12, ss(6.6, 7.05, t) * (1 - ss(20.24, 20.5, t)) * (1 - .6 * ss(1.80, 2.15, n))) else S.act.P.boca = nil end end
	pisadas("ulti", "P", t, CORRE, 1.25, 230, true) pisadas("ulti", "E", t, FORC, .95, 260, true) pisadas("ulti", "P", t, VA, .8, 290)
	if hp and t > 2.3 and t < 5.3 then local q = p.cf[1].Position F.emite("corre", "arrastre", CF(q.X, piso + .2, q.Z), V(1.6, .2, 2.4), 26, F.tinte(F.suelo(q)), .9, .8) end
	if F.nace("arran", t - 2.3) and hp then local q = p.cf[1].Position F.polvareda("arranP", 0, V(q.X, piso, q.Z), 1.0) end
	if t > 6.7 and t < 17.2 then F.emite("forc", "arrastre", S.raiz * CF(0, .25, -3.6), V(4, .2, 4), 13, F.tinte(F.suelo(W(0, 0, -3.6))), .8, .7) end
	if he and t > 5.38 and t < 5.9 then local c = rastro("ulti", "E", t, 5.32, 10, .016) for k = 3, 4 do cola(c, k, CF(0, -1.05, 0), .85, P(236, 228, 214), .34, .3) cola(c, k, CF(.1, -1.15, .1), .22, BL, .6, .8) end end -- el golpe que pasa de largo
	if he and F.nace("agarra", t - 6.98) then F.suelta("pluma", CF(e.cf[1].Position + ARR * .7), V(1.6, .5, 1.2), 12, HUMO, .55, .7) F.suelta("raya", CF(e.cf[1].Position + ARR * .9), V(.8, .3, .8), 8, CREMA, .4) end
	for i, x in { 9.15, 10.8, 12.45, 14.2 } do if he and F.nace("tira" .. i, t - x) then F.suelta("pluma", CF(e.cf[1].Position), V(1.8, 1, 1.4), 8, F.tinte(TIERRA), .5, .6) end end
	if hp and t > 20.1 and t < 23 then local m, d = boca(p) local u = t - 20.2 disparo(u, m - d * .25, (d * .35 + ARR * .7 + S.raiz:VectorToWorldSpace(V(-.5, 0, -.2))).Unit, 1.05, "U") -- el fogonazo se abre hacia arriba y hacia afuera
		if u > 0 then cartucho(u, m - d * 1.6, S.raiz:VectorToWorldSpace(V(-4, 11, -2)), piso, "U") if F.nace("dsuU", u) then F.suelta("falda", CF(m.X, piso + .1, m.Z), V(4, .2, 4), 20, F.tinte(F.suelo(m)), 1.0, .8) end end end
	if he and F.nace("cae", t - 21.85) then local q = e.cf[1].Position F.polvareda("caeP", 0, V(q.X, piso, q.Z), 1.9) end
	if he and t > 21.85 and t < 22.7 then local q = enPose("ulti", "E", 21.9) if q then cascotes(V(q[1].Position.X, piso + .1, q[1].Position.Z), t - 21.85, 8, 9, 310, P(170, 150, 128)) end end
	if hp and t > 22.6 then F.emite("queda", "bruma", S.raiz * CF(0, .5, -3), V(10, .3, 8), 5, F.tinte(F.suelo(W(0, 0, -3))), 1.0, .5) end
	return hp, he
end
function M.ulti(t)
	F.ini() S.t = t sube("ulti", t) S.alta = false
	local q = .012 + sacude(t, 7.0, .35, .5) + sacude(t, 9.15, .22, .4) + sacude(t, 10.8, .22, .4) + sacude(t, 12.45, .26, .4) + sacude(t, 14.2, .26, .4) + sacude(t, 20.2, .45, .35) + sacude(t, 21.85, .32, .4) if t > 6.9 and t < 17.2 then q += .045 elseif t > 2.3 and t < 3.8 then q += .05 end
	encuadre("ulti", t, q) local cam = S.cam.CFrame
	local silu = t >= 19.75 and t < 22.6
	ambiente(if silu then "tiro" elseif t >= 14.2 and t < 19.75 then "cerca" else "duelo", 0)
	local hp, he = mundoUlti(t, cam) local p, e = S.act.P, S.act.E
	for _, o in { p, e } do if o and (o.sil == true) ~= silu then C.silueta(o, silu) end end
	local W = function(x, y, z) return (S.raiz * CF(x, y, z)).Position end
	local cara = if hp then p.cf[2].Position else W(0, 4, 0)
	luz(1, cara + (cam.Position - cara).Unit * 3.4 + ARR * 1.6, P(255, 216, 168), 16, if silu then .1 else 1.5) luz(2, cara - (cam.Position - cara).Unit * 3 + ARR * 3, P(255, 176, 104), 18, if silu then 2.6 else 1.7)
	polvillo(cam, t, 24, P(255, 222, 170), .8, 660, 1.2)
	if t > 2.3 and t < 3.8 then rayado(cam, t, 12, .20, 2.6, 700, { CREMA, P(226, 206, 176) }, 7, 22, 0, .010) end
	if t > 18.86 and t < 19.3 and hp then local g = p.cf[3] * CF(0, -1.25, .28) local k = sin(pi * clamp((t - 18.88) / .3, 0, 1)) F.cartel("estallido", g.Position, 1.5 * k, 1.5 * k, { 0, 512, 512, 512 }, CREMA, .1, 20 + 60 * (t - 18.9), 1.6) end -- el martillo
	if silu then local u = t - 20.2 if u < 0 then S.cc.Brightness = -.03 else flash(18, .62 * exp(-u * 13), CREMA) S.cc.Brightness = clamp(.12 * exp(-u * 5) - .02, -.1, .12) end end
	franjas(.086 + .05 * ss(14.2, 17.2, t) * (1 - ss(22.6, 23.2, t)))
	local n = max(1 - ss(0, .35, t), ss(26.7, 26.98, t)) if n > .01 then F.pantalla("", 20, NE, 1 - n) end
	cierraToma() F.fin()
end
----------------------------------------------------------------- lo que ven los demás: los cuerpos y el polvo en el lugar, sin tocarles la pantalla
function M.mirones(esc, t)
	F.ini() S.t = t S.alta = false sube(esc, t) encuadre(esc, t, 0) local cam = S.cam.CFrame local fs = F.pantalla F.pantalla = function() end
	local ok, er = pcall(function()
		if esc == "ulti" then mundoUlti(t, cam) return end
		local R = S.raiz S.raiz = R * CF(0, 0, 12) local x = max(t, 24.62 + .02 * sin(t)) if t < 24.62 then x = 24.62 end local hp = pon(esc, "P", x) local p = S.act.P if S.act.E then C.mover(S.act.E, nil) end
		if hp then Ar.somb(p, t > 2) Ar.revolver(p, t > 24.6, 6 * pi * (1 - (1 - clamp((t - 24.75) / .70, 0, 1)) ^ 2)) if F.nace("mirA", t - 2) then F.suelta("pluma", CF(p.cf[2].Position + ARR * .7), V(1.6, .3, 1.6), 12, TIERRA, .5, .7) end F.emite("mirP", "arrastre", CF(p.cf[1].Position - ARR * 2.7), V(9, .2, 9), 12, F.tinte(F.suelo(R.Position)), .9, .7) if t > 25.8 then local m, d = boca(p) disparo(t - 25.88, m, d, 1, "M") end end
		S.raiz = R
	end)
	F.pantalla = fs cierraToma() F.fin() if not ok then error(er) end
end
function M.termina() -- todo vuelve al juego
	F.nada() Pl.fuera("pistolero") clima = nil ult = nil cik = nil if S.base then S.raiz = S.base end
	guarda_() if letra then letra:Destroy() letra = nil end
	for _, o in S.act do C.silueta(o, false) largos(o, nil) C.mover(o, nil) end
	luz(1, V(0, -200, 0), BL, 1, 0) luz(2, V(0, -200, 0), BL, 1, 0) ambiente("canon")
end
return M
