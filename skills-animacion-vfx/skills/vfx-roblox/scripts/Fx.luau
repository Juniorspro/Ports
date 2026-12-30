--!native
--!optimize 2
-- FX: reproduce los efectos hechos en Blender. Cada efecto son varios cuadros modelados (mallas), y cada cuadro tiene capas de color liso:
-- tinta, índigo, lavanda, blanco y grises. Las mallas se arman una sola vez al entrar, de a poquito, y después sólo se prenden y se apagan.
local AS = game:GetService("AssetService"); local M = { listo = {}, n = 0, total = 1 }; local V, CF = Vector3.new, CFrame.new
local ru8, ru16, ru32, rf = buffer.readu8, buffer.readu16, buffer.readu32, buffer.readf32; local C3 = Color3.fromRGB
-- paletas: tinta, índigo, lavanda, blanco, gris claro, gris oscuro, contorno
local function pal(t, i, l, b, g, o) return { t, i, l, b, g, o, t } end
M.AZUL = pal(C3(8, 9, 24), C3(48, 42, 236), C3(112, 124, 246), C3(250, 251, 255), C3(140, 146, 180), C3(76, 82, 122)); M.VIO = pal(C3(12, 7, 26), C3(88, 34, 226), C3(150, 112, 246), C3(252, 250, 255), C3(142, 134, 178), C3(82, 72, 122)); M.CEL = pal(C3(6, 11, 28), C3(20, 84, 232), C3(86, 160, 248), C3(248, 253, 255), C3(138, 150, 178), C3(72, 88, 122))
-- colores de historieta: se escriben como se quieren VER y se corrigen, porque el material luminoso aclara los tonos medios
local XN, YN = { 0, 1, 4, 10, 28, 39, 60, 215, 224, 231, 244, 252, 255 }, { 0, 20, 34, 44, 58, 64, 72, 128, 134, 140, 156, 180, 205 }; local function ne(v) for i = 2, 13 do if v <= XN[i] then return YN[i - 1] + (YN[i] - YN[i - 1]) * (v - XN[i - 1]) / (XN[i] - XN[i - 1]) end end; return 205 end
local function neo(r, g, b) return C3(ne(r), ne(g), ne(b)) end; M.neo = neo; local TI, BB = C3(7, 3, 18), C3(252, 252, 255)
M.MAG = pal(TI, neo(224, 10, 104), neo(255, 96, 176), BB, neo(226, 150, 214), neo(120, 40, 128)); M.CIA = pal(TI, neo(0, 92, 240), neo(40, 214, 255), BB, neo(150, 190, 236), neo(48, 70, 150)); M.AMA = pal(TI, neo(255, 104, 10), neo(255, 214, 24), BB, neo(244, 206, 160), neo(150, 74, 60)); M.ROJ = pal(TI, neo(178, 0, 36), neo(255, 44, 60), BB, neo(220, 150, 170), neo(96, 24, 50)); M.VER = pal(TI, neo(0, 168, 110), neo(110, 255, 150), BB, neo(160, 226, 200), neo(30, 96, 90)); M.MOR = pal(TI, neo(104, 26, 240), neo(186, 112, 255), BB, neo(190, 160, 236), neo(84, 50, 150)); M.TIN = pal(TI, TI, TI, TI, TI, TI)
local T = table.create(256, 0); for i, c in { string.byte("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", 1, 64) } do T[c + 1] = i - 1 end
local reloj, tope = 0, .005; local function respira() if os.clock() - reloj > tope then local d = task.wait(); tope = math.clamp(d * .3, .0045, .09); reloj = os.clock() end end
local caja; local FR = {}; M.FR = FR; local inst = {} -- FR[efecto][cuadro] = { {parte, centro, tamaño, capa}... }
local function abrir(R, D, pre) local l, n = {}, 0; for i = 1, D.partes do l[i] = require(R:WaitForChild(pre .. i)); n += #l[i] // 4 * 3 end; local out = buffer.create(n + 4); local o = 0; for _, s in l do local src = buffer.fromstring(s); for i = 0, #s - 4, 4 do local w = ru32(src, i); local v = T[w % 256 + 1] * 262144 + T[w // 256 % 256 + 1] * 4096 + T[w // 65536 % 256 + 1] * 64 + T[w // 16777216 + 1]; buffer.writeu8(out, o, v // 65536); buffer.writeu8(out, o + 1, v // 256 % 256); buffer.writeu8(out, o + 2, v % 256); o += 3; if i % 8192 == 0 then respira() end end end; return out, n end
local function malla(b, h)
	local m = AS:CreateEditableMesh(); local t0 = os.clock(); while not m and os.clock() - t0 < 30 do task.wait(.05); m = AS:CreateEditableMesh() end; if not m then error("sin memoria para mallas") end
	local o = h.o; local s = h.s; local I = table.create(h.nv); local sx, sy, sz = s.X / 1022, s.Y / 1022, s.Z / 1022; for i = 1, h.nv do local q = ru32(b, o); o += 4; I[i] = m:AddVertex(V((bit32.band(q, 1023) - 511) * sx, (bit32.band(bit32.rshift(q, 10), 1023) - 511) * sy, (bit32.rshift(q, 20) - 511) * sz)); if i % 200 == 0 then respira() end end
	local alto = 0; local function lee() local v, d = 0, 1; while true do local q = ru8(b, o); o += 1; v += (q % 128) * d; if q < 128 then break end; d *= 128 end; local a = alto - v; if a + 1 > alto then alto = a + 1 end; return I[a + 1] end
	for i = 1, h.nt do local x, y, z = lee(), lee(), lee(); m:AddTriangle(x, y, z); if h.doble then m:AddTriangle(x, z, y) end; if i % 150 == 0 then respira() end end
	local ok, _, op = pcall(function() return AS:CreateDataModelContentAsync(Content.fromObject(m)) end); local con = ok and op or Content.fromObject(m); local p = AS:CreateMeshPartAsync(con, { CollisionFidelity = Enum.CollisionFidelity.Box }); if ok and op then m:Destroy() end; return p
end
M.malla = malla; M.respira = function() respira() end
function M.lista(R, D, pre) -- lee un paquete de mallas de Blender
	reloj = os.clock(); local b = abrir(R, D, pre); local cola = {}; local o = 0
	for c = 1, D.mallas do
		local h = { e = ru8(b, o) + 1, k = ru8(b, o + 1) + 1, c = ru8(b, o + 2) + 1, doble = ru8(b, o + 3) == 1, nv = ru16(b, o + 4), nt = ru16(b, o + 6), ce = V(rf(b, o + 8), rf(b, o + 12), rf(b, o + 16)), s = V(rf(b, o + 20), rf(b, o + 24), rf(b, o + 28)) }; h.o = o + 32; o = h.o + h.nv * 4; for _ = 1, h.nt * 3 do while ru8(b, o) > 127 do o += 1 end; o += 1 end; cola[c] = h; if c % 8 == 0 then respira() end
	end; return b, cola
end
function M.cargar(R, carpeta, aviso)
	caja = carpeta; local D = require(R:WaitForChild("FxD")); local b, cola = M.lista(R, D, "Fx_"); local falta = {}; for _, h in cola do falta[h.e] = (falta[h.e] or 0) + 1 end
	for i, d in D.n do local f = {}; for k = 1, d[2] do f[k] = {} end; FR[d[1]] = { f = f, N = d[2], bucle = d[3], copias = {} } end; M.total = #cola; local i, vivos = 0, 0
	for _ = 1, 2 do vivos += 1; task.spawn(function() while i < #cola do i += 1; local h = cola[i]; local ok, p = pcall(malla, b, h); if not ok then if not M.mal then M.mal = p; warn("[MOV] efectos: " .. tostring(p)) end; break end
		local d = D.n[h.e]; p.Name = d[1]; p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false; p.Material = Enum.Material.Neon; p.Transparency = 1; p.CFrame = CF(0, -60, 0); p.Parent = caja; local l = FR[d[1]].f[h.k]; l[#l + 1] = { p, h.ce, h.s, h.c }; M.n += 1; falta[h.e] -= 1; if falta[h.e] == 0 then M.listo[d[1]] = true; if aviso then aviso(M.n, d[1]) end end end; vivos -= 1; if vivos == 0 and aviso then aviso(M.n, nil) end end) end
end
-- copia libre de un efecto (la primera es la original; las demás comparten la misma malla)
local MAXC = { viento = 4, aro = 4, humo = 3, tajo = 3, remolino = 2, lanza = 2, agujas = 2, chispas = 2, estallido = 2, puntos = 2, lineas = 2, salpica = 1, piso = 2, arcos = 2, corona = 3, erizo = 3, estrella = 3, garra = 3, aros = 6, tinta = 3, nova = 4, pua = 3, esquirla = 4, destello = 6, vueltas = 4, cupula = 2, llama = 2, rayo = 4 }
local function copia(n) local F = FR[n]; local C = F.copias; if #C == 0 then C[1] = { f = F.f } end; for _, c in C do if not c.uso then return c end end; if #C < (MAXC[n] or 2) then local f = {}; for k, l in F.f do local q = {}; for j, x in l do local p = x[1]:Clone(); p.Transparency = 1; p.Parent = caja; q[j] = { p, x[2], x[3], x[4] } end; f[k] = q end; local c = { f = f }; C[#C + 1] = c; return c end; local v = C[1]; for _, c in C do if c.uso.t / c.uso.T > v.uso.t / v.uso.T then v = c end end; M.corta(v.uso); return v end
local function apaga(x) if x.k then for _, q in x.c.f[x.k] do q[1].Transparency = 1 end; x.k = nil end end
function M.corta(x) if x and not x.fin then apaga(x); x.fin = true; x.c.uso = nil end end
-- toca un efecto. cf: CFrame o función que lo devuelve; tam: número o Vector3; T: duración; o = { pal, de, a (escala al empezar y al terminar), gira (rad/s en su eje Y), vueltas, alfa }
function M.toca(n, cf, tam, dur, o)
	if not M.listo[n] then return nil end; o = o or {}; local c = copia(n); local x = { n = n, c = c, cf = cf, tam = typeof(tam) == "number" and V(tam, tam, tam) or tam, t = 0, T = dur, N = FR[n].N, bucle = FR[n].bucle, v = o.vueltas or 1, de = o.de or 1, a = o.a or 1, gira = o.gira or 0, alfa = o.alfa or 0, ret = o.ret or 0, sigue = o.sigue, tapa = n == "humo" or n == "viento" or n == "arcos" }
	local pl = o.pal or M.AZUL; if c.pal ~= pl then c.pal = pl; for _, l in c.f do for _, q in l do q[1].Color = pl[q[4]] end end end; c.uso = x; inst[#inst + 1] = x; return x
end
function M.paso(dt, ojo) -- ojo: posición de la cámara; lo que la tapa se deshace enseguida
	for i = #inst, 1, -1 do local x = inst[i]
		if x.fin then inst[i] = inst[#inst]; inst[#inst] = nil
		elseif x.ret > 0 then x.ret -= dt
		else
			local q = x.t / x.T; if q >= 1 and not x.sinfin then M.corta(x); inst[i] = inst[#inst]; inst[#inst] = nil
			else
				local k = x.bucle and math.floor(x.t / x.T * x.N * x.v) % x.N + 1 or math.min(math.floor(q * x.N) + 1, x.N); if k ~= x.k then apaga(x); x.k = k; for _, p in x.c.f[k] do p[1].Transparency = x.alfa end end
				local e = 1 - (1 - math.min(q, 1)) ^ 2.4; local s = x.tam * (x.de + (x.a - x.de) * e); if type(x.cf) == "function" then x.ult = x.cf(x) or x.ult else x.ult = x.cf end; local cf = x.ult; if x.gira ~= 0 then cf *= CFrame.Angles(0, x.gira * x.t, 0) end
				for _, p in x.c.f[k] do p[1].Size = p[3] * s; p[1].CFrame = cf * CF(p[2] * s) end; x.t += dt; if ojo and x.tapa and (cf.Position - ojo).Magnitude < math.max(s.X, s.Z) * .95 + 1 then x.t += dt * 4 end
			end
		end
	end
end
function M.limpia() for _, x in inst do M.corta(x) end; table.clear(inst) end
return M
