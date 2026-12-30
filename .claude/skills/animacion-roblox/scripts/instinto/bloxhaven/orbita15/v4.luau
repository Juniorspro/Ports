local V, CF, P = Vector3.new, CFrame.new, Color3.fromRGB; local foto = 0
pcall(function() game.StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
local sin, cos, floor, clamp, abs, pi, max, min, rad = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min, math.rad
local cam = workspace.CurrentCamera; local C = CF(V(0, 6, 20), V(0, 4, -4)); local FOV = 70
local MO = game.ReplicatedStorage:WaitForChild("Movimiento"); local QUIEN = "Gojo"
local F = require(MO:WaitForChild(QUIEN):WaitForChild("Fx")); local gui = Instance.new("ScreenGui"); gui.IgnoreGuiInset = true; gui.Parent = game.Players.LocalPlayer:WaitForChild("PlayerGui"); F.iniciar(gui)
local yo = workspace:WaitForChild("Yo"); local cuerpo = {} for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do cuerpo[i] = yo:WaitForChild(n).CFrame end
local pinta = function() end; local reloj = 0; local quieto = false; local roto
game:GetService("RunService"):BindToRenderStep("zz", 5000, function(dt) cam.CameraType = Enum.CameraType.Scriptable; cam.CFrame = C; cam.FieldOfView = FOV; if not quieto then reloj += min(dt, 1 / 30) end; F.ini(); local ok, e = pcall(pinta, reloj, C); if not ok and roto ~= e then roto = e; warn("PO ERR " .. tostring(e)) end; F.fin() end)
local function saca(q) foto += 1; quieto = true; warn("UI FOTO " .. foto .. " " .. q); task.wait(1.7); quieto = false end
local function mira(a, b, f) C = CFrame.lookAt(a, b); FOV = f or 70; task.wait(.35) end
local F2 = require(MO.Instinto.Fx); F2.iniciar(gui); local AG, AI = require(MO.Gojo.Aura), require(MO.Instinto.Aura)
AG.contorno = function() end AI.contorno = function() end
task.wait(1.2); local q = { cf = cuerpo }
local function i2(f) return function(t, c) F2.ini(); f(t, c); F2.fin() end end
pinta = i2(function(t, c) AI.furia(q, c, t, { piso = 0 }) end); mira(V(0, 4.5, 14), V(0, 4.4, 0)); task.wait(.8); saca("furia"); mira(V(-9, 7, -7), V(0, 4, 0)); task.wait(.3) saca("furia atras"); mira(V(3, 4, 8), V(0, 4.2, 0)); task.wait(.3) saca("furia cerca")
pinta = function(t, c) F2.ini() F2.fin() AG.aura(q, c, t, { piso = 0 }) end; mira(V(0, 4.5, 14), V(0, 4.2, 0)); task.wait(.8); saca("gojo"); mira(V(-9, 7, -7), V(0, 4, 0)); task.wait(.3) saca("gojo atras")
pinta = function(t, c) F.orbe3(V(-4, 5, 2), 1.3, t, 1, P(50, 120, 255), 1) F.orbe3(V(4, 5, 2), 1.3, t, 1, P(255, 52, 66), -1) end mira(V(0, 5.5, 13), V(0, 4.8, 0)) task.wait(.8) saca("orbes") warn("PO fin")
