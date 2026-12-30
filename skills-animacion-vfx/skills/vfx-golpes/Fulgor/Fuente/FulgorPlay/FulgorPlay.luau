-- FULGOR. Muestrario de efectos 3D. Todo corre en este cliente.
-- Se puede quitar el banco eliminando FulgorPlay y Workspace.Fulgor.
local Players=game:GetService("Players")
local Run=game:GetService("RunService")
local Input=game:GetService("UserInputService")
local Lighting=game:GetService("Lighting")
local me=Players.LocalPlayer
local function need(n)return require(script:WaitForChild(n)) end
local V,C,lookAt=Vector3.new,CFrame.new,CFrame.lookAt
local clamp,sin,cos,abs,exp=math.clamp,math.sin,math.cos,math.abs,math.exp
local Motor=need("Motor")
local UI=need("Interfaz")
local R6=need("R6")
local K=need("Catalogo")
if not game:IsLoaded() then game.Loaded:Wait() end
local kit=workspace:WaitForChild("Fulgor")
local rig=R6.new(kit:WaitForChild("R6"))
local motor=Motor.new(kit,false)
local state={pincel=false,recorrido=0,carrera=0,day=false,avatar=false,hidden=false,collapsed=false,palette=false,codeBox=false}
local gui,lab
state.dojo=script:FindFirstChild("Laboratorio")~=nil
local radius=0
local center=V(0,5.5,0)
local yaw=.213
local pitch=.123
local zoom=1
local lightProps={"ClockTime","Brightness","Ambient","OutdoorAmbient","FogColor","FogStart","FogEnd","ExposureCompensation"}
local original={}
for _,name in lightProps do original[name]=Lighting[name] end
local function day(on)
    if not on then
        for key,value in pairs(original) do Lighting[key]=value end
        return
    end
    Lighting.ClockTime=14.6
    Lighting.Brightness=2.11
    Lighting.Ambient=Color3.fromRGB(147,159,177)
    Lighting.OutdoorAmbient=Color3.fromRGB(153,170,196)
    Lighting.FogColor=Color3.fromRGB(171,206,244)
    Lighting.FogStart=31
    Lighting.FogEnd=159
    Lighting.ExposureCompensation=.03
end
local function showPlayer(on)
    state.avatar=on
    state.recorrido=0;state.carrera=0
    state.collapsed=on
    rig:visible(not on)
    radius=0
    zoom=1
    if on then
        local char=me.Character
        local root=char and char:FindFirstChild("HumanoidRootPart")
        if root then
            local v=root.CFrame.LookVector
            yaw=math.atan2(v.X,-v.Z)+.22
        end
    else
        yaw=.213
    end
    pitch=.123
    motor:reset(true)
end
local function dispatch(kind,i)
    if kind=="golpes" and lab then lab:abrir() return end
    if kind=="pincel" then state.pincel=not state.pincel end
    local previous=state.palette
    state.palette=false
    if kind=="library" then
        state.library=not state.library
        state.codeBox=false
    elseif kind=="method" then
        state.add=i==2
    else
        state.library=false
    end
    if kind=="code" then 
        state.codeBox=not state.codeBox
        if state.codeBox then
            gui.input.Text=motor:code()
            gui.help.Text="Modelo  ·  Auras > Mezcla"
        end
    elseif kind=="use" then
        if not motor:applyCode(gui.input.Text) then
            gui.help.Text="Usá 6 o 9 cifras del 0 al 6"
            return
        end
        state.codeBox=false
    elseif kind=="combine" then
        motor.pin=not motor.pin
        motor:sync()
    else state.codeBox=false end
    if kind=="option" then
        if i==1 and motor.option~=1 and not state.avatar then state.collapsed=false end
        if i~=1 then state.recorrido=0 state.carrera=0 end
        motor:play(i)
    elseif kind=="reset" then
        if motor.option==1 then motor:invoke() else motor:reset() end
    elseif kind=="recipe" then
        motor:select(i,state.add)
        state.more=i>8 and not state.add
        if not state.add then motor:reset(true) end
    elseif kind=="look" then
        motor:select(motor.look+i)
        state.more=motor.look>8
        motor:reset(true)
    elseif kind=="layer" then
        motor.beforeSolo=nil
        motor:toggle(i)
    elseif kind=="solo" then
        motor:solo(i)
    elseif kind=="page" then
        state.more=not state.more
    elseif kind=="all" then
        motor.beforeSolo=nil
        motor:all()
    elseif kind=="palette" then
        if previous~=i then state.palette=i end
    elseif kind=="tint" then
        if previous then motor:colorize(previous,i) end
    elseif kind=="avatar" then
        showPlayer(not state.avatar)
    elseif kind=="slow" then
        motor:speedTo(motor.speed<1 and 1 or .35)
    elseif kind=="viaje" and not state.avatar and motor.option==1 then
        state.recorrido=(state.recorrido+1)%3
        state.carrera=0
        if state.recorrido==2 then yaw=1.15 pitch=.123
        elseif state.recorrido==0 then yaw=.213 pitch=.123 end
        motor.history=nil
        motor.ultP=nil motor.ultT=nil
    elseif kind=="day" then
        state.day=not state.day;day(state.day)
    elseif kind=="hide" then
        state.hidden=not state.hidden
    elseif kind=="rack" then
        state.collapsed=not state.collapsed
    elseif kind=="home" then
        yaw=.213;pitch=.123;zoom=1
    end
    gui:refresh(state)
end
gui=UI.new(me:WaitForChild("PlayerGui"),motor,dispatch,state.dojo)
if state.dojo then
    lab=need("Laboratorio").new(gui,motor,kit,rig,day,state)
    if script:GetAttribute("Entrada")~="Auras" then lab:abrir() end
end
gui:refresh(state)
-- Entra con la energía ya levantada. El botón Invocar conserva la preparación.
motor.clock=1.16
motor.age=motor.clock
motor.dirty=true
-- Cerrar sólo la ventana inicial. El botón de chat de Roblox sigue disponible.
task.defer(function()
    local starter=game:GetService("StarterGui")
    for _=1,5 do
        if Input:GetFocusedTextBox() or not gui.gui.Parent then return end
        if pcall(function()starter:SetCore("ChatActive",false)end) then return end
        task.wait(.13)
    end
end)
local buttons={
    [Enum.KeyCode.One]=1,[Enum.KeyCode.Two]=2,[Enum.KeyCode.Three]=3,[Enum.KeyCode.Four]=4,[Enum.KeyCode.Five]=5,
    [Enum.KeyCode.R]="reset",[Enum.KeyCode.L]="slow",[Enum.KeyCode.H]="hide",
    [Enum.KeyCode.M]="avatar",[Enum.KeyCode.N]="day",[Enum.KeyCode.G]="code",
    [Enum.KeyCode.T]="viaje",[Enum.KeyCode.P]="page",[Enum.KeyCode.V]="library",
    [Enum.KeyCode.B]="combine",[Enum.KeyCode.C]="rack",[Enum.KeyCode.F]="home",
}
local links={}
local function tie(signal,callback)
    table.insert(links,signal:Connect(callback))
end
local mouse=false
local last
local touches={}
local touchN=0
local dragging=nil
local pinch
local function orbit(dx,dy)
    if lab and lab.active then lab:girar(dx,dy) return end
    yaw+=dx*.0071
    pitch=clamp(pitch+dy*.0056,-.035,1.13)
end
local function apart()
    local first=nil
    for _,pos in pairs(touches) do
        if first then return math.max(8,(pos-first).Magnitude) end
        first=pos
    end
    return 8
end
tie(Input.InputBegan,function(input,processed)
    if processed or Input:GetFocusedTextBox() then return end
    local typ=input.UserInputType
    if typ==Enum.UserInputType.Keyboard then
        if lab and lab.active then lab:key(input) return end
        if lab then
            if input.KeyCode==Enum.KeyCode.J then dispatch("golpes") return end
            if input.KeyCode==Enum.KeyCode.K then dispatch("pincel") return end
        end
        local key=buttons[input.KeyCode]
        if type(key)=="number" then dispatch("option",key)
        elseif key and (key~="library" or motor.option==1) then dispatch(key)
        elseif motor.option==1 and (input.KeyCode==Enum.KeyCode.LeftBracket or input.KeyCode==Enum.KeyCode.RightBracket) then
            dispatch("look",input.KeyCode==Enum.KeyCode.LeftBracket and -1 or 1)
        end
    elseif typ==Enum.UserInputType.MouseButton1 or typ==Enum.UserInputType.Touch then
        if (not lab or not lab.active) and gui:blocks(input.Position) then return end
        if state.library then dispatch("library");return end
        if state.palette then dispatch("palette",false) end
        if typ==Enum.UserInputType.Touch then
            if touchN<2 then
                touches[input]=input.Position
                touchN+=1
                if touchN==1 then dragging=input end
                if touchN==2 then pinch=apart() end
            end
        else
            mouse=true;last=input.Position
        end
    end
end)
tie(Input.InputChanged,function(input,processed)
    local typ=input.UserInputType
    if typ==Enum.UserInputType.MouseMovement and mouse and last then
        local d=input.Position-last
        orbit(d.X,d.Y)
        last=input.Position
    elseif typ==Enum.UserInputType.Touch and touches[input] then
        local prev=touches[input]
        touches[input]=input.Position
        if touchN>=2 then
            local delta=apart()
            if pinch then
                if lab and lab.active then lab:acercar(pinch/delta) else zoom=clamp(zoom*pinch/delta,.47,2.44) end
            end
            pinch=delta
        elseif dragging==input then
            local d=input.Position-prev
            orbit(d.X,d.Y)
        end
    elseif typ==Enum.UserInputType.MouseWheel and not processed then
        if lab and lab.active then lab:acercar(exp(-.114*input.Position.Z))
        else zoom=clamp(zoom*exp(-.114*input.Position.Z),.47,2.44) end
    end
end)
tie(Input.InputEnded,function(input)
    if input.UserInputType==Enum.UserInputType.MouseButton1 then mouse=false;last=nil end
    if touches[input] then
        touches[input]=nil;touchN-=1
        if touchN==1 then dragging=next(touches) else dragging=nil end
        pinch=nil
    end
end)
tie(Input.WindowFocusReleased,function()
    mouse=false;last=nil;table.clear(touches);touchN=0;dragging=nil;pinch=nil
end)
local function playerFrame()
    local char=me.Character
    local root=char and char:FindFirstChild("HumanoidRootPart")
    if not root then return end
    local hum=char:FindFirstChildOfClass("Humanoid")
    local leg=char:FindFirstChild("Left Leg")
    local h=root.Size.Y*.5+(hum and hum.HipHeight or 0)+(leg and leg.Size.Y or 0)
    if h<1.4 then h=3 end
    local pos=root.Position-V(0,h-.035,0)
    local dir=root.CFrame.LookVector
    dir=V(dir.X,0,dir.Z)
    if dir.Magnitude<.02 then dir=V(0,0,-1) end
    local base=lookAt(pos,pos+dir)
    local function hand(which,sign)
        local part=char:FindFirstChild(which.."Hand") or char:FindFirstChild(which.." Arm")
        if part then
            return base:PointToObjectSpace(part.Position-part.CFrame.UpVector*(part.Size.Y*.41))
        end
        return V(sign*1.48,1.91,0)
    end
    return base,hand("Right",1),hand("Left",-1)
end

-- Encuadre de las llamas y su huella proyectada. En picado se reserva más piso.
local function composition()
    local i=motor.option
    if i==2 and not motor.pin then return V(.03,2.77,-2.3),14.15,9.9 end
    if i==3 and not motor.pin then return V(0,5.18,-1.27),13.65,15.14 end
    if i==4 and not motor.pin then return V(.06,3.34,-1.46),18.54,11.45 end
    if i==5 and not motor.pin then return V(0,4.97,-.75),17.92,13.52 end
    local w,h=7.2,6.57
    local sizes={{13.5,12.3},{12.35,13.5},{14,11.7},{13.3,10.8},{8.6,8.36},{13,12.7},{8.65,8.4},{9.2,8.56},{15.3,13.7}}
    for j,b in pairs(motor.layers) do
        if b.on then
            w=math.max(sizes[j][1]*b.scale+2*abs(b.offset.Position.X),w)
            h=math.max(sizes[j][2]*b.scale+abs(b.offset.Position.Y),h)
        end
    end
    if i>1 then return V(0,math.max(h*.445,4.5),-1.15),math.max(18.54,w),math.max(h,13.55) end
    if motor.layers[2] and motor.layers[2].on and motor.clock<.64 then
        h+=1.91*exp(-((motor.clock-.32)/.2)^2)
    end
    local boom=0
    if motor.invoking then
        local t=motor.clock
        local abre=math.clamp((t-.091)/.223,0,1)
        local cierra=math.clamp((t-.668)/.538,0,1)
        boom=abre*abre*(3-2*abre)*(1-cierra*cierra*(3-2*cierra))
        local gain=boom
        h=h+(math.max(h,14.84+4.45*math.sin(math.max(.0,pitch)))-h)*gain
        w=w+(math.max(w,18.23)-w)*gain
    end
    if not motor.custom and motor.look==12 then
        w=math.max(w,15.47*motor.maxScale)
        h=math.max(h,17.87*motor.maxScale)
    end
    if state.pincel then w=math.max(w,13.86) h=math.max(h,13.91) end
    local amplio=motor.layers[4] and motor.layers[4].on
    local elevado=(motor.layers[1] and motor.layers[1].on) or (motor.layers[6] and motor.layers[6].on)
    local alto=.388
    if elevado or state.pincel then
        local incl=math.sin(math.max(0,pitch))
        local z=motor.custom and 1 or motor.look==12 and 1.19 or 1
        h=math.max(h,(14.91+incl*2.61)*z*motor.maxScale)
        alto=.375-incl*.128
    end
    if amplio then
        local inc=math.sin(math.max(0,pitch))
        h=math.max(h,12.18+3.63*inc)
        alto=math.max(.238,(elevado and .362 or .326)-inc*.116)
    end
    if boom>0 then alto+=((.316-.082*math.sin(math.max(.0,pitch)))-alto)*boom end
    return V(0,h*alto,0),w,h
end
local function camera(cf,dt,shake)
    local cam=workspace.CurrentCamera
    if not cam then return end
    if cam.CameraType~=Enum.CameraType.Scriptable then cam.CameraType=Enum.CameraType.Scriptable end
    local vp=cam.ViewportSize
    if vp.Y<2 or vp.X<2 then return end
    local target,width,height=composition()

    if state.avatar then target=cf:VectorToWorldSpace(target) end
    local stage=state.avatar and C(cf.Position) or cf
    local left=gui.left or 0
    local base=gui.root.AbsolutePosition
    local inset=gui.inset or Vector2.zero
    local edge=Vector2.new(math.max(base.X,inset.X),math.max(base.Y,inset.Y))
    local guiSize=gui.root.AbsoluteSize
    local top=5
    if gui.tall and not state.hidden then top=math.min(vp.Y*.26,edge.Y+47) end
    if gui.tall and state.avatar and not state.collapsed and not state.hidden then top=math.min(vp.Y*.24,top) end
    local bottom=math.min(vp.Y-2,edge.Y+guiSize.Y-(gui.bottom or 0))
    local right=math.min(vp.X,edge.X+guiSize.X)-(gui.right or 0)
    local safeW=math.max(124,right-edge.X-left-9)
    local safeH=math.max(124,bottom-top-3)
    if state.recorrido==2 then
        target+=V(0,0,.935)
        width=math.max(width,12.7)
        height=math.max(height,9.29)
    end
    local fov=40
    local f=vp.Y/(2*math.tan(math.rad(fov/2)))
    local dist=math.max(height/safeH,width/safeW)*f*zoom
    local amount=radius==0 and 1 or 1-exp(-math.min(dt,.12)*12)
    if dist>radius then amount=math.max(amount,.66) end
    radius+=(dist-radius)*amount
    center=center:Lerp(target,amount)
    local arm=V(sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))*radius
    local v=lookAt(center+arm,center)
    local side=(right+left+edge.X-vp.X)*.5*radius/f
    local vertical=(top+bottom-vp.Y)*.5*radius/f
    local t=motor.clock
    local kick=shake*.158
    local final=stage*v*C(-side+kick*sin(t*76),vertical+kick*cos(t*67),-kick*.66)
    cam.CFrame=final
    cam.Focus=final*C(0,0,-radius)
    if cam.FieldOfView~=fov then cam.FieldOfView=fov end
end
-- La vista de prueba aísla la figura local sin mover ni anclar jugadores.
local tracked={}
local linked={}
local function disconnectPlayer(p)
    local conn=linked[p]
    if conn then for _,c in pairs(conn) do c:Disconnect() end end
    linked[p]=nil;tracked[p]=nil
end
local function trackPlayer(p)
    local listeners={}
    linked[p]=listeners
    local function follow(character)
        local cache={}
        tracked[p]=cache
        if listeners.added then listeners.added:Disconnect();listeners.removed:Disconnect() end
        local function add(item)
            if item:IsA("BasePart") then cache[item]=item.LocalTransparencyModifier end
        end
        for _,item in character:GetDescendants() do add(item) end
        listeners.added=character.DescendantAdded:Connect(add)
        listeners.removed=character.DescendantRemoving:Connect(function(o) cache[o]=nil end)
    end
    listeners.spawn=p.CharacterAdded:Connect(follow)
    if p.Character then follow(p.Character) end
end
tie(Players.PlayerAdded,trackPlayer)
tie(Players.PlayerRemoving,disconnectPlayer)
for _,plr in Players:GetPlayers() do trackPlayer(plr) end
local hadMask=false
local function maskPlayers(hide)
    if not hide and not hadMask then return end
    for _,bag in pairs(tracked) do
        for obj,prior in pairs(bag) do
            local a=hide and 1 or prior
            if obj.LocalTransparencyModifier~=a then obj.LocalTransparencyModifier=a end
        end
    end
    hadMask=hide
end
local bind="FulgorVista"
local function play(dt)
    maskPlayers(not state.avatar or (lab and lab.active))
    if lab and lab.active then lab:play(dt) return end
    gui:step(state)
    motor:tick(dt)
    local frame,p,q
    if state.avatar then frame,p,q=playerFrame() end
    if state.recorrido==1 then yaw+=math.min(dt,.103)*1.075*motor.speed end
    if not frame then
        if state.avatar then
            if not rig.shown then rig:visible(true);rig.shown=true end
        end
        frame=motor.anchor.CFrame
        if state.recorrido==2 and not state.avatar then
            state.carrera+=math.min(dt,.106)*motor.speed
            local a=state.carrera*(6.37/.61)/13.34
            frame=frame*C(13.34*(1-cos(a)),0,-13.34*sin(a))*CFrame.Angles(0,-a,0)
            p,q=rig:vuelta(state.carrera,frame,motor.accent)
        else
            p,q=rig:sample(motor.option,motor.clock,frame,motor.accent,true)
        end
    elseif rig.shown then
        rig.shown=false
        rig:visible(false)
    end
    motor.actor=state.avatar and me.Character or rig.model
    if motor.option==1 then camera(frame,dt,motor.energy) end
    local power=motor:draw(frame,p,q)
    if motor.option~=1 then camera(frame,dt,power) end
    if lab then lab:extra(dt,frame) end
end
Run:BindToRenderStep(bind,Enum.RenderPriority.Camera.Value+4,play)
script.Destroying:Connect(function()
    Run:UnbindFromRenderStep(bind)
    maskPlayers(false)
    for plr in pairs(linked) do disconnectPlayer(plr) end
    for _,c in links do c:Disconnect() end
    if lab then lab:destroy() end
    if gui.gui then gui.gui:Destroy() end
    motor:destroy()
    if state.day then day(false) end
    local cam=workspace.CurrentCamera
    if cam then cam.CameraType=Enum.CameraType.Custom end
end)

