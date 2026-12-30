--!optimize 2
-- Polvo.luau · tierra y humo que PESAN. Tres cosas que se confunden y son distintas:
--   golpe seco   → aro bajo que corre por el piso y se frena (0,5 s) + cascotes con arco
--   arrastre     → bocanadas que nacen donde pasó el pie y quedan atrás
--   humo         → sube, se abre y se deshace por huecos; nunca se apaga parejo
-- Se pide entre Dibujo.ini() y Dibujo.fin(); usa las hojas <juego>_humo de scripts/atlas/golpes.py teñidas con el color del suelo.
local F = require(script.Parent:WaitForChild("Dibujo"))
local M = {}
local V, P = Vector3.new, Color3.fromRGB
local sin, cos, floor, clamp, pi = math.sin, math.cos, math.floor, math.clamp, math.pi
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
local function sale(u) return 1 - (1 - clamp(u, 0, 1)) ^ 3 end
local function bocanada(j, p, r, u, cam, c, op, jg)
	local k = clamp(floor(u * 8), 0, 7) local y = V(0, 1, 0) local n = cam.Position - p n = V(n.X, n.Y * .5, n.Z) if n.Magnitude < .01 then return end n = n.Unit
	local x1 = y:Cross(n) if x1.Magnitude < .01 then return end x1 = x1.Unit local g = CFrame.Angles(0, 0, h(j, 9) * 6.28 + u * (h(j, 8) - .5))
	F.plano(jg .. "_humo_" .. (k // 4 + 1), CFrame.fromMatrix(p, x1, n:Cross(x1), n) * g, r, r, { k % 2 * 512, k % 4 // 2 * 512, 512, 512 }, c, 1 - op, 1)
end
-- p: punto del piso · u: segundos desde el golpe · fz: fuerza (1 = caída de un cuerpo)
function M.golpe(p: Vector3, u: number, fz: number, cam: CFrame, color: Color3?, sem: number?, jg: string?)
	if u < 0 or u > 1.4 then return end
	local c, s, jg = color or P(150, 138, 122), sem or 1, jg or "azul"
	local n = floor(8 + 5 * fz)
	for i = 1, n do
		local T = .55 + .55 * h(i, s) local x = u / T if x >= 1 then continue end
		local a = (i + .6 * h(i, s + 1)) / n * 2 * pi local r = (.8 + 4.2 * sale(x * 1.2)) * fz * (.7 + .5 * h(i, s + 2))
		local t = (1.1 + 2.6 * sale(x)) * fz ^ .6 * (.7 + .5 * h(i, s + 3)) bocanada(i + s * 13, p + V(cos(a) * r, t * .28, sin(a) * r), t, .15 + .85 * x, cam, c, .62 * (1 - x) ^ .8, jg)
	end
	for i = 1, floor(5 + 6 * fz) do -- cascotes: salen ya, giran y caen con g de verdad
		local a = h(i, s + 4) * 2 * pi local v, vy = (5 + 9 * h(i, s + 5)) * fz ^ .5, (9 + 12 * h(i, s + 6)) * fz ^ .5 local y = vy * u - 49 * u * u if y < 0 or u > .9 then continue end
		local z = (.10 + .22 * h(i, s + 7)) * fz ^ .5 F.forma("bloque", CFrame.new(p + V(cos(a) * v * u, y + z / 2, sin(a) * v * u)) * CFrame.Angles(u * 9 * h(i, 1), u * 7, i), V(z, z * .8, z * 1.2), c:Lerp(P(70, 62, 56), .4), 0, Enum.Material.Slate)
	end
end
-- arrastre: llamar en cada cuadro con el recorrido del pie. L = { { p = Vector3, t = segundo } … } (últimos ,6 s)
function M.arrastre(L, t: number, cam: CFrame, fz: number?, color: Color3?, jg: string?)
	for i, q in L do local x = (t - q.t) / .6 if x >= 0 and x < 1 then local r = (.5 + 1.5 * sale(x)) * (fz or 1) bocanada(i, q.p + V(h(i, 1) - .5, r * .3 + .4 * x, h(i, 2) - .5), r, .2 + .8 * x, cam, color or P(150, 138, 122), .5 * (1 - x), jg or "azul") end end
end
return M
