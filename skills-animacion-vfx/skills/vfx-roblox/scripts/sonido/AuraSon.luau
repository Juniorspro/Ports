--!native
-- SONIDO DEL AURA: un colchón de tres sonidos en bucle que crece cuando la cámara se acerca al personaje (de lejos casi no se oye, de cerca retumba).
-- Mezcla medida contra los dos audios de referencia: «fuego» (llamarada con rayos, tiembla 7 veces por segundo) y «azul» (energía pareja, 8 veces)
local M = {}; local abs, min, max, clamp, exp = math.abs, math.min, math.max, math.clamp, math.exp
-- si subís tus propios audios poné acá los números (0 = usa la mezcla)
M.PROPIO = { fuego = 0, azul = 0 }
M.vol = 1; M.CERCA, M.LEJOS = 5, 24
local KIT = { fuego = { hz = 7.1, pr = .55, s = { { 9119379079, 1, 1.36, 0, 0 }, { 9125566545, 1, .49, 0, 0 }, { 9125636146, 1.3, .46, 0, 0 } } }, azul = { hz = 8.3, pr = .30, s = { { 9113843881, 1.3, .67, 0, 0 }, { 9119379079, 1, 1.0, 0, 0 }, { 9125566545, 1, .50, 0, 0 } } } }
local DE = { fuego = "fuego", rayo = "fuego", natura = "fuego", normal = "azul", sombra = "azul", hielo = "azul" }
local kit, g, nivel, ult = {}, nil, 0, 0; local obj = { d = 99, I = 0, k = "azul" }; local golpe, antes = 0, 0
local function n(c, p, padre) local o = Instance.new(c); for k, v in p do o[k] = v end; o.Parent = padre; return o end
function M.armar()
	if g then return end; local SS = game:GetService("SoundService"); g = n("SoundGroup", { Name = "Aura", Volume = 1 }, SS:FindFirstChild("Golpes") or SS)
	for nom, q in KIT do local sg = n("SoundGroup", { Name = nom, Volume = 0 }, g); local eq = n("EqualizerSoundEffect", { LowGain = 0, MidGain = 0, HighGain = -12, Priority = 1 }, sg); local x = { sg = sg, eq = eq, s = {}, v = 0, on = false }; local own = M.PROPIO[nom]
		if own and own > 0 then x.s[1] = n("Sound", { SoundId = "rbxassetid://" .. own, Looped = true, Volume = 1.6, SoundGroup = sg }, sg)
		else n("TremoloSoundEffect", { Frequency = q.hz, Depth = q.pr, Duty = .5, Priority = 0 }, sg); for i, e in q.s do local o = n("Sound", { Name = "s" .. i, SoundId = "rbxassetid://" .. e[1], Looped = true, PlaybackSpeed = e[2], Volume = e[3], SoundGroup = sg }, sg); if e[5] > 0 then pcall(function() o.PlaybackRegionsEnabled = true; o.LoopRegion = NumberRange.new(e[4], e[5]); o.PlaybackRegion = NumberRange.new(e[4], e[5]) end) end; x.s[i] = o end end; kit[nom] = x end
	game:GetService("RunService").Heartbeat:Connect(M.paso)
end
-- la llama el aura cada cuadro: distancia de la cámara al pecho, cuánta aura hay (0 a 1) y de qué clase
function M.pon(d, I, clase) obj.d = d; obj.I = I; obj.k = DE[clase] or "azul"; ult = os.clock() end
function M.cuanto(d) local x = clamp((M.LEJOS - d) / (M.LEJOS - M.CERCA), 0, 1); return x ^ 1.6 end
function M.paso(dt)
	local I = os.clock() - ult < .5 and obj.I or 0; if I > antes + .02 then golpe = max(golpe, min(I * .6, .6)) end; antes = I; golpe *= exp(-1.6 * dt); local x = M.cuanto(obj.d); nivel += (x - nivel) * (1 - exp(-9 * dt))
	for nom, q in kit do local v = nom == obj.k and I * (nivel + golpe * .5 * (.35 + .65 * nivel)) * M.vol or 0; q.v += (v - q.v) * (1 - exp(-(v > q.v and 10 or 5) * dt)); if q.v < .003 and v <= 0 then q.v = 0; if q.on then q.on = false; for _, o in q.s do o:Stop() end end; if q.sg.Volume ~= 0 then q.sg.Volume = 0 end; continue end
		if not q.on then q.on = true; for i, o in q.s do o:Play() end end; q.sg.Volume = q.v; q.eq.HighGain = -14 * (1 - nivel) ^ 1.2; q.eq.LowGain = -5 * (1 - nivel) end -- de cerca se abren los agudos (chispas) y los graves (retumbe)
end
return M
