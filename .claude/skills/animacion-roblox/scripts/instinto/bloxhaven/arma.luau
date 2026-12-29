-- lune run o11/arma.luau <salida.rbxl> : Orbita_10 + el poder INSTINTO
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local pr=require("@lune/process"); local sd=require("@lune/serde")
local sal=pr.args[1]; local g=rb.deserializePlace(fs.readFile("/home/user/bloxhaven_heroes/BloxhavenHeroes_Orbita_10.rbxl"))
local V,CF,P=rb.Vector3.new,rb.CFrame.new,rb.Color3.fromRGB; local E=rb.Enum
local function busca(ruta) local o=g; for p in (ruta.."__"):gmatch("(.-)__") do local h= o==g and g:GetService(p) or o:FindFirstChild(p); if not h then return nil end; o=h end; return o end
local n=0
for _,f in fs.readDir("o11/juego") do if f:sub(-5)==".luau" then local r=f:gsub("%.luau$",""):gsub("%.client$",""):gsub("%.server$",""); local o=busca(r); assert(o,"no está "..r); o.Source=fs.readFile("o11/juego/"..f); n+=1 end end
local function nue(c,q,pa) local o=rb.Instance.new(c); for k,v in q do o[k]=v end; o.Parent=pa; return o end
local Mv=busca("ReplicatedStorage__Movimiento"); assert(not Mv:FindFirstChild("Instinto"),"ya estaba")
local I=nue("Folder",{Name="Instinto"},Mv)
local function mod(no,src) nue("ModuleScript",{Name=no,Source=src},I) end
local L="ui3/lugar/"
local function lee(f) return fs.readFile(L..f..".luau") end
local function cam(s,a,b,x) local i,j=s:find(a,1,true); assert(i,"no encontré: "..a:sub(1,60)); local r=s:sub(1,i-1)..b..s:sub(j+1); if x then while true do local i2,j2=r:find(a,i+#b,true); if not i2 then break end; r=r:sub(1,i2-1)..b..r:sub(j2+1); i=i2 end end; return r end
local rm='(script.Parent:FindFirstChild("Mallas") or game:GetService("ReplicatedStorage"):WaitForChild("Mallas"))'
mod("Aura",lee("Aura")) mod("Cuerpos",lee("Cuerpos")) mod("Ids",lee("Ids")) mod("Escenas",lee("Escenas")) mod("Golpes",lee("Golpes")) mod("Impacto",lee("Impacto"))
mod("Fx",cam(cam(lee("Fx"),'game:GetService("ReplicatedStorage"):WaitForChild("Mallas")',rm),"	M.raiz = raiz\n","	M.raiz = raiz M.mallas = mallas\n"))
mod("Gente",cam(lee("Gente"),'game:GetService("ReplicatedStorage"):WaitForChild("Mallas")',rm))
local da=lee("Datos"); mod("Datos",da); local N=tonumber(da:match("partes=(%d+)")); for i=1,N do mod("Datos"..i,lee("Datos"..i)) end
mod("Motor",fs.readFile("o11/nuevo/Motor.luau")) mod("Pelea",fs.readFile("o11/nuevo/Pelea.luau"))
-- las mallas de los efectos y de la gente dibujada
local ids=sd.decode("json",fs.readFile("ui3/ids.json")) local T=sd.decode("json",fs.readFile("ui3/tam.json"))
local function tex(k) return "rbxassetid://"..ids[k][1] end
local function malla(nom,q,pa) local t=T[nom] local o=nue("MeshPart",{Name=nom,Anchored=true,CanCollide=false,CanTouch=false,CanQuery=false,CastShadow=false,Material=E.Material.SmoothPlastic,Color=P(255,255,255)},pa) o.MeshId="rbxassetid://"..ids["m_"..nom][1] o.InitialSize=V(t[1],t[2],t[3]) o.Size=V(t[1],t[2],t[3]) for k,v in q do o[k]=v end return o end
local function cen(q) local t=T[q] return V(t[4],t[5],t[6]) end
local M=nue("Folder",{Name="Mallas"},I)
for _,q in {"aguja","onda"} do malla(q,{},M) end for _,q in {"roca1","roca2","roca3"} do malla(q,{TextureID=tex("laja")},M) malla(q,{},M).Name=q.."n" end
for q in T do if q:match("^hd_") or q:match("^luz_") or q:match("^pelo") or q:match("^tela") or q=="hombrera" then malla(q,{},M):SetAttribute("centro",cen(q)) end end
malla("crater",{TextureID=tex("laja"),CastShadow=true},M):SetAttribute("centro",cen("crater"))
-- los golpes del tridente: el mismo motor de capas con sus dibujos y sus colores
do
	local Go=nue("Folder",{Name="Golpe"},busca("ReplicatedStorage__Movimiento__PoderOculto"))
	local J=sd.decode("json",fs.readFile("o11/dibb/ids.json")) local t="-- dibujos de los golpes del tridente (los pintó JXStudios)\nreturn {\n\tcintal = "..ids.cintal[1]..",\n" local K={} for k in J do K[#K+1]=k end table.sort(K) for _,k in K do t..="\t"..k.." = "..J[k][1]..",\n" end
	nue("ModuleScript",{Name="Ids",Source=t.."}\n"},Go)
	nue("ModuleScript",{Name="Fx",Source=cam(cam(lee("Fx"),'game:GetService("ReplicatedStorage"):WaitForChild("Mallas")',rm),'raiz.Name = "Efectos"','raiz.Name = "EfectosTridente"')},Go)
	nue("ModuleScript",{Name="Impacto",Source=cam(cam(lee("Impacto"),'{ "i_" ..','{ "b_" ..'),"P(255, 255, 255), P(222, 240, 255), P(150, 206, 255), P(80, 136, 255), P(126, 96, 246), P(10, 11, 32)","P(255, 252, 244), P(255, 228, 190), P(255, 160, 92), P(255, 62, 44), P(196, 20, 52), P(20, 4, 14)")},Go)
	local R=nue("Folder",{Name="Mallas"},Go) for _,q in {"roca1","roca2","roca3"} do malla(q,{TextureID=tex("laja")},R) end
end
fs.writeFile(sal,rb.serializePlace(g)); print("cambiados",n,"módulos",#I:GetChildren(),"mallas",#M:GetChildren(),sal)
