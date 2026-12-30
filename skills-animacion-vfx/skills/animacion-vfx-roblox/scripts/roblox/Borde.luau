-- BORDE: caminando nadie se cae de una azotea; para bajar hay que saltar (lección 34).
-- Va suelto a propósito: vos le das `piso(p)`, que dice si hay algo donde pararse debajo de ese punto. Con raycast sería:
--   local function piso(p) return workspace:Raycast(p + Vector3.new(0, 1, 0), Vector3.new(0, -8.2, 0), filtro) ~= nil end
-- Uso, en cada paso y sólo si el jugador está apoyado:  local p, empuja = Borde.paso(antes, despues, piso)
local Borde = { rendija = 1.7, giros = { .45, -.45, .85, -.85, 1.2, -1.2, 1.45, -1.45 } }
-- antes, despues: posición de los pies · devuelve dónde queda y si está empujando contra el borde (para los brazos en balanza)
function Borde.paso(antes, despues, piso)
	if piso(despues) then return despues, false end
	local dx, dz = despues.X - antes.X, despues.Z - antes.Z; local m = (dx * dx + dz * dz) ^ .5; if m < 1e-4 then return despues, false end
	local function en(x, z) return Vector3.new(x, despues.Y, z) end
	-- una rendija no frena a nadie
	if piso(en(despues.X + dx / m * Borde.rendija, despues.Z + dz / m * Borde.rendija)) then return despues, false end
	-- ya estaba afuera (lo empujaron): sólo puede volver
	if not piso(antes) then if piso(en(antes.X + dx / m * .7, antes.Z + dz / m * .7)) then return despues, false end; return en(antes.X, antes.Z), true end
	-- resbala a lo largo del borde
	for _, a in Borde.giros do local c, s = math.cos(a), math.sin(a); local gx, gz = (dx * c + dz * s) * c, (dz * c - dx * s) * c; local g = (gx * gx + gz * gz) ^ .5
		if g > 1e-5 and piso(en(antes.X + gx + gx / g * .12, antes.Z + gz + gz / g * .12)) then return en(antes.X + gx, antes.Z + gz), false end end
	return en(antes.X, antes.Z), true
end
return Borde
