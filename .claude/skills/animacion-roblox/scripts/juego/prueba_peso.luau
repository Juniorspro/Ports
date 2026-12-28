-- lune run prueba_peso.luau · comprueba Peso.luau sin abrir Studio
local fs, luau, rb = require("@lune/fs"), require("@lune/luau"), require("@lune/roblox")
local aca = (debug.info(1, "s") :: string):gsub('^%[string "', ""):gsub('"%]$', ""):match("^(.*)/[^/]*$") or "."
local env = setmetatable({ Vector3 = rb.Vector3 }, { __index = getfenv() })
local Peso = luau.load(luau.compile(fs.readFile(aca .. "/Peso.luau")), { debugName = "Peso", environment = env })()
local V = rb.Vector3.new
local g = {
	desde = 0, hasta = 3, golpes = { { 1.2, 1 } },
	canales = {
		{ nombre = "torso", resorte = "lugar", claves = { { 0, 0, 3, 0 }, { 0.8, 0, 2.4, 0.4 }, { 1.2, 0, 2.7, -1.6 }, { 3, 0, 3, -1.4 } } },
		{ nombre = "mano", resorte = "manoD", sigue = "torso", claves = { { 0, 1, 3, 0 }, { 0.8, 1, 3, 1.8 }, { 1.2, 0, 3.4, -4 }, { 1.9, 1, 3, -2 }, { 3, 1, 3, -2 } } },
		{ nombre = "pie", resorte = "pieD", claves = { { 0, 0, 0, 0 }, { 3, 0, 0, 0 } }, fijo = { { 0, 1 }, { 3, 1 } } },
		{ nombre = "quieto", resorte = "lugar", claves = { { 0, 0, 3, 0 }, { 3, 0, 3, 0 } }, empujes = { { 0.5, 0, 0, 6 } } },
	},
}
local reloj = os.clock()
local c = Peso.grabar(g)
local ms = (os.clock() - reloj) * 1000
assert((c:ver(1.2, "mano") - V(0, 3.4, -4)).Magnitude < 0.02, "el contacto tiene que cumplirse exacto")
assert((c:ver(1.2, "torso") - V(0, 2.7, -1.6)).Magnitude < 0.02, "el torso también")
for i = 0, 30 do assert(c:ver(i / 10, "pie").Magnitude < 1e-4, "el apoyo no patina") end
local otra = Peso.grabar(g)
assert((otra:ver(2.31, "mano") - c:ver(2.31, "mano")).Magnitude == 0, "dos grabaciones dan lo mismo")
-- En la salida la mano va atrás de su clave; después del golpe se pasa y vuelve.
local tarde = c:ver(1.0, "mano").Z - Peso.leer(g.canales[2].claves, 1.0).Z
assert(tarde > 0.1, "la mano llega tarde: " .. tarde)
local pico = 0
for i = 0, 60 do pico = math.max(pico, math.abs(c:ver(0.5 + i / 60, "quieto").Z)) end
assert(pico > 0.03 and math.abs(c:ver(2.9, "quieto").Z) < 0.01, "el empuje mueve y se devuelve: " .. pico)
print(("bien · atraso %.2f · empuje %.2f · %.0f ms para %d canales de 3 s"):format(tarde, pico, ms, #g.canales))
