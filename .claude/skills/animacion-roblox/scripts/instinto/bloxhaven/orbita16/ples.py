# python3 o16/ples.py salida.luau escena t1,t2,... [mirones x,y,z,...]
import sys
sal,esc,ts=sys.argv[1:4]; mir=sys.argv[4] if len(sys.argv)>4 else ''
h=f'''local ESC = "{esc}" local TS = {{ {ts} }} local MIR = {{ {mir} }}
'''+r'''local V, CF, P, A = Vector3.new, CFrame.new, Color3.fromRGB, CFrame.Angles; local foto = 0
pcall(function() game.StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.All, false) end)
local cam = workspace.CurrentCamera; local MO = game.ReplicatedStorage:WaitForChild("Movimiento"); local I = MO:WaitForChild("Ippo")
local F, C, E = require(I.Fx), require(I.Cuerpos), require(I.Escenas) local S = E.S
local gui = Instance.new("ScreenGui") gui.IgnoreGuiInset = true gui.Parent = game.Players.LocalPlayer:WaitForChild("PlayerGui") F.iniciar(gui)
local Li = game:GetService("Lighting") local cc = Instance.new("ColorCorrectionEffect") cc.Parent = Li
S.ciudad = true S.raiz = CF() S.canon = {} S.cielo = {} S.noche = 1 S.cam = { ViewportSize = cam.ViewportSize, CFrame = cam.CFrame, FieldOfView = 70 } S.cc = { TintColor = P(255, 255, 255), Contrast = 0, Saturation = 0, Brightness = 0 }
S.bloom = Li:FindFirstChildOfClass("BloomEffect") S.luces = {}
for i = 1, 3 do local p = Instance.new("Part") p.Anchored = true p.Transparency = 1 p.Size = V(.2, .2, .2) p.Parent = F.raiz local l = Instance.new("PointLight") l.Parent = p S.luces[i] = { p, l } end
S.crater = F.mallas:WaitForChild("crater"):Clone() S.crater.Parent = F.raiz
C.abre() S.base = CF(0, .08, 0) S.raiz = S.base
local yo = workspace:WaitForChild("Yo") S.act.P = C.doble(yo, workspace, "Heroe") if ESC == "ulti" then S.act.E = C.doble(yo, workspace, "Rival") S.act.E.p[1].Color = P(120, 60, 60) end S.fant = {}
yo.Parent = nil
local T, quieto, roto = TS[1] or MIR[1][1], true, {}
local AM, OA, BR = Li.Ambient, Li.OutdoorAmbient, Li.Brightness
local miro
game:GetService("RunService"):BindToRenderStep("zz", 5000, function(dt)
	S.cam.ViewportSize = cam.ViewportSize cam.CameraType = Enum.CameraType.Scriptable
	local ok, e if miro then S.miron = true S.ajusta = function() return miro, 70 end ok, e = pcall(E.mirones, ESC, T) else ok, e = pcall(E[ESC], T) end
	if not ok and not roto[e] then roto[e] = true warn("PO ERR " .. string.format("%.2f ", T) .. tostring(e)) end
	cam.CFrame = S.cam.CFrame cam.FieldOfView = S.cam.FieldOfView cc.TintColor = S.cc.TintColor cc.Contrast = S.cc.Contrast cc.Saturation = S.cc.Saturation cc.Brightness = S.cc.Brightness
	local n = S.noche or 1 local k = math.clamp(1 - .28 * n, .3, 1) Li.Ambient = AM:Lerp(P(90, 88, 124), math.min(1, n * .5)) Li.OutdoorAmbient = OA:Lerp(P(84, 84, 120), math.min(1, n * .5)) Li.Brightness = BR * k Li.ClockTime = if n > 1 then 0 else 15
end)
task.wait(1)
local function una(t, nom) foto += 1 local t0 = os.clock() for i = 12, 0, -1 do T = math.max(0, t - i * .03) task.wait() end warn("UI FOTO " .. foto .. " " .. nom) task.wait(3) end
for _, t in TS do una(t, "t " .. t) end
for _, m in MIR do miro = CFrame.lookAt(V(m[2], m[3], m[4]), V(0, 4, -2)) una(m[1], "miron " .. m[1]) end
warn("PO fin")
'''
open(sal,'w').write(h)
