--!optimize 2
-- Clip.luau · toca los clips que hornea scripts/actuacion/horno.py (60 poses por segundo, medidas desde el piso bajo el personaje, mirando a -Z).
--   local Clip = require(...Clip)(require(...Clips))
--   local piezas, largos = Clip.en("combo", segundos, pieCFrame)      -- pieCFrame: punto del piso y hacia dónde mira
--   Clip.funde(previas, piezas, k)                                    -- mezcla 0..1 al cambiar de clip (0,08 a 0,15 s)
-- `dibujos`: 24 o 30 para que se note el «chop»; nil = continuo a los cuadros que dé la máquina. Es una decisión de cada pieza.
return function(DATOS)
	local M = {}
	local L64 = table.create(256, 0)
	for i = 1, 64 do L64[string.byte("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", i) + 1] = i - 1 end
	local function abre(s: string)
		local b, o = buffer.create(#s // 4 * 3 + 3), 0
		for i = 1, #s, 4 do
			local x, y, z, w = string.byte(s, i, i + 3)
			local v = L64[x + 1] * 262144 + L64[y + 1] * 4096 + L64[z + 1] * 64 + L64[w + 1]
			buffer.writeu8(b, o, v // 65536) buffer.writeu8(b, o + 1, v // 256 % 256) buffer.writeu8(b, o + 2, v % 256) o += 3
		end
		return b
	end
	local A = {}
	local function trae(n) local a = A[n] if not a then local d = DATOS[n] assert(d, "no existe el clip " .. tostring(n)) a = { n = d.n, ciclo = d.ciclo, b = abre(d.d) } A[n] = a end return a end
	M.prepara = trae -- abrirlo antes de usarlo: la primera vez tarda
	function M.dura(n) return (trae(n).n - 1) / 60 end
	local function pieza(a, i, k)
		local o, b = (i * 6 + k) * 16, a.b
		local function r(j) return buffer.readi16(b, o + j * 2) end
		return CFrame.new(r(0) / 512, r(1) / 512, r(2) / 512, r(3) / 32767, r(4) / 32767, r(5) / 32767, r(6) / 32767), r(7) / 8192
	end
	function M.en(n, t: number, pie: CFrame?, dibujos: number?): ({ CFrame }, { number })
		local a = trae(n) if dibujos then t = math.floor(t * dibujos + 1e-4) / dibujos end
		local f = t * 60 if a.ciclo then f %= a.n - 1 else f = math.clamp(f, 0, a.n - 1) end
		local i = math.floor(f) local j, u = math.min(i + 1, a.n - 1), f - i
		local C, L = table.create(6), table.create(6)
		for k = 0, 5 do
			local c, l = pieza(a, i, k)
			if u > .001 then local c2, l2 = pieza(a, j, k) c = c:Lerp(c2, u) l += (l2 - l) * u end
			C[k + 1], L[k + 1] = if pie then pie * c else c, l
		end
		return C, L
	end
	function M.funde(a: { CFrame }, b: { CFrame }, k: number) if k >= 1 then return b end k = k * k * (3 - 2 * k) local C = table.create(6) for i = 1, 6 do C[i] = a[i]:Lerp(b[i], k) end return C end
	return M
end
