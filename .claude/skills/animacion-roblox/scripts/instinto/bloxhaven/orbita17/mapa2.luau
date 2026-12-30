-- qué mallas del mapa están puestas de verdad en el plano de hoy
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local lu=require("@lune/luau"); local g=rb.deserializePlace(fs.readFile("o16/o5.rbxl")); local Mp=g:GetService("ReplicatedStorage").Ciudad.Mapa
local AB="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; local T={}; for i=1,64 do T[AB:byte(i)]=i-1 end
local cache={}
local function mod(n) if cache[n] then return cache[n] end; local o=Mp:FindFirstChild(n); if not o then return nil end; local fake=setmetatable({},{__index=function(_,k) return k end}); local env={Color3=rb.Color3,CFrame=rb.CFrame,Vector2=rb.Vector2,Enum=rb.Enum,Vector3=rb.Vector3,math=math,table=table,ipairs=ipairs,pairs=pairs,tonumber=tonumber,tostring=tostring,string=string,buffer=buffer}
	env.script={Parent={WaitForChild=function(_,k) return k end}}; env.require=function(k) return mod(k) end; cache[n]=lu.load(o.Source,{environment=env,debugName=n})(); return cache[n] end
local function abrir(l,n) local ru8,cp=buffer.readu8,buffer.copy; local tot=0; for _,s in l do tot+=#s//4*3 end; local z=buffer.create(tot+4); local o=0
	for _,s in l do for i=1,#s,4 do local a,b,c,d=s:byte(i,i+3); local v=(T[a] or 0)*262144+(T[b] or 0)*4096+(T[c] or 0)*64+(T[d] or 0); buffer.writeu8(z,o,v//65536); buffer.writeu8(z,o+1,v//256%256); buffer.writeu8(z,o+2,v%256); o+=3 end end
	if not n then return z end; local r=buffer.create(n); local i,k=0,0
	while true do local t=ru8(z,i); i+=1; local ll=t//16; if ll==15 then repeat local q=ru8(z,i); i+=1; ll+=q until q<255 end; if ll>0 then cp(r,k,z,i,ll); i+=ll; k+=ll end; if k>=n then break end
		local d=buffer.readu16(z,i); i+=2; local ml=t%16; if ml==15 then repeat local q=ru8(z,i); i+=1; ml+=q until q<255 end; ml+=4; while ml>0 do local c=ml<d and ml or d; cp(r,k,r,k-d,c); k+=c; ml-=c; d+=c end end; return r end
local function abre(n) local d=mod(n); return abrir(d.d,d.n),d.id,d.ide end
local I=mod("Indice"); local TPL,OBJ={},{}
for i,t in I.manzanas do TPL[i]={n=t.n,inst={}}; for _,x in t.i do table.insert(TPL[i].inst,x) end end
for i,t in I.objetos do OBJ[i]={n=t.n,m="O_"..(t.de or t.n)}; OBJ[t.n]=OBJ[i] end
do local b=abre("Puestos"); local o=2; for _=1,buffer.readu16(b,0) do local L,n=TPL[buffer.readu16(b,o)].inst,buffer.readu16(b,o+2); o+=4; for _=1,n do L[#L+1]={n=buffer.readu16(b,o)}; o+=10 end end end
local pb=abre("Plano"); local n=buffer.readu16(pb,0); local usa,uo,cu={},{},{}
for i=0,n-1 do local t=TPL[buffer.readu8(pb,4+i*4)]; usa[t.n]=(usa[t.n] or 0)+1; for _,it in t.inst do local ob=OBJ[it.n]; uo[ob.n]=(uo[ob.n] or 0)+1 end end
local ids={}; local function suma(m,que) local d=mod(m); if not d then return 0 end; local k=0; for _,l in {d.id or {},d.ide or {}} do for _,v in l do if type(v)=="number" and v>1e8 then if not ids[tostring(v)] then k+=1 end; ids[tostring(v)]=ids[tostring(v)] or que end end end; return k end
local nt,no=0,0; local kt,ko=0,0; local mods={}
for k in usa do nt+=1; kt+=suma("M_"..k,"manzana") end
for k in uo do no+=1; ko+=suma(OBJ[k].m,"objeto"); mods[OBJ[k].m]=true end
print("cuadras",n,"plantillas usadas",nt,"de",#I.manzanas,"mallas",kt); print("objetos usados",no,"de",#I.objetos,"mallas",ko)
for _,m in {"Lejos","LejosN","Fondo","Horizonte"} do print(m,suma(m,m)) end
local au=mod("Autos"); local ka=0; local na=0; local lista={}; for k in au do na+=1; if OBJ[k] then ka+=suma(OBJ[k].m,"auto") end end; print("autos",na,"mallas nuevas",ka)
-- objetos que algún guion pide por su nombre aunque no estén en el plano
local TX={} for _,f in fs.readDir("o17/todo") do if f:find("%.luau$") and not f:find("Mapa__") and not f:find("Apretado") and not f:find("Datos") and not f:find("JuegoCarga") then TX[f]=fs.readFile("o17/todo/"..f) end end
local nom={} for i,t in I.objetos do local m=OBJ[i].m; if not uo[t.n] and not mods[m] then for f,x in TX do if x:find('"'..t.n..'"',1,true) then if t.n:sub(1,2)~="i_" and t.n~="u_dr_barco" and t.n~="u_dr_foco" and t.n~="u_mar_reclamo" then nom[t.n]=f:gsub("^.*__",""):gsub("%.luau","") end; break end end; if t.n:sub(1,5)=="u_la_" or t.n:sub(1,2)=="x_" then nom[t.n]="prefijo" end end end
local pr_={} for k,f in nom do local a=suma(OBJ[k].m,"nombre"); mods[OBJ[k].m]=true; pr_[#pr_+1]=k.."("..f.." "..a..")" end table.sort(pr_) print("pedidos por nombre",#pr_,table.concat(pr_," "):sub(1,2600))
local esp={} for _,m in Mp:GetChildren() do local ok,d=pcall(mod,m.Name); if ok and type(d)=="table" and d.ide then for _,v in d.ide do esp[tostring(v)]=true end end end
local ne=0 for k in ids do if esp[k] then ne+=1 end end print("de reflejo",ne)
local out={}; for k,v in ids do out[#out+1]=k.."\t"..v.."\t"..(esp[k] and "reflejo" or "") end; fs.writeFile("o17/mapa_usa.tsv",table.concat(out,"\n")); print("total mapa",#out)
