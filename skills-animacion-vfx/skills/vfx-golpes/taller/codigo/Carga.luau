--!native
--!optimize 2
-- CARGA: le da al motor los dibujos y las mallas. Va del lado del jugador (LocalScript). Dos caminos, se elige uno:
--   Carga.arma(E, carpeta)      arma todo en el teléfono con los módulos P_*; no hay que subir nada. Reparte el trabajo de a poquito para no trabar
--   Carga.subidas(E, imagenes, mallas) usa imágenes y mallas que ya subiste a tu cuenta
-- Los efectos tuyos no se anotan en ningún lado: alcanza con que P_nova_h y P_nova_m estén en la carpeta
local M = { nivel = 2 }; local AS = game:GetService("AssetService"); local V = Vector3.new; local ru8, ru16, rf, wu8, wu32 = buffer.readu8, buffer.readu16, buffer.readf32, buffer.writeu8, buffer.writeu32
local HOJA = { P_enu = "uno", P_end = "dos" }; local MALLA = { P_enm = true, P_enr = true }
local marca = os.clock(); local function respira() if os.clock() - marca > .005 then task.wait(); marca = os.clock() end end -- nunca más de 5 milésimas seguidas
local function saca(m) local d = require(m); local Z = require(script.Parent:WaitForChild("Lz")); return Z.abre(Z.b64(d.d), d.n, 2, 0, 0, respira) end
local function fija(e) local ok, _, c = pcall(function() return AS:CreateDataModelContentAsync(Content.fromObject(e)) end); if ok and c then e:Destroy(); return c end; return Content.fromObject(e) end -- pasa lo editable a contenido común y suelta la memoria
local function imagen(p, W) local e; for _ = 1, 80 do local ok, x = pcall(function() return AS:CreateEditableImage({ Size = Vector2.new(W, W) }) end); if ok and x then e = x; break end; task.wait(.1) end; if not e then error("no se pudo crear la imagen: revisá el permiso Allow Mesh & Image APIs o la memoria") end; e:WritePixelsBuffer(Vector2.zero, Vector2.new(W, W), p); return fija(e) end
-- por cada opacidad, cuánto gris lleva el color y cuánto se ve el centro casi blanco (misma tabla que hace.py)
local function curva(X, Y) local t = {}; local j = 1; for i = 0, 255 do while j < #X - 1 and i > X[j + 1] do j += 1 end; t[i] = math.round(Y[j] + (Y[j + 1] - Y[j]) * (i - X[j]) / (X[j + 1] - X[j])) end; return t end
local GR = curva({ 0, 15, 30, 45, 60, 75, 90, 105, 120, 135, 150, 255 }, { 140, 157, 175, 189, 203, 215, 226, 237, 247, 252, 255, 255 }); local NU = curva({ 0, 135, 150, 165, 180, 195, 210, 225, 240, 248, 251, 253, 254, 255 }, { 0, 0, 6, 19, 36, 60, 85, 114, 164, 200, 208, 217, 226, 245 })
-- hoja: 1024 x 1024 de opacidad guardada como diferencia con el punto de la izquierda; salen dos imágenes, color y centro. div = 2 la arma a la mitad
function M.hoja(m, div) local b = saca(m); local W = 1024; local A = buffer.create(W * W); for y = 0, W - 1 do local a, o = 0, y * W; for x = o, o + W - 1 do a = (a + ru8(b, x)) % 256; wu8(A, x, a) end; respira() end
	local w = W // div; local r = {}; for q = 1, 2 do local p = buffer.create(w * w * 4); for y = 0, w - 1 do for x = 0, w - 1 do local a; if div == 1 then a = ru8(A, y * W + x) else local o = y * 2 * W + x * 2; a = (ru8(A, o) + ru8(A, o + 1) + ru8(A, o + W) + ru8(A, o + W + 1) + 2) // 4 end; if q == 1 then wu32(p, (y * w + x) * 4, a * 16777216 + GR[a] * 65793) else wu32(p, (y * w + x) * 4, NU[a] * 16777216 + 16777215) end end; respira() end; r[q] = imagen(p, w) end; return { c = r[1], n = r[2] }
end
-- mallas: por cada una, nombre, cuántos puntos y caras, caja, puntos (12 bits, como diferencias), tono y caras. pon(nombre, MeshPart)
function M.mallas(m, pon) local b = saca(m); local o, n = 2, ru16(b, 0); for _ = 1, n do local ln = ru8(b, o); local nom = buffer.readstring(b, o + 1, ln); o += 1 + ln; local nv, nf = ru16(b, o), ru16(b, o + 2); o += 4; local lo, hi = V(rf(b, o), rf(b, o + 4), rf(b, o + 8)), V(rf(b, o + 12), rf(b, o + 16), rf(b, o + 20)); o += 24; local d = hi - lo; local op, ot, oc = o, o + nv * 6, o + nv * 7; o = oc + nf * 6
	local e; for _ = 1, 80 do e = AS:CreateEditableMesh(); if e then break end; task.wait(.1) end; if not e then error("sin memoria para mallas") end; local I, K, T = table.create(nv), table.create(nv), {}; local N = e:AddNormal(V(0, 1, 0)); local x, y, z = 0, 0, 0
	for i = 0, nv - 1 do x = (x + ru8(b, op + i) + ru8(b, op + nv + i) * 256) % 65536; y = (y + ru8(b, op + nv * 2 + i) + ru8(b, op + nv * 3 + i) * 256) % 65536; z = (z + ru8(b, op + nv * 4 + i) + ru8(b, op + nv * 5 + i) * 256) % 65536; I[i + 1] = e:AddVertex(V(x / 4095 - .5, y / 4095 - .5, z / 4095 - .5) * d); local t = ru8(b, ot + i); if not T[t] then local g = .45 + .55 * t / 255; T[t] = e:AddColor(Color3.new(g, g, g), 1) end; K[i + 1] = T[t]; if i % 200 == 199 then respira() end end
	local a = 0; local q = table.create(3); for i = 0, nf * 3 - 1 do a = (a + ru8(b, oc + i) + ru8(b, oc + nf * 3 + i) * 256) % 65536; q[i % 3 + 1] = a + 1; if i % 3 == 2 then local f = e:AddTriangle(I[q[1]], I[q[2]], I[q[3]]); e:SetFaceNormals(f, { N, N, N }); e:SetFaceColors(f, { K[q[1]], K[q[2]], K[q[3]] }) end; if i % 600 == 599 then respira() end end
	local p = AS:CreateMeshPartAsync(fija(e), { CollisionFidelity = Enum.CollisionFidelity.Box, RenderFidelity = Enum.RenderFidelity.Precise }); M.viste(p, (lo + hi) * .5); pon(nom, p) end end
function M.viste(p, c) p:SetAttribute("c", c); p.DoubleSided = true; p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false end -- c = dónde queda el centro de la malla respecto del punto del golpe
function M.arma(E, carpeta)
	E.div = M.nivel < 1 and 2 or 1; local m = {}
	for _, x in carpeta:GetChildren() do local n = x.Name; local h = HOJA[n] or string.match(n, "^P_(.+)_h$"); if h and not E.HOJ[h] then E.HOJ[h] = M.hoja(x, E.div) elseif MALLA[n] or string.match(n, "^P_.+_m$") then m[#m + 1] = x end end
	if M.nivel < 1 then return end -- gráficos bajos: sin mallas
	for _, x in m do M.mallas(x, function(nom, p) if not E.PLA[nom] then E.PLA[nom] = p end end) end
end
-- imagenes = { uno = { color = 123, centro = 456 }, dos = {...}, golpes = {...} };  mallas = carpeta con los MeshPart importados. Las medidas salen de Medidas.luau, no de cómo los dejó el importador
function M.subidas(E, imagenes, mallas)
	for k, q in imagenes do E.HOJ[k] = { c = Content.fromUri("rbxassetid://" .. q.color), n = Content.fromUri("rbxassetid://" .. q.centro) } end
	local D = require(script.Parent:WaitForChild("Medidas")); for _, p in mallas:GetDescendants() do local d = p:IsA("MeshPart") and D[p.Name]; if d then p = p:Clone(); p.Size = V(d[1], d[2], d[3]); M.viste(p, V(d[4], d[5], d[6])); p.TextureID = ""; E.PLA[p.Name] = p end end
end
return M
