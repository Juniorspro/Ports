-- lune run o13/arma.luau <salida.rbxl> : Orbita_12 + Gojo, probabilidades nuevas y el arrastre arreglado
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local pr=require("@lune/process")
local sal=pr.args[1]; local g=rb.deserializePlace(fs.readFile("/home/user/bloxhaven_heroes/BloxhavenHeroes_Orbita_12.rbxl"))
local function busca(ruta) local o=g; for p in (ruta.."__"):gmatch("(.-)__") do local h= o==g and g:GetService(p) or o:FindFirstChild(p); if not h then return nil end; o=h end; return o end
local n,m=0,0
local fo=rb.Instance.new("Folder"); fo.Name="Gojo"; fo.Parent=busca("ReplicatedStorage__Movimiento")
for _,f in fs.readDir("o13/juego") do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""); local o=busca(r); assert(o,"no está "..r); o.Source=fs.readFile("o13/juego/"..f); n+=1 end end
for _,f in fs.readDir("o13/nuevo") do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""); assert(not busca(r),"ya estaba "..r); local pa,no=r:match("^(.*)__(.-)$"); local o=rb.Instance.new("ModuleScript"); o.Name=no; o.Source=fs.readFile("o13/nuevo/"..f); o.Parent=busca(pa); m+=1 end end
fs.writeFile(sal,rb.serializePlace(g)); print("cambiados",n,"nuevos",m,sal)
