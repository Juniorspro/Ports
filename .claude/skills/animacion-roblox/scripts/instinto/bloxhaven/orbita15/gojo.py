# arma el paquete Gojo a partir de los fuentes del Instinto (motor, dibujo e impactos compartidos) y de las escenas nuevas → o13/nuevo/
import re,os,glob
S='/tmp/claude-0/s/948791003206/scratchpad/'; os.chdir(S)
B='o15/bI/'; P='o12/juego/ReplicatedStorage__Movimiento__Instinto__'; O='o15/nuevo/ReplicatedStorage__Movimiento__Gojo__'
os.makedirs('o15/nuevo',exist_ok=True); os.makedirs('o15/bI',exist_ok=True)
for n in ('Cuerpos','Fx','Impacto','Aura','Escenas','Motor','Pelea'):
    q='o15/juego/ReplicatedStorage__Movimiento__Instinto__'+n+'.luau'; q=q if n in('Fx','Impacto','Escenas') else 'o12/base/ReplicatedStorage__Movimiento__Instinto__'+n+'.luau'; open('o15/bI/'+n+'.luau','w').write(open(q).read())
if 1:pass; L=lambda f:open(f).read()
def cam(s,*q):
    for a,b in q:
        assert a in s,('NO ESTÁ',a[:90]); s=s.replace(a,b)
    return s
W=lambda n,s:open(O+n+'.luau','w').write(s)
for f in glob.glob('o13/gojo/*.luau'): W(os.path.basename(f)[:-5],L(f))
W('Cuerpos',L(B+'Cuerpos.luau')); W('Gente','return require(script.Parent.Parent:WaitForChild("Instinto"):WaitForChild("Gente")) -- la misma gente dibujada: acá sólo se usan sus contornos\n')
W('Fx',cam(L(B+'Fx.luau'),('(script.Parent:FindFirstChild("Mallas") or game:GetService("ReplicatedStorage"):WaitForChild("Mallas"))','script.Parent.Parent:WaitForChild("Instinto"):WaitForChild("Mallas")')))
W('Impacto',cam(L(B+'Impacto.luau'),('P(255, 255, 255), P(222, 240, 255), P(150, 206, 255), P(80, 136, 255), P(126, 96, 246), P(10, 11, 32)','P(255, 255, 255), P(232, 226, 255), P(158, 196, 255), P(98, 104, 255), P(186, 84, 255), P(12, 6, 34)')))
W('Sonidos','''-- LOS SONIDOS DE GOJO: pegá acá el número de cada audio cuando los tengas subidos (0 = todavía no está; mientras tanto suenan los efectos del juego).
return {
	despertar = 110236487861062, -- 6-gojo-despertar
	ulti = 102793654629360, -- 7-gojo-ulti
	aura = 107365296128325, -- 8-gojo-aura-loop
}
''')
# aura
a=L(B+'Aura.luau'); i=a.index('-- q = { cf = seis CFrame'); a=a[:i]
a=re.sub(r'^-- EL AURA DEL INSTINTO.*?\nlocal M','-- EL AURA DE GOJO y las piezas de poder que comparten las escenas y la pelea.\nlocal M',a,flags=re.S|re.M)
a=cam(a,('local BL, AZUL, VIOL, CLARO = P(255, 255, 255), P(52, 74, 255), P(120, 104, 255), P(238, 241, 255)','local BL, AZUL, VIOL, CLARO = P(255, 255, 255), P(64, 128, 255), P(158, 84, 255), P(206, 226, 255)'))
W('Aura',a+L('o15/aura_g.luau').lstrip('\n'))
# escenas
e=L(B+'Escenas.luau').split('\n'); fin=next(i for i,l in enumerate(e) if l.startswith('function M.termina')); des=next(i for i,l in enumerate(e) if 'EL DESPERTAR' in l and l.startswith('---'))
cab='\n'.join(e[:des]); pie='\n'.join(e[fin:])
cab=cam(cab,('-- Las dos escenas: despertar (55 s) y ulti (37,6 s). Todo sale del instante t: se puede ir a cualquier momento.','-- GOJO, las dos escenas: despertar (41,8 s) y ulti (52,4 s). Todo sale del instante t: se puede ir a cualquier momento.\n-- En las dos el que actúa es siempre el avatar del jugador, con su propia cara y su propio pelo.'),
 ('M.FIN = { despertar = 55, ulti = 37.6 }','M.FIN = { despertar = 41.8, ulti = 52.4 }'),
 ('local CIU = {','''local CIU = {
	hondo = { n = .4, con = .14, sat = .04, bloom = .8, um = 1.12 },
	sena = { n = 1.55, con = .16, sat = .06, bloom = .95, um = 1.02 }, dentro = { n = 1.15, con = .14, sat = .10, bri = .02, bloom = .9, um = 1.08 }, claro = { n = 0, con = .05, sat = .06, bloom = .3, um = 1.7 },
	oscuro = { n = .6, con = .10, sat = .06, bloom = .8, um = 1.1 }, dorado = { n = 0, con = .08, sat = .12, bri = .03, bloom = .6, um = 1.25 }, rojo = { n = .9, con = .20, sat = -.10, bloom = .8, um = 1.1 },'''))
esc=L('o15/esc_a.luau')
i=esc.index('-- rayos finos quebrados'); j=esc.index('-- [herramientas de color]'); esc=esc[:i]+'local orbe, chispazo = Au.orbe, Au.chispazo\n'+esc[j:]
d=L('o15/esc_d.luau'); u=L('o15/esc_u.luau')
alto='''-- los ratos que pasan «en otro lado» (recuerdos, el vacío) se filman muy arriba de la ciudad, así ningún edificio se cuela en el cuadro
local ALTO = { despertar = { { 2, 9.4 }, { 14.05, 17.02 }, { 20.02, 30 }, { 34, 99 } }, ulti = { { 0, 46.44 } } }
function M.alto(esc, t) for _, q in ALTO[esc] do if t >= q[1] and t < q[2] then return true end end return false end
local function sube(esc, t) if S.base then S.raiz = if M.alto(esc, t) then S.base + V(0, 340, 0) else S.base end end
'''
d=cam(d,('F.ini() gasto = 0 S.t = t\n','F.ini() gasto = 0 S.t = t sube("despertar", t)\n')); u=cam(u,('F.ini() gasto = 0 S.t = t Q.pint = false\n	local cam = encuadre("ulti"','F.ini() gasto = 0 S.t = t Q.pint = false sube("ulti", t)\n	local cam = encuadre("ulti"'))
u=u.replace('function M.mirones(esc, t)\n	F.ini() gasto = 0','function M.mirones(esc, t)\n	F.ini() gasto = 0 if S.base then S.raiz = S.base end')
pie=cam(pie,('	F.nada() ult = nil','	F.nada() ult = nil if S.base then S.raiz = S.base end'))
W('Escenas',cab+alto+esc+d+u+pie)
# motor
m=L(B+'Motor.luau')
m=cam(m,('INSTINTO, el motor','GOJO, el motor'),('las dos ultis EN EL LUGAR','la ulti EN EL LUGAR'),('"INSTINTO','"GOJO'),('Name = "Instinto"','Name = "Gojo"'),('"InstintoFx"','"GojoFx"'),('"InstintoDobles"','"GojoDobles"'),('"InstintoLuz"','"GojoLuz"'),
 ('M.CINE = 55','M.CINE = 41.8'),('M.CIELO = 2.1','M.CIELO = 17'),('M.DUR = { a = 37.6, b = 27.6 }','M.DUR = { a = 52.4 }'),('local ESC = { a = "ulti", b = "ulti2" }','local ESC = { a = "ulti" }'),
 ('local SON = { despertar = 104048891460504, ulti = 115733785096786, ulti2 = 72792278325784 }','local SON = require(script.Parent:WaitForChild("Sonidos"))'),
 ('M.col = P(116, 158, 255)','M.col = P(132, 122, 255)'),('{ "despertar", "ulti", "ulti2" }','{ "despertar", "ulti" }'),
 ('	for i = 0, 6 do S.act["N" .. i] = G.hace("n" .. i, dobles, "N" .. i) G.cara(S.act["N" .. i], if i == 0 then "cerrado" else "serio") task.wait() end\n',''),
 ('cu = P(16, 22, 72), a = P(94, 102, 138), o = P(92, 100, 138), b = .5, s = P(8, 16, 78)','cu = P(30, 14, 78), a = P(102, 96, 142), o = P(98, 94, 142), b = .5, s = P(22, 8, 84)'),
 ('cu = P(7, 10, 36), a = P(80, 86, 122), o = P(78, 84, 118), b = .32, s = P(6, 12, 60)','cu = P(13, 6, 40), a = P(88, 82, 124), o = P(84, 80, 120), b = .32, s = P(14, 6, 62)'),
 ('for _, id in SON do task.spawn','for _, id in SON do if type(id) ~= "number" or id < 1 then continue end task.spawn'),
 ('		if not mejor then local d','		local ar = E.alto(esc, t) if not mejor then local d'),('p = pl, o = mejor }','p = pl, o = mejor, ar = ar }'),
 ('			if v and v[2] > -30 then\n				local p = V(v[1], clamp(v[2], 2.4, 16), v[3])','			if v and v[2] > -30 and not E.alto(esc, i / 4) then\n				local p = V(v[1], clamp(v[2], 2.4, 26), v[3])'),
 ('local z = q.L[i] local a = g * z.o','local z = q.L[i] if z.ar then continue end local a = g * z.o'),
 ('		local z = q[e.i]\n','		local z = q[e.i] if z.ar then e.k[e.i] = 1 continue end\n'),
 ('	local i = clamp(floor(t * 10) + 1, 1, #q)\n	local pl','	if E.alto(esc, t) then return c, fov end\n	local i = clamp(floor(t * 10) + 1, 1, #q)\n	local pl'),
 ('	S.raiz = plano(L, pos, o[4])\n','	S.raiz = plano(L, pos, o[4]) S.base = S.raiz S.idi = max(0, (D.X.JuegoMenu and D.X.JuegoMenu.len or D.Tx.cual and D.Tx.cual() or 1) - 1)\n'),
 ('	S.act.E = rival("Rival")\n	if esc == "despertar" then e.n0 = S.act.N0 S.act.N0 = rival("Caido") end\n','	if esc ~= "despertar" then S.act.E = rival("Rival") end\n'),
 ('	if e.n0 then borra(S.act.N0) S.act.N0 = e.n0 end\n',''),
 ('"rbxassetid://" .. SON[esc]','if (SON[esc] or 0) > 0 then "rbxassetid://" .. SON[esc] else ""'),
 ('	S.miron = nil gui.Enabled = true\nend','	S.miron = nil S.base = nil gui.Enabled = true\nend'),
 ('pcall(E[e.esc], t)','if e.miron then pcall(E.mirones, e.esc, t) else pcall(E[e.esc], t)' if 0 else 'pcall(if e.miron then function(x) E.mirones(e.esc, x) end else E[e.esc], t)'),
 ('	suena(e, t)\n	return t','	suena(e, t) suelto(e, t)\n	return t'),
 ('local function cuadro(e)\n','''-- mientras no esté el número del audio (o no haya cargado), los momentos fuertes suenan con los efectos del juego
local PULSO = {
	despertar = { { .1, "viento", .7, .7 }, { 1.7, "obtura", .5, .8 }, { 5, "viento", .5, 1.2 }, { 9.4, "sube", .5, .7 }, { 14.08, "seco", .6, 1 }, { 14.33, "seco", .7, .95 }, { 14.72, "grave", .7, 1 }, { 15.32, "bum", .7, 1 }, { 15.86, "seco", 1, .8 }, { 15.86, "bum", .9, .8 }, { 16.72, "grave", 1, .7 }, { 17.05, "carga", .8, .8 }, { 18, "sube", .7, .8 }, { 24.7, "chasquido", .4, 1.3 }, { 28.5, "obtura", .6, .7 }, { 31.7, "bum", 1, .7 }, { 31.7, "rayo", .6, .8 }, { 36, "carga", .8, .7 }, { 40.05, "sube", .9, 1 }, { 40.44, "seco", 1, .7 }, { 40.62, "obtura", .9, .6 } },
	ulti = { { .1, "viento", .5, .8 }, { 2.1, "chasquido", .5, 1.3 }, { 3.2, "silbo", .7, .8 }, { 3.95, "seco", .6, .9 }, { 6.36, "sube", .8, .8 }, { 7.6, "bum", .7, .7 }, { 10.47, "bum", 1, .6 }, { 10.5, "rayo", .9, .8 }, { 11.12, "silbo", 1, .6 }, { 12.4, "silbo", .7, .8 }, { 14.31, "grave", .8, .8 }, { 15.89, "obtura", .7, .7 }, { 16.64, "obtura", .6, .9 }, { 17.64, "obtura", .7, .8 }, { 18.39, "obtura", .6, 1 }, { 19.14, "obtura", .7, .9 }, { 20.02, "obtura", .6, 1.1 }, { 21.14, "sube", .9, .7 }, { 23.7, "bum", 1, .5 }, { 24.45, "grave", .9, .5 }, { 25.77, "seco", .8, .6 }, { 28.82, "obtura", .5, .6 }, { 34.37, "seco", .7, .7 }, { 43.6, "carga", .8, 1.1 }, { 44.3, "silbo", .9, 1.2 }, { 44.47, "bum", 1, .8 }, { 44.47, "seco", 1, .7 }, { 44.95, "grave", 1, .6 }, { 47.1, "sube", .6, 1.2 }, { 47.66, "rayo", .8, 1.2 }, { 47.66, "bum", .8, .9 }, { 49.59, "seco", .5, .7 }, { 50.04, "seco", .8, .6 } },
}
local function suelto(e, t)
	local a = e.ut or t e.ut = t if t <= a or t - a > .4 or (SON[e.esc] or 0) > 0 then return end
	for _, q in PULSO[e.esc] do if q[1] > a and q[1] <= t then pcall(D.So.suena, q[2], q[3] * (if e.miron then .5 else 1), q[4]) end end
end
local function cuadro(e)
'''),
 ('if #bolsa == 0 then bolsa = if math.random() < .5 then { "a", "b" } else { "b", "a" } if bolsa[2] == ultima then bolsa[1], bolsa[2] = bolsa[2], bolsa[1] end end\n	ultima = table.remove(bolsa) return ultima','return "a"'),
 ('Color = P(120, 176, 255) end','Color = P(150, 130, 255) end'))
m=cam(m,('if not ok and not e.mal then e.mal = true warn("GOJO ERROR " .. e.esc .. " " .. tostring(er)) end','if not ok then er = tostring(er) e.mal = e.mal or {} if not e.mal[er] then e.mal[er] = true warn("GOJO ERROR " .. e.esc .. string.format(" %.2f ", t) .. er) end end'))
src=''.join(open(O+n+'.luau').read() for n in('Escenas','Aura','Impacto','Fx','Pelea') if os.path.exists(O+n+'.luau'))
m=cam(m,('ZIndexBehavior = Enum.ZIndexBehavior.Global }, yo:WaitForChild("PlayerGui"))','ZIndexBehavior = Enum.ZIndexBehavior.Global }, yo:WaitForChild("PlayerGui")) pcall(function() gui.ScreenInsets = Enum.ScreenInsets.None end) -- hasta el borde del teléfono'),('	for n in require(script.Parent.Ids) do L[#L + 1]','	for n in require(script.Parent.Ids) do if not USA[n] and not USA[string.gsub(n, "_?%d$", "")] then continue end L[#L + 1]'))
W('Motor',m)
# pelea
p=L(P+'Pelea.luau')
p=cam(p,('INSTINTO, la pelea: con el puño salen tres combos de brazos que rematan con una pierna y con el pie los tres de piernas.','GOJO, la pelea: con el puño salen tres combos que rematan con un color (rojo, azul y morado) y con el pie los tres de piernas.'),('"INSTINTO','"GOJO'),
 ('P(255, 255, 255), P(206, 226, 255), P(104, 156, 255), P(140, 120, 255), P(14, 16, 40)','P(255, 255, 255), P(218, 214, 255), P(104, 128, 255), P(178, 92, 255), P(14, 8, 38)'),
 ('{ P(206, 232, 255), P(112, 176, 255), P(244, 250, 255), P(150, 160, 255) }','{ P(214, 220, 255), P(116, 132, 255), P(246, 244, 255), P(182, 124, 255) }'),
 ('"in_guardia"','"gj_guardia"'),('"in_" ..','"gj_" ..'),('K.vivo.in_guardia','K.vivo.gj_guardia'),('id = "in" .. g.id','id = "gj" .. g.id'),
 ('-- EL PODER: PASO DE LUZ. Desaparece y aparece al lado de cada enemigo que haya cerca, pegando uno tras otro; el último sale volando.\nM.PODER = { cool = 7.5, radio = 46, n = 6, paso = .17, dano = 10 }','-- EL PODER: MORADO. El azul junta a los enemigos delante de la mano, el rojo se suma y sale una bola morada que cruza la calle.\nM.PODER = { cool = 7.5, radio = 42, n = 8, junta = .52, dano = 26, r = 2.6, vel = 88, vida = .85 }'))
i=p.index('----------------------------------------------------------------- el poder: paso de luz'); j=p.index('----------------------------------------------------------------- combos\n')
poder='''----------------------------------------------------------------- el poder: morado
local function blancos(p, dir, cerca) local T = {} for _, L in cerca(p, M.PODER.radio) do if #T < M.PODER.n and not L.civil and L.est ~= "ulti" then T[#T + 1] = L end end return T end
local ajenas = {}
function M.poderAjeno(p, dir) -- la lanzó otro: se ve la misma bola, sin daño (eso lo dice su teléfono)
	if not C or #ajenas > 3 then return end
	ajenas[#ajenas + 1] = { t = -M.PODER.junta, p = p + V(0, 3.4, 0) + dir * 3.6, dir = dir, piso = p.Y }
end
function M.poder(c, s, e, cerca)
	if not C or not Mo.listo() or M.cool > 0 or g.raf or NO[s.est] or s.cq then return false end
	local dir = V(-sin(s.yaw), 0, -cos(s.yaw)) if e.mov.Magnitude > .3 then dir = e.mov.Unit end
	local T = blancos(s.p, dir, cerca)
	local m, md for _, L in T do local r = V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) local l = r.Magnitude if l > 1 and (not md or l - 14 * (r / l):Dot(dir) < md) then md = l - 14 * (r / l):Dot(dir) m = r / l end end if m then dir = m end
	g.raf = { T = T, t = 0, dir = dir } g.n = nil g.obj = nil g.guardia = nil g.ult = nil c.obj = nil c.cola = nil g.dir = dir g.id = (g.id or 0) + 1
	M.cool = M.PODER.cool D.So.evento("oc_llama")
	local Rd = D.X.JuegoRed if Rd and Rd.poder then Rd.poder("tridentes", s.p, dir, s.yaw) end
	return true
end
'''
p=p[:i]+L('o15/pelea_g.luau')+poder+p[j:]
i=p.index('local function rafaga(c, s, dt, cerca)'); j=p.index('function M.paso(c, s, e, dt, cerca)')
raf='''function M.pegaBola(c, L, h2, q, s) local G = CFrame.lookAt(q.p, q.p + q.dir) local da = M.PODER.dano * fuerza(c) c.nb = (c.nb or 0) + 1
	dibujaGolpe(dolor(c, L, h2, da, q.dir, G * CF(0, -3, 3), true, s, 0), (q.dir + Y * .3).Unit, 1.5, nil, L) D.So.evento("c_3", 1, 1) D.Vfx.pausa = max(D.Vfx.pausa or 0, 3 / 60) end
local MORADO = 3 -- la pose sale del remate del tercer combo
local function rafaga(c, s, dt, cerca)
	local q, PO = g.raf, M.PODER local h = C[MORADO].imp[#C[MORADO].imp] local a = q.t q.t += dt
	local J = PO.junta local f = if q.t < J then h.f - 32 + 32 * (q.t / J) ^ .85 else h.f + (q.t - J) * 58
	local G = CF(s.p + (s.off or V())) * A(0, math.atan2(-q.dir.X, -q.dir.Z), 0)
	if a < .07 and q.t >= .07 or a < .30 and q.t >= .30 then -- el azul los trae hacia adelante de la mano
		local z = s.p + q.dir * 8.5
		for _, L in q.T do if L.p and L.est ~= "fuera" and L.est ~= "ko" then local r = V(z.X - L.p.X, 0, z.Z - L.p.Z) local l = r.Magnitude if l > 1.5 then M.L.golpea(L, { dano = max(1, floor(2 * fuerza(c))), dir = r / l, empuje = clamp(l * 1.9, 8, 62), tipo = "panza", punto = L.p + V(0, 3, 0), lado = 1 }) end end end
		D.So.evento("c_aire", .9, .8)
	end
	if a < J and q.t >= J then
		local p = G * h.p tira(p + q.dir * .6, q.dir, PO.r, PO.vida, PO.vel, true) bolas[#bolas].piso = s.p.Y dibujaGolpe(p, q.dir, 1.5, if s.est == "suelo" then s.p.Y else nil)
		if Mo.seco then Mo.seco(.05) end D.Vfx.tr = min(1, (D.Vfx.tr or 0) + .7) D.Vfx.pausa = max(D.Vfx.pausa or 0, 4 / 60) D.So.evento("c_3", 1, .8)
	end
	if f >= C[MORADO].n - 2 then g.raf = nil g.cuando = os.clock() return nil end
	g.f, g.fn = f, MORADO
	return { clip = "gj_" .. MORADO, k = f / 2, w = 1, avance = V(), yaw = math.atan2(-q.dir.X, -q.dir.Z), vy = if VOL[s.est] then 0 else nil, quieto = true, id = "gjr" .. g.id, funde = 4 }
end
'''
p=p[:i]+raf+p[j:]
p=cam(p,('	c.g = nil if not C or not B then return nil end\n','	c.g = nil if not C or not B then return nil end\n	vuelan(c, s, min(dt, .1), cerca)\n'),
 ('local function dibujaCorte(G, n, h, sigue) -- nace unos cuadros antes del contacto y viaja con el cuerpo; después queda en el aire\n','local especial\nlocal function dibujaCorte(G, n, h, sigue) -- nace unos cuadros antes del contacto y viaja con el cuerpo; después queda en el aire\n	if especial(G, h) then return end\n'),
 ('table.clear(ajenas) end','table.clear(ajenas) table.clear(soles) table.clear(bolas) end'),
 ('			if n0 <= 2 then dibujaGolpe(','			if n0 <= 2 and h.q ~= "morado" then dibujaGolpe('))
# el sol/bola de los remates: se pide en el corte, sale en el contacto
p=p.replace('----------------------------------------------------------------- el poder: morado\n','''especial = function(G, h) -- los tres remates de color no llevan tajo: llevan su esfera
	if not MIO[h.q] then return false end
	if h.q == "morado" then tira(G * h.p, G.LookVector, 1.7, .34, 74, false) local q = bolas[#bolas] q.piso = G.Y q.t = -.085 else sol(h.q, G, h) soles[#soles].t = -.085 end
	return true
end
----------------------------------------------------------------- el poder: morado
''',1)
p=cam(p,('	for i = #ajenas, 1, -1 do local q = ajenas[i] q.t += df if q.t >= 0 then table.remove(ajenas, i) local p = if q.L and q.L.p and q.L.est ~= "fuera" then q.L.p else q.p dibujaGolpe(p + V(0, 2.6, 0), q.dir, if q.i == M.PODER.n then 1.7 else 1.05, if q.i == M.PODER.n then p.Y else nil, q.L) D.So.evento(if q.i == M.PODER.n then "c_3" else "c_1", .7, 1.1) end end\n',
'''	for i = #ajenas, 1, -1 do local q = ajenas[i] q.t += df local k = clamp(1 + q.t / M.PODER.junta, 0, 1) junta(q.p, k, cam.CFrame, q.piso) if q.t >= 0 then table.remove(ajenas, i) tira(q.p, q.dir, M.PODER.r, M.PODER.vida, M.PODER.vel, false) bolas[#bolas].piso = q.piso D.So.evento("c_3", .7, .9) end end
	if g.raf and g.w and g.raf.t < M.PODER.junta then junta(punta(g.w, 4, 1.35), clamp(g.raf.t / M.PODER.junta, 0, 1), cam.CFrame, G and G.Y) end
	for i = #soles, 1, -1 do local q = soles[i] q.t += df if q.t > .66 then table.remove(soles, i) elseif q.t >= 0 then pintaSol(q, cam.CFrame) end end
	for _, q in bolas do if q.fin or q.t >= 0 then pintaBola(q, cam.CFrame) end end
	if not n then vuelan(nil, nil, 0, nil) end
'''),
 ('		for _, h in c.imp do if f > h.f - 7 and f < h.f + 7 then estela(','		if not g.raf then for i, h in c.imp do local q = MIO[h.q] if q and i <= (g.tope or 9) and f > h.f - 22 and f < h.f then local k = clamp((f - h.f + 22) / 20, 0, 1) local m = punta(w, BLO[h.m], 1.35) orbe(q, m, .16 + (if h.q == "morado" then .85 else .55) * k, reloj, .4 + .6 * k, nil, if h.q == "rojo" then -1 else 1) for z = 1, 2 do local a = h_(z + floor(reloj * 20), 5) * 6.283 chispazo(m, m + V(cos(a), sin(a) * .8, sin(a * 2)) * 2.2 * k, 4, .7, reloj, .06, Au.DIB[q], k, z) end end end end\n		for _, h in c.imp do if not MIO[h.q] and f > h.f - 7 and f < h.f + 7 then estela('))
p=p.replace('local function vuelan(','''-- la carga del poder: el azul gira y chupa, el rojo entra por el otro lado y los dos se vuelven uno
local function junta(m, k, cam, piso)
	local d = 3.4 * (1 - k ^ 1.6) local a = reloj * (6 + 10 * k)
	for i = 0, 1 do local p = m + (cam.RightVector * cos(a + i * pi) + cam.UpVector * sin(a + i * pi)) * d orbe(if i == 0 then "gj_azul" else "gj_rojo", p, .62 * (1 - .35 * k), reloj, 1 - .4 * k, nil, if i == 0 then 1 else -1) chispazo(p, m, 4, .6, reloj, .08, if i == 0 then CIA else ROJ, .9, 50 + i) end
	orbe("gj_morado", m, .2 + 1.5 * k ^ 1.5, reloj, k, nil, 1)
	for i = 1, 18 do local w = reloj * (1.6 + h_(i, 11)) + h_(i, 12) local j = i + floor(w) * 7 % 501 w = w % 1 local b = h_(j, 13) * 6.283 local r = 11 * (1 - w) ^ 1.2 + .8 local s = V(cos(b), .5 * (h_(j, 14) - .4), sin(b)) F.cinta(m + s * (r + 1.8), -s, m + s * r, -s, .01, .16, if i % 3 == 0 then BL elseif i % 3 == 1 then CIA else ROJ, 1 - .9 * min(1, w * 4), 2) end
	if piso then F.mandala3(CF(m.X, piso + .16, m.Z), 7.5, reloj * 2, k, VIO, CIA, true) aro(V(m.X, piso + .2, m.Z), 22 * (1 - k) + 2, 1, CIA, .2, 0, Y) F.emite("juntaP", "arrastre", CF(m.X, piso + .2, m.Z), V(12, .2, 12), 40 * k, F.tinte(F.suelo(V(m.X, piso, m.Z))), 1.3) end
end
local function vuelan(''',1)
p=p.replace('local ajenas = {}\nfunction M.poderAjeno','function M.poderAjeno').replace('local soles, bolas = {}, {}','',1).replace('local golpes, tajos, rectos, ecos, rastros = {}, {}, {}, {}, {}','local golpes, tajos, rectos, ecos, rastros = {}, {}, {}, {}, {}\nlocal soles, bolas, ajenas = {}, {}, {}',1)
W('Pelea',p)
ids=re.findall(r'^\s*(\w+) = "?\d{8,}',open('o13/gojo/Ids.luau').read(),re.M); ids=ids or re.findall(r'(\w+) = "?\d{8,}',open('o13/gojo/Ids.luau').read())
src=''.join(open(O+n+'.luau').read() for n in('Escenas','Aura','Impacto','Fx','Pelea')); usa=sorted({n for n in ids if '"'+n+'"' in src or '"'+re.sub(r'_?\d$','',n)+'"' in src or '"'+re.sub(r'\d$','',n)+'" ..' in src or n.startswith('i_')})
m=open(O+'Motor.luau').read(); k=m.index('local function preparar()'); m=m[:k]+'local USA = {} for n in string.gmatch("'+' '.join(usa)+'", "%S+") do USA[n] = true end -- los dibujos que usa este poder\n'+m[k:]; W('Motor',m); print('dibujos',len(usa),'de',len(ids),usa)
print('ok',len(glob.glob(O+'*')))
