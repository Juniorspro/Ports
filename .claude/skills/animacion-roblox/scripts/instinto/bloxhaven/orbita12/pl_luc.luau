-- en la ciudad: sin personaje (HUD y golpes), después uno común, después los ocultos; cuenta golpes por toque
local R = game:GetService("ReplicatedStorage").Movimiento; local Ci = require(game.ReplicatedStorage.Ciudad.Ciudad); local V = Vector3.new; local A = { pasos = 2, dt = 1 / 30, idioma = 1, k = 1, mallas = true }
local X = function(n) return require(R:WaitForChild(n)) end; local Pr, Lad, Oc, Ti; local yo = game.Players.LocalPlayer; local LU = V(690 * 3, 6, -1040 * 3); local r0, foto, L = 0, 0, nil; local est = "carga"; local u = 0; local ip = 1; local t00 = os.clock()
local function saca(q) foto += 1; warn("UI FOTO " .. foto .. " " .. q); A.dt = 0; r0 = os.clock() end
local function nace(s, d) L.lug = 1; L.p = s.p + V(-math.sin(s.yaw), 0, -math.cos(s.yaw)) * (d or 6); L.y0 = L.p.Y; L.casa = L.p; L.yaw0 = 0; L.yaw = 0; L.v = V(); L.max = 9e5; L.hp = 9e5; L.vmanso = true; L.ult = 99; L.gR = CFrame.identity; L.gw = 0; L.visto = true; L.nac = os.clock() - 1; L.pose = nil; L.viejo = nil; L.ct = 0; Lad.pasa(L, "guardia", "l_guardia"); for _, o in L.piezas do o.LocalTransparencyModifier = 0 end end
local PAS = PASOS
function A.f(_, e, s, ir)
	local r = os.clock(); for _, g in yo.PlayerGui:GetChildren() do if g:IsA("ScreenGui") and (g.DisplayOrder >= 900 and g.Name ~= "x" or string.find(g.Name, "Portada") or g.Name == "Carga") and not A.lib then g:Destroy() end end
	if A.dt == 0 then if r - r0 < 7 then return end; A.dt = 1 / 30 end
	Pr = Pr or X("JuegoProg"); Lad = Lad or X("Ladrones"); if not Pr.d or #Lad.T < 4 then return end; Pr.d.clima = "sol"; Pr.vida = Pr.vmax()
	if est == "carga" then if not A.ya then A.ya = true; t00 = r; X("JuegoRobos").solo = true; Oc = X("JuegoOculto"); Ti = X("JuegoTienda"); for _, x in Lad.T do Lad.esconde(x); x.espera = 1e9 end; ir({ "x", LU }) end; Ci.prisa = true; if r - t00 > 12 and (Ci.falta() < 4 or r - t00 > 55) and Ti.listoya then Ci.prisa = false; A.lib = true; est = "va"; L = Lad.T[1]; warn("PO listo usa " .. tostring(Ti.usa) .. " per " .. tostring(Pr.per) .. " tier " .. tostring(Pr.tier) .. " poder '" .. tostring(yo:GetAttribute("poder")) .. "' todo " .. tostring(Ti.todo)) end; return end
	local q = PAS[ip]; if not q then if not A.fin then A.fin = true; warn("PO fin") end; return end; u += 1; local function sig(n) if n then saca(n) end; ip += 1; u = 0 end
	local PE = Oc.PE[yo:GetAttribute("poder") or ""]
	if q[1] == "nace" then nace(s, q[2]); return sig() end
	if q[1] == "esp" then if u > q[2] then sig(q[3]) end; return end
	if q[1] == "pon" then if u == 1 then Ti.pone(q[2]) end; if u > 45 then local a = Oc.ACT[yo.UserId]; warn("PO puesto " .. tostring(Ti.usa) .. " est " .. tostring(Pr.d.est) .. " pod " .. tostring(Pr.d.pod) .. " tier " .. tostring(Pr.tier) .. " oculto " .. tostring(yo:GetAttribute("poder")) .. " base " .. tostring(a and a.base) .. " listo " .. tostring(Oc.MO[q[2]] and Oc.MO[q[2]].listo())); sig(q[3]) end; return end
	if q[1] == "listo" then local m = Oc.MO[yo:GetAttribute("poder")]; if m and m.listo() or u > 600 then sig() end; return end
	if q[1] == "toca" then -- n toques separados por q[3] cuadros; cuenta impactos del poder o del combo común
		local n, cada = q[2], q[3]; local w = (u - 1) % cada; local i = (u - 1) // cada + 1; if u == 1 then A.log = {}; A.h0 = L.hp; A.gol = 0 end; if L.hp < A.h0 - .001 then A.gol += 1; A.log[#A.log + 1] = tostring(u); A.h0 = L.hp end; e[q.tecla or "golpeD"] = i <= n and w == 0
		if i <= n and w == cada - 1 or i > n and w == 0 and i <= n + 1 then local g = PE and PE.g; warn(string.format("PO toque %d: golpes %d combo %s h %s ruta %s", math.min(i, n), A.gol, tostring(g and g.n), tostring(g and g.h), tostring(D_ and D_.ruta))) end
		local cb = Ti.d.cb(); if q.det and cb and (u % 3 == 0) then A.det = (A.det or "") .. string.format(" %d:%s/%.2f/%s/%s/%.1f", u, cb.g and tostring(cb.g.clip) or "-", cb.g and cb.g.t or 0, tostring(cb.g and cb.g.h), cb.g and tostring(cb.g.d_.h[1]) or "-", (L.p - s.p).Magnitude) end; if q.foto and i == n and w == q.foto then saca("toque" .. n) end
		if u > n * cada + (q.cola or 50) then if A.det then warn("PO det" .. A.det); A.det = nil end; warn("PO total " .. n .. " toques: " .. A.gol .. " golpes en cuadros " .. table.concat(A.log, " ")); sig(q[4]) end; return end
	if q[1] == "tienda" then if u == 1 then Ti.abre(true) end; if u > 40 then sig("tienda") end; return end
	if q[1] == "menu" then if u == 1 then warn("UI abre " .. tostring(q[2])); Ti.abre(true, q[2]) end; if u > (q[3] or 40) then sig(q[4]) end; return end
	if q[1] == "da" then if u == 1 then Ti.manda("perc", { id = q[2] }) end; if u > 25 then sig() end; return end
	if q[1] == "tira" then if u == 1 then warn("PO tira rol " .. tostring(Ti.rol)); Ti.tira(); Ti.tira() end; if u > q[2] then warn("PO despues rol " .. tostring(Ti.rol) .. " bol1 " .. tostring(Ti.bol[1])); sig(q[3]) end; return end
	if q[1] == "f" then q[2](Ti, s, Oc); return sig(q[3]) end
	if q[1] == "des" then local De = X("JuegoDespertar"); if u == 1 then Ti.despierta(q[2]) end; if u > 90 and not De.quien() and not A.d1 then A.d1 = true; warn("PO no despertó") end; local E = De.quien(); if E then A.d1 = true; local t = q[3][q.i or 1]; if t and E.t >= t then q.i = (q.i or 1) + 1; saca("des " .. t) end end; if A.d1 and not E then A.d1 = nil; warn("PO despierto per " .. tostring(Pr.per)); sig() end; return end
	if q[1] == "deso" then if u == 1 then Ti.despierta(q[2]) end; if Oc.cine() then A.d2 = (A.d2 or 0) + 1; if A.d2 == q[3] then saca("oculto cine") ; warn("PO oculto cine ok"); return sig() end end; if u > 1500 then warn("PO oculto NO"); sig("nada") end; return end
	sig()
end
function A.cam(_, s, cy, cp, cd) if Ti and Ti.abierto or SINCAM and SINCAM() then return nil end; return CAMY or .9, CAMP or -.16, CAMD or 13 end
return A
