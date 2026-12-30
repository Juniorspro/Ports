-- EJEMPLO 3, parte Roblox: el zarpazo que dibuja dibujos.py.
-- Verlo:  python3 herramientas/mira.py zarpazo salida.jpg --receta ejemplos/3-desde-cero/receta.luau --extra SALIDA
return function(E, G)
	-- RECORTES
	E.COR_ = [[garra zarpazo 0,0,256,256 256,0,256,256]]
	-- FIN RECORTES
	E.recorta(E.COR_)
	local M = {}; local H = G.ayudas; local V, CF, A = Vector3.new, CFrame.new, CFrame.Angles
	function M.zarpazo(c, p, d, k, o)
		local z = H.talla(p, k, o.e); local cam = workspace.CurrentCamera.CFrame; o.impacto = k > 2
		-- 1. contacto
		H.centro(c, p, z * .8, .3, o)
		-- 2. la malla: tres garras con volumen que cruzan de arriba para abajo y se afinan al irse. Sombra, color y centro
		for i, q in { { "osc", 1.08, .85 }, { "roj", 1, 1 }, { "bla", 1, 1 } } do E.malla({ c = c, v = { "zarpa_" .. q[1] .. "_1", "zarpa_" .. q[1] .. "_2" }, cf = E.hacia(p, d), T = i == 3 and .20 or .26, fps = 15, f = function(u, t, x) local e = E.sale(u, 4); local fino = 1 - .9 * E.sua(.45, 1, u); x.cf = E.hacia(p + d * (1.6 * e - .8) * z, d) * A(-.9 + 1.5 * e, 0, .35); x.esc = V(fino * (.7 + .4 * e), .8 + .3 * e, .8 + .3 * e) * z * q[2] end, al = function(u) return q[3] * (u < .9 and 1 or 0) end }) end
		-- 3. la lámina: el mismo zarpazo en luz, de frente a la cámara, un pelito más tarde
		E.plano({ c = c, frio = true, h = "garra", cf = CF(p), tam = 8, T = .28, ret = .025, b = 2, fps = 13, f = function(u, t, x) local e = E.sale(u, 4); x.cf = CFrame.fromMatrix(p - cam.LookVector * .8 + cam.UpVector * (1.3 - 1.1 * e) * z, cam.RightVector, cam.UpVector, -cam.LookVector) * A(0, 0, -.55); x.tam = { (7.5 + 1.5 * e) * z, (6.4 + 1.6 * e) * z } end, al = function(u) return u < .5 and 1 or 1 - E.sua(.5, 1, u) end })
		-- 4. aire, chispas y rayos: de la biblioteca
		H.aro(c, H.contra(p, d), d * 2, 3 * z, 11 * z, .28, .03, "onda", 1.5); H.chispas(c, p, d, 7 * k); H.rayos(c, .3, .05, function() return p + V(math.random() - .5, math.random() - .5, math.random() - .5) * 6 * z end, 1.8 * z, 3.4 * z)
	end
	M.LISTA = { "zarpazo" }; return M
end
