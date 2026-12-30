-- La escena sólo existe en Play y en el cliente local. No mueve a ningún jugador.
local rs=game:GetService("ReplicatedStorage")
local raiz=script.Parent
local Pelea=require(raiz:WaitForChild("Pelea"))
local Panel=require(raiz:WaitForChild("PanelGolpes"))
local Rig=require(raiz:WaitForChild("R6"))
local V,cf,rgb=Vector3.new,CFrame.new,Color3.fromRGB
local min,max,abs,sin,cos,exp,floor=math.min,math.max,math.abs,math.sin,math.cos,math.exp,math.floor
local M={}
M.__index=M
local tintes={rgb(41,160,255),rgb(255,45,77),rgb(255,135,21),rgb(160,78,255),rgb(12,229,155),rgb(255,53,185)}
local tonos={rgb(72,202,255),rgb(255,80,103),rgb(255,172,60),rgb(185,134,255),rgb(47,236,172),rgb(255,104,198)}
local colores={1,2,3,5,1,4,2,1,3,5,6,4}
local ritmos={1,.35,.15}
local T={1.69,1.64,1.87,1.85,1.74,1.61,1.78,1.61,1.76,1.75,1.64,1.73}
local acento={.13,.105,.127,.174,.115,.102,.12,.093,.18,.14,.127,.166}
local keyboard={
    M="combinar",J="back",H="hide",V="camera",L="speed",G="quality",B="aura",N="day",K="ink",
    Space="pause",R="restart",Period="frame",Comma="previous",Q="power",T="contact",Y="series",
    Z="prev",X="next",LeftBracket="prev",RightBracket="next",
    One=1,Two=2,Three=3,Four=4,Five=5,Six=6,Seven=7,Eight=8,Nine=9,Zero=10,Minus=11,Equals=12,
}
function M.new(gui,motor,kit,rig,light,state)
    local lib=rs:WaitForChild("VfxGolpes")
    local initial=2
    local S=require(lib:WaitForChild("Sesion")).iniciar(initial)
    local self=setmetatable({s=S,gui=gui,kit=kit,state=state,m=motor,rig=rig,active=false,light=light,
        escenario=Pelea.new(kit,rig,Rig),id=1,t=0,tono=1,tones=tonos,vista=1,fuerza=2,ritmo=1,
        oculto=false,pausa=false,serie=true,tinta=false,aura=false,dia=false,duracion=T[1],
        offset=0,arriba=0,zoom=1,paso=0,limpio=true,base=kit.Centro.CFrame},M)
    self.cinta=require(lib:WaitForChild("Cinta")).new(S.elementos)
    self.panel=Panel.new(gui.gui,function(cmd,num)self:accion(cmd,num)end,tonos)
    return self
end
function M:cortar()
    if self.apagar then self.apagar() end
    self.apagar=nil
    self.flama=nil
    self.s:limpiar()
end
function M:abrir()
    local m=self.m
    if self.active then return end
    self.opcionAntes=m.option
    self.ritmoAntes=m.speed
    self.dia=self.state.day
    self.state.codeBox=false self.state.library=false self.state.palette=false
    self.active=true self.oculto=false
    self.gui.root.Visible=false self.panel.all.Visible=true
    self.rig:visible(true) self.rig.shown=true
    m:silence()
    self:equipo(self.miAura==true)
    if m.action then m.action:clear() end
    self.escenario:activar(true)
    self.cinta:activar(true)
    self.s.elementos.ganancia=.64
    self:iniciar()
    self.panel:refresh(self)
end
function M:cerrar()
    if not self.active then return end
    self.active=false
    self:cortar()
    self.escenario:activar(false)
    self.cinta:activar(false)
    self.s.elementos.ganancia=1
    self.m.lib.Parent=self.kit
    self.m:speedTo(self.ritmoAntes)
    if self.m.option~=self.opcionAntes then self.m:play(self.opcionAntes) end
    self.panel.all.Visible=false self.gui.root.Visible=true
    self.rig.shown=not self.state.avatar
    self.rig:visible(self.rig.shown)
    self.state.day=self.dia
    self.state.hidden=false
    self.m:reset(true)
    self.m:sync()
    self.gui:refresh(self.state)
    self.s:tiempo(self.m.speed)
end
-- El editor de auras y la coreografía usan las mismas capas.
-- Cada mano aporta el extremo de la pieza, incluso durante el estiramiento.
function M:equipo(activo)
    local m=self.m
    self.miAura=activo and m:count()>0
    if self.miAura then
        if m.option~=1 then m:play(1) end
        m.lib.Parent=self.kit
        m:reset(true)
        m:sync()
        self.pulso=.92
        self.luzMiAura=min(1,4.35/max(1,m:count()))
        self.ultimoOjo=nil
        self.tope=0
        self.radio=0
        local sizes={{13.5,12.3},{12.35,13.5},{14,11.7},{13.3,10.8},{8.6,8.36},{13,12.7},{8.65,8.4},{9.2,8.56},{15.3,13.7}}
        for i,b in m.layers do
            if b.active then
                self.radio=max(self.radio,sizes[i][1]*b.scale+2*abs(b.offset.Position.X))
                self.tope=max(self.tope,sizes[i][2]*b.scale+abs(b.offset.Position.Y))
            end
        end
    else
        m.lib.Parent=nil
    end
end
function M:llevar(rate)
    if not self.miAura then return end
    local m=self.m
    if m.speed~=rate then m:speedTo(rate) end
    local centro=self.pies or self.base.Position
    local punto=cf(centro)*self.base.Rotation*CFrame.Angles(0,-1.18,0)
    local function mano(nombre)
        local obj=self.rig.model[nombre]
        return punto:PointToObjectSpace(obj.Position-obj.CFrame.UpVector*(obj.Size.Y*.457))
    end
    local avanza=math.abs(self.pulso-m.age)
    m.age=self.pulso m.clock=self.pulso
    m.phase+=avanza
    local ojo=workspace.CurrentCamera and workspace.CurrentCamera.CFrame
    if avanza>.18 or (rate==0 and (avanza>1e-6 or self.ultimoOjo~=ojo)) then m.dirty=true end
    self.ultimoOjo=ojo
    -- El detalle cae un poco alrededor del contacto para despejar su centro.
    local corte=exp(-((self.t-.449)/.113)^2)
    local escala=.765-.077*corte
    local peso=.66-.43*corte
    for _,b in m.layers do
        if b.active then
            b.g.scale=b.scale*escala
            b.g.lighting=peso*self.luzMiAura
        end
    end
    m.actor=self.rig.model
    m:draw(punto,mano("Right Arm"),mano("Left Arm"))
end
function M:iniciar(continuo)
    -- Al repetir no se vuelve a prender una llama ya estable.
    if not continuo then self:cortar() end
    self.cinta:limpia()
    if not self.manual then self.tono=colores[self.id] end
    self.duracion=T[self.id]
    self.pies=self.base.Position
    self.t=0 self.pausa=false self.paso=0 self.disparado=false
    self.s.elementos.sinImpacto=not self.tinta
    self.s.ritmo=nil
end
function M:soltar()
    local i=self.id
    local p,d=self.escenario:contacto(i)
    local o={y=self.base.Y+.015}
    if i==4 then o.T=.53 o.cada=.044 end
    if i==2 then o.r=4.17 end
    if i==5 then o.L=8.7 end
    self.s:golpe(i,tintes[self.tono],p,d,self.fuerza,o)
    self.ultimoModo=self.s:modo()
    self.disparado=true
end
function M:envolver(on,pos,dt,color,accion,mostrar)
    local modo=self.s:modo()
    if self.apagar and (not on or self.fuego~=color or modo~=self.modo) then
        self.apagar() self.apagar=nil self.flama=nil
    end
    if not on then return end
    if not self.apagar then
        self.fuego=color self.modo=modo
        self.flama={p=pos,v=Vector3.zero,I=mostrar and .816 or .61,alto=mostrar and 1.12 or .77,y=pos.Y}
        self.apagar=self.s:aura(color,self.flama,{ajeno=not mostrar})
    elseif self.flama then
        local st=self.flama
        if dt>.00001 then
            local vel=(pos-st.p)/dt
            st.v=vel.Magnitude<=40 and vel or vel.Unit*40
        end
        st.p=pos st.y=pos.Y st.ataca=accion
    end
end
function M:extra(dt,frame)
    local m=self.m
    local quiero=self.state.pincel==true and (m.option==1 or m.pin)
    if not quiero and not self.apagar and not self.s.elementos.pend and self.s.elementos.vivos==0 and (self.s.T.visibles or 0)<1 then return end
    self:envolver(quiero,frame.Position,dt,m.accent,false,true)
    self.s:tiempo(m.speed)
    self.s:avanzar(dt*m.speed)
end
-- Una pausa real conserva la posición y los objetos. Se puede disparar una
-- muestra a 1/60, sin permitir que el acumulador avance a la vez.
function M:simular(dt)
    local t=self.t+dt
    self.t=t
    local pies=self.escenario:posar(self.id,t,self.fuerza,tonos[self.tono])
    self.pies=pies
    if self.miAura then self.pulso+=dt end
    self:envolver(self.aura,pies,dt,tintes[self.tono],t>.315 and t<.69,false)
    if not self.disparado and t>=.4-1e-6 then self:soltar() end
    self.cinta:cuadro(self.escenario,self.id,t,tintes[self.tono],self.fuerza)
    self.s:avanzar(dt)
end
function M:saltar(f)
    self:iniciar()
    if self.miAura then self.pulso=.92 end
    local total=math.clamp(f,0,floor(self.duracion*60))
    if not self.aura and not self.miAura and total>=13 then self.t=13/60 total-=13 end
    self:camara()
    for _=1,total do self:simular(1/60) end
    if total==0 then self.pies=self.escenario:posar(self.id,self.t,self.fuerza,tonos[self.tono]) end
    self.pausa=true
    self.s:tiempo(0)
end
function M:elegir(i,continuo)
    self.id=(i-1)%12+1
    self:iniciar(continuo)
end
function M:accion(cmd,num)
    if cmd=="back" then self:cerrar() return end
    if not self.active then return end
    local buscar=false
    if cmd=="index" then self.serie=false self:elegir(num)
    elseif cmd=="next" or cmd=="prev" then self.serie=false self:elegir(self.id+(cmd=="next" and 1 or -1))
    elseif cmd=="hide" then self.oculto=not self.oculto
    elseif cmd=="camera" then
        self.vista=self.vista%4+1 self.offset=0 self.arriba=0 self.zoom=1
        buscar=self.pausa
    elseif cmd=="quality" then
        self.mostrarHD=not self.mostrarHD self.panel.dirty=nil
    elseif cmd=="combinar" then
        if not self.miAura and self.m:count()==0 then self:cerrar() return end
        self:equipo(not self.miAura)
        buscar=self.pausa
    elseif cmd=="aura" then self.aura=not self.aura buscar=true
    elseif cmd=="ink" then self.tinta=not self.tinta self.s.elementos.sinImpacto=not self.tinta
    elseif cmd=="power" then self.fuerza=self.fuerza%3+1 buscar=true
    elseif cmd=="day" then self.dia=not self.dia self.light(self.dia)
    elseif cmd=="color" then self.manual=not (self.tono==num and self.manual) self.tono=num buscar=true
    elseif cmd=="restart" then self:iniciar()
    elseif cmd=="pause" then self.pausa=not self.pausa
    elseif cmd=="speed" then self.ritmo=self.ritmo%#ritmos+1
    elseif cmd=="contact" then self:saltar(24+floor(acento[self.id]*60+.5))
    elseif cmd=="previous" then self:saltar(floor(self.t*60+.5)-1)
    elseif cmd=="frame" then
        self.pausa=true
        if self.t>=self.duracion then self:saltar(0)
        else self:simular(1/60) self.s.ritmo=nil self.s:tiempo(0) end
    elseif cmd=="series" then self.serie=not self.serie self.pausa=false end
    if buscar then
        if self.pausa then self:saltar(floor(self.t*60+.5)) else self:iniciar() end
    end
    self.panel:refresh(self)
end
function M:key(input)
    local cmd=keyboard[input.KeyCode.Name]
    if type(cmd)=="number" then self:accion("index",cmd)
    elseif cmd then self:accion(cmd) end
end
function M:girar(dx,dy)
    self.offset+=dx*.0064 self.arriba=math.clamp(self.arriba+dy*.0055,-.22,.99)
end
function M:acercar(factor)
    self.zoom=math.clamp(self.zoom*factor,.59,2.16)
end
function M:camara()
    local cam=workspace.CurrentCamera
    if not cam then return end
    local vp=cam.ViewportSize
    if vp.Y<2 or vp.X<2 then return end
    local panel=self.panel
    if not panel.L then panel:refresh(self) end
    local edge=panel.all.AbsolutePosition
    local w,h=panel.all.AbsoluteSize.X,panel.all.AbsoluteSize.Y
    if w<8 or h<8 then w=vp.X h=vp.Y end
    local sw=math.max(108,w-panel.L-panel.R-4)
    local sh=math.max(100,h-panel.topH-panel.bottomH)
    local az=({1.015,1.57,.24,1.097})[self.vista]+self.offset
    local ang=math.clamp(({.19,.118,.225,1.231})[self.vista]+self.arriba,.028,1.47)
    local i=self.id
    local rise=(i==1)
    local fov=41
    local front=abs(cos(az))
    local factor=vp.Y/(2*math.tan(math.rad(fov*.5)))
    local dz=i==7 and -3.93 or (i==5 or i==12) and -4.41 or -3.18
    local ref=V(0,rise and 5.31 or i==6 and 4.43 or i==10 and 4.22 or 3.72,dz)
    local wide=i==5 and 18.42 or i==12 and 17.71 or i==9 and 16.81 or 15.62
    local high=rise and 13.98 or i==6 and 13.09 or i==10 and 11.36 or i==3 and 11.48 or 10.78
    if self.miAura then
        local alto=self.tope*.799
        wide=max(wide,self.radio*.84+3)
        high=max(high,alto+1)
        ref=V(-.21,max(ref.Y,alto*.429),dz+.98)
    end
    if panel.alto then high+=1 end
    local dist=max((wide-3*front)/sw,(high+front*1.22)/sh)*factor*self.zoom
    local diff=self.t-.4
    local tick=diff>0 and exp(-diff*14) or 0
    local kick=self.pausa and 0 or tick*.113*self.fuerza
    local pos=V(sin(az)*cos(ang),sin(ang),cos(az)*cos(ang))
    local eye=CFrame.lookAt(ref+pos*dist,ref)
    local dx=(edge.X+(panel.L+w-panel.R)*.5-vp.X*.5)*dist/factor
    local dy=(edge.Y+(panel.topH+h-panel.bottomH)*.5-vp.Y*.5)*dist/factor
    local final=self.base*eye*cf(-dx+sin(diff*86)*kick,dy+cos(diff*97)*kick,-kick*.63)
    cam.CameraType=Enum.CameraType.Scriptable
    cam.CFrame=final cam.Focus=final*cf(0,0,-dist)
    if cam.FieldOfView~=fov then cam.FieldOfView=fov end
end
function M:play(dt)
    self.panel:refresh(self)
    self:camara()
    if self.pausa and self.disparado and self.ultimoModo~=self.s:modo() then
        self:saltar(floor(self.t*60+.5))
    end
    local rate=self.pausa and 0 or ritmos[self.ritmo]
    self.s:tiempo(rate)
    if rate>0 then
        self.paso+=min(.115,dt)*rate
        local n=floor(self.paso*60+1e-5)
        self.paso-=n/60
        for _=1,n do
            if self.t>self.duracion then
                local queda=self.paso
                self:elegir(self.id+(self.serie and 1 or 0),true) self.paso=queda
            end
            self:simular(1/60)
        end
    end
    self:llevar(rate)
    self.panel:refresh(self)
end
function M:destroy()
    if self.active then self:cerrar() else self:cortar() end
    self.escenario:destruir() self.cinta:destroy() self.s.elementos.caja:Destroy()
end
return M
