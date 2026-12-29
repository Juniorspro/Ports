-- PERSONAJES: el servidor tira los dados, guarda la mochila de cada jugador y le pone el poder que eligió. El celular sólo muestra lo que pasó.
-- En la partida guardada: per = { id = cuántas veces salió } · bol = lo que hay en los 10 lugares ("" vacío) · usa = lugar del que lleva puesto (0: ninguno) · rol = tiradas que le quedan · rx = segundos para las próximas · tir = tiradas hechas
local M = {}; local Pl = game:GetService("Players"); local RS = game:GetService("RunService"); local W = workspace; local El = require(game:GetService("ReplicatedStorage"):WaitForChild("Movimiento"):WaitForChild("JuegoElenco"))
local rng = Random.new(); local ult, tiro, cre, des, SL = {}, {}, {}, {}, {}; local Ev; local ESPERA = 1.6 -- segundos entre tiradas
local INI, CADA, DAN, TOPE = 3, 300, El.DAN, 999 -- tiradas al empezar · cada cuántos segundos regala · cuántas · hasta cuántas junta
local LIBRE = 300 -- el despertar gratis de la mochila vuelve a los 5 minutos (con la barra llena se puede siempre)
local DS; pcall(function() DS = game:GetService("DataStoreService"):GetDataStore("Bloxhaven_slots") end)
local function ent(x, a, b, d) return type(x) == "number" and x == x and math.clamp(math.floor(x), a, b) or d end
function M.limpia(d, a) -- d: lo que vino del guardado · a: la partida ya sana. Sólo personajes que existen y números en rango
	if type(d) ~= "table" then d = {} end; a.per = {}; if type(d.per) == "table" then for k, v in d.per do if El.D[k] and ent(v, 1, 1e9) then a.per[k] = ent(v, 1, 1e9) end end end
	a.bol = {}; for i = 1, El.LUG do local v = type(d.bol) == "table" and d.bol[i]; a.bol[i] = type(v) == "string" and El.D[v] and v or "" end
	a.usa = ent(d.usa, 0, El.LUG, 0); if a.bol[a.usa] == "" then a.usa = 0 end; a.tir = ent(d.tir, 0, 1e12, 0); a.rol = ent(d.rol, 0, TOPE, INI); a.rx = ent(d.rx, 1, CADA, CADA)
end
local function dato(p) local B = _G.BloxProg; local a = B and B.dato[p]; return a and a.bol and a or nil end
local function creador(p) -- quien hizo el juego puede probar cualquiera (toca su miniatura); en Studio también
	if cre[p] ~= nil then return cre[p] end; local v = RS:IsStudio(); if not v then if game.CreatorType == Enum.CreatorType.User then v = p.UserId == game.CreatorId else local ok, r = pcall(function() return p:GetRankInGroup(game.CreatorId) end); v = ok and r == 255 end end; cre[p] = v; return v
end
local function abierto(p, i) return i <= El.GRATIS or bit32.btest(SL[p] or 0, bit32.lshift(1, i - El.GRATIS - 1)) end; M.abierto = abierto
local function cuenta(p, a, ex) local q = ex or { t = "per" }; q.per = a.per; q.bol = a.bol; q.usa = a.usa; q.tir = a.tir; q.rol = a.rol; q.falta = a.rx; q.sl = SL[p] or 0; q.todo = creador(p) or nil; Ev:FireClient(p, q) end
local function puesto(a) return El.D[a.bol[a.usa] or ""] end
local function viste(p, a) local q = puesto(a); p:SetAttribute("per", q and q.id or ""); local Oc = M.Oculto; if Oc and Oc.base then Oc.base(p, q and q.oc or nil) end end
local function ocupado(p) local Oc = M.Oculto; return Oc and Oc.ocupado and Oc.ocupado(p) or false end
local function marca(p) if _G.BloxProg.marca then _G.BloxProg.marca(p) end end
local function no(p, por, n) Ev:FireClient(p, { t = "perno", por = por, n = n }) end
function M.pone(p, i) local a = dato(p); if not a then return false end; if i ~= 0 and (a.bol[i] == "" or not abierto(p, i)) then return false end; if ocupado(p) then no(p, "modo"); return false end; a.usa = i; marca(p); viste(p, a); cuenta(p, a); return true end
-- ───── los lugares que se compran: quedan guardados aparte, así una compra nunca se pierde
local function trae(p) SL[p] = SL[p] or 0; if not DS then return end; for v = 1, 3 do local ok, x = pcall(function() return DS:GetAsync("u" .. p.UserId) end); if ok then if type(x) == "table" and p.Parent then SL[p] = bit32.bor(SL[p] or 0, ent(x.m, 0, 1023, 0)); local a = dato(p); if a and Ev then cuenta(p, a) end end; return end; task.wait(2 * v) end end
function M.recibo(info) -- lo llama el cobro del juego. nil: no es un lugar de la mochila
	local n; for i, q in El.SLOTS do if q.id == info.ProductId then n = i end end; if not n then return nil end; local b = bit32.lshift(1, n - El.GRATIS - 1); local p = Pl:GetPlayerByUserId(info.PlayerId)
	if DS then local ok = pcall(function() DS:UpdateAsync("u" .. info.PlayerId, function(d) d = type(d) == "table" and d or {}; d.m = bit32.bor(ent(d.m, 0, 1023, 0), b); return d end) end); if not ok then return Enum.ProductPurchaseDecision.NotProcessedYet end elseif not p then return Enum.ProductPurchaseDecision.NotProcessedYet end
	if p then SL[p] = bit32.bor(SL[p] or 0, b); local a = dato(p); if a then cuenta(p, a, { t = "per", abrio = n }) end end; return Enum.ProductPurchaseDecision.PurchaseGranted
end
function M.armar(ev, H, Oc)
	if Ev then return end; Ev = ev; M.Oculto = Oc
	function H.per(p) local t = os.clock(); if t - (ult[p] or -9) < .8 then return end; ult[p] = t; local a = dato(p); if not a then return end; if p:GetAttribute("per") == nil then viste(p, a) end; cuenta(p, a) end
	function H.rol(p) -- una tirada: gasta una, y lo que sale va siempre al lugar 1
		local t = os.clock(); if t - (tiro[p] or -9) < ESPERA then return end; local a = dato(p); if not a then return no(p, "carga") end; if a.rol < 1 then return no(p, "sin") end; if a.usa == 1 and ocupado(p) then return no(p, "modo") end; tiro[p] = t
		local q = El.saca(rng); a.rol -= 1; a.tir += 1; if q == El.NADA then marca(p); return cuenta(p, a, { t = "rol", id = "" }) end -- vacía: no toca la mochila
		local nuevo = a.per[q.id] == nil; a.per[q.id] = (a.per[q.id] or 0) + 1; local era = a.bol[1]; a.bol[1] = q.id; if a.usa == 1 and era ~= q.id then a.usa = 0; viste(p, a) end; marca(p); cuenta(p, a, { t = "rol", id = q.id, nuevo = nuevo })
		if q.r >= 6 then task.delay(6, function() if p.Parent then Ev:FireAllClients({ t = "rolg", n = p.DisplayName, id = q.id }) end end) end -- los difíciles se los cuenta a todos
	end
	function H.bolm(p, q) -- arrastrar: cambia dos lugares entre sí
		local a = dato(p); local x, y = ent(q.a, 1, El.LUG), ent(q.b, 1, El.LUG); if not a or not x or not y or x == y or not abierto(p, x) or not abierto(p, y) then return end
		a.bol[x], a.bol[y] = a.bol[y], a.bol[x]; if a.usa == x then a.usa = y elseif a.usa == y then a.usa = x end; marca(p); cuenta(p, a)
	end
	function H.peq(p, q) local i = ent(q.s, 0, El.LUG); local t = os.clock(); if not i or t - (ult[p] or -9) < .25 then return end; ult[p] = t; M.pone(p, i) end
	function H.perc(p, q) local a = dato(p); if not a or not creador(p) or type(q.id) ~= "string" or not El.D[q.id] then return end; if a.usa == 1 and ocupado(p) then return no(p, "modo") end; a.bol[1] = q.id; a.per[q.id] = a.per[q.id] or 1; if a.usa == 1 then viste(p, a) end; marca(p); cuenta(p, a) end -- sólo para probar
	function H.desp(p, q) -- DESPERTAR: se lo pone y hace su cinemática
		local i = ent(q.s, 1, El.LUG); local a = dato(p); local t = os.clock(); if not i or not a or t - (ult[p] or -9) < .4 then return end; ult[p] = t; if not M.pone(p, i) then return end; local e = puesto(a); if not e or not Oc then return end
		local f = LIBRE - (t - (des[p] or -1e9)); if f > 0 and not creador(p) then return no(p, "vuelve", math.ceil(f)) end; local r = Oc.despierta(p, q); if r == true then des[p] = t else no(p, r == "no" and "ahora" or tostring(r)) end
	end
	Pl.PlayerAdded:Connect(trae); for _, p in Pl:GetPlayers() do task.spawn(trae, p) end; Pl.PlayerRemoving:Connect(function(p) ult[p] = nil; tiro[p] = nil; cre[p] = nil; des[p] = nil; SL[p] = nil end)
	task.spawn(function() local t0 = os.clock(); while true do task.wait(1); local t = os.clock(); local d = t - t0; t0 = t; for _, p in Pl:GetPlayers() do local a = dato(p); if a then a.rx = (a.rx or CADA) - d; if a.rx <= 0 then a.rx = CADA; a.rol = math.min(a.rol + DAN, TOPE); marca(p); cuenta(p, a, { t = "per", regalo = DAN }) end end end end end)
end
_G.BloxPer = M
return M
