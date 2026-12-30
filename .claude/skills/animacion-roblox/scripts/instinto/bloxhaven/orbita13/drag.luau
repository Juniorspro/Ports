local R = game:GetService("ReplicatedStorage").Movimiento; local A = { pasos = 1, dt = nil, idioma = 1, k = 1, mallas = true, inicio = true }; local X = function(n) return require(R:WaitForChild(n)) end; local foto = 0; local yo = game.Players.LocalPlayer
local function saca(q, s) foto += 1; warn("UI FOTO " .. foto .. " " .. q); task.wait(s or 5) end
function A.f(_, e, s, ir) end
task.spawn(function() local t0 = os.clock(); while os.clock() - t0 < 9 and yo.PlayerGui:FindFirstChild("Carga") do task.wait(.2) end
	local Po = X("JuegoPortada"); while not Po.L do task.wait(.2) end; warn("PO menu en " .. math.floor(os.clock() - t0)); task.wait(4)
	local Ti = X("JuegoTienda"); Ti.abre(true); task.wait(3); local El = X("JuegoElenco"); for _, q in El.L do warn("PO odds " .. q.id .. " 1 / " .. El.uno(q, 1) .. " | " .. El.porc(q)) end
	Ti.manda("perc", { id = "gojo" }); task.wait(2.5); saca("gojo_sale", 6); Ti.abre(true, "bol"); task.wait(2)
	warn("PO antes " .. table.concat(Ti.bol, ",")); local vi, agarra, sigue, suelta = Ti.prueba_()
	local T, B, C, E = Enum.UserInputType.Touch, Enum.UserInputState.Begin, Enum.UserInputState.Change, Enum.UserInputState.End
	local function cen(i) local c = vi.lug[i].c; return Vector3.new(c.AbsolutePosition.X + c.AbsoluteSize.X / 2, c.AbsolutePosition.Y + c.AbsoluteSize.Y / 2, 0) end
	local function arrastra(a, b, corr) -- un dedo de verdad: aprieta en a, cruza los del medio (Roblox avisa InputBegan en cada uno) y suelta en b
		local o = { UserInputType = T, UserInputState = B, Position = cen(a) + corr }; agarra(a, o); o.UserInputState = C
		vi.fan = Instance.new("ImageLabel"); for i = 1, 8 do o.Position = cen(a):Lerp(cen(b), i / 8) + corr; sigue(o); for k = 1, #vi.lug do if (cen(k) - o.Position + corr).Magnitude < 40 and k ~= a then agarra(k, o) end end; task.wait(.03) end
		o.UserInputState = E; suelta(vi.dr); task.wait(1.2); warn(string.format("PO arrastre %d a %d: %s", a, b, table.concat(Ti.bol, ","))) end
	arrastra(1, 4, Vector3.new()); saca("en4", 5); arrastra(4, 2, Vector3.new(0, 14, 0)); arrastra(2, 3, Vector3.new(6, -58, 0)); Ti.manda("perc", { id = "tridente" }); task.wait(2); warn("PO nuevo " .. table.concat(Ti.bol, ",")); arrastra(1, 3, Vector3.new()); saca("cambiados", 5); warn("PO fin") end)
return A
