-- que el archivo no lleve claves ni datos personales, y cuántos scripts/recursos trae
local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local g=rb.deserializePlace(fs.readFile("o11/o.rbxl"))
local n,m=0,0 for _,o in g:GetDescendants() do if (o.ClassName=="Script" or o.ClassName=="LocalScript" or o.ClassName=="ModuleScript") then n+=1 local s=o.Source:lower() for _,k in {"x-api-key","@gmail","@rezona","apis.roblox.com","getfenv","loadstring"} do if s:find(k,1,true) then m+=1 print(o.Name,k) end end end end print("scripts",n,"sospechosos",m)
