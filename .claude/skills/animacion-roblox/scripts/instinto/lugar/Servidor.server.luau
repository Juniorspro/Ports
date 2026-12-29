-- Todos con cuerpo R6 y su propio avatar; además arma los vestidos de los que miran.
local Pl, RS = game:GetService("Players"), game:GetService("ReplicatedStorage")
Pl.CharacterAutoLoads = false
local NG = Color3.new(0, 0, 0)
local PARTES = { "HeadColor", "TorsoColor", "LeftArmColor", "RightArmColor", "LeftLegColor", "RightLegColor" }
local function tinte(q) -- sin avatar los colores vienen en negro
	if q.HeadColor == NG and q.TorsoColor == NG and q.LeftLegColor == NG then
		local pi = Color3.fromRGB(234, 184, 146)
		q.HeadColor = pi q.LeftArmColor = pi q.RightArmColor = pi q.TorsoColor = Color3.fromRGB(240, 118, 36) q.LeftLegColor = Color3.fromRGB(34, 60, 140) q.RightLegColor = q.LeftLegColor
	end
	return q
end
local function nace(p)
	local d
	for vez = 1, 3 do local ok, x = pcall(function() return Pl:GetHumanoidDescriptionFromUserId(math.max(p.UserId, 1)) end) if ok and x then d = x break end task.wait(.4 * vez) end
	d = tinte(d or Instance.new("HumanoidDescription"))
	local m
	for vez = 1, 3 do
		local ok, x = pcall(function() return Pl:CreateHumanoidModelFromDescription(if vez < 3 then d else tinte(Instance.new("HumanoidDescription")), Enum.HumanoidRigType.R6) end)
		if ok and x and x:FindFirstChild("Torso") then m = x break end
		task.wait(.3)
	end
	if not p.Parent then if m then m:Destroy() end return end
	if not m then p:LoadCharacter() return end
	m.Name = p.Name
	m:PivotTo(CFrame.new(math.random(-3, 3), 3.2, 12))
	if not m:FindFirstChild("Animate") then local a = script:FindFirstChild("Animate") if a then a = a:Clone() a.Enabled = true a.Parent = m end end
	p.Character = m
	m.Parent = workspace
	local h = m:FindFirstChildOfClass("Humanoid")
	if h then h.Died:Once(function() task.wait(3) if p.Parent then m:Destroy() nace(p) end end) end
end
Pl.PlayerAdded:Connect(nace)
for _, p in Pl:GetPlayers() do task.spawn(nace, p) end

local f = Instance.new("Folder") f.Name = "Avatares" f.Parent = RS
local LISTA = require(script:WaitForChild("Vestidos"))
local falta = #LISTA
for _, q in LISTA do
	task.spawn(function()
		local m
		for vez = 1, 4 do
			local ok, x = pcall(function()
				local d = Instance.new("HumanoidDescription")
				for i, k in PARTES do local c = q.color[i] or q.color[1] d[k] = Color3.fromRGB(c[1], c[2], c[3]) end
				d.BodyTypeScale = 0 d.ProportionScale = 0
				if q.camisa then d.Shirt = q.camisa d.Pants = q.pantalon d.Face = q.cara end
				if vez < 4 then d.HatAccessory = q.gorro or "" d.HairAccessory = q.pelo or "" d.FaceAccessory = q.rostro or "" end
				return Pl:CreateHumanoidModelFromDescription(d, Enum.HumanoidRigType.R6)
			end)
			if ok and x then m = x break end
			task.wait(vez)
		end
		if m then
			m.Name = q.n
			for _, o in m:GetDescendants() do if o:IsA("BasePart") then o.Anchored = true elseif o:IsA("LuaSourceContainer") then o:Destroy() end end
			m.Parent = f
		end
		falta -= 1
		if falta == 0 then f:SetAttribute("listo", true) end
	end)
end
