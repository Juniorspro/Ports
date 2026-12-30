-- lune run o16/arma.luau <salida.rbxl> : Orbita_15 + capas, sin Gojo
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local pr=require("@lune/process")
local sal=pr.args[1]; local g=rb.deserializePlace(fs.readFile("/home/user/bloxhaven_heroes/BloxhavenHeroes_Orbita_15.rbxl"))
local function busca(ruta) local o=g; for p in (ruta.."__"):gmatch("(.-)__") do local h= o==g and g:GetService(p) or o:FindFirstChild(p); if not h then return nil end; o=h end; return o end
local n,m,igual=0,0,0
for _,dir in string.split(pr.args[2] or "o16/juego/,o16/nuevo/",",") do for _,f in fs.readDir(dir) do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""); local o=busca(r); local s=fs.readFile(dir..f)
	if o then if o.Source==s then igual+=1 else o.Source=s; n+=1 end else local pa,no=r:match("^(.*)__(.-)$"); o=rb.Instance.new("ModuleScript"); o.Name=no; o.Source=s; local P=busca(pa) if not P then local a,b=pa:match("^(.*)__(.-)$") P=rb.Instance.new("Folder") P.Name=b P.Parent=assert(busca(a),a) end o.Parent=P; m+=1; print("nuevo",r) end end end end
do local G=g:GetService("ReplicatedStorage"):FindFirstChild("Movimiento"):FindFirstChild("Gojo") if G then G:Destroy() print("Gojo: afuera") end end -- pedido del dueño
fs.writeFile(sal,rb.serializePlace(g)); print("cambiados",n,"nuevos",m,"iguales",igual,sal)
