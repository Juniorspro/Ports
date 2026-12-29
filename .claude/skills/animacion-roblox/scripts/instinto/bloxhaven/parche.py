import re,os
A='o10/juego/'; O='o11/juego/'
class T:
    def __init__(s,f,d=A): s.f=f; s.s=open(d+f).read()
    def c(s,a,b,n=1):
        k=s.s.count(a); assert k>=1 and (not n or k==n),(s.f,k,a[:110]); s.s=s.s.replace(a,b)
    def g(s): open(O+s.f,'w').write(s.s); print(s.f,len(s.s))
# ───────────────────────── lo que se ve
t=T('ReplicatedStorage__Movimiento__JuegoOculto.luau')
t.c('''local Mo = require(script.Parent:WaitForChild("PoderOculto"):WaitForChild("Motor")); local Pe = require(script.Parent.PoderOculto:WaitForChild("Pelea")); M.motor = Mo; M.combate = Pe
local CIELO = 4.1 -- segundo de la cinemática en que se rompe el cielo
''','''-- Cada poder trae su motor (la cinemática, el aura y la ulti) y su pelea, con las mismas funciones: acá se elige cuál según a quién le tocó.
local MO = { tridente = require(script.Parent:WaitForChild("PoderOculto"):WaitForChild("Motor")), instinto = require(script.Parent:WaitForChild("Instinto"):WaitForChild("Motor")) }
local PE = { tridente = require(script.Parent.PoderOculto:WaitForChild("Pelea")), instinto = require(script.Parent.Instinto:WaitForChild("Pelea")) }
local CIELO = { tridente = 4.1, instinto = MO.instinto.CIELO } -- segundo de la cinemática en que cambia el cielo
local ICO = { tridente = "o_tridente", instinto = "o_instinto" }; local ICU = { tridente = "corazon", instinto = "ulti" }
local AURA = { tridente = 111634333612209, instinto = 78200059640756 } -- el zumbido del aura de cada uno, en vuelta sin fin
''')
t.c('''oc_vuelve = { "La ulti del corazón vuelve en ", "Heart ult back in ", "A ulti do coração volta em " } }''','''oc_vuelve = { "La ulti del corazón vuelve en ", "Heart ult back in ", "A ulti do coração volta em " },
	oc_cora_i = { "ULTI LISTA", "ULTIMATE READY", "ULTI PRONTA" }, oc_carga_i = { "La ulti se carga pegando", "Land hits to charge the ultimate", "Acerte golpes para carregar a ulti" }, oc_modo_i = { "Instinto  ·  paso de luz", "Instinct  ·  light step", "Instinto  ·  passo de luz" }, oc_vuelve_i = { "La ulti vuelve en ", "Ultimate back in ", "A ulti volta em " } }''')
t.c('''local LADO = { ROJO, ROJO, ROJO }; M.LADO = LADO; local function lado() return 3 end
local function hora() return if Mo.reloj then Mo.reloj() else W:GetServerTimeNow() end; M.hora = hora''','''local NOCHE = { tridente = ROJO, instinto = MO.instinto.NOCHE }; M.LADO = { ROJO, ROJO, ROJO }
local function hora() return if MO.tridente.reloj then MO.tridente.reloj() else W:GetServerTimeNow() end; M.hora = hora''')
t.c('''local function mio() return ACT[yo.UserId] end
''','''local function mio() return ACT[yo.UserId] end
local function podDe(u) local a = ACT[u]; return a and MO[a.pod] and a.pod or "tridente" end
local function mp() local a = mio(); if a then return MO[a.pod] and a.pod or "tridente" end; return MO[M.quiero] and M.quiero or "tridente" end; M.cual = mp -- el poder de este jugador
local function mo() return MO[mp()] end; local function pe() return PE[mp()] end
local function TP(k) return D.Tx(mp() == "instinto" and k .. "_i" or k) end
-- primero se arma el propio; el otro se arma después, para ver bien a los demás
local function prepara() local k = mp(); local a = MO[k]; a.prepara(); if not a.preparando() then for n, m in MO do if n ~= k and not m.listo() and not m.preparando() then m.prepara(); break end end end end
M.motor = { prepara = prepara, precargaSonido = function() for _, m in MO do m.precargaSonido() end end, listo = function() return mo().listo() end }; M.MO = MO; M.PE = PE
''')
t.c('''cb.cola = nil end; Pe.corta(); Pe.limpia(); return x end''','''cb.cola = nil end; for _, P in PE do P.corta(); P.limpia() end; return x end''')
t.c('''c = nil; local w = x.va and Mo.enCine(); if x.va then local s = D.s(); if w and w.pos and x.yo and s and (w.pos - s.p).Magnitude < 1.6 then s.p = V(w.pos.X, s.p.Y, w.pos.Z) end; Mo.termina() end;''','''c = nil; local w = x.va and x.mo.enCine(); if x.va then local s = D.s(); if w and w.pos and x.yo and s and (w.pos - s.p).Magnitude < 1.6 then s.p = V(w.pos.X, s.p.Y, w.pos.Z) end; if x.mo.escena3D and x.yo and s and x.q.o then s.p = V(x.q.o[1], x.q.o[2] + .05, x.q.o[3]); s.yaw = x.q.o[4] end; x.mo.termina() end;''')
t.c('k = nil; Mo.cortaSemi(); suelta(x.L); cierra(x) end','k = nil; x.mo.cortaSemi(); suelta(x.L); cierra(x) end')
t.c('c.L = L; Mo.prepara(); if L then congela(L) end;','c.L = L; c.mo = MO[q.pod] or MO.tridente; c.mo.prepara(); if L then congela(L) end;')
t.c('''s.v = V(0, min(0, s.v.Y), 0); return { clip = k.yo and Mo.listo() and "po_guardia" or "l_guardia"''','''s.v = V(0, min(0, s.v.Y), 0); if k.mo.cuadroSemi then k.mo.cuadroSemi(); if not k then return end end; return { clip = k.yo and k.mo.listo() and not k.mo.escena3D and "po_guardia" or "l_guardia"''')
t.c('if t >= B.cine then return end;','if t >= c.q.ini - c.q.t0 then return end;')
t.c('''if not c.va and Mo.listo() and t >= 0 then local h, p = raizDe(c.q.u); if p and p.Character then c.va = true; Mo.empieza(c.q, p.Character, c.yo, not c.yo and D.otros and D.otros[p] or nil) end end
	local w, f; if c.va then w, f = Mo.cuadro(dt); c.f = f end''','''if not c.va and c.mo.listo() and t >= 0 then local h, p = raizDe(c.q.u); if p and p.Character then c.va = true; local p2 = c.q.con and Pl:GetPlayerByUserId(c.q.con); c.mo.empieza(c.q, p.Character, c.yo, not c.yo and D.otros and D.otros[p] or nil, { L = c.L, ch2 = p2 and p2.Character or nil }) end end
	local w, f; if c.va then w, f = c.mo.cuadro(dt); c.f = f end''')
t.c("then empieza(q) end\n","then empieza(q) elseif t < q.ini and q.pod == 'instinto' and not q.base and not c and not k then mirar(q, 'despertar', q.con) end\n")
t.c('if not yoA and q.con ~= yo.UserId then return end; corta(); cortaK()' if 'if not yoA and q.con ~= yo.UserId then return end; corta(); cortaK()' in t.s else 'if not yoA and q.con ~= yo.UserId then return end','if not yoA and q.con ~= yo.UserId then if a.pod == "instinto" and not c and not k then mirar(q, MO.instinto.ESC[q.v], q.con) end; return end')
t.c('local function empieza(q)','''-- los que no están en la escena la ven igual, en el lugar y desde su cámara
local function mirar(q, esc, con) local In = MO.instinto; local p, p2 = Pl:GetPlayerByUserId(q.u), con and Pl:GetPlayerByUserId(con); if not esc or not p or not p.Character then return end; local Rd = D.X.JuegoRed; local g = q.npc and q.npc.g; In.mira(q, esc, { ch1 = p.Character, ch2 = p2 and p2.Character or nil, L = g and Rd and Rd.G and Rd.G[g] or nil }) end
local function empieza(q)''')
t.c('''function M.camara(dt, cam) if c and c.va then return Mo.camara(cam) end end''','''function M.camara(dt, cam) if c and c.va then return c.mo.camara(cam) end; if k and k.mo.escena3D then return k.mo.camara(cam) end end''')
i=t.s.index('local ck, cl = 0, nil'); j=t.s.index('end; M.cielo_ = function() return ck, cl end')
t.s=t.s[:i]+'''local ck, cl = 0, nil; local ho, hoU, Mz_ = 1, nil, {}
local function mez2(a, b, u) local p = Mz_; for n, v in b do local w = a[n]; p[n] = typeof(v) == "Color3" and w:Lerp(v, u) or w + (v - w) * u end; return p end
local function cielo(dt)
	local Ce = D.X.JuegoCielo; if not Ce or not Ce.oculto then return end; local t = hora(); local a = ORD[#ORD]; if a and t < a.t0 + CIELO[a.pod or "tridente"] then a = ORD[#ORD - 1] end
	-- una escena en marcha (el despertar o una ulti del Instinto) hace la noche más honda para todos, aunque el que la tira tenga sólo el poder de la ruleta
	local In = MO.instinto; local va = In.enCine(); local hondo = 1; for _, x in ACT do if x.pod == "instinto" then local se = x.semi; if se and t >= se.t0 and t < se.t0 + se.dur then a = a or x; hondo = 1.5 elseif not x.base and t > x.t0 + CIELO.instinto and t < x.ini then hondo = 1.35 end end end
	if va then a = va.q.pod and va.q or ACT[va.q.u] or a; hondo = In.sombra() end
	local q = a and (NOCHE[a.pod or "tridente"] or ROJO) or nil
	if q and q ~= cl then if cl == nil or ck <= .001 or va then cl = q; M.pu = nil; M.mz = nil else M.mz = { de = M.pu or cl, a = q, k = 0 }; cl = q end end
	local k0 = ck; ck = va and 1 or q and min(1, ck + dt / B.cielo) or max(0, ck - dt / (B.cielo * 1.4)); ho = va and hondo or ho + clamp(hondo - ho, -dt * 1.2, dt * 1.6)
	local cap = va and In.capa() or In.capaPelea(); local fuer = va or cap ~= nil or Ce.capa ~= nil; Ce.capa = cap; local z = M.mz; if z then z.k = min(1, z.k + dt / B.cielo); local p = {}; for n, v in z.a do local w = z.de[n]; p[n] = typeof(v) == "Color3" and w:Lerp(v, z.k) or w + (v - w) * z.k end; M.pu = p; if z.k >= 1 then M.mz = nil; M.pu = nil end elseif not fuer and ck == k0 and ho == hoU then return end; hoU = ho
	local ba = ck > 0 and (M.pu or cl) or nil; if ba and ho > 1.001 then ba = mez2(ba, In.HONDA, min(1, ho - 1)) end
	Ce.oculto(ba, ck * ck * (3 - 2 * ck) * min(1, ho)); if ck <= 0 then cl = nil; M.pu = nil; M.mz = nil end
'''+t.s[j:]
t.c('if u == yo.UserId then Pe.corta() end; return a end','if u == yo.UserId then PE[MO[a.pod] and a.pod or "tridente"].corta() end; return a end')
t.c('q.col = ROJO.col; Mo.prepara()','q.pod = q.pod or "tridente"; q.col = (NOCHE[q.pod] or ROJO).col; if q.u == yo.UserId then M.quiero = nil end; prepara()')
t.c('D.avisa(T("oc_vuelve") ..','D.avisa(TP("oc_vuelve") ..')
t.c('k = abre(); k.q = q; k.a = a; k.yo = yoA; k.L = L;','k = abre(); k.q = q; k.a = a; k.yo = yoA; k.L = L; k.mo = MO[a.pod] or MO.tridente; q.u = q.u; q.pod = a.pod;')
t.c('''if Mo.puedeSemi() then Mo.lanzaSemi(q, { idYo = q.u,''','''local pA = Pl:GetPlayerByUserId(q.u); if k.mo.puedeSemi() and pA and pA.Character then k.mo.lanzaSemi(q, { ch1 = pA.Character, ch2 = p2 and p2.Character or nil, L = L, idYo = q.u,''')
i=t.s.index('function M.remata() local x = k;'); j=t.s.index('function M.nombre(L)')
t.s=t.s[:i]+'''-- los dos quedan donde los dejó la escena: el héroe parado y el rival tirado atrás
local function queda(p, y0) local ok, y = pcall(function() local L = D.Ch.cerca(D.w, p, 12); local z = D.Cu.suelo(L, p + V(0, 2.5, 0), .5, 9); return z and D.Ch.libre(L, V(p.X, z, p.Z), .7, 1, 4.6) and z or nil end); return ok and y and V(p.X, y + .05, p.Z) or nil end
function M.remata()
	local x = k; if not x then return end; k = nil; local tres = x.mo.escena3D; local f = tres and (x.mo.final_ or x.mo.final()); if tres then x.mo.final_ = nil; x.mo.cortaSemi() end; cierra(x); local L = x.L; local s = D.s()
	if f and x.yo and s then local a = queda(f.h); if a then s.p = a; s.yaw = f.yaw; s.v = V(); if D.mira then D.mira(f.yaw, -.16, 13) end end; if L then local b = queda(f.r); if b then L.p = b; L.v = V() end end end
	if L then suelta(L); L.inm = nil; local d = s and V(L.p.X - s.p.X, 0, L.p.Z - s.p.Z) or V(0, 0, -1); d = d.Magnitude > .2 and d.Unit or V(0, 0, -1); for _ = 1, 4 do if (L.hp or 0) <= 0 or L.est == "ko" or L.est == "fuera" then break end; D.Ladrones.golpea(L, { dano = L.sup and max(1, (L.max or 100) * .35) or max(1, (L.max or 100) * 1.55), dir = d, empuje = tres and 3 or 34, alza = not tres and 30 or nil, tipo = tres and "piso" or "vuela", punto = L.p + V(0, 3, 0) }); if L.sup then break end end; if tres and L.est == "vuela" then L.v = V(0, 3, 0); L.gw = 0; L.flota = 0 end end -- queda tirado ahí, sin salir volando
end
'''+t.s[j:]
t.c('''if not Mo.listo() then Mo.prepara(); if not M.espera''','''local Mo = mo(); if not Mo.listo() then prepara(); if not M.espera''')
t.c('''local P = s.p; local y, _, alto = Mo.elige(P, V(L.p.X - P.X, 0, L.p.Z - P.Z)); if alto < 1 then return D.avisa(T("oc_techo"), "candado") end; s = D.s(); if not s or (s.p - P).Magnitude > 9 then P = s and s.p or P end;''','''local P = s.p; local y, _, alto, P2 = Mo.elige(P, V(L.p.X - P.X, 0, L.p.Z - P.Z), { "despertar" }); if alto < 1 then return D.avisa(T("oc_techo"), "candado") end; s = D.s(); if not s or (s.p - P).Magnitude > 9 then P = s and s.p or P else P = P2 or P end;''')
t.c('return D.avisa(T("oc_carga"), "o_rayo") end; if M.faltan() then return end; if not Mo.puedeSemi() then','return D.avisa(TP("oc_carga"), "o_rayo") end; if M.faltan() then return end; local Mo = mo(); if not Mo.puedeSemi() then')
t.c('a.ped = os.clock(); manda("ocus", L)','''a.ped = os.clock(); if not Mo.escena3D then return manda("ocus", L) end
	if M.elig then return end; M.elig = true; task.spawn(function() local ok, er = pcall(function() local v = Mo.sortea(); local P = s.p; local y, n, _, P2 = Mo.elige(P, V(L.p.X - P.X, 0, L.p.Z - P.Z), { Mo.ESC[v] }); warn(string.format("INSTINTO lugar %.2f", n)); a.ped = os.clock(); manda("ocus", L, { v = v, p = P2 or P, y = y }) end); if not ok then warn("INSTINTO pide " .. tostring(er)) end; task.wait(.8); M.elig = nil end)''')
t.c('or hora() < a.ini or not Mo.listo() then return false end; return Pe.paso(cb, s, e, dt, cerca) end','or hora() < a.ini or not mo().listo() then return false end; return pe().paso(cb, s, e, dt, cerca) end')
t.c('M.quiero = k; M.qt = 0; Mo.prepara(); Mo.precargaSonido() end','M.quiero = k; M.qt = 0; prepara(); M.motor.precargaSonido() end')
t.c('if mio() then M.quiero = nil; return end;','if mio() and (mio().pod == M.quiero or not mio().base) then M.quiero = nil; return end;')
t.c('if a and hora() >= a.t0 + CIELO then return ROJO.col end end','if a and hora() >= a.t0 + CIELO[a.pod or "tridente"] then return a.col end end')
t.c('if not c and not k and Mo.listo() and cb and not s.enauto then if Pe.poder(','if not c and not k and mo().listo() and cb and not s.enauto then if pe().poder(')
t.c('return "tridente", clamp(1 - Pe.cool / Pe.PODER.cool, 0, 1), ROJO.col end end','local Pe = pe(); return mp(), clamp(1 - Pe.cool / Pe.PODER.cool, 0, 1), mio().col end end')
t.c('function M.ajenoPoder(p, d) if Mo.listo() and not c and not k then Pe.poderAjeno(p, d) end end','function M.ajenoPoder(p, d, u) local o = podDe(u); if MO[o].listo() and not c and not k then PE[o].poderAjeno(p, d) end end')
t.c('''	a.on = true; if a.base then Pe.cool = 0; if D.Hud.cara then D.Hud.cara("golpe", "o_tridente"); D.Hud.cara("ulti", "corazon") end;''','''	local po = mp(); local Pe = PE[po]; a.on = true; if a.base then Pe.cool = 0; if D.Hud.cara then D.Hud.cara("golpe", ICO[po]); D.Hud.cara("ulti", ICU[po]) end;''')
t.c('''if D.Hud.cara then D.Hud.cara("golpe", "o_tridente"); D.Hud.cara("ulti", "corazon") end; M.dice''','''if D.Hud.cara then D.Hud.cara("golpe", ICO[po]); D.Hud.cara("ulti", ICU[po]) end; M.dice''')
t.c('Pe.corta(); if D.Hud.cara then D.Hud.cara("golpe");','for _, P in PE do P.corta() end; if D.Hud.cara then D.Hud.cara("golpe");')
t.c('	Pe.cool = max(0, Pe.cool - dt); if cb then','	for _, P in PE do P.cool = max(0, P.cool - dt) end; if cb then')
t.c('pcall(Mo.ropa, d)','pcall(mo().ropa, d)')
t.c('	local col = ROJO.col; if H.c ~= col','	local col = NOCHE[mp()].col; if H.c ~= col')
t.c('and T("oc_modo") or act and (co and T("oc_cora")','and TP("oc_modo") or act and (co and TP("oc_cora")')
i=t.s.index('local function canta(u, a, t, h)'); j=t.s.index('function M.paso(dt, s, cam)')
t.s=t.s[:i]+'''-- el zumbido del aura: uno por persona, en vuelta. El propio suena en los dos oídos; el de los demás, desde donde están
local LOOP = {}; local LV = { tridente = { base = .10, des = .16 }, instinto = { base = .13, des = .34 } }
local function zumba(u, pod, v, h, dt)
	local q = LOOP[u]; if q and q.pod ~= pod then q.s:Destroy(); LOOP[u] = nil; q = nil end; if not q then if v <= 0 then return end; local o = Instance.new("Sound"); o.Name = "Aura"; o.SoundId = "rbxassetid://" .. AURA[pod]; o.Looped = true; o.Volume = 0; o.RollOffMaxDistance = 85; o.RollOffMinDistance = 9; o.RollOffMode = Enum.RollOffMode.InverseTapered; o.Parent = u == yo.UserId and D.gui or h; q = { s = o, pod = pod, v = 0 }; LOOP[u] = q end
	q.toco = true; q.v += (v - q.v) * (1 - exp(-4 * dt)); if u ~= yo.UserId and h and q.s.Parent ~= h then q.s.Parent = h end; if not q.s.Parent then LOOP[u] = nil; return end; q.s.Volume = q.v; if q.v > .004 then if not q.s.IsPlaying and q.s.IsLoaded then q.s:Play() end elseif q.s.IsPlaying and v <= 0 then q.s:Pause() end
end
local function callaLoops() for u, q in LOOP do if q.toco then q.toco = nil else q.s:Destroy(); LOOP[u] = nil end end end
local function canta(u, a, t, h) -- la pista entera es una sola: cinemática y canción. La ulti del corazón la frena y después sigue. El Instinto no tiene canción: suena su aura
	local se = a.semi; if se and t >= se.t0 + se.dur then a.pausa = se.antes + se.dur; a.semi = nil; se = nil end; if a.pod == "instinto" then return end; local Mo = MO.tridente; local m = nil; if t >= a.t0 and not (se and t >= se.t0) then m = t - a.t0 - a.pausa end; local dos = u == yo.UserId or a.con == yo.UserId and t < a.ini; local fz = a.va and clamp(1 - (t - a.va) / 1.2, 0, 1) or 1; if a.base then if not a.muda then a.muda = true; Mo.calla(u) end; return nil end; Mo.canta(u, a, m, dos, h, fz); return m end
local function buscaCarga(dt) M.tq = (M.tq or 0) - dt; if M.tq > 0 then return end; M.tq = 2; prepara(); if not M.pre_ then M.pre_ = true; M.motor.precargaSonido() end end
'''+t.s[j:]
t.c('t > a.t0 + CIELO or nil;','t > a.t0 + CIELO[a.pod or "tridente"] or nil;')
t.c('if M.espera then if Mo.listo() then M.pide()','if M.espera then if mo().listo() then M.pide()')
t.c('M.calla = des or c ~= nil or k ~= nil or nil;','M.calla = des and a.pod ~= "instinto" or c ~= nil or k ~= nil or nil;')
t.c('if Mo.listo() and not M.arme then M.arme = true; Pe.armar(D, Mo); Pe.empieza() end','M.arme = M.arme or {}; for n, m in MO do if not M.arme[n] and m.listo() then M.arme[n] = true; PE[n].armar(D, m); PE[n].empieza() end end')
t.c('if not c.dio and tt >= Mo.PEGA then','if not c.dio and tt >= c.mo.PEGA then')
t.c('if c and (c.f or 0) >= 1152 and','if c and c.mo == MO.tridente and (c.f or 0) >= 1152 and')
t.c('not Mo.vaSemi() then warn("PODER corazón: la pantalla no abrió"); M.remata() else Mo.pasoSemi(dt) end end','not k.mo.vaSemi() then warn("PODER corazón: la pantalla no abrió"); M.remata() else k.mo.pasoSemi(dt) end end')
i=t.s.index('	local yoT, yoG; if Mo.listo() then'); j=t.s.index('	if not en then s.arma = nil; M.red = nil;')
b=t.s[i:j]
def r(a,c,n=1):
    global b
    assert b.count(a)==n,(b.count(a),a[:100]); b=b.replace(a,c)
r('	local yoT, yoG; if Mo.listo() then\n		for u, q in ACT do\n','	local yoT, yoG; local Tr, In = MO.tridente, MO.instinto; if c or k then In.dejaDeMirar() end; In.abre()\n		for u, q in ACT do local pod = MO[q.pod] and q.pod or "tridente"; local Mo, Pe = MO[pod], PE[pod]\n')
r('saca(u, q.id); Mo.calla(u); continue end; canta(u, q, t, h); if not h then continue end; local pro = u == yo.UserId;','saca(u, q.id); Tr.calla(u); continue end; canta(u, q, t, h); if not h then continue end; local pro = u == yo.UserId; local lej = (h.Position - cam.CFrame.Position).Magnitude; if pro or lej < 90 then local vz = LV[pod]; local ti = pro and (c or k or D.X.JuegoRuleta and D.X.JuegoRuleta.tapa and D.X.JuegoRuleta.tapa()) and 0 or t - q.t0 < (pro and q.ini - q.t0 or Mo.PEGA) and 0 or 1; zumba(u, pod, (q.base and vz.base or vz.des) * ti * (pro and 1 or 1.5), h, dt) end; if not Mo.listo() then continue end;')
r('ver < (pro and B.cine or Mo.PEGA)','ver < (pro and q.ini - q.t0 or Mo.PEGA)')
r('''			if pro then
''','''			if pod == "instinto" then
				if k and (k.yo and pro or k.a == q) or In.miron() == u then continue end
				if pro then yoG = CF(P) * CFrame.Angles(0, s.yaw, 0); s.arma = nil; local g = Pe.g; M.red = { rel = CF(), n = g.raf and g.fn or g.n or 0, f = g.raf and g.f or g.n and g.t or 0, v = false }
				else local o = D.otros and D.otros[p]; if o and o.po and o.po.n > 0 then Pe.ajeno(o, o.po.n, o.po.f, CF(P) * CFrame.Angles(0, select(2, h.CFrame:ToOrientation()), 0)) end end
				In.aura(u, P, nil, nil, q.fz, dt, pro, ver, q.base)
			elseif pro then
''')
r('if not ACT[u] then Mo.calla(u) end else canta(u, q, t, h); Mo.aura(u, h.Position - V(0, 3, 0), nil, nil, w, dt, u == yo.UserId, t - q.t0) end end','if not ACT[u] then Tr.calla(u) end else canta(u, q, t, h); local Mo = MO[q.pod] or Tr; if Mo.listo() then Mo.aura(u, h.Position - V(0, 3, 0), nil, nil, w, dt, u == yo.UserId, t - q.t0) end end end')
r('		Mo.barre(); if not c and not k then Pe.dibuja(Mo.r, cam, yoG, yoT or nil, dt) end\n','''		callaLoops(); if Tr.listo() then Tr.barre() end; In.barre(); local mi = mp()
		if not c and not k then if Tr.listo() then PE.tridente.dibuja(Tr.r, cam, mi == "tridente" and yoG or nil, yoT or nil, dt) end; if In.listo() then PE.instinto.dibuja(nil, cam, mi == "instinto" and yoG or nil, nil, dt) end end; In.cierra()
''')
q=b.index('	else for u, q in ACT do local h, p = raizDe(u);'); b=b[:q]
t.s=t.s[:i]+b+t.s[j:]
t.c('Es = De.Es or D.Estilos; Mo.armar(d, B); arma() end','Es = De.Es or D.Estilos; for _, m in MO do m.armar(d, B) end; arma() end')
r=re.findall(r'[^.\w](Mo|Pe)\.\w+',t.s); print('quedan',len(r)); 
t.g()
# ───────────────────────── servidor
t=T('ServerScriptService__Oculto.luau')
t.c('local PODERES = { tridente = true }','local PODERES = { tridente = true, instinto = true }\nlocal CINE = { tridente = B.cine, instinto = B.cineI }; local PEGA = { tridente = B.pega, instinto = B.pegaI } -- cada despertar dura lo suyo\nlocal ULTI = { a = B.ultiA, b = B.ultiB } -- las dos ultis del Instinto')
t.c('num += 1; local t0 = W:GetServerTimeNow() + .3; local a = { id = num, b = "errantes", t0 = t0, ini = t0 + B.cine, fin = t0 + B.cine + B.dura, pausa = 0,','num += 1; local pod = d.base or "tridente"; local cine = CINE[pod]; local t0 = W:GetServerTimeNow() + .3; local a = { id = num, b = "errantes", pod = pod, t0 = t0, ini = t0 + cine, fin = t0 + cine + B.dura, pausa = 0,')
t.c('task.delay(.3 + B.pega, function()','task.delay(.3 + PEGA[pod], function()')
t.c('''	local t0 = t + .25; local z = { t = "ocus", u = p.UserId, id = a.id, t0 = t0, dur = B.semi,''','''	local dur, v, lug = B.semi, nil, nil; if a.pod == "instinto" then v = ULTI[q.v] and q.v or "a"; dur = ULTI[v]; local pos, y = U.vec(q.p), U.num(q.y, -100, 100); local h = U.raiz(p); if not h or not pos or not y or (pos - h).Magnitude > 60 then return "lejos" end; lug = { pos.X, pos.Y, pos.Z, y } end -- la escena pasa ahí mismo: el que la tira dice en qué rumbo entra
	local t0 = t + .25; local z = { t = "ocus", u = p.UserId, id = a.id, t0 = t0, dur = dur, v = v, o = lug,''')
i=t.s.index('	local dur, v, lug'); s2=t.s[i:]; k=s2.index('function M.armar'); s3=s2[:k]; n=s3.count('B.semi'); s3=s3.replace('B.semi','dur').replace('local dur, v, lug = dur,','local dur, v, lug = B.semi,'); print('dur',n); t.s=t.s[:i]+s3+s2[k:]
t.c('d.base = q.k; p:SetAttribute("poder", q.k); pone(p) end','if d.act and d.act.base and d.act.pod ~= q.k then local v = d.act; d.act = nil; todos({ t = "ocuf", u = p.UserId, id = v.id, por = "cambia" }) end; d.base = q.k; p:SetAttribute("poder", q.k); pone(p) end')
t.g()
t=T('ReplicatedStorage__Movimiento__JuegoBalance.luau'); i=t.s.index('B.OCULTO = {'); t.s=t.s[:i]+'B.OCULTO = { cineI = 55, pegaI = 2.93, ultiA = 37.6, ultiB = 27.6, -- INSTINTO: el despertar, cuándo estalla y las dos ultis (segundos)\n'+t.s[i+len('B.OCULTO = {'):]; t.g()
t=T('ReplicatedStorage__Movimiento__JuegoRed.luau'); t.c('Oc.ajenoPoder(q.p, q.d) end; return end;','Oc.ajenoPoder(q.p, q.d, q.a) end; return end;'); t.g()
t=T('ReplicatedStorage__Movimiento__JuegoCielo.luau','o10/base/')
t.c('To.Contrast = q.con; To.TintColor = q.tin end end','To.Contrast = q.con; To.TintColor = q.tin; M.br0 = M.br0 or To.Brightness; local c = M.capa; if c then local z = c.TintColor; To.Saturation = math.max(-1, q.sat + c.Saturation); To.Contrast = math.min(2, q.con + c.Contrast); To.TintColor = Color3.new(q.tin.R * z.R, q.tin.G * z.G, q.tin.B * z.B) end; To.Brightness = M.br0 + (c and c.Brightness or 0) end end -- capa: el color que pide una escena, sumado al del cielo')
t.g()
# ───────────────────────── ruleta
t=T('ReplicatedStorage__Movimiento__JuegoRuleta.luau','o10/nuevo/')
t.c('col = C3(255, 52, 70) }, {}, {}, {}, {}, {}, {}, {} }','col = C3(255, 52, 70), fon = C3(92, 18, 42) }, {}, {}, { k = "instinto", ico = "o_instinto", col = C3(116, 158, 255), fon = C3(24, 38, 112) }, {}, {}, {}, {} }')
t.c('rl_d = { "Golpes con lanza','rl_instinto = { "INSTINTO", "INSTINCT", "INSTINTO" }, rl_d_instinto = { "Combos de puños y patadas  ·  Paso de luz  ·  Dos ultis", "Punch and kick combos  ·  Light step  ·  Two ultimates", "Combos de socos e chutes  ·  Passo de luz  ·  Duas ultis" }, rl_d_tridente = { "Golpes con lanza')
t.c('D.Tx("rl_d")','D.Tx("rl_d_" .. e.k)')
t.c('BackgroundColor3 = q.k and C3(92, 18, 42) or','BackgroundColor3 = q.k and q.fon or')
print('rojos de la ruleta:',[t.s[m.start()-60:m.start()+40] for m in re.finditer(r'C3\(255, ?(1|5|6|9)\d+,',t.s)])
t.g()
t=T('ReplicatedStorage__Movimiento__JuegoRuleta.luau','o11/juego/')
t.c('ColorSequence.new(C3(255, 240, 238), C3(255, 96, 108))','ColorSequence.new(BL, SELLOS[e.el].col:Lerp(BL, .22))'); t.c('ColorSequence.new(C3(255, 120, 130))','ColorSequence.new(SELLOS[e.el].col:Lerp(BL, .35))'); t.g()
t=T('ReplicatedStorage__Movimiento__Iconos.luau','o10/base/'); ID=open('o11/icono.txt').read().strip()
t.c('local SUE = { o_tridente = "po:icono" }','local SUE = { o_tridente = "po:icono", o_instinto = "rbxassetid://%s" }'%ID)
t.c('if z then esp[o] = nil; local rm =','if z then esp[o] = nil; if z:sub(1, 3) == "rbx" then o.ImageContent = Content.fromUri(z); o.ImageRectOffset = V2(0, 0); o.ImageRectSize = V2(0, 0); return end; local rm ='); t.g()
# el borde negro del juego no tapa el borde de luz del Instinto
t=T('StarterPlayer__StarterPlayerScripts__Cliente.client.luau')
t.c('h.OutlineTransparency = 0','h.OutlineTransparency = X.JuegoOculto and X.JuegoOculto.luz and 1 or 0',2); t.g()
t=T('ReplicatedStorage__Movimiento__JuegoOculto.luau','o11/juego/')
t.c('		callaLoops(); if Tr.listo()','		local lu = a ~= nil and a.pod == "instinto" and In.listo() or nil; if lu ~= M.luz and D.Vfx.hl then M.luz = lu; D.Vfx.hl.OutlineTransparency = lu and 1 or 0 end\n		callaLoops(); if Tr.listo()'); t.g()

# el rival que recibe un golpe del Instinto se enciende en azul, no en rojo
t=T('ReplicatedStorage__Movimiento__Ladrones.luau','o10/base/')
t.c('x.L = L; x.t = 0; x.T = T; x.h.Adornee','x.inst = nil; x.L = L; x.t = 0; x.T = T; x.h.Adornee')
t.c('local hc = an and an.col or C3(255, 24, 44);','local hc = x.inst and C3(96, 152, 255) or an and an.col or C3(255, 24, 44);')
t.c('or an and hc:Lerp(C3(255, 255, 255), .45) or C3(120, 0, 24);','or (an or x.inst) and hc:Lerp(C3(255, 255, 255), .45) or C3(120, 0, 24);'); t.g()

# cámara al hombro: con los poderes va más lejos y más abierta, para ver a los dos y el golpe entero
t=T('StarterPlayer__StarterPlayerScripts__Cliente.client.luau','o11/juego/')
t.c('local p = c0 + V(0, hf and .9 or 1.25, 0) - hd * (hf and 3.5 or 4.5) + r * (hf and 1.9 or 2.25);','local lj = 1; local p = c0 + V(0, (hf and .9 or 1.25) + 1.3 * lj, 0) - hd * ((hf and 3.5 or 4.5) + 4.6 * lj) + r * ((hf and 1.9 or 2.25) + 6.2 * lj);'); t.g()

# ───────────────────────── el tridente también golpea con capas (mismo motor, dibujos propios de brasa: PoderOculto/Golpe)
t=T('ReplicatedStorage__Movimiento__PoderOculto__Pelea.luau','o10/base/')
t.c('local cortes,chispas,golpes={},{},{}\n','''local cortes,chispas,golpes={},{},{}
local Go=script.Parent:WaitForChild("Golpe") local Im,Fx=require(Go:WaitForChild("Impacto")),require(Go:WaitForChild("Fx"))
local tajos,impactos={},{} -- lo pintado a mano, cada capa con su reloj (Golpe/Impacto)
local function impacto(q) impactos[#impactos+1]=q if #impactos>9 then table.remove(impactos,1) end end
''')
t.c('    local G0=G-V(0,y0,0)\n    if h.r then','''    local G0=G-V(0,y0,0)
    local fz=if h.dano>=14 then 1.4 elseif h.dano>=9 then 1.1 else .85
    if #tajos>5 then table.remove(tajos,1) end
    if h.r and h.q:sub(1,3)~="pie" then -- el tridente deja tres filos por donde pasó
        local e1=h.e.Unit local e2=h.n:Cross(e1).Unit local a,b=cos(.42),sin(.42)
        local x_,y_=e1*a-e2*b,e1*b+e2*a
        tajos[#tajos+1]={t=.05,cf=G*CFrame.fromMatrix(h.c,x_,-y_,x_:Cross(-y_)),r=h.r*.96,fz=fz} return
    elseif not h.r then tajos[#tajos+1]={t=0,a=G*(h.p+V(0,0,6)),b=G*(h.p-V(0,0,1)),fz=fz*1.4} end
    if h.r then''')
t.c('    chispas[#chispas+1]={p=b-V(0,y0,0),d=0,s=if fuerte then 1.5 elseif h.dano>=9 then 1.05 else .8,v=lado,z=reloj*31%97,y0=y0}\n    if #chispas>8 then table.remove(chispas,1) end\n    if h.re=="aplasta" then agrieta(V(b.X,y0,b.Z),1.7,90) elseif fuerte then agrieta(V(b.X,y0,b.Z),.7,0) end','''    local ys=h.dano>=9 and b.Y-y0<6 and sueloDe(V(b.X,y0,b.Z)) or nil
    impacto({t=0,p=b,d=lado,fz=if h.re=="aplasta" then 1.7 elseif fuerte then 1.5 elseif h.dano>=9 then 1.1 else .85,z=floor(reloj*31)%97,piso=ys})
    if h.re=="aplasta" then agrieta(V(b.X,y0,b.Z),1.7,90) end''')
t.c('    chispas[#chispas+1]={p=V(b.X,.5,b.Z),d=0,s=1.35,v=Y,z=q.i*13.7,y0=b.Y} if #chispas>8 then table.remove(chispas,1) end\n','    impacto({t=0,p=b+Y*.8,d=(Y*1.2+q.dir*.35).Unit,fz=if q.i%2==1 then 1.32 else 1.05,z=q.i*7,piso=b.Y})\n')
t.c('        F.choque(x,gg,c,q[1]+q.d,q,U)\n        q.d+=df\n    end\n','''        F.choque(x,gg,c,q[1]+q.d,q,U)
        q.d+=df
    end
    local ca=cam.CFrame
    Fx.ini()
    for i=#tajos,1,-1 do local q=tajos[i] if q.t>(if q.cf then .42 else .2) then table.remove(tajos,i) else if q.cf then Im.tajo(q.cf,q.r,q.t,ca,q.fz) else Im.recto(q.a,q.b,q.t,ca,q.fz) end q.t+=df/60 end end
    for i=#impactos,1,-1 do local q=impactos[i] if q.t>Im.DURA then table.remove(impactos,i) else Im.golpe(q,q.t,ca) q.t+=df/60 end end
    Fx.fin()
''')
t.c('local hay=#cortes+#chispas+#golpes+#lluvia>0','local hay=#cortes+#chispas+#golpes+#lluvia+#tajos+#impactos>0')
t.c('function M.paso(c,s,e,dt,cerca)\n','function M.paso(c,s,e,dt,cerca)\n    if not x or not C then return nil end -- el motor recién llegó y todavía no lo armaron\n')
t.c('function M.limpia() table.clear(cortes)','function M.limpia() table.clear(tajos) table.clear(impactos) if Fx.raiz then Fx.ini() Fx.fin() end table.clear(cortes)')
t.c('    M.L=D.Ladrones M.blanco=D.X.Combos.blanco\n','''    M.L=D.Ladrones M.blanco=D.X.Combos.blanco
    if not Fx.raiz then
        Fx.iniciar(nil)
        task.spawn(function() -- los dibujos del golpe listos antes del primer golpe
            local L={} for n in require(Go.Ids) do local i=Instance.new("ImageLabel") i.Image=Fx.id(n) L[#L+1]=i end
            pcall(function() game:GetService("ContentProvider"):PreloadAsync(L) end) for _,i in L do i:Destroy() end
        end)
    end
''')
t.g()
