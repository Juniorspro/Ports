-- ÍCONOS: una sola imagen con todos los dibujos (blanco con transparencia); cada botón muestra su pedacito y le pone el color
local M = {}; local V2 = Vector2.new; local ORD = { --ORD-- }; local I = {}; for i, k in ORD do I[k] = i - 1 end; local W, H = 1024, 640; local hoja; local esp = {}
local function pinta(o, k) local i = I[k]; if not i then return end; o.ImageRectOffset = V2(i % 8 * 128, i // 8 * 128); o.ImageRectSize = V2(128, 128); if hoja then o.ImageContent = hoja else esp[o] = true end end
function M.hay(k) return I[k] ~= nil end
M.pinta = pinta
function M.nuevo(k, padre, tam, col, z) local o = Instance.new("ImageLabel"); o.Name = "Icono"; o.AnchorPoint = V2(.5, .5); o.Position = UDim2.fromScale(.5, .5); o.Size = UDim2.fromScale(tam or .62, tam or .62); o.BackgroundTransparency = 1; o.ImageColor3 = col or Color3.new(1, 1, 1); o.ZIndex = z or 2; pinta(o, k); o.Parent = padre; return o end
function M.armar()
	local mo = script.Parent:FindFirstChild("IconosImg"); if not mo or hoja then return end; local m = require(mo); local Da = require(game:GetService("ReplicatedStorage").Ciudad.Datos); local AS = game:GetService("AssetService"); local a = Da.abrir(m.d, m.n)
	local p = buffer.create(W * H * 4); for i = 0, W * H - 1 do buffer.writeu32(p, i * 4, 0xFFFFFF + buffer.readu8(a, i) * 16777216); if i % 32768 == 32767 then task.wait() end end; local e; for _ = 1, 80 do local ok, x = pcall(function() return AS:CreateEditableImage({ Size = V2(W, H) }) end); if ok and x then e = x; break end; task.wait(.1) end; if not e then warn("MOV íconos: sin memoria"); return end
	e:WritePixelsBuffer(V2(0, 0), V2(W, H), p); hoja = Da.fijar(e); for o in esp do o.ImageContent = hoja end; esp = {}
end
return M
