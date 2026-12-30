-- CARGA DE PODERES: la segunda pantalla de carga. Baja y comprueba TODO lo de los despertares, las ultis, los golpes y las auras (dibujos, mallas y sonidos)
-- y deja armada la escena de cada poder, así el primer despertar sale entero y sin tirones. La lista sale sola de cada poder: si se agrega uno al ELENCO, entra acá.
local CP = game:GetService("ContentProvider"); local EST = Enum.AssetFetchStatus; local R = script.Parent
local M = { fin = false }
M.TEX = {
	cp_tit = { "Despertares y ultis", "Awakenings & ultimates", "Despertares e ultis" },
	cp_baja = { "Bajando efectos y sonidos", "Downloading effects and sounds", "Baixando efeitos e sons" },
	cp_arma = { "Preparando la escena", "Getting the scene ready", "Preparando a cena" },
	cp_listo = { "Todo listo", "All set", "Tudo pronto" },
	cp_menu = { "Bajando los menús", "Downloading the menus", "Baixando os menus" },
	cp_igual = { "ENTRAR IGUAL", "ENTER ANYWAY", "ENTRAR ASSIM" },
}
local CARPETA = { tridente = "PoderOculto", instinto = "Instinto", gojo = "Gojo", ippo = "Ippo" }
local ME = { id = "menu", L = {}, n = 0, f = 0 } -- los dibujos del menú: van primero y sin ellos no se abre
local P -- un renglón por poder: { id, q = fila del elenco, L = recursos, n = cuántos, f = confirmados }
local TODO, FILAS = {}, {} -- cada recurso una sola vez, aunque lo usen varios poderes
local function clave(u) return string.match(tostring(u), "(%d+)%D*$") or tostring(u) end
local function marca(r) if r.ok then return end; r.ok = true; for _, e in r.en do e.f += 1 end end
local function hay(u) local ok, st = pcall(CP.GetAssetFetchStatus, CP, u); return ok and st == EST.Success end

local function lista()
	if P then return P end
	P = {}; local Oc, El = require(R:WaitForChild("JuegoOculto")), require(R:WaitForChild("JuegoElenco"))
	local Es = require(game:GetService("ReplicatedFirst"):WaitForChild("Estilo")); local mio = game:GetService("Players").LocalPlayer:GetAttribute("poder")
	do -- el menú: el cartel JUGAR, los íconos y los fondos
		local ya = {}; local function suma(x) if type(x) ~= "number" or x <= 0 then return end; local u = "rbxassetid://" .. string.format("%.0f", x); local c = clave(u); if ya[c] then return end; ya[c] = true
			local r = { u = u, t = "img", en = { ME } }; TODO[c] = r; FILAS[#FILAS + 1] = r; ME.L[#ME.L + 1] = r; ME.n += 1 end
		for _, x in Es.IM do suma(x) end; local JC = R:FindFirstChild("JuegoCarga"); for _, x in JC and require(JC).INICIAL_ or {} do suma(x) end
	end
	for _, q in El.L do
		local Mo = q.oc and Oc.MO[q.oc]; if not Mo then continue end
		local e = { id = q.oc, q = q, L = {}, n = 0, f = 0, mo = Mo }; local ya = {}
		local function suma(u, t, o)
			if not u or u == "" then return end; local c = clave(u); if ya[c] then return end; ya[c] = true
			local r = TODO[c]; if not r then r = { u = u, t = t, o = o, en = {} }; TODO[c] = r; FILAS[#FILAS + 1] = r end
			r.en[#r.en + 1] = e; e.L[#e.L + 1] = r; e.n += 1; if r.ok then e.f += 1 end
		end
		local function id(x, t) if type(x) == "number" and x > 0 then suma("rbxassetid://" .. string.format("%.0f", x), t) end end
		for _, x in Mo.imagenes() do if type(x) == "number" then id(x, "img") else suma(x, "img") end end
		for _, pre in { "e_", "s_" } do id(Es.IM[pre .. q.oc], "img") end
		for _, x in Mo.sonidos() do id(x, "son") end; id(Oc.AURA_ and Oc.AURA_[q.oc], "son")
		for _, de in { CARPETA[q.oc] or q.oc, q.oc ~= "tridente" and "Instinto" or nil } do local c = R:FindFirstChild(de) -- las mallas de los efectos nuevos son compartidas
			for _, o in c and c:GetDescendants() or {} do
				if o:IsA("MeshPart") then suma(o.MeshId, "malla", o); suma(o.TextureID, "img") elseif o:IsA("SpecialMesh") then suma(o.MeshId, "malla", o) elseif o:IsA("Decal") then suma(o.Texture, "img") end
			end
		end
		P[#P + 1] = e
	end
	local function peso(r) local x = 2; for _, e in r.en do x = math.min(x, e == ME and 0 or e.id == mio and 1 or 2) end; return x end
	for i, r in FILAS do r.p = peso(r) * 1e5 + i end; table.sort(FILAS, function(a, b) return a.p < b.p end) -- primero el menú, después el poder que ya tenés y al final los otros
	return P
end
M.lista = lista

-- pide un lote. Cuenta sólo lo que Roblox confirma; lo que no llega vuelve en la siguiente vuelta
local function pide(filas)
	local L, t0, ult, fin = {}, os.clock(), os.clock(), false
	for i, r in filas do local o
		if r.t == "son" then o = Instance.new("Sound"); o.SoundId = r.u elseif r.t == "img" then o = Instance.new("ImageLabel"); o.Image = r.u else o = r.o end
		L[i] = o
	end
	local th = task.spawn(function()
		pcall(function() CP:PreloadAsync(L, function(id, st) local r = TODO[clave(id)]; if not r then return end; ult = os.clock(); if st == EST.Success then marca(r) else r.mal = tostring(st) end end) end)
		fin = true
	end)
	while not fin and os.clock() - ult < 14 and os.clock() - t0 < 40 do task.wait(.05) end
	if not fin then pcall(task.cancel, th) end
	for i, r in filas do local o = L[i]; if not r.ok and (hay(r.u) or r.t ~= "malla" and o.IsLoaded) then marca(r) end; if r.t ~= "malla" then o:Destroy() end end
end
local function vuelta(filas, obreros, tam)
	local i, vivos = 0, obreros
	for _ = 1, obreros do task.spawn(function()
		while i < #filas do local b = {}; for _ = 1, M.prisa and tam or 8 do if i >= #filas then break end; i += 1; if not filas[i].ok then b[#b + 1] = filas[i] end end
			if #b > 0 then local ok, er = pcall(pide, b); if not ok then warn("MOV ERROR carga de poderes " .. tostring(er)) end end; task.wait() end
		vivos -= 1
	end) end
	while vivos > 0 do task.wait(.05) end
end
function M.baja() -- arranca con la primera pantalla y sigue por detrás; la segunda muestra cómo termina
	if M.va then return end; M.va = true
	task.spawn(function()
		local ok, er = pcall(function()
			lista(); for k = 1, 3 do local L = {}; for _, r in FILAS do if not r.ok then L[#L + 1] = r end end; if #L == 0 then break end; if k > 1 then task.wait(k == 2 and .5 or 2) end; vuelta(L, k == 1 and 3 or 2, 16) end
		end)
		if not ok then warn("MOV ERROR carga de poderes " .. tostring(er)) end
		local f, mal = 0, {}; for _, r in FILAS do if r.ok then f += 1 else mal[#mal + 1] = r.t .. " " .. clave(r.u) end end
		M.fin = true; M.faltan = mal; warn(("MOV PODERES %d de %d recursos%s"):format(f, #FILAS, #mal > 0 and " · faltan " .. table.concat(mal, ", ", 1, math.min(#mal, 12)) or ""))
	end)
end
function M.prepara() -- arma de a uno la escena de cada poder (primero el propio)
	local Oc = require(R.JuegoOculto); Oc.motor.prepara()
end
local function lista_(e) return e.mo.listo() or (e.mo.intentos or 0) > 0 and not e.mo.preparando() end

function M.corre(q)
	local Po, Tx = q.Po, q.Tx; local Oc = require(R.JuegoOculto); lista(); M.prisa = true; M.baja()
	local i = Tx.L and Tx.L() or 2; local fil = {}; for k, e in P do fil[k] = { id = e.id, col = e.q.col, n = e.q.n[i] or e.q.n[1] } end
	local avisa = Po.poderes and Po.poderes(Tx("cp_tit"), fil) or function() end
	local t0, ult, ua, sigue, boton = os.clock(), -1, os.clock(), false, false
	while not sigue do
		M.prepara(); local s, falta, suma = 0, nil, 0
		for k, e in P do
			local li = lista_(e); local baja = M.fin and 1 or e.n > 0 and e.f / e.n or 1; local u = .62 * baja + (li and .38 or 0); if li and not e.t then e.t = os.clock() - t0 end
			avisa(k, u); s += u; suma += e.f + (li and 1 or 0); if u < 1 and (not falta or falta[1].f == falta[1].n and e.f < e.n) then falta = { e, baja, li, k } end
		end
		local me = M.fin and 1 or ME.n > 0 and ME.f / ME.n or 1; suma += ME.f
		Po.pon(.2 * me + .8 * s / math.max(#P, 1))
		if not falta and me >= 1 then break end
		if me < 1 then if Po.detalle then Po.detalle(Tx("cp_menu") .. "  " .. ME.f .. " / " .. ME.n) end end
		local e = falta and falta[1]; local n = e and fil[falta[4]].n; if e and me >= 1 and Po.detalle then Po.detalle(falta[2] < 1 and n .. "  ·  " .. Tx("cp_baja") .. "  " .. e.f .. " / " .. e.n or n .. "  ·  " .. Tx("cp_arma")) end
		if suma ~= ult then ult = suma; ua = os.clock() end
		if not boton and (os.clock() - ua > 15 or os.clock() - t0 > 45) and Po.salida then boton = true; Po.salida(Tx("cp_igual"), function() sigue = true end, 0, 178) end -- nunca se queda trabada: lo que falte sigue llegando mientras se juega
		if os.clock() - ua > 60 or os.clock() - t0 > 150 then warn("MOV PODERES sin respuesta: se entra igual"); break end
		task.wait(.08)
	end
	if Oc.armaYa then Oc.armaYa() end
	if not sigue then Po.pon(1); for k in P do avisa(k, 1) end; if Po.detalle then Po.detalle(Tx("cp_listo")) end; task.wait(.7) end
	local x = { ("menú %d/%d"):format(ME.f, ME.n) }; for _, e in P do x[#x + 1] = ("%s %d/%d%s"):format(e.id, e.f, e.n, e.mo.listo() and "" or " sin armar") end; warn(("MOV PODERES listos en %.1f s: %s"):format(os.clock() - t0, table.concat(x, " · ")))
	return true
end
return M
