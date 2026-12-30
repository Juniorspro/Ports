-- LUZ VOLUMÉTRICA (sólo con la barra de gráficos al máximo): haces de sol con cuerpo y sombras con cuerpo.
-- Una grilla clavada en el mundo tira rayos hacia el sol. Donde llega la luz nace un haz; donde algo la tapa (edificio, árbol, auto, persona) el haz se corta
-- ahí mismo y abajo queda la franja de sombra en el aire. Otra grilla chica, alrededor del jugador, hace lo mismo con su cuerpo.
local M = {}
local W, Li = workspace, game:GetService("Lighting")
local V, CF, C3 = Vector3.new, CFrame.new, Color3.fromRGB
local NS, NK = NumberSequence.new, NumberSequenceKeypoint.new
local floor, clamp, max, min, abs, exp, sin = math.floor, math.clamp, math.max, math.min, math.abs, math.exp, math.sin
local CINTA = "rbxassetid://106007393804060" -- la cinta de bordes suaves que ya usa el juego
local LEJ = CF(0, -260, 0)
local MAXI = 10 -- la barra de gráficos entera
local G1, R1, A1 = 12, 74, 11 -- grilla grande: paso, alcance y ancho del haz
local G2, N2, A2 = 2.1, 3, 2.3 -- grilla chica alrededor del cuerpo
local D, S, caja, Ci
local lej, cer, K = {}, {}, 0 -- piezas de cada grilla · K: cuánto está prendido
M.luz, M.sombra, M.rayos = 0, 0, 0
local function ss(a, b, x) x = clamp((x - a) / (b - a), 0, 1) return x * x * (3 - 2 * x) end
local function azar(i, j, k) local x = sin(i * 127.1 + j * 311.7 + (k or 0) * 74.7) * 43758.5453 return x - floor(x) end
-- la opacidad va en 30 escalones ya hechos: no se arma nada por cuadro
local ESC = 30 local TOPE = .30
local HAZ, SOM = {}, {}
for i = 0, ESC do
	local a = TOPE * i / ESC
	HAZ[i] = NS({ NK(0, 1), NK(.035, 1 - a * .85), NK(.16, 1 - a), NK(.5, 1 - a * .62), NK(1, 1) }) -- nace en lo que toca la luz y se pierde hacia el cielo
	SOM[i] = NS({ NK(0, 1), NK(.10, 1 - a * .8), NK(.6, 1 - a), NK(.95, 1 - a * .9), NK(1, 1) }) -- nace en lo que tapa y se apoya en el suelo
end
local function rayo(n)
	local p = Instance.new("Part") p.Name = n p.Size = V(.1, .1, .1) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.CFrame = LEJ p.Parent = caja
	local a, b = Instance.new("Attachment"), Instance.new("Attachment") a.Parent = p b.Parent = p
	local h = Instance.new("Beam") h.Attachment0 = a h.Attachment1 = b h.FaceCamera = true h.Segments = 6 h.CurveSize0 = 0 h.CurveSize1 = 0 h.LightInfluence = 0 h.TextureMode = Enum.TextureMode.Stretch h.TextureLength = 1 h.TextureSpeed = 0 h.Texture = CINTA h.Enabled = false h.Parent = p
	return { p = p, b = b, h = h, n = -1 }
end
local function celda() return { l = rayo("Haz"), s = rayo("Sombra"), kl = 0, ks = 0, tl = 0, ts = 0 } end
local function pone(q, a, b, w0, w1) if q.x and (q.x - a).Magnitude < .06 and (q.y - b).Magnitude < .06 then return end q.x = a q.y = b q.p.CFrame = CF(a) q.b.Position = b - a if q.w ~= w0 then q.w = w0 q.h.Width0 = w0 q.h.Width1 = w1 end end
local function fuerza(q, k, T) local n = clamp(floor(k / TOPE * ESC + .5), 0, ESC) if q.n == n then return end q.n = n if n == 0 then q.h.Enabled = false return end q.h.Transparency = T[n] q.h.Enabled = true end
local cs, cl = nil, nil
local function pinta(luz, som) if cs ~= som then cs = som local q = ColorSequence.new(som) for _, T in { lej, cer } do for _, o in T do o.s.h.Color = q o.s.h.LightEmission = 0 end end end if cl ~= luz then cl = luz local q = ColorSequence.new(luz) for _, T in { lej, cer } do for _, o in T do o.l.h.Color = q o.l.h.LightEmission = .55 end end end end
local function nivel() if M.fija then return M.fija end local q = 0 pcall(function() q = UserSettings():GetService("UserGameSettings").SavedQualityLevel.Value end) return q end
function M.armar(d)
	D = d Ci = require(game:GetService("ReplicatedStorage").Ciudad.Ciudad) caja = Instance.new("Folder") caja.Name = "LuzVolumen" caja.Parent = W

end

local function arma() -- las piezas nacen la primera vez que alguien pone los gráficos al máximo
	if M.hecho then return end M.hecho = true
	for _ = 1, 84 do lej[#lej + 1] = celda() end for _ = 1, (N2 * 2 + 1) ^ 2 do cer[#cer + 1] = celda() end
	pcall(function() local e = Instance.new("SunRaysEffect") e.Name = "RayosDeSol" e.Intensity = 0 e.Spread = .55 e.Parent = Li M.sol = e end)
	local p = Instance.new("Part") p.Name = "Motas" p.Size = V(9, 5, 9) p.Transparency = 1 p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.CFrame = LEJ p.Parent = caja
	local e = Instance.new("ParticleEmitter") e.Enabled = false e.Texture = "rbxasset://textures/particles/smoke_main.dds" e.Lifetime = NumberRange.new(3.5, 6) e.Speed = NumberRange.new(.1, .5) e.SpreadAngle = Vector2.new(180, 180) e.Size = NS({ NK(0, .05), NK(.5, .10), NK(1, .05) }) e.Transparency = NS({ NK(0, 1), NK(.3, .45), NK(.7, .5), NK(1, 1) }) e.LightEmission = .6 e.LightInfluence = 0 e.Color = ColorSequence.new(C3(255, 240, 208)) e.Acceleration = V(.05, .03, 0) e.Parent = p
	M.mo = { p = p, e = e, t = 0 }
end
-- un punto del piso: ¿lo ve el sol? Si no, ¿a qué altura le tapan la luz, de los dos lados? La ciudad se mira con sus propias cajas de choque; la gente, como cápsulas
local LI, LC, CU = {}, {}, {} -- cajas lejanas, cajas pegadas al jugador, gente
local function cruza(g, q, L) -- distancia sobre el rayo donde toca a una persona (o nada)
	local o = q[1] - g local t = clamp(o:Dot(S), 0, L) local e = S.Y local y = clamp((g.Y + S.Y * t), q[1].Y - q[3], q[1].Y + q[3]) local c = V(q[1].X, y, q[1].Z) t = clamp((c - g):Dot(S), 0, L) y = clamp(g.Y + S.Y * t, q[1].Y - q[3], q[1].Y + q[3]) c = V(q[1].X, y, q[1].Z)
	local d = (g + S * t - c).Magnitude if d < q[2] and t > .3 then return t - math.sqrt(q[2] * q[2] - d * d) * .7, t + math.sqrt(q[2] * q[2] - d * d) * .7 end return nil
end
local COP, tamA = {}, {} -- copas de árbol: elipsoides (el choque del árbol es sólo el tronco, pero la sombra la hace la copa)
local function elipse(g, q, L)
	local r, h = q[2], q[3] local o = V((g.X - q[1].X) / r, (g.Y - q[1].Y) / h, (g.Z - q[1].Z) / r) local d = V(S.X / r, S.Y / h, S.Z / r) local a, b, c = d:Dot(d), o:Dot(d), o:Dot(o) - 1 local k = b * b - a * c if k <= 0 then return nil end k = math.sqrt(k) local t0, t1 = (-b - k) / a, (-b + k) / a if t1 < .5 or t0 > L then return nil end return max(t0, 0), min(t1, L)
end
local function copas(ce, r)
	table.clear(COP) local ok, l = pcall(Ci.cercanos, ce, r) if not ok then return end
	for _, q in l do if #COP >= 26 then break end if Ci.esArbol(q.n) then local t = tamA[q.n] if t == nil then local ok2, b = pcall(Ci.cajaObj, q.n) if ok2 and b and b[1] then local e = (b[2] - b[1]) * 3 t = { max(e.X, e.Y) * .40, e.Z } tamA[q.n] = t end end if t and t[2] > 7 then COP[#COP + 1] = { q.p + V(0, t[2] * .64, 0), t[1], t[2] * .34 } end end end M.copas = #COP
end
local function mide(o, L, gente)
	local LI = if gente then LC else LI
	local g = o.g M.rayos += 1 local t0, t1 = nil, nil
	if LI[1] then
		local si, _, cj, x = D.Ch.rayo(LI, g + V(0, .25, 0), S * L)
		if si then o.cj = cj t0 = (x or 0) * L M.rayos += 1 local si2, _, _, x2 = D.Ch.rayo(LI, g + S * L, S * -(L - .1)) t1 = if si2 then L - (x2 or 0) * L else L end
	end
	if gente then for _, q in CU do local a, b = cruza(g, q, L) if a then if not t0 or a < t0 then t0 = max(a, 0) end if not t1 or b > t1 then t1 = b end end end end
	for _, q in COP do local a, b = elipse(g, q, L) if a then if not t0 or a < t0 then t0 = a end if not t1 or b > t1 then t1 = b end end end
	if not t0 then o.luz = true o.a = g o.som = nil return end
	o.luz = false o.a = g + S * min(t1, L) o.som = if t0 > (if gente then .5 else 1.2) then g + S * t0 else nil
end
local function cerca(a, b, p) local d = b - a local m = d:Dot(d) local t = m > 0 and clamp((p - a):Dot(d) / m, 0, 1) or 0 return (a + d * t - p).Magnitude end
local tl_ = 0 local mapa, i1, i2, ultC = {}, 0, 0, nil
local function reparte(cx, cz, y, f) -- qué celdas del mundo se ven ahora; las que siguen adentro no se tocan
	local quiero, n = {}, 0 local k = math.ceil(R1 / G1)
	for i = -k, k do for j = -k, k do local x, z = cx + i, cz + j local d = math.sqrt(i * i + j * j) * G1 if d <= R1 then n += 1 quiero[n] = { x, z, d } end end end
	table.sort(quiero, function(a, b) return a[3] < b[3] end) local vive = {} for q = 1, min(n, #lej) do vive[quiero[q][1] .. "," .. quiero[q][2]] = quiero[q] end
	local libre = {} for _, o in lej do if o.c and vive[o.c] and o.y == y then vive[o.c] = nil else if o.c then mapa[o.c] = nil end o.c = nil libre[#libre + 1] = o end end
	for c, q in vive do local o = table.remove(libre) if not o then break end o.c = c o.y = y o.ix, o.iz = q[1], q[2] o.g = V((q[1] + (azar(q[1], q[2]) - .5) * .7) * G1, y, (q[2] + (azar(q[1], q[2], 1) - .5) * .7) * G1) o.v = .65 + .7 * azar(q[1], q[2], 2) o.luz = nil o.kl = 0 o.ks = 0 mapa[c] = o end
end
local function borde(o) local n, d = 0, 0 for _, q in { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } do local x = mapa[(o.ix + q[1]) .. "," .. (o.iz + q[2])] if x and x.luz ~= nil then n += 1 if x.luz ~= o.luz then d += 1 end end end return if n > 0 then min(1, d / n * 2) else 0 end
local function apaga() for _, T in { lej, cer } do for _, o in T do o.kl = 0 o.ks = 0 fuerza(o.l, 0, HAZ) fuerza(o.s, 0, SOM) end end if M.sol then M.sol.Intensity = 0 end end
local fps, tn, niv, malo, freno, yr = 60, 0, 0, 0, 0, 0
local CL = { sol = 1, real = 1, pintado = 1, niebla = .8, nublado = .35, lluvia = .12, tormenta = .06 }
function M.paso(dt, s, cam)
	fps += (1 / max(dt, .001) - fps) * min(1, dt * 1.5) tn -= dt freno = max(0, freno - dt) if tn <= 0 then tn = 1 niv = nivel() malo = if fps < 42 then malo + 1 else 0 if malo >= 4 and not M.fija then freno = 25 malo = 0 end end -- si al teléfono no le da, descansa solo
	local o = cam.CFrame.Position local cl = D and D.X and D.X.JuegoClima local cn = M.clima or cl and cl.cual or "sol"
	local si = niv >= MAXI and freno <= 0 and o.Y < 240 and o.Y > -20
	local dir = Li:GetSunDirection() if si and dir.Y < .12 then si = false end
	local q = si and (CL[cn] or .7) or 0 K += (q - K) * (1 - exp(-2.2 * dt)) if K < .02 and q == 0 then if M.on then M.on = false apaga() end return end
	arma() M.on = true
	if not S or S:Dot(dir) < .9995 then S = dir.Unit for _, x in lej do x.luz = nil end end
	pinta(Li.ColorShift_Top:Lerp(C3(255, 232, 190), .9), C3(24, 32, 56))
	-- el piso de referencia: el del jugador si está parado, si no el de abajo
	if s.est == "suelo" then yr = floor(s.p.Y / 3 + .5) * 3 elseif not s.p or s.p.Y < yr then yr = floor(s.p.Y / 3) * 3 elseif s.p.Y > yr + 60 then yr = max(0, yr - 3) end
	local mir = cam.CFrame.LookVector local h = V(mir.X, 0, mir.Z) h = h.Magnitude > .05 and h.Unit or V(0, 0, -1)
	local ce = o + h * R1 * .62 local cx, cz = floor(ce.X / G1 + .5), floor(ce.Z / G1 + .5) local c = cx .. "," .. cz .. "," .. yr if c ~= ultC then ultC = c reparte(cx, cz, yr) end
	local L = min(150, 78 / max(S.Y, .3)) M.rayos = 0
	tl_ = tl_ - dt if tl_ <= 0 then tl_ = .4 local ok, l = pcall(D.Ch.cerca, D.w, V(ce.X, yr + 24, ce.Z) + S * V(28, 0, 28), R1 + 30) LI = {} if ok then for _, b in l do if b.nombre ~= "Muro" then LI[#LI + 1] = b end end end local ok2, l2 = pcall(D.Ch.cerca, D.w, s.p + S * 7, 11) LC = {} if ok2 then for _, b in l2 do if b.nombre ~= "Muro" then LC[#LC + 1] = b end end end M.cajas = #LI copas(V(ce.X, yr, ce.Z), R1 + 20) end
	table.clear(CU) CU[1] = { s.p + V(0, 2.6, 0), 1.15, 1.9 } local La = D.Ladrones if La and La.T then for _, x in La.T do if #CU >= 9 then break end if x.p and x.visto and (x.p - s.p).Magnitude < 16 then CU[#CU + 1] = { x.p + V(0, 2.6, 0), 1.15, 1.9 } end end end
	local ok, Ca = pcall(function() return D.X.JuegoOculto.PE.pistolero.yegua() end) if ok and Ca then CU[#CU + 1] = { Ca + V(0, 3.4, 0), 1.9, .9 } end
	for _ = 1, 9 do i1 = i1 % #lej + 1 local x = lej[i1] if x.c then mide(x, L) end end
	for _, x in lej do if x.c and x.luz == nil then mide(x, L) if M.rayos > 34 then break end end end
	-- contra el sol la luz se ve mucho más; de espaldas, apenas (así dispersa el aire de verdad)
	local m = max(0, mir:Dot(S)) local fase = (.46 + 1.0 * m * m * m + .16 * max(0, -mir:Dot(S))) * K local a = 1 - exp(-5 * dt) local nl, ns = 0, 0
	for _, x in lej do
		if x.c and x.luz ~= nil then
			local d = (V(x.g.X, 0, x.g.Z) - V(ce.X, 0, ce.Z)).Magnitude local f = (1 - ss(R1 * .55, R1 * .98, d)) * fase local e = borde(x) local tope = x.a + S * L * .8
			local kl = f * x.v * (if x.luz then .10 + .20 * e elseif (x.a - x.g):Dot(S) > L * .93 then 0 else .07 + .13 * e) * ss(A1 * .45, A1 * 1.5, cerca(x.a, tope, o)) x.kl += (kl - x.kl) * a pone(x.l, x.a, tope, A1 * .9, A1 * 1.25) fuerza(x.l, x.kl, HAZ) if x.kl > .01 then nl += 1 end
			local ks = 0 if x.som then ks = f * (.09 + .26 * e) * ss(A1 * .4, A1 * 1.3, cerca(x.som, x.g, o)) pone(x.s, x.som, x.g, A1 * 1.05, A1 * 1.05) end x.ks += (ks - x.ks) * a fuerza(x.s, x.ks, SOM) if x.ks > .01 then ns += 1 end
		else x.kl = 0 x.ks = 0 fuerza(x.l, 0, HAZ) fuerza(x.s, 0, SOM) end
	end
	-- el cuerpo del jugador también corta la luz
	local px, pz = floor((s.p.X + S.X * 1.2) / G2 + .5), floor((s.p.Z + S.Z * 1.2) / G2 + .5) local lado = N2 * 2 + 1 local L2 = 17
	local vez = (i2 + 1) % 3 i2 = vez local lej2 = (s.p - o).Magnitude
	for i = 0, #cer - 1 do
		local x = cer[i + 1] local gx, gz = px + i % lado - N2, pz + i // lado - N2 if x.ix ~= gx or x.iz ~= gz or x.y ~= s.p.Y then x.ix = gx x.iz = gz x.y = s.p.Y x.g = V((gx + (azar(gx, gz) - .5) * .5) * G2, s.p.Y + .05, (gz + (azar(gx, gz, 1) - .5) * .5) * G2) x.luz = nil end
		if x.luz == nil or i % 3 == vez then mide(x, L2, true) end
		local d = V(x.g.X - s.p.X, 0, x.g.Z - s.p.Z).Magnitude local f = (1 - ss(G2 * 1.4, G2 * 3.3, d)) * fase * (1 - ss(26, 40, lej2)) local tope = x.a + S * L2 * .7
		local kl = f * (.030 + .03 * azar(gx, gz, 2)) * ss(1.5, 4, cerca(x.a, tope, o)) x.kl += (kl - x.kl) * a * 1.0 pone(x.l, x.a, tope, A2 * .8, A2 * 1.3) fuerza(x.l, x.kl, HAZ)
		local ks = 0 if x.som then ks = f * .22 * ss(1.5, 4, cerca(x.som, x.g, o)) pone(x.s, x.som, x.g, A2, A2) end x.ks += (ks - x.ks) * min(1, a * 2) fuerza(x.s, x.ks, SOM)
	end
	M.lej = lej M.luz, M.sombra = nl, ns if M.sol then M.sol.Intensity = .05 * K end
	local mo = M.mo mo.t -= dt if mo.t <= 0 then mo.t = .10 local x = lej[math.random(#lej)] if x.c and x.luz and (x.g - o).Magnitude < 46 then mo.p.CFrame = CF(x.g + S * (2 + 9 * math.random())) mo.e:Emit(2) end end
end
return M
