-- pega con fuerza a árboles, plantas y muebles del parque y saca fotos del golpe
local LISTA = _G.LISTA_ or { { "u_co_hexas", 1, .9 }, { "u_au_anforas", 1, .9 }, { "u_au_arbol", 1, .9 }, { "u_co_panales", 2 }, { "u_au_maceton", 2 }, { "u_au_farol", 1, .8 }, { "arz", 1, .95 }, { "arz", 1, .5 } }
local LU = Vector3.new(1765, 6, -1364); local T = { 4, 10, 20, 34, 70 }
local R = game:GetService("ReplicatedStorage").Movimiento; local Ci = require(game.ReplicatedStorage.Ciudad.Ciudad); local V = Vector3.new; local A = { pasos = 1, dt = 1 / 30, idioma = 1, k = 1, mallas = true }
local X = function(n) return require(R:WaitForChild(n)) end; local Pr, Lad, Ro; local yo = game.Players.LocalPlayer; local fase, t0, r0, foto, ip = "carga", os.clock(), 0, 0, 1; local usado = {}
local function saca(q) foto += 1; warn("UI FOTO " .. foto .. " " .. q); A.dt = 0; r0 = os.clock() end
local function busca(n, p) local m; for _, L in { Ci.cercanos(p, 420), Ci.grandes(p, 260) } do for _, c in L do if string.sub(c.n, 1, #n) == n and not usado[c.n .. c.i .. tostring(c.p)] and (not m or c.d < m.d) then m = c end end end; if m then usado[m.n .. m.i .. tostring(m.p)] = true end; return m end
local function queda(c) local o = c.m.O and c.m.O[c.i]; local n = 0; for _, q in c.m.f:GetChildren() do if q:IsA("BasePart") and (q.Position - c.p - V(0, 2, 0)).Magnitude < 4 and q.Transparency < 1 and q.Size.Magnitude < 60 then n += 1 end end; local j = 0; for _, k in c.js or {} do if c.m.ch and c.m.ch[k] then j += 1 end end; return "obj " .. tostring(o ~= nil) .. " cerca " .. n .. " choques " .. #(c.js or {}) .. "/" .. j end
function A.f(_, e, s, ir)
	local r = os.clock(); for _, g in yo.PlayerGui:GetChildren() do if g:IsA("ScreenGui") and (g.DisplayOrder >= 900 and g.Name ~= "x" or string.find(g.Name, "Portada") or g.Name == "Carga") and not A.lib then g:Destroy() end end
	if A.dt == 0 then if r - r0 < 3 then return end; A.dt = 1 / 30 end
	Pr = Pr or X("JuegoProg"); Lad = Lad or X("Ladrones"); Ro = Ro or X("JuegoRompe"); if not Pr.d or #Lad.T < 4 then return end; Pr.d.clima = "sol"; Pr.vida = Pr.vmax()
	if fase == "carga" then if not A.ya then A.ya = true; t0 = r; X("JuegoRobos").solo = true; for _, x in Lad.T do Lad.esconde(x); x.espera = 1e9 end; ir({ "x", LU }) end; Ci.prisa = true
		if r - t0 > 14 and (Ci.falta() < 4 or r - t0 > 60) then Ci.prisa = false; A.lib = true; fase = "va"; warn("PO listo") end; return end
	local q = LISTA[ip]; if not q then if not A.fin then A.fin = true; warn("PO fin") end; return end; A.u = (A.u or 0) + 1; local u = A.u
	if u == 1 then A.c = busca(q[1], s.p); if not A.c then warn("PO sin " .. q[1]); ip += 1; A.u = 0; return end; local bb = Ci.cajaObj(A.c.n); A.al = bb and bb[2].Z * 3 or 8; A.dd = math.clamp(A.al * .7, 9, 26); ir({ "x", A.c.p + V(-A.dd * .55 - 2, 3, A.dd) }); return end
	local c = A.c; if u < 50 then return end; if u == 50 and not (c.m.O and c.m.O[c.i]) and (A.esp or 0) < 200 then A.esp = (A.esp or 0) + 1; A.u = 49; return end; if u == 50 then A.esp = 0 end
	if u == 50 then warn(string.format("PO %s cl %s alto %.1f %s", c.n, c.cl, A.al, queda(c))); saca(c.n .. "_antes"); return end
	if u == 51 then local ok, er = pcall(function() local d = V(.8, 0, -.6); if q[2] == 1 then Ro.impacto(c.p - d * 4 + V(0, 1, 0), q[3], { dir = d, suelo = false }) else for _ = 1, 6 do Ro.golpe(c.p - d * 2 + V(0, 2, 0), d, 3) end end end); if not ok then warn("PO ERR " .. tostring(er)) end; return end
	local k = table.find(T, u - 51); if k then local b = c.b; warn(string.format("PO %s f%d %s cuerpo %s", c.n, u - 51, queda(c), b and string.format("y %.1f d %.1f v %.1f duerme %s", b.p.Y - c.p.Y, (b.p - c.p).Magnitude, b.v.Magnitude, tostring(b.duerme)) or "-")); saca(c.n .. "_" .. (u - 51)); if k == #T then ip += 1; A.u = 0 end end
end
function A.cam(_, s) return .12, -.12, math.clamp((A.al or 8) * .7, 8, 22) end
return A
