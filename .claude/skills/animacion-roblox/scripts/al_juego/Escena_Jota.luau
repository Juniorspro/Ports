--!native
--!optimize 2
-- JOTA: abre fotos JPEG comunes (4:2:0, tablas fijas; ver r6k/jota.py). Se usa para los fondos pintados de las ultis: ocupan diez veces menos que por bloques.
local QT = { { 19, 13, 14, 17, 14, 12, 19, 17, 15, 17, 21, 20, 19, 23, 29, 48, 31, 29, 26, 26, 29, 58, 42, 44, 35, 48, 69, 61, 73, 71, 68, 61, 67, 65, 76, 86, 109, 93, 76, 81, 104, 82, 65, 67, 95, 130, 96, 104, 113, 117, 123, 124, 123, 74, 92, 134, 144, 133, 119, 143, 109, 120, 123, 118 }, { 20, 21, 21, 29, 25, 29, 56, 31, 31, 56, 118, 79, 67, 79, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118, 118 } }
local HT = { [0] = { { 0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0 }, { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 } }, [16] = { { 0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125 }, { 1, 2, 3, 0, 4, 17, 5, 18, 33, 49, 65, 6, 19, 81, 97, 7, 34, 113, 20, 50, 129, 145, 161, 8, 35, 66, 177, 193, 21, 82, 209, 240, 36, 51, 98, 114, 130, 9, 10, 22, 23, 24, 25, 26, 37, 38, 39, 40, 41, 42, 52, 53, 54, 55, 56, 57, 58, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 89, 90, 99, 100, 101, 102, 103, 104, 105, 106, 115, 116, 117, 118, 119, 120, 121, 122, 131, 132, 133, 134, 135, 136, 137, 138, 146, 147, 148, 149, 150, 151, 152, 153, 154, 162, 163, 164, 165, 166, 167, 168, 169, 170, 178, 179, 180, 181, 182, 183, 184, 185, 186, 194, 195, 196, 197, 198, 199, 200, 201, 202, 210, 211, 212, 213, 214, 215, 216, 217, 218, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250 } }, [1] = { { 0, 3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0 }, { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11 } }, [17] = { { 0, 2, 1, 2, 4, 4, 3, 4, 7, 5, 4, 4, 0, 1, 2, 119 }, { 0, 1, 2, 3, 17, 4, 5, 33, 49, 6, 18, 65, 81, 7, 97, 113, 19, 34, 50, 129, 8, 20, 66, 145, 161, 177, 193, 9, 35, 51, 82, 240, 21, 98, 114, 209, 10, 22, 36, 52, 225, 37, 241, 23, 24, 25, 26, 38, 39, 40, 41, 42, 53, 54, 55, 56, 57, 58, 67, 68, 69, 70, 71, 72, 73, 74, 83, 84, 85, 86, 87, 88, 89, 90, 99, 100, 101, 102, 103, 104, 105, 106, 115, 116, 117, 118, 119, 120, 121, 122, 130, 131, 132, 133, 134, 135, 136, 137, 138, 146, 147, 148, 149, 150, 151, 152, 153, 154, 162, 163, 164, 165, 166, 167, 168, 169, 170, 178, 179, 180, 181, 182, 183, 184, 185, 186, 194, 195, 196, 197, 198, 199, 200, 201, 202, 210, 211, 212, 213, 214, 215, 216, 217, 218, 226, 227, 228, 229, 230, 231, 232, 233, 234, 242, 243, 244, 245, 246, 247, 248, 249, 250 } } }
local ru8, ru32, wu8, wu32, rf, wf, ru16, wu16 = buffer.readu8, buffer.readu32, buffer.writeu8, buffer.writeu32, buffer.readf32, buffer.writef32, buffer.readu16, buffer.writeu16; local swap, sl, sr, band = bit32.byteswap, bit32.lshift, bit32.rshift, bit32.band
local ZZ = { 0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63 }
local M = {}; local H, F, Z
local function prepara()
	H = {}; for c, t in HT do local b = buffer.create(131072); local co, k = 0, 0; for l = 1, 16 do local paso = 2 ^ (16 - l); for _ = 1, t[1][l] do k += 1; local v = l * 256 + t[2][k]; for i = co * paso, co * paso + paso - 1 do wu16(b, i * 2, v) end; co += 1 end; co *= 2 end; H[c] = b end
	local A = { 1, 1.387039845, 1.306562965, 1.175875602, 1, .785694958, .541196100, .275899379 }; F = {}; Z = buffer.create(64 * 4); for i = 0, 63 do wu32(Z, i * 4, ZZ[i + 1] * 4) end
	for j = 1, 2 do local b = buffer.create(256); for i = 0, 63 do local z = ZZ[i + 1]; wf(b, i * 4, QT[j][i + 1] * A[z // 8 + 1] * A[z % 8 + 1] / 8) end; F[j] = b end
end
-- un bloque de 8x8: lee los números, los multiplica y los vuelve imagen en `s` desde el lugar `o` (filas cada `an`)
local C = buffer.create(256)
local function bloque(b, bp, dc, hd, ha, q, s, o, an)
	local w = sl(swap(ru32(b, sr(bp, 3))), band(bp, 7)); local e = ru16(hd, sr(w, 16) * 2); local n = band(e, 255); bp += sr(e, 8)
	if n > 0 then local x = sr(sl(swap(ru32(b, sr(bp, 3))), band(bp, 7)), 32 - n); if x < sl(1, n - 1) then x -= sl(1, n) - 1 end; dc += x; bp += n end
	local k = 1; local lleno = false; local col = 0
	while k < 64 do
		local d = band(bp, 7); w = swap(ru32(b, sr(bp, 3))); e = ru16(ha, sr(sl(w, d), 16) * 2); local l = sr(e, 8); local r = band(e, 255); bp += l
		if r == 0 then break end; if r == 240 then k += 16; continue end; if not lleno then lleno = true; buffer.fill(C, 0, 0) end
		k += sr(r, 4); n = band(r, 15); local x; if l + n + d <= 32 then x = sr(sl(w, d + l), 32 - n) else x = sr(sl(swap(ru32(b, sr(bp, 3))), band(bp, 7)), 32 - n) end; bp += n; if x < sl(1, n - 1) then x -= sl(1, n) - 1 end
		local z = ru32(Z, k * 4); wf(C, z, x * rf(q, k * 4)); col = bit32.bor(col, sl(1, band(sr(z, 2), 7))); k += 1
	end
	local d0 = dc * rf(q, 0) + 128.5
	if not lleno then local v = d0 < 0 and 0 or d0 > 255 and 255 or d0 // 1; v *= 16843009; for _ = 1, 8 do wu32(s, o, v); wu32(s, o + 4, v); o += an end; return bp, dc end
	wf(C, 0, d0); col = bit32.bor(col, 1)
	for i = 0, 28, 4 do if band(sr(col, i / 4), 1) == 1 then
			local a0, a1, a2, a3, a4, a5, a6, a7 = rf(C, i), rf(C, i + 32), rf(C, i + 64), rf(C, i + 96), rf(C, i + 128), rf(C, i + 160), rf(C, i + 192), rf(C, i + 224)
			local t0, t1 = a0 + a4, a0 - a4; local t3 = a2 + a6; local t2 = (a2 - a6) * 1.414213562 - t3; local p0, p3, p1, p2 = t0 + t3, t0 - t3, t1 + t2, t1 - t2
			local z3, z0, z1, z2 = a5 + a3, a5 - a3, a1 + a7, a1 - a7; local s7 = z1 + z3; local z5 = (z0 + z2) * 1.847759065; local s6 = z5 - z0 * 2.613125930 - s7; local s5 = (z1 - z3) * 1.414213562 - s6; local s4 = z5 - z2 * 1.082392200 - s5
			wf(C, i, p0 + s7); wf(C, i + 224, p0 - s7); wf(C, i + 32, p1 + s6); wf(C, i + 192, p1 - s6); wf(C, i + 64, p2 + s5); wf(C, i + 160, p2 - s5); wf(C, i + 96, p3 + s4); wf(C, i + 128, p3 - s4) end end
	for i = 0, 224, 32 do
		local a0, a1, a2, a3, a4, a5, a6, a7 = rf(C, i), rf(C, i + 4), rf(C, i + 8), rf(C, i + 12), rf(C, i + 16), rf(C, i + 20), rf(C, i + 24), rf(C, i + 28)
		local t0, t1 = a0 + a4, a0 - a4; local t3 = a2 + a6; local t2 = (a2 - a6) * 1.414213562 - t3; local p0, p3, p1, p2 = t0 + t3, t0 - t3, t1 + t2, t1 - t2
		local z3, z0, z1, z2 = a5 + a3, a5 - a3, a1 + a7, a1 - a7; local s7 = z1 + z3; local z5 = (z0 + z2) * 1.847759065; local s6 = z5 - z0 * 2.613125930 - s7; local s5 = (z1 - z3) * 1.414213562 - s6; local s4 = z5 - z2 * 1.082392200 - s5
		local v = p0 + s7; wu8(s, o, v < 0 and 0 or v > 255 and 255 or v // 1); v = p1 + s6; wu8(s, o + 1, v < 0 and 0 or v > 255 and 255 or v // 1); v = p2 + s5; wu8(s, o + 2, v < 0 and 0 or v > 255 and 255 or v // 1); v = p3 + s4; wu8(s, o + 3, v < 0 and 0 or v > 255 and 255 or v // 1)
		v = p3 - s4; wu8(s, o + 4, v < 0 and 0 or v > 255 and 255 or v // 1); v = p2 - s5; wu8(s, o + 5, v < 0 and 0 or v > 255 and 255 or v // 1); v = p1 - s6; wu8(s, o + 6, v < 0 and 0 or v > 255 and 255 or v // 1); v = p0 - s7; wu8(s, o + 7, v < 0 and 0 or v > 255 and 255 or v // 1); o += an
	end
	return bp, dc
end
-- b: paquete · o: dónde empieza · w, h: tamaño (múltiplos de 16) · mitad: sale a la mitad de cada lado → píxeles RGBA, ancho, alto
function M.abre(b, o, w, h, mitad, respira)
	if not H then prepara() end; local m = mitad and 2 or 1; local W, A = w // m, h // m; local p = buffer.create(W * A * 4); local Y, U, V = buffer.create(w * 16), buffer.create(w * 4), buffer.create(w * 4); local c = w // 2; local bp = o * 8; local y0, u0, v0 = 0, 0, 0; local H0, H16, H1, H17, F1, F2 = H[0], H[16], H[1], H[17], F[1], F[2]; local k = 0
	for _ = 1, h // 16 do
		for x = 0, w - 16, 16 do
			bp, y0 = bloque(b, bp, y0, H0, H16, F1, Y, x, w); bp, y0 = bloque(b, bp, y0, H0, H16, F1, Y, x + 8, w); bp, y0 = bloque(b, bp, y0, H0, H16, F1, Y, x + w * 8, w); bp, y0 = bloque(b, bp, y0, H0, H16, F1, Y, x + w * 8 + 8, w); bp, u0 = bloque(b, bp, u0, H1, H17, F2, U, x // 2, c); bp, v0 = bloque(b, bp, v0, H1, H17, F2, V, x // 2, c)
		end
		for y = 0, 7 do local q = y * 2 * w; local z = y * c; for x = 0, c - 1 do
				local u, v = ru8(U, z + x) - 128, ru8(V, z + x) - 128; local r, g, a = 1.402 * v + .5, -.344136 * u - .714136 * v + .5, 1.772 * u + .5; local i = q + x * 2
				if mitad then local l = (ru8(Y, i) + ru8(Y, i + 1) + ru8(Y, i + w) + ru8(Y, i + w + 1)) * .25; local R, G, B = l + r, l + g, l + a; wu32(p, k + (y * W + x) * 4, (R < 0 and 0 or R > 255 and 255 or R // 1) + (G < 0 and 0 or G > 255 and 255 or G // 1) * 256 + (B < 0 and 0 or B > 255 and 255 or B // 1) * 65536 + 4278190080)
				else local s = k + i * 4; local l = ru8(Y, i); local R, G, B = l + r, l + g, l + a; wu32(p, s, (R < 0 and 0 or R > 255 and 255 or R // 1) + (G < 0 and 0 or G > 255 and 255 or G // 1) * 256 + (B < 0 and 0 or B > 255 and 255 or B // 1) * 65536 + 4278190080)
					l = ru8(Y, i + 1); R = l + r; G = l + g; B = l + a; wu32(p, s + 4, (R < 0 and 0 or R > 255 and 255 or R // 1) + (G < 0 and 0 or G > 255 and 255 or G // 1) * 256 + (B < 0 and 0 or B > 255 and 255 or B // 1) * 65536 + 4278190080); s += w * 4
					l = ru8(Y, i + w); R = l + r; G = l + g; B = l + a; wu32(p, s, (R < 0 and 0 or R > 255 and 255 or R // 1) + (G < 0 and 0 or G > 255 and 255 or G // 1) * 256 + (B < 0 and 0 or B > 255 and 255 or B // 1) * 65536 + 4278190080)
					l = ru8(Y, i + w + 1); R = l + r; G = l + g; B = l + a; wu32(p, s + 4, (R < 0 and 0 or R > 255 and 255 or R // 1) + (G < 0 and 0 or G > 255 and 255 or G // 1) * 256 + (B < 0 and 0 or B > 255 and 255 or B // 1) * 65536 + 4278190080) end end end
		k += W * (16 // m) * 4; if respira then respira() end
	end
	return p, W, A
end
return M
