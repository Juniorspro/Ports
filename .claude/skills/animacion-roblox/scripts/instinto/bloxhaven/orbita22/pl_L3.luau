local CAMY, CAMP, CAMD = .9, -.10, 13; local LISTA, LUG, POD, MODU = {{"base",g=9,c={2.6,-.12,20}},{"espera",50,g=9,c={2.6,-.12,20}},{"espera",50,g=10,c={2.6,-.12,20}},{"espera",50,g=10,c={2.6,-.12,20}},{"espera",50,g=9,c={2.6,-.12,20}},{"modo",50,g=9,c={2.6,-.12,20}},{"espera",50,g=10,c={2.6,-.12,20}},{"espera",20,g=10,c={2.6,-.12,20}}}, Vector3.new(690 * 3, 6, -1040 * 3), "instinto", "Instinto"
local R = game:GetService("ReplicatedStorage").Movimiento; local Ci = require(game.ReplicatedStorage.Ciudad.Ciudad); local V = Vector3.new; local A = { pasos = 2, dt = 1 / 30, idioma = 1, k = 1, mallas = true } task.spawn(function() require(R:WaitForChild("Auras")).fijo = 2 end)
local X = function(n) return require(R:WaitForChild(n)) end; local Pr, Lad, Oc; local yo = game.Players.LocalPlayer; local LU = LUG or V(742 * 3, 6, -160 * 3)
local fase, t0, r0, foto, ip, L = "carga", os.clock(), 0, 0, 1, nil; local T = workspace:GetServerTimeNow() + 1; local falso = false
local function saca(q) foto += 1; warn("UI FOTO " .. foto .. " " .. q); A.dt = 0; r0 = os.clock() end
local function junto(s, d) A.nace(L, s.p + V(-math.sin(s.yaw), 0, -math.cos(s.yaw)) * (d or 8)); L.vmanso = true; L.max = 9e5; L.hp = 9e5 end
function A.nace(L, p) L.lug = 1; L.p = p; L.y0 = p.Y; L.casa = p; L.yaw0 = 0; L.yaw = 0; L.v = V(); L.hp = L.max; L.ult = 99; L.gR = CFrame.identity; L.gw = 0; L.visto = true; L.nac = os.clock() - 1; L.pose = nil; L.viejo = nil; L.ct = 0; Lad.pasa(L, "guardia", "l_guardia"); for _, o in L.piezas do o.LocalTransparencyModifier = 0 end end
task.spawn(function() while true do task.wait(20); warn("PO late " .. fase .. " " .. ip .. " fz " .. tostring(Oc and Oc.fz) .. " falla " .. tostring(Oc and Oc.MO[POD].falla) .. " falta " .. tostring(Ci.falta())) end end)
function A.f(_, e, s, ir)
	local r = os.clock(); for _, g in yo.PlayerGui:GetChildren() do if g:IsA("ScreenGui") and (g.DisplayOrder >= 900 and g.Name ~= "x" or string.find(g.Name, "Portada") or g.Name == "Carga") and not A.lib then g:Destroy() end end
	if A.dt == 0 then if r - r0 < (A.q3 or 3.5) then return end; A.dt = 1 / 30 end
	Pr = Pr or X("JuegoProg"); Lad = Lad or X("Ladrones"); if not Pr.d or #Lad.T < 4 then return end; Pr.d.clima = "sol"; Pr.vida = Pr.vmax()
	if fase == "carga" then
		if not A.ya then A.ya = true; t0 = r; X("JuegoRobos").solo = true; Oc = X("JuegoOculto"); for _, x in Lad.T do Lad.esconde(x); x.espera = 1e9 end; ir({ "x", LU }); A.Ti = X("JuegoTienda") end; A.k0 = (A.k0 or 0) + 1; if A.k0 == 40 then A.Ti.manda("perc", { id = POD }) end; if A.k0 == 90 then A.Ti.pone(1) end; Ci.prisa = true
		local a = Oc.ACT[yo.UserId]; local m = Oc.MO[POD]; if m.listo() and not A.ml then A.ml = true; warn(string.format("PO motor %s en %.0f s", POD, r - t0)) end
		if r - t0 > 14 and (Ci.falta() < 4 or r - t0 > 60) and m.listo() and a and a.base then Ci.prisa = false; A.lib = true; fase = "va"; L = Lad.T[1]; warn(string.format("PO listo base %s pod %s col %s", tostring(a.base), tostring(a.pod), tostring(a.col))) end; return
	end
	local q = LISTA[ip]; if not q then if not A.fin then A.fin = true; warn("PO fin") end; return end
	A.u = (A.u or 0) + 1; local a = Oc.ACT[yo.UserId]; local u = A.u; local function sigue(n) saca(n or q[1]); ip += 1; A.u = 0; A.ini = nil end
	if q.g then X("JuegoHaz").fija = q.g end if q.jk then local Ca = require(R[MODU].Caballo) local E = Ca.E if not A.gl then A.gl = Ca.globo Ca.globo = function(ch, i, t, d) return A.gl(ch, i, t, 30) end end E.jk = u >= q.jk[1] and u <= q.jk[2] or nil end
	if u % 25 == 0 then local Li, H, Ce = game.Lighting, X("JuegoHaz"), X("JuegoCielo") warn(("PO luz %s fija %s k %.2f linda %s br %.2f amb %.2f %.2f %.2f out %.2f %.2f %.2f bloom %s"):format(tostring(ip), tostring(H.fija), H.k, tostring(Ce.linda), Li.Brightness, Li.Ambient.R, Li.Ambient.G, Li.Ambient.B, Li.OutdoorAmbient.R, Li.OutdoorAmbient.G, Li.OutdoorAmbient.B, tostring(Li:FindFirstChild("BrilloLindo") and Li.BrilloLindo.Intensity))) end
	if q[1] == "base" then if u == 1 then junto(s) end; if u > 40 then sigue() end; return end
	if q[1] == "golpe" then if u == 1 then if not q.sigue then junto(s, q.d) end end; local g = Oc.PE[POD].g; e[q[2] > 3 and "patadaD" or "golpeD"] = u % 6 == 1; if g.n == q[2] and g.t >= q[3] or u > 700 then warn(string.format("PO golpe %s t %s quita %.0f v %.0f obj %s est %s d %.1f ocu %s/%s cerca %d jug %s", tostring(g.n), tostring(g.t), 9e5 - L.hp, s.v.Magnitude, tostring(g.obj ~= nil), L.est, (L.p - s.p).Magnitude, tostring(L.oculto), tostring(L.ocultaSede), #Lad.cerca(s.p, 50), tostring(L.jug))); sigue("g" .. q[2] .. "_" .. q[3]) end; return end
	if q[1] == "poder" then if u == 1 and not q.sigue then junto(s, 16); Oc.PE[POD].cool = 0 end; e.poderD = u % 6 == 1 and not q.sigue; local g = Oc.PE[POD].g; if g.raf and g.raf.t >= q[2] or u > 200 then warn(string.format("PO poder t %s quita %.0f cerca %d est %s cool %s", tostring(g.raf and g.raf.t), 9e5 - L.hp, #Lad.cerca(s.p, 50), L.est, tostring(Oc.PE[POD].cool))); sigue("p" .. q[2]) end; return end
	if q[1] == "modo" then if a then a.base = nil end; if u > (q[2] or 25) then sigue("modo") end; return end
	if q[1] == "y" then local Ca = require(R[MODU].Caballo); local E = Ca.E
		if u == 1 then if q.sil then s.silba = true end; if q.junto then junto(s, q.junto) end; if q.d then Ca.habla() end end
		if q.mov then local w = q.yaw or 0; e.mov = V(-math.sin(w), 0, -math.cos(w)) * q.mov end; if q.salta then e.saltaD = u >= q.salta and u < q.salta + 3 end; if q.golpe then e.golpeD = u % 9 == 1 end
		local ya; if q.st then ya = E.st == q.st and E.t >= (q.et or 0) else ya = u > (q.n or 10) end
		if ya or u > 260 then warn(string.format("PO y %s est %s t %.2f v %.1f yo %.1f %.1f %.1f yegua %s fvel %s silba %s", tostring(E.st), s.est, E.t, s.v.Magnitude, s.p.X, s.p.Y, s.p.Z, tostring(E.p), tostring(s.fvel), tostring(s.silba))); sigue("y") end; return end
	if q[1] == "deja" then if u > q[2] then sigue(q[3]) end; return end
	if q[1] == "corre" then if a then a.base = nil end; e.mov = V(0, 0, -1); e.auto = true; if u > 50 then sigue() end; return end
	if q[1] == "espera" then if u > q[2] then warn(string.format("PO L est %s hp %.0f a %.1f  s %.1f %.1f %.1f est %s", L.est, L.hp, (L.p - s.p).Magnitude, s.p.X, s.p.Y, s.p.Z, s.est)); sigue() end; return end
	if q[1] == "mira" then local In = Oc.MO[POD]
		if u == 1 then if not falso then falso = true; T = workspace:GetServerTimeNow(); for _, m in Oc.MO do m.reloj = function() return T end end end; if A.mir ~= q[2] then A.mir = q[2]; A.nace(L, s.p + V(8, 0, 0)); A.T0 = T; A.o = A.o or { s.p.X - 6, s.p.Y, s.p.Z - 26, 1.1 }; In.mira({ u = 1, t0 = T, o = A.o, npc = {} }, q[2], { ch1 = yo.Character, L = L }) end end
		T = A.T0 + q[3]; if u > 10 then warn(string.format("PO mira %s %.1f va %s cine %s", q[2], q[3], tostring(In.miron()), tostring(In.enCine()))); sigue("mira") end; return end
	if q[1] == "apaga" then if u == 1 then local F = require(R[MODU].Fx); if A.vie then F[A.vie[1]] = A.vie[2]; A.vie = nil end; if q[2] and F[q[2]] then A.vie = { q[2], F[q[2]] }; F[q[2]] = function() return setmetatable({}, { __newindex = function() end }) end end; warn("PO apaga " .. tostring(q[2])) end; if u > 6 then sigue("sin_" .. tostring(q[2])) end; return end
	-- escenas: { "despertar"|"a"|"b", segundo }
	local In = Oc.MO[POD]
	if A.esc ~= q[1] then
		if not A.pid then A.pid = true; if not falso then falso = true; T = workspace:GetServerTimeNow(); for _, m in Oc.MO do m.reloj = function() return T end end end
			A.nace(L, s.p + V(-math.sin(s.yaw), 0, -math.cos(s.yaw)) * 9); L.vmanso = true; L.max = 120; L.hp = 120; local P = s.p; local d = L.p - P
			task.spawn(function() local q0 = os.clock(); local ok, y, n, al, P2 = pcall(In.elige, P, d, { q[1] == "despertar" and "despertar" or "ulti" }); warn(string.format("PO elige %s %s %.2f s corrido %s", q[1], tostring(n or y), os.clock() - q0, tostring(P2 and (P2 - P)))); A.y = y; A.P = P2 or P; A.esta = true end) end
		if not A.esta then return end; A.esta = nil; A.pid = nil; A.esc = q[1]; Oc.blanco_ = L; local o = { A.P.X, A.P.Y, A.P.Z, A.y }
		if q[1] == "despertar" then Oc.llega({ u = yo.UserId, id = 900, pod = POD, b = "errantes", t0 = T, ini = T + 41.8, fin = T + 205, pausa = 0, o = o, npc = {} })
		else local z = a and not a.base and a or a; Oc.corazon({ u = yo.UserId, id = z.id, t0 = T, dur = In.DUR[q[1]], v = q[1], o = o, npc = {}, antes = 0, fin = T + 200 }) end
		A.T0 = T; warn("PO escena " .. q[1] .. " " .. tostring(In.enCine() ~= nil)); return
	end
	if q.hasta and q[2] < q.hasta then q[2] = math.min(q.hasta, q[2] + (q.paso or .07)); T = A.T0 + q[2]; if math.floor(q[2] / 5) ~= A.q5 then A.q5 = math.floor(q[2] / 5); warn("PO va por " .. q[2]) end; A.u = 1; return end
	T = A.T0 + q[2]; if u > (q.n or 10) then local v = In.enCine(); warn(string.format("PO %s %.1f va %s noche %s cam %s", q[1], q[2], tostring(v ~= nil), tostring(In.S and In.S.noche), v and v.c and tostring((v.c.Position - s.p).Magnitude) or "-")); sigue(q[1] .. q[2]); if LISTA[ip] and LISTA[ip][1] ~= q[1] and LISTA[ip][1] ~= "apaga" then A.esc = nil end end
end
function A.cam(_, s, cy, cp, cd) local q = LISTA[ip] or LISTA[#LISTA] local c = q.c or { CAMY, CAMP, CAMD } return c[1], c[2], c[3] end
return A
