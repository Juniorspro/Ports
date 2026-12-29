-- lune run ui3/prueba.luau salida escena "t1 t2 …": el mismo lugar con un guion que congela la escena en cada segundo
local fs,rb,pr=require("@lune/fs"),require("@lune/roblox"),require("@lune/process")
local g=rb.deserializePlace(fs.readFile("ui3/i.rbxl")) local c=g:GetService("StarterPlayer").StarterPlayerScripts.Instinto
local esc,ts=pr.args[2],pr.args[3]
local s=c.Source
local function cam(a,b) local i,j=s:find(a,1,true) if not i then error("falta "..a) end s=s:sub(1,i-1)..b..s:sub(j+1) end
cam('script:SetAttribute("Listo", true)','script:SetAttribute("Listo", true) warn("UI listo", os.clock())\n'..[[
	task.spawn(function()
		local TS = { ]]..ts:gsub(" ",",")..[[ }
		task.wait(1.5)
		if "]]..esc..[[" == "suelto" then
			despierto = true
			for i = 1, #TS do task.wait(2) warn("UI FOTO " .. i .. " ") task.wait(6) end
			return
		end
		if "]]..esc..[[" == "vivo" then -- de corrido: mide cuadros y revisa los sonidos
			local ZT = { 0, 0, 0, 0 }
			for _, n in { "despertar", "ulti", "ulti2" } do local v = E[n] E[n] = function(t) local a = os.clock() v(t) a = os.clock() - a ZT[1] += a ZT[2] += 1 if a > ZT[3] then ZT[3] = a ZT[4] = t end end end
			for _, n in { "despertar", "ulti", "ulti2" } do script:SetAttribute("Fija", n)
				local cu, t0, peor, ul = 0, os.clock(), 0, os.clock()
				local cx = RS.RenderStepped:Connect(function() local a = os.clock() cu += 1 peor = math.max(peor, a - ul) ul = a end)
				lanza(n) warn("UI arranca " .. n .. " " .. tostring(esc))
				while esc do task.wait(.1) end
				warn(string.format("UI script media %.2f ms peor %.1f ms en %.2f", ZT[1] / ZT[2] * 1000, ZT[3] * 1000, ZT[4])) ZT[1] = 0 ZT[2] = 0 ZT[3] = 0 cx:Disconnect() warn(string.format("UI fin %s %.1fs cuadros %d peor %.2f despierto %s vivo %s cam %s", n, os.clock() - t0, cu, peor, tostring(despierto), tostring(vivo), S.cam.CameraType.Name))
				task.wait(2) warn("UI pos " .. tostring(yo.Character.HumanoidRootPart.Position) .. " anclado " .. tostring(yo.Character.HumanoidRootPart.Anchored))
				if n == "despertar" then warn("UI FOTO 1 ") task.wait(5) else warn("UI FOTO 2 ") task.wait(11) warn("UI vuelve " .. tostring(vivo) .. " boton " .. tostring(bU.b.Visible)) warn("UI FOTO 3 ") end
			end
			return
		end
		if "]]..esc..[[" ~= "despertar" then despierto = true end script:SetAttribute("Fija", if "]]..esc..[[" == "despertar" then nil else "]]..esc..[[")
		script:SetAttribute("Ensayo", TS[1])
		lanza("]]..esc..[[")
		warn("UI esc", esc)
		aviso.Visible = true aviso.Position = U2(.5, .98) aviso.TextColor3 = P(255, 60, 60) aviso.ZIndex = 60
		for i, q in TS do script:SetAttribute("Ensayo", q) aviso.Visible = true aviso.Text = tostring(q) task.wait(.35) warn("UI FOTO " .. i .. " ") task.wait(4.3) end
	end)]])
c.Source=s
-- el aura se congela también
fs.writeFile(pr.args[1],rb.serializePlace(g)) print("ok prueba")
