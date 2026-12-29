-- lune run o12/arma.luau <salida.rbxl> : Orbita_11 + tienda de personajes, un toque un golpe e interfaz nueva
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local pr=require("@lune/process")
local sal=pr.args[1]; local g=rb.deserializePlace(fs.readFile("/home/user/bloxhaven_heroes/BloxhavenHeroes_Orbita_11.rbxl"))
local function busca(ruta) local o=g; for p in (ruta.."__"):gmatch("(.-)__") do local h= o==g and g:GetService(p) or o:FindFirstChild(p); if not h then return nil end; o=h end; return o end
local n,m=0,0
for _,f in fs.readDir("o12/juego") do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""); local o=busca(r); assert(o,"no está "..r); o.Source=fs.readFile("o12/juego/"..f); n+=1 end end
for _,f in fs.readDir("o12/nuevo") do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""); assert(not busca(r),"ya estaba "..r); local pa,no=r:match("^(.*)__(.-)$"); local o=rb.Instance.new("ModuleScript"); o.Name=no; o.Source=fs.readFile("o12/nuevo/"..f); o.Parent=if pa=="ServerScriptService" then g:GetService(pa) else busca(pa); m+=1 end end
local v=busca("ReplicatedStorage__Movimiento__JuegoRuleta"); if v then v:Destroy() end -- la ruleta de entrada ya no se usa
fs.writeFile(sal,rb.serializePlace(g)); print("cambiados",n,"nuevos",m,sal)
