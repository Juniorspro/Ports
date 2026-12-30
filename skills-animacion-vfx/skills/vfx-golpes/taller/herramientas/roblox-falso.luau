-- Roblox de mentira para probar recetas fuera de Studio: vectores, CFrame, colores y objetos que sólo guardan lo que se les pone. NO es Roblox: que ande acá no prueba que ande allá.
local Ma = (function()
local VM = {}; VM.__index = function(a, k) if k == "Magnitude" then return math.sqrt(a.X * a.X + a.Y * a.Y + a.Z * a.Z) elseif k == "Unit" then local m = math.sqrt(a.X * a.X + a.Y * a.Y + a.Z * a.Z); return a / m end; return VM[k] end
local function v(x, y, z) return setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, VM) end; local V3 = { new = v }
VM.__add = function(a, b) return v(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end; VM.__sub = function(a, b) return v(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end; VM.__unm = function(a) return v(-a.X, -a.Y, -a.Z) end
VM.__mul = function(a, b) if type(a) == "number" then return v(a * b.X, a * b.Y, a * b.Z) elseif type(b) == "number" then return v(a.X * b, a.Y * b, a.Z * b) end; return v(a.X * b.X, a.Y * b.Y, a.Z * b.Z) end; VM.__div = function(a, b) return v(a.X / b, a.Y / b, a.Z / b) end
function VM.Cross(a, b) return v(a.Y * b.Z - a.Z * b.Y, a.Z * b.X - a.X * b.Z, a.X * b.Y - a.Y * b.X) end; function VM.Dot(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end; function VM.Lerp(a, b, t) return a + (b - a) * t end
function VM.Min(a, b) return v(math.min(a.X, b.X), math.min(a.Y, b.Y), math.min(a.Z, b.Z)) end; function VM.Max(a, b) return v(math.max(a.X, b.X), math.max(a.Y, b.Y), math.max(a.Z, b.Z)) end
local CM = {}; local function cf(p, r) return setmetatable({ p = p, r = r }, CM) end; local ID = { 1, 0, 0, 0, 1, 0, 0, 0, 1 }
local function rv(r, a) return v(r[1] * a.X + r[2] * a.Y + r[3] * a.Z, r[4] * a.X + r[5] * a.Y + r[6] * a.Z, r[7] * a.X + r[8] * a.Y + r[9] * a.Z) end
CM.__index = function(a, k) if k == 'Rotation' then return cf(v(0, 0, 0), a.r) elseif k == 'ZVector' then return v(a.r[3], a.r[6], a.r[9]) elseif k == 'YVector' then return v(a.r[2], a.r[5], a.r[8]) elseif k == 'X' then return a.p.X elseif k == 'Y' then return a.p.Y elseif k == 'Z' then return a.p.Z end; if k == 'RightVector' then return v(a.r[1], a.r[4], a.r[7]) elseif k == 'XVector' then return v(a.r[1], a.r[4], a.r[7]) end; if k == "LookVector" then return v(-a.r[3], -a.r[6], -a.r[9]) elseif k == "Position" then return a.p elseif k == "UpVector" then return v(a.r[2], a.r[5], a.r[8]) end; return CM[k] end
CM.__mul = function(a, b) if getmetatable(b) == CM then local r = {}; for i = 0, 2 do for j = 0, 2 do local s = 0; for k = 0, 2 do s += a.r[i * 3 + k + 1] * b.r[k * 3 + j + 1] end; r[i * 3 + j + 1] = s end end; return cf(a.p + rv(a.r, b.p), r) end; return a.p + rv(a.r, b) end
function CM.VectorToWorldSpace(a, x) return rv(a.r, x) end
local function deQ(x, y, z, w) return { 1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y) } end
local CFr = { new = function(x, y, z, a, b, c, d, ...) if type(x) == "table" then return cf(x, ID) end; if a and not ... then return cf(v(x, y, z), deQ(a, b, c, d)) end; return cf(v(x, y, z), ID) end, identity = cf(v(0, 0, 0), ID) }
CFr.Angles = function(x, y, z) local cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z); return cf(v(0, 0, 0), { 1, 0, 0, 0, cx, -sx, 0, sx, cx }) * cf(v(0, 0, 0), { cy, 0, sy, 0, 1, 0, -sy, 0, cy }) * cf(v(0, 0, 0), { cz, -sz, 0, sz, cz, 0, 0, 0, 1 }) end
local KM = {}; KM.__index = KM; local function k3(r, g, b) return setmetatable({ R = r, G = g, B = b }, KM) end; function KM.Lerp(a, b, t) return k3(a.R + (b.R - a.R) * t, a.G + (b.G - a.G) * t, a.B + (b.B - a.B) * t) end
local C3r = { new = k3, fromRGB = function(r, g, b) return k3(r / 255, g / 255, b / 255) end }

function CM.ToOrientation(a) return 0, math.atan2(a.r[3], a.r[9]), 0 end; function CM.Inverse(a) local r = a.r; local t = { r[1], r[4], r[7], r[2], r[5], r[8], r[3], r[6], r[9] }; return cf(rv(t, -a.p), t) end
CFr.lookAt = function(a, b) local z = (a - b).Unit; local x = v(0, 1, 0):Cross(z).Unit; local y = z:Cross(x); return cf(a, { x.X, y.X, z.X, x.Y, y.Y, z.Y, x.Z, y.Z, z.Z }) end
KM.ToHex = function(c) return string.format("%02x%02x%02x", c.R * 255 // 1, c.G * 255 // 1, c.B * 255 // 1) end; C3r.fromHex = function(h) return C3r.fromRGB(tonumber(string.sub(h, 1, 2), 16), tonumber(string.sub(h, 3, 4), 16), tonumber(string.sub(h, 5, 6), 16)) end
CM.__add = function(a, b) return cf(a.p + b, a.r) end; CM.__sub = function(a, b) return cf(a.p - b, a.r) end; function CM.PointToObjectSpace(a, x) return rv(CM.Inverse(a).r, x - a.p) end; function CM.VectorToObjectSpace(a, x) return rv(CM.Inverse(a).r, x) end; function CM.PointToWorldSpace(a, x) return a * x end
function CM.Lerp(a, b, t) local x = a.p:Lerp(b.p, t); local r = {}; for i = 1, 9 do r[i] = a.r[i] + (b.r[i] - a.r[i]) * t end; local X, Y = v(r[1], r[4], r[7]), v(r[2], r[5], r[8]); if X.Magnitude < 1e-6 then X = v(1, 0, 0) end; X = X.Unit; Y = Y - X * X:Dot(Y); if Y.Magnitude < 1e-6 then Y = v(0, 1, 0) end; Y = Y.Unit; local Z = X:Cross(Y); return cf(x, { X.X, Y.X, Z.X, X.Y, Y.Y, Z.Y, X.Z, Y.Z, Z.Z }) end
CFr.fromEulerAnglesYXZ = function(x, y, z) return CFr.Angles(0, y, 0) * CFr.Angles(x, 0, 0) * CFr.Angles(0, 0, z) end; CFr.fromMatrix = function(p, X, Y, Z) Z = Z or X:Cross(Y); return cf(p, { X.X, Y.X, Z.X, X.Y, Y.Y, Z.Y, X.Z, Y.Z, Z.Z }) end; V3.zero = v(0, 0, 0); V3.one = v(1, 1, 1); V3.yAxis = v(0, 1, 0)
return { V3 = V3, CF = CFr, C3 = C3r }

end)()
local S = (function()
-- simulador mínimo: planificador, jugadores, Instance de mentira y matemática de Roblox (la de ropa/prueba.luau)
local S = { t = 0, cola = {} }; local G = {}
function S.corre(hasta) while true do local mj; for i, q in S.cola do if not mj or q.t < S.cola[mj].t then mj = i end end; if not mj or S.cola[mj].t > hasta then break end; local q = table.remove(S.cola, mj); S.t = math.max(S.t, q.t); local ok, er = coroutine.resume(q.co, table.unpack(q.a or {})); if not ok then S.err = (S.err or 0) + 1; print("ERROR hilo: " .. tostring(er) .. "\n" .. debug.traceback(q.co)) end end; S.t = hasta end
local function pon(co, t, a) S.cola[#S.cola + 1] = { co = co, t = t, a = a } end
G.task = { wait = function(s) local t0 = S.t; pon(coroutine.running(), S.t + math.max(s or 1 / 60, 1 / 60)); coroutine.yield(); return S.t - t0 end, spawn = function(f, ...) local co = type(f) == "thread" and f or coroutine.create(f); local ok, er = coroutine.resume(co, ...); if not ok then S.err = (S.err or 0) + 1; print("ERROR hilo: " .. tostring(er) .. "\n" .. debug.traceback(co)) end; return co end, delay = function(s, f, ...) pon(coroutine.create(f), S.t + (s or 0), { ... }) end }
G.os = { clock = function() return S.t end, time = function() return floor and 0 or 1700000000 + math.floor(S.t) end }
local function senal() local L = {}; return { Connect = function(_, f) L[#L + 1] = f; return { Disconnect = function() local i = table.find(L, f); if i then table.remove(L, i) end end } end, Fire = function(_, ...) for _, f in table.clone(L) do G.task.spawn(f, ...) end end, Wait = function() G.task.wait() end, Once = function(_, f) L[#L + 1] = f end } end; S.senal = senal
local IM = {}; local function inst(c, n) local o = { _c = c, _h = {}, _a = {}, _p = {}, _s = {} }; o._p.Name = n or c; return setmetatable(o, IM) end; S.inst = inst
local ME = {}
function ME.FindFirstChild(o, n) for _, h in o._h do if h._p.Name == n then return h end end end; function ME.WaitForChild(o, n) local x = ME.FindFirstChild(o, n); if not x then error("no está " .. n .. " en " .. tostring(o._p.Name), 2) end; return x end
function ME.FindFirstChildOfClass(o, n) for _, h in o._h do if h._c == n then return h end end end; function ME.GetChildren(o) return table.clone(o._h) end; function ME.GetDescendants(o) local L = {}; for _, h in o._h do L[#L + 1] = h; for _, x in ME.GetDescendants(h) do L[#L + 1] = x end end; return L end
function ME.SetAttribute(o, k, v) if o._a[k] ~= v then o._a[k] = v; if o._s[k] then o._s[k]:Fire() end end end; function ME.GetAttribute(o, k) return o._a[k] end; function ME.GetAttributeChangedSignal(o, k) o._s[k] = o._s[k] or senal(); return o._s[k] end; function ME.GetPropertyChangedSignal(o, k) return senal() end; function ME.IsA(o, c) return o._c == c end
function ME.Destroy(o) o.Parent = nil; o._muerto = true end; function ME.Clone(o) local x = inst(o._c, o._p.Name); for k, v in o._p do if k ~= "Parent" then x._p[k] = v end end; return x end; function ME.FindFirstAncestorOfClass() return nil end
IM.__index = function(o, k) if ME[k] then return ME[k] end; local v = rawget(o, "_p")[k]; if v ~= nil then return v end; if k == "Parent" then return nil end; if k == "Activated" or k == "InputBegan" or k == "InputEnded" or k == "OnServerEvent" or k == "OnClientEvent" or k == "PlayerRemoving" or k == "PlayerAdded" or k == "CharacterAdded" then local s = senal(); o._p[k] = s; return s end; if k == "Position" and rawget(o, "_p").CFrame then return rawget(o, "_p").CFrame.Position end; if k == "AbsoluteSize" then return { X = 900, Y = 420 } end; local h = ME.FindFirstChild(o, k); if h then return h end; return nil end
IM.__newindex = function(o, k, v) if k == "Parent" then local p = o._p.Parent; if p then local i = table.find(p._h, o); if i then table.remove(p._h, i) end end; o._p.Parent = v; if v then v._h[#v._h + 1] = o end; return end; o._p[k] = v end
S.G = G; return S

end)()
return { Ma = Ma, S = S }
