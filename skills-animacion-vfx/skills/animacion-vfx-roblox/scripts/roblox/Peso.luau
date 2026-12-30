--!strict
-- Peso.luau · el cuerpo tiene masa (lección 61). Versión para Roblox de los resortes de rig.py.
--
--   local cinta = Peso.grabar({
--       desde = 0, hasta = 3,                                  -- segundos
--       golpes = { {1.20, 1} },                                -- {segundo, cuánto manda la pose escrita}
--       canales = {
--           {nombre="torso", resorte="lugar", claves={ {0, 0,3,0}, {.8, 0,2.4,.4}, {1.2, 0,2.7,-1.6} }},
--           {nombre="mano",  resorte="manoD", sigue="torso", claves={ ... }, fijo={ {0,0}, {2,1} }},
--       },
--   })
--   local mano = cinta:ver(t, "mano")                          -- cualquier t, en cualquier orden, siempre igual
--
-- claves: {segundo, x, y, z}. Escribí intenciones (carga, sale, se hunde); el rebote y el asentamiento salen del resorte.
-- sigue:  canal que lo arrastra. Se persigue la diferencia, por eso la mano queda atrás cuando sale el torso.
-- fijo:   {segundo, 0 a 1}. 1 = apoyado o clavado: cumple la clave exacta y no patina.
-- empujes: {segundo, x, y, z} en unidades por segundo. Un golpe de afuera entra como velocidad y el cuerpo lo devuelve.
local Peso = {}

-- frecuencia (rad/s), amortiguación, atraso máximo en la unidad del canal. Más baja la frecuencia = más pesada la pieza.
Peso.tabla = {
	lugar = { 36, 0.62, 0.6 }, giro = { 30, 0.50, 40 },
	cabeza = { 20, 0.42, 60 },
	manoD = { 18, 0.40, 1.5 }, codoD = { 25, 0.46, 1.1 },
	manoI = { 16, 0.38, 1.6 }, codoI = { 23, 0.46, 1.2 },
	pieD = { 32, 0.50, 1.2 }, pieI = { 29, 0.48, 1.2 },
	arma = { 24, 0.46, 3.2 },
}
Peso.arrastre = 0.8 -- cuánto del recorrido del canal que lo lleva acompaña sin atraso

type Clave = { number }
type Canal = { nombre: string, resorte: string, claves: { Clave }, sigue: string?, fijo: { Clave }?, empujes: { Clave }? }
type Guion = { desde: number, hasta: number, canales: { Canal }, golpes: { Clave }? }

-- Curva que pasa por las claves sin frenar en cada una (tangentes por diferencias, para tiempos desparejos).
local function leer(k: { Clave }, t: number): Vector3
	local n = #k
	local function p(i: number): Vector3 return Vector3.new(k[i][2], k[i][3] or 0, k[i][4] or 0) end
	if t <= k[1][1] then return p(1) end
	if t >= k[n][1] then return p(n) end
	local i = 1
	while k[i + 1][1] <= t do i += 1 end
	local function tangente(j: number): Vector3
		if j == 1 or j == n then return Vector3.zero end
		return (p(j + 1) - p(j - 1)) / (k[j + 1][1] - k[j - 1][1])
	end
	local h = k[i + 1][1] - k[i][1]
	local u = (t - k[i][1]) / h
	local u2, u3 = u * u, u * u * u
	return p(i) * (2 * u3 - 3 * u2 + 1) + tangente(i) * (h * (u3 - 2 * u2 + u)) + p(i + 1) * (3 * u2 - 2 * u3) + tangente(i + 1) * (h * (u3 - u2))
end
Peso.leer = leer

-- 1 en el contacto; 0,72 y 0,35 dos y cuatro cuadros de 60 antes; 0,45 y 0,12 después.
local antes, despues = { 1, 0.72, 0.35, 0 }, { 1, 0.45, 0.12, 0 }
local function manda(golpes: { Clave }?, t: number): number
	local w = 0
	for _, g in golpes or {} do
		local d = (t - g[1]) * 30
		local c = if d < 0 then antes else despues
		d = math.abs(d)
		if d < 3 then
			local i = math.floor(d)
			w = math.max(w, (c[i + 1] + (c[i + 2] - c[i + 1]) * (d - i)) * g[2])
		end
	end
	return w
end

local Cinta = {}
Cinta.__index = Cinta

-- Simula a 240 pasos por segundo desde el principio y guarda a 120. Una vez, al cargar.
function Peso.grabar(g: Guion)
	local n = math.ceil((g.hasta - g.desde) * 120)
	local datos: { [string]: { Vector3 } } = {}
	local x: { [string]: Vector3 }, v: { [string]: Vector3 }, meta: { [string]: Vector3 } = {}, {}, {}
	for _, c in g.canales do datos[c.nombre] = table.create(n + 1) end
	local dt = 1 / 240
	for paso = 0, n do
		local t = g.desde + paso / 120
		local w = manda(g.golpes, t)
		local salida: { [string]: Vector3 } = {}
		for _, c in g.canales do -- en orden: primero el que lleva, después lo que sigue
			local nombre, q = c.nombre, Peso.tabla[c.resorte]
			assert(q, "resorte desconocido: " .. c.resorte)
			local base = Vector3.zero
			if c.sigue then
				assert(salida[c.sigue], nombre .. " sigue a " .. c.sigue .. ", que tiene que ir antes en la lista")
				base = salida[c.sigue] * Peso.arrastre
			end
			local quiero = leer(c.claves, t) - base
			if paso == 0 then x[nombre], v[nombre], meta[nombre] = quiero, Vector3.zero, quiero end
			for _, e in c.empujes or {} do
				if e[1] > t - 1 / 120 and e[1] <= t then v[nombre] += Vector3.new(e[2], e[3], e[4]) end
			end
			local a = meta[nombre]
			for s = 1, 2 do
				local m = a:Lerp(quiero, s / 2)
				v[nombre] += ((m - x[nombre]) * (q[1] * q[1]) - v[nombre] * (2 * q[2] * q[1])) * dt
				x[nombre] += v[nombre] * dt
			end
			local d = x[nombre] - quiero
			if d.Magnitude > q[3] then x[nombre] = quiero + d.Unit * q[3] end
			local fijo = math.max(w, if c.fijo then math.clamp(leer(c.fijo, t).X, 0, 1) else 0)
			if fijo > 0 then
				local k = if fijo >= 0.999 then 1 else 1 - (1 - fijo) ^ 0.25
				x[nombre] = x[nombre]:Lerp(quiero, k)
				v[nombre] = v[nombre]:Lerp((quiero - a) * 120, k) -- sigue con la velocidad que traía la clave
			end
			meta[nombre] = quiero
			salida[nombre] = x[nombre] + base
			datos[nombre][paso + 1] = salida[nombre]
		end
	end
	return setmetatable({ desde = g.desde, hasta = g.hasta, datos = datos }, Cinta)
end

function Cinta.ver(self: any, t: number, nombre: string): Vector3
	local d = self.datos[nombre]
	local i = math.clamp((t - self.desde) * 120, 0, #d - 1)
	local a = math.floor(i)
	return d[a + 1]:Lerp(d[math.min(a + 2, #d)], i - a)
end

return Peso
