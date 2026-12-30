-- escribe fx_usa.txt (mallas de efectos que se ven) e img_usa.txt (láminas que el juego pide)
local fs=require("@lune/fs") local luau=require("@lune/luau")
local V={rajas=1,erizo=1,estrella=1,destello=1,nova=1,charco=1,esquirla=1,luz=1,pua=1,tinta=1}
local D=luau.load(luau.compile(fs.readFile("o17/todo/ReplicatedStorage__Movimiento__FxD.luau")),{})()
local L={} for w in string.gmatch(D.cab,"%S+") do L[#L+1]=w end local o={}
for i=1,#D.id do local e=tonumber(string.match(L[i],"^(%d+)")) if V[D.n[e][1]] then o[#o+1]=string.format("%.0f",D.id[i]) end end
fs.writeFile("o17/fx_usa.txt",table.concat(o,"\n")) print("fx",#o)
local T=luau.load(luau.compile(fs.readFile("o17/todo/ReplicatedFirst__RecImg.luau")),{})() local ya,q={},{}
local SI={["an0"]=1,["an:fuego"]=1,["an:blanco"]=1,["an:normal"]=1,["au:normal"]=1}
for _,x in (fs.isFile("o17/mas_img.txt") and string.split(fs.readFile("o17/mas_img.txt"),"\n") or {}) do SI[x]=1 end
for k,l in T do local p=string.sub(k,1,3) if SI[k] or p~="an:" and p~="au:" and p~="te:" then for _,x in l do if type(x)=="number" and not ya[x] then ya[x]=1 q[#q+1]=string.format("%.0f",x) end end end end
fs.writeFile("o17/img_usa.txt",table.concat(q,"\n")) print("img",#q)
