--!native
--!optimize 2
-- LZMA: abre los modelos que viajan apretados dentro del archivo (bases, supremos, trabajos). Corre en el servidor, una vez por modelo
local M = {}; local ru8, wu8, cp = buffer.readu8, buffer.writeu8, buffer.copy; local lsh, rsh, band, bor, bxor = bit32.lshift, bit32.rshift, bit32.band, bit32.bor, bit32.bxor
local T = {}; for i = 0, 255 do T[i] = 0 end; for i, c in { string.byte("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", 1, 64) } do T[c] = i - 1 end
function M.b64(l) local tot = 0; for _, s in l do tot += #s // 4 * 3 end; local z = buffer.create(tot + 4); local o = 0; for _, s in l do local b = buffer.fromstring(s); for i = 0, #s - 4, 4 do local v = T[ru8(b, i)] * 262144 + T[ru8(b, i + 1)] * 4096 + T[ru8(b, i + 2)] * 64 + T[ru8(b, i + 3)]; wu8(z, o, v // 65536); wu8(z, o + 1, v // 256 % 256); wu8(z, o + 2, v % 256); o += 3 end end; return z end
-- z: datos crudos LZMA1 sin cabecera; n: tamaño final; lc, lp, pb: los de quien lo apretó; respira(): se llama cada tanto para no trabar el servidor
function M.abre(z, n, lc, lp, pb, respira)
	local r = buffer.create(n); local ip = 5; local range, code = 0xFFFFFFFF, 0; for i = 1, 4 do code = code * 256 + ru8(z, i) end
	local P = table.create(1846 + lsh(768, lc + lp) + 1, 1024) -- todas las probabilidades en una sola tabla
	local ISM, IREP, G0, G1, G2, R0L, SLOT, SPEC, ALIGN, LEN, RLEN, LIT = 1, 193, 205, 217, 229, 241, 433, 689, 805, 821, 1335, 1849; for i = #P + 1, LIT + lsh(768, lc + lp) do P[i] = 1024 end
	local function bit_(i) local p = P[i]; local b = rsh(range, 11) * p; if code < b then range = b; P[i] = p + rsh(2048 - p, 5); if range < 16777216 then range *= 256; code = code * 256 + ru8(z, ip); ip += 1 end; return 0 end; range -= b; code -= b; P[i] = p - rsh(p, 5); if range < 16777216 then range *= 256; code = code * 256 + ru8(z, ip); ip += 1 end; return 1 end
	local function arbol(b, k) local m = 1; for _ = 1, k do m = m + m + bit_(b + m) end; return m - lsh(1, k) end
	local function alreves(b, k) local m, s = 1, 0; for i = 0, k - 1 do local q = bit_(b + m); m = m + m + q; if q == 1 then s += lsh(1, i) end end; return s end
	local function directo(k) local s = 0; for _ = 1, k do range = rsh(range, 1); local q = 0; if code >= range then code -= range; q = 1 end; s = s + s + q; if range < 16777216 then range *= 256; code = code * 256 + ru8(z, ip); ip += 1 end end; return s end
	local function largo(b, ps) if bit_(b) == 0 then return arbol(b + 2 + ps * 8, 3) end; if bit_(b + 1) == 0 then return 8 + arbol(b + 130 + ps * 8, 3) end; return 16 + arbol(b + 258, 8) end
	local st, d0, d1, d2, d3 = 0, 0, 0, 0, 0; local o, prev = 0, 0; local mpb, mlp = lsh(1, pb) - 1, lsh(1, lp) - 1; local vez = 0
	while o < n do
		vez += 1; if vez % 4096 == 0 and respira then respira() end; local ps = band(o, mpb)
		if bit_(ISM + st * 16 + ps) == 0 then
			local b = LIT + 768 * (lsh(band(o, mlp), lc) + rsh(prev, 8 - lc)); local s = 1
			if st >= 7 then local mb = ru8(r, o - d0 - 1); repeat mb *= 2; local w = band(mb, 256); local q = bit_(b + 256 + w + s); s = s + s + q; if (w ~= 0) ~= (q == 1) then break end until s >= 256 end
			while s < 256 do s = s + s + bit_(b + s) end; prev = s - 256; wu8(r, o, prev); o += 1; st = st < 4 and 0 or st < 10 and st - 3 or st - 6
		else
			local L
			if bit_(IREP + st) == 1 then
				if bit_(G0 + st) == 0 then if bit_(R0L + st * 16 + ps) == 0 then st = st < 7 and 9 or 11; prev = ru8(r, o - d0 - 1); wu8(r, o, prev); o += 1; continue end
				else local d; if bit_(G1 + st) == 0 then d = d1 else if bit_(G2 + st) == 0 then d = d2 else d = d3; d3 = d2 end; d2 = d1 end; d1 = d0; d0 = d end
				L = largo(RLEN, ps); st = st < 7 and 8 or 11
			else
				d3 = d2; d2 = d1; d1 = d0; L = largo(LEN, ps); st = st < 7 and 7 or 10; local sl = arbol(SLOT + (L < 4 and L or 3) * 64, 6)
				if sl < 4 then d0 = sl else local k = rsh(sl, 1) - 1; d0 = lsh(2 + band(sl, 1), k); if sl < 14 then d0 += alreves(SPEC + d0 - sl, k) else d0 += directo(k - 4) * 16; d0 += alreves(ALIGN, 4) end end
			end
			L += 2; if d0 >= o then error("datos rotos") end; if L > n - o then L = n - o end; local a = o - d0 - 1; if d0 + 1 >= L then cp(r, o, r, a, L); o += L else for _ = 1, L do wu8(r, o, ru8(r, a)); o += 1; a += 1 end end; prev = ru8(r, o - 1)
		end
	end; return r
end
-- los modelos viajan ordenados por clase de dato (así ocupan menos): acá vuelven al orden que lee el juego
local ru16, wu16 = buffer.readu16, buffer.writeu16
function M.arma(r, n, respira)
	local o = buffer.create(n); local q = ru16(r, 0); wu16(o, 0, q); local H = table.create(q); local pU = 2 + 36 * q; local sU, sK, sV, sC, sA, sN, sT = 0, 0, 0, 0, 0, 0, 0
	for i = 1, q do local a = 2 + (i - 1) * 36; local f = ru8(r, a + 1); local nv, nc, nn, nu, nf = ru16(r, a + 2), ru16(r, a + 4), ru16(r, a + 6), ru16(r, a + 8), ru16(r, a + 10); local h = { a, nv * 6, (nc + nn) * 3, nu * 4, nf, f // 4 % 2 == 1 and 4 or 1, f // 2 % 2 == 1 and 4 or 0 }; H[i] = h; sV += h[2]; sC += h[3]; sU += h[4]; sK += nf; sA += nf * 8; sN += nf * 2 * h[6]; sT += nf * 2 * h[7] end
	local pK = pU + sU; local pV = pK + sK; local pC = pV + sV; local p1 = pC + sC; local p2 = p1 + sA; local p3 = p2 + sA; local p4 = p3 + sN; local w = 2; local L = {}
	local function lista(p, nf, c) local m = nf * c; local a = 0; for j = 1, m do a = (a + ru16(r, p)) % 65536; L[j] = a; p += 2 end; local u = 0; for k = 1, c do for j = k, m, c do local x = L[j]; wu16(o, w, (x - u) % 65536); u = x; w += 2 end end; return p end
	for _, h in H do local nf = h[5]; cp(o, w, r, h[1], 36); w += 36; cp(o, w, r, pV, h[2]); w += h[2]; pV += h[2]; cp(o, w, r, pC, h[3]); w += h[3]; pC += h[3]; if h[4] > 0 then cp(o, w, r, pU, h[4]); w += h[4]; pU += h[4] end; cp(o, w, r, pK, nf); w += nf; pK += nf
		p1 = lista(p1, nf, 4); p2 = lista(p2, nf, 4); p3 = lista(p3, nf, h[6]); if h[7] > 0 then p4 = lista(p4, nf, 4) end; if respira then respira() end end
	return o
end
return M
