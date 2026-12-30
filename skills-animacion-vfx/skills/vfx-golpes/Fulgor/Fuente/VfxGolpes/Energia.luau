--!native
--!optimize 2
-- Parche Fulgor: mete() despierta los efectos sin E.acto. El nivel 0 también excluye mallas precargadas.
-- ENERGÍA: motor de los efectos hechos en Blender. Tres clases de pieza: mallas Neon pintadas por punto, carteles y planos con brillo HDR (Brightness), y chispas/luces de Roblox.
-- Una sola biblioteca sirve para todos los colores: cada dibujo son dos capas, el color del poder abajo y el centro casi blanco arriba, y cada malla se tiñe entera. No prende ningún brillo de pantalla propio ni toca la luz del mundo.
-- Nada se crea durante la pelea: todo sale de una reserva y vuelve a ella. Los tiempos son en segundos y las medidas en studs.
local M = { nivel = 2, vivos = 0, PAL = {} }; local V, CF, C3 = Vector3.new, CFrame.new, Color3.fromRGB; local sin, cos, pi, rnd, max, min, clamp, floor, abs = math.sin, math.cos, math.pi, math.random, math.max, math.min, math.clamp, math.floor, math.abs
local UP = V(0, 1, 0); local LEJOS = CF(0, -900, 0); local caja, ancla; local BLA = Color3.new(1, 1, 1)
-- color base -> los cinco tonos de un poder
function M.paleta(id, b) local p = M.PAL[id]; if p and p.base == b then return id end; local h, s, v = b:ToHSV(); if s > .10 then s = clamp(s * 1.05 + .06, .40, .95) end; local col = Color3.fromHSV(h, s, 1); M.PAL[id] = { base = b, col = col, cla = col:Lerp(BLA, .45), nuc = BLA:Lerp(col, .07), osc = Color3.fromHSV(h, min(1, s + .12), .17), luz = col:Lerp(BLA, .10) }; return id end
local function n(c, p, pa) local o = Instance.new(c); for k, v in p do o[k] = v end; o.Parent = pa; return o end
local function az(a, b) return a + rnd() * (b - a) end; M.az = az
local function sale(u, p) return 1 - (1 - clamp(u, 0, 1)) ^ (p or 3) end; M.sale = sale
local function sua(a, b, x) x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) end; M.sua = sua
local function eje(y, ref) y = y.Unit; local r = ref or V(0, 0, 1); if abs(y:Dot(r)) > .96 then r = V(1, 0, 0) end; local x = y:Cross(r).Unit; return x, y, x:Cross(y) end
-- marco del cono con la sombra siempre del lado de atrás de la cámara (la malla de sombra es media cáscara centrada en +X)
function M.detras(p, d) local x, y, z = eje(d); local c = workspace.CurrentCamera.CFrame.Position - p; return CFrame.fromMatrix(p, x, y, z) * CFrame.Angles(0, math.atan2(c:Dot(z), -c:Dot(x)), 0) end
function M.hacia(p, d, gi) local x, y, z = eje(d); return CFrame.fromMatrix(p, x, y, z) * CFrame.Angles(0, gi or 0, 0) end -- marco cuyo eje Y apunta a d
-- ───── recursos: mallas en gris (PLA[nombre] = trozos) y hojas (HOJ[hoja] = { c = color, n = centro })
local PLA, HOJ, COR = {}, {}, {}; M.PLA = PLA; M.HOJ = HOJ; M.COR = COR
function M.recorta(t) for l in string.gmatch(t, "[^\n]+") do local q = string.split(l, " "); local L = { hoja = q[2] }; for i = 3, #q do local v = string.split(q[i], ","); for j = 1, 4 do v[j] = tonumber(v[j]) end; L[i - 2] = v end; COR[q[1]] = L end end -- renglón: nombre hoja x,y,ancho,alto (uno por cuadro)
M.recorta([[niebla uno 0,0,256,256 256,0,256,256 512,0,256,256 768,0,256,256
alta uno 0,256,256,384 256,256,256,384 512,256,256,384 768,256,256,384 0,640,256,384 256,640,256,384 512,640,256,384 768,640,256,384
rayas dos 0,0,384,384
grieta dos 384,0,384,384
media0 dos 768,0,256,256
media1 dos 768,256,256,256
media2 dos 768,512,256,256
aro dos 0,384,256,256 256,384,256,256
salpica dos 0,640,256,256 256,640,256,256
lazo dos 512,384,256,256 512,640,256,256
rayo dos 0,896,64,128 64,896,64,128 128,896,64,128 192,896,64,128 256,896,64,128 320,896,64,128
destello dos 768,768,256,256 560,896,128,128
halo dos 384,896,128,128
veta dos 512,896,32,128]])
function M.armar(donde) caja = n("Folder", { Name = "Energia" }, donde); ancla = n("Part", { Name = "Ancla", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, Transparency = 1, Size = V(.05, .05, .05), CFrame = CF(0, 0, 0) }, caja); M.caja = caja end
function M.lista() return HOJ.uno ~= nil and HOJ.dos ~= nil end
M.div = 1 -- 2 cuando las hojas se armaron a la mitad (celulares con poca memoria)
-- ───── reservas
local LM, LC, LP, LL = {}, {}, {}, {}; local Lm, Lc, Lp, Ll = {}, {}, {}, {} -- L? = libres, l? = en uso
local function malla(nom) local L = LM[nom]; if not L then L = {}; LM[nom] = L end; local o = table.remove(L); if not o then local p = PLA[nom]; if not p then return nil end; o = p:Clone(); o.Anchored = true; o.CanCollide = false; o.CanQuery = false; o.CanTouch = false; o.CastShadow = false; o.Material = Enum.Material.Neon; o.Transparency = 1; o.CFrame = LEJOS; o.Parent = caja end; return o end
local function etiqueta(g) return n("ImageLabel", { BackgroundTransparency = 1, AnchorPoint = Vector2.new(.5, .5), Position = UDim2.fromScale(.5, .5), Size = UDim2.fromScale(1, 1), ImageTransparency = 1 }, g) end
local function cartel() local o = table.remove(LC); if o then return o end; local at = n("Attachment", {}, ancla); local g = n("BillboardGui", { Adornee = at, LightInfluence = 0, Brightness = 1, AlwaysOnTop = false, ClipsDescendants = false, Enabled = false, ResetOnSpawn = false }, ancla); local a, b = etiqueta(g), etiqueta(g); b.ZIndex = 2; return { at = at, g = g, im = { a }, nu = { b } } end
local function plano() local o = table.remove(LP); if o then return o end; local p = n("Part", { Name = "Plano", Anchored = true, CanCollide = false, CanQuery = false, CanTouch = false, CastShadow = false, Transparency = 1, Size = V(1, 1, .05), CFrame = LEJOS }, caja); local a = { p = p, im = {}, nu = {}, g = {} }; for i, f in { Enum.NormalId.Front, Enum.NormalId.Back } do local g = n("SurfaceGui", { Face = f, LightInfluence = 0, Brightness = 1, SizingMode = Enum.SurfaceGuiSizingMode.FixedSize, CanvasSize = Vector2.new(256, 256), Enabled = false }, p); a.g[i] = g; a.im[i] = etiqueta(g); a.nu[i] = etiqueta(g); a.nu[i].ZIndex = 2 end; return a end
local function pinta(o, x, k) -- elige el fotograma de la hoja
	local h = x.cuadros; local c = h[(k - 1) % #h + 1]; if o.c == c then return end; o.c = c; local e = 1 / M.div; for _, L in { o.im, o.nu } do for i, im in L do local v = o.p and i == 1; im.ImageRectOffset = Vector2.new((v and c[1] + c[3] or c[1]) * e, c[2] * e); im.ImageRectSize = Vector2.new((v and -c[3] or c[3]) * e, c[4] * e) end end
end
-- ───── piezas. En todas: T vida, ret espera, al(u) opacidad 0..1, f(u, t, x) se llama antes de dibujar y puede cambiar x.cf, x.esc, x.p, x.tam, x.rot
local function mete(L, x) M.pend = true; x.t = -(x.ret or 0); x.fps = x.fps or 20; x.k = x.k or rnd(1, 40); x.r0 = x.k; L[#L + 1] = x; return x end
-- malla{ c = color, v = { nombres }, cf, esc (número o V), T, fps, al, gira = girar al azar sobre su eje en cada fotograma }
local CAPA = { osc = "osc", roj = "col", bla = "nuc", neg = "osc" } -- qué tono lleva cada malla
function M.malla(x) if M.nivel < 1 then return end; if #Lm >= (M.nivel > 1 and 60 or 26) then return end; local P = M.PAL[x.c]; if not P then return end; x.o = {}; x.nm = {}; local col = P[CAPA[string.match(x.v[1], "_(%a+)_") or ""] or string.sub(x.v[1], 1, 5) == "rayom" and "cla" or "col"]; for i, q in x.v do local T = PLA[q] and { q } or PLA[q .. "~1"] and PLA[q .. "~2"] and { q .. "~1", q .. "~2" }; if not T then for _, L in x.o do for j, o in L.t do table.insert(LM[L.n[j]], o) end end; return end; local L = { n = T, t = {} }; for j, nom in T do L.t[j] = malla(nom); L.t[j].Color = col end; x.o[i] = L end; x.esc = x.esc or 1; return mete(Lm, x) end
function M.viste(x, R, P) local H = HOJ[R.hoja]; x.sn = x.tinte ~= nil; for i, im in x.o.im do if x.o.hj ~= H then im.ImageContent = H.c; x.o.nu[i].ImageContent = H.n end; im.ImageColor3 = x.tinte or P.col; x.o.nu[i].ImageColor3 = P.nuc end; x.o.hj = H end
-- cartel{ c, h = recorte, p, tam (alto) o ancho y alto, b = brillo, col, rot, z = hacia la cámara }
function M.cartel(x) local P = M.PAL[x.c]; if #Lc >= (M.nivel > 1 and 96 or M.nivel > 0 and 48 or 22) or not P then return end; local R = COR[x.h]; if not R or not HOJ[R.hoja] then return end; x.cuadros = R; x.o = cartel(); x.o.c = nil; x.o.q = nil; M.viste(x, R, P); x.o.g.Brightness = x.b or 2; return mete(Lc, x) end
-- plano{ c, h, cf (mira por su eje Z), tam, b }: dibujo parado o acostado en el mundo, se ve de los dos lados
function M.plano(x) local P = M.PAL[x.c]; if #Lp >= (M.nivel > 1 and 40 or M.nivel > 0 and 18 or 8) or not P then return end; local R = COR[x.h]; if not R or not HOJ[R.hoja] then return end; x.cuadros = R; x.o = plano(); x.o.c = nil; x.o.q = nil; M.viste(x, R, P); for i, im in x.o.im do x.o.g[i].Brightness = x.b or 2; x.o.g[i].ZOffset = x.z or 0 end; return mete(Lp, x) end
function M.luz(x) if #Ll >= 10 then return end; local o = table.remove(LL); if not o then local at = n("Attachment", {}, ancla); o = { at = at, l = n("PointLight", { Shadows = false, Enabled = false }, at) } end; x.o = o; o.l.Color = x.col; o.l.Range = x.r; return mete(Ll, x) end
-- ───── chispas: un emisor por receta, siempre apagado; suelta de a golpes con Emit
local EMI = {}; local NS, NK = NumberSequence.new, NumberSequenceKeypoint.new
local function emisor(nom, col, q) local k = nom .. col:ToHex(); local e = EMI[k]; if not e then local at = n("Attachment", {}, ancla); local p = { Name = nom, Enabled = false, Rate = 0, LightEmission = 1, LightInfluence = 0, Color = ColorSequence.new(BLA:Lerp(col, .25), col), Transparency = NS({ NK(0, 0), NK(.7, .1), NK(1, 1) }), Brightness = 4 }; for a, b in q do p[a] = b end; e = { at = at, e = n("ParticleEmitter", p, at) }; EMI[k] = e end; return e end
function M.chispas(nom, col, q, cf, cuantas) if M.nivel < 2 then cuantas = cuantas // 2 end; if cuantas < 1 then return end; local e = emisor(nom, col, q); e.at.WorldCFrame = cf; e.e:Emit(cuantas) end
-- ───── cuadro de impacto en blanco y negro: sólo en acentos fuertes, cortísimo y nunca dos seguidos
local cc; local ultI = -9; function M.foco() end
function M.impacto(T) if M.sinImpacto or os.clock() - ultI < .7 then return end; ultI = os.clock(); M.pend = true; M.bn = min(T, .06); M.bt = M.bn end -- dos dibujos: uno claro y enseguida el contrario, así la silueta se lee en los dos
local function clima(dt) if not M.bn then return end; if not cc then cc = n("ColorCorrectionEffect", { Name = "ImpactoEnergia", Enabled = false, Saturation = -1, Contrast = 1.9, Brightness = -.06 }, game:GetService("Lighting")) end; M.bn -= dt; if M.bn <= 0 then M.bn = nil end; cc.Enabled = M.bn ~= nil; if M.bn then cc.Brightness = M.bn > M.bt * .5 and .24 or -.24 end end
-- ───── cada cuadro
local function corre(L, dt, dib, suelta) for i = #L, 1, -1 do local x = L[i]; x.t += dt; if x.t >= 0 then local u = x.T and x.t / x.T or 0; if u >= 1 or x.fin then suelta(x); L[i] = L[#L]; L[#L] = nil else x.k = x.r0 + floor(x.t * x.fps); if x.f then x.f(u, x.t, x) end; dib(x, u, x.al and x.al(u, x.t) or 1) end end end end
local function dMalla(x, u, a) local q = (x.k - 1) % #x.o + 1; for i, L in x.o do if i == q and a > .01 then local cf = x.cf; if x.gira then if x.uk ~= x.k then x.uk = x.k; x.gi = rnd() * 6.283 end; cf *= CFrame.Angles(0, x.gi, 0) end; local e = x.esc; e = type(e) == "number" and V(e, e, e) or e; for j, o in L.t do local b = PLA[L.n[j]]; o.Size = b.Size * e; o.CFrame = cf * CF(b:GetAttribute("c") * e); o.Transparency = 1 - a end; L.on = true elseif L.on then L.on = false; for _, o in L.t do o.Transparency = 1; o.CFrame = LEJOS end end end end
-- al apagarse, lo blanco se enfría hacia el color del poder en vez de quedar gris: el centro se va antes que el color
local function tapa(x, o, a, i) o.im[i].ImageTransparency = 1 - a; o.nu[i].ImageTransparency = x.sn and 1 or 1 - (x.frio and a * min(1, a * 1.35) or a) end
local function dCartel(x, u, a) local o = x.o; local v = a > .004; if o.g.Enabled ~= v then o.g.Enabled = v end; if not v then return end; pinta(o, x, x.k); o.at.WorldPosition = x.p; local w, h; if type(x.tam) == "number" then w, h = x.tam * o.c[3] / o.c[4], x.tam else w, h = x.tam[1], x.tam[2] end; o.g.Size = UDim2.fromScale(w, h); o.g.StudsOffset = V(0, 0, x.z or 0); o.im[1].Rotation = x.rot or 0; o.nu[1].Rotation = x.rot or 0; tapa(x, o, min(a, 1), 1) end
local function dPlano(x, u, a) local o = x.o; local v = a > .004; for i = 1, 2 do if o.g[i].Enabled ~= v then o.g[i].Enabled = v end end; if not v then return end; pinta(o, x, x.k); local w, h; if type(x.tam) == "number" then w, h = x.tam, x.tam else w, h = x.tam[1], x.tam[2] end; o.p.Size = V(w, h, .05); o.p.CFrame = x.cf; tapa(x, o, min(a, 1), 1); tapa(x, o, min(a, 1), 2) end
local function dLuz(x, u, a) x.o.at.WorldPosition = x.p; x.o.l.Brightness = x.b * a * (M.ganancia or 1); x.o.l.Enabled = a > .01 end
local function sMalla(x) for _, L in x.o do for j, o in L.t do o.Transparency = 1; o.CFrame = LEJOS; table.insert(LM[L.n[j]], o) end end end
local function sCartel(x) x.o.g.Enabled = false; LC[#LC + 1] = x.o end; local function sPlano(x) x.o.g[1].Enabled = false; x.o.g[2].Enabled = false; x.o.p.CFrame = LEJOS; LP[#LP + 1] = x.o end; local function sLuz(x) x.o.l.Enabled = false; LL[#LL + 1] = x.o end
local ACT = {}; function M.acto(T, f, ret) M.pend = true; ACT[#ACT + 1] = { T = T, f = f, t = -(ret or 0) } end
function M.paso(dt)
	for i = #ACT, 1, -1 do local a = ACT[i]; a.t += dt; if a.t >= 0 then local u = min(a.t / a.T, 1); a.f(u, dt, a); if u >= 1 then table.remove(ACT, i) end end end
	corre(Lm, dt, dMalla, sMalla); corre(Lc, dt, dCartel, sCartel); corre(Lp, dt, dPlano, sPlano); corre(Ll, dt, dLuz, sLuz); clima(dt); M.vivos = #Lm + #Lc + #Lp + #Ll; M.pend = #ACT > 0 or M.bn ~= nil
end
function M.cuenta() return #Lm, #Lc, #Lp, #Ll end
function M.quita() for _, L in { Lm, Lc, Lp, Ll } do for _, x in L do x.fin = true; x.t = max(x.t, 0) end end; table.clear(ACT) end
return M
