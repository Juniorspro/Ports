local PIDO = {"ring"}
local V, CF, P = Vector3.new, CFrame.new, Color3.fromRGB; local foto = 0
pcall(function() game.StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
local sin, cos, floor, clamp, abs, pi, max, min, rad = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min, math.rad
local cam = workspace.CurrentCamera; local C = CF(V(0, 6, 20), V(0, 4, -4)); local FOV = 70
local MO = game.ReplicatedStorage:WaitForChild("Movimiento"); local QUIEN = "Gojo"
local F = require(MO:WaitForChild(QUIEN):WaitForChild("Fx")); local gui = Instance.new("ScreenGui"); gui.IgnoreGuiInset = true; gui.Parent = game.Players.LocalPlayer:WaitForChild("PlayerGui"); F.iniciar(gui)
local yo = workspace:WaitForChild("Yo"); local cuerpo = {} for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do cuerpo[i] = yo:WaitForChild(n).CFrame end
local pinta = function() end; local reloj = 0; local quieto = false; local roto
game:GetService("RunService"):BindToRenderStep("zz", 5000, function(dt) cam.CameraType = Enum.CameraType.Scriptable; cam.CFrame = C; cam.FieldOfView = FOV; if not quieto then reloj += min(dt, 1 / 30) end; F.ini(); local ok, e = pcall(pinta, reloj, C); if not ok and roto ~= e then roto = e; warn("PO ERR " .. tostring(e)) end; F.fin() end)
local function saca(q) foto += 1; quieto = true; warn("UI FOTO " .. foto .. " " .. q); task.wait(3.2); quieto = false end
local function mira(a, b, f) C = CFrame.lookAt(a, b); FOV = f or 70; task.wait(.35) end
local Pl = require(MO:WaitForChild("Ippo"):WaitForChild("Platos")) local Rz = CF(0, 340, 0) local Li = game:GetService("Lighting")
local q0 = os.clock() for _, n in PIDO do Pl.pide(n) end local n = 0 for k, q in Pl.HE do n += #q.p end warn(string.format("PO armado %d piezas %.2f s", n, os.clock() - q0))
local function ab(o, m, f) mira(Rz * o, Rz * m, f) end
local function cuerpoEn(R, v) for i, nn in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do local o = yo[nn] o.CFrame = if v then R * cuerpo[i] else CF(0, -300 - i * 4, 0) end end
Rz = CF(0, 340, 0) cuerpoEn(Rz, false)

local ocul = {} pinta = function(t) Pl.usa("ring", Rz) Pl.clima("ring", Rz) F.malla("bloque", Rz * CF(0, -2.6, 0), V(300, .4, 300), P(70, 72, 78), 0, Enum.Material.Asphalt) F.malla("bloque", CF(C.Position + C.LookVector * 700) * C.Rotation, V(1600, 900, 1), P(60, 84, 120), 0, Enum.Material.Neon) for g in Pl.HE.ring.gr do Pl.ver("ring", g, not ocul[g]) end Pl.barre() end cuerpoEn(Rz, true)
ab(V(5.2, 11.8, -8.2), V(0, 2.8, -2.2), 40) task.wait(1.2) saca("arriba") ab(V(3.8, .5, -3.4), V(0, 1, .1), 32) saca("pies") ab(V(-5.2, 4.1, -4.8), V(-.6, 3, -.7), 42) saca("hombro") ocul = { lado3 = true, soga3 = true, ["esq-1-1"] = true } ab(V(-12.6, 2.2, -5), V(0, 2.9, -5), 38) saca("afuera") ocul = {} ab(V(-24, 12, 20), V(0, 3, -3.4), 62) saca("todo")
warn("PO fin")
