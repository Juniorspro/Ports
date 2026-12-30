-- lune run hornea.luau salida.json : resuelve la guardia, la corrida y los seis combos fuera de Roblox (60 por segundo).
-- Después:  python3 scripts/actuacion/tridente.py salida.json
-- Pose.luau simula cada pieza con su resorte a 240 pasos; Claves.luau explica qué significa cada número de Golpes.luau.
local fs=require("@lune/fs") local R=require("@lune/roblox") local se=require("@lune/serde") local lu=require("@lune/luau") local pr=require("@lune/process")
local B=(debug.info(1,"s")::string):gsub('^%[string "',""):gsub('"%]$',""):match("^(.*[/\\])") or "./"
local function carga(n) return lu.load(lu.compile(fs.readFile(B..n..".luau")),{debugName=n,environment={CFrame=R.CFrame,Vector3=R.Vector3,math=math,table=table}})() end
local x={Curva=carga("Curva"),Claves=carga("Claves"),Pose=carga("Pose")}
local G=carga("Golpes")(x.Claves.tablas) local S={}
local function saca(n,g,imp) local L=x.Pose.hornear(x,g) local o={}
	for i=0,L.n,2 do local q=L[i] local r={} for w=1,6 do r[w]={{q[1][w]:GetComponents()},{q[2][w].X,q[2][w].Y,q[2][w].Z}} end o[#o+1]={r,q[4] and {q[4]:GetComponents()} or false} end
	S[n]={o,imp or {},g.ciclo or false} print(n,#o) end
saca("guardia",G.guardia) saca("correr",G.correr)
for i,c in G.combos do saca(i.."_"..string.lower(c.nombre),c.G,c.imp) end
fs.writeFile(pr.args[1] or "tridente.json",se.encode("json",S))
