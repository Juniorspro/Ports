--!optimize 2
-- LAS MALLAS PROPIAS del pistolero (la yegua y el banco): se arman una sola vez, de a poco y sin trabar, y después cada uno usa su copia.
local M = {} local V, CF = Vector3.new, CFrame.new local MA = Enum.Material
local MAT = { pelo = MA.SmoothPlastic, crin = MA.SmoothPlastic, tela = MA.Fabric, cuero = MA.SmoothPlastic, metal = MA.Metal, ojo = MA.SmoothPlastic }
local L, va = {}, {}
local function arma(n)
	local Da = require(game:GetService("ReplicatedStorage"):WaitForChild("Ciudad"):WaitForChild("Datos")) local H = require(script.Parent:WaitForChild(n)) local te = {} for i = 1, H.partes do te[i] = require(script.Parent:WaitForChild(n .. i)) end
	local b = Da.abrir(te) local i16, i8, u8, u16 = buffer.readi16, buffer.readi8, buffer.readu8, buffer.readu16 local r = {} local t0 = os.clock()
	local function aire() if os.clock() - t0 > .004 then task.wait() t0 = os.clock() end end
	for k, q in H.p do
		local nv, nf, nc, o, e = q[3], q[4], q[5], q[6], q[7]
		local p for vez = 1, 3 do local ok, er = pcall(function()
			local m = Da.nueva() t0 = os.clock() local v, no, co = table.create(nv), table.create(nv), table.create(nc) local on = o + nv * 6 local ox = on + nv * 3 local oc = ox + nv local of = oc + nc * 3
			for i = 0, nc - 1 do co[i] = m:AddColor(Color3.fromRGB(u8(b, oc + i * 3), u8(b, oc + i * 3 + 1), u8(b, oc + i * 3 + 2)), 1) end
			for i = 0, nv - 1 do v[i] = m:AddVertex(V(i16(b, o + i * 6), i16(b, o + i * 6 + 2), i16(b, o + i * 6 + 4)) * e) no[i] = m:AddNormal(V(i8(b, on + i * 3), i8(b, on + i * 3 + 1), i8(b, on + i * 3 + 2)).Unit) if i % 64 == 0 then aire() end end
			for i = 0, nf - 1 do local x, y, z = u16(b, of + i * 6), u16(b, of + i * 6 + 2), u16(b, of + i * 6 + 4) local f = m:AddTriangle(v[x], v[y], v[z]) m:SetFaceNormals(f, { no[x], no[y], no[z] }) m:SetFaceColors(f, { co[u8(b, ox + x)], co[u8(b, ox + y)], co[u8(b, ox + z)] }) if i % 48 == 0 then aire() end end
			p = Da.parte(m) end) if ok and p then break end p = nil warn("PISTOLERO malla " .. n .. k .. " " .. tostring(er)) pcall(Da.suelta) task.wait(.3) end
		if p then p.Name = q[2] p.Anchored = true p.CanCollide = false p.CanTouch = false p.CanQuery = false p.Material = MAT[q[2]] or MA.SmoothPlastic p.CastShadow = q[2] == "pelo" or q[2] == "crin" or q[2] == "tela" if q[2] == "ojo" then p.Reflectance = .12 end r[#r + 1] = { q[1], p, CF(q[8], q[9], q[10]) } end
		task.wait()
	end
	L[n] = r warn(("PISTOLERO malla %s: %d piezas"):format(n, #r))
end
function M.pide(n) if L[n] or va[n] then return L[n] end va[n] = true task.spawn(function() local ok, e = pcall(arma, n) if not ok then warn("PISTOLERO malla " .. n .. " " .. tostring(e)) va[n] = nil end end) return nil end
function M.copia(n, padre, o) -- llena o.p, o.r y o.b (pieza, lugar en el hueso, hueso)
	local l = M.pide(n) if not l then return false end for i, q in l do local p = q[2]:Clone() p.CFrame = CF(0, -900, 0) p.Parent = padre o.p[i] = p o.r[i] = q[3] o.b[i] = q[1] end return true
end
return M
