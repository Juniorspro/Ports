-- compila.luau · lune run scripts/prueba/compila.luau carpeta … : revisa que todo el Luau compile (no lo corre)
local fs, lu, pr = require("@lune/fs"), require("@lune/luau"), require("@lune/process") local n, m = 0, 0
local function ve(d) for _, f in fs.readDir(d) do local p = d .. "/" .. f if fs.isDir(p) then ve(p) elseif f:match("%.luau$") or f:match("%.lua$") then n += 1 local ok, e = pcall(lu.compile, fs.readFile(p)) if not ok then m += 1 print("MAL", p, (tostring(e):gsub("\n.*", ""))) end end end end
for _, d in pr.args do ve(d) end print(n .. " archivos, " .. m .. " con error") if m > 0 then pr.exit(1) end
