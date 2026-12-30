-- simula el cuerpo R6 y guarda las 6 cajas por cuadro: lune run sim6.luau caminar correr picar ...
local fs, net, luau, proc, rbx = require("@lune/fs"), require("@lune/serde"), require("@lune/luau"), require("@lune/process"), require("@lune/roblox"); local V, CF = rbx.Vector3.new, rbx.CFrame.new; local cache = {}
local mods = setmetatable({}, { __index = function(_, k) return k end })
local function req(n) if cache[n] then return cache[n] end; local env = { Vector3 = rbx.Vector3, CFrame = rbx.CFrame, Color3 = rbx.Color3, script = { Parent = mods } }; env.require = req; local f = luau.load(luau.compile(fs.readFile("src/" .. n .. ".luau"), { optimizationLevel = 1 }), { debugName = n, environment = env, injectGlobals = true }); cache[n] = f(); return cache[n] end
local Ch, P, Cu, An, P6 = req("Choque"), req("Pose"), req("Cuerpo"), req("Anim"), req("Paso6"); P.abrir(req("Movs"), { req("Movs_1"), req("Movs_2") }); for _, x in { "MovsN", "MovsG", "MovsL" } do P.suma(req(x), { req(x .. "_1") }) end
local PR = luau.load(luau.compile(fs.readFile("pruebas.luau")), { environment = { V = V, CF = CF, ANG = rbx.CFrame.Angles }, injectGlobals = true })()
local Pl = PR.correr.nivel; local function D(x, z) local v = V(x, 0, z); return v.Magnitude > 1 and v.Unit or v end
PR.todo = { d = 9, nivel = Pl, f = function(t, e) e.mov = t > .3 and t < 7.6 and D(0, -1) or V(0, 0, 0); e.camina = t < 2.6; e.pica = t > 5 end }
PR.vuelta = { d = 6, nivel = Pl, f = function(t, e) local a = t < 1.5 and 0 or (t - 1.5) * 1.6; e.mov = D(math.sin(a), -math.cos(a)) end }
PR.desfase = { d = .1, nivel = Pl, f = function(t, e) end }
local g = P.virtual(1); g.r6 = { s = table.create(6) }; local fuera = {}; local FPS = 30
local function cajas(W, rel) local c = P.cajas(g, W, rel.Position, {}); local d = W.d6; if d and d.w > 0 then for i = 1, 6 do local w = d.w; if i == 3 then w *= 1 - d.m[1] elseif i == 4 then w *= 1 - d.m[2] end; c[i] = c[i]:Lerp(d.c[i], w) end end; return c end
-- desfase: compara con los ciclos viejos del juego
do for _, q in { { "paseo", "camina" }, { "correr", "corre" }, { "pique", "pica" } } do local e = {}; for o = 0, 23 do local x = 0; for f = 0, 11 do local p = P.toma(q[1], f / 12 * 32); local W = P.mundo(p); local c = P.cajas(g, W, p.h * g.LP + V(0, g.TOB, 0) - W[1] * g.med, {}); local d = P6.toma(q[2], f / 12 + o / 24); for i = 3, 6 do local a = c[i].Position - c[1].Position - c[i].UpVector; local z = d[1] * d[i]; x += (a - (z.Position - d[1].Position - z.UpVector)).Magnitude end end; e[o + 1] = x / 48 end; local b = 1; for i = 1, 24 do if e[i] < e[b] then b = i end end; print("desfase", q[1], q[2], (b - 1) / 24, string.format("%.2f (peor %.2f)", e[b], math.max(table.unpack(e)))) end end
if proc.env.CORR then P6.CORR = tonumber(proc.env.CORR) end
for _, nom in proc.args do local q = PR[nom]; local w = Ch.nuevo(); for _, b in q.nivel do Ch.agrega(w, b.cf or CF(b[1], b[2], b[3]), b.s or V(b[4], b[5], b[6]), b.w and "W" or "P", b.n) end
	local s = Cu.nuevo(w, q.p or V(0, 0, 0), q.yaw or 0); s.esc = 1; local a = An.nuevo(g); local C = {}; local sal, ts, bj, vt, prev = 0, 0, 9, 0, nil; local ap = {}
	for i = 1, q.d * FPS * 2 do local dt = 1 / FPS / 2; local t = i * dt; local e = { mov = V(0, 0, 0), mira = 0, cabeceo = 0 }; q.f(t, e, s); for _, k in { "salta", "agacha", "rueda" } do local d = e[k]; if k == "salta" then e.saltaD = d end; if k == "agacha" then e.agachaB = d and not ap[k] else e[k] = d and not ap[k] end; ap[k] = d end
		Cu.paso(s, e, dt); local rz, rel, W = An.paso(a, s, dt, e); table.clear(s.ev); local c = cajas(W, rel); local F = {}
		for k = 1, 6 do c[k] = rz * c[k]; assert(c[k].X == c[k].X, "NaN"); if k > 4 and s.est == "suelo" and s.n.Y > .999 then local r = c[k]; bj = math.min(bj, r.Y - math.abs(r.RightVector.Y) * .5 - math.abs(r.UpVector.Y) - math.abs(r.LookVector.Y) * .5 - s.p.Y) end end
		if prev and t > .1 then for k = 1, 6 do local d = (rz:Inverse() * c[k]); local m = (d.Position - prev[k].Position).Magnitude; if m > sal then sal = m; ts = t end end end; prev = {}; for k = 1, 6 do prev[k] = rz:Inverse() * c[k] end
		if i % 2 == 0 then for k = 1, 6 do local z = { c[k]:GetComponents() }; for x = 1, 12 do z[x] = math.floor(z[x] * 1000 + .5) / 1000 end; F[k] = z end; C[#C + 1] = { c = F, p = { s.p.X, s.p.Y, s.p.Z }, e = s.est, sp = V(s.v.X, 0, s.v.Z).Magnitude, w = a.w6 or 0, f = a.fase } end end
	fuera[nom] = C; print(string.format("%-10s fin %.1f %.1f %.1f %s  vel %.1f  peso %.2f  pie más bajo %.2f  salto máx %.2f en %.2f", nom, s.p.X, s.p.Y, s.p.Z, s.est, s.v.Magnitude, a.w6 or 0, bj, sal, ts)) end
fs.writeFile(proc.env.SAL or "sal6.json", net.encode("json", fuera))
