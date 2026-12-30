--!optimize 2
-- Luz.luau · UN dueño de la iluminación. Dos scripts escribiendo Bloom o Brightness es la causa número uno de pantallas blancas.
--   Luz.dia("tarde")                         base del lugar
--   Luz.escena({ oscuro = .6, tono = Color3, saturacion = -.2 })  capa encima de la base · Luz.escena(nil) la saca y vuelve EXACTO a lo de antes
--   RunService.RenderStepped → Luz.paso(dt)
-- Nivel de gráficos: 1–3 sin sombras lejanas ni desenfoque · 4–7 normal · 8–10 todo. Se lee cada segundo porque el jugador lo cambia en vivo.
local L = game:GetService("Lighting")
local M = { k = 0, nivelFijo = nil }
local P = Color3.fromRGB
M.BASES = {
	dia = { hora = 14.2, brillo = 2.1, amb = P(98, 108, 128), ext = P(136, 146, 166), sol = P(255, 246, 226), exp = 0, niebla = P(196, 214, 232), dens = .22 },
	tarde = { hora = 17.1, brillo = 2.3, amb = P(92, 92, 118), ext = P(132, 126, 146), sol = P(255, 214, 164), exp = .02, niebla = P(236, 204, 178), dens = .28 },
	noche = { hora = 21.5, brillo = 1.1, amb = P(58, 66, 98), ext = P(74, 84, 120), sol = P(170, 190, 255), exp = .12, niebla = P(48, 58, 92), dens = .3 },
}
local bl, cc, at
local function una(c, n) local o = L:FindFirstChild(n) if not o then o = Instance.new(c) o.Name = n o.Parent = L end return o end
function M.iniciar()
	for _, o in L:GetChildren() do if o:IsA("BloomEffect") or o:IsA("ColorCorrectionEffect") then if o.Name ~= "Luz_Bloom" and o.Name ~= "Luz_Color" then o.Enabled = false end end end
	bl, cc = una("BloomEffect", "Luz_Bloom"), una("ColorCorrectionEffect", "Luz_Color") at = L:FindFirstChildOfClass("Atmosphere") or una("Atmosphere", "Luz_Aire")
	bl.Intensity = .35 bl.Size = 18 bl.Threshold = 2.1 -- por encima de 2: la piel y las paredes blancas no pasan; sólo brilla lo que se pinta para brillar
	M.dia("dia")
end
function M.dia(n) M.b = M.BASES[n] or M.BASES.dia end
local pide, act = nil, { oscuro = 0, sat = 0, tono = Color3.new(1, 1, 1) }
function M.escena(e) pide = e end
function M.nivel() if M.nivelFijo then return M.nivelFijo end local ok, v = pcall(function() return UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value end) return if ok and v > 0 then v else 6 end
local tn, niv = 0, 6
function M.paso(dt)
	if not M.b then M.iniciar() end tn -= dt if tn <= 0 then tn = 1 niv = M.nivel() end M.niv = niv
	local b = M.b local v = 1 - math.exp(-(if pide then 9 else 5) * dt)
	act.oscuro += ((pide and pide.oscuro or 0) - act.oscuro) * v act.sat += ((pide and pide.saturacion or 0) - act.sat) * v act.tono = act.tono:Lerp(pide and pide.tono or Color3.new(1, 1, 1), v)
	if math.abs(L.ClockTime - b.hora) > .01 then L.ClockTime = b.hora end
	local q = 1 - .62 * act.oscuro
	L.Brightness = b.brillo * q L.Ambient = b.amb:Lerp(P(16, 18, 30), act.oscuro * .7) L.OutdoorAmbient = b.ext:Lerp(P(20, 24, 40), act.oscuro * .7)
	L.ColorShift_Top = b.sol L.ExposureCompensation = b.exp - .35 * act.oscuro L.GlobalShadows = niv >= 3
	cc.Saturation = .06 + act.sat cc.Contrast = .05 + .06 * act.oscuro cc.TintColor = act.tono cc.Brightness = 0
	bl.Enabled = niv >= 4 bl.Intensity = .35 * (1 - .3 * act.oscuro)
	at.Color = b.niebla at.Density = b.dens * (if niv >= 4 then 1 else .8) at.Haze = 1.2
end
return M
