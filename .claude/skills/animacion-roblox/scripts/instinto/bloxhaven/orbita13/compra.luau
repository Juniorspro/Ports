-- servidor de mentira: prueba tiradas, mochila y compra de lugares del módulo real
local fs = require("@lune/fs"); local lu = require("@lune/luau"); local rb = require("@lune/roblox"); local task = require("@lune/task")
local El = lu.load(fs.readFile("o13/juego/ReplicatedStorage__Movimiento__JuegoElenco.luau"), { environment = { Color3 = rb.Color3 } })()
local store, rompe = {}, false; local DS = {}; function DS:GetAsync(k) return store[k] end; function DS:UpdateAsync(k, f) if rompe then error("sin red") end; store[k] = f(store[k]) end
local ev = {}; local function sig() return { Connect = function() end } end
local P = { UserId = 7, Parent = true, DisplayName = "P", at = {} }; function P:GetAttribute(k) return self.at[k] end; function P:SetAttribute(k, v) self.at[k] = v end
local Q = { UserId = 8, Parent = true, DisplayName = "Q", at = {}, GetAttribute = P.GetAttribute, SetAttribute = P.SetAttribute }
local Pl = { PlayerAdded = sig(), PlayerRemoving = sig() }; function Pl:GetPlayers() return { P, Q } end; function Pl:GetPlayerByUserId(u) return u == 7 and P or u == 8 and Q or nil end
local RS = { IsStudio = function() return false end }; local reloj = 1000
local E = { CreatorType = { User = "U" }, ProductPurchaseDecision = { PurchaseGranted = "OK", NotProcessedYet = "ESPERA" } }
local G = {}; local game = { CreatorType = "U", CreatorId = 99 }; function game:GetService(n) return n == "Players" and Pl or n == "RunService" and RS or n == "DataStoreService" and { GetDataStore = function() return DS end } or { WaitForChild = function() return { WaitForChild = function() return "El" end } end } end
local dado = .00001; local env = { game = game, workspace = { GetServerTimeNow = function() return reloj end }, _G = G, Enum = E, Random = { new = function() return { NextNumber = function() return dado end } end }, require = function() return El end, task = { spawn = function(f, ...) local c = coroutine.create(f); coroutine.resume(c, ...) end, wait = function() coroutine.yield() end, delay = function() end }, os = { clock = function() return reloj end } }
local Pe = lu.load(fs.readFile("o13/juego/ServerScriptService__Personajes.luau"), { environment = env })()
local d1, d2 = {}, {}; Pe.limpia({}, d1); Pe.limpia({ rol = -5, usa = 3, bol = { "tridente", "brasas", 4 }, per = { brasas = 3, tridente = 0/0 }, rx = 1e99 }, d2); G.BloxProg = { dato = { [P] = d1, [Q] = d2 }, marca = function() end }
print("nuevo: tiradas", d1.rol, "usa", d1.usa, "lugares", #d1.bol); print("guardado roto: tiradas", d2.rol, "usa", d2.usa, "bol", table.concat(d2.bol, "|"), "rx", d2.rx)
local H = {}; local cine = 0; local Oc = { base = function(p, k) p.base = k end, ocupado = function() return false end, despierta = function() cine += 1; return true end }
Pe.armar({ FireClient = function(_, p, q) ev[p.UserId] = q end, FireAllClients = function(_, q) ev.todos = q end }, H, Oc)
local function va(n, c) print(c and "  bien" or "  MAL ", n) end
H.per(P); va("empieza sin poder", P.at.per == "" and P.base == nil)
reloj += 5; H.rol(P); va("sale tridente al lugar 1", d1.bol[1] == "tridente" and d1.rol == 2); H.rol(P); va("dos toques seguidos no gastan doble", d1.rol == 2)
reloj += 5; H.peq(P, { s = 1 }); va("equipar", d1.usa == 1 and P.at.per == "tridente" and P.base == "tridente"); dado = .9; reloj += 5; H.rol(P); va("tirada vacía no toca nada", d1.bol[1] == "tridente" and d1.usa == 1 and d1.rol == 1)
H.bolm(P, { a = 1, b = 6 }); va("lugar 6 cerrado", d1.bol[1] == "tridente"); H.bolm(P, { a = 1, b = 3 }); va("mover al 3 y sigue puesto", d1.bol[3] == "tridente" and d1.bol[1] == "" and d1.usa == 3)
dado = 0; reloj += 5; H.rol(P); va("instinto al 1, tridente guardado", d1.bol[1] == "instinto" and d1.bol[3] == "tridente" and d1.rol == 0); reloj += 5; H.rol(P); va("sin tiradas no tira", d1.tir == 3 and ev[7].por == "sin")
va("compra ajena la deja pasar", Pe.recibo({ ProductId = 123, PlayerId = 7 }) == nil); rompe = true; va("sin red no cobra", Pe.recibo({ ProductId = El.SLOTS[6].id, PlayerId = 7 }) == "ESPERA" and not Pe.abierto(P, 6)); rompe = false
va("compra del 6", Pe.recibo({ ProductId = El.SLOTS[6].id, PlayerId = 7 }) == "OK" and Pe.abierto(P, 6) and not Pe.abierto(P, 7) and not Pe.abierto(Q, 6)); va("compra del 10", Pe.recibo({ ProductId = El.SLOTS[10].id, PlayerId = 7 }) == "OK" and Pe.abierto(P, 10) and Pe.abierto(P, 6)); va("repetida no rompe", Pe.recibo({ ProductId = El.SLOTS[6].id, PlayerId = 7 }) == "OK" and store.u7.m == 17)
H.bolm(P, { a = 1, b = 6 }); va("guardar en el 6", d1.bol[6] == "instinto"); H.bolm(P, { a = 0/0, b = "x" }); H.bolm(P, { a = 99, b = -4 }); H.perc(P, { id = "instinto" }); va("nadie se regala poderes", d1.bol[1] == "")
reloj += 5; H.desp(P, { s = 6 }); va("despertar: lo equipa y arranca", d1.usa == 6 and P.base == "instinto" and cine == 1); reloj += 5; H.desp(P, { s = 3 }); va("otro despertar antes de 5 min: sólo equipa", d1.usa == 3 and cine == 1 and ev[7].por == "vuelve"); reloj += 300; H.desp(P, { s = 6 }); va("a los 5 min vuelve", cine == 2)
