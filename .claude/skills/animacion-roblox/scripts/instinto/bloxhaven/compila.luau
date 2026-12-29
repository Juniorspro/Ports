local fs=require("@lune/fs"); local lu=require("@lune/luau"); local mal=0
for _,d in {"o11/juego","o11/nuevo","ui3/lugar"} do for _,n in fs.readDir(d) do if n:sub(-5)==".luau" then local ok,e=pcall(lu.compile,fs.readFile(d.."/"..n)); if not ok then mal+=1 print(n,tostring(e):sub(1,300)) end end end end print("compila, mal:",mal)
