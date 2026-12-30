--!optimize 2
-- Volumetrica.luau · haces de sol y sombras CON CUERPO en el aire. Una grilla clavada en el mundo tira rayos hacia el sol: donde llega nace un haz, donde algo
-- lo tapa el haz se corta ahí y abajo queda la franja oscura. Sólo con la barra de gráficos al máximo, y descansa 25 s si el equipo baja de 42 cuadros.
--   Volumetrica.iniciar({ cinta = "rbxassetid://…" })   ·   cada cuadro: Volumetrica.paso(dt, posDelJugador, cam, sola)     sola = 0..1 (nublado .35, lluvia .12)
-- La cinta es una imagen de bordes suaves (scripts/atlas/llamas.py la pinta como cinta.png). Los rayos se reparten: 9 por cuadro.
local M = { MAXI = 10, PASO = 12, ALCANCE = 74, ANCHO = 11, rayos = 0 }
local Li = game:GetService("Lighting")
local V, CF, NS, NK = Vector3.new, CFrame.new, NumberSequence.new, NumberSequenceKeypoint.new
local floor, clamp, max, min, exp, sin = math.floor, math.clamp, math.max, math.min, math.exp, math.sin
local LEJ, TOPE, ESC = CF(0, -260, 0), .30, 30
local HAZ, SOM = {}, {}
for i = 0, ESC do local a = TOPE * i / ESC
	HAZ[i] = NS({ NK(0, 1), NK(.035, 1 - a * .85), NK(.16, 1 - a), NK(.5, 1 - a * .62), NK(1, 1) }) -- nace en lo que toca la luz y se pierde hacia el cielo
	SOM[i] = NS({ NK(0, 1), NK(.10, 1 - a * .8), NK(.6, 1 - a), NK(.95, 1 - a * .9), NK(1, 1) }) -- nace en lo que tapa y se apoya en el piso
end
local function ss(a, b, x) x = clamp((x - a) / (b - a), 0, 1) return x * x * (3 - 2 * x) end
local function azar(i, j, k) local x = sin(i * 127.1 + j * 311.7 + (k or 0) * 74.7) * 43758.5453 return x - floor(x) end
local caja, C, mapa, S, K, cinta, prm = nil, {}, {}, nil, 0, "", RaycastParams.new()
function M.iniciar(o) o = o or {} cinta = o.cinta or "" prm.FilterType = Enum.RaycastFilterType.Exclude prm.FilterDescendantsInstances = o.ignora or {} end
local function rayo(n)
	local p = Instance.new("Part") p.Name = n p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.CFrame = LEJ p.Parent = caja
	local a, b = Instance.new("Attachment"), Instance.new("Attachment") a.Parent = p b.Parent = p
	local h = Instance.new("Beam") h.Attachment0 = a h.Attachment1 = b h.FaceCamera = true h.Segments = 6 h.CurveSize0 = 0 h.CurveSize1 = 0 h.LightInfluence = 0 h.TextureMode = Enum.TextureMode.Stretch h.TextureLength = 1 h.TextureSpeed = 0 h.Texture = cinta h.Enabled = false h.Parent = p
	return { p = p, b = b, h = h, n = -1 }
end
local function pone(q, a, b, w0, w1) if q.x and (q.x - a).Magnitude < .06 and (q.y - b).Magnitude < .06 then return end q.x = a q.y = b q.p.CFrame = CF(a) q.b.Position = b - a q.h.Width0 = w0 q.h.Width1 = w1 end
local function fuerza(q, k, T) local n = clamp(floor(k / TOPE * ESC + .5), 0, ESC) if q.n == n then return end q.n = n if n == 0 then q.h.Enabled = false return end q.h.Transparency = T[n] q.h.Enabled = true end
local function arma()
	if caja then return end caja = Instance.new("Folder") caja.Name = "LuzVolumen" caja.Parent = workspace
	for _ = 1, 84 do C[#C + 1] = { l = rayo("Haz"), s = rayo("Sombra"), kl = 0, ks = 0 } end
end
local function mide(o, L) -- ¿el sol ve este punto del piso? si no, ¿entre qué alturas le tapan la luz?
	M.rayos += 1 local r = workspace:Raycast(o.g + V(0, .25, 0), S * L, prm)
	if not r then o.luz = true o.a = o.g o.som = nil return end
	M.rayos += 1 local r2 = workspace:Raycast(o.g + S * L, S * -(L - .1), prm) -- del cielo para abajo: el techo de lo que tapa
	o.luz = false o.a = if r2 then r2.Position else r.Position o.som = if r.Distance > 1.2 then r.Position else nil
end
local function cerca(a, b, p) local d = b - a local m = d:Dot(d) local t = m > 0 and clamp((p - a):Dot(d) / m, 0, 1) or 0 return (a + d * t - p).Magnitude end
local function reparte(cx, cz, y)
	local q, k = {}, math.ceil(M.ALCANCE / M.PASO)
	for i = -k, k do for j = -k, k do local d = math.sqrt(i * i + j * j) * M.PASO if d <= M.ALCANCE then q[#q + 1] = { cx + i, cz + j, d } end end end
	table.sort(q, function(a, b) return a[3] < b[3] end)
	local vive = {} for i = 1, min(#q, #C) do vive[q[i][1] .. "," .. q[i][2]] = q[i] end
	local libre = {} for _, o in C do if o.c and vive[o.c] and o.y == y then vive[o.c] = nil else if o.c then mapa[o.c] = nil end o.c = nil libre[#libre + 1] = o end end
	for c, z in vive do local o = table.remove(libre) if not o then break end o.c = c o.y = y o.ix, o.iz = z[1], z[2] o.g = V((z[1] + (azar(z[1], z[2]) - .5) * .7) * M.PASO, y, (z[2] + (azar(z[1], z[2], 1) - .5) * .7) * M.PASO) o.v = .65 + .7 * azar(z[1], z[2], 2) o.luz = nil o.kl = 0 o.ks = 0 mapa[c] = o end
end
-- la luz se ve en el BORDE entre sol y sombra; en medio de un campo pelado no hay haces
local function borde(o) local n, d = 0, 0 for _, q in { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } do local x = mapa[(o.ix + q[1]) .. "," .. (o.iz + q[2])] if x and x.luz ~= nil then n += 1 if x.luz ~= o.luz then d += 1 end end end return if n > 0 then min(1, d / n * 2) else 0 end
local function nivel() if M.fija then return M.fija end local q = 0 pcall(function() q = UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value end) return q end
local fps, tn, niv, malo, freno, ult, i1, on = 60, 0, 0, 0, 0, nil, 0, false
function M.paso(dt: number, pj: Vector3, cam: Camera, sola: number?)
	fps += (1 / max(dt, .001) - fps) * min(1, dt * 1.5) tn -= dt freno = max(0, freno - dt)
	if tn <= 0 then tn = 1 niv = nivel() malo = if fps < 42 then malo + 1 else 0 if malo >= 4 and not M.fija then freno = 25 malo = 0 end end
	local o, dir = cam.CFrame.Position, Li:GetSunDirection()
	local q = if niv >= M.MAXI and freno <= 0 and dir.Y >= .12 then (sola or 1) else 0
	K += (q - K) * (1 - exp(-2.2 * dt)) M.k = K
	if K < .02 and q == 0 then if on then on = false for _, x in C do x.kl = 0 x.ks = 0 fuerza(x.l, 0, HAZ) fuerza(x.s, 0, SOM) end end return end
	arma() on = true
	if not S or S:Dot(dir) < .9995 then S = dir.Unit for _, x in C do x.luz = nil end end
	local luz, som = ColorSequence.new(Li.ColorShift_Top:Lerp(Color3.fromRGB(255, 232, 190), .9)), ColorSequence.new(Color3.fromRGB(24, 32, 56))
	if M.col ~= Li.ColorShift_Top then M.col = Li.ColorShift_Top for _, x in C do x.l.h.Color = luz x.l.h.LightEmission = .55 x.s.h.Color = som x.s.h.LightEmission = 0 end end
	local y = floor((pj.Y - 3) / 3 + .5) * 3 local mir = cam.CFrame.LookVector local h = V(mir.X, 0, mir.Z) h = if h.Magnitude > .05 then h.Unit else V(0, 0, -1)
	local ce = o + h * M.ALCANCE * .62 local cx, cz = floor(ce.X / M.PASO + .5), floor(ce.Z / M.PASO + .5) local c = cx .. "," .. cz .. "," .. y if c ~= ult then ult = c reparte(cx, cz, y) end
	local L = min(150, 78 / max(S.Y, .3)) M.rayos = 0
	for _ = 1, 9 do i1 = i1 % #C + 1 local x = C[i1] if x.c then mide(x, L) end end
	for _, x in C do if x.c and x.luz == nil then mide(x, L) if M.rayos > 34 then break end end end
	local m = max(0, mir:Dot(S)) local fase = (.46 + m * m * m + .16 * max(0, -mir:Dot(S))) * K -- contra el sol se ve mucho más: así dispersa el aire
	local a, A1 = 1 - exp(-5 * dt), M.ANCHO
	for _, x in C do
		if x.c and x.luz ~= nil then
			local d = (V(x.g.X, 0, x.g.Z) - V(ce.X, 0, ce.Z)).Magnitude local f = (1 - ss(M.ALCANCE * .55, M.ALCANCE * .98, d)) * fase local e = borde(x) local tope = x.a + S * L * .8
			local kl = f * x.v * (if x.luz then .10 + .20 * e else .07 + .13 * e) * ss(A1 * .45, A1 * 1.5, cerca(x.a, tope, o)) -- a menos de medio ancho de la cámara se apaga: si no, lava la pantalla
			x.kl += (kl - x.kl) * a pone(x.l, x.a, tope, A1 * .9, A1 * 1.25) fuerza(x.l, x.kl, HAZ)
			local ks = 0 if x.som then ks = f * (.09 + .26 * e) * ss(A1 * .4, A1 * 1.3, cerca(x.som, x.g, o)) pone(x.s, x.som, x.g, A1 * 1.05, A1 * 1.05) end
			x.ks += (ks - x.ks) * a fuerza(x.s, x.ks, SOM)
		else fuerza(x.l, 0, HAZ) fuerza(x.s, 0, SOM) end
	end
end
return M
