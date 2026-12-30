-- arma_demo.luau · junta el kit en un lugar de práctica listo para abrir.   lune run ejemplos/arma_demo.luau <Clips.luau> <ids.json> <salida.rbxl>
-- (lune: https://lune-org.github.io/docs · corré esto desde la carpeta de la skill). ids.json lo escribe scripts/nube/nube.py al subir las hojas.
local rb, fs, pr, se = require("@lune/roblox"), require("@lune/fs"), require("@lune/process"), require("@lune/serde")
local I, V, C = rb.Instance, rb.Vector3, rb.Color3
local g = I.new("DataModel")
local function parte(n, t, p, c, m) local b = I.new("Part") b.Name = n b.Size = V.new(t[1], t[2], t[3]) b.CFrame = rb.CFrame.new(p[1], p[2], p[3]) b.Color = C.fromRGB(c[1], c[2], c[3]) b.Anchored = true b.Material = rb.Enum.Material[m or "Concrete"] b.TopSurface = rb.Enum.SurfaceType.Smooth b.BottomSurface = rb.Enum.SurfaceType.Smooth b.Parent = g:GetService("Workspace") return b end
g:GetService("Players").CharacterAutoLoads = false -- la escena usa muñecos: sin esto el avatar del jugador aparece en el medio
parte("Piso", { 240, 4, 240 }, { 0, -2, 0 }, { 128, 130, 138 })
for i = -3, 3 do parte("Bloque", { 6, 5 + (i * i) % 5 * 2, 6 }, { -34, 2 + (i * i) % 5, i * 13 - 2 }, { 108, 112, 126 }) end
local X = I.new("Folder") X.Name = "VFX" X.Parent = g:GetService("ReplicatedStorage")
local function modulo(n, s) local m = I.new("ModuleScript") m.Name = n m.Source = s m.Parent = X end
for _, f in fs.readDir("scripts/roblox") do local n = f:match("^(.+)%.luau$") if n then modulo(n, fs.readFile("scripts/roblox/" .. f)) end end
modulo("Clips", fs.readFile(pr.args[1]))
local L = {} for n, id in se.decode("json", fs.readFile(pr.args[2])) do L[#L + 1] = string.format("\t[%q] = %d,", n, tonumber(id)) end table.sort(L)
modulo("Ids", "-- los escribe nube.py: nombre de la hoja → id de la imagen\nreturn {\n" .. table.concat(L, "\n") .. "\n}\n")
local s = I.new("LocalScript") s.Name = "Demo" s.Source = fs.readFile("ejemplos/demo.client.luau") s.Parent = (function() local p = I.new("StarterPlayerScripts") p.Parent = g:GetService("StarterPlayer") return p end)()
if pr.env.EXTRA then local e = I.new("LocalScript") e.Name = "Prueba" e.Source = fs.readFile(pr.env.EXTRA) e.Parent = s.Parent end
fs.writeFile(pr.args[3], rb.serializePlace(g)) print("listo", pr.args[3], #L, "imágenes")
