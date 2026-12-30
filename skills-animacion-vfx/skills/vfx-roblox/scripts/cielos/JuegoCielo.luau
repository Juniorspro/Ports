--!native
-- CIELOS PINTADOS: una cúpula enorme con el cielo hecho a pinceladas; cada estilo trae su luz. Se cambia desde el menú y también puede ir cambiando solo
local M = { cual = "real", mini = nil }; local D; local V, V2, C3, CF = Vector3.new, Vector2.new, Color3.new, CFrame.new; local rad, sin, cos, min, max, clamp, exp, floor = math.rad, math.sin, math.cos, math.min, math.max, math.clamp, math.exp, math.floor
M.ORDEN = { "real", "pintado", "neon", "noche", "acuarela", "portal", "auto" }; local NUM = { pintado = 1, neon = 2, noche = 3, acuarela = 4, portal = 5 }; local RONDA = { "pintado", "neon", "noche", "acuarela", "portal" }
M.TEX = { me_cielo = { "Cielos", "Skies", "Céus" }, ci_real = { "Real", "Real", "Real" }, ci_pintado = { "Día pintado", "Painted day", "Dia pintado" }, ci_neon = { "Atardecer neón", "Neon sunset", "Pôr do sol neon" }, ci_noche = { "Noche violeta", "Violet night", "Noite violeta" }, ci_acuarela = { "Acuarela", "Watercolor", "Aquarela" }, ci_portal = { "Multiverso", "Multiverse", "Multiverso" }, ci_auto = { "Va cambiando", "Keeps changing", "Vai mudando" } }
-- luz de cada cielo: ambiente de adentro y de afuera, sol, tono del sol, aire (color y espesor) y tono general
local LUZ = {
	pintado = { a = C3(.72, .75, .83), o = C3(.82, .87, .97), b = 2.7, s = C3(.14, .06, 0), e = 0, ac = C3(.72, .87, .97), ad = C3(.80, .80, .80), den = .05, haz = .3, sat = .18, con = .10, tin = C3(1, .985, .965) },
	neon = { a = C3(.74, .58, .74), o = C3(.86, .64, .80), b = 2.5, s = C3(.42, .14, 0), e = 0, ac = C3(1, .60, .52), ad = C3(.80, .35, .50), den = .06, haz = .5, sat = .20, con = .12, tin = C3(1, .945, .92) },
	noche = { a = C3(.50, .42, .80), o = C3(.54, .46, .92), b = 1.25, s = C3(.06, .03, .30), e = .02, ac = C3(.52, .24, .66), ad = C3(.30, .12, .45), den = .06, haz = .4, sat = .16, con = .14, tin = C3(.95, .92, 1) },
	acuarela = { a = C3(.82, .78, .88), o = C3(.94, .88, .98), b = 2.0, s = C3(.10, .04, .06), e = 0, ac = C3(.96, .86, .94), ad = C3(.90, .78, .86), den = .06, haz = .5, sat = .06, con = 0, tin = C3(1, .97, .985) },
	portal = { a = C3(.58, .44, .76), o = C3(.64, .48, .86), b = 1.7, s = C3(.34, .05, .20), e = .02, ac = C3(.62, .26, .58), ad = C3(.20, .30, .45), den = .06, haz = .4, sat = .24, con = .14, tin = C3(.985, .93, 1) } }
local Da, Li, At, To, Mu, Ci; local P, CFS = {}, {}; local caja; local hay = false; local R = 2040; local Q = 1; local ocup, ult, tr = false, nil, nil; local real, act
local function lee() return { a = Li.Ambient, o = Li.OutdoorAmbient, b = Li.Brightness, s = Li.ColorShift_Top, e = Li.ExposureCompensation, ac = At and At.Color or C3(1, 1, 1), ad = At and At.Decay or C3(1, 1, 1), den = At and At.Density or 0, haz = At and At.Haze or 0, sat = To and To.Saturation or 0, con = To and To.Contrast or 0, tin = To and To.TintColor or C3(1, 1, 1) } end
local function aplica(q) act = q; if Mu and Mu.base then Mu.base({ Ambient = q.a, OutdoorAmbient = q.o, ExposureCompensation = q.e }) else Li.Ambient = q.a; Li.OutdoorAmbient = q.o; Li.ExposureCompensation = q.e end; Li.Brightness = q.b; Li.ColorShift_Top = q.s; if At then At.Color = q.ac; At.Decay = q.ad; At.Density = q.den; At.Haze = q.haz end; if To then To.Saturation = q.sat; To.Contrast = q.con; To.TintColor = q.tin end end
local function mezcla(x, y, k) local r = {}; for i, v in x do local w = y[i]; r[i] = typeof(v) == "Color3" and v:Lerp(w, k) or v + (w - v) * k end; return r end
-- la cúpula son 8 piezas enormes y cada una llega hasta la cámara: el motor deja de dibujar lo que queda lejos cuando los gráficos están bajos, y así nunca se corta (con 44 piezas chicas desaparecía). 2040 es casi el máximo por pieza
local function pieza(q, e0, e1, nv, na) local m = Da.nueva(false); local s = R / 2; local c0 = V((q == 0 or q == 3) and s or -s, e1 > 0 and s or -s * sin(rad(-e0)), q < 2 and -s or s); local T = {}; local bn = m:AddColor(C3(1, 1, 1), 1)
	for i = 0, na do T[i] = {}; for j = 0, nv do local a, el = q * 90 + 90 * i / na, e0 + (e1 - e0) * j / nv; local d = V(cos(rad(el)) * cos(rad(a)), sin(rad(el)), -cos(rad(el)) * sin(rad(a))); local ev = el < -5 and -10 - el or el; T[i][j] = { m:AddVertex(d * R - c0), m:AddUV(V2((clamp((a - q // 2 * 180) / 180, 0, 1) * 1023 + .5) / 1024, clamp((90 - ev) / 96, .001, .998))), m:AddNormal(-d) } end end
	local function t(a, b, c) local f = m:AddTriangle(a[1], b[1], c[1]); m:SetFaceUVs(f, { a[2], b[2], c[2] }); m:SetFaceNormals(f, { a[3], b[3], c[3] }); m:SetFaceColors(f, { bn, bn, bn }) end
	for i = 0, na - 1 do for j = 0, nv - 1 do local a, b, c, d = T[i][j], T[i + 1][j], T[i + 1][j + 1], T[i][j + 1]; t(a, c, b); if e1 < 90 or j < nv - 1 then t(a, d, c) end end end
	local p = Da.parte(m); p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false; p.Material = Enum.Material.Neon; p.Color = C3(1, 1, 1); p.Name = "Cielo"; p:SetAttribute("mitad", q // 2); P[#P + 1] = p; CFS[#CFS + 1] = { c0, p.Size }
end
local function arma() for q = 0, 3 do for k = 1, 2 do local ok, er = Da.cuida(pieza, q, k == 1 and 0 or -26, k == 1 and 90 or 0, k == 1 and 14 or 5, 14); if not ok then warn("MOV ERROR cielo " .. tostring(er)); return false end end end; return true end
local function fotos(k) local m = script.Parent:FindFirstChild("CieloImg" .. NUM[k]); if not m then return end; local q = require(m); local b = Da.abrir(q.d, q.n); return Da.foto(b, 0, 1024, 768, Q), Da.foto(b, 393216, 1024, 768, Q) end
local function escala(L, e) for i, p in L do p.Size = CFS[i][2] * e; p:SetAttribute("e", e) end end
-- con cúpula no hace falta dibujar edificios más lejos que ella
local lej; local function corta(v) if Ci and Ci.Q and Ci.Q.lejos then lej = lej or Ci.Q.lejos; Ci.Q.lejos = v and min(lej, 1950) or lej end end
local function pon(k)
	if ocup then return end; ocup = true; task.spawn(function() local ok, er = pcall(function()
		if k ~= "real" and #P == 0 then if not arma() then for _, p in P do p:Destroy() end; table.clear(P); table.clear(CFS); k = "real" end end
		local de = act; local a = LUZ[k] or real; if k == "real" then corta(false); tr = { t = 0, T = 1.6, de = de, a = a, sale = hay } else
			local f1, f2 = fotos(k); if not f1 then error("falta la foto de " .. k) end; local viejas = {}; local dentro = true; if hay then dentro = M.enc ~= .985; for i, p in P do local c = p:Clone(); c.Parent = caja; viejas[i] = c end end; M.enc = dentro and .985 or 1; escala(P, M.enc) -- la que está más cerca es la que se funde
			for i, p in P do p.TextureContent = p:GetAttribute("mitad") == 0 and f1 or f2; p.Transparency = dentro and 1 or 0; p.Parent = caja end; corta(true); ult = nil; tr = { t = 0, T = 1.8, de = de, a = a, viejas = viejas, entra = dentro }; hay = true end
		M.puesto = k; if D.X.JuegoSon then D.X.JuegoSon.noche = k == "noche" or k == "portal" end; warn("MOV cielo " .. k) end); if not ok then warn("MOV ERROR cielo " .. tostring(er)); M.malo = true end; ocup = false end)
end
function M.cambiando() return tr ~= nil or ocup end
function M.paso(dt, cam)
	if not Da then return end; M.t = (M.t or 0) + dt; local q = D.Prog and D.Prog.d and D.Prog.d.cielo or "pintado"; if q == "auto" then q = RONDA[floor(M.t / 200) % #RONDA + 1] end; if q ~= "real" and not NUM[q] then q = "pintado" end; if q ~= M.puesto and not ocup and not tr and not M.malo and M.lista then pon(q) end
	if tr then tr.t += dt; local k = min(tr.t / tr.T, 1); local s = k * k * (3 - 2 * k); aplica(mezcla(tr.de, tr.a, s)); if tr.sale then for _, p in P do p.Transparency = s end elseif tr.entra then for _, p in P do p.Transparency = 1 - s end elseif tr.viejas then for _, p in tr.viejas do p.Transparency = s end end
		if k >= 1 then for _, p in P do p.Transparency = 0 end; if tr.viejas then for _, p in tr.viejas do p:Destroy() end end; if tr.sale then for _, p in P do p.Parent = nil end; hay = false end; tr = nil end end
	if hay and cam then local p = cam.CFrame.Position; if not ult or (p - ult).Magnitude > 2 then ult = p; local o = V(p.X, max(p.Y, 0) - 40, p.Z); local function lleva(Q) local L = {}; local e = Q[1]:GetAttribute("e") or 1; for i, c in CFS do L[i] = CF(o + c[1] * e) end; workspace:BulkMoveTo(Q, L, Enum.BulkMoveMode.FireCFrameChanged) end; lleva(P); if tr and tr.viejas and #tr.viejas > 0 then lleva(tr.viejas) end end end
end
-- miniaturas para el menú: { imagen, dónde empieza cada una }
function M.miniatura(o, k) local i = table.find({ "pintado", "neon", "noche", "acuarela", "portal", "real", "auto" }, k); if not i then return end; i -= 1; o.ImageRectOffset = V2(i % 4 * 200, i // 4 * 128); o.ImageRectSize = V2(192, 120); task.spawn(function() if not M.mini then local m = script.Parent:FindFirstChild("CieloMini"); if not m or not Da then return end; local q = require(m); M.mini = Da.foto(Da.abrir(q.d, q.n), 0, 1024, 256) end; if o.Parent then o.ImageContent = M.mini end end) end
function M.armar(d) D = d; local C = game:GetService("ReplicatedStorage"):FindFirstChild("Ciudad"); if not C then return end; Li = game:GetService("Lighting"); At = Li:FindFirstChildOfClass("Atmosphere"); To = Li:FindFirstChild("Tono"); Mu = require(script.Parent:WaitForChild("Mundo")); Da = require(C:WaitForChild("Datos")); real = lee(); act = real; M.puesto = "real"; caja = Instance.new("Folder"); caja.Name = "Cupula"; caja.Parent = d.carpeta or workspace
	Ci = require(C:WaitForChild("Ciudad")); task.spawn(function() while not Ci.lista do task.wait(.3) end; if Ci.Q == Ci.CAL.bajo then Q = 2 end; task.wait(1); M.lista = true end) end
return M
