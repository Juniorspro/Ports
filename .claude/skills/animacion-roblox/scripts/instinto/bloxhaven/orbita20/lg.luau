local PIDO = {"gimnasio","casco","pie","pesada","plataforma","pera"}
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

local que = 1
pinta = function(t) Pl.usa("gimnasio", Rz) Pl.clima("gimnasio", Rz)
 if que == 1 then Pl.usa("pie", Rz) Pl.usa("casco", Rz * CF(0, 3.10, 0) * CFrame.Angles(0, -.36, 0)) elseif que == 2 then Pl.usa("pesada", Rz * CF(0, 7.2, 0) * CFrame.Angles(.1, 0, .1)) elseif que == 3 then Pl.usa("plataforma", Rz) Pl.usa("pera", Rz * CF(0, 5.15, 0) * CFrame.Angles(.5, 0, 0)) end Pl.barre() end
ab(V(1.1, 3.05, -4.4), V(0, 3.4, 0), 30) task.wait(1.2) warn("PO sol " .. tostring(Li:GetSunDirection()) .. " " .. Li.ClockTime .. " " .. Li.GeographicLatitude) saca("casco")
que = 2 ab(V(-2.3, 2.25, -5), V(0, 3.3, 0), 38) saca("bolsa") que = 3 ab(V(.4, 2.5, -3.3), V(0, 4, 0), 36) saca("pera") que = 4 ab(V(-.5, 3.45, -3.4), V(0, 3.3, 0), 34) saca("guantes") ab(V(-8, 9, -11), V(1, 3.5, 8), 70) saca("todo")
warn("PO fin")
