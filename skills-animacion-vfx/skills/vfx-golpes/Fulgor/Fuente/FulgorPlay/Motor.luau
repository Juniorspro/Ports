-- Reproductor local compartido entre el banco de pruebas y el modelo portátil.
local parent=script.Parent
local T=require(parent:WaitForChild("Tinta"))
local E=require(parent:WaitForChild("Efectos"))
local K=require(parent:WaitForChild("Catalogo"))
local Motor={}
Motor.__index=Motor
local clamp=math.clamp
local function safe(v,default,low,high)
    if type(v)~="number" or v~=v then return default end
    return clamp(v,low,high)
end
local function tono(num)
    return math.floor(safe(num,1,1,#K.tonos))
end
function Motor.new(kit,low,banco)
    local self=setmetatable({
        kit=kit,lib=kit:WaitForChild("Auras"),sets={},layers={},look=K.default,custom=false,
        age=0,pin=false,low=low,speed=1,clock=0,phase=0,option=1,dirty=true,actions={},
        energy=0,linear=0
    },Motor)
    local rs=game:GetService("ReplicatedStorage")
    local function sirve(obj) return obj and obj:GetAttribute("FulgorAuras")==3 end
    local lib=banco
    local nombre=kit:GetAttribute("BibliotecaFulgor")
    if not lib and (nombre=="VfxGolpes" or nombre=="FulgorAuras3") then lib=rs:WaitForChild(nombre,5) end
    if not sirve(lib) then lib=rs:FindFirstChild("VfxGolpes") end
    if not sirve(lib) then lib=parent:FindFirstChild("VfxGolpes") end
    if not sirve(lib) then lib=rs:FindFirstChild("FulgorAuras3") end
    if sirve(lib) and not lib:GetAttribute("SoloTrazos") and not kit:GetAttribute("SoloTrazos") then
        local pintura=lib:WaitForChild("Marea",6)
        if pintura then
            self.tintas=require(pintura)
            self.tintas.cargar(low,banco~=nil or parent.Name=="Animar")
        end
    end
    self.anchor=kit:WaitForChild("Centro")
    local styles=kit:WaitForChild("VFX Studio")
    for _,set in styles:GetChildren() do
        local i=set:GetAttribute("Indice")
        if i then 
            local root=set:WaitForChild("Origen")
            local center=root:WaitForChild("Centro")
            root:WaitForChild("Barrido")
            root:WaitForChild("Resplandor")
            center:WaitForChild("Rebote")
            self.sets[i]=set
        end
    end
    for i=1,#K.tonos do assert(self.sets[i],"Faltan estilos de Fulgor, índice "..i) end
    local origin=self.anchor.CFrame
    for _,m in self.lib:GetChildren() do
        local i=m:GetAttribute("Capa")
        if i and E.capas[i] then
            local anchor=m:WaitForChild("Ancla")
            local still=m:FindFirstChild("Vista previa")
            if still then still:Destroy() end
            local b={
                id=i,model=m,anchor=anchor,offset=origin:ToObjectSpace(anchor.CFrame),
                on=m:GetAttribute("Activa")~=false,pal=tono(m:GetAttribute("Paleta")),
                factor=safe(m:GetAttribute("Ritmo"),1,.33,2.25),
                scale=safe(m:GetAttribute("Escala"),1,.43,2.4),born=0,
            }
            self.layers[i]=b
        end
    end
    local selected=math.floor(safe(self.lib:GetAttribute("Combinacion"),0,0,#K.looks))
    if selected>0 then self:select(selected) else self:match() end
    local code=self.lib:GetAttribute("Mezcla")
    if not self:applyCode(code) then self:sync() end
    return self
end
function Motor:code()
    local n={}
    for i=1,#K.capas do 
        local b=self.layers[i]
        n[i]=b and b.on and tostring(b.pal) or "0"
    end
    local code=table.concat(n)
    return code:sub(7)=="000" and code:sub(1,6) or code
end
function Motor:applyCode(code)
    if type(code)~="string" then return false end
    code=code:match("^%s*(.-)%s*$")
    if #code==6 then code=code.."000" end
    if #code~=#K.capas or not code:match("^[0-6]+$") then return false end
    self.beforeSolo=nil
    for i,b in pairs(self.layers) do
        local n=tonumber(code:sub(i,i))
        b.on=n>0
        if b.on then b.pal=n end
    end
    self:match()
    self:sync()
    return true
end
function Motor:count()
    local n=0
    for _,b in pairs(self.layers) do if b.on then n+=1 end end
    return n
end
function Motor:match()
    self.custom=true
    for j,look in K.looks do
        local fit=true
        for i,v in look.tonos do 
            local b=self.layers[i]
            if (b and b.on and b.pal or 0)~=v then fit=false;break end
        end
        if fit then self.custom=false;self.look=j;return end
    end
end
function Motor:color()
    if self.option>1 then return self.sets[self.option]:GetAttribute("Acento") end
    for _,i in {7,8,9,1,5,6,2,4,3} do
        local b=self.layers[i]
        if b and b.on then return self.sets[b.pal]:GetAttribute("Acento") end
    end
    return self.sets[1]:GetAttribute("Acento")
end
function Motor:sync()
    local isAura=self.option==1 or self.pin
    local total=self:count()
    self.maxScale=1
    for i,b in pairs(self.layers) do
        local active=isAura and b.on
        if active then
            local style=self.sets[b.pal]
            if not b.g then
                b.g=T.new(b.model,style,self.low,self.speed*b.factor)
                b.g.hold=true
                if self.tintas then b.g.fx3=self.tintas.new(b.g) end
            elseif b.g.set~=style then
                b.g:palette(style)
            end
            b.g.grupo=total
            b.g.look=not self.custom and self.look or 0
            b.g.capa=i
            b.g.tono=b.pal
            b.g.puesta=self.layers
            b.g.scale=b.scale
            b.g.lighting=(self.option==1 and 1 or .54)*math.min(1,4.45/math.max(1,total))
            b.g:rate(self.speed*b.factor)
            if b.model.Parent~=self.lib then b.model.Parent=self.lib end
            if not b.active then b.born=self.age end
            self.maxScale=math.max(b.scale,self.maxScale)
        elseif b.active or b.active==nil then
            if b.g then b.g:clear() end
            b.model.Parent=nil
        end
        b.active=active
    end
    self.dirty=true
    self.accent=self:color()
end
function Motor:toggle(i)
    local b=self.layers[i]
    if b then b.on=not b.on;self:match();self:sync() end
end
function Motor:colorize(i,id)
    local b=self.layers[i]
    if b then b.pal=tono(id or b.pal%#K.tonos+1);b.on=true;self:match();self:sync() end
end
function Motor:all()
    local on=self:count()<#K.capas
    for _,b in pairs(self.layers) do b.on=on end
    self:match()
    self:sync()
end
function Motor:solo(i)
    if not self.layers[i] then return end
    local restore=self:count()==1 and self.layers[i].on
    for n,b in pairs(self.layers) do
        if restore then
            b.on=(self.beforeSolo==nil or self.beforeSolo[n]==true)
        else
            if not self.beforeSolo then
                self.beforeSolo={}
                for m,u in pairs(self.layers) do self.beforeSolo[m]=u.on end
            end
            b.on=n==i
        end
    end
    if restore then self.beforeSolo=nil end
    self:match()
    self:sync()
end
function Motor:fromAttributes()
    for _,b in pairs(self.layers) do
        b.on=b.model:GetAttribute("Activa")~=false
        b.pal=tono(b.model:GetAttribute("Paleta"))
    end
    self:match()
    self:sync()
end
function Motor:select(n,add)
    n=(n-1)%#K.looks+1
    self.look=n;self.custom=false;self.beforeSolo=nil
    for i,b in pairs(self.layers) do
        local choice=K.looks[n].tonos[i]
        if choice>0 then b.on=true;b.pal=choice
        elseif not add then b.on=false end
    end
    if add then self:match() end
    self:sync()
end
function Motor:detail() self.low=false end
function Motor:silence()
    self.invoking=false
    if self.pulse and self.pulse.container.Parent then
        self.pulse:clear()
        self.pulse.container.Parent=nil
    end
end
function Motor:invoke()
    self:reset(true)
    if self.option~=1 or self:count()==0 then return end
    local shade=1
    for _,i in {7,8,9,1,5,6,2,4,3} do
        local o=self.layers[i]
        if o and o.on then shade=o.pal;break end
    end
    if not self.pulse then self.pulse=T.new(self.kit,self.sets[shade],self.low,self.speed)
    else
        self.pulse:palette(self.sets[shade]);self.pulse:rate(self.speed);self.pulse:detail(self.low)
        self.pulse.container.Parent=self.kit
    end
    if not self.pulse.fx3 and self.tintas then self.pulse.fx3=self.tintas.new(self.pulse) end
    self.pulse.tono=shade
    self.pulse.container.Name="Invocación"
    self.invoking=true
end
function Motor:reset(full)
    self:silence()
    self.clock=0;self.phase=0;self.linear=0;self.energy=0;self.dirty=true
    self.history=nil self.ultT=nil self.ultP=nil self.v=Vector3.zero
    if full or self.option==1 then
        self.age=0
        for _,b in pairs(self.layers) do
            if b.g and b.active then b.g:clear() end
            b.born=0
        end
    end
    if self.action then self.action:clear() end
end
function Motor:play(n)
    if self.option~=n then
        if self.action then
            self.action:clear()
            self.action.container.Parent=nil
            self.action=nil
        end
        self.option=n
        if n>1 then
            if not self.actions[n] then self.actions[n]=T.new(self.kit,self.sets[n],self.low,self.speed) end
            self.action=self.actions[n]
            self.action.container.Parent=self.kit
        end
        self:sync()
    end
    self:reset()
end
function Motor:speedTo(v)
    self.speed=v
    if self.pulse then self.pulse:rate(v) end
    for _,b in pairs(self.layers) do if b.g then b.g:rate(v*b.factor) end end
    for _,g in pairs(self.actions) do g:rate(v) end
end
function Motor:tick(dt)
    local d=math.min(dt,.106)
    self.clock+=d*self.speed
    self.age+=d*self.speed
    local i=self.option
    if i>1 then
        local dur=self.sets[i]:GetAttribute("Duracion")
        if self.clock>=dur+.31 then
            local extra=self.clock-dur-.31
            self:reset()
            self.clock=extra
        end
        self.linear=clamp(self.clock/dur,0,1)
    end
    self.phase+=d
end
-- Muestras en las seis regiones. Si faltan piezas (R15 parcial o ancla suelta)
-- se conserva la posición calculada con los puntos de los puños.
local puntos={{"Torso","UpperTorso"},{"Head"},{"Right Arm","RightUpperArm"},{"Left Arm","LeftUpperArm"},{"Right Leg","RightLowerLeg"},{"Left Leg","LeftLowerLeg"}}
function Motor:rastro(cf,p,q)
    local base=self.history
    local coords=self.rigPos or {}
    self.rigPos=coords
    self.ejes=self.ejes or {}
    self.tallas=self.tallas or {}
    local cuerpo=self.actor
    local v=cf.Position
    local obj=self.ahora or {}
    obj[0]=v
    self.rotCabeza=nil
    self.frente=nil
    for i,names in puntos do
        local o=cuerpo and (cuerpo:FindFirstChild(names[1]) or (names[2] and cuerpo:FindFirstChild(names[2])))
        coords[i]=o and o:IsA("BasePart") and cf:PointToObjectSpace(o.Position) or nil
        obj[i]=coords[i] and o.Position or v
        self.ejes[i]=coords[i] and cf.Rotation:ToObjectSpace(o.CFrame.Rotation) or nil
        self.tallas[i]=coords[i] and o.Size or nil
        if i==2 and coords[i] then
            self.rotCabeza=self.ejes[i]
            self.frente=.5*o.Size.Z
        end
    end
    obj[7]=cf:PointToWorldSpace(p)
    obj[8]=cf:PointToWorldSpace(q)
    -- Muestreo uniforme a 30 Hz. Interpolar entre imágenes evita que una tasa
    -- irregular estire la duración de los restos. Un salto limpia el historial.
    local ahora=self.age
    if not base or ahora<(self.sampled or 0) or (base[1]-v).Magnitude>14 or ahora-(self.medido or 0)>.36 then
        self.sampled=ahora
        local series={}
        for j=0,8 do series[j]=table.create(12,obj[j]) end
        self.history=series[0]
        self.series=series
        self.v=Vector3.zero
    end
    local last=self.prev
    local delta=ahora-(self.medido or ahora)
    local paso=1/30
    local n=math.clamp(math.floor((ahora-self.sampled)/paso+1e-5),0,11)
    if n>0 and last and delta>1e-6 then
        self.sampled+=n*paso
        for j=0,8 do
            local list=self.series[j]
            for k=12,n+1,-1 do list[k]=list[k-n] end
            for m=1,n do
                local alpha=math.clamp(1-((ahora-self.sampled)+(m-1)*paso)/delta,0,1)
                list[m]=last[j]:Lerp(obj[j],alpha)
            end
        end
    end
    self.subpaso=math.clamp((ahora-self.sampled)*30,0,1)
    self.medido=ahora
    self.ahora,self.prev=self.prev or {},obj
end
-- Coste máximo estable. El pincel de contacto pertenece al ataque y nunca compite con el del aura.
local plenos={108,89,127,143,119,114,134,102,84}
local originales={55,43,56,21,67,53,67,54,38}
local bajos={51,48,65,65,66,52,65,57,41}
local suaves={28,21,26,14,37,26,40,27,26}
local function limites(g)
    local t=g.grupo or 1
    local idx=g.capa
    if g.pesoGrupo==t and g.pesoEco==g.low then return end
    g.pesoGrupo=t g.pesoEco=g.low
    local multiple=t>=3 and math.min(1,3/t) or t==2 and 1.064 or 1.29
    g.punta=math.floor((g.low and bajos or plenos)[idx]*multiple)
    g.bufferCuerpo=math.floor((g.low and suaves or originales)[idx]*multiple)
    g.bufferBrillo=math.floor((g.low and 12 or 24)*multiple)
end

function Motor:draw(cf,p,q)
    if not self.tintas or not self.tintas.listo() then return 0 end
    local t=self.clock
    local limit=self.option>1 and (self.low and 30 or 60) or (self.low and 30 or 60)
    local refresh=self.dirty or (self.phase+1e-5>=1/limit)
    if refresh then
        self.phase=math.max(0,self.phase-1/limit)%(1/limit)
        self.dirty=false
    end
    if refresh then self.energy=0 end
    if self.option==1 or self.pin then
        local force=0
        local cam=refresh and workspace.CurrentCamera
        local eye=cam and cam.CFrame.Position
        local subject=cf.Position+cf.UpVector*2.79
        if refresh then
            local dt=self.age-(self.ultT or self.age)
            local delta=cf.Position-(self.ultP or cf.Position)
            if dt>.0001 and dt<.25 and delta.Magnitude<12 then
                local objetivo=delta/dt
                if objetivo.Magnitude>43 then objetivo=objetivo.Unit*43 end
                local k=1-math.exp(-dt*12)
                self.v=(self.v or Vector3.zero):Lerp(objetivo,k)
            elseif dt~=0 then self.v=Vector3.zero end
            self.ultP=cf.Position self.ultT=self.age
            self:rastro(cf,p,q)
        end
        for i,b in pairs(self.layers) do
            if b.active then
                local g=b.g
                local anchor=cf*b.offset
                if b.anchor.CFrame~=anchor then b.anchor.CFrame=anchor end
                if refresh then
                    local time=(self.age-b.born)*b.factor
                    if time<.69 and not self.invoking then
                        local u=1-time/.69
                        time+=.204*u*u
                    end
                    local dir=eye and (eye-subject) or -Vector3.zAxis
                    g.vista=dir.Magnitude>.001 and anchor:VectorToObjectSpace(dir.Unit) or -Vector3.zAxis
                    g.v=anchor:VectorToObjectSpace(self.v or Vector3.zero)
                    g.pasos=self.history g.actor=self.rigPos
                    g.series=self.series g.ultimos=self.prev g.subpaso=self.subpaso
                    g.cabeza=self.rotCabeza g.frente=self.frente
                    g.ejes=self.ejes g.tallas=self.tallas
                    g.cut=nil
                    limites(g)
                    g:begin(anchor,time)
                    E.trama(g,time)
                    local a=b.offset:PointToObjectSpace(p)/b.scale
                    local h=b.offset:PointToObjectSpace(q)/b.scale
                    force=math.max(force,E.capas[i](g,time,a,h) or 0)
                    E.refuerzo(g,time,a,h)
                    if E.fulgor then E.fulgor(g,time,a,h) end
                    g:finish()
                else
                    g:move(anchor)
                end
            end
        end
        if refresh then self.energy=force end
    end
    if self.action then
        local g=self.action
        if refresh then
            local eye=workspace.CurrentCamera and (workspace.CurrentCamera.CFrame.Position-cf.Position) or -Vector3.zAxis
            g.vista=eye.Magnitude>.001 and cf:VectorToObjectSpace(eye.Unit) or -Vector3.zAxis
            g.tono=self.option
            g:begin(cf,t)
            self.energy=math.max(self.energy,E.acciones[self.option](g,t,p,q) or 0)
            if E.carga then E.carga(g,self.option,t,p,q) end
            g:finish()
        else
            g:move(cf)
        end
    end
    if self.invoking then
        if t>1.47 then self:silence()
        elseif refresh then
            local g=self.pulse
            local cam=workspace.CurrentCamera
            local dir=cam and (cam.CFrame.Position-(cf.Position+cf.UpVector*2.79)) or -Vector3.zAxis
            g.vista=dir.Magnitude>.001 and cf:VectorToObjectSpace(dir.Unit) or -Vector3.zAxis
            g.v=cf:VectorToObjectSpace(self.v or Vector3.zero)
            g.scale=self.maxScale;g:begin(cf,t)
            local a=E.invocar(g,t,p,q)
            if E.carga then E.carga(g,1,t,p,q) end
            self.energy=math.max(self.energy,a)
            g:finish()
        else self.pulse:move(cf) end
    end
    return self.energy
end
function Motor:destroy()
    if self.pulse then self.pulse:destroy() end
    for _,b in pairs(self.layers) do
        if b.g then b.g:destroy() end
        if b.model.Parent==nil then b.model:Destroy() end
    end
    for _,g in pairs(self.actions) do g:destroy() end
end
return Motor
