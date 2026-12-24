--!optimize 2
-- ESCENA: pasa las ultis y semiultis hechas en Blender tal cual: los dos cuerpos cuadro por cuadro, la cámara con su apertura, los miembros que se estiran, los cuadros de impacto y los efectos.
-- Las ultis van con fondos pintados en Blender (uno por toma, ver r6k/telones.py): se abren de a poco mientras se carga la ulti. Las semiultis pasan en la calle, sin fondo.
-- Los datos los escribe r6k/exporta_ultis.py: R6E_<nombre> (cámara, efectos, sonidos), R6U* (cuerpos) y Telon_<estilo> (fotos).
local M = { on = false, aura = 0, clase = nil, lista = nil, FAC = { 1, 1, 1, 1, 1, 1 } }; local V, CF, C3, U2, ANG = Vector3.new, CFrame.new, Color3.fromRGB, UDim2.new, CFrame.Angles
local rnd, sin, cos, min, max, clamp, abs, floor, sqrt, pi = math.random, math.sin, math.cos, math.min, math.max, math.clamp, math.abs, math.floor, math.sqrt, math.pi; local rf = buffer.readf32
local K6 = require(script.Parent.R6Clip); local UP, CERO, LEJ, BL = V(0, 1, 0), V(0, 0, 0), CF(0, -240, 0), C3(255, 255, 255); local D, An, So, Vf, Li, caja; local e
local IDX = { [0] = 1, 2, 4, 3, 6, 5 } -- pieza del guion (tronco, cabeza, brazo der., izq., pierna der., izq.) → pieza del juego
local function n(c, p, padre) local o = Instance.new(c); for k, v in p do o[k] = v end; o.Parent = padre; return o end
local function az(a, b) return a + (b - a) * rnd() end
local function azar() local z = az(-1, 1); local a = rnd() * 2 * pi; local r = sqrt(1 - z * z); return V(cos(a) * r, z, sin(a) * r) end
local function pieza(p) p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false; p.CFrame = LEJ; p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth; return n("Part", p, caja) end
-- ───── colores de cada estilo: oscuro, pleno y claro
local TONO = { ucalle = { 62, 14, 0, 226, 84, 6, 255, 140, 24, 255, 214, 130 }, ubx = { 2, 14, 70, 12, 92, 240, 40, 160, 255, 170, 232, 255 }, uka = { 34, 38, 60, 130, 146, 196, 214, 228, 255, 255, 255, 255 }, utk = { 0, 40, 44, 0, 170, 168, 44, 238, 214, 200, 255, 244 }, ucp = { 20, 44, 0, 116, 196, 8, 190, 250, 40, 246, 255, 180 }, umt = { 58, 34, 0, 214, 142, 10, 255, 200, 50, 255, 244, 190 }, ugr = { 62, 4, 40, 232, 60, 150, 255, 130, 196, 255, 226, 242 }, ulu = { 26, 4, 62, 116, 40, 230, 170, 96, 255, 232, 206, 255 }, ubo = { 0, 40, 20, 6, 168, 84, 40, 236, 130, 196, 255, 220 }, ube = { 46, 0, 6, 168, 6, 22, 250, 26, 40, 255, 150, 130 } }
M.TONO = TONO; local COL = {}; for k, t in TONO do COL[k] = { C3(t[4], t[5], t[6]), C3(t[7], t[8], t[9]), C3(t[10], t[11], t[12]) } end
local function colores() -- el motor de dibujos y el aura aprenden los diez colores
	for k, t in TONO do if An and An.RAMPA and not An.RAMPA[k] then An.RAMPA[k] = { t[1] * .22, t[2] * .22, t[3] * .22, t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8], t[9], t[10], t[11], t[12], 255, 253, 250 } end
		local A = D.Aura; if A and A.CLASES and not A.CLASES[k] then local b = A.CLASES.normal; A.CLASES[k] = { p = b.p, q = b.q, pal = b.pal, pal2 = b.pal2, luz = COL[k][2], cla = COL[k][3], t = { t[4], t[5], t[6], t[7], t[8], t[9] } } end end
end
-- ───── datos de cada escena
local DAT = {}
function M.hay(k) return script.Parent:FindFirstChild("R6E_" .. k) ~= nil end
local function datos(k)
	local d = DAT[k]; if d then return d end; d = require(script.Parent["R6E_" .. k]); d.c = K6.abre64(d.cam); d.cam = nil; local se = {}; for f = 0, d.fin do for _ = 0, d.congela[f] or 0 do se[#se + 1] = f end end; d.se = se
	local es = {}; for _, q in d.esc do local l, i = string.sub(q[1], 1, 1), IDX[tonumber(string.sub(q[1], 2, 2))]; for j = 3, #q, 2 do local f = q[2] + (j - 3) / 2; es[f] = es[f] or {}; es[f][#es[f] + 1] = { l, i, q[j], q[j + 1] } end end; d.es = es
	local ev, so = {}, {}; for _, x in d.ev do ev[x[1]] = ev[x[1]] or {}; table.insert(ev[x[1]], x) end; for _, x in d.son do so[x[1]] = so[x[1]] or {}; table.insert(so[x[1]], x) end; d.evf = ev; d.sof = so; K6.prepara(k .. "_A"); K6.prepara(k .. "_R"); DAT[k] = d; return d
end; M.datos = datos
function M.dura(k) return #datos(k).se / 30 end
-- ───── fondos pintados: se abren de a poco y sólo los del estilo elegido quedan en memoria
local FO, quiere = {}, nil; M.puestos = 0
function M.prepara(est)
	if quiere == est then return end; quiere = est; M.lista = nil; local viejos = FO; FO = {}; M.puestos = 0; task.spawn(function()
		task.wait(1.5); for _, x in viejos do pcall(function() x.Object:Destroy() end) end; if quiere ~= est or not est or not M.hay("u_" .. est) then return end
		local ok, er = pcall(function() local d = datos("u_" .. est); local m = script.Parent:FindFirstChild("Telon_" .. est); if not m or not d.im then return end; local Da = require(game:GetService("ReplicatedStorage").Ciudad.Datos); local Jo = require(script.Parent.Escena_Jota); local AS = game:GetService("AssetService"); local q = require(m); local b = Da.abrir(q.d, q.n); local F = FO
			for i, x in d.im do if quiere ~= est then return end; local p, W, A = Jo.abre(b, x[1], x[2], x[3], Vf.nivel < 2, Da.respira); local ei; for _ = 1, 60 do local bien, r = pcall(function() return AS:CreateEditableImage({ Size = Vector2.new(W, A) }) end); if bien and r then ei = r; break end; task.wait(.1) end; if not ei then warn("MOV escena: sin memoria para los fondos"); return end
				ei:WritePixelsBuffer(Vector2.zero, Vector2.new(W, A), p); local c = Da.fijar(ei); if quiere ~= est then pcall(function() c.Object:Destroy() end); return end; F[i] = c; M.puestos = i; if i % 3 == 0 then task.wait() end end
			M.lista = est; print("MOV escena: fondos listos " .. est .. " " .. #d.im) end); if not ok then warn("MOV ERROR escena " .. tostring(er)) end end)
end
-- ───── armado
local TE, UI, LU, SO_, TRO, CI, FAN, BRA = {}, {}, {}, {}, {}, {}, {}, {}; local borde, hA, hR, rim
function M.armar(d)
	D = d; So = d.So; Vf = d.Vfx; An = d.X and d.X.AuraFx; Li = game:GetService("Lighting"); caja = n("Folder", { Name = "Escena" }, d.carpeta); M.caja = caja; colores()
	local function carton(nom) local a = pieza({ Name = nom, Size = V(1, 1, .05), Transparency = 1 }); local b = n("SurfaceGui", { Face = Enum.NormalId.Back, SizingMode = Enum.SurfaceGuiSizingMode.FixedSize, CanvasSize = Vector2.new(1024, 512), LightInfluence = 0, ClipsDescendants = true, Enabled = false, ResetOnSpawn = false }, a); pcall(function() b.MaxDistance = 0; b.Brightness = 1 end); return a, b end
	for i = 1, 2 do local a, b = carton("Telon" .. i); TE[i] = { a = a, b = b, im = { n("ImageLabel", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 2 }, b), n("ImageLabel", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 1 }, b) }, co = n("Frame", { Size = U2(1, 0, 1, 0), BorderSizePixel = 0, ZIndex = 5, Visible = false }, b) } end
	local a, b = carton("Borde"); borde = { a = a, b = b, co = n("Frame", { Size = U2(1, 0, 1, 0), BorderSizePixel = 0 }, b) }
	local g = n("ScreenGui", { Name = "Escena", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 59, Enabled = false }, d.gui); UI.g = g; UI.fl = n("Frame", { Size = U2(1, 0, 1, 0), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 1 }, g); UI.ne = n("Frame", { Size = U2(1, 0, 1, 0), BackgroundColor3 = C3(0, 0, 0), BackgroundTransparency = 1, BorderSizePixel = 0, ZIndex = 2 }, g)
	UI.a = n("Frame", { Size = U2(1, 0, 0, 0), BackgroundColor3 = C3(0, 0, 0), BorderSizePixel = 0, ZIndex = 3 }, g); UI.b = n("Frame", { AnchorPoint = Vector2.new(0, 1), Position = U2(0, 0, 1, 0), Size = U2(1, 0, 0, 0), BackgroundColor3 = C3(0, 0, 0), BorderSizePixel = 0, ZIndex = 3 }, g)
	for i = 1, 5 do local p = pieza({ Name = "Luz", Size = V(.2, .2, .2), Transparency = 1 }); LU[i] = { p = p, l = n("PointLight", { Brightness = 0, Range = 30, Shadows = false }, p), t = 9, T = 1 } end; rim = LU[4]
	for i = 1, 2 do SO_[i] = pieza({ Name = "Sombra", Shape = Enum.PartType.Cylinder, Size = V(.04, 3, 3), Color = C3(0, 0, 0), Material = Enum.Material.SmoothPlastic, Transparency = .5 }) end
	hA = n("Highlight", { Name = "Plano", FillTransparency = 0, OutlineTransparency = 1, DepthMode = Enum.HighlightDepthMode.Occluded, Enabled = false }, caja); hR = n("Highlight", { Name = "Plano", FillTransparency = 0, OutlineTransparency = 1, DepthMode = Enum.HighlightDepthMode.Occluded, Enabled = false }, caja)
	for i = 1, 44 do TRO[i] = { o = pieza({ Name = "Trozo", Size = V(.3, .3, .3), Material = Enum.Material.Slate, Color = C3(120, 116, 112) }), t = 9, T = 1 } end
	local TA = { V(2, 2, 1), V(1.2, 1.2, 1.2), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1), V(1, 2, 1) }; for i = 1, 4 do local q = { t = 9, T = 1, o = {} }; for j = 1, 6 do q.o[j] = pieza({ Name = "Copia", Size = TA[j], Material = Enum.Material.Neon, Transparency = .5 }) end; FAN[i] = q end
	for i = 1, 6 do BRA[i] = pieza({ Name = "Puno", Size = V(1, 2, 1), Material = Enum.Material.SmoothPlastic }) end
	-- cintas de los golpes: cada una son cinco curvas, por fuera el color y por dentro blanco
	local host = pieza({ Name = "Cintas", Size = V(.2, .2, .2), Transparency = 1 }); host.CFrame = CF(0, 0, 0); for i = 1, 5 do local q = { l = {} }; for j = 1, 5 do local r = {}; for h = 1, 2 do local p0, p1 = n("Attachment", {}, host), n("Attachment", {}, host); r[h] = { p0, p1, n("Beam", { Attachment0 = p0, Attachment1 = p1, FaceCamera = true, Segments = 7, LightEmission = h == 1 and .35 or 1, LightInfluence = 0, Enabled = false, ZOffset = h == 1 and 0 or .15, Transparency = NumberSequence.new(h == 1 and .06 or 0) }, host) } end; q.l[j] = r end; CI[i] = q end
end
-- ───── dónde está cada cosa
local function lug(v) return typeof(v) == "Vector3" and e.B * (v * e.E) or type(v) == "table" and e.B * (V(v[1], v[2], v[3]) * e.E) or nil end
local function rumbo(v) return e.B:VectorToWorldSpace(V(v[1], v[2], v[3])) end
local function punta(s, P) local l, i = string.sub(s, 1, 1), tonumber(string.sub(s, 2, 2)); local c = (P or e.P[l])[IDX[i]]; return i > 1 and c * V(0, -.95 * e.E, 0) or c.Position end
local function dueno(s) return string.sub(s, 1, 1) end
local function sitio(v) return type(v) == "string" and punta(v) or lug(v) end
local function posa(l, f, z) -- las seis piezas en el mundo
	local c = K6.cuadro(e.k .. "_" .. l, f); if not c then return z end; local B, E = e.B, e.E; for i = 1, 6 do local q = c[i]; z[i] = B * (CF(q.Position * E) * q.Rotation) end; return z end
-- ───── cintas: el camino real de la punta, con curvas; la cola se come sola
local function camino(s, f0, f1) local z, L = {}, {}; for f = f0 - 1, f1 do z = posa(dueno(s), clamp(f, 0, e.d.fin), z); L[#L + 1] = punta(s, z) end; return L end
local function pintaCinta(q, f)
	local a = q.a; local u = clamp(f - q.f0 + 2, 1, #a); local co = min(4, #a - 1); local coli = max(1, u - co + max(0, f - q.f1)); local viva = f <= q.f1 + 3 and coli < u; local col = e.col
	for j = 1, 5 do local r = q.l[j]; local i = u - j; local si = viva and i >= coli
		if si then local p0, p1 = a[i], a[i + 1]; local w = p1 - p0; si = w.Magnitude > .12; if si then local t0, t1 = p1 - (a[i - 1] or p0), (a[i + 2] or p1) - p0; local m = u - coli + .001; local x0, x1 = (i - coli) / m, (i + 1 - coli) / m
				for h = 1, 2 do local z = r[h]; z[1].CFrame = CFrame.lookAt(p0, p0 + t0) * ANG(0, pi / 2, 0); z[2].CFrame = CFrame.lookAt(p1, p1 + t1) * ANG(0, pi / 2, 0); local b = z[3]; b.CurveSize0 = t0.Magnitude / 6 * ((a[i - 1]) and 1 or 2); b.CurveSize1 = t1.Magnitude / 6 * ((a[i + 2]) and 1 or 2); local an = q.an * (h == 1 and 2.5 or .95); b.Width0 = an * x0 ^ .8; b.Width1 = an * (j == 1 and .55 or x1 ^ .8); b.Color = ColorSequence.new(h == 1 and (q.pal == 4 and col[3] or col[2]) or BL) end end end
		for h = 1, 2 do local b = r[h][3]; if b.Enabled ~= si then b.Enabled = si end end end
	if not viva then q.a = nil end
end
-- ───── pedazos sueltos: cascotes, piedritas y plumas
local function trozo(o) local x; for _, q in TRO do if q.t >= q.T then x = q; break end end; if not x then return end; x.t = -(o.ret or 0); x.T = o.T; x.p = o.p; x.v = o.v; x.g = o.g; x.fr = o.fr or 0; x.w = o.w or az(2, 8); x.ej = azar(); x.pl = o.pl; x.o.Size = o.tam; x.o.Color = o.col; x.o.Material = o.pl and Enum.Material.SmoothPlastic or Enum.Material.Slate; x.a0 = rnd() * 6; x.piso = o.piso; return x end
local function cascotes(p, m, r, fu) for _ = 1, m do local a = rnd() * 2 * pi; local d = V(cos(a), 0, sin(a)); local s = az(.18, .5) * (1 + r * .08); trozo({ p = p + d * r * az(.2, .9), v = d * az(3, 12) + UP * az(14, 30) * fu, g = 62, T = az(.7, 1.2), tam = V(s, s * az(.6, 1), s * az(.7, 1.2)), col = rnd() < .5 and C3(108, 104, 102) or C3(74, 72, 76), piso = p.Y }) end end
-- ───── efectos del guion: los de adelante, dibujados con los colores del estilo
local GRIS = C3(206, 200, 196); local EV = {}
local function dos(f, c) return (f - e.f0c) % c == 0 end
function EV.golpe(v) local p, t = lug(v[3]), v[4] * e.E; local d = rumbo(v[6]); if d.Magnitude < .1 then d = UP end; local k = t < 1.7 and 1 or t < 4.5 and 2 or 3; An.golpe(p, d, k, { e = clamp(t * 2.3 / ({ 6.4, 9.6, 15 })[k], .5, 1.7) }); if t >= 5 then An.arcos(p, t * 1.3, 7, .45, { ret = .04 }); An.rayas(p, 16, nil, 0, 80, t, .34, { ret = .05 }) end end
function EV.toque(v) local p, t = lug(v[3]), v[4] * e.E; An.flash(p, t * 1.6, .1); An.impacto(p, t * 1.4, .2); An.rayas(p, 5, nil, 0, 30, 1.4 + t * .4, .2) end
function EV.onda(v) An.onda(lug(v[3]) + UP * .1, clamp(v[4] * 1.15 * e.E, 1.5, 16), .5, { col = GRIS }) end
function EV.polvo(v) local t = v[4] * e.E; An.humo(lug(v[3]) + UP * (.4 + t * .15), 4 + min(t, 6) * 1.6, t * .55, 3 + t * 3.4, 1.1 + t * .6, .45 + min(t, 5) * .09, GRIS, { anillo = true, al = .2 }) end
function EV.estrella(v) local p, t = lug(v[3]), v[4] * e.E; An.flash(p, t * 1.5, .22, { v = 1 }); An.flash(p, t * .8, .14, { v = 2 }) end
function EV.luz(v) local x; for i = 1, 3 do if not x or LU[i].t / LU[i].T > x.t / x.T then x = LU[i] end end; x.t = 0; x.T = max(v[8], 3) / 30; x.b = clamp(sqrt(v[4]) * .34, 1.2, 11); x.l.Color = C3(v[5], v[6], v[7]); x.l.Range = clamp(9 + sqrt(v[4]) * .9, 12, 60); x.p.CFrame = CF(lug(v[3])) end
function EV.garra(v) local c = e.cf; local a = math.rad(v[4]); An.tajo(lug(v[3]), (c.RightVector * cos(a) + c.UpVector * sin(a)).Unit, v[5] * 1.35 * e.E, .34, { v = 2 }); if v[7] and v[7] > 3 then An.tajo(lug(v[3]), (c.RightVector * cos(a) + c.UpVector * sin(a)).Unit, v[5] * 1.0 * e.E, .3, { v = 2, ret = .04 }) end end
function EV.aros(v) local p, d = lug(v[3]), rumbo(v[4]).Unit; for i = 0, min(v[6], 9) - 1 do An.anillo(p + d * i * 1.7 * e.E, v[5] * (1.5 + i * .22) * e.E, .34 + i * .02, d, { ret = i * .03 }) end end
function EV.crater(v) local p, r = lug(v[3]), v[4] * e.E; cascotes(p, floor(5 + min(r, 6) * 1.6), r, .8 + r * .05); An.humo(p + UP * .5, 5 + r, r * .6, 5 + r * 2.4, 1.4 + r * .5, .8, GRIS, { anillo = true, al = .15 }); if e.calle then An.grieta(p + UP * .04, r * 4.4, 1.8); An.onda(p + UP * .08, r * 1.6, .45, { col = GRIS }) end end
function EV.pilar(v) if e.calle then An.pilar(lug(v[3]), min(v[5], 30) * e.E, v[4] * 3 * e.E, (v[7] or 14) / 30, { m = 2, del = -1.2 }) end end
function EV.llamarada(v) if e.calle then An.pilar(lug(v[3]), min(v[4], 26) * e.E, v[4] * .5 * e.E, (v[6] or 16) / 30, { m = 3, del = -1.2 }); An.bocas(lug(v[3]) + UP, 6, 1.5, 12, v[4] * .32, .5, { sube = .8 }) end end
function EV.esfera(v) if e.calle then local p, r = lug(v[3]), min(v[4], 14) * e.E; An.anillo(p, r * 2, .4); An.onda(p + UP * .05, r, .5, { col = GRIS }) end end
function EV.plumas(v) local p = lug(v[3]); local c = e.col; for i = 1, min(v[4], 26) do local s = (v[6] or .5) * az(.7, 1.3) * e.E; trozo({ pl = true, p = p + azar() * 1.2, v = azar() * az(3, 9) + UP * az(3, 10), g = 9, fr = 2.4, T = az(1.2, 2.6), tam = V(.34 * s, .03, 1.5 * s), col = i % 3 == 0 and c[3] or i % 3 == 1 and BL or c[2], w = az(1, 3) }) end end
function EV.impacto(v) local g = e.g; local a, b = C3(v[3], v[4], v[5]), C3(v[6], v[7], v[8]); e.imp = 1; if g then TE[g.c].co.BackgroundColor3 = a; TE[g.c].co.Visible = true; borde.co.BackgroundColor3 = a; if e.o.A then hA.Adornee = e.o.A; hA.FillColor = b; hA.Enabled = true end; if e.o.R then hR.Adornee = e.o.R; hR.FillColor = b; hR.Enabled = true end; if Vf.hl then Vf.hl.Enabled = false end else UI.fl.BackgroundColor3 = a; e.fle = .55 end end
-- los que duran: f(v, cuadro) en cada dibujo hasta su último cuadro
local DU = {}
function DU.estela(v) local x; for _, q in CI do if not q.a then x = q; break end end; if not x then return end; x.a = camino(v[3], v[1], v[4]); x.f0 = v[1]; x.f1 = v[4]; x.an = v[5] * e.E; x.pal = v[6]; if v[5] >= .7 and #x.a > 4 then local i = floor(#x.a * .6); local d = x.a[i + 1] - x.a[i - 1]; if d.Magnitude > .6 then An.tajo(x.a[i], d.Unit, d.Magnitude * 1.7 + v[5] * 3, .26, { ret = (v[4] - v[1]) * .5 / 30 }) end end; return nil end
function DU.viento(v) local T = max(1, v[4] - v[1]); local d = rumbo(v[5]).Unit; local lado = d:Cross(UP); if lado.Magnitude < .3 then lado = V(1, 0, 0) end; lado = lado.Unit; local alto = lado:Cross(d); local vert = abs(d.Y) > .7; return v[4], function() local m = v[6] / T * 1.4; m = floor(m + rnd()); local p = sitio(v[3]); for _ = 1, m do local L = az(5, 11) * e.E; An.pone("ra", p + lado * az(-8, 8) + (vert and lado:Cross(UP) * az(-6, 6) or alto * az(-3, 6)) - d * az(4, 9), { eje = d * L, an = az(.22, .42), vel = d * az(70, 95), T = az(.14, .22), fin = .35, z = 3, al = .15, del = rnd() < .5 and 2 or -2 }) end end end
function DU.rayos(v) return v[4], function(f) if dos(f, 2) then local p = sitio(v[3]); An.arcos(p, v[5] * 1.35 * e.E, max(1, (v[7] or 2) * .6), .03) end end end
function DU.espiral(v) return v[4], function(f) local p = sitio(v[3]); for _ = 1, max(1, floor((v[7] or 6) / 4 + rnd())) do local d = azar(); local r = v[5] * az(.8, 1.3) * e.E; An.pone("ra", p + d * r, { eje = d * r * .55, an = .16 + r * .035, vel = -d * r * 5.2, T = .17, fin = .3, z = 6 }) end; if dos(f, 4) then An.anillo(p, v[5] * 1.5 * e.E, .2, nil, { al = .35, de = 1.1 }) end end end
function DU.brasas(v) local T = max(1, v[4] - v[1]); return v[4], function() local m = floor(v[6] / T + rnd()); local p = sitio(v[3]); for _ = 1, m do local a = rnd() * 6.28; local r = v[5] * sqrt(rnd()) * e.E; An.pone("ra", p + V(cos(a) * r, az(0, 4), sin(a) * r), { eje = UP * az(.25, .6), an = az(.14, .26), vel = V(az(-1.5, 1.5), az(2.5, 6), az(-1.5, 1.5)), T = az(.6, 1.2), fin = .5, z = 4, del = 0 }) end end end
function DU.lluvia(v) local T = max(1, v[4] - v[1]); return v[4], function() local p = sitio(v[3]); for _ = 1, floor(v[6] / T * 1.5 + rnd()) do local a = rnd() * 6.28; local r = v[5] * .7 * sqrt(rnd()) * e.E; An.pone("ra", p + V(cos(a) * r, az(5, 12), sin(a) * r), { eje = V(0, -1.5, 0), an = .10, vel = V(0, -44, 0), T = .24, z = 3, al = .3, col = C3(190, 216, 255), del = 0 }) end end end
function DU.piedras(v) local q = sitio(v[3]); for i = 1, min(v[6], 24) do local a = rnd() * 6.28; local r = v[5] * sqrt(rnd()) * e.E; local s = az(.12, .38); trozo({ p = q + V(cos(a) * r, 0, sin(a) * r), v = UP * az(1.4, 3.4), g = -1.2, T = (v[4] - v[1]) / 30 * az(.6, 1), ret = az(0, .35), tam = V(s, s * .8, s * 1.1), col = C3(112, 108, 106), w = az(1, 3) }) end end
function DU.torbellino(v) return v[4], function(f) if dos(f, 3) then local p = sitio(v[3]); An.anillo(p + UP * az(0, min(v[6] or 8, 10)) * e.E, min(v[5], 9) * az(1.4, 2.2) * e.E, .26, UP, { al = .2 }) end end end; DU.tornado = DU.torbellino
function DU.meteoro(v) return v[4], function() local p = sitio(v[3]); for _ = 1, 2 do An.pone("ex", p + azar() * .8, { tam = (v[6] or 3) * az(.8, 1.2) * e.E, T = .2, rot = az(0, 360), de = .8, a = .5, z = 4, vel = azar() * 6 + UP * 14 }) end; An.rayas(p, 3, UP, .3, 50, 5, .2) end end
local function clave(K, f) if f <= K[1][1] then return K[1][2] end; for i = 1, #K - 1 do local a, b = K[i], K[i + 1]; if f <= b[1] then return a[2] + (b[2] - a[2]) * (f - a[1]) / max(1, b[1] - a[1]) end end; return K[#K][2] end
function DU.poder(v) local K = v[4]; return K[#K][1], function(f) local k = clave(K, f); local A = v[3] == "A"; if A then e.pod = max(e.pod, k) end; if k > .35 and dos(f, 5) then local p = e.P[v[3]][1].Position; local h = (v[6] or 9) * .8 * k * e.E; An.pilar(p - UP * 2.6 * e.E, h, h * .42, .36, { m = 1, z = 2, del = -1.8, al = .1 }); An.rayas(p - UP * 2, 2, UP, .25, 22, 1.8, .34) end end end
function DU.aura(v) local K = v[4]; local i = IDX[tonumber(string.sub(v[3], 2, 2))]; local A = dueno(v[3]) == "A"; return K[#K][1], function(f) local k = clave(K, f); if A then e.fa[i] = max(e.fa[i] or 0, k) end; if k > .3 and dos(f, 2) then local p = punta(v[3]); An.pone("ex", p, { tam = 1.7 * k * e.E, T = .17, rot = az(0, 360), de = .7, a = 1, z = 4, vel = UP * 5 + azar() * 3, del = rnd() < .5 and 1.2 or -1 }) end end end
function DU.fantasma(v) local c = C3(v[6] or 255, v[7] or 255, v[8] or 255); return v[4], function(f) if dos(f, max(1, v[5])) then local x; for _, q in FAN do if not x or q.t / q.T > x.t / x.T then x = q end end; x.t = 0; x.T = .24; for j, o in x.o do o.CFrame = e.P[v[3]][j]; o.Color = c; o.Transparency = .45 end end end end
function DU.rafaga(v) return v[5], function(f) local a, r = e.P[v[3]], e.P[v[4]]; local s = a[1] * V(0, .8, 0); local q = r[1].Position; local sp = v[7] or 1.4; local br = e.o.A and e.o.A:FindFirstChild("Right Arm"); for i, o in BRA do if i <= (v[6] or 3) * 1.6 then local t = q + V(az(-1, 1), az(-1.1, 1.6), az(-1, 1)) * sp * .7 * e.E; local w = t - s; local p = s:Lerp(t, az(.5, .92)); o.CFrame = CFrame.lookAt(p, p + w) * ANG(pi / 2, 0, 0); o.Size = V(1.1, 2.6, 1.1) * e.E; if br then o.Color = br.Color end; if i <= 2 then An.flash(t, 3.2 * e.E, .08); An.impacto(t, 2.8 * e.E, .14); An.rayas(t, 2, w.Unit, .8, 40, 2, .16) end end end; e.raf = f end end
-- ───── sonidos del guion → grabaciones del juego
local SON = { golpe = { { "puno", 1 }, { "cuerpo", .8 }, { "hueso", .5 } }, aire = { { "silbo", .9 }, { "corto", .5 } }, paso = { { "corto", .5, .8 }, { "tela", .35 } }, viento = { { "viento", .8 } }, retumbe = { { "grave", .8 }, { "bum", .5 } }, tela = { { "tela", .7 } }, trueno = { { "trueno", .9 }, { "bum", .8 }, { "sub", .6 } }, fuego = { { "fuegazo", .6 }, { "flam", .6 } }, brillo = { { "brilla", .8 } }, subida = { { "carga", .9 }, { "energia", .4 } }, zumbido = { { "energia", .5 } }, tajo = { { "hoja", .8 }, { "silbo", .5 } } }
-- ───── un cuadro nuevo
local function grupo(f) local T = e.d.tel; if not T or not e.telon then return end; local i = e.gi or 1; while i < #T and f > T[i][2] do i += 1 end; if i == e.gi then return end; e.gi = i; local g = T[i]; local c = e.g and 3 - e.g.c or 1; local viejo = e.g and TE[e.g.c]; e.g = { t = g, c = c, k = 0 }; local x = TE[c]; local w, h, d = 2 * g[4] * g[5] * e.E, 2 * g[4] * g[6] * e.E, g[4] * e.E; local q = g[3]; local cg = e.B * CF(q[1] * e.E, q[2] * e.E, q[3] * e.E, q[4], q[5], q[6], q[7]); x.a.Size = V(min(w, 2048), min(h, 2048), .05); x.a.CFrame = cg * CF(0, 0, -d); x.b.Enabled = true; x.co.Visible = false; borde.a.Size = V(min(w * 4, 2048), min(h * 4, 2048), .05); borde.a.CFrame = cg * CF(0, 0, -d * 1.03 - .6); borde.b.Enabled = true; local z = g[10] or { 20, 20, 30 }; borde.co.BackgroundColor3 = C3(z[1], z[2], z[3]); if viejo then viejo.a.CFrame = LEJ end end
-- los próximos ocho fondos ya están en la placa de video: se muestran en puntitos de 2 píxeles casi transparentes. Sin esto, cada corte se ve liso dos cuadros
local TIB = { l = {} }
function M.tibia(k, m)
	local d = datos(k); if not d.tel then return end; if not d.ord then d.ord = {}; d.of = {}; for i, g in d.tel do d.of[i] = #d.ord; for _, x in g[8] do if d.ord[#d.ord] ~= x then d.ord[#d.ord + 1] = x end end end end
	if not TIB.g then TIB.g = n("ScreenGui", { Name = "Tibio", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = -5 }, D.gui); for i = 1, 11 do TIB.l[i] = { o = n("ImageLabel", { Size = U2(0, 2, 0, 2), Position = U2(0, i * 2, 0, 0), BackgroundTransparency = 1, BorderSizePixel = 0, ImageTransparency = .92 }, TIB.g) } end end
	TIB.g.Enabled = true; for j = max(m, 1), min(m + 8, #d.ord) do local l = TIB.l[j % 11 + 1]; if l.j ~= j or l.k ~= k then local c = FO[d.ord[j]]; if c then l.j = j; l.k = k; l.o.ImageContent = c end end end
end
local function foto(f) -- qué pintura va en este cuadro; la que sigue ya queda cargada abajo
	local g = e.g; if not g then return end; local cl, im = g.t[7], g.t[8]; local k = g.k; while k < #cl and f >= cl[k + 1] do k += 1 end; if k == 0 then k = 1 end; local x = TE[g.c]
	if k ~= g.k then g.k = k; M.tibia(e.k, (e.d.of and e.d.of[e.gi] or 0) + k); local c = FO[im[k]]; local a, b = x.im[1], x.im[2]; if x.sig == im[k] and x.sig then a, b = b, a; x.im[1] = a; x.im[2] = b; a.ZIndex = 2; b.ZIndex = 1 elseif c then a.ImageContent = c end; a.Visible = c ~= nil; x.co.Visible = c == nil; if not c then x.co.BackgroundColor3 = borde.co.BackgroundColor3 end; local s = im[k + 1]; if s and FO[s] then b.ImageContent = FO[s]; b.Visible = true; x.sig = s else b.Visible = false; x.sig = nil end
		local T = e.d.tel[e.gi + 1]; if k == #cl and T then local y = TE[3 - g.c]; local c2 = FO[T[8][1]]; if c2 then y.im[2].ImageContent = c2; y.im[2].Visible = true; y.sig = T[8][1]; y.im[1].Visible = false; y.b.Enabled = true end end end
end
local function cuadro(f, nuevo)
	e.f = f; local d = e.d; posa("A", f, e.P.A); posa("R", f, e.P.R); local tam = e.tam; for l in tam do table.clear(tam[l]) end
	for _, q in d.es[f] or {} do local z = e.P[q[1]]; if z then local i, g, s = q[2], q[3], q[4]; if i > 2 then z[i] = z[i] * CF(0, .92 * (g * s - 1) * e.E, 0); tam[q[1]][i] = V(g, g * s, g) else tam[q[1]][i] = V(g, g, g) end end end
	local o = f * 48; local E = e.E; e.cf = e.B * CF(rf(d.c, o) * E, rf(d.c, o + 4) * E, rf(d.c, o + 8) * E, rf(d.c, o + 12), rf(d.c, o + 16), rf(d.c, o + 20), rf(d.c, o + 24)); e.fov = 2 * math.deg(math.atan(rf(d.c, o + 28))); e.de = rf(d.c, o + 32); e.ne = rf(d.c, o + 36); e.ba = rf(d.c, o + 40)
	if not nuevo then return end; grupo(f); foto(f)
	if e.imp then e.imp -= 1; if e.imp < 0 then e.imp = nil; hA.Enabled = false; hR.Enabled = false; if Vf.hl then Vf.hl.Enabled = true end; for _, x in TE do x.co.Visible = false end; if e.g then local z = e.g.t[10] or { 20, 20, 30 }; borde.co.BackgroundColor3 = C3(z[1], z[2], z[3]); if not FO[e.g.t[8][e.g.k]] then TE[e.g.c].co.Visible = true; TE[e.g.c].co.BackgroundColor3 = borde.co.BackgroundColor3 end end end end
	e.pod = 0; table.clear(e.fa); if e.raf and e.raf < f then e.raf = nil; for _, q in BRA do q.CFrame = LEJ end end
	if An and An.listo and Vf.nivel > 0 then for _, v in d.evf[f] or {} do e.f0c = v[1]; local k = v[2]; if EV[k] then EV[k](v) elseif DU[k] then local h, fn = DU[k](v); if fn then e.act[#e.act + 1] = { h, fn, v[1] } end end end
		for i = #e.act, 1, -1 do local x = e.act[i]; e.f0c = x[3]; if f > x[1] then table.remove(e.act, i) else x[2](f) end end end
	for _, q in CI do if q.a then pintaCinta(q, f) end end
	for _, s in d.sof[f] or {} do local l = SON[s[2]]; if l and So.capas then So.capas(l, min(s[3], 1.6), s[4], nil, 0) end end
	local m, x = 0, 0; for i = 1, 6 do m = max(m, e.fa[i] or 0) end; m = max(m, e.pod); M.aura = m * 1.15; for i = 1, 6 do x = max(e.fa[i] or 0, e.pod); M.FAC[i] = m > 0 and x / m or 1 end
	for i, l in { "A", "R" } do local t = e.P[l][1].Position; local al = max(0, e.B:PointToObjectSpace(t).Y / E - 2); local s = SO_[i]; if al < 9 and not e.calle then local r = (3.1 - al * .16) * E; s.Size = V(.04, r, r); s.Transparency = min(.96, .52 + al * .05); s.CFrame = CF(V(t.X, e.B.Position.Y + .05 + i * .01, t.Z)) * ANG(0, 0, pi / 2) else s.CFrame = LEJ end end
end
-- ───── la escena entera
-- B: el punto del piso que es el centro del guion, mirando igual que el guion · o: E (escala), telon, calle, A y R (modelos), vel
function M.empieza(k, B, o)
	if e then M.cierra() end; local d = datos(k); e = { k = k, d = d, B = B, o = o, E = o.E or 1, t = 0, i = 0, f = -1, P = { A = table.create(6, LEJ), R = table.create(6, LEJ) }, tam = { A = {}, R = {} }, act = {}, fa = {}, pod = 0, col = COL[d.clase] or COL.ubx, telon = o.telon, calle = o.calle, cf = CF(0, 0, 0), fov = 60, de = 0, ne = 0, ba = 0, f0c = 0 }
	M.on = true; M.clase = d.clase; UI.g.Enabled = true; UI.fl.BackgroundTransparency = 1; UI.ne.BackgroundTransparency = 1; if An then e.oye = An.oye; An.oye = nil; An.forz = d.clase; An.limpia() end; cuadro(0, true); return e
end
function M.paso(dt) -- avanza; devuelve false cuando terminó
	if not e then return false end; e.t += dt * (e.o.vel or 1); local se = e.d.se; local j = min(floor(e.t * 30) + 1, #se + 1); local f = se[min(j, #se)]; if f > e.f then for q = max(e.f + 1, f - 5), f do cuadro(q, true) end else cuadro(f, false) end
	for i = 1, 3 do local x = LU[i]; if x.t < x.T then x.t += dt; local u = min(1, x.t / x.T); x.l.Brightness = x.b * (1 - u) ^ 1.4; if u >= 1 then x.p.CFrame = LEJ end end end
	for _, x in TRO do if x.t < x.T then x.t += dt; if x.t >= 0 then local v = x.v; if x.fr > 0 then v *= max(0, 1 - x.fr * dt) end; v -= UP * x.g * dt; if x.pl then v = V(v.X + sin(x.t * 5 + x.a0) * 5 * dt * 3, max(v.Y, -2.6), v.Z + cos(x.t * 4 + x.a0) * 5 * dt * 3) end; x.v = v; x.p += v * dt; if x.piso and x.p.Y < x.piso + .1 and v.Y < 0 then x.p = V(x.p.X, x.piso + .1, x.p.Z); x.v = V(v.X * .5, -v.Y * .3, v.Z * .5) end; x.o.CFrame = CF(x.p) * CFrame.fromAxisAngle(x.ej, x.a0 + x.w * x.t) end; if x.t >= x.T then x.o.CFrame = LEJ end end end
	for _, x in FAN do if x.t < x.T then x.t += dt; local u = min(1, x.t / x.T); for _, o in x.o do o.Transparency = .45 + .55 * u; if u >= 1 then o.CFrame = LEJ end end end end
	e.fin = j > #se; return not e.fin
end
function M.cuerpo(l) return e and e.P[l] end
function M.cuadroN() return e and e.f or 0, e and e.d.fin or 0 end
-- estira de verdad los brazos y piernas: `ps` son las seis partes; se guarda el tamaño de siempre y vuelve solo
local GUA = {}
-- reflejo en el agua: los dos cuerpos dados vuelta debajo del espejo (el fondo pintado no los trae). { desde, hasta, altura del agua, transparencia, tinte }
local REF, ESP = {}, { u_gr = { 62, 97, -.8, .42, C3(206, 184, 232) }, u_ka = { 0, 112, 0, .66, C3(150, 74, 104) } }
local function refleja(l, ps)
	local q = ESP[e.k]; local R = REF[l]; local si = q and e.f >= q[1] and e.f <= q[2] and not e.imp; if not si then if R and R.on then R.on = nil; for _, o in R do if type(o) ~= "boolean" then o.CFrame = LEJ end end end; return end
	if not R then R = {}; REF[l] = R; for i = 1, 6 do R[i] = pieza({ Name = "Reflejo", Size = V(1, 2, 1), Material = Enum.Material.SmoothPlastic }) end; n("SpecialMesh", { MeshType = Enum.MeshType.Head, Scale = V(1.25, 1.25, 1.25) }, R[2]) end; R.on = true; local y0 = 2 * (e.B.Position.Y + q[3] * e.E)
	for i = 1, 6 do local p, o = ps[i], R[i]; if p then local x, y, z, a, b, c, d, f, g, h, j, k = e.P[l][i]:GetComponents(); o.CFrame = CF(x, y0 - y, z, a, -b, c, -d, f, -g, h, -j, k); local t = i == 2 and V(2, 1, 1) * e.E or p.Size; if o.Size ~= t then o.Size = t end; o.Color = p.Color:Lerp(q[5], q[4]) end end -- macizos y teñidos de agua: los semitransparentes quedan tapados por la pintura del fondo
end
function M.estira(l, ps) if not e then return end; refleja(l, ps); local T = e.tam[l]; for i = 1, 6 do local p = ps[i]; if p then local t = T[i]; local g = GUA[p]; if t then if not g then g = { p.Size }; GUA[p] = g end; p.Size = g[1] * t; g[2] = true elseif g and g[2] then p.Size = g[1]; g[2] = nil end end end end
-- la cámara del guion: lugar, giro y apertura (vertical, igual en cualquier pantalla)
function M.camara() if not e then return nil end; return e.cf, clamp(e.fov, 8, 119) end
function M.pantalla(k) -- destello, negro y barras; k: cuánto se nota (0 a 1)
	if not e then return end; local fl = e.d.fl; local a = e.de; if e.fle then a = max(a, e.fle); e.fle = e.fle > .1 and e.fle * .55 or nil elseif a > 0 then UI.fl.BackgroundColor3 = C3(fl[1], fl[2], fl[3]) end; UI.fl.BackgroundTransparency = 1 - clamp(a, 0, 1) * k; UI.ne.BackgroundTransparency = 1 - clamp(e.ne, 0, 1); local b = U2(1, 0, clamp(e.ba, 0, .3) * k, 0); if UI.a.Size ~= b then UI.a.Size = b; UI.b.Size = b end end
-- luz de cada fondo para que los cuerpos no parezcan pegados encima
local LZ = { noche = { 96, 100, 134, .55, 22 }, sombra = { 122, 116, 142, .9, 18 }, focos = { 136, 131, 146, 1.5, 21 }, ocaso = { 158, 122, 112, 2.0, 17.4 }, dia = { 156, 156, 168, 2.5, 13.5 } }
function M.luz()
	if not e then return end; if e.calle then return end; if not M.antes then local at = Li:FindFirstChildOfClass("Atmosphere"); M.antes = { Li.Ambient, Li.OutdoorAmbient, Li.Brightness, Li.ClockTime, Li.ColorShift_Top, Li.ExposureCompensation, Li.FogEnd, at, at and at.Density or 0 } end
	local q = "dia"; for _, x in e.d.luz do if e.f >= x[1] then q = x[2] end end; local z = LZ[q] or LZ.dia; local c = C3(z[1], z[2], z[3]); Li.Ambient = c; Li.OutdoorAmbient = c; Li.Brightness = z[4]; Li.ClockTime = z[5]; Li.ColorShift_Top = C3(0, 0, 0); Li.ExposureCompensation = 0; Li.FogEnd = 1e5; local at = M.antes[8]; if at then at.Density = 0 end
	local r = e.d.rim; local m = (e.P.A[1].Position + e.P.R[1].Position) * .5; if (e.P.A[1].Position - e.P.R[1].Position).Magnitude > 12 then m = e.P.A[1].Position end; rim.l.Color = Color3.new(r[1], r[2], r[3]); rim.l.Brightness = (q == "noche" or q == "sombra") and 3.2 or q == "dia" and .8 or 1.8; rim.l.Range = 17; rim.p.CFrame = CF(m + e.cf.LookVector * 5 + UP * 3.4); local k = LU[5]; k.l.Color = C3(255, 246, 236); k.l.Brightness = q == "noche" and 1.2 or q == "dia" and .35 or 1.15; k.l.Range = 34; k.p.CFrame = CF(m - e.cf.LookVector * 9 + e.cf.RightVector * 5 + UP * 5) -- la luz de la cara: del lado de la cámara, así nadie queda a contraluz en negro
end
function M.cierra()
	if not e then return end; for p, g in GUA do pcall(function() p.Size = g[1] end) end; table.clear(GUA); for _, x in TE do x.b.Enabled = false; x.a.CFrame = LEJ; x.sig = nil; x.co.Visible = false end; borde.b.Enabled = false; borde.a.CFrame = LEJ; hA.Enabled = false; hR.Enabled = false; hA.Adornee = nil; hR.Adornee = nil; if Vf.hl then Vf.hl.Enabled = true end; UI.g.Enabled = false
	for _, q in CI do q.a = nil; for _, r in q.l do for h = 1, 2 do r[h][3].Enabled = false end end end; for _, x in LU do x.t = 9; x.T = 1; x.l.Brightness = 0; x.p.CFrame = LEJ end; for _, s in SO_ do s.CFrame = LEJ end; for _, x in TRO do x.t = 9; x.T = 1; x.o.CFrame = LEJ end; for _, x in FAN do x.t = 9; x.T = 1; for _, o in x.o do o.CFrame = LEJ end end; for _, o in BRA do o.CFrame = LEJ end; for _, R in REF do R.on = nil; for i = 1, 6 do R[i].CFrame = LEJ end end
	if An then An.oye = e.oye; An.forz = nil; if not e.calle then An.limpia() end end; local a = M.antes; if a then M.antes = nil; Li.Ambient = a[1]; Li.OutdoorAmbient = a[2]; Li.Brightness = a[3]; Li.ClockTime = a[4]; Li.ColorShift_Top = a[5]; Li.ExposureCompensation = a[6]; Li.FogEnd = a[7]; if a[8] then a[8].Density = a[9] end; local Ce = D.X and D.X.JuegoCielo; if Ce and Ce.listo_ and Ce.refresca then pcall(Ce.refresca) end end
	if TIB.g then TIB.g.Enabled = false; for _, l in TIB.l do l.j = nil end end; for i = 1, 6 do M.FAC[i] = 1 end; M.on = false; M.aura = 0; M.clase = nil; e = nil
end
return M
