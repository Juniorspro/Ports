-- desde S: lune run ui2/arma.luau salida.rbxl
local fs,rb,pr,sd=require("@lune/fs"),require("@lune/roblox"),require("@lune/process"),require("@lune/serde")
local I=rb.Instance local V,CF,P=rb.Vector3.new,rb.CFrame.new,rb.Color3.fromRGB local E=rb.Enum
local g=I.new("DataModel") local ids=sd.decode("json",fs.readFile("ui2/ids.json")) local T=sd.decode("json",fs.readFile("ui2/tam.json"))
local function n(c,q,pa) local o=I.new(c) for k,v in q do local ok,e=pcall(function() o[k]=v end) if not ok then print("prop",c,k,e) end end o.Parent=pa return o end
local function malla(nom,q,pa) local t=T[nom] local o=n("MeshPart",{Name=nom,Anchored=true,CanCollide=false,CanTouch=false,CanQuery=false,CastShadow=false,Material=E.Material.SmoothPlastic,Color=P(255,255,255)},pa)
  o.MeshId="rbxassetid://"..ids["m_"..nom][1] o.InitialSize=V(t[1],t[2],t[3]) o.Size=V(t[1],t[2],t[3]) for k,v in q do o[k]=v end return o end
local W=g:GetService("Workspace") W.StreamingEnabled=false W.FallenPartsDestroyHeight=-6000 pcall(function() W.SignalBehavior=E.SignalBehavior.Deferred end)
local L=g:GetService("Lighting") for k,v in {Ambient=P(96,82,122),OutdoorAmbient=P(118,98,146),Brightness=1.6,ClockTime=14.2,GeographicLatitude=32,GlobalShadows=true,EnvironmentDiffuseScale=.35,EnvironmentSpecularScale=.2,ExposureCompensation=0,Technology=E.Technology.ShadowMap,FogColor=P(58,38,72),FogStart=60,FogEnd=620} do pcall(function() L[k]=v end) end
local tex=function(k) return "rbxassetid://"..ids[k][1] end
local C=n("Folder",{Name="Canon"},W)
local function cen(nom) local t=T[nom] return V(t[4],t[5],t[6]) end
malla("piso",{TextureID=tex("roca"),CFrame=CF(cen("piso"))},C) malla("pared1",{TextureID=tex("pared"),CFrame=CF(cen("pared1"))},C) malla("pared2",{TextureID=tex("pared"),CFrame=CF(cen("pared2")),Color=P(190,178,205)},C)
local A=n("Folder",{Name="agujas"},C) local rz=Random and nil local function h(i,k) local x=math.sin(i*127.1+k*311.7)*43758.5453 return x-math.floor(x) end
for i=1,26 do local a=i/26*6.283+h(i,1)*.2 local r=58+34*h(i,2) local e=(i%3==0) if not(math.abs(math.sin(a)-1)<.05) then
  local s=if e then 7+9*h(i,3) else 3+5*h(i,3) malla(if e then "aguja" else "roca"..(i%3+1),{TextureID=tex(if e then "pared" else "roca"),Size=if e then V(s*1.1,s*3.4,s*1.1) else V(s*2,s*1.6,s*1.8),CFrame=CF(r*math.cos(a),if e then s*1.2 else s*.3,r*math.sin(a))*rb.CFrame.Angles((h(i,5)-.5)*.35,h(i,4)*6,(h(i,6)-.5)*.35)},A) end end
n("Part",{Name="Suelo",Size=V(320,4,320),CFrame=CF(0,-2,0),Anchored=true,Transparency=1,CanQuery=false},W)
for i=0,23 do local a=i/24*6.2832 n("Part",{Name="Muro",Size=V(18,60,4),CFrame=CF(math.cos(a)*56,28,math.sin(a)*56)*rb.CFrame.Angles(0,-a+math.pi/2,0),Anchored=true,Transparency=1,CanQuery=false,CanTouch=false},W) end
local cr=n("Part",{Name="crater",Size=V(17,.1,17),CFrame=CF(0,-300,0),Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,Transparency=1,CastShadow=false},C) n("Decal",{Texture=tex("grieta"),Face=E.NormalId.Top},cr)
local S=n("Folder",{Name="Cielo"},W) local R=640
for i=1,4 do local q="domo"..i local t=T[q] local p=malla(q,{TextureID=tex(q),Material=E.Material.Neon,Size=V(t[1],t[2],t[3])*R,CFrame=CF(cen(q)*R-V(0,30,0))},S) p:SetAttribute("rel",CF(cen(q)*R)) end
malla("burbuja",{Material=E.Material.Neon,Color=P(250,251,255),Size=V(560,560,560),CFrame=CF(0,-5000,0)},S)
local RS=g:GetService("ReplicatedStorage") local M=n("Folder",{Name="Mallas"},RS) for _,q in {"roca1","roca2","roca3","aguja","onda"} do malla(q,{},M) end
local lee=function(f) return fs.readFile("ui2/lugar/"..f) end
local SS=g:GetService("ServerScriptService") local sv=n("Script",{Name="Servidor",Source=lee("Servidor.server.luau")},SS) n("ModuleScript",{Name="Vestidos",Source=lee("Vestidos.luau")},sv)
local SP=g:GetService("StarterPlayer") pcall(function() SP.GameSettingsAvatar=E.GameAvatarType.R6 end) SP.CameraMaxZoomDistance=40 local sps=n("StarterPlayerScripts",{Name="StarterPlayerScripts"},SP)
local cl=n("LocalScript",{Name="Instinto",Source=lee("Cliente.client.luau")},sps) cl:SetAttribute("AudioDespertar","") cl:SetAttribute("AudioUlti","")
for _,f in fs.readDir("ui2/lugar") do local k=f:match("^(%w+)%.luau$") if k and k~="Vestidos" then n("ModuleScript",{Name=k,Source=lee(f)},cl) end end
g:GetService("Players").CharacterAutoLoads=false
fs.writeFile(pr.args[1],rb.serializePlace(g)) print("ok",#fs.readFile(pr.args[1]))
