import re,glob
E='ReplicatedStorage__Movimiento__Ippo__Escenas.luau'; s=open('o18/juego/'+E).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
def corte(a,b,nuevo): # reemplaza desde a (incluido) hasta b (sin incluir)
    global s
    i=s.index(a); j=s.index(b,i); s=s[:i]+nuevo+s[j:]
r('local G = require(script.Parent:WaitForChild("Gente"))','local G = require(script.Parent:WaitForChild("Gente"))\nlocal Pl = require(script.Parent:WaitForChild("Platos")) -- los decorados, armados con piezas de verdad')
r('local function sube(esc, t) if S.base then S.raiz = if M.alto(esc, t) then S.base + V(0, 340, 0) else S.base end end',
'''local function sube(esc, t) if S.base then S.raiz = if M.alto(esc, t) then S.base + V(0, 340, 0) elseif esc == "ulti" then S.base + V(0, Pl.ALTO * ss(0, .40, t) * (1 - ss(34.75, 35.3, t)), 0) else S.base end end -- en la ulti, los dos suben con la tarima
local clima -- la luz general que pide la toma; nil = la de la ciudad
local function cierraToma() Pl.barre() if not S.miron then Pl.clima(clima, S.raiz, S.Cielo) end clima = nil end''')
# --- el ring
corte('local RZ, RR = -3.4, 9.6\nlocal function ring(','local function focos(','''local RZ, RR = -3.4, 9.6
local function ring(t, k, cam, luzk, estadio)
	if k < .02 or not Pl.usa("ring", S.raiz) then return end
	local lc = S.raiz:PointToObjectSpace(cam.Position) Pl.ver("ring", "techo", not estadio) Pl.luz("ring", "ring", luzk)
	for q = 0, 3 do local fu = if q == 0 then lc.Z > RZ + RR - .8 elseif q == 1 then lc.X > RR - .8 elseif q == 2 then lc.Z < RZ - RR + .8 else lc.X < -RR + .8 Pl.ver("ring", "soga" .. q, not fu) end -- las sogas que quedan pegadas a la cámara no se ven
	for a = -1, 1, 2 do for b = -1, 1, 2 do Pl.ver("ring", "esq" .. a .. b, (V(a * RR, 0, RZ + b * RR) - V(lc.X, 0, lc.Z)).Magnitude > 4.4) end end
	Pl.tiembla("ring", S.raiz, .16 * min(1.6, S.golpe or 0), t)
end
''')
r('local a = i / (n or 6) * 6.283 + .5 local b, e = W(cos(a) * 15, 24, RZ + sin(a) * 15), W(','local a = i / (n or 6) * 6.283 + .5 local b, e = if S.enRing then W((if i % 2 == 0 then 13.2 else -13.2), 15.4, RZ + (i / (n or 6) * 2 - 1.17) * 11) else W(cos(a) * 15, 24, RZ + sin(a) * 15), W(')
# --- gimnasio, protector, bolsa, pera, estadio
corte('local MAD, LAD, CAU = ','function Q.mar(','''function Q.gimnasio(cam, t, k)
	local R = S.raiz Pl.usa("gimnasio", R) clima = "gimnasio" local W = function(x, y, z) return (R * CF(x, y, z)).Position end
	for i = -1, 1 do local x = 2 + i * 9.2 for q = 0, 2 do local a, b = W(x - 1.9 + q * 1.9, 10.9, 12.5), W(x - 6.8 + q * 2.0, .1, -1.4) local d = b - a F.tramo(a, d * .33, b, d * .33, 1.2, 2.3, P(255, 214, 150), .925 + .02 * sin(t * .9 + q + i), 1.05, 2) end end
	polvillo(cam, t, 40, P(255, 220, 160), .75 * k, 700, 1.2) F.emite("gimH", "nubecita", R * CF(0, 2, 8), V(20, 4, 4), 1.2, P(232, 196, 150), 1.0, .14)
end
function Q.pera(R, a, t) -- la pera: va y viene tan rápido que deja sus sombras
	Pl.usa("plataforma", R) Pl.usa("pera", R * CF(0, 5.02, 0) * A(a, 0, .12 * sin(t * 9)))
	for i = 1, 3 do local x = a * cos(i * .8) - .5 * i * a local g = R * CF(0, 5.02, 0) * A(x, 0, .12 * sin(t * 9)) F.malla("ovalo", g * CF(0, -1.28, 0), V(1.34, 1.70, 1.34), P(150, 48, 42), .48 + .16 * i, LISA) end
end
function Q.cancha(cam, t, k, prende) -- el estadio a oscuras: dos alas de reflectores en V que se prenden una por una, y la gente
	local R = S.raiz liso(cam, 420, P(5, 7, 13)) Pl.usa("estadio", R) clima = "estadio" ring(t, 1, cam, .10 + .25 * ss(4, 5.2, t), true) Pl.luz("estadio", "alas", ss(prende, prende + .55, t)) Pl.luz("estadio", "gente", .12 + .88 * ss(prende + .1, prende + .9, t))
	for s = -1, 1, 2 do for i = 1, 9 do
		local on = clamp((t - prende - i * .055) * 14, 0, 1) * k Pl.prende((s + 1) / 2 * 9 + i, on)
		if on > .05 then local p = (R * CF(s * (2.2 + i * 2.15), 9.5 + i * 1.75, -23.5 + i * .5)).Position F.cartel("halo", p, 5.2 * on, 5.2 * on, nil, P(190, 214, 255), .62, 0, 1.5) F.cartel("estallido", p, 3.6 + .4 * sin(t * 7 + i), .5, { 512, 512, 512, 512 }, P(220, 236, 255), .62, 0, 1.6) if i % 2 == 1 then local e = (R * CF(s * (1 + i * .5), -.2, -2 + i)).Position local d = e - p F.tramo(p, d * .33, e, d * .33, .9, 5.2, P(170, 200, 255), 1 - .085 * on, 1.2, 2) end end
	end end
	for i = 1, 22 do local x = t * (1.2 + h(i, 741)) + h(i, 742) local c = floor(x) local j = i + c * 19 % 500 local f = h(j, 744) F.mota((R * CF((h(j, 743) * 2 - 1) * 17, 1.4 + 9 * f, -23 - 14 * f)).Position, .40 * k * max(0, 1 - (x - c) * 4), P(236, 244, 255)) end -- los flashes salen de las gradas
	polvillo(cam, t, 34, P(200, 220, 255), .9 * k, 750, 1.6) F.emite("canH", "nubecita", R * CF(0, 7, -18), V(34, 10, 6), 4, P(96, 124, 190), 1.8, .30 * k) F.emite("canB", "nubecita", R * CF(0, 1, -15.5), V(26, 2, 3), 3, P(110, 140, 206), 1.2, .28 * k)
end
''')
corte('function Q.bote(g, o, t, fuerza)','	for s = -1, 1, 2 do -- los remos','function Q.bote(g, o, t, fuerza) -- el bote sigue la ola; los dos remos van en las manos\n\tPl.usa("bote", g)\n')
r('V((b - a).Magnitude, .17, .17), P(214, 174, 118), 0, Enum.Material.Wood)','V((b - a).Magnitude, .17, .17), P(206, 162, 104), 0, Enum.Material.Wood) F.malla("cilindro", CFrame.lookAt(ap, b) * A(0, pi / 2, 0), V(.62, .23, .23), P(66, 44, 34), 0, Enum.Material.Leather)')
r('V(.10, .62, 1.7), P(240, 236, 226), 0, LISA) F.malla("bola", CF(ap), V(.34, .34, .34), P(170, 176, 188), 0, LISA)','V(.09, .60, 1.6), P(232, 224, 206), 0, Enum.Material.Wood) F.malla("bloque", CFrame.lookAt(fin, fin + d) * CF(0, 0, -1.0), V(.10, .62, .34), P(196, 62, 54), 0, LISA)')
# --- despertar: tomas
corte('		if t < 1.3 then F.malla("cilindro", S.raiz * CF(0, 1.1, 0)','		else local u = t - 2.73','''		if t < 1.3 then Pl.usa("pie", S.raiz) Pl.usa("casco", S.raiz * CF(0, 3.10, 0) * A(.04 * sin(t * 3), -.42 + .10 * t, 0))
		elseif t < 2.0 then local u = t - 1.3 Pl.usa("pesada", S.raiz * CF(0, 7.2, 0) * A(.20 * cos(u * 5.2) * exp(-u * .5), 0, .13 * sin(u * 4.4))) F.emite("bolP", "nubecita", S.raiz * CF(0, 3.4, -.6), V(1.6, 2, 1), 2, P(232, 206, 170), .30, .4) if u < .5 then golpazo(u - .02, W(-.1, 3.6, -1.0), S.raiz.LookVector * -1, .30, 41) end
		elseif t < 2.73 then Q.pera(S.raiz, .95 * sin((t - 2) * 2 * pi * 5.86), t) for i = 0, 3 do local u = t - 2.03 - i * .1705 if u > 0 then golpazo(u, W(0, 3.95, -1.0), S.raiz.LookVector * -1, .15, 51 + i) end end
''')
r('luz(1, W(2, 6, -3), P(255, 226, 170), 22, 1.6) luz(2, W(-4, 5, 5), P(255, 190, 120), 18, .8)','luz(1, W(2, 6, -3), P(255, 226, 170), 22, .5) luz(2, W(-4, 5, 5), P(255, 190, 120), 18, .4)')
r('F.malla("bola", S.raiz * CF(0, 5.6, .3), V(.3, .3, .3), P(180, 184, 194), 0, LISA)','F.malla("bola", S.raiz * CF(0, 5.6, .3), V(.3, .3, .3), P(180, 184, 194), 0, Enum.Material.Metal) F.malla("cilindro", S.raiz * CF(0, 7.2, .3) * A(0, 0, pi / 2), V(3.2, .10, .10), P(120, 124, 134), 0, Enum.Material.Metal)')
r('ambiente("negro") local u = t - 8.85','ambiente("negro") clima = "negro" local u = t - 8.85')
r('local sp = W(-150, 9 - 1.2 * u, -16) liso(cam, 700','clima = "muelle" Pl.usa("muelle", S.raiz) local sp = W(-430, 27 - 3.4 * u, -46) liso(cam, 700')
r('sol(sp, 21, t, P(255, 206, 110), 1) Q.mar(t, sp, P(108, 44, 46), P(255, 206, 120))','sol(sp, 58, t, P(255, 206, 110), 1) Q.mar(t, sp, P(96, 54, 82), P(255, 206, 130))')
corte(' F.malla("bloque", S.raiz * CF(3.5, .0, 0), V(13, .5, 200)','\n		luz(1, pos + V(-5, 3, 0)','')
r('luz(1, pos + V(-5, 3, 0), P(255, 170, 84), 20, 3.4) luz(2, pos + V(6, 3, -4), P(255, 214, 170), 16, .9)','luz(1, pos + V(-5, 3, 0), P(255, 170, 84), 20, 1.8) luz(2, pos + V(6, 3, -4), P(255, 206, 176), 16, 1.1)')
r('local sp = W(-46, 60, 210) liso(cam, 900','clima = "mar" Pl.usa("costa", S.raiz) local sp = W(-130, 176, 600) liso(cam, 900'); r('sol(sp, 12, t, P(255, 244, 200), .85)','sol(sp, 34, t, P(255, 244, 200), .85)')
r('F.malla("ovalo", S.raiz * CF(-150, -4, 330), V(260, 44, 60), P(110, 152, 178), 0, LISA) F.malla("ovalo", S.raiz * CF(90, -6, 350), V(300, 34, 60), P(128, 168, 192), 0, LISA) ','')
r('ambiente("negro", .16 * exp(-abs(t - 18.31) * 16)) liso','clima = "negro" ambiente("negro", .16 * exp(-abs(t - 18.31) * 16)) liso')
# --- ulti
r('ring(t, max(.02, k0) * k1 + .001, cam, 1 - .35 * ss(6, 7, t), false) focos(','clima = "ring" S.enRing = true ring(t, 1, cam, (if t > .45 and t < 9.8 then .72 elseif t > 20.55 and t < 29.75 then .85 else 1) * k0 * k1) focos(')
r('ring(t, max(.02, ss(0, .45, t)) * (1 - ss(34.6, 35.3, t)) + .001, cam, 1) focos(t, .7, cam, 6) S.golpe = 0','S.golpe = 0 S.enRing = true ring(t, 1, cam, .8) focos(t, .7, cam, 6)')
r('if S.base then S.raiz = S.base end S.t = t encuadre(esc, t, 0)','if S.base then S.raiz = S.base end if esc == "ulti" then sube(esc, t) end S.t = t encuadre(esc, t, 0)')
s=s.replace('F.ini() gasto = 0 S.t = t S.suave = .55 sube','S.enRing = nil F.ini() gasto = 0 S.t = t S.suave = .55 sube')
assert s.count('\n	F.fin()\nend')==2; s=s.replace('\n	F.fin()\nend','\n	cierraToma() F.fin()\nend')
r('F.pantalla = fs F.fin() if not ok','F.pantalla = fs cierraToma() F.fin() if not ok')
r('	F.nada() ult = nil if S.base','	F.nada() Pl.fuera() clima = nil S.enRing = nil ult = nil if S.base')
open('o20/juego/'+E,'w').write(s)
N='ReplicatedStorage__Movimiento__Ippo__Motor.luau'; s=open('o18/juego/'+N).read()
r('	F.fin()\n	E.ambiente("canon")','	F.fin()\n	require(script.Parent:WaitForChild("Platos")).arma(F.raiz) -- los decorados quedan armados desde la carga\n	E.ambiente("canon")')
r('	M.termina()\n	local o = q.o','	M.termina() S.Cielo = D.X.JuegoCielo\n	local o = q.o')
open('o20/juego/'+N,'w').write(s)
K='ReplicatedStorage__Movimiento__JuegoCielo.luau'; s=open('o18/todo/'+K).read()
r('r.b = q.b * (1 + (x.b - 1) * k); q = r end; if Mu and Mu.base','r.b = q.b * (1 + (x.b - 1) * k); q = r end; if M.plato then local r = table.clone(q); for i, v in M.plato do if LUZ_[i] or i == "b" then r[i] = v end end; q = r end; if Mu and Mu.base')
open('o20/juego/'+K,'w').write(s)
# --- decorados: temblor de sogas, luz del ring y estrella sin huecos
f='o20/juego/ReplicatedStorage__Movimiento__Ippo__Platos.luau'; s=open(f).read()
if 'M.tiembla' not in s:
    r('function M.barre()','''local TP, TC = {}, {}
function M.tiembla(n, R, amp, t) -- las sogas acusan el golpe
	local q = HE[n] if not q or (amp < .004 and not q.tem) then return end q.tem = amp >= .004 table.clear(TP) table.clear(TC)
	for g = 0, 3 do local gi = q.gi["soga" .. g] if gi and not q.no["soga" .. g] then local d = A(0, g * pi / 2, 0) * V(0, 0, 1) for _, i in gi do local c = q.c[i] TP[#TP + 1] = q.p[i] TC[#TC + 1] = R * (c + d * (amp * sin(t * 46 + g * 1.7 + c.Y * 1.3)) + V(0, amp * .4 * sin(t * 61 + c.Y), 0)) end end end
	if #TP > 0 then W:BulkMoveTo(TP, TC, Enum.BulkMoveMode.FireCFrameChanged) end
end
function M.barre()''')
    r('g * .98, d * 2.06, c, m','g * 1.04, ri * 1.90, c, m')
    r('RZ - e * 1.5), if s == e then P(255, 240, 214) else P(222, 234, 255), 34, 1.3, 66)','RZ - e * 1.5), if s == e then P(255, 240, 214) else P(222, 234, 255), 40, 3.4, 78)')
    r('ring = { a = C3(.27, .29, .38), o = C3(.30, .32, .43), b = .55','ring = { a = C3(.36, .38, .47), o = C3(.38, .40, .52), b = .7')
    open(f,'w').write(s)
