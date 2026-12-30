-- lune run o15/lab.luau <guion.luau> <salida.rbxl> : lugar vacío con piso, paredes, muñeco, las mallas y los módulos de efectos
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local pr=require("@lune/process"); local N=rb.Instance.new; local V,CF,C=rb.Vector3.new,rb.CFrame.new,rb.Color3.fromRGB
local g=rb.deserializePlace(fs.readFile("o13/o.rbxl")); local d=N("DataModel")
local RS=d:GetService("ReplicatedStorage"); local mo=N("Folder"); mo.Name="Movimiento"; mo.Parent=RS; local R=g:GetService("ReplicatedStorage").Movimiento
for _,n in {"Instinto","Gojo","PoderOculto"} do local f=R:FindFirstChild(n); if f then for _,o in f:GetDescendants() do if o:IsA("LuaSourceContainer") and o.Name:find("Datos") then o.Source="return {}" end end f.Parent=mo end end
do local I=N("Folder"); I.Name="Ippo"; I.Parent=mo; for _,f in fs.readDir("o16/nuevo") do if f:sub(1,37)=="ReplicatedStorage__Movimiento__Ippo__" then local o=N("ModuleScript"); o.Name=f:gsub("%.luau$",""):sub(38); o.Source=fs.readFile("o16/nuevo/"..f); o.Parent=I end end end
for _,f in fs.readDir("o16/mod") do local n=f:gsub("%.luau$",""); local pa=mo; local a,b=n:match("^(.-)__(.+)$"); if a then pa=mo:FindFirstChild(a); n=b end; local o=pa:FindFirstChild(n) or N("ModuleScript"); o.Name=n; o.Source=fs.readFile("o16/mod/"..f); o.Parent=pa end
local W=d:GetService("Workspace"); local function p(nm,cf,s,c,m) local q=N("Part"); q.Name=nm; q.Anchored=true; q.Size=s; q.CFrame=cf; q.Color=c; q.Material=rb.Enum.Material[m]; q.TopSurface=rb.Enum.SurfaceType.Smooth; q.BottomSurface=rb.Enum.SurfaceType.Smooth; q.Parent=W; return q end
p("Piso",CF(0,-.5,0),V(400,1,400),C(86,120,62),"Grass"); p("Calle",CF(0,-.42,0),V(44,1,400),C(92,92,96),"Asphalt"); p("Muro",CF(-30,8,-26),V(26,16,3),C(150,92,70),"Brick"); p("Muro2",CF(26,14,-40),V(24,28,20),C(168,160,146),"Concrete"); p("Caja",CF(9,1.5,-7),V(3,3,3),C(140,110,70),"Wood")
local function cuerpo(nm,x) local m=N("Model"); m.Name=nm; local function q(n,cx,cy,s,c) local o=p(n,CF(x+cx,cy,0),s,c,"SmoothPlastic"); o.Parent=m end; q("Torso",0,3,V(2,2,1),C(60,60,74)); q("Head",0,4.6,V(1.2,1.2,1.2),C(240,200,170)); q("Left Arm",-1.5,3,V(1,2,1),C(60,60,74)); q("Right Arm",1.5,3,V(1,2,1),C(60,60,74)); q("Left Leg",-.5,1,V(1,2,1),C(34,34,46)); q("Right Leg",.5,1,V(1,2,1),C(34,34,46)); m.Parent=W end; cuerpo("Yo",0)
local L=d:GetService("Lighting"); L.ClockTime=15; L.Brightness=2.4; L.Ambient=C(110,112,124); L.OutdoorAmbient=C(120,122,134)
local b=N("BloomEffect"); b.Intensity=.6; b.Size=26; b.Threshold=1.2; b.Parent=L
local s=N("LocalScript"); s.Name="Lab"; s.Source=fs.readFile(pr.args[1]); local sp=N("StarterPlayerScripts"); local SP=d:GetService("StarterPlayer"); sp=SP:FindFirstChildOfClass("StarterPlayerScripts") or sp; sp.Parent=SP; s.Parent=sp
local pl=d:GetService("Players"); pcall(function() pl.CharacterAutoLoads=false end)
fs.writeFile(pr.args[2],rb.serializePlace(d))
