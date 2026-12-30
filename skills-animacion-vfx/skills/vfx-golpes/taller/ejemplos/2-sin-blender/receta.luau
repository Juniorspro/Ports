-- EJEMPLO 2: un golpe nuevo SIN abrir Blender, armado sólo con dibujos de la biblioteca: pisotón que levanta el piso alrededor.
-- Verlo:  python3 herramientas/mira.py pisoton salida.jpg --receta ejemplos/2-sin-blender/receta.luau
return function(E, G)
	local M = {}; local H = G.ayudas; local V, CF = Vector3.new, CFrame.new; local UP = V(0, 1, 0)
	function M.pisoton(c, p, d, k, o)
		local z = H.talla(p, k, o.e); local y = o.y or p.Y - 3; local s = V(p.X, y, p.Z); o.impacto = k > 2 -- z = tamaño, con tope para que no tape la pantalla; s = el punto en el piso
		-- 1. contacto: fogonazo, sombra, resplandor y luz
		H.centro(c, s + UP, z, .35, o)
		-- 2. masa: tres columnas bajas que salen del mismo punto, volcadas distinto
		for i = -1, 1 do E.cartel({ c = c, frio = true, h = "chorro", p = s, tam = 5, T = .38, ret = .02 * math.abs(i), b = 1.9, fps = 16, k = i * 3 + 4, f = function(u, t, x) local e = E.sale(u * 1.4); local alto = (i == 0 and 9 or 7) * z * (.3 + .7 * e); x.tam = { 5 * z * (1 - .5 * E.sua(.5, 1, u)), alto }; H.brota(x, s, alto, i * 42) end, al = function(u) return 1 - E.sua(.45, 1, u) end }) end
		-- 3. piso: la grieta queda, el aro se va
		E.plano({ c = c, frio = true, h = "rotura", cf = H.acostado(s, y + .07, k), tam = 12 * z, T = 1.1, b = 1.9, fps = 1, al = function(u) return 1 - E.sua(.2, 1, u) end })
		H.aro(c, H.acostado(s, y + .1), UP * .4, 4 * z, 17 * z, .4, 0, "onda", 1.6)
		-- 4. residuo: polvo, chispas y rayos
		H.polvo(c, s + UP * .6, UP * .3, z, 8, .8, y); H.chispas(c, s + UP * .5, UP, 8 * k); H.rayos(c, .4, .05, function() return s + V(math.random() - .5, math.random() * .5, math.random() - .5) * 9 * z end, 1.8 * z, 3.6 * z)
	end
	M.LISTA = { "pisoton" }; return M
end
