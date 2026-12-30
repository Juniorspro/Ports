local rb=require("@lune/roblox"); local fs=require("@lune/fs"); local g=rb.deserializePlace(fs.readFile("/tmp/claude-0/s/948791003206/scratchpad/o22/p3.rbxl"))
local n,sr=0,0 for _,o in g:GetDescendants() do if o.ClassName=="SunRaysEffect" then sr+=1 print("rayo",o:GetFullName()) end if o:IsA("LuaSourceContainer") then if string.find(o.Source,"SunRays") then print("guion",o:GetFullName()) end if string.find(o.Source,"72972787745100") then n+=1 end end end
print("rayos",sr,"id viejo",n)
