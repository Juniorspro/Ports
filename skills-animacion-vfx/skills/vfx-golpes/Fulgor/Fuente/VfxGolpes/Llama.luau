-- Control de la llama insertable. El punto de referencia es el piso, no el torso.
local V=Vector3.new
local function pies(target)
    if target:IsA("Attachment") then return target.WorldPosition end
    if target:IsA("BasePart") then return target.Position end
    if not target:IsA("Model") then return nil end
    local center=target:FindFirstChild("Centro")
    if center and center:IsA("BasePart") then return center.Position end
    local pivot=target:FindFirstChild("HumanoidRootPart") or target:FindFirstChild("Torso") or target.PrimaryPart
    if not pivot or not pivot:IsA("BasePart") then return nil end
    local hum=target:FindFirstChildOfClass("Humanoid")
    local leg=target:FindFirstChild("Left Leg")
    local altura=pivot.Size.Y*.5+(hum and hum.HipHeight or 0)+(leg and leg:IsA("BasePart") and leg.Size.Y or 0)
    if altura<1.35 then altura=3 end
    return pivot.Position-V(0,altura-.036,0)
end
local function existe(obj)
    return obj and obj.Parent and obj:IsDescendantOf(workspace)
end
return function(s,modelo)
    local objetivo=modelo:WaitForChild("Seguir")
    local origen=modelo:WaitForChild("Origen")
    local usuario=game:GetService("Players").LocalPlayer
    local valores={p=origen.Position,v=Vector3.zero,I=1,alto=1,y=origen.Position.Y}
    local stop,modo,color
    local function apaga()
        if stop then stop() stop=nil end
    end
    local function actualizar(dt)
        local target=objetivo.Value
        if modelo:GetAttribute("SeguirJugador") then target=usuario.Character end
        local base=existe(target) and pies(target) or origen.Position
        local cam=workspace.CurrentCamera
        if not existe(modelo) or not modelo:GetAttribute("Activa") or not cam or (cam.CFrame.Position-base).Magnitude>170 then
            apaga() return
        end
        local vista=s:modo()
        local tono=modelo:GetAttribute("Color")
        local raw=(base-valores.p)/math.max(.001,dt)
        valores.v=not stop and Vector3.zero or raw.Magnitude<71 and raw or raw.Unit*71
        valores.p=base valores.y=base.Y
        valores.alto=math.clamp(modelo:GetAttribute("Escala") or 1,.35,2)
        valores.I=.36+.26*math.clamp(modelo:GetAttribute("Fuerza") or 2,1,3)
        valores.ataca=modelo:GetAttribute("Atacando")==true
        if not stop or vista~=modo or tono~=color then
            apaga()
            modo=vista color=tono
            stop=s:aura(color,valores)
        end
    end
    local enlace=game:GetService("RunService").RenderStepped:Connect(actualizar)
    return function() enlace:Disconnect() apaga() end
end
