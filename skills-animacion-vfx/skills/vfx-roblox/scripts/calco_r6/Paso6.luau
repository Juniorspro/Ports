--!native
--!optimize 2
-- PASO6: caminar, correr y sprint R6 calcados de los videos. Van directo a las 6 piezas (no pasan por codos ni rodillas): así las piezas se corren
-- de su enganche y se meten en el torso, y el brazo a veces hace de «codo a mano», que es lo que le da la onda R6.
local M = {}; local V, CF = Vector3.new, CFrame.new; local abs, min, max, clamp, exp, sqrt, floor, pi = math.abs, math.min, math.max, math.clamp, math.exp, math.sqrt, math.floor, math.pi
local D = require(script.Parent.Paso6D); local N = 30; local C = {}
for n, t in D do local L = table.create(N); for i = 0, N - 1 do local q = table.create(6); for k = 0, 5 do local o = (i * 6 + k) * 6; local x, y, z = t[o + 4] / 1e4, t[o + 5] / 1e4, t[o + 6] / 1e4; q[k + 1] = CF(t[o + 1] / 1e3, t[o + 2] / 1e3, t[o + 3] / 1e3, x, y, z, sqrt(max(0, 1 - x * x - y * y - z * z))) end; L[i + 1] = q end; C[n] = L end
M.CORR = .52 -- desfase entre la fase del juego y la de estos ciclos
local function sua(x) x = clamp(x, 0, 1); return x * x * (3 - 2 * x) end
local function RY(a) return CFrame.Angles(0, a, 0) end
function M.toma(n, f, sal) local L = C[n]; f = (f % 1) * N; local i = floor(f); local a, b, x = L[i % N + 1], L[(i + 1) % N + 1], f - i; sal = sal or table.create(6); for k = 1, 6 do sal[k] = a[k]:Lerp(b[k], x) end; return sal end
-- vueltas por segundo según la velocidad: las de los videos (caminata .97 s, corrida .656 s, sprint .465 s)
local R = { { 0, .55 }, { 4.7, 1.03 }, { 10, 1.32 }, { 22, 1.524 }, { 32, 1.82 }, { 50, 2.15 }, { 90, 2.45 } }
function M.ritmo(sp) for i = 2, #R do local a, b = R[i - 1], R[i]; if sp <= b[1] then return a[2] + (b[2] - a[2]) * (sp - a[1]) / (b[1] - a[1]) end end; return R[#R][2] end
-- cuánto manda: sólo caminando o corriendo para adelante, de pie y sin otra cosa encima
function M.quiere(a, s, e, sp, psi) if s.est ~= "suelo" or a.fr or s.gol or a.espalda or psi > .3 then return 0 end; local w = clamp(a.wm or 0, 0, 1) * (1 - clamp((s.alt or 0) * 2.2, 0, 1)) * (1 - clamp((s.eq or 0) * 2, 0, 1)); if (s.techo or 9) < 6.2 * a.g.esc then return 0 end; local q = abs(a.al or 0); return w * (1 - sua((q - .95) / .4)) end
local t1, t2 = table.create(6), table.create(6)
-- piso: altura del piso desde la pieza raíz. RL: inclinación por curva y pendiente
function M.arma(a, sp, piso, RL, d)
	local E = a.g.esc; local x = sp / E; local f = a.fase + M.CORR; local c = d.c; local wc = 1 - sua((x - 7) / 8); local wp = sua((x - 25) / 11)
	if wc > .001 and wc < .999 then M.toma("camina", f, t1); M.toma("corre", f, t2); for i = 1, 6 do c[i] = t2[i]:Lerp(t1[i], wc) end elseif wc >= .999 then M.toma("camina", f, c) elseif wp > .001 and wp < .999 then M.toma("corre", f, t1); M.toma("pica", f, t2); for i = 1, 6 do c[i] = t1[i]:Lerp(t2[i], wp) end else M.toma(wp >= .999 and "pica" or "corre", f, c) end
	-- despacio el paso es más corto
	local T = c[1]; local g = RL * RY(-clamp(a.al or 0, -1.1, 1.1)); local p = T.Position * E; T = CF(0, piso, 0) * g * CF(p) * T.Rotation; c[1] = T; local bj = 9
	for i = 2, 6 do local q = c[i]; if i == 2 then local m = clamp(a.mira or 0, -1, 1); local h = T * CF(q.Position * E - q.UpVector * (.5 * E)); q = CF(h.Position) * RY(m) * T.Rotation * q.Rotation; q += q.UpVector * (.5 * E) else q = T * (CF(q.Position * E) * q.Rotation) end; c[i] = q
		if i > 4 then bj = min(bj, q.Y - (abs(q.RightVector.Y) * .5 + abs(q.UpVector.Y) + abs(q.LookVector.Y) * .5) * E) end end
	local fal = piso - bj; if fal > 0 then for i = 1, 6 do c[i] += V(0, fal, 0) end end -- nunca se hunde en el piso
	return d
end
function M.paso(a, s, e, dt, sp, RL, piso, W, mov)
	local w = M.quiere(a, s, e, sp, mov); local v = a.w6 or 0; v += (w - v) * (1 - exp(-(w > v and 13 or s.gol and 30 or 16) * dt)); if v < .004 and w == 0 then v = 0 elseif v > .996 and w > .99 then v = 1 end; a.w6 = v
	if v <= 0 then W.d6 = nil; return end; local d = a.d6 or { c = table.create(6), w = 0, m = { 0, 0 } }; a.d6 = d; d.w = v; d.m[1] = W.mI or 0; d.m[2] = W.mD or 0; a.piso6 = a.piso6 and (a.piso6 + (piso - a.piso6) * (1 - exp(-22 * dt))) or piso; if v < .1 then a.piso6 = piso end; M.arma(a, sp, a.piso6, RL, d); W.d6 = d
end
return M
