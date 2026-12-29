-- desde S: lune run ui3/arma.luau salida.rbxl
local fs,rb,pr,sd=require("@lune/fs"),require("@lune/roblox"),require("@lune/process"),require("@lune/serde")
local I=rb.Instance local V,CF,P=rb.Vector3.new,rb.CFrame.new,rb.Color3.fromRGB local E=rb.Enum
local g=I.new("DataModel") local ids=sd.decode("json",fs.readFile("ui3/ids.json")) local T=sd.decode("json",fs.readFile("ui3/tam.json"))
local function n(c,q,pa) local o=I.new(c) for k,v in q do local ok,e=pcall(function() o[k]=v end) if not ok then print("prop",c,k,e) end end o.Parent=pa return o end
local function malla(nom,q,pa) local t=T[nom] local o=n("MeshPart",{Name=nom,Anchored=true,CanCollide=false,CanTouch=false,CanQuery=false,CastShadow=false,Material=E.Material.SmoothPlastic,Color=P(255,255,255)},pa)
  o.MeshId="rbxassetid://"..ids["m_"..nom][1] o.InitialSize=V(t[1],t[2],t[3]) o.Size=V(t[1],t[2],t[3]) for k,v in q do o[k]=v end return o end
local W=g:GetService("Workspace") W.StreamingEnabled=false W.FallenPartsDestroyHeight=-6000 pcall(function() W.SignalBehavior=E.SignalBehavior.Deferred end)
local L=g:GetService("Lighting") for k,v in {Ambient=P(96,82,122),OutdoorAmbient=P(118,98,146),Brightness=2.2,ClockTime=9.1,GeographicLatitude=38,GlobalShadows=true,EnvironmentDiffuseScale=.35,EnvironmentSpecularScale=.2,ExposureCompensation=0,Technology=E.Technology.ShadowMap,FogColor=P(58,38,72),FogStart=60,FogEnd=620} do pcall(function() L[k]=v end) end
local tex=function(k) return "rbxassetid://"..ids[k][1] end
local C=n("Folder",{Name="Canon"},W)
local function cen(nom) local t=T[nom] return V(t[4],t[5],t[6]) end
for _,k in {"suelo1","suelo2","suelo3"} do malla(k,{TextureID=tex("laja"),CFrame=CF(cen(k)),CastShadow=k~="suelo3"},C) end
malla("muro1",{TextureID=tex("muralla"),CFrame=CF(cen("muro1"))},C) malla("muro2",{TextureID=tex("muralla"),CFrame=CF(cen("muro2"))},C)
n("Part",{Name="fondo",Size=V(260,1,260),CFrame=CF(0,-2.4,0),Anchored=true,CanCollide=false,CanTouch=false,CanQuery=false,Color=P(16,10,20),Material=E.Material.SmoothPlastic,CastShadow=false},C)
local A=n("Folder",{Name="agujas"},C) local function h(i,k) local x=math.sin(i*127.1+k*311.7)*43758.5453 return x-math.floor(x) end
local function grupo(i,x,z,e,g) local q="grupo"..(i%2+1) local t=T[q] malla(q,{TextureID=tex("laja"),CastShadow=true,Size=V(t[1],t[2],t[3])*e,CFrame=CF(x,-.3*e,z)*rb.CFrame.Angles(0,g,0)*CF(cen(q)*e)},A) if math.sqrt(x*x+z*z)<56 then n("Part",{Name="Tope",Size=V(7*e,12,7*e),CFrame=CF(x,5,z),Anchored=true,Transparency=1,CanQuery=false,CanTouch=false},W) end end
for i,q in {{36,-27,1.15,.4},{-35,-20,1.1,2},{-31,-37,1.2,4},{35,-38,1.25,1},{43,-10,1.3,3},{-44,-4,1.35,5},{42,14,1.1,.2},{-41,20,1.15,2.6},{27,-49,1.0,5.5},{-22,-51,.95,3.3}} do grupo(i,q[1],q[2],q[3],q[4]) end
for i=1,30 do local a=i/30*6.283+h(i,1)*.2 local r=62+26*h(i,2) if math.sin(a)<.86 and math.sin(a)>-.93 then grupo(i,r*math.cos(a),r*math.sin(a),1.3+1.9*h(i,3)^2,h(i,4)*6) end end
n("Part",{Name="Suelo",Size=V(320,4,320),CFrame=CF(0,-2,0),Anchored=true,Transparency=1,CanQuery=false},W)
for i=0,23 do local a=i/24*6.2832 n("Part",{Name="Muro",Size=V(18,60,4),CFrame=CF(math.cos(a)*56,28,math.sin(a)*56)*rb.CFrame.Angles(0,-a+math.pi/2,0),Anchored=true,Transparency=1,CanQuery=false,CanTouch=false},W) end
local cr=n("Part",{Name="crater",Size=V(17,.1,17),CFrame=CF(0,-300,0),Anchored=true,CanCollide=false,CanQuery=false,CanTouch=false,Transparency=1,CastShadow=false},C) n("Decal",{Texture=tex("grieta"),Face=E.NormalId.Top},cr)
local S=n("Folder",{Name="Cielo"},W) local R=640
for i=1,4 do local q="domo"..i local t=T[q] local p=malla(q,{TextureID=tex(q),Material=E.Material.Neon,Size=V(t[1],t[2],t[3])*R,CFrame=CF(cen(q)*R-V(0,30,0))},S) p:SetAttribute("rel",CF(cen(q)*R)) end
malla("burbuja",{Material=E.Material.Neon,Color=P(250,251,255),Size=V(560,560,560),CFrame=CF(0,-5000,0)},S)
local RS=g:GetService("ReplicatedStorage") local M=n("Folder",{Name="Mallas"},RS) for _,q in {"roca1","roca2","roca3","aguja","onda"} do malla(q,{},M) end
for q,t in T do if q:match("^hd_") or q:match("^luz_") or q:match("^pelo") or q:match("^tela") or q=="hombrera" then local o=malla(q,{},M) o:SetAttribute("centro",cen(q)) end end
for _,q in {"roca1","roca2","roca3"} do M[q]:Clone().Parent=M M[q].Name=q.."n" M[q].TextureID=tex("laja") end malla("crater",{TextureID=tex("laja"),CastShadow=true},M):SetAttribute("centro",cen("crater"))
local lee=function(f) return fs.readFile("ui3/lugar/"..f) end
local SS=g:GetService("ServerScriptService") local sv=n("Script",{Name="Servidor",Source=lee("Servidor.server.luau")},SS) n("ModuleScript",{Name="Vestidos",Source=lee("Vestidos.luau")},sv)
local SP=g:GetService("StarterPlayer") pcall(function() SP.GameSettingsAvatar=E.GameAvatarType.R6 end) SP.CameraMaxZoomDistance=40 local sps=n("StarterPlayerScripts",{Name="StarterPlayerScripts"},SP)
local cl=n("LocalScript",{Name="Instinto",Source=lee("Cliente.client.luau")},sps) for k,v in sd.decode("json",fs.readFile("ui4/audios.json")) do if k~="AudioAuraAsgore" then cl:SetAttribute(k,tostring(v):gsub("%.0$","")) end end
for _,f in fs.readDir("ui3/lugar") do local k=f:match("^(%w+)%.luau$") if k and k~="Vestidos" and not (k=="Combos" or k=="Pose" or k=="Curva" or k=="Claves") then n("ModuleScript",{Name=k,Source=lee(f)},cl) end end
g:GetService("Players").CharacterAutoLoads=false
fs.writeFile(pr.args[1],rb.serializePlace(g)) print("ok",#fs.readFile(pr.args[1]))
