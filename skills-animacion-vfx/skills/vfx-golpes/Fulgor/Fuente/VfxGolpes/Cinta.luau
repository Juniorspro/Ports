-- Trazo de anticipación, apoyo y reacción de la superficie. Sólo para el banco R6.
local T=require(script.Parent:WaitForChild("Trazos"))
local M={}
M.__index=M
local V,cf,A=Vector3.new,CFrame.new,CFrame.Angles
local clamp,min,max,sin,cos=math.clamp,math.min,math.max,math.sin,math.cos
local y=Vector3.yAxis
local function piedra(nombre,color,forma)
    local p=Instance.new("Part")
    p.Name=nombre
    p.CastShadow=false p.Anchored=true p.CanCollide=false p.CanQuery=false p.CanTouch=false
    p.Material=Enum.Material.SmoothPlastic p.Color=color
    if forma then p.Shape=forma end
    return p
end
function M.new(E)
    local self=setmetatable({motor=E,h={first={},second={}},restos={},sombra={},tinta=T.new(E)},M)
    local f=Instance.new("Folder")
    f.Name="Huellas · Fulgor"
    self.bag=f
    for j=1,2 do
        local es={}
        for i=1,3 do
            local p=piedra("Penumbra",Color3.fromRGB(3,6,14),Enum.PartType.Ball)
            p.Size=V(2.61+i*.92,.008,1.96+i*.63)
            p.Transparency=.77+i*.045
            p.Parent=f
            es[i]=p
        end
        self.sombra[j]=es
    end
    for i=1,10 do
        local p=piedra("Fragmento",Color3.fromRGB(46,58,75))
        p.Transparency=1 p.Parent=f self.restos[i]=p
    end
    local luz=piedra("Recorte",Color3.fromRGB(255,255,255))
    luz.Size=V(.1,.1,.1) luz.Transparency=1 luz.Parent=f
    self.pos=luz
    local l=Instance.new("PointLight")
    l.Brightness=.285 l.Range=14 l.Color=Color3.fromRGB(243,238,255)
    l.Shadows=false l.Parent=luz
    return self
end
function M:limpia()
    for _,hist in self.h do table.clear(hist) end
    for _,p in self.restos do p.Transparency=1 end
    self.tinta:limpia()
end
function M:activar(visible)
    self.bag.Parent=visible and self.motor.caja or nil
    if not visible then self:limpia() end
end
function M:banda(hist,p,col,q,w)
    table.insert(hist,1,p)
    if #hist>8 then hist[9]=nil end
    if #hist<4 or q<.012 then return end
    local last=hist[#hist]
    local len=(p-last).Magnitude
    if len<.51 then return end
    local i0=hist[math.ceil(#hist*.34)]
    local i1=hist[math.ceil(#hist*.68)]
    local der=workspace.CurrentCamera.CFrame.RightVector
    local dry=workspace.CurrentCamera.CFrame.UpVector
    local strength=clamp((len-.51)*.42,0,1)*q
    self.tinta:pincel(p,i0,i1,last,strength*w,col,true)
    for j=1,4 do
        local v=(der*cos(j*2.23)+dry*sin(j*2.23))*(.23+.05*j)*strength
        self.tinta:curva(p+v*.52,i0+v*1.21,i1+v*1.56,last+v*1.98,.077*strength,.001,j==1 and 3 or 2,j==1 and col.nuc or col.col)
    end
end
function M:suelo(i,rig,base)
    local pos=rig.Torso.Position
    local dy=math.max(0,pos.Y-base.Y-3)
    local point=V(pos.X,base.Y+.01,pos.Z)
    for j,a in self.sombra[i] do
        a.CFrame=cf(point+V(0,.007*j,0))
        a.Transparency=clamp(.567+j*.089+min(.13,.056*dy),.68,.985)
    end
end
function M:cuadro(escena,id,t,color,k)
    local base=escena.base
    self.pos.CFrame=base*cf(-3.1,6.24,1.22)
    self:suelo(1,escena.rig.model,base.Position)
    self:suelo(2,escena.rival.model,base.Position)
    local E=self.motor
    local c=E.PAL[E.paleta(color:ToHex(),color)]
    local m=escena.rig.model
    local right=(id==2 or id==9) and m["Right Leg"] or m["Right Arm"]
    local left=m["Left Arm"]
    local function extremo(q) return q.CFrame:PointToWorldSpace(V(0,-q.Size.Y*.48,0)) end
    local fin=id==4 and 1.04 or id==8 and .69 or .609
    local q=clamp((t-.209)/.065,0,1)*(1-clamp((t-fin+.08)/.08,0,1))
    local scale=.68+.14*k
    self:banda(self.h.first,extremo(right),c,q,scale*((id==2 or id==9) and .94 or .68))
    self:banda(self.h.second,extremo(left),c,(id==4 or id==11 or id==12 or id==8) and q or 0,.53*scale)
    -- El primer acento ocurre en la superficie tocada. Los fragmentos sólo duran el vuelo.
    local dt=t-.4
    if (id==3 or id==7 or id==9 or id==12) and dt>=0 and dt<.63 then
        local p=escena:contacto(id)
        local wall=id==7
        if not wall then p=V(p.X,base.Y+.11,p.Z) end
        for j,a in self.restos do
            local ang=j*2.399+id*.83
            local force=(5+(j*31%9))*scale
            local u=dt/(.27+.032*(j*5%11))
            local altura=(.98+.38*(j%5))*scale*4*u*(1-u)
            if u>1 then a.Transparency=1 continue end
            local move=V(cos(ang)*dt*force,altura,wall and (1+dt*8) or sin(ang)*dt*force)
            if wall then move+=y*(u*(1.35*sin(ang)-3.1)) end
            local talla=(.098+.07*(j%4))*(1-u*u)*scale
            a.Size=V(talla*1.46,talla,talla*.81)
            a.Color=Color3.fromRGB(36+2*j,41+2*j,62+2*j):Lerp(c.col,.15+.4*(1-u))
            a.CFrame=cf(p+base:VectorToWorldSpace(move))*A(ang+u*4,u*7,u+ang*.54)
            a.Transparency=0
            if j%3~=0 and u<.7 then
                local v=V(move.X*.31,.39,move.Z*.31)
                local point=a.Position
                self.tinta:curva(point,point-v*.38,point-v*.78,point-v,talla*.31,.003,2,c.cla)
            end
        end
    elseif dt>=.63 and dt<.76 then
        for _,a in self.restos do a.Transparency=1 end
    end
    self.tinta:fin(self.tinta.n)
end
function M:destroy() self.bag:Destroy() self.tinta.pin:Destroy() end
return M
