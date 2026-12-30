-- saca los 26 huesos de la yegua en reposo y en cada aire (para modelar encima y para mirar que las patas lleguen)
local fs=require("@lune/fs") local luau=require("@lune/luau") local ro=require("@lune/roblox") local se=require("@lune/serde")
local src=fs.readFile("o21/caballo.luau")
local i=src:find("local F = require",1,true) local j=src:find("local V, V2, CF",1,true)
src=src:sub(1,i-1).."local F,SON,Es={},{},{}\n"..src:sub(j)
local k=src:find("local W, UP, CERO = workspace",1,true) local k2=src:find("\n",k,true)
src=src:sub(1,k-1).."local W, UP, CERO = {BulkMoveTo=function() end}, V(0,1,0), V(0,0,0) local yo"..src:sub(k2)
local fin=src:find("----------------------------------------------------------------- el jinete",1,true) src=src:sub(1,fin-1).."\nreturn {pone=pone,PI=PI}"
src=src:gsub("local yo = game[^\n]*","local yo")
local function dt(n) return ro[n] end
local E={} for _,n in {"Vector3","Vector2","CFrame","Color3"} do E[n]=dt(n) end E.Enum=setmetatable({},{__index=function() return setmetatable({},{__index=function(_,x) return x end}) end})
local f=luau.load(src,{debugName="yegua",environment=E,injectGlobals=true}) local M=f()
local function hoja(v,vy,n,q) local o={m={},p={},r={},b={},h=table.create(26,ro.CFrame.new()),w={},fase=0,v=v,aire=0,pit=0,rol=0,cola={},nz=0,t=0,id=0} for _=1,n do M.pone(o,ro.CFrame.new(0,0,0),v,vy,0,1/30,q or {}) end local R={} for i=1,26 do R[i]={o.h[i]:GetComponents()} end return R end
local S={reposo=hoja(0,nil,40),}
for i=0,7 do S["paso"..i]=hoja(4.5,nil,40+i*3) S["trote"..i]=hoja(15,nil,40+i*2) S["galope"..i]=hoja(43,nil,40+i*2) end S.sube=hoja(40,30,30) S.baja=hoja(40,-30,30)
fs.writeFile("o21/yegua_h.json",se.encode("json",S)) print("ok")
