-- reparte 3 millones de tiradas con el mismo catálogo del juego
local fs = require("@lune/fs"); local lu = require("@lune/luau"); local rb = require("@lune/roblox")
local El = lu.load(fs.readFile("o13/juego/ReplicatedStorage__Movimiento__JuegoElenco.luau"), { environment = { Color3 = rb.Color3 } })()
local rng = { NextNumber = function() return math.random() end }; local c = {}; local N = 3000000
for _ = 1, N do local q = El.saca(rng); c[q.id] = (c[q.id] or 0) + 1 end
for _, q in { El.NADA, El.L[1], El.L[2] } do print(q.n[1], "1 en " .. El.uno(q), El.porc(q), "salio", c[q.id] or 0, string.format("%.4f %%", (c[q.id] or 0) / N * 100)) end
print("suma", El.NADA.p + El.L[1].p + El.L[2].p)
-- extremos: el número justo que da INSTINTO y el siguiente
print("u=0", El.saca({ NextNumber = function() return 0 end }).id, "u=1e-6", El.saca({ NextNumber = function() return 1.0000001e-6 end }).id, "u=.9999", El.saca({ NextNumber = function() return .9999 end }).n[1])
