-- RunContext.Client, una instancia por biblioteca. Vive con la biblioteca, aunque
-- salga de escena el primer emisor. Los efectos y las conexiones son sólo locales.
local lib=script.Parent
local run=game:GetService("RunService")
local movil=game:GetService("UserInputService").TouchEnabled
local s=require(lib:WaitForChild("Sesion")).auto(lib:GetAttribute("NivelInicial") or (movil and 1 or 2))
local d=require(lib:WaitForChild("Disparador"))
local llama=require(lib:WaitForChild("Llama"))
local puntos={}
local function retirar(ref)
    local x=puntos[ref]
    if not x then return end
    puntos[ref]=nil
    if x.stop then x.stop() x.stop=nil end
    x.pulso:Disconnect()
    x.tipo:Disconnect()
    if ref.Parent then ref:Destroy() end
end
local function agregar(ref)
    if puntos[ref] or not ref:IsA("ObjectValue") or ref.Name~="Emisor" then return end
    local modelo=ref.Value
    local origen=modelo and modelo.Parent
    local suelo=origen and origen:FindFirstChild("Origen")
    if not suelo or not suelo:IsA("BasePart") or not modelo:IsA("Script") then ref:Destroy() return end
    local x={tiempo=0,evento=modelo,modelo=origen,base=suelo}
    puntos[ref]=x
    local function cambiar()
        if x.stop then x.stop() x.stop=nil end
        if origen:GetAttribute("Golpe")=="llama" then x.stop=llama(s,origen) end
    end
    local function disparar()
        if not puntos[ref] or x.stop or not origen:IsDescendantOf(workspace) or not suelo.Parent then return end
        local tipo=origen:GetAttribute("Golpe")
        local color=origen:GetAttribute("Color") or Color3.fromRGB(33,159,255)
        local ok=d.activar(s,suelo.CFrame,tipo,color,origen:GetAttribute("Fuerza") or 2,origen:GetAttribute("Escala") or 1,origen:GetAttribute("Piso"))
        if not ok then warn("[Fulgor] Golpe desconocido",tipo) end
    end
    x.tipo=origen:GetAttributeChangedSignal("Golpe"):Connect(cambiar)
    x.pulso=origen:GetAttributeChangedSignal("Pulso"):Connect(disparar)
    x.disparar=disparar
    cambiar()
    if origen:GetAttribute("AlIniciar") then task.defer(disparar) end
end
script.ChildAdded:Connect(agregar)
for _,ref in script:GetChildren() do agregar(ref) end
run.Heartbeat:Connect(function(dt)
    for ref,x in puntos do
        local m=x.modelo
        if not ref.Parent or not x.evento.Parent or x.evento.Disabled or not x.base.Parent or not m:IsDescendantOf(workspace) then
            retirar(ref)
        elseif x.stop or not m:GetAttribute("Ciclo") then
            x.tiempo=0
        else
            x.tiempo+=dt
            if x.tiempo>=math.clamp(tonumber(m:GetAttribute("Intervalo")) or 2.26,.38,60) then x.tiempo=0 x.disparar() end
        end
    end
end)

