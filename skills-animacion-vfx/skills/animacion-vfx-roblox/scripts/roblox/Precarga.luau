--!optimize 2
-- Precarga.luau · carga lo que el juego USA (una lista escrita), no todo lo que hay en el lugar. Reintenta lo que falla y nunca deja al jugador encerrado.
--   local ok, fallas = Precarga.todo({ "rbxassetid://…", instancia, … }, function(hecho, total) barra(hecho / total) end)
-- Sale al llegar al 95 % con 25 s cumplidos o al 100 %. Los que faltan siguen de fondo. En un celular real se baja más rápido de a 40 que de a uno.
local CP = game:GetService("ContentProvider")
local M = { LOTE = 40, ALTOS = 4, TOPE = 25 }
function M.todo(L: { any }, avisa: ((number, number) -> ())?): (boolean, { string })
	local n, hechos, t0, malas, cola, vivos = #L, 0, os.clock(), {}, {}, 0
	for i = 1, n, M.LOTE do cola[#cola + 1] = { table.move(L, i, math.min(n, i + M.LOTE - 1), 1, {}), 1 } end
	local function obra()
		vivos += 1
		while true do
			local q = table.remove(cola, 1) if not q then break end
			local mal, vistos = {}, 0
			pcall(function() CP:PreloadAsync(q[1], function(id, st)
				vistos += 1
				if st == Enum.AssetFetchStatus.Failure or st == Enum.AssetFetchStatus.TimedOut then mal[#mal + 1] = id else hechos = math.min(n, hechos + 1) end
			end) end)
			if vistos == 0 then hechos = math.min(n, hechos + #q[1]) end -- instancias sin contenido propio
			if #mal > 0 then if q[2] < 3 then task.wait(.4 * q[2]) cola[#cola + 1] = { mal, q[2] + 1 } else for _, x in mal do malas[#malas + 1] = tostring(x) end end end
			if avisa then avisa(hechos, n) end
		end
		vivos -= 1
	end
	for _ = 1, M.ALTOS do task.spawn(obra) end
	while vivos > 0 and hechos < n do if hechos >= n * .95 and os.clock() - t0 > M.TOPE then break end if os.clock() - t0 > M.TOPE * 3 then break end task.wait(.1) end
	if avisa then avisa(n, n) end
	return #malas == 0, malas
end
return M
