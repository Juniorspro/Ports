--!native
--!optimize 2
-- R6CLIP: esperas, golpes, semiultis y ultis posados cuadro por cuadro en Blender (6 piezas, 30 dibujos por segundo, sin intermedios: se nota el chop a propósito).
-- Cada pose está medida desde el punto del piso donde está parado el personaje, mirando a -Z. Los datos (R6D1, R6D2…) se abren recién cuando se usan.
local M = {}; local CF = CFrame.new; local floor, sqrt, max, min = math.floor, math.sqrt, math.max, math.min
local D = {}; for pre, n in require(script.Parent.R6I) do for i = 1, n do for k, v in require(script.Parent[pre .. i]) do D[k] = v end end end
local L64 = table.create(256, 0); do local s = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; for i = 1, 64 do L64[string.byte(s, i) + 1] = i - 1 end end
local function abre64(s, i0) -- base64 → buffer
	local n = #s - i0 + 1; local b = buffer.create(n // 4 * 3 + 3); local o = 0
	for i = i0, #s, 4 do local x, y, z, w = string.byte(s, i, i + 3); local v = L64[x + 1] * 262144 + L64[y + 1] * 4096 + L64[z + 1] * 64 + L64[w + 1]; buffer.writeu8(b, o, v // 65536); buffer.writeu8(b, o + 1, v // 256 % 256); buffer.writeu8(b, o + 2, v % 256); o += 3 end
	return b
end
M.abre64 = function(s) return abre64(s, 1) end
local A = {}; M.D = D -- los ya abiertos
local function abre(n)
	local s = D[n]; if not s then return nil end; local nf, e, i0 = string.match(s, "^(%d+) (%S+) ()"); local b = abre64(s, i0); D[n] = false
	local a = { n = tonumber(nf), e = tonumber(e), b = b, u = -1, ue = nil, c = table.create(6), t = 0 }; A[n] = a; return a
end
function M.hay(n) return n ~= nil and (A[n] ~= nil or D[n] ~= nil and D[n] ~= false) end
function M.largo(n) local a = A[n] or abre(n); return a and a.n or 0 end
function M.prepara(n) if not A[n] and D[n] then abre(n) end end
local ES = { 1, 2, 4, 3, 6, 5 } -- en espejo se cambian los brazos y las piernas de lado
-- las 6 piezas del cuadro k; «vuelta»: es un ciclo. Devuelve siempre la misma tabla: copiarla si hay que guardarla
function M.cuadro(n, k, espejo, vuelta)
	local a = A[n] or abre(n); if not a then return nil end; local i = floor(k + 1e-4); if vuelta then i %= a.n else i = max(0, min(a.n - 1, i)) end
	if a.u == i and a.ue == espejo then return a.c end; a.u = i; a.ue = espejo; local b, e, o = a.b, a.e, i * 72
	for p = 1, 6 do local x, y, z = buffer.readi16(b, o) * e, buffer.readi16(b, o + 2) * e, buffer.readi16(b, o + 4) * e; local q, r, s = buffer.readi16(b, o + 6) / 32767, buffer.readi16(b, o + 8) / 32767, buffer.readi16(b, o + 10) / 32767; local w = sqrt(max(0, 1 - q * q - r * r - s * s)); o += 12
		if espejo then a.c[ES[p]] = CF(-x, y, z, q, -r, -s, w) else a.c[p] = CF(x, y, z, q, r, s, w) end end
	return a.c
end
return M
