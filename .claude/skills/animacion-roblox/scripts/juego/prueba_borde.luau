-- lune run prueba_borde.luau : camina en 32 rumbos contra una azotea con rendija y comprueba que nadie se caiga ni se trabe
local fs = require("@lune/fs"); local luau = require("@lune/luau"); local rb = require("@lune/roblox"); local V = rb.Vector3
local aca = string.match(debug.info(1, "s"), "^(.*)[/\\][^/\\]*$") or "."; aca = string.gsub(aca, '^%[string "', "")
local Borde = luau.load(luau.compile(fs.readFile(aca .. "/Borde.luau")), { environment = setmetatable({ Vector3 = V }, { __index = getfenv() }), injectGlobals = true })()
local function piso(p) return math.abs(p.Z) <= 30 and (math.abs(p.X) <= 30 or p.X >= 31.2 and p.X <= 60) end
local mal, n, frena = 0, 0, 0
for _, fps in { 20, 30, 60 } do for k = 0, 31 do for _, v in { 5, 16, 32, 50 } do local a = k * math.pi / 16 + .03; local p = V.new(0, 90, 0); local cruza = false
	for i = 1, 4 * fps do local q = V.new(p.X + math.sin(a) * v / fps, 90, p.Z + math.cos(a) * v / fps); local r, e = Borde.paso(p, q, piso); if e then frena += 1 end; p = r; if p.X > 31.2 then cruza = true end end
	n += 1; if not piso(p) and not (p.X > 30 and p.X < 31.2 and math.abs(p.Z) <= 30) then mal += 1; print("se cayó", fps, k, v, p) end
	if k == 8 and v >= 16 and not cruza then mal += 1; print("la rendija lo frenó", fps, v) end end end end
print("casos", n, "mal", mal, "cuadros frenados en el borde", frena)
