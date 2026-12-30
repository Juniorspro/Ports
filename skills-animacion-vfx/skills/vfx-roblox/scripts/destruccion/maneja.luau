-- manejo sin turbo: 0-100, máxima, frenado, cambios y curva por modelo (metros y km/h)
local B = require("./base"); local V, CF = B.V.new, B.CF.new
local fake; fake = function() return setmetatable({}, { __index = function() return fake() end, __call = function() return fake() end }) end
B.extra = B.extra or {}; for _, k in { "workspace", "game", "task", "Instance", "UDim2" } do B.extra[k] = fake() end
local Ch, A = B.carga("Choque"), B.carga("JuegoAutos"); local w = B.mundo("centro_3"); A.pon({ Ch = { cerca = function() return {} end, rayo = function() return nil end, empuja = function(_, p) return p end, nuevo = Ch.nuevo }, w = w }, {}, {})
local IA = { x1 = 2.35, x0 = -2.3, an = .92, xf = 1.35, xt = -1.35, r = .33, zr = .33, yr = .8, h = 1.4 }; local IM = { m = true, lean = 46, x1 = 1.1, x0 = -1.1, an = .3, xf = .8, xt = -.8, r = .36, rt = .36, zr = .36, yr = .12, h = 1.2, asi = V(-.2, .85, 0) }
local dt = 1 / 60
for _, n in { "a_civic", "a_taxi", "a_poli", "a_hilux", "a_camion", "a_azul_gt", "a_rojo", "m_sendero", "m_pista", "m_crucero" } do
	local I = n:sub(1, 2) == "m_" and IM or IA; local function nu() return { n = n, I = I, p = V(300, 0, 7), yaw = 0, vel = V(0, 0, 0), dir = 0, rueda = 0, tilt = CF(0, 0, 0), piso = true, vy = 0, al = 0, ro = 0, anda = true } end
	local a = nu(); local t100, cam, vm, m0 = nil, {}, 0, 1; for i = 1, 60 * 40 do a.piso = true; a.vy = 0; A.fisica(a, dt, nil, 1, 0, false); local k = a.v / 3 * 3.6; if not t100 and k >= 100 then t100 = i * dt end; if a.mar ~= m0 then m0 = a.mar; cam[#cam + 1] = string.format("%d@%.0f", m0, k) end; vm = math.max(vm, k) end
	local b = nu(); b.vel = V(0, 0, -83.33); b.v = 83; local x0, tf = b.p, 0; for i = 1, 900 do b.piso = true; b.vy = 0; A.fisica(b, dt, nil, -1, 0, false); if b.v <= .05 then tf = i * dt; break end end; local fr = (b.p - x0).Magnitude / 3
	local rs = ""; for _, k in { 30, 60, 100 } do local c = nu(); c.vel = V(0, 0, -k / 3.6 * 3); c.v = k / 3.6 * 3; local gr = 0; for i = 1, 150 do c.piso = true; c.vy = 0; A.fisica(c, dt, nil, .25, 1, false); if i > 60 then gr = math.max(gr, math.abs(c.w)) end end; rs ..= string.format(" %d→r%.0fm incl%.0f°", k, math.abs(c.v / math.max(math.abs(c.w), .01)) / 3, math.deg(math.abs(c.ro))) end
	print(string.format("%-10s 0-100 %.1fs  max %.0f  frena de 100 en %.0fm/%.1fs  curva%s  marchas %s", n, t100 or -1, vm, fr, tf, rs, table.concat(cam, " "))) end
