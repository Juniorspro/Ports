--!native
--!optimize 2
-- DATOS: abre lo que viene guardado en texto (base 64 + LZ4) y las fotos comprimidas por bloques de 4x4
local AS = game:GetService("AssetService"); local min, max = math.min, math.max; local M = {}; local ru8, ru16, ru32, rf, cp = buffer.readu8, buffer.readu16, buffer.readu32, buffer.readf32, buffer.copy
local T = table.create(256, 0); for i, c in { string.byte("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", 1, 64) } do T[c + 1] = i - 1 end
-- presupuesto: nadie calcula más de `paso` segundos por cuadro
local marca, usado = os.clock(), 0; M.paso = .004; game:GetService("RunService").Heartbeat:Connect(function() usado = 0; marca = os.clock() end)
function M.respira() local t = os.clock(); usado += t - marca; marca = t; if usado > M.paso then repeat task.wait() until usado <= M.paso; marca = os.clock() end end
local respira = M.respira
function M.abrir(l, n) -- lista de textos -> buffer
	local tot = 0; for _, s in l do tot += #s // 4 * 3 end; local z = buffer.create(tot + 4); local o = 0
	for _, s in l do local b = buffer.fromstring(s); for i = 0, #s - 4, 4 do local w = ru32(b, i); local v = T[w % 256 + 1] * 262144 + T[w // 256 % 256 + 1] * 4096 + T[w // 65536 % 256 + 1] * 64 + T[w // 16777216 + 1]; buffer.writeu32(z, o, v // 65536 + v // 256 % 256 * 256 + v % 256 * 65536); o += 3; if i % 32768 == 0 then respira() end end end
	if not n then return z end
	local r = buffer.create(n); local i, k = 0, 0; local gi = 0
	while true do
		local t = ru8(z, i); i += 1; local ll = t // 16; if ll == 15 then repeat local q = ru8(z, i); i += 1; ll += q until q < 255 end
		if ll > 0 then cp(r, k, z, i, ll); i += ll; k += ll end; if k >= n then break end
		local d = ru16(z, i); i += 2; local ml = t % 16; if ml == 15 then repeat local q = ru8(z, i); i += 1; ml += q until q < 255 end; ml += 4
		while ml > 0 do local c = ml < d and ml or d; cp(r, k, r, k - d, c); k += c; ml -= c; d += c end
		gi += 1; if gi % 2048 == 0 then respira() end
	end; return r
end
local mias, de = {}, {}
local C5, C6 = {}, {}; for i = 0, 31 do C5[i] = i * 255 // 31 end; for i = 0, 63 do C6[i] = i * 255 // 63 end
function M.fijar(e) local ok, _, op = pcall(function() return AS:CreateDataModelContentAsync(Content.fromObject(e)) end); if ok and op then e:Destroy(); return op, true end; M.sueltas = (M.sueltas or 0) + 1; local co = coroutine.running(); if mias[co] == e then mias[co] = false end; if M.sueltas < 4 then warn("CIU no se pudo fijar " .. tostring(_)) end; return Content.fromObject(e) end
-- el motor deja tener sólo unas pocas mallas abiertas a la vez (se midió: 2 en una prueba); el tope se ajusta solo
local vivas = 0; M.tope = 2; M.fallos = 0 -- quién tiene abierta cada malla (si ese hilo falla, se la sacamos)
local function libera(co) local m = mias[co]; if m == nil then return end; mias[co] = nil; vivas -= 1; if m then pcall(function() m:Destroy() end) end end
local esp = 0; function M.nueva(baja) local co = coroutine.running(); libera(co); if baja then task.wait(); while vivas >= M.tope or esp > 0 or M.ocupada do task.wait() end else esp += 1; while vivas >= M.tope do task.wait() end; esp -= 1 end; vivas += 1; mias[co] = false; de[co] = { debug.info(2, "sl") }; de[co][3] = os.clock(); de[co].f = "abre"; local m = AS:CreateEditableMesh(); local t0 = os.clock()
	while not m do M.tope = max(1, min(M.tope, vivas - 1)); M.techo = M.tope; M.bien = 0; M.fallos += 1; if os.clock() - t0 > 40 then libera(co); error("sin memoria para mallas") end; task.wait(.25); m = AS:CreateEditableMesh() end; mias[co] = m; de[co].f = "arma"; return m end
function M.parte(m) local co = coroutine.running(); if de[co] then de[co].f = "fija" end; local op, bien = M.fijar(m); if bien then libera(co) end; if de[co] then de[co].f = "pieza" end; local ok, p = pcall(function() return AS:CreateMeshPartAsync(op, { CollisionFidelity = Enum.CollisionFidelity.Box }) end); libera(co); if not ok then error(p) end; M.bien = (M.bien or 0) + 1; if M.bien > 30 and M.tope < (M.techo or 6) then M.tope += 1; M.bien = 0 end; return p end
function M.cuida(f, ...) local r = table.pack(xpcall(f, debug.traceback, ...)); if not r[1] then libera(coroutine.running()) end; return table.unpack(r, 1, r.n) end
function M.vivas() local n = 0; for _ in mias do n += 1 end; local s = vivas .. "/" .. M.tope; for co in mias do local d = de[co]; s ..= (" [%s:%s %s %.0fs]"):format(tostring(d[1]):match("[^.]*$"), tostring(d[2]), d.f, os.clock() - d[3]) end; return s end
function M.foto(b, o, W, H, menos) -- bloques -> imagen (menos = 2: a la mitad, para celulares con poca memoria)
	local m = menos or 1; local w, h = W // m, H // m; local p = buffer.create(w * h * 4); local wu = buffer.writeu32; local lado = 4 // m
	for by = 0, H // 4 - 1 do for bx = 0, W // 4 - 1 do
		local a, c, k = ru16(b, o), ru16(b, o + 2), ru32(b, o + 4); o += 8; local r0, g0, b0, r1, g1, b1 = C5[a // 2048], C6[a // 32 % 64], C5[a % 32], C5[c // 2048], C6[c // 32 % 64], C5[c % 32]
		local P0, P1 = 4278190080 + b0 * 65536 + g0 * 256 + r0, 4278190080 + b1 * 65536 + g1 * 256 + r1; local P2 = 4278190080 + (2 * b0 + b1) // 3 * 65536 + (2 * g0 + g1) // 3 * 256 + (2 * r0 + r1) // 3; local P3 = 4278190080 + (b0 + 2 * b1) // 3 * 65536 + (g0 + 2 * g1) // 3 * 256 + (r0 + 2 * r1) // 3
		local q = (by * lado * w + bx * lado) * 4
		if m == 1 then for _ = 1, 4 do for x = 0, 12, 4 do local s = k % 4; k = k // 4; wu(p, q + x, s == 0 and P0 or s == 1 and P1 or s == 2 and P2 or P3) end; q += w * 4 end
		else for f = 0, 1 do for x = 0, 1 do local s = bit32.extract(k, f * 16 + x * 4 + 0, 2); wu(p, q + x * 4, s == 0 and P0 or s == 1 and P1 or s == 2 and P2 or P3) end; q += w * 4 end end
	end; respira() end
	local e; local t0 = os.clock(); while not e and os.clock() - t0 < 20 do e = AS:CreateEditableImage({ Size = Vector2.new(w, h) }); if not e then task.wait(.1) end end; if not e then return nil, o end
	e:WritePixelsBuffer(Vector2.zero, Vector2.new(w, h), p); return M.fijar(e), o
end
return M
