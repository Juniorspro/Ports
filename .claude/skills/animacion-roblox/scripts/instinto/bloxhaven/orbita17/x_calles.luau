-- mira esquinas nuevas, calles junto al campo y el tránsito desde arriba; anota dónde anda cada auto
local LISTA = { { 1, 8, 60, -.9 }, { 6, 7, 60, -.9 }, { 1, 6, 34, -.35 }, { 3, 4, 60, -.9 }, { 7, 14, 50, -.6 }, { 2, 8, 80, -.9 }, { 5, 7, 80, -.9 }, { 2, 6, 40, -.3 } }
local R = game:GetService("ReplicatedStorage").Movimiento; local Ci = require(game.ReplicatedStorage.Ciudad.Ciudad); local V = Vector3.new; local A = { pasos = 1, dt = 1 / 30, idioma = 1, k = 1, mallas = true }
local X = function(n) return require(R:WaitForChild(n)) end; local Pr, Lad, Au; local yo = game.Players.LocalPlayer; local fase, t0, r0, foto, ip = "carga", os.clock(), 0, 0, 1
local function saca(q) foto += 1; warn("UI FOTO " .. foto .. " " .. q); A.dt = 0; r0 = os.clock() end
local function lug(q) return V(q[1] * 212 * 3 + 6, 6, -q[2] * 86 * 3 - 4) end
function A.f(_, e, s, ir)
	local r = os.clock(); for _, g in yo.PlayerGui:GetChildren() do if g:IsA("ScreenGui") and (g.DisplayOrder >= 900 and g.Name ~= "x" or string.find(g.Name, "Portada") or g.Name == "Carga") and not A.lib then g:Destroy() end end
	if A.dt == 0 then if r - r0 < 3 then return end; A.dt = 1 / 30 end
	Pr = Pr or X("JuegoProg"); Lad = Lad or X("Ladrones"); Au = Au or X("JuegoAutos"); if not Pr.d or #Lad.T < 4 then return end; Pr.d.clima = "sol"; Pr.vida = Pr.vmax()
	if fase == "carga" then if not A.ya then A.ya = true; t0 = r; X("JuegoRobos").solo = true; for _, x in Lad.T do Lad.esconde(x); x.espera = 1e9 end; ir({ "x", lug(LISTA[1]) }) end; Ci.prisa = true
		if r - t0 > 14 and (Ci.falta() < 4 or r - t0 > 60) then Ci.prisa = false; A.lib = true; fase = "va"; warn("PO listo") end; return end
	local q = LISTA[ip]; if not q then if not A.fin then A.fin = true; warn("PO fin") end; return end; A.u = (A.u or 0) + 1; local u = A.u; A.q = q
	if u == 1 then ir({ "x", lug(q) }); Ci.prisa = true; A.w0 = r; return end
	if u % 45 == 0 and u > 60 then local L = {}; for _, a in Au.T do if a.est == "anda" then L[#L + 1] = string.format("%.1f,%.1f", a.p.X / 3, -a.p.Z / 3) end end; if #L > 0 then warn("MOV PISA " .. table.concat(L, " ")) end end
	if u == 100 and Ci.falta() > 3 and r - A.w0 < 40 then A.u = 99; return end
	if u == 101 then saca("c" .. q[1] .. "_" .. q[2]) elseif u == 190 then warn("PO autos " .. #Au.T .. " jugador " .. tostring(s.p)); saca("c" .. q[1] .. "_" .. q[2] .. "b"); ip += 1; A.u = 0 end
end
function A.cam(_, s) local q = A.q or LISTA[1]; return .5, q[4], q[3] end
return A
