--!optimize 2
-- Aura.luau · fuego que RODEA el cuerpo: un anillo de fogatas anchas clavadas en el mundo, no un dibujo atrás del personaje.
-- Lo que lo hace leer bien:
--   · la altura depende de dónde está cada fogata respecto de la cámara: atrás 1, costados .87, adelante .15 a .20. La cara y las manos quedan libres.
--   · cada placa gira sobre su propio eje vertical (y:Cross(haciaLaCámara)) y se queda en su lugar: no sigue la cámara ni cruza el cuerpo.
--   · cada fogata tiene su reloj y su largo de vida. Dos vecinas nunca muestran el mismo dibujo.
--   · los colores van de hondo (atrás y abajo) a claro (corazón). El blanco es una hebra, no la llama entera.
--   · si la máquina no llega, se sacan fogatas de los costados; las de atrás son las últimas.
--   Aura.dibuja({ p = pieCFrame.Position, t = os.clock(), cam = cam.CFrame, estilo = Aura.ESTILOS.azul, k = 0..1, dt = dt })
-- Hojas: llama<familia>_1 … _4, dos dibujos de 512 × 1024 por hoja (scripts/atlas/llamas.py). Se llama entre Dibujo.ini() y Dibujo.fin().
local F = require(script.Parent:WaitForChild("Dibujo"))
local A = {}
local V, P = Vector3.new, Color3.fromRGB
local sin, cos, floor, clamp, pi = math.sin, math.cos, math.floor, math.clamp, math.pi
local function h(i, k) local x = sin(i * 127.1 + (k or 0) * 311.7) * 43758.5453 return x - floor(x) end
A.ESTILOS = {
	azul = { prefijo = "azul", n = 16, radio = 1.75, alto = 8.4, ancho = 5.2, ritmo = 1.15, tinte = P(255, 255, 255), luz = P(80, 136, 255), chispa = P(150, 206, 255), op = .82 },
	brasa = { prefijo = "brasa", n = 16, radio = 1.85, alto = 7.6, ancho = 5.6, ritmo = .95, tinte = P(255, 255, 255), luz = P(255, 110, 44), chispa = P(255, 196, 110), op = .85 },
	jade = { prefijo = "jade", n = 15, radio = 1.7, alto = 8.8, ancho = 4.8, ritmo = 1.3, tinte = P(255, 255, 255), luz = P(60, 210, 160), chispa = P(180, 255, 220), op = .8 },
}
local fps = 60
function A.dibuja(g)
	local e, t, k, cam = g.estilo or A.ESTILOS.azul, g.t, clamp(g.k or 1, 0, 1), g.cam
	if k < .02 then return end
	fps += (1 / math.max(g.dt or 1 / 60, .001) - fps) * .05
	local rico = clamp((fps - 24) / 26, .45, 1) -- 1 desde 50 cuadros por segundo
	local ojo = V(cam.Position.X - g.p.X, 0, cam.Position.Z - g.p.Z) ojo = if ojo.Magnitude > .1 then ojo.Unit else V(0, 0, 1)
	local desde = cam.LookVector.Y < -.8 -- casi cenital: la altura pareja, si no el anillo se ve cortado
	for i = 1, e.n do
		local a = (i + .45 * (h(i, 1) - .5)) / e.n * 2 * pi
		local d = V(cos(a), 0, sin(a))
		local f = -d:Dot(ojo) -- 1 atrás · 0 costado · -1 adelante
		if rico < .99 and f < .6 and h(i, 9) > rico then continue end
		local alto = if desde then .5 elseif f > 0 then .87 + .13 * f else .87 + (.87 - .17) * f
		alto = math.max(alto, .15) if f < -.35 and not desde then alto = math.min(alto, .2) end
		local vida = (.62 + .5 * h(i, 2)) / e.ritmo
		local x = t / vida + h(i, 3) local u = x - floor(x) local j = i + floor(x) * 17 % 997
		local cuadro = floor(u * 8) -- 8 dibujos por llama: nace, crece, se corta, se va
		local fam = 1 + floor(h(j, 4) * 3) % 3
		local r = e.radio * (.9 + .25 * h(j, 5)) local w = e.ancho * (.8 + .45 * h(j, 6)) * (.75 + .25 * k) * (if f < -.35 then .8 else 1)
		local l = e.alto * alto * (.82 + .36 * h(j, 7)) * (.3 + .7 * k)
		local pie = g.p + d * r + V(0, -.25, 0)
		local y = (V(0, 1, 0) + d * .10 + V(sin(t * 1.7 + i) * .05, 0, cos(t * 1.3 + i) * .05)).Unit
		local c = pie + y * l / 2 local n = cam.Position - c local x1 = y:Cross(n) if x1.Magnitude < .01 then continue end x1 = x1.Unit
		local op = e.op * k * clamp(sin(pi * clamp(u * 1.04, 0, 1)) * 2.2, 0, 1) * (if f < -.35 then .7 else 1)
		local esp = h(j, 8) < .5
		local rx = (cuadro % 2) * 512
		F.plano(e.prefijo .. "_llama" .. fam .. "_" .. (cuadro // 2 + 1), CFrame.fromMatrix(c, if esp then x1 else -x1, y, if esp then x1:Cross(y) else -x1:Cross(y)), w, l, { rx, 0, 512, 1024 }, e.tinte, 1 - op, 1.15)
	end
	for i = 1, floor(9 * rico) do -- brasas: salen del piso, se frenan y titilan
		local vida = .7 + .8 * h(i, 11) local x = t / vida + h(i, 12) local u = x - floor(x) local j = i + floor(x) * 31 % 997
		local a = h(j, 13) * 2 * pi local r = e.radio * (.8 + .7 * h(j, 14)) local y = e.alto * (.1 + .85 * (1 - (1 - u) ^ 2)) * (.6 + .5 * h(j, 15))
		local p0 = g.p + V(cos(a + u) * r, y, sin(a + u) * r) local s = V(-sin(a + u) * .1, .32 * (1 - u) + .06, cos(a + u) * .1)
		F.cinta(p0 - s, s * .5, p0 + s, s * .5, .02, .10 * (1 - u) * (.6 + .4 * sin(t * 30 + i * 4)), e.chispa, 1 - k * (1 - u))
	end
	F.luz(g.p - ojo * 1.6 + V(0, 1.2, 0), e.luz, .5 * k * (.9 + .1 * sin(t * 9)), 9)
end
return A
