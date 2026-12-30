--!optimize 2
-- Smear.luau · el barrido del golpe: el MISMO bloque, del mismo color, pasado por donde estuvo en los últimos ,05 s.
-- No es una estela de luz: dura 2 o 3 cuadros y sólo aparece si la punta corrió de verdad (más de 1,45 studs entre cuadros de 60).
--   local s = Smear.nuevo(raiz)   ·   en cada cuadro:  s:paso(k, cframeDelBloque, largo, color, dt)     k = 3 brazo D, 4 brazo I, 5 y 6 piernas
local S = {} S.__index = S
local UMBRAL, CUANTO, TROZOS = 1.45, .05, 5
function S.nuevo(padre: Instance?) return setmetatable({ q = {}, pz = {}, padre = padre or workspace }, S) end
local function bloque(s, k, j)
	local n = k * 10 + j local p = s.pz[n]
	if not p then p = Instance.new("Part") p.Name = "Barrido" p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.CastShadow = false p.Material = Enum.Material.SmoothPlastic p.TopSurface = Enum.SurfaceType.Smooth p.BottomSurface = Enum.SurfaceType.Smooth p.Parent = s.padre s.pz[n] = p end
	return p
end
function S:paso(k: number, cf: CFrame, largo: number, color: Color3, dt: number)
	local L = self.q[k] if not L then L = {} self.q[k] = L end
	for _, o in L do o.t += dt end table.insert(L, 1, { c = cf, l = largo, t = 0 }) while #L > 12 do table.remove(L) end
	local function punta(o) return (o.c * CFrame.new(0, -o.l, 0)).Position end
	local i = 1 while L[i + 1] and L[i + 1].t <= CUANTO do i += 1 end
	local vel = if L[2] then (punta(L[1]) - punta(L[2])).Magnitude / math.max(dt * 60, .2) else 0
	local si = vel > UMBRAL and i > 1
	for j = 1, TROZOS do
		if si then
			local x = j / TROZOS * (i - 1) local a, b = L[1 + math.floor(x)], L[math.min(i, 2 + math.floor(x))]
			local c = a.c:Lerp(b.c, x % 1) local f = 1 - j / (TROZOS + 1)
			local p = bloque(self, k, j) p.Size = Vector3.new(.98 * f + .1, a.l * 2 * (.75 + .25 * f), .98 * f + .1) p.CFrame = c * CFrame.new(0, -a.l * (1 - (.75 + .25 * f)), 0) p.Color = color p.Transparency = .1 + .13 * j
		else local p = self.pz[k * 10 + j] if p and p.Transparency < 1 then p.Transparency = 1 end end
	end
end
function S:limpia() for _, p in self.pz do p.Transparency = 1 end table.clear(self.q) end
return S
