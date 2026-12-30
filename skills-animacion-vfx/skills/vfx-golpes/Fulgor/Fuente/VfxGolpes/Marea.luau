--!native
--!optimize 2
-- Reserva persistente hermana de Energia.plano. Comparte hojas, paleta y
-- pinceles de VfxGolpes. No ocupa las plazas de un golpe cuando se lleva.
local L=script.Parent
local E=require(L:WaitForChild("Energia"))
local C=require(L:WaitForChild("Carga"))
local MIN,MAX,abs,floor,clamp=math.min,math.max,math.abs,math.floor,math.clamp
local v,V,CF,rgb=Vector3.new,Vector2.new,CFrame.new,Color3.fromRGB
local yAxis=Vector3.yAxis
local N=Instance.new
local M={}
M.__index=M
local white=rgb(255,255,255)
local cold=rgb(218,253,255)
local function mezcla(q,X,Y)
    for i=2,#X do if q<=X[i] then
        return Y[i-1]+(Y[i]-Y[i-1])*(q-X[i-1])/(X[i]-X[i-1])
    end end
    return Y[#Y]
end
local function rampa(negro,energia)
    local shade,hot={},{}
    for i=0,255 do
        local f=(i%32)/31
        local a=math.round(i//32*255/7)
        local gris=mezcla(f,{0,.12,.21,.3,.38,.48,.61,.73,1},{.14,.31,.52,.84,.99,1,1,1,1})
        local nuc=mezcla(f,{0,.2,.32,.40,.47,.55,.63,.68,.75,.85,1},{0,0,0,.04,.13,.32,.47,.71,.89,1,1})
        -- Croma en píxeles transparentes para que el filtrado no produzca costuras negras.
        if negro then gris=gris^1.64 end
        if a==0 then gris=.36 end
        if energia then
            local q=i/255
            gris=.94+.06*q
            a=math.round(255*clamp(q*1.49+(.31*q)^.72*.33,0,1))
            nuc=mezcla(q,{0,.28,.38,.49,.62,.75,.86,1},{0,0,.004,.065,.21,.434,.715,.972})
        end
        shade[i]=math.round(gris*255)*65793+16777216*a
        hot[i]=16777215+16777216*math.round(nuc*a)
    end
    return shade,hot
end
local function directo(obj,div)
    local b=C.bruto(obj)
    local w=1024//div
    local s,n=buffer.create(4*w*w),buffer.create(4*w*w)
    local energia=obj.Name=="Arista"
    local CL,HL=rampa(obj.Name=="Vaho" or obj.Name=="Tizon",energia)
    local rd,wr=buffer.readu8,buffer.writeu32
    local tic=os.clock()
    for y=0,w-1 do
        local start=y*w
        if div==1 then
            for i=start,start+w-1 do
                local x=rd(b,i)
                wr(s,i*4,CL[x]) wr(n,i*4,HL[x])
            end
        else
            for i=start,start+w-1 do
                local p=2*(y*1024+i-start)
                local a,d,e,f=rd(b,p),rd(b,p+1),rd(b,p+1024),rd(b,p+1025)
                local A,D,Q,F=a//32,d//32,e//32,f//32
                local count=A+D+Q+F
                local x=count>0 and math.round(count*.25)*32+math.round((A*(a%32)+D*(d%32)+Q*(e%32)+F*(f%32))/count) or 0
                if energia then x=math.round((a+d+e+f)*.25) end
                wr(s,i*4,CL[x]) wr(n,i*4,HL[x])
            end
        end
        if y%32==31 and os.clock()-tic>.004 then task.wait() tic=os.clock() end
    end
    return {c=C.imagen(s,w),n=C.imagen(n,w),div=div}
end
local estado,hechas=0,0
local huboProblema=false
local function recorte(name,hoja,w,h,k,x,y)
    local t={hoja=hoja}
    for i=0,k-1 do
        local pos=(x or 0)+i*w
        t[i+1]={pos%1024,(y or 0)+(pos//1024)*h,w,h}
    end
    E.COR[name]=t
end
local motivo=nil
local publicadas,compactas=0,0
function M.reporte()
    return motivo,publicadas,compactas
end
local bancoIniciado=false
local function soporte(movil)
    if bancoIniciado then return end
    bancoIniciado=true
    task.defer(function()
        local data=L:WaitForChild("Biblioteca",7)
        if not data then return end
        local sesion=L:FindFirstChild("Sesion")
        if sesion and game:GetService("RunService"):IsRunning() then
            require(sesion).iniciar(2)
        else
            C.nivel=2
            local ok,msg=pcall(C.arma,E,data)
            if not ok then warn("[Fulgor] Se conserva la pintura. "..tostring(msg)) end
        end
    end)
end
function M.cargar(movil,autonomo)
    if L:GetAttribute("SoloTrazos") then return end
    if autonomo then soporte(movil) end
    if estado~=0 then return end
    estado=1
    L.Destroying:Connect(function()
        estado=-1
        C.liberar()
        for _,p in E.PLA do p:Destroy() end
        table.clear(E.PLA) table.clear(E.HOJ)
    end)
    task.defer(function()
        local map=L:WaitForChild("Tintas",7)
        if not map then estado=-1 motivo="datos" return end
        local hojas={"Arista","Trueno","Vaho","Tizon","Pleamar","Ceniza","Chorro"}
        local externas={}
        local ok,tab,vistas,pedidas=pcall(C.cargadas,map,hojas)
        if ok then
            externas=tab
            if vistas<pedidas then motivo="png" end
        else motivo="png" end
        local descartado=L:GetAttribute("SoloPNG")==true
        local mitad=false
        for _,nombre in hojas do
            local obj=map:WaitForChild(nombre,6)
            if not obj then motivo="datos" huboProblema=true continue end
            if estado<0 then break end
            local value=externas[nombre]
            if value then publicadas+=1
            elseif descartado then
                huboProblema=true
                motivo=motivo or "png"
                continue
            else
                local idx=C.limite()
                local pasa
                pasa,value=pcall(directo,obj,1)
                if not pasa then
                    C.reponer(idx)
                    huboProblema=true
                    local razon=C.motivo(value)
                    motivo=motivo or razon
                    if razon=="permiso" or razon=="memoria" then descartado=true end
                    warn("[Fulgor 4] "..nombre.." · "..tostring(value))
                    continue
                end
                if value.div==2 then compactas+=1 end
            end
            if estado<0 then C.liberar() return end
            hechas+=1
            E.HOJ[nombre]=value
            if nombre=="Arista" then
                recorte("Barrido",nombre,256,256,4,0,0)
                recorte("Chispa",nombre,256,256,4,0,256)
                recorte("Sol",nombre,256,256,4,0,512)
                recorte("Vela",nombre,128,128,1,0,768)
                recorte("Brasa",nombre,128,128,1,128,768)
                recorte("Bruma",nombre,128,128,1,256,768)
                recorte("Punto",nombre,128,128,1,384,768)
                recorte("Aguja",nombre,128,128,1,512,768)
                recorte("Lucero",nombre,128,128,3,640,768)
                recorte("Latido",nombre,128,128,4,0,896)
                recorte("Flor",nombre,128,128,4,512,896)
            elseif nombre=="Trueno" then
                recorte("Canal",nombre,256,256,8,0,0)
                recorte("Retorno",nombre,256,256,8,0,512)
            elseif nombre=="Tizon" then
                for i,k in {"Betun","Fosforo","Ribete","Opalo"} do
                    recorte(k,nombre,128,128,16,0,(i-1)*256)
                end
            elseif nombre=="Vaho" then
                for i,k in {"Soplo","Hoguera","Mancha","Corazon"} do
                    recorte(k,nombre,128,128,16,0,(i-1)*256)
                end
            else recorte(nombre,nombre,128,256,32) end
        end
        if estado>=0 then estado=(huboProblema or hechas~=#hojas) and -1 or 2 end
    end)
end
function M.listo() return estado==2 end
function M.progreso()return estado,hechas end
local function invisible(class,name,where)
    local p=N(class)
    p.Name=name
    p.Anchored=true p.Transparency=1 p.CanCollide=false p.CanTouch=false p.CanQuery=false p.CastShadow=false
    p.Size=v(.05,.05,.05) p.Parent=where
    return p
end
local function etiqueta(p,z)
    local im=N("ImageLabel")
    im.BorderSizePixel=0 im.BackgroundTransparency=1 im.ZIndex=z im.Image="" im.ImageTransparency=1
    im.Size=UDim2.fromScale(1,1)
    im.Name=z==1 and "Capa" or "Calor"
    im.Parent=p
    return im
end
local function cara(p,f)
    local g=N("SurfaceGui")
    g.LightInfluence=0 g.AlwaysOnTop=false g.Face=f
    g.SizingMode=Enum.SurfaceGuiSizingMode.FixedSize
    g.CanvasSize=V(256,512)
    g.Enabled=false g.Name="Pincel en el mundo" g.Parent=p
    return g
end
local function nuevo(root)
    local p=invisible("Part","Cel",root)
    local a=cara(p,Enum.NormalId.Front)
    local b=cara(p,Enum.NormalId.Back)
    local o={p=p,g={a,b},im={etiqueta(a,1),etiqueta(b,1)},nu={etiqueta(a,2),etiqueta(b,2)}}
    return {o=o}
end
function M.new(g)
    M.cargar(g.low)
    local self=setmetatable({root=g.container,pin=g.pin,gotas={},ng=0,antG=0,cels={},mallas={},prev=-1,prevM={},cf=g.pivot,escala=1,tote=0,n=0},M)
    return self
end
function M:begin(g)
    self.cf=g.pivot
    self.escala=g.scale
    self.n=0
    self.tote=0 self.ng=0
    -- Reservas por pista. Una composición de nueve canales no multiplica
    -- por nueve la ocupación del controlador. La parte legible se pide primero.
    local canales=g.grupo or 1
    local peso=MIN(1,3.26/canales)
    self.tope=floor((g.low and 31 or 76)*peso)
    self.limite=floor((g.low and 16 or 35)*peso)
    self.rapido=g.low
    for _,set in self.mallas do set.n=0 end
end
function M:hay(name)
    local r=E.COR[name]
    return r~=nil and E.HOJ[r.hoja]~=nil
end
function M:cel(name,index,pivot,w,h,color,nucleo,a,brillo,flip,porcentaje)
    if a<=.012 or w<.012 or h<.012 or self.n>=self.limite then return end
    local r=E.COR[name]
    if not r then return end
    local hoja=E.HOJ[r.hoja]
    if not hoja then return end
    self.n+=1
    local indexp=self.n
    local x=self.cels[indexp]
    if not x then x=nuevo(self.root) self.cels[indexp]=x end
    local o=x.o
    local corte=r[floor(index)%#r+1]
    if o.hj~=hoja or x.col~=color or x.nuc~=nucleo then
        -- El mismo pintor del banco de golpes coloca las dos tintas.
        E.viste(x,r,{col=color,nuc=nucleo or white})
        x.col=color x.nuc=nucleo
        if o.p.Name~=name then o.p.Name=name end
    end
    local m=self.escala
    o.p.Size=v(w*m,h*m,.005)
    x.localC=CF(pivot.Position*m)*pivot.Rotation
    o.p.CFrame=self.cf*x.localC
    local aa=clamp(a,0,1)
    local bb=aa*(porcentaje or 1)
    local mul=1/(hoja.div or E.div or 1)
    local change=x.corte~=corte or x.flip~=flip or x.mul~=mul
    for i,g in o.g do
        local im,nu=o.im[i],o.nu[i]
        if change then
            local invert=(i==1)~=(flip==true)
            local off=V((corte[1]+(invert and corte[3] or 0))*mul,corte[2]*mul)
            local size=V((invert and -1 or 1)*corte[3]*mul,corte[4]*mul)
            im.ImageRectOffset=off im.ImageRectSize=size
            nu.ImageRectOffset=off nu.ImageRectSize=size
        end
        if x.b~=brillo then g.Brightness=brillo or 1 end
        if x.opacity~=aa then im.ImageTransparency=1-aa end
        if x.glow~=bb then nu.ImageTransparency=1-clamp(bb,0,1) end
        if not x.v then g.Enabled=true end
    end
    x.v=true x.b=brillo x.opacity=aa x.glow=bb x.corte=corte x.flip=flip x.mul=mul
    return true
end
function M:malla(name,pivot,esc,col,opacity)
    local proto=E.PLA[name]
    if not proto or E.nivel<1 or opacity<.018 or self.tote>=(self.rapido and 3 or 9) then return end
    local list=self.mallas[name]
    if not list then list={n=0,items={}} self.mallas[name]=list end
    list.n+=1 self.tote+=1
    local i=list.n
    local x=list.items[i]
    if not x then
        local p=proto:Clone()
        p.Material=Enum.Material.Neon p.Name="Relieve "..name
        p.Transparency=1 p.Parent=self.root
        x={p=p} list.items[i]=x
    end
    local p=x.p
    local f=self.escala
    local t=esc*f
    p.Size=Vector3.new(MAX(.004,proto.Size.X*t.X),MAX(.004,proto.Size.Y*t.Y),MAX(.004,proto.Size.Z*t.Z))
    x.localC=CF(pivot.Position*f)*pivot.Rotation*CF(proto:GetAttribute("c")*t)
    p.CFrame=self.cf*x.localC
    p.Color=col p.Transparency=1-clamp(opacity,0,1)
end
function M:move(piv)
    self.cf=piv
    for i=1,self.n do local x=self.cels[i] x.o.p.CFrame=piv*x.localC end
    for _,q in self.mallas do
        for i=1,q.n do local x=q.items[i] x.p.CFrame=piv*x.localC end
    end
end
function M:finish()
    for i=self.ng+1,self.antG do
        local x=self.gotas[i]
        x.o.g.Enabled=false x.v=false
    end
    self.antG=self.ng
    for i=self.n+1,self.prev do
        local x=self.cels[i]
        x.o.g[1].Enabled=false x.o.g[2].Enabled=false x.v=false
    end
    self.prev=self.n
    for _,s in self.mallas do
        for i=s.n+1,(s.prev or 0) do s.items[i].p.Transparency=1 end
        s.prev=s.n
    end
end

-- Cada soplo se ubica en profundidad, con pivote propio. La cara está ATop=false.
-- El objeto raíz lo mueve Tinta. Se reciclan las dos tintas y la proyección.
local function gota(pin)
    local u=N("Attachment")
    u.Name="Ascua" u.Parent=pin
    local screen=N("BillboardGui")
    screen.Enabled=false
    screen.LightInfluence=0 screen.Brightness=1 screen.ClipsDescendants=false
    screen.AlwaysOnTop=false screen.ResetOnSpawn=false screen.Adornee=u
    screen.Parent=pin
    local o={at=u,g=screen,im={etiqueta(screen,1)},nu={etiqueta(screen,2)}}
    return {o=o}
end
function M:gota(name,index,pos,w,h,giro,c,nucleo,al,lum,contrario,porcentaje)
    if al<.014 or w<.012 or h<.012 or self.ng>=self.tope then return end
    local r=E.COR[name]
    if not r then return end
    local hoja=E.HOJ[r.hoja]
    if not hoja then return end
    self.ng+=1
    local i=self.ng
    local x=self.gotas[i]
    if not x then x=gota(self.pin) self.gotas[i]=x end
    local o=x.o
    local im,nu=o.im[1],o.nu[1]
    local corte=r[floor(index)%#r+1]
    if o.hj~=hoja or x.c~=c or x.nu~=nucleo then
        E.viste(x,r,{col=c,nuc=nucleo or white})
        x.c=c x.nu=nucleo
    end
    if x.corte~=corte or x.invert~=contrario then
        local scale=1/(hoja.div or E.div or 1)
        local off=V((corte[1]+(contrario and corte[3] or 0))*scale,corte[2]*scale)
        local size=V((contrario and -corte[3] or corte[3])*scale,corte[4]*scale)
        im.ImageRectOffset=off im.ImageRectSize=size
        nu.ImageRectOffset=off nu.ImageRectSize=size
        x.corte=corte x.invert=contrario
    end
    if giro~=x.giro then
        im.Rotation=giro or 0 nu.Rotation=giro or 0
        x.giro=giro
    end
    local f=self.escala
    o.at.Position=pos*f
    o.g.Size=UDim2.fromScale(w*f,h*f)
    if x.lum~=lum then o.g.Brightness=lum or 1 x.lum=lum end
    if x.al~=al or x.porcentaje~=porcentaje then
        local t=clamp(al,0,1)
        im.ImageTransparency=1-t nu.ImageTransparency=1-clamp(t*(porcentaje or 1),0,1)
        x.al=al x.porcentaje=porcentaje
    end
    if not x.v then x.v=true o.g.Enabled=true end
    return true
end

return M
