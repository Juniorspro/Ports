-- lune run empaqueta.luau carpeta_clips : cada .rbxmx pasa a .rbxm (binario, mucho más liviano, mismo contenido) y arma Todas.rbxm:
-- una carpeta por familia con todas las KeyframeSequence, para meterlas en Studio de una vez (clic derecho → Insert from File).
local fs=require("@lune/fs") local R=require("@lune/roblox") local pr=require("@lune/process")
local B=pr.args[1] local caja=R.Instance.new("Folder") caja.Name="Animaciones" local n,k=0,0
local fam=fs.readDir(B) table.sort(fam)
for _,f in fam do
	if not fs.isDir(B.."/"..f) then continue end
	local c=R.Instance.new("Folder") c.Name=f c.Parent=caja local L=fs.readDir(B.."/"..f) table.sort(L)
	for _,a in L do
		local ruta=B.."/"..f.."/"..a local nom=a:match("^(.*)%.rbxmx$") or a:match("^(.*)%.rbxm$") if not nom or a:sub(-5)==".rbxm" and fs.isFile(ruta.."x") then continue end
		local s=R.deserializeModel(fs.readFile(ruta))[1] assert(s.ClassName=="KeyframeSequence",ruta) s.Name=nom local q=s:GetChildren() assert(#q>1 and #q[1]:GetDescendants()==7,ruta.." poses") k+=#q
		if a:sub(-6)==".rbxmx" then fs.writeFile(B.."/"..f.."/"..nom..".rbxm",R.serializeModel({s})) fs.removeFile(ruta) end
		s.Parent=c n+=1
	end
end
fs.writeFile(B.."/Todas.rbxm",R.serializeModel({caja})) print("clips",n,"cuadros",k)
