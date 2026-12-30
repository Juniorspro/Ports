-- corre el tránsito nuevo por todas las calles y todos los giros, y escribe por dónde pasa cada auto (metros)
local fs = require("@lune/fs"); local ro = require("@lune/roblox"); local lu = require("@lune/luau"); local V3, CFr, C3 = ro.Vector3, ro.CFrame, ro.Color3
local env = setmetatable({ Vector3 = V3, CFrame = CFr, Color3 = C3, Instance = ro.Instance, Enum = ro.Enum }, { __index = getfenv() })
local function carga(src, n) return lu.load(src, { debugName = n, environment = { Vector3 = V3, CFrame = CFr, Color3 = C3, Instance = ro.Instance, Enum = ro.Enum }, injectGlobals = true })() end
local Re = carga(fs.readFile("o17/juego/ReplicatedStorage__Ciudad__Relieve.luau"), "Re")
local s = fs.readFile("o17/juego/ReplicatedStorage__Movimiento__JuegoAutos.luau"); local a = s:find("local ZR = -.16", 1, true); local b = s:find("-- ───── tránsito", 1, true)
local pre = "local V = Vector3.new; local S = 3; local abs, min, max, clamp, rnd, floor = math.abs, math.min, math.max, math.clamp, math.random, math.floor; local M = {}; local dirDe; local VER = {}; local Ci = ...\n"
local f = lu.load("return function(...) " .. pre .. s:sub(a, b - 1) .. "\nreturn { recta = recta, curva = curva, en = en, tramo = tramo } end", { environment = { Vector3 = V3 }, injectGlobals = true })()
local T = f({ PX = 212, PY = 86, Re = Re, calle = Re.calle, BX = {}, NC = 7 })
local o = {}; local nr, nc = 0, 0
local function pasa(q, k) local n = math.max(2, math.ceil(q.len / 6)); for i = 0, n do local p, d = T.en(q, q.len * i / n); local p2 = p + V3.new(-d.Z, 0, d.X) * 3.2; local p3 = p - V3.new(-d.Z, 0, d.X) * 3.2; o[#o + 1] = ("%s\t%.2f\t%.2f\t%.2f\t%.2f\t%.2f\t%.2f"):format(k, p.X / 3, -p.Z / 3, p2.X / 3, -p2.Z / 3, p3.X / 3, -p3.Z / 3) end end
for c = 0, 7 do for r = 0, 14 do for _, w in { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } do if T.tramo(c, r, c + w[1], r + w[2]) then local q = T.recta(c, r, c + w[1], r + w[2]); nr += 1; pasa(q, ("R %d,%d>%d,%d"):format(c, r, q.c1, q.r1)); local al = 0
	for _, z in { { w[1], w[2] }, { w[2], -w[1] }, { -w[2], w[1] } } do if T.tramo(q.c1, q.r1, q.c1 + z[1], q.r1 + z[2]) then al += 1; nc += 1; local n = T.recta(q.c1, q.r1, q.c1 + z[1], q.r1 + z[2]); pasa(T.curva(q, n), ("C %d,%d>%d,%d>%d,%d"):format(c, r, q.c1, q.r1, n.c1, n.r1)) end end; if al == 0 then print("sin salida", c, r, q.c1, q.r1) end end end end end
fs.writeFile("o17/caminos.tsv", table.concat(o, "\n")); print("tramos", nr, "giros", nc)
local ne = 0; for _ in Re.ESQ do ne += 1 end; local g = ro.Instance.new("Folder"); local e = Re.esquinas(g); print("esquinas", ne, "partes", #e:GetChildren())
for _, p in e:GetChildren() do if p.CFrame.Position.X < 40 and p.CFrame.Position.Z > -20 then print(p.ClassName, p.Size, p.CFrame.Position, p.CFrame.UpVector) end end
