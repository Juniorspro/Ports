--!optimize 2
-- EL PRADO de los recuerdos de GOJO: lomas, árbol grande en flor, cerco viejo, piedras, pasto y flores de verdad, con el sol bajo de frente
local Pl = require(script.Parent.Parent:WaitForChild("Ippo"):WaitForChild("Platos"))
local V, CF, A, P = Vector3.new, CFrame.new, CFrame.Angles, Color3.fromRGB
local sin, cos, pi = math.sin, math.cos, math.pi
local h, pieza, cil, bola, ovalo, tubo, viga, vario, malla, foco = Pl.h, Pl.pieza, Pl.cil, Pl.bola, Pl.ovalo, Pl.tubo, Pl.viga, Pl.vario, Pl.malla, Pl.foco
local MT = Enum.Material local PAS, PIE, MAD, LIS, COR = MT.Grass, MT.Rock, MT.Wood, MT.SmoothPlastic, MT.Slate
local Y = 20 -- el suelo del prado
local function lejos(c, z, k) return c:Lerp(P(255, 196, 160), math.clamp(-z / 330, 0, .78) * (k or 1)) end
local function arbol(x, z, e, c1, c2, sem, copas) -- tronco torcido, ramas y copa en racimos con luz y sombra
	local p = V(x, Y - .3, z) local d = V(.10 * (h(sem, 1) - .5), 1, .10 * (h(sem, 2) - .5)) for i = 0, 5 do local q = p + (d + V(.16 * sin(i * 1.3 + sem), 0, .12 * cos(i * 1.7 + sem))) * 1.5 * e viga(p, q + V(0, .15, 0), (1.35 - .15 * i) * e, (1.25 - .15 * i) * e, vario(P(104, 74, 62), i + sem, 3, .2), COR, i * .5) p = q end
	for i = 0, 4 do local a = i * 1.257 + sem viga(V(x, Y + .5 * e, z), V(x + cos(a) * 1.7 * e, Y - .15, z + sin(a) * 1.7 * e), .45 * e, .5 * e, P(92, 66, 56), COR) end
	for i = 0, 6 do local a = i * .9 + sem local l = (3.2 + 1.8 * h(i + sem, 4)) * e local b = p - V(0, (1.6 + h(i, 5) * 2) * e, 0) viga(b, b + V(cos(a) * l, l * .55, sin(a) * l), .34 * e, .34 * e, P(98, 70, 60), COR) end
	for i = 1, copas do local a, r, y = i * 2.4 + sem, (1 - i / copas * .55) * 4.6 * e * (.45 + .6 * h(i + sem, 6)), (h(i + sem, 7) - .25) * 4.2 * e local s = (2.4 + 1.9 * h(i + sem, 8)) * e ovalo(CF(p + V(cos(a) * r, y + .8 * e, sin(a) * r)) * A(h(i, 9), h(i, 10) * 3, 0), V(s * 1.25, s * .92, s * 1.15), c1:Lerp(c2, math.clamp(y / (4 * e) + .4 + .3 * (h(i, 11) - .5), 0, 1)), PAS) end
	return p
end
Pl.suma("gojo", "prado", function()
	pieza(CF(0, Y - 1, -60), V(700, 2, 760), P(112, 154, 70), PAS)
	for i = 1, 30 do local z = -34 - 120 * h(i, 1) local x = (h(i, 2) - .5) * (60 - z * 1.7) local r = 14 + 26 * h(i, 3) ovalo(CF(x, Y - .6, z) * A(0, h(i, 4) * 3, 0), V(r * 1.8, 2.4 + 6 * h(i, 5) + math.max(0, -z - 30) * .07, r), lejos(P(110, 152, 68):Lerp(P(150, 180, 84), h(i, 6)), z, .8), PAS) end
	-- lomas y montañas, cada vez más tomadas por el color del cielo
	for c = 1, 3 do for i = -4, 4 do local z = -130 - 75 * c local r = 60 + 26 * h(i + c * 11, 21) ovalo(CF(i * (36 + 12 * c) + 20 * h(i, c), Y - 6, z), V(r * 2, (16 + 15 * c) * (1 + .7 * h(i + c * 9, 22)), 50), P(110, 130, 74):Lerp(P(198, 130, 142), c / 3 * .9):Lerp(P(255, 190, 160), .16 * c), if c == 1 then PAS else LIS) end end
	for i = 1, 26 do local x, z = (h(i, 31) - .5) * 230, -62 - 70 * h(i, 32) local e = 2.4 + 2.4 * h(i, 33) cil(CF(x, Y + e * .8, z), e * 2, e * .28, lejos(P(92, 66, 56), z), COR) for k = 0, 3 do ovalo(CF(x + (h(i * 5 + k, 34) - .5) * e * 1.5, Y + e * (2.1 + .7 * k * h(i + k, 35)), z + (h(i * 5 + k, 36) - .5) * e), V(e * 2.0, e * 1.6, e * 1.9) * (.8 + .4 * h(i * 5 + k, 37)), lejos(if i % 4 == 0 then P(248, 170, 190) else P(106, 148, 70):Lerp(P(172, 190, 92), h(i * 3 + k, 38)), z), PAS) end end
	arbol(15, -19, 1.25, P(244, 150, 180), P(255, 226, 232), 7, 60) arbol(-25, -34, 1.1, P(124, 164, 78), P(206, 220, 122), 3, 34) arbol(36, -40, 1.3, P(240, 146, 176), P(255, 222, 230), 5, 34)
	for i = 1, 90 do local a, r = h(i, 41) * 6.283, 7.5 * h(i, 42) ^ .5 pieza(CF(15 + cos(a) * r, Y + .03, -19 + sin(a) * r) * A(0, h(i, 43) * 6, .1 * h(i, 44)), V(.30, .02, .20), if i % 3 == 0 then P(255, 214, 222) else P(244, 160, 186), LIS, 0, 0, false) end -- pétalos al pie
	-- cerco viejo que cruza el campo
	for i = 0, 13 do local x = -34 + i * 5.2 local z = -11.5 - 3.4 * sin(i * .35) - i * .3 if i < 13 then local x2 = x + 5.2 local z2 = -11.5 - 3.4 * sin((i + 1) * .35) - (i + 1) * .3 for _, y in { .85, 1.65 } do viga(V(x, Y + y + .10 * (h(i, 51) - .5), z), V(x2, Y + y + .10 * (h(i, 52) - .5), z2), .13, .26, vario(P(150, 112, 84), i, 53, .3), MAD) end end viga(V(x, Y - .4, z), V(x + .14 * (h(i, 54) - .5), Y + 2.25, z), .30, .34, vario(P(128, 94, 72), i, 55, .3), MAD) end
	for i, q in { { -5.5, -7, 1.5 }, { -6.9, -6.4, .9 }, { 8.6, -7.8, 1.9 }, { 10.6, -6.9, 1.0 }, { 3.2, -9.4, .8 }, { -13, -5, 1.7 } } do ovalo(CF(q[1], Y + q[3] * .12, q[2]) * A(.2 * i, i * 1.3, .1), V(q[3] * 1.7, q[3] * 1.05, q[3] * 1.3), vario(P(150, 138, 132), i, 61, .2), PIE) ovalo(CF(q[1] - .1, Y + q[3] * .42, q[2]) * A(.1, i, .1), V(q[3] * 1.2, q[3] * .5, q[3] * .95), P(106, 138, 70), PAS) end
	-- pasto en matas y flores del fondo
	for m = 1, 150 do local x, z = (h(m, 71) - .5) * 44, 7 - 34 * h(m, 72) ^ .8 for k = 1, 4 do local n = m * 7 + k local l = (.9 + 1.2 * h(n, 73)) malla("aguja", CF(x + (h(n, 74) - .5) * 1.1, Y - .1, z + (h(n, 75) - .5) * .8) * A(.5 * (h(n, 76) - .5), h(n, 77) * 6, .6 * (h(n, 78) - .5)) * CF(0, l * .5, 0), V(.20, l, .05), P(74, 118, 48):Lerp(P(176, 194, 92), h(n, 79)), LIS) end end
	for i = 1, 120 do local z = -5 - 46 * h(i, 81) ^ 1.2 local x = (h(i, 82) - .5) * (40 - z * 1.2) local l = .8 + .8 * h(i, 83) local c = if i % 4 == 0 then P(255, 236, 214) elseif i % 4 == 1 then P(238, 128, 168) elseif i % 4 == 2 then P(255, 186, 150) else P(196, 140, 226) pieza(CF(x, Y + l * .5, z), V(.07, l, .07), P(92, 134, 60), LIS, 0, 0, false) ovalo(CF(x, Y + l, z) * A(.5, i, .2), V(.72, .20, .72), c, LIS) ovalo(CF(x, Y + l + .05, z) * A(.5, i, .2), V(.26, .22, .26), P(250, 206, 96), LIS) end
	foco("borde", V(-14, Y + 13, -24), V(2, Y + 2, 1), P(255, 196, 130), 56, 1.1, 70, false)
end)
Pl.CL.prado = { a = Color3.new(.62, .50, .52), o = Color3.new(.70, .56, .56), b = 2.7, s = Color3.new(.30, .13, .02), e = 0, sol = V(-.80, .46, -.30), den = 0, haz = 0 }
Pl.CL.tinta = { a = Color3.new(.42, .40, .60), o = Color3.new(.42, .40, .60), b = 1.5, s = Color3.new(.06, .05, .04), e = 0, sol = V(-.55, .72, .42), den = 0, haz = 0 } -- el vacío: la espuma blanca recibe luz de arriba y se le ve el volumen
return Pl
