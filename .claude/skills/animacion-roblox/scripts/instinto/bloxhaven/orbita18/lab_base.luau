local V, CF, P = Vector3.new, CFrame.new, Color3.fromRGB; local foto = 0
pcall(function() game.StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
local sin, cos, floor, clamp, abs, pi, max, min, rad = math.sin, math.cos, math.floor, math.clamp, math.abs, math.pi, math.max, math.min, math.rad
local cam = workspace.CurrentCamera; local C = CF(V(0, 6, 20), V(0, 4, -4)); local FOV = 70
local MO = game.ReplicatedStorage:WaitForChild("Movimiento"); local QUIEN = "Gojo"
local F = require(MO:WaitForChild(QUIEN):WaitForChild("Fx")); local gui = Instance.new("ScreenGui"); gui.IgnoreGuiInset = true; gui.Parent = game.Players.LocalPlayer:WaitForChild("PlayerGui"); F.iniciar(gui)
local yo = workspace:WaitForChild("Yo"); local cuerpo = {} for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do cuerpo[i] = yo:WaitForChild(n).CFrame end
local pinta = function() end; local reloj = 0; local quieto = false; local roto
game:GetService("RunService"):BindToRenderStep("zz", 5000, function(dt) cam.CameraType = Enum.CameraType.Scriptable; cam.CFrame = C; cam.FieldOfView = FOV; if not quieto then reloj += min(dt, 1 / 30) end; F.ini(); local ok, e = pcall(pinta, reloj, C); if not ok and roto ~= e then roto = e; warn("PO ERR " .. tostring(e)) end; F.fin() end)
local function saca(q) foto += 1; quieto = true; warn("UI FOTO " .. foto .. " " .. q); task.wait(2.3); quieto = false end
local function mira(a, b, f) C = CFrame.lookAt(a, b); FOV = f or 70; task.wait(.35) end
local AU = require(MO:WaitForChild("Auras"))
task.wait(1.2); local q = { cf = cuerpo, o = { p = {} } }; for i, n in { "Torso", "Head", "Left Arm", "Right Arm", "Left Leg", "Right Leg" } do q.o.p[i] = yo[n] end
local function K(...) local z = {} for i, c in { ... } do z[i] = NumberSequence and c end return z end
local function deg(a, b, c) return ColorSequence.new({ ColorSequenceKeypoint.new(0, a), ColorSequenceKeypoint.new(.5, b), ColorSequenceKeypoint.new(1, c) }) end
local Z = {
	asgore = { H = 9.5, n = 7, m = 6, r = 1.75, w = .50, w2 = .55, ab = .12, art = "rey", art2 = "filo", tin = { P(255, 255, 255), P(255, 200, 190) }, nt = 7, rt = 2.6, ot = .8, ct = { deg(P(255, 90, 40), P(230, 20, 30), P(80, 0, 20)) } },
	goku = { H = 9.5, n = 7, m = 6, r = 1.6, w = .92, w2 = .95, ab = .08, fps = 15, art = "azul", tin = { P(205, 215, 255), P(255, 255, 255) }, nt = 8, rt = 2.4, ot = .8, ct = { deg(P(150, 190, 255), P(215, 230, 255), P(120, 150, 255)) } },
	gojo = { H = 9.5, n = 7, m = 6, r = 1.7, w = .92, w2 = .95, ab = .12, fps = 15, art = "azul", tin = { P(255, 120, 255), P(200, 130, 255) }, nt = 8, rt = 2.5, ot = .8, ct = { deg(P(150, 90, 255), P(120, 70, 255), P(60, 30, 200)) } },
	ippo = { H = 9.0, n = 7, m = 6, r = 1.7, w = .56, w2 = .60, ab = .14, fps = 9, art = "c", cel = { P(196, 34, 20), P(255, 150, 40), P(255, 240, 190) }, tin = { P(255, 255, 255) }, nt = 8, rt = 2.5, ot = .8, ct = { deg(P(255, 190, 80), P(255, 140, 40), P(210, 40, 20)) } },
}
local function cuenta() local s, b, d, e = 0, 0, 0, 0 for _, x in workspace:GetDescendants() do if x:IsA("SurfaceGui") or x:IsA("BillboardGui") then if x.Enabled then for _, i in x:GetChildren() do if i:IsA("ImageLabel") and i.Visible then s += 1 end end end elseif x:IsA("Beam") then if x.Enabled then b += 1 end elseif x:IsA("ParticleEmitter") then if x.Enabled then e += 1 end elseif x:IsA("Decal") then if x.Parent.Position.Y > -100 then d += 1 end end end return "dibujos " .. s .. " cintas " .. b .. " pisos " .. d .. " emisores " .. e end
local function tira(nom, f) pinta = f mira(V(1.5, 6, 15), V(0, 5.4, 0)); task.wait(.6); saca(nom .. " f " .. cuenta()) mira(V(2, 12.5, 7.5), V(0, 2, 0)); task.wait(.5); saca(nom .. " a") end
--CUERPO
warn("PO fin")
